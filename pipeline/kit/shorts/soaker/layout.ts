// Super Soaker short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "bath" | "yard" | "jpl" | "garage" | "office";
export const PLACE_AT: Record<Place, [number, number]> = { bath: [0, 0], yard: [200, 0], jpl: [400, 0], garage: [600, 0], office: [800, 0] };
export type V = [number, number, number];

// ---------- BATH (1982, his home bathroom) ----------
export const SINK = { at: [-1.0, -2.05] as [number, number], top: 0.85 };
export const PUMP = { at: [-0.25, -2.1] as [number, number], w: 0.5, d: 0.4, h: 0.55 };   // the boxy heat pump on the floor beside the sink
export const VALVE: V = [-0.22, 0.8, -1.74];
export const MAN_B: [number, number] = [-0.2, -1.45];
export const MIRROR: V = [0.9, 1.3, -2.36];          // where the jet hits (the mirror over the tub, back wall right)
// ---------- YARD ----------
export const DAD_Y: [number, number] = [0.45, -2.3];
export const KID1: [number, number] = [-0.7, -1.2];
export const KID2: [number, number] = [1.0, -0.9];
export const KID3: [number, number] = [-1.5, -2.2];
export const POOL = { at: [1.9, -3.4] as [number, number], w: 2.2, d: 1.6 };
export const KID_S = 0.72;   // kids are drawn at 72 %
// ---------- JPL (clean room) ----------
export const CRAFT: V = [0.45, 0, -2.4];
export const MAN_J: [number, number] = [-0.25, -1.75];
// ---------- GARAGE (night) ----------
export const GBENCH = { at: [0, -2.0] as [number, number], w: 1.9, d: 0.7, top: 0.88 };
export const MAN_G: [number, number] = [0.05, -2.65];
export const CAN: V = [-1.5, 0.15, -1.2];   // the paint can the test shot hits
// ---------- OFFICE ----------
export const DESK = { at: [0, -2.1] as [number, number], w: 1.9, d: 0.75, top: 0.76 };
export const EXEC1: [number, number] = [-0.45, -2.8];
export const EXEC2: [number, number] = [0.45, -2.8];
export const MAN_O: [number, number] = [-0.75, -1.25];

// ---------- the beats (all from the word clock) ----------
export const B = {
  hooked: atW(0, "hooked"), sink: atW(0, "sink"), blasted: atW(0, "blasted"), room: atW(0, "room"),
  soaker1: atW(1, "soaker"), invented: atW(1, "invented"),
  y1982: at(2, 1), building: atW(2, "building"), water2: atW(2, "water"), freon: atW(2, "freon"),
  turns: atW(3, "turns"), nozzle: atW(3, "nozzle"), blast: atW(3, "blast"), across3: atW(3, "across"),
  that4: at(4, 0), squirt: atW(4, "squirt"),
  but: at(5, 0), weird: atW(5, "weird"),
  day: atW(6, "day"), rocket: atW(6, "rocket"), nasa: atW(6, "nasa"), jupiter: atW(6, "jupiter"),
  night: atW(7, "night"), builds: atW(7, "builds"), pipe: atW(7, "pipe"), plexiglas: atW(7, "plexiglas"), bottle: atW(7, "bottle"),
  toy: at(8, 0), pass: atW(8, "pass"), years: atW(8, "years"),
  finally: at(9, 0), yes: atW(9, "yes"), launches: atW(9, "launches"), power: atW(9, "power"),
  name: atW(10, "name"), super10: atW(10, "super"),
  old: at(11, 0), this11: atW(11, "this"), dribble: atW(11, "dribble"), blasts: atW(11, "blasts"), yard: atW(11, "yard"),
  kids: at(12, 0), soak: atW(12, "soak"), dad: atW(12, "dad"), america: atW(12, "america"),
  sells: atW(13, "sells"), billion: atW(13, "billion"),
  all: at(14, 0), nozzle14: atW(14, "nozzle"),
  rocket15: atW(15, "rocket"), lucky: atW(15, "lucky"), leak: atW(15, "leak"),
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
  { f: -110, pos: [0.06, 1.25, 0.05], target: [0.2, 1.3, -2.0], fov: 74 },
  { f: 0, pos: [0.05, 1.25, -0.08], target: [0.2, 1.3, -2.0], fov: 74 },
  { f: 80, pos: [0.03, 1.25, -0.25], target: [0.2, 1.3, -2.0], fov: 72 },
], [0.0, 0, -0.0015]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "bath", cam: hookCam },
  { name: "react", f0: 72, place: "bath", cam: keyed([{ f: 0, pos: [1.25, 1.45, -0.7], target: [-0.6, 1.0, -1.7], fov: 62 }, { f: 50, pos: [1.15, 1.42, -0.9], target: [-0.6, 1.0, -1.7], fov: 58 }]) },
  { name: "tease", f0: L(1), place: "yard", cam: keyed([{ f: 0, pos: [-1.6, 1.3, 1.0], target: [0.2, 0.9, -1.9], fov: 66 }, { f: 60, pos: [-1.3, 1.3, 0.7], target: [0.2, 0.9, -1.9], fov: 62 }]) },
  { name: "build", f0: L(2), place: "bath", cam: keyed([{ f: 0, pos: [0.85, 1.4, 0.5], target: [-0.3, 0.85, -1.9], fov: 64 }, { f: B.freon - L(2), pos: [0.65, 1.32, 0.05], target: [-0.3, 0.85, -1.9], fov: 60 }, { f: 160, pos: [0.6, 1.3, -0.05], target: [-0.3, 0.85, -1.9], fov: 60 }]) },
  { name: "valve", f0: L(3), place: "bath", cam: keyed([{ f: 0, pos: [-0.75, 1.05, -1.3], target: [-0.22, 0.82, -1.74], fov: 46 }, { f: 30, pos: [-0.71, 1.02, -1.35], target: [-0.22, 0.82, -1.74], fov: 44 }], [0, 0, 0]) },
  { name: "jet", f0: B.blast - 3, place: "bath", cam: keyed([{ f: 0, pos: [-0.3, 1.45, 1.35], target: [0.25, 1.1, -1.9], fov: 76 }, { f: B.that4 - B.blast, pos: [-0.35, 1.4, 0.7], target: [-0.3, 1.1, -1.8], fov: 66 }, { f: 140, pos: [-0.38, 1.4, 0.55], target: [-0.35, 1.1, -1.8], fov: 64 }]) },
  // the second hook: a whip into the clean room on "But that's not the weird part"
  { name: "jpl", f0: L(5), place: "jpl", cam: keyed([{ f: 0, pos: [1.6, 1.5, 0.6], target: [1.9, 1.3, -2.0], fov: 70, roll: 8 }, { f: 9, pos: [0.0, 1.45, 0.9], target: [0.05, 1.2, -2.2], fov: 68 }, { f: B.nasa - L(5), pos: [-0.05, 1.4, 0.4], target: [0.05, 1.2, -2.2], fov: 64 }, { f: 200, pos: [-0.05, 1.4, 0.25], target: [0.05, 1.2, -2.2], fov: 62 }]) },
  { name: "garage", f0: L(7), place: "garage", cam: keyed([{ f: 0, pos: [0.6, 1.4, -0.4], target: [-0.05, 1.0, -2.4], fov: 62 }, { f: B.bottle - L(7), pos: [0.45, 1.35, -0.7], target: [-0.1, 1.0, -2.4], fov: 58 }, { f: 160, pos: [0.4, 1.35, -0.75], target: [-0.15, 1.0, -2.4], fov: 58 }]) },
  { name: "office", f0: L(8), place: "office", cam: keyed([{ f: 0, pos: [0.6, 1.45, 1.1], target: [-0.3, 1.05, -2.2], fov: 72 }, { f: B.yes - L(8), pos: [0.35, 1.42, 0.8], target: [-0.45, 1.05, -2.1], fov: 70 }, { f: B.name - L(8), pos: [0.35, 1.35, 0.45], target: [-0.4, 1.0, -1.9], fov: 68 }, { f: 260, pos: [0.33, 1.35, 0.38], target: [-0.4, 1.0, -1.9], fov: 66 }]) },
  { name: "dribble", f0: L(11), place: "yard", cam: keyed([{ f: 0, pos: [1.65, 0.95, 0.2], target: [1.0, 0.72, -0.8], fov: 54 }, { f: 45, pos: [1.62, 0.94, 0.14], target: [1.0, 0.72, -0.8], fov: 52 }]) },
  { name: "yard", f0: B.this11 - 1, place: "yard", cam: keyed([{ f: 0, pos: [-1.5, 1.35, 1.2], target: [0.2, 0.95, -2.0], fov: 70 }, { f: B.kids - B.this11, pos: [-0.45, 1.6, 1.6], target: [0.15, 0.9, -2.0], fov: 76 }, { f: B.billion - B.this11, pos: [-0.3, 1.4, 0.5], target: [0.35, 1.0, -2.2], fov: 62 }, { f: 260, pos: [-0.2, 1.4, 0.3], target: [0.4, 1.0, -2.2], fov: 60 }]) },
  { name: "nozzle", f0: L(14), place: "bath", cam: keyed([{ f: 0, pos: [0.55, 1.35, 0.05], target: [-0.2, 1.05, -1.5], fov: 58 }, { f: 60, pos: [0.5, 1.33, -0.05], target: [-0.2, 1.05, -1.5], fov: 56 }]) },
  { name: "loop", f0: L(15), place: "bath", cam: (u) => hookCam(u - (FRAMES - L(15))) },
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
/** is water flowing, and how strong (0..1): the jet in the bath, the kids' guns in the yard, the garage test shot */
export const bathJet = (name: string, F: number) => name === "hook" || name === "react" || name === "loop" ? 1 : name === "jet" ? sm((F - B.blast + 2) / 5) : 0;
export const garageShot = (F: number) => F >= B.bottle + 4 && F < B.bottle + 40 ? sm((F - B.bottle - 4) / 4) : 0;
export const yardJet = (who: "kid1" | "kid3", name: string, F: number) => name === "tease" ? (who === "kid1" ? sm((F - L(1) - 6) / 5) : 0) : name === "yard" ? (who === "kid1" ? sm((F - B.blasts + 3) / 5) : sm((F - B.kids) / 6)) : 0;
export const dadWet = (F: number) => sm((F - B.blasts) / 30);
export const calYear = (F: number) => F < B.years ? 1983 : Math.min(1989, 1983 + Math.floor((F - B.years) / 4));
export const boxName = (F: number) => F < B.launches ? "" : F < B.name + 4 ? "POWER DRENCHER" : "SUPER SOAKER";
export const HEADLINE = { text: "A ROCKET SCIENTIST'S BATHROOM LEAK", key: "LEAK", f1: 72 };
