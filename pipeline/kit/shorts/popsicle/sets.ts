// Popsicle short · THE SETS: six places built ONCE from reusable functions (room shell, signs, shelves, furniture, the tub),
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
import { RAIL, CUP_P, TABLE, CUP_K, STALL, DESK } from "./layout";

const GLASS = () => new THREE.MeshStandardMaterial({ color: "#e8f4f4", transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false });
/** an ICE POP: origin at the bottom of the stick, the ice on top (rounded, frosty) */
export const makePop = (c = "#f07a3a", s = 1) => { const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(0.014, 0.1, 0.005), mt("#e8c890", 0.1), [0, 0.05, 0]));
  const ice = mesh(new THREE.CapsuleGeometry(0.035, 0.07, 6, 12), mt(c, 0.6, 0.25), [0, 0.14, 0]); ice.scale.set(1, 1, 0.45); g.add(ice);
  g.add(mesh(new THREE.CapsuleGeometry(0.036, 0.02, 4, 10), mt("#ffffff", 0.4, 0.3), [0.012, 0.17, 0.006])); g.children[2].scale.set(0.35, 1, 0.3);
  g.scale.setScalar(s); return g; };
/** a glass cup with soda and a stick; .ice grows */
const makeCup = () => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.13, 16), GLASS(), [0, 0.065, 0]));
  const soda = mesh(new THREE.CylinderGeometry(0.05, 0.043, 0.1, 16), mt("#f07a3a", 0.5, 0.2), [0, 0.052, 0]); g.add(soda);
  const ice = mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.1, 16), mt("#bfe4ff", 0.4, 0.5), [0, 0.053, 0]); ice.visible = false; g.add(ice);
  const stick = mesh(new THREE.BoxGeometry(0.012, 0.18, 0.004), mt("#e8c890", 0.1), [0.01, 0.12, 0]); stick.rotation.z = 0.12; g.add(stick); return { g, soda, ice, stick }; };
/** night sky backdrop with stars (a big inside-out sphere, unlit) */
const nightSky = (r = 40) => { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d")!; const gr = x.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#0c1430"); gr.addColorStop(0.55, "#22305e"); gr.addColorStop(1, "#3a4a7a"); x.fillStyle = gr; x.fillRect(0, 0, 1024, 512);
  const R = rnd(5); x.fillStyle = "#fff8e0"; for (let i = 0; i < 260; i++) { x.globalAlpha = 0.4 + 0.6 * R(); x.beginPath(); x.arc(R() * 1024, R() * 300, 0.6 + R() * 1.6, 0, 7); x.fill(); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })); m.userData.noInk = true; return m; };

// ======================= PORCH (1905, a freezing night) =======================
export const buildPorch = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 2.8, wall: "#e8dcc0", lower: "#6b8a9a", ceil: "#d8ccb0", floor: paintedWood({ base: "#8a6a4a", width: 0.14, metres: 2.4, seed: 51 }),
    holes: [{ wall: "back", u0: 0.9, u1: 1.7, y0: 1.0, y1: 2.1, frame: "#fbf6ea" }, { wall: "left", u0: -2.8, u1: 1.2, y0: 0.0, y1: 2.6, frame: "#d8ccb0" }, { wall: "right", u0: -2.8, u1: 1.2, y0: 0.0, y1: 2.6, frame: "#d8ccb0" }] }));
  const sky = nightSky(30); g.add(sky);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mt("#dfe8f4", 0.1)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; g.add(ground);
  // the door into the house (warm light behind its glass), the railing with posts
  A.box(0.9, 2.1, 0.06, mt("#6b3f22", 0.3), -0.85, 1.05, -3.36, 0.01); A.box(0.5, 0.6, 0.065, mt("#ffd890", 0, 1.2), -0.85, 1.55, -3.355, 0.005); A.put(new THREE.SphereGeometry(0.035, 10, 8), mt("#c9a060", 0.9), [-0.5, 1.0, -3.3]);
  A.box(0.8, 1.1, 0.02, mt("#ffd890", 0, 1.0), 1.3, 1.55, -3.39, 0.002);
  const R = RAIL; A.box(R.w, 0.06, R.d, mt("#fbf6ea", 0.2), R.at[0], R.top - 0.03, R.at[1], 0.01); for (let i = 0; i < 9; i++) A.box(0.04, R.top - 0.06, 0.04, mt("#fbf6ea", 0.2), R.at[0] - R.w / 2 + 0.05 + i * (R.w - 0.1) / 8, (R.top - 0.06) / 2, R.at[1], 0.005);
  A.box(0.5, 0.45, 0.45, mt("#a87a40"), -1.7, 0.225, -2.6, 0.01);
  g.add(A.done());
  const frost = mesh(new THREE.BoxGeometry(R.w + 0.01, 0.012, R.d + 0.01), mt("#f4faff", 0.3, 0.3), [R.at[0], R.top + 0.004, R.at[1]]); frost.castShadow = false; g.add(frost);
  const cup = makeCup(); cup.g.position.set(...CUP_P); g.add(cup.g);
  const pop = makePop(); g.add(pop);
  const flakes = [...Array(30)].map((_, i) => { const f = mesh(new THREE.SphereGeometry(0.02, 6, 5), mt("#ffffff", 0, 0.8)); f.castShadow = false; f.userData.noInk = true; f.userData.s = [((i * 37) % 100) / 100, ((i * 53) % 100) / 100, ((i * 71) % 100) / 100]; g.add(f); return f; });
  return { g, frost, cup, pop, flakes };
};

// ======================= KITCHEN =======================
export const buildKitchen = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 2.8, wall: "#f2e2b8", lower: "#3d8a8a", floor: new THREE.MeshStandardMaterial({ map: tileTex("#f4f2ec", "#3d8a8a", 10), roughness: 0.7 }),
    holes: [{ wall: "back", u0: -1.9, u1: -1.0, y0: 1.2, y1: 2.2, frame: "#f4f2ec" }] }));
  const T = TABLE; A.box(T.w, 0.05, T.d, mt("#8a5a36", 0.3), T.at[0], T.top - 0.025, T.at[1], 0.01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(0.06, T.top - 0.05, 0.06, mt("#6b4a35"), T.at[0] + sx * (T.w / 2 - 0.08), (T.top - 0.05) / 2, T.at[1] + sz * (T.d / 2 - 0.08), 0.01);
  A.box(T.w * 0.85, 0.006, T.d * 0.6, mt("#c8362e"), T.at[0], T.top + 0.003, T.at[1], 0.002);
  A.box(0.12, 0.16, 0.05, mt("#f2c230", 0.2), -0.3, T.top + 0.08, T.at[1] + 0.05, 0.01);
  A.box(1.2, 0.9, 0.6, mt("#f4f2ec", 0.4), 1.6, 0.45, -3.0, 0.02); A.box(1.24, 0.04, 0.64, mt("#2c2c30", 0.5), 1.6, 0.92, -3.0, 0.01);
  A.box(1.2, 0.03, 0.28, mt("#8a5a36"), 1.6, 1.6, -3.25, 0.01); for (let i = 0; i < 4; i++) A.cyl(0.07, 0.16, mt(["#e8873a", "#3d63a8", "#f2c230", "#c8362e"][i], 0.4), 1.2 + i * 0.27, 1.7, -3.25, [0, 0, 0], 14);
  lamp(A, 0.0, 2.8, -1.9, "#fff1d2");
  g.add(A.done());
  const tick = clock(g, [0.9, 2.2, -3.33], 0);
  // the calendar: its year is drawn by code (1905 → 1922)
  const cc = document.createElement("canvas"); cc.width = 256; cc.height = 320; const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({ map: ct, emissive: new THREE.Color("#ffffff"), emissiveMap: ct, emissiveIntensity: 0.45, roughness: 0.8 })); cal.position.set(-0.15, 1.9, -3.33); g.add(cal);
  let shown = -1; const setYear = (y: number) => { if (y === shown) return; shown = y; const x = cc.getContext("2d")!; x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, 256, 320); x.fillStyle = "#c8362e"; x.fillRect(0, 0, 256, 80); x.fillStyle = "#fbf6ea"; x.font = "900 52px Arial Black, Arial"; x.textAlign = "center"; x.fillText("YEAR", 128, 60);
    x.fillStyle = "#1f2a48"; x.font = "900 92px Arial Black, Arial"; x.fillText(String(y), 128, 220); x.strokeStyle = "#1f2a48"; x.lineWidth = 6; x.strokeRect(3, 3, 250, 314); ct.needsUpdate = true; };
  setYear(1905);
  const pages = [0, 1, 2].map(() => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({ color: "#fbf6ea", side: THREE.DoubleSide, roughness: 0.8 })); p.castShadow = false; g.add(p); return p; });
  const cup = makeCup(); cup.g.position.set(...CUP_K); g.add(cup.g);
  const pops = ["#f07a3a", "#e0533d", "#a05ad2"].map((c) => { const p = makePop(c); g.add(p); return p; });
  return { g, cup, pops, cal, pages, setYear, tick };
};

// ======================= BALL (the firemen's ball, 1922) =======================
export const buildBall = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.6, z1: 2.4, h: 3.6, wall: "#f2e8d0", lower: "#8a2a24", ceil: "#f8f0e0", floor: paintedWood({ base: "#a87a4a", width: 0.18, metres: 2.4, seed: 71 }) }));
  for (let i = 0; i < 26; i++) { const x = -2.9 + i * 0.23, y = 3.0 - 0.18 * Math.sin((i / 25) * Math.PI); A.put(new THREE.ConeGeometry(0.09, 0.2, 3), mt(i % 3 === 0 ? "#c8362e" : i % 3 === 1 ? "#fbf6ea" : "#2F5FA8"), [x, y, -3.5], [Math.PI, 0, 0]); }
  A.box(1.6, 0.8, 0.5, mt("#c8362e", 0.4), -2.2, 0.4, -3.0, 0.02); A.cyl(0.12, 0.1, mt("#c9a060", 0.9), -2.5, 0.9, -3.0, [0, 0, 0], 16); A.cyl(0.05, 0.5, mt("#c9a060", 0.9), -2.0, 1.05, -3.0, [0, 0, Math.PI / 2], 12);
  for (const x of [-1.2, 1.2]) A.cyl(0.04, 0.4, mt("#c9a060", 0.9), x, 3.4, -1.8, [0, 0, 0], 8);
  lamp(A, -1.2, 3.6, -1.8, "#fff1d2"); lamp(A, 1.2, 3.6, -1.8, "#fff1d2");
  g.add(A.done());
  const sg = sign("FIREMEN'S BALL\n1922", 1.6, 0.6, { bg: "#c8362e" }); sg.position.set(0.3, 2.45, -3.58); g.add(sg);
  const tray = new THREE.Group(); tray.add(mesh(new THREE.BoxGeometry(0.5, 0.025, 0.3), mt("#c9a060", 0.8))); g.add(tray);
  const onTray = ["#f07a3a", "#e0533d", "#4fb06a", "#a05ad2", "#f2c230"].map((c, i) => { const p = makePop(c); p.rotation.x = -Math.PI / 2; p.position.set(-0.18 + i * 0.09, 0.02, 0.08); tray.add(p); return p; });
  const held = ["#e0533d", "#4fb06a"].map((c) => { const p = makePop(c); g.add(p); return p; });
  return { g, tray, onTray, held };
};

// ======================= BEACH (an amusement park by the sea) =======================
export const buildBeach = () => {
  const g = new THREE.Group(), A = new Builder();
  const bc = document.createElement("canvas"); bc.width = 1024; bc.height = 512; const bx = bc.getContext("2d")!; const gr = bx.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#4a98e8"); gr.addColorStop(0.62, "#cfe6f8"); bx.fillStyle = gr; bx.fillRect(0, 0, 1024, 512);
  bx.fillStyle = "#2f7ab8"; bx.fillRect(0, 330, 1024, 182); bx.fillStyle = "#e8d8a8"; bx.fillRect(0, 440, 1024, 72); bx.fillStyle = "#ffffff"; for (let i = 0; i < 12; i++) { bx.beginPath(); bx.ellipse(90 * i + 30, 80 + (i % 3) * 30, 50, 16, 0, 0, 7); bx.fill(); }
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const back = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 10, 48, 1, true, Math.PI * 0.55, Math.PI * 0.9), new THREE.MeshBasicMaterial({ map: bt, side: THREE.BackSide })); back.position.set(0, 3.5, 2); back.userData.noInk = true; g.add(back);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), mt("#e8d4a0")); sand.rotation.x = -Math.PI / 2; g.add(sand);
  const S = STALL; A.box(S.w, S.top, S.d, mt("#fbf6ea", 0.3), S.at[0], S.top / 2, S.at[1], 0.02); for (let i = 0; i < 7; i++) A.box(S.w / 7, S.top * 0.6, 0.01, mt(i % 2 ? "#c8362e" : "#fbf6ea"), S.at[0] - S.w / 2 + S.w / 14 + i * S.w / 7, S.top * 0.45, S.at[1] + S.d / 2 + 0.005, 0.001);
  for (const sx of [-1, 1]) A.box(0.06, 2.2, 0.06, mt("#fbf6ea"), S.at[0] + sx * (S.w / 2 - 0.03), 1.1, S.at[1] - 0.6, 0.01);
  for (let i = 0; i < 8; i++) A.box(S.w / 8 + 0.01, 0.06, 1.1, mt(i % 2 ? "#c8362e" : "#fbf6ea"), S.at[0] - S.w / 2 + S.w / 16 + i * S.w / 8, 2.2, S.at[1] - 0.35, 0.01);
  g.add(A.done());
  const sg = sign("FROZEN POPS", 1.3, 0.3, { bg: "#2F5FA8" }); sg.position.set(0, 2.45, S.at[1] + 0.2); g.add(sg);
  for (let i = 0; i < 6; i++) { const p = makePop(["#f07a3a", "#e0533d", "#4fb06a", "#a05ad2", "#f2c230", "#3d7ee0"][i]); p.position.set(S.at[0] - 0.5 + i * 0.2, S.top, S.at[1] + 0.1); g.add(p); }
  // a Ferris wheel far behind (it turns)
  const wheel = new THREE.Group(); wheel.position.set(-4.5, 4.0, -9); g.add(wheel);
  wheel.add(mesh(new THREE.TorusGeometry(2.4, 0.06, 8, 48), mt("#fbf6ea", 0.4)));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const sp = mesh(new THREE.BoxGeometry(0.04, 2.4, 0.04), mt("#fbf6ea")); sp.position.set(Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp);
    const car = mesh(new THREE.BoxGeometry(0.35, 0.3, 0.3), mt(["#c8362e", "#f2c230", "#3d7ee0"][i % 3], 0.3)); car.position.set(Math.cos(a) * 2.4, Math.sin(a) * 2.4 - 0.2, 0); wheel.add(car); }
  const legs = new Builder(); legs.box(0.1, 4.2, 0.1, mt("#fbf6ea"), -5.3, 2.1, -9, 0.01); legs.box(0.1, 4.2, 0.1, mt("#fbf6ea"), -3.7, 2.1, -9, 0.01); g.add(legs.done());
  const held = ["#4fb06a", "#a05ad2", "#f07a3a"].map((c) => { const p = makePop(c); g.add(p); return p; });
  return { g, wheel, held };
};

// ======================= OFFICE (the patent, the sale) =======================
export const buildOffice = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 3.0, wall: "#d8e0c8", lower: "#5a3a24", ceil: "#fbf6ea", floor: paintedWood({ base: "#8a5a36", width: 0.16, metres: 2.4, seed: 33 }),
    holes: [{ wall: "back", u0: -1.6, u1: -0.6, y0: 1.0, y1: 2.4, frame: "#fbf6ea" }] }));
  const D = DESK; A.box(D.w, D.top - 0.05, D.d, mt("#6b3f22", 0.4), D.at[0], (D.top - 0.05) / 2, D.at[1], 0.02); A.box(D.w + 0.06, 0.05, D.d + 0.06, mt("#5a3a24", 0.5), D.at[0], D.top - 0.025, D.at[1], 0.01);
  A.box(0.5, 1.3, 0.5, mt("#7a8088", 0.5), 1.8, 0.65, -2.9, 0.02); A.cyl(0.05, 0.25, mt("#2c2c30", 0.6), -0.55, D.top + 0.12, D.at[1] - 0.15, [0, 0, 0], 12);
  lamp(A, 0.0, 3.0, -1.6, "#fff4e0");
  g.add(A.done());
  const tick = clock(g, [0.6, 2.3, -3.33], 0);
  const sg = sign("1924", 0.5, 0.26, { bg: "#2F5FA8" }); sg.position.set(1.2, 2.3, -3.38); g.add(sg);
  const paper = sign("PATENT\nEPSICLE", 0.42, 0.34, { bg: "#fbf6ea", fg: "#c8362e", border: "#c9a060", e: 0.4 }); g.add(paper);
  const pop = makePop("#f07a3a", 1.2); pop.position.set(0.45, D.top + 0.012, D.at[1] + 0.1); pop.rotation.set(-Math.PI / 2, 0, 0.6); g.add(pop);
  return { g, paper, tick };
};

// ======================= MOON (a ladder of sticks) =======================
export const buildMoon = () => {
  const g = new THREE.Group();
  const sky = nightSky(60); g.add(sky);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mt("#3a5a4a", 0.1)); ground.rotation.x = -Math.PI / 2; g.add(ground);
  const moon = mesh(new THREE.SphereGeometry(4, 32, 20), mt("#fff4c8", 0.1, 1.6)); moon.position.set(6, 30, -40); moon.userData.noInk = true; g.add(moon);
  // the ladder: two rails and rungs that are giant pop sticks, leaning towards the moon
  const ladder = new THREE.Group(); ladder.position.set(0.4, 0, -3.0); g.add(ladder); const dir = new THREE.Vector3(6, 30, -37).normalize();
  ladder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const rungs: THREE.Mesh[] = []; for (let i = 0; i < 90; i++) { const r = mesh(new THREE.BoxGeometry(0.9, 0.08, 0.025), mt(i % 2 ? "#e8c890" : "#dcbc84", 0.1)); r.position.set(0, 0.3 + i * 0.42, 0); ladder.add(r); rungs.push(r); }
  const rails = [-0.42, 0.42].map((x) => { const r = mesh(new THREE.BoxGeometry(0.06, 1, 0.05), mt("#c8a870", 0.1)); r.position.set(x, 0, 0); ladder.add(r); return r; });
  const pop = makePop("#e0533d", 1.2); g.add(pop);
  return { g, rungs, rails, pop };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
