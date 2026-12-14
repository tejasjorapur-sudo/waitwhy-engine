// Pacemaker short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "square" | "shop" | "ward" | "barn" | "surgery";
export const PLACE_AT: Record<Place, [number, number]> = { square: [0, 0], shop: [200, 0], ward: [400, 0], barn: [600, 0], surgery: [800, 0] };

// ---------- SQUARE (the hook: a crowd, every chest ticking) ----------
export const ENG_Q: [number, number] = [0.0, -1.6];
export const CROWD = { rows: 6, cols: 9, x0: -3.2, dx: 0.8, z0: -3.1, dz: -0.9 };
// ---------- SHOP (1956 workshop) ----------
export const BENCH = { at: [0, -1.9] as [number, number], w: 2.0, d: 0.75, top: 0.9 };
export const ENG_S: [number, number] = [0.0, -2.55];
export const BOX: [number, number, number] = [0.1, 0.9, -1.8];
export const BIN: [number, number, number] = [-0.65, 0.9, -1.75];
export const TRASH: [number, number] = [0.75, -1.35];
export const SHOP_H = 3.0;
// ---------- WARD (1950s hospital) ----------
export const CART = { at: [0.35, -2.2] as [number, number], w: 0.7, d: 0.5, h: 1.05 };
export const PATIENT_AT: [number, number] = [-0.45, -2.0];
export const JANITOR_AT: [number, number] = [1.25, -2.3];
export const SOCKET: [number, number, number] = [1.2, 0.35, -2.94];
// ---------- BARN ----------
export const ENG_B: [number, number] = [-0.2, -1.4];
export const TABLE = { at: [0.2, -2.3] as [number, number], w: 2.6, d: 0.8, top: 0.85 };
export const UNITS = 50;
// ---------- SURGERY ----------
export const OPT = { at: [0.0, -2.0] as [number, number], w: 2.0, l: 0.8, top: 0.9 };   // the table runs along x, the patient's head at +x
export const DOCS: [number, number][] = [[-0.05, -2.72], [0.75, -2.72]];

// ---------- the beats (all from the word clock) ----------
export const B = {
  grabbed: atW(0, "grabbed"), wrong0: atW(0, "wrong"), built: atW(0, "built"), ticking: atW(0, "ticking"), millions: atW(0, "millions"), chests: atW(0, "chests"),
  pacemaker: atW(1, "pacemaker"), invented: atW(1, "invented"),
  engineer: atW(2, "engineer"), box2: atW(2, "box"), record: atW(2, "record"), heartbeats: atW(2, "heartbeats"),
  reaches: atW(3, "reaches"), bin: atW(3, "bin"), resistor: atW(3, "resistor"), wrong3: atW(3, "wrong"),
  switches: atW(4, "switches"), box4: atW(4, "box"), pulse: atW(4, "pulse"),
  blip1: at(5, 0), pause1: at(5, 1), blip2: at(5, 2), pause2: at(5, 3),
  human: atW(6, "human"), heart6: atW(6, "heart"),
  wait: at(7, 0), could: atW(7, "could"), heart7: atW(7, "heart"),
  back: at(8, 0), big: atW(8, "big"), plugged: atW(8, "plugged"), wall: atW(8, "wall"),
  pull: at(9, 0), plug: atW(9, "plug"), trouble: atW(9, "trouble"),
  takes: atW(10, "takes"), thousand: atW(10, "thousand"), savings: atW(10, "savings"), barn: atW(10, "barn"),
  fifty: atW(11, "fifty"), hand: atW(11, "hand"), sealed: atW(11, "sealed"),
  goes: atW(12, "goes"), chest12: atW(12, "chest"), seventy: atW(12, "seventy"),
  end: atW(13, "end"), ten: atW(13, "ten"),
  thrown: atW(14, "thrown"), away: atW(14, "away"),
  lucky: atW(15, "lucky"), fumble: atW(15, "fumble"), genius: atW(15, "genius"),
};

// ---------- props as pure functions ----------
export const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
/** the heartbeat clock: one blip every 30 f (60 bpm), a 6 f flash. In the pulse shot the blips land on the words "Blip". */
export const beatK = (F: number, ph = 0) => { const u = ((F + ph) % 30 + 30) % 30; return u < 6 ? 1 - u / 6 : 0; };
export const boxBlip = (F: number) => { if (F < B.pulse - 2) return 0; const near = [B.pulse, B.blip1, B.blip2, B.blip2 + (B.blip2 - B.blip1), B.blip2 + 2 * (B.blip2 - B.blip1)].map((b) => F - b).filter((u) => u >= 0 && u < 8);
  return near.length ? 1 - Math.min(...near) / 8 : 0; };
/** fifty units: they appear on the barn table one by one over "He builds fifty of them by hand" */
export const unitsShown = (F: number) => Math.round(UNITS * sm((F - B.fifty + 4) / (B.sealed + 10 - B.fifty + 4)));
/** the plug pops out of the wall on "plug" */
export const plugOut = (F: number) => sm((F - B.plug + 2) / 5);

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
  { f: -110, pos: [0.0, 1.45, 0.9], target: [0.0, 1.25, -3.0], fov: 66 },
  { f: B.millions - 6, pos: [0.0, 1.45, 0.75], target: [0.0, 1.25, -3.0], fov: 66 },
  { f: B.chests + 6, pos: [0.0, 1.9, 1.5], target: [0.0, 1.1, -4.0], fov: 74 },
  { f: B.pacemaker, pos: [0.0, 1.35, 0.1], target: [0.0, 1.15, -1.6], fov: 54 },
  { f: 300, pos: [0.0, 1.35, 0.05], target: [0.0, 1.15, -1.6], fov: 54 },
], [0.0012, 0, -0.001]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "square", cam: hookCam },
  { name: "build", f0: L(2), place: "shop", cam: keyed([{ f: 0, pos: [1.6, 1.5, 0.4], target: [-0.1, 1.15, -2.3], fov: 66 }, { f: 110, pos: [1.3, 1.45, 0.1], target: [-0.1, 1.1, -2.3], fov: 62 }]) },
  { name: "bin", f0: L(3), place: "shop", cam: keyed([{ f: 0, pos: [-1.0, 1.7, -0.7], target: [-0.4, 1.1, -2.0], fov: 60 }, { f: 70, pos: [-0.95, 1.65, -0.8], target: [-0.4, 1.1, -2.0], fov: 58 }]) },
  { name: "pulse", f0: L(4), place: "shop", cam: keyed([{ f: 0, pos: [0.6, 1.4, -0.55], target: [0.0, 1.2, -2.3], fov: 62 }, { f: B.blip1 - L(4), pos: [0.35, 1.25, -0.9], target: [0.1, 1.0, -1.85], fov: 52 }, { f: B.human - L(4), pos: [0.3, 1.3, -0.75], target: [0.05, 1.15, -2.2], fov: 58 }, { f: 200, pos: [0.25, 1.3, -0.85], target: [0.05, 1.15, -2.2], fov: 56 }]) },
  { name: "idea", f0: L(7), place: "shop", cam: keyed([{ f: 0, pos: [-0.6, 1.3, -0.95], target: [0.0, 1.2, -2.55], fov: 54 }, { f: 40, pos: [-0.55, 1.28, -1.05], target: [0.0, 1.2, -2.55], fov: 52 }]) },
  { name: "ward", f0: L(8), place: "ward", cam: keyed([{ f: 0, pos: [1.0, 1.4, 0.2], target: [-0.1, 1.0, -2.3], fov: 62 }, { f: 90, pos: [0.9, 1.38, 0.0], target: [-0.1, 0.95, -2.3], fov: 60 }]) },
  { name: "plug", f0: L(9), place: "ward", cam: keyed([{ f: 0, pos: [-0.3, 1.35, -0.3], target: [1.0, 0.8, -2.5], fov: 66 }, { f: B.trouble - L(9), pos: [-0.2, 1.35, 0.1], target: [0.45, 0.9, -2.35], fov: 74 }, { f: 120, pos: [-0.35, 1.4, 0.9], target: [0.35, 0.9, -2.3], fov: 76 }]) },
  { name: "barn", f0: L(10), place: "barn", cam: keyed([{ f: 0, pos: [0.6, 1.5, 1.4], target: [-0.1, 1.2, -1.8], fov: 64 }, { f: 120, pos: [0.4, 1.45, 0.9], target: [-0.1, 1.2, -1.8], fov: 60 }]) },
  { name: "fifty", f0: L(11), place: "barn", cam: keyed([{ f: 0, pos: [-1.4, 1.5, -1.3], target: [0.6, 0.85, -2.35], fov: 56 }, { f: 120, pos: [-0.9, 1.45, -1.35], target: [1.0, 0.85, -2.35], fov: 58 }]) },
  { name: "surgery", f0: L(12), place: "surgery", cam: keyed([{ f: 0, pos: [0.35, 1.7, 0.35], target: [0.35, 1.1, -2.3], fov: 62 }, { f: B.end - L(12), pos: [0.25, 1.75, 0.1], target: [0.2, 1.35, -2.5], fov: 64 }, { f: 220, pos: [0.15, 1.8, 0.25], target: [0.1, 1.55, -2.8], fov: 68 }]) },
  { name: "trash", f0: L(14), place: "shop", cam: keyed([{ f: 0, pos: [-1.0, 1.45, 0.7], target: [0.45, 0.95, -1.6], fov: 62 }, { f: 40, pos: [-0.95, 1.45, 0.6], target: [0.45, 0.95, -1.6], fov: 60 }]) },
  { name: "loop", f0: L(15), place: "square", cam: (u) => hookCam(u - (FRAMES - L(15))) },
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
