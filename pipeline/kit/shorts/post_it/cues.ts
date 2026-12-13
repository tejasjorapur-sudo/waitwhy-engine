// Post-it short · SOUND CUES from the animation code (frame numbers come from layout.ts / acting.ts, never typed by hand).
//   npx esbuild shorts/post_it/cues.ts --bundle --platform=node --outfile=out/cues.cjs --log-level=error && node out/cues.cjs > shorts/post_it/audio/cues.json
import { B, BURST, FRAMES, L, SHOTS, stripTheta } from "./layout";
import { HALL_PLAN, handOut } from "./acting";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
// the strip: every change of direction of the peel angle is a peel (up) or a slap (down)
let prev = stripTheta(0), dir = 0;
for (let f = 1; f < FRAMES; f++) { const t = stripTheta(f), d = Math.sign(Math.round((t - prev) * 1000)); if (d !== 0 && d !== dir) { if (SHOTS.some((s) => ["hook", "strip macro", "loop"].includes(s.name) && f >= s.f0)) add(f, d > 0 ? "scratch" : "impactSoft_medium", d > 0 ? -12 : -9, { seed: f % 4 }); dir = d; } prev = t; }
add(0, "scratch", -9, { seed: 1 });                          // a hit on f0
add(B.reveal + 2, "maximize", -16);
for (let f = 120; f < L(2); f += 30) add(f, "tick", -24, { seed: 1 });
add(B.sticks, "confirmation", -14);
add(B.mockLine - 2, "pluck", -16);
for (let k = 1; k <= HALL_PLAN.steps; k++) add(HALL_PLAN.f0 + k * 10.6 - 4, "footstep_concrete", -16, { seed: k });
add(B.nobody, "error", -16); add(B.nobody + 8, "click", -20);
add(B.shelf - 2, "impactGlass_light", -10); add(B.end, "minimize", -16);
add(L(8), "impactBell_heavy", -16, { max: 1.6 }); add(B.stands, "impactWood_light", -14); add(B.sing, "pluck", -18, { seed: 2 });
add(B.opens, "open", -14); add(BURST.fire, "impactPunch_heavy", -6); add(BURST.fire + 1, "close", -14); add(BURST.fire + 4, "impactWood_light", -14, { seed: 2 });
for (let i = 0; i < 6; i++) add(BURST.fire + 6 + i * 7, "scroll", -16, { seed: i });
for (let i = 0; i < 4; i++) add(BURST.fire + 50 + i * 9, "scratch", -20, { seed: i + 2 });
add(B.remembers, "bong", -14);
for (let i = 0; i < 3; i++) add(B.dabs + 8 + i * 16, "impactSoft_medium", -14, { seed: i });
add(B.stay, "scroll", -14, { seed: 3 }); add(B.peelOff + 2, "scratch", -10, { seed: 3 });
add(L(13), "maximize", -14, { seed: 1 }); add(B.how + 3, "question", -16); add(B.spheres - 50, "impactGlass_light", -20, { seed: 2 }); add(B.spheres, "pluck", -14, { seed: 3 }); add(B.touch - 34, "minimize", -18); add(B.touch, "impactSoft_heavy", -6);
add(B.grip, "impactPlate_light", -16); add(B.peelM, "scratch", -10, { seed: 4 }); for (let i = 0; i < 3; i++) add(B.spring + i * 4, "pluck", -12, { seed: i, rate: 1.2 + 0.15 * i });
add(B.hands, "tick", -18); add(B.fingertips, "select", -12);
let last = 0; for (let f = L(17); f < L(18); f++) { const k = handOut(f); if (k > 0.98 && last <= 0.98) add(f, "impactSoft_medium", -15, { seed: f % 3 }); last = k; }
add(B.begging, "pluck", -16, { seed: 1 }); add(B.more, "confirmation", -14, { seed: 1 });
for (let f = B.fridges - 8; f < L(19) - 4; f += 6) add(f, "tick", -18, { seed: (f / 6) % 4 });
add(L(19), "scratch", -12, { seed: 1 });
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
