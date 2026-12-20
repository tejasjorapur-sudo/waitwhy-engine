// Kleenex short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { HER_S, WORKER_S, SOLDIER_S, NURSE_S, CLERK_S, BOSS_S, MAN_S, WALK1, WALK2, FACES } from "./cast";
import { B, L, FRAMES, HER, BOX, WORKER, ROLLER, SOLDIER, NURSE, CLERK, BOSS, MAN, WALKERS, BIN, m2D, shotAt, postCam, PLACE_AT, sm, hookU, wipe, sneezeK, throwK, crowdK, POPS, type Place } from "./layout";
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

// ======================= HER at the vanity =======================
const HR = P(HER);
/** how far her hand is up out of the box for pop n (0..1), and which pop */
export const pullK = (F: number) => { let best = 0; for (const p of POPS) { const u = F - p + 2; if (u >= 0 && u < 22) best = Math.max(best, u < 8 ? sm(u / 8) * 0.25 : u < 12 ? 0.25 : Math.sin(Math.PI * 0.5 * (u - 12) / 10) + 0.25 * (1 - (u - 12) / 10)); } return Math.min(1, best); };
/** is she holding a pulled tissue (after the grab, while the hand rises) */
export const pulling = (F: number) => POPS.some((p) => F - p + 2 >= 10 && F - p + 2 < 26);
export function herPose(F: number): Pose3 {
  const s = shotAt(F).name, fc = (o = 0) => faceCam(HR, F, "vanity", o);
  if (s === "box") { const up = pullK(F), face = step(F, [[0, FACES.happy], [B.now, FACES.proud]]);
    return stance({ at: HR, turn: fc(0.2), feetTurn: fc(0.2), weight: 1, lean: [0, 0.08], handR: [0.4, 0.9, 0.7], handRAt: D3([BOX[0], BOX[1] + 0.14 + 0.28 * up, BOX[2] - 0.02]), handL: [-0.4, 0.85, 0.5], face: withBlink(face, F, [L(12) + 30]) }); }
  if (s === "whip") { const w = sm((F - B.wiping + 8) / 8), [dx, dy] = wipe(F), face = step(F, [[0, FACES.surprised], [B.y1924, FACES.calm], [B.kleenex6, FACES.proud], [B.wiping, FACES.happy]]);
    return stance({ at: HR, turn: fc(0), feetTurn: fc(0), weight: 1, head: { tilt: 0.08 * w }, handR: [0.4 - 0.15 * w + dx * w * 2, 0.9 + 0.52 * w + dy * w * 2, 0.55 + 0.33 * w], handL: [-0.4, 0.85, 0.5], face: withBlink(face, F, [L(5) + 20]) }); }
  // hook, insert and loop: she wipes the cold cream off her cheek with the tissue
  const u = hookU(s, F), [dx, dy] = wipe(u);
  let face = step(F, [[0, FACES.calm], [B.gas0, FACES.surprised], [B.well, FACES.sheepish]]);
  if (s === "loop") face = F >= B.nose ? FACES.grin : F >= B.makeup14 ? FACES.proud : FACES.calm;
  return stance({ at: HR, turn: fc(0), feetTurn: fc(0), weight: 1, head: { tilt: 0.08 }, handR: [0.25 + dx * 2, 1.42 + dy * 2, 0.88], handL: [-0.4, 0.85, 0.5], face: withBlink(face, F, [40, FRAMES - 40]) });
}
// ======================= the MILL worker =======================
export function workerPose(F: number): Pose3 { const at = P(WORKER), s = shotAt(F).name, lift = s === "mill" ? sm((F - B.crepe + 4) / 10) : 0;
  const face = step(F, [[0, FACES.calm], [B.cotton, FACES.worried], [B.kimberly, FACES.idea], [B.crepe, FACES.proud]]);
  return stance({ at, turn: faceCam(at, F, "mill", 0.1), feetTurn: faceCam(at, F, "mill", 0.1), weight: 1, lean: [0, 0.08], handR: [0.5, 0.9 + 0.7 * lift, 0.6 + 0.2 * lift], handL: [-0.5, 0.9 + 0.7 * lift, 0.6 + 0.2 * lift], face: withBlink(face, F, [L(1) + 20, L(2) + 40]) }); }
// ======================= AID tent =======================
export function soldierPose(F: number): Pose3 { const at = P(SOLDIER), up = sm((F - B.filters3 + 4) / 8);
  return stance({ at, turn: faceCam(at, F, "aid", 0.35), feetTurn: faceCam(at, F, "aid", 0.35), weight: -1, handR: [0.4, 0.7, 0.4], handL: [-0.35 + 0.15 * up, 0.6 + 1.0 * up, 0.35 + 0.25 * up], face: FACES.calm }); }
export function nursePose(F: number): Pose3 { const at = P(NURSE), open = sm((F - B.bandages + 2) / 10), face = step(F, [[0, FACES.happy], [B.masks3, FACES.proud]]);
  return stance({ at, turn: faceCam(at, F, "aid", -0.35), feetTurn: faceCam(at, F, "aid", -0.35), weight: 1, handR: [0.25 + 0.25 * open, 1.0, 0.6], handL: [-0.25 - 0.25 * open, 1.0, 0.6], face: withBlink(face, F, [L(3) + 15]) }); }
// ======================= STOCK clerk =======================
export function clerkPose(F: number): Pose3 { const at = P(CLERK), sc = F >= B.stuffed - 4 ? 1 : 0, face = step(F, [[0, FACES.calm], [B.warehouses, FACES.surprised], [B.stuffed, FACES.worried]]);
  return stance({ at, turn: faceCam(at, F, "stock", 0.15), feetTurn: faceCam(at, F, "stock", 0.15), weight: 1, head: { tilt: -0.1 * sc }, handR: [0.35 - 0.1 * sc, 0.6 + 1.6 * sc + 0.05 * Math.sin(F * 0.8) * sc, 0.35], handL: REST_L, face: withBlink(face, F, [L(4) + 20]) }); }
// ======================= OFFICE boss =======================
export function bossPose(F: number): Pose3 { const at = P(BOSS), shock = sm((F - B.blowing + 6) / 6);
  const base = step(F, [[0, FACES.calm], [B.customers, FACES.focus], [B.really, FACES.surprised], [B.blowing - 4, FACES.shock], [B.noses, FACES.disgust]]), face = speaking(base, F, lineWords(8));
  return stance({ at, turn: faceCam(at, F, "office", 0), feetTurn: faceCam(at, F, "office", 0), weight: 1, lean: [0, -0.08 * shock], handR: [0.3 + 0.2 * shock, 1.2 + 0.35 * shock, 0.6], handL: [-0.3 - 0.2 * shock, 1.2 + 0.35 * shock, 0.6], face: withBlink(face, F, [L(7) + 20]) }); }
// ======================= STREET =======================
export function manPose(F: number): Pose3 { const at = P(MAN), s = shotAt(F).name;
  if (s === "crowd") { const k = crowdK(F); return stance({ at, turn: faceCam(at, F, "street", 0), feetTurn: faceCam(at, F, "street", 0), weight: 1, lean: [0, 0.15 * k], head: { tilt: 0.15 * k }, handR: [0.25, 1.45, 0.88], handL: [-0.4, 0.7, 0.4], face: k > 0.6 ? FACES.sneeze : FACES.worried }); }
  const k = sneezeK(F), t = throwK(F), face = step(F, [[0, FACES.worried], [B.handkerchief - 6, FACES.sneeze], [B.handkerchief + 8, FACES.sheepish], [B.away, FACES.happy], [B.pocket, FACES.proud]]);
  const hr: V3 = t > 0 ? [0.25 + 0.4 * t, 1.45 - 0.65 * t, 0.88 - 0.2 * t] : [0.25, 1.45, 0.88];
  return stance({ at, turn: faceCam(at, F, "street", 0.2), feetTurn: faceCam(at, F, "street", 0.2), weight: 1, lean: [0, 0.15 * k], head: { tilt: 0.15 * k }, handR: hr, handL: [-0.4, 0.7, 0.4], face: withBlink(face, F, [L(9) + 50]) }); }
const walker = (i: number) => (F: number): Pose3 => { const at = P(WALKERS[i]), k = crowdK(F - i * 3);
  return stance({ at, turn: faceCam(at, F, "street", i ? -0.45 : 0.45), feetTurn: faceCam(at, F, "street", i ? -0.45 : 0.45), weight: i ? 1 : -1, lean: [0, 0.22 * k], head: { tilt: 0.25 * k }, handR: [0.25, 1.45, 0.88], handL: [-0.4, 0.6 + 0.6 * k, 0.4], face: k > 0.6 ? FACES.sneeze : FACES.worried }); };
export const walk0 = walker(0), walk1 = walker(1);

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "her", place: "vanity", style: HER_S.style, pose: herPose, shots: ["hook", "insert", "whip", "box", "loop"] },
  { id: "worker", place: "mill", style: WORKER_S.style, pose: workerPose, shots: ["title", "mill"] },
  { id: "soldier", place: "aid", style: SOLDIER_S.style, pose: soldierPose, shots: ["aid"] },
  { id: "nurse", place: "aid", style: NURSE_S.style, pose: nursePose, shots: ["aid"] },
  { id: "clerk", place: "stock", style: CLERK_S.style, pose: clerkPose, shots: ["stock"] },
  { id: "boss", place: "office", style: BOSS_S.style, pose: bossPose, shots: ["letters"] },
  { id: "man", place: "street", style: MAN_S.style, pose: manPose, shots: ["street", "crowd"] },
  { id: "walk0", place: "street", style: WALK1.style, pose: walk0, shots: ["street", "crowd"] },
  { id: "walk1", place: "street", style: WALK2.style, pose: walk1, shots: ["street", "crowd"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F).name; const p = shotAt(F).place; return ACTORS.filter((a) => a.shots.includes(s) && a.place === p); };
void talk; void dl; void REST_R; void ramp; void laughK; void aimAt; void towards; void ROLLER; void BIN; void mixV;
