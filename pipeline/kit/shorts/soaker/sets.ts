// Super Soaker short · THE SETS: six places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { SINK, PUMP, VALVE, MIRROR, POOL, CRAFT, GBENCH, CAN, DESK } from "./layout";

// ======================= WATER: a jet (instanced drops along an arc, flowing) + a splash at the end =======================
const WATER = new THREE.MeshStandardMaterial({ color: "#8fd4ff", emissive: "#4aa8e8", emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.88 });
const FOAM = new THREE.MeshBasicMaterial({ color: "#eaf8ff", transparent: true, opacity: 0.9 });
export const makeJet = (n = 70, r0 = 0.028) => {
  const g = new THREE.Group(), d = new THREE.Object3D();
  const core = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), WATER, n), spl = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), FOAM, 28);
  core.userData.noInk = true; spl.userData.noInk = true; core.castShadow = false; spl.castShadow = false; g.add(core, spl);
  const A = new THREE.Vector3(), Bv = new THREE.Vector3(), M = new THREE.Vector3(), p = new THREE.Vector3();
  /** from → to (place-local m), k = strength 0..1 (0 hides it), lift = arc height (m), F = frame (the flow), reach = how far it gets (0..1), drop = fall at the end (dribble) */
  const set = (from: THREE.Vector3, to: THREE.Vector3, k: number, F: number, o: { lift?: number; reach?: number; r?: number; splash?: number } = {}) => {
    g.visible = k > 0.01; if (!g.visible) return;
    const reach = (o.reach ?? 1) * k, r = (o.r ?? r0); A.copy(from); Bv.copy(to); M.copy(A).add(Bv).multiplyScalar(0.5); M.y += o.lift ?? 0.25;
    for (let i = 0; i < n; i++) { const t = ((i + (F * 0.45) % 1) / n) * reach, u = 1 - t;
      p.set(u * u * A.x + 2 * u * t * M.x + t * t * Bv.x, u * u * A.y + 2 * u * t * M.y + t * t * Bv.y, u * u * A.z + 2 * u * t * M.z + t * t * Bv.z);
      const w = r * (0.75 + 0.5 * Math.abs(Math.sin(i * 2.1 + F * 0.9))) * (1 + 0.6 * t);
      d.position.copy(p); d.scale.set(w, w, w * 1.6); d.lookAt(p.x + (Bv.x - A.x), p.y, p.z + (Bv.z - A.z)); d.updateMatrix(); core.setMatrixAt(i, d.matrix); }
    core.instanceMatrix.needsUpdate = true;
    const sp = (o.splash ?? 1) * (reach > 0.97 ? 1 : 0); spl.visible = sp > 0;
    for (let i = 0; i < 28; i++) { const ph = ((F * 0.09 + i / 28) % 1), a = i * 2.4, rr = 0.05 + 0.22 * ph;
      d.position.set(Bv.x + Math.cos(a) * rr, Bv.y + 0.18 * Math.sin(ph * Math.PI) - 0.12 * ph + Math.sin(a) * rr * 0.6, Bv.z + Math.sin(a) * rr * 0.4 + 0.03);
      const w = 0.022 * (1 - ph) * sp + 0.001; d.scale.set(w, w, w); d.rotation.set(0, 0, 0); d.updateMatrix(); spl.setMatrixAt(i, d.matrix); }
    spl.instanceMatrix.needsUpdate = true;
  };
  return { g, set };
};
/** a homemade pump gun: a PVC barrel and tank, a soda-bottle reservoir, a pump handle (lengths in m, barrel along +z) */
export const makeGun = (big = true) => {
  const g = new THREE.Group(), s = big ? 1 : 0.55;
  if (big) { g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 12), mt("#f2f2ec"), [0, 0, 0.08], [Math.PI / 2, 0, 0]), mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14), mt("#f2f2ec"), [0, -0.06, -0.02], [Math.PI / 2, 0, 0]),
    mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.22, 16), mt("#3fbf6a", 0.5), [0, 0.11, -0.05]), mesh(new THREE.CylinderGeometry(0.067, 0.067, 0.07, 16), mt("#e54826"), [0, 0.11, -0.05]), mesh(new THREE.CylinderGeometry(0.03, 0.065, 0.06, 16), mt("#3fbf6a", 0.5), [0, 0.25, -0.05]), mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.035, 12), mt("#f2c230"), [0, 0.295, -0.05]),
    mesh(new THREE.BoxGeometry(0.03, 0.09, 0.04), mt("#c8362e"), [0, -0.07, 0.12])); }
  else { g.add(mesh(new THREE.BoxGeometry(0.035, 0.035, 0.12), mt("#f2c230"), [0, 0, 0.03]), mesh(new THREE.BoxGeometry(0.03, 0.07, 0.035), mt("#f2c230"), [0, -0.045, -0.01]), mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), mt("#c8362e"), [0, 0, 0.1], [Math.PI / 2, 0, 0])); }
  g.scale.setScalar(s / s); return g;
};
/** the bright gun the kids use in the yard: a fat yellow tank and a green barrel (original design, no brand art) */
export const makeToyGun = () => { const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 12), mt("#2fa36b"), [0, 0, 0.1], [Math.PI / 2, 0, 0]), mesh(new THREE.SphereGeometry(0.075, 16, 12), mt("#f2c230", 0.3), [0, 0.07, -0.04]),
    mesh(new THREE.BoxGeometry(0.035, 0.1, 0.045), mt("#e54826"), [0, -0.07, 0.04]), mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 10), mt("#e54826"), [0, -0.02, 0.2], [Math.PI / 2, 0, 0])); return g; };

// ======================= BATH (1982) =======================
export const buildBath = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -1.7, x1: 1.7, z0: -2.4, z1: 1.9, h: 2.6, wall: "#9fd8cf", lower: "#f4efe2", floor: new THREE.MeshStandardMaterial({ map: tileTex("#f2ece0", "#d8cfbe", 10), roughness: 0.6 }),
    holes: [{ wall: "left", u0: -1.6, u1: -0.8, y0: 1.3, y1: 2.1, frame: "#f4efe2" }] }));
  // sink on a pedestal with a tap, the heat pump on the floor with a coil and a dial, a hose to the nozzle, the tub, the mirror, towels
  A.cyl(0.09, SINK.top - 0.1, mt("#f6f4ee"), SINK.at[0], (SINK.top - 0.1) / 2, SINK.at[1]); A.box(0.55, 0.14, 0.42, mt("#f6f4ee", 0.4), SINK.at[0], SINK.top - 0.05, SINK.at[1], 0.05);
  A.cyl(0.015, 0.18, mt("#c9ccd2", 0.9), SINK.at[0], SINK.top + 0.1, SINK.at[1] - 0.15); A.box(0.4, 0.5, 0.03, mt("#cfe8f4", 0.8), SINK.at[0], 1.55, -2.38, 0.01);
  A.box(PUMP.w, PUMP.h, PUMP.d, mt("#c9783a", 0.5), PUMP.at[0], PUMP.h / 2, PUMP.at[1], 0.03);
  A.cyl(0.09, 0.02, mt("#f4f2ec"), PUMP.at[0] + 0.1, PUMP.h * 0.65, PUMP.at[1] + PUMP.d / 2 + 0.01, [Math.PI / 2, 0, 0], 20);
  for (let i = 0; i < 5; i++) A.put(new THREE.TorusGeometry(0.1, 0.014, 8, 20), mt("#b87333", 0.8), [PUMP.at[0] - 0.12, PUMP.h + 0.04 + i * 0.035, PUMP.at[1]], [Math.PI / 2, 0, 0]);
  A.cyl(0.02, VALVE[1] - 0.3, mt("#b87333", 0.8), VALVE[0], (VALVE[1] + 0.3) / 2 - 0.02, VALVE[2]);
  A.box(1.4, 0.5, 0.75, mt("#f6f4ee", 0.3), 0.95, 0.25, -1.95, 0.08);
  A.box(0.9, 0.65, 0.03, mt("#cfe8f4", 0.9), MIRROR[0], MIRROR[1], -2.38, 0.01); A.box(0.96, 0.71, 0.02, mt("#f4efe2"), MIRROR[0], MIRROR[1], -2.39, 0.01);
  A.cyl(0.012, 0.7, mt("#c9ccd2", 0.9), 1.68, 1.1, -0.6, [Math.PI / 2, 0, 0]); A.box(0.03, 0.5, 0.45, mt("#e54826"), 1.66, 0.88, -0.6, 0.01);
  A.cyl(0.25, 0.01, mt("#f2c230"), -0.4, 0.006, -1.2, [0, 0, 0], 24);
  lamp(A, 1.2, 2.6, 1.3, "#fff4e0");
  g.add(A.done());
  const hose = new THREE.Mesh(new THREE.BufferGeometry(), mt("#2f6b3e"));
  hose.visible = false; g.add(hose);
  const hosePts = (hand: THREE.Vector3) => { const a = new THREE.Vector3(PUMP.at[0] + 0.2, 0.35, PUMP.at[1] + 0.18), m = new THREE.Vector3((a.x + hand.x) / 2, 0.05, (a.z + hand.z) / 2 + 0.2);
    hose.geometry.dispose(); hose.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, m, hand.clone().add(new THREE.Vector3(0, -0.04, 0))]), 24, 0.014, 6, false); hose.visible = true; };
  const nozzle = new THREE.Group(); nozzle.add(mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.13, 12), mt("#c9ccd2", 0.9), [0, 0, 0.04], [Math.PI / 2, 0, 0]), mesh(new THREE.BoxGeometry(0.03, 0.07, 0.03), mt("#2c2c30"), [0, -0.04, -0.01])); g.add(nozzle);
  const wheel = new THREE.Group(); wheel.position.set(...VALVE); g.add(wheel); wheel.add(mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 20), mt("#c8362e", 0.4), [0, 0, 0], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 3; i++) wheel.add(mesh(new THREE.BoxGeometry(0.11, 0.012, 0.012), mt("#c8362e", 0.4), [0, 0, 0], [0, (i * Math.PI) / 3, 0]));
  const jet = makeJet(80, 0.045); g.add(jet.g);
  return { g, jet, wheel, nozzle, hosePts, hose };
};

// ======================= YARD (sunny backyard) =======================
export const buildYard = () => {
  const g = new THREE.Group(), A = new Builder();
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: tileTex("#6cc05a", "#62b452", 40), roughness: 0.9 })); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; g.add(grass);
  for (let i = -12; i <= 12; i++) A.box(0.12, 1.1, 0.03, mt("#f4f2ec"), i * 0.25, 0.55, -4.6, 0.01); A.box(6.4, 0.06, 0.04, mt("#f4f2ec"), 0, 0.9, -4.58, 0.01); A.box(6.4, 0.06, 0.04, mt("#f4f2ec"), 0, 0.3, -4.58, 0.01);
  A.box(POOL.w, 0.45, POOL.d, mt("#5ab0e8", 0.3), POOL.at[0], 0.225, POOL.at[1], 0.06); A.box(POOL.w - 0.12, 0.02, POOL.d - 0.12, mt("#9fe0ff", 0.6), POOL.at[0], 0.44, POOL.at[1], 0.01);
  A.box(3.2, 2.4, 0.3, mt("#e8a87c"), -3.0, 1.2, -4.0, 0.02); A.box(0.8, 0.9, 0.05, mt("#cfe8f4", 0.6), -2.6, 1.5, -3.84, 0.01);
  for (const [x, z, s] of [[2.8, -5.5, 1.2], [-1.0, -6.0, 1.5], [4.5, -3.0, 1.0]] as [number, number, number][]) { A.cyl(0.1 * s, 1.4 * s, mt("#7a5a3a"), x, 0.7 * s, z); A.put(new THREE.SphereGeometry(0.8 * s, 16, 12), mt("#3f9a48"), [x, 1.7 * s, z]); }
  A.cyl(0.6, 0.02, mt("#f2c230"), -0.2, 0.01, -1.8, [0, 0, 0], 24);
  g.add(A.done());
  const jets = { kid1: makeJet(70, 0.03), kid3: makeJet(70, 0.03), kid2: makeJet(24, 0.02) }; g.add(jets.kid1.g, jets.kid3.g, jets.kid2.g);
  const guns = { kid1: makeToyGun(), kid3: makeToyGun(), kid2: makeGun(false) }; g.add(guns.kid1, guns.kid3, guns.kid2);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), new THREE.MeshStandardMaterial({ color: "#7fc8ff", transparent: true, opacity: 0.6, roughness: 0.1 })); puddle.rotation.x = -Math.PI / 2; puddle.userData.noInk = true; g.add(puddle);
  return { g, jets, guns, puddle };
};

// ======================= JPL (a white clean room with a Jupiter probe) =======================
export const buildJpl = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.6, z1: 2.4, h: 3.6, wall: "#eef2f6", lower: "#d0d8e2", floor: new THREE.MeshStandardMaterial({ map: tileTex("#e8ecf0", "#d8dee6", 8), roughness: 0.5 }) }));
  const c = CRAFT; A.box(0.9, 0.06, 0.9, mt("#5a6070", 0.5), c[0], 0.45, c[2], 0.01); for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) A.cyl(0.03, 0.45, mt("#5a6070"), c[0] + dx, 0.225, c[2] + dz);
  A.put(new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10), mt("#d9a520", 0.9, 0.15), [c[0], 0.75, c[2]]);
  A.put(new THREE.CylinderGeometry(0.85, 0.05, 0.35, 24, 1, true), new THREE.MeshStandardMaterial({ color: "#f4f2ec", side: THREE.DoubleSide, roughness: 0.4 }), [c[0], 1.25, c[2]], [Math.PI, 0, 0]);
  A.cyl(0.02, 0.5, mt("#c9ccd2", 0.8), c[0], 1.4, c[2]); A.cyl(0.015, 1.2, mt("#c9ccd2", 0.8), c[0] + 0.6, 0.85, c[2], [0, 0, Math.PI / 2.5]);
  A.box(0.2, 0.2, 0.2, mt("#2c2c30", 0.5), c[0] - 0.45, 0.75, c[2] + 0.1, 0.02);
  A.box(1.6, 0.9, 0.7, mt("#c8ccd4"), -2.1, 0.45, -3.0, 0.02); for (let i = 0; i < 6; i++) A.box(0.12, 0.08, 0.02, mt(["#e54826", "#2fa36b", "#f2c230"][i % 3], 0, 0.8), -2.6 + i * 0.2, 0.75, -2.64, 0.01);
  g.add(A.done());
  // Jupiter: a striped orange planet model hanging from the ceiling
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const x = cv.getContext("2d")!; const bands = ["#e8c8a0", "#c88a5a", "#f2dcc0", "#b8703e", "#e8c8a0", "#d89868", "#f2dcc0", "#c88a5a"];
  bands.forEach((b, i) => { x.fillStyle = b; x.fillRect(0, (i * 256) / bands.length, 512, 256 / bands.length + 1); }); x.fillStyle = "#b8503a"; x.beginPath(); x.ellipse(330, 165, 34, 18, 0, 0, Math.PI * 2); x.fill();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const jup = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); jup.position.set(-1.15, 2.45, -2.7); g.add(jup);
  g.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.75, 6), mt("#2c2c30"), [-1.15, 3.25, -2.7]));
  const clip = new THREE.Group(); clip.add(mesh(new THREE.BoxGeometry(0.16, 0.22, 0.015), mt("#8a5a36")), mesh(new THREE.BoxGeometry(0.14, 0.18, 0.005), mt("#fbf6ea"), [0, -0.01, 0.01])); g.add(clip);
  return { g, jup, clip };
};

// ======================= GARAGE (night) =======================
export const buildGarage = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.4, x1: 2.4, z0: -3.2, z1: 2.4, h: 2.7, wall: "#8a9098", lower: "#6a7078", floor: new THREE.MeshStandardMaterial({ color: "#9a9a98", roughness: 0.9 }),
    holes: [{ wall: "back", u0: 1.2, u1: 2.0, y0: 1.2, y1: 2.0, frame: "#4a4038" }] }));
  const Bn = GBENCH; A.box(Bn.w, Bn.top - 0.06, Bn.d - 0.06, mt("#7a4c2c"), Bn.at[0], (Bn.top - 0.06) / 2, Bn.at[1], 0.02); A.box(Bn.w + 0.06, 0.06, Bn.d, mt("#5a3a24", 0.3), Bn.at[0], Bn.top - 0.03, Bn.at[1], 0.012);
  A.box(1.8, 1.0, 0.03, mt("#c8a070"), 0, 1.75, -3.18, 0.01); for (let i = 0; i < 7; i++) A.box(0.04, 0.22, 0.02, mt(["#c8362e", "#2c2c30", "#f2c230"][i % 3], 0.6), -0.7 + i * 0.23, 1.8, -3.15, 0.01);
  for (let i = 0; i < 5; i++) A.cyl(0.025, 0.7, mt("#f2f2ec"), -0.7 + i * 0.07, Bn.top + 0.03, Bn.at[1] + 0.2, [0, 0, Math.PI / 2]);
  A.put(new THREE.CylinderGeometry(0.05, 0.05, 0.2, 14), new THREE.MeshStandardMaterial({ color: "#9ee0b8", transparent: true, opacity: 0.6 }), [0.6, Bn.top + 0.1, Bn.at[1] + 0.15]);
  A.box(0.4, 0.02, 0.3, mt("#cfe8f4", 0.8), 0.75, Bn.top + 0.01, Bn.at[1] - 0.1, 0.005);
  A.cyl(0.14, 0.3, mt("#3d63a8", 0.5), CAN[0], CAN[1], CAN[2]); A.box(1.6, 1.2, 0.5, mt("#5a6070"), 1.6, 0.6, -2.8, 0.02);
  g.add(A.done());
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), new THREE.MeshBasicMaterial({ color: "#fff0c0" })); bulb.position.set(0, 2.3, -1.6); bulb.userData.noInk = true; g.add(bulb, mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.4, 6), mt("#2c2c30"), [0, 2.5, -1.6]));
  const bl = new THREE.PointLight("#ffe0a0", 3, 5, 2); bl.position.set(0, 2.2, -1.6); g.add(bl);
  const gun = makeGun(true); g.add(gun); const jet = makeJet(60, 0.022); g.add(jet.g);
  return { g, gun, jet };
};

// ======================= OFFICE (toy company) =======================
export const buildOffice = () => {
  const g = new THREE.Group(), A = new Builder();
  g.add(room({ x0: -2.6, x1: 2.6, z0: -3.4, z1: 2.4, h: 2.8, wall: "#e9dcb6", lower: "#8a5a36", floor: paintedWood({ base: "#9a6a42", width: 0.16, metres: 2.4, seed: 61 }),
    holes: [{ wall: "back", u0: -2.3, u1: -1.3, y0: 1.0, y1: 2.2, frame: "#f4efe2" }] }));
  const D = DESK; A.box(D.w, 0.06, D.d, mt("#5a3a24", 0.3), D.at[0], D.top, D.at[1], 0.01); A.box(D.w - 0.1, D.top - 0.06, 0.05, mt("#6b4a35"), D.at[0], (D.top - 0.06) / 2, D.at[1] - D.d / 2 + 0.06, 0.01);
  for (const x of [-0.85, 0.85]) A.box(0.05, D.top - 0.06, D.d - 0.1, mt("#6b4a35"), D.at[0] + x, (D.top - 0.06) / 2, D.at[1], 0.01);
  for (let i = 0; i < 4; i++) A.box(0.3, 0.3, 0.3, mt(["#c8362e", "#2f6b3e", "#3d63a8", "#f2c230"][i], 0.2), 1.6 + (i % 2) * 0.35, 0.15 + Math.floor(i / 2) * 0.3, -3.0, 0.02);
  A.cyl(0.18, 0.4, mt("#3f9a48"), 2.1, 0.2, -1.2); A.put(new THREE.SphereGeometry(0.3, 12, 10), mt("#3f9a48"), [2.1, 0.6, -1.2]);
  lamp(A, 0, 2.8, -1.5, "#fff4e0");
  g.add(A.done());
  const toys = sign("TOY COMPANY", 1.4, 0.3, { bg: "#2c3e66" }); toys.position.set(0.5, 2.3, -3.38); g.add(toys);
  // the wall calendar: its year flips on "For years"
  const cal = new THREE.Group(); cal.position.set(-0.75, 1.75, -3.37); g.add(cal); const pages: Record<number, THREE.Object3D> = {};
  for (let y = 1983; y <= 1989; y++) { const s = sign(String(y), 0.5, 0.36, { bg: "#fbf6ea", fg: "#c8362e" }); s.visible = false; cal.add(s); pages[y] = s; }
  const box = new THREE.Group(); box.position.set(D.at[0] + 0.1, D.top + 0.23, D.at[1] + 0.2); g.add(box);
  const crate = mesh(new THREE.BoxGeometry(0.5, 0.2, 0.06), mt("#f2c230", 0.2)); box.add(crate); box.scale.setScalar(2);
  const lab = { POWER: sign("POWER DRENCHER", 0.46, 0.13, { bg: "#3d63a8" }), SUPER: sign("SUPER SOAKER", 0.46, 0.13, { bg: "#e54826" }) };
  lab.POWER.position.set(0, 0, 0.035); lab.SUPER.position.set(0, 0, 0.035); box.add(lab.POWER, lab.SUPER);
  const gun = makeGun(true); g.add(gun);
  return { g, pages, box, lab, gun };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
