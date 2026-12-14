// Velcro short · SOUND CUES from the animation code (frame numbers come from layout.ts / acting.ts, never typed by hand).
//   npx tsx shorts/velcro/cues.ts > shorts/velcro/audio/cues.json
import { B, L, FRAMES } from "./layout";
type Cue = { f: number; sfx: string; db?: number; seed?: number; rate?: number; max?: number; pan?: number };
const C: Cue[] = [];
const add = (f: number, sfx: string, db = -10, o: Partial<Cue> = {}) => { if (f >= 0 && f < FRAMES) C.push({ f: Math.round(f), sfx, db, ...o }); };
// hook: the burr pulled out of the fur, the strap ripping open, a bark-ish pluck
add(0, "scratch", -12, { rate: 1.2 }); add(B.picked + 2, "scratch", -10, { seed: 1, rate: 1.4 }); add(B.dog0, "pluck", -18);
add(B.strap - 1, "scratch", -6, { seed: 2, rate: 0.9 }); add(B.strap + 3, "scratch", -10, { seed: 1, rate: 1.1 }); add(B.velcro - 2, "impactSoft_medium", -12, { rate: 1.2 }); add(B.invented, "confirmation", -18);
// hunt: footsteps on the path, birds (high plucks)
for (let f = L(2) + 6; f < L(3); f += 14) add(f, "footstep_grass_000" as string, -99);
for (let f = L(2) + 6, i = 0; f < L(3); f += 16, i++) add(f, "impactSoft_medium", -24, { seed: i % 3, rate: 1.6 });
add(B.mountains, "pluck", -20, { seed: 2, rate: 1.6 }); add(B.mountains + 8, "pluck", -22, { seed: 1, rate: 1.8 });
// home: the door, burrs popping onto the fur
add(L(3), "open", -14); for (let i = 0; i < 8; i++) add(B.covered - 4 + i * 4, "click", -18, { seed: i % 4, rate: 1.1 + 0.05 * i });
// microscope: pick, place, the focus knob, the zoom in
add(B.pick, "scratch", -14, { seed: 1, rate: 1.3 }); add(B.puts + 6, "impactGlass_light", -14); add(B.microscope, "tick", -16); add(B.microscope + 6, "tick", -18, { seed: 1 });
add(L(5), "maximize", -14); add(B.hooks5 + 4, "impactMetal_light", -16); for (let i = 0; i < 5; i++) add(B.grabbing + i * 3, "click", -18, { seed: i % 4, rate: 0.9 }); add(B.fur, "scroll", -16, { rate: 0.6 });
// idea
add(B.what - 2, "question", -18); add(B.cloth, "select", -18);
// Lyon: the loom, laughing, fraying cotton
add(L(7), "toggle", -18); add(B.weavers, "switch", -18); add(B.laugh, "error", -20);
add(B.helps, "pluck", -16); for (let i = 0; i < 5; i++) add(B.wear + i * 5, "scratch", -22, { seed: i % 3, rate: 1.6 }); add(B.fast, "minimize", -16);
// nylon: the lamp buzz, the rip test, the box lifted
add(B.nylon, "switch", -14); add(B.infrared, "glitch", -24, { rate: 0.6 }); add(B.finally - 2, "scratch", -12, { rate: 0.8 }); add(B.hold, "impactMetal_medium", -14); add(B.hold + 4, "confirmation", -18);
// ten years: calendar pages
for (let f = L(10) + 6; f < B.years + 12; f += 4) add(f, "scroll", -22, { seed: f % 3, rate: 1.4 });
add(B.names, "select", -16); add(B.velours, "pluck", -16, { seed: 1 }); add(B.crochet, "pluck", -16, { seed: 2, rate: 1.2 });
// fashion: the snub, the toss
add(B.ignores, "error", -18); add(B.ugly + 4, "minimize", -16); add(B.ugly + 20, "impactSoft_medium", -18, { rate: 1.3 });
// Apollo: the cabin beeps, the patch sticks
add(L(13), "confirmation", -18); add(B.moon, "bong", -20); for (let i = 0; i < 3; i++) add(B.apollo + i * 10, "tick", -22, { seed: i, rate: 1.5 });
add(B.holding + 2, "scratch", -10, { seed: 2, rate: 1.3 }); add(B.gravity, "impactSoft_medium", -16, { rate: 1.4 });
// wash: splashes
for (let i = 0; i < 6; i++) add(L(14) + 4 + i * 7, "drop", -16, { seed: i % 3, rate: 0.9 + 0.05 * i });
// loop: the burr again
add(L(15), "scratch", -14, { rate: 1.2 }); add(B.genius, "pluck", -18); add(B.hated, "question", -18);
C.sort((a, b) => a.f - b.f);
console.log(JSON.stringify(C.filter((c) => (c.db ?? 0) > -90), null, 0).replace(/},{/g, "},\n{"));
