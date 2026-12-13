// Play-Doh short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { stepWalk, talk, blinkAt, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { JOE, TEACHER, KIDS_CAST, HOST, FACES } from "./cast";
import { B, L, CITY, WALL, JOE_HOME, JOE_STORE, TOWER, TABLE, KIDS, TEACH_READ, TEACH_NAME, JOE_CLASS, TINY, DESK, HOST_AT, D_SCALE, m2D, doughOnWall, shotAt, postCam, PLACE_AT, FRAMES, type Place } from "./layout";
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

export const DOUGH_R = 0.055;
// ======================= JOE =======================
/** the dough on the wall (m) at frame F: the loop tail reads the hook's clock (F − FRAMES) */
export const doughAt = (F: number): [number, number, number] => { const d = doughOnWall(F, F >= L(19) ? F - FRAMES : F); return [WALL.x + DOUGH_R + 0.004, d.y, d.z]; };
/** his right hand presses the dough against the wall: the ball sits on the dough's room side */
export const joeWallHand = (F: number): V3 => { const d = doughAt(F); return D3([d[0] + DOUGH_R + HAND_R + 0.001, d[1], d[2]]); };
const JH = D2(JOE_HOME);
function joeHome(F: number): Pose3 {
  const s = shotAt(F).name, turn = faceCam(JH, F, "home", -0.35), c: V3 = [JH[0], 1.21, JH[1]];
  if (s === "modern") { const slump = ramp(F, B.washed - 2, B.washed + 8);
    const face = step(F, [[0, FACES.calm], [B.swtch, FACES.surprised], [B.washed, FACES.sheepish]]);
    return stance({ at: JH, turn, weight: 1, lean: [0, 0.03 + 0.1 * slump], bend: [0, 0.05 * slump], head: { tilt: 0.08 * slump, dy: -0.05 * slump }, handR: [0.3, 0.55, 0.45], handL: [-0.3, 0.5, 0.45], face: withBlink(face, F, [L(3) + 40]) }); }
  const face = s === "loop" ? FACES.proud : step(F, [[0, FACES.proud], [B.gooey, FACES.grin], [B.reveal, FACES.focus], [B.soot, FACES.disgust], [B.company, FACES.proud], [B.lift, FACES.grin]]);
  return stance({ at: JH, turn, weight: -1, lean: [0.04, 0.02], head: { tilt: -0.05 }, handR: REST_R, handL: REST_L, handRAt: joeWallHand(F), handLAt: local(c, turn, -0.5, 0.35, 0.15), face: withBlink(face, F, [60, 200, 330, FRAMES - 30]) });
}
const JS = D2(JOE_STORE);
function joeStore(F: number): Pose3 {
  const s = shotAt(F).name, turn = faceCam(JS, F, "store", 0.1), c: V3 = [JS[0], 1.21, JS[1]];
  if (s === "store") { const slump = ramp(F, B.under - 4, B.under + 6);
    const face = step(F, [[0, FACES.worried], [B.customers, FACES.sheepish], [B.under, FACES.disgust]]);
    return stance({ at: JS, turn, weight: 1, lean: [0, 0.04 + 0.14 * slump], bend: [0, 0.07 * slump], head: { tilt: 0.1 * slump, dy: -0.07 * slump }, handR: [0.3, 0.85 - 0.3 * slump, 0.5], handL: [-0.5, 0.3, 0.12], face: withBlink(face, F, [L(4) + 30, L(5) + 20]) }); }
  const k = laughK(F, 0), look = ramp(F, B.billions - 4, B.billions + 6);
  const face = step(F, [[0, FACES.grin], [B.saved, FACES.laugh], [B.billions, FACES.wonder], [B.around, FACES.happy]]);
  return stance({ at: JS, turn, weight: -1, lean: [0, -0.06 * k * (1 - look) - 0.08 * look], head: { tilt: 0.05 * k }, handR: [0.85, 1.55 + 0.1 * k, 0.3], handL: [-0.85, 1.55 + 0.1 * k, 0.3], face: withBlink(face, F, [L(18) + 40]) });
}
const JC = D2(JOE_CLASS);
function joeClass(F: number): Pose3 {
  const turn = faceCam(JC, F, "classroom", -0.45);
  const face = step(F, [[0, FACES.worried], [B.schools, FACES.surprised], [B.toy, FACES.idea], [B.playdoh, FACES.laugh]]);
  return stance({ at: JC, turn, weight: 1, head: { tilt: -0.04 }, handR: REST_R, handL: [-0.35, 0.75, 0.4], face: withBlink(face, F, [L(10) + 50]) });
}
/** macro: tiny Joe among the flour grains */
function joeMacro(F: number): Pose3 {
  const at = D2(TINY), turn = faceCam(at, F, "macro", 0.3), flinch = ramp(F, B.spoiling - 2, B.spoiling + 3) * (1 - ramp(F, B.spoiling + 20, B.spoiling + 30));
  const point = ramp(F, B.flour - 4, B.flour + 2) * (1 - ramp(F, B.salt + 10, B.salt + 18));
  const face = step(F, [[0, FACES.wonder], [B.flour, FACES.grin], [B.stretchy, FACES.surprised], [B.spoiling, FACES.disgust], [B.squishy, FACES.happy], [B.bread, FACES.laugh]]);
  return stance({ at, turn, weight: 1, lean: [0, -0.1 * flinch], handR: [0.5 + 0.45 * point, 0.32 + 1.0 * point, 0.12 + 0.4 * point], handL: [-0.5 - 0.3 * flinch, 0.32 + 1.0 * flinch, 0.12 + 0.3 * flinch], face: withBlink(face, F, [L(12) + 50, L(14) + 30]) });
}
export function joePose(F: number): Pose3 {
  const p = shotAt(F).place;
  if (p === "store") return joeStore(F);
  if (p === "classroom") return joeClass(F);
  if (p === "macro") return joeMacro(F);
  return joeHome(F);
}

// ======================= THE TEACHER =======================
/** reading: the newspaper is held in both hands in front of her chest */
export const PAPER_HANDS = (pose: Pose3): V3 => { const r = pose.handR, l = pose.handL; return [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2, (r[2] + l[2]) / 2]; };
export function teacherPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "reads") { const at = D2(TEACH_READ), turn = faceCam(at, F, "classroom", 0.15), c: V3 = [at[0], 1.21, at[1]], lower = ramp(F, B.kids - 2, B.kids + 6);
    const face = step(F, [[0, FACES.focus], [B.reads, FACES.wonder], [B.kids, FACES.idea], [B.brings, FACES.grin]]);
    return stance({ at, turn, weight: 1, handR: REST_R, handL: REST_L, handRAt: local(c, turn, 0.3, 1.05 - 0.35 * lower, 0.55), handLAt: local(c, turn, -0.3, 1.05 - 0.35 * lower, 0.55), head: { tilt: 0.08 * (1 - lower) }, face: withBlink(face, F, [L(6) + 40]) }); }
  const at = D2(TEACH_NAME), turn = faceCam(at, F, "classroom", 0.4), lift = ramp(F, B.playdoh - 6, B.playdoh + 2);
  const gesture = Math.max(0, Math.sin((F - L(10)) * 0.12)) * (1 - lift);
  let face = step(F, [[0, FACES.happy], [B.name, FACES.idea], [B.playdoh, FACES.laugh]]); face = speaking(face, F, lineWords(11));
  return stance({ at, turn, weight: -1, head: { tilt: 0.04 }, handR: [0.6 + 0.2 * gesture + 0.15 * lift, 0.5 + 0.4 * gesture + 1.25 * lift, 0.35 + 0.1 * gesture], handL: REST_L, face: withBlink(face, F, [L(10) + 30, L(10) + 110]) });
}
/** the can she holds up on "Play-Doh!" sits on her right hand */
export const canInHand = (F: number) => shotAt(F).name === "name" && F >= B.playdoh - 6;

// ======================= THE KIDS =======================
const TABLE_Z = TABLE.at[1] - TABLE.d / 2 + 0.08;
export const kidHand = (i: number, side: 1 | -1, F: number): V3 => {
  const k = KIDS[i], ph = i * 5 + (side > 0 ? 0 : 3), squish = F >= B.squish && F < B.rollK ? Math.abs(Math.sin((F + ph) * 0.45)) : 0, roll = F >= B.rollK && F < B.build ? Math.sin((F + ph) * 0.35) : 0;
  const build = F >= B.build ? 1 : 0, up = build ? 0.12 + 0.1 * Math.abs(Math.sin((F + ph) * 0.2)) : 0;
  return D3([k[0] + side * 0.12, TABLE.top + HAND_R + 0.001 + 0.05 * squish + up, TABLE_Z + 0.04 * roll]); };
export const kidPose = (i: number) => (F: number): Pose3 => {
  const at = D2(KIDS[i]), s = shotAt(F).name, turn = faceCam(at, F, "classroom", (i - 1) * 0.15);
  const talkL = i === 1 ? lineWords(9) : [];
  let face = step(F, [[0, KIDS_CAST[i].face], [B.squish, FACES.grin], [B.build, FACES.happy], [B.city, FACES.wonder], [B.keep, i === 1 ? FACES.worried : FACES.happy]]);
  face = speaking(face, F, talkL);
  const clasp = s === "keep" && i === 1;
  const onTable = s === "kids" || (s === "keep" && i !== 1) || s === "name";
  const c: V3 = [at[0], 1.21, at[1]];
  return stance({ at, turn, weight: i % 2 ? 1 : -1, lean: [0, onTable ? 0.08 : 0], handR: REST_R, handL: REST_L,
    handRAt: clasp ? local(c, turn, 0.02, 1.0, 0.45) : onTable ? kidHand(i, -1, F) : undefined, handLAt: clasp ? local(c, turn, -0.02, 1.0, 0.45) : onTable ? kidHand(i, 1, F) : undefined, face: withBlink(face, F, [L(7) + 20 + i * 25]) });
};

// ======================= THE TV HOST =======================
export function hostPose(F: number): Pose3 {
  const at = D2(HOST_AT), turn = faceCam(at, F, "studio"), up = ramp(F, B.colors - 6, B.colors + 2), point = ramp(F, B.tv - 4, B.tv + 4);
  const face = step(F, [[0, FACES.happy], [B.colors, FACES.grin], [B.air, FACES.laugh]]);
  const c: V3 = [at[0], 1.21, at[1]];
  return stance({ at, turn, weight: 1, handR: REST_R, handL: REST_L, handRAt: local(c, turn, 0.45 + 0.15 * up, 0.75 + 0.75 * up, 0.55), handLAt: local(c, turn, -0.5 - 0.3 * point, 0.75 + 0.6 * point, 0.55 + 0.3 * point), face: withBlink(face, F, [L(16) + 30]) });
}
/** the dough ball the host holds up on "colors" */
export const HOST_BALL = (F: number) => F >= B.colors - 6;

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[] };
export const ACTORS: Actor[] = [
  { id: "joe", place: "home", style: JOE.style, pose: joePose, shots: ["hook", "roll", "modern", "loop"] },
  { id: "joe_store", place: "store", style: JOE.style, pose: joePose, shots: ["store", "sales"] },
  { id: "joe_class", place: "classroom", style: JOE.style, pose: joePose, shots: ["name"] },
  { id: "joe_macro", place: "macro", style: JOE.style, pose: joePose, shots: ["macro"] },
  { id: "teacher", place: "classroom", style: TEACHER.style, pose: teacherPose, shots: ["reads", "name"] },
  ...[0, 1, 2].map((i) => ({ id: `kid${i}`, place: "classroom" as Place, style: KIDS_CAST[i].style, pose: kidPose(i), shots: ["kids", "keep", "name"] })),
  { id: "host", place: "studio", style: HOST.style, pose: hostPose, shots: ["tv"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void CITY; void TOWER; void DESK; void mix; void mix3; void stepWalk; void towards; void dl;
