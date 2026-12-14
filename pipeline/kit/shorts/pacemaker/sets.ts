// Pacemaker short · THE SETS: five places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { CROWD, BENCH, BOX, BIN, TRASH, SHOP_H, CART, SOCKET, TABLE, UNITS, OPT } from "./layout";

/** the pacemaker: a small silver puck with a red light and two leads */
export const puck = (s = 1) => { const g = new THREE.Group(); g.scale.setScalar(s);
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 24), mt("#c9ced4", 0.9), [0, 0, 0], [Math.PI / 2, 0, 0]));
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: "#ff1a0a" })); led.position.set(0, 0, 0.014); g.add(led);
  for (const x of [-0.012, 0.012]) g.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08, 6), mt("#2c2c30"), [x, -0.08, 0]));
  return { g, led }; };
const cobble = () => { const W = 512, c = canvas(W, W), x = c.getContext("2d")!, R = rnd(8); x.fillStyle = "#8f8478"; x.fillRect(0, 0, W, W);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.fillStyle = ["#b8ab98", "#a89a86", "#c4b8a4"][Math.floor(R() * 3)]; x.beginPath(); x.ellipse(i * 32 + 16 + (j % 2) * 16, j * 32 + 16, 14, 13, 0, 0, Math.PI * 2); x.fill(); }
  return texOf(c, [10, 10]); };

// ======================= SQUARE (the hook: a crowd, every chest ticking) =======================
export const buildSquare = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: cobble(), roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // facades: a row of tall coloured houses with windows
  const cols = ["#e9a27a", "#f2d28a", "#9ec4d8", "#e8b8c8", "#b8d8a8", "#f0c090"];
  for (let i = 0; i < 9; i++) { const x = -9 + i * 2.3, h = 5 + (i % 3) * 1.2; A.box(2.25, h, 1.0, mt(cols[i % cols.length]), x, h / 2, -9.5, 0.02);
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) A.box(0.5, 0.7, 0.06, mt("#4f6f8a", 0.6, 0.15), x - 0.5 + j * 1.0, 1.4 + k * 1.4, -8.98, 0.01);
    A.put(new THREE.ConeGeometry(1.6, 1.2, 4), mt("#a0402e"), [x, h + 0.6, -9.5], [0, Math.PI / 4, 0]); }
  g.add(A.done());
  // the crowd: simple townsfolk (body, head) with a red light in every chest
  const C = CROWD, n = C.rows * C.cols, R = rnd(31), d = new THREE.Object3D();
  const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.22, 0.6, 6, 16), mt("#ffffff", 0.2), n), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 18, 12), mt("#fff0e2"), n);
  const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: "#ff1a0a" }), n); lights.castShadow = false;
  const halos = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: "#ff2a10", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }), n); halos.castShadow = false; halos.userData.noInk = true;
  const pc = ["#e0533d", "#3d7ee0", "#4fb06a", "#f2b630", "#a05ad2", "#2fb8b0", "#f07fb0", "#6f7a86"];
  const spots: { x: number; z: number; s: number; ph: number }[] = [];
  for (let r = 0; r < C.rows; r++) for (let c = 0; c < C.cols; c++) { const i = r * C.cols + c, x = C.x0 + c * C.dx + (r % 2) * 0.4 + (R() - 0.5) * 0.2, z = C.z0 + r * C.dz + (R() - 0.5) * 0.2, s = 0.9 + R() * 0.2;
    spots.push({ x, z, s, ph: Math.floor(R() * 30) }); bodies.setColorAt(i, new THREE.Color(pc[i % pc.length])); }
  bodies.instanceColor!.needsUpdate = true; g.add(bodies, heads, lights, halos);
  const place = (k: (i: number) => number) => { spots.forEach((p, i) => { d.position.set(p.x, 0.52 * p.s, p.z); d.scale.setScalar(p.s); d.rotation.set(0, 0, 0); d.updateMatrix(); bodies.setMatrixAt(i, d.matrix);
      d.position.set(p.x, 1.22 * p.s, p.z); d.updateMatrix(); heads.setMatrixAt(i, d.matrix);
      d.position.set(p.x + 0.04, 0.8 * p.s, p.z + 0.2 * p.s); d.scale.setScalar(p.s * (0.85 + 1.1 * k(i))); d.updateMatrix(); lights.setMatrixAt(i, d.matrix); d.scale.setScalar(p.s * (0.4 + 1.2 * k(i))); d.updateMatrix(); halos.setMatrixAt(i, d.matrix); });
    halos.instanceMatrix.needsUpdate = true;
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true; };
  const held = puck(3.9); g.add(held.g); held.led.scale.setScalar(1.6);
  return { g, live, place, spots, held, halos };
};

// ======================= SHOP (1956 workshop) =======================
export const buildShop = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.2, z1: 2.4, h: SHOP_H, wall: "#d8e4dc", lower: "#4f6f8a", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#ece6d6", "#c8a878"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.7 }),
    holes: [{ wall: "back", u0: 1.0, u1: 2.4, y0: 1.1, y1: 2.3, frame: "#6b4a35" }] }));
  const Bn = BENCH; A.box(Bn.w, Bn.top - 0.06, Bn.d - 0.06, mt("#8a5a36"), Bn.at[0], (Bn.top - 0.06) / 2, Bn.at[1], 0.02); A.box(Bn.w + 0.06, 0.06, Bn.d, mt("#5a3a24", 0.3), Bn.at[0], Bn.top - 0.03, Bn.at[1], 0.012);
  // the recorder box (grey, dials), the oscilloscope, the parts bin, a soldering iron, the shelf, the trash can
  const [bx, by, bz] = BOX; A.box(0.36, 0.22, 0.26, mt("#7c858e", 0.5), bx, by + 0.11, bz, 0.02);
  for (let i = 0; i < 3; i++) { A.cyl(0.025, 0.02, mt("#1e1e22"), bx - 0.1 + i * 0.1, by + 0.08, bz + 0.135, [Math.PI / 2, 0, 0], 14); }
  A.box(0.4, 0.3, 0.3, mt("#3a3a40", 0.5), 0.65, Bn.top + 0.15, Bn.at[1] - 0.15, 0.02);
  const [nx, ny, nz] = BIN; A.box(0.36, 0.05, 0.26, mt("#c99a5e"), nx, ny + 0.025, nz, 0.005);
  for (let i = 0; i < 3; i++) A.box(0.005, 0.05, 0.26, mt("#8a5a36"), nx - 0.06 + i * 0.06, ny + 0.03, nz, 0);
  const R = rnd(14); for (let i = 0; i < 40; i++) A.cyl(0.006, 0.04, mt(["#e0533d", "#f2b630", "#3d7ee0", "#c8a878", "#4fb06a"][i % 5]), nx - 0.15 + R() * 0.3, ny + 0.05, nz - 0.11 + R() * 0.22, [R() * 3, 0, Math.PI / 2], 6);
  A.cyl(0.01, 0.22, mt("#2c2c30"), -0.2, Bn.top + 0.02, Bn.at[1] + 0.2, [0, 0, Math.PI / 2], 8);
  shelfOfJars(A, -1.8, -3.05, 1.8, [1.0, 1.5, 2.0], 91);
  A.cyl(0.2, 0.45, mt("#5d646b", 0.4), TRASH[0], 0.225, TRASH[1], [0, 0, 0], 20, 0.17);
  lamp(A, 0, SHOP_H, -1.4);
  g.add(A.done());
  const bulb = mesh(new THREE.SphereGeometry(0.04, 14, 10), mt("#ff3a24", 0, 0.2), [bx + 0.12, by + 0.25, bz]); g.add(bulb);
  const bulbHot = mesh(new THREE.SphereGeometry(0.045, 14, 10), mt("#ff6a3a", 0, 4), [bx + 0.12, by + 0.25, bz]); g.add(bulbHot);
  const glow = new THREE.PointLight("#ff4a2a", 0, 2.5, 2); glow.position.set(bx + 0.12, by + 0.4, bz + 0.1); g.add(glow);
  // the scope screen: a pulse line drawn on a canvas
  const sc = canvas(256, 192), sx = sc.getContext("2d")!, st = texOf(sc);
  const scr = mesh(new THREE.PlaneGeometry(0.3, 0.22), new THREE.MeshStandardMaterial({ map: st, emissive: new THREE.Color("#ffffff"), emissiveMap: st, emissiveIntensity: 0.9 }), [0.65, Bn.top + 0.16, Bn.at[1] + 0.005]); scr.castShadow = false; g.add(scr);
  const drawScope = (F: number, on: boolean) => { sx.fillStyle = "#0e2418"; sx.fillRect(0, 0, 256, 192); sx.strokeStyle = "#1f4a30"; sx.lineWidth = 1; for (let i = 1; i < 8; i++) { sx.beginPath(); sx.moveTo(i * 32, 0); sx.lineTo(i * 32, 192); sx.stroke(); }
    sx.strokeStyle = "#7dff9a"; sx.lineWidth = 4; sx.beginPath(); for (let x = 0; x <= 256; x += 2) { const u = ((x + F * 6) % 128); const y = on && u > 56 && u < 72 ? 96 - 70 * Math.sin(((u - 56) / 16) * Math.PI) : 96 + 2 * Math.sin(x * 0.3 + F); x === 0 ? sx.moveTo(x, y) : sx.lineTo(x, y); } sx.stroke(); st.needsUpdate = true; };
  const resistor = new THREE.Group(); g.add(resistor); resistor.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.05, 10), mt("#c8a878"), [0, 0, 0], [0, 0, Math.PI / 2]));
  for (let i = 0; i < 3; i++) resistor.add(mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.006, 10), mt(["#5a3420", "#1a1a1a", "#4fb06a"][i]), [-0.014 + i * 0.012, 0, 0], [0, 0, Math.PI / 2]));
  resistor.add(mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.12, 6), mt("#c9ced4", 0.9), [0, 0, 0], [0, 0, Math.PI / 2]));
  const boxHeld = new THREE.Group(); g.add(boxHeld); boxHeld.add(mesh(new THREE.BoxGeometry(0.3, 0.18, 0.2), mt("#7c858e", 0.5)));
  const heldBulb = mesh(new THREE.SphereGeometry(0.035, 12, 8), mt("#ff6a3a", 0, 3), [0.1, 0.11, 0]); boxHeld.add(heldBulb);
  return { g, live, bulb, bulbHot, glow, drawScope, resistor, boxHeld, heldBulb };
};

// ======================= WARD (1950s hospital) =======================
export const buildWard = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.0, z1: 2.4, h: 3.0, wall: "#e4eef0", lower: "#7fb8b0", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#f2efe6", "#a8c8c4"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.6 }),
    holes: [{ wall: "back", u0: -2.6, u1: -1.4, y0: 1.1, y1: 2.3, frame: "#f2ede2" }] }));
  // the bed (behind the patient), the big pacemaker cart, the wall socket, a floor polisher
  A.box(1.0, 0.5, 2.0, mt("#c9ced4", 0.5), -1.6, 0.25, -1.9, 0.02); A.box(0.95, 0.12, 1.95, mt("#fbf8f2"), -1.6, 0.56, -1.9, 0.04); A.box(0.6, 0.12, 0.35, mt("#ffffff"), -1.6, 0.66, -2.65, 0.05);
  const C = CART; A.box(C.w, C.h - 0.15, C.d, mt("#8a949e", 0.5), C.at[0], 0.15 + (C.h - 0.15) / 2, C.at[1], 0.03);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A.cyl(0.06, 0.05, mt("#1e1e22"), C.at[0] + dx * (C.w / 2 - 0.08), 0.06, C.at[1] + dz * (C.d / 2 - 0.08), [0, 0, Math.PI / 2], 14);
  for (let i = 0; i < 3; i++) { A.cyl(0.06, 0.02, mt("#1e1e22"), C.at[0] - 0.2 + i * 0.2, 0.85, C.at[1] + C.d / 2 + 0.01, [Math.PI / 2, 0, 0], 18); A.cyl(0.05, 0.022, mt("#f4f2ec", 0, 0.3), C.at[0] - 0.2 + i * 0.2, 0.85, C.at[1] + C.d / 2 + 0.012, [Math.PI / 2, 0, 0], 18); }
  A.box(0.22, 0.28, 0.03, mt("#f4f2ec"), SOCKET[0], SOCKET[1], SOCKET[2] - 0.03, 0.01); for (const dx of [-0.03, 0.03]) A.box(0.015, 0.04, 0.01, mt("#1e1e22"), SOCKET[0] + dx, SOCKET[1], SOCKET[2] - 0.012, 0);
  A.cyl(0.2, 0.12, mt("#c8362e", 0.4), 1.85, 0.06, -1.6, [0, 0, 0], 20); A.cyl(0.02, 1.1, mt("#c9ced4", 0.8), 1.85, 0.6, -1.4, [-0.35, 0, 0], 8);
  g.add(A.done());
  const lights: THREE.Mesh[] = []; for (let i = 0; i < 4; i++) { const l = mesh(new THREE.SphereGeometry(0.025, 10, 8), mt(["#ff3a24", "#4fb06a", "#f2b630", "#ff3a24"][i], 0, 3), [C.at[0] - 0.24 + i * 0.16, 0.65, C.at[1] + C.d / 2 + 0.01]); g.add(l); lights.push(l); }
  // the cord: cart → floor → socket; rebuilt when the plug moves
  const cordM = mt("#2c2c30", 0.4); let cord = new THREE.Mesh(new THREE.BufferGeometry(), cordM); g.add(cord);
  const plug = mesh(new THREE.BoxGeometry(0.06, 0.08, 0.05), mt("#2c2c30", 0.4)); g.add(plug);
  const setPlug = (p: THREE.Vector3) => { plug.position.copy(p);
    const a = new THREE.Vector3(C.at[0] + C.w / 2, 0.3, C.at[1]), pts = [a, new THREE.Vector3(a.x + 0.15, 0.02, a.z + 0.2), new THREE.Vector3((a.x + p.x) / 2, 0.02, (a.z + p.z) / 2 + 0.3), new THREE.Vector3(p.x, Math.max(0.02, p.y - 0.25), p.z + 0.15), p];
    cord.geometry.dispose(); cord.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 6, false); };
  return { g, live, lights, setPlug };
};

// ======================= BARN =======================
export const buildBarn = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.2, x1: 3.2, z0: -3.2, z1: 2.4, h: 3.4, wall: "#9a4a32", lower: "#7a3a28", ceil: "#6b4a35", floor: paintedWood({ base: "#a07a4a", width: 0.22, metres: 2.4, seed: 17 }),
    holes: [{ wall: "back", u0: -2.6, u1: -1.6, y0: 1.2, y1: 2.2, frame: "#f2ede2" }] }));
  for (let i = 0; i < 6; i++) A.box(0.14, 3.4, 0.1, mt("#6b3a24"), -2.9 + i * 1.16, 1.7, -3.12, 0.01);
  for (const [x, z, h] of [[-2.4, -2.5, 0], [-2.4, -2.5, 0.5], [-1.7, -2.6, 0], [2.5, -1.0, 0], [2.5, -0.2, 0]]) A.box(0.9, 0.5, 0.5, mt("#e8c860"), x, 0.25 + h, z, 0.06);
  const T = TABLE; A.box(T.w, 0.06, T.d, mt("#8a5a36", 0.2), T.at[0], T.top - 0.03, T.at[1], 0.01);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A.box(0.07, T.top - 0.06, 0.07, mt("#6b4028"), T.at[0] + dx * (T.w / 2 - 0.08), (T.top - 0.06) / 2, T.at[1] + dz * (T.d / 2 - 0.08), 0.01);
  lamp(A, 2.0, 3.4, -0.6, "#ffd890");
  g.add(A.done());
  // fifty pucks in rows on the table, shown by count
  const units = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 20), mt("#c9ced4", 0.9), UNITS), leds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.01, 8, 6), mt("#ff3a24", 0, 3), UNITS);
  const d = new THREE.Object3D();
  for (let i = 0; i < UNITS; i++) { const c = i % 10, r = Math.floor(i / 10); d.position.set(T.at[0] - 1.05 + c * 0.23, T.top + 0.012, T.at[1] - 0.28 + r * 0.13); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); units.setMatrixAt(i, d.matrix);
    d.position.y += 0.014; d.position.z += 0.02; d.updateMatrix(); leds.setMatrixAt(i, d.matrix); }
  leds.castShadow = false; g.add(units, leds);
  const jar = new THREE.Group(); g.add(jar); jar.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.16, 18), new THREE.MeshStandardMaterial({ color: "#cfe8f0", transparent: true, opacity: 0.55, roughness: 0.2 })), mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 14), mt("#7fbf6a"), [0, -0.025, 0]));
  const suitcase = mesh(new THREE.BoxGeometry(0.5, 0.36, 0.16), mt("#7a4c2c", 0.3), [-0.95, 0.18, -1.25]); g.add(suitcase);
  return { g, live, units, leds, jar };
};

// ======================= SURGERY =======================
export const buildSurgery = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.4, z1: 2.4, h: 3.0, wall: "#cfe6dc", lower: "#5a9a84", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#e6f0ea", "#9cc8b8"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.6 }) }));
  const O = OPT; A.box(O.w, 0.1, O.l, mt("#c9ced4", 0.7), O.at[0], O.top - 0.05, O.at[1], 0.02); A.cyl(0.12, O.top - 0.1, mt("#8a949e", 0.6), O.at[0], (O.top - 0.1) / 2, O.at[1]);
  // the patient under a sheet: body, head with white hair, the sheet folded at the chest
  A.box(1.3, 0.22, 0.55, mt("#8fc8e8", 0.1), O.at[0] - 0.2, O.top + 0.11, O.at[1], 0.1);
  A.put(new THREE.SphereGeometry(0.14, 18, 12), mt("#fff0e2"), [O.at[0] + 0.62, O.top + 0.15, O.at[1]]);
  A.put(new THREE.SphereGeometry(0.145, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), mt("#f4f2ec"), [O.at[0] + 0.66, O.top + 0.16, O.at[1]], [0, 0, 1.3]);
  A.box(0.3, 0.1, 0.5, mt("#fbf8f2"), O.at[0] + 0.32, O.top + 0.07, O.at[1], 0.04);
  for (const dz of [-0.05, 0.05]) A.box(0.012, 0.035, 0.012, mt("#2e1a10"), O.at[0] + 0.66, O.top + 0.28, O.at[1] + dz, 0); A.put(new THREE.SphereGeometry(0.025, 10, 8), mt("#f4c8b0"), [O.at[0] + 0.66, O.top + 0.25, O.at[1] + 0.13]);
  // the overhead lamp, an instrument tray, the board of ten
  A.cyl(0.02, 0.4, mt("#c9ced4", 0.8), O.at[0] - 0.7, 2.8, O.at[1]); A.cyl(0.4, 0.15, mt("#e4e8ec", 0.6), O.at[0] - 0.7, 2.55, O.at[1], [0, 0, 0], 28, 0.25);
  A.box(0.6, 0.04, 0.4, mt("#c9ced4", 0.8), 1.5, 0.95, -1.4, 0.01); A.cyl(0.02, 0.95, mt("#8a949e"), 1.5, 0.475, -1.4);
  A.box(1.6, 0.9, 0.05, mt("#2f4a3a"), 0, 2.0, -3.36, 0.02);
  g.add(A.done());
  const lampFace = mesh(new THREE.CircleGeometry(0.3, 28), mt("#fffbe8", 0, 2.2), [O.at[0] - 0.7, 2.47, O.at[1]], [Math.PI / 2, 0, 0]); g.add(lampFace);
  const hearts: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) { const h = mesh(new THREE.SphereGeometry(0.06, 14, 10), mt("#ff3a24", 0, 2.2), [-0.6 + (i % 5) * 0.3, 2.2 - Math.floor(i / 5) * 0.38, -3.3]); g.add(h); hearts.push(h); }
  const sign10 = sign("PATIENTS 1960", 1.2, 0.22, { bg: "#2f4a3a" }); sign10.position.set(0, 2.62, -3.33); g.add(sign10);
  const held = puck(1.8); g.add(held.g);
  return { g, live, hearts, held };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
