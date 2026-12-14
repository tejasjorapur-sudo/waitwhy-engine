// Velcro short · CHECKS WITHOUT RENDERING: the camera path and every contact, measured on all frames in a few seconds.
//   npx tsx shorts/velcro/checks.ts      Exit 0 = all PASS, 1 = something FAILS.
import * as THREE from "three";
import * as fs from "node:fs";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, capsuleAir, type P3 } from "../../checkers/contacts";
import type { Pose3 } from "../../kit/character/skeleton";
import { postCam, FRAMES, HEIGHT, CUTS, SHOTS, D_SCALE, DESK, TUB, DOG_T, DOG_H, strapOpen } from "./layout";
import { WORDS } from "./words";
import { ACTORS, trailPose, homePose, weaverPose, lyonManPose } from "./acting";
const span = (name: string) => { const i = SHOTS.findIndex((s) => s.name === name); return { from: SHOTS[i].f0, to: (SHOTS[i + 1]?.f0 ?? FRAMES) - 1 }; };
const m = (v: THREE.Vector3): P3 => [v.x * D_SCALE, v.y * D_SCALE, v.z * D_SCALE];
const ANKLE = 0.034 * D_SCALE;
const body = (p: Pose3, w = 1) => ({ x: p.hips[0] * D_SCALE, z: p.hips[2] * D_SCALE, y0: p.hips[1] * D_SCALE, y1: (p.hips[1] + 2.2) * D_SCALE, r: 0.365 * w * D_SCALE });
const boxAir = (b: ReturnType<typeof body>, c: [number, number], w: number, d: number) => { const dx = Math.max(0, Math.abs(b.x - c[0]) - w / 2), dz = Math.max(0, Math.abs(b.z - c[1]) - d / 2); return Math.hypot(dx, dz) - b.r; };
const dogAir = (b: ReturnType<typeof body>, at: [number, number]) => Math.hypot(b.x - at[0], b.z - at[1]) - b.r - 0.32;

const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: postCam, cuts: CUTS, limits: { maxCuts: 12 } });
const feet = ACTORS.filter((a) => !a.floating).flatMap((a) => a.shots.map((sn) => { const sp = span(sn);
  return [{ ...sp, name: `${a.id} right foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footR.p)), ground: ANKLE },
          { ...sp, name: `${a.id} left foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footL.p)), ground: ANKLE }];
}).flat());
const con = checkContacts({ frames: FRAMES, touches: [], feet,
  clear: [
    ...["micro", "idea", "nylon", "years"].map((sn) => ({ name: `inventor ↔ desk (${sn})`, ...span(sn), air: (F: number) => boxAir(body(homePose(F)), DESK.at, DESK.w, DESK.d) })),
    { name: "inventor ↔ dog (hook)", ...span("hook"), air: (F) => dogAir(body(trailPose(F)), DOG_T) },
    { name: "inventor ↔ dog (home)", ...span("home"), air: (F) => dogAir(body(homePose(F)), DOG_H) },
    { name: "inventor ↔ tub (wash)", ...span("wash"), air: (F) => Math.hypot(body(homePose(F)).x - TUB.at[0], body(homePose(F)).z - TUB.at[1]) - TUB.r - body(homePose(F)).r },
    { name: "weaver 0 ↔ weaver 1", ...span("lyon"), air: (F) => capsuleAir(body(weaverPose(0)(F)), body(weaverPose(1)(F))), minAir: 0.1 },
    { name: "weaver 1 ↔ weaver 2", ...span("lyon"), air: (F) => capsuleAir(body(weaverPose(1)(F)), body(weaverPose(2)(F))), minAir: 0.1 },
    { name: "inventor ↔ weaver 0", ...span("lyon"), air: (F) => capsuleAir(body(lyonManPose(F)), body(weaverPose(0)(F))), minAir: 0.1 },
  ] });
const text = fs.readFileSync("shorts/velcro/voice_en.txt", "utf8"), lines = text.split("\n").filter((l) => l.trim()), nW = text.split(/\s+/).filter(Boolean).length;
const quotes = lines.filter((l) => l.startsWith('"')), lastWord = WORDS[WORDS.length - 1], tail = (FRAMES - lastWord.f1) / 30;
const sc: [string, boolean][] = [
  [`SCRIPT words ${nW} (135-160, the 007+ format)`, nW >= 135 && nW <= 160],
  [`SCRIPT hook "${lines[0].split(" ").slice(0, 2).join(" ")}" (He + past-tense verb)`, /^(He|She) (\w+ed|sold|made|built|took|found|got|won|ran|put|threw|saw|told|lost|left|bought)\b/.test(lines[0])],
  [`SCRIPT character lines ${quotes.length} (0-4), longest ${Math.max(...quotes.map((q) => q.split(/\s+/).length))} words (≤ 10)`, quotes.length <= 4 && quotes.every((q) => q.split(/\s+/).length <= 10)],
  [`SCRIPT last line is a question: "${lines[lines.length - 1]}"`, lines[lines.length - 1].trim().endsWith("?")],
  [`SCRIPT duration ${(FRAMES / 30).toFixed(2)} s (40-45), dead cut ${tail.toFixed(2)} s after the last word (0.10-0.45)`, FRAMES / 30 >= 40 && FRAMES / 30 <= 45 && tail >= 0.1 && tail <= 0.45],
  ...(() => { const a = postCam(FRAMES - 1), b = postCam(0), d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]), ds = Math.abs(strapOpen(FRAMES - 1) - strapOpen(0));
    return [[`LOOP last frame → f0: camera moves ${(d * 100).toFixed(1)} cm (≤ 3), strap state jumps ${ds.toFixed(2)} (0)`, d <= 0.03 && ds < 0.01] as [string, boolean]]; })(),
];
const scPass = sc.every((x) => x[1]);
console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "SCRIPT AND LOOP", ...sc.map(([l, p]) => `${l} → ${p ? "PASS" : "FAIL"}`), "", `RESULT: ${cam.pass && con.pass && scPass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass && scPass ? 0 : 1);
