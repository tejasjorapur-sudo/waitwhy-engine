// Popsicle short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "porch" | "kitchen" | "ball" | "beach" | "office" | "moon";
export const PLACE_AT: Record<Place, [number, number]> = { porch: [0, 0], kitchen: [200, 0], ball: [400, 0], beach: [600, 0], office: [800, 0], moon: [1000, 0] };
export type V = [number, number, number];

// ---------- PORCH (1905, a cold night) ----------
export const RAIL = { at: [0, -2.0] as [number, number], w: 1.5, d: 0.16, top: 0.9 };
export const KID_P: [number, number] = [0.05, -2.75];
export const CUP_P: V = [0.3, 0.9, -2.0];
// ---------- KITCHEN ----------
export const TABLE = { at: [0, -2.0] as [number, number], w: 1.3, d: 0.75, top: 0.78 };
export const KID_K: [number, number] = [0.05, -2.75];
export const CUP_K: V = [0.2, 0.78, -2.2];
export const FRANK_K: [number, number] = [0.05, -2.8];
export const KIDS: [number, number][] = [[-0.78, -2.62], [0.82, -2.62]];
// ---------- BALL (the firemen's ball, 1922) ----------
export const FRANK_B: [number, number] = [0.0, -2.4];
export const FIRE: [number, number][] = [[-0.75, -2.05], [0.75, -2.1]];
// ---------- BEACH (the amusement park stall) ----------
export const STALL = { at: [0, -2.15] as [number, number], w: 1.4, d: 0.5, top: 0.95 };
export const FRANK_S: [number, number] = [0.0, -2.75];
export const QUEUE: [number, number][] = [[0.95, -1.55], [1.35, -1.05]];
// ---------- OFFICE ----------
export const DESK = { at: [0, -2.0] as [number, number], w: 1.6, d: 0.75, top: 0.78 };
export const FRANK_O: [number, number] = [0.05, -2.75];
export const BUYER: [number, number] = [0.72, -2.78];
// ---------- MOON (the exaggeration) ----------
export const KID_M: [number, number] = [-0.35, -1.6];

// ---------- the beats (all from the word clock) ----------
export const B = {
  left: atW(0, "left"), soda0: atW(0, "soda"), night0: atW(0, "night"), froze: atW(0, "froze"), solid: atW(0, "solid"), stick0: atW(0, "stick"), inside: atW(0, "inside"),
  popsicle1: atW(1, "popsicle"), invented: atW(1, "invented"),
  y1905: at(2, 1), frank2: atW(2, "frank"), eleven: atW(2, "eleven"), stirring: atW(2, "stirring"), powder: atW(2, "powder"), water: atW(2, "water"), wooden: atW(2, "wooden"),
  forgets: atW(3, "forgets"), cup: atW(3, "cup"), porch: atW(3, "porch"),
  night4: atW(4, "night"), freezing: atW(4, "freezing"), cold: atW(4, "cold"),
  but: at(5, 0), weird: atW(5, "weird"),
  waits: atW(6, "waits"), seventeen: atW(6, "seventeen"), years: atW(6, "years"), sell6: atW(6, "sell"),
  y1922: at(7, 1), brings: atW(7, "brings"), ball: atW(7, "ball"), sensation: atW(7, "sensation"),
  next: atW(8, "next"), amusement: atW(8, "amusement"), sea: atW(8, "sea"), crowds: atW(8, "crowds"),
  y1924: at(9, 1), patents: atW(9, "patents"), epsicle: atW(9, "epsicle"),
  kids: atW(10, "kids"), call: atW(10, "call"),
  pops: atW(11, "pop's"), sicle: atW(11, "sicle"),
  name: atW(12, "name"), sticks: atW(12, "sticks"), popsicle12: atW(12, "popsicle"),
  year13: atW(13, "year"), sells: atW(13, "sells"), rights: atW(13, "rights"),
  today: atW(14, "today"), eaten: atW(14, "eaten"), build: atW(14, "build"), ladder: atW(14, "ladder"), moon: atW(14, "moon"),
  genius: atW(15, "genius"), forgetful: atW(15, "forgetful"),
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
  { f: -110, pos: [0.25, 1.42, -0.7], target: [0.05, 1.3, -2.6], fov: 58 },
  { f: 0, pos: [0.22, 1.42, -0.85], target: [0.05, 1.3, -2.6], fov: 58 },
  { f: 80, pos: [0.2, 1.42, -0.97], target: [0.05, 1.3, -2.6], fov: 56 },
], [0.0, 0, -0.0012]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
const slow: V = [0.0006, 0, -0.0005];
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "porch", cam: hookCam },
  // insert: the frozen soda on its stick, in his hand
  { name: "insert", f0: 72, place: "porch", cam: keyed([{ f: 0, pos: [-0.72, 1.45, -1.55], target: [-0.12, 1.32, -2.6], fov: 50 }, { f: 40, pos: [-0.68, 1.45, -1.62], target: [-0.12, 1.32, -2.6], fov: 48 }]) },
  { name: "title", f0: L(1), place: "kitchen", cam: keyed([{ f: 0, pos: [0.9, 1.6, 0.3], target: [-0.05, 1.1, -2.4], fov: 66 }, { f: 60, pos: [0.82, 1.58, 0.1], target: [-0.05, 1.1, -2.4], fov: 62 }]) },
  { name: "stir", f0: L(2), place: "kitchen", cam: keyed([{ f: 0, pos: [-0.7, 1.5, -0.7], target: [0.0, 1.15, -2.5], fov: 62 }, { f: B.stirring - L(2), pos: [-0.62, 1.45, -0.95], target: [0.05, 1.08, -2.4], fov: 58 }, { f: 180, pos: [-0.6, 1.45, -1.0], target: [0.05, 1.08, -2.4], fov: 57 }], slow) },
  { name: "porch", f0: L(3), place: "porch", cam: keyed([{ f: 0, pos: [0.6, 1.5, 0.2], target: [0.0, 1.15, -2.4], fov: 64 }, { f: B.night4 - L(3), pos: [0.55, 1.3, -0.6], target: [0.25, 0.98, -2.0], fov: 52 }, { f: 110, pos: [0.52, 1.22, -0.8], target: [0.28, 0.98, -2.0], fov: 46 }]) },
  // the second hook: a whip into the kitchen; grown-up Frank and a calendar that flips 1905 → 1922
  { name: "years", f0: L(5), place: "kitchen", cam: keyed([{ f: 0, pos: [1.3, 1.5, -0.4], target: [2.4, 1.4, -2.2], fov: 62, roll: -8 }, { f: 6, pos: [0.6, 1.55, -0.55], target: [-0.05, 1.5, -2.8], fov: 60 }, { f: 100, pos: [0.56, 1.55, -0.7], target: [-0.05, 1.5, -2.8], fov: 58 }], slow) },
  { name: "ball", f0: L(7), place: "ball", cam: keyed([{ f: 0, pos: [0.1, 1.65, 0.9], target: [0.0, 1.25, -2.3], fov: 74 }, { f: B.sensation - L(7), pos: [0.08, 1.58, 0.55], target: [0.0, 1.25, -2.3], fov: 72 }, { f: 140, pos: [0.08, 1.58, 0.48], target: [0.0, 1.25, -2.3], fov: 71 }]) },
  { name: "beach", f0: L(8), place: "beach", cam: keyed([{ f: 0, pos: [-0.9, 1.5, 0.6], target: [0.35, 1.2, -2.2], fov: 70 }, { f: 90, pos: [-0.8, 1.48, 0.35], target: [0.35, 1.2, -2.2], fov: 66 }]) },
  { name: "patent", f0: L(9), place: "office", cam: keyed([{ f: 0, pos: [0.25, 1.5, -0.2], target: [0.05, 1.3, -2.6], fov: 60 }, { f: 75, pos: [0.22, 1.48, -0.5], target: [0.05, 1.3, -2.6], fov: 56 }]) },
  { name: "kids", f0: L(10), place: "kitchen", cam: keyed([{ f: 0, pos: [0.0, 1.5, 0.5], target: [0.05, 1.2, -2.5], fov: 72 }, { f: B.pops - L(10), pos: [0.05, 1.45, 0.25], target: [0.05, 1.2, -2.5], fov: 70 }, { f: 155, pos: [0.05, 1.45, 0.15], target: [0.05, 1.2, -2.5], fov: 68 }], slow) },
  { name: "sells", f0: L(13), place: "office", cam: keyed([{ f: 0, pos: [0.55, 1.5, 0.0], target: [0.38, 1.2, -2.7], fov: 60 }, { f: 55, pos: [0.53, 1.48, -0.2], target: [0.38, 1.2, -2.7], fov: 57 }]) },
  { name: "moon", f0: L(14), place: "moon", cam: keyed([{ f: 0, pos: [-0.9, 0.9, 0.8], target: [0.2, 2.6, -4.0], fov: 70 }, { f: 100, pos: [-0.85, 0.85, 0.7], target: [0.5, 4.8, -6.0], fov: 72 }]) },
  { name: "loop", f0: L(15), place: "porch", cam: (u) => hookCam(u - (FRAMES - L(15))) },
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
export const hookU = (name: string, F: number) => name === "loop" ? F - FRAMES : F;
/** ice in the porch cup (0 liquid .. 1 frozen) */
export const iceK = (F: number) => sm((F - B.night4 + 4) / 30);
/** the calendar year in the "years" shot */
export const yearAt = (F: number) => 1905 + Math.round(17 * sm((F - B.seventeen + 2) / 36));
/** firemen grab pops from the tray */
export const grabK = (i: number, F: number) => sm((F - B.ball - i * 10) / 10);
/** the patent paper */
export const paperK = (F: number) => sm((F - B.patents + 4) / 8);
/** the kids raise their pops and shout */
export const shoutK = (F: number) => sm((F - B.pops + 8) / 8);
/** the handshake */
export const shakeK = (F: number) => sm((F - B.sells + 6) / 10);
/** where the two hands meet (m, office-local) */
export const SHAKE: V = [0.4, 1.0, -2.55];
/** the stick ladder grows to the moon */
export const ladderK = (F: number) => sm((F - B.today) / 80);
export const HEADLINE = { text: "FROZEN BY ACCIDENT", key: "FROZEN", f1: 72 };
