// Silly Putty short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "office" | "lab" | "party" | "macro";
export const PLACE_AT: Record<Place, [number, number]> = { office: [0, 0], lab: [200, 0], party: [400, 0], macro: [600, 0] };

// ---------- OFFICE marks (1950: the marketing man's tiny office) ----------
export const DESK = { at: [0, -1.65] as [number, number], w: 1.5, d: 0.7, top: 0.76 };
export const SELLER_AT: [number, number] = [0.1, -2.24];
export const OFFICE_H = 2.8;
// ---------- LAB marks (1943 rubber lab) ----------
export const BENCH = { at: [0, -2.0] as [number, number], w: 2.4, d: 0.8, top: 0.9 };
export const ENG_AT: [number, number] = [-0.3, -2.66];
export const ASSIST_AT: [number, number] = [1.55, -1.55];
export const LAB_H = 3.0;
// ---------- PARTY marks ----------
export const GUESTS: [number, number][] = [[-0.7, -1.7], [0.05, -2.25], [0.75, -1.7]];
// ---------- MACRO ----------
export const CHAINS = { n: 6, beads: 11, r: 0.12, pitch: 0.24, gap: 0.42 };

// ---------- the beats (all from the word clock) ----------
export const B = {
  sold: atW(0, "sold"), quarter: atW(0, "quarter"), eggs0: atW(0, "eggs"), chickens: atW(0, "chickens"),
  silly: atW(1, "silly"), invented: atW(1, "invented"),
  war: atW(2, "war"), engineer: atW(2, "engineer"), mixes: atW(2, "mixes"), boric: atW(2, "boric"),
  wants: atW(3, "wants"), gets: atW(3, "gets"), goo: atW(3, "goo"),
  bounces: atW(4, "bounces"),
  pull: atW(5, "pull"), stretches: atW(5, "stretches"), hit: atW(5, "hit"), shatters: atW(5, "shatters"),
  what: at(6, 0), nobody: atW(7, "nobody"), party: atW(7, "party"),
  marketing: atW(8, "marketing"), debt: atW(8, "debt"), borrows: atW(8, "borrows"), hundred: atW(8, "hundred"),
  packs: atW(9, "packs"), plastic: atW(9, "plastic"), sells: atW(9, "sells"), dollar: atW(9, "dollar"),
  see: atW(10, "see"), chains: atW(10, "chains"), hooked: atW(10, "hooked"), pullM: atW(10, "pull"), letgo: atW(10, "let"), hitM: atW(10, "hit"), hold: atW(10, "hold"),
  magazine: atW(11, "magazine"), paragraph: atW(11, "paragraph"),
  orders: atW(12, "orders"), quarterO: atW(12, "quarter"),
  panicked: atW(13, "panicked"), bought: atW(13, "bought"), eggs13: atW(13, "eggs"),
  failed: atW(14, "failed"), accident: atW(14, "accident"),
};

// ---------- props as pure functions ----------
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** the egg avalanche clock: the hook starts 120 f into the avalanche (the payoff image on frame 0); the loop tail
 *  plays the 76 f before it, so the last frame flows into frame 0; the orders shot starts its own avalanche from 0 */
export const AVAL0 = 120;
export const avalanche = (F: number) => (F >= L(14) ? F - FRAMES + AVAL0 : F >= L(12) ? F - L(12) : F < L(2) ? F + AVAL0 : -999);
/** the goo bounce in the lab (line 4): position along the bounce, place-local m */
export const bounceAt = (F: number): [number, number, number] => {
  const u = Math.max(0, F - B.bounces + 4), T = 26, k = Math.floor(u / T), t = (u % T) / T, h = [2.85, 2.2, 1.5, 0.9][Math.min(3, k)] - 0.08;
  const x = -0.9 + Math.min(2.2, u * 0.022), y = 0.08 + h * 4 * t * (1 - t), z = -1.3 + 0.2 * Math.sin(u * 0.05);
  return [x, y, z]; };
/** the stretch: 0..1 over "Pull it slowly, it stretches" */
export const stretchK = (F: number) => sm((F - B.pull + 2) / (B.hit - 10 - B.pull));
/** the macro chains: slow pull (hooks let go) then a fast hit (they hold, the block bounces) */
export const pullApart = (F: number) => sm((F - B.pullM) / (B.hitM - 8 - B.pullM));
export const hitK = (F: number) => (F < B.hitM - 4 ? 0 : sm((F - B.hitM + 4) / 4));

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
  { f: -90, pos: [0.3, 1.42, 0.0], target: [0.1, 1.15, -2.1], fov: 62 },
  { f: B.silly - 12, pos: [0.28, 1.4, -0.15], target: [0.1, 1.15, -2.1], fov: 62 },
  { f: B.invented, pos: [0.25, 1.3, -0.45], target: [0.12, 1.2, -2.1], fov: 56 },
  { f: 300, pos: [0.25, 1.3, -0.5], target: [0.12, 1.2, -2.1], fov: 56 },
], [0.0006, 0, -0.0005]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "office", cam: hookCam },
  { name: "mix", f0: L(2), place: "lab", cam: keyed([{ f: 0, pos: [0.75, 1.45, -0.75], target: [-0.25, 1.1, -2.35], fov: 60 }, { f: 160, pos: [0.6, 1.42, -0.95], target: [-0.25, 1.1, -2.35], fov: 58 }]) },
  { name: "goo", f0: L(3), place: "lab", cam: keyed([{ f: 0, pos: [-1.3, 1.25, -1.35], target: [-0.5, 1.22, -2.5], fov: 58 }, { f: 60, pos: [-1.2, 1.22, -1.45], target: [-0.5, 1.2, -2.5], fov: 56 }]) },
  { name: "bounce", f0: L(4), place: "lab", cam: keyed([{ f: 0, pos: [0.3, 1.45, 1.1], target: [0.1, 1.5, -1.8], fov: 84 }, { f: 60, pos: [0.25, 1.5, 1.25], target: [0.1, 1.55, -1.8], fov: 86 }]) },
  { name: "stretch", f0: L(5), place: "lab", cam: keyed([{ f: 0, pos: [0.4, 1.35, -0.75], target: [-0.25, 1.05, -2.3], fov: 60 }, { f: 100, pos: [0.35, 1.3, -0.9], target: [-0.25, 1.0, -2.3], fov: 58 }]) },
  { name: "ask", f0: L(6), place: "lab", cam: keyed([{ f: 0, pos: [0.7, 1.3, -0.3], target: [1.55, 1.25, -1.55], fov: 54 }, { f: 40, pos: [0.75, 1.3, -0.4], target: [1.55, 1.25, -1.55], fov: 52 }]) },
  { name: "party", f0: L(7), place: "party", cam: keyed([{ f: 0, pos: [0.3, 1.45, 0.9], target: [0.05, 1.05, -1.9], fov: 74 }, { f: 70, pos: [0.2, 1.4, 0.6], target: [0.05, 1.05, -1.9], fov: 72 }]) },
  { name: "broke", f0: L(8), place: "office", cam: keyed([{ f: 0, pos: [-1.2, 1.4, 0.3], target: [0.1, 1.0, -2.1], fov: 66 }, { f: B.packs - L(8), pos: [-0.9, 1.4, 0.0], target: [0.1, 0.95, -2.0], fov: 62 }, { f: 260, pos: [-0.8, 1.38, -0.1], target: [0.1, 0.95, -2.0], fov: 60 }]) },
  { name: "macro", f0: L(10), place: "macro", cam: keyed([{ f: 0, pos: [0.25, 1.95, 2.3], target: [0, 0.3, -0.25], fov: 58 }, { f: B.hitM - L(10), pos: [0.12, 1.85, 2.1], target: [0, 0.3, -0.25], fov: 56 }, { f: 200, pos: [0.0, 1.9, 2.25], target: [0, 0.35, -0.25], fov: 58 }]) },
  { name: "magazine", f0: L(11), place: "office", cam: keyed([{ f: 0, pos: [0.55, 1.55, -1.15], target: [0.0, 0.76, -1.6], fov: 50 }, { f: 100, pos: [0.5, 1.5, -1.25], target: [0.0, 0.76, -1.6], fov: 48 }]) },
  { name: "orders", f0: L(12), place: "office", cam: keyed([{ f: 0, pos: [1.0, 1.45, 0.25], target: [0.1, 1.15, -2.1], fov: 70 }, { f: 150, pos: [0.85, 1.6, 0.5], target: [0.1, 1.2, -2.1], fov: 76 }]) },
  { name: "loop", f0: L(14), place: "office", cam: (u) => hookCam(u - (FRAMES - L(14))) },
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
