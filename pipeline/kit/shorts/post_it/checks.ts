// Post-it short · CHECKS WITHOUT RENDERING: the camera path and every contact, measured on all frames in a few seconds.
//   npx esbuild shorts/post_it/checks.ts --bundle --platform=node --outfile=out/checks.cjs --log-level=error && node out/checks.cjs
// Exit 0 = all PASS, 1 = something FAILS. It only reports: fix the numbers in layout.ts / acting.ts and run it again.
import * as THREE from "three";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, sphere, capsuleAir, type P3 } from "../../checkers/contacts";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { postCam, FRAMES, HEIGHT, CUTS, SHOTS, PLACE_AT, D_SCALE, BENCH, LECTERN, BOOTH, RISER, CHOIR as CHOIR_AT, B, stripEnd, stripTheta, type Place } from "./layout";
import { WORDS } from "./words";
import { ACTORS, HAND_R, chemistPose, coworkerPose, CHEM_HAND_ON_BENCH } from "./acting";

const span = (name: string) => { const i = SHOTS.findIndex((s) => s.name === name); return { from: SHOTS[i].f0, to: (SHOTS[i + 1]?.f0 ?? FRAMES) - 1 }; };
const m = (v: THREE.Vector3): P3 => [v.x * D_SCALE, v.y * D_SCALE, v.z * D_SCALE];
/** solved joints at frame F with the renderer's view direction (camera in the place's local D space) */
const joints = (pose: Pose3, F: number, place: Place) => { const c = postCam(F).pos, o = PLACE_AT[place];
  const cd = new THREE.Vector3((c[0] - o[0]) / D_SCALE, c[1] / D_SCALE, (c[2] - o[1]) / D_SCALE);
  return solvePose(pose, cd.sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize()); };
const ANKLE = 0.034 * D_SCALE;
/** a character's body seen from above: upright capsule from the shirt hem to the top of the head (m) */
const body = (p: Pose3, w = 1) => ({ x: p.hips[0] * D_SCALE, z: p.hips[2] * D_SCALE, y0: p.hips[1] * D_SCALE, y1: (p.hips[1] + 2.2) * D_SCALE, r: 0.365 * w * D_SCALE });
/** air (m) between a body capsule and an axis-aligned box seen from above (furniture) */
const boxAir = (b: ReturnType<typeof body>, c: [number, number], w: number, d: number) => { const dx = Math.max(0, Math.abs(b.x - c[0]) - w / 2), dz = Math.max(0, Math.abs(b.z - c[1]) - d / 2); return Math.hypot(dx, dz) - b.r; };
let cur = 0;   // the frame being measured (the touch surfaces that move read it)

const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: postCam, cuts: CUTS, limits: { maxCuts: 12 } });

const feet = ACTORS.flatMap((a) => a.shots.map((sn) => {
  const sp = span(sn), floor = a.id.startsWith("choir") ? CHOIR_AT[+a.id.slice(5)].floor : 0;
  // the walk (hall) plants each foot in turn: the checker measures sliding only while a foot is down
  return [{ ...sp, name: `${a.id} right foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footR.p)), ground: ANKLE + floor },
          { ...sp, name: `${a.id} left foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footL.p)), ground: ANKLE + floor }];
}).flat()).filter((f) => !(f.name.startsWith("coworker ") && f.name.includes("(choir)")));   // seated → standing: his feet stay planted but are measured in the next shots

const con = checkContacts({ frames: FRAMES,
  touches: [
    { ...span("strip macro"), name: "chemist's right hand on the strip's free end", point: (F) => { cur = F; return m(joints(chemistPose(F), F, "lab").handR); }, radius: HAND_R, surface: (p) => sphere(stripEnd(cur) as P3, 0.002)(p) },
    { ...span("hook"), name: "chemist's left hand on the bench top (hook)", point: (F) => m(joints(chemistPose(F), F, "lab").handL), radius: HAND_R, surface: (p) => p[1] - BENCH.top },
    { ...span("loop"), name: "chemist's left hand on the bench top (loop)", point: (F) => m(joints(chemistPose(F), F, "lab").handL), radius: HAND_R, surface: (p) => p[1] - BENCH.top },
    { ...span("dab"), name: "coworker's left hand on the lectern", point: (F) => m(joints(coworkerPose(F), F, "church").handL), radius: HAND_R, surface: (p) => p[1] - (LECTERN.top + 0.18 * (p[2] - LECTERN.at[1])) },
    { from: B.fingertips, to: B.fingertips + 8, name: "fingertips touch", point: (F) => { cur = F; return m(joints(chemistPose(F), F, "lab").handL); }, radius: HAND_R,
      surface: (p) => { const q = m(joints(coworkerPose(cur), cur, "lab").handR); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - HAND_R; } },
  ],
  feet,
  clear: [
    { name: "chemist ↔ bench", ...span("hook"), air: (F) => boxAir(body(chemistPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "chemist ↔ bench (strip)", ...span("strip macro"), air: (F) => boxAir(body(chemistPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "coworker ↔ lectern", ...span("dab"), air: (F) => boxAir(body(coworkerPose(F)), LECTERN.at, 0.6, 0.42) },
    { name: "chemist ↔ booth", ...span("samples"), air: (F) => boxAir(body(chemistPose(F)), BOOTH.at, BOOTH.w, BOOTH.d) },
    { name: "chemist ↔ coworker (fingertips)", ...span("fingertips"), air: (F) => capsuleAir(body(chemistPose(F)), body(coworkerPose(F))), minAir: 0.1 },
    ...[0, 1, 2].map((i) => ({ name: `queue ${i} ↔ queue ${i + 1}`, ...span("samples"), air: (F: number) => { const a = ACTORS.find((x) => x.id === `queue${i}`)!, b = ACTORS.find((x) => x.id === `queue${i + 1}`)!; return capsuleAir(body(a.pose(F)), body(b.pose(F))); }, minAir: 0.05 })),
    { name: "mocker 1 ↔ mocker 2", ...span("mockers"), air: (F) => capsuleAir(body(ACTORS[4].pose(F)), body(ACTORS[5].pose(F))), minAir: 0.05 },
  ] });
void RISER;
// ---- SCRIPT and LOOP (RULES.md 1, 2, 4, 5, 7) ----
import * as fs from "node:fs";
const text = fs.readFileSync("shorts/post_it/voice_en.txt", "utf8"), lines = text.split("\n").filter((l) => l.trim()), nW = text.split(/\s+/).filter(Boolean).length;
const quotes = lines.filter((l) => l.startsWith('"')), lastWord = WORDS[WORDS.length - 1], tail = (FRAMES - lastWord.f1) / 30;
const sc: [string, boolean][] = [
  [`SCRIPT words ${nW} (205-235)`, nW >= 205 && nW <= 235],
  [`SCRIPT hook "${lines[0].split(" ").slice(0, 2).join(" ")}" (He + past-tense verb)`, /^He \w+ed\b/.test(lines[0])],
  [`SCRIPT character lines ${quotes.length} (0-4), longest ${Math.max(...quotes.map((q) => q.split(/\s+/).length))} words (≤ 10)`, quotes.length <= 4 && quotes.every((q) => q.split(/\s+/).length <= 10)],
  [`SCRIPT duration ${(FRAMES / 30).toFixed(2)} s (55-70, the daily brief), dead cut ${tail.toFixed(2)} s after the last word (0.10-0.45)`, FRAMES / 30 >= 55 && FRAMES / 30 <= 70 && tail >= 0.1 && tail <= 0.45],
  ...(() => { const a = postCam(FRAMES - 1), b = postCam(0), d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), ds = Math.abs(stripTheta(FRAMES - 1) - stripTheta(0));
    return [[`LOOP last frame → f0: camera moves ${(d * 100).toFixed(1)} cm (≤ 3), strip angle jumps ${ds.toFixed(3)} rad (≤ 0.05)`, d <= 0.03 && ds <= 0.05] as [string, boolean]]; })(),
];
const scPass = sc.every((x) => x[1]);
console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "SCRIPT AND LOOP", ...sc.map(([l, p]) => `${l} → ${p ? "PASS" : "FAIL"}`), "", `RESULT: ${cam.pass && con.pass && scPass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass && scPass ? 0 : 1);
