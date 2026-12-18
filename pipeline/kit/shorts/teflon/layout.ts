// Teflon short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
// The scene reads it to place things; checks.ts reads the SAME numbers to measure the video without rendering it.
// Units: metres, each place built at its own world offset (200 m apart) so a change of place is always a cut.
// Characters work in D (head width): 1 D = D_SCALE m. Every beat is looked up from the word clock (words.ts).
import { WORDS } from "./words";

export const FPS = 30, WIDTH = 1080, HEIGHT = 1920;
/** the video cuts dead 8 f (0.27 s) after the last word ends (references/script.md: 0.10-0.45 s) */
export const FRAMES = WORDS[WORDS.length - 1].f1 + 8;
export const D_SCALE = 0.5;
export const m2D = (m: number) => m / D_SCALE;

// ---------- the word clock ----------
export const at = (line: number, i = 0) => { const w = WORDS.filter((x) => x.line === line)[i]; if (!w) throw new Error(`no word ${i} in line ${line}`); return w.f0; };
export const atW = (line: number, word: string) => { const w = WORDS.find((x) => x.line === line && x.t.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(word)); if (!w) throw new Error(`no "${word}" in line ${line}`); return w.f0; };
/** a shot starts 1 f before the first word of its script line */
export const L = (line: number) => Math.max(0, at(line, 0) - 1);

// ---------- places (world offsets, m) ----------
export type Place = "lab" | "kitchen" | "plant" | "river" | "shop";
export const PLACE_AT: Record<Place, [number, number]> = { lab: [0, 0], kitchen: [200, 0], plant: [400, 0], river: [600, 0], shop: [800, 0] };
export type V = [number, number, number];

// ---------- LAB (DuPont, 1938) ----------
export const BENCH = { at: [0, -2.0] as [number, number], w: 2.0, d: 0.7, top: 0.9 };
export const ROY: [number, number] = [0.2, -2.65];
export const REBOK: [number, number] = [-0.75, -2.6];
export const TANK: V = [0.55, 0.9, -2.1];          // standing on the bench (bottom centre)
export const TANK_H = 0.5, TANK_R = 0.085;
export const RIG: V = [-0.3, 0.9, -2.15];          // the test rig the gas goes into
export const PILE: V = [0.1, 0.9, -1.85];          // where the white powder lands
// ---------- KITCHEN (the engineer's home, France) ----------
export const STOVE = { at: [0, -2.0] as [number, number], w: 1.6, d: 0.65, top: 0.9 };
export const PAN: V = [0.05, 0.93, -1.9];
export const MARC: [number, number] = [-0.5, -2.6];
export const COLETTE: [number, number] = [0.55, -2.6];
// ---------- PLANT (the Manhattan Project) ----------
export const PIPE = { y: 1.15, z: -2.95, r: 0.16, flangeX: 0.35 };
export const WORKER: [number, number] = [0.8, -2.45];
// ---------- RIVER ----------
export const DOCK = { x0: -1.0, x1: 1.0, z0: -2.0, z1: 1.5, y: 0.35 };
export const MARC_R: [number, number] = [0.0, -1.3];
// ---------- SHOP ----------
export const COUNTER = { at: [0.1, -1.9] as [number, number], w: 2.0, d: 0.6, top: 0.95 };
export const CLERK: [number, number] = [0.15, -2.55];
export const BUYERS: [number, number][] = [[-0.4, -1.15], [0.6, -1.1]];

// ---------- the beats (all from the word clock) ----------
export const B = {
  opened: atW(0, "opened"), tank0: atW(0, "tank"), empty0: atW(0, "empty"), found: atW(0, "found"), frying0: atW(0, "frying"),
  teflon: atW(1, "teflon"), invented: atW(1, "invented"),
  y1938: at(2, 1), roy: atW(2, "roy"), tests: atW(2, "tests"), gas2: atW(2, "gas"), dupont: atW(2, "dupont"),
  wont: atW(3, "won't"), release: atW(3, "release"), gas3: at(3, 5), but3: at(3, 6), heavy: atW(3, "heavy"), empty3: atW(3, "empty"),
  open: atW(4, "open"), inside: atW(4, "inside"), slippery: atW(4, "slippery"), powder: atW(4, "powder"),
  but: at(5, 0), weird: atW(5, "weird"),
  nothing: atW(6, "nothing"), water: atW(6, "water"), glue: atW(6, "glue"), acid: atW(6, "acid"),
  tough: atW(7, "tough"), manhattan: atW(7, "manhattan"), seal: atW(7, "seal"), pipes: atW(7, "pipes"), bomb: atW(7, "bomb"),
  french: atW(8, "french"), coats: atW(8, "coats"), fishing: atW(8, "fishing"), tangle: atW(8, "tangle"),
  wife: atW(9, "wife"), idea: atW(9, "idea"),
  put: at(10, 0), pans: at(10, 5),
  does: atW(11, "does"), eggs: atW(11, "eggs"), slide: atW(11, "slide"), off: atW(11, "off"),
  tefal: atW(12, "tefal"), plus: atW(12, "plus"), aluminum: atW(12, "aluminum"),
  now: atW(13, "now"), kitchen: atW(13, "kitchen"), earth: atW(13, "earth"),
  stuck: atW(14, "stuck"), tank14: atW(14, "tank"),
  lucky: atW(15, "lucky"), accident: atW(15, "accident"), genius: atW(15, "genius"),
};
export const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// ---------- the camera ----------
export type Shot = { pos: V; target: V; fov: number; roll: number };
type Key = { f: number; pos: V; target: V; fov?: number; roll?: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const keyed = (keys: Key[], drift: V = [0.0025, 0, -0.002]) => (u: number): Shot => {
  let i = 0; while (i < keys.length - 2 && u >= keys[i + 1].f) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], t = b.f === a.f ? 0 : sm((u - a.f) / (b.f - a.f));
  const pos = lerpV(a.pos, b.pos, t), target = lerpV(a.target, b.target, t);
  return { pos: [pos[0] + drift[0] * u, pos[1] + drift[1] * u, pos[2] + drift[2] * u], target, fov: lerp(a.fov ?? 80, b.fov ?? 80, t), roll: lerp(a.roll ?? 0, b.roll ?? 0, t) };
};
/** the hook camera, also used by the loop shot: defined from u = −110 so the loop tail flows into frame 0 */
const hookCam = keyed([
  { f: -110, pos: [-0.2, 1.5, -0.45], target: [0.15, 1.15, -2.4], fov: 62 },
  { f: 0, pos: [-0.15, 1.5, -0.6], target: [0.15, 1.15, -2.4], fov: 62 },
  { f: 80, pos: [-0.12, 1.5, -0.72], target: [0.15, 1.15, -2.4], fov: 60 },
], [0.0, 0, -0.0012]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "lab", cam: hookCam },
  // insert: a hand tilts the pan, the egg slides
  { name: "pan", f0: 72, place: "kitchen", cam: keyed([{ f: 0, pos: [0.15, 1.7, -1.35], target: [0.0, 0.93, -1.95], fov: 50 }, { f: 50, pos: [0.13, 1.66, -1.45], target: [0.0, 0.93, -1.95], fov: 46 }]) },
  { name: "title", f0: L(1), place: "lab", cam: keyed([{ f: 0, pos: [0.75, 1.5, -0.35], target: [-0.35, 1.25, -2.5], fov: 68 }, { f: 85, pos: [0.7, 1.48, -0.5], target: [-0.35, 1.25, -2.5], fov: 66 }]) },
  { name: "roy", f0: B.roy - 1, place: "lab", cam: keyed([{ f: 0, pos: [0.05, 1.6, -0.35], target: [0.3, 1.2, -2.5], fov: 58 }, { f: 90, pos: [0.08, 1.58, -0.5], target: [0.3, 1.2, -2.5], fov: 54 }]) },
  { name: "tank", f0: L(3), place: "lab", cam: keyed([{ f: 0, pos: [-0.75, 1.4, -1.15], target: [0.3, 1.18, -2.5], fov: 60 }, { f: B.heavy - L(3), pos: [-0.65, 1.45, -1.05], target: [0.3, 1.25, -2.5], fov: 62 }, { f: 110, pos: [-0.62, 1.45, -1.12], target: [0.3, 1.25, -2.5], fov: 60 }]) },
  { name: "open", f0: L(4), place: "lab", cam: keyed([{ f: 0, pos: [-0.3, 1.6, 0.3], target: [-0.1, 1.1, -2.4], fov: 66 }, { f: B.inside - L(4), pos: [-0.1, 1.55, -0.5], target: [0.1, 1.05, -2.2], fov: 60 }, { f: 85, pos: [-0.05, 1.55, -0.6], target: [0.1, 1.05, -2.2], fov: 58 }]) },
  // the second hook: whip onto the powder pile on "But that's not the weird part"
  { name: "whip", f0: L(5), place: "lab", cam: keyed([{ f: 0, pos: [-1.0, 1.5, -0.6], target: [-2.4, 1.4, -1.8], fov: 62, roll: 8 }, { f: 9, pos: [0.35, 1.6, -0.6], target: [0.15, 1.15, -2.3], fov: 60 }, { f: B.water - L(5), pos: [0.3, 1.55, -0.75], target: [0.15, 1.12, -2.3], fov: 58 }, { f: 160, pos: [0.3, 1.55, -0.85], target: [0.15, 1.12, -2.3], fov: 56 }]) },
  { name: "plant", f0: L(7), place: "plant", cam: keyed([{ f: 0, pos: [-0.9, 1.5, 0.0], target: [0.5, 1.25, -2.8], fov: 66 }, { f: B.seal - L(7), pos: [-0.6, 1.42, -0.7], target: [0.45, 1.2, -2.8], fov: 60 }, { f: 130, pos: [-0.55, 1.42, -0.85], target: [0.45, 1.2, -2.8], fov: 58 }]) },
  { name: "river", f0: L(8), place: "river", cam: keyed([{ f: 0, pos: [-1.2, 1.25, 0.9], target: [0.3, 1.35, -2.5], fov: 66 }, { f: B.tangle - L(8), pos: [-1.05, 1.3, 0.65], target: [0.3, 1.45, -2.5], fov: 64 }, { f: 120, pos: [-1.0, 1.3, 0.6], target: [0.3, 1.45, -2.5], fov: 64 }]) },
  { name: "home", f0: L(9), place: "kitchen", cam: keyed([{ f: 0, pos: [0.0, 1.3, 0.0], target: [0.02, 1.2, -2.4], fov: 64 }, { f: B.put - L(9), pos: [0.05, 1.3, -0.15], target: [0.05, 1.2, -2.5], fov: 70 }, { f: B.does - L(9), pos: [-0.02, 1.4, -0.45], target: [0.02, 1.08, -2.3], fov: 70 }, { f: 170, pos: [-0.02, 1.4, -0.55], target: [0.02, 1.08, -2.3], fov: 68 }]) },
  { name: "shop", f0: L(12), place: "shop", cam: keyed([{ f: 0, pos: [0.6, 1.5, 1.2], target: [0.0, 1.3, -2.8], fov: 70 }, { f: B.now - L(12), pos: [0.15, 1.4, 0.75], target: [0.05, 1.1, -2.0], fov: 66 }, { f: 140, pos: [0.13, 1.4, 0.65], target: [0.05, 1.1, -2.0], fov: 64 }]) },
  { name: "tank2", f0: L(14), place: "lab", cam: keyed([{ f: 0, pos: [-0.9, 1.45, -1.0], target: [0.3, 1.2, -2.4], fov: 60 }, { f: 55, pos: [-0.86, 1.45, -1.08], target: [0.3, 1.2, -2.4], fov: 58 }]) },
  { name: "loop", f0: L(15), place: "lab", cam: (u) => hookCam(u - (FRAMES - L(15))) },
];
export const CUTS = SHOTS.slice(1).map((s) => s.f0);
export const shotAt = (F: number) => { let i = 0; while (i < SHOTS.length - 1 && F >= SHOTS[i + 1].f0) i++; return SHOTS[i]; };
export const PUSHES: number[] = (() => { const out: number[] = []; let last = -99;
  for (const w of WORDS) { const n = w.t.replace(/[^A-Za-z]/g, "").length; if (n < 6) continue; const f = w.f0;
    if (f - last < 40 || CUTS.some((c) => Math.abs(c - f) < 10 || (c > f && c - f < 20)) || f > FRAMES - 25 || f < 40) continue; out.push(f); last = f; }
  return out; })();
const pushK = (F: number) => { let k = 0; for (const p of PUSHES) { const u = F - p; if (u < 0 || u > 18) continue; k = Math.max(k, u < 4 ? sm(u / 4) : u < 12 ? 1 : 1 - sm((u - 12) / 6)); } return k; };
export const postCam = (F: number): Shot => {
  const s = shotAt(F), o = PLACE_AT[s.place], c = s.cam(F - s.f0), k = pushK(F) * 0.13;
  const pos: V = [c.pos[0] + (c.target[0] - c.pos[0]) * k, c.pos[1] + (c.target[1] - c.pos[1]) * k, c.pos[2] + (c.target[2] - c.pos[2]) * k];
  return { pos: [pos[0] + o[0], pos[1], pos[2] + o[1]], target: [c.target[0] + o[0], c.target[1], c.target[2] + o[1]], fov: c.fov, roll: c.roll };
};

// ---------- props as pure functions ----------
/** where the tank is: "bench" standing, or "hands" held between his hands; tilt = how far it is tipped (rad) */
export const tankState = (name: string, F: number): { held: boolean; tilt: number; open: boolean } =>
  name === "hook" || name === "loop" ? { held: true, tilt: 2.1, open: true }
  : name === "tank" ? { held: F >= B.heavy - 4, tilt: 0, open: false }
  : name === "open" ? { held: F >= B.inside - 10, tilt: 2.1 * sm((F - B.inside + 8) / 10), open: F >= B.open + 4 }
  : name === "whip" || name === "tank2" ? { held: false, tilt: 0, open: true } : { held: false, tilt: 0, open: false };
/** powder pouring from the tank mouth (0..1) and the pile size (0..1) */
export const pourK = (name: string, F: number) => name === "hook" || name === "loop" ? 1 : name === "open" ? sm((F - B.inside) / 6) : 0;
export const pileK = (name: string, F: number) => name === "hook" || name === "loop" ? 0.55 + 0.35 * sm(((name === "loop" ? F - FRAMES : F) + 110) / 200) : name === "open" ? sm((F - B.inside - 4) / 30) * 0.8 : name === "whip" ? 1 : name === "tank2" ? 1 : 0;
/** the egg's slide across the pan (−1 .. 1) */
export const eggX = (name: string, F: number) => name === "pan" ? -0.6 + 1.2 * sm((F - 80) / 30) : name === "home" ? -0.6 + 1.2 * sm((F - B.slide) / 14) : 0;
/** the white gasket ring slides onto the flange */
export const gasketK = (F: number) => sm((F - B.seal + 6) / 12);
/** fishing: rod swing (0..1) on "coats"/"tangle" */
export const castK = (F: number) => sm((F - B.fishing) / 10) * (1 - sm((F - B.tangle - 10) / 14));
export const HEADLINE = { text: "THE TANK WASN'T EMPTY", key: "EMPTY", f1: 72 };
