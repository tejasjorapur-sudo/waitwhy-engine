// Post-it short · THE SETS: five places built ONCE from reusable functions (room shell, signs, shelves of jars, furniture),
// each one with its hero object and its living things. Metres, place-local (the world adds the 200 m offsets).
// Painted materials by code (kit/painted_wood, kit/light worldMat), merged meshes (kit/builder), thin world ink (kit/ink).
import * as THREE from "three";
import { Builder } from "../../kit/builder";
import { worldMat } from "../../kit/light";
import { paintedWood, paintedMetal } from "../../kit/painted_wood";
import { inkOutline } from "../../kit/ink";
import { BENCH, STRIP, JAR, SHELF, LECTERN, RISER, SEAT, BENCH1_Z, NOTE, BOOTH, DESK, FRIDGE, B, BURST, stripTheta, bookOpen, FRAMES } from "./layout";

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
const lamp = (A: Builder, x: number, y: number, z: number, c = "#fff1d2") => { A.cyl(0.012, 0.5, mt("#2c2c30"), x, y - 0.25, z); A.cyl(0.26, 0.14, mt("#3f6e64", 0.4), x, y - 0.55, z, [0, 0, 0], 20, 0.06); A.put(new THREE.SphereGeometry(0.15, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mt(c, 0, 2.2), [x, y - 0.62, z]); };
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
/** a jar of glue: amber glass, white label, cream lid (origin = centre of the base) */
export const glueJar = (r = JAR.r, h = JAR.h) => { const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(r, r, h * 0.85, 24), mt("#d88a2a", 0.8), [0, h * 0.425, 0]), mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, h * 0.4, 24), mt("#fbf4e2"), [0, h * 0.42, 0]),
    mesh(new THREE.CylinderGeometry(r * 0.92, r * 0.92, h * 0.15, 24), mt("#efe3c8", 0.3), [0, h * 0.925, 0]));
  return g; };

// ======================= LAB =======================
export const buildLab = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -4, x1: 4, z0: -4.5, z1: 3.6, h: 3.2, wall: "#cfe3d8", lower: "#5f9a8a", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#efe6d2", "#7fb7ad"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.7 }),
    holes: [{ wall: "back", u0: -2.9, u1: -0.9, y0: 1.0, y1: 2.6 }, { wall: "left", u0: -1.7, u1: -0.2, y0: 0, y1: 2.2, frame: "#6b4a35" }] }));
  // the bench island (hero furniture): blue cabinets, black epoxy top, drawer handles
  A.box(BENCH.w, BENCH.top - 0.06, BENCH.d - 0.06, mt("#3f6fa8"), BENCH.at[0], (BENCH.top - 0.06) / 2, BENCH.at[1], 0.02);
  A.box(BENCH.w + 0.06, 0.06, BENCH.d, mt("#55707e", 0.5), BENCH.at[0], BENCH.top - 0.03, BENCH.at[1], 0.012);
  for (let i = 0; i < 4; i++) { const x = BENCH.at[0] - 0.9 + i * 0.6; A.box(0.5, 0.28, 0.01, mt("#4f82bd"), x, 0.5, BENCH.at[1] + BENCH.d / 2 - 0.02, 0.01); A.box(0.18, 0.025, 0.03, mt("#d8dbe0", 0.8), x, 0.56, BENCH.at[1] + BENCH.d / 2, 0.008); }
  // bench clutter: flasks, test-tube rack, a notebook, a burner (story objects in the foreground)
  const T = BENCH.top;
  A.cyl(0.06, 0.12, mt("#a6dcf0", 0.9), 0.9, T + 0.06, -1.85, [0, 0, 0], 16, 0.02); A.cyl(0.015, 0.08, mt("#a6dcf0", 0.9), 0.9, T + 0.16, -1.85);
  A.cyl(0.055, 0.1, mt("#f07fb0", 0.6), 0.9, T + 0.04, -1.85, [0, 0, 0], 16, 0.02);
  A.box(0.3, 0.02, 0.08, mt("#8a5a36"), -0.95, T + 0.09, -1.75); for (let i = 0; i < 5; i++) A.cyl(0.014, 0.15, mt(["#e0533d", "#f2b630", "#4fb06a", "#3d7ee0", "#a05ad2"][i], 0.7), -1.07 + i * 0.06, T + 0.075, -1.75);
  A.box(0.32, 0.015, 0.23, mt("#f4eedc"), -0.95, T + 0.008, -2.15, 0.004, [0, 0.2, 0]); A.box(0.33, 0.01, 0.235, mt("#2f62c9"), -0.95, T + 0.003, -2.15, 0.003, [0, 0.2, 0]);
  // back wall: shelves of jars, sign, poster; right wall: the shelf of S5, a clock; left wall: corkboard
  shelfOfJars(A, 1.6, -4.25, 2.4, [1.05, 1.5, 1.95], 11);
  A.box(SHELF.x1 - SHELF.x0, 0.04, 1.4, mt("#8a5a36"), (SHELF.x0 + SHELF.x1) / 2, SHELF.top - 0.02, SHELF.z - 0.25, 0.01);
  for (const dz of [-0.75, 0.2]) A.box(0.3, 0.2, 0.03, mt("#6e4526"), SHELF.x1 - 0.15, SHELF.top - 0.12, SHELF.z - 0.25 + dz, 0.005);
  for (let i = 0; i < 5; i++) A.cyl(0.04, 0.16 + (i % 2) * 0.05, mt(["#3d7ee0", "#4fb06a", "#e0533d", "#f2b630", "#a05ad2"][i], 0.6), SHELF.x0 + 0.18, SHELF.top + 0.09, SHELF.z - 0.85 + i * 0.13 + (i > 2 ? 0.5 : 0));
  shelfOfJars(A, 3.8, 0.6, 1.6, [0.9, 1.35], 23, -Math.PI / 2);
  A.box(1.4, 1.0, 0.03, mt("#c99a5e"), -3.95, 1.55, -2.9, 0.01, [0, Math.PI / 2, 0]);
  for (let i = 0; i < 7; i++) A.box(0.18, 0.2, 0.005, mt(["#f6f0e0", "#f2d64a", "#a6dcf0"][i % 3]), -3.92, 1.3 + (i % 2) * 0.45, -3.4 + i * 0.16, 0, [0, Math.PI / 2, (i % 3 - 1) * 0.08]);
  // ceiling lamps you can see; the window's far view is the painted sky
  lamp(A, -1.2, 3.2, -1.4); lamp(A, 1.4, 3.2, -1.4); lamp(A, 0, 3.2, 1.4);
  g.add(A.done());
  g.add(at(sign("ADHESIVES LAB", 1.9, 0.36, { bg: "#1f3d6b" }), [1.6, 2.55, -4.42]));
  const ps = poster(g, (x, W, H) => { x.fillStyle = "#f4ead2"; x.fillRect(0, 0, W, H); x.fillStyle = "#c8452c"; x.font = `900 ${H * 0.12}px Arial Black, Arial`; x.textAlign = "center"; x.fillText("AIRCRAFT", W / 2, H * 0.16); x.fillText("ADHESIVES", W / 2, H * 0.3);
    x.fillStyle = "#2f4f8a"; x.beginPath(); x.ellipse(W / 2, H * 0.62, W * 0.36, H * 0.06, 0, 0, 7); x.fill(); x.fillRect(W * 0.3, H * 0.58, W * 0.4, H * 0.08); x.beginPath(); x.moveTo(W * 0.15, H * 0.66); x.lineTo(W * 0.85, H * 0.66); x.lineTo(W * 0.6, H * 0.55); x.lineTo(W * 0.4, H * 0.55); x.fill();
    x.fillStyle = "#c8452c"; x.font = `900 ${H * 0.07}px Arial Black, Arial`; x.fillText("STRONGER!", W / 2, H * 0.88); }, 0.7, 0.95, [3.93, 1.75, -0.9], -Math.PI / 2); void ps;
  g.add(at(sign("SAFETY FIRST", 0.9, 0.22, { bg: "#c8452c" }), [3.93, 2.35, -2.2], -Math.PI / 2));
  live.push((F) => tick(F / 30)); const tick = clock(g, [-1.9, 2.45, -4.43], 0);
  // the hanging model airplane turns slowly (living thing)
  const plane = new THREE.Group(), P = new Builder(); P.cyl(0.07, 0.7, mt("#d8dbe0", 0.6), 0, 0, 0, [0, 0, Math.PI / 2], 14, 0.05); P.box(0.18, 0.02, 0.95, mt("#c8452c"), 0.02, 0, 0, 0.01); P.box(0.1, 0.16, 0.02, mt("#c8452c"), -0.32, 0.07, 0, 0.005); P.box(0.08, 0.015, 0.3, mt("#c8452c"), -0.32, 0.01, 0, 0.005);
  plane.add(P.done()); plane.position.set(1.4, 2.6, -2.6); g.add(plane);
  const wire = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6), mt("#333"), [1.4, 2.9, -2.6]); g.add(wire);
  live.push((F) => { plane.rotation.y = 0.6 + 0.25 * Math.sin(F * 0.02); plane.rotation.z = 0.05 * Math.sin(F * 0.05); });
  // bubbles rising in the pink flask (living thing)
  const bub = Array.from({ length: 5 }, (_, i) => { const b = mesh(new THREE.SphereGeometry(0.008, 8, 6), mt("#ffffff", 0.9, 0.3)); g.add(b); return b; });
  live.push((F) => bub.forEach((b, i) => { const u = ((F * 0.02 + i / 5) % 1); b.position.set(0.9 + 0.02 * Math.sin(i * 3 + F * 0.1), T + 0.02 + u * 0.09, -1.85); }));
  // the HERO objects: the glue jar and the test strip (a pale yellow paper that peels around its glued end)
  const jar = glueJar(); jar.position.set(JAR.at[0], T, JAR.at[1]); g.add(jar);
  const strip = new THREE.Group(), sp = mesh(new THREE.BoxGeometry(STRIP.len, 0.003, STRIP.w), mt("#fff0a8"), [STRIP.len / 2, 0.0015, 0]); strip.add(sp);
  const base = mesh(new THREE.BoxGeometry(0.06, 0.003, STRIP.w + 0.01), mt("#f6e27a"), [-0.02, 0.0015, 0]); strip.position.set(STRIP.at[0], T + 0.004, STRIP.at[1]); g.add(strip); base.position.set(STRIP.at[0] - 0.02, T + 0.0055, STRIP.at[1]); g.add(base);
  live.push((F) => { strip.rotation.z = stripTheta(F); });
  return { g, jar, live };
};

// ======================= HALL =======================
export const buildHall = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  const doors = [-3.1, -0.55, 1.6, 3.9];
  g.add(room({ x0: -6, x1: 6, z0: -1.5, z1: 2.7, h: 3.0, wall: "#f0e2c4", lower: "#b2643c", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#d9cdb4", "#c9bb9e", 6); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2); return t; })(), roughness: 0.6 }),
    holes: [...doors.map((x) => ({ wall: "back" as const, u0: x - 0.5, u1: x + 0.5, y0: 0, y1: 2.15, frame: "#7a4c2c" })), { wall: "left", u0: -0.8, u1: 1.4, y0: 0.9, y1: 2.4 }] }));
  // offices behind the doors: a coloured back wall and a desk you can glimpse
  for (const [i, x] of doors.entries()) { A.box(1.6, 2.6, 0.05, mt(["#9cc6e8", "#f2c46a", "#b8e0b0", "#e8a8b8"][i]), x, 1.3, -3.0); A.box(1.6, 0.02, 1.5, mt("#a07850"), x, 0.001, -2.25); A.box(0.9, 0.72, 0.5, mt("#8a5a36"), x + 0.2, 0.36, -2.6, 0.01);
    A.box(1.65, 2.6, 0.05, mt("#e8d8b8"), x - 0.8, 1.3, -2.25, 0, [0, Math.PI / 2, 0]); A.box(1.65, 2.6, 0.05, mt("#e8d8b8"), x + 0.8, 1.3, -2.25, 0, [0, Math.PI / 2, 0]); A.box(1.6, 0.05, 1.5, mt("#f4efe4"), x, 2.6, -2.25); }
  // carpet runner, a bench, a plant, a water cooler (bubbles), a corkboard
  A.box(11, 0.012, 1.0, mt("#b23a3a"), 0, 0.006, 0.55, 0.004); A.box(10.6, 0.014, 0.8, mt("#c85050"), 0, 0.007, 0.55, 0.004);
  A.box(1.2, 0.08, 0.4, mt("#8a5a36"), 2.8, 0.45, 2.3, 0.02); for (const dx of [-0.5, 0.5]) A.box(0.06, 0.42, 0.34, mt("#5a3a24"), 2.8 + dx, 0.21, 2.3);
  A.cyl(0.18, 0.4, mt("#c8452c"), -5.4, 0.2, -1.1, [0, 0, 0], 16, 0.22); for (let i = 0; i < 9; i++) A.ball(0.16, mt("#3a9a48"), -5.4 + 0.18 * Math.cos(i * 2.4), 0.55 + (i % 3) * 0.15, -1.1 + 0.18 * Math.sin(i * 2.4), [1, 1.5, 1]);
  A.box(0.34, 0.9, 0.34, mt("#e8e8ec", 0.4), 0.55, 0.45, -1.25, 0.02); A.cyl(0.14, 0.4, mt("#7fc0e8", 0.9), 0.55, 1.12, -1.25, [0, 0, 0], 20);
  A.box(1.1, 0.8, 0.03, mt("#c99a5e"), -1.9, 1.55, -1.47, 0.01); for (let i = 0; i < 5; i++) A.box(0.18, 0.22, 0.005, mt(["#f6f0e0", "#a6dcf0", "#f2d64a"][i % 3]), -2.3 + i * 0.2, 1.5 + (i % 2) * 0.2, -1.44, 0, [0, 0, (i % 3 - 1) * 0.1]);
  for (const x of [-4.5, -1.5, 1.5, 4.5]) lamp(A, x, 3.0, 0.5);
  g.add(A.done());
  ["MAIL", "R&D", "TAPE DEPT", "SALES"].forEach((t, i) => { const s = sign(t, 0.8, 0.2, { bg: ["#3b5f8a", "#c8452c", "#2f7a4a", "#6a3f9a"][i] }); s.position.set(doors[i], 2.42, -1.42); g.add(s); });
  live.push(((tk) => (F: number) => tk(F / 30 + 300))(clock(g, [3.0, 2.3, -1.43], 0)));
  const bub = Array.from({ length: 3 }, () => { const b = mesh(new THREE.SphereGeometry(0.012, 8, 6), mt("#ffffff", 0.9, 0.3)); g.add(b); return b; });
  live.push((F) => bub.forEach((b, i) => { const u = (F * 0.015 + i / 3) % 1; b.position.set(0.55 + 0.03 * Math.sin(i * 2), 0.95 + u * 0.32, -1.18); }));
  const jar = glueJar(); g.add(jar);
  return { g, jar, live };
};

// ======================= CHURCH (choir loft) =======================
export const BOOKMARKS = 46;
export const buildChurch = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  const boards = paintedWood({ base: "#b98252", width: 0.2, metres: 2.4, seed: 5 });
  g.add(room({ x0: -4, x1: 4, z0: -4, z1: 3.6, h: 5.0, wall: "#dfe8f4", lower: "#2f5d8c", floor: boards, ceil: "#a9bfe0", holes: [{ wall: "back", u0: -1, u1: 1, y0: 1.9, y1: 3.9, frame: "#6b4a35" }, { wall: "left", u0: -2.6, u1: -1.6, y0: 1.6, y1: 3.4 }, { wall: "right", u0: -2.6, u1: -1.6, y0: 1.6, y1: 3.4 }] }));
  // the riser, the benches, the organ pipes, side pews, candle stands
  const wood = paintedWood({ base: "#8e5a32", width: 0.15, metres: 1.5, seed: 9 });
  A.box(5.6, RISER, 1.4, wood, 0, RISER / 2, -2.3, 0.02);
  A.box(4.6, 0.06, 0.38, wood, 0, RISER + SEAT, -2.6, 0.01); A.box(4.6, 0.5, 0.05, wood, 0, RISER + SEAT + 0.28, -2.8, 0.01);
  A.box(4.0, 0.06, 0.38, wood, 0, SEAT, BENCH1_Z, 0.01); A.box(4.0, 0.5, 0.05, wood, 0, SEAT + 0.28, BENCH1_Z - 0.2, 0.01);
  for (const x of [-1.9, 0, 1.9]) { A.box(0.06, SEAT, 0.34, wood, x, SEAT / 2, BENCH1_Z); A.box(0.06, SEAT, 0.34, wood, x, RISER + SEAT / 2, -2.6); }
  for (let i = 0; i < 11; i++) { const x = -3.6 + i * 0.13, h = 1.4 + 1.4 * Math.sin((i / 10) * Math.PI); A.cyl(0.05, h, mt("#d9a93e", 0.9), x, RISER + 0.6 + h / 2, -3.7, [0, 0, 0], 14); A.cyl(0.035, 0.04, mt("#2a2020"), x, RISER + 0.75, -3.65, [Math.PI / 2, 0, 0], 10); }
  A.box(1.7, 0.6, 0.5, wood, -2.95, RISER + 0.3, -3.6, 0.02);
  for (const s of [-1, 1]) for (let r = 0; r < 3; r++) { A.box(0.06, 0.95, 1.6, wood, s * 3.5, 0.47, 0.6 + r * 1.0); A.box(0.4, 0.06, 1.6, wood, s * 3.3, 0.45, 0.6 + r * 1.0); }
  const candles: THREE.Mesh[] = [];
  for (const x of [-2.4, 2.4]) { A.cyl(0.03, 1.3, mt("#d9a93e", 0.9), x, 0.65, -0.6); A.cyl(0.14, 0.04, mt("#d9a93e", 0.9), x, 1.3, -0.6, [0, 0, 0], 16); A.cyl(0.035, 0.22, mt("#fbf4e2"), x, 1.42, -0.6);
    const fl = mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: new THREE.Color("#ff9a2a"), emissiveIntensity: 2.4 }), [x, 1.58, -0.6]); fl.scale.set(1, 1.7, 1); fl.castShadow = false; g.add(fl); candles.push(fl); }
  // the lectern (S8): a post and a top sloping up away from the singer
  A.cyl(0.05, LECTERN.top - 0.05, wood, LECTERN.at[0], (LECTERN.top - 0.05) / 2, LECTERN.at[1]); A.cyl(0.22, 0.04, wood, LECTERN.at[0], 0.02, LECTERN.at[1], [0, 0, 0], 16);
  A.box(0.6, 0.03, 0.42, wood, LECTERN.at[0], LECTERN.top, LECTERN.at[1], 0.01, [-Math.atan(0.18), 0, 0]);
  // no hanging lamps in the church: they read as a giant dome near the lens
  g.add(A.done());
  // stained glass (emissive panes) and the hymn board
  const glass = poster(g, (x, W, H) => { const cols = ["#d8342c", "#2f62c9", "#f2b630", "#3a9a48", "#a05ad2", "#2fb8b0"], R = rnd(4);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = cols[Math.floor(R() * cols.length)]; x.fillRect(i * W / 8, j * H / 8, W / 8, H / 8); }
    x.strokeStyle = "#2a1e1a"; x.lineWidth = 10; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * W / 8, 0); x.lineTo(i * W / 8, H); x.stroke(); x.beginPath(); x.moveTo(0, i * H / 8); x.lineTo(W, i * H / 8); x.stroke(); }
    x.fillStyle = "#fff3c0"; x.beginPath(); x.arc(W / 2, H * 0.38, W * 0.18, 0, 7); x.fill(); x.stroke(); }, 2.0, 2.0, [0, 2.9, -4.0]);
  const gm = glass.material as THREE.MeshStandardMaterial; gm.emissiveIntensity = 0.9;
  const hymn = sign("HYMN\n247", 0.5, 0.6, { bg: "#3a2a22", fg: "#f4e6c4", font: 0.7 }); hymn.position.set(2.6, 2.2, -3.93); g.add(hymn);
  const card = sign("12", 0.18, 0.14, { bg: "#f4e6c4", fg: "#3a2a22", font: 0.8, e: 0.3 }); g.add(card);
  // the hymn book (both covers hinge on the spine) and the glue pot for S8
  const book = new THREE.Group(), cover = (s: number) => { const c = new THREE.Group(); c.add(mesh(new THREE.BoxGeometry(0.16, 0.012, 0.22), mt("#7a2434"), [s * 0.08, 0, 0])); c.add(mesh(new THREE.BoxGeometry(0.15, 0.02, 0.21), mt("#fbf4e2"), [s * 0.08, 0.014, 0])); book.add(c); return c; };
  const cL = cover(-1), cR = cover(1); g.add(book);
  const pot = glueJar(0.04, 0.07); g.add(pot);
  // the bookmarks: paper strips that burst out of the book, hang in the air, and land all over the choir (and STAY on the floor)
  const bmGeo = new THREE.BoxGeometry(0.045, 0.002, 0.16), bmMat = mt("#fff3c8"), bm = new THREE.InstancedMesh(bmGeo, bmMat, BOOKMARKS); bm.castShadow = true; bm.frustumCulled = false; g.add(bm);
  const R = rnd(77), seeds = Array.from({ length: BOOKMARKS }, () => ({ vx: (R() - 0.5) * 2.4 - 0.5, vy: 0.4 + R() * 0.9, vz: R() < 0.2 ? -(0.8 + R() * 1.2) : 2.2 + R() * 2.0, s: (R() - 0.5) * 18, land: [(R() - 0.5) * 4.4, (R() - 0.3) * 2.6] as [number, number], ry: R() * 6 }));
  // the bookmarks that stay put inside the book (S8)
  const tabs = Array.from({ length: 4 }, (_, i) => { const t = mesh(new THREE.BoxGeometry(0.03, 0.002, 0.08), mt(["#fff176", "#ffd54a", "#fff176", "#ffe08a"][i]), [0, 0, 0]); g.add(t); return t; });
  const peeled = mesh(new THREE.BoxGeometry(0.03, 0.002, 0.08), mt("#fff176"), [0, 0, 0]); g.add(peeled);
  return { g, live, book, cL, cR, pot, bm, seeds, candles, glass: gm, card, tabs, peeled };
};

// ======================= MACRO (paper surface, the note and its spheres) =======================
export const buildMacro = () => {
  const g = new THREE.Group(), live: ((F: number) => void)[] = [];
  // the paper: cream with long soft fibres (painted by code), a cyclorama behind
  const W = 1024, c = canvas(W, W), x = c.getContext("2d")!, R = rnd(31); x.fillStyle = "#f4ecd8"; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 260; i++) { const x0 = R() * W, y0 = R() * W, a = R() * 6.3, L = 30 + R() * 120; x.strokeStyle = `rgba(${150 + R() * 60},${130 + R() * 50},${100 + R() * 40},${0.25 + R() * 0.3})`; x.lineWidth = 2 + R() * 4; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + Math.cos(a + 0.5) * L / 2, y0 + Math.sin(a + 0.5) * L / 2, x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); x.stroke(); }
  const pt = texOf(c, [6, 6]); const paper = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: pt, roughness: 0.95 })); paper.rotation.x = -Math.PI / 2; paper.receiveShadow = true; g.add(paper);
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 30, 64, 1, true), new THREE.MeshStandardMaterial({ color: "#8fbcea", side: THREE.BackSide, roughness: 1 })); cyc.position.set(0, 14, 0); g.add(cyc); cyc.userData.noInk = true;
  // fibres standing up from the paper (living: they sway)
  const fib = Array.from({ length: 14 }, (_, i) => { const f = mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.5 + R() * 0.5, 6), mt("#d8c49a"), [(R() - 0.5) * 7, 0.3, -2 - R() * 4]); g.add(f); return { f, ph: R() * 6 }; });
  live.push((F) => fib.forEach(({ f, ph }) => { f.rotation.z = 0.15 * Math.sin(F * 0.04 + ph); }));
  // the NOTE: a thick yellow slab; the microspheres hang under it, half sunk into the glue layer
  const note = new THREE.Group(), N = NOTE.n, Rs = NOTE.sphereR; g.add(note);
  note.add(mesh(new THREE.BoxGeometry(NOTE.size, NOTE.thick, NOTE.size), mt("#ffe14a"), [0, NOTE.thick / 2, 0]));
  note.add(mesh(new THREE.BoxGeometry(NOTE.size - 0.04, 0.05, NOTE.size - 0.04), mt("#f4c430", 0.3), [0, -0.025, 0]));
  const sph = new THREE.InstancedMesh(new THREE.SphereGeometry(Rs, 20, 14), mt("#eaf6ff", 0.8), N * N); sph.castShadow = true; sph.receiveShadow = true; note.add(sph);
  return { g, live, note, sph };
};
/** where the note's bottom sits, its tilt (peel) and the squash of the spheres, as pure functions of the frame */
export const noteState = (F: number) => {
  const sm = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (F - a) / (b - a))); return t * t * (3 - 2 * t); };
  const Rs = NOTE.sphereR, touchY = 1.6 * Rs + 0.05;   // tips: centres 0.6 R under the slab bottom → bottom = 1.6 R when the tips touch
  const down = sm(B.touch - 34, B.touch), grip = sm(B.grip - 6, B.grip + 4), peel = sm(B.peelM - 4, B.peelM + 18), spring = sm(B.spring - 2, B.spring + 3);
  const bottom = 2.4 + (touchY - 2.4) * down - 0.06 * Rs * grip * (1 - peel) + 0.9 * peel;
  const squash = 1 - 0.16 * grip * (1 - peel) + 0.14 * peel * (1 - spring);   // flatten on grip, stretch on peel, round again on "spring"
  return { bottom, tilt: 0.3 * peel * (1 - 0.6 * spring), squash };
};

// ======================= OFFICE (free-samples booth + desk corner) =======================
export const buildOffice = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.6, x1: 5.2, z0: -3.2, z1: 3.0, h: 3.0, wall: "#dfeaf4", lower: "#3f6fa8", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#e8e0cc", "#c9b48e", 8); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3); return t; })(), roughness: 0.6 }),
    holes: [{ wall: "back", u0: -3.2, u1: -0.4, y0: 0.6, y1: 2.6 }, { wall: "left", u0: -2.6, u1: 0.4, y0: 0.6, y1: 2.6 }] }));
  // the street beyond the windows: painted facades in bands of colour
  const st = new Builder(); [["#e8a87c", 2.2], ["#9cc6e8", 3.4], ["#f2d06a", 2.6], ["#b8e0b0", 4.0], ["#e88a8a", 3.0]].forEach(([c, h], i) => { st.box(2.2, h as number, 0.3, mt(c as string), -3.4 + i * 2.3, (h as number) / 2, -9); for (let k = 0; k < 3; k++) st.box(0.4, 0.5, 0.05, mt("#5a7ab0", 0.6), -3.9 + i * 2.3 + k * 0.6, (h as number) - 0.7, -8.83); });
  st.box(30, 0.02, 6, mt("#8a8a90"), 0, -0.02, -6.4); g.add(st.done(false));
  // the booth: a table with a FREE SAMPLES front, a stack of yellow pads that shrinks as he hands them out
  A.box(BOOTH.w, 0.04, BOOTH.d, mt("#8a5a36"), BOOTH.at[0], BOOTH.top - 0.02, BOOTH.at[1], 0.01);
  A.box(BOOTH.w, BOOTH.top - 0.04, 0.03, mt("#c8452c"), BOOTH.at[0], (BOOTH.top - 0.04) / 2, BOOTH.at[1] + BOOTH.d / 2 - 0.02);
  for (const dx of [-0.6, 0.6]) A.box(0.04, BOOTH.top - 0.04, BOOTH.d - 0.06, mt("#6e4526"), BOOTH.at[0] + dx, (BOOTH.top - 0.04) / 2, BOOTH.at[1]);
  // queue posts and rope
  for (let i = 0; i < 3; i++) { const x = -0.1 + i * 0.85; A.cyl(0.03, 0.9, mt("#d9a93e", 0.9), x, 0.45, -0.05); A.cyl(0.12, 0.03, mt("#d9a93e", 0.9), x, 0.015, -0.05, [0, 0, 0], 16); A.ball(0.045, mt("#d9a93e", 0.9), x, 0.92, -0.05); }
  for (let i = 0; i < 2; i++) { const x = 0.325 + i * 0.85; A.put(new THREE.TorusGeometry(0.42, 0.018, 6, 24, Math.PI), mt("#b23a3a"), [x, 0.88, -0.05], [Math.PI, 0, 0]); }
  // the desk corner: desk, a boxy monitor, a fridge, a calendar, a plant
  A.box(DESK.w, 0.04, DESK.d, mt("#a07850"), DESK.at[0], DESK.top - 0.02, DESK.at[1], 0.01); for (const dx of [-0.65, 0.65]) A.box(0.05, DESK.top - 0.04, DESK.d - 0.05, mt("#6e4526"), DESK.at[0] + dx, (DESK.top - 0.04) / 2, DESK.at[1]);
  A.box(0.46, 0.38, 0.42, mt("#e6e0d0", 0.3), DESK.at[0] - 0.05, DESK.top + 0.24, DESK.at[1] - 0.05, 0.03); A.box(0.36, 0.27, 0.01, mt("#3a8a9a", 0.8, 0.6), DESK.at[0] - 0.05, DESK.top + 0.26, DESK.at[1] + 0.165);
  A.box(0.4, 0.03, 0.15, mt("#d8d2c4"), DESK.at[0] - 0.05, DESK.top + 0.015, DESK.at[1] + 0.25, 0.005);
  A.box(FRIDGE.w, FRIDGE.h, FRIDGE.d, mt("#f4f4f2", 0.5), FRIDGE.at[0], FRIDGE.h / 2, FRIDGE.at[1], 0.05); A.box(0.03, 0.5, 0.04, mt("#9aa0a8", 0.9), FRIDGE.at[0] - 0.28, 1.15, FRIDGE.at[1] + FRIDGE.d / 2 + 0.02, 0.01);
  A.box(FRIDGE.w - 0.02, 0.01, 0.01, mt("#c8c8c8"), FRIDGE.at[0], 1.25, FRIDGE.at[1] + FRIDGE.d / 2 + 0.002);
  A.cyl(0.16, 0.35, mt("#c8452c"), 1.2, 0.175, -2.9, [0, 0, 0], 16, 0.2); for (let i = 0; i < 8; i++) A.ball(0.15, mt("#3a9a48"), 1.2 + 0.16 * Math.cos(i * 2.4), 0.5 + (i % 3) * 0.14, -2.9 + 0.16 * Math.sin(i * 2.4), [1, 1.5, 1]);
  // no hanging lamps in the office (same reason)
  g.add(A.done());
  const fs = sign("FREE SAMPLES", 1.15, 0.3, { bg: "#f4c430", fg: "#3a2a22", border: "#3a2a22" }); fs.position.set(BOOTH.at[0], BOOTH.top * 0.55, BOOTH.at[1] + BOOTH.d / 2 + 0.01); g.add(fs);
  const os = sign("OFFICE SUPPLIES", 1.6, 0.3, { bg: "#2f62c9" }); os.position.set(1.2, 2.45, -3.12); g.add(os);
  poster(g, (x, W, H) => { x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H); x.fillStyle = "#c8452c"; x.fillRect(0, 0, W, H * 0.2); x.strokeStyle = "#aaa"; x.lineWidth = 3; for (let i = 1; i < 7; i++) { x.beginPath(); x.moveTo(i * W / 7, H * 0.25); x.lineTo(i * W / 7, H); x.stroke(); } for (let j = 1; j < 5; j++) { x.beginPath(); x.moveTo(0, H * 0.25 + j * H * 0.15); x.lineTo(W, H * 0.25 + j * H * 0.15); x.stroke(); } }, 0.5, 0.65, [2.2, 1.7, -3.13]);
  // pads on the booth (a stack of up to 10) and one in the hand
  const pads = Array.from({ length: 10 }, (_, i) => { const p = mesh(new THREE.BoxGeometry(0.17, 0.028, 0.17), mt(i % 2 ? "#ffd21f" : "#ffe867"), [BOOTH.at[0] - 0.28, BOOTH.top + 0.014 + i * 0.029, BOOTH.at[1] - 0.05], [0, i * 0.15, 0]); g.add(p); return p; });
  const inHand = mesh(new THREE.BoxGeometry(0.17, 0.028, 0.17), mt("#ffe14a"), [0, 0, 0]); g.add(inHand);
  // notes that pop onto the fridge, the desk and the screen, one every 2 f from their word (they stay)
  const R = rnd(55), notes: { m: THREE.Mesh; f: number }[] = [];
  const addNotes = (n: number, f0: number, place: (i: number) => { p: V3; r: V3 }) => { for (let i = 0; i < n; i++) { const q = place(i); const m = mesh(new THREE.BoxGeometry(0.075, 0.075, 0.004), mt(["#fff176", "#ffd54a", "#ff9ec8", "#9fe0ff", "#b8f0a0"][Math.floor(R() * 5)]), q.p, q.r); m.castShadow = false; g.add(m); notes.push({ m, f: f0 + i * 2 }); } };
  addNotes(16, B.fridges - 8, (i) => ({ p: [FRIDGE.at[0] - 0.28 + (i % 4) * 0.17 + (R() - 0.5) * 0.04, 0.55 + Math.floor(i / 4) * 0.22 + (R() - 0.5) * 0.04, FRIDGE.at[1] + FRIDGE.d / 2 + 0.006], r: [0, 0, (R() - 0.5) * 0.4] }));
  addNotes(8, B.desks - 2, (i) => ({ p: [DESK.at[0] + 0.25 + (i % 4) * 0.1, DESK.top + 0.003, DESK.at[1] + 0.1 + Math.floor(i / 4) * 0.12], r: [-Math.PI / 2, 0, (R() - 0.5) * 0.6] }));
  addNotes(8, B.screens - 2, (i) => ({ p: [DESK.at[0] - 0.05 + ((i % 4) - 1.5) * 0.11, DESK.top + 0.15 + Math.floor(i / 4) * 0.2, DESK.at[1] + 0.172], r: [0, 0, (R() - 0.5) * 0.5] }));
  live.push((F) => notes.forEach(({ m, f }) => { const k = Math.min(1, Math.max(0, (F - f) / 2)); m.visible = k > 0; m.scale.setScalar(Math.max(0.001, k)); }));
  return { g, live, pads, inHand };
};

/** thin world ink on the props (not on room shells): 2 px near, 1 px far */
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
export { FRAMES, BURST, bookOpen };
