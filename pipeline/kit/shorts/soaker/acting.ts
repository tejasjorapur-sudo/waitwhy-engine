// Super Soaker short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { ENGINEER, ENGINEER_LAB, DAD, KID1, KID2, KID3, EXEC1, EXEC2, FACES } from "./cast";
import { B, L, FRAMES, MAN_B, VALVE, MIRROR, DAD_Y, KID1 as K1, KID2 as K2, KID3 as K3, MAN_J, CRAFT, MAN_G, MAN_O, EXEC1 as E1, EXEC2 as E2, m2D, shotAt, postCam, PLACE_AT, sm, type Place } from "./layout";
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

// ======================= THE ENGINEER in the bath (hook, react, build, valve, jet, nozzle, loop) =======================
const MB = P(MAN_B);
/** he holds the hose nozzle out in his right hand, aimed at the mirror; the jet comes out of it */
export function bathPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "build") { const k = sm((F - B.building) / 10), face = step(F, [[0, FACES.focus], [B.water2, FACES.calm], [B.freon, FACES.proud]]);
    return stance({ at: MB, turn: aimAt(MB, [-0.25, 0, -2.1]) * 0.4 + faceCam(MB, F, "bath", 0) * 0.6, weight: 1, lean: [0, 0.25 * k], bend: [0, 0.3 * k], handR: [0.4, 0.2 - 0.15 * k, 0.6], handL: [-0.4, 0.25, 0.5], face: withBlink(face, F, [L(2) + 30]) }); }
  if (s === "valve") { return stance({ at: MB, turn: aimAt(MB, [VALVE[0], 0, VALVE[2]]), weight: 1, lean: [0, 0.35], bend: [0, 0.35], handR: REST_R, handL: REST_L, handRAt: D3([VALVE[0] + 0.045 * Math.cos((F - B.turns) * 0.15), VALVE[1] + 0.03, VALVE[2] + 0.045 * Math.sin((F - B.turns) * 0.15)]), face: FACES.focus }); }
  if (s === "nozzle") { const face = step(F, [[0, FACES.calm], [B.nozzle14, FACES.proud]]);
    return stance({ at: MB, turn: faceCam(MB, F, "bath", 0.25), weight: 1, head: { tilt: 0.08 }, handR: [0.3, 1.15, 0.65], handL: REST_L, face: withBlink(face, F, [L(14) + 20]) }); }
  const aim = aimAt(MB, MIRROR), wet = s === "jet" ? sm((F - B.blast) / 6) : 1;
  let face = s === "jet" ? step(F, [[0, FACES.focus], [B.blast, FACES.shock], [B.that4 - 4, FACES.idea]]) : step(F, [[0, FACES.laugh], [B.blasted, FACES.grin], [B.room, FACES.laugh]]);
  if (s === "jet") face = speaking(face, F, lineWords(4));
  if (s === "react") face = laughK(F, 0) > 0.5 ? FACES.laugh : FACES.grin;
  if (s === "loop") face = F >= B.lucky ? FACES.grin : FACES.laugh;
  return stance({ at: MB, turn: aim * 0.55 + faceCam(MB, F, "bath", 0) * 0.45, weight: -1, lean: [0, -0.08 * wet], handR: [0.75, 0.85, 0.55], handL: [-0.35, 0.55, 0.45], face: withBlink(face, F, [60, FRAMES - 30]) });
}
// ======================= THE YARD =======================
export function dadPose(F: number): Pose3 {
  const at = P(DAD_Y), s = shotAt(F).name, hit = s === "tease" ? sm((F - L(1) - 10) / 6) : s === "yard" ? sm((F - B.blasts) / 6) : 0;
  const face = hit > 0.3 ? (s === "yard" && F > B.dad ? FACES.laugh : FACES.shock) : FACES.calm;
  return stance({ at, turn: faceCam(at, F, "yard", -0.4), weight: 1, lean: [0, -0.15 * hit], handR: [0.55 + 0.2 * hit, 0.4 + 0.85 * hit, 0.35], handL: [-0.55 - 0.2 * hit, 0.4 + 0.85 * hit, 0.35], face: withBlink(face, F, []) });
}
const kidPose = (at0: [number, number], target: [number, number], F: number, faces: [number, Face][]): Pose3 => { const at = P(at0);
  return stance({ at, turn: towards(at, P(target)) * 0.6 + faceCam(at, F, "yard", 0) * 0.4, weight: 1, handR: [0.35, 0.85, 0.7], handL: [-0.2, 0.8, 0.75], face: withBlink(step(F, faces), F, []) }); };
export const kid1Pose = (F: number) => kidPose(K1, DAD_Y, F, [[0, FACES.grin], [B.blasts, FACES.laugh]]);
export const kid3Pose = (F: number) => kidPose(K3, DAD_Y, F, [[0, FACES.grin], [B.kids, FACES.laugh]]);
export function kid2Pose(F: number): Pose3 { const at = P(K2), sad = sm((F - B.dribble) / 6);
  return stance({ at, turn: faceCam(at, F, "yard", -0.5), weight: -1, head: { tilt: -0.1 * sad }, handR: [0.35, 0.75 - 0.15 * sad, 0.65], handL: REST_L, face: step(F, [[0, FACES.surprised], [B.dribble, FACES.sheepish]]) }); }
// ======================= THE SPACE LAB =======================
export function jplPose(F: number): Pose3 {
  const at = P(MAN_J), face = step(F, [[0, FACES.focus], [B.day, FACES.proud], [B.rocket, FACES.grin], [B.jupiter, FACES.happy]]), point = sm((F - B.rocket) / 8);
  return stance({ at, turn: faceCam(at, F, "jpl", 0.2), weight: 1, handR: [0.55, 0.6, 0.3], handRAt: point > 0.01 ? mixV(local([at[0], 1.21, at[1]], faceCam(at, F, "jpl", 0.2), 0.55, 0.6, 0.3), D3([0.05, 0.8, -2.2]), point) : undefined, handL: [-0.3, 0.75, 0.5], face: withBlink(face, F, [L(5) + 30]) });
}
// ======================= THE GARAGE =======================
export function garagePose(F: number): Pose3 {
  const at = P(MAN_G), pump = F >= B.plexiglas && F < B.bottle + 2 ? 0.5 + 0.5 * Math.sin((F - B.plexiglas) * 0.7) : 0, aim = F >= B.bottle ? 1 : 0;
  const face = step(F, [[0, FACES.focus], [B.builds, FACES.calm], [B.bottle, FACES.grin], [B.bottle + 10, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "garage", 0.35 * aim), feetTurn: faceCam(at, F, "garage", 0), weight: 1, handR: [0.35 + 0.15 * aim, 0.75 + 0.15 * aim, 0.5 + 0.2 * aim], handL: [-0.3, 0.75 + 0.1 * pump, 0.45 + 0.3 * pump], face: withBlink(face, F, [L(7) + 30]) });
}
// ======================= THE OFFICE =======================
const shake = (F: number, a: number, b: number) => F >= a && F < b ? 0.25 * Math.sin((F - a) * 0.6) : 0;
export function exec1Pose(F: number): Pose3 { const at = P(E1);
  return stance({ at, turn: faceCam(at, F, "office", 0.3), weight: -1, head: { tilt: shake(F, B.pass - 2, B.pass + 20) }, handR: [0.3, 0.75, 0.45], handL: [-0.3, 0.75, 0.45], face: step(F, [[0, FACES.snob], [B.yes, FACES.surprised], [B.super10, FACES.happy]]) }); }
export const handshake = (F: number) => F >= B.yes - 4 && F < B.launches ? sm((F - B.yes + 4) / 6) : 0;
const SHAKE_AT: V3 = D3([-0.35, 0.95, -1.75]);
export function exec2Pose(F: number): Pose3 { const at = P(E2), h = handshake(F);
  const face = step(F, [[0, FACES.disgust], [B.years, FACES.snob], [B.finally, FACES.idea], [B.yes, FACES.grin]]);
  return stance({ at, turn: faceCam(at, F, "office", -0.2) * (1 - h) + towards(at, P(MAN_O)) * h, feetTurn: faceCam(at, F, "office", -0.2), weight: 1, head: { tilt: shake(F, B.pass - 2, B.pass + 20) }, handR: [0.3, 0.75, 0.45], handL: [-0.3, 0.75, 0.45],
    handRAt: h > 0.01 ? mixV(local([at[0], 1.21, at[1]], towards(at, P(MAN_O)), 0.3, 0.75, 0.45), [SHAKE_AT[0] + 0.15, SHAKE_AT[1], SHAKE_AT[2] - 0.1], h) : undefined, face: withBlink(face, F, []) }); }
export function officePose(F: number): Pose3 { const at = P(MAN_O), h = handshake(F);
  const face = step(F, [[0, FACES.happy], [B.pass, FACES.sheepish], [B.years, FACES.worried], [B.yes, FACES.laugh], [B.launches, FACES.proud]]);
  return stance({ at, turn: faceCam(at, F, "office", -0.6) * (1 - h) + towards(at, P(E2)) * h, feetTurn: faceCam(at, F, "office", -0.6), weight: -1, handR: [0.4, 0.8, 0.55], handL: [-0.4, 0.55, 0.35], handRAt: h > 0.01 ? SHAKE_AT : undefined, face: withBlink(face, F, [L(8) + 30]) }); }

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "engineer", place: "bath", style: ENGINEER.style, pose: bathPose, shots: ["hook", "react", "build", "valve", "jet", "nozzle", "loop"] },
  { id: "dad", place: "yard", style: DAD.style, pose: dadPose, shots: ["tease", "yard"] },
  { id: "kid1", place: "yard", style: KID1.style, pose: kid1Pose, shots: ["tease", "yard"], scale: 0.72 },
  { id: "kid2", place: "yard", style: KID2.style, pose: kid2Pose, shots: ["dribble", "yard"], scale: 0.72 },
  { id: "kid3", place: "yard", style: KID3.style, pose: kid3Pose, shots: ["yard"], scale: 0.72 },
  { id: "engineer_lab", place: "jpl", style: ENGINEER_LAB.style, pose: jplPose, shots: ["jpl"] },
  { id: "engineer_garage", place: "garage", style: ENGINEER.style, pose: garagePose, shots: ["garage"] },
  { id: "engineer_office", place: "office", style: ENGINEER.style, pose: officePose, shots: ["office"] },
  { id: "exec1", place: "office", style: EXEC1.style, pose: exec1Pose, shots: ["office"] },
  { id: "exec2", place: "office", style: EXEC2.style, pose: exec2Pose, shots: ["office"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
const mixV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
void talk; void dl; void REST_R; void CRAFT; void ramp; 
