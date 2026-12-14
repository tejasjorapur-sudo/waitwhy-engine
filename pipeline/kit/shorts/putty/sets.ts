// Silly Putty short · THE SETS: four places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { DESK, SELLER_AT, BENCH, OFFICE_H, LAB_H, CHAINS } from "./layout";

export const EGG_COLS = ["#e0533d", "#f2b630", "#3d7ee0", "#4fb06a", "#a05ad2", "#f07fb0", "#2fb8b0"];
export const GOO = "#f29a9a";
/** a plastic egg (r = half its width), standing on its base; origin at the centre */
const eggGeo = (r: number) => { const g = new THREE.SphereGeometry(r, 18, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setY(i, y * (y > 0 ? 1.55 : 1.15)); } g.computeVertexNormals(); return g; };
const lumpGeo = (r: number, seed: number) => { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, R = rnd(seed);
  for (let i = 0; i < p.count; i++) { const k = 0.9 + R() * 0.16; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.92, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
export const gooBall = (r = 0.05) => mesh(lumpGeo(r, 3), mt(GOO, 0.55));

// ======================= OFFICE (1950) =======================
export const EGGS = 560, EGG_R = 0.055;
export const buildOffice = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.0, z1: 2.4, h: OFFICE_H, wall: "#e9dcb6", lower: "#5d7f6a", floor: paintedWood({ base: "#9a6a42", width: 0.16, metres: 2.4, seed: 41 }),
    holes: [{ wall: "back", u0: -2.5, u1: -1.2, y0: 1.0, y1: 2.2, frame: "#6b4a35" }] }));
  const D = DESK; A.box(D.w, 0.05, D.d, mt("#7a4c2c", 0.3), D.at[0], D.top - 0.025, D.at[1], 0.01);
  A.box(D.w - 0.04, D.top - 0.05, 0.04, mt("#8a5a36"), D.at[0], (D.top - 0.05) / 2, D.at[1] + D.d / 2 - 0.03, 0.01);
  for (const sx of [-1, 1]) A.box(0.4, D.top - 0.05, D.d - 0.06, mt("#8a5a36"), D.at[0] + sx * (D.w / 2 - 0.2), (D.top - 0.05) / 2, D.at[1], 0.01);
  // phone, lamp, filing cabinet, coat stand
  A.box(0.2, 0.08, 0.16, mt("#1e1e22", 0.6), D.at[0] + 0.55, D.top + 0.04, D.at[1] - 0.15, 0.02); A.cyl(0.025, 0.2, mt("#1e1e22", 0.6), D.at[0] + 0.55, D.top + 0.11, D.at[1] - 0.15, [0, 0, Math.PI / 2], 10);
  A.cyl(0.08, 0.02, mt("#2f5d4a", 0.4), D.at[0] - 0.6, D.top + 0.01, D.at[1] - 0.2); A.cyl(0.012, 0.35, mt("#c9a060", 0.7), D.at[0] - 0.6, D.top + 0.18, D.at[1] - 0.2); A.cyl(0.13, 0.12, mt("#2f5d4a", 0.4), D.at[0] - 0.6, D.top + 0.36, D.at[1] - 0.15, [0.4, 0, 0], 16, 0.04);
  A.box(0.6, 1.3, 0.6, mt("#7c858e", 0.5), 2.4, 0.65, -2.6, 0.02); for (let i = 0; i < 3; i++) A.box(0.1, 0.03, 0.03, mt("#d8dbe0", 0.8), 2.4, 0.3 + i * 0.4, -2.29, 0.005);
  g.add(A.done());
  const cal = poster(g, (x, W, H) => { x.fillStyle = "#f7f1e0"; x.fillRect(0, 0, W, H); x.fillStyle = "#c8362e"; x.fillRect(0, 0, W, H * 0.25); x.fillStyle = "#fff"; x.font = `900 ${W * 0.2}px Arial`; x.textAlign = "center"; x.fillText("1950", W / 2, H * 0.19);
    x.strokeStyle = "#888"; x.lineWidth = 3; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) x.strokeRect(W * (0.05 + j * 0.13), H * (0.32 + i * 0.13), W * 0.12, H * 0.12); }, 0.45, 0.6, [0.9, 1.7, -2.98]);
  const bills = poster(g, (x, W, H) => { x.fillStyle = "#c99a5e"; x.fillRect(0, 0, W, H); const R = rnd(5);
    for (let i = 0; i < 9; i++) { x.save(); x.translate(W * (0.12 + (i % 3) * 0.3), H * (0.15 + Math.floor(i / 3) * 0.3)); x.rotate((R() - 0.5) * 0.4); x.fillStyle = "#f7f3e8"; x.fillRect(0, 0, W * 0.26, H * 0.24); x.fillStyle = "#c8362e"; x.font = `900 ${W * 0.05}px Arial`; x.fillText("PAST DUE", W * 0.02, H * 0.06); x.fillStyle = "#666"; for (let k = 0; k < 3; k++) x.fillRect(W * 0.02, H * (0.09 + k * 0.04), W * 0.2, H * 0.012); x.restore(); } }, 1.3, 0.9, [-0.7, 1.75, -2.98]);
  void cal; void bills;
  // the avalanche: instanced eggs with fixed landing spots on a heap that fills the room around the desk
  const eggs = new THREE.InstancedMesh(eggGeo(EGG_R), mt("#ffffff", 0.6), EGGS); eggs.castShadow = true; g.add(eggs);
  const R = rnd(77), spots: { x: number; y: number; z: number; c: THREE.Color }[] = [];
  for (let i = 0; i < EGGS; i++) { let x = 0, z = 0;
    for (let t = 0; t < 30; t++) { x = (R() - 0.5) * 4.4; z = -2.85 + R() * 2.9; if (Math.hypot(x - SELLER_AT[0], z - SELLER_AT[1]) > 0.42) break; }
    const onDesk = Math.abs(x - D.at[0]) < D.w / 2 && Math.abs(z - D.at[1]) < D.d / 2, heap = Math.max(0.0, 1.35 - 0.5 * Math.hypot(x * 0.75, (z + 1.5) * 1.1));
    const y = onDesk ? D.top + EGG_R * 1.2 + R() * 0.25 : EGG_R * 1.2 + Math.sqrt(R()) * heap; spots.push({ x, y, z, c: new THREE.Color(EGG_COLS[i % EGG_COLS.length]) }); }
  spots.sort((a, b) => a.y - b.y); spots.forEach((s, i) => eggs.setColorAt(i, s.c)); eggs.instanceColor!.needsUpdate = true;
  // the egg he holds up (two halves, goo inside), the packing tray, the magazine
  const held = new THREE.Group(); g.add(held);
  const top = mesh(new THREE.SphereGeometry(EGG_R * 1.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mt("#e0533d", 0.6)), bot = mesh(new THREE.SphereGeometry(EGG_R * 1.3, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mt("#e0533d", 0.6));
  top.scale.y = 1.35; bot.scale.y = 1.15; const goo = gooBall(EGG_R * 1.15); held.add(top, bot, goo);
  const tray = new THREE.Group(); tray.position.set(D.at[0] + 0.22, D.top, D.at[1] - 0.12); g.add(tray);
  tray.add(mesh(new THREE.BoxGeometry(0.42, 0.04, 0.3), mt("#c99a5e"), [0, 0.02, 0]));
  const trayEggs: THREE.Object3D[] = []; for (let i = 0; i < 12; i++) { const e = mesh(eggGeo(0.03), mt(EGG_COLS[i % 7], 0.6), [-0.165 + (i % 6) * 0.066, 0.075, -0.06 + Math.floor(i / 6) * 0.12]); tray.add(e); trayEggs.push(e); }
  const tin = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 20), mt("#9aa3ab", 0.7), [D.at[0] - 0.25, D.top + 0.04, D.at[1] - 0.05]); g.add(tin);
  const tinGoo = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.01, 20), mt(GOO, 0.5), [D.at[0] - 0.25, D.top + 0.081, D.at[1] - 0.05]); tinGoo.castShadow = false; g.add(tinGoo);
  const mag = new THREE.Group(); g.add(mag);
  poster(mag, (x, W, H) => { x.fillStyle = "#f6f0dc"; x.fillRect(0, 0, W, H); x.fillStyle = "#1a1a1a"; x.font = `italic 900 ${W * 0.1}px Georgia`; x.textAlign = "center"; x.fillText("THE WEEKLY", W / 2, H * 0.1);
    x.fillStyle = "#777"; for (let i = 0; i < 16; i++) { x.fillRect(W * 0.06, H * (0.18 + i * 0.045), W * 0.4, H * 0.014); x.fillRect(W * 0.54, H * (0.18 + i * 0.045), W * 0.4, H * 0.014); }
    x.fillStyle = "#fff3a0"; x.fillRect(W * 0.52, H * 0.6, W * 0.44, H * 0.17); x.fillStyle = "#333"; for (let i = 0; i < 3; i++) x.fillRect(W * 0.55, H * (0.63 + i * 0.045), W * 0.38, H * 0.016);
    x.strokeStyle = "#c8362e"; x.lineWidth = 6; x.beginPath(); x.ellipse(W * 0.74, H * 0.685, W * 0.25, H * 0.1, 0, 0, Math.PI * 2); x.stroke(); }, 0.42, 0.56, [0, 0, 0]);
  const cash = new THREE.Group(); g.add(cash); for (let i = 0; i < 3; i++) cash.add(mesh(new THREE.BoxGeometry(0.15, 0.004, 0.07), mt("#7fbf6a", 0.2), [0, i * 0.006, 0], [0, i * 0.3, 0]));
  return { g, live, eggs, spots, held, top, goo, tray, trayEggs, tin, mag, cash };
};

// ======================= LAB (1943) =======================
export const SHARDS = 14;
export const buildLab = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.5, x1: 3.5, z0: -3.6, z1: 3.0, h: LAB_H, wall: "#dfe8e4", lower: "#4f6f8a", floor: new THREE.MeshStandardMaterial({ map: (() => { const t = tileTex("#ece6d6", "#9fb4c8"); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; })(), roughness: 0.7 }),
    holes: [{ wall: "left", u0: -2.6, u1: -1.0, y0: 1.0, y1: 2.3 }] }));
  const Bn = BENCH; A.box(Bn.w, Bn.top - 0.06, Bn.d - 0.06, mt("#6b5a8a"), Bn.at[0], (Bn.top - 0.06) / 2, Bn.at[1], 0.02);
  A.box(Bn.w + 0.06, 0.06, Bn.d, mt("#2f3a40", 0.5), Bn.at[0], Bn.top - 0.03, Bn.at[1], 0.012);
  // glassware: a beaker (centre), a flask of oil, a jar of white powder, a rack of test tubes
  A.cyl(0.07, 0.14, mt("#cfe8f0", 0.9), Bn.at[0] - 0.45, Bn.top + 0.07, Bn.at[1] + 0.1, [0, 0, 0], 18);
  A.box(0.1, 0.12, 0.1, mt("#f4f2ec", 0.3), Bn.at[0] + 0.35, Bn.top + 0.06, Bn.at[1] - 0.25, 0.02);
  for (let i = 0; i < 5; i++) { A.cyl(0.015, 0.14, mt(["#e0533d", "#f2b630", "#4fb06a", "#3d7ee0", "#a05ad2"][i], 0.7), Bn.at[0] + 0.6 + i * 0.05, Bn.top + 0.1, Bn.at[1] - 0.2, [0, 0, 0], 10); }
  A.box(0.32, 0.04, 0.08, mt("#8a5a36"), Bn.at[0] + 0.7, Bn.top + 0.06, Bn.at[1] - 0.2, 0.01);
  shelfOfJars(A, 1.2, -3.45, 2.6, [1.1, 1.55, 2.0], 51);
  lamp(A, -2.3, LAB_H, -0.8); lamp(A, 2.3, LAB_H, -0.8);
  g.add(A.done());
  const s1 = sign("RUBBER LAB", 1.5, 0.34, { bg: "#4f6f8a" }); s1.position.set(-1.3, 2.5, -3.58); g.add(s1);
  const s2 = poster(g, (x, W, H) => { x.fillStyle = "#c8362e"; x.fillRect(0, 0, W, H); x.fillStyle = "#fff3d6"; x.font = `900 ${W * 0.14}px Arial`; x.textAlign = "center"; x.fillText("SAVE", W / 2, H * 0.3); x.fillText("RUBBER", W / 2, H * 0.5); x.font = `700 ${W * 0.1}px Arial`; x.fillText("1943", W / 2, H * 0.75); }, 0.5, 0.7, [-3.48, 1.65, 0.6], Math.PI / 2);
  void s2;
  live.push(((tk) => (F: number) => tk(F / 30 + 300))(clock(g, [2.6, 2.4, -3.58], 0)));
  // props: the oil flask (pours), the stirring stick, the goo, the hammer, the shards
  const flask = new THREE.Group(); g.add(flask); flask.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 16), mt("#c8862e", 0.8), [0, 0.075, 0]), mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.08, 12), mt("#c8862e", 0.8), [0, 0.19, 0]), mesh(new THREE.BoxGeometry(0.1, 0.06, 0.005), mt("#fbf6ea"), [0, 0.08, 0.061]));
  const stick = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 8), mt("#c99a5e")); g.add(stick);
  const goo = gooBall(0.06); g.add(goo);
  const rope = mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 12), mt(GOO, 0.55)); g.add(rope);
  const hammer = new THREE.Group(); g.add(hammer); hammer.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 8), mt("#8a5a36"), [0, 0.15, 0]), mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), mt("#5d646b", 0.7), [0, 0.0, 0]));
  const shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.03), mt(GOO, 0.5), SHARDS); shards.castShadow = false; g.add(shards);
  return { g, live, flask, stick, goo, rope, hammer, shards };
};

// ======================= PARTY (late 1940s living room) =======================
export const buildParty = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.0, z1: 2.4, h: 2.7, wall: "#f0c9b8", lower: "#7a3b5a", floor: paintedWood({ base: "#8a5a36", width: 0.16, metres: 2.4, seed: 52 }),
    holes: [{ wall: "back", u0: 1.2, u1: 2.5, y0: 1.0, y1: 2.1, frame: "#6b4a35" }] }));
  A.box(1.8, 0.42, 0.75, mt("#3f6e9a"), -1.6, 0.21, -2.55, 0.06); A.box(1.8, 0.5, 0.2, mt("#3f6e9a"), -1.6, 0.66, -2.85, 0.06);
  A.box(0.6, 0.6, 0.45, mt("#6b4a35"), 1.9, 0.3, -2.6, 0.02); A.cyl(0.18, 0.03, mt("#1a1a1a", 0.6), 1.9, 0.62, -2.6, [0, 0, 0], 24); A.cyl(0.05, 0.04, mt("#c8362e"), 1.9, 0.64, -2.6, [0, 0, 0], 16);
  for (let i = 0; i < 7; i++) A.put(new THREE.SphereGeometry(0.14, 16, 12), mt(["#e0533d", "#f2b630", "#3d7ee0", "#4fb06a", "#a05ad2", "#f07fb0", "#2fb8b0"][i], 0.6), [-2.6 + i * 0.8, 2.35 + (i % 2) * 0.12, -2.85]);
  lamp(A, 0, 2.7, -1.4, "#ffe9c0");
  g.add(A.done());
  const banner = sign("PARTY!", 1.4, 0.36, { bg: "#f2b630", fg: "#7a3b5a", border: "#7a3b5a" }); banner.position.set(-0.2, 2.0, -2.97); g.add(banner);
  const goo = gooBall(0.07); g.add(goo);
  return { g, live, goo };
};

// ======================= MACRO (inside the goo: long chains with hooks) =======================
export const buildMacro = () => {
  const g = new THREE.Group(), live: ((F: number) => void)[] = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mt("#fbe3dc")); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 30, 64, 1, true), new THREE.MeshStandardMaterial({ color: "#9fc8ee", side: THREE.BackSide, roughness: 1 })); cyc.position.set(0, 14, 0); cyc.userData.noInk = true; g.add(cyc);
  const C = CHAINS, nB = C.n * C.beads, beads = new THREE.InstancedMesh(new THREE.SphereGeometry(C.r, 20, 14), mt("#f4f2ec", 0.4), nB); g.add(beads);
  const hooks = new THREE.InstancedMesh(new THREE.TorusGeometry(0.11, 0.04, 10, 20), mt("#1e1e22", 0.6), C.n * 4); g.add(hooks);
  const cols = ["#e0533d", "#3d7ee0", "#4fb06a", "#a05ad2", "#f2b630", "#2fb8b0"];
  for (let i = 0; i < nB; i++) beads.setColorAt(i, new THREE.Color(cols[Math.floor(i / C.beads) % cols.length])); beads.instanceColor!.needsUpdate = true;
  const fist = new THREE.Group(); g.add(fist); fist.add(mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), mt("#5d646b", 0.7), [0, 0, 0]), mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 10), mt("#8a5a36"), [0, 0.9, 0]));
  return { g, live, beads, hooks, fist };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
