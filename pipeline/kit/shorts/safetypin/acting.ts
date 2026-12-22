// Safety pin short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { WALTER_S, DRAFT_S, BUYER_S, RIVAL_S, FACES } from "./cast";
import { B, L, FRAMES, WALTER, DRAFT, WALTER_O, BUYER, BUYER_V, RIVAL, HANDOFF, m2D, shotAt, postCam, PLACE_AT, sm, moneyK, throwK, type Place } from "./layout";
import { WORDS } from "./words";

export const HAND_R = 0.08 * 0.5;
const D2 = (p: [number, number]): [number, number] => [m2D(p[0]), m2D(p[1])];
const D3 = (p: [number, number, number]): V3 => [m2D(p[0]), m2D(p[1]), m2D(p[2])];
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
/** body turn that faces the camera at the START of the shot (bodies do not spin with a moving camera: feet stay planted) */
const faceCam = (at: [number, number], F: number, place: Place, off = 0) => {
  const c = postCam(shotAt(F).f0 + 1), o = PLACE_AT[place];
  return Math.atan2(m2D(c.pos[0] - o[0]) - at[0], m2D(c.pos[2] - o[1]) - at[1]) + off; };
const towards = (p: [number, number], q: [number, number]) => Math.atan2(q[0] - p[0], q[1] - p[1]);
const step = (F: number, keys: [number, Face][]): Face => { let f = keys[0][1]; for (const [k, v] of keys) if (F >= k) f = v; return f; };
const lineWords = (line: number) => WORDS.filter((w) => w.line === line).map((w) => ({ t: w.t.replace(/[^A-Za-z']/g, ""), f0: w.f0, f1: w.f1 }));
const speaking = (base: Face, F: number, words: { t: string; f0: number; f1: number }[]): Face => { const s = talk(F, words); return s.talking ? { ...base, mouth: "talk", talk: s.mouth } : base; };
const withBlink = (f: Face, F: number, when: number[]): Face => ({ ...f, blink: Math.max(f.blink ?? 0, blinkAt(F, when)) });

type Stance = { at: [number, number]; turn: number; weight?: 1 | -1; open?: number; lean?: [number, number]; bend?: [number, number]; head?: Pose3["head"];
  handR: V3; handL: V3; handRAt?: V3; handLAt?: V3; elbowR?: V3; elbowL?: V3; face: Face; floor?: number; hipsDy?: number; feetTurn?: number };
export function stance(o: Stance): Pose3 {
  const g = o.turn, gf = o.feetTurn ?? g, w = o.weight ?? 1, fl = o.floor ?? 0, c = local([o.at[0], 1.21 + fl + (o.hipsDy ?? 0), o.at[1]], gf, 0.1 * w, 0, 0), floor: V3 = [o.at[0], 0.034 + fl, o.at[1]];
  const support = { p: local(floor, gf, 0.3 * w, 0, 0), heading: gf - 0.6 * w }, free = { p: local(floor, gf, -(0.36 + (o.open ?? 0)) * w, 0.12, 0.22), heading: gf + 0.55 * w, toe: 0.45 };
  const kneeA = dl(g, 0.9 * w, 0, 0.45), kneeB = dl(g, -0.25 * w, 0, 1);
  return { hips: c, turn: g, lean: o.lean, bend: o.bend, head: o.head, footR: w > 0 ? support : free, footL: w > 0 ? free : support, kneePoleR: w > 0 ? kneeA : kneeB, kneePoleL: w > 0 ? kneeB : kneeA,
    handR: o.handRAt ?? local(c, g, ...o.handR), handL: o.handLAt ?? local(c, g, ...o.handL), elbowPoleR: o.elbowR ?? dl(g, 1, -0.3, -0.4), elbowPoleL: o.elbowL ?? dl(g, -1, -0.3, -0.4), face: o.face };
}
const REST_R: V3 = [0.5, 0.32, 0.12], REST_L: V3 = [-0.5, 0.32, 0.12];
const laughK = (F: number, ph: number) => [0, 1, 0.4][Math.floor((F + ph) / 6) % 3];
const P = (p: [number, number]) => D2(p);
const aimAt = (p: [number, number], q: [number, number, number]) => towards(p, [m2D(q[0]), m2D(q[2])]);
const mixV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const WALTER_M: [number, number] = [0.05, -2.6];
// ======================= WALTER in the workshop =======================
export function walterShop(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "machine") { const at = P(WALTER_M), fc = faceCam(at, F, "shop", 0), shrug = sm((F - B.never13 + 3) / 8), a = F * 0.5;
    const face = step(F, [[0, FACES.calm], [B.built, FACES.happy], [B.sewing, FACES.proud], [B.never13, FACES.sheepish]]);
    const work = (1 - shrug);
    return stance({ at, turn: fc, feetTurn: fc, weight: 1, lean: [0, 0.1 * work], handR: [0.35 + 0.25 * shrug + 0.04 * work * Math.cos(a), 0.78 + 0.12 * shrug + 0.04 * work * Math.sin(a), 0.82 - 0.4 * shrug], handL: [-0.3 - 0.3 * shrug, 0.76 + 0.14 * shrug, 0.8 - 0.4 * shrug], face: withBlink(face, F, [L(11) + 30, L(12) + 40]) }); }
  const at = P(WALTER), fc = (o = 0) => faceCam(at, F, "shop", o);
  if (s === "door") { const t = towards(at, P(DRAFT)), face = step(F, [[0, FACES.focus], [B.draftsman, FACES.surprised], [B.pay, FACES.worried], [B.walter2 + 8, FACES.sheepish]]);
    return stance({ at, turn: t * 0.6, feetTurn: t * 0.6, weight: 1, handR: [0.3, 0.75, 0.75], handL: [-0.25, 0.75, 0.75], face: withBlink(face, F, [L(1) + 30, L(2) + 20]) }); }
  if (s === "twist") { const a = F * 0.7, face = step(F, [[0, FACES.worried], [B.grabs, FACES.focus], [B.fast, FACES.grin], [B.smoke, FACES.shock]]);
    return stance({ at, turn: fc(0.25), feetTurn: fc(0.25), weight: 1, lean: [0, 0.1], handR: [0.18 + 0.05 * Math.cos(a), 1.05 + 0.05 * Math.sin(a), 0.88], handL: [-0.12 - 0.05 * Math.cos(a), 1.05 - 0.05 * Math.sin(a), 0.88], face: withBlink(face, F, [L(3) + 20]) }); }
  if (s === "pin") { const face = step(F, [[0, FACES.focus], [B.hood, FACES.idea], [B.safety, FACES.proud]]);
    return stance({ at, turn: fc(0), feetTurn: fc(0), weight: 1, lean: [0, 0.12], handR: [0.4, 0.75, 0.75], handL: [-0.4, 0.75, 0.75], face: withBlink(face, F, [L(4) + 25]) }); }
  if (s === "broke") { const out = sm((F - L(15) - 2) / 10), face = step(F, [[0, FACES.sheepish], [B.rich15 - 4, FACES.sad]]);
    return stance({ at, turn: fc(0), feetTurn: fc(0), weight: -1, head: { tilt: -0.08 }, handR: [0.45 + 0.15 * out, 0.4 + 0.1 * out, 0.15 + 0.25 * out], handL: [-0.45 - 0.15 * out, 0.4 + 0.1 * out, 0.15 + 0.25 * out], face: withBlink(face, F, [L(15) + 18]) }); }
  // hook, insert, loop: he holds the new pin up between his fingers and grins
  let face = step(F, [[0, FACES.wonder], [B.twisted, FACES.focus], [B.three0, FACES.surprised], [B.paid, FACES.grin], [B.debt, FACES.proud]]);
  if (s === "loop") face = F >= B.worst ? FACES.sheepish : F >= B.genius ? FACES.proud : FACES.grin;
  return stance({ at, turn: fc(0), feetTurn: fc(0), weight: 1, head: { tilt: 0.06 }, handR: [0.45, 1.3, 0.95], handL: [-0.4, 0.85, 0.5], face: withBlink(face, F, [40, FRAMES - 40]) });
}
export function draftPose(F: number): Pose3 { const at = P(DRAFT), t = towards(at, P(WALTER)), k = sm((F - B.pay + 6) / 6);
  const base = step(F, [[0, FACES.snob], [B.wants, FACES.angry]]), face = speaking(base, F, lineWords(2));
  return stance({ at, turn: t, feetTurn: t, weight: -1, handR: [0.35, 0.7 + 0.6 * k, 0.45 + 0.45 * k], handL: [-0.38, 0.62, 0.42], face: withBlink(face, F, [L(1) + 22]) }); }
// ======================= the OFFICE =======================
export function walterOffice(F: number): Pose3 { const at = P(WALTER_O), s = shotAt(F).name;
  if (s === "rich") { const w = 0.06 * Math.sin(F * 0.5), base = step(F, [[0, FACES.happy], [B.rich9 - 2, FACES.laugh]]), face = speaking(base, F, lineWords(9));
    return stance({ at, turn: faceCam(at, F, "office", 0), feetTurn: faceCam(at, F, "office", 0), weight: 1, handR: [0.35, 1.3 + w, 0.7], handL: [-0.35, 1.3 - w, 0.7], face: withBlink(face, F, [L(9) + 25]) }); }
  const k = moneyK(F), t = faceCam(at, F, "office", 0.45), face = step(F, [[0, FACES.calm], [B.sells, FACES.happy], [B.pays, FACES.focus], [B.keeps, FACES.grin]]);
  return stance({ at, turn: t, feetTurn: t, weight: 1, handR: [0.35, 0.8, 0.45], handRAt: k > 0 ? mixV(D3([-0.05, 0.75, -2.6]), D3([HANDOFF[0] - 0.08, HANDOFF[1], HANDOFF[2]]), k) : undefined, handL: [-0.4, 0.75, 0.5], face: withBlink(face, F, [L(6) + 25, L(8) + 10]) }); }
export function buyerPose(F: number): Pose3 { const at = P(BUYER), k = moneyK(F), t = faceCam(at, F, "office", -0.6), face = step(F, [[0, FACES.snob], [B.sells, FACES.grin]]);
  return stance({ at, turn: t, feetTurn: t, weight: -1, handR: REST_R, handL: [-0.35, 0.8, 0.45], handLAt: mixV(D3([0.45, 0.85, -2.62]), D3([HANDOFF[0] + 0.06, HANDOFF[1] + 0.02, HANDOFF[2]]), k), face: withBlink(face, F, [L(6) + 40]) }); }
// ======================= the VAULT =======================
export function buyerVault(F: number): Pose3 { const at = P(BUYER_V), k = throwK(F), t = faceCam(at, F, "vault", 0.35), face = step(F, [[0, FACES.grin], [B.millions - 6, FACES.laugh]]);
  return stance({ at, turn: t, feetTurn: t, weight: 1, handR: [0.42, 0.62 + 0.95 * k, 0.5], handL: [-0.42, 0.62 + 0.95 * k, 0.5], face: withBlink(face, F, [L(10) + 20]) }); }
// ======================= the STORE =======================
export function rivalPose(F: number): Pose3 { const at = P(RIVAL), k = sm((F - B.rich14 + 6) / 8), t = faceCam(at, F, "store", -0.1), face = step(F, [[0, FACES.snob], [B.patented14, FACES.grin], [B.rich14, FACES.laugh]]);
  return stance({ at, turn: t, feetTurn: t, weight: 1, handR: [0.38, 0.8 + 0.6 * k, 0.55], handL: [-0.4, 0.8, 0.55], face: withBlink(face, F, [L(14) + 20]) }); }

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "walter", place: "shop", style: WALTER_S.style, pose: walterShop, shots: ["hook", "insert", "door", "twist", "pin", "machine", "broke", "loop"] },
  { id: "draft", place: "shop", style: DRAFT_S.style, pose: draftPose, shots: ["door"] },
  { id: "walter_o", place: "office", style: WALTER_S.style, pose: walterOffice, shots: ["sells", "rich"] },
  { id: "buyer", place: "office", style: BUYER_S.style, pose: buyerPose, shots: ["sells"] },
  { id: "buyer_v", place: "vault", style: BUYER_S.style, pose: buyerVault, shots: ["millions"] },
  { id: "rival", place: "store", style: RIVAL_S.style, pose: rivalPose, shots: ["rival"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F).name; const p = shotAt(F).place; return ACTORS.filter((a) => a.shots.includes(s) && a.place === p); };
void talk; void dl; void ramp; void laughK; void aimAt; void towards;
