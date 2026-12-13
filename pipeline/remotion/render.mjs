// Usage:
//   node render.mjs <project> video  <out.mp4>  [--concurrency N] [--scale 1]
//   node render.mjs <project> stills <outDir>   --frames 10,200,400
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const [project, mode = "video", out = `../out/${project}/video_silent.mp4`] = process.argv.slice(2);
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
if (!project) { console.error("usage: node render.mjs <project> video|stills <out> [--frames a,b] [--concurrency n]"); process.exit(1); }

const tlPath = path.join(here, "public", "projects", project, "timeline.json");
if (!fs.existsSync(tlPath)) { console.error(`No timeline at ${tlPath}. Run the build step first.`); process.exit(1); }
const timeline = JSON.parse(fs.readFileSync(tlPath, "utf8"));

function findChrome() {
  if (process.env.REMOTION_CHROME) return process.env.REMOTION_CHROME;
  const base = "/opt/pw-browsers";
  if (fs.existsSync(base)) {
    for (const d of fs.readdirSync(base)) {
      const p = path.join(base, d, "chrome-headless-shell-linux64", "chrome-headless-shell");
      if (d.startsWith("chromium_headless_shell") && fs.existsSync(p)) return p;
    }
  }
  return undefined; // Remotion downloads its own headless shell
}
const browserExecutable = findChrome();
const chromiumOptions = { gl: arg("gl", "swangle") };
const inputProps = { project, timeline, withAudio: false };

console.log(`[render] bundling...`);
const serveUrl = await bundle({ entryPoint: path.join(here, "src", "index.ts"), publicDir: path.join(here, "public") });
const composition = await selectComposition({ serveUrl, id: "Short", inputProps, browserExecutable, chromiumOptions });
console.log(`[render] ${composition.width}x${composition.height} ${composition.durationInFrames} frames @ ${composition.fps}fps`);
fs.mkdirSync(mode === "stills" ? out : path.dirname(out), { recursive: true });

if (mode === "stills") {
  const frames = arg("frames", "0").split(",").map(Number);
  for (const f of frames) {
    const t0 = Date.now();
    const file = path.join(out, `frame_${String(f).padStart(5, "0")}.png`);
    await renderStill({ serveUrl, composition, frame: f, output: file, inputProps, browserExecutable, chromiumOptions, scale: Number(arg("scale", "1")) });
    console.log(`[render] still ${f} -> ${file} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
} else {
  const t0 = Date.now();
  let last = 0;
  await renderMedia({
    serveUrl, composition, codec: "h264", outputLocation: out, inputProps, browserExecutable, chromiumOptions,
    muted: true, crf: 16, pixelFormat: "yuv420p", imageFormat: "jpeg", jpegQuality: 92,
    concurrency: Number(arg("concurrency", "4")), scale: Number(arg("scale", "1")),
    frameRange: arg("range") ? arg("range").split("-").map(Number) : null,
    timeoutInMilliseconds: 120000,
    onProgress: ({ renderedFrames, progress }) => {
      const now = Date.now();
      if (now - last > 15000) { last = now; const el = (now - t0) / 1000; console.log(`[render] ${renderedFrames}/${composition.durationInFrames} frames  ${(progress * 100).toFixed(1)}%  ${el.toFixed(0)}s elapsed  ~${(el / Math.max(1, renderedFrames) * (composition.durationInFrames - renderedFrames)).toFixed(0)}s left`); }
    },
  });
  console.log(`[render] wrote ${out} in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
