// Post-it short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { stepWalk, talk, blinkAt, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { CHEMIST, COWORKER, COWORKER_ROBE, MOCKER1, MOCKER2, CHOIR as CHOIR_CAST, WORKER1, WORKER2, DESK_WORKER, QUEUE_CAST, FACES } from "./cast";
import { B, BURST, L, BENCH, CHEMIST_AT, STRIP, JAR, SHELF, SHELF_CHEMIST, MOCKERS, TIPS, HALL_WALK, HALL_WORKERS, COWORKER_AT, BENCH1_Z, SEAT, CHOIR, LECTERN, LECTERN_COWORKER,
  TINY_CHEMIST, NOTE, BOOTH, BOOTH_CHEMIST, QUEUE, DESK, DESK_WORKER as DESK_AT, D_SCALE, m2D, stripEnd, shotAt, postCam, PLACE_AT, type Place } from "./layout";
import { WORDS } from "./words";

/** radius of the hand ball in metres (DIM.hand 0.08 D × D_SCALE) */
export const HAND_R = 0.08 * D_SCALE;
const D2 = (p: [number, number]): [number, number] => [m2D(p[0]), m2D(p[1])];
const D3 = (p: [number, number, number]): V3 => [m2D(p[0]), m2D(p[1]), m2D(p[2])];
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
/** body turn that faces the camera of frame F (place-local), plus an offset; a card's body only turns around the vertical */
const faceCam = (at: [number, number], F: number, place: Place, off = 0) => {
  const c = postCam(shotAt(F).f0 + 1), o = PLACE_AT[place];   // the camera at the start of the shot: bodies do not spin with a moving camera (feet stay planted)
  return Math.atan2(m2D(c.pos[0] - o[0]) - at[0], m2D(c.pos[2] - o[1]) - at[1]) + off; };
const towards = (p: [number, number], q: [number, number]) => Math.atan2(q[0] - p[0], q[1] - p[1]);
const step = (F: number, keys: [number, Face][]): Face => { let f = keys[0][1]; for (const [k, v] of keys) if (F >= k) f = v; return f; };
const lineWords = (line: number) => WORDS.filter((w) => w.line === line).map((w) => ({ t: w.t.replace(/[^A-Za-z']/g, ""), f0: w.f0, f1: w.f1 }));
const speaking = (base: Face, F: number, words: { t: string; f0: number; f1: number }[]): Face => { const s = talk(F, words); return s.talking ? { ...base, mouth: "talk", talk: s.mouth } : base; };
const withBlink = (f: Face, F: number, when: number[]): Face => ({ ...f, blink: Math.max(f.blink ?? 0, blinkAt(F, when)) });

// ---------- a resting stance: weight on one leg, the free foot open a little forward (same as the kit example) ----------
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
/** laugh: 3 poses of ~6 f (lean back, forward, back), phase per character */
const laughK = (F: number, ph: number) => [0, 1, 0.4][Math.floor((F + ph) / 6) % 3];

// ======================= THE CHEMIST =======================
const CH = D2(CHEMIST_AT);
/** where the chemist's left hand rests on the bench (the ball touching the top) */
export const CHEM_HAND_ON_BENCH: V3 = D3([0.2, BENCH.top + HAND_R + 0.001, -2.3]);
/** the right hand holds the free end of the strip: the ball sits just above it */
export const chemStripHand = (F: number): V3 => { const e = stripEnd(F); return D3([e[0] + 0.01, e[1] + HAND_R + 0.002, e[2]]); };

function chemistLab(F: number): Pose3 {
  const turn = 0.12;
  const faces: [number, Face][] = F >= L(19) ? [[0, FACES.proud]] : [[0, FACES.proud], [B.hookPeel + 28, FACES.grin], [B.reveal, FACES.smug], [B.peels[0] - 1, FACES.surprised],
    [B.presses[0], FACES.focus], [B.peels[1], FACES.sheepish], [B.presses[1], FACES.focus], [B.sticks, FACES.proud], [B.laugh, FACES.hurt]];
  const face = withBlink(step(F, faces), F, [150, 330, 1830]);
  const press = F >= L(2) && F < L(4) ? Math.max(ramp(F, B.presses[0] - 2, B.presses[0] + 2) * (1 - ramp(F, B.presses[0] + 6, B.presses[0] + 12)), ramp(F, B.presses[1] - 2, B.presses[1] + 2) * (1 - ramp(F, B.presses[1] + 6, B.presses[1] + 12))) : 0;
  return stance({ at: CH, turn, weight: 1, open: 0.05, lean: [0, 0.05 + 0.08 * press], bend: [0, 0.04], head: { tilt: F >= L(2) && F < L(4) ? 0.06 * Math.sin(F * 0.05) : 0.04, turn: 0 },
    handR: REST_R, handL: REST_L, handRAt: chemStripHand(F), handLAt: CHEM_HAND_ON_BENCH, elbowR: dl(turn, 1, -0.2, -0.5), elbowL: dl(turn, -1, -0.2, -0.4), face });
}

/** hall: 3 steps towards the camera with the jar at his chest, then he holds it out to the office worker, who shakes his head */
const WALK_FROM = D2(HALL_WALK.from), WALK_TO = D2(HALL_WALK.to), WALK_HEAD = towards(WALK_FROM, WALK_TO), STEPS = 3;
export const HALL_PLAN: StepPlan = { f0: B.walk, origin: WALK_FROM, heading: WALK_HEAD, L: (Math.hypot(WALK_TO[0] - WALK_FROM[0], WALK_TO[1] - WALK_FROM[1]) - 0.07) / (STEPS - 1), width: 0.17, steps: STEPS, height: 1.21, drop: 0.12 };
export const WALK_END = B.walk + Math.ceil(STEPS * 10.6);
/** the jar in the chemist's right hand (hall and shelf shots): the hand ball sits on the jar's side */
export const chemistJarHand = (pose: Pose3): V3 => pose.handR;
function chemistHall(F: number): Pose3 {
  const w = stepWalk(HALL_PLAN, F), worker = D2(HALL_WORKERS[0]), turn = mix(WALK_HEAD, towards(WALK_TO, worker) * 0.5 + faceCam(WALK_TO, F, "hall") * 0.5, ramp(F, WALK_END - 4, WALK_END + 8));
  const offer = ramp(F, B.nobody - 14, B.nobody - 6) * (1 - ramp(F, B.nobody + 22, B.nobody + 32));
  const chest = local(w.hips, turn, 0.28, 1.05, 0.42), out = local(w.hips, turn, 0.5, 1.25, 0.95);
  const handR = mix3(chest, out, offer), sw = 0.25 * w.forwardR;
  const face = step(F, [[0, FACES.hopeful], [B.nobody - 6, FACES.grin], [B.nobody + 12, FACES.hurt], [B.nobody + 30, FACES.sad]]);
  return { hips: w.hips, turn, lean: [0, 0.05 * w.env + 0.06 * offer], footR: w.footR, footL: w.footL, handR, handL: local(w.hips, turn, -0.5, 0.3, 0.12 + sw),
    elbowPoleR: dl(turn, 1, -0.4, -0.3), elbowPoleL: dl(turn, -1, -0.3, -0.4), kneePoleR: dl(turn, 0.2, 0, 1), kneePoleL: dl(turn, -0.2, 0, 1), head: { tilt: -0.06 * offer }, face: withBlink(face, F, [470]) };
}

/** the shelf: he puts the jar on the right-wall shelf on "shelf", lets go, and slumps on "end" */
export const SHELF_JAR: V3 = D3([SHELF.x0 + 0.12, SHELF.top, SHELF.z]);
function chemistShelf(F: number): Pose3 {
  const at = D2(SHELF_CHEMIST), turn = mix(towards(SHELF_CHEMIST, [4, SHELF.z]) * 0.55 + faceCam(at, F, "lab") * 0.45, faceCam(at, F, "lab"), ramp(F, B.end - 6, B.end + 4));
  const reach = ramp(F, B.shelf - 22, B.shelf - 2), let_go = ramp(F, B.shelf + 10, B.shelf + 18);
  const onJar: V3 = [SHELF_JAR[0] - (JAR.r + HAND_R + 0.002) / D_SCALE, SHELF_JAR[1] + m2D(JAR.h * 0.5), SHELF_JAR[2]];   // hand ball on the jar's near side
  const chest = local([at[0], 1.21, at[1]], turn, 0.3, 1.05, 0.4);
  const handR = mix3(mix3(chest, onJar, reach), local([at[0], 1.21, at[1]], turn, 0.48, 0.28, 0.05), let_go);
  const slump = ramp(F, B.end - 2, B.end + 4);
  const face = withBlink(step(F, [[0, FACES.sad], [B.shelf, FACES.hurt], [B.end, FACES.sad]]), F, [600]);
  const feetTurn = towards(SHELF_CHEMIST, [4, SHELF.z]) * 0.55 + faceCam(at, F, "lab") * 0.45;
  return stance({ at, turn, feetTurn, weight: -1, open: 0.05, lean: [0, 0.03 + 0.12 * slump], bend: [0, 0.06 * slump], head: { tilt: 0.08 * slump, dy: -0.06 * slump }, handR: REST_R, handL: [-0.45, 0.22 - 0.1 * slump, 0.06], handRAt: handR, face });
}

/** the macro world: he is tiny on the paper, under the note and its spheres */
function chemistMacro(F: number): Pose3 {
  const at = D2(TINY_CHEMIST), turn = faceCam(at, F, "macro", 0.35);
  const shrug = ramp(F, B.how - 2, B.how + 3) * (1 - ramp(F, B.how + 40, B.how + 50));
  const point = ramp(F, B.spheres - 4, B.spheres + 2) * (1 - ramp(F, B.touch - 10, B.touch));
  const flinch = ramp(F, B.touch, B.touch + 3) * (1 - ramp(F, B.touch + 16, B.touch + 28));
  const handR = mix3(mix3(REST_R, [0.85, 0.75, 0.35], shrug), [0.95, 1.6, 0.6], point), handL = mix3(mix3(REST_L, [-0.85, 0.75, 0.35], shrug), [-0.45, 1.0, 0.45], flinch);
  const face = withBlink(step(F, [[0, FACES.wonder], [B.how + 4, FACES.sheepish], [B.spheres, FACES.surprised], [B.touch, FACES.shock], [B.grip, FACES.wonder], [B.spring, FACES.laugh]]), F, [1200, 1420]);
  return stance({ at, turn, weight: 1, open: 0.1, lean: [0, -0.1 * flinch], head: { tilt: 0.08 * shrug - 0.05 * point }, handR, handL, face });
}

/** the fingertips: he and the coworker face each other and touch fingertips on "fingertips" */
const tipHand = (side: 1 | -1, F: number, home: V3): V3 => {
  const t = D3(TIPS.touch), k = ramp(F, B.hands - 4, B.fingertips), apart = ramp(F, B.fingertips + 10, B.fingertips + 16) * 0.06;
  const goal: V3 = [t[0] + side * (0.08 + apart), t[1], t[2]];   // ball centres 2 × 0.08 D apart = touching
  return mix3(home, goal, k);
};
function chemistTips(F: number): Pose3 {
  const at = D2(TIPS.chemist), turn = faceCam(at, F, "lab", 0.55), c: V3 = [at[0], 1.21, at[1]];
  const face = withBlink(step(F, [[0, FACES.smug], [B.hands, FACES.proud], [B.fingertips + 6, FACES.laugh]]), F, [1520]);
  return stance({ at, turn, weight: 1, handR: REST_R, handL: REST_L, handLAt: tipHand(-1, F, local(c, turn, -0.5, 0.32, 0.12)), face, head: { tilt: -0.05 } });
}

/** the booth: he hands out pads, one every ~22 f, starting on "hands" */
export const BOOTH_EDGE_Z = BOOTH.at[1] + BOOTH.d / 2;
export const handOut = (F: number) => { const u = F - B.free + 10; if (u < 0) return 0; const c = u % 24; return c < 8 ? ramp(c, 0, 8) : 1 - ramp(c, 12, 20); };
function chemistBooth(F: number): Pose3 {
  const at = D2(BOOTH_CHEMIST), turn = faceCam(at, F, "office", 0.2), k = handOut(F);
  const stack = D3([BOOTH.at[0] - 0.28, BOOTH.top + 0.06 + HAND_R, BOOTH.at[1] - 0.05]), front = D3([BOOTH.at[0] + 0.15, BOOTH.top + 0.2, BOOTH_EDGE_Z + 0.05]);
  const face = withBlink(step(F, [[0, FACES.proud], [B.begging, FACES.laugh]]), F, [1600, 1680]);
  return stance({ at, turn, weight: -1, handR: REST_R, handL: REST_L, handRAt: mix3(stack, front, k), handLAt: D3([BOOTH.at[0] + 0.35, BOOTH.top + HAND_R + 0.001, BOOTH.at[1] - 0.1]), face, lean: [0, 0.05 * k] });
}

export function chemistPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "hall walk") return chemistHall(F);
  if (s === "shelf") return chemistShelf(F);
  if (s === "spheres") return chemistMacro(F);
  if (s === "fingertips") return chemistTips(F);
  if (s === "samples") return chemistBooth(F);
  return chemistLab(F);
}

// ======================= THE COWORKER =======================
/** church: seated on the front bench, he stands up on "stands" with the hymn book at his chest */
export const BOOK_IN_HANDS = (pose: Pose3): V3 => { const r = pose.handR, l = pose.handL; return [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2 + 0.05, (r[2] + l[2]) / 2]; };
function coworkerChoir(F: number): Pose3 {
  const at = D2(COWORKER_AT), turn = faceCam(at, F, "church", 0.1), up = ramp(F, B.stands - 2, B.stands + 10);
  const seatZ = m2D(BENCH1_Z + 0.12), hipsZ = mix(seatZ, at[1] - 0.1, up), hipsY = mix(m2D(SEAT) + 0.02, 1.21, up);
  const burst = F >= BURST.fire ? 1 - ramp(F, BURST.fire + BURST.hold, BURST.fire + BURST.hold + 10) : 0;
  const recoil = ramp(F, BURST.fire, BURST.fire + 2) * burst;
  const c: V3 = [at[0], hipsY, hipsZ];
  const bookR = local(c, turn, 0.22, 0.72 + 0.08 * recoil, 0.5 + 0.12 * recoil), bookL = local(c, turn, -0.22, 0.72 + 0.08 * recoil, 0.5 + 0.12 * recoil);
  const faces: [number, Face][] = [[0, { ...COWORKER.face }], [B.stands, FACES.hopeful], [B.sing, { eyes: "moon", lid: 0.4, mouth: "o", mouthOpen: 0.6 }], [B.opens, FACES.smug], [BURST.still0, FACES.focus],
    [BURST.fire - 1, FACES.shock], [BURST.fire + BURST.hold + 1, FACES.annoyed], [B.notAgain, FACES.furious], [B.notAgain + 26, FACES.annoyed]];
  let face = step(F, faces); face = speaking(face, F, lineWords(10));
  if (F < BURST.fire || F > BURST.fire + BURST.hold) face = withBlink(face, F, [700, 790]);
  const seated = up < 1;
  const floor: V3 = [at[0], 0.034, at[1]];
  return { hips: c, turn, lean: [0, -0.12 * recoil + 0.04 * (1 - up)], head: { tilt: 0.05 * recoil, dy: 0.04 * recoil },
    footR: { p: local(floor, turn, 0.3, 0, seated ? 0.12 : 0), heading: turn - 0.3 }, footL: { p: local(floor, turn, -0.3, 0, seated ? 0.12 : 0), heading: turn + 0.3 },
    kneePoleR: dl(turn, 0.3, 0, 1), kneePoleL: dl(turn, -0.3, 0, 1), handR: bookR, handL: bookL, elbowPoleR: dl(turn, 1, -0.3, -0.2), elbowPoleL: dl(turn, -1, -0.3, -0.2), face };
}
/** the lectern: the idea on "remembers", three dabs of glue, the page flips on "stay", one bookmark peeled off on "peel" */
export const JAR_SMALL = { at: [LECTERN.at[0] + 0.24, LECTERN.at[1] - 0.04] as [number, number], r: 0.04, h: 0.07 };
export const LECTERN_TOP = (x: number, z: number) => LECTERN.top + 0.18 * (z - LECTERN.at[1]);   // the top slopes up away from the singer
export const dabK = (F: number) => { const u = F - B.dabs; if (u < 0 || u > 48) return 0; return Math.sin(Math.PI * ((u % 16) / 16)); };
export const peelK = (F: number) => ramp(F, B.peelOff - 2, B.peelOff + 8);
function coworkerLectern(F: number): Pose3 {
  const at = D2(LECTERN_COWORKER), turn = faceCam(at, F, "church", -0.15), c: V3 = [at[0], 1.21, at[1]];
  const idea = ramp(F, B.remembers - 2, B.remembers + 3) * (1 - ramp(F, B.remembers + 26, B.remembers + 34));
  const jar = D3([JAR_SMALL.at[0], LECTERN_TOP(JAR_SMALL.at[0], JAR_SMALL.at[1]) + JAR_SMALL.h + HAND_R, JAR_SMALL.at[1]]);
  const page = D3([LECTERN.at[0] - 0.08, LECTERN_TOP(0, LECTERN.at[1] - 0.05) + 0.03 + HAND_R, LECTERN.at[1] - 0.05]);
  const dk = dabK(F), dabbing = F >= B.dabs - 6 && F < B.dabs + 54, pk = peelK(F) * (1 - ramp(F, B.peelOff + 40, B.peelOff + 50));
  let handR = local(c, turn, 0.5, 0.32, 0.12);
  handR = mix3(handR, local(c, turn, 0.42, 2.1, 0.3), idea);
  if (dabbing) handR = mix3(jar, page, dk);
  handR = mix3(handR, [page[0], page[1] + 0.55, page[2] + 0.1], pk);
  const face = withBlink(step(F, [[0, FACES.annoyed], [B.remembers, FACES.idea], [B.dabs, FACES.focus], [B.stay, FACES.proud], [B.peelOff, FACES.grin]]), F, [990, 1120]);
  return stance({ at, turn, weight: 1, handR: REST_R, handL: REST_L, handRAt: handR, handLAt: D3([LECTERN.at[0] - 0.22, LECTERN_TOP(0, LECTERN.at[1] - 0.12) + HAND_R + 0.001, LECTERN.at[1] - 0.12]), face, lean: [0, 0.06] });
}
function coworkerTips(F: number): Pose3 {
  const at = D2(TIPS.coworker), turn = faceCam(at, F, "lab", -0.55), c: V3 = [at[0], 1.21, at[1]];
  const face = withBlink(step(F, [[0, FACES.smug], [B.hands + 3, FACES.proud], [B.fingertips + 8, FACES.laugh]]), F, [1540]);
  return stance({ at, turn, weight: -1, handR: REST_R, handL: REST_L, handRAt: tipHand(1, F, local(c, turn, 0.5, 0.32, 0.12)), face, head: { tilt: 0.05 } });
}
export function coworkerPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "dab") return coworkerLectern(F);
  if (s === "fingertips") return coworkerTips(F);
  return coworkerChoir(F);
}

// ======================= EXTRAS =======================
/** mockers: laugh in 3-pose cycles from "laugh" (different phases), the purple one says the line and points */
const mocker = (i: 0 | 1) => (F: number): Pose3 => {
  const at = D2(MOCKERS[i]), turn = faceCam(at, F, "lab", i ? -0.3 : 0.3), on = F >= B.laugh + (i ? 3 : 0), k = on ? laughK(F, i * 5) : 0;
  const pointing = i === 1 && F >= B.mockLine - 3 && F < B.mockLine + 34;
  const handR = pointing ? [0.95, 1.15, 0.7] as V3 : on ? [0.25, 0.55 - 0.08 * k, 0.4] as V3 : REST_R;
  const base = i ? MOCKER2.face : MOCKER1.face;
  let face = on ? { ...base, mouthOpen: 0.5 + 0.4 * k } : FACES.smug;
  if (i === 1) face = speaking(face, F, lineWords(5));
  return stance({ at, turn, weight: i ? -1 : 1, lean: [0, -0.1 * k + 0.05], head: { tilt: (i ? -1 : 1) * 0.06 * k }, handR, handL: on ? [-0.25, 0.5 - 0.08 * k, 0.4] : REST_L, face: withBlink(face, F, [380]) });
};
/** choir: singing, swaying slowly; the chain reaction to the burst (+2 f, +4 f; the third one never reacts: the joke) */
const choir = (i: number) => (F: number): Pose3 => {
  const C = CHOIR[i], at = D2(C.at), turn = faceCam(at, F, "church", 0.25 * (i - 1)), sway = 0.04 * Math.sin(F * 0.07 + i * 2);
  const delay = [2, 4, 9999][i], hit = F >= BURST.fire + delay && F < BURST.fire + BURST.hold + 12;
  const face: Face = hit ? FACES.shock : CHOIR_CAST[i].face;
  const book = local([at[0], 1.21 + m2D(C.floor), at[1]], turn, 0.0, 1.0, 0.42);
  return stance({ at, turn, floor: m2D(C.floor), weight: i % 2 ? 1 : -1, lean: [sway, hit ? -0.1 : 0], head: { tilt: sway }, handR: REST_R, handL: REST_L,
    handRAt: [book[0] + 0.2 * Math.cos(turn), book[1], book[2] - 0.2 * Math.sin(turn)], handLAt: hit ? local([at[0], 1.21 + m2D(C.floor), at[1]], turn, -0.45, 1.6, 0.3) : [book[0] - 0.2 * Math.cos(turn), book[1], book[2] + 0.2 * Math.sin(turn)], face: withBlink(face, F, [720 + i * 30]) });
};
/** hall workers in their doorways: they shake their heads on "nobody" (+4 f for the second one) */
const hallWorker = (i: number) => (F: number): Pose3 => {
  const at = D2(HALL_WORKERS[i]), turn = faceCam(at, F, "hall", i ? -0.2 : 0.3), u = F - B.nobody - i * 4, shake = u >= 0 && u < 26 ? Math.sin(u * 0.75) * (1 - u / 26) : 0;
  const face = u >= 0 ? (i ? FACES.annoyed : { eyes: "line", mouth: "wavy" } as Face) : (i ? WORKER2.face : WORKER1.face);
  return stance({ at, turn, weight: i ? 1 : -1, head: { turn: 0.35 * shake }, handR: [0.3, 0.55, 0.35], handL: [-0.3, 0.55, 0.35], face: withBlink(face, F, [500]) });
};
/** the queue: the front one takes a pad on each hand-out; on "begging" they all beg with clasped hands, out of phase; the third never reacts */
const queuer = (i: number) => (F: number): Pose3 => {
  const at = D2(QUEUE[i]), turn = faceCam(at, F, "office", -0.35), beg = F >= B.begging - 2 + i * 3 && i !== 2;
  const bob = beg ? 0.12 * Math.sin((F + i * 7) * 0.6) : 0, take = i === 0 ? handOut(F) : 0;
  const clasp: V3 = [0.0, 1.25 + bob, 0.45];
  const handR = beg ? clasp : i === 0 ? mix3(REST_R, [0.35, 0.95, 0.75], take) : REST_R, handL = beg ? [0.02, 1.25 + bob, 0.45] as V3 : REST_L;
  const face = beg ? FACES.hopeful : i === 0 && take > 0.5 ? FACES.laugh : QUEUE_CAST[i].face;
  return stance({ at, turn, weight: i % 2 ? 1 : -1, lean: [0, beg ? 0.08 : 0], handR, handL, face: withBlink(face, F, [1590 + i * 20]) });
};
/** the desk worker sticks notes on the screen on "screens" */
function deskWorker(F: number): Pose3 {
  const at = D2(DESK_AT), turn = faceCam(at, F, "office", 0.4), k = ramp(F, B.screens - 6, B.screens) * (1 - ramp(F, B.screens + 14, B.screens + 22));
  const screen = D3([DESK.at[0] - 0.05, DESK.top + 0.32, DESK.at[1] + 0.05]);
  return stance({ at, turn, weight: 1, handR: REST_R, handL: REST_L, handRAt: mix3(local([at[0], 1.21, at[1]], turn, 0.5, 0.32, 0.12), screen, k), face: withBlink(k > 0.5 ? FACES.grin : DESK_WORKER.face, F, [1730]) });
}

// ---------- who is where, and in which shots they are built (a character is built only where its place is on screen) ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[] };
export const ACTORS: Actor[] = [
  { id: "chemist", place: "lab", style: CHEMIST.style, pose: chemistPose, shots: ["hook", "strip macro", "mockers", "shelf", "fingertips", "loop"] },
  { id: "chemist_hall", place: "hall", style: CHEMIST.style, pose: chemistPose, shots: ["hall walk"] },
  { id: "chemist_macro", place: "macro", style: CHEMIST.style, pose: chemistPose, shots: ["spheres"] },
  { id: "chemist_booth", place: "office", style: CHEMIST.style, pose: chemistPose, shots: ["samples", "fridge desk"] },
  { id: "mocker1", place: "lab", style: MOCKER1.style, pose: mocker(0), shots: ["mockers"] },
  { id: "mocker2", place: "lab", style: MOCKER2.style, pose: mocker(1), shots: ["mockers"] },
  { id: "worker1", place: "hall", style: WORKER1.style, pose: hallWorker(0), shots: ["hall walk"] },
  { id: "worker2", place: "hall", style: WORKER2.style, pose: hallWorker(1), shots: ["hall walk"] },
  { id: "coworker", place: "church", style: COWORKER_ROBE.style, pose: coworkerPose, shots: ["choir", "burst", "dab"] },
  { id: "coworker_lab", place: "lab", style: COWORKER.style, pose: coworkerPose, shots: ["fingertips"] },
  ...[0, 1, 2].map((i) => ({ id: `choir${i}`, place: "church" as Place, style: CHOIR_CAST[i].style, pose: choir(i), shots: ["choir", "burst", "dab"] })),
  ...[0, 1, 2, 3].map((i) => ({ id: `queue${i}`, place: "office" as Place, style: QUEUE_CAST[i].style, pose: queuer(i), shots: ["samples", "fridge desk"] })),
  { id: "desker", place: "office", style: DESK_WORKER.style, pose: deskWorker, shots: ["samples", "fridge desk"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
