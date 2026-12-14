// Silly Putty short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { stepWalk, talk, blinkAt, ramp, mix, mix3, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { SELLER, ENGINEER, ASSISTANT, GUESTS_CAST, FACES } from "./cast";
import { B, L, DESK, SELLER_AT, BENCH, ENG_AT, ASSIST_AT, GUESTS, D_SCALE, m2D, stretchK, shotAt, postCam, PLACE_AT, FRAMES, type Place } from "./layout";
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


// ======================= THE SELLER (office) =======================
const SA = D2(SELLER_AT);
/** his hands on the desk top while he packs the eggs (line 9): left fixed, right taps between the box and the goo tin */
export const SELLER_DESK_L: V3 = D3([DESK.at[0] - 0.2, DESK.top + HAND_R + 0.001, DESK.at[1] - 0.26]);
export const sellerDeskR = (F: number): V3 => { const t = Math.max(0, Math.sin((F - B.packs) * 0.2)); return D3([DESK.at[0] + 0.2 + 0.1 * t, DESK.top + HAND_R + 0.001, DESK.at[1] - 0.24]); };
/** the egg he holds up in the hook (line 1) sits on his right hand */
export const EGG_UP = (F: number) => F < L(2) || F >= L(14);
export function sellerPose(F: number): Pose3 {
  const s = shotAt(F).name, turn = faceCam(SA, F, "office", 0), c: V3 = [SA[0], 1.21, SA[1]];
  if (s === "hook" || s === "loop" || s === "orders") {
    const k = laughK(F, 0), up = s === "hook" ? ramp(F, B.silly - 14, B.silly - 4) : 0, holds = s !== "orders";
    let face = s === "orders" ? step(F, [[0, FACES.shock], [B.quarterO, FACES.worried], [B.panicked, FACES.shock], [B.bought, FACES.grin]]) : step(F, [[0, FACES.laugh], [B.chickens, FACES.grin], [B.silly - 14, FACES.proud]]);
    if (s === "loop") face = F >= B.failed ? FACES.laugh : FACES.grin;
    const arms = s === "orders" && F < B.bought ? 0.4 : 1 - up;
    return stance({ at: SA, turn, weight: 1, lean: [0, -0.05 * k * arms], head: { tilt: 0.05 * k * arms },
      handR: holds ? [0.38 + 0.1 * up, 0.95 + 0.2 * up, 0.55 + 0.2 * up] : [0.75 * arms + 0.3 * (1 - arms), 1.5 * arms, 0.3], handL: [-0.8, 1.5 * arms + 0.4 * (1 - arms), 0.3], face: withBlink(face, F, [60, 200, FRAMES - 40, L(12) + 70]) }); }
  if (s === "broke") {
    const pack = F >= B.packs - 6, borrow = ramp(F, B.borrows - 4, B.borrows + 4) * (1 - ramp(F, B.packs - 12, B.packs - 6));
    const face = step(F, [[0, FACES.sheepish], [B.debt, FACES.worried], [B.borrows, FACES.idea], [B.packs, FACES.focus], [B.sells, FACES.grin]]);
    if (pack) return stance({ at: SA, turn, weight: -1, lean: [0, 0.12], bend: [0, 0.06], head: { tilt: 0.12 }, handR: REST_R, handL: REST_L, handRAt: sellerDeskR(F), handLAt: SELLER_DESK_L, face: withBlink(face, F, [L(9) + 40]) });
    return stance({ at: SA, turn, weight: 1, handR: [0.6 + 0.1 * borrow, 0.3 + 0.75 * borrow, 0.2 + 0.4 * borrow], handL: [-0.65, 0.3, 0.2], head: { tilt: 0.06 }, face: withBlink(face, F, [L(8) + 30]) }); }
  return stance({ at: SA, turn, weight: 1, handR: REST_R, handL: REST_L, face: FACES.calm });
}

// ======================= THE ENGINEER (lab) =======================
const EA = D2(ENG_AT);
/** the slam point of the hammer on the bench (line 5, "Hit it hard") */
export const SLAM: [number, number, number] = [ENG_AT[0] + 0.22, BENCH.top, BENCH.at[1] + 0.05];
export const hammerHand = (F: number): V3 => { const up = ramp(F, B.hit - 8, B.hit - 4), down = ramp(F, B.hit - 2, B.hit);
  return D3([SLAM[0], BENCH.top + 0.33 + HAND_R + 0.001 + 0.45 * up * (1 - down), SLAM[2]]); };
export function engineerPose(F: number): Pose3 {
  const s = shotAt(F).name, turn = faceCam(EA, F, "lab", 0), c: V3 = [EA[0], 1.21, EA[1]];
  if (s === "mix") { const pour = ramp(F, B.mixes - 4, B.mixes + 6);
    const face = step(F, [[0, FACES.focus], [B.mixes, FACES.idea], [B.boric, FACES.focus]]);
    return stance({ at: EA, turn, weight: 1, lean: [0, 0.08], handR: [0.4, 0.95 + 0.25 * pour, 0.55], handL: [-0.35, 0.75, 0.55], face: withBlink(face, F, [L(2) + 50]) }); }
  if (s === "goo") { const face = step(F, [[0, FACES.idea], [B.gets, FACES.surprised], [B.goo, FACES.disgust]]);
    return stance({ at: EA, turn, weight: -1, head: { tilt: 0.1 }, handR: [0.35, 1.2, 0.55], handL: REST_L, face }); }
  if (s === "bounce") { const k = ramp(F, B.bounces - 2, B.bounces + 4), look = Math.sin((F - B.bounces) * 0.24);
    return stance({ at: EA, turn, weight: 1, lean: [0, -0.08 * k], head: { tilt: -0.15 * k * look }, handR: [0.7 * k + 0.5 * (1 - k), 0.32 + 0.9 * k, 0.3], handL: [-0.7 * k - 0.5 * (1 - k), 0.32 + 0.9 * k, 0.3], face: k > 0.5 ? FACES.shock : FACES.disgust }); }
  // stretch then smash
  const st = stretchK(F), smash = F >= B.hit - 8;
  const face = step(F, [[0, FACES.focus], [B.stretches, FACES.wonder], [B.hit - 8, FACES.focus], [B.shatters, FACES.shock]]);
  if (smash) return stance({ at: EA, turn, weight: 1, lean: [0, 0.1], handR: REST_R, handL: [-0.55, 0.85, 0.5], handRAt: hammerHand(F), face: withBlink(face, F, []) });
  return stance({ at: EA, turn, weight: 1, handR: [0.18 + 0.55 * st, 0.95, 0.55], handL: [-0.18 - 0.55 * st, 0.95, 0.55], face: withBlink(face, F, [L(5) + 20]) });
}
/** the goo between his hands (stretch) and on his stick (goo shot) */
export const gooHandsK = (F: number) => shotAt(F).name === "stretch" && F < B.hit - 8;

// ======================= THE ASSISTANT =======================
export function assistantPose(F: number): Pose3 {
  const at = D2(ASSIST_AT), s = shotAt(F).name, turn = faceCam(at, F, "lab", s === "ask" ? 0 : -0.5);
  let face = s === "ask" ? FACES.worried : step(F, [[0, FACES.surprised], [B.bounces + 20, FACES.shock]]);
  face = speaking(face, F, lineWords(6));
  const shrug = s === "ask" ? ramp(F, B.what - 2, B.what + 6) : 0;
  return stance({ at, turn, weight: -1, head: { tilt: 0.12 * shrug }, handR: [0.75 * shrug + 0.5 * (1 - shrug), 0.32 + 0.5 * shrug, 0.12 + 0.3 * shrug], handL: [-0.75 * shrug - 0.5 * (1 - shrug), 0.32 + 0.5 * shrug, 0.12 + 0.3 * shrug], face: withBlink(face, F, [L(4) + 40]) });
}

// ======================= THE PARTY GUESTS =======================
/** the goo is tossed around the ring: guest i holds it during [i·T, i·T+H), then it flies to the next */
export const TOSS_T = 26, TOSS_H = 12;
export const gooHolder = (F: number) => { const u = Math.max(0, F - L(7)), k = Math.floor(u / TOSS_T), t = u % TOSS_T; return { i: k % 3, flying: t >= TOSS_H, u: (t - TOSS_H) / (TOSS_T - TOSS_H) }; };
export const guestPose = (i: number) => (F: number): Pose3 => {
  const at = D2(GUESTS[i]), turn = faceCam(at, F, "party", (1 - i) * 0.35), h = gooHolder(F), hold = h.i === i && !h.flying, catchK = h.flying && (h.i + 1) % 3 === i ? h.u : 0;
  const k = laughK(F, i * 4);
  const face = hold ? FACES.laugh : catchK > 0 ? FACES.surprised : step(F, [[0, GUESTS_CAST[i].face], [B.party, FACES.happy]]);
  const r = hold || catchK > 0 ? 1 : 0;
  return stance({ at, turn, weight: i % 2 ? 1 : -1, lean: [0, -0.04 * k], handR: [0.5 + 0.2 * r, 0.32 + 0.75 * r, 0.12 + 0.4 * r], handL: REST_L, face: withBlink(face, F, [L(7) + 10 + i * 20]) });
};

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[] };
export const ACTORS: Actor[] = [
  { id: "seller", place: "office", style: SELLER.style, pose: sellerPose, shots: ["hook", "broke", "orders", "loop"] },
  { id: "engineer", place: "lab", style: ENGINEER.style, pose: engineerPose, shots: ["mix", "goo", "bounce", "stretch"] },
  { id: "assistant", place: "lab", style: ASSISTANT.style, pose: assistantPose, shots: ["bounce", "ask"] },
  ...[0, 1, 2].map((i) => ({ id: `guest${i}`, place: "party" as Place, style: GUESTS_CAST[i].style, pose: guestPose(i), shots: ["party"] })),
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void mix; void mix3; void stepWalk; void towards; void dl; void ENGINEER;
