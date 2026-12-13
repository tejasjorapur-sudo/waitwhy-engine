// Play-Doh short · THE SETS: five places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { WALL, STOVE, SHELVES, TOWER, TABLE, DESK, GRAINS, STROKE_W, TINY } from "./layout";

/** a Play-Doh-style can: a coloured tube with a contrasting lid (generic, no logo). Origin = centre of the base. */
export const CAN_R = 0.045, CAN_H = 0.1;
export const CAN_COLS = ["#e0533d", "#f2b630", "#3d7ee0", "#4fb06a", "#a05ad2", "#f07fb0"];
const canGeo = new THREE.CylinderGeometry(CAN_R, CAN_R, CAN_H, 18), lidGeo = new THREE.CylinderGeometry(CAN_R * 1.06, CAN_R * 1.06, 0.018, 18);
export const can = (col: string) => { const g = new THREE.Group(); g.add(mesh(canGeo, mt(col, 0.3), [0, CAN_H / 2, 0]), mesh(lidGeo, mt("#fbf6ea", 0.4), [0, CAN_H + 0.008, 0])); return g; };
/** a lumpy dough ball (one geometry, slightly squashed) */
const lumpGeo = (r: number, seed: number) => { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, R = rnd(seed);
  for (let i = 0; i < p.count; i++) { const k = 0.9 + R() * 0.16; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.9, p.getZ(i) * k); } g.computeVertexNormals(); return g; };

// ======================= HOME (the sooty 1930s living room) =======================
export const buildHome = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: WALL.x, x1: 2.6, z0: -3.0, z1: 2.4, h: 2.8, wall: "#ead9b8", lower: "#7a4a32", floor: paintedWood({ base: "#9a6a42", width: 0.16, metres: 2.4, seed: 21 }),
    holes: [{ wall: "back", u0: 0.2, u1: 1.6, y0: 1.0, y1: 2.2, frame: "#6b4a35" }] }));
  // furniture: an armchair, a side table with a lamp, a framed picture, a rug
  A.box(0.9, 0.42, 0.8, mt("#8a3b3b"), 1.6, 0.21, -1.6, 0.06); A.box(0.9, 0.55, 0.2, mt("#8a3b3b"), 1.6, 0.7, -1.95, 0.06); A.box(0.18, 0.3, 0.8, mt("#7a3232"), 1.1, 0.55, -1.6, 0.05); A.box(0.18, 0.3, 0.8, mt("#7a3232"), 2.1, 0.55, -1.6, 0.05);
  A.box(0.45, 0.6, 0.45, mt("#6b4a35"), 0.55, 0.3, -2.5, 0.02); A.cyl(0.05, 0.3, mt("#c9a060", 0.6), 0.55, 0.75, -2.5); A.cyl(0.16, 0.2, mt("#f4e2b0", 0, 0.6), 0.55, 1.0, -2.5, [0, 0, 0], 18, 0.06);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), mt("#5d7f9e")); rug.rotation.x = -Math.PI / 2; rug.position.set(-0.6, 0.004, -1.0); rug.userData.noInk = true; g.add(rug);
  const rug2 = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.5), mt("#d6b46a")); rug2.rotation.x = -Math.PI / 2; rug2.position.set(-0.6, 0.006, -1.0); rug2.userData.noInk = true; g.add(rug2);
  // the coal stove (pot-belly, with a stove pipe) and, later, the radiator that replaces it
  const stove = new THREE.Group(); stove.position.set(STOVE.at[0], 0, STOVE.at[1]); g.add(stove);
  stove.add(mesh(new THREE.CylinderGeometry(STOVE.r, STOVE.r * 0.9, STOVE.h * 0.75, 20), mt("#2a2a30", 0.5), [0, STOVE.h * 0.45, 0]), mesh(new THREE.CylinderGeometry(STOVE.r * 1.1, STOVE.r * 1.1, 0.05, 20), mt("#3a3a40", 0.5), [0, STOVE.h * 0.85, 0]),
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.0, 12), mt("#2a2a30", 0.5), [0, STOVE.h + 1.0, 0]), mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), mt("#2a2a30"), [0, 0.05, 0]));
  const fire = mesh(new THREE.BoxGeometry(0.16, 0.1, 0.01), new THREE.MeshStandardMaterial({ color: "#ff9a3a", emissive: new THREE.Color("#ff6a1a"), emissiveIntensity: 1.6 }), [0, STOVE.h * 0.4, STOVE.r + 0.005]); fire.castShadow = false; stove.add(fire);
  const fireM = fire.material as THREE.MeshStandardMaterial; live.push((F) => { fireM.emissiveIntensity = 1.4 + 0.5 * Math.sin(F * 0.7) + 0.3 * Math.sin(F * 1.9); });
  const rad = new THREE.Group(); rad.position.set(STOVE.at[0], 0, STOVE.at[1] - 0.1); g.add(rad);
  for (let i = 0; i < 9; i++) rad.add(mesh(new THREE.BoxGeometry(0.06, 0.62, 0.16), mt("#e8e2d4", 0.5), [-0.3 + i * 0.075, 0.42, 0]));
  rad.add(mesh(new THREE.BoxGeometry(0.7, 0.05, 0.1), mt("#d8d0bc"), [0, 0.1, 0]));
  // smoke puffs from the stove pipe top (living while the stove is there)
  const puffs = Array.from({ length: 6 }, () => { const p = mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshStandardMaterial({ color: "#4a4448", transparent: true, opacity: 0.6, roughness: 1 })); p.castShadow = false; g.add(p); return p; });
  // THE SOOTY WALL: a canvas texture on the left wall; the dough strokes wipe it clean, the new wallpaper replaces it
  const WC = canvas(1024, 768), wallT = texOf(WC), wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.9 });
  const W = WALL.z1 - WALL.z0, Hh = WALL.y1 - WALL.y0;
  const wallP = mesh(new THREE.PlaneGeometry(W, Hh), wallM, [WALL.x + 0.002, (WALL.y0 + WALL.y1) / 2, (WALL.z0 + WALL.z1) / 2], [0, Math.PI / 2, 0]); wallP.castShadow = false; wallP.userData.noInk = true; g.add(wallP);
  // pixel helpers: plane u runs along +z, v down from y1
  const px = (z: number) => ((z - WALL.z0) / W) * 1024, py = (y: number) => ((WALL.y1 - y) / Hh) * 768;
  const paper = (x: CanvasRenderingContext2D, washed: boolean) => { x.fillStyle = washed ? "#f2e7c9" : "#f3e0b4"; x.fillRect(0, 0, 1024, 768);
    for (let i = 0; i < 18; i++) { x.fillStyle = washed ? "#7fae8a" : "#c9845a"; x.fillRect(i * 58 + 14, 0, 8, 768); }
    for (let j = 0; j < 20; j++) for (let i = 0; i < 18; i++) { x.fillStyle = washed ? "#e0533d" : "#d0503a"; x.beginPath(); x.arc(i * 58 + 43, j * 40 + 20 + (i % 2) * 20, 7, 0, Math.PI * 2); x.fill(); } };
  const R = rnd(91), blot = Array.from({ length: 60 }, () => [R() * 1024, R() * 768, 40 + R() * 90]);
  return { g, live, stove, rad, puffs, wall: { WC, wallT, px, py, paper, blot }, A_done: (() => { g.add(A.done()); return true; })() };
};

// ======================= STORE (the family company's shop: shelves of wall cleaner) =======================
export const SHELF_CANS = SHELVES.levels.length * SHELVES.perLevel;
export const TOWER_CANS = 400;
export const buildStore = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.2, x1: 3.2, z0: -2.8, z1: 2.6, h: 3.0, wall: "#cfe3d2", lower: "#3f6e64", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#efe6d2", "#3f6e64"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.7 }),
    holes: [{ wall: "right", u0: -1.8, u1: -0.2, y0: 0.9, y1: 2.3 }] }));
  for (const y of SHELVES.levels) A.box(SHELVES.x1 - SHELVES.x0 + 0.1, 0.04, 0.34, mt("#8a5a36"), 0, y - 0.02, SHELVES.z, 0.01);
  for (const x of [SHELVES.x0 - 0.05, SHELVES.x1 + 0.05]) A.box(0.05, SHELVES.levels[2] + 0.3, 0.34, mt("#7a4c2c"), x, (SHELVES.levels[2] + 0.3) / 2, SHELVES.z, 0.01);
  A.box(1.6, 0.95, 0.6, mt("#8a5a36"), 1.9, 0.475, -0.6, 0.02); A.box(1.7, 0.05, 0.7, mt("#5a3a24"), 1.9, 0.97, -0.6, 0.01);
  A.box(0.34, 0.24, 0.26, mt("#3a3f46", 0.5), 1.6, 1.12, -0.6, 0.02); A.box(0.3, 0.05, 0.05, mt("#c9a060", 0.7), 1.6, 1.27, -0.5, 0.01);
  g.add(A.done());
  const s1 = sign("WALL CLEANER", 1.9, 0.36, { bg: "#3f6e64", fg: "#fff3d6" }); s1.position.set(0, 2.45, -2.78); g.add(s1);
  // the cans on the shelves: grey-blue "cleaner" cans at first; they fly off for "sales", coloured toy cans replace them
  const cansG = new THREE.InstancedMesh(canGeo, mt("#ffffff", 0.3), SHELF_CANS), lidsG = new THREE.InstancedMesh(lidGeo, mt("#fbf6ea", 0.4), SHELF_CANS);
  const tower = new THREE.InstancedMesh(canGeo, mt("#ffffff", 0.3), TOWER_CANS), towerL = new THREE.InstancedMesh(lidGeo, mt("#fbf6ea", 0.4), TOWER_CANS);
  for (const m of [cansG, lidsG, tower, towerL]) { m.castShadow = true; g.add(m); }
  const dust = mesh(new THREE.PlaneGeometry(SHELVES.x1 - SHELVES.x0, 1.4), new THREE.MeshStandardMaterial({ color: "#a89a80", transparent: true, opacity: 0.0 }), [0, 1.1, SHELVES.z + 0.18]); dust.castShadow = false; dust.userData.noInk = true; g.add(dust);
  void TOWER;
  return { g, live, cansG, lidsG, tower, towerL, dust };
};

// ======================= CLASSROOM (the nursery school) =======================
export const CITY_BLOCKS = 70;
export const buildClassroom = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.0, z1: 2.4, h: 2.7, wall: "#fbe7a8", lower: "#e07a3d", floor: paintedWood({ base: "#c8955e", width: 0.18, metres: 2.4, seed: 33 }),
    holes: [{ wall: "back", u0: -2.6, u1: -1.2, y0: 1.0, y1: 2.1 }, { wall: "right", u0: -2.2, u1: -0.8, y0: 1.0, y1: 2.1 }] }));
  // the low table and small chairs
  const T = TABLE; A.box(T.w, 0.05, T.d, mt("#4fb06a", 0.3), T.at[0], T.top - 0.025, T.at[1], 0.015);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(0.03, T.top - 0.05, mt("#f2b630"), T.at[0] + sx * (T.w / 2 - 0.08), (T.top - 0.05) / 2, T.at[1] + sz * (T.d / 2 - 0.08));
  // blackboard with chalk letters, alphabet strip, a shelf of toys, the teacher's chair
  A.box(2.0, 1.0, 0.04, mt("#2f4a3a"), 0.6, 1.55, -2.97, 0.01); A.box(2.1, 0.06, 0.08, mt("#8a5a36"), 0.6, 1.02, -2.94, 0.01);
  for (let i = 0; i < 8; i++) A.box(0.22, 0.22, 0.01, mt(CAN_COLS[i % 6]), -2.4 + i * 0.33, 2.38, -2.97, 0.02);
  A.box(1.2, 0.04, 0.3, mt("#8a5a36"), 2.5, 0.9, -2.85, 0.01); for (let i = 0; i < 6; i++) A.box(0.14, 0.14, 0.14, mt(CAN_COLS[i]), 2.0 + i * 0.2, 0.99, -2.85, 0.02);
  g.add(A.done());
  const chalk = poster(g, (x, W, H) => { x.fillStyle = "#2f4a3a"; x.fillRect(0, 0, W, H); x.strokeStyle = "#f4f2ea"; x.fillStyle = "#f4f2ea"; x.lineWidth = 6; x.font = `700 ${W * 0.12}px Arial`; x.textAlign = "center"; x.fillText("A B C", W / 2, H * 0.35);
    x.beginPath(); x.arc(W * 0.25, H * 0.72, H * 0.12, 0, Math.PI * 2); x.stroke(); x.strokeRect(W * 0.6, H * 0.6, W * 0.2, H * 0.24); }, 1.9, 0.92, [0.6, 1.55, -2.945]);
  void chalk;
  // dough lumps the kids play with, and the DOUGH CITY: blocks and towers in bright colours (instanced)
  const lumps = [0, 1, 2].map((i) => { const l = mesh(lumpGeo(0.06, 7 + i), mt(CAN_COLS[i * 2], 0.2)); g.add(l); return l; });
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mt("#ffffff", 0.2), CITY_BLOCKS); city.castShadow = true; g.add(city);
  // towers: a front row that stays clear of the kids' faces, plus two medium towers flanking the close-up lane
  const TOWERS: [number, number, number][] = [[-0.82, -1.22, 2.2], [0.42, -1.2, 2.25], [0.9, -1.3, 2.1], [-0.1, -1.15, 1.6], [-0.47, -1.6, 0.45], [-0.02, -1.62, 0.5]];
  const R = rnd(55), blocks = Array.from({ length: CITY_BLOCKS }, (_, i) => { const tall = i < TOWERS.length;
    if (tall) { const [tx, tz, th] = TOWERS[i]; return { x: tx, z: tz, w: 0.16 + R() * 0.06, h: th, col: new THREE.Color(CAN_COLS[i % 6]), delay: i * 0.06, roof: false }; }
    // keep a clear lane from the close-up camera (0.7, −0.9) to the middle kid (0.08, −2.2): no block within 0.22 m of it
    let x = 0, z = 0; for (let t = 0; t < 40; t++) { x = T.at[0] + (R() - 0.5) * (T.w - 0.25); z = T.at[1] + (R() - 0.5) * (T.d - 0.2) * 0.8 + 0.05;
      const ax = -0.5, az = -1.0, bx = 0.08, bz = -2.2, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
      if (Math.hypot(x - (ax + u * (bx - ax)), z - (az + u * (bz - az))) > 0.22 + (tall ? 0.1 : 0)) break; }
    return { x, z, w: 0.1 + R() * 0.12, h: 0.08 + R() * 0.3, col: new THREE.Color(CAN_COLS[i % 6]), delay: R(), roof: R() < 0.3 }; });
  blocks.forEach((b, i) => city.setColorAt(i, b.col)); city.instanceColor!.needsUpdate = true;
  // the newspaper (reads) and the can the teacher holds up
  const paperG = new THREE.Group(); g.add(paperG);
  const np = poster(paperG, (x, W, H) => { x.fillStyle = "#f4efe2"; x.fillRect(0, 0, W, H); x.fillStyle = "#1a1a1a"; x.font = `900 ${W * 0.12}px Arial`; x.textAlign = "center"; x.fillText("THE DAILY", W / 2, H * 0.14);
    x.fillStyle = "#555"; for (let i = 0; i < 10; i++) { x.fillRect(W * 0.08, H * (0.24 + i * 0.07), W * 0.38, H * 0.025); x.fillRect(W * 0.54, H * (0.24 + i * 0.07), W * 0.38, H * 0.025); } }, 0.42, 0.56, [0, 0, 0]);
  void np;
  const canHeld = can("#e0533d"); g.add(canHeld);
  return { g, live, lumps, city, blocks, paperG, canHeld };
};

// ======================= MACRO (inside the dough: flour, water, salt) =======================
export const buildMacro = () => {
  const g = new THREE.Group(), live: ((F: number) => void)[] = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mt("#f3e2c0")); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 30, 64, 1, true), new THREE.MeshStandardMaterial({ color: "#f6c98a", side: THREE.BackSide, roughness: 1 })); cyc.position.set(0, 14, 0); cyc.userData.noInk = true; g.add(cyc);
  const R = rnd(71);
  // flour grains: lumpy cream boulders; water drops: blue glossy spheres; salt: white cubes; germs: green spiky balls
  const grains = Array.from({ length: GRAINS.n }, (_, i) => { const o = mesh(lumpGeo(GRAINS.r, 100 + i), mt("#fbf3e0", 0.1)); const a = (i / GRAINS.n) * Math.PI * 2;
    const hp = new THREE.Vector3(Math.cos(a) * (0.8 + R() * 1.4) + 0.3, GRAINS.r, Math.sin(a) * (0.6 + R() * 1.0) - 0.4); if (Math.hypot(hp.x - TINY[0], hp.z - TINY[1]) < 0.6) hp.z -= 1.1; o.userData.home = hp; g.add(o); return o; });
  const drops = Array.from({ length: 8 }, (_, i) => { const o = mesh(new THREE.SphereGeometry(0.13, 20, 14), mt("#5fb4f0", 0.9)); o.userData.k = i; g.add(o); return o; });
  const salts = Array.from({ length: 7 }, (_, i) => { const o = mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), mt("#ffffff", 0.7)); o.userData.k = i; g.add(o); return o; });
  const germs = Array.from({ length: 4 }, (_, i) => { const o = new THREE.Group(); o.add(mesh(new THREE.SphereGeometry(0.12, 16, 12), mt("#7cc24a", 0.3)));
    for (let k = 0; k < 10; k++) { const sp = mesh(new THREE.ConeGeometry(0.025, 0.08, 6), mt("#5a9a34")); const d = new THREE.Vector3(Math.sin(k * 2.4) * Math.cos(k), Math.cos(k * 2.4), Math.sin(k * 2.4) * Math.sin(k)).normalize();
      sp.position.copy(d.clone().multiplyScalar(0.13)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); o.add(sp); }
    o.userData.k = i; g.add(o); return o; });
  // stretchy gluten strands between grains (thin tubes, scaled per frame)
  const strands = Array.from({ length: 10 }, () => { const s = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), mt("#f4dca0", 0.3)); g.add(s); return s; });
  return { g, live, grains, drops, salts, germs, strands };
};

// ======================= STUDIO (children's TV) =======================
export const buildStudio = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.0, z1: 2.6, h: 3.0, wall: "#7cc0e8", lower: "#f2b630", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#f4efe4", "#e0533d"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.6 }) }));
  A.box(DESK.w, DESK.top, DESK.d, mt("#e0533d", 0.3), DESK.at[0], DESK.top / 2, DESK.at[1], 0.03); A.box(DESK.w + 0.06, 0.05, DESK.d + 0.06, mt("#fbf6ea"), DESK.at[0], DESK.top + 0.025, DESK.at[1], 0.01);
  // big painted stars and circles on the back wall, the TV camera on a tripod (front right), a studio light
  for (let i = 0; i < 7; i++) A.cyl(0.22 + (i % 3) * 0.06, 0.03, mt(CAN_COLS[i % 6]), -2.4 + i * 0.8, 1.6 + (i % 2) * 0.6, -2.97, [Math.PI / 2, 0, 0], 24);
  A.cyl(0.03, 1.1, mt("#2a2a30"), 2.1, 0.55, 0.2); A.box(0.35, 0.3, 0.55, mt("#3a3f46", 0.5), 2.1, 1.25, 0.2, 0.03); A.cyl(0.09, 0.2, mt("#1a1a1a", 0.8), 2.1, 1.28, -0.15, [Math.PI / 2, 0, 0], 16);
  A.cyl(0.03, 1.8, mt("#2a2a30"), -2.3, 0.9, 0.4); A.cyl(0.22, 0.3, mt("#2a2a30", 0.4), -2.3, 1.9, 0.4, [0.9, 0, 0.5], 18, 0.05);
  // dough shapes on the desk (a snake, a ball, a little house) and cans
  for (let i = 0; i < 4; i++) A.cyl(CAN_R, CAN_H, mt(CAN_COLS[i + 1], 0.3), DESK.at[0] - 0.5 + i * 0.16, DESK.top + 0.05 + CAN_H / 2, DESK.at[1] - 0.15, [0, 0, 0], 16);
  A.box(0.14, 0.12, 0.14, mt("#4fb06a", 0.2), DESK.at[0] + 0.45, DESK.top + 0.11, DESK.at[1] + 0.05, 0.03); A.put(new THREE.ConeGeometry(0.12, 0.1, 4), mt("#e0533d", 0.2), [DESK.at[0] + 0.45, DESK.top + 0.22, DESK.at[1] + 0.05], [0, Math.PI / 4, 0]);
  A.cyl(0.025, 0.4, mt("#a05ad2", 0.2), DESK.at[0] + 0.1, DESK.top + 0.075, DESK.at[1] + 0.15, [0, 0.4, Math.PI / 2], 10);
  g.add(A.done());
  const onAir = sign("ON AIR", 0.9, 0.3, { bg: "#c8362e", fg: "#fff6e0", border: "#fff6e0", e: 0.9 }); onAir.position.set(0, 2.55, -2.97); g.add(onAir);
  live.push((F) => { onAir.scale.setScalar(F % 40 < 30 ? 1 : 0.98); });
  const ball = mesh(lumpGeo(0.07, 44), mt("#f2b630", 0.2)); g.add(ball);
  return { g, live, ball };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
void STROKE_W;
