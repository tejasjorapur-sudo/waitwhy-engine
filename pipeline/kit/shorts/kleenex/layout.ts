// Kleenex short · LAYOUT: everything about WHERE things are and WHEN, as plain numbers and pure functions (no three.js, no browser).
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
export type Place = "vanity" | "mill" | "aid" | "stock" | "office" | "street";
export const PLACE_AT: Record<Place, [number, number]> = { vanity: [0, 0], mill: [200, 0], aid: [400, 0], stock: [600, 0], office: [800, 0], street: [1000, 0] };
export type V = [number, number, number];

// ---------- VANITY (her dressing room, 1924) ----------
export const VAN = { at: [0, -2.0] as [number, number], w: 1.3, d: 0.7, top: 0.78 };
export const HER: [number, number] = [0.05, -2.75];
export const BOX: V = [0.32, 0.78, -2.2];
export const JAR: V = [-0.35, 0.78, -1.85];
// ---------- MILL (WWI, crepe paper) ----------
export const ROLLER = { at: [0, -1.9] as [number, number], w: 1.5, d: 0.6, y: 0.5, r: 0.24 };
export const WORKER: [number, number] = [0.1, -2.75];
// ---------- AID tent ----------
export const SOLDIER: [number, number] = [-0.4, -2.45];
export const NURSE: [number, number] = [0.45, -2.35];
// ---------- STOCK (the warehouse) ----------
export const BALES = { z0: -3.3, z1: -2.6 };
export const CLERK: [number, number] = [0.0, -1.9];
// ---------- OFFICE ----------
export const DESK = { at: [0, -2.0] as [number, number], w: 1.6, d: 0.75, top: 0.78 };
export const BOSS: [number, number] = [0.05, -2.75];
// ---------- STREET ----------
export const MAN: [number, number] = [0.0, -2.4];
export const WALKERS: [number, number][] = [[-0.85, -2.9], [0.9, -2.9]];
export const BIN: V = [0.55, 0, -2.05];

// ---------- the beats (all from the word clock) ----------
export const B = {
  wiped: atW(0, "wiped"), makeup0: atW(0, "makeup"), gas0: atW(0, "gas"), mask0: atW(0, "mask"), filter: atW(0, "filter"), well: atW(0, "well"), almost: atW(0, "almost"),
  kleenex1: atW(1, "kleenex"), invented: atW(1, "invented"),
  war2: atW(2, "war"), cotton: atW(2, "cotton"), short2: atW(2, "short"), kimberly: atW(2, "kimberly"), crepe: atW(2, "crepe"), paper2: atW(2, "paper"), cellucotton: atW(2, "cellucotton"),
  bandages: atW(3, "bandages"), filters3: atW(3, "filters"), masks3: atW(3, "masks"),
  ends: atW(4, "ends"), warehouses: atW(4, "warehouses"), stuffed: atW(4, "stuffed"),
  but: at(5, 0), weird: atW(5, "weird"),
  y1924: at(6, 1), sell: atW(6, "sell"), kleenex6: atW(6, "kleenex"), towel6: atW(6, "towel"), wiping: atW(6, "wiping"), cream: atW(6, "cream"),
  customers: atW(7, "customers"), really: atW(7, "really"),
  blowing: atW(8, "blowing"), noses: atW(8, "noses"),
  listens: atW(9, "listens"), handkerchief: atW(9, "handkerchief"), throw: atW(9, "throw"), away: atW(9, "away"),
  slogan: atW(10, "slogan"), cold: atW(10, "cold"), pocket: atW(10, "pocket"),
  overnight: atW(11, "overnight"), country: atW(11, "country"), sneezes: atW(11, "sneezes"), paper11: atW(11, "paper"),
  popup: atW(12, "popup"), box: atW(12, "box"), hands12: atW(12, "hands"), one: atW(12, "one"), tissue12: atW(12, "tissue"), next: atW(12, "next"),
  now: atW(13, "now"), kleenex13: atW(13, "kleenex"), any: atW(13, "any"),
  makeup14: atW(14, "makeup"), towel14: atW(14, "towel"), nose: atW(14, "nose"), rag: atW(14, "rag"),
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
  { f: -110, pos: [0.25, 1.42, -0.7], target: [0.05, 1.3, -2.6], fov: 58 },
  { f: 0, pos: [0.22, 1.42, -0.85], target: [0.05, 1.3, -2.6], fov: 58 },
  { f: 80, pos: [0.2, 1.42, -0.97], target: [0.05, 1.3, -2.6], fov: 56 },
], [0.0, 0, -0.0012]);
export type ShotDef = { f0: number; place: Place; cam: (u: number) => Shot; name: string };
const slow: V = [0.0006, 0, -0.0005];
export const SHOTS: ShotDef[] = [
  { name: "hook", f0: 0, place: "vanity", cam: hookCam },
  // insert: the tissue on her cream-covered cheek
  { name: "insert", f0: 72, place: "vanity", cam: keyed([{ f: 0, pos: [-0.75, 1.48, -1.55], target: [-0.18, 1.38, -2.6], fov: 52 }, { f: 40, pos: [-0.71, 1.48, -1.62], target: [-0.18, 1.38, -2.6], fov: 50 }]) },
  { name: "title", f0: L(1), place: "mill", cam: keyed([{ f: 0, pos: [0.9, 1.65, 0.3], target: [-0.1, 1.1, -2.3], fov: 68 }, { f: 55, pos: [0.82, 1.6, 0.1], target: [-0.1, 1.1, -2.3], fov: 64 }]) },
  { name: "mill", f0: L(2), place: "mill", cam: keyed([{ f: 0, pos: [-1.0, 1.55, -0.5], target: [0.0, 1.0, -2.3], fov: 58 }, { f: B.crepe - L(2), pos: [-1.0, 1.45, -0.55], target: [0.05, 1.15, -2.3], fov: 56 }, { f: 180, pos: [-0.98, 1.45, -0.62], target: [0.05, 1.15, -2.3], fov: 55 }], slow) },
  { name: "aid", f0: L(3), place: "aid", cam: keyed([{ f: 0, pos: [0.15, 1.5, 0.1], target: [0.05, 1.2, -2.4], fov: 62 }, { f: 85, pos: [0.12, 1.48, -0.15], target: [0.05, 1.25, -2.4], fov: 58 }]) },
  { name: "stock", f0: L(4), place: "stock", cam: keyed([{ f: 0, pos: [-0.6, 1.5, 0.8], target: [0.0, 1.7, -2.8], fov: 70 }, { f: 75, pos: [-0.5, 1.45, 0.55], target: [0.0, 1.6, -2.8], fov: 66 }]) },
  // the second hook: a whip back into her room on "But that's not the weird part"; 1924, the cold cream towel
  { name: "whip", f0: L(5), place: "vanity", cam: keyed([{ f: 0, pos: [1.3, 1.5, -0.4], target: [2.4, 1.4, -2.2], fov: 62, roll: -8 }, { f: 6, pos: [0.8, 1.48, -0.95], target: [0.0, 1.3, -2.7], fov: 58 }, { f: B.cream - L(5), pos: [0.7, 1.45, -1.15], target: [0.0, 1.35, -2.7], fov: 54 }, { f: 210, pos: [0.68, 1.45, -1.2], target: [0.0, 1.35, -2.7], fov: 52 }], slow) },
  { name: "letters", f0: L(7), place: "office", cam: keyed([{ f: 0, pos: [0.3, 1.55, 0.0], target: [0.0, 1.2, -2.6], fov: 60 }, { f: B.blowing - L(7), pos: [0.22, 1.48, -0.9], target: [0.03, 1.4, -2.7], fov: 50 }, { f: 130, pos: [0.2, 1.48, -1.0], target: [0.03, 1.4, -2.7], fov: 48 }], slow) },
  { name: "street", f0: L(9), place: "street", cam: keyed([{ f: 0, pos: [0.55, 1.3, 0.1], target: [0.2, 1.15, -2.6], fov: 62 }, { f: B.slogan - L(9), pos: [0.45, 1.45, -0.1], target: [-0.25, 1.55, -3.0], fov: 64 }, { f: 190, pos: [0.43, 1.45, -0.18], target: [-0.25, 1.55, -3.0], fov: 62 }], slow) },
  { name: "crowd", f0: L(11), place: "street", cam: keyed([{ f: 0, pos: [-1.2, 2.1, 1.3], target: [0.05, 1.2, -2.6], fov: 74 }, { f: 75, pos: [-1.1, 2.0, 1.1], target: [0.05, 1.2, -2.6], fov: 72 }]) },
  { name: "box", f0: L(12), place: "vanity", cam: keyed([{ f: 0, pos: [0.8, 1.35, -0.95], target: [0.3, 1.05, -2.2], fov: 50 }, { f: B.now - L(12) - 4, pos: [0.77, 1.35, -1.02], target: [0.3, 1.05, -2.2], fov: 48 }, { f: B.now - L(12) + 14, pos: [1.05, 1.3, -1.15], target: [0.25, 1.1, -2.3], fov: 56 }, { f: 170, pos: [1.05, 1.3, -1.2], target: [0.25, 1.1, -2.3], fov: 55 }]) },
  { name: "loop", f0: L(14), place: "vanity", cam: (u) => hookCam(u - (FRAMES - L(14))) },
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
/** "hook time": the hook runs from 0, the loop runs into frame 0 (negative u), so both are one continuous action */
export const hookU = (name: string, F: number) => name === "loop" ? F - FRAMES : F;
/** how much cold cream is left on her cheek (0..1) */
export const creamK = (name: string, F: number) => {
  if (name === "hook" || name === "loop" || name === "insert") { const u = hookU(name, F); return 0.8 - 0.4 * sm((u - 6) / 90); }
  if (name === "whip") return 1 - 0.85 * sm((F - B.wiping) / 30);
  return 0; };
/** the tissue's wipe offset on her cheek (a small circle) */
export const wipe = (u: number) => [0.04 * Math.sin(u * 0.32), 0.03 * Math.cos(u * 0.32)] as [number, number];
/** the warehouse stacks grow */
export const stackK = (F: number) => 0.45 + 0.55 * sm((F - B.warehouses + 4) / 24);
/** the pile of customer letters grows */
export const lettersK = (F: number) => sm((F - B.customers) / 40);
/** the street man's sneeze (0..1 then back) and the throw into the bin */
export const sneezeK = (F: number) => { const a = B.handkerchief - 6; return F < a ? sm((F - a + 14) / 14) * 0.6 : 1 - sm((F - a - 4) / 10); };
export const throwK = (F: number) => sm((F - B.throw + 2) / 12);
/** the crowd sneezes together at "sneezes"; tissues fly */
export const crowdK = (F: number) => { const a = B.sneezes - 4; return F < a ? sm((F - a + 18) / 18) * 0.7 : 1 - sm((F - a - 6) / 12); };
export const flyK = (F: number) => Math.max(0, (F - B.sneezes) / 40);
/** the pop-up box: the n-th tissue pops at these frames, her hand pulls it */
export const POPS = [B.popup, B.one, B.next];
export const HEADLINE = { text: "MADE FOR GAS MASKS", key: "MASKS", f1: 72 };
