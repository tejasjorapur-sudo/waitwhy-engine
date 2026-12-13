import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { actorState, ActorState, centerOfMass, groundAt, hipAboveFeet, setRig, skeleton, UNITS, worldFromParams } from "./actors";
import { BeanCharacter } from "./BeanCharacter";
import { cameraAt, makeCamera, project, pxPerMetre } from "./camera";
import { Captions } from "./Captions";
import { Character } from "./Character";
import { getEngine, LOOK, readDepth, renderFrame, setLook, setOutlineResolution } from "./three/engine";
import { getSet } from "./three/sets";
import { Shot, Timeline, Vec3 } from "./types";

// ----------------------------------------------------------------- fonts

let fontHandle: number | null = null;
function useFont() {
  const [ok] = useState(() => {
    if (typeof document === "undefined" || fontHandle !== null) return true;
    fontHandle = delayRender("caption font");
    const f = new FontFace("Luckiest Guy", `url(${staticFile("fonts/LuckiestGuy-Regular.ttf")})`);
    const g = new FontFace("Nunito", `url(${staticFile("fonts/Nunito-Black.ttf")})`, { weight: "200 1000" });
    Promise.all([f.load(), g.load()]).then((ffs) => { ffs.forEach((ff) => (document.fonts as any).add(ff)); continueRender(fontHandle!); }).catch(() => continueRender(fontHandle!));
    return true;
  });
  return ok;
}

// ------------------------------------------------------------- shot view

interface Placed { id: string; st: ActorState; sx: number; sy: number; ppu: number; depth: number; viewDepth: number; H: number; sqx?: number; sqy?: number; screenRot?: number; }

function screenOf(p: Placed, local: [number, number]): [number, number] {
  // same transform as <Character>: translate(hip) rotate(rot) scale(face*u, -u)
  const r = (p.st.rot * Math.PI) / 180;
  const lx = local[0] * p.st.face * p.ppu, ly = -local[1] * p.ppu;
  return [p.sx + lx * Math.cos(r) - ly * Math.sin(r), p.sy + lx * Math.sin(r) + ly * Math.cos(r)];
}

let _mask: HTMLCanvasElement | null = null;
function maskCanvas(w: number, h: number) {
  if (!_mask || _mask.width !== w || _mask.height !== h) { _mask = document.createElement("canvas"); _mask.width = w; _mask.height = h; }
  return _mask;
}

// ------------------------------------------------------ staging physics

type Box2 = [number, number, number, number]; // minX, minZ, maxX, maxZ
const obstacleCache = new WeakMap<THREE.Scene, Box2[]>();
/** Footprints of furniture-sized meshes (things a person can't stand inside). */
function obstaclesOf(scene: THREE.Scene): Box2[] {
  const hit = obstacleCache.get(scene);
  if (hit) return hit;
  scene.updateMatrixWorld(true);
  const out: Box2[] = [];
  const b = new THREE.Box3();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible || m.userData.noCollide || (m as any).isInstancedMesh) return;
    let p: THREE.Object3D | null = m; let skip = false;
    while (p) { if (p.userData.noCollide) skip = true; p = p.parent; }
    if (skip) return;
    const mat = m.material as THREE.Material;
    if (mat && (mat as any).blending === THREE.AdditiveBlending) return;
    if (m.geometry && (m.geometry as any).type === "CircleGeometry") return;
    b.setFromObject(m);
    const sx = b.max.x - b.min.x, sz = b.max.z - b.min.z, sy = b.max.y - b.min.y;
    // furniture band: reaches below knee height, rises above the floor, not a floor/wall/ceiling slab
    if (b.min.y > 0.9 || b.max.y < 0.3 || sy < 0.05) return;
    if (sx > 4.5 || sz > 4.5 || sx * sz > 6) return;
    if (Math.min(sx, sz) < 0.02 && sy < 0.3) return;
    out.push([b.min.x, b.min.z, b.max.x, b.max.z]);
  });
  obstacleCache.set(scene, out);
  return out;
}

const SEATED = new Set(["sit", "sitType", "lie", "flop", "straddle"]);
/** Push standing actors out of furniture footprints and apart from each other. */
function resolveStaging(states: { a: any; st: ActorState }[], obstacles: Box2[], t: number) {
  const R = 0.2, GAP = 0.5;
  const free = states.filter(({ a, st }) => {
    const acts = a.acts ?? [];
    const cur = [...acts].reverse().find((x: any) => (typeof x.t0 === "number" ? x.t0 : 0) <= t) ?? acts[0];
    return !(cur && SEATED.has(cur.do)) && st.airborne < 0.05 && !a.noCollide;
  });
  for (let it = 0; it < 4; it++) {
    for (const { st } of free) {
      for (const [x0, z0, x1, z1] of obstacles) {
        if (st.x > x0 - R && st.x < x1 + R && st.z > z0 - R && st.z < z1 + R) {
          const dl = st.x - (x0 - R), dr = x1 + R - st.x, db = st.z - (z0 - R), df = z1 + R - st.z;
          const m = Math.min(dl, dr, db, df);
          if (m === dl) st.x = x0 - R; else if (m === dr) st.x = x1 + R; else if (m === db) st.z = z0 - R; else st.z = z1 + R;
        }
      }
    }
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const A = free[i].st, B = free[j].st;
      const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
      if (d < GAP) {
        const ux = d > 1e-4 ? dx / d : 1, uz = d > 1e-4 ? dz / d : 0, push = (GAP - d) / 2;
        A.x -= ux * push; A.z -= uz * push; B.x += ux * push; B.z += uz * push;
      }
    }
  }
}

const ShotView: React.FC<{ shot: Shot; tl: Timeline }> = ({ shot, tl }) => {
  const frame = useCurrentFrame();
  const { width: W, height: Hh, fps } = useVideoConfig();
  const t = frame / fps;
  const dur = shot.durationInFrames / fps;
  const sp = shot.setParams ?? {};
  const world = worldFromParams(sp);
  const actors = shot.actors ?? [];

  const states = actors.map((a) => ({ a, def: tl.characters[a.id] ?? {}, st: actorState(a, tl.characters[a.id] ?? {}, t, dur, sp) }));
  const setForStaging = getSet(shot.set, sp);
  if (!tl.meta?.noCollide) resolveStaging(states, obstaclesOf(setForStaging.scene), t);
  const subjects: Record<string, Vec3> = {};
  for (const s of states) subjects[s.a.id] = [s.st.x, s.st.y + 0.55 * (s.def.height ?? 1.8) * 0.6, s.st.z];
  const camF = cameraAt(shot.camera, frame / Math.max(1, shot.durationInFrames - 1), subjects, t);
  const cam = makeCamera(camF, W, Hh);

  // ---- 3D layer
  const holder = useRef<HTMLDivElement>(null);
  const placedRef = useRef<Placed[]>([]);
  const occRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  useLayoutEffect(() => {
    const e = getEngine(W, Hh);
    if (holder.current && e.renderer.domElement.parentElement !== holder.current) holder.current.appendChild(e.renderer.domElement);
    const set = getSet(shot.set, sp);
    set.update(t);
    // character contact shadows
    const sg = set.shadowGroup;
    while (sg.children.length < states.length) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: "#1b2a1b", transparent: true, opacity: 0.28, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; sg.add(m);
    }
    sg.children.forEach((c, i) => {
      const s = states[i];
      c.visible = !!s;
      if (!s) return;
      const gy = groundAt(world, s.st.x, s.st.z);
      const k = 1 - 0.55 * s.st.airborne;
      c.position.set(s.st.x, gy + 0.015, s.st.z);
      c.scale.set(k * (s.st.rot > 45 ? 2.0 : 1), k * 0.55, 1);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.3 * k;
    });
    setOutlineResolution(W, Hh);
    renderFrame(e, set.scene, cam, camF.focusDist, LOOK.dof * camF.aperture, set.grade);
    // ---- occlusion: for each character, a copy of the frame holding only what is in front of it
    if (placedRef.current.length) {
      const depth = readDepth(e, cam);
      const { dw, dh } = e;
      placedRef.current.forEach((p, i) => {
        const cv = occRefs.current[i];
        if (!cv) return;
        const ctx = cv.getContext("2d")!;
        ctx.globalCompositeOperation = "copy";
        ctx.clearRect(0, 0, W, Hh);
        // only the character's screen box matters
        const half = p.ppu * 70, x0 = Math.max(0, Math.floor((p.sx - half) / 2)), x1 = Math.min(dw, Math.ceil((p.sx + half) / 2));
        const y0 = Math.max(0, Math.floor((p.sy - p.ppu * 130) / 2)), y1 = Math.min(dh, Math.ceil((p.sy + p.ppu * 30) / 2));
        if (x1 <= x0 || y1 <= y0) return;
        const lim = p.viewDepth - 0.22;
        let any = false;
        const mask = maskCanvas(dw, dh);
        const mctx = mask.getContext("2d")!;
        const img = mctx.createImageData(x1 - x0, y1 - y0);
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          if (depth[y * dw + x] < lim) { img.data[((y - y0) * (x1 - x0) + (x - x0)) * 4 + 3] = 255; any = true; }
        }
        if (!any) return;
        mctx.clearRect(0, 0, dw, dh);
        mctx.putImageData(img, x0, y0);
        ctx.drawImage(e.renderer.domElement, 0, 0, W, Hh);
        ctx.globalCompositeOperation = "destination-in";
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(mask, 0, 0, dw, dh, 0, 0, W, Hh);
        ctx.globalCompositeOperation = "source-over";
      });
    }
  });

  // ---- 2D characters, placed with the same camera
  const placed: Placed[] = states.map(({ a, def, st }) => {
    const H = def.height ?? 1.8;
    const p = project(cam, [st.x, st.y, st.z], W, Hh);
    const up = project(cam, [st.x, st.y + 0.5, st.z], W, Hh);
    const ppm = pxPerMetre(cam, [st.x, st.y, st.z], W, Hh);
    // keep characters upright on screen even under dutch angles / perspective tilt
    const screenRot = (Math.atan2(up.x - p.x, p.y - up.y) * 180) / Math.PI;
    // squash & stretch from vertical velocity and landing deceleration (pure: sample neighbours)
    const dt = 1 / fps;
    const ya = actorState(a, def, Math.max(0, t - dt), dur, sp).y, yb = actorState(a, def, t + dt, dur, sp).y;
    const vy = (yb - ya) / (2 * dt), ay = (yb - 2 * st.y + ya) / (dt * dt);
    let sy = 1 + Math.min(0.2, Math.abs(vy) * 0.05);
    if (ay > 6) sy -= Math.min(0.24, (ay - 6) * 0.012);
    sy *= 1 + 0.018 * Math.sin(t * 2.4 + a.id.length); // breathing
    const vd = -new THREE.Vector3(st.x, st.y, st.z).applyMatrix4(cam.matrixWorldInverse).z;
    return { id: a.id, st, sx: p.x, sy: p.y, ppu: (ppm * H) / UNITS, depth: p.z, viewDepth: vd, H, sqx: 1 / Math.sqrt(sy), sqy: sy, screenRot };
  }).sort((a, b) => b.depth - a.depth);
  placedRef.current = placed;

  const gf = Math.min(tl.mouth.open.length - 1, shot.from + frame);
  const mouth = { open: (tl.mouth.open[gf] ?? 0) / 100, round: (tl.mouth.round[gf] ?? 0) / 100 };

  // punch-in on the cut
  const punch = 1 + 0.04 * Math.max(0, 1 - frame / 8) ** 2;

  return (
    <AbsoluteFill style={{ transform: `scale(${punch})` }}>
      <div ref={holder} style={{ position: "absolute", inset: 0 }} />
      {placed.map((p, i) => (
        <React.Fragment key={p.id}>
          <svg width={W} height={Hh} style={{ position: "absolute", inset: 0 }}>
            {tl.meta?.charStyle === "bean"
              ? <BeanCharacter id={p.id} def={tl.characters[p.id] ?? {}} st={p.st} x={p.sx} y={p.sy} pxPerUnit={p.ppu} t={t}
                  mouth={{ ...mouth, talking: shot.talker === p.id }} sx={p.sqx} sy={p.sqy} screenRot={p.screenRot} />
              : <Character def={tl.characters[p.id] ?? {}} st={p.st} x={p.sx} y={p.sy} pxPerUnit={p.ppu} t={t}
                  mouth={{ ...mouth, talking: shot.talker === p.id }} />}
          </svg>
          <canvas ref={(el) => { occRefs.current[i] = el; }} width={W} height={Hh} style={{ position: "absolute", inset: 0, width: W, height: Hh }} />
        </React.Fragment>
      ))}
      <svg width={W} height={Hh} style={{ position: "absolute", inset: 0 }}>
        {(shot.overlay ?? []).map((ov, i) => <OverlayEl key={i} ov={ov} t={t} placed={placed} cam={cam} W={W} H={Hh} shot={shot} tl={tl} dur={dur} />)}
      </svg>
    </AbsoluteFill>
  );
};

// --------------------------------------------------------------- overlays

const popIn = (t: number, t0: number) => { const a = (t - t0) / 0.25; return a <= 0 ? 0 : a >= 1 ? 1 : 1 - (1 - a) ** 3 * Math.cos(a * 4) ; };

const Label: React.FC<{ x: number; y: number; text: string; s: number; color?: string; fg?: string }> = ({ x, y, text, s, color = "#ffd23f", fg = "#111" }) => {
  const fs = 60;
  const w = text.length * fs * 0.62 + 44;
  // keep labels inside the 1080-wide frame
  x = Math.min(1080 - w / 2 - 30, Math.max(w / 2 + 30, x));
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <rect x={-w / 2} y={-fs * 0.75} width={w} height={fs * 1.4} rx={fs * 0.4} fill={color} stroke="#111" strokeWidth={7} />
      <text x={0} y={fs * 0.36} textAnchor="middle" fontSize={fs} fontFamily="Luckiest Guy, sans-serif" fill={fg}>{text}</text>
    </g>
  );
};

const Arrow: React.FC<{ x: number; y: number; dir: 1 | -1; len: number; color: string; s: number }> = ({ x, y, dir, len, color, s }) => {
  const L = len * s;
  const tip = y - dir * L;
  return (
    <g>
      <path d={`M${x},${y} L${x},${tip + dir * 30}`} stroke="#111" strokeWidth={22} strokeLinecap="round" />
      <path d={`M${x},${y} L${x},${tip + dir * 30}`} stroke={color} strokeWidth={12} strokeLinecap="round" />
      <path d={`M${x - 30},${tip + dir * 30} L${x},${tip} L${x + 30},${tip + dir * 30} Z`} fill={color} stroke="#111" strokeWidth={6} strokeLinejoin="round" />
    </g>
  );
};

const OverlayEl: React.FC<{ ov: any; t: number; placed: Placed[]; cam: THREE.PerspectiveCamera; W: number; H: number; shot: Shot; tl: Timeline; dur: number }> = ({ ov, t, placed, cam, W, H, shot, tl, dur }) => {
  const t0 = ov.t0 ?? 0;
  if (t < t0) return null;
  const s = popIn(t, t0);
  if (ov.type === "tag") {
    const p = project(cam, ov.at ?? [0, 2, 0], W, H);
    return (
      <g>
        <path d={`M${p.x},${p.y} L${p.x},${p.y - 120 * s}`} stroke="#111" strokeWidth={6} />
        <circle cx={p.x} cy={p.y} r={10 * s} fill="#ffd23f" stroke="#111" strokeWidth={5} />
        <Label x={p.x} y={p.y - 160} text={ov.text ?? ""} s={s} />
      </g>
    );
  }
  const actor = placed.find((p) => p.id === ov.actor);
  if (!actor) return null;
  if (ov.type === "archArrows") {
    const sk = skeleton(actor.st.pose);
    const hip = screenOf(actor, [0, 0]);
    const head = screenOf(actor, sk.head);
    const feet = screenOf(actor, [(sk.fFoot[0] + sk.bFoot[0]) / 2, (sk.fFoot[1] + sk.bFoot[1]) / 2]);
    const k = Math.min(1, (t - t0) / 0.4);
    return (
      <g opacity={k}>
        <Arrow x={hip[0]} y={hip[1] - 40} dir={1} len={170} color="#ffd23f" s={s} />
        <Label x={hip[0]} y={hip[1] - 260} text="HIPS UP" s={s} />
        {t > t0 + 0.5 && <><Arrow x={head[0]} y={head[1] + 40} dir={-1} len={150} color="#4cc9f0" s={popIn(t, t0 + 0.5)} />
          <Arrow x={feet[0]} y={feet[1] + 40} dir={-1} len={150} color="#4cc9f0" s={popIn(t, t0 + 0.5)} /></>}
      </g>
    );
  }
  if (ov.type === "com") {
    // trail of the centre of mass from t0 to now, recomputed from the pure actor state
    const spec = (shot.actors ?? []).find((a) => a.id === ov.actor)!;
    const def = tl.characters[ov.actor] ?? {};
    const pts: string[] = [];
    let last: [number, number] = [0, 0];
    let comY = 0, comX = 0;
    for (let tt = t0; tt <= t + 1e-6; tt += 1 / 30) {
      const st = actorState(spec, def, tt, dur, shot.setParams);
      const pp = project(cam, [st.x, st.y, st.z], W, H);
      const ppu = (pxPerMetre(cam, [st.x, st.y, st.z], W, H) * (def.height ?? 1.8)) / UNITS;
      const pl: Placed = { id: ov.actor, st, sx: pp.x, sy: pp.y, ppu, depth: pp.z, viewDepth: 0, H: def.height ?? 1.8 };
      const c = centerOfMass(st.pose);
      last = screenOf(pl, c);
      pts.push(`${last[0].toFixed(1)},${last[1].toFixed(1)}`);
      const m = (def.height ?? 1.8) / UNITS, r = (st.rot * Math.PI) / 180, fx = st.face * c[0];
      comX = st.x + m * (fx * Math.cos(r) + c[1] * Math.sin(r));
      comY = st.y + m * (-fx * Math.sin(r) + c[1] * Math.cos(r));
    }
    const bar = worldFromParams(shot.setParams).barHeight;
    const under = Math.abs(comX) < 0.6 && comY < bar;
    return (
      <g>
        <polyline points={pts.join(" ")} fill="none" stroke="#111" strokeWidth={14} strokeDasharray="2 26" strokeLinecap="round" />
        <polyline points={pts.join(" ")} fill="none" stroke="#ff4d6d" strokeWidth={8} strokeDasharray="2 26" strokeLinecap="round" />
        <circle cx={last[0]} cy={last[1]} r={22 * s} fill="#ff4d6d" stroke="#fff" strokeWidth={7} />
        <circle cx={last[0]} cy={last[1]} r={30 * s} fill="none" stroke="#111" strokeWidth={5} />
        <Label x={last[0]} y={last[1] + 120} text={under ? "UNDER THE BAR!" : "CENTER OF MASS"} s={s} color={under ? "#ff4d6d" : "#ffd23f"} fg={under ? "#fff" : "#111"} />
      </g>
    );
  }
  return null;
};

// ------------------------------------------------------------------ root

export const Short: React.FC<{ project: string; timeline: Timeline; withAudio?: boolean }> = ({ timeline, withAudio }) => {
  useFont();
  const meta = timeline.meta ?? {};
  // project-level look: rig proportions and render features (set before any scene is built)
  (globalThis as any).__noShadow = !!meta.debugNoShadow;
  (globalThis as any).__beamTest = !!meta.debugBeam;
  setRig(meta.charStyle === "bean" ? "bean" : "classic");
  setLook({ ao: 0, bloom: 0, inkColor: "#121214", hardShadows: false, dof: 0.55, saturation: 1, ...(meta.look ?? {}) });
  const shots = useMemo(() => timeline.shots, [timeline]);
  return (
    <AbsoluteFill style={{ background: "#9fd3ff" }}>
      {shots.map((s) => (
        <Sequence key={s.index} from={s.from} durationInFrames={s.durationInFrames} name={`${s.index + 1}: ${s.text.slice(0, 30)}`}>
          <ShotView shot={s} tl={timeline} />
        </Sequence>
      ))}
      <Captions words={timeline.words} color={meta.captionColor ?? "#ffffff"} emph={meta.emphasisColor ?? "#ffd23f"} y={meta.captionY ?? 0.6} style={meta.captionStyle} />
      {withAudio && <Audio src={staticFile(timeline.audio)} />}
    </AbsoluteFill>
  );
};
