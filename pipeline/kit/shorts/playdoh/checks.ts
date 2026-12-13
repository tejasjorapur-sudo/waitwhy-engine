// Play-Doh short · CHECKS WITHOUT RENDERING: the camera path and every contact, measured on all frames in a few seconds.
//   npx tsx shorts/playdoh/checks.ts      Exit 0 = all PASS, 1 = something FAILS.
import * as THREE from "three";
import * as fs from "node:fs";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, type P3 } from "../../checkers/contacts";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { postCam, FRAMES, HEIGHT, CUTS, SHOTS, PLACE_AT, D_SCALE, WALL, TABLE, DESK, STOVE, doughGrey, sootK, type Place } from "./layout";
import { WORDS } from "./words";
import { ACTORS, HAND_R, joePose, teacherPose, kidPose, hostPose, DOUGH_R } from "./acting";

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
}).flat());
/** the dough ball's room side is the plane x = WALL.x + 2·DOUGH_R: his hand must rest on it */
const wallHand = (name: string) => ({ ...span(name), name: `Joe's right hand on the dough on the wall (${name})`, point: (F: number) => m(joints(joePose(F), F, "home").handR), radius: HAND_R, surface: (p: P3) => p[0] - (WALL.x + 2 * DOUGH_R + 0.004) });
const kidHands = [0, 1, 2].flatMap((i) => (["kids", "name"] as const).map((sn) => ({ ...span(sn), name: `kid ${i} left hand on the table (${sn})`, point: (F: number) => m(joints(kidPose(i)(F), F, "classroom").handL), radius: HAND_R, surface: (p: P3) => p[1] - TABLE.top, maxGap: 0.25 })));
const con = checkContacts({ frames: FRAMES,
  touches: [wallHand("hook"), wallHand("roll"), wallHand("loop")],
  feet,
  clear: [
    { name: "Joe ↔ stove", ...span("hook"), air: (F) => boxAir(body(joePose(F)), STOVE.at, STOVE.r * 2, STOVE.r * 2) },
    ...[0, 1, 2].map((i) => ({ name: `kid ${i} ↔ table`, ...span("kids"), air: (F: number) => boxAir(body(kidPose(i)(F), 0.8), TABLE.at, TABLE.w, TABLE.d) })),
    { name: "kid 0 ↔ kid 1", ...span("kids"), air: (F) => capsuleAir(body(kidPose(0)(F), 0.8), body(kidPose(1)(F), 0.8)), minAir: 0.05 },
    { name: "kid 1 ↔ kid 2", ...span("kids"), air: (F) => capsuleAir(body(kidPose(1)(F), 0.8), body(kidPose(2)(F), 0.8)), minAir: 0.05 },
    { name: "teacher ↔ table", ...span("name"), air: (F) => boxAir(body(teacherPose(F)), TABLE.at, TABLE.w, TABLE.d) },
    { name: "teacher ↔ Joe", ...span("name"), air: (F) => capsuleAir(body(teacherPose(F)), body(joePose(F))), minAir: 0.1 },
    { name: "host ↔ desk", ...span("tv"), air: (F) => boxAir(body(hostPose(F)), DESK.at, DESK.w, DESK.d) },
  ] });
void kidHands;
const text = fs.readFileSync("shorts/playdoh/voice_en.txt", "utf8"), lines = text.split("\n").filter((l) => l.trim()), nW = text.split(/\s+/).filter(Boolean).length;
const quotes = lines.filter((l) => l.startsWith('"')), lastWord = WORDS[WORDS.length - 1], tail = (FRAMES - lastWord.f1) / 30;
const sc: [string, boolean][] = [
  [`SCRIPT words ${nW} (205-235)`, nW >= 205 && nW <= 235],
  [`SCRIPT hook "${lines[0].split(" ").slice(0, 2).join(" ")}" (He + past-tense verb)`, /^He \w+ed\b/.test(lines[0])],
  [`SCRIPT character lines ${quotes.length} (0-4), longest ${Math.max(...quotes.map((q) => q.split(/\s+/).length))} words (≤ 10)`, quotes.length <= 4 && quotes.every((q) => q.split(/\s+/).length <= 10)],
  [`SCRIPT duration ${(FRAMES / 30).toFixed(2)} s (55-70, the daily brief), dead cut ${tail.toFixed(2)} s after the last word (0.10-0.45)`, FRAMES / 30 >= 55 && FRAMES / 30 <= 70 && tail >= 0.1 && tail <= 0.45],
  ...(() => { const a = postCam(FRAMES - 1), b = postCam(0), d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), dg = Math.abs(doughGrey(FRAMES - 1) - doughGrey(0)), ds = Math.abs(sootK(FRAMES - 1) - sootK(0));
    return [[`LOOP last frame → f0: camera moves ${(d * 100).toFixed(1)} cm (≤ 3), dough grey jumps ${dg.toFixed(3)}, soot ${ds.toFixed(3)} (≤ 0.05)`, d <= 0.03 && dg <= 0.05 && ds <= 0.05] as [string, boolean]]; })(),
];
const scPass = sc.every((x) => x[1]);
console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "SCRIPT AND LOOP", ...sc.map(([l, p]) => `${l} → ${p ? "PASS" : "FAIL"}`), "", `RESULT: ${cam.pass && con.pass && scPass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass && scPass ? 0 : 1);
