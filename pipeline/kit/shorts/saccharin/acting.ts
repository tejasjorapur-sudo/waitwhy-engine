// Saccharin short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { FAHL as FAHL_S, FAHL_HOME, FAHL_RICH, REMSEN as REMSEN_S, CLERK as CLERK_S, BUYER1, BUYER2, PRES as PRES_S, FACES } from "./cast";
import { B, L, FRAMES, FAHL_D, PLATE, FAHL_L, REMSEN, TAR, BEAKERS, SWEET_I, TUB, FAHL_B, FAHL_F, CLERK, BUYERS, PRES, CUP, m2D, shotAt, postCam, PLACE_AT, sm, tasting, type Place } from "./layout";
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

// ======================= FAHLBERG at dinner =======================
const FD = P(FAHL_D), FL = P(FAHL_L);
export function fahlDining(F: number): Pose3 {
  const s = shotAt(F).name, fc = (o = 0) => faceCam(FD, F, "dining", o);
  if (s === "hands") return stance({ at: FD, turn: fc(0.3), feetTurn: fc(0.3), weight: 1, handR: [0.45, 0.55, 0.35], handL: [-0.4, 1.0, 0.85], face: FACES.wonder });
  if (s === "dinner") { const bite = sm((F - B.bread + 4) / 6) * (1 - sm((F - B.thumb + 10) / 6)), lick = sm((F - B.thumb + 6) / 6);
    const face = step(F, [[0, FACES.calm], [B.sweet4, FACES.surprised], [B.thumb, FACES.wonder]]);
    return stance({ at: FD, turn: fc(0), feetTurn: fc(0), weight: 1, handR: [0.35, 0.8 + 0.85 * bite, 0.55 + 0.1 * bite], handL: [-0.3 + 0.12 * lick, 0.7 + 1.0 * lick, 0.5 + 0.15 * lick], face: withBlink(face, F, [L(4) + 15]) }); }
  // hook and loop: the bitten roll in his right hand, his left hand up, glittering
  let face = step(F, [[0, FACES.surprised], [B.candy, FACES.wonder], [B.hands, FACES.shock]]);
  if (s === "loop") face = F >= B.lucky ? FACES.grin : F >= B.genius ? FACES.proud : FACES.surprised;
  return stance({ at: FD, turn: fc(0), feetTurn: fc(0), weight: 1, head: { tilt: 0.06 }, handR: [0.35, 1.55, 0.6], handL: [-0.55, 1.1, 0.7], face: withBlink(face, F, [40, FRAMES - 40]) });
}
// ======================= FAHLBERG in the lab =======================
const beakerAt = (i: number, dy = 0.15): V3 => D3([BEAKERS[i][0], BEAKERS[i][1] + dy, BEAKERS[i][2] - 0.06]);
export function fahlLab(F: number): Pose3 {
  const s = shotAt(F).name, fc = (o = 0) => faceCam(FL, F, "lab", o);
  if (s === "title") return stance({ at: FL, turn: fc(0.2), feetTurn: fc(0.2), weight: 1, handR: [0.4, 0.8, 0.6], handL: REST_L, face: withBlink(step(F, [[0, FACES.calm], [B.invented, FACES.proud]]), F, [L(1) + 20]) });
  if (s === "work") { const a = F * 0.25, face = step(F, [[0, FACES.focus], [B.black, FACES.disgust], [B.smelly, FACES.sheepish]]);
    return stance({ at: FL, turn: fc(0.4), feetTurn: fc(0.4), weight: 1, lean: [0, 0.12], handR: [0.4, 0.9, 0.7], handRAt: D3([TAR[0] + 0.06 * Math.cos(a), TAR[1] + 0.3, TAR[2] - 0.08 + 0.05 * Math.sin(a)]), handL: [-0.45, 0.65, 0.45], face: withBlink(face, F, [L(2) + 30]) }); }
  if (s === "whip") { const k = tasting(F); const face = step(F, [[0, FACES.surprised], [B.runs, FACES.idea], [B.tastes, FACES.focus], [B.everything, FACES.disgust], [B.beaker1, FACES.focus], [B.beaker2, FACES.sheepish]]);
    if (k < 0) return stance({ at: FL, turn: fc(0), feetTurn: fc(0), weight: 1, lean: [0, 0.15], handR: [0.55, 1.0, 0.3], handL: [-0.55, 1.0, 0.3], face: withBlink(face, F, []) });
    const u = ((F - B.tastes) % 18) / 18, up = Math.sin(Math.PI * u), hp = mixV(beakerAt(k, 0.15), D3([BEAKERS[k][0] * 0.4 + 0.12, 1.22, BEAKERS[k][2] - 0.4]), up * 0.9);
    return stance({ at: FL, turn: fc(0), feetTurn: fc(0), weight: 1, lean: [0, 0.1], handR: [0.4, 0.9, 0.7], handRAt: hp, handL: [-0.45, 0.7, 0.45], face: withBlink(face, F, []) }); }
  if (s === "sweet") { const face = step(F, [[0, FACES.focus], [B.hundreds, FACES.surprised], [B.sweeter, FACES.laugh]]);
    return stance({ at: FL, turn: fc(0), feetTurn: fc(0), weight: 1, head: { tilt: 0.08 }, handR: [0.4, 1.4, 0.85], handL: [-0.5, 0.9 + 0.4 * sm((F - B.sweeter) / 6), 0.5], face: withBlink(face, F, []) }); }
  // patent: he holds the paper up proudly
  const face = step(F, [[0, FACES.proud], [B.leaves, FACES.snob], [B.furious, FACES.sheepish], [B.scoundrel, FACES.worried]]);
  return stance({ at: FL, turn: fc(-0.15), feetTurn: fc(-0.15), weight: 1, handR: [0.35, 1.3, 0.6], handL: [-0.35, 1.3, 0.6], face: withBlink(face, F, [L(9) + 20]) });
}
export function remsenPose(F: number): Pose3 { const at = P(REMSEN), shake = F >= B.scoundrel - 6 ? Math.sin(F * 0.9) : 0, fist = sm((F - B.furious + 4) / 6);
  const base = step(F, [[0, FACES.calm], [B.name, FACES.surprised], [B.furious, FACES.disgust]]), face = speaking(base, F, lineWords(11));
  return stance({ at, turn: faceCam(at, F, "lab", -0.35), feetTurn: faceCam(at, F, "lab", -0.35), weight: -1, lean: [0, 0.08 * fist], handR: [0.45, 0.5 + 0.9 * fist + 0.08 * shake, 0.35 + 0.25 * fist], handL: [-0.45, 0.5, 0.35], face: withBlink(face, F, [L(9) + 40]) }); }
// ======================= BATH, FACTORY =======================
export function fahlBath(F: number): Pose3 { const at = P(FAHL_B), drop = sm((F - B.pinch + 4) / 8), face = step(F, [[0, FACES.focus], [B.pinch, FACES.idea], [B.bathtub, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "bath", 0.6), feetTurn: faceCam(at, F, "bath", 0.6), weight: 1, lean: [0, 0.1], handR: [0.4, 0.9, 0.7], handRAt: D3([TUB.at[0] - 0.2, TUB.h + 0.25 - 0.05 * drop, TUB.at[1] + 0.15]), handL: REST_L, face: withBlink(face, F, [L(8) + 20]) }); }
export function fahlRich(F: number): Pose3 { const at = P(FAHL_F), up = sm((F - B.rich + 2) / 8), face = step(F, [[0, FACES.proud], [B.rich, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "factory", 0), feetTurn: faceCam(at, F, "factory", 0), weight: -1, handR: [0.5 + 0.2 * up, 0.6 + 0.9 * up, 0.4], handL: [-0.5 - 0.2 * up, 0.6 + 0.9 * up, 0.4], face: withBlink(face, F, [L(12) + 20]) }); }
// ======================= SHOP, OVAL =======================
export function clerkPose(F: number): Pose3 { const at = P(CLERK), up = sm((F - B.saccharin13) / 8), face = step(F, [[0, FACES.worried], [B.saccharin13, FACES.happy], [B.everywhere, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "shop", 0), feetTurn: faceCam(at, F, "shop", 0), weight: 1, handR: [0.45, 0.85 + 0.55 * up, 0.5], handL: [-0.4, 0.85, 0.55], face: withBlink(face, F, [L(13) + 30]) }); }
const buyerPose = (i: number) => (F: number): Pose3 => { const at = P(BUYERS[i]), grab = sm((F - B.saccharin13 - i * 8) / 8), face = step(F, [[0, FACES.worried], [B.saccharin13 + i * 8, FACES.happy]]);
  return stance({ at, turn: faceCam(at, F, "shop", i ? -0.5 : 0.5), feetTurn: faceCam(at, F, "shop", i ? -0.5 : 0.5), weight: i ? 1 : -1, handR: [0.45, 0.45 + 0.7 * grab, 0.3 + 0.25 * grab], handL: REST_L, face: withBlink(face, F, []) }); };
export const buyer0 = buyerPose(0), buyer1 = buyerPose(1);
export function presPose(F: number): Pose3 { const at = P(PRES), t = tabletK(F), face = step(F, [[0, FACES.calm], [B.roosevelt, FACES.proud], [B.uses, FACES.grin]]);
  return stance({ at, turn: faceCam(at, F, "oval", 0.1), feetTurn: faceCam(at, F, "oval", 0.1), weight: 1, lean: [0, 0.06], handR: [0.4, 0.9, 0.7], handRAt: D3([CUP[0], CUP[1] + 0.22 - 0.04 * t, CUP[2] - 0.04]), handL: [-0.45, 0.7, 0.45], face: withBlink(face, F, [L(14) + 15]) }); }
const tabletK = (F: number) => sm((F - B.uses + 22) / 18);

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "fahl_d", place: "dining", style: FAHL_HOME.style, pose: fahlDining, shots: ["hook", "hands", "dinner", "loop"] },
  { id: "fahl_l", place: "lab", style: FAHL_S.style, pose: fahlLab, shots: ["title", "work", "whip", "sweet", "patent"] },
  { id: "remsen", place: "lab", style: REMSEN_S.style, pose: remsenPose, shots: ["title", "patent"] },
  { id: "fahl_b", place: "bath", style: FAHL_HOME.style, pose: fahlBath, shots: ["bath"] },
  { id: "fahl_f", place: "factory", style: FAHL_RICH.style, pose: fahlRich, shots: ["rich"] },
  { id: "clerk", place: "shop", style: CLERK_S.style, pose: clerkPose, shots: ["war"] },
  { id: "buyer0", place: "shop", style: BUYER1.style, pose: buyer0, shots: ["war"] },
  { id: "buyer1", place: "shop", style: BUYER2.style, pose: buyer1, shots: ["war"] },
  { id: "pres", place: "oval", style: PRES_S.style, pose: presPose, shots: ["pres"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F).name; const p = shotAt(F).place; return ACTORS.filter((a) => a.shots.includes(s) && a.place === p); };
void talk; void dl; void REST_R; void ramp; void laughK; void aimAt; void PLATE; void SWEET_I; void TUB;
