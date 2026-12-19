// Saccharin short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/saccharin/cues.ts > shorts/saccharin/audio/cues.json
import { B, L, FRAMES, SHOTS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** a soft hiss made of quick scratches */
const hiss = (a: number, b: number, db: number) => { let i = 0; for (let f = a; f < b; f += 8, i++) add(f, "scratch", db, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the bite, the sparkle
add(0, "pluck", -12, { rate: 0.6 }); add(B.candy, "confirmation", -18); add(B.hands, "maximize", -14);
// hands insert, title
add(S("hands"), "select", -16); add(S("title"), "switch", -16); add(B.y1879, "click", -16);
// work: the tar bubbles
add(S("work"), "tick", -16); add(B.studies, "pluck", -20, { rate: 0.7 }); add(B.hopkins, "click", -18); for (let i = 0; i < 4; i++) add(B.black + i * 14, "pluck", -20, { rate: 0.5 + 0.05 * i, seed: i }); add(B.smelly, "error", -18);
// dinner: sweet bread, the thumb
add(S("dinner"), "open", -18); add(B.sweet4, "maximize", -14); add(B.thumb, "select", -14);
// second hook and the tasting
add(L(5) - 2, "minimize", -12); add(B.weird, "glitch", -16); for (let i = 0; i < 6; i++) add(B.tastes + i * 18 + 6, "click", -16, { seed: i % 3, rate: 1.2 + 0.05 * i });
// the payoff: hundreds of times sweeter
add(B.hundreds, "impactSoft_heavy", -12); add(B.sweeter, "maximize", -12);
// bath: the pinch
add(S("bath"), "open", -18); add(B.pinch + 4, "pluck", -14, { rate: 1.8 }); add(B.bathtub, "confirmation", -14);
// patent, Remsen
add(S("patent"), "switch", -16); add(B.patents, "impactWood_medium", -14); add(B.furious, "impactSoft_medium", -14); add(B.scoundrel, "error", -16);
// factory: coins
add(S("rich"), "impactMetal_heavy", -18, { rate: 0.7 }); for (let i = 0; i < 4; i++) add(B.rich + i * 4, "impactTin_medium", -18, { seed: i, rate: 1.6 });
// shop
add(S("war"), "open", -16); add(B.saccharin13, "select", -16); add(B.everywhere, "impactTin_medium", -16); add(B.everywhere + 8, "impactTin_medium", -18);
// oval: the tablet drops in
add(S("pres"), "switch", -16); add(B.uses + 4, "pluck", -14, { rate: 2.0 });
// loop
add(L(15), "switch", -14); add(B.genius, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
void hiss;
