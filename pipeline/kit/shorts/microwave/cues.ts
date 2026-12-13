// Microwave short · SOUND CUES from the animation code (frame numbers come from layout.ts / acting.ts, never typed by hand).
//   npx tsx shorts/microwave/cues.ts > shorts/microwave/audio/cues.json
import { B, L, FRAMES, POP, EGG_BOOM } from "./layout";
import { AS_PLAN, AS_WALK_END, TOSS } from "./acting";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
// hook: a squelch on f0 (the bar drips), the magnetron hum ticks under the reveal
add(0, "impactSoft_medium", -9, { seed: 1, rate: 0.8 }); add(B.melted, "drop", -14, { seed: 1, rate: 0.7 }); add(B.machine, "impactMetal_light", -16);
add(B.reveal + 2, "maximize", -16); add(B.radar, "glitch", -20, { seed: 1 }); add(B.magnetron, "switch", -14);
for (let f = 10; f < L(2); f += 45) add(f, "drop", -24, { seed: (f / 45) % 3, rate: 0.6 });
// pocket: the hand in, the soup
add(B.reaches, "scroll", -16, { seed: 1 }); add(B.soup, "impactSoft_heavy", -10, { rate: 0.75 }); add(B.soup + 8, "drop", -14, { seed: 2, rate: 0.6 }); add(B.pants, "question", -16);
// popcorn: her steps, the toss, the pops (one per burst kernel, fast), the snow
for (let i = 0; i < AS_PLAN.steps; i++) add(AS_PLAN.f0 + i * 10.6 + 6, "footstep_concrete", -20, { seed: i });
add(AS_WALK_END, "impactSoft_medium", -18); add(TOSS.f0, "scroll", -16, { seed: 2 }); add(TOSS.f1, "impactSoft_medium", -12, { seed: 1 });
add(B.holds, "switch", -16, { seed: 1 });
for (let i = 0; i < 26; i++) add(POP.start + i * ((POP.snow - POP.start) / 26) + (i % 3), "pluck", -16 - (i % 4), { seed: i % 4, rate: 1.4 + 0.2 * (i % 3) });
for (let i = 0; i < 10; i++) add(POP.snow + i * 5, "tick", -20, { seed: i % 4, rate: 1.2 });
// egg: wobble ticks, the burst, the splats
for (let f = B.shakes; f < EGG_BOOM - 2; f += 7) add(f, "impactPlate_light", -22, { seed: (f / 7) % 3, rate: 1.3 });
add(EGG_BOOM, "impactPunch_heavy", -6); add(EGG_BOOM + 2, "impactSoft_heavy", -10, { seed: 2 }); for (let i = 0; i < 4; i++) add(EGG_BOOM + 5 + i * 3, "drop", -16, { seed: i % 3 });
// macro: the wave, flips (faster on "billions"), heat, the dance
add(L(9), "maximize", -14, { seed: 1 }); add(B.invisible, "glass", -18, { seed: 1 }); add(B.water, "drop", -14, { seed: 1, rate: 1.2 });
for (let f = B.flip; f < L(13); f += f > B.billions ? 7 : 14) add(f, "click", -20, { seed: (f % 4) });
add(B.heat, "impactBell_heavy", -18, { max: 1.4 });
for (let f = L(13) + 4; f < L(14) - 4; f += 13) add(f, "impactWood_light", -18, { seed: f % 3 });
// diner: the patent stamp, the oven switched on, the giant reveal, the scale, the price, the chef
add(B.patent, "impactPlank_medium", -12); add(B.first, "confirmation", -14); add(B.tall, "impactMetal_heavy", -12, { rate: 0.7 });
add(B.weighs + 4, "impactMetal_medium", -12); add(B.weighs + 8, "bong", -16); add(B.costs, "select", -12); add(B.where, "question", -16, { seed: 1 });
// kitchen: the giant does not fit, then shrinks with a pop; the modern beep
add(L(17) + 2, "impactMetal_heavy", -14, { seed: 1, rate: 0.8 }); add(B.restaurants, "tick", -20); add(B.shrinks, "minimize", -10); add(B.shrinks + 10, "impactSoft_medium", -12, { rate: 1.5 });
add(B.counter, "pluck", -14); add(B.hums, "toggle", -14); for (let i = 0; i < 3; i++) add(B.hums + 18 + i * 8, "confirmation", -22, { seed: 2, rate: 1.4 });
add(L(19), "scroll", -16, { seed: 1 });
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
