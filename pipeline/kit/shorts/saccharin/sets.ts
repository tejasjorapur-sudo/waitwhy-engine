// Saccharin short · THE SETS: six places built ONCE from reusable functions (room shell, signs, shelves, furniture, the tub),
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
import { TABLE, PLATE, BENCH, TAR, BEAKERS, TUB, COUNTER, DESK, CUP } from "./layout";

const GLASS = () => new THREE.MeshStandardMaterial({ color: "#e8f4f4", transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false });
const LIQ = ["#e0533d", "#3d7ee0", "#7ad84a", "#f07fb0", "#a05ad2", "#f2b630"];
/** golden SPARKLES (the sweet chemical made visible): small emissive stars that twinkle around a point */
export const makeSparkles = (n = 14, c = "#ffe27a") => { const g = new THREE.Group(), R = rnd(91 + n), seeds: number[][] = [];
  for (let i = 0; i < n; i++) { const m = mesh(new THREE.OctahedronGeometry(0.022, 0), mt(c, 0.2, 2.4)); m.castShadow = false; m.userData.noInk = true; g.add(m); seeds.push([R(), R(), R(), R()]); }
  g.userData.noInk = true;
  const set = (p: THREE.Vector3, r: number, k: number, F: number) => { g.visible = k > 0.02; if (!g.visible) return;
    g.children.forEach((m, i) => { const [a, b, cc, d] = seeds[i], t = F * 0.05 + d * 6, tw = 0.5 + 0.5 * Math.sin(F * 0.35 + i * 1.7);
      m.position.set(p.x + r * (a - 0.5) * 2 * Math.cos(t), p.y + r * (b - 0.3) * 1.6 + 0.02 * Math.sin(t * 2), p.z + r * (cc - 0.5) * 2 * Math.sin(t)); m.scale.setScalar(k * (0.4 + 0.9 * tw)); m.rotation.set(t, t * 1.3, 0); }); };
  return { g, set }; };
/** a dinner ROLL: a squashed golden bun */
const roll = (bite = false) => { const g = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(0.07, 18, 12), mt("#d99a4a", 0.2)); b.scale.set(1.15, 0.75, 0.95); g.add(b);
  g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), mt("#c07a32", 0.2), [0, 0.05, 0])); if (bite) g.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), mt("#fbf0d8"), [0.07, 0.01, 0.02])); return g; };
const beakerMesh = (i: number) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.14, 16), GLASS(), [0, 0.07, 0]), mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.08, 16), mt(LIQ[i % LIQ.length], 0.3, 0.35), [0, 0.045, 0])); return g; };

// ======================= DINING ROOM (his home, 1879, evening) =======================
export const buildDining = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.2, x1: 2.2, z0: -3.4, z1: 2.0, h: 2.8, wall: "#c86a4a", lower: "#5a3a24", ceil: "#f2e2c8", floor: paintedWood({ base: "#8a5a36", width: 0.16, metres: 2.4, seed: 17 }),
    holes: [{ wall: "back", u0: -1.8, u1: -0.9, y0: 1.1, y1: 2.3, frame: "#f2e2c8" }] }));
  const T = TABLE; A.box(T.w, 0.05, T.d, mt("#6b3f22", 0.3), T.at[0], T.top - 0.025, T.at[1], 0.01); for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box(0.06, T.top - 0.05, 0.06, mt("#5a3a24"), T.at[0] + sx * (T.w / 2 - 0.08), (T.top - 0.05) / 2, T.at[1] + sz * (T.d / 2 - 0.08), 0.01);
  A.box(T.w * 0.9, 0.006, T.d * 0.55, mt("#f4efe0"), T.at[0], T.top + 0.003, T.at[1], 0.002);
  A.cyl(0.17, 0.015, mt("#fbf8f0", 0.4), PLATE[0], PLATE[1] + 0.01, PLATE[2], [0, 0, 0], 24); A.cyl(0.17, 0.015, mt("#fbf8f0", 0.4), 0.35, PLATE[1] + 0.01, PLATE[2] + 0.05, [0, 0, 0], 24);
  A.cyl(0.04, 0.12, mt("#c9a060", 0.8), 0.5, T.top + 0.06, T.at[1] - 0.2, [0, 0, 0], 12); A.cyl(0.03, 0.12, mt("#fbf6ea"), 0.5, T.top + 0.18, T.at[1] - 0.2, [0, 0, 0], 12);
  A.box(0.5, 1.2, 0.45, mt("#6b3f22"), 1.7, 0.6, -2.9, 0.02); A.box(0.55, 0.05, 0.5, mt("#5a3a24"), 1.7, 1.22, -2.9, 0.01);
  for (let i = 0; i < 4; i++) A.cyl(0.11, 0.015, mt(["#3d63a8", "#fbf8f0", "#c8362e", "#fbf8f0"][i], 0.4), 1.55 + (i % 2) * 0.3, 1.38 + Math.floor(i / 2) * 0.27, -3.12, [Math.PI / 2, 0, 0], 20);
  lamp(A, 0.0, 2.8, -1.9, "#ffe2b0");
  g.add(A.done());
  const tick = clock(g, [0.9, 2.1, -3.33], 0);
  poster(g, (x, W, H) => { x.fillStyle = "#e8d8b0"; x.fillRect(0, 0, W, H); x.fillStyle = "#6aa86a"; x.fillRect(W * 0.1, H * 0.45, W * 0.8, H * 0.45); x.fillStyle = "#5aa0e8"; x.fillRect(W * 0.1, H * 0.1, W * 0.8, H * 0.35); x.fillStyle = "#f2b630"; x.beginPath(); x.arc(W * 0.7, H * 0.28, H * 0.1, 0, 7); x.fill(); x.strokeStyle = "#c9a060"; x.lineWidth = 22; x.strokeRect(11, 11, W - 22, H - 22); }, 0.7, 0.5, [-0.1, 1.85, -3.33]);
  const rolls = [roll(), roll(), roll()]; rolls.forEach((r, i) => { r.position.set(PLATE[0] - 0.07 + i * 0.07, PLATE[1] + 0.05, PLATE[2] + (i % 2) * 0.05); g.add(r); });
  const held = roll(true); g.add(held);
  const flame = mesh(new THREE.ConeGeometry(0.018, 0.06, 10), mt("#ffb030", 0, 3), [0.5, T.top + 0.27, T.at[1] - 0.2]); flame.castShadow = false; flame.userData.noInk = true; g.add(flame);
  const spark = makeSparkles(16), spark2 = makeSparkles(10); g.add(spark.g, spark2.g);
  return { g, held, flame, spark, spark2, tick };
};

// ======================= LAB (Johns Hopkins, 1879) =======================
export const buildLab = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.2, x1: 2.6, z0: -3.2, z1: 2.2, h: 3.0, wall: "#d8dcc8", lower: "#4a6a5a", floor: new THREE.MeshStandardMaterial({ map: tileTex("#d8d0c0", "#9a8a74", 8), roughness: 0.8 }),
    holes: [{ wall: "back", u0: 1.2, u1: 2.2, y0: 1.1, y1: 2.5, frame: "#5a6070" }] }));
  const Bn = BENCH; A.box(Bn.w, Bn.top - 0.06, Bn.d - 0.06, mt("#5a3a24"), Bn.at[0], (Bn.top - 0.06) / 2, Bn.at[1], 0.02); A.box(Bn.w + 0.06, 0.06, Bn.d, mt("#2c2c30", 0.3), Bn.at[0], Bn.top - 0.03, Bn.at[1], 0.012);
  // the coal tar pot on a burner
  A.cyl(0.03, 0.12, mt("#3a3a40", 0.6), TAR[0], TAR[1] + 0.06, TAR[2], [0, 0, 0], 10); A.cyl(0.13, 0.17, mt("#2c2c30", 0.6), TAR[0], TAR[1] + 0.2, TAR[2], [0, 0, 0], 20);
  shelfOfJars(A, -0.6, -3.0, 1.4, [1.25, 1.7, 2.15], 47); shelfOfJars(A, -1.95, -1.5, 1.4, [1.0, 1.5], 53, Math.PI / 2);
  A.box(0.5, 0.9, 0.5, mt("#6b4a35"), 1.9, 0.45, -1.5, 0.02);
  lamp(A, 0.1, 3.0, -1.5, "#fff1d2");
  g.add(A.done());
  const tick = clock(g, [0.6, 2.3, -3.13], 0);
  poster(g, (x, W, H) => { x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H); x.fillStyle = "#2F5FA8"; x.fillRect(0, 0, W, H * 0.28); x.fillStyle = "#fbf6ea"; x.font = `900 ${H * 0.18}px Arial Black, Arial`; x.textAlign = "center"; x.fillText("JOHNS HOPKINS", W / 2, H * 0.2);
    x.fillStyle = "#2c2c30"; x.font = `900 ${H * 0.4}px Arial Black, Arial`; x.fillText("1879", W / 2, H * 0.74); x.strokeStyle = "#2c2c30"; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); }, 0.6, 0.55, [1.45, 1.75, -3.13]);
  // the tar (black, bubbling) and a stirring stick
  const tar = mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 20), mt("#141016", 0.9), [TAR[0], TAR[1] + 0.27, TAR[2]]); g.add(tar);
  const bubbles = [0, 1, 2].map(() => { const b = mesh(new THREE.SphereGeometry(0.025, 10, 8), mt("#1c1820", 0.9)); g.add(b); return b; });
  const smoke = [0, 1, 2, 3].map(() => { const b = mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshStandardMaterial({ color: "#8a8478", transparent: true, opacity: 0.45, depthWrite: false })); b.castShadow = false; b.userData.noInk = true; g.add(b); return b; });
  const stick = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.45, 8), mt("#8a5a36")); g.add(stick);
  const beakers = BEAKERS.map((p, i) => { const b = beakerMesh(i); b.position.set(...p); g.add(b); return b; });
  const paper = new THREE.Group(); const pw = sign("PATENT", 0.42, 0.3, { bg: "#fbf6ea", fg: "#c8362e", border: "#c9a060", e: 0.4 }); paper.add(pw); g.add(paper);
  const spark = makeSparkles(16); g.add(spark.g);
  return { g, tar, bubbles, smoke, stick, beakers, paper, spark, tick };
};

// ======================= BATHROOM (the exaggeration: one pinch sweetens a whole bathtub) =======================
export const buildBath = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -1.8, x1: 1.8, z0: -3.0, z1: 1.8, h: 2.7, wall: "#e8f0f0", lower: "#5aa0b8", floor: new THREE.MeshStandardMaterial({ map: tileTex("#f4f2ec", "#5aa0b8", 10), roughness: 0.6 }),
    holes: [{ wall: "back", u0: 0.9, u1: 1.5, y0: 1.4, y1: 2.2, frame: "#f4f2ec" }] }));
  const T = TUB, tw = mt("#fbfbf8", 0.5); A.box(T.w, 0.06, T.d, tw, T.at[0], 0.03, T.at[1], 0.01);
  for (const sx of [-1, 1]) A.box(0.07, T.h, T.d, tw, T.at[0] + sx * (T.w / 2 - 0.035), T.h / 2, T.at[1], 0.03); for (const sz of [-1, 1]) A.box(T.w, T.h, 0.07, tw, T.at[0], T.h / 2, T.at[1] + sz * (T.d / 2 - 0.035), 0.03); for (const sx of [-1, 1]) A.cyl(0.04, 0.12, mt("#c9a060", 0.8), T.at[0] + sx * (T.w / 2 - 0.12), 0.06, T.at[1] + T.d / 2 - 0.08, [0, 0, 0], 10);
  A.cyl(0.02, 0.3, mt("#c9a060", 0.9), T.at[0] - T.w / 2 + 0.12, T.h + 0.15, T.at[1] - T.d / 2 + 0.06, [0, 0, 0], 10); A.cyl(0.018, 0.14, mt("#c9a060", 0.9), T.at[0] - T.w / 2 + 0.12, T.h + 0.29, T.at[1] - T.d / 2 + 0.12, [Math.PI / 2, 0, 0], 10);
  A.box(0.5, 0.04, 0.2, mt("#8a5a36"), -1.2, 1.4, -2.9, 0.01); for (let i = 0; i < 3; i++) A.cyl(0.04, 0.14, mt(["#f07fb0", "#3d7ee0", "#f2b630"][i], 0.5), -1.38 + i * 0.17, 1.49, -2.9, [0, 0, 0], 12);
  lamp(A, 0.0, 2.7, -1.2, "#fff4e0");
  g.add(A.done());
  const water = mesh(new THREE.BoxGeometry(T.w - 0.14, 0.02, T.d - 0.14), mt("#5ac8e8", 0.7, 0.25), [T.at[0], T.h - 0.1, T.at[1]]); g.add(water);
  const duck = new THREE.Group(); duck.add(mesh(new THREE.SphereGeometry(0.06, 14, 10), mt("#f2c230", 0.4), [0, 0, 0]), mesh(new THREE.SphereGeometry(0.04, 12, 10), mt("#f2c230", 0.4), [0.05, 0.05, 0]), mesh(new THREE.ConeGeometry(0.015, 0.04, 8), mt("#e8873a"), [0.1, 0.05, 0], [0, 0, -Math.PI / 2])); duck.scale.set(1, 0.85, 1); g.add(duck);
  const grains = [0, 1, 2, 3, 4, 5].map(() => { const b = mesh(new THREE.SphereGeometry(0.01, 6, 5), mt("#fbfbf8", 0.1, 0.6)); b.castShadow = false; g.add(b); return b; });
  const spark = makeSparkles(22); g.add(spark.g);
  return { g, water, duck, grains, spark };
};

// ======================= FACTORY (his saccharin works) =======================
export const buildFactory = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.6, z1: 2.4, h: 3.8, wall: "#b8a890", lower: "#6b4a35", floor: new THREE.MeshStandardMaterial({ map: tileTex("#9a9084", "#8a8074", 6), roughness: 0.85 }),
    holes: [{ wall: "back", u0: -2.4, u1: -1.4, y0: 1.6, y1: 3.0, frame: "#3a3a40" }, { wall: "back", u0: 1.4, u1: 2.4, y0: 1.6, y1: 3.0, frame: "#3a3a40" }] }));
  for (const x of [-1.9, 1.9]) { A.cyl(0.35, 1.6, mt("#b87333", 0.8), x, 0.8, -2.9, [0, 0, 0], 22); A.cyl(0.36, 0.06, mt("#7a4c2c", 0.6), x, 1.2, -2.9, [0, 0, 0], 22); A.cyl(0.05, 2.0, mt("#9aa4b0", 0.8), x, 2.6, -2.9, [0, 0, 0], 10); }
  A.cyl(0.06, 4.0, mt("#9aa4b0", 0.8), 0, 3.6, -2.9, [0, 0, Math.PI / 2], 10);
  for (let i = 0; i < 6; i++) A.box(0.42, 0.34, 0.42, mt(i % 2 ? "#c9a060" : "#a87a40"), -1.0 + (i % 3) * 0.45 + (i > 2 ? 2.2 : 0), 0.17 + (i % 2) * 0.34, -1.5 + (i > 2 ? 0.2 : 0), 0.01);
  A.box(0.55, 0.5, 0.45, mt("#a87a40"), 0.5, 0.25, -1.7, 0.01); lamp(A, -0.8, 3.8, -1.6, "#fff4e0"); lamp(A, 0.9, 3.8, -1.6, "#fff4e0");
  g.add(A.done());
  const sg = sign("FAHLBERG\nSACCHARIN WORKS", 1.6, 0.55, { bg: "#2F5FA8" }); sg.position.set(0, 2.75, -3.58); g.add(sg);
  const coins = new THREE.Group(); const R = rnd(7);
  for (let i = 0; i < 40; i++) { const c = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 14), mt("#f2c230", 0.9, 0.25)); const a = R() * 6.28, r = R() * 0.22; c.position.set(0.5 + r * 0.8 * Math.cos(a), 0.504 + i * 0.004, -1.7 + r * 0.6 * Math.sin(a)); c.rotation.set((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4); c.userData.i = i; coins.add(c); }
  g.add(coins);
  const bags = [0, 1, 2].map((i) => { const b = new THREE.Group(); b.add(mesh(new THREE.SphereGeometry(0.15, 14, 10), mt("#d8c8a0"), [0, 0.13, 0]), mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.08, 10), mt("#d8c8a0"), [0, 0.29, 0])); b.position.set(-0.75 + i * 0.25, 0, -1.55 + (i % 2) * 0.1); g.add(b); return b; });
  return { g, coins, bags };
};

// ======================= SHOP (wartime, no sugar) =======================
const tin = () => { const t = new THREE.Group(); t.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 16), mt("#f07fb0", 0.5), [0, 0.06, 0]), mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 16), mt("#fbf6ea", 0.3), [0, 0.06, 0]), mesh(new THREE.CylinderGeometry(0.063, 0.063, 0.012, 16), mt("#c9a060", 0.8), [0, 0.125, 0])); return t; };
export const buildShop = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.4, z1: 2.4, h: 3.0, wall: "#f2e8d0", lower: "#3d6a5a", floor: paintedWood({ base: "#9a6a42", width: 0.16, metres: 2.4, seed: 63 }),
    holes: [{ wall: "left", u0: -2.4, u1: -0.8, y0: 1.0, y1: 2.3 }] }));
  const C = COUNTER; A.box(C.w, C.top, C.d, mt("#7a4c2c"), C.at[0], C.top / 2, C.at[1], 0.02); A.box(C.w + 0.06, 0.05, C.d + 0.06, mt("#5a3a24", 0.3), C.at[0], C.top, C.at[1], 0.01);
  for (const y of [0.7, 1.25, 1.8, 2.35]) A.box(3.6, 0.04, 0.35, mt("#8a5a36"), 0.1, y, -3.2, 0.01);
  // the sugar shelf is EMPTY; one jar of sugar left, almost empty
  A.cyl(0.08, 0.2, GLASS(), -1.2, 1.37, -3.15, [0, 0, 0], 14); A.cyl(0.07, 0.02, mt("#fbfbf8"), -1.2, 1.28, -3.15, [0, 0, 0], 14);
  for (let i = 0; i < 9; i++) A.cyl(0.06, 0.14, mt(["#c8362e", "#3d63a8", "#4fb06a"][i % 3], 0.4), 0.3 + i * 0.16, 1.88, -3.15, [0, 0, 0], 12);
  lamp(A, 0.3, 3.0, -1.2, "#fff4e0");
  g.add(A.done());
  const sg = sign("NO SUGAR", 1.3, 0.34, { bg: "#c8362e" }); sg.position.set(-1.0, 2.72, -3.38); g.add(sg);
  const sg2 = sign("SACCHARIN\nHERE!", 0.8, 0.42, { bg: "#f07fb0", fg: "#fff", border: "#fff" }); sg2.position.set(0.9, 2.62, -3.38); g.add(sg2);
  for (let i = 0; i < 6; i++) { const t = tin(); t.position.set(C.at[0] - 0.55 + (i % 3) * 0.14, C.top + 0.025 + Math.floor(i / 3) * 0.13, C.at[1] + 0.05); g.add(t); }
  const held = [0, 1, 2].map(() => { const t = tin(); g.add(t); return t; });
  return { g, held };
};

// ======================= OVAL (the president's office) =======================
export const buildOval = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 3.0, wall: "#e8dcb8", lower: "#f4f0e4", ceil: "#fbf6ea", floor: new THREE.MeshStandardMaterial({ map: tileTex("#3d4a7a", "#34406e", 6), roughness: 0.9 }),
    holes: [{ wall: "back", u0: -1.0, u1: -0.2, y0: 0.9, y1: 2.5, frame: "#f4f0e4" }, { wall: "back", u0: 0.4, u1: 1.2, y0: 0.9, y1: 2.5, frame: "#f4f0e4" }] }));
  const D = DESK; A.box(D.w, D.top - 0.05, D.d, mt("#6b3f22", 0.4), D.at[0], (D.top - 0.05) / 2, D.at[1], 0.02); A.box(D.w + 0.06, 0.05, D.d + 0.06, mt("#5a3a24", 0.5), D.at[0], D.top - 0.025, D.at[1], 0.01);
  A.box(0.3, 0.02, 0.22, mt("#2F5FA8"), -0.4, D.top + 0.01, D.at[1] + 0.05, 0.002);
  A.cyl(0.02, 2.2, mt("#c9a060", 0.9), -1.6, 1.1, -2.9, [0, 0, 0], 10); A.put(new THREE.SphereGeometry(0.05, 12, 8), mt("#c9a060", 0.9), [-1.6, 2.25, -2.9]);
  lamp(A, 0.0, 3.0, -1.6, "#fff4e0");
  g.add(A.done());
  poster(g, (x, W, H) => { for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? "#fbf6ea" : "#c8362e"; x.fillRect(0, (i * H) / 7, W, H / 7 + 1); } x.fillStyle = "#2F5FA8"; x.fillRect(0, 0, W * 0.42, H * 0.57); x.fillStyle = "#fbf6ea"; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(W * 0.05 + (i % 4) * W * 0.1, H * 0.08 + Math.floor(i / 4) * H * 0.17, W * 0.02, 0, 7); x.fill(); } }, 0.75, 0.5, [-1.22, 1.85, -2.88]);
  const sg = sign("1917", 0.5, 0.24, { bg: "#2F5FA8" }); sg.position.set(1.7, 2.3, -3.38); g.add(sg);
  const cup = new THREE.Group(); cup.position.set(...CUP); cup.add(mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 16), mt("#fbf8f0", 0.5), [0, 0.04, 0]), mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 18), mt("#fbf8f0", 0.5), [0, 0.004, 0]), mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.005, 16), mt("#6b3f22", 0.6), [0, 0.075, 0])); g.add(cup);
  const tablet = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.01, 14), mt("#ffffff", 0.2, 0.9)); g.add(tablet);
  const splash = new THREE.Mesh(new THREE.RingGeometry(0.01, 0.02, 16), new THREE.MeshBasicMaterial({ color: "#f4e0c0", transparent: true, opacity: 0.8 })); splash.rotation.x = -Math.PI / 2; splash.userData.noInk = true; g.add(splash);
  return { g, cup, tablet, splash };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
