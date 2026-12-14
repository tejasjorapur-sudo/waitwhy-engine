// Pacemaker short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { ENGINEER, PATIENT, JANITOR, DOCS_CAST, FACES } from "./cast";
import { B, L, FRAMES, ENG_Q, ENG_S, ENG_B, BIN, BOX, TRASH, PATIENT_AT, JANITOR_AT, SOCKET, DOCS, OPT, TABLE, m2D, shotAt, postCam, PLACE_AT, type Place } from "./layout";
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

// ======================= THE ENGINEER in the square (hook, loop) =======================
const EQ = D2(ENG_Q);
/** the pacemaker he holds up in the hook (frame 0 = last frame) */
export const UNIT_UP = (F: number) => F < L(2) || F >= L(15);
export function squarePose(F: number): Pose3 {
  const s = shotAt(F).name, turn = faceCam(EQ, F, "square", 0);
  let face = step(F, [[0, FACES.proud], [B.wrong0, FACES.sheepish], [B.built, FACES.happy], [B.millions, FACES.wonder], [B.pacemaker, FACES.grin]]);
  if (s === "loop") face = F >= B.genius ? FACES.grin : F >= B.fumble ? FACES.sheepish : FACES.proud;
  const chest = s === "hook" ? ramp(F, B.chests - 4, B.chests + 4) * (1 - ramp(F, B.pacemaker - 6, B.pacemaker)) : 0;
  return stance({ at: EQ, turn, weight: 1, head: { tilt: 0.06 }, handR: [0.6, 1.35, 0.55], handL: [-0.4 + 0.1 * chest, 0.35 + 0.75 * chest, 0.2 + 0.35 * chest], face: withBlink(face, F, [60, FRAMES - 50]) });
}

// ======================= THE ENGINEER in the shop =======================
const ES = D2(ENG_S);
export const BIN_HAND: V3 = D3([BIN[0], BIN[1] + 0.12, BIN[2]]);
export function shopPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "trash") { const at = D2([TRASH[0] - 0.5, TRASH[1] + 0.3]), hover = ramp(F, L(14) + 4, B.thrown), tw = faceCam(at, F, "shop", 0.3);
    const rest = local([at[0], 1.21, at[1]], tw, 0.5, 0.32, 0.12), over = D3([TRASH[0] - 0.05, 0.62, TRASH[1] + 0.05]);
    const face = step(F, [[0, FACES.focus], [B.thrown, FACES.disgust], [B.away, FACES.sheepish]]);
    return stance({ at, turn: tw, weight: 1, handR: REST_R, handRAt: mixV(rest, over, hover), handL: REST_L, face: withBlink(face, F, [L(14) + 30]) }); }
  const turn = faceCam(ES, F, "shop", s === "bin" ? 0.5 : 0);
  if (s === "build") { const tap = Math.max(0, Math.sin(F * 0.35)) * 0.05, face = step(F, [[0, FACES.focus], [B.record, FACES.calm], [B.heartbeats, FACES.happy]]);
    return stance({ at: ES, turn, weight: 1, lean: [0, 0.1], handR: [0.32, 0.72 + tap, 0.62], handL: [-0.32, 0.7, 0.62], face: withBlink(face, F, [L(2) + 40]) }); }
  if (s === "bin") { const reach = ramp(F, B.reaches - 4, B.bin), back = ramp(F, B.resistor + 4, B.wrong3);
    const face = step(F, [[0, FACES.focus], [B.resistor, FACES.calm], [B.wrong3, FACES.sheepish]]);
    const rest = local([ES[0], 1.21, ES[1]], turn, 0.45, 0.6, 0.55), up: V3 = [rest[0], rest[1] + 0.4, rest[2]];
    return stance({ at: ES, turn, weight: -1, lean: [0, 0.12 * reach], handR: REST_R, handL: [-0.5, 0.4, 0.3], handRAt: mixV(mixV(rest, BIN_HAND, reach * (1 - back)), up, back), face: withBlink(face, F, [L(3) + 30]) }); }
  if (s === "pulse") { const jump = ramp(F, B.pulse - 2, B.pulse + 4), lean = ramp(F, B.human - 4, B.human + 6);
    const face = step(F, [[0, FACES.focus], [B.pulse, FACES.surprised], [B.blip1, FACES.shock], [B.human, FACES.wonder], [B.heart6, FACES.idea]]);
    return stance({ at: ES, turn, weight: 1, lean: [0, -0.1 * jump * (1 - lean) + 0.12 * lean], handR: [0.55 + 0.2 * jump, 0.5 + 0.7 * jump, 0.3], handL: [-0.55 - 0.2 * jump, 0.5 + 0.7 * jump, 0.3], face: withBlink(face, F, []) }); }
  // idea: he picks the box up and talks to it
  const face = speaking(FACES.idea, F, lineWords(7));
  return stance({ at: ES, turn, weight: -1, head: { tilt: 0.08 }, handR: [0.3, 0.72, 0.72], handL: [-0.3, 0.72, 0.72], face: withBlink(face, F, []) });
}

// ======================= WARD: the patient by his plug-in pacemaker; the janitor unplugs it =======================
const PA = D2(PATIENT_AT), JA = D2(JANITOR_AT);
export function patientPose(F: number): Pose3 {
  const s = shotAt(F).name, shock = ramp(F, B.trouble - 4, B.trouble + 2);
  const face = s === "ward" ? step(F, [[0, PATIENT.face], [B.big, FACES.calm], [B.wall, FACES.happy]]) : step(F, [[0, FACES.happy], [B.plug + 4, FACES.worried], [B.trouble, FACES.shock]]);
  return stance({ at: PA, turn: faceCam(PA, F, "ward", 0.3), weight: -1, lean: [0, -0.12 * shock], handR: [0.55, 0.32 + 0.8 * shock, 0.2 + 0.2 * shock], handL: [-0.55, 0.32 + 0.8 * shock, 0.2 + 0.2 * shock], face: withBlink(face, F, [L(8) + 30]) });
}
export const SOCKET_HAND: V3 = D3([SOCKET[0], SOCKET[1], SOCKET[2] + 0.12]);
export function janitorPose(F: number): Pose3 {
  const grab = ramp(F, L(9) + 2, B.plug - 4), pull = ramp(F, B.plug - 2, B.plug + 4), turn = towards(JA, D2([SOCKET[0], SOCKET[2]])) + 1.5;
  const face = step(F, [[0, FACES.happy], [B.plug, FACES.grin], [B.trouble + 4, FACES.shock]]);
  const rest = local([JA[0], 1.21, JA[1]], turn, 0.5, 0.32, 0.12), pulled: V3 = [SOCKET_HAND[0] - 0.5, SOCKET_HAND[1] + 0.9, SOCKET_HAND[2] + 0.6];
  return stance({ at: JA, turn, weight: 1, lean: [0, 0.25 * grab], bend: [0, 0.2 * grab * (1 - pull)], handR: REST_R, handL: REST_L, handRAt: mixV(mixV(rest, SOCKET_HAND, grab), pulled, pull), face: withBlink(face, F, [L(9) + 40]) });
}

// ======================= BARN =======================
const EB = D2(ENG_B);
export function barnPose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "fifty") { const at = D2([TABLE.at[0] - 0.2, TABLE.at[1] - 0.68]), work = Math.sin(F * 0.4) * 0.06;
    const face = step(F, [[0, FACES.focus], [B.hand, FACES.calm], [B.sealed, FACES.proud]]);
    return stance({ at, turn: faceCam(at, F, "barn", 0.25), weight: 1, lean: [0, 0.12], handR: [0.32 + work, 0.62, 0.62], handL: [-0.32, 0.62 - work, 0.62], face: withBlink(face, F, [L(11) + 30]) }); }
  const lift = ramp(F, B.thousand - 4, B.thousand + 4), face = step(F, [[0, FACES.calm], [B.thousand, FACES.worried], [B.savings, FACES.sheepish], [B.barn, FACES.proud]]);
  return stance({ at: EB, turn: faceCam(EB, F, "barn", 0), weight: 1, handR: [0.45 - 0.2 * lift, 0.4 + 0.55 * lift, 0.3 + 0.35 * lift], handL: [-0.6, 0.25, 0.1], face: withBlink(face, F, [L(10) + 40]) });
}

// ======================= SURGERY =======================
export const placeK = (F: number) => ramp(F, B.chest12 - 10, B.chest12 + 2);
export const docPose = (i: number) => (F: number): Pose3 => {
  const at = D2(DOCS[i]), turn = towards(at, D2(OPT.at)) * 0.55 + faceCam(at, F, "surgery", 0) * 0.45, lead = i === 0;
  const up = lead ? ramp(F, B.goes - 8, B.goes) * (1 - placeK(F)) : 0, cheer = ramp(F, B.ten - 4, B.ten + 4);
  const face = step(F, [[0, DOCS_CAST[i].face], [B.goes, FACES.focus], [B.seventy, FACES.calm], [B.ten, FACES.happy]]);
  const chestHand = D3([OPT.at[0] + 0.2, OPT.top + 0.3, OPT.at[1] - 0.05]);
  const base = local([at[0], 1.21, at[1]], turn, lead ? 0.35 : -0.35, 0.75, 0.6), raised: V3 = [base[0], base[1] + 0.75, base[2]];
  return stance({ at, turn, weight: lead ? 1 : -1, lean: [0, 0.1], handR: REST_R, handL: REST_L,
    handRAt: lead ? mixV(mixV(base, raised, up), chestHand, placeK(F) * (1 - cheer)) : undefined,
    handLAt: lead ? undefined : mixV(base, [base[0], base[1] + 0.6, base[2]], cheer),
    face: withBlink(face, F, [L(12) + 20 + i * 30]) });
};

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean };
export const ACTORS: Actor[] = [
  { id: "engineer_q", place: "square", style: ENGINEER.style, pose: squarePose, shots: ["hook", "loop"] },
  { id: "engineer_s", place: "shop", style: ENGINEER.style, pose: shopPose, shots: ["build", "bin", "pulse", "idea", "trash"] },
  { id: "patient", place: "ward", style: PATIENT.style, pose: patientPose, shots: ["ward", "plug"] },
  { id: "janitor", place: "ward", style: JANITOR.style, pose: janitorPose, shots: ["plug"] },
  { id: "engineer_b", place: "barn", style: ENGINEER.style, pose: barnPose, shots: ["barn", "fifty"] },
  ...[0, 1].map((i) => ({ id: `doc${i}`, place: "surgery" as Place, style: DOCS_CAST[i].style, pose: docPose(i), shots: ["surgery"] })),
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void BOX; void talk; void dl;
