// Silly Putty short · CHECKS WITHOUT RENDERING: the camera path and every contact, measured on all frames in a few seconds.
//   npx tsx shorts/putty/checks.ts      Exit 0 = all PASS, 1 = something FAILS.
import * as THREE from "three";
import * as fs from "node:fs";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, type P3 } from "../../checkers/contacts";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { postCam, FRAMES, HEIGHT, CUTS, SHOTS, PLACE_AT, D_SCALE, DESK, BENCH, avalanche, type Place } from "./layout";
import { WORDS } from "./words";
import { ACTORS, HAND_R, sellerPose, engineerPose, assistantPose, guestPose } from "./acting";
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
const packing = { from: SHOTS.find((s) => s.name === "broke")!.f0, to: SHOTS.find((s) => s.name === "macro")!.f0 - 1 };
import { B } from "./layout";
const packFrom = { from: B.packs, to: packing.to };
const con = checkContacts({ frames: FRAMES,
  touches: [
    { ...packFrom, name: "seller's left hand on the desk (packing)", point: (F) => m(joints(sellerPose(F), F, "office").handL), radius: HAND_R, surface: (p) => p[1] - DESK.top },
    { ...packFrom, name: "seller's right hand on the desk (packing)", point: (F) => m(joints(sellerPose(F), F, "office").handR), radius: HAND_R, surface: (p) => p[1] - DESK.top },
  ],
  feet,
  clear: [
    { name: "seller ↔ desk", ...span("hook"), air: (F) => boxAir(body(sellerPose(F)), DESK.at, DESK.w, DESK.d) },
    { name: "seller ↔ desk (broke)", ...span("broke"), air: (F) => boxAir(body(sellerPose(F)), DESK.at, DESK.w, DESK.d) },
    { name: "engineer ↔ bench", ...span("mix"), air: (F) => boxAir(body(engineerPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "engineer ↔ bench (stretch)", ...span("stretch"), air: (F) => boxAir(body(engineerPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "assistant ↔ bench", ...span("ask"), air: (F) => boxAir(body(assistantPose(F)), BENCH.at, BENCH.w, BENCH.d) },
    { name: "guest 0 ↔ guest 1", ...span("party"), air: (F) => capsuleAir(body(guestPose(0)(F)), body(guestPose(1)(F))), minAir: 0.1 },
    { name: "guest 1 ↔ guest 2", ...span("party"), air: (F) => capsuleAir(body(guestPose(1)(F)), body(guestPose(2)(F))), minAir: 0.1 },
  ] });
const text = fs.readFileSync("shorts/putty/voice_en.txt", "utf8"), lines = text.split("\n").filter((l) => l.trim()), nW = text.split(/\s+/).filter(Boolean).length;
const quotes = lines.filter((l) => l.startsWith('"')), lastWord = WORDS[WORDS.length - 1], tail = (FRAMES - lastWord.f1) / 30;
const sc: [string, boolean][] = [
  [`SCRIPT words ${nW} (135-160, the 007+ format)`, nW >= 135 && nW <= 160],
  [`SCRIPT hook "${lines[0].split(" ").slice(0, 2).join(" ")}" (He + past-tense verb)`, /^(He|She) (\w+ed|sold|made|built|took|found|got|won|ran|put|threw|saw|told|lost|left|bought)\b/.test(lines[0])],
  [`SCRIPT character lines ${quotes.length} (0-4), longest ${Math.max(...quotes.map((q) => q.split(/\s+/).length))} words (≤ 10)`, quotes.length <= 4 && quotes.every((q) => q.split(/\s+/).length <= 10)],
  [`SCRIPT last line is a question: "${lines[lines.length - 1]}"`, lines[lines.length - 1].trim().endsWith("?")],
  [`SCRIPT duration ${(FRAMES / 30).toFixed(2)} s (40-45), dead cut ${tail.toFixed(2)} s after the last word (0.10-0.45)`, FRAMES / 30 >= 40 && FRAMES / 30 <= 45 && tail >= 0.1 && tail <= 0.45],
  ...(() => { const a = postCam(FRAMES - 1), b = postCam(0), d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), da = Math.abs(avalanche(FRAMES - 1) + 1 - avalanche(0));
    return [[`LOOP last frame → f0: camera moves ${(d * 100).toFixed(1)} cm (≤ 3), avalanche clock jumps ${da} f (≤ 1)`, d <= 0.03 && da <= 1] as [string, boolean]]; })(),
];
const scPass = sc.every((x) => x[1]);
console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "SCRIPT AND LOOP", ...sc.map(([l, p]) => `${l} → ${p ? "PASS" : "FAIL"}`), "", `RESULT: ${cam.pass && con.pass && scPass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass && scPass ? 0 : 1);
