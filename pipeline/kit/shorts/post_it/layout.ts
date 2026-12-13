// Post-it short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
/** frame where word `i` (0-based) of script line `line` (0-based) starts */
export const at = (line: number, i = 0) => { const w = WORDS.filter((x) => x.line === line)[i]; if (!w) throw new Error(`no word ${i} in line ${line}`); return w.f0; };
/** frame of the first word of `line` whose text starts with `word` */
export const atW = (line: number, word: string) => { const w = WORDS.find((x) => x.line === line && x.t.toLowerCase().replace(/[^a-z']/g, "").startsWith(word)); if (!w) throw new Error(`no "${word}" in line ${line}`); return w.f0; };
/** a shot starts 1 f before the first word of its script line */
export const L = (line: number) => at(line, 0) - 1;
export const lineEnd = (line: number) => { const ws = WORDS.filter((x) => x.line === line); return ws[ws.length - 1].f1; };

// ---------- places (world offsets, m) ----------
export type Place = "lab" | "hall" | "office" | "church" | "macro";
export const PLACE_AT: Record<Place, [number, number]> = { lab: [0, 0], hall: [200, 0], office: [300, 0], church: [400, 0], macro: [600, 0] };

// ---------- LAB marks (local m) ----------
/** the bench island: centre, size and top height */
export const BENCH = { at: [0, -2.0] as [number, number], w: 2.4, d: 0.8, top: 0.8 };
export const CHEMIST_AT: [number, number] = [0, -2.66];
/** the test strip on the bench: its glued end (x, z) and length; it peels up around that end towards +x */
export const STRIP = { at: [-0.42, -2.24] as [number, number], len: 0.3, w: 0.07 };
/** the glue jar on the bench (base centre), radius and height */
export const JAR = { at: [0.38, -2.16] as [number, number], r: 0.075, h: 0.17 };
/** the right-wall shelf where the jar is put away (S5): front edge x, top y, z of the jar's spot */
export const SHELF = { x0: 3.62, x1: 4.0, top: 1.12, z: -2.2 };
export const SHELF_CHEMIST: [number, number] = [3.3, -2.05];
export const MOCKERS: [number, number][] = [[-2.45, -1.15], [-3.05, -0.55]];
/** fingertips (S10): the two stand facing each other in the clear front of the lab */
export const TIPS = { chemist: [-0.5, -0.55] as [number, number], coworker: [0.5, -0.55] as [number, number], touch: [0, 1.02, -0.42] as [number, number, number] };

// ---------- HALL ----------
export const HALL_WALK = { from: [-2.9, -0.35] as [number, number], to: [-1.7, 0.05] as [number, number] };
export const HALL_WORKERS: [number, number][] = [[-0.55, -0.95], [1.6, -0.95]];

// ---------- CHURCH ----------
/** benches: front row (floor) and back row (riser 0.3 m); seat height above its floor */
export const RISER = 0.3, SEAT = 0.45;
export const COWORKER_AT: [number, number] = [0.15, -0.75];
export const BENCH1_Z = -1.2;
export const CHOIR: { at: [number, number]; floor: number }[] = [{ at: [-1.05, -0.8], floor: 0 }, { at: [-0.75, -2.05], floor: RISER }, { at: [0.95, -2.05], floor: RISER }];
/** the lectern (S8): where the coworker stands and the top of its slope */
export const LECTERN = { at: [0.55, 0.15] as [number, number], top: 1.0 };
export const LECTERN_COWORKER: [number, number] = [0.55, -0.32];

// ---------- MACRO (the paper surface; the note comes down onto it) ----------
export const NOTE = { size: 2.6, thick: 0.12, at: [0.35, 0] as [number, number], sphereR: 0.2, pitch: 0.38, n: 6 };
export const TINY_CHEMIST: [number, number] = [-1.5, 0.6];

// ---------- OFFICE (booth + desk corner) ----------
export const BOOTH = { at: [-1.25, -1.05] as [number, number], w: 1.3, d: 0.6, top: 0.8 };
export const BOOTH_CHEMIST: [number, number] = [-1.25, -1.7];
export const QUEUE: [number, number][] = [[-0.25, -0.85], [0.45, -0.62], [1.15, -0.4], [1.85, -0.18]];
export const DESK = { at: [2.9, -2.15] as [number, number], w: 1.4, d: 0.7, top: 0.76 };
export const FRIDGE = { at: [4.35, -2.45] as [number, number], w: 0.75, d: 0.7, h: 1.75 };
export const DESK_WORKER: [number, number] = [2.45, -1.55];

// ---------- the beats (all from the word clock) ----------
export const B = {
  hookPeel: 4,                   // f0 is already moving: the strip is mid-peel on the first frame
  reveal: at(1, 0) - 2,          // "You see," pull-back that reveals the lab
  peels: [atW(2, "peels"), atW(3, "peels")], presses: [atW(3, "presses"), at(3, 7)], sticks: atW(3, "sticks"),
  laugh: atW(4, "laugh"), mockLine: at(5, 0),
  walk: at(6, 0) + 4, nobody: atW(6, "nobody"),
  shelf: atW(7, "shelf"), end: atW(7, "end"),
  stands: atW(8, "stands"), sing: atW(8, "sing"),
  opens: atW(9, "opens"), shoots: atW(9, "shoots"), notAgain: at(10, 0),
  remembers: atW(11, "remembers"), dabs: atW(12, "dabs"), stay: atW(12, "stay"), peelOff: atW(12, "peel"),
  how: at(13, 0), spheres: atW(14, "spheres"), touch: atW(15, "touch"), grip: atW(15, "grip"), peelM: atW(15, "peel"), spring: atW(15, "spring"),
  fingertips: atW(16, "fingertips"), hands: atW(16, "hands"),
  free: atW(17, "free"), more: atW(17, "more"), begging: atW(17, "begging"),
  fridges: atW(18, "fridges"), desks: atW(18, "desks"), screens: atW(18, "screens"),
  last: at(19, 0),
};
/** the big exaggeration: bookmarks explode out of the hymn book. Peak 0-3 f before "shoots" (acting_and_poses.md §5) */
export const BURST = { still0: B.shoots - 14, fire: B.shoots - 3, hold: 40 };

// ---------- the camera ----------
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type V = [number, number, number];
type Key = { f: number; pos: V; target: V; fov?: number };
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** keyed camera: eased between keys, plus a constant slow drift so it is never still */
const keyed = (keys: Key[], drift: V = [0.0025, 0, -0.002]) => (u: number): Shot => {
  let i = 0; while (i < keys.length - 2 && u >= keys[i + 1].f) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], t = b.f === a.f ? 0 : sm((u - a.f) / (b.f - a.f));
  const pos = lerpV(a.pos, b.pos, t), target = lerpV(a.target, b.target, t);
  return { pos: [pos[0] + drift[0] * u, pos[1] + drift[1] * u, pos[2] + drift[2] * u], target, fov: lerp(a.fov ?? 87.7, b.fov ?? 87.7, t), roll: 0 };
};

/** the hook camera, also used by the last shot so the video loops: it is defined from u = -70 (the loop tail) */
const hookCam = keyed([
  { f: -70, pos: [0.2, 1.32, -0.85], target: [-0.1, 1.12, -2.5], fov: 84 },
  { f: 8, pos: [0.1, 1.3, -1.0], target: [-0.14, 1.1, -2.5], fov: 84 },
  { f: 32, pos: [0.02, 1.05, -1.55], target: [-0.38, 0.86, -2.25], fov: 80 },   // macro on the strip before f40
  { f: 62, pos: [0.15, 1.28, -1.05], target: [-0.1, 1.1, -2.5], fov: 84 },
  { f: B.reveal, pos: [0.25, 1.28, -0.95], target: [-0.05, 1.1, -2.5], fov: 86 },
  { f: B.reveal + 22, pos: [0.9, 1.5, 1.7], target: [0, 1.15, -2.6], fov: 87.7 },   // reveal pull-back (×0.4)
  { f: 210, pos: [0.6, 1.4, 1.3], target: [0, 1.12, -2.6], fov: 87.7 },
], [0.0012, 0, -0.0008]);

/** a shot starts 1 f before the first word of its script line */
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "lab", cam: hookCam },
  { name: "strip macro", f0: L(2), place: "lab", cam: keyed([{ f: 0, pos: [-0.62, 1.22, -1.38], target: [-0.25, 0.98, -2.4], fov: 82 }, { f: 168, pos: [-0.38, 1.12, -1.6], target: [-0.22, 0.95, -2.4], fov: 82 }], [0.001, 0, 0]) },
  { name: "mockers", f0: L(4), place: "lab", cam: keyed([{ f: 0, pos: [0.9, 1.05, 0.7], target: [-2.4, 1.2, -1.25], fov: 87.7 }, { f: 85, pos: [0.4, 1.0, 0.3], target: [-2.5, 1.22, -1.2], fov: 87.7 }]) },
  { name: "hall walk", f0: L(6), place: "hall", cam: keyed([{ f: 0, pos: [1.3, 1.1, 1.75], target: [-2.0, 1.15, -0.5], fov: 87.7 }, { f: 127, pos: [0.9, 1.05, 1.35], target: [-1.3, 1.15, -0.6], fov: 87.7 }]) },
  { name: "shelf", f0: L(7), place: "lab", cam: keyed([{ f: 0, pos: [2.75, 1.25, 0.55], target: [3.6, 0.95, -2.25], fov: 84 }, { f: 87, pos: [2.95, 1.2, 0.2], target: [3.6, 0.95, -2.25], fov: 84 }]) },
  { name: "choir", f0: L(8), place: "church", cam: keyed([{ f: 0, pos: [0.85, 1.05, 2.3], target: [0, 1.3, -1.5], fov: 87.7 }, { f: 105, pos: [0.6, 1.0, 1.75], target: [0.05, 1.25, -1.4], fov: 87.7 }]) },
  { name: "burst", f0: L(9), place: "church", cam: keyed([{ f: 0, pos: [-0.5, 1.4, 1.0], target: [0.12, 0.8, -0.75], fov: 80 }, { f: BURST.fire - L(9), pos: [-0.38, 1.36, 0.7], target: [0.12, 0.8, -0.75], fov: 80 },
    { f: BURST.fire - L(9) + 14, pos: [-0.6, 1.42, 1.15], target: [0.12, 0.86, -0.75], fov: 86 }, { f: 167, pos: [-0.5, 1.4, 1.0], target: [0.12, 0.82, -0.75], fov: 84 }]) },
  { name: "dab", f0: L(11), place: "church", cam: keyed([{ f: 0, pos: [1.9, 1.15, 1.1], target: [0.45, 1.2, -0.25], fov: 87.7 }, { f: 52, pos: [1.6, 1.12, 1.0], target: [0.5, 1.12, -0.15], fov: 87.7 },
    { f: B.peelOff - L(11) - 12, pos: [1.05, 1.32, 0.85], target: [0.55, 1.0, 0.1], fov: 82 }, { f: 215, pos: [0.95, 1.3, 0.75], target: [0.55, 1.0, 0.12], fov: 82 }]) },
  { name: "spheres", f0: L(13), place: "macro", cam: keyed([{ f: 0, pos: [-0.5, 1.3, 8.0], target: [-0.3, 1.3, 0.3], fov: 50 }, { f: B.spheres - L(13) - 40, pos: [-0.6, 1.0, 7.0], target: [-0.45, 1.15, 0.3], fov: 48 },
    { f: B.touch - L(13) - 14, pos: [-0.95, 0.75, 6.0], target: [-0.95, 0.23, 0.3], fov: 45 }, { f: B.peelM - L(13), pos: [-0.95, 0.75, 5.8], target: [-0.95, 0.25, 0.3], fov: 45 },
    { f: 345, pos: [-0.9, 0.9, 6.3], target: [-0.9, 0.45, 0.3], fov: 46 }]) },
  { name: "fingertips", f0: L(16), place: "lab", cam: keyed([{ f: 0, pos: [0.1, 0.98, 1.45], target: [0, 0.8, -0.55], fov: 80 }, { f: 68, pos: [0.05, 0.95, 0.95], target: [0, 0.8, -0.5], fov: 80 }]) },
  { name: "samples", f0: L(17), place: "office", cam: keyed([{ f: 0, pos: [0.75, 1.1, 2.3], target: [-0.45, 1.12, -1.0], fov: 87.7 }, { f: 137, pos: [0.5, 1.05, 1.85], target: [-0.3, 1.12, -0.95], fov: 87.7 }]) },
  { name: "fridge desk", f0: L(18), place: "office", cam: keyed([{ f: 0, pos: [3.85, 1.15, 0.2], target: [4.3, 1.05, -2.4], fov: 87.7 }, { f: 91, pos: [2.6, 1.12, 0.35], target: [3.0, 0.98, -2.2], fov: 87.7 }]) },
  { name: "loop", f0: L(19), place: "lab", cam: (u) => hookCam(u - (FRAMES - L(19))) },
];
export const CUTS = SHOTS.slice(1).map((s) => s.f0);
export const shotAt = (F: number) => { let i = 0; while (i < SHOTS.length - 1 && F >= SHOTS[i + 1].f0) i++; return SHOTS[i]; };
export const placeAt = (F: number) => shotAt(F).place;

/** stressed words get a push (16-22 f: in 4 f, hold 8 f, out 6 f, +15 % scale): long words at least 40 f apart, never within 10 f of a cut */
export const PUSHES: number[] = (() => { const out: number[] = []; let last = -99;
  for (const w of WORDS) { const L = w.t.replace(/[^A-Za-z]/g, "").length; if (L < 6) continue; const f = w.f0;
    if (f - last < 40 || CUTS.some((c) => Math.abs(c - f) < 10 || (c > f && c - f < 20)) || f > FRAMES - 25) continue; out.push(f); last = f; }
  return out; })();
const pushK = (F: number) => { let k = 0; for (const p of PUSHES) { const u = F - p; if (u < 0 || u > 18) continue; k = Math.max(k, u < 4 ? sm(u / 4) : u < 12 ? 1 : 1 - sm((u - 12) / 6)); } return k; };

/** the camera at frame F, in WORLD metres (place offset added) */
export const postCam = (F: number): Shot => {
  const s = shotAt(F), o = PLACE_AT[s.place], c = s.cam(F - s.f0), k = pushK(F) * 0.13;
  const pos: V = [c.pos[0] + (c.target[0] - c.pos[0]) * k, c.pos[1] + (c.target[1] - c.pos[1]) * k, c.pos[2] + (c.target[2] - c.pos[2]) * k];
  return { pos: [pos[0] + o[0], pos[1], pos[2] + o[1]], target: [c.target[0] + o[0], c.target[1], c.target[2] + o[1]], fov: c.fov, roll: c.roll };
};

// ---------- props as pure functions of the frame (the scene draws them, the hands hold them, the checker measures them) ----------
/** lift angle of the test strip (rad, 0 = flat on the bench): it peels up around its glued end; f0 is already mid-peel */
export const stripTheta = (F: number) => {
  const r = (a: number, b: number) => sm((F - a) / (b - a));
  if (F < L(2) || F >= L(19)) { const u = F >= L(19) ? F - FRAMES : F;   // the hook (and the loop tail that joins it)
    return 0.55 + 0.6 * sm((u + 30) / 50) - 0.95 * sm((u - 40) / 10) + 0.9 * sm((u - 70) / 12) - 0.9 * sm((u - 150) / 8); }
  if (F < L(4)) { const [p0, p1] = B.peels, [q0, q1] = B.presses;
    return 1.25 * r(p0 - 4, p0 + 6) - 1.25 * r(q0 - 2, q0 + 3) + 1.2 * r(p1 - 3, p1 + 5) - 1.2 * r(q1 - 2, q1 + 3); }
  return 1.25;   // the mockers' shot and after: he holds it up
};
/** the free end of the strip (m, lab-local): the hand holds it here */
export const stripEnd = (F: number): [number, number, number] => { const t = stripTheta(F); return [STRIP.at[0] + STRIP.len * Math.cos(t), BENCH.top + 0.004 + STRIP.len * Math.sin(t), STRIP.at[1]]; };
/** the hymn book's cover angle (0 shut, PI open flat) */
export const bookOpen = (F: number) => Math.PI * sm((F - B.opens) / 8);
