// Christmas lights short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/xmaslights/cues.ts > shorts/xmaslights/audio/cues.json
import { B, L, FRAMES } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
const twinkle = (a: number, b: number, db: number, step = 24) => { let i = 0; for (let f = a; f < b; f += step, i++) add(f, "pluck", db, { seed: i % 3, rate: 1.6 + 0.1 * (i % 4), max: 0.3 }); };
// hook: the tree is already lit and turning, a soft twinkle
add(0, "switch", -14); twinkle(6, L(2), -24); add(B.eighty0, "confirmation", -20); add(B.invented, "maximize", -18);
// candles: flames, then the branch catches
add(L(2), "tick", -16); add(B.flames, "scratch", -20, { rate: 0.8 }); add(B.fire - 4, "impactSoft_heavy", -12, { rate: 0.7 }); add(B.fire, "error", -18);
// lab: the bright idea
add(L(4), "open", -18); add(B.bright, "switch", -10); add(B.idea, "question", -18);
// wiring: a click per few bulbs, one bong per colour
for (let i = 0; i < 16; i++) add(B.wires + i * 7, "click", -20, { seed: i % 4, rate: 1.1 + 0.02 * i });
for (const f of [B.red, B.white, B.blue]) add(f, "bong", -14, { rate: 1.5, max: 0.3 }); add(B.walnut, "impactGlass_light", -16);
// the spin
add(B.puts, "impactWood_medium", -16); add(B.spinning, "maximize", -14); twinkle(B.spinning + 6, L(7), -22, 16);
// reporter
add(L(7), "open", -16); add(B.visits, "select", -18); add(B.prettier, "confirmation", -18);
// the dark street: everyone else in the dark
add(L(9), "minimize", -14); add(B.electricity, "error", -18); add(B.rich, "impactMetal_light", -16);
// White House
add(L(11), "tick", -16); add(B.electric, "switch", -10); twinkle(B.electric + 4, L(12), -22, 18);
// store
add(L(12), "open", -18); add(B.box12, "impactWood_light", -14); add(B.stores, "select", -18); add(B.rent, "confirmation", -18);
// houses light up roof by roof
add(L(13), "switch", -14); for (let i = 0; i < 6; i++) add(B.cover + i * 5, "pluck", -18, { seed: i % 3, rate: 1.2 + 0.08 * i });
// bucket aside
add(L(14), "tick", -16); add(B.bucket, "impactTin_medium", -12);
// loop
add(L(15), "switch", -16); twinkle(L(15) + 6, FRAMES, -24); add(B.genius, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
