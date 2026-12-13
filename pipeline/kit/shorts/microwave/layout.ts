// Microwave short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "lab" | "macro" | "diner" | "kitchen";
export const PLACE_AT: Record<Place, [number, number]> = { lab: [0, 0], macro: [200, 0], diner: [400, 0], kitchen: [600, 0] };

// ---------- LAB marks (local m) ----------
export const BENCH = { at: [0, -2.0] as [number, number], w: 2.4, d: 0.8, top: 0.8 };
export const INV_AT: [number, number] = [-0.35, -2.64];
/** the magnetron on the bench: base centre; its horn points to −x, towards his hands */
export const MAG = { at: [0.45, -2.05] as [number, number], r: 0.16, h: 0.3, horn: [0.12, 0.98, -2.05] as [number, number, number] };
/** the assistant: walks in from the right to the bench end with the popcorn bag */
export const ASSIST = { from: [2.9, -1.0] as [number, number], to: [1.45, -2.32] as [number, number] };
/** the egg on the bench in front of the horn */
export const EGG = { at: [-0.12, -2.0] as [number, number], r: 0.045 };
// ---------- MACRO marks ----------
export const MOL = { n: 7, pitch: 0.9, r: 0.26 };
export const TINY: [number, number] = [-0.45, 1.9];
// ---------- DINER marks ----------
export const OVEN = { at: [0.55, -1.9] as [number, number], w: 0.9, d: 0.75, h: 1.8 };
export const CHEF_AT: [number, number] = [-0.55, -1.55];
export const SCALE = { at: [0.55, -1.9] as [number, number], w: 1.1, d: 0.95, h: 0.09 };
// ---------- KITCHEN marks ----------
export const COUNTER = { at: [0, -2.1] as [number, number], w: 3.0, d: 0.65, top: 0.9 };
export const MICRO = { at: [0.2, -2.12] as [number, number], w: 0.5, d: 0.38, h: 0.3 };
export const KID_AT: [number, number] = [-0.75, -1.3];
export const PARENT_AT: [number, number] = [1.05, -1.25];

// ---------- the beats (all from the word clock) ----------
export const B = {
  melted: atW(0, "melted"), pocket: atW(0, "pocket"), machine: atW(0, "machine"),
  reveal: at(1, 0) - 2, radar: atW(1, "radar"), magnetron: atW(1, "magnetron"),
  reaches: atW(2, "reaches"), soup: atW(2, "soup"), pants: atW(3, "pants"),
  sends: atW(4, "sends"), bag: atW(4, "kernels"), holds: atW(5, "holds"), popping: atW(5, "popping"),
  snow: at(6, 0), egg: atW(7, "egg"), shakes: atW(8, "shakes"), wobbles: atW(8, "wobbles"), explodes: atW(8, "explodes"),
  how: at(9, 0), invisible: atW(9, "invisible"), water: atW(10, "water"), flip: atW(11, "flip"), billions: atW(11, "billions"),
  jiggling: atW(12, "jiggling"), heat: atW(12, "heat"), crowd: atW(13, "crowd"), hot: atW(13, "hot"),
  patent: atW(14, "patent"), first: atW(14, "first"), tall: atW(15, "tall"), weighs: atW(15, "weighs"), costs: atW(15, "costs"),
  where: at(16, 0), restaurants: atW(17, "restaurants"), shrinks: atW(17, "shrinks"), counter: atW(17, "counter"),
  hums: atW(18, "hums"), kitchens: atW(18, "kitchens"), started: atW(19, "started"),
};
/** the big exaggeration: popcorn snow. Kernels start popping on "popping"; the lab snows from the character line */
export const POP = { start: B.popping - 4, snow: B.snow - 3, end: L(7) };
export const EGG_BOOM = B.explodes - 2;

// ---------- props as pure functions ----------
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** how far the candy bar has melted (0 solid, 1 soup); periodic over the loop so the last frame matches frame 0 */
export const barMelt = (F: number) => { if (F >= L(19)) return 0.25 + 0.5 * sm((F - L(19)) / Math.max(1, FRAMES - L(19))); if (F < L(1)) return 0.75 + 0.25 * sm(F / 40); if (F < L(2)) return 1; return F < B.soup - 10 ? 0.2 : 0.2 + 0.8 * sm((F - B.soup + 10) / 12); };
/** where the bar is: 0 in the pocket, 1 held up in front of his face */
export const barOut = (F: number) => { if (F >= L(19)) return 1; if (F < L(1)) return 1; if (F < L(2)) return 1; return sm((F - B.reaches - 4) / 14); };
/** egg wobble amplitude and whether it has burst */
export const eggWobble = (F: number) => { const a = sm((F - B.shakes + 4) / 10) * (1 + 1.5 * sm((F - B.wobbles) / 8)); return F >= EGG_BOOM ? 0 : 0.16 * a * Math.sin(F * 1.9); };
/** the giant oven's scale in the kitchen (1 = 1947 size) → shrinks to 0.29 on "shrinks" */
export const ovenScale = (F: number) => 1 - 0.71 * sm((F - B.shrinks + 2) / 10);
/** heat of the macro world (0 cool blue, 1 glowing orange) */
export const heatK = (F: number) => sm((F - B.jiggling + 6) / 50) * 0.7 + 0.3 * sm((F - B.crowd) / 30);
/** molecule flip angle (rad) at (i, j): the wave runs along +x, faster on "billions" */
export const molFlip = (F: number, i: number, j: number) => { if (F < B.flip - 6) return 0.25 * Math.sin(F * 0.05 + i + j * 0.7); const k = sm((F - B.flip + 6) / 8), fast = 1 + 1.6 * sm((F - B.billions) / 10); return k * 1.1 * Math.sin(F * 0.55 * fast - i * 0.9); };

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
  { f: -90, pos: [-0.45, 1.24, -1.55], target: [-0.3, 0.98, -2.7], fov: 74 },
  { f: 30, pos: [-0.38, 1.2, -1.6], target: [-0.25, 0.96, -2.7], fov: 74 },
  { f: B.reveal, pos: [-0.2, 1.28, -1.45], target: [-0.05, 1.08, -2.6], fov: 76 },
  { f: B.reveal + 24, pos: [0.9, 1.5, 1.6], target: [0.2, 1.0, -2.4], fov: 84 },
  { f: B.magnetron, pos: [0.55, 1.35, 0.9], target: [0.35, 1.0, -2.3], fov: 80 },
  { f: B.magnetron + 40, pos: [0.4, 1.25, 0.4], target: [0.35, 1.0, -2.2], fov: 78 },
], [0.0008, 0, -0.0006]);

export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "lab", cam: hookCam },
  { name: "pocket", f0: L(2), place: "lab", cam: keyed([{ f: 0, pos: [-1.1, 1.2, -1.05], target: [-0.3, 0.95, -2.62], fov: 72 }, { f: B.soup - L(2), pos: [-1.0, 1.18, -1.25], target: [-0.28, 1.0, -2.62], fov: 70 }, { f: 200, pos: [-0.98, 1.18, -1.3], target: [-0.28, 1.0, -2.62], fov: 70 }]) },
  { name: "popcorn", f0: L(4), place: "lab", cam: keyed([{ f: 0, pos: [1.25, 1.3, 0.35], target: [0.55, 1.0, -2.4], fov: 78 }, { f: B.holds - L(4), pos: [0.95, 1.22, -0.1], target: [0.6, 1.02, -2.4], fov: 78 }, { f: 200, pos: [0.9, 1.2, -0.2], target: [0.58, 1.02, -2.4], fov: 78 }]) },
  { name: "snow", f0: L(6), place: "lab", cam: keyed([{ f: 0, pos: [0.75, 1.45, 0.35], target: [0.6, 1.25, -2.3], fov: 80 }, { f: 60, pos: [0.75, 1.5, 0.55], target: [0.6, 1.3, -2.3], fov: 82 }]) },
  { name: "egg", f0: L(7), place: "lab", cam: keyed([{ f: 0, pos: [-0.55, 1.15, -0.95], target: [-0.12, 0.92, -2.2], fov: 70 }, { f: EGG_BOOM - L(7) - 2, pos: [-0.4, 1.05, -1.2], target: [-0.12, 0.9, -2.2], fov: 66 }, { f: EGG_BOOM - L(7) + 10, pos: [-0.65, 1.2, -0.8], target: [-0.12, 1.0, -2.3], fov: 74 }, { f: 200, pos: [-0.6, 1.2, -0.85], target: [-0.12, 1.0, -2.3], fov: 74 }]) },
  { name: "waves", f0: L(9), place: "macro", cam: keyed([{ f: 0, pos: [-0.3, 1.5, 6.6], target: [0, 1.0, 0], fov: 62 }, { f: B.flip - L(9), pos: [-0.5, 1.3, 5.6], target: [-0.2, 0.9, 0], fov: 60 }, { f: 300, pos: [-0.7, 1.2, 4.9], target: [-0.3, 0.9, 0.3], fov: 60 }]) },
  { name: "dance", f0: L(13), place: "macro", cam: keyed([{ f: 0, pos: [1.3, 0.85, 4.0], target: [-0.5, 0.75, 1.6], fov: 60 }, { f: 120, pos: [1.5, 1.0, 4.4], target: [-0.4, 0.8, 1.6], fov: 64 }]) },
  { name: "diner", f0: L(14), place: "diner", cam: keyed([{ f: 0, pos: [0.0, 1.05, 2.2], target: [0.1, 1.1, -1.8], fov: 82 }, { f: B.tall - L(14), pos: [0.1, 0.9, 1.8], target: [0.3, 1.3, -1.8], fov: 84 }, { f: B.weighs - L(14), pos: [0.25, 0.7, 1.4], target: [0.45, 0.6, -1.8], fov: 80 }, { f: B.costs - L(14), pos: [0.3, 1.2, 1.5], target: [0.5, 1.2, -1.8], fov: 80 }, { f: 400, pos: [0.2, 1.15, 1.8], target: [0.4, 1.15, -1.8], fov: 82 }]) },
  { name: "chef", f0: L(16), place: "diner", cam: keyed([{ f: 0, pos: [-1.7, 1.2, 0.2], target: [-0.2, 1.15, -1.7], fov: 72 }, { f: 60, pos: [-1.55, 1.18, 0.0], target: [-0.2, 1.15, -1.7], fov: 70 }]) },
  { name: "shrink", f0: L(17), place: "kitchen", cam: keyed([{ f: 0, pos: [0.0, 1.35, 2.0], target: [0.1, 1.25, -2.0], fov: 84 }, { f: B.shrinks - L(17), pos: [0.05, 1.3, 1.7], target: [0.15, 1.2, -2.0], fov: 82 }, { f: B.counter - L(17), pos: [0.15, 1.15, 0.6], target: [0.2, 1.05, -2.1], fov: 74 }, { f: 300, pos: [0.15, 1.12, 0.5], target: [0.2, 1.05, -2.1], fov: 74 }]) },
  { name: "hum", f0: L(18), place: "kitchen", cam: keyed([{ f: 0, pos: [-1.2, 1.2, 0.9], target: [0.05, 0.95, -2.0], fov: 78 }, { f: 90, pos: [-0.95, 1.15, 0.6], target: [0.1, 0.95, -2.0], fov: 76 }]) },
  { name: "loop", f0: L(19), place: "lab", cam: (u) => hookCam(u - (FRAMES - L(19))) },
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
