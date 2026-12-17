// Bubble gum short · THE SETS: four places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { TABLE, POT, RACK, PINK_I, LUMPS, DESK, LEDGER, ADDER, SACKS, VAT, COUNTER, JAR } from "./layout";

export const GUM = new THREE.Color("#d9cdb6"), PINK = new THREE.Color("#f27fae");
/** the bubble: a shiny pink sphere with a soft highlight */
export const makeBubble = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshStandardMaterial({ color: "#f58ab8", roughness: 0.25, metalness: 0, emissive: new THREE.Color("#f27fae"), emissiveIntensity: 0.18 }));
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55 })); hl.position.set(-0.45, 0.5, 0.62); hl.scale.set(1, 0.6, 0.3); hl.userData.noInk = true; m.add(hl); m.castShadow = true; return m; };
/** a strand of gum between two points */
export const makeStrand = (c = "#f27fae") => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), mt(c, 0.3)); m.castShadow = false;
  const set = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const d = b.clone().sub(a), L = d.length(); m.visible = L > 0.02 && r > 0.001; if (!m.visible) return; m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(r, L, r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  return { m, set }; };
/** a dye bottle: clear glass; full = a coloured liquid inside */
export const makeBottle = (liquid?: string) => { const g = new THREE.Group(); const glass = new THREE.MeshStandardMaterial({ color: "#e8f4f4", transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false });
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 14), glass, [0, 0.065, 0]), mesh(new THREE.CylinderGeometry(0.013, 0.02, 0.05, 10), glass, [0, 0.155, 0]), mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 10), mt("#6b4a35"), [0, 0.185, 0]));
  if (liquid) g.add(mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.1, 14), mt(liquid, 0.3, 0.25), [0, 0.052, 0])); else g.add(mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.008, 14), mt("#b8b0a0"), [0, 0.006, 0]));
  return g; };

// ======================= KITCHEN (the back room after hours) =======================
export const buildKitchen = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.2, x1: 2.2, z0: -3.0, z1: 2.2, h: 2.8, wall: "#e6d6b0", lower: "#8a5a4a", floor: new THREE.MeshStandardMaterial({ map: tileTex("#e8e0d0", "#b84a3a", 10), roughness: 0.8 }),
    holes: [{ wall: "back", u0: -1.6, u1: -0.7, y0: 1.2, y1: 2.2, frame: "#6b4a35" }] }));
  const T = TABLE; A.box(T.w, T.top - 0.05, T.d - 0.06, mt("#8a5a36"), T.at[0], (T.top - 0.05) / 2, T.at[1], 0.02); A.box(T.w + 0.06, 0.05, T.d, mt("#f2ede2", 0.2), T.at[0], T.top - 0.025, T.at[1], 0.01);
  // cupboard and tins on the back wall (no dyes there: the rack on the table is all there is)
  A.box(1.4, 0.8, 0.4, mt("#7a4c2c"), 1.2, 0.4, -2.75, 0.02); for (let i = 0; i < 5; i++) A.cyl(0.08, 0.18, mt(["#8a8a90", "#b8a070", "#6b4a35"][i % 3], 0.6), 0.75 + i * 0.22, 0.89, -2.75, [0, 0, 0], 14);
  A.box(1.4, 0.03, 0.3, mt("#7a4c2c"), 1.2, 1.55, -2.85, 0.01); for (let i = 0; i < 6; i++) A.box(0.14, 0.2, 0.12, mt(["#c8a070", "#e8e0d0", "#a07850"][i % 3]), 0.65 + i * 0.22, 1.67, -2.85, 0.01);
  A.cyl(0.24, 0.05, mt("#2c2c30", 0.4), -1.6, 0.92, -2.7); A.box(0.8, 0.9, 0.6, mt("#3a3a40", 0.5), -1.6, 0.45, -2.65, 0.02);
  lamp(A, 0.0, 2.8, -1.4, "#fff1d2");
  g.add(A.done());
  const tick = clock(g, [0.3, 2.15, -2.93], 0);
  // the pot of gum and its surface (colour changes on the pour)
  const P = POT; g.add(mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.2, 24), mt("#9aa0a8", 0.8), [P[0], P[1] + 0.1, P[2]]), mesh(new THREE.TorusGeometry(0.17, 0.012, 8, 24), mt("#9aa0a8", 0.8), [P[0], P[1] + 0.2, P[2]], [Math.PI / 2, 0, 0]));
  const potGum = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 24), new THREE.MeshStandardMaterial({ color: GUM.clone(), roughness: 0.5 })); potGum.position.set(P[0], P[1] + 0.18, P[2]); g.add(potGum);
  const spoon = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 8), mt("#b8a070"), [P[0] + 0.05, P[1] + 0.3, P[2]], [0, 0, 0.3]); g.add(spoon);
  // the rack of dye bottles: all empty but one
  RACK.forEach((r, i) => { if (i === PINK_I) return; const b = makeBottle(); b.position.set(...r); g.add(b); });
  const pinkBottle = makeBottle("#e8508a"); pinkBottle.position.set(...RACK[PINK_I]); g.add(pinkBottle);
  // failed lumps of grey gum on a tray
  g.add(mesh(new THREE.BoxGeometry(0.6, 0.02, 0.4), mt("#c9ccd2", 0.7), [-0.65, 0.91, -1.85]));
  const lumps = LUMPS.map((p) => { const m = mesh(new THREE.SphereGeometry(0.055, 12, 8), new THREE.MeshStandardMaterial({ color: GUM.clone().offsetHSL(0, 0, -0.08), roughness: 0.6 }), [p[0], p[1] + 0.04, p[2]]); m.scale.set(1, 0.55, 1); g.add(m); return m; });
  const bubble = makeBubble(); g.add(bubble); const strand = makeStrand(); g.add(strand.m); const stream = makeStrand("#e8508a"); g.add(stream.m);
  pinkBottle.scale.setScalar(1.3);
  return { g, potGum, pinkBottle, lumps, bubble, strand, stream, tick, spoon };
};

// ======================= OFFICE (the gum company) =======================
export const buildOffice = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.0, z1: 2.2, h: 2.9, wall: "#d8e0c8", lower: "#6b4a35", floor: paintedWood({ base: "#7a5a3a", width: 0.14, metres: 2.4, seed: 91 }),
    holes: [{ wall: "back", u0: -1.9, u1: -0.9, y0: 1.1, y1: 2.3, frame: "#4a3a2a" }] }));
  const D = DESK; A.box(D.w, D.top - 0.05, D.d - 0.06, mt("#5a3a24"), D.at[0], (D.top - 0.05) / 2, D.at[1], 0.02); A.box(D.w + 0.06, 0.05, D.d, mt("#3a5a3a", 0.2), D.at[0], D.top - 0.025, D.at[1], 0.01);
  for (let i = 0; i < 3; i++) A.box(0.45, 1.3, 0.5, mt("#5a6070", 0.6), 1.5 + i * 0.0, 0.65, -2.7, 0.02);
  for (let i = 0; i < 4; i++) A.box(0.3, 0.02, 0.02, mt("#c9a060", 0.9), 1.5, 0.3 + i * 0.3, -2.44, 0.005);
  A.box(0.3, 0.25, 0.22, mt("#e8e0d0"), -0.55, D.top + 0.12, D.at[1] - 0.15, 0.01); A.box(0.3, 0.12, 0.22, mt("#f4f2ec"), -0.55, D.top + 0.3, D.at[1] - 0.15, 0.01);
  lamp(A, 0.1, 2.9, -1.3, "#fff1d2");
  g.add(A.done());
  const tick = clock(g, [-0.4, 2.2, -2.93], 0);
  poster(g, (x, W, H) => { x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, H); x.fillStyle = "#c8362e"; x.fillRect(0, 0, W, H * 0.28); x.fillStyle = "#fbf6ea"; x.font = `900 ${H * 0.2}px Arial Black, Arial`; x.textAlign = "center"; x.fillText("DEC", W / 2, H * 0.22);
    x.fillStyle = "#2c2c30"; x.font = `900 ${H * 0.38}px Arial Black, Arial`; x.fillText("1928", W / 2, H * 0.72); x.strokeStyle = "#2c2c30"; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); }, 0.45, 0.55, [0.55, 1.75, -2.93]);
  // the ledger: open book with ruled columns
  const lc = document.createElement("canvas"); lc.width = 512; lc.height = 320; const lx = lc.getContext("2d")!; lx.fillStyle = "#fbf6ea"; lx.fillRect(0, 0, 512, 320); lx.strokeStyle = "#c8362e"; lx.lineWidth = 3;
  for (const xx of [60, 300, 400]) { lx.beginPath(); lx.moveTo(xx, 0); lx.lineTo(xx, 320); lx.stroke(); } lx.strokeStyle = "#7a9ac8"; lx.lineWidth = 2; for (let y = 30; y < 320; y += 24) { lx.beginPath(); lx.moveTo(0, y); lx.lineTo(512, y); lx.stroke(); }
  lx.fillStyle = "#2c3e66"; lx.font = "22px Georgia"; for (let y = 50; y < 300; y += 24) lx.fillText(String(100 + ((y * 37) % 900)) + "." + String(10 + (y % 89)), 310, y);
  lx.strokeStyle = "#5a5a60"; lx.lineWidth = 2; lx.beginPath(); lx.moveTo(256, 0); lx.lineTo(256, 320); lx.stroke();
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace;
  const ledger = new THREE.Group(); ledger.position.set(...LEDGER); g.add(ledger); ledger.add(mesh(new THREE.BoxGeometry(0.52, 0.03, 0.34), mt("#3a5a3a"), [0, 0.015, 0]));
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshBasicMaterial({ map: lt })); page.rotation.x = -Math.PI / 2; page.position.y = 0.032; page.userData.noInk = true; ledger.add(page);
  const pen = mesh(new THREE.CylinderGeometry(0.006, 0.004, 0.14, 8), mt("#2c2c30", 0.6)); g.add(pen);
  // the adding machine with its crank
  const adder = new THREE.Group(); adder.position.set(...ADDER); g.add(adder);
  adder.add(mesh(new THREE.BoxGeometry(0.26, 0.14, 0.22), mt("#2c2c30", 0.6), [0, 0.07, 0]), mesh(new THREE.BoxGeometry(0.2, 0.02, 0.14), mt("#c9ccd2", 0.8), [0, 0.15, 0.02]), mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 14), mt("#f4f2ec"), [0, 0.15, -0.09], [0, 0, Math.PI / 2]));
  const crank = new THREE.Group(); crank.position.set(0.14, 0.09, 0); adder.add(crank); crank.add(mesh(new THREE.BoxGeometry(0.02, 0.12, 0.02), mt("#c9ccd2", 0.9), [0, 0.05, 0]), mesh(new THREE.SphereGeometry(0.02, 8, 6), mt("#c8362e"), [0, 0.11, 0]));
  // money sacks (they pile up in the sales shot)
  const dollar = document.createElement("canvas"); dollar.width = 128; dollar.height = 128; const dx = dollar.getContext("2d")!; dx.fillStyle = "#c8b48a"; dx.fillRect(0, 0, 128, 128); dx.fillStyle = "#2f6b3e"; dx.font = "900 100px Arial Black, Arial"; dx.textAlign = "center"; dx.fillText("$", 64, 104);
  const dt = new THREE.CanvasTexture(dollar); dt.colorSpace = THREE.SRGBColorSpace;
  const sacks = SACKS.map((p) => { const s = new THREE.Group(); s.position.set(p[0], p[1], p[2]); g.add(s); const b = mesh(new THREE.SphereGeometry(0.19, 16, 12), mt("#c8b48a"), [0, 0.17, 0]); b.scale.set(1, 0.95, 0.85); s.add(b);
    s.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.1, 10), mt("#c8b48a"), [0, 0.36, 0]), mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), mt("#6b4a35"), [0, 0.34, 0], [Math.PI / 2, 0, 0]));
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: dt, transparent: true })); lab.position.set(0, 0.18, 0.165); lab.userData.noInk = true; s.add(lab); return s; });
  return { g, ledger, pen, crank, sacks, tick };
};

// ======================= PLANT (the company's first try, 1906) =======================
export const buildPlant = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.6, x1: 2.6, z0: -3.4, z1: 2.2, h: 3.2, wall: "#c8b89a", lower: "#6b5a48", floor: new THREE.MeshStandardMaterial({ map: tileTex("#b8ab98", "#a89a88", 6), roughness: 0.85 }) }));
  const V = VAT; A.cyl(V.r, V.h, mt("#9aa0a8", 0.85), V.at[0], V.h / 2, V.at[1], [0, 0, 0], 32); A.cyl(V.r + 0.03, 0.06, mt("#5a6070", 0.7), V.at[0], V.h, V.at[1], [0, 0, 0], 32);
  A.cyl(V.r - 0.03, 0.02, mt("#e0a8b8", 0.3), V.at[0], V.h - 0.03, V.at[1], [0, 0, 0], 32);
  for (const x of [-1.8, -0.6]) { A.cyl(0.08, 3.2, mt("#7a6a58", 0.6), x, 1.6, -3.25); } A.cyl(0.07, 3.0, mt("#7a6a58", 0.6), 0.2, 2.6, -3.25, [0, 0, Math.PI / 2]);
  A.box(1.0, 0.9, 0.6, mt("#7a4c2c"), -1.6, 0.45, -2.6, 0.02); for (let i = 0; i < 4; i++) A.box(0.22, 0.14, 0.18, mt("#e0a8b8"), -1.9 + i * 0.22, 0.97, -2.6, 0.01);
  lamp(A, 0.2, 3.2, -1.6, "#ffe8c0");
  g.add(A.done());
  poster(g, (x, W, H) => { x.fillStyle = "#efe4c8"; x.fillRect(0, 0, W, H); x.fillStyle = "#5a3a24"; x.font = `900 ${H * 0.42}px Georgia`; x.textAlign = "center"; x.fillText("1906", W / 2, H * 0.66); x.strokeStyle = "#5a3a24"; x.lineWidth = 10; x.strokeRect(6, 6, W - 12, H - 12); }, 0.7, 0.4, [0.5, 2.0, -3.33]);
  const strands = [makeStrand("#e8a0b8"), makeStrand("#e8a0b8"), makeStrand("#e8a0b8")]; strands.forEach((s) => g.add(s.m));
  const blobs = [0, 1, 2, 3].map(() => { const b = mesh(new THREE.SphereGeometry(0.045, 10, 8), mt("#e8a0b8", 0.3)); g.add(b); return b; });
  return { g, strands, blobs };
};

// ======================= STORE (a candy store) =======================
export const buildStore = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.4, z1: 2.4, h: 3.0, wall: "#f6dbe4", lower: "#3d8a8a", floor: new THREE.MeshStandardMaterial({ map: tileTex("#f4f2ec", "#2c2c30", 10), roughness: 0.6 }),
    holes: [{ wall: "left", u0: -2.4, u1: -0.8, y0: 1.0, y1: 2.3 }] }));
  const C = COUNTER; A.box(C.w, C.top, C.d, mt("#e8e0d0"), C.at[0], C.top / 2, C.at[1], 0.02); A.box(C.w + 0.06, 0.05, C.d + 0.06, mt("#c8362e", 0.3), C.at[0], C.top, C.at[1], 0.01);
  shelfOfJars(A, 0.1, -3.2, 3.4, [0.8, 1.3, 1.8, 2.3], 97);
  lamp(A, 0.3, 3.0, -1.2, "#fff4e0");
  g.add(A.done());
  const sg = sign("CANDY", 1.4, 0.34, { bg: "#e85a8a" }); sg.position.set(0.1, 2.68, -3.38); g.add(sg);
  const price = sign("1¢", 0.24, 0.18, { bg: "#fbf6ea", fg: "#c8362e", font: 0.7 }); price.position.set(JAR[0] + 0.32, JAR[1] + 0.16, JAR[2] + 0.05); price.rotation.x = -0.2; g.add(price);
  // the jar on the counter and the wrapped pieces inside (instanced; count = how many are left)
  const glass = new THREE.MeshStandardMaterial({ color: "#e8f4f4", transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
  const jar = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 24, 1, true), glass, [JAR[0], JAR[1] + 0.18, JAR[2]]); jar.userData.noInk = true; g.add(jar);
  g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.01, 24), glass, [JAR[0], JAR[1] + 0.005, JAR[2]]));
  const pieceGeo = new THREE.BoxGeometry(0.06, 0.035, 0.035), pieces = new THREE.InstancedMesh(pieceGeo, mt("#f27fae", 0.3), 40), d = new THREE.Object3D(), R = rnd(5);
  for (let i = 0; i < 40; i++) { const a = R() * Math.PI * 2, r = R() * 0.12, y = 0.03 + Math.floor(i / 8) * 0.045; d.position.set(JAR[0] + Math.cos(a) * r, JAR[1] + y, JAR[2] + Math.sin(a) * r); d.rotation.set(R(), R() * 3, R()); d.updateMatrix(); pieces.setMatrixAt(i, d.matrix); }
  pieces.castShadow = false; g.add(pieces);
  const box = new THREE.Group(); box.add(mesh(new THREE.BoxGeometry(0.34, 0.16, 0.24), mt("#c8a070"), [0, 0.08, 0])); for (let i = 0; i < 8; i++) box.add(mesh(new THREE.BoxGeometry(0.06, 0.035, 0.035), mt("#f27fae", 0.3), [-0.12 + (i % 4) * 0.08, 0.17, -0.05 + Math.floor(i / 4) * 0.1])); g.add(box);
  const pennies = [0, 1].map(() => { const p = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 16), mt("#c87a3a", 0.9), [0, 0, 0], [Math.PI / 2, 0, 0]); g.add(p); return p; });
  const bubbles = [makeBubble(), makeBubble()]; bubbles.forEach((b) => g.add(b));
  return { g, pieces, box, pennies, bubbles };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
