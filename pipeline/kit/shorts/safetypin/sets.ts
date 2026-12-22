// Safety pin short · THE SETS: six places built ONCE from reusable functions (room shell, signs, shelves, furniture, the tub),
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
import { BENCH, SPOOL, MACHINE, DESK, PILE, COUNTER } from "./layout";

const STEEL = () => mt("#c4ccd6", 0.95, 0.08);
const cylBetween = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => { const d = b.clone().sub(a), o = mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
/** a SAFETY PIN, origin at the coil, the legs up +y, total length `len` m; .leg is the pointed leg (rotate .leg.rotation.z negative to open it) */
export const makePin = (len = 0.12) => { const g = new THREE.Group(), k = len, r = 0.016 * k, M = STEEL();
  const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const a = Math.PI + (i / 40) * Math.PI * 3; pts.push(new THREE.Vector3(0.08 * k * Math.cos(a), 0.08 * k * Math.sin(a) * 0.9, (-0.03 + 0.06 * i / 40) * k)); }
  const coil = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 8), M); g.add(coil);
  g.add(cylBetween(new THREE.Vector3(-0.08 * k, 0, -0.03 * k), new THREE.Vector3(-0.08 * k, 0.95 * k, -0.03 * k), r, M));
  const hood = mesh(new THREE.BoxGeometry(0.2 * k, 0.16 * k, 0.09 * k), mt("#b9c2cc", 0.9, 0.1), [-0.03 * k, 0.93 * k, -0.01 * k]); g.add(hood);
  const leg = new THREE.Group(); leg.position.set(0, 0, 0.03 * k); g.add(leg);
  const a0 = new THREE.Vector3(0.08 * k, 0, 0), a1 = new THREE.Vector3(-0.01 * k, 0.86 * k, 0); leg.add(cylBetween(a0, a1, r, M));
  const tip = mesh(new THREE.ConeGeometry(r, 0.08 * k, 8), M); tip.position.copy(a1).add(new THREE.Vector3(-0.004 * k, 0.04 * k, 0)); tip.rotation.z = 0.1; leg.add(tip);
  return { g, leg }; };
/** an old hand-cranked SEWING MACHINE: .needle bobs, .wheel turns; origin at the base centre, width ~0.5 m */
export const makeMachine = (s = 1) => { const g = new THREE.Group(), A = new Builder(), iron = mt("#2a2a30", 0.6), gold = mt("#c9a060", 0.9);
  A.box(0.52, 0.05, 0.26, mt("#6b3f22", 0.4), 0, 0.025, 0, 0.01); A.box(0.07, 0.26, 0.1, iron, 0.17, 0.18, 0, 0.02); A.box(0.4, 0.07, 0.09, iron, -0.01, 0.32, 0, 0.02);
  A.box(0.06, 0.1, 0.09, iron, -0.18, 0.26, 0, 0.01); A.box(0.36, 0.012, 0.095, gold, -0.01, 0.34, 0, 0.002); A.box(0.3, 0.004, 0.18, mt("#f4f2ec"), -0.1, 0.052, 0.01, 0.001);
  g.add(A.done());
  const needle = new THREE.Group(); needle.position.set(-0.18, 0.2, 0); needle.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 6), mt("#dfe4ea", 0.9))); g.add(needle);
  const wheel = new THREE.Group(); wheel.position.set(0.24, 0.24, 0); wheel.rotation.z = 0; g.add(wheel);
  wheel.add(mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 24), iron, [0, 0, 0], [0, Math.PI / 2, 0])); for (let i = 0; i < 4; i++) wheel.add(mesh(new THREE.BoxGeometry(0.008, 0.17, 0.008), iron, [0, 0, 0], [(i * Math.PI) / 4, 0, 0]));
  wheel.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), gold, [0.03, 0.08, 0], [0, 0, Math.PI / 2]));
  g.scale.setScalar(s); return { g, needle, wheel }; };
/** a fan of green bills */
export const makeBills = (n = 4) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = mesh(new THREE.BoxGeometry(0.15, 0.07, 0.002), mt(i % 2 ? "#6fbf73" : "#4f9f5a", 0.1, 0.15)); b.position.set(0, 0.035, 0.002 * i); b.rotation.z = -0.35 + i * 0.22; b.geometry.translate(0, 0.03, 0); g.add(b); } return g; };
/** a money bag with a $ patch */
export const makeBag = (s = 1) => { const g = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(0.11, 18, 12), mt("#c8a46a", 0.1)); b.scale.set(1, 0.95, 0.85); g.add(b);
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.06, 12), mt("#c8a46a", 0.1), [0, 0.12, 0]), mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 16), mt("#8a5a36"), [0, 0.11, 0], [Math.PI / 2, 0, 0]));
  const p = sign("$", 0.09, 0.09, { bg: "#2f7a4a", border: "#f4e8c8", font: 0.8 }); p.position.set(0, 0, 0.094); g.add(p); g.scale.setScalar(s); return g; };
const COIN = () => mt("#f2c230", 0.85, 0.25);
export const makeCoin = (r = 0.04) => mesh(new THREE.CylinderGeometry(r, r, r * 0.18, 16), COIN());

// ======================= SHOP (Walter's workshop, New York 1849) =======================
export const buildShop = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 2.8, wall: "#e9d6b0", lower: "#7a4c2c", ceil: "#e8dcc4", floor: paintedWood({ base: "#9a6a42", width: 0.15, metres: 2.4, seed: 61 }),
    holes: [{ wall: "back", u0: 0.9, u1: 1.7, y0: 1.1, y1: 2.2, frame: "#fbf6ea" }] }));
  const out = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), mt("#a8cce8", 0, 0.9)); out.position.set(1.3, 1.65, -3.6); out.userData.noInk = true; g.add(out);
  const T = BENCH; A.box(T.w, 0.06, T.d, mt("#8a5a36", 0.3), T.at[0], T.top - 0.03, T.at[1], 0.01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(0.07, T.top - 0.06, 0.07, mt("#6b4a35"), T.at[0] + sx * (T.w / 2 - 0.08), (T.top - 0.06) / 2, T.at[1] + sz * (T.d / 2 - 0.08), 0.01);
  A.box(T.w - 0.2, 0.03, T.d - 0.15, mt("#7a4c2c"), T.at[0], 0.18, T.at[1], 0.005);
  // the spool of wire, pliers, a little vice
  A.cyl(0.07, 0.09, mt("#c9a060", 0.85), SPOOL[0], SPOOL[1] + 0.045, SPOOL[2], [0, 0, 0], 18); A.cyl(0.09, 0.012, mt("#6b3f22"), SPOOL[0], SPOOL[1] + 0.006, SPOOL[2], [0, 0, 0], 18); A.cyl(0.09, 0.012, mt("#6b3f22"), SPOOL[0], SPOOL[1] + 0.094, SPOOL[2], [0, 0, 0], 18);
  A.box(0.14, 0.02, 0.03, mt("#3a3a40", 0.6), 0.45, T.top + 0.01, T.at[1] + 0.12, 0.005); A.box(0.1, 0.12, 0.1, mt("#3a5a6a", 0.5), 0.55, T.top + 0.06, T.at[1] - 0.15, 0.01);
  // the door on the left wall, tools on a board, shelves
  A.box(0.06, 2.1, 0.95, mt("#6b3f22", 0.3), -2.36, 1.05, -1.15, 0.01); A.put(new THREE.SphereGeometry(0.035, 10, 8), mt("#c9a060", 0.9), [-2.3, 1.0, -0.8]);
  A.box(1.4, 0.8, 0.03, mt("#c8a870"), -0.3, 1.75, -3.33, 0.005); for (let i = 0; i < 6; i++) A.box(0.05, 0.28 + 0.05 * (i % 3), 0.03, mt(["#3a3a40", "#8a5a36", "#c8362e"][i % 3], 0.5), -0.85 + i * 0.22, 1.75, -3.3, 0.005);
  shelfOfJars(A, 1.9, -3.1, 0.9, [0.9, 1.35, 1.8], 17);
  lamp(A, 0.0, 2.8, -1.9, "#fff1d2");
  g.add(A.done());
  const iou = sign("I OWE $15", 0.5, 0.26, { bg: "#fbf6ea", fg: "#c8362e", border: "#c8362e", e: 0.45 }); iou.position.set(0.55, 1.55, -3.31); iou.rotation.z = -0.06; g.add(iou);
  const city = sign("NEW YORK\n1849", 0.8, 0.5, { bg: "#2F5FA8" }); city.position.set(-2.32, 1.75, -2.2); city.rotation.y = Math.PI / 2; g.add(city);
  const held = makePin(0.28); g.add(held.g);
  const hero = makePin(0.26); hero.g.position.set(0.24, T.top + 0.012, -1.86); hero.g.rotation.set(-Math.PI / 2, 0, 1.98); g.add(hero.g);
  const wire = mesh(new THREE.TorusGeometry(0.07, 0.01, 8, 32, Math.PI * 1.6), STEEL()); g.add(wire);
  const smoke = [...Array(8)].map(() => { const s = mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshStandardMaterial({ color: "#d8d4d0", transparent: true, opacity: 0.7, roughness: 1, depthWrite: false })); s.castShadow = false; s.userData.noInk = true; g.add(s); return s; });
  const machine = makeMachine(1.1); machine.g.position.set(...MACHINE); g.add(machine.g);
  return { g, held, hero, wire, smoke, machine, iou };
};

// ======================= OFFICE (the sale) =======================
export const buildOffice = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 3.0, wall: "#d8e0c8", lower: "#5a3a24", ceil: "#fbf6ea", floor: paintedWood({ base: "#8a5a36", width: 0.16, metres: 2.4, seed: 33 }),
    holes: [{ wall: "back", u0: -1.9, u1: -1.0, y0: 1.0, y1: 2.4, frame: "#fbf6ea" }] }));
  const out = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), mt("#a8cce8", 0, 0.9)); out.position.set(-1.45, 1.7, -3.6); out.userData.noInk = true; g.add(out);
  const D = DESK; A.box(D.w, D.top - 0.05, D.d, mt("#6b3f22", 0.4), D.at[0], (D.top - 0.05) / 2, D.at[1], 0.02); A.box(D.w + 0.06, 0.05, D.d + 0.06, mt("#5a3a24", 0.5), D.at[0], D.top - 0.025, D.at[1], 0.01);
  A.box(0.5, 1.3, 0.5, mt("#7a8088", 0.5), 1.8, 0.65, -2.9, 0.02); A.cyl(0.05, 0.25, mt("#2c2c30", 0.6), -0.55, D.top + 0.12, D.at[1] - 0.15, [0, 0, 0], 12);
  lamp(A, 0.0, 3.0, -1.6, "#fff4e0");
  g.add(A.done());
  const tick = clock(g, [0.6, 2.3, -3.33], 0);
  const sg = sign("1849", 0.5, 0.26, { bg: "#2F5FA8" }); sg.position.set(1.2, 2.3, -3.38); g.add(sg);
  const paper = sign("PATENT\nSAFETY PIN", 0.42, 0.3, { bg: "#fbf6ea", fg: "#1f3d6b", border: "#c9a060", e: 0.4 }); paper.position.set(0.15, D.top + 0.005, D.at[1] + 0.1); paper.rotation.set(-Math.PI / 2, 0, 0.12); g.add(paper);
  const pin = makePin(0.12); pin.g.position.set(-0.3, D.top + 0.01, D.at[1] + 0.15); pin.g.rotation.set(-Math.PI / 2, 0, -0.7); g.add(pin.g);
  const bills = makeBills(4); g.add(bills); const fan = makeBills(5); g.add(fan); const fan2 = makeBills(4); g.add(fan2);
  return { g, paper, tick, bills, fan, fan2 };
};

// ======================= VAULT (other people's millions) =======================
export const buildVault = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.6, z1: 2.0, h: 3.0, wall: "#3f6e64", lower: "#2c4a44", ceil: "#e8e0c8", floor: new THREE.MeshStandardMaterial({ map: tileTex("#e8e0c8", "#8a8478", 10), roughness: 0.6 }) }));
  // the round vault door, open, on the back wall
  const dr = new THREE.Group(); dr.position.set(-1.35, 1.35, -3.5); g.add(dr);
  dr.add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.18, 40), mt("#9aa0a8", 0.8), [0, 0, 0], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 40), mt("#c8ccd2", 0.9), [0, 0, 0.02], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 3; i++) dr.add(mesh(new THREE.BoxGeometry(0.06, 0.8, 0.06), mt("#c9a060", 0.9), [0, 0, 0.14], [0, 0, (i * Math.PI) / 3]));
  for (let i = 0; i < 5; i++) A.put(new THREE.SphereGeometry(0.16, 14, 10), mt("#c8a46a", 0.1), [1.2 + (i % 3) * 0.36, 0.16 + Math.floor(i / 3) * 0.3, -3.2 + (i % 2) * 0.12]);
  lamp(A, 0.0, 3.0, -2.0, "#fff1d2");
  g.add(A.done());
  // the coin pile: a gold mound with coins scattered over it
  const P = PILE, mound = mesh(new THREE.SphereGeometry(P.r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mt("#e8b830", 0.7, 0.25)); mound.scale.set(1, P.h / P.r, 1); mound.position.set(P.at[0], 0, P.at[1]); g.add(mound);
  const R = rnd(9); for (let i = 0; i < 90; i++) { const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * P.r * 0.98, y = P.h * Math.sqrt(Math.max(0, 1 - (rr / P.r) ** 2)); const c = makeCoin(0.035); c.position.set(P.at[0] + rr * Math.cos(a), y + 0.004, P.at[1] + rr * Math.sin(a)); c.rotation.set((R() - 0.5) * 0.9, 0, (R() - 0.5) * 0.9); g.add(c); }
  const sg = sign("PROFITS", 1.0, 0.3, { bg: "#c8362e" }); sg.position.set(0.9, 2.3, -3.58); g.add(sg);
  const flying = [...Array(18)].map(() => { const c = makeCoin(0.035); g.add(c); return c; });
  const rain = [...Array(16)].map(() => { const p = makePin(0.22); g.add(p.g); return p; });
  return { g, flying, rain };
};

// ======================= STORE (the other man's sewing machines) =======================
export const buildStore = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 3.0, wall: "#f0d8d8", lower: "#6a3e8a", ceil: "#fbf6ea", floor: new THREE.MeshStandardMaterial({ map: tileTex("#f4f2ec", "#6a3e8a", 10), roughness: 0.7 }) }));
  const C = COUNTER; A.box(C.w, C.top, C.d, mt("#8a5a36", 0.4), C.at[0], C.top / 2, C.at[1], 0.02); A.box(C.w + 0.06, 0.04, C.d + 0.06, mt("#5a3a24", 0.5), C.at[0], C.top + 0.02, C.at[1], 0.01);
  A.box(2.6, 0.04, 0.35, mt("#8a5a36"), 0.6, 1.5, -3.2, 0.01);
  lamp(A, -0.6, 3.0, -1.8, "#fff4e0"); lamp(A, 0.8, 3.0, -1.8, "#fff4e0");
  g.add(A.done());
  const sg = sign("SEWING MACHINES", 1.8, 0.4, { bg: "#6a3e8a" }); sg.position.set(0, 2.4, -3.38); g.add(sg);
  const machines = [[-0.6, C.top + 0.04, C.at[1] + 0.05], [0.65, C.top + 0.04, C.at[1] + 0.05], [-0.4, 1.52, -3.2], [0.4, 1.52, -3.2], [1.2, 1.52, -3.2]].map((p) => { const m = makeMachine(0.95); m.g.position.set(p[0], p[1], p[2]); g.add(m.g); return m; });
  const bag = makeBag(1.1); g.add(bag); const bag2 = makeBag(0.9); bag2.position.set(-0.15, C.top + 0.13, C.at[1] + 0.05); g.add(bag2);
  return { g, machines, bag };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
