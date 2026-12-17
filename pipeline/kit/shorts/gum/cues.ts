// Bubble gum short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/gum/cues.ts > shorts/gum/audio/cues.json
import { B, L, FRAMES, SHOTS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** a soft hiss made of quick scratches */
const hiss = (a: number, b: number, db: number) => { let i = 0; for (let f = a; f < b; f += 8, i++) add(f, "scratch", db, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the bubble stretches, the bottle
add(0, "pluck", -12, { rate: 0.7 }); add(B.pink0, "select", -18); add(B.dye, "click", -18);
// shelf insert: glass clinks, the one full bottle
add(S("shelf"), "tick", -16); add(B.shelf + 2, "impactTin_medium", -18, { rate: 1.6 });
// now: kids' bubbles
add(S("now"), "open", -18); add(B.gum0 + 10, "pluck", -16, { rate: 1.3 }); add(B.gum0 + 16, "pluck", -18, { rate: 1.5 });
// office: the ledger, the calendar
add(S("office"), "switch", -16); add(B.y1928, "click", -16); add(B.accountant, "confirmation", -18); for (let i = 0; i < 3; i++) add(B.phila + i * 6, "tick", -22, { seed: i });
// the flashback: goo
add(S("plant"), "minimize", -16); add(B.tried, "scratch", -18, { rate: 0.7 }); add(B.stuck, "impactSoft_heavy", -12, { rate: 0.6 }); add(B.everything, "error", -16);
// second hook: the whip
add(L(4) - 2, "minimize", -12); add(B.weird, "glitch", -16); add(B.chemist, "error", -18); add(B.books, "impactWood_medium", -16);
// mix: batches flop
add(S("mix"), "open", -18); for (const f of [B.mixes, B.batch1, B.batch2]) add(f, "impactSoft_medium", -14, { rate: 0.8 });
// the bubble (the music drops just before it)
add(B.stretches, "scratch", -16, { rate: 0.5 }); add(B.bubble, "maximize", -10); add(B.head, "pluck", -14, { rate: 0.6 });
// dye: the pour
add(B.food, "click", -18); add(B.pink8 - 4, "scratch", -20, { rate: 1.4 }); add(B.pink9, "confirmation", -12);
// store: the box, pennies, sold out
add(S("store"), "open", -18); add(B.takes, "impactWood_medium", -18); add(B.penny, "impactTin_medium", -14, { rate: 1.8 }); add(B.penny + 6, "impactTin_medium", -16, { rate: 2.0 });
for (let i = 0; i < 5; i++) add(B.sell + i * 5, "tick", -18, { seed: i % 4 }); add(B.day, "confirmation", -14);
// sales: sacks thud, the crank
for (let i = 0; i < 8; i++) add(B.first + i * 9, "impactSoft_heavy", -18, { rate: 1.1 + 0.05 * i }); add(B.million, "maximize", -14);
// royalty: nothing for Walter
add(S("royalty"), "switch", -18); add(B.never, "error", -16); add(B.cent, "click", -16);
// loop
add(L(13), "switch", -14); add(B.genius, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
void hiss;
