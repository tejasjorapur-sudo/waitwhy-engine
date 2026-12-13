// Character action engine. Everything here is a pure function of time so that
// any frame can be rendered on its own (Remotion renders frames out of order).
//
// Local character space: units where the figure is ~102 tall, hip at (0,0),
// +x is the way the character faces, +y is up.
// Limb angles are absolute in degrees: 0 = hanging straight down,
// +90 = pointing forward, 180 = straight up, -90 = pointing backward.
// "lean" tilts the torso: 0 = upright, + = forward.
import { ActorSpec, Act, CharDef } from "./types";

export interface Pose {
  lean: number; head: number;
  fu: number; fl: number; bu: number; bl: number; // front/back arm upper/lower
  ft: number; fs: number; bt: number; bs: number; // front/back thigh/shin
  reach?: number;  // arm length multiplier (1 = normal; hanging needs longer arms to clear the big head)
  behind?: number; // > 0.5: draw both arms behind the head
}

export interface ActorState {
  x: number; y: number; z: number; // world position of the HIP (metres)
  face: 1 | -1;
  rot: number; // visual clockwise rotation in degrees around the hip
  pose: Pose;
  expr: "neutral" | "smile" | "laugh" | "shock" | "worried" | "angry" | "focus" | "proud" | "think";
  blink: boolean;
  prop: boolean; // show held prop
  propName?: string; // per-act prop drawn in the front hand
  airborne: number; // 0 = on ground, 1 = high in the air (for shadow size)
}

export const SEG = { torso: 27, head: 15, thigh: 22, shin: 21, upper: 16, lower: 15 };
export let UNITS = 102; // local units for full height
export let RIG: "classic" | "bean" = "classic";

/** Pick the body proportions. "bean": big round head, short body, stick limbs. */
export function setRig(style: "classic" | "bean") {
  RIG = style;
  if (style === "bean") Object.assign(SEG, { torso: 19, head: 21, thigh: 18, shin: 18, upper: 14, lower: 13 });
  else Object.assign(SEG, { torso: 27, head: 15, thigh: 22, shin: 21, upper: 16, lower: 15 });
  UNITS = style === "bean" ? 102 : 102;
}

const STAND: Pose = { lean: 0, head: 0, fu: 8, fl: 16, bu: -8, bl: -2, ft: 3, fs: 0, bt: -3, bs: -3 };

const rad = (d: number) => (d * Math.PI) / 180;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const o: any = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = k === "reach" ? 1 : 0; o[k] = lerp((a as any)[k] ?? d, (b as any)[k] ?? d, t); }
  return o;
}
const P = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });

// ---------------------------------------------------------------- kinematics

const dirLimb = (a: number): [number, number] => [Math.sin(rad(a)), -Math.cos(rad(a))];
const dirUp = (a: number): [number, number] => [Math.sin(rad(a)), Math.cos(rad(a))];

export interface Skeleton {
  hip: [number, number]; neck: [number, number]; shoulder: [number, number]; head: [number, number];
  fElbow: [number, number]; fHand: [number, number]; bElbow: [number, number]; bHand: [number, number];
  fHip: [number, number]; bHip: [number, number];
  fKnee: [number, number]; fFoot: [number, number]; bKnee: [number, number]; bFoot: [number, number];
}

export function skeleton(p: Pose): Skeleton {
  const add = (a: [number, number], d: [number, number], l: number): [number, number] => [a[0] + d[0] * l, a[1] + d[1] * l];
  const hip: [number, number] = [0, 0];
  const td = dirUp(p.lean);
  const neck = add(hip, td, SEG.torso);
  const shoulder = add(hip, td, SEG.torso - 4);
  const head = add(neck, dirUp(p.lean + p.head), SEG.head + 1);
  const fShoulder: [number, number] = [shoulder[0] + 2.5, shoulder[1]];
  const bShoulder: [number, number] = [shoulder[0] - 2.5, shoulder[1]];
  const rc = p.reach ?? 1;
  const fElbow = add(fShoulder, dirLimb(p.fu), SEG.upper * rc);
  const fHand = add(fElbow, dirLimb(p.fl), SEG.lower * rc);
  const bElbow = add(bShoulder, dirLimb(p.bu), SEG.upper * rc);
  const bHand = add(bElbow, dirLimb(p.bl), SEG.lower * rc);
  const fHip: [number, number] = [2.5, -1];
  const bHip: [number, number] = [-2.5, -1];
  const fKnee = add(fHip, dirLimb(p.ft), SEG.thigh);
  const fFoot = add(fKnee, dirLimb(p.fs), SEG.shin);
  const bKnee = add(bHip, dirLimb(p.bt), SEG.thigh);
  const bFoot = add(bKnee, dirLimb(p.bs), SEG.shin);
  return { hip, neck, shoulder, head, fElbow, fHand, bElbow, bHand, fHip, bHip, fKnee, fFoot, bKnee, bFoot };
}

/** Height of the hip above the lowest foot, in local units, for a grounded pose. */
export function hipAboveFeet(p: Pose) {
  const s = skeleton(p);
  return -Math.min(s.fFoot[1], s.bFoot[1]) + 2.5; // +shoe thickness
}

/** Centre of mass in local units (relative to the hip). */
export function centerOfMass(p: Pose): [number, number] {
  const s = skeleton(p);
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const parts: [[number, number], number][] = [
    [mid(s.hip, s.neck), 46], [s.head, 8],
    [mid(s.fHip, s.fKnee), 10], [mid(s.bHip, s.bKnee), 10],
    [mid(s.fKnee, s.fFoot), 5.5], [mid(s.bKnee, s.bFoot), 5.5],
    [mid(s.shoulder, s.fElbow), 3], [mid(s.shoulder, s.bElbow), 3],
    [mid(s.fElbow, s.fHand), 2.5], [mid(s.bElbow, s.bHand), 2.5],
  ];
  let m = 0, x = 0, y = 0;
  for (const [pt, w] of parts) { m += w; x += pt[0] * w; y += pt[1] * w; }
  return [x / m, y / m];
}

// ------------------------------------------------------------ world helpers

export interface World { barHeight: number; barX: number; matTop: number; pitX0: number; pitX1: number; pitZ: number; barFallAt?: number; }

export function worldFromParams(sp: Record<string, any> = {}): World {
  // the landing mat only exists on high-jump sets (a bar is present); elsewhere the floor is flat
  const pit = sp.pit ?? (sp.barHeight != null ? "foam" : "none");
  return {
    barHeight: sp.barHeight ?? 2.0, barX: 0,
    matTop: pit === "sand" ? 0.12 : pit === "none" ? 0 : 0.7,
    pitX0: 0.35, pitX1: 3.6, pitZ: 2.6, barFallAt: sp.barFallAt,
  };
}

export function groundAt(w: World, x: number, z: number) {
  return x > w.pitX0 && x < w.pitX1 && Math.abs(z) < w.pitZ ? w.matTop : 0;
}

// -------------------------------------------------------------- the actions

type ActResult = Partial<ActorState> & { pose: Pose; lift?: number; x?: number; grounded?: boolean };
type ActFn = (t: number, dur: number, a: Act, ctx: Ctx) => ActResult;
interface Ctx { H: number; w: World; seed: number; z: number; x: number; face: 1 | -1; }

const wob = (t: number, f: number, ph = 0) => Math.sin(t * f * Math.PI * 2 + ph);

function runPose(t: number, cadence = 2.7): { pose: Pose; lift: number } {
  const ph = t * cadence * Math.PI * 2;
  const s = Math.sin(ph);
  const legF = 12 + 42 * s, legB = 12 - 42 * s;
  const kneeF = 20 + 75 * clamp(0.5 - 0.5 * Math.sin(ph + 0.9)), kneeB = 20 + 75 * clamp(0.5 + 0.5 * Math.sin(ph + 0.9));
  return {
    pose: P({ lean: 16, head: -6, ft: legF, fs: legF - kneeF, bt: legB, bs: legB - kneeB,
      fu: -40 * s, fl: -40 * s + 95, bu: 40 * s, bl: 40 * s + 95 }),
    lift: 0.05 * Math.abs(Math.cos(ph)),
  };
}

function idlePose(t: number, seed: number): Pose {
  const b = wob(t, 0.35, seed);
  return P({ lean: 1.5 * b, head: 2 * wob(t, 0.23, seed * 2), fu: 8 + 2 * b, bu: -8 - 2 * b });
}

const ACTIONS: Record<string, ActFn> = {
  idle: (t, _d, _a, c) => ({ pose: idlePose(t, c.seed), expr: "neutral" }),
  watch: (t, _d, _a, c) => ({ pose: { ...idlePose(t, c.seed), head: 4 + 3 * wob(t, 0.3, c.seed) }, expr: "neutral" }),

  talk: (t, _d, _a, c) => {
    const g = wob(t, 0.55, c.seed), g2 = wob(t, 1.3, c.seed + 1);
    return { pose: P({ lean: 2 + 2 * g, head: 4 * g2, fu: 35 + 18 * g, fl: 95 + 30 * g2, bu: -10 + 6 * g, bl: 10 }), expr: "smile" };
  },
  point: (t, _d, _a, c) => ({ pose: P({ lean: 4, head: 6, fu: 115, fl: 120 + 5 * wob(t, 2, c.seed), bu: -10, bl: 0 }), expr: "smile" }),
  shrug: (t, _d, _a, _c) => {
    const k = smooth(t / 0.3);
    return { pose: mixPose(STAND, P({ head: -10, fu: 45, fl: 125, bu: -45, bl: -125, lean: -2 }), k), expr: "worried" };
  },
  worried: (t, _d, _a, c) => {
    const k = smooth(t / 0.3);
    return { pose: mixPose(STAND, P({ lean: -4, head: -6 + 2 * wob(t, 3, c.seed), fu: 150, fl: 235, bu: -150, bl: -235 }), k), expr: "worried" };
  },
  shock: (t, _d, _a, c) => {
    const k = smooth(t / 0.2);
    return { pose: mixPose(STAND, P({ lean: -10, head: -8, fu: 50, fl: 100, bu: -50, bl: -100 }), k), expr: "shock", lift: 0.06 * Math.max(0, Math.sin(clamp(t / 0.35) * Math.PI)) };
  },
  facepalm: (t, _d, _a, c) => {
    const k = smooth(t / 0.3);
    return { pose: mixPose(STAND, P({ lean: 6, head: 12, fu: 140, fl: 210 }), k), expr: "worried" };
  },
  read: (t, _d, _a, c) => ({ pose: P({ lean: 3, head: 10 + 2 * wob(t, 0.4, c.seed), fu: 40, fl: 100, bu: 30, bl: 95 }), expr: "neutral", prop: true }),
  laugh: (t, _d, _a, c) => {
    const b = Math.abs(Math.sin(t * 9));
    return { pose: P({ lean: -8 + 10 * b, head: -14 + 8 * b, fu: 40, fl: 100, bu: 25, bl: 110 }), expr: "laugh", prop: true, lift: 0.015 * b };
  },
  scold: (t, _d, _a, c) => {
    const w = wob(t, 2.2, c.seed);
    return { pose: P({ lean: 8, head: 4, fu: 85, fl: 140 + 22 * w, bu: 15, bl: 105 }), expr: "angry", prop: true };
  },
  cheer: (t, _d, _a, c) => {
    const b = Math.abs(Math.sin(t * 5.5 + c.seed));
    return { pose: P({ lean: -4, head: -10, fu: 160 + 8 * b, fl: 175, bu: -160 - 8 * b, bl: -175, ft: 5, bt: -5 }), expr: "laugh", lift: 0.12 * b };
  },
  clap: (t, _d, _a, c) => {
    const b = Math.sin(t * 14 + c.seed);
    return { pose: P({ lean: 2, head: -4, fu: 60, fl: 110 + 10 * b, bu: 50, bl: 130 - 10 * b }), expr: "smile" };
  },
  walk: (t, d, a, c) => {
    const ph = t * 1.8 * Math.PI * 2, s = Math.sin(ph);
    const x = a.x1 !== undefined ? c.x + (a.x1 - c.x) * clamp(t / Math.max(0.1, Math.min(d, 8))) : undefined;
    return { pose: P({ lean: 4, ft: 22 * s, fs: 22 * s - 18 * clamp(-Math.cos(ph)), bt: -22 * s, bs: -22 * s - 18 * clamp(Math.cos(ph)), fu: -18 * s, fl: -18 * s + 20, bu: 18 * s, bl: 18 * s + 20 }), expr: (a as any).expr ?? "neutral", x, lift: 0.025 * Math.abs(s) };
  },
  // party line: kick-step with both hands forward on the next person's shoulders
  conga: (t, d, a, c) => {
    const ph = t * 2.2 * Math.PI * 2, s = Math.sin(ph), k = Math.max(0, Math.sin(ph * 0.5)) ** 4;
    const x = a.x1 !== undefined ? c.x + (a.x1 - c.x) * clamp(t / Math.max(0.1, Math.min(d, 8))) : undefined;
    return { pose: P({ lean: 6 + 3 * s, head: -6 + 6 * s, ft: 18 * s + 40 * k, fs: 10 * s, bt: -18 * s, bs: -18 * s - 14 * clamp(Math.cos(ph)), fu: 88, fl: 92, bu: 80, bl: 88 }), expr: "laugh", x, lift: 0.04 * Math.abs(s) };
  },
  // hanging from a handle overhead, feet off the floor (a.lift metres, eased in over 0.6 s)
  hang: (t, _d, a, c) => {
    const L = (a as any).lift ?? 0.3, e = (a as any).held ? 1 : 1 - Math.pow(1 - clamp(t / 0.6), 3);
    const sw = Math.sin(t * 2.6 + c.seed) * (1 - 0.5 * e);
    return { pose: P({ lean: 2 * sw, head: -6, fu: 150, fl: 165, bu: -150, bl: -165, reach: 1.85, behind: 1, ft: 8 + 6 * sw, fs: -4 + 8 * sw, bt: -2 - 6 * sw, bs: -10 - 6 * sw }),
      expr: e < 0.9 ? "shock" : "laugh", lift: L * e + 0.01 * Math.sin(t * 5), airborne: 0.4 * e };
  },
  // ---- workshop / office acts (bouncy: big arcs, overshoot, settle) ----------
  type: (t, _d, _a, c) => {
    const j = Math.sin(t * 22 + c.seed), k = Math.sin(t * 19 + 1.3);
    return { pose: P({ lean: 14, head: 10 + 2 * Math.sin(t * 3), fu: 55, fl: 95 + 9 * j, bu: 45, bl: 92 + 9 * k }), expr: "focus", lift: 0.006 * Math.abs(j) };
  },
  sitType: (t, _d, _a, c) => {
    const j = Math.sin(t * 22 + c.seed), k = Math.sin(t * 19 + 1.3);
    return { pose: P({ lean: 10, head: 8, fu: 50, fl: 92 + 10 * j, bu: 42, bl: 90 + 10 * k, ft: 88, fs: 0, bt: 84, bs: -4 }), expr: "focus" };
  },
  paint: (t, _d, _a, c) => {
    const sw = Math.sin(t * 4.2 + c.seed);
    return { pose: P({ lean: 10 + 3 * sw, head: 8, fu: 70 + 22 * sw, fl: 110 + 30 * sw, bu: 30, bl: 80 }), expr: "focus", prop: true, propName: "brush" };
  },
  pour: (t) => {
    const k = Math.min(1, t / 0.5);
    return { pose: P({ lean: 12, head: 14, fu: 70, fl: 95 + 40 * k, bu: 40, bl: 90 }), expr: "focus", propName: "cup" };
  },
  stir: (t) => {
    const a = t * 7;
    return { pose: P({ lean: 12, head: 12, fu: 55 + 10 * Math.sin(a), fl: 80 + 25 * Math.cos(a), bu: 30, bl: 85 }), expr: "focus", propName: "spoon" };
  },
  carry: (t, _d, _a, c) => {
    const ph = t * 1.9 * Math.PI * 2, s2 = Math.sin(ph);
    return { pose: P({ lean: -4, head: -2, fu: 50, fl: 105, bu: 45, bl: 100, ft: 18 * s2, fs: 18 * s2 - 14 * Math.max(0, -Math.cos(ph)), bt: -18 * s2, bs: -18 * s2 - 14 * Math.max(0, Math.cos(ph)) }), expr: "smile", propName: "box", lift: 0.03 * Math.abs(Math.cos(ph)) };
  },
  think: (t, _d, _a, c) => {
    const k = 1 - Math.pow(1 - Math.min(1, t / 0.35), 3);
    return { pose: mixPose(STAND, P({ lean: -3, head: -14 + 3 * Math.sin(t * 1.5), fu: 25, fl: 165, bu: 30, bl: 95 }), k), expr: "think" };
  },
  tada: (t, _d, _a, c) => {
    const b = Math.exp(-t * 4) * Math.sin(t * 16); // overshoot then settle
    return { pose: P({ lean: -6 - 6 * b, head: -12, fu: 125 + 15 * b, fl: 140 + 15 * b, bu: -125 - 15 * b, bl: -140, ft: 12, bt: -12 }), expr: "proud", lift: 0.05 * Math.max(0, b) };
  },
  proud: (t, _d, _a, c) => ({ pose: P({ lean: -5, head: -8 + 2 * Math.sin(t * 2), fu: 35, fl: 140, bu: -35, bl: -140 }), expr: "proud" }),
  holdUp: (t, _d, _a, c) => ({ pose: P({ lean: 0, head: -6, fu: 140 + 4 * Math.sin(t * 3), fl: 165, bu: -10, bl: 0 }), expr: "proud", propName: "bottle" }),
  run: (t) => { const r = runPose(t); return { pose: r.pose, lift: r.lift, expr: "focus" }; },
  lie: () => ({ pose: STAND }), // replaced by "hold previous" logic below

  // ---- the two jumps -------------------------------------------------------
  flop: (t, d, a, c) => jump(t, d, a, c, "flop"),
  straddle: (t, d, a, c) => jump(t, d, a, c, "straddle"),
};

const APPROACH = 0.45, FLIGHT = 0.33;

function warp(u: number, mode: Act["timeWarp"], apexU: number) {
  if (!mode) return u;
  // Real time spent per unit of motion gets a bump around the apex, so the
  // motion slows (apex) or nearly stops (freeze) there.
  const amp = mode === "freeze" ? 90 : 9, width = mode === "freeze" ? 0.05 : 0.07;
  const N = 400;
  let total = 0;
  const cdf: number[] = [0];
  for (let i = 1; i <= N; i++) {
    const x = (i - 0.5) / N;
    total += 1 + amp * Math.exp(-(((x - apexU) / width) ** 2));
    cdf.push(total);
  }
  const target = clamp(u) * total;
  let i = 0;
  while (i < N && cdf[i + 1] < target) i++;
  const f = (target - cdf[i]) / Math.max(1e-9, cdf[i + 1] - cdf[i]);
  return (i + f) / N;
}

function jump(t: number, d: number, a: Act, c: Ctx, kind: "flop" | "straddle"): ActResult {
  const w = c.w;
  const x0 = a.x0 ?? -6, x1 = a.x1 ?? 1.5;
  const xT = w.barX - 0.95, xL = Math.max(w.barX + 0.8, x1);
  const sa = (w.barX - xT) / (xL - xT);
  const apexU = APPROACH + FLIGHT * sa;
  const u = warp(clamp(t / d), a.timeWarp, apexU);
  const H = c.H;
  const standHip = (hipAboveFeet(STAND) / UNITS) * H;
  if (u < APPROACH) {
    const k = u / APPROACH;
    const tt = k * APPROACH * d;
    const r = runPose(tt);
    // last strides: plant and sink a little
    const plant = smooth((k - 0.85) / 0.15);
    const pose = mixPose(r.pose, P({ lean: kind === "flop" ? -8 : 4, ft: 25, fs: 5, bt: -20, bs: -50, fu: 60, fl: 120, bu: 40, bl: 110 }), plant);
    return { pose, x: lerp(x0, xT, k * (2 - k) * 0.5 + k * 0.5), lift: r.lift * (1 - plant), face: 1, expr: "focus", grounded: true };
  }
  if (u < APPROACH + FLIGHT) {
    const s = (u - APPROACH) / FLIGHT;
    const yA = w.barHeight + (kind === "flop" ? 0.16 : -0.02);
    const yL = w.matTop + 0.22;
    const y0 = standHip;
    const y = s < sa ? y0 + (yA - y0) * (1 - (1 - s / sa) ** 2) : yA - (yA - yL) * ((s - sa) / (1 - sa)) ** 2;
    const x = lerp(xT, xL, s);
    if (kind === "flop") {
      // turn the back to the bar, rotate head-first, arch, then kick the legs clear
      const arch = Math.exp(-(((s - sa) / 0.22) ** 2));
      const kick = smooth((s - sa - 0.05) / 0.3);
      const rot = lerp(0, 95, smooth(s / sa)) + 55 * smooth((s - sa) / (1 - sa));
      const base = P({ lean: -5, head: -10, fu: -15, fl: -5, bu: -25, bl: -10, ft: 10, fs: -10, bt: -10, bs: -40 });
      const arched = P({ lean: -52, head: -40, fu: -45, fl: -70, bu: -55, bl: -80, ft: -55, fs: -115, bt: -60, bs: -120 });
      const kicked = P({ lean: 22, head: 15, fu: 20, fl: 40, bu: 10, bl: 30, ft: 85, fs: 80, bt: 80, bs: 70 });
      let pose = mixPose(base, arched, arch);
      pose = mixPose(pose, kicked, kick);
      return { pose, x, y, rot, face: -1, expr: "focus", airborne: clamp((y - standHip) / 1.2) };
    }
    const rot = lerp(0, 90, smooth(s / sa));
    const roll = P({ lean: 10, head: 10, fu: 80, fl: 100, bu: -30, bl: -20, ft: 70, fs: 60, bt: -20, bs: -40 });
    return { pose: mixPose(P({ lean: 6, fu: 60, fl: 120 }), roll, smooth(s / sa)), x, y, rot, face: 1, expr: "focus", airborne: clamp((y - standHip) / 1.2) };
  }
  // landed: lie in the pit, settle with a small bounce
  const s = (u - APPROACH - FLIGHT) / (1 - APPROACH - FLIGHT);
  const tt = s * (1 - APPROACH - FLIGHT) * d;
  const bounce = 0.08 * Math.exp(-tt * 6) * Math.abs(Math.sin(tt * 14));
  if (kind === "flop") {
    const pose = mixPose(P({ lean: 22, head: 15, fu: 20, fl: 40, bu: 10, bl: 30, ft: 85, fs: 80, bt: 80, bs: 70 }),
      P({ lean: 5, head: 10, fu: 40, fl: 70, bu: -20, bl: 0, ft: 60, fs: 10, bt: 45, bs: -5 }), smooth(tt / 0.6));
    return { pose, x: xL, y: w.matTop + 0.2 + bounce, rot: lerp(150, 100, smooth(tt / 0.5)), face: -1, expr: "smile", airborne: 0 };
  }
  return { pose: P({ lean: 5, head: 20, fu: 120, fl: 150, bu: 100, bl: 120, ft: -10, fs: -20, bt: -20, bs: -30 }), x: xL, y: w.matTop + 0.16 + bounce, rot: 90, face: 1, expr: "worried", airborne: 0 };
}

// ------------------------------------------------------------ evaluation

const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973 * 6.28; };

function evalAct(act: Act, t: number, spec: ActorSpec, cdef: CharDef, w: World, shotDur: number, prev?: { act: Act; ctx: Ctx }): ActorState {
  const H = cdef.height ?? 1.8;
  const ctx: Ctx = { H, w, seed: hash(spec.id), z: act.z ?? spec.z ?? 0, x: act.x0 ?? spec.x ?? 0, face: (spec.face ?? 1) as 1 | -1 };
  const t0 = act.t0 ?? 0;
  const t1 = act.t1 ?? shotDur + 10;
  let r: ActResult;
  if (act.do === "lie" && prev) {
    // hold the end of the previous act (e.g. lying in the pit after a jump)
    const pd = (prev.act.t1 ?? shotDur) - (prev.act.t0 ?? 0);
    r = (ACTIONS[prev.act.do] || ACTIONS.idle)(pd, pd, prev.act, prev.ctx);
    const breathe = 0.01 * Math.sin(t * 3);
    r = { ...r, y: (r.y ?? 0) + breathe };
  } else {
    const fn = ACTIONS[act.do] || ACTIONS.idle;
    r = fn(Math.max(0, t - t0), t1 - t0, act, ctx);
  }
  const x = r.x ?? ctx.x;
  const z = ctx.z;
  const ground = groundAt(w, x, z);
  let y: number;
  if (r.y !== undefined) y = r.y;
  else y = ground + (hipAboveFeet(r.pose) / UNITS) * H + (r.lift ?? 0);
  if (r.y === undefined && r.grounded) y = (hipAboveFeet(r.pose) / UNITS) * H + (r.lift ?? 0);
  const blinkPhase = (t + ctx.seed) % 3.1;
  return {
    x, y, z, face: (r.face ?? ctx.face) as 1 | -1, rot: r.rot ?? 0, pose: r.pose,
    expr: r.expr ?? "neutral", blink: blinkPhase < 0.1, prop: r.prop ?? false, airborne: r.airborne ?? 0,
    propName: (act as any).prop ?? r.propName,
  };
}

function blendState(a: ActorState, b: ActorState, k: number): ActorState {
  return {
    ...b, x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k),
    rot: lerp(a.rot, b.rot, k), pose: mixPose(a.pose, b.pose, k), face: k < 0.5 ? a.face : b.face,
  };
}

/** State of one actor at time t (seconds from shot start). Acts are sequenced by t0
 *  and blended for 0.3 s at each switch so poses never pop. */
export function actorState(spec: ActorSpec, cdef: CharDef, t: number, shotDur: number, sp: Record<string, any> = {}): ActorState {
  const w = worldFromParams(sp);
  const acts = (spec.acts && spec.acts.length ? spec.acts : [{ do: "idle" }]).map((a, i, arr) => ({
    ...a, t0: a.t0 ?? (i === 0 ? 0 : arr[i - 1].t1 ?? 0),
  }));
  let idx = 0;
  for (let i = 0; i < acts.length; i++) if (t >= (acts[i].t0 ?? 0)) idx = i;
  const H = cdef.height ?? 1.8;
  const mkCtx = (a: Act): Ctx => ({ H, w, seed: hash(spec.id), z: a.z ?? spec.z ?? 0, x: a.x0 ?? spec.x ?? 0, face: (spec.face ?? 1) as 1 | -1 });
  const prevOf = (i: number) => (i > 0 ? { act: acts[i - 1], ctx: mkCtx(acts[i - 1]) } : undefined);
  const cur = evalAct(acts[idx], t, spec, cdef, w, shotDur, prevOf(idx));
  const since = t - (acts[idx].t0 ?? 0);
  if (idx > 0 && since < 0.3 && acts[idx].do !== "lie") {
    const prevState = evalAct(acts[idx - 1], acts[idx].t0 ?? 0, spec, cdef, w, shotDur, prevOf(idx - 1));
    // ease-out-back: the new pose overshoots slightly then settles (bouncy feel)
    const x = Math.min(1, since / 0.3), c1 = 1.9, c3 = c1 + 1;
    const k = 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    return blendState(prevState, cur, k);
  }
  return cur;
}
