// Kleenex short · THE SETS: six places built ONCE from reusable functions (room shell, signs, shelves, furniture, the tub),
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
import { VAN, BOX, JAR, ROLLER, BALES, DESK, BIN } from "./layout";

const WHITE = () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.25, side: THREE.DoubleSide });
/** a TISSUE: a soft crumpled white square, origin at its centre */
export const makeTissue = (size = 0.15, seed = 3) => { const g = new THREE.PlaneGeometry(size, size, 6, 6), p = g.attributes.position, R = rnd(seed);
  for (let i = 0; i < p.count; i++) p.setZ(i, (R() - 0.5) * size * 0.18 + Math.sin(p.getX(i) * 30) * size * 0.04); g.computeVertexNormals();
  const m = new THREE.Mesh(g, WHITE()); m.castShadow = false; return m; };
/** a WWI GAS MASK: rubber face piece, two round eyepieces, a canister filter. Faces +z. */
export const makeGasMask = (s = 1) => { const g = new THREE.Group(), rub = mt("#4a5a3a", 0.3);
  const face = mesh(new THREE.SphereGeometry(0.15, 18, 14), rub); face.scale.set(1, 1.15, 0.55); g.add(face);
  for (const x of [-0.06, 0.06]) { g.add(mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 18), mt("#2c2c30", 0.6), [x, 0.04, 0.07], [Math.PI / 2, 0, 0])); g.add(mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.032, 18), mt("#cfe6f8", 0.9, 0.5), [x, 0.04, 0.075], [Math.PI / 2, 0, 0])); }
  g.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 16), mt("#7a8088", 0.7), [0, -0.09, 0.09], [Math.PI / 2 - 0.4, 0, 0]), mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 16), mt("#2c2c30", 0.6), [0, -0.11, 0.135], [Math.PI / 2 - 0.4, 0, 0]));
  g.scale.setScalar(s); return g; };
const tissueBox = () => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(0.24, 0.1, 0.13), mt("#3d7ee0", 0.3), [0, 0.05, 0]), mesh(new THREE.BoxGeometry(0.245, 0.02, 0.135), mt("#f2c230", 0.3), [0, 0.07, 0]), mesh(new THREE.BoxGeometry(0.14, 0.004, 0.04), mt("#1f2a48"), [0, 0.101, 0])); return g; };

// ======================= VANITY (her dressing room, 1924) =======================
export const buildVanity = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.2, x1: 2.2, z0: -3.4, z1: 2.0, h: 2.8, wall: "#f4c8d0", lower: "#8a4a5a", ceil: "#fbf0f0", floor: paintedWood({ base: "#9a6a42", width: 0.16, metres: 2.4, seed: 21 }),
    holes: [{ wall: "back", u0: 0.8, u1: 1.7, y0: 1.1, y1: 2.3, frame: "#fbf6ea" }] }));
  const T = VAN; A.box(T.w, 0.05, T.d, mt("#fbf6ea", 0.4), T.at[0], T.top - 0.025, T.at[1], 0.01); A.box(T.w - 0.1, T.top - 0.05, T.d - 0.1, mt("#e8d8c8", 0.3), T.at[0], (T.top - 0.05) / 2, T.at[1], 0.02);
  for (const sx of [-1, 1]) A.cyl(0.025, 0.08, mt("#c9a060", 0.8), T.at[0] + sx * 0.3, T.top - 0.15, T.at[1] + T.d / 2 - 0.04, [Math.PI / 2, 0, 0], 10);
  // the cold cream jar, perfume bottles, a powder puff
  A.cyl(0.07, 0.08, mt("#fbfbf8", 0.5), JAR[0], JAR[1] + 0.04, JAR[2], [0, 0, 0], 18); A.cyl(0.074, 0.025, mt("#f07fb0", 0.5), JAR[0], JAR[1] + 0.09, JAR[2], [0, 0, 0], 18);
  for (let i = 0; i < 3; i++) A.cyl(0.03, 0.12 + i * 0.02, mt(["#a05ad2", "#4fb06a", "#f2b630"][i], 0.8), -0.15 + i * 0.08, VAN.top + 0.07, VAN.at[1] - 0.2, [0, 0, 0], 12);
  A.cyl(0.3, 0.02, mt("#c9a060", 0.9), -0.85, 1.75, -3.33, [Math.PI / 2, 0, 0], 28); A.cyl(0.27, 0.025, mt("#cfe6f8", 0.95, 0.15), -0.85, 1.75, -3.32, [Math.PI / 2, 0, 0], 28);
  A.box(0.5, 1.5, 0.45, mt("#8a4a5a"), 1.85, 0.75, -2.8, 0.02);
  lamp(A, 0.0, 2.8, -1.9, "#ffe2c0");
  g.add(A.done());
  const tick = clock(g, [0.3, 2.2, -3.33], 0);
  // the gas mask on a wall hook: the payoff link in every vanity shot
  const mask = makeGasMask(1.1); mask.position.set(-0.55, 1.55, -3.2); mask.rotation.set(0.1, 0.25, 0); g.add(mask);
  A.cyl(0.01, 0.06, mt("#c9a060", 0.9), -0.55, 1.72, -3.3, [Math.PI / 2, 0, 0], 8);
  const box = tissueBox(); box.position.set(...BOX); g.add(box);
  const popped = makeTissue(0.12, 5); popped.position.set(BOX[0], BOX[1] + 0.15, BOX[2]); g.add(popped);
  const held = makeTissue(0.15, 7); g.add(held);
  const cream = mesh(new THREE.SphereGeometry(0.07, 14, 10), mt("#ffffff", 0.6, 0.5)); cream.castShadow = false; g.add(cream);
  const cream2 = mesh(new THREE.SphereGeometry(0.05, 12, 10), mt("#ffffff", 0.6, 0.5)); cream2.castShadow = false; g.add(cream2);
  return { g, box, popped, held, cream, cream2, tick };
};

// ======================= MILL (WWI, the crepe paper) =======================
export const buildMill = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.6, z1: 2.4, h: 3.6, wall: "#c8b898", lower: "#5a6458", floor: new THREE.MeshStandardMaterial({ map: tileTex("#9a9084", "#8a8074", 6), roughness: 0.85 }),
    holes: [{ wall: "back", u0: -2.4, u1: -1.4, y0: 1.5, y1: 2.9, frame: "#3a3a40" }, { wall: "back", u0: 1.4, u1: 2.4, y0: 1.5, y1: 2.9, frame: "#3a3a40" }] }));
  const R = ROLLER; for (const sx of [-1, 1]) A.box(0.12, R.y + 0.2, 0.5, mt("#3a3a40", 0.6), R.at[0] + sx * (R.w / 2 + 0.06), (R.y + 0.2) / 2, R.at[1], 0.02);
  A.cyl(0.05, R.w + 0.3, mt("#9aa4b0", 0.8), R.at[0], R.y, R.at[1], [0, 0, Math.PI / 2], 12);
  for (let i = 0; i < 5; i++) A.cyl(0.25, 0.9, mt("#fbfbf8", 0.1), -2.3 + (i % 2) * 0.1, 0.25 + Math.floor(i / 2) * 0.5, -2.6 + (i % 3) * 0.55, [Math.PI / 2, 0, 0], 20);
  for (let i = 0; i < 3; i++) A.cyl(0.25, 0.9, mt("#fbfbf8", 0.1), 2.3, 0.25 + i * 0.5, -2.4, [Math.PI / 2, Math.PI / 2, 0], 20);
  A.cyl(0.08, 5.5, mt("#b87333", 0.8), 0, 3.3, -3.4, [0, 0, Math.PI / 2], 12);
  lamp(A, -0.6, 3.6, -1.6, "#fff4e0"); lamp(A, 0.9, 3.6, -1.6, "#fff4e0");
  g.add(A.done());
  const sg = sign("CELLUCOTTON", 1.5, 0.36, { bg: "#6B7A3A" }); sg.position.set(0, 2.7, -3.58); g.add(sg);
  const sg2 = sign("1917", 0.5, 0.26, { bg: "#C8362E" }); sg2.position.set(1.0, 2.15, -3.58); g.add(sg2);
  // the big white roll (turns) and the sheet that comes off it towards the camera
  const roll = mesh(new THREE.CylinderGeometry(R.r, R.r, R.w, 32), mt("#fbfbf8", 0.1, 0.1)); roll.rotation.z = Math.PI / 2; roll.position.set(R.at[0], R.y, R.at[1]); g.add(roll);
  const stripes = new THREE.Group(); for (let i = 0; i < 8; i++) { const st = mesh(new THREE.BoxGeometry(R.w + 0.005, 0.012, 0.02), mt("#e8e4dc")); const a = (i / 8) * Math.PI * 2; st.position.set(0, Math.cos(a) * R.r, Math.sin(a) * R.r); st.rotation.x = -a; stripes.add(st); }
  stripes.position.set(R.at[0], R.y, R.at[1]); g.add(stripes);
  
  return { g, roll, stripes };
};

// ======================= AID TENT (bandages and gas masks) =======================
export const buildAid = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 2.9, wall: "#c8b888", lower: "#8a7a4a", ceil: "#d8c898", floor: paintedWood({ base: "#7a5a3a", width: 0.22, metres: 2.4, seed: 41 }) }));
  A.box(1.7, 0.08, 0.7, mt("#6B7A3A"), -1.3, 0.45, -2.6, 0.02); for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.cyl(0.02, 0.45, mt("#5a3a24"), -1.3 + sx * 0.8, 0.225, -2.6 + sz * 0.3, [0, 0, 0], 8);
  A.box(1.5, 0.12, 0.5, mt("#fbfbf8"), -1.3, 0.55, -2.6, 0.04);
  for (let i = 0; i < 3; i++) A.box(0.5, 0.4, 0.4, mt("#a87a40"), 1.6, 0.2 + i * 0.4, -2.9 + (i % 2) * 0.05, 0.01);
  for (let i = 0; i < 4; i++) A.cyl(0.05, 0.1, mt("#fbfbf8", 0.1), 1.45 + (i % 2) * 0.12, 1.25, -2.85 + Math.floor(i / 2) * 0.12, [0, 0, Math.PI / 2], 14);
  lamp(A, 0.0, 2.9, -1.6, "#ffe8c0");
  g.add(A.done());
  const sg = sign("+", 0.36, 0.36, { bg: "#fbfbf8", fg: "#C8362E", border: "#C8362E", font: 0.9 }); sg.position.set(0, 2.2, -3.38); g.add(sg);
  for (let i = 0; i < 3; i++) { const mk = makeGasMask(0.9); mk.position.set(-1.6 + i * 0.4, 1.7, -3.3); g.add(mk); }
  const mask = makeGasMask(1.7); g.add(mask);
  const roll = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 14), mt("#fbfbf8", 0.1, 0.15)); g.add(roll);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.08), WHITE()); strip.castShadow = false; g.add(strip);
  return { g, mask, roll, strip };
};

// ======================= STOCK (the warehouse after the war) =======================
export const buildStock = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.6, z1: 2.4, h: 4.2, wall: "#a8584a", lower: "#5a3a2a", floor: new THREE.MeshStandardMaterial({ map: tileTex("#8a8074", "#7a7064", 6), roughness: 0.9 }) }));
  lamp(A, 0.0, 4.2, -1.4, "#fff4e0");
  g.add(A.done());
  // bales: white cubes stamped with a green band, in columns that grow
  const cols: THREE.Group[] = [], R = rnd(11);
  for (let i = 0; i < 9; i++) { const c = new THREE.Group(); const x = -2.6 + i * 0.65, z = BALES.z0 + 0.35 + (i % 2) * 0.2; c.position.set(x, 0, z); g.add(c); cols.push(c);
    for (let k = 0; k < 6; k++) { const b = new THREE.Group(); b.add(mesh(new THREE.BoxGeometry(0.58, 0.55, 0.58), mt("#f4f2ec", 0.1)), mesh(new THREE.BoxGeometry(0.585, 0.1, 0.585), mt("#6B7A3A"))); b.position.set((R() - 0.5) * 0.04, 0.28 + k * 0.56, 0); b.rotation.y = (R() - 0.5) * 0.1; c.add(b); } }
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.add(mesh(new THREE.BoxGeometry(0.58, 0.55, 0.58), mt("#f4f2ec", 0.1)), mesh(new THREE.BoxGeometry(0.585, 0.1, 0.585), mt("#6B7A3A"))); b.position.set(i < 2 ? -1.5 - i * 0.6 : 1.3 + (i - 2) * 0.6, 0.28, -1.7 + (i % 2) * 0.3); g.add(b); }
  const sg = sign("SURPLUS", 1.2, 0.34, { bg: "#C8362E" }); sg.position.set(0, 3.7, -3.58); g.add(sg);
  return { g, cols };
};

// ======================= OFFICE (the letters) =======================
export const buildOffice = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.4, z1: 2.0, h: 3.0, wall: "#d8e0c8", lower: "#5a3a24", ceil: "#fbf6ea", floor: paintedWood({ base: "#8a5a36", width: 0.16, metres: 2.4, seed: 33 }),
    holes: [{ wall: "back", u0: -1.6, u1: -0.6, y0: 1.0, y1: 2.4, frame: "#fbf6ea" }] }));
  const D = DESK; A.box(D.w, D.top - 0.05, D.d, mt("#6b3f22", 0.4), D.at[0], (D.top - 0.05) / 2, D.at[1], 0.02); A.box(D.w + 0.06, 0.05, D.d + 0.06, mt("#5a3a24", 0.5), D.at[0], D.top - 0.025, D.at[1], 0.01);
  A.box(0.5, 1.3, 0.5, mt("#7a8088", 0.5), 1.8, 0.65, -2.9, 0.02); for (let i = 0; i < 3; i++) A.box(0.4, 0.02, 0.02, mt("#2c2c30"), 1.8, 0.3 + i * 0.42, -2.64, 0.005);
  A.cyl(0.05, 0.25, mt("#2c2c30", 0.6), -0.55, D.top + 0.12, D.at[1] - 0.15, [0, 0, 0], 12);
  lamp(A, 0.0, 3.0, -1.6, "#fff4e0");
  g.add(A.done());
  const tick = clock(g, [0.6, 2.3, -3.33], 0);
  const sg = sign("1924", 0.5, 0.26, { bg: "#2F5FA8" }); sg.position.set(1.2, 2.3, -3.38); g.add(sg);
  // the pile of letters grows; one letter in his hands
  const env = new THREE.Group(), R = rnd(29);
  for (let i = 0; i < 40; i++) { const e = mesh(new THREE.BoxGeometry(0.16, 0.012, 0.1), mt(i % 3 ? "#fbf6ea" : "#f2e2c0", 0.1)); e.position.set(0.35 + (R() - 0.5) * 0.35, D.top + 0.006 + i * 0.011, D.at[1] + 0.05 + (R() - 0.5) * 0.25); e.rotation.y = (R() - 0.5) * 1.2; e.userData.i = i; env.add(e); }
  g.add(env);
  const letter = new THREE.Group(); letter.add(poster(new THREE.Group(), (x, W, H) => { x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H); x.strokeStyle = "#3d63a8"; x.lineWidth = 6; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(W * 0.1, H * (0.15 + i * 0.1)); for (let k = 0; k < 8; k++) x.lineTo(W * (0.1 + k * 0.1), H * (0.15 + i * 0.1) + Math.sin(k * 2 + i) * 6); x.stroke(); } }, 0.24, 0.3, [0, 0, 0]));
  g.add(letter);
  return { g, env, letter, tick };
};

// ======================= STREET (the cold) =======================
export const buildStreet = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.4, z1: 2.4, h: 5.0, wall: "#b8604a", lower: "#6a4a3a", ceil: "#a8ccf0", floor: new THREE.MeshStandardMaterial({ map: tileTex("#9a9a94", "#8a8a84", 12), roughness: 0.9 }),
    holes: [{ wall: "back", u0: 0.7, u1: 2.2, y0: 0.6, y1: 2.2, frame: "#2F5FA8" }] }));
  A.cyl(0.05, 3.2, mt("#2c2c30", 0.6), -1.9, 1.6, -2.6, [0, 0, 0], 10); A.put(new THREE.SphereGeometry(0.14, 14, 10), mt("#fff1d2", 0, 2), [-1.9, 3.25, -2.6]);
  A.cyl(0.18, 0.5, mt("#4a5a3a", 0.5), BIN[0], 0.25, BIN[2], [0, 0, 0], 16); A.cyl(0.19, 0.04, mt("#2c2c30", 0.5), BIN[0], 0.5, BIN[2], [0, 0, 0], 16);
  for (let i = 0; i < 5; i++) A.box(0.2, 0.25, 0.04, mt(["#c8362e", "#3d63a8", "#f2b630", "#4fb06a", "#f07fb0"][i]), 0.9 + i * 0.28, 1.0 + (i % 2) * 0.35, -3.25, 0.01);
  lamp(A, 0.0, 5.0, -1.0, "#fff4e0");
  g.add(A.done());
  poster(g, (x, W, H) => { x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H); x.fillStyle = "#3d7ee0"; x.fillRect(0, 0, W, H * 0.12); x.fillRect(0, H * 0.88, W, H * 0.12); x.fillStyle = "#1f2a48"; x.textAlign = "center"; x.font = `900 ${H * 0.12}px Arial Black, Arial`;
    ["DON'T CARRY", "A COLD IN", "YOUR POCKET"].forEach((l, i) => x.fillText(l, W / 2, H * (0.32 + i * 0.18), W * 0.9)); x.fillStyle = "#c8362e"; x.font = `900 ${H * 0.07}px Arial Black, Arial`; x.fillText("USE PAPER TISSUES", W / 2, H * 0.83); }, 1.1, 1.0, [-0.55, 1.9, -3.33]);
  const held = [0, 1, 2].map((i) => { const t = makeTissue(0.15, 11 + i); g.add(t); return t; });
  const fly = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const t = makeTissue(0.12, 20 + i); g.add(t); return t; });
  return { g, held, fly };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
