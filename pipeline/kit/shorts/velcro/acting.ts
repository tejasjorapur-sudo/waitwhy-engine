// Velcro short · THE ACTING: the pose of every character as a PURE function of the frame (no three.js scene, no browser).
// Everything is in D (head widths), in the space of each place's character group (place-local metres / D_SCALE).
// Every pose and face change is anchored to a word of the voice (B in layout.ts, from words.ts).
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { talk, blinkAt, ramp } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { INVENTOR, INVENTOR_HOME, WEAVERS_CAST, LADY, ASTRONAUT, FACES } from "./cast";
import { B, L, FRAMES, MAN_T, MAN_S, MAN_H, MAN_W, MAN_L, WEAVERS, LADY_AT, ASTRO_AT, DOG_T, DOG_H, TUB, SCOPE, DESK, m2D, shotAt, postCam, PLACE_AT, type Place } from "./layout";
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

// ======================= THE DOG (a prop rig, not a bean character: pure numbers the world turns into meshes) =======================
export type DogPose = { place: Place; at: [number, number]; turn: number; trot: number; wag: number; head: number; sit: number; y: number };
export function dogPose(F: number): DogPose | null {
  const s = shotAt(F).name, wag = Math.sin(F * 0.9) * 0.5;
  if (s === "hook" || s === "loop") { const look = towards(DOG_T, MAN_T); return { place: "trail", at: DOG_T, turn: look + 0.9, trot: 0, wag: wag * 0.6, head: 0.15 * Math.sin(F * 0.07), sit: 1, y: 0 }; }
  if (s === "hunt") return { place: "trail", at: [0.9, -2.3], turn: -1.9, trot: F * 0.45, wag, head: -0.35 + 0.1 * Math.sin(F * 0.2), sit: 0, y: 0 };
  if (s === "home") return { place: "study", at: DOG_H, turn: 0.4, trot: 0, wag: wag * 0.4, head: -0.1, sit: 1, y: 0 };
  if (s === "wash") return { place: "study", at: TUB.at, turn: 0.9, trot: 0, wag: wag * 0.2, head: 0.1 + 0.06 * Math.sin(F * 0.3), sit: 1, y: 0.2 };
  return null;
}

// ======================= THE INVENTOR on the trail (hook, hunt, loop) =======================
const MT = D2(MAN_T);
/** the burr he holds up in the hook sits on his right hand (frame 0 = the last frame: the loop) */
export const BURR_UP = (F: number) => F < L(2) || F >= L(15);
export function trailPose(F: number): Pose3 {
  const s = shotAt(F).name, turn = faceCam(MT, F, "trail", -0.15);
  if (s === "hunt") { const shade = ramp(F, B.mountains - 6, B.mountains + 4);
    const face = step(F, [[0, FACES.happy], [B.mountains, FACES.wonder], [B.dog2, FACES.proud]]);
    return stance({ at: [m2D(-0.4), m2D(-2.6)], turn: faceCam([m2D(-0.4), m2D(-2.6)], F, "trail", -0.6), weight: 1, head: { tilt: -0.05 * shade },
      handR: [0.45 + 0.05 * shade, 0.32 + 1.25 * shade, 0.12 + 0.45 * shade], handL: REST_L, face: withBlink(face, F, [L(2) + 40]) }); }
  // hook and loop: he picks a burr off the dog and holds it up to look at it
  const dip = s === "hook" ? ramp(F, B.picked - 2, B.picked + 3) * (1 - ramp(F, B.burrs0 + 2, B.burrs0 + 9)) : 0;
  let face = step(F, [[0, FACES.focus], [B.invented0, FACES.idea], [B.strap, FACES.surprised], [B.velcro, FACES.proud]]);
  if (s === "loop") face = F >= B.genius && F < B.hated ? FACES.proud : F >= B.hated ? FACES.disgust : FACES.focus;
  return stance({ at: MT, turn, weight: 1, lean: [0.08 * dip, 0.08 * dip], bend: [0, 0.12 * dip], head: { tilt: 0.08 },
    handL: [-0.75 - 0.05 * dip, 0.95 - 0.45 * dip, 0.85 - 0.2 * dip], handR: [0.55, 0.4, 0.25], face: withBlink(face, F, [50, FRAMES - 60]) });
}

// ======================= THE INVENTOR at home (study) =======================
const MS = D2(MAN_S), MH = D2(MAN_H), MW = D2(MAN_W);
/** where his right hand puts the burr under the microscope (line 4) */
export const SCOPE_STAGE: V3 = D3([SCOPE[0] - 0.02, SCOPE[1] + 0.16 + 0.05, SCOPE[2] + 0.06]);
export function homePose(F: number): Pose3 {
  const s = shotAt(F).name;
  if (s === "home") { const face = step(F, [[0, FACES.sheepish], [B.covered, FACES.worried], [B.burrs3, FACES.disgust]]);
    return stance({ at: MH, turn: faceCam(MH, F, "study", 0.2), weight: -1, handR: [0.6, 0.55, 0.3], handL: [-0.6, 0.55, 0.3], head: { tilt: -0.1 }, face: withBlink(face, F, [L(3) + 20]) }); }
  if (s === "micro") { const put = ramp(F, B.puts - 4, B.puts + 6), look = ramp(F, B.microscope - 2, B.microscope + 8);
    const face = step(F, [[0, FACES.calm], [B.pick, FACES.disgust], [B.puts, FACES.focus], [B.microscope + 8, FACES.wonder]]);
    const turn = faceCam(MS, F, "study", 0.35);
    return stance({ at: MS, turn, weight: 1, lean: [0, 0.18 * look], bend: [0, 0.1 * look], head: { tilt: 0.25 * look },
      handR: [0.45, 0.75, 0.4], handL: [-0.5, 0.35, 0.2], handRAt: put > 0 ? mixV(local([MS[0], 1.21, MS[1]], turn, 0.45, 0.75, 0.4), SCOPE_STAGE, put) : undefined, face: withBlink(face, F, [L(4) + 30]) }); }
  if (s === "idea") { const face = speaking(FACES.idea, F, lineWords(6));
    return stance({ at: MS, turn: faceCam(MS, F, "study", 0), weight: -1, head: { tilt: 0.1 }, handR: [0.4, 0.95, 0.55], handL: [-0.4, 0.95, 0.55], face: withBlink(face, F, []) }); }
  if (s === "nylon") { const lift = ramp(F, B.finally - 4, B.hold + 2), shake = F > B.hold ? 0.05 * Math.sin(F * 0.8) : 0;
    const face = step(F, [[0, FACES.focus], [B.infrared, FACES.wonder], [B.finally, FACES.worried], [B.hold, FACES.laugh]]);
    return stance({ at: MS, turn: faceCam(MS, F, "study", 0.2), weight: 1, lean: [0, -0.06 * lift], handR: [0.35, 0.75 + 0.75 * lift + shake, 0.5], handL: [-0.45, 0.75 + 0.2 * lift, 0.5], face: withBlink(face, F, [L(9) + 30]) }); }
  if (s === "years") { const up = ramp(F, B.velours - 6, B.velours + 2), up2 = ramp(F, B.crochet - 6, B.crochet + 2), old = ramp(F, L(10), B.years + 10);
    const face = step(F, [[0, FACES.focus], [B.years, FACES.sheepish], [B.names, FACES.proud], [B.velours, FACES.happy], [B.crochet, FACES.grin]]);
    return stance({ at: MS, turn: faceCam(MS, F, "study", 0), weight: -1, lean: [0, 0.05 * old * (1 - up)], head: { tilt: 0.1 * old * (1 - up) },
      handL: [-0.45 - 0.2 * up, 0.35 + 0.85 * up, 0.25 + 0.3 * up], handR: [0.45 + 0.2 * up2, 0.35 + 0.85 * up2, 0.25 + 0.3 * up2], face: withBlink(face, F, [L(10) + 20]) }); }
  // wash: he scrubs the dog in the tub
  const sc = Math.sin(F * 0.5) * 0.12, face = step(F, [[0, FACES.grin], [B.dog14, FACES.happy]]);
  return stance({ at: MW, turn: towards(MW, D2(TUB.at)) + 0.5, weight: 1, lean: [0, 0.25], bend: [0, 0.15], handR: [0.4 + sc, -0.05, 0.75], handL: [-0.25 - sc, -0.05, 0.7], face: withBlink(face, F, [L(14) + 20]) });
}
const mixV = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ======================= LYON: the inventor with his strip, the weavers =======================
const ML = D2(MAN_L);
export function lyonManPose(F: number): Pose3 {
  const show = ramp(F, B.takes - 2, B.takes + 6), face = step(F, [[0, FACES.proud], [B.laugh, FACES.sheepish], [B.helps, FACES.happy], [B.wear, FACES.worried]]);
  return stance({ at: ML, turn: towards(ML, D2(WEAVERS[1])) - 0.5, weight: 1, handR: [0.4 + 0.2 * show, 0.45 + 0.6 * show, 0.3 + 0.35 * show], handL: REST_L, face: withBlink(face, F, [L(7) + 50]) });
}
export const weaverPose = (i: number) => (F: number): Pose3 => {
  const at = D2(WEAVERS[i]), s = shotAt(F).name, turn = faceCam(at, F, "weave", (1 - i) * 0.3);
  const laughing = F >= B.laugh - 2 && F < B.helps - 4, k = laughing ? laughK(F, i * 4) : 0, helper = i === 1 && F >= B.helps - 4;
  let face = step(F, [[0, WEAVERS_CAST[i].face], [B.weavers, FACES.surprised], [B.laugh - 2, FACES.laugh]]);
  if (F >= B.helps - 4) face = helper ? step(F, [[0, FACES.happy], [B.wear, FACES.worried]]) : FACES.grin;
  if (s === "fashion") face = FACES.calm;
  const hold = helper ? ramp(F, B.helps - 4, B.helps + 4) : 0;
  return stance({ at, turn, weight: i % 2 ? 1 : -1, lean: [0, -0.06 * k], head: { tilt: 0.06 * k },
    handR: laughing ? [0.55, 0.55 + 0.4 * k, 0.3] : [0.5 + 0.05 * hold, 0.32 + 0.75 * hold, 0.12 + 0.55 * hold], handL: laughing ? [-0.45, 0.25 + 0.2 * k, 0.45] : [-0.5 - 0.05 * hold, 0.32 + 0.75 * hold, 0.12 + 0.55 * hold], face: withBlink(face, F, [L(7) + 10 + i * 20]) });
};
// ======================= FASHION: the buyer tosses the strip =======================
const LA = D2(LADY_AT);
export const tossK = (F: number) => ramp(F, B.ugly - 4, B.ugly + 6);
export function ladyPose(F: number): Pose3 {
  const t = tossK(F), face = step(F, [[0, FACES.calm], [B.ignores, FACES.snob], [B.ugly, FACES.disgust]]);
  return stance({ at: LA, turn: faceCam(LA, F, "weave", -0.15), weight: -1, head: { tilt: -0.12 }, lean: [0, -0.05],
    handR: [0.4 + 0.4 * t, 0.85 + 0.6 * t, 0.5 - 0.6 * t], handL: [-0.55, 0.5, 0.2], face: withBlink(face, F, [L(12) + 10]) });
}
// ======================= APOLLO: the astronaut floats and sticks his gear to the wall =======================
const AA = D2(ASTRO_AT);
export const floatY = (F: number) => 0.55 + 0.08 * Math.sin(F * 0.08);
export const stickK = (F: number) => ramp(F, B.holding - 8, B.holding + 2);
export function astroPose(F: number): Pose3 {
  const st = stickK(F), face = step(F, [[0, FACES.happy], [B.apollo, FACES.wonder], [B.holding, FACES.proud], [B.gravity, FACES.laugh]]);
  return stance({ at: AA, turn: faceCam(AA, F, "capsule", -0.25), weight: 1, floor: floatY(F) / 0.5, open: 0.3, lean: [0.05 * Math.sin(F * 0.05), 0.05],
    handR: [0.5 + 0.3 * st, 0.9 + 0.3 * st, 0.4 - 0.1 * st], handL: [-0.75, 1.15, 0.25], face: withBlink(face, F, [L(13) + 30]) });
}

// ---------- who is where ----------
export type Actor = { id: string; place: Place; style: Style3; pose: (F: number) => Pose3; shots: string[]; floating?: boolean };
export const ACTORS: Actor[] = [
  { id: "inventor", place: "trail", style: INVENTOR.style, pose: trailPose, shots: ["hook", "hunt", "loop"] },
  { id: "inventor_home", place: "study", style: INVENTOR_HOME.style, pose: homePose, shots: ["home", "micro", "idea", "nylon", "years", "wash"] },
  { id: "inventor_lyon", place: "weave", style: INVENTOR.style, pose: lyonManPose, shots: ["lyon"] },
  ...[0, 1, 2].map((i) => ({ id: `weaver${i}`, place: "weave" as Place, style: WEAVERS_CAST[i].style, pose: weaverPose(i), shots: ["lyon"] })),
  { id: "lady", place: "weave", style: LADY.style, pose: ladyPose, shots: ["fashion"] },
  { id: "astronaut", place: "capsule", style: ASTRONAUT.style, pose: astroPose, shots: ["apollo"], floating: true },
];
export const actorsAt = (F: number) => { const s = shotAt(F); return ACTORS.filter((a) => a.shots.includes(s.name) && a.place === s.place); };
void DESK;
