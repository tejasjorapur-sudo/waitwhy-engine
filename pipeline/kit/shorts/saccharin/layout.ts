// Saccharin short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "dining" | "lab" | "bath" | "factory" | "shop" | "oval";
export const PLACE_AT: Record<Place, [number, number]> = { dining: [0, 0], lab: [200, 0], bath: [400, 0], factory: [600, 0], shop: [800, 0], oval: [1000, 0] };
export type V = [number, number, number];

// ---------- DINING (his rented room, 1879) ----------
export const TABLE = { at: [0, -2.0] as [number, number], w: 1.4, d: 0.8, top: 0.8 };
export const FAHL_D: [number, number] = [0.05, -2.75];
export const PLATE: V = [-0.15, 0.8, -1.9];
// ---------- LAB (Johns Hopkins) ----------
export const BENCH = { at: [0, -2.0] as [number, number], w: 2.2, d: 0.7, top: 0.9 };
export const FAHL_L: [number, number] = [0.0, -2.65];
export const REMSEN: [number, number] = [1.5, -2.3];
export const TAR: V = [-0.55, 0.9, -2.05];
export const BEAKERS: V[] = [[-0.15, 0.9, -1.85], [0.02, 0.9, -1.85], [0.19, 0.9, -1.85], [0.36, 0.9, -1.85], [0.53, 0.9, -1.85], [0.7, 0.9, -1.85]];
export const SWEET_I = 3;
// ---------- BATH ----------
export const TUB = { at: [0.1, -2.3] as [number, number], w: 1.5, d: 0.7, h: 0.55 };
export const FAHL_B: [number, number] = [-0.25, -1.45];
// ---------- FACTORY ----------
export const FAHL_F: [number, number] = [0.0, -2.2];
// ---------- SHOP (wartime) ----------
export const COUNTER = { at: [0.1, -1.9] as [number, number], w: 2.0, d: 0.6, top: 0.95 };
export const CLERK: [number, number] = [0.15, -2.55];
export const BUYERS: [number, number][] = [[-0.8, -1.1], [0.95, -1.05]];
// ---------- OVAL (the president's office) ----------
export const DESK = { at: [0, -2.0] as [number, number], w: 1.7, d: 0.75, top: 0.8 };
export const PRES: [number, number] = [0.05, -2.75];
export const CUP: V = [0.25, 0.8, -2.15];

// ---------- the beats (all from the word clock) ----------
export const B = {
  bit: atW(0, "bit"), roll: atW(0, "roll"), tasted: atW(0, "tasted"), candy: atW(0, "candy"), sweet0: atW(0, "sweet"), hands: atW(0, "hands"),
  saccharin1: atW(1, "saccharin"), invented: atW(1, "invented"),
  y1879: at(2, 1), constantin: atW(2, "constantin"), studies: atW(2, "studies"), tar2: atW(2, "tar"), hopkins: atW(2, "hopkins"),
  black: atW(3, "black"), sticky: atW(3, "sticky"), smelly: atW(3, "smelly"),
  night: atW(4, "night"), bread: atW(4, "bread"), sweet4: atW(4, "sweet"), thumb: atW(4, "thumb"),
  but: at(5, 0), weird: atW(5, "weird"),
  runs: atW(6, "runs"), tastes: atW(6, "tastes"), everything: atW(6, "everything"), beaker1: at(6, 11), beaker2: at(6, 13),
  hundreds: atW(7, "hundreds"), sweeter: atW(7, "sweeter"), sugar7: atW(7, "sugar"),
  pinch: atW(8, "pinch"), bathtub: atW(8, "bathtub"),
  patents: atW(9, "patents"), leaves: atW(9, "leaves"), name: atW(9, "name"),
  remsen: atW(10, "remsen"), furious: atW(10, "furious"),
  scoundrel: atW(11, "scoundrel"),
  factory: atW(12, "factory"), rich: atW(12, "rich"),
  war: atW(13, "war"), sugar13: atW(13, "sugar"), short: atW(13, "short"), saccharin13: atW(13, "saccharin"), everywhere: atW(13, "everywhere"),
  president: atW(14, "president"), roosevelt: atW(14, "roosevelt"), uses: atW(14, "uses"),
  genius: atW(15, "genius"), lucky: atW(15, "lucky"), taster: atW(15, "taster"),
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
  { f: -110, pos: [0.25, 1.4, -0.55], target: [0.05, 1.25, -2.6], fov: 60 },
  { f: 0, pos: [0.22, 1.4, -0.72], target: [0.05, 1.25, -2.6], fov: 60 },
  { f: 80, pos: [0.2, 1.4, -0.84], target: [0.05, 1.25, -2.6], fov: 58 },
], [0.0, 0, -0.0012]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "dining", cam: hookCam },
  // insert: his hand, glittering with the chemical
  { name: "hands", f0: 72, place: "dining", cam: keyed([{ f: 0, pos: [-0.2, 1.32, -1.45], target: [0.22, 1.15, -2.35], fov: 42 }, { f: 60, pos: [-0.17, 1.32, -1.52], target: [0.22, 1.15, -2.35], fov: 40 }]) },
  { name: "title", f0: L(1), place: "lab", cam: keyed([{ f: 0, pos: [0.8, 1.55, 0.1], target: [-0.2, 1.2, -2.4], fov: 68 }, { f: 55, pos: [0.72, 1.52, -0.1], target: [-0.2, 1.2, -2.4], fov: 64 }]) },
  { name: "work", f0: L(2), place: "lab", cam: keyed([{ f: 0, pos: [-0.9, 1.45, -0.9], target: [-0.2, 1.1, -2.5], fov: 60 }, { f: B.black - L(2), pos: [-1.0, 1.75, -0.95], target: [-0.3, 1.1, -2.4], fov: 56 }, { f: 200, pos: [-0.98, 1.75, -1.02], target: [-0.3, 1.1, -2.4], fov: 56 }], [0.0006, 0, -0.0005]) },
  { name: "dinner", f0: L(4), place: "dining", cam: keyed([{ f: 0, pos: [0.9, 1.45, -0.6], target: [0.0, 1.15, -2.6], fov: 60 }, { f: B.thumb - L(4), pos: [0.65, 1.42, -1.0], target: [0.0, 1.25, -2.6], fov: 54 }, { f: 80, pos: [0.6, 1.42, -1.1], target: [0.0, 1.25, -2.6], fov: 52 }]) },
  // the second hook: a whip into the lab on "But that's not the weird part"; he tastes the beakers
  { name: "whip", f0: L(5), place: "lab", cam: keyed([{ f: 0, pos: [1.3, 1.5, -0.4], target: [2.4, 1.4, -2.2], fov: 62, roll: -8 }, { f: 9, pos: [0.4, 1.5, -0.5], target: [0.25, 1.15, -2.4], fov: 62 }, { f: B.beaker1 - L(5), pos: [0.35, 1.45, -0.75], target: [0.25, 1.15, -2.4], fov: 58 }, { f: 190, pos: [0.33, 1.45, -0.85], target: [0.25, 1.15, -2.4], fov: 56 }], [0.0006, 0, -0.0005]) },
  { name: "sweet", f0: L(7), place: "lab", cam: keyed([{ f: 0, pos: [0.85, 1.45, -1.05], target: [-0.05, 1.3, -2.6], fov: 52 }, { f: 66, pos: [0.8, 1.45, -1.15], target: [-0.05, 1.3, -2.6], fov: 48 }]) },
  { name: "bath", f0: L(8), place: "bath", cam: keyed([{ f: 0, pos: [0.8, 1.5, 0.4], target: [-0.35, 0.95, -1.9], fov: 66 }, { f: 60, pos: [0.72, 1.48, 0.25], target: [-0.35, 0.95, -1.9], fov: 64 }]) },
  { name: "patent", f0: L(9), place: "lab", cam: keyed([{ f: 0, pos: [-0.05, 1.5, -0.5], target: [0.05, 1.3, -2.65], fov: 60 }, { f: 60, pos: [0.0, 1.5, -0.5], target: [0.1, 1.3, -2.65], fov: 60 }, { f: B.remsen - L(9), pos: [1.0, 1.5, -0.35], target: [1.45, 1.35, -2.4], fov: 62 }, { f: B.scoundrel - L(9), pos: [1.05, 1.5, -0.7], target: [1.5, 1.4, -2.4], fov: 58 }, { f: 190, pos: [1.05, 1.5, -0.76], target: [1.5, 1.4, -2.4], fov: 57 }], [0.0006, 0, -0.0005]) },
  { name: "rich", f0: L(12), place: "factory", cam: keyed([{ f: 0, pos: [-0.8, 1.6, 0.6], target: [0.1, 1.4, -2.6], fov: 70 }, { f: B.rich - L(12), pos: [-0.4, 1.45, -0.2], target: [0.05, 1.25, -2.4], fov: 60 }, { f: 80, pos: [-0.38, 1.45, -0.3], target: [0.05, 1.25, -2.4], fov: 58 }]) },
  { name: "war", f0: L(13), place: "shop", cam: keyed([{ f: 0, pos: [0.15, 1.5, 0.9], target: [0.1, 1.4, -3.0], fov: 68 }, { f: B.saccharin13 - L(13), pos: [0.15, 1.4, 0.65], target: [0.05, 1.1, -2.0], fov: 64 }, { f: 110, pos: [0.13, 1.4, 0.55], target: [0.05, 1.1, -2.0], fov: 62 }]) },
  { name: "pres", f0: L(14), place: "oval", cam: keyed([{ f: 0, pos: [-0.6, 1.4, -0.4], target: [0.1, 1.2, -2.5], fov: 60 }, { f: 30, pos: [-0.25, 1.5, -0.75], target: [0.15, 1.1, -2.45], fov: 62 }, { f: 72, pos: [-0.24, 1.5, -0.8], target: [0.15, 1.1, -2.45], fov: 60 }]) },
  { name: "loop", f0: L(15), place: "dining", cam: (u) => hookCam(u - (FRAMES - L(15))) },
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
/** sparkle strength around his hand/mouth (0..1) */
export const sparkK = (name: string, F: number) => name === "hook" || name === "loop" || name === "hands" ? 1 : name === "dinner" ? sm((F - B.sweet4 + 2) / 6) : name === "sweet" ? sm((F - B.sweeter + 4) / 6) : name === "bath" ? sm((F - B.pinch) / 8) : 0;
/** which beaker he is tasting in the whip shot (−1 none) */
export const tasting = (F: number) => F < B.tastes ? -1 : Math.min(5, Math.floor((F - B.tastes) / 18));
/** bubbles in the tar pot */
export const tarK = (F: number) => 0.5 + 0.5 * Math.sin(F * 0.3);
/** the coin pile in the factory and the empty-shelf sign in the shop */
export const coinsK = (F: number) => sm((F - B.rich + 4) / 14);
/** the tablet drops into the president's cup */
export const tabletK = (F: number) => sm((F - B.uses + 22) / 18);
export const HEADLINE = { text: "HIS HANDS WERE SWEET", key: "SWEET", f1: 72 };
