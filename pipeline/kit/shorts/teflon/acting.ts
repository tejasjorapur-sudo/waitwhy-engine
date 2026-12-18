// Teflon short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { ROY as ROY_S, TECH, WORKER as WORKER_S, MARC as MARC_S, COLETTE as COLETTE_S, CLERK as CLERK_S, BUYER1, BUYER2, FACES } from "./cast";
import { B, L, FRAMES, ROY, REBOK, TANK, TANK_H, RIG, PILE, PAN, MARC, COLETTE, PIPE, WORKER, MARC_R, CLERK, BUYERS, m2D, shotAt, postCam, PLACE_AT, sm, type Place } from "./layout";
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

// ======================= ROY in the lab =======================
const RY = P(ROY), RB = P(REBOK);
/** holding the tank: both hands on it in front of the chest, over the pile */
const holdTank = (tilt: number): [V3, V3] => { const c: [number, number, number] = [PILE[0] + 0.12, 1.12, PILE[2] - 0.32];
  return [D3([c[0] + 0.1 + 0.05 * tilt, c[1] + 0.02 * tilt, c[2]]), D3([c[0] - 0.12, c[1] - 0.04 + 0.08 * tilt, c[2]])]; };
export function royPose(F: number): Pose3 {
  const s = shotAt(F).name, fc = (o = 0) => faceCam(RY, F, "lab", o);
  if (s === "title") { const face = step(F, [[0, FACES.calm], [B.teflon, FACES.proud], [B.y1938, FACES.focus]]);
    return stance({ at: RY, turn: fc(0.2), feetTurn: fc(0.2), weight: 1, handR: [0.4, 0.9, 0.7], handRAt: D3([TANK[0] - 0.02, TANK[1] + TANK_H + 0.05, TANK[2] - 0.05]), handL: REST_L, face: withBlink(face, F, [L(1) + 30]) }); }
  if (s === "roy") { const tw = Math.sin(F * 0.4), face = step(F, [[0, FACES.focus], [B.gas2, FACES.calm], [B.dupont, FACES.proud]]);
    return stance({ at: RY, turn: fc(-0.2), feetTurn: fc(-0.2), weight: 1, lean: [0, 0.08], handR: [0.4, 0.9, 0.7], handRAt: D3([TANK[0] + 0.03 * tw, TANK[1] + TANK_H + 0.04, TANK[2] - 0.06]), handL: [-0.45, 0.7, 0.45], face: withBlink(face, F, [B.roy + 20]) }); }
  if (s === "tank") { const lift = F >= B.heavy - 4, strain = sm((F - B.heavy) / 6), face = step(F, [[0, FACES.focus], [B.gas3, FACES.worried], [B.heavy, FACES.shock], [B.empty3, FACES.disgust]]);
    if (lift) { const up = 0.04 + 0.05 * strain, c: [number, number, number] = [TANK[0] - 0.05, TANK[1] + 0.2 + up, TANK[2] - 0.12];
      return stance({ at: RY, turn: fc(-0.1), feetTurn: fc(-0.1), weight: 1, lean: [0, 0.15], hipsDy: -0.08 * strain, handR: [0.4, 0.9, 0.7], handRAt: D3([c[0] + 0.1, c[1], c[2]]), handL: [-0.4, 0.9, 0.7], handLAt: D3([c[0] - 0.1, c[1], c[2]]), face: withBlink(face, F, []) }); }
    const tw = sm((F - B.release + 2) / 8) * Math.sin(F * 0.5);
    return stance({ at: RY, turn: fc(-0.1), feetTurn: fc(-0.1), weight: 1, lean: [0, 0.08], handR: [0.4, 0.9, 0.7], handRAt: D3([TANK[0] + 0.03 * tw, TANK[1] + TANK_H + 0.04, TANK[2] - 0.06]), handL: [-0.45, 0.7, 0.45], face: withBlink(face, F, [L(3) + 20]) }); }
  if (s === "open") { const held = F >= B.inside - 10, face = step(F, [[0, FACES.focus], [B.open, FACES.surprised], [B.inside, FACES.wonder], [B.powder, FACES.shock]]);
    if (held) { const [r, l] = holdTank(2.1 * sm((F - B.inside + 8) / 10)); return stance({ at: RY, turn: fc(0.1), feetTurn: fc(0.1), weight: 1, lean: [0, 0.1], handR: [0.4, 0.9, 0.7], handRAt: r, handL: [-0.4, 0.9, 0.7], handLAt: l, face: withBlink(face, F, []) }); }
    return stance({ at: RY, turn: fc(0.1), feetTurn: fc(0.1), weight: 1, handR: [0.4, 0.9, 0.7], handRAt: D3([TANK[0] - 0.08, TANK[1] + 0.3, TANK[2] - 0.08]), handL: REST_L, face: withBlink(face, F, [L(4) + 6]) }); }
  if (s === "whip") { const k = F < B.water - 4 ? 0 : F < B.glue - 4 ? 1 : F < B.acid - 4 ? 2 : 3, face = step(F, [[0, FACES.surprised], [B.nothing, FACES.wonder], [B.water, FACES.focus], [B.glue, FACES.surprised], [B.acid, FACES.shock], [B.acid + 22, FACES.laugh]]);
    const over = D3([PILE[0] - 0.05, PILE[1] + 0.32, PILE[2] - 0.12]);
    return stance({ at: RY, turn: fc(0), feetTurn: fc(0), weight: 1, lean: [0, 0.1], handR: [0.4, 0.9, 0.7], handRAt: k ? over : undefined, handL: k ? [-0.45, 0.65, 0.4] : [-0.55, 1.2, 0.5], face: withBlink(face, F, [L(5) + 30]) }); }
  if (s === "tank2") { const pat = Math.max(0, Math.sin((F - B.stuck) * 0.5)) * sm((F - B.stuck + 4) / 4), face = step(F, [[0, FACES.calm], [B.stuck, FACES.proud], [B.tank14, FACES.grin]]);
    return stance({ at: RY, turn: fc(-0.2), feetTurn: fc(-0.2), weight: 1, handR: [0.4, 0.9, 0.7], handRAt: D3([TANK[0] - 0.02, TANK[1] + TANK_H + 0.06 + 0.05 * pat, TANK[2] - 0.04]), handL: REST_L, face: withBlink(face, F, [L(14) + 20]) }); }
  // hook and loop: he tips the open tank over the bench; white powder pours out
  let face = step(F, [[0, FACES.wonder], [B.empty0, FACES.surprised], [B.found, FACES.happy]]);
  if (s === "loop") face = F >= B.genius ? FACES.grin : F >= B.lucky ? FACES.wonder : FACES.wonder;
  const [r, l] = holdTank(2.1);
  return stance({ at: RY, turn: fc(0.1), feetTurn: fc(0.1), weight: 1, lean: [0, 0.1], handR: [0.4, 0.9, 0.7], handRAt: r, handL: [-0.4, 0.9, 0.7], handLAt: l, face: withBlink(face, F, [40, FRAMES - 40]) });
}
export function techPose(F: number): Pose3 { const s = shotAt(F).name, fc = (o = 0) => faceCam(RB, F, "lab", o);
  if (s === "open") { const tw = sm((F - B.open) / 8), face = step(F, [[0, FACES.focus], [B.open, FACES.idea], [B.inside, FACES.shock]]);
    return stance({ at: RB, turn: fc(0.5), feetTurn: fc(0.5), weight: -1, handR: [0.45 + 0.2 * tw, 0.8 + 0.4 * tw, 0.5], handL: [-0.4, 0.7, 0.45], face: withBlink(face, F, []) }); }
  const face = step(F, [[0, FACES.focus], [B.y1938, FACES.calm]]);
  return stance({ at: RB, turn: fc(0.3), feetTurn: fc(0.3), weight: -1, handR: [0.4, 0.75, 0.55], handL: [-0.35, 0.8, 0.6], face: withBlink(face, F, [L(1) + 50]) }); }
void RIG;
// ======================= THE KITCHEN =======================
const MK = P(MARC), CK = P(COLETTE);
const panHandle = (dy = 0): V3 => D3([PAN[0] - 0.29, PAN[1] + 0.1 + dy, PAN[2] - 0.38]);
export function marcKitchen(F: number): Pose3 { const s = shotAt(F).name, fc = (o = 0) => faceCam(MK, F, "kitchen", o);
  if (s === "pan") return stance({ at: MK, turn: fc(0.4), feetTurn: fc(0.4), weight: 1, handR: [0.4, 0.9, 0.7], handRAt: panHandle(0.03 * sm((F - 80) / 20)), handL: REST_L, face: FACES.happy });
  const brush = F >= B.does - 4 && F < B.eggs - 2, w = Math.sin(F * 0.8), face = step(F, [[0, FACES.calm], [B.idea, FACES.surprised], [B.does, FACES.focus], [B.eggs, FACES.laugh]]);
  return stance({ at: MK, turn: fc(0.4), feetTurn: fc(0.4), weight: 1, lean: [0, brush ? 0.1 : 0], handR: [0.4, 0.9, 0.7], handRAt: brush ? D3([PAN[0] + 0.05 * w, PAN[1] + 0.12, PAN[2] - 0.05]) : F >= B.eggs - 2 ? panHandle(0.03) : undefined, handL: REST_L, face: withBlink(face, F, [L(9) + 20]) }); }
export function colettePose(F: number): Pose3 { const s = shotAt(F).name, fc = (o = 0) => faceCam(CK, F, "kitchen", o), point = sm((F - B.idea + 4) / 8) * (1 - sm((F - B.does) / 8));
  const base = step(F, [[0, FACES.calm], [B.wife, FACES.focus], [B.idea, FACES.idea], [B.does, FACES.happy], [B.eggs, FACES.laugh]]);
  const face = speaking(base, F, lineWords(10));
  return stance({ at: CK, turn: fc(-0.4), feetTurn: fc(-0.4), weight: -1, head: { tilt: -0.1 * point }, handR: [0.45, 0.6, 0.35], handL: [-0.45 - 0.2 * point, 0.6 + 0.8 * point, 0.35 + 0.3 * point], face: withBlink(face, F, s === "home" ? [L(9) + 40] : []) }); }
// ======================= PLANT, RIVER =======================
export function workerPose(F: number): Pose3 { const at = P(WORKER), g = sm((F - B.seal + 6) / 12), face = step(F, [[0, FACES.focus], [B.seal, FACES.calm], [B.bomb, FACES.worried]]);
  const fl = D3([PIPE.flangeX + 0.3 - 0.3 * g, PIPE.y + 0.05, PIPE.z + PIPE.r + 0.14]);
  return stance({ at, turn: faceCam(at, F, "plant", 0.6), feetTurn: faceCam(at, F, "plant", 0.6), weight: 1, lean: [0, 0.08], handR: [0.4, 0.9, 0.7], handRAt: fl, handL: [-0.4, 0.9, 0.7], handLAt: [fl[0] + 0.15, fl[1] - 0.25, fl[2]], face: withBlink(face, F, [L(7) + 30]) }); }
export function marcRiver(F: number): Pose3 { const at = P(MARC_R), c = sm((F - B.fishing) / 10) * (1 - sm((F - B.tangle - 10) / 14)), wipe = F >= B.coats - 4 && F < B.fishing ? Math.sin(F * 0.8) : 0;
  const face = step(F, [[0, FACES.calm], [B.coats, FACES.focus], [B.tangle, FACES.proud]]);
  return stance({ at, turn: faceCam(at, F, "river", 0.7), feetTurn: faceCam(at, F, "river", 0.7), floor: m2D(0.35), weight: 1, handR: [0.35, 0.95 + 0.4 * c, 0.6], handL: [-0.25, 0.85 + 0.2 * wipe, 0.65 + 0.1 * wipe], face: withBlink(face, F, [L(8) + 20]) }); }
// ======================= THE SHOP =======================
export function clerkPose(F: number): Pose3 { const at = P(CLERK), up = sm((F - B.tefal) / 8), face = step(F, [[0, FACES.happy], [B.tefal, FACES.proud], [B.earth, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "shop", 0), feetTurn: faceCam(at, F, "shop", 0), weight: 1, handR: [0.45, 0.85 + 0.55 * up, 0.5], handL: [-0.4, 0.85, 0.55], face: withBlink(face, F, [L(12) + 30]) }); }
const buyerPose = (i: number) => (F: number): Pose3 => { const at = P(BUYERS[i]), grab = sm((F - B.tefal - i * 8) / 8), face = step(F, [[0, FACES.wonder], [B.tefal + i * 8, FACES.happy], [B.earth, FACES.laugh]]);
  return stance({ at, turn: faceCam(at, F, "shop", i ? -0.5 : 0.5), feetTurn: faceCam(at, F, "shop", i ? -0.5 : 0.5), weight: i ? 1 : -1, handR: [0.45, 0.45 + 0.7 * grab, 0.3 + 0.25 * grab], handL: REST_L, face: withBlink(face, F, []) }); };
export const buyer0 = buyerPose(0), buyer1 = buyerPose(1);

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean; scale?: number };
export const ACTORS: Actor[] = [
  { id: "roy", place: "lab", style: ROY_S.style, pose: royPose, shots: ["hook", "title", "roy", "tank", "open", "whip", "tank2", "loop"] },
  { id: "tech", place: "lab", style: TECH.style, pose: techPose, shots: ["title", "open"] },
  { id: "marc", place: "kitchen", style: MARC_S.style, pose: marcKitchen, shots: ["pan", "home"] },
  { id: "colette", place: "kitchen", style: COLETTE_S.style, pose: colettePose, shots: ["home"] },
  { id: "worker", place: "plant", style: WORKER_S.style, pose: workerPose, shots: ["plant"] },
  { id: "marc_r", place: "river", style: MARC_S.style, pose: marcRiver, shots: ["river"] },
  { id: "clerk", place: "shop", style: CLERK_S.style, pose: clerkPose, shots: ["shop"] },
  { id: "buyer0", place: "shop", style: BUYER1.style, pose: buyer0, shots: ["shop"] },
  { id: "buyer1", place: "shop", style: BUYER2.style, pose: buyer1, shots: ["shop"] },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void talk; void dl; void REST_R; void ramp; void laughK; void aimAt; void mixV;
