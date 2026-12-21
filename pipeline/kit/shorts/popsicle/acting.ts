// Popsicle short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { KID_S, FRANK_S, FIRE1, FIRE2, Q1, Q2, KID1, KID2, BUYER_S, FACES } from "./cast";
import { B, L, FRAMES, KID_P, KID_K, CUP_K, FRANK_K, KIDS, FRANK_B, FIRE, FRANK_S as FS_AT, QUEUE, FRANK_O, BUYER, KID_M, m2D, shotAt, postCam, PLACE_AT, sm, grabK, paperK, shoutK, shakeK, SHAKE, type Place } from "./layout";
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

// ======================= young FRANK on the porch =======================
export function kidPorch(F: number): Pose3 {
  const at = P(KID_P), s = shotAt(F).name, fc = (o = 0) => faceCam(at, F, "porch", o);
  if (s === "porch") { const leave = sm((F - B.forgets + 4) / 10), face = step(F, [[0, FACES.happy], [B.forgets, FACES.calm], [B.night4, FACES.sheepish]]);
    // he sets the cup down and turns away into the house
    return stance({ at, turn: fc(leave * 0.7), feetTurn: fc(0), weight: 1, handR: [0.45 - 0.05 * (1 - leave), 0.55 + 0.55 * (1 - leave), 0.2 + 0.65 * (1 - leave)], handL: REST_L, face: withBlink(face, F, [L(3) + 10]) }); }
  // hook, insert, loop: he holds the frozen soda up by its stick and stares
  let face = step(F, [[0, FACES.shock], [B.froze, FACES.wonder], [B.stick0, FACES.surprised], [B.inside, FACES.grin]]);
  if (s === "loop") face = F >= B.forgetful ? FACES.sheepish : F >= B.genius ? FACES.proud : FACES.grin;
  return stance({ at, turn: fc(0), feetTurn: fc(0), weight: 1, head: { tilt: 0.06 }, handR: [0.28, 1.2, 0.9], handL: [-0.4, 0.85, 0.5], face: withBlink(face, F, [40, FRAMES - 40]) });
}
// ======================= the KITCHEN =======================
export function kidKitchen(F: number): Pose3 { const at = P(KID_K), s = shotAt(F).name, a = F * 0.45;
  if (s === "title") return stance({ at, turn: faceCam(at, F, "kitchen", 0.15), feetTurn: faceCam(at, F, "kitchen", 0.15), weight: 1, handR: [0.4, 0.8, 0.6], handL: REST_L, face: withBlink(step(F, [[0, FACES.calm], [B.invented, FACES.happy]]), F, [L(1) + 20]) });
  const face = step(F, [[0, FACES.happy], [B.stirring, FACES.focus], [B.wooden, FACES.proud]]);
  return stance({ at, turn: faceCam(at, F, "kitchen", 0.3), feetTurn: faceCam(at, F, "kitchen", 0.3), weight: 1, lean: [0, 0.12], handR: [0.4, 0.9, 0.7], handRAt: D3([CUP_K[0] + 0.03 * Math.cos(a), CUP_K[1] + 0.2, CUP_K[2] - 0.03 + 0.03 * Math.sin(a)]), handL: [-0.35, 0.75, 0.55], face: withBlink(face, F, [L(2) + 40]) }); }
export function frankKitchen(F: number): Pose3 { const at = P(FRANK_K), s = shotAt(F).name;
  if (s === "years") { const face = step(F, [[0, FACES.surprised], [B.waits, FACES.sheepish], [B.years, FACES.calm], [B.sell6, FACES.idea]]);
    return stance({ at, turn: faceCam(at, F, "kitchen", -0.35), feetTurn: faceCam(at, F, "kitchen", -0.35), weight: 1, handR: [0.4, 0.75, 0.45], handL: [-0.45, 1.1 + 0.05 * Math.sin(F * 0.2), 0.5], face: withBlink(face, F, [L(5) + 30]) }); }
  // kids: he holds up his "Epsicle"; the kids shout the new name; he laughs
  const k = shoutK(F), face = step(F, [[0, FACES.proud], [B.call, FACES.surprised], [B.sicle, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "kitchen", 0), feetTurn: faceCam(at, F, "kitchen", 0), weight: 1, handR: [0.4, 1.25, 0.7], handL: [-0.45, 0.7 + 0.5 * k, 0.4], face: withBlink(face, F, [L(10) + 20]) }); }
const kidN = (i: number) => (F: number): Pose3 => { const at = P(KIDS[i]), k = shoutK(F);
  const base = step(F, [[0, FACES.happy], [B.kids, FACES.snob], [B.pops - 4, FACES.laugh]]), face = speaking(base, F, lineWords(11));
  return stance({ at, turn: faceCam(at, F, "kitchen", i ? -0.45 : 0.45), feetTurn: faceCam(at, F, "kitchen", i ? -0.45 : 0.45), weight: i ? 1 : -1, handR: [0.4, 0.9 + 0.7 * k, 0.6], handL: [-0.4, 0.7, 0.4], face: withBlink(face, F, [L(10) + 15 + i * 9]) }); };
export const kid1 = kidN(0), kid2 = kidN(1);
// ======================= the BALL =======================
export function frankBall(F: number): Pose3 { const at = P(FRANK_B), face = step(F, [[0, FACES.proud], [B.sensation, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "ball", 0), feetTurn: faceCam(at, F, "ball", 0), weight: 1, handR: [0.35, 1.05, 0.7], handL: [-0.35, 1.05, 0.7], face: withBlink(face, F, [L(7) + 20]) }); }
const fireN = (i: number) => (F: number): Pose3 => { const at = P(FIRE[i]), g = grabK(i, F), face = step(F, [[0, FACES.calm], [B.ball, FACES.surprised], [B.sensation - 10 + i * 8, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "ball", i ? -0.6 : 0.6), feetTurn: faceCam(at, F, "ball", i ? -0.6 : 0.6), weight: i ? 1 : -1, handR: [0.35, 0.6 + 1.0 * g, 0.35 + 0.4 * g], handL: REST_L, face: withBlink(face, F, [L(7) + 30 + i * 11]) }); };
export const fire1 = fireN(0), fire2 = fireN(1);
// ======================= the BEACH stall =======================
export function frankStall(F: number): Pose3 { const at = P(FS_AT), h = Math.max(0, Math.sin((F - B.next) * 0.12)), face = step(F, [[0, FACES.happy], [B.crowds, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "beach", 0.1), feetTurn: faceCam(at, F, "beach", 0.1), weight: 1, handR: [0.4, 1.0 + 0.4 * h, 0.75], handL: [-0.4, 0.9, 0.6], face: withBlink(face, F, [L(8) + 25]) }); }
const qN = (i: number) => (F: number): Pose3 => { const at = P(QUEUE[i]), face = step(F, [[0, FACES.happy], [B.crowds, FACES.idea]]);
  return stance({ at, turn: faceCam(at, F, "beach", i ? -1.2 : -1.0), feetTurn: faceCam(at, F, "beach", i ? -1.2 : -1.0), weight: i ? 1 : -1, handR: [0.4, 0.7 + 0.3 * Math.max(0, Math.sin(F * 0.15 + i)), 0.4], handL: REST_L, face: withBlink(face, F, [L(8) + 15 + i * 13]) }); };
export const q1 = qN(0), q2 = qN(1);
// ======================= the OFFICE =======================
export function frankOffice(F: number): Pose3 { const at = P(FRANK_O), s = shotAt(F).name;
  if (s === "sells") { const k = shakeK(F), face = step(F, [[0, FACES.calm], [B.sells, FACES.happy], [B.rights, FACES.sheepish]]);
    return stance({ at, turn: faceCam(at, F, "office", -0.5), feetTurn: faceCam(at, F, "office", -0.5), weight: 1, handR: [0.35, 0.8, 0.45], handRAt: k > 0 ? mixV(D3([0.35, 0.6, -2.55]), D3(SHAKE), k) : undefined, handL: REST_L, face: withBlink(face, F, [L(13) + 20]) }); }
  const k = paperK(F), face = step(F, [[0, FACES.calm], [B.patents, FACES.proud], [B.epsicle, FACES.grin]]);
  return stance({ at, turn: faceCam(at, F, "office", 0), feetTurn: faceCam(at, F, "office", 0), weight: 1, handR: [0.35, 0.8 + 0.45 * k, 0.6], handL: [-0.35, 0.8 + 0.45 * k, 0.6], face: withBlink(face, F, [L(9) + 20]) }); }
export function buyerPose(F: number): Pose3 { const at = P(BUYER), k = shakeK(F), face = step(F, [[0, FACES.snob], [B.sells, FACES.happy]]);
  return stance({ at, turn: faceCam(at, F, "office", 0.6), feetTurn: faceCam(at, F, "office", 0.6), weight: -1, handR: REST_R, handL: [-0.35, 0.8, 0.45], handLAt: k > 0 ? mixV(D3([0.45, 0.6, -2.6]), D3([SHAKE[0] + 0.02, SHAKE[1] + 0.02, SHAKE[2]]), k) : undefined, face: withBlink(face, F, [L(13) + 35]) }); }
// ======================= the MOON =======================
export function kidMoon(F: number): Pose3 { const at = P(KID_M), face = step(F, [[0, FACES.happy], [B.ladder, FACES.wonder], [B.moon, FACES.shock]]);
  return stance({ at, turn: faceCam(at, F, "moon", 0.4), feetTurn: faceCam(at, F, "moon", 0.4), weight: 1, head: { tilt: -0.25 }, handR: [0.45, 1.5, 0.5], handL: REST_L, face: withBlink(face, F, [L(14) + 20]) }); }

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "kid_p", place: "porch", style: KID_S.style, pose: kidPorch, shots: ["hook", "insert", "porch", "loop"] },
  { id: "kid_k", place: "kitchen", style: KID_S.style, pose: kidKitchen, shots: ["title", "stir"] },
  { id: "frank_k", place: "kitchen", style: FRANK_S.style, pose: frankKitchen, shots: ["years", "kids"] },
  { id: "kid1", place: "kitchen", style: KID1.style, pose: kid1, shots: ["kids"], scale: 0.72 },
  { id: "kid2", place: "kitchen", style: KID2.style, pose: kid2, shots: ["kids"], scale: 0.72 },
  { id: "frank_b", place: "ball", style: FRANK_S.style, pose: frankBall, shots: ["ball"] },
  { id: "fire1", place: "ball", style: FIRE1.style, pose: fire1, shots: ["ball"] },
  { id: "fire2", place: "ball", style: FIRE2.style, pose: fire2, shots: ["ball"] },
  { id: "frank_s", place: "beach", style: FRANK_S.style, pose: frankStall, shots: ["beach"] },
  { id: "q1", place: "beach", style: Q1.style, pose: q1, shots: ["beach"] },
  { id: "q2", place: "beach", style: Q2.style, pose: q2, shots: ["beach"] },
  { id: "frank_o", place: "office", style: FRANK_S.style, pose: frankOffice, shots: ["patent", "sells"] },
  { id: "buyer", place: "office", style: BUYER_S.style, pose: buyerPose, shots: ["sells"] },
  { id: "kid_m", place: "moon", style: KID_S.style, pose: kidMoon, shots: ["moon"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F).name; const p = shotAt(F).place; return ACTORS.filter((a) => a.shots.includes(s) && a.place === p); };
void talk; void dl; void ramp; void laughK; void aimAt; void towards;
