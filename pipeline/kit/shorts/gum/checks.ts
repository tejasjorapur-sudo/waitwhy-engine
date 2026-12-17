// Bubble gum short · CHECKS WITHOUT RENDERING: the camera path and every contact, measured on all frames in a few seconds.
//   npx tsx shorts/gum/checks.ts      Exit 0 = all PASS, 1 = something FAILS.
import * as THREE from "three";
import * as fs from "node:fs";
import { checkCamera } from "../../checkers/camera_check";
import { checkContacts, type P3 } from "../../checkers/contacts";
import type { Pose3 } from "../../kit/character/skeleton";
import { postCam, FRAMES, HEIGHT, CUTS, SHOTS, D_SCALE, TABLE, DESK, COUNTER, VAT } from "./layout";
import { WORDS } from "./words";
import { ACTORS, waltKitchen, waltOffice, bossPose, founderPose, clerkPose, kid0, kid1, waltStore } from "./acting";
const span = (name: string) => { const i = SHOTS.findIndex((s) => s.name === name); return { from: SHOTS[i].f0, to: (SHOTS[i + 1]?.f0 ?? FRAMES) - 1 }; };
const m = (v: THREE.Vector3): P3 => [v.x * D_SCALE, v.y * D_SCALE, v.z * D_SCALE];
const ANKLE = 0.034 * D_SCALE;
const body = (p: Pose3, w = 1) => ({ x: p.hips[0] * D_SCALE, z: p.hips[2] * D_SCALE, y0: p.hips[1] * D_SCALE, y1: (p.hips[1] + 2.2) * D_SCALE, r: 0.365 * w * D_SCALE });
const boxAir = (b: ReturnType<typeof body>, c: [number, number], w: number, d: number) => { const dx = Math.max(0, Math.abs(b.x - c[0]) - w / 2), dz = Math.max(0, Math.abs(b.z - c[1]) - d / 2); return Math.hypot(dx, dz) - b.r; };
const treeAir = (b: ReturnType<typeof body>, t: { at: [number, number]; r: number }) => Math.hypot(b.x - t.at[0], b.z - t.at[1]) - b.r - t.r * 0.8;

const cam = checkCamera({ frames: FRAMES, height: HEIGHT, shot: postCam, cuts: CUTS, limits: { maxCuts: 12 } });
const feet = ACTORS.filter((a) => !a.floating).flatMap((a) => a.shots.map((sn) => { const sp = span(sn);
  return [{ ...sp, name: `${a.id} right foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footR.p)), ground: ANKLE },
          { ...sp, name: `${a.id} left foot (${sn})`, foot: (F: number) => m(new THREE.Vector3(...a.pose(F).footL.p)), ground: ANKLE }];
}).flat());
const con = checkContacts({ frames: FRAMES, touches: [], feet,
  clear: [
    ...["hook", "shelf", "mix", "bubble", "dye", "loop"].map((sn) => ({ name: `walter ↔ table (${sn})`, ...span(sn), air: (F: number) => boxAir(body(waltKitchen(F)), TABLE.at, TABLE.w, TABLE.d) })),
    ...["office", "whip", "sales", "royalty"].map((sn) => ({ name: `walter ↔ desk (${sn})`, ...span(sn), air: (F: number) => boxAir(body(waltOffice(F)), DESK.at, DESK.w, DESK.d) })),
    ...["sales", "royalty"].map((sn) => ({ name: `boss ↔ desk (${sn})`, ...span(sn), air: (F: number) => boxAir(body(bossPose(F)), DESK.at, DESK.w, DESK.d) })),
    { name: "founder ↔ vat", ...span("plant"), air: (F) => Math.hypot(body(founderPose(F)).x - VAT.at[0], body(founderPose(F)).z - VAT.at[1]) - body(founderPose(F)).r - VAT.r },
    ...["now", "store"].flatMap((sn) => [clerkPose, kid0, kid1].map((p, i) => ({ name: `store ${i} ↔ counter (${sn})`, ...span(sn), air: (F: number) => boxAir(body(p(F), i ? 0.75 : 1), COUNTER.at, COUNTER.w, COUNTER.d) }))),
    { name: "walter ↔ counter (store)", ...span("store"), air: (F) => boxAir(body(waltStore(F)), COUNTER.at, COUNTER.w, COUNTER.d) },
  ] });
const text = fs.readFileSync("shorts/gum/voice_en.txt", "utf8"), lines = text.split("\n").filter((l) => l.trim()), nW = text.split(/\s+/).filter(Boolean).length;
const quotes = lines.filter((l) => l.startsWith('"')), lastWord = WORDS[WORDS.length - 1], tail = (FRAMES - lastWord.f1) / 30;
const sc: [string, boolean][] = [
  [`SCRIPT words ${nW} (135-160 daily rule)`, nW >= 135 && nW <= 160],
  [`SCRIPT hook "${lines[0].split(" ").slice(0, 2).join(" ")}" (He + past-tense verb)`, /^(He|She) (\w+ed|sold|made|built|took|found|got|won|ran|put|threw|saw|told|lost|left|bought)\b/.test(lines[0])],
  [`SCRIPT character lines ${quotes.length} (0-4), longest ${Math.max(...quotes.map((q) => q.split(/\s+/).length))} words (≤ 10)`, quotes.length <= 4 && quotes.every((q) => q.split(/\s+/).length <= 10)],
  [`SCRIPT last line is a question: "${lines[lines.length - 1]}"`, lines[lines.length - 1].trim().endsWith("?")],
  [`SCRIPT duration ${(FRAMES / 30).toFixed(2)} s (40-45), dead cut ${tail.toFixed(2)} s after the last word (0.10-0.45)`, FRAMES / 30 >= 40 && FRAMES / 30 <= 45 && tail >= 0.1 && tail <= 0.45],
  ...(() => { const a = postCam(FRAMES - 1), b = postCam(0), d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]);
    return [[`HOOK first shot ${(SHOTS[1].f0 / 30).toFixed(2)} s (≤ 2.5)`, SHOTS[1].f0 <= 75] as [string, boolean], [`HOOK cuts in the first 10 s: ${CUTS.filter((c) => c < 300).length} (+ push-ins; ≥ 3 cuts)`, CUTS.filter((c) => c < 300).length >= 3] as [string, boolean], [`LOOP last frame → f0: camera moves ${(d * 100).toFixed(1)} cm (≤ 3)`, d <= 0.03] as [string, boolean]]; })(),
];
const scPass = sc.every((x) => x[1]);
console.log(["CAMERA", ...cam.lines, "", "CONTACTS", ...con.lines, "", "SCRIPT AND LOOP", ...sc.map(([l, p]) => `${l} → ${p ? "PASS" : "FAIL"}`), "", `RESULT: ${cam.pass && con.pass && scPass ? "PASS" : "FAIL"}`].join("\n"));
process.exit(cam.pass && con.pass && scPass ? 0 : 1);
