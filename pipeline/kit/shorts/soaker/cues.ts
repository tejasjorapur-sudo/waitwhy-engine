// Super Soaker short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/soaker/cues.ts > shorts/soaker/audio/cues.json
import { B, L, FRAMES, SHOTS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** water: a stream of soft splats while a jet runs */
const spray = (a: number, b: number, db: number, step = 10) => { let i = 0; for (let f = a; f < b; f += step, i++) add(f, "impactSoft_medium", db, { seed: i % 3, rate: 1.7 + 0.1 * (i % 3), max: 0.2 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the jet is already on, the mirror takes it
add(0, "impactSoft_heavy", -10, { rate: 1.4 }); spray(4, S("react") + 40, -22); add(B.blasted, "impactGlass_light", -16); add(S("react"), "scratch", -20, { rate: 1.6 });
// tease: the yard
add(S("tease"), "switch", -16); spray(S("tease") + 8, S("build"), -22, 12); add(B.soaker1, "confirmation", -20);
// build: wrench clicks, the dial
for (let i = 0; i < 6; i++) add(B.building + i * 12, "click", -20, { seed: i % 4, rate: 1.0 + 0.05 * i }); add(B.freon, "impactMetal_light", -16);
// valve insert, the blast
add(S("valve") + 2, "switch", -12); add(B.blast, "impactSoft_heavy", -10, { rate: 1.2 }); spray(B.blast + 4, B.that4 - 6, -22); add(B.squirt, "question", -18);
// second hook: whip into the space lab
add(L(5) - 2, "minimize", -12); add(B.weird, "glitch", -16); add(B.rocket, "maximize", -18); add(B.jupiter, "confirmation", -18);
// garage: building, pumping, the test shot hits the can
add(S("garage"), "open", -18); for (let i = 0; i < 5; i++) add(B.plexiglas + i * 6, "click", -18, { seed: i % 4, rate: 0.9 }); add(B.bottle + 4, "impactSoft_medium", -12, { rate: 1.3 }); add(B.bottle + 18, "impactTin_medium", -12);
// office: the pass, the calendar flips, the yes, the new name
add(B.pass, "error", -18); for (let i = 0; i < 6; i++) add(B.years + i * 4, "click", -20, { seed: i % 4, rate: 1.4 }); add(B.yes, "confirmation", -14); add(B.launches, "impactWood_light", -16); add(B.super10, "maximize", -14);
// dribble, then the big blast in the yard
add(B.dribble, "scratch", -18, { rate: 0.7 }); add(B.blasts, "impactSoft_heavy", -10, { rate: 1.2 }); spray(B.blasts + 4, L(14) - 6, -22, 9); add(B.dad, "impactSoft_medium", -14); add(B.billion, "select", -14);
// nozzle, loop
add(L(14), "tick", -16); add(B.nozzle14, "pluck", -18); add(L(15), "impactSoft_heavy", -14, { rate: 1.4 }); spray(L(15) + 4, FRAMES, -22); add(B.lucky, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
