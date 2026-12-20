// Kleenex short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/kleenex/cues.ts > shorts/kleenex/audio/cues.json
import { B, L, FRAMES, SHOTS, POPS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** a soft hiss made of quick scratches */
const hiss = (a: number, b: number, db: number) => { let i = 0; for (let f = a; f < b; f += 8, i++) add(f, "scratch", db, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the wipe, the gas mask
add(0, "pluck", -12, { rate: 0.6 }); hiss(4, 70, -26); add(B.gas0, "impactMetal_light", -16, { rate: 0.8 }); add(B.well, "question", -20);
// insert, title (the mill)
add(S("insert"), "select", -16); add(S("title"), "switch", -16); add(B.invented, "confirmation", -18);
// mill: war, cotton short, the paper rolls
add(S("mill"), "impactMetal_heavy", -18, { rate: 0.6 }); add(B.short2, "error", -18); add(B.kimberly, "click", -16); hiss(B.crepe, B.crepe + 40, -24); add(B.cellucotton, "maximize", -16);
// aid: bandages and masks
add(S("aid"), "open", -18); add(B.bandages, "scratch", -18, { rate: 1.4 }); add(B.masks3, "impactSoft_medium", -16);
// stock: the stacks grow
add(S("stock"), "impactWood_medium", -16); for (let i = 0; i < 4; i++) add(B.warehouses + i * 6, "impactSoft_medium", -20, { seed: i, rate: 0.9 + 0.1 * i }); add(B.stuffed, "impactSoft_heavy", -14);
// second hook, 1924, cold cream
add(L(5) - 2, "minimize", -12); add(B.weird, "glitch", -16); add(B.kleenex6, "confirmation", -16); hiss(B.wiping, B.wiping + 30, -24);
// letters
add(S("letters"), "switch", -16); for (let i = 0; i < 5; i++) add(B.customers + i * 8, "click", -20, { seed: i % 3, rate: 1.4 }); add(B.blowing - 4, "impactSoft_heavy", -12); add(B.noses, "error", -16);
// street: the sneeze, the throw, the slogan
add(S("street"), "open", -18); add(B.handkerchief - 6, "impactSoft_medium", -10, { rate: 1.6 }); add(B.throw + 12, "impactTin_medium", -14); add(B.slogan, "select", -16); add(B.pocket, "confirmation", -16);
// crowd: everyone sneezes
add(S("crowd"), "switch", -16); add(B.sneezes - 4, "impactSoft_heavy", -10, { rate: 1.4 }); add(B.sneezes, "impactSoft_medium", -12, { rate: 1.8 }); hiss(B.sneezes + 4, B.sneezes + 40, -22);
// the pop-up box
add(S("box"), "tick", -16); for (const p of POPS) add(p + 2, "pluck", -14, { rate: 1.9 }); add(B.kleenex13, "maximize", -16);
// loop
add(L(14), "switch", -14); add(B.makeup14, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
void hiss;
