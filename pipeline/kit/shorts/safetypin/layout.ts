// Safety pin short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "shop" | "office" | "vault" | "store";
export const PLACE_AT: Record<Place, [number, number]> = { shop: [0, 0], office: [200, 0], vault: [400, 0], store: [600, 0] };
export type V = [number, number, number];

// ---------- SHOP (Walter's workshop, New York 1849) ----------
export const BENCH = { at: [0, -2.0] as [number, number], w: 1.4, d: 0.6, top: 0.85 };
export const WALTER: [number, number] = [0.05, -2.75];
export const DRAFT: [number, number] = [-1.55, -1.15];
export const SPOOL: V = [-0.45, 0.85, -1.95];
export const MACHINE: V = [0.05, 0.85, -2.05];
// ---------- OFFICE (the sale) ----------
export const DESK = { at: [0, -2.0] as [number, number], w: 1.6, d: 0.75, top: 0.78 };
export const WALTER_O: [number, number] = [-0.35, -2.75];
export const BUYER: [number, number] = [0.72, -2.78];
// ---------- VAULT (other people's millions) ----------
export const PILE = { at: [0.45, -2.6] as [number, number], r: 0.75, h: 0.55 };
export const BUYER_V: [number, number] = [-0.55, -2.35];
// ---------- STORE (the other man's sewing machines) ----------
export const COUNTER = { at: [0, -2.0] as [number, number], w: 1.8, d: 0.6, top: 0.9 };
export const RIVAL: [number, number] = [0.1, -2.75];

// ---------- the beats (all from the word clock) ----------
export const B = {
  twisted: atW(0, "twisted"), wire0: atW(0, "wire"), three0: atW(0, "three"), hours: atW(0, "hours"), paid: atW(0, "paid"), fifteen0: atW(0, "fifteen"), debt: atW(0, "debt"),
  york: atW(1, "york"), y1849: atW(1, "1849"), draftsman: atW(1, "draftsman"), wants: atW(1, "wants"), bucks1: atW(1, "bucks"),
  pay: atW(2, "pay"), walter2: atW(2, "walter"),
  grabs: atW(3, "grabs"), wire3: atW(3, "wire"), twists: atW(3, "twists"), fast: atW(3, "fast"), fingers: atW(3, "fingers"), smoke: atW(3, "smoke"),
  spring: atW(4, "spring"), coil: atW(4, "coil"), hood: atW(4, "hood"), other4: atW(4, "other"),
  safety: atW(5, "safety"), pin5: atW(5, "pin"),
  but: at(6, 0), weird: atW(6, "weird"),
  sells: atW(7, "sells"), patent7: atW(7, "patent"), four7: atW(7, "four"), dollars: atW(7, "dollars"),
  pays: atW(8, "pays"), fifteen8: atW(8, "fifteen"), keeps: atW(8, "keeps"), eighty: atW(8, "eighty"),
  four9: atW(9, "four"), bucks9: atW(9, "bucks"), rich9: atW(9, "rich"),
  meanwhile: atW(10, "meanwhile"), pin10: atW(10, "pin"), people: atW(10, "people"), millions: atW(10, "millions"),
  wasnt: atW(11, "wasn't"), missed: atW(11, "missed"), fortune: atW(11, "fortune"),
  years: atW(12, "years"), built: atW(12, "built"), sewing: atW(12, "sewing"), machines: atW(12, "machines"),
  never13: atW(13, "never"), patented13: atW(13, "patented"),
  another: atW(14, "another"), patented14: atW(14, "patented"), rich14: atW(14, "rich"), instead: atW(14, "instead"),
  never15: atW(15, "never"), rich15: atW(15, "rich"),
  genius: atW(16, "genius"), worst: atW(16, "worst"), businessman: atW(16, "businessman"),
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
  { f: -110, pos: [0.3, 1.42, -0.62], target: [0.08, 1.25, -2.6], fov: 58 },
  { f: 0, pos: [0.27, 1.42, -0.8], target: [0.08, 1.25, -2.6], fov: 58 },
  { f: 70, pos: [0.25, 1.42, -0.92], target: [0.08, 1.25, -2.6], fov: 56 },
], [0.0, 0, -0.0012]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
const slow: V = [0.0006, 0, -0.0005];
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "shop", cam: hookCam },
  // insert: the pin in his fingers, close
  { name: "insert", f0: 62, place: "shop", cam: keyed([{ f: 0, pos: [0.42, 1.45, -1.78], target: [-0.19, 1.4, -2.245], fov: 40 }, { f: 74, pos: [0.4, 1.45, -1.82], target: [-0.19, 1.4, -2.245], fov: 38 }], slow) },
  // the draftsman at the door, from the other side of the room
  { name: "door", f0: L(1), place: "shop", cam: keyed([{ f: 0, pos: [1.25, 1.62, -2.25], target: [-1.5, 1.4, -1.7], fov: 62 }, { f: B.pay - L(1), pos: [0.95, 1.55, -2.1], target: [-1.5, 1.35, -1.7], fov: 56 }, { f: 160, pos: [0.9, 1.55, -2.08], target: [-1.5, 1.35, -1.7], fov: 55 }], slow) },
  { name: "twist", f0: L(3), place: "shop", cam: keyed([{ f: 0, pos: [-0.75, 1.55, -0.4], target: [0.05, 1.12, -2.45], fov: 58 }, { f: B.fingers - L(3), pos: [-0.4, 1.45, -1.2], target: [-0.02, 1.12, -2.55], fov: 55 }, { f: 125, pos: [-0.37, 1.43, -1.27], target: [-0.02, 1.12, -2.55], fov: 55 }], slow) },
  // the pin on the bench, hero close-up: the coil, the hood, it snaps shut
  { name: "pin", f0: L(4), place: "shop", cam: keyed([{ f: 0, pos: [0.42, 1.48, -1.22], target: [0.13, 0.86, -1.83], fov: 46 }, { f: B.safety - L(4), pos: [0.38, 1.43, -1.3], target: [0.13, 0.86, -1.83], fov: 44 }, { f: 120, pos: [0.37, 1.42, -1.32], target: [0.13, 0.86, -1.83], fov: 43 }]) },
  // the second hook: a whip into the office; the sale
  { name: "sells", f0: L(6), place: "office", cam: keyed([{ f: 0, pos: [1.4, 1.5, -0.4], target: [2.4, 1.4, -2.2], fov: 62, roll: -8 }, { f: 6, pos: [0.2, 1.55, 0.2], target: [0.15, 1.25, -2.7], fov: 64 }, { f: B.pays - L(6), pos: [0.2, 1.5, 0.05], target: [0.15, 1.2, -2.7], fov: 62 }, { f: 200, pos: [0.2, 1.5, 0.15], target: [0.15, 1.2, -2.7], fov: 62 }], slow) },
  { name: "rich", f0: L(9), place: "office", cam: keyed([{ f: 0, pos: [-1.0, 1.45, -1.3], target: [-0.3, 1.38, -2.75], fov: 54 }, { f: 52, pos: [-0.92, 1.45, -1.45], target: [-0.3, 1.38, -2.75], fov: 52 }]) },
  { name: "millions", f0: L(10), place: "vault", cam: keyed([{ f: 0, pos: [0.0, 1.5, 0.6], target: [-0.1, 1.15, -2.5], fov: 72 }, { f: B.millions - L(10), pos: [-0.1, 1.45, 0.35], target: [-0.1, 1.2, -2.5], fov: 68 }, { f: 110, pos: [-0.1, 1.45, 0.35], target: [-0.1, 1.2, -2.5], fov: 68 }]) },
  // the flashback: years earlier, the sewing machine on the same bench
  { name: "machine", f0: L(11), place: "shop", cam: keyed([{ f: 0, pos: [0.9, 1.55, -0.2], target: [0.0, 1.05, -2.3], fov: 64 }, { f: B.sewing - L(11), pos: [0.7, 1.4, -0.95], target: [0.05, 1.0, -2.2], fov: 54 }, { f: B.never13 - L(11), pos: [0.65, 1.42, -1.0], target: [0.05, 1.2, -2.6], fov: 54 }, { f: 205, pos: [0.62, 1.42, -1.08], target: [0.05, 1.2, -2.6], fov: 53 }], slow) },
  { name: "rival", f0: L(14), place: "store", cam: keyed([{ f: 0, pos: [-0.5, 1.5, 0.3], target: [0.1, 1.2, -2.5], fov: 66 }, { f: 80, pos: [-0.42, 1.48, 0.0], target: [0.1, 1.2, -2.5], fov: 63 }]) },
  { name: "broke", f0: L(15), place: "shop", cam: keyed([{ f: 0, pos: [-1.1, 1.3, -1.0], target: [0.05, 1.3, -2.75], fov: 56 }, { f: 50, pos: [-1.02, 1.3, -1.12], target: [0.05, 1.3, -2.75], fov: 54 }]) },
  { name: "loop", f0: L(16), place: "shop", cam: (u) => hookCam(u - (FRAMES - L(16))) },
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
export const hookU = (name: string, F: number) => name === "loop" ? F - FRAMES : F;
/** the pin is clasped (0 open .. 1 shut) */
export const clasp = (F: number, name: string) => name === "pin" ? sm((F - B.safety + 2) / 6) : 1;
/** smoke from his fingers in the twist shot */
export const smokeK = (F: number) => sm((F - B.fingers) / 10) * (1 - sm((F - B.smoke - 30) / 20));
/** the patent paper on the desk, the money passed over */
export const moneyK = (F: number) => sm((F - B.sells - 4) / 12);
/** coins thrown up in the vault */
export const throwK = (F: number) => sm((F - B.millions + 10) / 12);
/** the needle of the old sewing machine (0..1 down) */
export const needleK = (F: number) => 0.5 + 0.5 * Math.sin(F * 0.9);
/** where the money changes hands (m, office-local) */
export const HANDOFF: V = [0.2, 1.0, -2.6];
export const HEADLINE = { text: "MADE TO PAY A DEBT", key: "DEBT", f1: 62 };
