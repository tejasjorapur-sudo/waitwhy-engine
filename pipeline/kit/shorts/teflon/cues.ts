// Teflon short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/teflon/cues.ts > shorts/teflon/audio/cues.json
import { B, L, FRAMES, SHOTS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** a soft hiss made of quick scratches */
const hiss = (a: number, b: number, db: number) => { let i = 0; for (let f = a; f < b; f += 8, i++) add(f, "scratch", db, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the powder pours
add(0, "pluck", -12, { rate: 0.6 }); hiss(2, S("pan") - 4, -24); add(B.empty0, "select", -18);
// pan insert: the egg slides
add(S("pan"), "open", -18); add(S("pan") + 8, "scratch", -18, { rate: 1.8, max: 0.3 }); add(B.frying0, "click", -16);
// title, roy: the gas test
add(S("title"), "switch", -16); add(B.y1938, "click", -16); add(S("roy"), "tick", -16); hiss(B.tests, B.tests + 20, -24); add(B.dupont, "confirmation", -18);
// tank: nothing comes out, too heavy
add(S("tank"), "tick", -16); for (let i = 0; i < 3; i++) add(B.release + i * 6, "click", -18, { seed: i }); add(B.gas3, "error", -16); add(B.heavy, "impactMetal_heavy", -12, { rate: 0.7 });
// open: the cap pops, the powder
add(B.open + 2, "impactMetal_light", -12, { rate: 1.4 }); add(B.inside, "maximize", -14); hiss(B.inside, S("whip") - 4, -22);
// second hook and the tests
add(L(5) - 2, "minimize", -12); add(B.weird, "glitch", -16); for (const f of [B.water, B.glue, B.acid]) { add(f + 6, "pluck", -16, { rate: 1.6 }); add(f + 14, "impactSoft_medium", -20, { rate: 1.4 }); } add(B.acid + 10, "scratch", -18, { rate: 2.0 });
// plant: the seal
add(S("plant"), "impactMetal_heavy", -16, { rate: 0.6 }); add(B.seal + 4, "impactMetal_light", -12); add(B.bomb, "error", -16);
// river: the cast
add(S("river"), "open", -18); add(B.fishing, "scratch", -18, { rate: 1.2 }); add(B.tangle, "pluck", -14, { rate: 0.8 });
// home: her idea, the egg
add(S("home"), "switch", -16); add(B.idea, "confirmation", -16); add(B.does, "scratch", -20, { rate: 1.6 }); add(B.slide, "maximize", -12);
// shop
add(S("shop"), "open", -16); add(B.tefal, "select", -16); add(B.now, "impactTin_medium", -16); add(B.now + 8, "impactTin_medium", -18); add(B.earth, "maximize", -14);
// tank2 and loop
add(S("tank2"), "tick", -16); add(B.stuck, "impactMetal_light", -16); add(B.tank14, "impactMetal_light", -16);
add(L(15), "switch", -14); hiss(L(15) + 2, FRAMES, -24); add(B.genius, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
void hiss;
