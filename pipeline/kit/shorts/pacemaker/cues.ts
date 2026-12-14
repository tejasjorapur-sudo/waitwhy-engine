// Pacemaker short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/pacemaker/cues.ts > shorts/pacemaker/audio/cues.json
import { B, L, FRAMES } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
const beats = (a: number, b: number, db: number) => { for (let f = Math.ceil(a / 30) * 30; f < b; f += 30) add(f, "bong", db, { rate: 1.6, max: 0.25 }); };
// hook and loop: the crowd's hearts tick in time (a soft blip every second)
beats(0, L(2), -22); add(0, "tick", -14); add(B.wrong0, "error", -20); add(B.millions, "maximize", -18); add(B.pacemaker, "confirmation", -18);
// shop: the build, the bin, the switch, the blips on the words
for (let f = L(2) + 8; f < L(3); f += 14) add(f, "click", -22, { seed: f % 4, rate: 1.2 });
add(B.reaches, "scratch", -18, { rate: 1.4 }); add(B.bin, "impactGlass_light", -18, { rate: 1.6 }); add(B.wrong3, "error", -16);
add(B.switches, "switch", -10); add(B.pulse, "question", -16);
for (const f of [B.pulse, B.blip1, B.blip2, B.blip2 + (B.blip2 - B.blip1), B.blip2 + 2 * (B.blip2 - B.blip1)]) add(f, "bong", -10, { rate: 1.5, max: 0.3 });
add(B.heart6, "impactSoft_heavy", -14, { rate: 0.7 }); add(B.wait, "select", -18); beats(L(7), L(8), -22);
// ward: the big machine hums and blinks, the plug pops, alarm
beats(L(8), B.plug, -20); add(L(8), "switch", -18); add(B.plug, "impactPlate_medium", -10); add(B.plug + 3, "minimize", -14); add(B.trouble, "glitch", -14);
// barn: the jar, the door; fifty units clicking onto the table
add(L(10), "open", -14); add(B.thousand, "impactGlass_light", -16); add(B.barn, "impactWood_medium", -14);
for (let i = 0; i < 16; i++) add(B.fifty + i * 5, "click", -18, { seed: i % 4, rate: 1.0 + 0.03 * i });
add(B.sealed, "impactMetal_light", -16);
// surgery: the unit goes in, it starts to beat, ten lights
add(L(12), "switch", -18); add(B.goes, "pluck", -18); add(B.chest12 + 2, "impactSoft_medium", -14); beats(B.chest12 + 4, L(14), -20);
for (let i = 0; i < 9; i++) add(B.ten - 4 + i * 3, "pluck", -18, { seed: i % 3, rate: 1.0 + 0.05 * i });
// trash aside, loop
add(L(14), "tick", -16); add(B.thrown, "impactTin_medium", -14); add(B.away, "question", -18);
beats(L(15), FRAMES, -22); add(B.fumble, "scratch", -18); add(B.genius, "confirmation", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
