// WD-40 short · THE SETS: six places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
// each one with its hero object and its living things. Metres, place-local (the world adds the 200 m offsets).
// Painted materials by code (kit/painted_wood, kit/light worldMat), merged meshes (kit/builder), thin world ink (kit/ink).
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { worldMat } from "../../kit/light";
import { paintedWood, paintedMetal } from "../../kit/painted_wood";
import { inkOutline } from "../../kit/ink";

type V3 = [number, number, number];
const MATS = new Map<string, THREE.MeshStandardMaterial>();
/** cached flat world material; shine 0 matte, 1 polished; e = emissive strength of its own colour */
export const mt = (c: string, shine = 0, e = 0) => { const k = `${c}|${shine}|${e}`; let m = MATS.get(k); if (!m) { m = worldMat(c, { shine, ...(e ? { emissive: c, e } : {}) }); MATS.set(k, m); } return m; };
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const texOf = (c: HTMLCanvasElement, rep?: [number, number]) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const rnd = (s: number) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const at = <T extends THREE.Object3D>(o: T, p: V3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; return o; };
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.castShadow = true; o.receiveShadow = true; return o; };

// ---------------- reusable pieces ----------------
/** a SIGN that belongs to the world: bold English lettering on a board, emissive so the light does not wash it out */
export const sign = (text: string, w: number, h: number, o: { bg?: string; fg?: string; border?: string; e?: number; font?: number } = {}) => {
  const W = 1024, H = Math.max(64, Math.round((W * h) / w)), c = canvas(W, H), g = c.getContext("2d")!;
  g.fillStyle = o.bg ?? "#1f3d6b"; g.fillRect(0, 0, W, H); g.strokeStyle = o.border ?? "#f3e6c4"; g.lineWidth = H * 0.08; g.strokeRect(H * 0.08, H * 0.08, W - H * 0.16, H - H * 0.16);
  g.fillStyle = o.fg ?? "#fff3d6"; g.textAlign = "center"; g.textBaseline = "middle"; const lines = text.split("\n"), fs = (o.font ?? 0.5) * H / lines.length;
  g.font = `900 ${fs}px "Arial Black", Arial, sans-serif`; lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * fs * 1.1, W * 0.88));
  const t = texOf(c), m = new THREE.MeshStandardMaterial({ map: t, emissive: new THREE.Color("#ffffff"), emissiveMap: t, emissiveIntensity: o.e ?? 0.55, roughness: 0.7 });
  const g3 = new THREE.Group(); g3.add(mesh(new THREE.BoxGeometry(w + 0.04, h + 0.04, 0.03), mt("#3a2a22"), [0, 0, -0.016]), mesh(new THREE.PlaneGeometry(w, h), m, [0, 0, 0.001])); return g3;
};
/** floor tiles: two-colour checker with thin grout (never a plain floor) */
const tileTex = (a: string, b: string, n = 8) => { const W = 512, c = canvas(W, W), g = c.getContext("2d")!, s = W / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * s, j * s, s, s); }
  g.strokeStyle = "rgba(60,40,30,0.35)"; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, W); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(W, i * s); g.stroke(); }
  return texOf(c); };
/** a closed ROOM: floor, four walls (windows cut out), ceiling, skirting, cornice. No cut wall along any camera path. Walls cast no shadow (the key light is the window light). */
export type Hole = { wall: "back" | "front" | "left" | "right"; u0: number; u1: number; y0: number; y1: number; frame?: string };
export const room = (o: { x0: number; x1: number; z0: number; z1: number; h: number; wall: string; lower?: string; floor: THREE.Material; ceil?: string; holes?: Hole[] }) => {
  const g = new THREE.Group(), A = new Builder(), w = o.x1 - o.x0, d = o.z1 - o.z0, wallM = mt(o.wall), lowM = mt(o.lower ?? o.wall), T = 0.12;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), o.floor); f.rotation.x = -Math.PI / 2; f.position.set((o.x0 + o.x1) / 2, 0, (o.z0 + o.z1) / 2); f.receiveShadow = true; g.add(f);
  // each wall is built as panels around its holes; lower wainscot band up to 0.95 m
  const walls: Record<Hole["wall"], { a: number; b: number; at: (u: number, y: number) => V3; rot: V3 }> = {
    back: { a: o.x0, b: o.x1, at: (u, y) => [u, y, o.z0 - T / 2], rot: [0, 0, 0] }, front: { a: o.x0, b: o.x1, at: (u, y) => [u, y, o.z1 + T / 2], rot: [0, 0, 0] },
    left: { a: o.z0, b: o.z1, at: (u, y) => [o.x0 - T / 2, y, u], rot: [0, Math.PI / 2, 0] }, right: { a: o.z0, b: o.z1, at: (u, y) => [o.x1 + T / 2, y, u], rot: [0, Math.PI / 2, 0] } };
  for (const k of Object.keys(walls) as Hole["wall"][]) {
    const W = walls[k], hs = (o.holes ?? []).filter((h) => h.wall === k).sort((p, q) => p.u0 - q.u0);
    const panel = (u0: number, u1: number, y0: number, y1: number) => { if (u1 - u0 < 0.005 || y1 - y0 < 0.005) return;
      for (const [a, b, m] of [[y0, Math.min(y1, 0.95), lowM], [Math.max(y0, 0.95), y1, wallM]] as [number, number, THREE.Material][]) if (b - a > 0.005) A.put(new THREE.BoxGeometry(u1 - u0, b - a, T), m, W.at((u0 + u1) / 2, (a + b) / 2), W.rot); };
    let u = W.a; for (const h of hs) { panel(u, h.u0, 0, o.h); panel(h.u0, h.u1, 0, h.y0); panel(h.u0, h.u1, h.y1, o.h); u = h.u1;
      const fr = mt(h.frame ?? "#f2ede2", 0.3); for (const [du, dy, sw, sh] of [[0, -0.02, h.u1 - h.u0 + 0.1, 0.06], [0, h.y1 - h.y0 + 0.02, h.u1 - h.u0 + 0.1, 0.06]] as number[][]) A.put(new THREE.BoxGeometry(sw, sh, T + 0.06), fr, W.at((h.u0 + h.u1) / 2 + du, h.y0 + dy), W.rot);
      for (const uu of [h.u0 - 0.02, h.u1 + 0.02]) A.put(new THREE.BoxGeometry(0.06, h.y1 - h.y0 + 0.1, T + 0.06), fr, W.at(uu, (h.y0 + h.y1) / 2), W.rot); }
    panel(u, W.b, 0, o.h);
    // skirting and cornice
    A.put(new THREE.BoxGeometry(W.b - W.a, 0.12, 0.03), mt("#6b4a35"), (() => { const p = W.at((W.a + W.b) / 2, 0.06); return k === "back" ? [p[0], p[1], p[2] + T / 2 + 0.015] : k === "front" ? [p[0], p[1], p[2] - T / 2 - 0.015] : k === "left" ? [p[0] + T / 2 + 0.015, p[1], p[2]] : [p[0] - T / 2 - 0.015, p[1], p[2]]; })() as V3, W.rot);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mt(o.ceil ?? "#f4efe4")); ceil.rotation.x = Math.PI / 2; ceil.position.set((o.x0 + o.x1) / 2, o.h, (o.z0 + o.z1) / 2); g.add(ceil);
  const shell = A.done(false); shell.traverse((m) => { (m as THREE.Mesh).castShadow = false; }); g.add(shell); g.userData.noInk = true; return g;
};
/** a ceiling LAMP you can see (emissive bowl) */
export const lamp = (A: Builder, x: number, y: number, z: number, c = "#fff1d2") => { A.cyl(0.012, 0.5, mt("#2c2c30"), x, y - 0.25, z); A.cyl(0.26, 0.14, mt("#3f6e64", 0.4), x, y - 0.55, z, [0, 0, 0], 20, 0.06); A.put(new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mt(c, 0, 2.2), [x, y - 0.62, z]); };
/** a shelf unit full of coloured jars and bottles (repeated pieces with ±5 % value, ±3° hue from a fixed seed) */
const shelfOfJars = (A: Builder, x: number, z: number, w: number, levels: number[], seed: number, rot = 0) => {
  const R = rnd(seed), cols = ["#e0533d", "#3d7ee0", "#f2b630", "#4fb06a", "#a05ad2", "#f07fb0", "#2fb8b0"];
  A.at([x, 0, z], [0, rot, 0], 1, () => { for (const y of levels) { A.box(w, 0.035, 0.32, mt("#8a5a36"), 0, y, 0, 0.01);
    for (let u = -w / 2 + 0.1; u < w / 2 - 0.08; u += 0.13 + R() * 0.06) { const c = new THREE.Color(cols[Math.floor(R() * cols.length)]).offsetHSL((R() - 0.5) * 0.02, 0, (R() - 0.5) * 0.06), h = 0.12 + R() * 0.14, r = 0.035 + R() * 0.025;
      A.cyl(r, h, mt(`#${c.getHexString()}`, 0.6), u, y + 0.018 + h / 2, (R() - 0.5) * 0.1, [0, 0, 0], 12); A.cyl(r * 0.6, 0.025, mt("#f2ede2"), u, y + 0.03 + h, 0, [0, 0, 0], 10); } }
    A.box(0.04, levels[levels.length - 1] + 0.1, 0.32, mt("#7a4c2c"), -w / 2, (levels[levels.length - 1] + 0.1) / 2, 0, 0.01); A.box(0.04, levels[levels.length - 1] + 0.1, 0.32, mt("#7a4c2c"), w / 2, (levels[levels.length - 1] + 0.1) / 2, 0, 0.01); });
};
export const poster = (g: THREE.Group, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void, w: number, h: number, p: V3, ry = 0) => {
  const W = 512, H = Math.round((W * h) / w), c = canvas(W, H), x = c.getContext("2d")!; draw(x, W, H);
  const m = new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.8, emissive: new THREE.Color("#ffffff"), emissiveMap: texOf(c), emissiveIntensity: 0.25 });
  const o = mesh(new THREE.PlaneGeometry(w, h), m, p, [0, ry, 0]); o.castShadow = false; g.add(o); return o; };
/** a wall CLOCK whose hands turn (living thing) */
const clock = (g: THREE.Group, p: V3, ry: number) => { const c = new THREE.Group(); c.position.set(...p); c.rotation.y = ry; g.add(c);
  c.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 28), mt("#3a3a40"), [0, 0, 0], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.045, 28), mt("#fbf6ea"), [0, 0, 0.003], [Math.PI / 2, 0, 0]));
  const hand = (L: number, w: number) => { const h = new THREE.Group(); h.position.z = 0.03; h.add(mesh(new THREE.BoxGeometry(w, L, 0.008), mt("#222"), [0, L / 2 - 0.02, 0])); c.add(h); return h; };
  const hh = hand(0.1, 0.018), mm = hand(0.15, 0.012); return (t: number) => { mm.rotation.z = -t * 0.105; hh.rotation.z = -t * 0.009 - 1.2; }; };
import { BENCH, BOLT, BOARD, FLASKS, FLASK40, MISSILE, DOOR, BIKE, COUNTER, PEDESTAL } from "./layout";

// ======================= THE CAN and its MIST =======================
/** a generic blue spray can with a yellow cap band and a red straw (no brand art); the nozzle points along +z */
export const makeCan = () => { const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 18), mt("#2c5fb8", 0.5), [0, 0, 0]), mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.045, 18), mt("#f2c230", 0.5), [0, 0.055, 0]),
    mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.03, 18), mt("#c9ccd2", 0.9), [0, 0.115, 0]), mesh(new THREE.BoxGeometry(0.02, 0.02, 0.025), mt("#c8362e"), [0, 0.14, 0.01]),
    mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 6), mt("#c8362e"), [0, 0.14, 0.07], [Math.PI / 2, 0, 0])); return g; };
const MIST = new THREE.MeshBasicMaterial({ color: "#f4f8ff", transparent: true, opacity: 0.55, depthWrite: false });
/** a cone of fine drops from the straw tip to a target (place-local m); k = on (0..1) */
export const makeMist = (n = 90) => { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), MIST, n), d = new THREE.Object3D(); m.userData.noInk = true; m.castShadow = false;
  const set = (from: THREE.Vector3, to: THREE.Vector3, k: number, F: number, spread = 0.14) => { m.visible = k > 0.01; if (!m.visible) return;
    const dir = to.clone().sub(from), L = dir.length(); dir.normalize(); const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3().crossVectors(dir, up).normalize(), up2 = new THREE.Vector3().crossVectors(side, dir);
    for (let i = 0; i < n; i++) { const t = ((i * 0.618 + F * 0.07) % 1), a = i * 2.4, r = spread * t * (0.4 + 0.6 * ((i * 0.37) % 1));
      d.position.copy(from).addScaledVector(dir, t * L * k).addScaledVector(side, Math.cos(a) * r).addScaledVector(up2, Math.sin(a) * r); const w = 0.006 + 0.012 * t; d.scale.setScalar(w); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
    m.instanceMatrix.needsUpdate = true; };
  return { m, set }; };
/** rust spots: orange discs on a surface that shrink as it gets clean */
const RUST = mt("#b8502a", 0.1);

// ======================= LAB (1953) =======================
export const buildLab = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.2, x1: 2.2, z0: -3.0, z1: 2.2, h: 2.8, wall: "#e8dcb8", lower: "#5a7a6a", floor: paintedWood({ base: "#8a6a42", width: 0.18, metres: 2.4, seed: 71 }),
    holes: [{ wall: "back", u0: 0.9, u1: 1.9, y0: 1.1, y1: 2.3, frame: "#6b4a35" }] }));
  const Bn = BENCH; A.box(Bn.w, Bn.top - 0.06, Bn.d - 0.06, mt("#7a4c2c"), Bn.at[0], (Bn.top - 0.06) / 2, Bn.at[1], 0.02); A.box(Bn.w + 0.06, 0.06, Bn.d, mt("#2c2c30", 0.3), Bn.at[0], Bn.top - 0.03, Bn.at[1], 0.012);
  shelfOfJars(A, 1.6, -2.85, 1.0, [0.9, 1.4], 81); lamp(A, 0.3, 2.8, -1.0, "#fff1d2");
  A.box(1.5, 1.0, 0.04, mt("#6b4a35"), BOARD[0], BOARD[1], BOARD[2] - 0.02, 0.01);
  g.add(A.done());
  // the chalkboard: tally marks drawn on a canvas, redrawn when the count changes; the name appears on "Water Displacement"
  const cv = document.createElement("canvas"); cv.width = 768; cv.height = 512; const cx = cv.getContext("2d")!, tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9), new THREE.MeshBasicMaterial({ map: tex })); board.position.set(BOARD[0], BOARD[1], BOARD[2] + 0.005); board.userData.noInk = true; g.add(board);
  let last = "";
  const drawBoard = (n: number, named: boolean) => { const key = `${n}|${named}`; if (key === last) return; last = key;
    cx.fillStyle = "#2f4a3a"; cx.fillRect(0, 0, 768, 512); cx.strokeStyle = "#f4f2ec"; cx.lineWidth = 7; cx.lineCap = "round";
    for (let i = 0; i < Math.min(n, 39); i++) { const grp = Math.floor(i / 5), k = i % 5, col = grp % 4, row = Math.floor(grp / 4), x0 = 50 + col * 175, y0 = 40 + row * 105;
      cx.beginPath(); if (k < 4) { cx.moveTo(x0 + k * 30, y0); cx.lineTo(x0 + k * 30 + 4, y0 + 80); } else { cx.moveTo(x0 - 12, y0 + 70); cx.lineTo(x0 + 110, y0 + 12); } cx.stroke(); }
    if (n >= 40) { cx.strokeStyle = "#f2c230"; cx.lineWidth = 9; cx.beginPath(); cx.arc(640, 400, 70, 0, Math.PI * 2); cx.stroke(); cx.fillStyle = "#f2c230"; cx.font = "900 84px Arial Black, Arial"; cx.textAlign = "center"; cx.fillText("40", 640, 430); }
    if (named) { cx.fillStyle = "#2f4a3a"; cx.fillRect(0, 0, 768, 512); cx.fillStyle = "#f4f2ec"; cx.font = "900 70px Arial Black, Arial"; cx.textAlign = "center"; cx.fillText("WATER", 384, 150); cx.fillText("DISPLACEMENT", 384, 250); cx.fillStyle = "#f2c230"; cx.font = "900 96px Arial Black, Arial"; cx.fillText("40th", 384, 390); }
    tex.needsUpdate = true; };
  // the rusty gear the hook sprays: a toothed disc on a stand; rust spots fade
  const gear = new THREE.Group(); gear.position.set(...BOLT); g.add(gear); const gm = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.035, 24), mt("#9aa0a8", 0.9), [0, 0, 0], [Math.PI / 2, 0, 0]); gear.add(gm);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; gear.add(mesh(new THREE.BoxGeometry(0.035, 0.035, 0.035), mt("#9aa0a8", 0.9), [Math.cos(a) * 0.125, Math.sin(a) * 0.125, 0], [0, 0, a])); }
  gear.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), mt("#5a6070", 0.6), [0, 0, 0], [Math.PI / 2, 0, 0]), mesh(new THREE.BoxGeometry(0.04, 0.12, 0.04), mt("#5a6070"), [0, -0.1, 0]));
  const rust: THREE.Mesh[] = []; for (let i = 0; i < 8; i++) { const a = i * 0.8, r = 0.04 + (i % 3) * 0.025, m = mesh(new THREE.CircleGeometry(0.025 + (i % 2) * 0.012, 12), RUST, [Math.cos(a) * r, Math.sin(a) * r, 0.019]); gear.add(m); rust.push(m); }
  // flasks: three failures that puff smoke, the 40th that glows
  const flask = (p: number[], col: string) => { const f = new THREE.Group(); f.position.set(p[0], p[1], p[2]); f.add(mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.85, roughness: 0.15 }), [0, 0.07, 0]), mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.09, 12), new THREE.MeshStandardMaterial({ color: "#e8f0f4", transparent: true, opacity: 0.7 }), [0, 0.17, 0])); g.add(f); return f; };
  const fails = FLASKS.map((p, i) => flask(p, ["#7ac86a", "#e8873a", "#a05ad2"][i]));
  const puffs = fails.map((f) => { const p = new THREE.Group(); p.position.set(f.position.x, f.position.y + 0.25, f.position.z); for (let i = 0; i < 6; i++) p.add(mesh(new THREE.SphereGeometry(0.05 + (i % 3) * 0.02, 10, 8), mt("#5a5a60"), [Math.cos(i) * 0.05, i * 0.04, Math.sin(i * 1.7) * 0.04])); g.add(p); return p; });
  const f40 = flask(FLASK40 as number[], "#4ab0e8"); f40.scale.setScalar(1.4); const halo = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: "#8fd4ff", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(FLASK40[0], FLASK40[1] + 0.1, FLASK40[2]); halo.userData.noInk = true; g.add(halo);
  const tag = sign("40", 0.24, 0.16, { bg: "#f2c230", fg: "#2c2c30" }); tag.position.set(FLASK40[0], FLASK40[1] + 0.08, FLASK40[2] + 0.15); g.add(tag);
  const glowL = new THREE.PointLight("#8fd4ff", 0, 2.5, 2); glowL.position.set(FLASK40[0], FLASK40[1] + 0.3, FLASK40[2] + 0.2); g.add(glowL);
  const can = makeCan(); g.add(can); const mist = makeMist(); g.add(mist.m);
  const pour = makeCan(); pour.visible = false;
  return { g, drawBoard, gear, rust, puffs, halo, glowL, can, mist, f40 };
};

// ======================= HANGAR (the rocket plant) =======================
export const buildHangar = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -4.0, x1: 4.0, z0: -6.5, z1: 3.0, h: 8.0, wall: "#b8c0c8", lower: "#7a8590", floor: new THREE.MeshStandardMaterial({ map: tileTex("#c8ccd0", "#bcc0c4", 6), roughness: 0.7 }),
    holes: [{ wall: "left", u0: -1.3, u1: -0.3, y0: 0, y1: 2.1, frame: "#f2c230" }] }));
  for (let i = 0; i < 5; i++) A.box(8.0, 0.25, 0.25, mt("#5a6070"), 0, 7.6, -5.5 + i * 2.0, 0.01);
  const M = MISSILE; A.cyl(M.r, M.h, mt("#d8dce2", 0.9), M.at[0], M.h / 2 + 0.4, M.at[1], [0, 0, 0], 32); A.put(new THREE.ConeGeometry(M.r, 1.4, 32), mt("#d8dce2", 0.9), [M.at[0], M.h + 0.4 + 0.7, M.at[1]]);
  A.cyl(M.r + 0.02, 0.12, mt("#2c2c30"), M.at[0], 1.6, M.at[1], [0, 0, 0], 32); A.cyl(M.r + 0.02, 0.12, mt("#2c2c30"), M.at[0], 4.4, M.at[1], [0, 0, 0], 32);
  for (const a of [0, 1.57, 3.14, 4.71]) A.box(0.04, 0.6, 0.5, mt("#c8362e"), M.at[0] + Math.cos(a) * (M.r + 0.2), 0.7, M.at[1] + Math.sin(a) * (M.r + 0.2), 0.01, [0, -a, 0]);
  A.cyl(M.r + 0.3, 0.4, mt("#5a6070"), M.at[0], 0.2, M.at[1], [0, 0, 0], 24);
  for (const x of [-2.2, 2.5]) { A.box(0.1, 5, 0.1, mt("#f2c230"), M.at[0] + x * 0.6, 2.5, M.at[1] + 0.9); }
  A.box(1.0, 0.9, 0.6, mt("#3d63a8", 0.4), 2.8, 0.45, -2.0, 0.02); A.box(0.8, 0.5, 0.5, mt("#c8362e", 0.3), 3.0, 0.25, -0.8, 0.02);
  g.add(A.done());
  const exit = sign("EXIT", 0.6, 0.22, { bg: "#2f8a5e" }); exit.position.set(-3.98, 2.35, -0.8); exit.rotation.y = Math.PI / 2; g.add(exit);
  // rust spots on the missile skin, facing the camera side (+z, −x)
  const rust: THREE.Mesh[] = []; for (let i = 0; i < 26; i++) { const a = Math.PI / 2 + 0.9 * Math.sin(i * 2.3) - 0.3, y = 0.9 + (i * 0.37 % 1) * 4.2, m = mesh(new THREE.CircleGeometry(0.07 + (i % 3) * 0.04, 14), RUST, [M.at[0] + Math.cos(a) * (M.r + 0.006), y, M.at[1] + Math.sin(a) * (M.r + 0.006)], [0, Math.PI / 2 - a, 0]); m.castShadow = false; g.add(m); rust.push(m); }
  const can = makeCan(); can.scale.setScalar(1.3); g.add(can); const mist = makeMist(120); g.add(mist.m);
  const stash = new THREE.Group(); for (let i = 0; i < 3; i++) { const c = makeCan(); c.position.set((i - 1) * 0.1, 0, 0); stash.add(c); } g.add(stash);
  return { g, rust, can, mist, stash };
};

// ======================= GARAGE (a worker's home) =======================
export const buildGarage = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -1.6, x1: 2.4, z0: -3.0, z1: 2.4, h: 2.6, wall: "#d8c8a0", lower: "#8a6a4a", floor: new THREE.MeshStandardMaterial({ color: "#a8a49c", roughness: 0.9 }),
    holes: [{ wall: "back", u0: 1.0, u1: 2.0, y0: 1.2, y1: 2.0, frame: "#4a4038" }] }));
  A.box(1.6, 0.9, 0.5, mt("#7a4c2c"), 1.4, 0.45, -2.7, 0.02); for (let i = 0; i < 5; i++) A.box(0.05, 0.25, 0.02, mt(["#c8362e", "#2c2c30", "#f2c230"][i % 3], 0.6), 0.9 + i * 0.25, 1.6, -2.98, 0.01);
  A.box(1.4, 0.8, 0.03, mt("#c8a070"), 1.4, 1.6, -2.99, 0.01);
  g.add(A.done());
  // the door on the left wall, hinged at its back edge; it swings a little on "doors"
  const door = new THREE.Group(); door.position.set(DOOR.x + 0.03, 0, DOOR.z - DOOR.w / 2); g.add(door);
  door.add(mesh(new THREE.BoxGeometry(0.05, DOOR.h, DOOR.w), mt("#c8362e", 0.2), [0, DOOR.h / 2, DOOR.w / 2]), mesh(new THREE.SphereGeometry(0.035, 10, 8), mt("#f2c230", 0.9), [0.05, 1.0, DOOR.w - 0.1]));
  for (const y of [0.35, 1.65]) door.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16, 10), mt("#5a6070", 0.8), [0.03, y, 0.02]));
  // the bike: two wheels, a frame, a chain ring
  const bike = new THREE.Group(); bike.position.set(...BIKE); bike.rotation.y = 0.35; g.add(bike);
  for (const x of [-0.45, 0.45]) { bike.add(mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 28), mt("#2c2c30"), [x, 0.32, 0])); bike.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.58, 6), mt("#c9ccd2", 0.9), [x, 0.32, 0], [0, 0, 0])); }
  bike.add(mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.75, 8), mt("#2fa36b", 0.5), [0, 0.62, 0], [0, 0, Math.PI / 2]), mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.5, 8), mt("#2fa36b", 0.5), [-0.15, 0.48, 0], [0, 0, -0.9]), mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.45, 8), mt("#2fa36b", 0.5), [0.3, 0.5, 0], [0, 0, 0.5]));
  bike.add(mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 18), mt("#b8502a"), [0, 0.32, 0.03]), mesh(new THREE.BoxGeometry(0.18, 0.03, 0.1), mt("#2c2c30"), [-0.35, 0.8, 0]));
  const can = makeCan(); g.add(can); const mist = makeMist(); g.add(mist.m);
  return { g, door, bike, can, mist };
};

// ======================= STORE (hardware) =======================
export const buildStore = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.4, z1: 2.4, h: 3.0, wall: "#e9dcb6", lower: "#3d63a8", floor: paintedWood({ base: "#9a6a42", width: 0.16, metres: 2.4, seed: 83 }),
    holes: [{ wall: "left", u0: -2.4, u1: -0.8, y0: 1.0, y1: 2.3 }] }));
  const C = COUNTER; A.box(C.w, C.top, C.d, mt("#7a4c2c"), C.at[0], C.top / 2, C.at[1], 0.02); A.box(C.w + 0.06, 0.05, C.d + 0.06, mt("#5a3a24", 0.3), C.at[0], C.top, C.at[1], 0.01);
  for (const y of [0.7, 1.2, 1.7, 2.2]) A.box(3.6, 0.04, 0.35, mt("#8a5a36"), 0.1, y, -3.2, 0.01);
  lamp(A, 1.9, 3.0, -2.4, "#fff4e0");
  g.add(A.done());
  const proto = makeCan(); const geoms: [THREE.BufferGeometry, THREE.Material, THREE.Matrix4][] = []; proto.updateMatrixWorld(true); proto.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) geoms.push([m.geometry, m.material as THREE.Material, m.matrix.clone()]); });
  const spots: THREE.Vector3[] = []; for (const y of [0.7, 1.2, 1.7, 2.2]) for (let i = 0; i < 26; i++) spots.push(new THREE.Vector3(-1.6 + i * 0.135, y + 0.12, -3.15));
  for (let i = 0; i < 18; i++) spots.push(new THREE.Vector3(C.at[0] - 0.8 + (i % 9) * 0.11, C.top + 0.12, C.at[1] + 0.1 + Math.floor(i / 9) * 0.12));
  const d = new THREE.Object3D(); for (const [geo, mat, mm] of geoms) { const im = new THREE.InstancedMesh(geo, mat, spots.length); spots.forEach((p, i) => { d.position.copy(p); d.rotation.set(0, 0, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix.clone().multiply(mm)); }); im.castShadow = false; g.add(im); }
  const sg = sign("HARDWARE", 1.6, 0.34, { bg: "#c8362e" }); sg.position.set(0.1, 2.65, -3.38); g.add(sg);
  const held = makeCan(); held.scale.setScalar(1.3); g.add(held);
  return { g, held };
};

// ======================= VAULT =======================
export const buildVault = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.6, x1: 2.6, z0: -3.2, z1: 2.4, h: 3.0, wall: "#9aa4b0", lower: "#6a7480", floor: new THREE.MeshStandardMaterial({ map: tileTex("#c8ccd0", "#b0b6bc", 6), roughness: 0.5 }) }));
  for (let i = 0; i < 10; i++) A.box(0.3, 0.2, 0.05, mt("#c9a060", 0.8), -2.3 + (i % 5) * 0.35, 0.8 + Math.floor(i / 5) * 0.3, -3.17, 0.01);
  A.cyl(1.25, 0.25, mt("#5a6070", 0.8), 0, 1.4, -3.05, [Math.PI / 2, 0, 0], 40);
  const P = PEDESTAL; A.cyl(P.r, P.top, mt("#f4f2ec", 0.3), P.at[0], P.top / 2, P.at[1], [0, 0, 0], 24); A.cyl(0.6, 0.01, mt("#c8362e"), 0, 0.006, P.at[1], [0, 0, 0], 32);
  for (const x of [-0.9, 0.9]) { A.cyl(0.03, 0.9, mt("#c9a060", 0.9), x * 0.7, 0.45, P.at[1] + 0.5); }
  A.box(1.26, 0.03, 0.03, mt("#c8362e"), 0, 0.85, P.at[1] + 0.5, 0.005);
  g.add(A.done());
  // the vault door: a thick steel disc with a wheel, hinged on its right edge; it swings shut on "locked"
  const door = new THREE.Group(); door.position.set(1.15, 1.4, -2.92); g.add(door);
  door.add(mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.22, 40), mt("#b8c0c8", 0.9), [-1.15, 0, 0], [Math.PI / 2, 0, 0]));
  const wheel = new THREE.Group(); wheel.position.set(-1.15, 0, 0.14); door.add(wheel); wheel.add(mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 24), mt("#c9a060", 0.9)));
  for (let i = 0; i < 3; i++) wheel.add(mesh(new THREE.BoxGeometry(0.62, 0.03, 0.03), mt("#c9a060", 0.9), [0, 0, 0], [0, 0, (i * Math.PI) / 3]));
  // the handwritten notebook under a glass dome
  const book = new THREE.Group(); book.position.set(P.at[0], P.top + 0.1, P.at[1]); g.add(book);
  const pg = document.createElement("canvas"); pg.width = 256; pg.height = 192; const px = pg.getContext("2d")!; px.fillStyle = "#fbf6ea"; px.fillRect(0, 0, 256, 192); px.strokeStyle = "#2c3e66"; px.lineWidth = 3;
  for (let r = 0; r < 7; r++) { px.beginPath(); px.moveTo(16, 22 + r * 24); for (let x = 16; x < 236; x += 8) px.lineTo(x, 22 + r * 24 + Math.sin(x * 0.4 + r) * 3); px.stroke(); }
  const ptex = new THREE.CanvasTexture(pg); ptex.colorSpace = THREE.SRGBColorSpace;
  book.add(mesh(new THREE.BoxGeometry(0.5, 0.035, 0.36), mt("#6b2a2a"), [0, 0, 0])); const page = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.32), new THREE.MeshBasicMaterial({ map: ptex })); page.rotation.x = -Math.PI / 2; page.position.y = 0.019; page.userData.noInk = true; book.add(page); book.rotation.x = 0.45;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#e8f4ff", transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false })); dome.position.set(P.at[0], P.top, P.at[1]); dome.userData.noInk = true; g.add(dome);
  return { g, door, wheel, book };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
