// Christmas lights short · THE SETS: six places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { TREE, CTREE, HTREE, BULBS, CANDLES, LBENCH, COUNTER } from "./layout";

export const RWB = ["#ff2a1a", "#fff6e0", "#2a6aff"];
type TreeSpec = { at: [number, number]; h: number; r: number; base: number };
/** a pine tree (trunk + four cone layers + a star) with n spots on its surface, bottom to top */
export const buildTree = (T: TreeSpec, n: number, seed = 3) => {
  const g = new THREE.Group(), A = new Builder(); g.position.set(T.at[0], T.base, T.at[1]);
  A.cyl(0.06 * T.h, 0.25 * T.h, mt("#6b4a35"), 0, 0.12 * T.h, 0);
  for (let k = 0; k < 4; k++) { const y0 = 0.18 * T.h + k * 0.2 * T.h, rr = T.r * (1 - k * 0.22); A.put(new THREE.ConeGeometry(rr, 0.42 * T.h, 18), mt(["#2a6a3a", "#2f7a42", "#348848", "#3a9450"][k]), [0, y0 + 0.21 * T.h, 0]); }
  A.put(new THREE.OctahedronGeometry(0.07 * T.h, 0), mt("#f2c230", 0.6, 0.6), [0, T.h + 0.02, 0]);
  g.add(A.done());
  const spots: THREE.Vector3[] = [], R = rnd(seed);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = 0.22 * T.h + t * 0.72 * T.h, rad = T.r * Math.max(0.12, 1 - (y - 0.15 * T.h) / (0.95 * T.h)) * 0.92 + 0.03, a = i * 2.39996 + R() * 0.3;
    spots.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad)); }
  return { g, spots };
};
/** bulbs on a tree: dark glass everywhere, a bright unlit-material bulb and a soft additive halo where lit */
export const bulbsOn = (g: THREE.Group, spots: THREE.Vector3[], size: number) => {
  const n = spots.length, d = new THREE.Object3D();
  const dark = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8), mt("#5a5a60", 0.6), n), lit = new THREE.InstancedMesh(new THREE.SphereGeometry(size * 1.05, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff" }), n);
  const halo = new THREE.InstancedMesh(new THREE.SphereGeometry(size * 2.6, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }), n);
  dark.castShadow = lit.castShadow = halo.castShadow = false; halo.userData.noInk = true; lit.userData.noInk = true;
  spots.forEach((p, i) => { d.position.copy(p); d.updateMatrix(); dark.setMatrixAt(i, d.matrix); lit.setMatrixAt(i, d.matrix); halo.setMatrixAt(i, d.matrix); const c = new THREE.Color(RWB[i % 3]); lit.setColorAt(i, c); halo.setColorAt(i, c); });
  lit.instanceColor!.needsUpdate = halo.instanceColor!.needsUpdate = true; g.add(dark, lit, halo);
  return { setLit: (k: number) => { lit.count = halo.count = Math.max(0, Math.min(n, Math.round(k))); }, glow: (s: number) => { (halo.material as THREE.MeshBasicMaterial).opacity = 0.28 * s; } };
};

// ======================= PARLOR (1882) =======================
export const buildParlor = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.2, z1: 2.4, h: 3.0, wall: "#c8584a", lower: "#5a2a2a", floor: paintedWood({ base: "#7a4c2c", width: 0.16, metres: 2.4, seed: 23 }),
    holes: [{ wall: "back", u0: -2.6, u1: -1.5, y0: 1.0, y1: 2.4, frame: "#f2ede2" }] }));
  // the spinning box under the tree, the dynamo with its belt wheel, the fireplace, an armchair, a rug
  const T = TREE; A.box(0.7, T.base, 0.7, mt("#8a5a36"), T.at[0], T.base / 2, T.at[1], 0.02); A.box(0.74, 0.04, 0.74, mt("#c9a060", 0.6), T.at[0], T.base - 0.02, T.at[1], 0.01);
  A.box(0.45, 0.4, 0.35, mt("#2c2c30", 0.6), 1.55, 0.2, -2.6, 0.02); A.cyl(0.16, 0.05, mt("#c9a060", 0.8), 1.55, 0.48, -2.42, [Math.PI / 2, 0, 0], 20);
  A.box(1.2, 1.1, 0.3, mt("#e8e0d0"), -1.6, 0.55, -3.0, 0.02); A.box(0.6, 0.55, 0.1, mt("#1e1e22"), -1.6, 0.4, -2.86, 0.01); A.box(1.4, 0.08, 0.4, mt("#7a4c2c"), -1.6, 1.12, -2.95, 0.01);
  A.box(0.75, 0.45, 0.7, mt("#2f6b3e"), 1.9, 0.225, -1.0, 0.08); A.box(0.75, 0.55, 0.18, mt("#2f6b3e"), 1.9, 0.72, -1.3, 0.06);
  A.cyl(1.1, 0.01, mt("#c8a050"), 0, 0.006, -1.4, [0, 0, 0], 32);
  lamp(A, 2.2, 3.0, -2.7, "#ffe9c0");
  g.add(A.done());
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.3, 10), new THREE.MeshBasicMaterial({ color: "#ff8a2a" })); fire.position.set(-1.6, 0.3, -2.85); fire.userData.noInk = true; g.add(fire);
  const spinner = new THREE.Group(); spinner.position.set(0, 0, 0); g.add(spinner);
  const tr = buildTree(TREE, BULBS, 5); spinner.add(tr.g); spinner.position.set(0, 0, 0);
  // the tree spins about its own trunk: put the pivot there
  spinner.position.set(TREE.at[0], 0, TREE.at[1]); tr.g.position.set(0, TREE.base, 0);
  const bulbs = bulbsOn(tr.g, tr.spots, 0.03);
  const glow = new THREE.PointLight("#ffd0a0", 0, 4, 2); glow.position.set(TREE.at[0], 1.2, TREE.at[1] + 0.6); g.add(glow);
  const pad = new THREE.Group(); g.add(pad); pad.add(mesh(new THREE.BoxGeometry(0.1, 0.14, 0.015), mt("#fbf6ea")), mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 6), mt("#2c2c30"), [0.07, 0, 0.01], [0, 0, 0.5]));
  return { g, live, spinner, bulbs, glow, pad, fire };
};

// ======================= CANDLE (a family room with a candle tree) =======================
export const buildCandle = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.2, z1: 2.4, h: 2.8, wall: "#e8d8a8", lower: "#3f6e64", floor: paintedWood({ base: "#9a6a42", width: 0.18, metres: 2.4, seed: 29 }),
    holes: [{ wall: "back", u0: 1.4, u1: 2.6, y0: 1.0, y1: 2.2, frame: "#6b4a35" }] }));
  A.box(1.0, 0.72, 0.6, mt("#7a4c2c"), -1.9, 0.36, -2.6, 0.02); A.cyl(0.8, 0.01, mt("#b8433a"), 0.2, 0.006, -1.6, [0, 0, 0], 28);
  lamp(A, 1.6, 2.8, -0.6, "#ffe0b0");
  g.add(A.done());
  const tr = buildTree(CTREE, CANDLES, 9); g.add(tr.g);
  const flames: THREE.Mesh[] = [], flameM = new THREE.MeshBasicMaterial({ color: "#ffb030" });
  tr.spots.forEach((p) => { tr.g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 8), mt("#fbf6ea"), [p.x, p.y + 0.035, p.z])); const f = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.04, 8), flameM); f.position.set(p.x, p.y + 0.09, p.z); f.userData.noInk = true; tr.g.add(f); flames.push(f); });
  // the branch fire: a cluster of flame cones on one side of the tree
  const blaze = new THREE.Group(); const bp = tr.spots[6]; blaze.position.set(CTREE.at[0] + bp.x * 1.05, bp.y + 0.05, CTREE.at[1] + bp.z * 1.05); g.add(blaze);
  for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.05 + (i % 3) * 0.02, 0.22 + (i % 2) * 0.1, 10), new THREE.MeshBasicMaterial({ color: ["#ff5a1a", "#ffb030", "#ffd860"][i % 3] })); f.position.set(Math.cos(i * 1.9) * 0.08, 0.1 + (i % 3) * 0.04, Math.sin(i * 1.9) * 0.06); f.userData.noInk = true; blaze.add(f); }
  const fireLight = new THREE.PointLight("#ff7a2a", 0, 3, 2); fireLight.position.copy(blaze.position); g.add(fireLight);
  const bucket = new THREE.Group(); g.add(bucket); bucket.add(mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.22, 18, 1, true), new THREE.MeshStandardMaterial({ color: "#8a949e", metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }), [0, -0.12, 0]), mesh(new THREE.CircleGeometry(0.12, 18), mt("#6fb3e8", 0.8), [0, -0.05, 0], [-Math.PI / 2, 0, 0]), mesh(new THREE.TorusGeometry(0.13, 0.008, 6, 16, Math.PI), mt("#2c2c30"), [0, -0.01, 0]));
  return { g, live, flames, blaze, fireLight, bucket };
};

// ======================= LAB (the Edison workshop) =======================
export const buildLab = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.3, z1: 2.4, h: 3.0, wall: "#d8cdb0", lower: "#6b4a35", floor: paintedWood({ base: "#8a6a42", width: 0.2, metres: 2.4, seed: 31 }),
    holes: [{ wall: "back", u0: 1.0, u1: 2.4, y0: 1.1, y1: 2.4, frame: "#6b4a35" }] }));
  const Bn = LBENCH; A.box(Bn.w, Bn.top - 0.06, Bn.d - 0.06, mt("#7a4c2c"), Bn.at[0], (Bn.top - 0.06) / 2, Bn.at[1], 0.02); A.box(Bn.w + 0.06, 0.06, Bn.d, mt("#5a3a24", 0.3), Bn.at[0], Bn.top - 0.03, Bn.at[1], 0.012);
  for (let i = 0; i < 6; i++) { A.put(new THREE.SphereGeometry(0.05, 14, 10), new THREE.MeshStandardMaterial({ color: "#e8f0f4", transparent: true, opacity: 0.7, roughness: 0.1 }), [-0.8 + i * 0.12, Bn.top + 0.08, Bn.at[1] + 0.15]); A.cyl(0.02, 0.04, mt("#c9a060", 0.8), -0.8 + i * 0.12, Bn.top + 0.02, Bn.at[1] + 0.15); }
  A.cyl(0.12, 0.25, mt("#c9783a", 0.7), 0.7, Bn.top + 0.125, Bn.at[1] - 0.1, [0, 0, Math.PI / 2], 20); A.box(0.35, 0.3, 0.3, mt("#2c2c30", 0.6), -2.2, 0.15, -2.8, 0.02);
  shelfOfJars(A, 1.9, -3.1, 1.6, [1.0, 1.5, 2.0], 77);
  lamp(A, 0, 3.0, -1.2);
  g.add(A.done());
  const bulb = new THREE.Group(); g.add(bulb);
  const glass = mesh(new THREE.SphereGeometry(0.09, 18, 14), new THREE.MeshStandardMaterial({ color: "#f4ecd0", transparent: true, opacity: 0.9, roughness: 0.2 })); glass.scale.y = 1.25; bulb.add(glass, mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.07, 14), mt("#c9a060", 0.8), [0, -0.13, 0]));
  const hot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), new THREE.MeshBasicMaterial({ color: "#fff0b0" })); hot.scale.y = 1.25; hot.userData.noInk = true; bulb.add(hot);
  const blight = new THREE.PointLight("#ffe8a0", 0, 4, 2); bulb.add(blight);
  return { g, live, bulb, hot, blight };
};

// ======================= STREET (night) =======================
export const HOUSES = [-5.4, -3.2, -1.0, 1.9, 4.6];   // x of each house; the mansion is at 1.9
export const ROOF_BULBS = 26;
export const buildStreet = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), new THREE.MeshBasicMaterial({ color: "#14203f", side: THREE.BackSide })); dome.userData.noInk = true; g.add(dome);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mt("#dfe6f2")); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  A.box(30, 0.02, 2.2, mt("#8a8fa0"), 0, 0.01, -1.5, 0);
  const R = rnd(4), stars = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshBasicMaterial({ color: "#fff8e0" }), 120), d = new THREE.Object3D();
  for (let i = 0; i < 120; i++) { const a = R() * Math.PI - Math.PI, e = 0.15 + R() * 0.9; d.position.set(Math.cos(a) * 60 * Math.cos(e), 60 * Math.sin(e), Math.sin(a) * 60 * Math.cos(e) - 10); d.updateMatrix(); stars.setMatrixAt(i, d.matrix); }
  stars.userData.noInk = true; g.add(stars);
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), new THREE.MeshBasicMaterial({ color: "#fff4d0" })); moon.position.set(-12, 22, -50); moon.userData.noInk = true; g.add(moon);
  const winDark = mt("#2a3550", 0.4), winLit = new THREE.MeshBasicMaterial({ color: "#ffd890" });
  const roofLines: THREE.Vector3[] = [];
  HOUSES.forEach((x, k) => { const big = k === 3, w = big ? 3.2 : 1.9, h = big ? 3.6 : 2.4, z = -6.2;
    A.box(w, h, 2.0, mt(["#8a6a8a", "#6a7a9a", "#7a8a6a", "#b8b0a0", "#8a6a5a"][k]), x, h / 2, z, 0.02);
    A.put(new THREE.ConeGeometry(w * 0.78, 1.1, 4), mt("#4a3a4a"), [x, h + 0.55, z], [0, Math.PI / 4, 0]);
    A.box(0.45, 0.9, 0.05, mt("#4a2a1a"), x, 0.45, z + 1.01, 0.01);
    const wins: [number, number][] = big ? [[-1.0, 1.2], [1.0, 1.2], [-1.0, 2.6], [0, 2.6], [1.0, 2.6]] : [[-0.5, 1.5], [0.5, 1.5]];
    for (const [dx, y] of wins) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.6), big ? winLit : winDark); m.position.set(x + dx, y, z + 1.03); m.userData.noInk = !big ? false : true; g.add(m); }
    // roof and wall-edge bulb lines for the "houses" shot
    for (let i = 0; i < ROOF_BULBS; i++) { const t = i / (ROOF_BULBS - 1), side = t < 0.5 ? t * 2 : (t - 0.5) * 2;
      roofLines.push(t < 0.5 ? new THREE.Vector3(x - w / 2 - 0.1 + side * (w / 2 + 0.1), h + 0.05 + side * 1.0, z + 1.08) : new THREE.Vector3(x + side * (w / 2 + 0.1), h + 1.05 - side * 1.0, z + 1.08));
      if (i % 2 === 0) roofLines.push(new THREE.Vector3(x - w / 2 + 0.05 + t * (w - 0.1), h - 0.08, z + 1.05)); } });
  g.add(A.done());
  // the mansion's lit tree in its big window
  const mt0 = buildTree({ at: [HOUSES[3], -5.3], h: 1.4, r: 0.45, base: 0.0 }, 30, 7); mt0.g.position.set(HOUSES[3] - 1.15, 0, -4.6); mt0.g.scale.setScalar(1.3); g.add(mt0.g); bulbsOn(mt0.g, mt0.spots, 0.035).setLit(30);
  const houseGroup = new THREE.Group(); g.add(houseGroup);
  const hb = bulbsOn(houseGroup, roofLines, 0.06);
  return { g, live, hb, nRoof: roofLines.length };
};

// ======================= HALL (a grand white hall) =======================
export const buildHall = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.5, x1: 3.5, z0: -3.8, z1: 2.4, h: 4.2, wall: "#f4f0e6", lower: "#d8d0c0", floor: paintedWood({ base: "#9a7a52", width: 0.14, metres: 2.4, seed: 47 }) }));
  for (const x of [-2.6, -1.6, 1.6, 2.6]) { A.cyl(0.18, 4.2, mt("#fbf8f2"), x, 2.1, -3.4, [0, 0, 0], 20); A.box(0.5, 0.15, 0.5, mt("#e8e0d0"), x, 0.075, -3.4, 0.01); }
  A.box(1.4, 0.01, 6, mt("#b8303a"), 0, 0.006, -0.8, 0);
  for (const x of [-2.1, 2.1]) A.box(0.7, 0.9, 0.05, mt("#c9a060", 0.6), x, 2.3, -3.77, 0.01);
  g.add(A.done());
  const tr = buildTree(HTREE, 120, 11); g.add(tr.g); const bulbs = bulbsOn(tr.g, tr.spots, 0.045);
  const glow = new THREE.PointLight("#ffd8a8", 0, 6, 2); glow.position.set(0, 1.8, -1.6); g.add(glow);
  return { g, live, bulbs, glow };
};

// ======================= STORE (1903) =======================
export const buildStore = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.2, z1: 2.4, h: 3.0, wall: "#e9dcb6", lower: "#2f5d4a", floor: paintedWood({ base: "#8a5a36", width: 0.16, metres: 2.4, seed: 53 }),
    holes: [{ wall: "left", u0: -2.4, u1: -0.8, y0: 1.0, y1: 2.3 }] }));
  const C = COUNTER; A.box(C.w, C.top, C.d, mt("#7a4c2c"), C.at[0], C.top / 2, C.at[1], 0.02); A.box(C.w + 0.06, 0.05, C.d + 0.06, mt("#5a3a24", 0.3), C.at[0], C.top, C.at[1], 0.01);
  for (const y of [0.9, 1.45, 2.0]) { A.box(2.6, 0.04, 0.35, mt("#8a5a36"), 0.2, y, -3.0, 0.01); for (let i = 0; i < 9; i++) A.box(0.22, 0.16, 0.24, mt(["#c8362e", "#2f6b3e", "#f2c230"][(i + Math.round(y * 3)) % 3], 0.2), -0.85 + i * 0.26, y + 0.1, -3.0, 0.01); }
  lamp(A, 1.8, 3.0, -2.5, "#ffe9c0");
  g.add(A.done());
  const sg = sign("CHRISTMAS LIGHTS", 2.0, 0.34, { bg: "#c8362e" }); sg.position.set(0.2, 2.55, -3.18); g.add(sg);
  const box = new THREE.Group(); g.add(box); box.add(mesh(new THREE.BoxGeometry(0.34, 0.14, 0.24), mt("#c8362e", 0.2)), mesh(new THREE.BoxGeometry(0.35, 0.03, 0.25), mt("#2f6b3e"), [0, 0.0, 0]));
  const tr = buildTree({ at: [1.6, -2.2], h: 1.4, r: 0.45, base: 0 }, 30, 13); g.add(tr.g); bulbsOn(tr.g, tr.spots, 0.03).setLit(30);
  return { g, live, box };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
