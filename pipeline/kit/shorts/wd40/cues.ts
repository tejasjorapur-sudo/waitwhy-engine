// WD-40 short · SOUND CUES from the animation code (frame numbers come from layout.ts, never typed by hand).
//   npx tsx shorts/wd40/cues.ts > shorts/wd40/audio/cues.json
import { B, L, FRAMES, SHOTS } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
/** a spray: a soft hiss made of quick scratches */
const hiss = (a: number, b: number, db: number) => { let i = 0; for (let f = a; f < b; f += 8, i++) add(f, "scratch", db, { seed: i % 3, rate: 2.2 + 0.1 * (i % 3), max: 0.25 }); };
const S = (n: string) => SHOTS.find((s) => s.name === n)!.f0;
// hook: the spray, the gear comes clean
add(0, "switch", -12); hiss(2, S("tally") - 4, -22); add(B.forty0, "confirmation", -16); add(B.garage, "maximize", -18);
// tally: chalk ticks
for (let i = 0; i < 5; i++) add(S("tally") + 4 + i * 8, "click", -18, { seed: i % 4, rate: 1.6 });
// tease: the hinge squeaks, then the spray
add(S("tease"), "scratch", -16, { rate: 0.6 }); hiss(S("tease") + 8, S("hangar") - 6, -22); add(B.wd, "select", -18);
// hangar: big metal hall, the rust
add(S("hangar"), "impactMetal_heavy", -16, { rate: 0.7 }); add(B.rockets, "maximize", -20); add(B.rusting, "error", -18);
// formula and the fails
add(S("formula"), "open", -18); add(B.pushes, "pluck", -18);
for (const f of [B.fail1, B.fail2, B.fail3]) { add(f - 2, "impactSoft_heavy", -12, { rate: 0.8 }); add(f + 2, "error", -20); }
// second hook: the whip, the glow, the name
add(L(5) - 2, "minimize", -12); add(B.weird, "glitch", -16); add(B.works, "confirmation", -12); add(B.water, "click", -18); add(B.fortieth, "maximize", -16);
// missile, sneak, home
hiss(B.sprays - 2, S("sneak") - 6, -20); add(B.atlas, "impactMetal_light", -16);
add(S("sneak"), "tick", -16); for (let i = 0; i < 4; i++) add(B.sneaking + i * 8, "impactSoft_medium", -22, { rate: 1.6 }); add(B.home, "open", -18);
add(B.doors - 6, "scratch", -16, { rate: 0.55 }); hiss(B.doors - 4, B.doors + 10, -22); hiss(B.bikes - 4, B.bikes + 12, -22); add(B.bolts, "impactMetal_light", -14); hiss(B.bolts - 4, S("store") - 4, -22);
// store, vault
add(S("store"), "open", -18); add(B.sells, "impactTin_medium", -16); add(B.planet, "maximize", -16);
add(S("vault"), "tick", -16); add(B.never, "error", -18); add(B.locked + 14, "impactMetal_heavy", -10, { rate: 0.8 }); add(B.armed, "impactWood_medium", -16);
// loop
add(L(15), "switch", -14); hiss(L(15) + 2, FRAMES, -22); add(B.stubborn, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C, null, 0).replace(/},{/g, "},\n{"));
