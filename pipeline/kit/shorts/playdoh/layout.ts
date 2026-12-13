// Play-Doh short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "home" | "store" | "classroom" | "macro" | "studio";
export const PLACE_AT: Record<Place, [number, number]> = { home: [0, 0], store: [200, 0], classroom: [400, 0], macro: [600, 0], studio: [800, 0] };

// ---------- HOME marks (1930s living room; the sooty wall is the LEFT wall, x = WALL.x) ----------
export const WALL = { x: -3.43, z0: -2.6, z1: 0.2, y0: 0.35, y1: 2.5 };
export const JOE_HOME: [number, number] = [-3.08, -1.2];
export const STOVE = { at: [-1.2, -2.55] as [number, number], r: 0.28, h: 0.85 };
/** cleaning strokes on the wall: [z0, z1, y] in m; stroke k runs over its frame window (from the beats) */
export const STROKE_W = 0.22;
// ---------- STORE marks ----------
export const SHELVES = { z: -2.45, x0: -2.1, x1: 2.1, levels: [0.55, 1.05, 1.55], perLevel: 18 };
export const JOE_STORE: [number, number] = [0.25, -1.25];
export const TOWER = { at: [-0.6, -1.0] as [number, number], r: 0.55 };
// ---------- CLASSROOM marks ----------
export const TABLE = { at: [0.05, -1.5] as [number, number], w: 1.8, d: 0.8, top: 0.45 };
export const KIDS: [number, number][] = [[-0.6, -2.12], [0.08, -2.2], [0.75, -2.12]];
export const TEACH_READ: [number, number] = [-2.15, -1.9];
export const TEACH_NAME: [number, number] = [1.15, -2.3];
export const JOE_CLASS: [number, number] = [1.75, -1.9];
// ---------- MACRO marks ----------
export const GRAINS = { n: 16, r: 0.24 };
export const TINY: [number, number] = [-0.75, 1.3];
// ---------- STUDIO marks ----------
export const DESK = { at: [0, -1.55] as [number, number], w: 1.4, d: 0.6, top: 0.8 };
export const HOST_AT: [number, number] = [0.05, -2.15];

// ---------- the beats (all from the word clock) ----------
export const B = {
  turned: atW(0, "turned"), gooey: atW(0, "gooey"), famous: atW(0, "famous"), world: atW(0, "world"),
  reveal: at(1, 0) - 2, coal: atW(1, "coal"), smoke: atW(1, "smoke"), soot: atW(1, "soot"),
  company: atW(2, "company"), roll: atW(2, "roll"), lift: atW(2, "lift"), off: atW(2, "off"),
  swtch: atW(3, "switch"), washed: atW(3, "washed"), gone: atW(4, "gone"), customers: atW(4, "customers"), under: atW(5, "under"),
  sister: atW(6, "sister"), reads: atW(6, "reads"), kids: atW(6, "kids"), brings: atW(7, "brings"), classroom: atW(7, "classroom"),
  squish: atW(8, "squish"), rollK: atW(8, "roll"), build: atW(8, "build"), city: atW(8, "city"), keep: at(9, 0),
  tells: atW(10, "tells"), schools: atW(10, "schools"), toy: atW(10, "toy"), name: atW(10, "name"), playdoh: at(11, 0),
  how: at(12, 0), flour: atW(13, "flour"), water: atW(13, "water"), salt: atW(13, "salt"),
  stretchy: atW(14, "stretchy"), spoiling: atW(14, "spoiling"), squishy: atW(14, "squishy"), bread: atW(15, "bread"), oven: atW(15, "oven"),
  colors: atW(16, "colors"), tv: atW(16, "tv"), air: atW(16, "air"), sales: at(17, 0), saved: atW(17, "saved"),
  billions: atW(18, "billions"), cans: atW(18, "cans"), around: atW(18, "around"), began: atW(19, "began"),
};
/** the big exaggeration: a dough city grows on the classroom table, towers up to the ceiling */
export const CITY = { start: B.build - 6, full: B.city + 26 };

// ---------- props as pure functions ----------
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** cleaning strokes: each one is [z from, z to, height, frame start, frame end]; the hand follows the live one */
export const STROKES: [number, number, number, number, number][] = (() => {
  const out: [number, number, number, number, number][] = [], ys = [1.45, 1.32, 1.2, 1.08, 1.38];
  const win: [number, number][] = [[-40, 40], [44, 84], [B.reveal - 2, B.reveal + 40], [B.roll - 20, B.roll + 14], [B.lift - 6, B.off + 12]];
  win.forEach(([a, b], k) => out.push([k % 2 ? -1.55 : -0.85, k % 2 ? -0.85 : -1.55, ys[k], a, b]));
  return out; })();
/** the dough's position on the wall at F (z, y) and whether it is pressed to the wall */
export const doughOnWall = (F: number, loopF = F) => { const u = loopF; let best = STROKES[0], k0 = 0;
  for (let k = 0; k < STROKES.length; k++) if (u >= STROKES[k][3]) { best = STROKES[k]; k0 = k; }
  const [z0, z1, y, a, b] = best, t = sm((u - a) / (b - a)), next = STROKES[k0 + 1], gap = next && u > b ? sm((u - b) / Math.max(1, next[3] - b)) : 0;
  const z = z0 + (z1 - z0) * t, zz = next ? z + (next[0] - z) * gap : z, yy = next ? y + (next[2] - y) * gap : y;
  return { z: zz, y: yy, pressed: gap === 0 || gap === 1 }; };
/** soot amount on the wall (1 black, 0 clean): the new wallpaper on "washed" */
export const sootK = (F: number) => (F >= L(19) ? 1 : F >= L(3) ? 1 - sm((F - B.washed + 4) / 14) : 1);
/** stove (0) or radiator (1) */
export const radiatorK = (F: number) => (F >= L(19) ? 0 : F >= B.swtch ? 1 : 0);
/** how grey the dough lump is (picks up soot as it rolls) */
export const doughGrey = (F: number) => { const u = F >= L(19) ? F - FRAMES : F; return Math.min(0.85, 0.25 + Math.max(0, u + 40) / 400); };
/** city growth 0..1 */
export const cityK = (F: number) => sm((F - CITY.start) / (CITY.full - CITY.start));
/** cans: how many have flown off the shelves (sales), and the height of the billions tower (0..1) */
export const soldK = (F: number) => sm((F - B.sales) / (B.saved + 20 - B.sales));
export const towerK = (F: number) => sm((F - B.billions + 6) / 34);

// ---------- the camera ----------
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type V = [number, number, number];
type Key = { f: number; pos: V; target: V; fov?: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const keyed = (keys: Key[], drift: V = [0.0025, 0, -0.002]) => (u: number): Shot => {
  let i = 0; while (i < keys.length - 2 && u >= keys[i + 1].f) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], t = b.f === a.f ? 0 : sm((u - a.f) / (b.f - a.f));
  const pos = lerpV(a.pos, b.pos, t), target = lerpV(a.target, b.target, t);
  return { pos: [pos[0] + drift[0] * u, pos[1] + drift[1] * u, pos[2] + drift[2] * u], target, fov: lerp(a.fov ?? 80, b.fov ?? 80, t), roll: 0 };
};
/** the hook camera, also used by the loop shot: defined from u = −90 so the loop tail flows into frame 0 */
const hookCam = keyed([
  { f: -90, pos: [-1.75, 1.4, 0.35], target: [-3.05, 1.25, -1.3], fov: 70 },
  { f: 40, pos: [-1.7, 1.38, 0.3], target: [-3.05, 1.25, -1.3], fov: 70 },
  { f: B.reveal, pos: [-1.6, 1.38, 0.35], target: [-3.0, 1.2, -1.3], fov: 72 },
  { f: B.reveal + 24, pos: [-0.55, 1.45, 1.0], target: [-2.2, 1.15, -1.85], fov: 76 },
  { f: B.soot, pos: [-0.65, 1.45, 0.85], target: [-2.3, 1.2, -1.75], fov: 74 },
], [0.0008, 0, -0.0006]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "home", cam: hookCam },
  { name: "roll", f0: L(2), place: "home", cam: keyed([{ f: 0, pos: [-2.2, 1.3, -2.75], target: [-3.3, 1.25, -1.0], fov: 66 }, { f: 160, pos: [-2.3, 1.3, -2.6], target: [-3.3, 1.22, -1.0], fov: 64 }]) },
  { name: "modern", f0: L(3), place: "home", cam: keyed([{ f: 0, pos: [-0.2, 1.3, 1.2], target: [-2.3, 0.95, -1.95], fov: 76 }, { f: 130, pos: [-0.3, 1.28, 1.0], target: [-2.3, 0.95, -1.95], fov: 74 }]) },
  { name: "store", f0: L(4), place: "store", cam: keyed([{ f: 0, pos: [0.6, 1.3, 1.5], target: [0.0, 1.05, -2.3], fov: 80 }, { f: 130, pos: [0.45, 1.2, 0.9], target: [0.1, 1.0, -2.3], fov: 76 }]) },
  { name: "reads", f0: L(6), place: "classroom", cam: keyed([{ f: 0, pos: [-1.05, 1.25, -0.25], target: [-2.15, 1.05, -2.2], fov: 70 }, { f: 178, pos: [-1.2, 1.2, -0.55], target: [-2.15, 1.05, -2.2], fov: 68 }]) },
  { name: "kids", f0: L(7), place: "classroom", cam: keyed([{ f: 0, pos: [0.3, 1.15, 0.15], target: [0.05, 0.75, -1.9], fov: 70 }, { f: CITY.full - L(7), pos: [0.15, 1.25, 1.7], target: [0.05, 1.45, -1.8], fov: 86 }, { f: 200, pos: [0.12, 1.25, 1.8], target: [0.05, 1.45, -1.8], fov: 86 }]) },
  { name: "keep", f0: L(9), place: "classroom", cam: keyed([{ f: 0, pos: [-0.5, 0.92, -1.0], target: [0.06, 0.8, -2.2], fov: 50 }, { f: 40, pos: [-0.45, 0.92, -1.08], target: [0.06, 0.8, -2.2], fov: 48 }]) },
  { name: "name", f0: L(10), place: "classroom", cam: keyed([{ f: 0, pos: [1.55, 1.25, 0.55], target: [1.3, 1.0, -2.0], fov: 74 }, { f: B.playdoh - L(10), pos: [1.45, 1.2, 0.15], target: [1.25, 1.05, -2.0], fov: 70 }, { f: 200, pos: [1.42, 1.2, 0.1], target: [1.25, 1.05, -2.0], fov: 70 }]) },
  { name: "macro", f0: L(12), place: "macro", cam: keyed([{ f: 0, pos: [-0.55, 0.95, 4.4], target: [-0.6, 0.6, 0.6], fov: 58 }, { f: B.stretchy - L(12), pos: [-0.7, 0.85, 4.1], target: [-0.65, 0.5, 0.6], fov: 58 }, { f: B.bread - L(12), pos: [-0.6, 0.95, 4.3], target: [-0.6, 0.6, 0.6], fov: 58 }, { f: 400, pos: [-0.55, 0.95, 4.4], target: [-0.6, 0.6, 0.6], fov: 58 }]) },
  { name: "tv", f0: L(16), place: "studio", cam: keyed([{ f: 0, pos: [0.5, 1.3, 0.35], target: [0.0, 1.1, -1.9], fov: 68 }, { f: 120, pos: [0.35, 1.25, 0.0], target: [0.0, 1.1, -1.9], fov: 66 }]) },
  { name: "sales", f0: L(17), place: "store", cam: keyed([{ f: 0, pos: [1.5, 1.3, 1.3], target: [-0.3, 1.1, -2.2], fov: 82 }, { f: B.billions - L(17), pos: [1.3, 1.4, 1.5], target: [-0.5, 1.3, -2.0], fov: 86 }, { f: 200, pos: [1.2, 1.55, 1.9], target: [-0.6, 1.5, -1.8], fov: 88 }]) },
  { name: "loop", f0: L(19), place: "home", cam: (u) => hookCam(u - (FRAMES - L(19))) },
];
export const CUTS = SHOTS.slice(1).map((s) => s.f0);
export const shotAt = (F: number) => { let i = 0; while (i < SHOTS.length - 1 && F >= SHOTS[i + 1].f0) i++; return SHOTS[i]; };
/** stressed words get a push (in 4 f, hold 8 f, out 6 f, 13 % toward the target): long words at least 40 f apart, never near a cut */
export const PUSHES: number[] = (() => { const out: number[] = []; let last = -99;
  for (const w of WORDS) { const n = w.t.replace(/[^A-Za-z]/g, "").length; if (n < 6) continue; const f = w.f0;
    if (f - last < 40 || CUTS.some((c) => Math.abs(c - f) < 10 || (c > f && c - f < 20)) || f > FRAMES - 25) continue; out.push(f); last = f; }
  return out; })();
const pushK = (F: number) => { let k = 0; for (const p of PUSHES) { const u = F - p; if (u < 0 || u > 18) continue; k = Math.max(k, u < 4 ? sm(u / 4) : u < 12 ? 1 : 1 - sm((u - 12) / 6)); } return k; };
/** the camera at frame F, in WORLD metres (place offset added) */
export const postCam = (F: number): Shot => {
  const s = shotAt(F), o = PLACE_AT[s.place], c = s.cam(F - s.f0), k = pushK(F) * 0.13;
  const pos: V = [c.pos[0] + (c.target[0] - c.pos[0]) * k, c.pos[1] + (c.target[1] - c.pos[1]) * k, c.pos[2] + (c.target[2] - c.pos[2]) * k];
  return { pos: [pos[0] + o[0], pos[1], pos[2] + o[1]], target: [c.target[0] + o[0], c.target[1], c.target[2] + o[1]], fov: c.fov, roll: c.roll };
};
