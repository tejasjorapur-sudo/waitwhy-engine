// Play-Doh short · SOUND CUES from the animation code (frame numbers come from layout.ts / acting.ts, never typed by hand).
//   npx tsx shorts/playdoh/cues.ts > shorts/playdoh/audio/cues.json
import { B, L, FRAMES, CITY, STROKES } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
// home: a squelch on f0 (dough pressed on the wall), a soft scrape for each stroke, the stove crackles, the switch to the radiator
add(0, "impactSoft_medium", -9, { seed: 1, rate: 0.7 });
for (const [, , , a, b] of STROKES) { if (a >= 0) add(a, "impactSoft_medium", -16, { seed: a % 3, rate: 0.7 }); for (let f = Math.max(0, a) + 6; f < b; f += 12) add(f, "scratch", -24, { seed: f % 3, rate: 0.8 }); }
add(B.coal, "impactMining", -18, { rate: 0.8 }); add(B.smoke, "glass", -24, { seed: 1, rate: 0.6 }); add(B.soot, "impactSoft_heavy", -16, { rate: 0.6 });
add(B.company, "pluck", -18, { seed: 3 }); add(B.roll, "impactSoft_medium", -16, { seed: 2, rate: 0.8 }); add(L(2), "scroll", -20, { seed: 2 });
add(B.lift, "maximize", -18);
add(L(3), "impactMetal_light", -14); add(B.swtch, "switch", -12); add(B.washed, "glass", -18, { seed: 2, rate: 1.2 });
// store: the customers gone (a lonely tick), going under
add(B.gone, "minimize", -16); add(B.customers, "tick", -20); add(B.under, "impactWood_heavy", -12, { rate: 0.7 });
// classroom: the newspaper, the idea, the kids squishing and rolling, the city growing block by block
add(B.reads, "scroll", -14, { seed: 1 }); add(B.kids, "pluck", -16);
add(B.brings, "open", -16);
for (let f = B.squish; f < B.rollK; f += 9) add(f, "impactSoft_medium", -18, { seed: f % 4, rate: 1.1 + 0.1 * (f % 3) });
for (let f = B.rollK; f < B.build; f += 12) add(f, "scroll", -22, { seed: f % 3, rate: 0.8 });
for (let i = 0; i < 14; i++) add(CITY.start + i * ((CITY.full - CITY.start) / 14), "impactWood_light", -18 + (i > 10 ? 4 : 0), { seed: i % 4, rate: 1.0 + 0.04 * i });
add(B.city, "impactPlank_medium", -10); add(B.keep, "question", -16);
// the name: the idea, the can held up
add(B.schools, "select", -16); add(B.name, "pluck", -14, { seed: 1 }); add(B.playdoh - 6, "maximize", -14, { seed: 1 }); add(B.playdoh, "confirmation", -12);
// macro: drops, salt, stretch, germs bounced off
add(L(12), "minimize", -16); add(B.flour, "impactSoft_medium", -16, { seed: 2 });
for (let i = 0; i < 6; i++) add(B.water + i * 4, "drop", -16, { seed: i % 3, rate: 1.1 });
for (let i = 0; i < 5; i++) add(B.salt + i * 4, "impactGlass_light", -20, { seed: i % 4, rate: 1.4 });
add(B.stretchy, "scroll", -14, { seed: 2, rate: 0.6 }); for (let i = 0; i < 4; i++) add(B.spoiling + 20 + i * 5, "impactPunch_medium", -18, { seed: i % 3, rate: 1.4 });
add(B.squishy, "impactSoft_medium", -14, { rate: 1.3 }); add(B.oven, "bong", -20);
// TV: the on-air light, the dough held up; sales: cans flying (clicks), the tower rising
add(L(16), "switch", -14); add(B.colors, "pluck", -14, { seed: 2 }); add(B.air, "confirmation", -18, { seed: 1 });
for (let i = 0; i < 18; i++) add(B.sales + 4 + i * 4, "click", -18, { seed: i % 4, rate: 1.0 + 0.05 * (i % 5) });
add(B.saved, "impactBell_heavy", -16, { max: 1.4 });
for (let i = 0; i < 16; i++) add(B.billions - 4 + i * 4, "impactTin_medium", -20, { seed: i % 3, rate: 1.0 + 0.04 * i });
add(L(19), "scroll", -16, { seed: 1 });
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
