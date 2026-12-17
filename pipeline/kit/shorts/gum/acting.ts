// Bubble gum short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { WALTER, FOUNDER, BOSS, CLERK as CLERK_S, KID1, KID2, FACES } from "./cast";
import { B, L, FRAMES, WALT_K, WALT_R, POT, RACK, PINK_I, WALT_O, LEDGER, ADDER, BOSS_O, SACKS, MAKER, VAT, CLERK, JAR, KIDS, KIDS_S, BOSS_SALES, WALT_S, m2D, shotAt, postCam, PLACE_AT, sm, type Place } from "./layout";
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

// ======================= WALTER in the kitchen =======================
const WK = P(WALT_K), WR = P(WALT_R);
const potAt = (dx: number, dy: number, dz: number) => D3([POT[0] + dx, POT[1] + dy, POT[2] + dz]);
export function waltKitchen(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "shelf") { const b = RACK[PINK_I], lift = sm((F - B.shelf - 2) / 8), face = step(F, [[0, FACES.focus], [B.shelf, FACES.idea]]);
    return stance({ at: WR, turn: faceCam(WR, F, "kitchen", -0.2), feetTurn: faceCam(WR, F, "kitchen", -0.2), weight: 1, lean: [0, 0.12], handR: [0.4, 0.9, 0.7], handRAt: D3([b[0], b[1] + 0.12 + 0.18 * lift, b[2] - 0.04 - 0.1 * lift]), handL: REST_L, face: withBlink(face, F, [80]) }); }
  if (s === "dye") { const pour = sm((F - B.pink8 + 10) / 8) * (1 - sm((F - B.so8 - 6) / 8)), b = RACK[PINK_I];
    const hp = mixV([b[0], b[1] + 0.14, b[2] - 0.05], [POT[0] + 0.2, POT[1] + 0.38, POT[2] - 0.08], sm((F - B.food) / 12));
    const face = step(F, [[0, FACES.focus], [B.food, FACES.calm], [B.pink8, FACES.wonder], [B.pink9, FACES.laugh]]);
    return stance({ at: WR, turn: faceCam(WR, F, "kitchen", -0.1), feetTurn: faceCam(WR, F, "kitchen", -0.1), weight: -1, lean: [0, 0.1 + 0.05 * pour], handR: [0.4, 0.9, 0.7], handRAt: D3(hp as [number, number, number]), handL: [-0.4, 0.6, 0.4], face: withBlink(face, F, [L(8) + 20]) }); }
  if (s === "mix") { const a = F * 0.35, face = step(F, [[0, FACES.focus], [B.batch1, FACES.disgust], [B.batch1 + 8, FACES.focus], [B.batch2, FACES.sheepish]]);
    return stance({ at: WK, turn: faceCam(WK, F, "kitchen", 0.3), feetTurn: faceCam(WK, F, "kitchen", 0.3), weight: 1, lean: [0, 0.12], handR: [0.4, 0.9, 0.7], handRAt: potAt(0.06 * Math.cos(a), 0.22, 0.06 * Math.sin(a) - 0.02), handL: [-0.45, 0.75, 0.45], face: withBlink(face, F, [L(6) + 30]) }); }
  if (s === "bubble") { const st = sm((F - B.stretches + 2) / 14) * (1 - sm((F - B.bubble + 6) / 6)), face = step(F, [[0, FACES.focus], [B.stretches, FACES.surprised], [B.bubble, FACES.wonder], [B.head, FACES.happy]]);
    return stance({ at: WK, turn: faceCam(WK, F, "kitchen", 0), feetTurn: faceCam(WK, F, "kitchen", 0), weight: 1, handR: [0.3 + 0.45 * st, 1.15, 0.55], handL: [-0.3 - 0.45 * st, 1.15, 0.55], face: withBlink(face, F, [L(7) + 10]) }); }
  // hook and loop: he blows a big pink bubble, the pink bottle in his left hand
  let face = step(F, [[0, FACES.wonder], [B.only0, FACES.idea], [B.shelf, FACES.happy]]);
  if (s === "loop") face = F >= B.genius ? FACES.happy : F >= B.happy ? FACES.wonder : FACES.wonder;
  return stance({ at: WK, turn: faceCam(WK, F, "kitchen", 0.05), feetTurn: faceCam(WK, F, "kitchen", 0.05), weight: 1, handR: [0.55, 0.55, 0.35], handL: [-0.45, 0.95, 0.6], face: withBlink(face, F, [50, FRAMES - 40]) });
}
// ======================= WALTER at the office =======================
const WO = P(WALT_O);
export function waltOffice(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "whip") { const shrug = sm((F - B.chemist + 2) / 6) * (1 - sm((F - B.guy) / 8)), face = step(F, [[0, FACES.surprised], [B.chemist, FACES.sheepish], [B.books, FACES.proud]]), bk = sm((F - B.books + 4) / 8);
    return stance({ at: WO, turn: faceCam(WO, F, "office", 0), feetTurn: faceCam(WO, F, "office", 0), weight: 1, head: { tilt: 0.12 * shrug },
      handR: [0.45 + 0.35 * shrug, 0.75 + 0.6 * shrug - 0.1 * bk, 0.4 + 0.25 * bk], handL: [-0.45 - 0.35 * shrug, 0.75 + 0.6 * shrug - 0.1 * bk, 0.4 + 0.25 * bk], face: withBlink(face, F, [L(4) + 30]) }); }
  if (s === "sales") { const face = step(F, [[0, FACES.focus], [B.sells, FACES.surprised], [B.million, FACES.shock]]), cr = Math.sin(F * 0.6);
    return stance({ at: WO, turn: faceCam(WO, F, "office", 0.2), feetTurn: faceCam(WO, F, "office", 0.2), weight: 1, lean: [0, 0.08], handR: [0.4, 0.9, 0.7], handRAt: D3([ADDER[0] + 0.05, ADDER[1] + 0.2 + 0.03 * cr, ADDER[2] - 0.05]), handL: [-0.45, 0.7, 0.45], face: withBlink(face, F, []) }); }
  if (s === "royalty") { const out = sm((F - B.never + 2) / 8), face = step(F, [[0, FACES.calm], [B.never, FACES.sheepish], [B.cent, FACES.focus]]);
    return stance({ at: WO, turn: faceCam(WO, F, "office", -0.15), feetTurn: faceCam(WO, F, "office", -0.15), weight: -1, head: { tilt: -0.1 * out }, handR: [0.5 + 0.35 * out, 0.45 + 0.4 * out, 0.3 + 0.3 * out], handL: [-0.5 - 0.35 * out, 0.45 + 0.4 * out, 0.3 + 0.3 * out], face: withBlink(face, F, [L(12) + 20]) }); }
  // office: he writes in the ledger
  const w = Math.sin(F * 0.5), face = step(F, [[0, FACES.focus], [B.walter, FACES.calm], [B.accountant, FACES.proud], [B.phila, FACES.happy]]);
  return stance({ at: WO, turn: faceCam(WO, F, "office", 0.1), feetTurn: faceCam(WO, F, "office", 0.1), weight: 1, lean: [0, 0.1], handR: [0.4, 0.9, 0.7], handRAt: D3([LEDGER[0] + 0.06 + 0.04 * w, LEDGER[1] + 0.06, LEDGER[2] - 0.12]), handL: [-0.4, 0.7, 0.5], face: withBlink(face, F, [L(1) + 40, B.phila + 10]) });
}
export function bossPose(F: number): Pose3 { const s = shotAt(F).name, at = P(s === "sales" ? BOSS_SALES : BOSS_O);
  if (s === "sales") { const up = sm((F - B.million + 2) / 6), face = step(F, [[0, FACES.happy], [B.million, FACES.laugh]]);
    return stance({ at, turn: faceCam(at, F, "office", 0.3), feetTurn: faceCam(at, F, "office", 0.3), weight: -1, handR: [0.45 + 0.2 * up, 0.6 + 0.9 * up, 0.4], handL: [-0.45 - 0.2 * up, 0.6 + 0.9 * up, 0.4], face: withBlink(face, F, []) }); }
  const face = step(F, [[0, FACES.grin], [B.cent, FACES.snob]]);
  return stance({ at, turn: faceCam(at, F, "office", 0.4), feetTurn: faceCam(at, F, "office", 0.4), weight: 1, handR: [0.35, 0.75, 0.6], handL: [-0.35, 0.75, 0.6], face: withBlink(face, F, [L(12) + 30]) }); }
// ======================= THE FOUNDER in the flashback =======================
export function founderPose(F: number): Pose3 { const at = P(MAKER), pull = sm((F - B.tried) / 10), g = sm((F - B.stuck + 2) / 8);
  const face = step(F, [[0, FACES.proud], [B.tried, FACES.focus], [B.stuck, FACES.shock], [B.everything, FACES.disgust]]);
  return stance({ at, turn: faceCam(at, F, "plant", 0), feetTurn: faceCam(at, F, "plant", 0), weight: 1, lean: [0, -0.1 * g], handR: [0.3 + 0.4 * pull, 1.0 + 0.2 * g, 0.55], handL: [-0.3 - 0.4 * pull, 1.0 - 0.1 * g, 0.55], face: withBlink(face, F, [L(3) + 15]) }); }
void VAT;
// ======================= THE STORE =======================
export function clerkPose(F: number): Pose3 { const at = P(CLERK), s = shotAt(F).name;
  if (s === "now") return stance({ at, turn: faceCam(at, F, "store", 0), feetTurn: faceCam(at, F, "store", 0), weight: 1, handR: [0.4, 0.85, 0.55], handL: [-0.4, 0.85, 0.55], face: withBlink(step(F, [[0, FACES.happy], [B.gum0, FACES.laugh]]), F, []) });
  const take = sm((F - B.takes) / 8), tip = sm((F - B.penny) / 6), face = step(F, [[0, FACES.calm], [B.takes, FACES.happy], [B.sell, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "store", 0.25), feetTurn: faceCam(at, F, "store", 0.25), weight: 1, handR: [0.4, 0.8 + 0.25 * take + 0.3 * tip, 0.5 + 0.2 * take], handL: [-0.4, 0.8 + 0.25 * take, 0.5 + 0.2 * take], face: withBlink(face, F, [L(9) + 25]) }); }
const kidPose = (i: number) => (F: number): Pose3 => { const s = shotAt(F).name, at = P(s === "store" ? KIDS_S[i] : KIDS[i]);
  if (s === "now") return stance({ at, turn: faceCam(at, F, "store", i ? -0.25 : 0.25), feetTurn: faceCam(at, F, "store", i ? -0.25 : 0.25), weight: i ? 1 : -1, handR: [0.45, 0.4, 0.3], handL: [-0.45, 0.4, 0.3], face: withBlink(step(F, [[0, FACES.wonder], [B.gum0 + i * 6, FACES.happy]]), F, []) });
  const pay = sm((F - B.penny - i * 6) / 6) * (1 - sm((F - B.sell) / 8)), grab = sm((F - B.sell - i * 5) / 8);
  const face = step(F, [[0, FACES.wonder], [B.penny + i * 6, FACES.idea], [B.sell + i * 5, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "store", i ? -0.5 : 0.5), feetTurn: faceCam(at, F, "store", i ? -0.5 : 0.5), weight: i ? 1 : -1, handR: [0.45, 0.4 + 0.9 * pay + 0.4 * grab, 0.3 + 0.4 * pay], handL: [-0.45, 0.4 + 0.3 * grab, 0.3], face: withBlink(face, F, []) }); };
export const kid0 = kidPose(0), kid1 = kidPose(1);
export function waltStore(F: number): Pose3 { const at = P(WALT_S), give = sm((F - B.takes) / 12), face = step(F, [[0, FACES.focus], [B.takes, FACES.proud], [B.sell, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "store", 0.5), feetTurn: faceCam(at, F, "store", 0.5), weight: 1, handR: [0.3, 0.85 - 0.3 * give, 0.55], handL: [-0.3, 0.85 - 0.3 * give, 0.55], face: withBlink(face, F, [L(9) + 40]) }); }

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "walter_k", place: "kitchen", style: WALTER.style, pose: waltKitchen, shots: ["hook", "shelf", "mix", "bubble", "dye", "loop"] },
  { id: "walter_o", place: "office", style: WALTER.style, pose: waltOffice, shots: ["office", "whip", "sales", "royalty"] },
  { id: "boss", place: "office", style: BOSS.style, pose: bossPose, shots: ["sales", "royalty"] },
  { id: "founder", place: "plant", style: FOUNDER.style, pose: founderPose, shots: ["plant"] },
  { id: "clerk", place: "store", style: CLERK_S.style, pose: clerkPose, shots: ["now", "store"] },
  { id: "kid0", place: "store", style: KID1.style, pose: kid0, shots: ["now", "store"], scale: 0.75 },
  { id: "kid1", place: "store", style: KID2.style, pose: kid1, shots: ["now", "store"], scale: 0.75 },
  { id: "walter_s", place: "store", style: WALTER.style, pose: waltStore, shots: ["store"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void talk; void dl; void REST_R; void ramp; void speaking; void lineWords; void laughK; void JAR; void SACKS; void aimAt;
