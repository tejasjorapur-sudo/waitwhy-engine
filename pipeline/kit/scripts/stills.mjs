// Renders a list of frames of a composition as PNG stills with ONE bundle (for contact sheets).
//   node scripts/stills.mjs <entry> <Composition> <outdir> <scale> f1 f2 f3 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs"; import path from "node:path";
const [entry, id, out, scale, ...frames] = process.argv.slice(2);
const exe = process.env.REMOTION_CHROME || (() => { const b = "/opt/pw-browsers"; if (!fs.existsSync(b)) return undefined;
  for (const d of fs.readdirSync(b)) { const p = path.join(b, d, "chrome-headless-shell-linux64", "chrome-headless-shell"); if (d.startsWith("chromium_headless_shell") && fs.existsSync(p)) return p; } })();
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve(entry), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id, browserExecutable: exe, chromiumOptions: { gl: "swangle" }, timeoutInMilliseconds: 240000 });
for (const f of frames) { await renderStill({ serveUrl, composition, frame: +f, output: path.join(out, `f${String(f).padStart(4, "0")}.png`), browserExecutable: exe, chromiumOptions: { gl: "swangle" }, scale: +scale, timeoutInMilliseconds: 240000 }); process.stdout.write(`${f} `); }
console.log("done");
