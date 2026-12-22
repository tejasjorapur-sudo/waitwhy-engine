// Safety pin short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/safetypin/cues.ts > shorts/safetypin/audio/cues.json
import { B, L, FRAMES, SHOTS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** a soft hiss made of quick scratches */
const hiss = (a: number, b: number, db: number) => { let i = 0; for (let f = a; f < b; f += 8, i++) add(f, "scratch", db, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the pin held up
add(0, "pluck", -12, { rate: 0.6 }); add(B.twisted, "scratch", -18, { rate: 1.8 }); add(B.three0, "click", -16); add(B.paid, "impactTin_medium", -16, { rate: 1.6 }); add(B.debt, "confirmation", -16);
add(S("insert"), "select", -16);
// the draftsman at the door
add(S("door"), "switch", -16); add(B.y1849, "click", -16); add(B.draftsman, "impactWood_medium", -16); add(B.pay, "error", -14); add(B.walter2, "impactSoft_medium", -16);
// twisting the wire; smoke
add(S("twist"), "open", -18); for (let i = 0; i < 8; i++) add(B.twists + i * 7, "scratch", -22, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); hiss(B.fingers, B.smoke + 24, -22); add(B.smoke, "impactMetal_light", -16, { rate: 1.6 });
// the pin: coil, hood, snap
add(S("pin"), "select", -16); add(B.coil, "impactTin_medium", -18, { rate: 2.0 }); add(B.hood, "click", -16); add(B.safety, "impactMetal_light", -12, { rate: 1.4 }); add(B.pin5, "confirmation", -14);
// second hook: whip to the office; the sale
add(L(6) - 2, "minimize", -12); add(B.weird, "glitch", -16); add(B.sells, "impactWood_medium", -14); add(B.four7, "select", -16); add(B.pays, "click", -16); add(B.keeps, "click", -16); add(B.eighty, "confirmation", -16);
// rich!
add(S("rich"), "switch", -16); for (let i = 0; i < 4; i++) add(B.four9 + i * 8, "scratch", -20, { seed: i % 3, rate: 1.6 }); add(B.rich9, "maximize", -12);
// the vault: coins
add(S("millions"), "open", -16); for (let i = 0; i < 8; i++) add(B.pin10 + i * 7, "impactTin_medium", -22, { seed: i, rate: 2.4 + 0.1 * (i % 3) }); add(B.millions, "maximize", -12);
// the flashback: the sewing machine
add(S("machine"), "minimize", -14); add(B.missed, "error", -18); for (let i = 0; i < 10; i++) add(B.built + i * 6, "tick", -20, { seed: i % 3 }); add(B.machines, "confirmation", -16); add(B.never13, "impactSoft_medium", -16); add(B.patented13, "error", -18);
// the other man
add(S("rival"), "switch", -16); add(B.patented14, "impactWood_medium", -16); add(B.rich14, "maximize", -12);
// broke
add(S("broke"), "open", -18); add(B.never15, "pluck", -16, { rate: 0.6 }); add(B.rich15, "impactSoft_medium", -18);
// loop
add(L(16), "switch", -14); add(B.genius, "question", -18); add(B.worst, "click", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
void hiss;
