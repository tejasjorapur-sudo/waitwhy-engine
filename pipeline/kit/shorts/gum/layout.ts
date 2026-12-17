// Bubble gum short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "kitchen" | "office" | "plant" | "store";
export const PLACE_AT: Record<Place, [number, number]> = { kitchen: [0, 0], office: [200, 0], plant: [400, 0], store: [600, 0] };
export type V = [number, number, number];

// ---------- KITCHEN (the company's back room after hours, 1928) ----------
export const TABLE = { at: [0, -2.0] as [number, number], w: 2.0, d: 0.7, top: 0.9 };
export const WALT_K: [number, number] = [0.05, -2.65];          // behind the table, facing the camera
export const POT: V = [-0.32, 0.9, -2.05];                        // the pot of gum
export const RACK: V[] = [[0.42, 0.9, -2.05], [0.53, 0.9, -2.05], [0.64, 0.9, -2.05], [0.75, 0.9, -2.05], [0.86, 0.9, -2.05]];
export const PINK_I = 1;
export const WALT_R: [number, number] = [0.4, -2.62];          // at the dye rack                                         // the one bottle with dye left in it
export const LUMPS: V[] = [[-0.85, 0.9, -1.95], [-0.7, 0.9, -1.85], [-0.55, 0.9, -1.95], [-0.8, 0.9, -1.75], [-0.62, 0.9, -1.72], [-0.45, 0.9, -1.8]];
// ---------- OFFICE (the gum company, Philadelphia) ----------
export const DESK = { at: [0.1, -1.9] as [number, number], w: 1.6, d: 0.7, top: 0.92 };
export const WALT_O: [number, number] = [0.15, -2.55];
export const LEDGER: V = [0.0, 0.92, -1.8];
export const ADDER: V = [0.6, 0.92, -1.8];
export const BOSS_O: [number, number] = [-0.45, -1.15];
export const BOSS_SALES: [number, number] = [0.75, -1.05];
export const SACKS: V[] = [[1.25, 0, -1.6], [1.6, 0, -1.75], [1.4, 0, -1.25], [1.25, 0.32, -1.55], [1.55, 0.3, -1.6], [1.75, 0, -1.3], [1.45, 0.6, -1.55], [1.75, 0.3, -1.35]];
// ---------- PLANT (the company's first try, years earlier) ----------
export const VAT = { at: [0.9, -2.6] as [number, number], r: 0.55, h: 1.0 };
export const MAKER: [number, number] = [-0.1, -2.1];
// ---------- STORE (a candy store) ----------
export const COUNTER = { at: [0.1, -1.9] as [number, number], w: 2.0, d: 0.6, top: 0.95 };
export const CLERK: [number, number] = [0.15, -2.55];
export const JAR: V = [-0.25, 0.95, -1.85];
export const KIDS: [number, number][] = [[-0.45, -1.05], [0.45, -1.0]];
export const KIDS_S: [number, number][] = [[0.35, -1.38], [0.85, -1.3]];
export const WALT_S: [number, number] = [-0.45, -1.3];

// ---------- the beats (all from the word clock) ----------
export const B = {
  made: atW(0, "made"), pink0: atW(0, "pink"), only0: atW(0, "only"), dye: atW(0, "dye"), shelf: atW(0, "shelf"), now: atW(0, "now"), gum0: atW(0, "gum"),
  invented: atW(1, "invented"),
  y1928: at(2, 1), walter: atW(2, "walter"), accountant: atW(2, "accountant"), phila: atW(2, "philadelphia"),
  tried: atW(3, "tried"), stuck: atW(3, "stuck"), everything: atW(3, "everything"),
  but: at(4, 0), weird: atW(4, "weird"),
  chemist: atW(5, "chemist"), guy: atW(5, "guy"), books: atW(5, "books"),
  work: atW(6, "work"), mixes: atW(6, "mixes"), batch1: at(6, 5), batch2: at(6, 7),
  finally: atW(7, "finally"), stretches: atW(7, "stretches"), bubble: atW(7, "bubble"), head: atW(7, "head"),
  food: atW(8, "food"), pink8: at(8, 6), so8: at(8, 7), pink9: at(8, 9),
  wraps: atW(9, "wraps"), hundred: atW(9, "hundred"), takes: atW(9, "takes"), store: atW(9, "store"), penny: atW(9, "penny"),
  sell: atW(10, "sell"), day: atW(10, "day"),
  first: atW(11, "first"), dubble: atW(11, "dubble"), sells: atW(11, "sells"), million: atW(11, "million"), dollars: atW(11, "dollars"),
  walter12: atW(12, "walter"), never: atW(12, "never"), cent: atW(12, "cent"), royalties: atW(12, "royalties"),
  happy: atW(13, "happy"), accident: atW(13, "accident"), genius: atW(13, "genius"),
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
  { f: -110, pos: [0.3, 1.62, -0.55], target: [0.08, 1.25, -2.5], fov: 62 },
  { f: 0, pos: [0.27, 1.62, -0.7], target: [0.08, 1.25, -2.5], fov: 62 },
  { f: 80, pos: [0.25, 1.62, -0.82], target: [0.08, 1.25, -2.5], fov: 60 },
], [0.0, 0, -0.0012]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
const S = (n: number) => n - 1;
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "kitchen", cam: hookCam },
  // insert: the dye rack, his hand takes the one bottle that still has dye in it
  { name: "shelf", f0: 72, place: "kitchen", cam: keyed([{ f: 0, pos: [1.35, 1.1, -1.45], target: [0.6, 1.02, -2.1], fov: 50 }, { f: 30, pos: [1.28, 1.09, -1.52], target: [0.6, 1.02, -2.1], fov: 46 }]) },
  { name: "now", f0: S(B.now), place: "store", cam: keyed([{ f: 0, pos: [0.0, 1.15, 0.6], target: [0.0, 1.0, -1.6], fov: 66 }, { f: 70, pos: [0.0, 1.15, 0.38], target: [0.0, 1.0, -1.6], fov: 62 }]) },
  { name: "office", f0: L(1), place: "office", cam: keyed([{ f: 0, pos: [-0.6, 1.45, 0.05], target: [0.15, 1.15, -2.4], fov: 62 }, { f: B.walter - L(1), pos: [-0.45, 1.42, -0.2], target: [0.15, 1.18, -2.45], fov: 60 }, { f: B.accountant - L(1), pos: [-0.3, 1.4, -0.45], target: [0.15, 1.2, -2.5], fov: 58 }, { f: 240, pos: [-0.25, 1.4, -0.55], target: [0.15, 1.2, -2.5], fov: 56 }]) },
  { name: "plant", f0: L(3), place: "plant", cam: keyed([{ f: 0, pos: [-0.3, 1.35, 0.4], target: [0.2, 1.1, -2.4], fov: 70 }, { f: B.stuck - L(3), pos: [-0.2, 1.35, -0.2], target: [0.0, 1.2, -2.3], fov: 62 }, { f: 110, pos: [-0.18, 1.35, -0.35], target: [0.0, 1.2, -2.3], fov: 60 }]) },
  // the second hook: a whip onto him at the desk on "But that's not the weird part"
  { name: "whip", f0: L(4), place: "office", cam: keyed([{ f: 0, pos: [1.6, 1.5, -0.4], target: [1.9, 1.4, -2.8], fov: 64, roll: -8 }, { f: 9, pos: [0.55, 1.42, -0.75], target: [0.05, 1.25, -2.6], fov: 60 }, { f: B.books - L(4), pos: [0.5, 1.42, -0.85], target: [0.05, 1.22, -2.6], fov: 56 }, { f: 150, pos: [0.48, 1.42, -0.9], target: [0.05, 1.22, -2.6], fov: 54 }]) },
  { name: "mix", f0: L(6), place: "kitchen", cam: keyed([{ f: 0, pos: [-1.2, 1.5, -0.6], target: [-0.1, 1.0, -2.1], fov: 62 }, { f: 80, pos: [-1.05, 1.45, -0.8], target: [-0.1, 1.0, -2.1], fov: 58 }]) },
  { name: "bubble", f0: L(7), place: "kitchen", cam: keyed([{ f: 0, pos: [0.4, 1.6, -1.05], target: [0.06, 1.3, -2.6], fov: 58 }, { f: B.bubble - L(7), pos: [0.35, 1.85, -0.45], target: [0.05, 1.25, -2.6], fov: 66 }, { f: 100, pos: [0.35, 1.85, -0.4], target: [0.05, 1.25, -2.6], fov: 68 }]) },
  { name: "dye", f0: L(8), place: "kitchen", cam: keyed([{ f: 0, pos: [-0.75, 1.5, -0.65], target: [0.2, 1.1, -2.4], fov: 62 }, { f: B.pink8 - L(8), pos: [-0.65, 1.48, -0.85], target: [0.05, 1.05, -2.3], fov: 58 }, { f: 95, pos: [-0.62, 1.48, -0.9], target: [0.05, 1.05, -2.3], fov: 56 }]) },
  { name: "store", f0: L(9), place: "store", cam: keyed([{ f: 0, pos: [0.15, 1.5, 1.2], target: [-0.3, 1.1, -1.9], fov: 70 }, { f: B.penny - L(9), pos: [0.55, 1.4, 0.7], target: [0.4, 1.0, -1.9], fov: 64 }, { f: B.sell - L(9), pos: [0.25, 1.4, 0.6], target: [-0.05, 1.05, -1.9], fov: 64 }, { f: B.sell + 14 - L(9), pos: [0.0, 1.35, -0.35], target: [-0.25, 1.0, -1.85], fov: 58 }, { f: 170, pos: [0.0, 1.35, -0.45], target: [-0.25, 1.0, -1.85], fov: 56 }]) },
  { name: "sales", f0: L(11), place: "office", cam: keyed([{ f: 0, pos: [-0.35, 1.5, 1.1], target: [0.75, 0.95, -1.7], fov: 74 }, { f: B.million - L(11), pos: [-0.2, 1.5, 0.8], target: [0.75, 1.0, -1.7], fov: 70 }, { f: 120, pos: [-0.18, 1.5, 0.7], target: [0.75, 1.0, -1.7], fov: 68 }]) },
  { name: "royalty", f0: L(12), place: "office", cam: keyed([{ f: 0, pos: [0.95, 1.5, 1.4], target: [-0.2, 1.1, -1.9], fov: 66 }, { f: 80, pos: [0.9, 1.5, 1.25], target: [-0.2, 1.1, -1.9], fov: 64 }]) },
  { name: "loop", f0: L(13), place: "kitchen", cam: (u) => hookCam(u - (FRAMES - L(13))) },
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
/** the bubble on his lips, by the hook camera's clock u (the loop runs the same clock, so the last frame matches frame 0) */
export const hookBubble = (u: number) => 0.17 + 0.08 * sm((u + 80) / 160);
/** bubble radius (m) by shot */
export const bubbleR = (name: string, F: number) => name === "hook" ? hookBubble(F) : name === "loop" ? hookBubble(F - FRAMES) : name === "bubble" ? 0.33 * sm((F - B.bubble + 4) / 22) : 0;
/** the stretch of gum between his hands on "stretches" (0..1) */
export const stretchK = (name: string, F: number) => name === "bubble" ? sm((F - B.stretches + 2) / 14) * (1 - sm((F - B.bubble + 6) / 6)) : 0;
/** gum colour: grey-beige until he pours the pink dye */
export const pinkK = (name: string, F: number) => name === "dye" ? sm((F - B.pink8 + 4) / 10) : name === "hook" || name === "loop" || name === "shelf" ? 1 : 0;
/** how many failed lumps sit on the table */
export const lumpsN = (name: string, F: number) => name === "mix" ? Math.min(6, 2 + (F >= B.batch1 ? 2 : 0) + (F >= B.batch2 ? 2 : 0)) : name === "bubble" || name === "dye" ? 6 : 0;
/** the jar of wrapped pieces: how many are left (of 40 shown) */
export const jarN = (name: string, F: number) => name === "now" ? 40 : name !== "store" ? 0 : F < B.takes ? 0 : F < B.sell ? 40 : Math.max(0, 40 - Math.floor((F - B.sell) * 1.6));
/** money sacks piled in the office */
export const sacksN = (name: string, F: number) => name === "sales" ? Math.min(8, 1 + Math.floor((F - B.first) / 9)) : name === "royalty" ? 8 : 0;
/** goo on the founder in the flashback (0..1) */
export const gooK = (F: number) => sm((F - B.stuck + 2) / 8);
export const HEADLINE = { text: "WHY GUM IS PINK", key: "PINK", f1: 72 };
