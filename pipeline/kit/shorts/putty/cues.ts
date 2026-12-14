// Silly Putty short · SOUND CUES from the animation code (frame numbers come from layout.ts / acting.ts, never typed by hand).
//   npx tsx shorts/putty/cues.ts > shorts/putty/audio/cues.json
import { B, L, FRAMES, AVAL0, SHOTS } from "./layout";
import { TOSS_T, TOSS_H } from "./acting";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
const shotF = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// eggs raining (hook continues the end avalanche): plastic clicks every few frames while the clock runs
const rain = (a: number, b: number, lvl: number) => { for (let f = a; f < b; f += 5) add(f, "impactPlate_light", lvl - (f % 3) * 2, { seed: f % 4, rate: 1.3 + 0.05 * (f % 5) }); };
rain(0, Math.min(L(2), 90), -20);
add(B.quarter, "pluck", -16); add(B.chickens, "question", -18); add(B.silly - 6, "open", -14); add(B.invented, "confirmation", -18);
// lab: pour, mix, the goo, the bounce (one thud per landing), the stretch, the hammer and the shatter
add(L(2), "switch", -14); add(B.mixes, "drop", -14, { seed: 1 }); add(B.boric, "glass", -20, { seed: 2 });
for (let i = 0; i < 4; i++) add(B.mixes + 8 + i * 6, "drop", -20, { seed: i % 3, rate: 1.1 });
add(B.wants, "tick", -20); add(B.gets, "impactSoft_medium", -14, { rate: 0.7 }); add(B.goo, "impactSoft_heavy", -16, { rate: 0.6 });
for (let k = 0; k < 4; k++) add(B.bounces - 4 + k * 26, "impactSoft_medium", -10 - k * 3, { seed: k, rate: 1.3 });
add(B.pull, "scroll", -14, { rate: 0.6 }); add(B.stretches, "scroll", -18, { seed: 1, rate: 0.5 });
add(B.hit - 6, "maximize", -18); add(B.hit, "impactGlass_heavy", -8); add(B.shatters, "impactGlass_medium", -14, { seed: 1 });
for (let i = 0; i < 5; i++) add(B.hit + 4 + i * 3, "impactGlass_light", -20, { seed: i % 4, rate: 1.2 });
// assistant asks, party toss (whoosh on throw, squish on catch)
add(B.what, "question", -16);
for (let f = L(7) + TOSS_H; f < L(8); f += TOSS_T) { add(f, "minimize", -22, { seed: f % 2 }); add(f + TOSS_T - TOSS_H, "impactSoft_medium", -18, { seed: f % 3, rate: 1.2 }); }
// broke: cash, packing eggs into the tray, a dollar
add(B.debt, "error", -20); add(B.borrows, "scroll", -18, { seed: 2 }); add(B.hundred, "pluck", -18);
for (let f = B.packs; f < B.sells; f += 9) add(f, "click", -18, { seed: f % 4, rate: 1.0 + 0.05 * (f % 3) });
add(B.dollar, "confirmation", -16);
// macro: chains hook, let go (rattle), the fist holds (heavy)
add(L(10), "minimize", -16); add(B.hooked, "impactMetal_light", -16);
for (let i = 0; i < 5; i++) add(B.letgo + i * 4, "impactMetal_light", -20, { seed: i % 3, rate: 1.2 + 0.05 * i });
add(B.hitM, "impactPunch_heavy", -10); add(B.hold, "impactMetal_heavy", -16);
// magazine, the paragraph circled, then the orders avalanche (end clock flows into the hook)
add(B.magazine, "impactPlank_medium", -14); add(B.paragraph, "select", -14);
add(B.orders, "impactBell_heavy", -14, { max: 1.4 }); rain(L(12) + 4, L(13), -18);
add(B.panicked, "error", -20); add(B.bought, "click", -14); add(B.eggs13, "impactPlate_medium", -16);
rain(L(14), FRAMES, -20); add(B.accident, "question", -18);
void shotF; void AVAL0;
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
