// Teflon short · THE SETS: five places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { BENCH, TANK, TANK_H, TANK_R, RIG, PILE, STOVE, PAN, PIPE, DOCK, COUNTER } from "./layout";

/** a strand of gum between two points */
export const makeStrand = (c = "#f27fae") => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), mt(c, 0.3)); m.castShadow = false;
  const set = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const d = b.clone().sub(a), L = d.length(); m.visible = L > 0.02 && r > 0.001; if (!m.visible) return; m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  return { m, set }; };
/** a steel gas tank: body, shoulder, valve; the valve cap comes off when it is opened. Origin = bottom centre. */
export const makeTank = () => { const g = new THREE.Group(), steel = mt("#9aa4b0", 0.85);
  g.add(mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H - 0.08, 20), steel, [0, (TANK_H - 0.08) / 2, 0]), mesh(new THREE.SphereGeometry(TANK_R, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), steel, [0, TANK_H - 0.08, 0]),
    mesh(new THREE.CylinderGeometry(TANK_R + 0.004, TANK_R + 0.004, 0.05, 20), mt("#2f8a5e", 0.4), [0, 0.18, 0]));
  const cap = new THREE.Group(); cap.position.set(0, TANK_H - 0.02, 0); g.add(cap);
  cap.add(mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 10), mt("#c9a060", 0.9), [0, 0, 0]), mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 12), mt("#c8362e", 0.4), [0, 0.03, 0]));
  return { g, cap }; };
const POWDER = mt("#fbfbf8", 0.1, 0.15);

// ======================= LAB (DuPont, 1938) =======================
export const buildLab = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.2, x1: 2.4, z0: -3.0, z1: 2.2, h: 2.8, wall: "#dfe4d8", lower: "#4a6a7a", floor: new THREE.MeshStandardMaterial({ map: tileTex("#d8d4cc", "#b8b4ac", 8), roughness: 0.8 }),
    holes: [{ wall: "back", u0: 1.0, u1: 2.0, y0: 1.1, y1: 2.3, frame: "#5a6070" }] }));
  const Bn = BENCH; A.box(Bn.w, Bn.top - 0.06, Bn.d - 0.06, mt("#5a3a24"), Bn.at[0], (Bn.top - 0.06) / 2, Bn.at[1], 0.02); A.box(Bn.w + 0.06, 0.06, Bn.d, mt("#2c2c30", 0.3), Bn.at[0], Bn.top - 0.03, Bn.at[1], 0.012);
  // a rack of more tanks on the left wall, the test rig (a box with a coil and a dial)
  for (let i = 0; i < 4; i++) { A.cyl(0.09, 1.0, mt("#9aa4b0", 0.85), -1.95, 0.5, -2.6 + i * 0.25, [0, 0, 0], 16); A.cyl(0.092, 0.05, mt("#2f8a5e", 0.4), -1.95, 0.55, -2.6 + i * 0.25, [0, 0, 0], 16); }
  A.box(0.34, 0.3, 0.26, mt("#e8e0d0", 0.2), RIG[0], RIG[1] + 0.15, RIG[2], 0.02); A.cyl(0.06, 0.012, mt("#fbf6ea"), RIG[0], RIG[1] + 0.2, RIG[2] + 0.135, [Math.PI / 2, 0, 0], 16);
  shelfOfJars(A, 0.2, -2.85, 1.2, [1.35, 1.8], 47); lamp(A, 0.2, 2.8, -1.4, "#fff1d2");
  g.add(A.done());
  const tick = clock(g, [-0.8, 2.2, -2.93], 0);
  poster(g, (x, W, H) => { x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H); x.fillStyle = "#2F5FA8"; x.fillRect(0, 0, W, H * 0.28); x.fillStyle = "#fbf6ea"; x.font = `900 ${H * 0.2}px Arial Black, Arial`; x.textAlign = "center"; x.fillText("APRIL", W / 2, H * 0.22);
    x.fillStyle = "#2c2c30"; x.font = `900 ${H * 0.38}px Arial Black, Arial`; x.fillText("1938", W / 2, H * 0.72); x.strokeStyle = "#2c2c30"; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); }, 0.45, 0.55, [-1.3, 1.75, -2.93]);
  const tank = makeTank(); g.add(tank.g);
  const hose = mesh(new THREE.CylinderGeometry(0.01, 0.01, 1, 8), mt("#2c2c30")); g.add(hose);
  // the powder: a pile (flattened dome) and a pouring stream
  const pile = mesh(new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), POWDER, [PILE[0], PILE[1], PILE[2]]); g.add(pile);
  const stream = makeStrand("#fbfbf8"); g.add(stream.m); const flakes = new THREE.Group(); for (let i = 0; i < 10; i++) flakes.add(mesh(new THREE.SphereGeometry(0.012, 6, 5), POWDER, [0, 0, 0])); g.add(flakes);
  // the tests: a dropper, glue bottle, acid beaker; beads of water that roll off
  const glue = new THREE.Group(); glue.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 12), mt("#f4f2ec"), [0, 0.06, 0]), mesh(new THREE.ConeGeometry(0.02, 0.05, 10), mt("#f2c230"), [0, 0.145, 0])); g.add(glue);
  const beaker = new THREE.Group(); beaker.add(mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.11, 14), new THREE.MeshStandardMaterial({ color: "#e8f4f4", transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }), [0, 0.055, 0]), mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.07, 14), mt("#7ad84a", 0.3, 0.5), [0, 0.04, 0])); g.add(beaker);
  const dropper = mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.12, 8), mt("#e8f4f4", 0.6)); g.add(dropper);
  const beads = [0, 1, 2, 3].map((i) => { const b = mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshStandardMaterial({ color: ["#4ab0e8", "#4ab0e8", "#f2c230", "#7ad84a"][i], roughness: 0.1, transparent: true, opacity: 0.85 })); g.add(b); return b; });
  return { g, tank, hose, pile, stream, flakes, glue, beaker, dropper, beads, tick };
};

// ======================= KITCHEN (the engineer's home) =======================
export const buildKitchen = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.2, x1: 2.2, z0: -3.0, z1: 2.2, h: 2.7, wall: "#f2e2b8", lower: "#3d8a8a", floor: new THREE.MeshStandardMaterial({ map: tileTex("#f4f2ec", "#3d8a8a", 10), roughness: 0.7 }),
    holes: [{ wall: "back", u0: -1.7, u1: -0.8, y0: 1.2, y1: 2.2, frame: "#f4f2ec" }] }));
  const S = STOVE; A.box(S.w, S.top - 0.04, S.d, mt("#f4f2ec", 0.4), S.at[0], (S.top - 0.04) / 2, S.at[1], 0.02); A.box(S.w + 0.04, 0.04, S.d + 0.04, mt("#2c2c30", 0.5), S.at[0], S.top - 0.02, S.at[1], 0.01);
  for (const x of [-0.45, 0.05, 0.55]) A.cyl(0.11, 0.015, mt("#3a3a40", 0.5), x, S.top + 0.005, S.at[1], [0, 0, 0], 20);
  for (let i = 0; i < 4; i++) A.cyl(0.025, 0.03, mt("#2c2c30"), -0.6 + i * 0.4, 0.75, S.at[1] + S.d / 2 + 0.01, [Math.PI / 2, 0, 0], 10);
  A.box(1.2, 0.03, 0.28, mt("#8a5a36"), 1.1, 1.6, -2.85, 0.01); for (let i = 0; i < 4; i++) A.cyl(0.07, 0.16, mt(["#e8873a", "#3d63a8", "#f2c230", "#c8362e"][i], 0.4), 0.7 + i * 0.27, 1.7, -2.85, [0, 0, 0], 14);
  for (let i = 0; i < 3; i++) A.cyl(0.13, 0.02, mt("#3a3a40", 0.6), 1.3 + i * 0.3, 1.25, -2.93, [Math.PI / 2, 0, 0], 20);
  lamp(A, 0.0, 2.7, -1.3, "#fff1d2");
  g.add(A.done());
  const tick = clock(g, [0.4, 2.15, -2.93], 0);
  // the pan (handle towards −x) and the egg (it slides)
  const pan = new THREE.Group(); pan.position.set(...PAN); pan.scale.setScalar(1.6); g.add(pan);
  pan.add(mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.04, 28), mt("#2c2c30", 0.6), [0, 0.02, 0]), mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.005, 28), mt("#3a3e48", 0.9), [0, 0.04, 0]), mesh(new THREE.BoxGeometry(0.22, 0.025, 0.035), mt("#5a3a24"), [-0.28, 0.04, 0], [0, 0, -0.15]));
  const egg = new THREE.Group(); pan.add(egg); egg.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 20), mt("#fbfbf8"), [0, 0.046, 0]), mesh(new THREE.SphereGeometry(0.03, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mt("#f2b630", 0.3, 0.2), [0.01, 0.05, 0.005]));
  const brush = new THREE.Group(); brush.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 8), mt("#8a5a36"), [0, 0.07, 0]), mesh(new THREE.BoxGeometry(0.04, 0.03, 0.012), mt("#fbfbf8"), [0, -0.005, 0])); g.add(brush);
  return { g, pan, egg, brush, tick };
};

// ======================= PLANT (the Manhattan Project) =======================
export const buildPlant = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.8, x1: 2.8, z0: -3.4, z1: 2.2, h: 3.6, wall: "#a8b0a0", lower: "#5a6458", floor: new THREE.MeshStandardMaterial({ map: tileTex("#9aa094", "#8a9084", 6), roughness: 0.85 }) }));
  const P = PIPE; A.cyl(P.r, 5.4, mt("#c9ccd2", 0.85), 0, P.y, P.z, [0, 0, Math.PI / 2], 24);
  A.cyl(P.r + 0.06, 0.05, mt("#7a8088", 0.8), P.flangeX - 0.03, P.y, P.z, [0, 0, Math.PI / 2], 24); A.cyl(P.r + 0.06, 0.05, mt("#7a8088", 0.8), P.flangeX + 0.03, P.y, P.z, [0, 0, Math.PI / 2], 24);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; A.cyl(0.012, 0.14, mt("#3a3a40", 0.7), P.flangeX, P.y + Math.cos(a) * (P.r + 0.04), P.z + Math.sin(a) * (P.r + 0.04), [0, 0, Math.PI / 2], 6); }
  for (const y of [2.3, 2.8]) A.cyl(0.11, 5.4, mt("#b8902c", 0.7), 0, y, -3.2, [0, 0, Math.PI / 2], 16);
  for (const x of [-1.6, 1.6]) A.cyl(0.1, 3.6, mt("#7a8088", 0.7), x, 1.8, -3.2, [0, 0, 0], 16);
  A.box(0.6, 0.9, 0.4, mt("#5a6070", 0.5), -2.2, 0.45, -2.4, 0.02); A.cyl(0.1, 0.02, mt("#fbf6ea"), -2.2, 0.75, -2.19, [Math.PI / 2, 0, 0], 16);
  lamp(A, 0.2, 3.6, -1.4, "#fff4e0");
  g.add(A.done());
  const sg = sign("DANGER\nKEEP SEALED", 1.0, 0.42, { bg: "#f2c230", fg: "#1a1414", border: "#1a1414" }); sg.position.set(-0.8, 1.95, -3.38); g.add(sg);
  // the white gasket ring that slides onto the flange
  const gasket = mesh(new THREE.TorusGeometry(P.r + 0.06, 0.045, 10, 28), mt("#ffffff", 0.2, 0.45), [P.flangeX, P.y, P.z], [0, Math.PI / 2, 0]); g.add(gasket);
  return { g, gasket };
};

// ======================= RIVER (a dock, a line) =======================
export const buildRiver = () => {
  const g = new THREE.Group(), A = new Builder();
  // painted backdrop: sky, far hills, trees
  const bc = document.createElement("canvas"); bc.width = 1024; bc.height = 512; const bx = bc.getContext("2d")!; const gr = bx.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#5aa0e8"); gr.addColorStop(0.7, "#cfe6f8"); bx.fillStyle = gr; bx.fillRect(0, 0, 1024, 512);
  bx.fillStyle = "#6aa86a"; bx.beginPath(); bx.moveTo(0, 400); for (let x = 0; x <= 1024; x += 32) bx.lineTo(x, 360 + 30 * Math.sin(x * 0.01) + 15 * Math.sin(x * 0.037)); bx.lineTo(1024, 512); bx.lineTo(0, 512); bx.fill();
  bx.fillStyle = "#3f7a4a"; for (let i = 0; i < 18; i++) { const x = i * 60 + 10, y = 390 + 10 * Math.sin(i); bx.beginPath(); bx.arc(x, y, 28 + (i % 3) * 6, 0, Math.PI * 2); bx.fill(); }
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 9, 48, 1, true, Math.PI * 0.6, Math.PI * 0.8), new THREE.MeshBasicMaterial({ map: bt, side: THREE.BackSide })); back.position.set(0, 3.0, 2); back.userData.noInk = true; g.add(back);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: "#3a86b8", roughness: 0.25, metalness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.set(0, 0.0, -8); water.userData.noInk = true; g.add(water);
  const shore = new THREE.Mesh(new THREE.PlaneGeometry(40, 8), mt("#6aa86a")); shore.rotation.x = -Math.PI / 2; shore.position.set(0, 0.01, 5); g.add(shore);
  const D = DOCK; for (let z = D.z0; z < D.z1; z += 0.22) A.box(D.x1 - D.x0, 0.05, 0.2, mt(z * 7 % 2 > 1 ? "#9a6a42" : "#8a5a36"), 0, D.y, z + 0.1, 0.01);
  for (const x of [D.x0 + 0.05, D.x1 - 0.05]) for (const z of [D.z0 + 0.1, 0, D.z1 - 0.1]) A.cyl(0.06, 1.2, mt("#6b4a35"), x, D.y - 0.5, z, [0, 0, 0], 10);
  A.box(0.45, 0.25, 0.3, mt("#3d63a8", 0.3), 0.6, D.y + 0.15, -0.6, 0.02);
  g.add(A.done());
  const rod = mesh(new THREE.CylinderGeometry(0.014, 0.024, 1.6, 8), mt("#6b4a35", 0.4)); g.add(rod);
  const line = makeStrand("#fbfbf8"); g.add(line.m); const bob = mesh(new THREE.SphereGeometry(0.035, 12, 8), mt("#c8362e", 0.4)); g.add(bob);
  const rings = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.12, 24), new THREE.MeshBasicMaterial({ color: "#d8ecf8", transparent: true, opacity: 0.6 })); r.rotation.x = -Math.PI / 2; r.userData.noInk = true; g.add(r); return r; });
  return { g, rod, line, bob, rings };
};

// ======================= SHOP (pans) =======================
export const buildShop = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.4, z1: 2.4, h: 3.0, wall: "#f2e8d0", lower: "#c8362e", floor: paintedWood({ base: "#9a6a42", width: 0.16, metres: 2.4, seed: 63 }),
    holes: [{ wall: "left", u0: -2.4, u1: -0.8, y0: 1.0, y1: 2.3 }] }));
  const C = COUNTER; A.box(C.w, C.top, C.d, mt("#7a4c2c"), C.at[0], C.top / 2, C.at[1], 0.02); A.box(C.w + 0.06, 0.05, C.d + 0.06, mt("#5a3a24", 0.3), C.at[0], C.top, C.at[1], 0.01);
  for (const y of [0.7, 1.25, 1.8, 2.35]) A.box(3.6, 0.04, 0.35, mt("#8a5a36"), 0.1, y, -3.2, 0.01);
  lamp(A, 0.3, 3.0, -1.2, "#fff4e0");
  g.add(A.done());
  const sg = sign("NON-STICK!", 1.6, 0.34, { bg: "#c8362e" }); sg.position.set(0.1, 2.72, -3.38); g.add(sg);
  // a wall of pans, standing on edge (instanced: body + handle)
  const body = new THREE.CylinderGeometry(0.14, 0.12, 0.035, 22), handle = new THREE.BoxGeometry(0.03, 0.18, 0.02);
  const spots: THREE.Vector3[] = []; for (const y of [0.7, 1.25, 1.8, 2.35]) for (let i = 0; i < 11; i++) spots.push(new THREE.Vector3(-1.45 + i * 0.32, y + 0.16, -3.12));
  const ib = new THREE.InstancedMesh(body, mt("#2c2c30", 0.6), spots.length), ih = new THREE.InstancedMesh(handle, mt("#c8362e", 0.3), spots.length), d = new THREE.Object3D();
  spots.forEach((p, i) => { d.position.copy(p); d.rotation.set(Math.PI / 2, 0, 0); d.updateMatrix(); ib.setMatrixAt(i, d.matrix); d.position.set(p.x, p.y - 0.22, p.z + 0.01); d.rotation.set(0, 0, 0); d.updateMatrix(); ih.setMatrixAt(i, d.matrix); });
  ib.castShadow = ih.castShadow = false; g.add(ib, ih);
  // boxes of pans on the counter and the pan each buyer grabs
  for (let i = 0; i < 4; i++) { const b = mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), mt(i % 2 ? "#f2c230" : "#c8362e"), [C.at[0] - 0.55 + (i % 2) * 0.05, C.top + 0.04 + i * 0.08, C.at[1] + 0.05]); g.add(b); }
  const held = [0, 1].map(() => { const p = new THREE.Group(); p.add(mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.035, 22), mt("#2c2c30", 0.6), [0, 0, 0], [Math.PI / 2, 0, 0]), mesh(new THREE.BoxGeometry(0.03, 0.18, 0.02), mt("#c8362e", 0.3), [0, -0.22, 0.01])); g.add(p); return p; });
  return { g, held };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
