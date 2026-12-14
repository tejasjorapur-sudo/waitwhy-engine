// Christmas lights short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "parlor" | "candle" | "lab" | "street" | "hall" | "store";
export const PLACE_AT: Record<Place, [number, number]> = { parlor: [0, 0], candle: [200, 0], lab: [400, 0], street: [600, 0], hall: [800, 0], store: [1000, 0] };

// ---------- PARLOR (1882, his New York home) ----------
export const TREE = { at: [0.35, -2.1] as [number, number], h: 1.7, r: 0.62, base: 0.34 };   // stands on the spinning box (base = box height)
export const MAN_P: [number, number] = [-0.55, -1.75];
export const REPORTER_AT: [number, number] = [-1.1, -1.3];
export const BULBS = 80;
// ---------- CANDLE (a family room, candles on the tree) ----------
export const CTREE = { at: [0.3, -2.2] as [number, number], h: 1.8, r: 0.65, base: 0 };
export const DAD_AT: [number, number] = [-0.65, -1.7];
export const MOM_AT: [number, number] = [1.2, -1.55];
export const CANDLES = 22;
// ---------- LAB (the Edison workshop) ----------
export const LBENCH = { at: [0, -2.0] as [number, number], w: 2.2, d: 0.75, top: 0.9 };
export const MAN_L: [number, number] = [0.0, -2.65];
// ---------- HALL (a grand white hall) ----------
export const HTREE = { at: [0, -2.6] as [number, number], h: 3.2, r: 1.1, base: 0 };
// ---------- STORE ----------
export const COUNTER = { at: [0.1, -1.9] as [number, number], w: 2.0, d: 0.6, top: 0.95 };
export const CLERK_AT: [number, number] = [0.1, -2.55];
export const BUYER_AT: [number, number] = [-0.6, -1.05];

// ---------- the beats (all from the word clock) ----------
export const B = {
  wired: atW(0, "wired"), eighty0: atW(0, "eighty"), pine: atW(0, "pine"), invented0: atW(0, "invented"), christmas0: atW(0, "christmas"),
  christmas1: atW(1, "christmas"), invented: atW(1, "invented"),
  families: atW(2, "families"), candles: atW(2, "candles"),
  flames: atW(3, "flames"), needles: atW(3, "needles"), trees: atW(3, "trees"), fire: atW(3, "fire"),
  edison: atW(4, "edison"), bright: atW(4, "bright"), idea: atW(4, "idea"),
  wires: atW(5, "wires"), hand: atW(5, "hand"), red: atW(5, "red"), white: atW(5, "white"), blue: atW(5, "blue"), walnut: atW(5, "walnut"),
  puts: atW(6, "puts"), spinning: atW(6, "spinning"),
  reporter: atW(7, "reporter"), visits: atW(7, "visits"),
  one: at(8, 0), prettier: atW(8, "prettier"),
  almost: atW(9, "almost"), electricity: atW(9, "electricity"),
  years: atW(10, "years"), glowing: atW(10, "glowing"), rich: atW(10, "rich"),
  white11: atW(11, "white"), electric: atW(11, "electric"),
  y1903: atW(12, "1903"), box12: atW(12, "box"), stores: atW(12, "stores"), rent: atW(12, "rent"),
  cover: atW(13, "cover"), houses: atW(13, "houses"),
  stuck: atW(14, "stuck"), bucket: atW(14, "bucket"),
  genius: atW(15, "genius"), first: atW(15, "first"), show: atW(15, "show"),
};

// ---------- props as pure functions ----------
export const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** how many of the 80 bulbs are lit: all of them in the hook and loop; in the wire shot they come on one by one from "wires" to "walnut" */
export const litCount = (name: string, F: number) => name === "wire" ? Math.round(BULBS * sm((F - B.wires) / (B.walnut + 10 - B.wires))) : BULBS;
/** the spin of the tree (rad): the hook and loop run on one clock so the loop flows into frame 0; the spin shot starts it on "spinning" */
export const SPIN0 = 1.0;
export const spinAt = (name: string, F: number) => name === "spin" ? 0.025 * Math.max(0, F - B.spinning + 4) * sm((F - B.spinning + 4) / 12) : name === "hook" ? SPIN0 + 0.02 * F : name === "loop" ? SPIN0 + 0.02 * (F - FRAMES) : 0;
/** the candle fire: a branch flames on "catch fire" */
export const fireK = (F: number) => sm((F - B.fire + 6) / 10);
/** the White House tree lights up on "electric" */
export const hallLit = (F: number) => sm((F - B.electric + 2) / 8);
/** the street of houses: lights run along the roofs on "cover" */
export const houseLit = (F: number) => sm((F - B.cover + 4) / 24);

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
/** the hook camera, also used by the loop shot: defined from u = −110 so the loop tail flows into frame 0 */
const hookCam = keyed([
  { f: -110, pos: [-0.35, 1.4, 0.7], target: [-0.1, 1.15, -2.0], fov: 72 },
  { f: B.christmas0 - 8, pos: [-0.35, 1.38, 0.55], target: [-0.1, 1.15, -2.0], fov: 72 },
  { f: B.invented, pos: [-0.25, 1.35, 0.3], target: [-0.05, 1.2, -2.0], fov: 68 },
  { f: 300, pos: [-0.25, 1.35, 0.25], target: [-0.05, 1.2, -2.0], fov: 68 },
], [0.0012, 0, -0.001]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "parlor", cam: hookCam },
  { name: "candles", f0: L(2), place: "candle", cam: keyed([{ f: 0, pos: [0.25, 1.45, 2.1], target: [0.25, 1.05, -2.0], fov: 74 }, { f: B.fire - L(2) - 6, pos: [0.3, 1.4, 1.5], target: [0.3, 1.1, -2.0], fov: 72 }, { f: 220, pos: [0.3, 1.42, 1.35], target: [0.3, 1.12, -2.0], fov: 72 }]) },
  { name: "lab", f0: L(4), place: "lab", cam: keyed([{ f: 0, pos: [0.9, 1.5, -0.4], target: [0.0, 1.35, -2.6], fov: 60 }, { f: 80, pos: [0.7, 1.45, -0.7], target: [0.0, 1.4, -2.6], fov: 54 }]) },
  { name: "wire", f0: L(5), place: "parlor", cam: keyed([{ f: 0, pos: [0.05, 1.35, -0.25], target: [-0.1, 1.1, -2.0], fov: 62 }, { f: 120, pos: [0.15, 1.45, -0.05], target: [-0.05, 1.2, -2.0], fov: 66 }]) },
  { name: "spin", f0: L(6), place: "parlor", cam: keyed([{ f: 0, pos: [-1.2, 1.2, 0.6], target: [0.25, 1.0, -2.1], fov: 64 }, { f: 70, pos: [-1.0, 1.15, 0.3], target: [0.25, 1.0, -2.1], fov: 62 }]) },
  { name: "reporter", f0: L(7), place: "parlor", cam: keyed([{ f: 0, pos: [0.2, 1.4, 0.9], target: [-0.6, 1.2, -1.9], fov: 72 }, { f: 100, pos: [0.15, 1.38, 0.7], target: [-0.6, 1.2, -1.9], fov: 68 }]) },
  { name: "dark", f0: L(9), place: "street", cam: keyed([{ f: 0, pos: [0.0, 1.6, 4.0], target: [0.0, 2.0, -6.0], fov: 66 }, { f: B.rich - L(9), pos: [0.6, 1.7, 2.2], target: [1.8, 2.0, -6.0], fov: 56 }, { f: 220, pos: [0.8, 1.7, 1.8], target: [1.9, 2.0, -6.0], fov: 52 }]) },
  { name: "hallshot", f0: L(11), place: "hall", cam: keyed([{ f: 0, pos: [0.0, 1.5, 1.6], target: [0.0, 1.8, -2.6], fov: 70 }, { f: 90, pos: [0.0, 1.5, 1.1], target: [0.0, 1.9, -2.6], fov: 68 }]) },
  { name: "store", f0: L(12), place: "store", cam: keyed([{ f: 0, pos: [1.2, 1.5, 0.7], target: [-0.25, 1.15, -1.8], fov: 70 }, { f: B.stores - L(12), pos: [1.0, 1.48, 0.45], target: [-0.3, 1.15, -1.8], fov: 66 }, { f: 200, pos: [0.95, 1.48, 0.4], target: [-0.3, 1.15, -1.8], fov: 66 }]) },
  { name: "houses", f0: L(13), place: "street", cam: keyed([{ f: 0, pos: [-3.0, 2.4, 3.5], target: [0.5, 2.2, -6.0], fov: 72 }, { f: 90, pos: [-2.4, 2.8, 2.8], target: [0.5, 2.4, -6.0], fov: 76 }]) },
  { name: "bucket", f0: L(14), place: "candle", cam: keyed([{ f: 0, pos: [-0.1, 1.4, 0.45], target: [-0.7, 0.95, -1.8], fov: 62 }, { f: 50, pos: [-0.15, 1.4, 0.3], target: [-0.7, 0.95, -1.8], fov: 60 }]) },
  { name: "loop", f0: L(15), place: "parlor", cam: (u) => hookCam(u - (FRAMES - L(15))) },
];
export const CUTS = SHOTS.slice(1).map((s) => s.f0);
export const shotAt = (F: number) => { let i = 0; while (i < SHOTS.length - 1 && F >= SHOTS[i + 1].f0) i++; return SHOTS[i]; };
/** stressed words get a push (in 4 f, hold 8 f, out 6 f, 13 % toward the target): long words at least 40 f apart, never near a cut */
export const PUSHES: number[] = (() => { const out: number[] = []; let last = -99;
  for (const w of WORDS) { const n = w.t.replace(/[^A-Za-z]/g, "").length; if (n < 6) continue; const f = w.f0;
    if (f - last < 40 || CUTS.some((c) => Math.abs(c - f) < 10 || (c > f && c - f < 20)) || f > FRAMES - 25 || f < L(1)) continue; out.push(f); last = f; }
  return out; })();
const pushK = (F: number) => { let k = 0; for (const p of PUSHES) { const u = F - p; if (u < 0 || u > 18) continue; k = Math.max(k, u < 4 ? sm(u / 4) : u < 12 ? 1 : 1 - sm((u - 12) / 6)); } return k; };
/** the camera at frame F, in WORLD metres (place offset added) */
export const postCam = (F: number): Shot => {
  const s = shotAt(F), o = PLACE_AT[s.place], c = s.cam(F - s.f0), k = pushK(F) * 0.13;
  const pos: V = [c.pos[0] + (c.target[0] - c.pos[0]) * k, c.pos[1] + (c.target[1] - c.pos[1]) * k, c.pos[2] + (c.target[2] - c.pos[2]) * k];
  return { pos: [pos[0] + o[0], pos[1], pos[2] + o[1]], target: [c.target[0] + o[0], c.target[1], c.target[2] + o[1]], fov: c.fov, roll: c.roll };
};
