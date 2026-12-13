// Microwave short · THE SETS: four places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
const poster = (g: THREE.Group, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void, w: number, h: number, p: V3, ry = 0) => {
  const W = 512, H = Math.round((W * h) / w), c = canvas(W, H), x = c.getContext("2d")!; draw(x, W, H);
  const m = new THREE.MeshStandardMaterial({ map: texOf(c), roughness: 0.8, emissive: new THREE.Color("#ffffff"), emissiveMap: texOf(c), emissiveIntensity: 0.25 });
  const o = mesh(new THREE.PlaneGeometry(w, h), m, p, [0, ry, 0]); o.castShadow = false; g.add(o); return o; };
/** a wall CLOCK whose hands turn (living thing) */
const clock = (g: THREE.Group, p: V3, ry: number) => { const c = new THREE.Group(); c.position.set(...p); c.rotation.y = ry; g.add(c);
  c.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 28), mt("#3a3a40"), [0, 0, 0], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.045, 28), mt("#fbf6ea"), [0, 0, 0.003], [Math.PI / 2, 0, 0]));
  const hand = (L: number, w: number) => { const h = new THREE.Group(); h.position.z = 0.03; h.add(mesh(new THREE.BoxGeometry(w, L, 0.008), mt("#222"), [0, L / 2 - 0.02, 0])); c.add(h); return h; };
  const hh = hand(0.1, 0.018), mm = hand(0.15, 0.012); return (t: number) => { mm.rotation.z = -t * 0.105; hh.rotation.z = -t * 0.009 - 1.2; }; };
import { BENCH, MAG, EGG, MOL, OVEN, SCALE, COUNTER, MICRO } from "./layout";

// ---------------- the hero object, reused in the diner and the kitchen ----------------
/** the 1947 microwave oven: a tall steel cabinet with a dark glass door, dials, top vents and the cooling pipes at the back. Origin = centre of the base. */
export const bigOven = () => { const g = new THREE.Group(), A = new Builder(), W = OVEN.w, D = OVEN.d, H = OVEN.h, steel = mt("#c9ced4", 0.7), dark = mt("#2c3a46", 0.9);
  A.box(W, H, D, steel, 0, H / 2, 0, 0.03);
  A.box(W * 0.72, H * 0.34, 0.02, mt("#9aa3ab", 0.6), -0.04, H * 0.58, D / 2 + 0.01, 0.02); A.box(W * 0.6, H * 0.25, 0.022, dark, -0.04, H * 0.58, D / 2 + 0.012, 0.01);
  A.box(0.04, H * 0.2, 0.05, mt("#e8eaee", 0.9), W * 0.3, H * 0.58, D / 2 + 0.035, 0.01);
  for (let i = 0; i < 3; i++) { A.cyl(0.05, 0.03, mt("#2a2a30", 0.5), -0.25 + i * 0.22, H * 0.86, D / 2 + 0.015, [Math.PI / 2, 0, 0], 18); A.box(0.012, 0.05, 0.012, mt("#f2b630"), -0.25 + i * 0.22, H * 0.86 + 0.02, D / 2 + 0.035); }
  for (let i = 0; i < 5; i++) A.box(W * 0.7, 0.015, 0.02, mt("#7c858e"), 0, H * 0.2 + i * 0.05, D / 2 + 0.005);
  for (let i = 0; i < 4; i++) A.box(0.03, 0.02, D * 0.8, mt("#7c858e"), -0.27 + i * 0.18, H + 0.01, 0);
  for (const x of [-0.25, 0.25]) { A.cyl(0.03, H * 0.8, mt("#b87333", 0.8), x, H * 0.45, -D / 2 - 0.05, [0, 0, 0], 12); A.cyl(0.03, 0.12, mt("#b87333", 0.8), x, H * 0.85, -D / 2 - 0.0, [Math.PI / 2, 0, 0], 12); }
  A.box(W + 0.06, 0.06, D + 0.06, mt("#5d646b", 0.5), 0, 0.03, 0, 0.01);
  g.add(A.done());
  const glow = mesh(new THREE.PlaneGeometry(W * 0.56, H * 0.21), new THREE.MeshStandardMaterial({ color: "#ffcf7a", emissive: new THREE.Color("#ffb44a"), emissiveIntensity: 0.0 }), [-0.04, H * 0.58, D / 2 + 0.025]); glow.castShadow = false; g.add(glow);
  return { g, glow: glow.material as THREE.MeshStandardMaterial };
};
/** popcorn pieces: lumpy white-cream blobs (one geometry for the instanced snow) */
const popGeo = () => { const g = new THREE.IcosahedronGeometry(0.022, 1), p = g.attributes.position, R = rnd(5);
  for (let i = 0; i < p.count; i++) { const k = 0.75 + R() * 0.5; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k); } g.computeVertexNormals(); return g; };

// ======================= LAB (the radar lab) =======================
export const POPS = 420;
export const buildLab = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -4, x1: 4, z0: -4.5, z1: 3.6, h: 3.2, wall: "#dfe3ea", lower: "#5b7896", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#ece6d6", "#b4c6d8"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.7 }),
    holes: [{ wall: "back", u0: -3.2, u1: -1.4, y0: 1.0, y1: 2.6 }, { wall: "left", u0: -1.7, u1: -0.2, y0: 0, y1: 2.2, frame: "#6b4a35" }] }));
  // the bench island: grey-green cabinets, black top
  A.box(BENCH.w, BENCH.top - 0.06, BENCH.d - 0.06, mt("#4f7a6a"), BENCH.at[0], (BENCH.top - 0.06) / 2, BENCH.at[1], 0.02);
  A.box(BENCH.w + 0.06, 0.06, BENCH.d, mt("#2f3a40", 0.5), BENCH.at[0], BENCH.top - 0.03, BENCH.at[1], 0.012);
  for (let i = 0; i < 4; i++) { const x = BENCH.at[0] - 0.9 + i * 0.6; A.box(0.5, 0.28, 0.01, mt("#5f8d7c"), x, 0.5, BENCH.at[1] + BENCH.d / 2 - 0.02, 0.01); A.box(0.18, 0.025, 0.03, mt("#d8dbe0", 0.8), x, 0.56, BENCH.at[1] + BENCH.d / 2, 0.008); }
  const T = BENCH.top;
  // THE MAGNETRON (hero): a copper drum with cooling fins on a dark base, a waveguide horn towards −x, cables to the wall
  const [mx, mz] = MAG.at;
  A.box(0.42, 0.08, 0.36, mt("#3a3f46", 0.6), mx, T + 0.04, mz, 0.015);
  A.cyl(MAG.r, MAG.h * 0.7, mt("#c8743a", 0.85), mx, T + 0.08 + MAG.h * 0.35, mz, [0, 0, 0], 28);
  for (let i = 0; i < 7; i++) A.cyl(MAG.r * 1.35, 0.012, mt("#d98c4a", 0.85), mx, T + 0.1 + i * 0.03, mz, [0, 0, 0], 28);
  A.cyl(0.05, 0.1, mt("#8a8f96", 0.8), mx, T + 0.08 + MAG.h * 0.7 + 0.05, mz, [0, 0, 0], 14);
  A.box(0.24, 0.07, 0.1, mt("#9aa3ab", 0.8), mx - 0.2, MAG.horn[1], mz, 0.01); A.box(0.06, 0.13, 0.16, mt("#9aa3ab", 0.8), MAG.horn[0] + 0.03, MAG.horn[1], mz, 0.01);
  for (let i = 0; i < 3; i++) A.cyl(0.012, 1.6, mt(["#d8342c", "#2a2a30", "#f2b630"][i], 0.3), mx + 0.1 + i * 0.03, T + 0.2, mz - 0.9, [Math.PI / 2 - 0.25, 0, 0], 8);
  // the radar dish on its stand (back right), oscilloscopes, a rack of tubes
  A.cyl(0.05, 1.4, mt("#5d646b", 0.6), 2.6, 0.7, -3.5); A.box(0.6, 0.06, 0.6, mt("#5d646b", 0.6), 2.6, 0.03, -3.5);
  A.put(new THREE.SphereGeometry(0.85, 28, 12, 0, Math.PI * 2, 0, 0.75), mt("#dfe3e8", 0.7), [2.6, 1.55, -3.3], [Math.PI / 2 + 0.35, 0, 0]);
  A.cyl(0.02, 0.7, mt("#8a8f96", 0.8), 2.6, 1.75, -3.05, [Math.PI / 2 + 0.35, 0, 0], 8);
  A.box(0.5, 0.36, 0.38, mt("#3d4a58", 0.4), -0.95, T + 0.18, -2.15, 0.02); A.box(0.3, 0.22, 0.01, mt("#1a2a20"), -0.95, T + 0.2, -1.955, 0.01);
  for (let i = 0; i < 4; i++) A.cyl(0.02, 0.02, mt(["#d8342c", "#f2b630", "#4fb06a", "#e8eaee"][i]), -1.12 + i * 0.1, T + 0.05, -1.955, [Math.PI / 2, 0, 0], 10);
  shelfOfJars(A, 1.6, -4.25, 2.4, [1.05, 1.5, 1.95], 31);
  shelfOfJars(A, 3.8, 0.6, 1.6, [0.9, 1.35], 37, -Math.PI / 2);
  A.box(1.4, 1.0, 0.03, mt("#c99a5e"), -3.95, 1.55, -2.9, 0.01, [0, Math.PI / 2, 0]);
  for (let i = 0; i < 7; i++) A.box(0.18, 0.2, 0.005, mt(["#f6f0e0", "#f2d64a", "#a6dcf0"][i % 3]), -3.92, 1.3 + (i % 2) * 0.45, -3.4 + i * 0.16, 0, [0, Math.PI / 2, (i % 3 - 1) * 0.08]);
  lamp(A, -1.2, 3.2, -1.2); lamp(A, 1.4, 3.2, -1.2);
  g.add(A.done());
  // the glowing core of the magnetron (living: it pulses), the scope trace (living), signs, clock
  const core = mesh(new THREE.SphereGeometry(0.05, 16, 10), new THREE.MeshStandardMaterial({ color: "#ffb15a", emissive: new THREE.Color("#ff7a1a"), emissiveIntensity: 2.2 }), [MAG.horn[0] - 0.005, MAG.horn[1], mz]); core.castShadow = false; g.add(core);
  const coreM = core.material as THREE.MeshStandardMaterial;
  live.push((F) => { coreM.emissiveIntensity = 2.0 + 0.6 * Math.sin(F * 0.5) + 0.3 * Math.sin(F * 1.37); });
  const scopeC = canvas(256, 192), scopeT = texOf(scopeC), scope = mesh(new THREE.PlaneGeometry(0.28, 0.2), new THREE.MeshStandardMaterial({ map: scopeT, emissive: new THREE.Color("#ffffff"), emissiveMap: scopeT, emissiveIntensity: 1.1 }), [-0.95, T + 0.2, -1.948]); scope.castShadow = false; g.add(scope);
  live.push((F) => { const x = scopeC.getContext("2d")!; x.fillStyle = "#0e2416"; x.fillRect(0, 0, 256, 192); x.strokeStyle = "#7dff9a"; x.lineWidth = 6; x.beginPath();
    for (let i = 0; i <= 64; i++) { const u = i / 64, y = 96 + 55 * Math.sin(u * 14 - F * 0.4) * Math.exp(-((u - 0.5) ** 2) * 3); i ? x.lineTo(u * 256, y) : x.moveTo(0, y); } x.stroke(); scopeT.needsUpdate = true; });
  const s1 = sign("RADAR LAB", 1.5, 0.34); s1.position.set(1.6, 2.5, -4.42); g.add(s1);
  const s2 = sign("DANGER\nHIGH VOLTAGE", 0.7, 0.42, { bg: "#f4c430", fg: "#1a1a1a", border: "#1a1a1a" }); s2.position.set(0.45, 1.75, -4.42); g.add(s2);
  live.push(((tk) => (F: number) => tk(F / 30 + 600))(clock(g, [-2.3, 2.75, -4.43], 0)));
  // ---- props ----
  // the candy bar: a red wrapper with the chocolate end hanging out of it; `melt` bends and stretches the end
  const bar = new THREE.Group(); g.add(bar); bar.scale.setScalar(1.3);
  bar.add(mesh(new THREE.BoxGeometry(0.13, 0.05, 0.022), mt("#d8342c", 0.4), [0, 0.035, 0]), mesh(new THREE.BoxGeometry(0.135, 0.012, 0.024), mt("#f4c430"), [0, 0.035, 0]));
  const choc = new THREE.Group(); choc.position.set(0, 0.01, 0); bar.add(choc);
  const chocM = mesh(new THREE.BoxGeometry(0.11, 0.06, 0.018), mt("#6b3a1e", 0.5), [0, -0.03, 0]); choc.add(chocM);
  const drips = Array.from({ length: 5 }, () => { const d = mesh(new THREE.SphereGeometry(0.009, 10, 8), mt("#6b3a1e", 0.6)); d.scale.set(1, 1.6, 1); g.add(d); return d; });
  // the popcorn bag (paper, red and white stripes) and the popcorn itself (instanced)
  const bag = new THREE.Group(); g.add(bag);
  bag.add(mesh(new THREE.BoxGeometry(0.1, 0.16, 0.07), mt("#f7f1e6"), [0, 0.08, 0])); for (let i = 0; i < 3; i++) bag.add(mesh(new THREE.BoxGeometry(0.02, 0.16, 0.072), mt("#d8342c"), [-0.03 + i * 0.03, 0.08, 0]));
  const pops = new THREE.InstancedMesh(popGeo(), mt("#fff3cf"), POPS); pops.castShadow = false; g.add(pops);
  // the egg, its shell pieces and the splats it leaves
  const egg = mesh(new THREE.SphereGeometry(EGG.r, 22, 16), mt("#f6eee0", 0.3), [EGG.at[0], T + EGG.r * 1.25, EGG.at[1]]); egg.scale.set(1, 1.25, 1); g.add(egg);
  const shell = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.02), mt("#f6eee0"), 14); shell.castShadow = false; g.add(shell);
  const splatGeo = new THREE.CircleGeometry(1, 20), splats: THREE.Mesh[] = [];
  const SPL: [number, number, number, number, number, number][] = [[EGG.at[0], T + 0.002, EGG.at[1], 0.12, -Math.PI / 2, 0], [EGG.at[0] - 0.35, T + 0.002, EGG.at[1] + 0.2, 0.05, -Math.PI / 2, 0], [EGG.at[0] + 0.28, T + 0.002, EGG.at[1] - 0.15, 0.06, -Math.PI / 2, 0], [EGG.at[0] + 0.1, T + 0.002, EGG.at[1] + 0.28, 0.04, -Math.PI / 2, 0]];
  for (const [x, y, z, r, rx] of SPL) { const s = new THREE.Mesh(splatGeo, mt("#f2c230", 0.6)); s.position.set(x, y, z); s.rotation.x = rx; s.scale.setScalar(r); s.visible = false; s.userData.noInk = true; g.add(s); splats.push(s);
    const w = new THREE.Mesh(splatGeo, mt("#fbf6ea", 0.4)); w.position.set(x, y - 0.001, z); w.rotation.x = rx; w.scale.setScalar(r * 1.5); w.visible = false; w.userData.noInk = true; g.add(w); splats.push(w); }
  return { g, live, bar, choc, drips, bag, pops, egg, shell, splats };
};

// ======================= MACRO (inside the food: water molecules) =======================
export const buildMacro = () => {
  const g = new THREE.Group(), live: ((F: number) => void)[] = [];
  const floorM = new THREE.MeshStandardMaterial({ color: "#f3e4c8", roughness: 0.95 }), floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorM); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const cycM = new THREE.MeshStandardMaterial({ color: "#7fb2e8", side: THREE.BackSide, roughness: 1 }), cyc = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 30, 64, 1, true), cycM); cyc.position.set(0, 14, 0); g.add(cyc); cyc.userData.noInk = true;
  // water molecules: a red oxygen ball with two white hydrogen ears (104°), each one a group that flips with the wave
  const mols: { o: THREE.Group; i: number; j: number }[] = [], N = MOL.n, oM = mt("#e0533d", 0.4), hM = mt("#f7f5f0", 0.4);
  for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const o = new THREE.Group(), x = (i - (N - 1) / 2) * MOL.pitch, z = -j * MOL.pitch * 1.1;
    o.position.set(x, MOL.r + 0.05 + (j % 2) * 0.12, z); o.add(mesh(new THREE.SphereGeometry(MOL.r, 24, 16), oM));
    for (const s of [-1, 1]) o.add(mesh(new THREE.SphereGeometry(MOL.r * 0.58, 20, 14), hM, [s * MOL.r * 0.95 * Math.sin(0.91), MOL.r * 0.95 * Math.cos(0.91), 0]));
    g.add(o); mols.push({ o, i, j }); }
  // the invisible wave made visible: a string of glowing beads running along +x
  const BEADS = 70, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshStandardMaterial({ color: "#bfe8ff", emissive: new THREE.Color("#7fd0ff"), emissiveIntensity: 1.6 }), BEADS); beads.castShadow = false; g.add(beads);
  const dummy = new THREE.Object3D();
  live.push((F) => { for (let k = 0; k < BEADS; k++) { const x = -4 + (k / BEADS) * 8; dummy.position.set(x, 1.4 + 0.35 * Math.sin(x * 2.2 - F * 0.35), 0.9); dummy.updateMatrix(); beads.setMatrixAt(k, dummy.matrix); } beads.instanceMatrix.needsUpdate = true; });
  return { g, live, mols, beads, floorM, cycM, oM };
};

// ======================= DINER (1947) =======================
export const buildDiner = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.5, x1: 3.5, z0: -3.2, z1: 3.4, h: 3.0, wall: "#cdeee0", lower: "#c8362e", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#f4efe4", "#c8362e"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.6 }),
    holes: [{ wall: "left", u0: -2.6, u1: -0.6, y0: 1.0, y1: 2.4 }] }));
  // counter with stools (left), shelves of pies and cups (back), the floor scale under the oven
  A.box(0.6, 1.0, 2.6, mt("#e8eaee", 0.6), -2.9, 0.5, 0.2, 0.02); A.box(0.7, 0.05, 2.7, mt("#c8362e", 0.4), -2.9, 1.02, 0.2, 0.01);
  for (let i = 0; i < 4; i++) { A.cyl(0.03, 0.6, mt("#c9ced4", 0.8), -2.35, 0.3, -0.8 + i * 0.65, [0, 0, 0], 10); A.cyl(0.17, 0.08, mt("#c8362e", 0.3), -2.35, 0.64, -0.8 + i * 0.65, [0, 0, 0], 20); }
  A.box(2.2, 0.04, 0.3, mt("#8a5a36"), -1.6, 1.6, -3.05, 0.01); A.box(2.2, 0.04, 0.3, mt("#8a5a36"), -1.6, 2.1, -3.05, 0.01);
  for (let i = 0; i < 7; i++) { A.cyl(0.11, 0.05, mt(["#e0a050", "#d8342c", "#f2d64a"][i % 3]), -2.5 + i * 0.3, 1.645, -3.0, [0, 0, 0], 18); A.cyl(0.045, 0.08, mt("#f7f5f0"), -2.5 + i * 0.3, 2.16, -3.0, [0, 0, 0], 12); }
  A.box(SCALE.w, SCALE.h, SCALE.d, mt("#4a5560", 0.5), SCALE.at[0], SCALE.h / 2, SCALE.at[1], 0.02);
  A.cyl(0.025, 1.0, mt("#4a5560", 0.6), SCALE.at[0] + SCALE.w / 2 + 0.12, 0.5, SCALE.at[1] + 0.3);
  A.cyl(0.18, 0.04, mt("#f7f5f0"), SCALE.at[0] + SCALE.w / 2 + 0.12, 1.08, SCALE.at[1] + 0.3, [Math.PI / 2, 0, 0], 28); A.cyl(0.19, 0.035, mt("#2a2a30"), SCALE.at[0] + SCALE.w / 2 + 0.12, 1.08, SCALE.at[1] + 0.285, [Math.PI / 2, 0, 0], 28);
  lamp(A, -1.6, 3.0, 0.4, "#ffe9c0"); lamp(A, 1.8, 3.0, 0.8, "#ffe9c0");
  g.add(A.done());
  const ov = bigOven(); ov.g.position.set(OVEN.at[0], SCALE.h, OVEN.at[1]); g.add(ov.g);
  // the scale needle (living: it spins to the stop on "weighs"), the price tag (swings), signs
  const needle = mesh(new THREE.BoxGeometry(0.015, 0.15, 0.008), mt("#d8342c"), [0, 0.06, 0]), npiv = new THREE.Group(); npiv.position.set(SCALE.at[0] + SCALE.w / 2 + 0.12, 1.08, SCALE.at[1] + 0.33); npiv.add(needle); g.add(npiv);
  const tag = sign("$5,000", 0.34, 0.16, { bg: "#f7f1e0", fg: "#1a6a3a", border: "#1a6a3a", font: 0.6 }), tpiv = new THREE.Group(); tag.position.set(0, -0.14, 0); tpiv.add(tag); tpiv.position.set(OVEN.at[0] + OVEN.w / 2 - 0.12, SCALE.h + OVEN.h - 0.05, OVEN.at[1] + OVEN.d / 2 + 0.04); g.add(tpiv);
  const s1 = sign("DINER", 1.4, 0.4, { bg: "#c8362e", fg: "#fff6e0", border: "#fff6e0" }); s1.position.set(-1.6, 2.6, -3.18); g.add(s1);
  const pat = poster(g, (x, W, H) => { x.fillStyle = "#f6f0dc"; x.fillRect(0, 0, W, H); x.fillStyle = "#2a2a30"; x.font = `900 ${W * 0.11}px Arial`; x.textAlign = "center"; x.fillText("PATENT", W / 2, H * 0.2);
    x.font = `700 ${W * 0.08}px Arial`; x.fillText("1945", W / 2, H * 0.33); x.strokeStyle = "#8a8f96"; x.lineWidth = 4; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(W * 0.15, H * (0.45 + i * 0.07)); x.lineTo(W * 0.85, H * (0.45 + i * 0.07)); x.stroke(); }
    x.strokeStyle = "#2a2a30"; x.lineWidth = 8; x.strokeRect(10, 10, W - 20, H - 20); }, 0.5, 0.66, [2.0, 1.75, -3.18]);
  void pat;
  return { g, live, oven: ov, needle: npiv, tag: tpiv };
};

// ======================= KITCHEN (today) =======================
export const buildKitchen = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.2, x1: 3.2, z0: -2.6, z1: 3.0, h: 2.7, wall: "#f6ecc8", lower: "#f6ecc8", floor: paintedWood({ base: "#c8955e", width: 0.18, metres: 2.4, seed: 12 }),
    holes: [{ wall: "back", u0: -2.6, u1: -1.3, y0: 1.15, y1: 2.15 }] }));
  const C = COUNTER; A.box(C.w, C.top - 0.04, C.d - 0.04, mt("#2fa3a0"), C.at[0], (C.top - 0.04) / 2, C.at[1], 0.02); A.box(C.w + 0.04, 0.04, C.d, mt("#f4f2ee", 0.5), C.at[0], C.top - 0.02, C.at[1], 0.01);
  for (let i = 0; i < 5; i++) { const x = C.at[0] - 1.2 + i * 0.6; A.box(0.5, 0.65, 0.01, mt("#36b5b2"), x, 0.42, C.at[1] + C.d / 2 - 0.01, 0.01); A.box(0.12, 0.02, 0.03, mt("#d8dbe0", 0.8), x, 0.68, C.at[1] + C.d / 2, 0.006); }
  for (let i = 0; i < 4; i++) A.box(0.55, 0.6, 0.32, mt("#36b5b2"), 0.6 + i * 0.6 - 0.9, 2.0, -2.42, 0.02);
  A.box(0.75, 1.8, 0.7, mt("#f4f4f2", 0.5), 2.55, 0.9, -2.2, 0.04);
  A.box(0.24, 0.3, 0.16, mt("#d8342c", 0.4), -1.0, C.top + 0.15, -2.2, 0.03); A.cyl(0.12, 0.18, mt("#f2b630", 0.4), -0.55, C.top + 0.09, -2.15, [0, 0, 0], 18);
  for (let i = 0; i < 3; i++) A.cyl(0.06, 0.12, mt(["#4fb06a", "#e0533d", "#a05ad2"][i], 0.3), 1.0 + i * 0.16, C.top + 0.06, -2.25, [0, 0, 0], 14);
  lamp(A, 0.2, 2.7, -1.2, "#fff3d6");
  g.add(A.done());
  // the small microwave on the counter (hero of the ending): its window glows and the turntable turns
  const mw = new THREE.Group(); mw.position.set(MICRO.at[0], C.top, MICRO.at[1]); g.add(mw); const M = MICRO;
  mw.add(mesh(new THREE.BoxGeometry(M.w, M.h, M.d), mt("#e8eaee", 0.6), [0, M.h / 2, 0]), mesh(new THREE.BoxGeometry(M.w * 0.62, M.h * 0.7, 0.01), mt("#2c3a46", 0.9), [-0.06, M.h / 2, M.d / 2 + 0.003]),
    mesh(new THREE.BoxGeometry(0.1, M.h * 0.7, 0.012), mt("#3a3f46"), [M.w / 2 - 0.08, M.h / 2, M.d / 2 + 0.004]));
  const win = mesh(new THREE.PlaneGeometry(M.w * 0.55, M.h * 0.6), new THREE.MeshStandardMaterial({ color: "#ffd98a", emissive: new THREE.Color("#ffb44a"), emissiveIntensity: 0.0, transparent: true, opacity: 0.85 }), [-0.06, M.h / 2, M.d / 2 + 0.01]); win.castShadow = false; mw.add(win);
  const winM = win.material as THREE.MeshStandardMaterial;
  const disp = sign("0:42", 0.07, 0.03, { bg: "#0e1a14", fg: "#7dff9a", border: "#0e1a14", font: 0.8, e: 1.2 }); disp.position.set(M.w / 2 - 0.08, M.h * 0.78, M.d / 2 + 0.012); disp.scale.setScalar(0.9); mw.add(disp);
  const big = bigOven(); g.add(big.g);
  return { g, live, mw, winM, big };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
