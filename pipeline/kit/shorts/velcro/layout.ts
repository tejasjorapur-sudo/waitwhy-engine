// Velcro short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "trail" | "study" | "weave" | "macro" | "capsule";
export const PLACE_AT: Record<Place, [number, number]> = { trail: [0, 0], study: [200, 0], weave: [400, 0], macro: [600, 0], capsule: [800, 0] };

// ---------- TRAIL marks (1941, the Jura) ----------
export const MAN_T: [number, number] = [-0.3, -1.95];
export const DOG_T: [number, number] = [0.38, -1.6];
export const ROCK = { at: [0.9, -0.7] as [number, number], r: 0.2 };
export const SHOE_AT: [number, number, number] = [0.9, 0.27, -0.7];   // the sneaker on a rock in the foreground
// ---------- STUDY marks (his home, 1941-1951) ----------
export const DESK = { at: [0.2, -1.75] as [number, number], w: 1.5, d: 0.7, top: 0.76 };
export const MAN_S: [number, number] = [0.2, -2.42];
export const MAN_H: [number, number] = [-0.45, -1.3];
export const DOG_H: [number, number] = [0.35, -1.1];
export const SCOPE: [number, number, number] = [0.62, 0.76, -1.62];
export const TUB = { at: [-0.3, -1.2] as [number, number], r: 0.5, h: 0.42 };
export const MAN_W: [number, number] = [-0.35, -2.05];
export const STUDY_H = 2.8;
// ---------- WEAVE marks (Lyon workshop) ----------
export const WEAVERS: [number, number][] = [[-0.85, -2.0], [0.05, -2.35], [0.9, -2.0]];
export const MAN_L: [number, number] = [-0.75, -1.35];
export const LADY_AT: [number, number] = [1.7, -1.95];
// ---------- MACRO ----------
export const HL = { nx: 7, nz: 5, pitch: 0.34 };
// ---------- CAPSULE ----------
export const ASTRO_AT: [number, number] = [0.6, -1.15];
export const CAP_R = 2.0;

// ---------- the beats (all from the word clock) ----------
export const B = {
  picked: atW(0, "picked"), burrs0: atW(0, "burrs"), dog0: atW(0, "dog"), invented0: atW(0, "invented"), strap: atW(0, "strap"), shoes: atW(0, "shoes"),
  velcro: atW(1, "velcro"), invented: atW(1, "invented"),
  swiss: atW(2, "swiss"), hunting: atW(2, "hunting"), mountains: atW(2, "mountains"), dog2: atW(2, "dog"),
  home: atW(3, "home"), covered: atW(3, "covered"), burrs3: atW(3, "burrs"),
  most: at(4, 0), pick: atW(4, "pick"), puts: atW(4, "puts"), microscope: atW(4, "microscope"),
  hooks5: atW(5, "hooks"), grabbing: atW(5, "grabbing"), loops: atW(5, "loops"), fur: atW(5, "fur"),
  what: at(6, 0), cloth: atW(6, "cloth"),
  takes: atW(7, "takes"), weavers: atW(7, "weavers"), lyon: atW(7, "lyon"), laugh: atW(7, "laugh"),
  helps: atW(8, "helps"), cotton: atW(8, "cotton"), wear: atW(8, "wear"), fast: atW(8, "fast"),
  nylon: atW(9, "nylon"), sewn: atW(9, "sewn"), infrared: atW(9, "infrared"), finally: atW(9, "finally"), hold: atW(9, "hold"),
  ten: atW(10, "ten"), years: atW(10, "years"),
  names: atW(11, "names"), french: atW(11, "french"), velours: atW(11, "velours"), velvet: atW(11, "velvet"), crochet: atW(11, "crochet"), hook: atW(11, "hook"),
  fashion: atW(12, "fashion"), ignores: atW(12, "ignores"), ugly: atW(12, "ugly"),
  flies: atW(13, "flies"), moon: atW(13, "moon"), apollo: atW(13, "apollo"), holding: atW(13, "holding"), gravity: atW(13, "gravity"),
  washed: atW(14, "washed"), dog14: atW(14, "dog"),
  genius: atW(15, "genius"), hated: atW(15, "hated"), burrs15: atW(15, "burrs"),
};

// ---------- props as pure functions ----------
export const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** burrs on the dog: count shown at frame F (all 60 in the hook, loop and home; they pop on one by one on "covered") */
export const BURRS = 60;
/** the sneaker strap: closed at frame 0 and at the end (loop), rips open on "strap", closes on "Velcro" */
export const strapOpen = (F: number) => (F < L(2) ? sm((F - B.strap + 1) / 4) * (1 - sm((F - B.velcro + 2) / 5)) : 0);
/** the macro: the hook sheet comes down onto the loop sheet (on "hooks"), the hooks turn into the loops (on "grabbing"), then a tug that holds */
export const hookDown = (F: number) => sm((F - B.hooks5 + 6) / 14);
export const grabK = (F: number) => sm((F - B.grabbing) / 10);
export const tug = (F: number) => (F < B.fur - 4 ? 0 : Math.sin(Math.min(1, (F - B.fur + 4) / 16) * Math.PI) * 0.18);
/** ten years: the calendar on the study wall flips 1941 → 1951 over "It takes him about ten years" */
export const calYear = (F: number) => 1941 + Math.round(10 * sm((F - L(10) - 4) / (B.years + 12 - L(10) - 4)));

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
  { f: -110, pos: [-0.05, 1.12, 0.45], target: [-0.05, 0.88, -1.8], fov: 63 },
  { f: B.strap - 8, pos: [-0.05, 1.1, 0.35], target: [-0.05, 0.88, -1.8], fov: 63 },
  { f: B.strap + 4, pos: [0.55, 0.7, -0.08], target: [0.9, 0.36, -0.7], fov: 52 },
  { f: B.velcro, pos: [-0.03, 1.08, 0.25], target: [-0.05, 0.88, -1.8], fov: 61 },
  { f: 300, pos: [-0.03, 1.08, 0.2], target: [-0.05, 0.88, -1.8], fov: 61 },
], [0.0005, 0, -0.0004]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "trail", cam: hookCam },
  { name: "hunt", f0: L(2), place: "trail", cam: keyed([{ f: 0, pos: [2.6, 1.3, 1.6], target: [-0.2, 1.4, -3.5], fov: 72 }, { f: 140, pos: [2.0, 1.35, 1.2], target: [-0.4, 1.4, -3.5], fov: 70 }]) },
  { name: "home", f0: L(3), place: "study", cam: keyed([{ f: 0, pos: [0.1, 1.35, 1.4], target: [-0.05, 0.85, -1.2], fov: 66 }, { f: 50, pos: [0.0, 1.3, 1.1], target: [-0.05, 0.8, -1.2], fov: 62 }]) },
  { name: "micro", f0: L(4), place: "study", cam: keyed([{ f: 0, pos: [1.25, 1.45, -0.45], target: [0.3, 1.05, -2.2], fov: 60 }, { f: B.puts - L(4), pos: [1.15, 1.4, -0.7], target: [0.4, 1.0, -2.0], fov: 56 }, { f: 120, pos: [1.0, 1.25, -1.0], target: [0.5, 0.95, -1.75], fov: 50 }]) },
  { name: "macro", f0: L(5), place: "macro", cam: keyed([{ f: 0, pos: [1.0, 1.35, 2.3], target: [0, 0.5, -0.2], fov: 58 }, { f: 70, pos: [0.8, 1.15, 2.0], target: [0, 0.5, -0.2], fov: 54 }]) },
  { name: "idea", f0: L(6), place: "study", cam: keyed([{ f: 0, pos: [0.55, 1.4, -0.75], target: [0.2, 1.3, -2.4], fov: 54 }, { f: 40, pos: [0.5, 1.38, -0.9], target: [0.2, 1.3, -2.4], fov: 50 }]) },
  { name: "lyon", f0: L(7), place: "weave", cam: keyed([{ f: 0, pos: [0.1, 1.5, 1.4], target: [-0.2, 1.15, -2.0], fov: 74 }, { f: B.helps - L(7), pos: [-0.25, 1.45, 0.75], target: [-0.3, 1.25, -1.9], fov: 64 }, { f: 160, pos: [-0.25, 1.4, 0.4], target: [-0.25, 1.3, -1.9], fov: 60 }]) },
  { name: "nylon", f0: L(9), place: "study", cam: keyed([{ f: 0, pos: [-0.2, 1.3, -0.45], target: [0.15, 1.2, -2.4], fov: 60 }, { f: B.finally - L(9), pos: [-0.15, 1.35, -0.35], target: [0.15, 1.25, -2.4], fov: 62 }, { f: 160, pos: [-0.1, 1.4, -0.25], target: [0.15, 1.3, -2.4], fov: 64 }]) },
  { name: "years", f0: L(10), place: "study", cam: keyed([{ f: 0, pos: [-1.3, 1.6, 0.3], target: [0.25, 1.3, -2.5], fov: 64 }, { f: B.names - L(10), pos: [-0.35, 1.45, 0.15], target: [0.25, 1.25, -2.4], fov: 60 }, { f: 200, pos: [-0.2, 1.4, -0.2], target: [0.2, 1.25, -2.4], fov: 56 }]) },
  { name: "fashion", f0: L(12), place: "weave", cam: keyed([{ f: 0, pos: [1.25, 1.4, -0.35], target: [1.95, 1.25, -2.0], fov: 60 }, { f: 50, pos: [1.3, 1.4, -0.5], target: [1.95, 1.25, -2.0], fov: 58 }]) },
  { name: "apollo", f0: L(13), place: "capsule", cam: keyed([{ f: 0, pos: [0.4, 1.35, 1.2], target: [-0.1, 1.35, -1.6], fov: 74 }, { f: B.holding - L(13), pos: [0.2, 1.35, 0.6], target: [-0.35, 1.3, -2.0], fov: 66 }, { f: 140, pos: [-0.15, 1.35, 0.0], target: [-0.6, 1.3, -2.2], fov: 60 }]) },
  { name: "wash", f0: L(14), place: "study", cam: keyed([{ f: 0, pos: [0.7, 1.2, 0.25], target: [-0.35, 0.75, -1.4], fov: 62 }, { f: 50, pos: [0.6, 1.15, 0.1], target: [-0.35, 0.75, -1.4], fov: 60 }]) },
  { name: "loop", f0: L(15), place: "trail", cam: (u) => hookCam(u - (FRAMES - L(15))) },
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
