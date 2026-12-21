// Popsicle short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/popsicle/cues.ts > shorts/popsicle/audio/cues.json
import { B, L, FRAMES, SHOTS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** a soft hiss made of quick scratches */
const hiss = (a: number, b: number, db: number) => { let i = 0; for (let f = a; f < b; f += 8, i++) add(f, "scratch", db, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the frozen soda, the stick
add(0, "pluck", -12, { rate: 0.6 }); add(B.froze, "impactTin_medium", -16, { rate: 1.6 }); add(B.stick0, "click", -16); add(B.inside, "confirmation", -18);
// insert, title, stirring
add(S("insert"), "select", -16); add(S("title"), "switch", -16); add(B.y1905, "click", -16); add(S("stir"), "tick", -18); for (let i = 0; i < 5; i++) add(B.stirring + i * 9, "impactTin_medium", -24, { seed: i, rate: 2.2 });
// porch: he forgets the cup; the freeze
add(S("porch"), "open", -18); add(B.cup + 4, "impactTin_medium", -16, { rate: 1.4 }); add(B.night4, "minimize", -16); hiss(B.freezing, B.freezing + 36, -22); add(B.cold, "impactMetal_light", -16, { rate: 1.8 });
// second hook: the calendar flips
add(L(5) - 2, "minimize", -12); add(B.weird, "glitch", -16); for (let i = 0; i < 8; i++) add(B.seventeen + i * 4, "scratch", -22, { seed: i % 3, rate: 2.0 }); add(B.sell6, "confirmation", -16);
// the ball
add(S("ball"), "switch", -16); add(B.ball, "select", -16); add(B.sensation, "maximize", -12);
// the beach
add(S("beach"), "open", -18); add(B.sea, "pluck", -18, { rate: 0.8 }); add(B.crowds, "impactSoft_medium", -16);
// the patent
add(S("patent"), "switch", -16); add(B.patents, "impactWood_medium", -14); add(B.epsicle, "confirmation", -16);
// the kids
add(S("kids"), "open", -18); add(B.call, "error", -18); add(B.pops, "maximize", -12); add(B.popsicle12, "confirmation", -14);
// the sale
add(S("sells"), "switch", -16); add(B.sells, "impactSoft_medium", -14); add(B.rights, "select", -16);
// the moon ladder
add(S("moon"), "minimize", -14); for (let i = 0; i < 8; i++) add(B.today + i * 10, "click", -20, { seed: i % 3, rate: 1.0 + 0.08 * i }); add(B.moon, "maximize", -12);
// loop
add(L(15), "switch", -14); add(B.genius, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
void hiss;
