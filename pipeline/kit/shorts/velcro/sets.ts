// Velcro short · THE SETS: five places built ONCE from reusable functions (room shell, signs, shelves, furniture, the oven),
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
import { DESK, SCOPE, TUB, STUDY_H, ROCK, SHOE_AT, HL, CAP_R, BURRS } from "./layout";

const BURR_C = "#7d6a2e";
/** a burr: a spiky ball (icosahedron with every vertex pushed out at random) */
export const burrGeo = (r: number) => { const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed(), p = g.attributes.position, R = rnd(9);
  const seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; let s = seen.get(k); if (s === undefined) { s = R() < 0.45 ? 1.7 : 0.9; seen.set(k, s); } p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); }
  g.computeVertexNormals(); return g; };
export const burr = (r = 0.035) => mesh(burrGeo(r), mt(BURR_C, 0.2));

// ======================= THE DOG (pointer, white with liver patches) =======================
export const buildDog = () => {
  const g = new THREE.Group(), W = mt("#fbf4ea", 0.1), Lv = mt("#8a4a2a", 0.1), K = mt("#1a1210", 0.5);
  const ell = (rx: number, ry: number, rz: number, m: THREE.Material, p: V3) => { const o = mesh(new THREE.SphereGeometry(1, 20, 14), m, p); o.scale.set(rx, ry, rz); return o; };
  const body = new THREE.Group(); body.position.set(0, 0.42, 0); g.add(body);
  body.add(ell(0.15, 0.14, 0.3, W, [0, 0, 0]), ell(0.1, 0.06, 0.12, Lv, [0.04, 0.11, -0.05]), ell(0.08, 0.05, 0.08, Lv, [-0.06, 0.1, 0.14]));
  const head = new THREE.Group(); head.position.set(0, 0.14, 0.27); body.add(head);
  head.add(ell(0.11, 0.1, 0.12, Lv, [0, 0.06, 0.03]), ell(0.06, 0.055, 0.1, W, [0, 0.03, 0.14]), ell(0.025, 0.02, 0.02, K, [0, 0.06, 0.24]));
  for (const s of [-1, 1]) { head.add(ell(0.017, 0.017, 0.012, K, [s * 0.05, 0.1, 0.12])); const ear = ell(0.035, 0.09, 0.06, Lv, [s * 0.11, 0.02, 0.0]); ear.rotation.z = s * 0.25; head.add(ear); }
  const legs: THREE.Group[] = [];
  for (const [x, z] of [[-0.08, 0.18], [0.08, 0.18], [-0.08, -0.2], [0.08, -0.2]]) { const l = new THREE.Group(); l.position.set(x, -0.04, z); body.add(l);
    l.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.36, 10), W, [0, -0.18, 0]), ell(0.04, 0.025, 0.05, W, [0, -0.36, 0.02])); legs.push(l); }
  const tail = new THREE.Group(); tail.position.set(0, 0.06, -0.29); body.add(tail); tail.add(mesh(new THREE.CylinderGeometry(0.02, 0.01, 0.26, 8), W, [0, 0.13, 0])); tail.rotation.x = -0.9;
  // burrs stuck in the fur: fixed spots on the body ellipsoid (local), shown by count
  const burrs = new THREE.InstancedMesh(burrGeo(0.026), mt(BURR_C, 0.2), BURRS); burrs.castShadow = true; body.add(burrs);
  const R = rnd(33), d = new THREE.Object3D();
  for (let i = 0; i < BURRS; i++) { let v = new THREE.Vector3(); do { v.set(R() * 2 - 1, R() * 1.4 - 0.4, R() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < 0.05);
    v.normalize(); d.position.set(v.x * 0.15, v.y * 0.14, v.z * 0.3); d.rotation.set(R() * 6, R() * 6, R() * 6); d.scale.setScalar(0.8 + R() * 0.5); d.updateMatrix(); burrs.setMatrixAt(i, d.matrix); }
  burrs.instanceMatrix.needsUpdate = true;
  /** pose: trot = leg phase, wag = tail swing, head = head pitch, sit 0..1 (rear down) */
  const pose = (trot: number, wag: number, hd: number, sit: number) => {
    body.rotation.x = -0.45 * sit; body.position.y = 0.42 - 0.05 * sit;
    legs.forEach((l, i) => { const front = i < 2; l.rotation.x = sit > 0.5 ? (front ? 0.45 * sit : -1.2 * sit) : Math.sin(trot + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45; });
    tail.rotation.set(-0.9 + 0.3 * sit, wag, 0); head.rotation.x = hd + 0.4 * sit; };
  return { g, body, head, burrs, pose };
};

// ======================= TRAIL (the Jura, 1941) =======================
export const buildTrail = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  const grass = (() => { const W = 512, c = canvas(W, W), x = c.getContext("2d")!, R = rnd(4); x.fillStyle = "#86b85a"; x.fillRect(0, 0, W, W);
    for (let i = 0; i < 2600; i++) { x.fillStyle = ["#7aab4e", "#94c464", "#6e9e46", "#a0cc70"][i % 4]; const px = R() * W, py = R() * W; x.fillRect(px, py, 3, 9); } return texOf(c, [24, 24]); })();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(70, 48), new THREE.MeshStandardMaterial({ map: grass, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // the path: a winding dirt band
  for (let i = 0; i < 14; i++) { const z = 1.5 - i * 1.6, x = 0.9 * Math.sin(i * 0.5) - 0.3; A.box(1.3, 0.01, 1.8, mt("#c9a46a"), x, 0.005, z, 0, [0, 0.3 * Math.cos(i * 0.5), 0]); }
  // mountains with snow, far away
  const R = rnd(12);
  for (let i = 0; i < 9; i++) { const x = -60 + i * 15 + R() * 6, z = -55 - R() * 15, h = 18 + R() * 16, r = 14 + R() * 8;
    A.put(new THREE.ConeGeometry(r, h, 7), mt(["#6f86a8", "#7d93b4", "#647c9e"][i % 3]), [x, h / 2, z]); A.put(new THREE.ConeGeometry(r * 0.32, h * 0.32, 7), mt("#f6f8fc"), [x, h - h * 0.16, z]); }
  // pine trees: a ring around the clearing, more behind
  for (let i = 0; i < 46; i++) { const a = R() * Math.PI * 2, d = 6 + R() * 18, x = Math.cos(a) * d, z = -Math.abs(Math.sin(a)) * d - 2.5, s = 0.8 + R() * 0.9;
    if (z > -3 && Math.abs(x) < 3) continue;
    A.cyl(0.12 * s, 0.8 * s, mt("#6b4a35"), x, 0.4 * s, z); for (let k = 0; k < 3; k++) A.put(new THREE.ConeGeometry((1.0 - k * 0.25) * s, 1.3 * s, 9), mt(["#2f6b3e", "#3a7a48", "#2a5f37"][k]), [x, (1.2 + k * 0.7) * s, z]); }
  // burdock bushes with purple flower-burrs along the path
  for (const [x, z] of [[-1.5, -2.6], [1.6, -3.0], [-1.0, -4.3], [1.3, -1.2], [-2.2, -1.4]]) { for (let k = 0; k < 4; k++) A.put(new THREE.SphereGeometry(0.28, 14, 10), mt(["#4f8a3a", "#5a9a44"][k % 2]), [x + Math.cos(k * 1.7) * 0.22, 0.25 + 0.1 * (k % 2), z + Math.sin(k * 1.7) * 0.22]);
    for (let k = 0; k < 7; k++) A.put(new THREE.IcosahedronGeometry(0.05, 0), mt("#9a5ab8"), [x + Math.cos(k * 2.3) * 0.3, 0.5 + 0.08 * (k % 3), z + Math.sin(k * 2.3) * 0.3]); }
  // the rock in the foreground, the sneaker on it
  A.put(new THREE.DodecahedronGeometry(ROCK.r, 1), mt("#9a9690"), [ROCK.at[0], ROCK.r * 0.35, ROCK.at[1]]);
  g.add(A.done());
  const shoe = new THREE.Group(); shoe.position.set(...SHOE_AT); shoe.rotation.y = -0.9; shoe.scale.setScalar(1.5); g.add(shoe);
  shoe.add(mesh(new THREE.SphereGeometry(0.055, 14, 10), mt("#3d7ee0", 0.2), [0, 0.06, 0.1]));
  shoe.add(mesh(new THREE.BoxGeometry(0.11, 0.03, 0.28), mt("#f6f4ee"), [0, 0.015, 0]), mesh(new THREE.BoxGeometry(0.1, 0.08, 0.24), mt("#3d7ee0", 0.2), [0, 0.07, -0.01]), mesh(new THREE.BoxGeometry(0.1, 0.05, 0.08), mt("#3d7ee0", 0.2), [0, 0.135, -0.07]));
  const strap = new THREE.Group(); strap.position.set(-0.055, 0.12, 0.02); shoe.add(strap);
  strap.add(mesh(new THREE.BoxGeometry(0.115, 0.012, 0.045), mt("#f2b630"), [0.057, 0, 0]), mesh(new THREE.BoxGeometry(0.1, 0.006, 0.04), mt("#3a3a40"), [0.062, -0.009, 0]));
  for (let i = 0; i < 10; i++) strap.add(mesh(new THREE.BoxGeometry(0.006, 0.01, 0.006), mt("#3a3a40"), [0.02 + i * 0.009, -0.016, (i % 3 - 1) * 0.012]));
  shoe.add(mesh(new THREE.BoxGeometry(0.1, 0.006, 0.045), mt("#f4ead8"), [0.005, 0.114, 0.02]));
  const burrHand = burr(0.04); g.add(burrHand);
  return { g, live, shoe, strap, burrHand };
};

// ======================= STUDY (his home) =======================
export const buildStudy = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.0, x1: 3.0, z0: -3.0, z1: 2.4, h: STUDY_H, wall: "#e8d8a8", lower: "#7a4c2c", floor: paintedWood({ base: "#8a5a36", width: 0.18, metres: 2.4, seed: 61 }),
    holes: [{ wall: "back", u0: -2.4, u1: -1.2, y0: 1.0, y1: 2.2, frame: "#6b4a35" }] }));
  const D = DESK; A.box(D.w, 0.05, D.d, mt("#6b4028", 0.3), D.at[0], D.top - 0.025, D.at[1], 0.01);
  A.box(D.w - 0.04, D.top - 0.05, 0.04, mt("#7a4c2c"), D.at[0], (D.top - 0.05) / 2, D.at[1] + D.d / 2 - 0.03, 0.01);
  for (const sx of [-1, 1]) A.box(0.4, D.top - 0.05, D.d - 0.06, mt("#7a4c2c"), D.at[0] + sx * (D.w / 2 - 0.2), (D.top - 0.05) / 2, D.at[1], 0.01);
  // the microscope (brass and black): base, arm, stage, tube, eyepiece
  const [sx, sy, sz] = SCOPE; A.box(0.16, 0.03, 0.2, mt("#1e1e22", 0.6), sx, sy + 0.015, sz, 0.01); A.box(0.04, 0.26, 0.05, mt("#1e1e22", 0.6), sx, sy + 0.16, sz - 0.07, 0.01);
  A.box(0.13, 0.015, 0.12, mt("#1e1e22", 0.6), sx, sy + 0.16, sz + 0.02, 0.003); A.cyl(0.03, 0.2, mt("#c9a060", 0.8), sx, sy + 0.3, sz + 0.01, [0.35, 0, 0], 14); A.cyl(0.022, 0.06, mt("#1e1e22", 0.6), sx, sy + 0.42, sz - 0.03, [0.35, 0, 0], 12);
  // bookshelf, rug, armchair, the infrared lamp over the desk
  shelfOfJars(A, 1.9, -2.8, 1.6, [0.5, 1.0, 1.5, 2.0], 71);
  A.cyl(1.0, 0.01, mt("#b8433a"), -0.4, 0.006, -0.9, [0, 0, 0], 32); A.cyl(0.8, 0.012, mt("#e8b04a"), -0.4, 0.008, -0.9, [0, 0, 0], 32);
  A.box(0.8, 0.45, 0.7, mt("#3f6e9a"), -2.2, 0.225, -2.2, 0.08); A.box(0.8, 0.5, 0.18, mt("#3f6e9a"), -2.2, 0.7, -2.5, 0.06);
  A.cyl(0.015, 0.45, mt("#2c2c30"), D.at[0] - 0.68, D.top + 0.225, D.at[1] - 0.2); A.box(0.25, 0.025, 0.025, mt("#2c2c30"), D.at[0] - 0.56, D.top + 0.45, D.at[1] - 0.2, 0.005);
  lamp(A, 0.6, STUDY_H, -0.8);
  g.add(A.done());
  const ir = mesh(new THREE.ConeGeometry(0.09, 0.12, 16, 1, true), mt("#d8342c", 0.3, 0.2)); ir.position.set(DESK.at[0] - 0.45, DESK.top + 0.4, DESK.at[1] - 0.2); g.add(ir);
  const bulb = mesh(new THREE.SphereGeometry(0.05, 14, 10), mt("#ff3a24", 0, 3)); bulb.position.set(DESK.at[0] - 0.45, DESK.top + 0.35, DESK.at[1] - 0.2); g.add(bulb);
  const glow = new THREE.PointLight("#ff4a2a", 0, 2.2, 2); glow.position.copy(bulb.position); g.add(glow);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#ff5a3a", transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(bulb.position.x, bulb.position.y - 0.17, bulb.position.z); beam.userData.noInk = true; g.add(beam);
  // the calendar: redrawn when the year changes
  const cc = canvas(256, 340), cx = cc.getContext("2d")!, ct = texOf(cc); let shown = 0;
  const drawCal = (y: number) => { cx.fillStyle = "#f7f1e0"; cx.fillRect(0, 0, 256, 340); cx.fillStyle = "#c8362e"; cx.fillRect(0, 0, 256, 90); cx.fillStyle = "#fff"; cx.font = "900 64px Arial"; cx.textAlign = "center"; cx.fillText(String(y), 128, 68);
    cx.strokeStyle = "#888"; cx.lineWidth = 2; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) cx.strokeRect(12 + j * 33, 110 + i * 44, 30, 40); ct.needsUpdate = true; };
  drawCal(1941);
  const cal = mesh(new THREE.PlaneGeometry(0.42, 0.56), new THREE.MeshStandardMaterial({ map: ct, roughness: 0.8, emissive: new THREE.Color("#ffffff"), emissiveMap: ct, emissiveIntensity: 0.3 }), [0.75, 1.75, -2.93]); cal.castShadow = false; g.add(cal);
  const setYear = (y: number) => { if (y !== shown) { drawCal(y); shown = y; } };
  // the pile of failed strips on the desk (grows over ten years), the strip he holds, velvet, the crochet hook, the toolbox, the burr
  const PILE = 26, pile = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.012, 0.06), mt("#f4f2ec"), PILE); g.add(pile);
  const R = rnd(21), d = new THREE.Object3D();
  for (let i = 0; i < PILE; i++) { d.position.set(DESK.at[0] - 0.35 + R() * 0.25, DESK.top + 0.006 + i * 0.013, DESK.at[1] + 0.08 + R() * 0.12); d.rotation.set(0, R() * 3, 0); d.updateMatrix(); pile.setMatrixAt(i, d.matrix);
    pile.setColorAt(i, new THREE.Color(["#f4f2ec", "#e8d8b8", "#d8e4f0"][i % 3])); }
  pile.instanceMatrix.needsUpdate = true;
  const strip = new THREE.Group(); g.add(strip); strip.add(mesh(new THREE.BoxGeometry(0.36, 0.06, 0.008), mt("#e8d8b8"), [0, 0.032, 0]), mesh(new THREE.BoxGeometry(0.36, 0.06, 0.008), mt("#f4f2ec"), [0, -0.032, 0]));
  const velvet = mesh(new THREE.BoxGeometry(0.24, 0.24, 0.01), mt("#7a2a8a", 0.4)); g.add(velvet);
  const crochet = new THREE.Group(); g.add(crochet); crochet.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 8), mt("#c9a060", 0.8), [0, 0.15, 0]), mesh(new THREE.TorusGeometry(0.025, 0.01, 8, 12, Math.PI * 1.3), mt("#c9a060", 0.8), [0.025, 0.3, 0]));
  const toolbox = new THREE.Group(); g.add(toolbox); toolbox.add(mesh(new THREE.BoxGeometry(0.34, 0.18, 0.16), mt("#d8342c", 0.4), [0, -0.09, 0]), mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 14, Math.PI), mt("#2c2c30"), [0, 0.0, 0]));
  const burrHand = burr(0.035); g.add(burrHand);
  // the tub, its suds, the brush
  const tub = new THREE.Group(); tub.position.set(TUB.at[0], 0, TUB.at[1]); g.add(tub);
  tub.add(mesh(new THREE.CylinderGeometry(TUB.r, TUB.r * 0.85, TUB.h, 28, 1, true), new THREE.MeshStandardMaterial({ color: "#9aa3ab", metalness: 0.3, roughness: 0.5, side: THREE.DoubleSide }), [0, TUB.h / 2, 0]), mesh(new THREE.TorusGeometry(TUB.r, 0.025, 8, 28), mt("#c9ced4", 0.7), [0, TUB.h, 0], [Math.PI / 2, 0, 0]));
  const water = mesh(new THREE.CircleGeometry(TUB.r - 0.02, 28), mt("#8fc8e8", 0.8), [0, TUB.h - 0.08, 0], [-Math.PI / 2, 0, 0]); tub.add(water);
  const SUDS = 90, suds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 10, 8), mt("#ffffff", 0.3), SUDS); suds.castShadow = false; tub.add(suds);
  for (let i = 0; i < SUDS; i++) { const a = i * 2.4, r = 0.12 + (i % 9) * 0.035; d.position.set(Math.cos(a) * r, TUB.h - 0.05 + (i % 3) * 0.04, Math.sin(a) * r); d.rotation.set(0, 0, 0); d.scale.setScalar(0.7 + (i % 4) * 0.25); d.updateMatrix(); suds.setMatrixAt(i, d.matrix); }
  suds.instanceMatrix.needsUpdate = true;
  return { g, live, ir, bulb, glow, beam, setYear, pile, strip, velvet, crochet, toolbox, burrHand, tub };
};

// ======================= WEAVE (a Lyon weaving workshop) =======================
export const FIBRES = 30;
export const buildWeave = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  g.add(room({ x0: -3.2, x1: 3.2, z0: -3.4, z1: 2.4, h: 3.2, wall: "#e9c9a0", lower: "#5a3a5a", floor: paintedWood({ base: "#9a6a42", width: 0.2, metres: 2.4, seed: 81 }),
    holes: [{ wall: "back", u0: 1.4, u1: 2.7, y0: 1.0, y1: 2.4, frame: "#6b4a35" }] }));
  // the loom: a big wooden frame with warp threads, a roll of red cloth
  const LX = -1.4, LZ = -3.0;
  for (const x of [-0.8, 0.8]) A.box(0.1, 2.0, 0.1, mt("#7a4c2c"), LX + x, 1.0, LZ, 0.01);
  for (const y of [0.6, 1.9]) A.box(1.7, 0.1, 0.1, mt("#7a4c2c"), LX, y, LZ, 0.01);
  for (let i = 0; i < 24; i++) A.cyl(0.004, 1.25, mt(["#f2b630", "#e0533d", "#3d7ee0"][i % 3]), LX - 0.72 + i * 0.0625, 1.25, LZ + 0.02, [0, 0, 0], 4);
  A.cyl(0.1, 1.5, mt("#c8362e"), LX, 0.75, LZ + 0.08, [0, 0, Math.PI / 2], 16);
  // bolts of cloth on a rack, a mannequin with a dress
  for (let i = 0; i < 8; i++) A.cyl(0.11, 0.9, mt(["#e0533d", "#f2b630", "#3d7ee0", "#4fb06a", "#a05ad2", "#f07fb0", "#2fb8b0", "#f4f2ec"][i]), 1.9 + (i % 2) * 0.05, 0.35 + Math.floor(i / 2) * 0.3, -3.05 + (i % 2) * 0.24, [Math.PI / 2, 0, Math.PI / 2], 14);
  A.cyl(0.03, 0.9, mt("#2c2c30"), 2.5, 0.45, -1.5); A.put(new THREE.ConeGeometry(0.35, 0.9, 20), mt("#2fa36b", 0.3), [2.5, 1.2, -1.5]); A.put(new THREE.SphereGeometry(0.16, 14, 10), mt("#e8d8b8"), [2.5, 1.8, -1.5]);
  lamp(A, -0.2, 3.2, -1.2, "#ffe9c0");
  g.add(A.done());
  const sg = sign("TISSAGE", 1.4, 0.34, { bg: "#5a3a5a" }); sg.position.set(-0.1, 2.55, -3.38); g.add(sg);
  // strips: the one he shows, the cotton one that frays (fibres fall), the one the buyer throws
  const stripOf = () => { const s = new THREE.Group(); s.add(mesh(new THREE.BoxGeometry(0.34, 0.06, 0.008), mt("#e8d8b8"), [0, 0.032, 0]), mesh(new THREE.BoxGeometry(0.34, 0.06, 0.008), mt("#f4f2ec"), [0, -0.032, 0])); g.add(s); return s; };
  const stripMan = stripOf(), stripHelp = stripOf(), stripLady = stripOf();
  const fibres = new THREE.InstancedMesh(new THREE.BoxGeometry(0.004, 0.05, 0.004), mt("#f4f2ec"), FIBRES); fibres.castShadow = false; g.add(fibres);
  return { g, live, stripMan, stripHelp, stripLady, fibres };
};

// ======================= MACRO (a burr's hooks in the dog's fur) =======================
export const buildMacro = () => {
  const g = new THREE.Group(), live: ((F: number) => void)[] = [];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), mt("#f4e8da")); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const cyc = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 30, 64, 1, true), new THREE.MeshStandardMaterial({ color: "#a8d0a0", side: THREE.BackSide, roughness: 1 })); cyc.position.set(0, 14, 0); cyc.userData.noInk = true; g.add(cyc);
  const n = HL.nx * HL.nz, W = (HL.nx - 1) * HL.pitch + 0.5, Dd = (HL.nz - 1) * HL.pitch + 0.5;
  const fur = mesh(new THREE.BoxGeometry(W + 0.3, 0.16, Dd + 0.3), mt("#fbf4ea"), [0, 0.08, -0.2]); g.add(fur);
  const loops = new THREE.InstancedMesh(new THREE.TorusGeometry(0.1, 0.026, 10, 20), mt("#fbf4ea", 0.2), n); g.add(loops);
  for (let i = 0; i < n; i++) loops.setColorAt(i, new THREE.Color(i % 5 === 2 ? "#8a4a2a" : "#f4ead8")); loops.instanceColor!.needsUpdate = true;
  const burrTop = new THREE.Group(); g.add(burrTop); burrTop.add(mesh(new THREE.BoxGeometry(W + 0.1, 0.18, Dd + 0.1), mt("#6f7a32", 0.2), [0, 0, 0]));
  const hookGeo = (() => { const s = new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8); s.translate(0, -0.21, 0); const h = new THREE.TorusGeometry(0.08, 0.022, 8, 16, Math.PI * 1.25); h.rotateZ(Math.PI); h.translate(0.08, -0.42, 0);
    const pos = [...(s.toNonIndexed().attributes.position.array as Float32Array), ...(h.toNonIndexed().attributes.position.array as Float32Array)], geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo; })();
  const hooks = new THREE.InstancedMesh(hookGeo, mt("#8a7a2e", 0.3), n); burrTop.add(hooks);
  const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { const ix = i % HL.nx, iz = Math.floor(i / HL.nx); d.position.set((ix - (HL.nx - 1) / 2) * HL.pitch, -0.09, (iz - (HL.nz - 1) / 2) * HL.pitch); d.rotation.set(0, 0, 0); d.updateMatrix(); hooks.setMatrixAt(i, d.matrix); }
  hooks.instanceMatrix.needsUpdate = true;
  return { g, live, loops, burrTop, hooks, n };
};

// ======================= CAPSULE (Apollo cabin) =======================
export const GEAR = 5;
export const buildCapsule = () => {
  const g = new THREE.Group(), A = new Builder(), live: ((F: number) => void)[] = [];
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(CAP_R, CAP_R * 1.1, 4.2, 40, 1, true), new THREE.MeshStandardMaterial({ color: "#d8dce2", side: THREE.BackSide, roughness: 0.8 })); shell.position.set(0, 1.6, -0.6); shell.userData.noInk = true; g.add(shell);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(CAP_R * 1.1, 40), mt("#9aa3ab")); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -0.5, -0.6); g.add(fl);
  const cl = new THREE.Mesh(new THREE.CircleGeometry(CAP_R, 40), mt("#c9ced4")); cl.rotation.x = Math.PI / 2; cl.position.set(0, 3.7, -0.6); g.add(cl);
  // the back wall: a control panel with lit switches and round dials, a round window with the Moon outside
  A.box(2.6, 1.0, 0.1, mt("#5d646b", 0.5), 0, 2.2, -2.45, 0.02);
  const R = rnd(5); for (let i = 0; i < 36; i++) A.box(0.06, 0.04, 0.04, mt(["#e0533d", "#f2b630", "#4fb06a", "#f4f2ec"][Math.floor(R() * 4)], 0, 0.8), -1.1 + (i % 12) * 0.2, 1.95 + Math.floor(i / 12) * 0.2, -2.39, 0.005);
  for (let i = 0; i < 4; i++) { A.cyl(0.1, 0.03, mt("#1e1e22"), -0.75 + i * 0.5, 2.55, -2.39, [Math.PI / 2, 0, 0], 20); A.cyl(0.08, 0.035, mt("#f4f2ec", 0, 0.4), -0.75 + i * 0.5, 2.55, -2.385, [Math.PI / 2, 0, 0], 20); }
  A.cyl(0.32, 0.12, mt("#3a3a40", 0.6), 1.35, 1.2, -2.3, [Math.PI / 2, 0, 0], 24);
  // the gear wall: black hook-and-loop patches with things stuck on them (lower left)
  A.box(1.25, 0.75, 0.04, mt("#9aa3ab", 0.4), -0.64, 1.3, -2.43, 0.01);
  for (let i = 0; i < GEAR; i++) A.box(0.24, 0.15, 0.015, mt("#1a1a1a"), -1.0 + (i % 3) * 0.36, 1.15 + Math.floor(i / 3) * 0.32, -2.4, 0.003);
  g.add(A.done());
  const win = mesh(new THREE.CircleGeometry(0.26, 24), mt("#0e1630", 0, 0.3), [1.35, 1.2, -2.23]); g.add(win);
  const moon = mesh(new THREE.SphereGeometry(0.11, 20, 14), mt("#e8e4d8", 0, 0.6), [1.38, 1.24, -2.25]); g.add(moon);
  // gear: camera, clipboard, food pack, pen, torch; item 4 (the clipboard) is held by the astronaut and stuck on "holding"
  const items: THREE.Object3D[] = [];
  const mk = (m: THREE.Object3D) => { g.add(m); items.push(m); };
  mk(mesh(new THREE.BoxGeometry(0.2, 0.14, 0.1), mt("#2c2c30", 0.6))); mk(mesh(new THREE.BoxGeometry(0.16, 0.22, 0.04), mt("#f2b630"))); mk(mesh(new THREE.BoxGeometry(0.14, 0.18, 0.03), mt("#4fb06a")));
  mk(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), mt("#3d7ee0"), [0, 0, 0], [0, 0, Math.PI / 2])); mk(mesh(new THREE.BoxGeometry(0.22, 0.28, 0.02), mt("#c99a5e")));
  const floaters = new THREE.Group(); g.add(floaters); for (let i = 0; i < 4; i++) floaters.add(mesh(new THREE.BoxGeometry(0.06, 0.012, 0.12), mt(["#f4f2ec", "#e0533d", "#f2b630", "#3d7ee0"][i]), [-0.9 + i * 0.6, 2.9 - (i % 2) * 0.4, -1.2 + (i % 3) * 0.3]));
  return { g, live, items, floaters, moon };
};
export const inkSet = (g: THREE.Object3D) => inkOutline(g, { width: 0.008, min: 1.0, max: 2.2 });
