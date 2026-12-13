// Microwave short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { stepWalk, talk, blinkAt, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { INVENTOR, ASSISTANT, CHEF, KID, PARENT, FACES } from "./cast";
import { B, L, POP, EGG_BOOM, BENCH, INV_AT, MAG, ASSIST, EGG, TINY, OVEN, CHEF_AT, COUNTER, KID_AT, PARENT_AT, D_SCALE, m2D, barOut, shotAt, postCam, PLACE_AT, FRAMES, type Place } from "./layout";
import { WORDS } from "./words";

export const HAND_R = 0.08 * D_SCALE;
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

// ======================= THE INVENTOR (lab) =======================
const IV = D2(INV_AT), IV_TURN = 0.18;
const ivHips: V3 = [IV[0], 1.21, IV[1]];
/** his left hand resting on the bench top */
export const INV_HAND_ON_BENCH: V3 = D3([INV_AT[0] - 0.24, BENCH.top + HAND_R + 0.001, BENCH.at[1] - 0.35]);
/** the bar in his right hand: from the trouser pocket up to in front of his face */
const POCKET: V3 = local(ivHips, IV_TURN, 0.45, -0.1, 0.12), BAR_UP: V3 = local(ivHips, IV_TURN, 0.3, 0.98, 0.75);
const HORN_HAND: V3 = D3([MAG.horn[0] - 0.2, MAG.horn[1] + 0.02, MAG.horn[2] - 0.08]);
function inventorLab(F: number): Pose3 {
  const s = shotAt(F).name, turn = IV_TURN;
  let handR: V3 = BAR_UP, handL: V3 = INV_HAND_ON_BENCH, lean: [number, number] = [0, 0.04], face: Face = FACES.calm, head: Pose3["head"] = { tilt: 0.04 };
  if (s === "hook" || s === "loop") {
    const point = s === "hook" ? ramp(F, B.magnetron - 6, B.magnetron + 2) * (1 - ramp(F, B.magnetron + 40, B.magnetron + 50)) : 0;
    handL = mix3(INV_HAND_ON_BENCH, D3([MAG.at[0] - 0.12, BENCH.top + 0.38, MAG.at[1] + 0.05]), point);
    const drop = s === "hook" ? ramp(F, B.reveal + 20, B.reveal + 34) : 0;   // the bar goes back down to his side as the camera pulls back
    handR = mix3(BAR_UP, local(ivHips, turn, 0.5, 0.3, 0.12), drop);
    face = s === "loop" ? FACES.disgust : step(F, [[0, FACES.disgust], [B.machine, FACES.surprised], [B.reveal, FACES.proud], [B.magnetron, FACES.grin]]);
    head = { tilt: 0.06 * (1 - drop), turn: -0.15 * point };
  } else if (s === "pocket") {
    handR = mix3(POCKET, BAR_UP, barOut(F));
    face = step(F, [[0, FACES.calm], [B.reaches + 6, FACES.focus], [B.soup - 2, FACES.surprised], [B.soup + 14, FACES.disgust], [B.pants, FACES.sheepish]]);
    lean = [0, 0.04 + 0.06 * ramp(F, B.soup - 2, B.soup + 4)];
  } else if (s === "popcorn") {
    const wave = ramp(F, B.sends - 4, B.sends + 2) * (1 - ramp(F, B.sends + 18, B.sends + 26));
    const catchK = ramp(F, B.bag + 4, B.bag + 12), hold = ramp(F, B.holds - 6, B.holds + 4);
    const catchAt = local(ivHips, turn, 0.55, 0.85, 0.55);
    handR = mix3(mix3(mix3(local(ivHips, turn, 0.5, 0.3, 0.12), local(ivHips, turn, 0.75, 1.7, 0.3), wave), catchAt, catchK), HORN_HAND, hold);
    face = step(F, [[0, FACES.idea], [B.bag + 6, FACES.grin], [B.holds, FACES.focus], [B.popping, FACES.surprised]]);
  } else if (s === "snow") {
    const k = laughK(F, 0);
    handR = local(ivHips, turn, 0.85, 1.55 + 0.1 * k, 0.3); handL = local(ivHips, turn, -0.85, 1.55 + 0.1 * k, 0.3);
    face = { ...FACES.laugh, mouthOpen: 0.5 + 0.4 * k }; lean = [0, -0.08 - 0.05 * k]; head = { tilt: 0.05 * k };
  } else if (s === "egg") {
    const boom = F >= EGG_BOOM ? 1 - ramp(F, EGG_BOOM + 30, EGG_BOOM + 45) : 0, recoil = ramp(F, EGG_BOOM, EGG_BOOM + 3) * boom;
    handR = mix3(local(ivHips, turn, 0.4, 0.9, 0.5), local(ivHips, turn, 0.55, 1.75, 0.35), recoil);
    handL = mix3(INV_HAND_ON_BENCH, local(ivHips, turn, -0.55, 1.75, 0.35), recoil);
    face = step(F, [[0, FACES.focus], [B.shakes, FACES.wonder], [B.wobbles, FACES.worried], [EGG_BOOM, FACES.shock], [EGG_BOOM + 34, FACES.sheepish]]);
    lean = [0, 0.12 * (1 - recoil) - 0.14 * recoil];
  }
  return stance({ at: IV, turn, weight: 1, open: 0.05, lean, head, handR: REST_R, handL: REST_L, handRAt: handR, handLAt: handL, elbowR: dl(turn, 1, -0.2, -0.5), elbowL: dl(turn, -1, -0.2, -0.4), face: withBlink(face, F, [70, 300, 520, FRAMES - 40]) });
}
/** the bar, held in the right hand (lab shots); the world hangs it below the hand ball */
export const barInHand = (F: number) => { const s = shotAt(F).name; return s === "hook" || s === "pocket" || s === "loop"; };

/** macro: he is tiny among the water molecules; in "dance" he dances (bounce, arms up in turn) */
function inventorMacro(F: number): Pose3 {
  const at = D2(TINY), s = shotAt(F).name, turn = faceCam(at, F, "macro", 0.3), dance = s === "dance";
  const b = dance ? Math.abs(Math.sin(F * 0.42)) : 0, side = dance ? Math.sin(F * 0.21) : 0;
  const face = dance ? FACES.laugh : step(F, [[0, FACES.wonder], [B.flip, FACES.surprised], [B.jiggling, FACES.grin]]);
  return stance({ at, turn, weight: side > 0 ? 1 : -1, hipsDy: -0.12 * b, lean: [0.08 * side, 0],
    handR: dance ? [0.7, 1.6 - 0.9 * Math.max(0, -side), 0.3] : [0.75, 1.2, 0.4], handL: dance ? [-0.7, 1.6 - 0.9 * Math.max(0, side), 0.3] : REST_L, face: withBlink(face, F, [L(9) + 40, L(11) + 20]) });
}
/** diner: he stands proud beside his oven, one hand on its side */
const INV_DINER: [number, number] = [1.36, -1.5];
export const INV_HAND_ON_OVEN: V3 = D3([OVEN.at[0] + OVEN.w / 2 + HAND_R + 0.001, 0.95, OVEN.at[1] + 0.22]);
function inventorDiner(F: number): Pose3 {
  const at = D2(INV_DINER), turn = faceCam(at, F, "diner", 0.4);
  const face = step(F, [[0, FACES.proud], [B.costs, FACES.sheepish], [B.where, FACES.sheepish]]);
  return stance({ at, turn, weight: -1, handR: REST_R, handL: REST_L, handLAt: INV_HAND_ON_OVEN, face: withBlink(face, F, [L(14) + 30, L(15) + 50]) });
}
export function inventorPose(F: number): Pose3 {
  const p = shotAt(F).place;
  if (p === "macro") return inventorMacro(F);
  if (p === "diner") return inventorDiner(F);
  return inventorLab(F);
}

// ======================= THE ASSISTANT (lab) =======================
const AS_FROM = D2(ASSIST.from), AS_TO = D2(ASSIST.to), AS_HEAD = towards(AS_FROM, AS_TO), AS_STEPS = 3;
export const AS_PLAN: StepPlan = { f0: L(4) + 2, origin: AS_FROM, heading: AS_HEAD, L: (Math.hypot(AS_TO[0] - AS_FROM[0], AS_TO[1] - AS_FROM[1]) - 0.07) / (AS_STEPS - 1), width: 0.17, steps: AS_STEPS, height: 1.21, drop: 0.12 };
export const AS_WALK_END = AS_PLAN.f0 + Math.ceil(AS_STEPS * 10.6);
/** the toss: the bag leaves her hand on "bag" and lands in his at +12 f */
export const TOSS = { f0: B.bag, f1: B.bag + 12 };
export function assistantPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "snow") {
    const at = AS_TO, turn = faceCam(at, F, "lab", -0.2), k = laughK(F, 3);
    const face = speaking({ ...FACES.happy, mouthOpen: 0.6 }, F, lineWords(6));
    return stance({ at, turn, weight: -1, lean: [0, -0.06 * k], handR: [0.8, 1.6 + 0.12 * k, 0.35], handL: [-0.8, 1.6 + 0.12 * k, 0.35], face: withBlink(face, F, [L(6) + 30]) });
  }
  const w = stepWalk(AS_PLAN, F), done = ramp(F, AS_WALK_END - 4, AS_WALK_END + 6), turn = mix(AS_HEAD, towards(AS_TO, IV) * 0.6 + faceCam(AS_TO, F, "lab") * 0.4, done);
  const toss = ramp(F, TOSS.f0 - 8, TOSS.f0) * (1 - ramp(F, TOSS.f0 + 2, TOSS.f0 + 10));
  const handR = mix3(local(w.hips, turn, 0.3, 0.95, 0.45), local(w.hips, turn, 0.55, 1.6, 0.75), toss), sw = 0.25 * w.forwardR;
  const face = step(F, [[0, FACES.happy], [TOSS.f0, FACES.grin], [B.popping, FACES.surprised]]);
  return { hips: w.hips, turn, lean: [0, 0.05 * w.env], footR: w.footR, footL: w.footL, handR, handL: local(w.hips, turn, -0.5, 0.3, 0.12 + sw),
    elbowPoleR: dl(turn, 1, -0.4, -0.3), elbowPoleL: dl(turn, -1, -0.3, -0.4), kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1), head: { tilt: 0.04 }, face: withBlink(face, F, [L(4) + 60]) };
}

// ======================= DINER: THE CHEF =======================
export function chefPose(F: number): Pose3 {
  const at = D2(CHEF_AT), s = shotAt(F).name, look = towards(CHEF_AT, OVEN.at), turn = s === "chef" ? faceCam(at, F, "diner", -0.2) : mix(look, faceCam(at, F, "diner"), 0.35);
  const shrug = s === "chef" ? ramp(F, B.where - 4, B.where + 4) : 0;
  let face = step(F, [[0, FACES.wonder], [B.tall, FACES.surprised], [B.weighs, FACES.shock], [B.costs, FACES.worried], [B.where, FACES.worried]]);
  face = speaking(face, F, lineWords(16));
  return stance({ at, turn, weight: 1, lean: [0, -0.06 * ramp(F, B.tall - 4, B.tall + 6)], head: { tilt: -0.08 * ramp(F, B.tall - 4, B.tall + 6) + 0.08 * shrug },
    handR: [0.9 * shrug + 0.5 * (1 - shrug), 0.32 + 0.9 * shrug, 0.12 + 0.3 * shrug], handL: [-0.9 * shrug - 0.5 * (1 - shrug), 0.32 + 0.9 * shrug, 0.12 + 0.3 * shrug], face: withBlink(face, F, [L(14) + 50]) });
}

// ======================= KITCHEN: KID AND PARENT =======================
export function kidPose(F: number): Pose3 {
  const at = D2(KID_AT), turn = mix(towards(KID_AT, COUNTER.at), faceCam(at, F, "kitchen"), 0.4);
  const jump = shotAt(F).name === "hum" ? Math.abs(Math.sin((F - L(18)) * 0.3)) * ramp(F, B.hums, B.hums + 4) : 0;
  const face = step(F, [[0, FACES.surprised], [B.shrinks, FACES.shock], [B.counter, FACES.happy], [B.hums, FACES.laugh]]);
  return stance({ at, turn, weight: 1, hipsDy: -0.1 * jump, handR: jump > 0 ? [0.6, 1.5, 0.3] : REST_R, handL: jump > 0 ? [-0.6, 1.5, 0.3] : REST_L, face: withBlink(face, F, [L(17) + 30]) });
}
export function parentPose(F: number): Pose3 {
  const at = D2(PARENT_AT), turn = mix(towards(PARENT_AT, COUNTER.at), faceCam(at, F, "kitchen"), 0.45);
  const face = step(F, [[0, FACES.worried], [B.shrinks, FACES.surprised], [B.counter + 6, FACES.proud]]);
  return stance({ at, turn, weight: -1, handR: REST_R, handL: [-0.3, 0.9, 0.45], face: withBlink(face, F, [L(17) + 50, L(18) + 20]) });
}

// ---------- who is where, and in which shots they are built ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[] };
export const ACTORS: Actor[] = [
  { id: "inventor", place: "lab", style: INVENTOR.style, pose: inventorPose, shots: ["hook", "pocket", "popcorn", "snow", "egg", "loop"] },
  { id: "inventor_macro", place: "macro", style: INVENTOR.style, pose: inventorPose, shots: ["waves", "dance"] },
  { id: "inventor_diner", place: "diner", style: INVENTOR.style, pose: inventorPose, shots: ["diner", "chef"] },
  { id: "assistant", place: "lab", style: ASSISTANT.style, pose: assistantPose, shots: ["popcorn", "snow"] },
  { id: "chef", place: "diner", style: CHEF.style, pose: chefPose, shots: ["diner", "chef"] },
  { id: "kid", place: "kitchen", style: KID.style, pose: kidPose, shots: ["shrink", "hum"] },
  { id: "parent", place: "kitchen", style: PARENT.style, pose: parentPose, shots: ["shrink", "hum"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void EGG; void POP; void COUNTER;
