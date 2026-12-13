// Microwave short · CHECKS WITHOUT RENDERING: the camera path and every contact, measured on all frames in a few seconds.
//   npx tsx shorts/microwave/checks.ts      Exit 0 = all PASS, 1 = something FAILS.
import * as THREE from "three";
import * as fs from "node:fs";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, type P3 } from "../../checkers/contacts";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { postCam, FRAMES, HEIGHT, CUTS, SHOTS, PLACE_AT, D_SCALE, BENCH, OVEN, COUNTER, barMelt, type Place } from "./layout";
import { WORDS } from "./words";
import { ACTORS, HAND_R, inventorPose, assistantPose, chefPose, kidPose, parentPose, INV_HAND_ON_OVEN } from "./acting";

const span = (name: string) => { const i = SHOTS.findIndex((s) => s.name === name); return { from: SHOTS[i].f0, to: (SHOTS[i + 1]?.f0 ?? FRAMES) - 1 }; };
const m = (v: THREE.Vector3): P3 => [v.x * D_SCALE, v.y * D_SCALE, v.z * D_SCALE];
const joints = (pose: Pose3, F: number, place: Place) => { const c = postCam(F).pos, o = PLACE_AT[place];
  const cd = new THREE.Vector3((c[0] - o[0]) / D_SCALE, c[1] / D_SCALE, (c[2] - o[1]) / D_SCALE);
  return solvePose(pose, cd.sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize()); };
const ANKLE = 0.034 * D_SCALE;
const body = (p: Pose3, w = 1) => ({ x: p.hips[0] * D_SCALE, z: p.hips[2] * D_SCALE, y0: p.hips[1] * D_SCALE, y1: (p.hips[1] + 2.2) * D_SCALE, r: 0.365 * w * D_SCALE });
const boxAir = (b: ReturnType<typeof body>, c: [number, number], w: number, d: number) => { const dx = Math.max(0, Math.abs(b.x - c[0]) - w / 2), dz = Math.max(0, Math.abs(b.z - c[1]) - d / 2); return Math.hypot(dx, dz) - b.r; };

const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: postCam, cuts: CUTS, limits: { maxCuts: 12 } });
const feet = ACTORS.flatMap((a) => a.shots.map((sn) => { const sp = span(sn);
  return [{ ...sp, name: `${a.id} right foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footR.p)), ground: ANKLE },
          { ...sp, name: `${a.id} left foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footL.p)), ground: ANKLE }];
}).flat()).filter((f) => !f.name.includes("inventor_macro"));   // he dances on the spot in the macro world: hops are intended
const handOnBench = (name: string) => ({ ...span(name), name: `inventor's left hand on the bench top (${name})`, point: (F: number) => m(joints(inventorPose(F), F, "lab").handL), radius: HAND_R, surface: (p: P3) => p[1] - BENCH.top });
const con = checkContacts({ frames: FRAMES,
  touches: [
    { ...span("pocket"), ...handOnBench("pocket") },
    { ...span("popcorn"), ...handOnBench("popcorn") },
    { ...span("loop"), ...handOnBench("loop") },
    { ...span("diner"), name: "inventor's left hand on the oven's side", point: (F) => m(joints(inventorPose(F), F, "diner").handL), radius: HAND_R, surface: (p) => p[0] - (OVEN.at[0] + OVEN.w / 2) },
  ],
  feet,
  clear: [
    { name: "inventor ↔ bench", ...span("hook"), air: (F) => boxAir(body(inventorPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "inventor ↔ bench (egg)", ...span("egg"), air: (F) => boxAir(body(inventorPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "assistant ↔ bench", ...span("popcorn"), air: (F) => boxAir(body(assistantPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "chef ↔ oven", ...span("diner"), air: (F) => boxAir(body(chefPose(F)), OVEN.at, OVEN.w, OVEN.d) },
    { name: "kid ↔ counter", ...span("shrink"), air: (F) => boxAir(body(kidPose(F), 0.8), COUNTER.at, COUNTER.w, COUNTER.d) },
    { name: "parent ↔ counter", ...span("shrink"), air: (F) => boxAir(body(parentPose(F)), COUNTER.at, COUNTER.w, COUNTER.d) },
    { name: "kid ↔ parent", ...span("hum"), air: (F) => capsuleAir(body(kidPose(F), 0.8), body(parentPose(F))), minAir: 0.1 },
  ] });
void INV_HAND_ON_OVEN;
const text = fs.readFileSync("shorts/microwave/voice_en.txt", "utf8"), lines = text.split("\n").filter((l) => l.trim()), nW = text.split(/\s+/).filter(Boolean).length;
const quotes = lines.filter((l) => l.startsWith('"')), lastWord = WORDS[WORDS.length - 1], tail = (FRAMES - lastWord.f1) / 30;
const sc: [string, boolean][] = [
  [`SCRIPT words ${nW} (205-235)`, nW >= 205 && nW <= 235],
  [`SCRIPT hook "${lines[0].split(" ").slice(0, 2).join(" ")}" (He + past-tense verb)`, /^He \w+ed\b/.test(lines[0])],
  [`SCRIPT character lines ${quotes.length} (0-4), longest ${Math.max(...quotes.map((q) => q.split(/\s+/).length))} words (≤ 10)`, quotes.length <= 4 && quotes.every((q) => q.split(/\s+/).length <= 10)],
  [`SCRIPT duration ${(FRAMES / 30).toFixed(2)} s (55-70, the daily brief), dead cut ${tail.toFixed(2)} s after the last word (0.10-0.45)`, FRAMES / 30 >= 55 && FRAMES / 30 <= 70 && tail >= 0.1 && tail <= 0.45],
  ...(() => { const a = postCam(FRAMES - 1), b = postCam(0), d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dm = Math.abs(barMelt(FRAMES - 1) - barMelt(0));
    return [[`LOOP last frame → f0: camera moves ${(d * 100).toFixed(1)} cm (≤ 3), bar melt jumps ${dm.toFixed(3)} (≤ 0.05)`, d <= 0.03 && dm <= 0.05] as [string, boolean]]; })(),
];
const scPass = sc.every((x) => x[1]);
console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "SCRIPT AND LOOP", ...sc.map(([l, p]) => `${l} → ${p ? "PASS" : "FAIL"}`), "", `RESULT: ${cam.pass && con.pass && scPass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass && scPass ? 0 : 1);
