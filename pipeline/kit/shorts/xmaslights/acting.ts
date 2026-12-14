// Christmas lights short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { INVENTOR, REPORTER, DAD, MOM, CLERK, BUYER, FACES } from "./cast";
import { B, L, FRAMES, MAN_P, REPORTER_AT, DAD_AT, MOM_AT, MAN_L, CLERK_AT, BUYER_AT, TREE, m2D, shotAt, postCam, PLACE_AT, type Place } from "./layout";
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
const mixV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ======================= THE INVENTOR in the parlor (hook, wire, spin, reporter, loop) =======================
const MP = D2(MAN_P);
/** where his right hand reaches the tree while wiring (line 5): it moves up the tree with the bulbs */
export const wireHand = (F: number): V3 => { const t = Math.min(1, Math.max(0, (F - B.wires) / (B.walnut + 10 - B.wires))), a = t * 9, y = 0.55 + 0.85 * t;
  return D3([TREE.at[0] - (TREE.r * (1 - (y - TREE.base) / TREE.h) + 0.06) * Math.cos(0.6 + 0.35 * Math.sin(a)), y + 0.1, TREE.at[1] + 0.35]); };
export function parlorPose(F: number): Pose3 {
  const s = shotAt(F).name, turn = faceCam(MP, F, "parlor", 0.25);
  if (s === "wire") { const face = step(F, [[0, FACES.focus], [B.red, FACES.calm], [B.walnut, FACES.proud]]);
    return stance({ at: MP, turn: towards(MP, D2(TREE.at)) - 0.4, weight: 1, lean: [0, 0.1], handR: REST_R, handL: [-0.4, 0.7, 0.5], handRAt: wireHand(F), face: withBlink(face, F, [L(5) + 40]) }); }
  if (s === "spin") { const show = ramp(F, B.spinning - 4, B.spinning + 4), face = step(F, [[0, FACES.calm], [B.spinning, FACES.laugh]]);
    return stance({ at: MP, turn, weight: -1, handR: [0.55 + 0.25 * show, 0.32 + 0.9 * show, 0.12 + 0.3 * show], handL: REST_L, face: withBlink(face, F, []) }); }
  if (s === "reporter") { const face = step(F, [[0, FACES.proud], [B.one, FACES.grin]]);
    return stance({ at: MP, turn: towards(MP, D2(REPORTER_AT)) * 0.5 + turn * 0.5, weight: 1, handR: [0.6, 0.45, 0.25], handL: [-0.55, 0.45, 0.25], face: withBlink(face, F, [L(7) + 30]) }); }
  // hook and loop: he presents the glowing tree with an open hand, proud
  let face = step(F, [[0, FACES.proud], [B.pine, FACES.grin], [B.christmas0, FACES.laugh], [B.invented, FACES.proud]]);
  if (s === "loop") face = F >= B.show ? FACES.grin : F >= B.genius ? FACES.proud : FACES.calm;
  return stance({ at: MP, turn, weight: 1, head: { tilt: 0.06 }, handR: [0.85, 0.95, 0.35], handL: [-0.5, 0.35, 0.2], face: withBlink(face, F, [70, FRAMES - 40]) });
}
// ======================= THE REPORTER =======================
const RA = D2(REPORTER_AT);
export function reporterPose(F: number): Pose3 {
  const look = towards(RA, D2(TREE.at)), turn = look * 0.55 + faceCam(RA, F, "parlor", 0) * 0.45;
  let face = step(F, [[0, FACES.surprised], [B.visits + 6, FACES.wonder]]); face = speaking(face, F, lineWords(8));
  return stance({ at: RA, turn, weight: -1, head: { tilt: -0.08 }, handR: [0.35, 0.85, 0.5], handL: [-0.3, 0.8, 0.5], face: withBlink(face, F, [L(7) + 10]) });
}
// ======================= THE CANDLE FAMILY =======================
export function dadPose(F: number): Pose3 {
  const at = D2(DAD_AT), s = shotAt(F).name;
  if (s === "bucket") { const face = step(F, [[0, FACES.sheepish], [B.bucket, FACES.grin]]), up = ramp(F, B.bucket - 6, B.bucket + 2);
    return stance({ at, turn: faceCam(at, F, "candle", 0.2), weight: 1, handR: [0.55, 0.25 + 0.55 * up, 0.25 + 0.2 * up], handL: [-0.55, 0.3, 0.2], face: withBlink(face, F, [L(14) + 20]) }); }
  const scare = ramp(F, B.fire - 2, B.fire + 4), face = step(F, [[0, FACES.happy], [B.flames, FACES.calm], [B.fire, FACES.shock]]);
  return stance({ at, turn: faceCam(at, F, "candle", 0.35), weight: 1, lean: [0, -0.12 * scare], handR: [0.55 + 0.2 * scare, 0.32 + 0.85 * scare, 0.2 + 0.2 * scare], handL: [-0.55 - 0.2 * scare, 0.32 + 0.85 * scare, 0.2 + 0.2 * scare], face: withBlink(face, F, [L(2) + 30]) });
}
export function momPose(F: number): Pose3 {
  const at = D2(MOM_AT), scare = ramp(F, B.fire, B.fire + 6), face = step(F, [[0, FACES.happy], [B.needles, FACES.worried], [B.fire + 2, FACES.shock]]);
  return stance({ at, turn: faceCam(at, F, "candle", -0.3), weight: -1, lean: [0, -0.1 * scare], handR: [0.45, 0.6 + 0.7 * scare, 0.4], handL: [-0.45, 0.6 + 0.7 * scare, 0.4], face: withBlink(face, F, [L(2) + 50]) });
}
// ======================= THE LAB =======================
const ML = D2(MAN_L);
export const ideaK = (F: number) => ramp(F, B.bright - 4, B.bright + 2);
export function labPose(F: number): Pose3 {
  const up = ideaK(F), face = step(F, [[0, FACES.focus], [B.edison, FACES.calm], [B.bright, FACES.idea], [B.idea, FACES.grin]]);
  return stance({ at: ML, turn: faceCam(ML, F, "lab", 0), weight: 1, handR: [0.45, 0.75 + 0.8 * up, 0.45], handL: [-0.45, 0.75, 0.45], face: withBlink(face, F, [L(4) + 20]) });
}
// ======================= THE STORE =======================
const CA = D2(CLERK_AT), BA = D2(BUYER_AT);
export const handOver = (F: number) => ramp(F, B.box12 - 6, B.box12 + 4);
export function clerkPose(F: number): Pose3 {
  const h = handOver(F), face = step(F, [[0, FACES.happy], [B.stores, FACES.grin]]);
  return stance({ at: CA, turn: faceCam(CA, F, "store", 0), weight: 1, handR: [0.35, 0.85 + 0.1 * h, 0.55 + 0.3 * h], handL: [-0.35, 0.85 + 0.1 * h, 0.55 + 0.3 * h], face: withBlink(face, F, [L(12) + 20]) });
}
export function buyerPose(F: number): Pose3 {
  const face = step(F, [[0, FACES.calm], [B.box12, FACES.happy], [B.rent, FACES.idea]]);
  return stance({ at: BA, turn: faceCam(BA, F, "store", -0.6), weight: -1, handR: [0.5, 0.32, 0.12], handL: [-0.5, 0.32, 0.12], face: withBlink(face, F, [L(12) + 40]) });
}

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean };
export const ACTORS: Actor[] = [
  { id: "inventor", place: "parlor", style: INVENTOR.style, pose: parlorPose, shots: ["hook", "wire", "spin", "reporter", "loop"] },
  { id: "reporter", place: "parlor", style: REPORTER.style, pose: reporterPose, shots: ["reporter"] },
  { id: "inventor_lab", place: "lab", style: INVENTOR.style, pose: labPose, shots: ["lab"] },
  { id: "dad", place: "candle", style: DAD.style, pose: dadPose, shots: ["candles", "bucket"] },
  { id: "mom", place: "candle", style: MOM.style, pose: momPose, shots: ["candles"] },
  { id: "clerk", place: "store", style: CLERK.style, pose: clerkPose, shots: ["store"] },
  { id: "buyer", place: "store", style: BUYER.style, pose: buyerPose, shots: ["store"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void talk; void dl; void mixV;
