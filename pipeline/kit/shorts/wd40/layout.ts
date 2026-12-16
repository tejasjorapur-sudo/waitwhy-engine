// WD-40 short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "lab" | "hangar" | "garage" | "store" | "vault";
export const PLACE_AT: Record<Place, [number, number]> = { lab: [0, 0], hangar: [200, 0], garage: [400, 0], store: [600, 0], vault: [800, 0] };
export type V = [number, number, number];

// ---------- LAB (1953, a tiny San Diego company) ----------
export const BENCH = { at: [0, -2.0] as [number, number], w: 2.0, d: 0.7, top: 0.9 };
export const CHEM: [number, number] = [0.05, -2.65];        // behind the bench, facing the camera
export const CHEM_BOARD: [number, number] = [-0.75, -2.6];  // at the chalkboard
export const BOLT: V = [0.5, 0.98, -1.82];                   // the rusty gear on the bench he sprays
export const BOARD: V = [-1.0, 1.65, -2.97];
export const FLASKS: V[] = [[-0.65, 0.9, -1.85], [-0.4, 0.9, -1.85], [-0.15, 0.9, -1.85]];
export const FLASK40: V = [0.12, 0.9, -1.85];
// ---------- HANGAR (the rocket builder) ----------
export const MISSILE = { at: [0.6, -4.2] as [number, number], r: 0.55, h: 6.5 };
export const ENGS: [number, number][] = [[-0.85, -1.9], [0.0, -2.25], [0.85, -1.95]];
export const WORKER_M: [number, number] = [-0.25, -3.05];
export const WORKER_S: [number, number] = [-2.2, -0.6];      // sneaking out by the side door
// ---------- GARAGE (a worker's home) ----------
export const DOOR = { x: -1.55, z: -1.2, w: 0.85, h: 2.0 };   // a door on the left wall; its hinge squeaks
export const WORKER_G: [number, number] = [-0.85, -1.55];
export const BIKE: V = [0.75, 0, -2.0];
// ---------- STORE ----------
export const COUNTER = { at: [0.1, -1.9] as [number, number], w: 2.0, d: 0.6, top: 0.95 };
export const CLERK: [number, number] = [0.15, -2.55];
export const BUYER: [number, number] = [-0.65, -1.1];
// ---------- VAULT ----------
export const PEDESTAL = { at: [0, -2.0] as [number, number], r: 0.3, top: 1.0 };
export const GUARDS: [number, number][] = [[-0.66, -1.8], [0.66, -1.8]];

// ---------- the beats (all from the word clock) ----------
export const B = {
  failed: atW(0, "failed"), times: atW(0, "times"), forty0: atW(0, "forty"), made: atW(0, "made"), can0: atW(0, "can"), garage: atW(0, "garage"),
  wd: atW(1, "wd"), invented: atW(1, "invented"),
  y1953: at(2, 1), tiny: atW(2, "tiny"), rockets: atW(2, "rockets"), rusting: atW(2, "rusting"),
  formula3: atW(3, "formula"), pushes: atW(3, "pushes"), metal: atW(3, "metal"),
  fail1: at(4, 2), fail2: at(4, 5), fail3: at(4, 8),
  but: at(5, 0), weird: atW(5, "weird"),
  works: atW(6, "works"), name: atW(6, "name"), attempt: atW(6, "attempt"), water: atW(6, "water"), fortieth: atW(6, "fortieth"),
  sprays: atW(7, "sprays"), skin: atW(7, "skin"), atlas: atW(7, "atlas"),
  sneaking: atW(8, "sneaking"), home: atW(8, "home"),
  doors: atW(9, "doors"), bikes: atW(9, "bikes"), bolts: atW(9, "bolts"),
  spray: atW(10, "spray"), sells: atW(10, "sells"), stores: atW(10, "stores"),
  soon: at(11, 0), toolbox: atW(11, "toolbox"), planet: atW(11, "planet"),
  recipe: atW(12, "recipe"), never: atW(12, "never"), patented: atW(12, "patented"),
  handwritten: atW(13, "handwritten"), locked: atW(13, "locked"), vault: atW(13, "vault"),
  moved: atW(14, "moved"), armed: atW(14, "armed"), guards: atW(14, "guards"),
  genius: atW(15, "genius"), stubborn: atW(15, "stubborn"),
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
  { f: -110, pos: [0.22, 1.3, -0.85], target: [0.15, 1.2, -2.5], fov: 66 },
  { f: 0, pos: [0.21, 1.3, -0.95], target: [0.15, 1.2, -2.5], fov: 66 },
  { f: 80, pos: [0.2, 1.3, -1.05], target: [0.15, 1.2, -2.5], fov: 64 },
], [0.0, 0, -0.0012]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "lab", cam: hookCam },
  { name: "tally", f0: 72, place: "lab", cam: keyed([{ f: 0, pos: [0.3, 1.5, -1.0], target: [-0.85, 1.45, -2.9], fov: 60 }, { f: 60, pos: [0.15, 1.48, -1.2], target: [-0.85, 1.45, -2.9], fov: 56 }]) },
  { name: "tease", f0: L(1), place: "garage", cam: keyed([{ f: 0, pos: [0.6, 1.4, 0.4], target: [-1.2, 1.1, -1.4], fov: 64 }, { f: 70, pos: [0.4, 1.38, 0.1], target: [-1.2, 1.1, -1.4], fov: 60 }]) },
  { name: "hangar", f0: L(2), place: "hangar", cam: keyed([{ f: 0, pos: [-0.4, 1.0, 1.6], target: [0.3, 2.1, -4.0], fov: 78 }, { f: B.rusting - L(2), pos: [-0.3, 1.1, 0.8], target: [0.3, 1.85, -4.0], fov: 74 }, { f: 150, pos: [-0.25, 1.15, 0.6], target: [0.3, 1.8, -4.0], fov: 72 }]) },
  { name: "formula", f0: L(3), place: "lab", cam: keyed([{ f: 0, pos: [-0.9, 1.4, -0.7], target: [0.0, 1.0, -2.3], fov: 60 }, { f: 75, pos: [-0.75, 1.36, -0.9], target: [0.0, 1.0, -2.3], fov: 56 }]) },
  { name: "fails", f0: L(4), place: "lab", cam: keyed([{ f: 0, pos: [0.15, 1.3, -0.3], target: [-0.3, 1.1, -2.2], fov: 66 }, { f: 95, pos: [0.1, 1.28, -0.45], target: [-0.3, 1.1, -2.2], fov: 62 }]) },
  // the second hook: a whip back to the bench on "But that's not the weird part"
  { name: "forty", f0: L(5), place: "lab", cam: keyed([{ f: 0, pos: [1.3, 1.5, -0.2], target: [1.6, 1.4, -2.6], fov: 66, roll: -8 }, { f: 9, pos: [-0.35, 1.38, -0.3], target: [0.3, 1.15, -2.3], fov: 64 }, { f: B.water - L(5), pos: [-0.45, 1.45, 0.0], target: [-0.42, 1.35, -2.6], fov: 76 }, { f: 200, pos: [-0.45, 1.45, -0.08], target: [-0.42, 1.35, -2.6], fov: 74 }]) },
  { name: "missile", f0: L(7), place: "hangar", cam: keyed([{ f: 0, pos: [1.7, 1.45, -1.5], target: [0.0, 1.55, -3.6], fov: 66 }, { f: 84, pos: [1.55, 1.5, -1.75], target: [0.0, 1.6, -3.6], fov: 62 }]) },
  { name: "sneak", f0: L(8), place: "hangar", cam: keyed([{ f: 0, pos: [-0.5, 1.4, 1.1], target: [-2.4, 1.35, -0.8], fov: 64 }, { f: 60, pos: [-0.62, 1.4, 0.95], target: [-2.4, 1.35, -0.8], fov: 62 }]) },
  { name: "home", f0: L(9), place: "garage", cam: keyed([{ f: 0, pos: [-0.2, 1.4, 1.2], target: [-0.15, 0.8, -1.9], fov: 74 }, { f: B.bolts - L(9), pos: [-0.15, 1.35, 0.95], target: [-0.1, 0.8, -1.9], fov: 72 }, { f: 120, pos: [-0.15, 1.35, 0.9], target: [-0.1, 0.8, -1.9], fov: 70 }]) },
  { name: "store", f0: L(10), place: "store", cam: keyed([{ f: 0, pos: [1.1, 1.5, 0.7], target: [-0.3, 1.2, -1.9], fov: 70 }, { f: B.soon - L(10), pos: [0.9, 1.5, 0.45], target: [-0.3, 1.2, -1.9], fov: 66 }, { f: B.toolbox - L(10), pos: [0.3, 1.7, 0.9], target: [0.1, 1.5, -3.0], fov: 74 }, { f: 220, pos: [0.25, 1.7, 0.7], target: [0.1, 1.5, -3.0], fov: 72 }]) },
  { name: "vault", f0: L(12), place: "vault", cam: keyed([{ f: 0, pos: [0.3, 1.4, 0.9], target: [0.0, 1.1, -2.0], fov: 68 }, { f: B.handwritten - L(12), pos: [0.15, 1.35, 0.35], target: [0.0, 1.05, -2.0], fov: 64 }, { f: B.locked - L(12), pos: [0.5, 1.45, 1.0], target: [0.0, 1.3, -2.8], fov: 70 }, { f: B.armed - L(12), pos: [0.3, 1.4, 0.6], target: [0.0, 1.2, -2.2], fov: 68 }, { f: 230, pos: [0.25, 1.4, 0.45], target: [0.0, 1.2, -2.2], fov: 66 }]) },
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
/** is a spray can firing (0..1) */
export const sprayK = (name: string, F: number) => name === "hook" || name === "loop" ? 1
  : name === "tease" ? (F >= L(1) + 8 ? 1 : 0) : name === "missile" ? sm((F - B.sprays + 3) / 4)
  : name === "home" ? ((F >= B.doors - 4 && F < B.doors + 10) || (F >= B.bikes - 4 && F < B.bikes + 12) || F >= B.bolts - 4 ? 1 : 0) : 0;
/** how rusty the gear (hook/loop) or the missile skin still is: 1 = rusty, 0 = clean */
export const rustK = (name: string, F: number) => name === "hook" || name === "loop" ? 0.15 : name === "hangar" ? 1 : name === "missile" ? 1 - sm((F - B.sprays) / 40) : 1;
/** the failed flasks puff on each "fails" */
export const puffK = (i: number, F: number) => { const f = [B.fail1, B.fail2, B.fail3][i]; return F >= f - 2 && F < f + 22 ? sm((F - f + 2) / 6) * (1 - sm((F - f - 12) / 10)) : 0; };
export const glow40 = (F: number) => 0.35 * sm((F - B.but) / 6) + 0.65 * sm((F - B.works + 2) / 6);
export const boardText = (F: number) => F >= B.water - 2;
export const tallyN = (name: string, F: number) => name === "tally" ? Math.min(40, 36 + Math.floor((F - 72) / 8)) : name === "fails" ? 39 : name === "hook" || name === "loop" || name === "forty" ? 40 : 30;
export const vaultOpen = (F: number) => 1 - sm((F - B.locked) / 18);
export const HEADLINE = { text: "IT TOOK 40 TRIES", key: "40", f1: 72 };
