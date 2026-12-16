// WD-40 short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { CHEMIST, PARTNER1, PARTNER2, WORKER, CLERK as CLERK_S, BUYER as BUYER_S, GUARD1, GUARD2, FACES } from "./cast";
import { B, L, FRAMES, CHEM, CHEM_BOARD, BOLT, BOARD, FLASK40, ENGS, MISSILE, WORKER_M, WORKER_S, DOOR, WORKER_G, BIKE, CLERK, BUYER, GUARDS, PEDESTAL, m2D, shotAt, postCam, PLACE_AT, sm, type Place } from "./layout";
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

// ======================= THE CHEMIST in the lab =======================
const CB = P(CHEM), CBB = P(CHEM_BOARD);
export function chemPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "tally") { const face = step(F, [[0, FACES.focus], [100, FACES.proud]]), w = 0.5 + 0.5 * Math.sin(F * 0.5);
    return stance({ at: CBB, turn: aimAt(CBB, BOARD) * 0.3 + faceCam(CBB, F, "lab", 0) * 0.7, feetTurn: aimAt(CBB, BOARD) * 0.3 + faceCam(CBB, F, "lab", 0) * 0.7, weight: 1, handR: [0.5, 1.1 + 0.08 * w, 0.6], handL: REST_L, face: withBlink(face, F, [100]) }); }
  if (s === "formula") { const pour = sm((F - B.pushes) / 8), face = step(F, [[0, FACES.focus], [B.metal, FACES.calm]]);
    return stance({ at: CB, turn: faceCam(CB, F, "lab", 0.4), weight: 1, lean: [0, 0.1], handR: [0.35, 0.85 + 0.2 * pour, 0.6], handL: [-0.35, 0.75, 0.55], face: withBlink(face, F, [L(3) + 20]) }); }
  if (s === "fails") { const face = step(F, [[0, FACES.focus], [B.fail1, FACES.disgust], [B.fail2 - 4, FACES.focus], [B.fail2, FACES.shock], [B.fail3 - 4, FACES.focus], [B.fail3, FACES.sheepish]]);
    const flinch = Math.max(...[B.fail1, B.fail2, B.fail3].map((f) => (F >= f && F < f + 10 ? 1 - (F - f) / 10 : 0)));
    return stance({ at: CB, turn: faceCam(CB, F, "lab", 0.25), weight: 1, lean: [0, -0.15 * flinch], handR: [0.45 + 0.2 * flinch, 0.6 + 0.6 * flinch, 0.4], handL: [-0.45 - 0.2 * flinch, 0.6 + 0.6 * flinch, 0.4], face: withBlink(face, F, []) }); }
  if (s === "forty") { const up = sm((F - B.works) / 6), face = step(F, [[0, FACES.focus], [B.works, FACES.laugh], [B.name, FACES.proud], [B.water, FACES.grin]]);
    return stance({ at: CB, turn: faceCam(CB, F, "lab", 0.1), weight: -1, head: { tilt: 0.06 }, handR: [0.45 + 0.15 * up, 0.75 + 0.75 * up, 0.45], handL: [-0.45 - 0.15 * up, 0.75 + 0.75 * up, 0.45], face: withBlink(face, F, [L(6) + 50]) }); }
  // hook and loop: he sprays the rusty gear on the bench with the can in his right hand
  let face = step(F, [[0, FACES.focus], [B.forty0, FACES.grin], [B.made, FACES.proud], [B.garage, FACES.laugh]]);
  if (s === "loop") face = F >= B.stubborn ? FACES.sheepish : F >= B.genius ? FACES.proud : FACES.focus;
  return stance({ at: CB, turn: faceCam(CB, F, "lab", 0.15), weight: 1, lean: [0, 0.08], handR: [0.4, 0.95, 0.8], handRAt: D3([BOLT[0] - 0.05, BOLT[1] + 0.18, BOLT[2] - 0.32]), handL: [-0.4, 0.5, 0.35], face: withBlink(face, F, [60, FRAMES - 30]) });
}
// ======================= THE HANGAR =======================
const engPose = (i: number) => (F: number): Pose3 => { const at = P(ENGS[i]), up = towards(at, P(MISSILE.at));
  const face = step(F, [[0, [FACES.worried, FACES.surprised, FACES.disgust][i]], [B.rusting, FACES.worried]]);
  return stance({ at, turn: up * 0.6 + faceCam(at, F, "hangar", 0) * 0.4, weight: i === 1 ? 1 : -1, head: { tilt: -0.25 }, handR: [0.45, 0.45 + (i === 2 ? 0.7 : 0), 0.3], handL: [-0.45, i === 0 ? 1.1 : 0.4, 0.35], face: withBlink(face, F, [L(2) + 20 + i * 15]) }); };
export const eng0 = engPose(0), eng1 = engPose(1), eng2 = engPose(2);
export function workerHangar(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "sneak") { const at = P(WORKER_S), face = step(F, [[0, FACES.snob], [B.sneaking, FACES.grin]]);
    return stance({ at, turn: faceCam(at, F, "hangar", -0.7), weight: 1, lean: [0, 0.1], head: { tilt: 0.1 }, handR: [0.25, 0.8, 0.6], handL: [-0.25, 0.8, 0.6], face: withBlink(face, F, [L(8) + 30]) }); }
  const at = P(WORKER_M), face = step(F, [[0, FACES.focus], [B.sprays, FACES.calm], [B.atlas, FACES.proud]]);
  return stance({ at, turn: towards(at, P(MISSILE.at)) * 0.7 + faceCam(at, F, "hangar", 0) * 0.3, weight: 1, handR: [0.35, 1.0, 0.75], handL: [-0.3, 0.6, 0.4], face: withBlink(face, F, [L(7) + 20]) });
}
// ======================= THE GARAGE (home) =======================
const WG = P(WORKER_G);
export function workerHome(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "tease") { const face = step(F, [[0, FACES.focus], [B.wd, FACES.happy]]);
    return stance({ at: WG, turn: towards(WG, [m2D(DOOR.x), m2D(DOOR.z - DOOR.w / 2)]) * 0.6 + faceCam(WG, F, "garage", 0) * 0.4, weight: 1, handR: [0.4, 1.0, 0.75], handL: REST_L, face: withBlink(face, F, [L(1) + 30]) }); }
  const tgt = F < B.bikes - 4 ? [DOOR.x, DOOR.z] as [number, number] : [BIKE[0], BIKE[2]] as [number, number];
  const face = step(F, [[0, FACES.happy], [B.bikes, FACES.grin], [B.bolts, FACES.laugh]]);
  return stance({ at: WG, turn: towards(WG, P(tgt)) * 0.55 + faceCam(WG, F, "garage", 0) * 0.45, feetTurn: faceCam(WG, F, "garage", 0) * 0.6, weight: 1, handR: [0.4, F >= B.bikes - 4 ? 0.5 : 1.0, 0.75], handL: REST_L, face: withBlink(face, F, []) });
}
// ======================= THE STORE =======================
export function clerkPose(F: number): Pose3 { const at = P(CLERK), up = sm((F - B.stores) / 8);
  return stance({ at, turn: faceCam(at, F, "store", 0), weight: 1, handR: [0.4, 0.85 + 0.4 * up, 0.55], handL: [-0.35, 0.85, 0.55], face: withBlink(step(F, [[0, FACES.happy], [B.stores, FACES.grin], [B.toolbox, FACES.laugh]]), F, [L(10) + 20]) }); }
export function buyerPose(F: number): Pose3 { const at = P(BUYER), grab = sm((F - B.sells) / 8);
  return stance({ at, turn: faceCam(at, F, "store", -0.6), weight: -1, handR: [0.5, 0.5 + 0.55 * grab, 0.2 + 0.3 * grab], handL: REST_L, face: withBlink(step(F, [[0, FACES.calm], [B.stores, FACES.happy], [B.planet, FACES.laugh]]), F, []) }); }
// ======================= THE VAULT =======================
const guardPose = (i: number) => (F: number): Pose3 => { const at = P(GUARDS[i]), stiff = sm((F - B.armed + 4) / 6);
  return stance({ at, turn: faceCam(at, F, "vault", i ? -0.2 : 0.2), weight: i ? 1 : -1, lean: [0, -0.05 * stiff], handR: [0.4, 0.45 + 0.45 * stiff, 0.35 + 0.15 * stiff], handL: [-0.4, 0.45 + 0.45 * stiff, 0.35 + 0.15 * stiff], face: step(F, [[0, FACES.snob], [B.armed, FACES.focus]]) }); };
export const guard0 = guardPose(0), guard1 = guardPose(1);

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "chemist", place: "lab", style: CHEMIST.style, pose: chemPose, shots: ["hook", "tally", "formula", "fails", "forty", "loop"] },
  { id: "eng0", place: "hangar", style: PARTNER1.style, pose: eng0, shots: ["hangar"] },
  { id: "eng1", place: "hangar", style: CHEMIST.style, pose: eng1, shots: ["hangar"] },
  { id: "eng2", place: "hangar", style: PARTNER2.style, pose: eng2, shots: ["hangar"] },
  { id: "worker", place: "hangar", style: WORKER.style, pose: workerHangar, shots: ["missile", "sneak"] },
  { id: "worker_home", place: "garage", style: WORKER.style, pose: workerHome, shots: ["tease", "home"] },
  { id: "clerk", place: "store", style: CLERK_S.style, pose: clerkPose, shots: ["store"] },
  { id: "buyer", place: "store", style: BUYER_S.style, pose: buyerPose, shots: ["store"] },
  { id: "guard0", place: "vault", style: GUARD1.style, pose: guard0, shots: ["vault"] },
  { id: "guard1", place: "vault", style: GUARD2.style, pose: guard1, shots: ["vault"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void talk; void dl; void REST_R; void ramp; void mixV; void FLASK40; void PEDESTAL; void speaking; void lineWords; void laughK;
