// High-detail interior sets: hard window sun with bar/blind shadows, volumetric
// beams, dust, bloom-bright windows and lamps, and dense labelled props.
// All textures are drawn on canvases at runtime (no downloaded assets).
import * as THREE from "three";
import { dust, inked, lightBeam, toon } from "./engine";
import type { SetBuild } from "./sets";

type P = Record<string, any>;

// ----------------------------------------------------------------- helpers

function rand(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const texCache = new Map<string, THREE.CanvasTexture>();
export function tex(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const k = key + (repeat ? repeat.join("x") : "");
  let t = texCache.get(k);
  if (t) return t;
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  texCache.set(k, t);
  return t;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1: number, r2: number, h: number, s = 20) => new THREE.CylinderGeometry(r1, r2, h, s);
function put<T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0, ry = 0): T { o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; }
function faces(side: THREE.Material, front: THREE.Material, top?: THREE.Material) {
  return [side, side, top ?? side, side, front, side] as any; // +x -x +y -y +z -z
}
function noiseFill(g: CanvasRenderingContext2D, w: number, h: number, n: number, color: string, a0: number, a1: number, sz = 2, seed = 1) {
  const r = rand(seed);
  for (let i = 0; i < n; i++) { g.globalAlpha = a0 + r() * (a1 - a0); g.fillStyle = color; g.fillRect(r() * w, r() * h, sz, sz); }
  g.globalAlpha = 1;
}

// ---- textures ----------------------------------------------------------
const woodTex = (tone = "#b07a45", key = "wood") => tex(key + tone, 512, 512, (g) => {
  g.fillStyle = tone; g.fillRect(0, 0, 512, 512);
  const r = rand(3);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(70,35,10,${0.06 + r() * 0.12})`; g.lineWidth = 1 + r() * 3;
    g.beginPath(); const y = r() * 512; g.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 60 + i) * 6 + (r() - 0.5) * 3);
    g.stroke();
  }
  for (let k = 0; k < 4; k++) { g.strokeStyle = "rgba(60,30,10,0.25)"; g.lineWidth = 2; g.beginPath(); g.ellipse(r() * 512, r() * 512, 18, 7, 0, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = "rgba(0,0,0,0.18)"; for (let i = 0; i < 4; i++) g.fillRect(0, i * 128, 512, 2);
});
const checkerTex = (a: string, b: string) => tex("chk" + a + b, 256, 256, (g) => {
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 32, j * 32, 32, 32); }
  noiseFill(g, 256, 256, 1500, "#000", 0.02, 0.06, 2, 4);
}, [10, 10]);
const plasterTex = (c: string) => tex("pl" + c, 256, 256, (g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); noiseFill(g, 256, 256, 3000, "#6b5a48", 0.02, 0.06, 2, 9); }, [4, 2]);
const brickTex = () => tex("brick", 512, 256, (g) => {
  g.fillStyle = "#d8cfc2"; g.fillRect(0, 0, 512, 256);
  const r = rand(5);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 9; i++) {
    const x = i * 64 + (row % 2) * 32, y = row * 32;
    g.fillStyle = ["#b5533c", "#a94a35", "#c0603f", "#9e4632"][Math.floor(r() * 4)]; g.fillRect(x + 2, y + 2, 60, 28);
  }
  noiseFill(g, 512, 256, 2500, "#2a0f05", 0.03, 0.1, 2, 6);
}, [3, 2]);
const cardboardTex = (label: string) => tex("cb" + label, 256, 256, (g) => {
  g.fillStyle = "#c79a5b"; g.fillRect(0, 0, 256, 256); noiseFill(g, 256, 256, 1200, "#7a5428", 0.05, 0.15, 2, 2);
  g.fillStyle = "#d9b47a"; g.fillRect(0, 118, 256, 20);
  g.strokeStyle = "#3a2410"; g.lineWidth = 6; g.strokeRect(40, 40, 176, 70);
  g.fillStyle = "#3a2410"; g.font = "bold 30px sans-serif"; g.textAlign = "center"; g.fillText(label, 128, 88);
  g.font = "bold 22px sans-serif"; g.fillText("THIS SIDE UP  ↑", 128, 190); g.fillText("24 BOTTLES", 128, 222);
});

function canLabel(name: string, color: string, sub: string) {
  return tex("can" + name + color, 512, 160, (g) => {
    g.fillStyle = "#f4efe3"; g.fillRect(0, 0, 512, 160);
    g.fillStyle = color; g.fillRect(0, 0, 512, 46); g.fillRect(0, 130, 512, 30);
    g.fillStyle = "#1d1d1d"; g.font = "bold 44px sans-serif"; g.textAlign = "center"; g.fillText(name, 256, 98);
    g.font = "bold 20px sans-serif"; g.fillText(sub, 256, 124);
    g.fillStyle = "#fff"; g.font = "bold 26px sans-serif"; g.fillText("ACME PAINT CO.", 256, 34);
    g.beginPath(); g.fillStyle = color; g.arc(70, 88, 24, 0, Math.PI * 2); g.fill(); g.arc(442, 88, 24, 0, Math.PI * 2); g.fill();
  });
}

// ---- props -------------------------------------------------------------
function paintCan(parent: THREE.Object3D, x: number, y: number, z: number, name: string, color: string, s = 1, ry = 0) {
  const g = new THREE.Group();
  const lbl = canLabel(name, color, "1 QUART  •  TEMPERA");
  const side = new THREE.MeshToonMaterial({ map: lbl, gradientMap: (toon("#fff") as any).gradientMap });
  put(g, inked(new THREE.CylinderGeometry(0.085 * s, 0.085 * s, 0.13 * s, 28, 1, true), side, 2.2), 0, 0.065 * s, 0);
  put(g, inked(cyl(0.087 * s, 0.087 * s, 0.012 * s, 28), toon("#c9ccd1"), 1.6), 0, 0.13 * s, 0);
  put(g, new THREE.Mesh(cyl(0.07 * s, 0.07 * s, 0.003, 24), toon("#aeb3ba")), 0, 0.137 * s, 0);
  put(g, new THREE.Mesh(cyl(0.085 * s, 0.085 * s, 0.006, 24), toon("#9aa0a6")), 0, 0.003, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.085 * s, 0.004 * s, 6, 24, Math.PI), toon("#8d939a"));
  handle.position.y = 0.11 * s; g.add(handle);
  // drip of paint over the rim
  const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.008 * s, 0.03 * s, 3, 6), toon(color));
  drip.position.set(0.084 * s, 0.11 * s, 0); g.add(drip);
  put(parent, g, x, y, z, ry);
  return g;
}

function bottle(parent: THREE.Object3D, x: number, y: number, z: number, fill = 1, s = 1) {
  const g = new THREE.Group();
  const lbl = tex("mobottle", 256, 128, (c) => {
    c.fillStyle = "#e63946"; c.fillRect(0, 0, 256, 128); c.fillStyle = "#fff"; c.font = "bold 40px sans-serif"; c.textAlign = "center";
    c.fillText("MISTAKE", 128, 56); c.fillText("OUT", 128, 104);
  });
  put(g, inked(new THREE.CylinderGeometry(0.024 * s, 0.026 * s, 0.07 * s, 14), toon("#f7f5ef"), 1.6), 0, 0.035 * s, 0);
  if (fill > 0) put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.0245 * s, 0.0245 * s, 0.03 * s, 14, 1, true), new THREE.MeshToonMaterial({ map: lbl })), 0, 0.032 * s, 0);
  put(g, inked(cyl(0.014 * s, 0.014 * s, 0.03 * s, 12), toon("#1d3557"), 1.4), 0, 0.085 * s, 0);
  put(parent, g, x, y, z);
  return g;
}

function typewriter(parent: THREE.Object3D, x: number, y: number, z: number, page: THREE.Texture, ry = 0) {
  const g = new THREE.Group();
  const body = "#2f3e46";
  put(g, inked(box(0.46, 0.1, 0.34), toon(body), 2.6), 0, 0.05, 0);
  const slope = inked(box(0.46, 0.08, 0.2), toon(shadeHex(body, 1.15)), 2.2); slope.rotation.x = 0.35; put(g, slope, 0, 0.11, 0.05);
  // key caps: 4 rows x 11, instanced
  const keyGeo = cyl(0.011, 0.011, 0.012, 10);
  const keys = new THREE.InstancedMesh(keyGeo, toon("#f1ede4"), 44);
  const m = new THREE.Matrix4();
  for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) {
    m.makeTranslation(-0.19 + k * 0.036 + r * 0.009, 0.135 + r * 0.02, 0.14 - r * 0.035);
    keys.setMatrixAt(r * 11 + k, m);
  }
  g.add(keys);
  put(g, inked(box(0.22, 0.012, 0.03), toon("#f1ede4"), 1.4), 0.02, 0.13, 0.175); // space bar
  // carriage + platen roller + paper
  put(g, inked(box(0.56, 0.07, 0.1), toon(shadeHex(body, 0.85)), 2.4), 0, 0.16, -0.13);
  const roll = inked(cyl(0.035, 0.035, 0.6, 20), toon("#1b1b1b"), 2); roll.rotation.z = Math.PI / 2; put(g, roll, 0, 0.21, -0.12);
  for (const sx of [-0.31, 0.31]) { const k = inked(cyl(0.03, 0.03, 0.03, 16), toon("#9aa0a6"), 1.6); k.rotation.z = Math.PI / 2; put(g, k, sx, 0.21, -0.12); }
  const lever = inked(box(0.12, 0.012, 0.012), toon("#c0c4c8"), 1.4); lever.rotation.z = 0.3; put(g, lever, -0.36, 0.25, -0.1);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.28), toon("#ffffff", { map: page }));
  paper.rotation.x = -0.25; put(g, paper, 0, 0.34, -0.15);
  const plate = tex("twplate", 256, 48, (c) => { c.fillStyle = "#c9a227"; c.fillRect(0, 0, 256, 48); c.fillStyle = "#2b1d0e"; c.font = "bold 32px serif"; c.textAlign = "center"; c.fillText("ELECTRIC 60", 128, 36); });
  put(g, new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.022), toon("#fff", { map: plate })), 0, 0.07, 0.171);
  put(parent, g, x, y, z, ry);
  return g;
}

function shadeHex(hex: string, k: number) {
  const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString();
}

function pageTex(key: string, typo: boolean, fixed: boolean) {
  return tex("page" + key + typo + fixed, 512, 660, (g) => {
    g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 512, 660);
    g.fillStyle = "#1e1e1e"; g.font = "22px Courier New, monospace";
    const lines = ["CITY BANK & TRUST", "", "March 3, 1951", "", "Dear Mr. Hollis,", "", "We have recieved your letter", "regarding the account and will", "reply within the week. Please", "find enclosed the statement", "for February.", "", "Yours truly,"];
    lines.forEach((l, i) => g.fillText(l, 40, 60 + i * 34));
    if (typo && fixed) { g.fillStyle = "#fbfaf4"; g.fillRect(218, 247, 70, 30); g.fillStyle = "#1e1e1e"; g.fillText("ceiv", 222, 264); }
    else if (typo) { g.strokeStyle = "#e63946"; g.lineWidth = 4; g.beginPath(); g.ellipse(250, 257, 46, 20, 0, 0, Math.PI * 2); g.stroke(); }
  });
}

function phone(parent: THREE.Object3D, x: number, y: number, z: number) {
  const g = new THREE.Group();
  put(g, inked(cyl(0.08, 0.1, 0.08, 20), toon("#1b1b1b"), 2), 0, 0.04, 0);
  const dial = tex("dial", 128, 128, (c) => { c.fillStyle = "#f1ede4"; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = "#222"; c.font = "bold 14px sans-serif"; c.textAlign = "center"; for (let i = 0; i < 10; i++) { const a = -0.5 + i * 0.5; c.beginPath(); c.arc(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44, 9, 0, 7); c.stroke(); c.fillText(String((i + 1) % 10), 64 + Math.cos(a) * 44, 69 + Math.sin(a) * 44); } });
  const d = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), toon("#fff", { map: dial })); d.rotation.x = -1.1; put(g, d, 0, 0.07, 0.055);
  const hs = inked(new THREE.CapsuleGeometry(0.025, 0.16, 4, 10), toon("#1b1b1b"), 2); hs.rotation.z = Math.PI / 2; put(g, hs, 0, 0.11, -0.01);
  put(parent, g, x, y, z, 0.4);
}

function deskLamp(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  const g = new THREE.Group();
  put(g, inked(cyl(0.07, 0.08, 0.025, 20), toon("#1f6f5c"), 2), 0, 0.012, 0);
  const arm = inked(cyl(0.01, 0.01, 0.35, 8), toon("#c0c4c8"), 1.4); arm.rotation.z = 0.35; put(g, arm, -0.06, 0.18, 0);
  const shade = inked(new THREE.ConeGeometry(0.09, 0.12, 20, 1, true), toon("#1f6f5c"), 2.2); shade.rotation.z = -2.2; put(g, shade, -0.15, 0.33, 0);
  put(g, new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1c9").multiplyScalar(2.2) })), -0.11, 0.3, 0);
  put(parent, g, x, y, z, ry);
}

function wallClock(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  const g = new THREE.Group();
  const face = tex("clock", 256, 256, (c) => {
    c.fillStyle = "#fffaf0"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
    c.fillStyle = "#222"; c.font = "bold 30px serif"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; c.fillText(String(i), 128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98); }
  });
  put(g, inked(cyl(0.24, 0.24, 0.05, 32).rotateX(Math.PI / 2), toon("#3b2a1a"), 2.6), 0, 0, 0);
  put(g, new THREE.Mesh(new THREE.CircleGeometry(0.21, 32), toon("#fff", { map: face })), 0, 0, 0.027);
  const hour = new THREE.Mesh(box(0.012, 0.11, 0.004), toon("#111")); hour.geometry.translate(0, 0.05, 0); put(g, hour, 0, 0, 0.032);
  const min = new THREE.Mesh(box(0.008, 0.16, 0.004), toon("#111")); min.geometry.translate(0, 0.075, 0); put(g, min, 0, 0, 0.034);
  const sec = new THREE.Mesh(box(0.004, 0.17, 0.003), toon("#d62828")); sec.geometry.translate(0, 0.07, 0); put(g, sec, 0, 0, 0.036);
  put(parent, g, x, y, z, ry);
  return (t: number) => { sec.rotation.z = -t * (Math.PI / 30) - 1; min.rotation.z = -2.1 - t * 0.002; hour.rotation.z = -0.9; };
}

function sign(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, text: string, bg: string, fg: string, ry = 0, font = "bold 64px serif") {
  const t = tex("sign" + text + bg, 512, Math.round((512 * h) / w), (c) => {
    c.fillStyle = bg; c.fillRect(0, 0, 512, 512); c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(10, 10, 492, c.canvas.height - 20);
    c.fillStyle = fg; c.font = font; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, 256, c.canvas.height / 2 + 4);
  });
  const m = inked(box(w, h, 0.02), faces(toon(bg), toon("#fff", { map: t })), 2.2);
  put(parent, m, x, y, z, ry);
  return m;
}

function fileCabinet(parent: THREE.Object3D, x: number, z: number, ry = 0) {
  const g = new THREE.Group();
  put(g, inked(box(0.5, 1.35, 0.6), toon("#7d8b86"), 2.6), 0, 0.675, 0);
  ["A - F", "G - L", "M - R", "S - Z"].forEach((lab, i) => {
    const y = 1.17 - i * 0.32;
    put(g, inked(box(0.44, 0.28, 0.02), toon("#8fa09a"), 1.8), 0, y, 0.31);
    const lt = tex("fc" + lab, 128, 48, (c) => { c.fillStyle = "#fffdf2"; c.fillRect(0, 0, 128, 48); c.fillStyle = "#222"; c.font = "bold 30px sans-serif"; c.textAlign = "center"; c.fillText(lab, 64, 35); });
    put(g, new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.04), toon("#fff", { map: lt })), 0, y + 0.07, 0.322);
    put(g, inked(box(0.14, 0.025, 0.03), toon("#d4d8dc"), 1.4), 0, y - 0.02, 0.33);
  });
  put(parent, g, x, 0, z, ry);
}

function plant(parent: THREE.Object3D, x: number, y: number, z: number, s = 1) {
  const g = new THREE.Group();
  put(g, inked(cyl(0.16 * s, 0.12 * s, 0.28 * s, 16), toon("#c1693c"), 2), 0, 0.14 * s, 0);
  const r = rand(Math.floor(x * 100));
  for (let i = 0; i < 9; i++) {
    const leaf = inked(new THREE.SphereGeometry(0.12 * s, 10, 6), toon(i % 2 ? "#3f8f4e" : "#52a35f"), 1.6);
    leaf.scale.set(0.45, 1.6, 0.25); leaf.rotation.set((r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 1.2);
    put(g, leaf, (r() - 0.5) * 0.15 * s, (0.42 + r() * 0.2) * s, (r() - 0.5) * 0.15 * s);
  }
  put(parent, g, x, y, z);
}

/** Window in a wall with real geometry so the sun casts bar / blind shadows. */
function windowWall(scene: THREE.Scene, opt: { axis: "x" | "z"; at: number; from: number; to: number; height: number;
  win: [number, number, number, number]; wallMat: THREE.Material; blinds?: number; bars?: number; glass?: string }) {
  const [c0, c1, y0, y1] = opt.win; // window extent along the wall + vertical
  const g = new THREE.Group();
  const thick = 0.18;
  const seg = (a: number, b: number, ya: number, yb: number) => {
    if (b - a < 0.01 || yb - ya < 0.01) return;
    const m = new THREE.Mesh(opt.axis === "x" ? box(thick, yb - ya, b - a) : box(b - a, yb - ya, thick), opt.wallMat);
    m.castShadow = true; m.receiveShadow = true;
    if (opt.axis === "x") m.position.set(opt.at, (ya + yb) / 2, (a + b) / 2); else m.position.set((a + b) / 2, (ya + yb) / 2, opt.at);
    g.add(m);
  };
  seg(opt.from, c0, 0, opt.height); seg(c1, opt.to, 0, opt.height); seg(c0, c1, 0, y0); seg(c0, c1, y1, opt.height);
  const frameM = toon("#f4f1ea");
  const mk = (w: number, h: number, d: number, px: number, py: number, pz: number) => {
    const m = inked(box(w, h, d), frameM, 2.4);
    if (opt.axis === "x") { m.position.set(opt.at, py, pz); m.rotation.y = Math.PI / 2; } else m.position.set(px, py, opt.at);
    g.add(m); return m;
  };
  const mid = (c0 + c1) / 2, W = c1 - c0, H = y1 - y0;
  // frame
  for (const yy of [y0, y1]) mk(W + 0.12, 0.07, 0.24, mid, yy, mid);
  for (const cc of [c0, c1]) mk(0.07, H, 0.24, cc, (y0 + y1) / 2, cc);
  mk(0.05, H, 0.1, mid, (y0 + y1) / 2, mid); // mullion
  mk(W, 0.05, 0.1, mid, (y0 + y1) / 2, mid); // transom
  // sill
  const sill = mk(W + 0.3, 0.05, 0.34, mid, y0 - 0.03, mid); sill.position[opt.axis === "x" ? "x" : "z"] += opt.axis === "x" ? 0.08 : 0.08;
  // glass: bright sky that blooms
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ color: opt.glass ?? "#e9f6ff" }));
  (glass.material as THREE.MeshBasicMaterial).color.multiplyScalar(1.6);
  if (opt.axis === "x") { glass.position.set(opt.at - 0.08, (y0 + y1) / 2, mid); glass.rotation.y = Math.PI / 2; } else glass.position.set(mid, (y0 + y1) / 2, opt.at - 0.08);
  g.add(glass);
  // venetian blinds (horizontal slats) or security bars (vertical)
  if (opt.blinds) for (let i = 0; i < opt.blinds; i++) {
    const yy = y1 - 0.08 - (i * (H * 0.62)) / opt.blinds;
    const sl = new THREE.Mesh(opt.axis === "x" ? box(0.06, 0.012, W) : box(W, 0.012, 0.06), toon("#f3ead8"));
    sl.rotation[opt.axis === "x" ? "z" : "x"] = 0.5; sl.castShadow = true;
    if (opt.axis === "x") sl.position.set(opt.at + 0.06, yy, mid); else sl.position.set(mid, yy, opt.at + 0.06);
    g.add(sl);
  }
  if (opt.bars) for (let i = 1; i < opt.bars; i++) {
    const cc = c0 + (W * i) / opt.bars;
    const b = new THREE.Mesh(cyl(0.018, 0.018, H, 8), toon("#3a3a3a")); b.castShadow = true;
    if (opt.axis === "x") b.position.set(opt.at + 0.05, (y0 + y1) / 2, cc); else b.position.set(cc, (y0 + y1) / 2, opt.at + 0.05);
    g.add(b);
  }
  scene.add(g);
  return g;
}

function interiorLights(scene: THREE.Scene, sunDir: THREE.Vector3, target: THREE.Vector3, opt: { sun?: string; sunI?: number; hemi?: number; area?: number } = {}) {
  scene.add(new THREE.HemisphereLight("#fff4e4", "#9a8670", opt.hemi ?? 1.15));
  const sun = new THREE.DirectionalLight(opt.sun ?? "#fff0cf", opt.sunI ?? 3.4);
  sun.position.copy(target.clone().sub(sunDir.clone().normalize().multiplyScalar(18)));
  sun.target.position.copy(target);
  sun.castShadow = (globalThis as any).__noShadow ? false : true;
  const a = opt.area ?? 6;
  Object.assign(sun.shadow.camera, { left: -a, right: a, top: a, bottom: -a, near: 2, far: 40 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.015; sun.shadow.radius = 1.2;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight("#cfd9ff", 0.35); fill.position.set(3, 4, 6); scene.add(fill);
  return sun;
}

function ceilingLamp(scene: THREE.Scene, x: number, y: number, z: number) {
  const g = new THREE.Group();
  put(g, new THREE.Mesh(cyl(0.006, 0.006, 0.6, 6), toon("#333")), 0, 0.3, 0);
  put(g, inked(new THREE.ConeGeometry(0.22, 0.16, 24, 1, true), toon("#2f6b5b"), 2.2), 0, 0, 0);
  put(g, new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff1c9").multiplyScalar(2.2) })), 0, -0.05, 0);
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.215, 0.155, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#fff4d6", side: THREE.BackSide })); put(g, inner, 0, 0, 0);
  put(scene, g, x, y, z);
}

// ================================================================== sets

/** 1950s bank typing pool. variant "exec" swaps in a big executive desk. */
export function office(sp: P): SetBuild {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f3e7d3");
  const sunDir = new THREE.Vector3(1, -0.72, -0.16).normalize();
  interiorLights(scene, sunDir, new THREE.Vector3(0, 0.8, 0), { sunI: sp.tint === "golden" ? 3.8 : 3.3, sun: sp.tint === "golden" ? "#ffd59a" : "#fff0cf" });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), toon("#fff", { map: checkerTex("#d9cbb2", "#7d9a8c") }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wallM = toon("#fff", { map: plasterTex("#e8d9b8") });
  // back wall with wainscot + chair rail
  const back = new THREE.Mesh(box(12, 3.4, 0.2), wallM); back.position.set(0, 1.7, -3.2); back.receiveShadow = true; back.castShadow = true; scene.add(back);
  put(scene, inked(box(12, 0.95, 0.05), toon("#6f8f7f"), 2), 0, 0.48, -3.08);
  put(scene, inked(box(12, 0.06, 0.08), toon("#4e6b5d"), 1.8), 0, 0.98, -3.06);
  windowWall(scene, { axis: "x", at: -3.6, from: -4, to: 6, height: 3.4, win: [-2.2, 0.6, 0.95, 2.75], wallMat: wallM, blinds: 13 });
  put(scene, new THREE.Mesh(box(0.2, 0.06, 10), toon("#4e6b5d")), -3.48, 0.98, 1);
  // ceiling stops at the window wall (x = -3.6) so the sun only enters through the window
  const ceil = new THREE.Mesh(box(9.6, 0.15, 12), toon("#f8f1e2")); ceil.position.set(1.2, 3.45, 1); ceil.castShadow = true; scene.add(ceil);
  for (const [lx, lz] of [[-1.2, -0.8], [1.4, -0.8], [0.2, 1.6]]) ceilingLamp(scene, lx, 2.85, lz);
  // beam through the blinds + dust in it
  const winC = new THREE.Vector3(-3.6, 1.85, -0.8);
  scene.add(lightBeam(winC, sunDir, 2.6, 1.6, 7, { stripes: 13, stripeAxis: "y", intensity: 0.42 }));
  const motes = dust(new THREE.Vector3(-2.4, 1.5, -1.0), new THREE.Vector3(2.0, 1.8, 2.4), 110, 3);
  scene.add(motes.points);
  // wall details
  const clockUpd = wallClock(scene, 1.2, 2.45, -3.08);
  sign(scene, -0.9, 2.35, -3.08, 1.3, 0.34, sp.variant === "exec" ? "VICE PRESIDENT" : "TYPING POOL", "#2b4a3f", "#f4e9c8", 0, "bold 62px serif");
  const cal = tex("cal", 256, 320, (c) => { c.fillStyle = "#fffdf5"; c.fillRect(0, 0, 256, 320); c.fillStyle = "#c1121f"; c.fillRect(0, 0, 256, 70); c.fillStyle = "#fff"; c.font = "bold 40px serif"; c.textAlign = "center"; c.fillText("MARCH 1951", 128, 50); c.fillStyle = "#333"; c.font = "18px sans-serif"; for (let i = 0; i < 31; i++) c.fillText(String(i + 1), 28 + (i % 7) * 33, 110 + Math.floor(i / 7) * 42); });
  put(scene, inked(new THREE.PlaneGeometry(0.38, 0.48), toon("#fff", { map: cal }), 1.6, false), 2.4, 1.85, -3.09);
  const poster = tex("poster", 256, 340, (c) => { c.fillStyle = "#264653"; c.fillRect(0, 0, 256, 340); c.fillStyle = "#e9c46a"; c.font = "bold 34px sans-serif"; c.textAlign = "center"; c.fillText("SAVE", 128, 70); c.fillText("WITH US", 128, 112); c.fillStyle = "#f4a261"; c.beginPath(); c.arc(128, 220, 70, 0, 7); c.fill(); c.fillStyle = "#264653"; c.font = "bold 90px serif"; c.fillText("$", 128, 252); });
  put(scene, inked(new THREE.PlaneGeometry(0.55, 0.73), toon("#fff", { map: poster }), 1.8, false), -2.3, 1.9, -3.09);
  // furniture
  fileCabinet(scene, 3.1, -2.75); fileCabinet(scene, 3.65, -2.75);
  plant(scene, -3.1, 0, -2.6, 1.3);
  const coat = new THREE.Group(); put(coat, inked(cyl(0.025, 0.03, 1.8, 8), toon("#4a2f1b"), 1.8), 0, 0.9, 0);
  put(coat, inked(cyl(0.22, 0.25, 0.04, 16), toon("#4a2f1b"), 1.8), 0, 0.02, 0);
  put(coat, inked(new THREE.SphereGeometry(0.16, 12, 8).scale(1, 1.4, 0.6), toon("#8d6e63"), 2), 0.1, 1.5, 0); put(scene, coat, 2.4, 0, -2.6);
  // water cooler
  const wc = new THREE.Group(); put(wc, inked(box(0.32, 0.9, 0.32), toon("#e8e8e8"), 2.2), 0, 0.45, 0);
  const jug = new THREE.Mesh(cyl(0.14, 0.14, 0.4, 20), new THREE.MeshToonMaterial({ color: "#9ed8f0", transparent: true, opacity: 0.75 })); put(wc, jug, 0, 1.1, 0);
  put(scene, wc, -2.9, 0, 1.6);
  const page = pageTex("office", sp.typo !== false, false);
  const desk = (x: number, z: number, i: number, ry = 0) => {
    const g = new THREE.Group();
    put(g, inked(box(1.4, 0.06, 0.75), toon("#fff", { map: woodTex("#9c6b3f") }), 2.6), 0, 0.76, 0);
    put(g, inked(box(0.45, 0.72, 0.7), toon("#8a5d36"), 2.2), 0.45, 0.37, 0);
    for (let d = 0; d < 3; d++) put(g, inked(box(0.09, 0.02, 0.02), toon("#d4b26a"), 1.2), 0.45, 0.6 - d * 0.22, 0.36);
    for (const lx of [-0.65]) for (const lz of [-0.32, 0.32]) put(g, inked(box(0.05, 0.73, 0.05), toon("#6d4a2b"), 1.4), lx, 0.37, lz);
    typewriter(g, -0.12, 0.79, 0.05, page, 0);
    // paper stack, in-tray, pencil cup, stapler
    for (let k = 0; k < 6; k++) put(g, new THREE.Mesh(box(0.22, 0.006, 0.28), toon(k % 2 ? "#ffffff" : "#f3f0e6")), 0.46, 0.795 + k * 0.006, -0.18, (k - 3) * 0.03);
    const tray = inked(box(0.28, 0.06, 0.34), toon("#5c6b73"), 1.8); put(g, tray, 0.48, 0.82, 0.18);
    const trayL = tex("tray", 128, 32, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 32); c.fillStyle = "#111"; c.font = "bold 24px sans-serif"; c.textAlign = "center"; c.fillText("IN", 64, 26); });
    put(g, new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.02), toon("#fff", { map: trayL })), 0.48, 0.83, 0.352);
    put(g, inked(cyl(0.035, 0.035, 0.1, 12), toon("#b23a48"), 1.6), -0.55, 0.84, -0.22);
    for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(cyl(0.004, 0.004, 0.16, 6), toon(["#ffd23f", "#e76f51", "#2a9d8f", "#ffd23f"][k])); p.rotation.z = (k - 1.5) * 0.12; put(g, p, -0.55 + (k - 1.5) * 0.01, 0.92, -0.22); }
    if (i % 2 === 0) phone(g, -0.52, 0.79, 0.15); else deskLamp(g, -0.5, 0.79, -0.15);
    // chair
    const ch = new THREE.Group();
    put(ch, inked(box(0.45, 0.05, 0.45), toon("#7a4b2a"), 2), 0, 0.47, 0); put(ch, inked(box(0.45, 0.45, 0.05), toon("#7a4b2a"), 2), 0, 0.72, 0.22);
    for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) put(ch, inked(box(0.035, 0.47, 0.035), toon("#5a3820"), 1.2), a, 0.235, b);
    put(g, ch, -0.1, 0, 0.75);
    put(scene, g, x, 0, z, ry);
  };
  if (sp.variant === "exec") {
    const g = new THREE.Group();
    put(g, inked(box(2.2, 0.08, 1.0), toon("#fff", { map: woodTex("#6b3f22", "woodD") }), 3), 0, 0.8, 0);
    put(g, inked(box(2.1, 0.76, 0.9), toon("#5a341c"), 2.6), 0, 0.38, 0);
    const np = tex("nameplate", 256, 64, (c) => { c.fillStyle = "#c9a227"; c.fillRect(0, 0, 256, 64); c.fillStyle = "#2b1d0e"; c.font = "bold 30px serif"; c.textAlign = "center"; c.fillText("TYPEWRITER CO.", 128, 42); });
    put(g, inked(box(0.4, 0.09, 0.06), faces(toon("#3b2a1a"), toon("#fff", { map: np })), 1.8), 0.3, 0.89, 0.35);
    phone(g, -0.75, 0.84, 0.1); deskLamp(g, 0.85, 0.84, -0.2);
    put(g, inked(box(0.3, 0.012, 0.4), toon("#fffdf6"), 1.4), -0.2, 0.85, 0.1, 0.2);
    const stampT = tex("no", 256, 128, (c) => { c.fillStyle = "#fffdf6"; c.fillRect(0, 0, 256, 128); c.strokeStyle = "#c1121f"; c.lineWidth = 10; c.strokeRect(20, 14, 216, 100); c.fillStyle = "#c1121f"; c.font = "bold 70px sans-serif"; c.textAlign = "center"; c.fillText("NO", 128, 90); });
    const memo = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.15), toon("#fff", { map: stampT })); memo.rotation.x = -Math.PI / 2; memo.rotation.z = 0.15; put(g, memo, -0.2, 0.857, 0.1);
    put(scene, g, 0.6, 0, -1.2);
    // bookshelf
    const bs = new THREE.Group(); put(bs, inked(box(1.4, 2.2, 0.4), toon("#5a341c"), 2.6), 0, 1.1, 0);
    const cols = ["#7b2cbf", "#c1121f", "#264653", "#e9c46a", "#2a9d8f", "#6d597a", "#bc6c25"];
    for (let s2 = 0; s2 < 4; s2++) for (let k = 0; k < 12; k++) put(bs, inked(box(0.07, 0.34 + (k % 3) * 0.03, 0.26), toon(cols[(k * 3 + s2) % 7]), 1.2), -0.6 + k * 0.105, 0.38 + s2 * 0.5, 0.08);
    put(scene, bs, -1.9, 0, -2.85);
  } else {
    desk(-0.2, -1.35, 0, -Math.PI / 2); desk(1.75, -1.35, 1); desk(-0.6, 0.85, 2, 0.05);
  }
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  return { scene, shadowGroup, update: (t) => { clockUpd(t); motes.update(t); }, grade: sp.tint === "golden" ? [1.06, 1.0, 0.9] : [1.02, 1.0, 0.97] };
}

/** Home kitchen workshop (variant "garage": packing line with boxes). */
export function workshop(sp: P): SetBuild {
  const scene = new THREE.Scene();
  const garage = sp.variant === "garage";
  scene.background = new THREE.Color("#efe2cc");
  const sunDir = new THREE.Vector3(0.25, -0.8, 0.6).normalize();
  interiorLights(scene, sunDir, new THREE.Vector3(0, 0.9, -0.6), { sunI: sp.tint === "golden" ? 3.8 : 3.4, sun: sp.tint === "golden" ? "#ffcf8a" : "#fff0cf", area: 5 });
  const floorT = garage ? tex("conc", 256, 256, (g) => { g.fillStyle = "#a8a39a"; g.fillRect(0, 0, 256, 256); noiseFill(g, 256, 256, 5000, "#5a554c", 0.04, 0.12, 2, 8); g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256); }, [6, 6]) : checkerTex("#f1e6d0", "#c94f4f");
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), toon("#fff", { map: floorT })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wallM = toon("#fff", { map: garage ? brickTex() : plasterTex("#f0dfb6") });
  // back wall with a barred window above the bench (bar shadows across the bench)
  windowWall(scene, { axis: "z", at: -2.0, from: -6, to: 6, height: 3.4, win: [-1.5, 0.3, 1.35, 2.45], wallMat: wallM, bars: garage ? 6 : 4, glass: "#fff6dc" });
  const side = new THREE.Mesh(box(0.2, 3.4, 8), wallM); side.position.set(-3.2, 1.7, 1); side.receiveShadow = true; side.castShadow = true; scene.add(side);
  // ceiling stops at the window wall (z = -2)
  const ceil = new THREE.Mesh(box(10, 0.15, 8), toon("#f6efe0")); ceil.position.set(0, 3.45, 2); ceil.castShadow = true; scene.add(ceil);
  ceilingLamp(scene, 0.4, 2.9, 0.2);
  // sun enters through the window -> beam + motes
  const winC = new THREE.Vector3(-0.6, 1.9, -2.0);
  scene.add(lightBeam(winC, sunDir.clone().negate().multiplyScalar(-1), 1.8, 1.1, 6, { stripes: garage ? 6 : 4, stripeAxis: "x", intensity: 0.42 }));
  const motes = dust(new THREE.Vector3(-0.5, 1.6, -1.2), new THREE.Vector3(1.8, 1.2, 1.6), 100, 5);
  scene.add(motes.points);
  // pegboard with tools + labelled shelves of paint cans
  const peg = tex("peg", 512, 256, (g) => { g.fillStyle = "#c9a77a"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#6e5235"; for (let y = 10; y < 256; y += 20) for (let x = 10; x < 512; x += 20) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.strokeStyle = "#2a2a2a"; g.lineWidth = 9; g.lineCap = "round";
    g.beginPath(); g.moveTo(60, 40); g.lineTo(60, 170); g.stroke(); g.fillStyle = "#555"; g.fillRect(36, 30, 50, 22); // hammer
    g.fillStyle = "#c0c4c8"; g.beginPath(); g.moveTo(130, 40); g.lineTo(230, 40); g.lineTo(230, 80); g.lineTo(130, 120); g.fill(); g.fillStyle = "#8b5a2b"; g.fillRect(110, 36, 28, 46); // saw
    g.strokeStyle = "#d62828"; g.beginPath(); g.moveTo(290, 40); g.lineTo(290, 150); g.stroke(); g.strokeStyle = "#999"; g.lineWidth = 5; g.beginPath(); g.moveTo(290, 150); g.lineTo(290, 200); g.stroke(); // screwdriver
    g.strokeStyle = "#ffb703"; g.lineWidth = 12; g.beginPath(); g.arc(400, 110, 50, 0, 7); g.stroke(); g.fillStyle = "#222"; g.font = "bold 20px sans-serif"; g.fillText("TAPE", 378, 116); });
  put(scene, inked(box(2.2, 1.1, 0.04), toon("#fff", { map: peg }), 2.2, false), 1.55, 1.95, -1.88);
  const cans: [string, string][] = [["TITANIUM WHITE", "#f4f1ea"], ["TEMPERA WHITE", "#fdfdfd"], ["CERULEAN", "#3a86ff"], ["CADMIUM RED", "#d62828"], ["OCHRE", "#e9a23b"], ["SAP GREEN", "#2a9d8f"], ["IVORY", "#f2e8cf"], ["LAMP BLACK", "#222"]];
  for (let row = 0; row < 2; row++) {
    const y = 1.05 + row * 0.55 + (garage ? 0.3 : 0);
    const sx = -3.05;
    put(scene, inked(box(0.32, 0.04, 2.6), toon("#fff", { map: woodTex("#a8743f") }), 2.2), sx + 0.16, y, -0.3);
    for (const zz of [-1.4, 0.8]) put(scene, inked(box(0.03, 0.18, 0.03), toon("#777"), 1.2), sx + 0.03, y - 0.1, zz);
    for (let k = 0; k < 7; k++) {
      const [name, col] = cans[(k + row * 3) % cans.length];
      paintCan(scene, sx + 0.15, y + 0.02, -1.4 + k * 0.33, name, col, row === 0 ? 1.15 : 1, Math.PI / 2 + (k % 3 - 1) * 0.2);
    }
  }
  // workbench
  const bench = new THREE.Group();
  put(bench, inked(box(2.6, 0.08, 0.9), toon("#fff", { map: woodTex("#b98048") }), 3), 0, 0.92, 0);
  put(bench, inked(box(2.5, 0.05, 0.85), toon("#8a5a2e"), 2), 0, 0.35, 0);
  for (const lx of [-1.2, 1.2]) for (const lz of [-0.38, 0.38]) put(bench, inked(box(0.07, 0.92, 0.07), toon("#7a4b22"), 1.6), lx, 0.46, lz);
  // cutting mat with ruler marks
  const matT = tex("mat", 1024, 640, (g) => {
    g.fillStyle = "#1f7a5a"; g.fillRect(0, 0, 1024, 640);
    for (let i = 0; i <= 64; i++) { g.strokeStyle = i % 4 === 0 ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.2)"; g.lineWidth = i % 4 === 0 ? 2 : 1; g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, 640); g.stroke(); }
    for (let i = 0; i <= 40; i++) { g.strokeStyle = i % 4 === 0 ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.2)"; g.beginPath(); g.moveTo(0, i * 16); g.lineTo(1024, i * 16); g.stroke(); }
    g.fillStyle = "#e9fff4"; g.font = "bold 18px sans-serif"; for (let i = 1; i < 16; i++) { g.fillText(String(i), i * 64 - 6, 22); g.fillText(String(i), 6, i * 64 + 6 > 630 ? 630 : i * 64 + 6); }
    g.strokeStyle = "rgba(255,255,255,0.4)"; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 640); g.lineTo(640, 0); g.stroke();
    g.font = "bold 22px sans-serif"; g.fillText("45°", 330, 300); g.fillText("SELF-HEALING  •  CM", 760, 620);
  });
  const mat = new THREE.Mesh(box(0.9, 0.006, 0.56), faces(toon("#1f7a5a"), toon("#1f7a5a"), toon("#fff", { map: matT }))); mat.receiveShadow = true; put(bench, mat, -0.55, 0.963, 0.08);
  const rulerT = tex("ruler", 1024, 64, (g) => { g.fillStyle = "#d8dde2"; g.fillRect(0, 0, 1024, 64); g.fillStyle = "#222"; for (let i = 0; i <= 300; i++) { const h = i % 10 === 0 ? 28 : i % 5 === 0 ? 18 : 10; g.fillRect(8 + i * 3.35, 0, 1.5, h); } g.font = "bold 16px sans-serif"; for (let i = 0; i <= 30; i++) g.fillText(String(i), 4 + i * 33.5, 48); });
  const ruler = new THREE.Mesh(box(0.62, 0.004, 0.04), faces(toon("#aab"), toon("#aab"), toon("#fff", { map: rulerT }))); put(bench, ruler, -0.55, 0.969, -0.1, 0.08);
  // typed page with typo on the mat + brush
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.28), toon("#fff", { map: pageTex("bench", true, !!sp.fixed) })); page.rotation.x = -Math.PI / 2; page.rotation.z = -0.25; put(bench, page, -0.7, 0.968, 0.14);
  // kitchen scale with readable dial
  const scaleG = new THREE.Group();
  put(scaleG, inked(box(0.22, 0.09, 0.22), toon("#e9e4da"), 2.2), 0, 0.045, 0);
  put(scaleG, inked(cyl(0.11, 0.11, 0.015, 24), toon("#c0c4c8"), 1.8), 0, 0.1, 0);
  const dialT = tex("scaledial", 256, 256, (g) => { g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.strokeStyle = "#222"; g.fillStyle = "#222"; g.font = "bold 22px sans-serif"; g.textAlign = "center"; for (let i = 0; i <= 20; i++) { const a = -Math.PI * 1.25 + i * (Math.PI * 1.5) / 20; g.lineWidth = i % 5 ? 2 : 5; g.beginPath(); g.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); g.lineTo(128 + Math.cos(a) * (i % 5 ? 100 : 92), 128 + Math.sin(a) * (i % 5 ? 100 : 92)); g.stroke(); if (i % 5 === 0) g.fillText(String(i * 50), 128 + Math.cos(a) * 72, 136 + Math.sin(a) * 72); } g.font = "bold 18px sans-serif"; g.fillText("GRAMS", 128, 190); });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.075, 28), toon("#fff", { map: dialT })); put(scaleG, dial, 0, 0.05, 0.111);
  const needle = new THREE.Mesh(box(0.004, 0.06, 0.002), toon("#d62828")); needle.geometry.translate(0, 0.028, 0); put(scaleG, needle, 0, 0.05, 0.114);
  put(scaleG, inked(new THREE.SphereGeometry(0.1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon("#d8dee4"), 2), 0, 0.2, 0).rotation.x = Math.PI;
  put(bench, scaleG, 0.35, 0.96, -0.2);
  // blender + mixing bowl + funnel + brushes in a jar
  const bl = new THREE.Group();
  put(bl, inked(cyl(0.09, 0.11, 0.16, 20), toon("#e8dccb"), 2), 0, 0.08, 0);
  const jarM = new THREE.MeshToonMaterial({ color: "#d7f0fa", transparent: true, opacity: 0.55 });
  put(bl, inked(cyl(0.085, 0.06, 0.26, 20), jarM, 1.8), 0, 0.29, 0);
  put(bl, new THREE.Mesh(cyl(0.07, 0.058, 0.14, 20), toon("#fbfaf6")), 0, 0.23, 0);
  put(bl, inked(cyl(0.09, 0.09, 0.03, 20), toon("#3a3a3a"), 1.6), 0, 0.435, 0);
  put(bench, bl, 0.95, 0.96, -0.25);
  const bowl = inked(new THREE.SphereGeometry(0.13, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon("#4f86c6"), 2); bowl.rotation.x = Math.PI; put(bench, bowl, 0.95, 1.09, 0.18);
  const milk = new THREE.Mesh(new THREE.CircleGeometry(0.115, 22), toon("#fbfaf6")); milk.rotation.x = -Math.PI / 2; put(bench, milk, 0.95, 1.06, 0.18);
  const brushJar = new THREE.Group(); put(brushJar, inked(cyl(0.05, 0.05, 0.13, 16), jarM, 1.6), 0, 0.065, 0);
  for (let k = 0; k < 4; k++) { const b = inked(cyl(0.006, 0.006, 0.26, 6), toon(["#b5651d", "#e63946", "#2a9d8f", "#b5651d"][k]), 1.2); b.rotation.z = (k - 1.5) * 0.15; put(brushJar, b, (k - 1.5) * 0.015, 0.15, 0); }
  put(bench, brushJar, -1.1, 0.96, -0.3);
  // rows of little bottles being filled
  const nb = garage ? 0 : 6;
  for (let k = 0; k < nb; k++) bottle(bench, 0.0 + k * 0.07, 0.96, 0.3, 1, 1);
  // the pour: a measuring jug tilts and fills the target bottle
  const pourAt = sp.pourAt as number | undefined;
  const jugG = new THREE.Group();
  const jugBody = inked(cyl(0.07, 0.06, 0.16, 20), jarM, 2); put(jugG, jugBody, 0, 0.08, 0);
  const jugMilk = new THREE.Mesh(cyl(0.064, 0.058, 0.1, 20), toon("#fbfaf6")); put(jugG, jugMilk, 0, 0.055, 0);
  const jugHandle = inked(new THREE.TorusGeometry(0.045, 0.01, 8, 16, Math.PI), toon("#d7f0fa"), 1.4); jugHandle.rotation.z = -Math.PI / 2; put(jugG, jugHandle, -0.07, 0.09, 0);
  const pivot = new THREE.Group(); pivot.add(jugG); jugG.position.set(0.0, -0.16, 0);
  put(bench, pivot, -0.12, 1.24, 0.3);
  const target = bottle(bench, 0.0, 0.96, 0.3, 1, 1.3);
  const fillLevel = new THREE.Mesh(cyl(0.029, 0.029, 1, 14), toon("#fbfaf6")); fillLevel.geometry.translate(0, 0.5, 0); put(target, fillLevel, 0, 0.004, 0);
  const stream = new THREE.Mesh(cyl(0.006, 0.009, 1, 10), toon("#fbfaf6", { emissive: 0.15 })); stream.geometry.translate(0, -0.5, 0);
  put(bench, stream, 0.0, 1.2, 0.3);
  const drops = [0, 1, 2, 3].map(() => put(bench, new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), toon("#fbfaf6")), 0, 0, 0));
  // garage: stacks of labelled boxes and a crate of bottles
  if (garage) {
    const r = rand(12);
    for (let i = 0; i < 14; i++) {
      const s2 = 0.42 + r() * 0.1;
      const b = inked(box(s2, s2 * 0.8, s2), toon("#fff", { map: cardboardTex(i % 3 ? "MISTAKE OUT" : "FRAGILE") }), 2.4);
      const col = i % 4, lev = Math.floor(i / 4);
      put(scene, b, 1.6 + (col % 2) * 0.5 + r() * 0.05, s2 * 0.4 + lev * s2 * 0.8, -1.3 + Math.floor(col / 2) * 0.55, (r() - 0.5) * 0.3);
    }
    const crate = new THREE.Group(); put(crate, inked(box(0.7, 0.12, 0.45), toon("#fff", { map: woodTex("#c08a52") }), 2), 0, 0.06, 0);
    const inst = new THREE.InstancedMesh(cyl(0.024, 0.026, 0.09, 10), toon("#f7f5ef"), 54); const caps = new THREE.InstancedMesh(cyl(0.015, 0.015, 0.03, 8), toon("#1d3557"), 54);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 54; i++) { const x = -0.31 + (i % 9) * 0.077, z = -0.19 + Math.floor(i / 9) * 0.076; m4.makeTranslation(x, 0.165, z); inst.setMatrixAt(i, m4); m4.makeTranslation(x, 0.225, z); caps.setMatrixAt(i, m4); }
    crate.add(inst, caps);
    put(bench, crate, 0.1, 0.96, 0.05);
    sign(scene, -1.6, 2.75, -1.88, 1.6, 0.36, "MISTAKE OUT CO.", "#c1121f", "#fff6e0", 0, "bold 60px sans-serif");
  }
  put(scene, bench, -0.3, 0, -1.4);
  plant(scene, 2.2, 0, -1.7, 1.1);
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  const update = (t: number) => {
    motes.update(t);
    if (pourAt === undefined) { pivot.visible = false; stream.visible = false; drops.forEach((d) => (d.visible = false)); fillLevel.scale.y = 0.001; target.visible = !garage; return; }
    const tilt = Math.min(1, Math.max(0, (t - pourAt + 0.4) / 0.5)) * (t < pourAt + 2.6 ? 1 : Math.max(0, 1 - (t - pourAt - 2.6) / 0.4));
    pivot.rotation.z = -tilt * 1.35;
    const flowing = tilt > 0.8;
    stream.visible = flowing;
    stream.scale.set(1, 0.2 + 0.02 * Math.sin(t * 30), 1);
    stream.position.set(0.01 + 0.004 * Math.sin(t * 40), 1.2, 0.3);
    const f = Math.min(1, Math.max(0, (t - pourAt - 0.1) / 2.4));
    fillLevel.scale.y = Math.max(0.001, f * 0.085 * 1.3);
    drops.forEach((d, i) => { const ph = (t * 3 + i * 0.25) % 1; d.visible = flowing; d.position.set(0.02 * Math.sin(i * 2.3 + t * 5), 1.06 + 0.05 * Math.sin(ph * Math.PI), 0.3 + 0.03 * Math.cos(i * 1.7 + t * 4)); });
    needle.rotation.z = -0.9 - 0.4 * Math.sin(t * 0.5);
  };
  return { scene, shadowGroup, update, grade: sp.tint === "golden" ? [1.08, 0.99, 0.86] : [1.03, 1.0, 0.96] };
}

/** Giant macro of a typed page: paint covers the typo; reveal mode shows
 *  pigment grains and light rays bouncing back before they reach the ink. */
export function macro(sp: P): SetBuild {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#2a2233");
  const sunDir = new THREE.Vector3(0.4, -1, -0.3).normalize();
  interiorLights(scene, sunDir, new THREE.Vector3(0, 0, 0), { sunI: 1.5, hemi: 0.85, area: 3 });
  const deskT = woodTex("#8a5a30", "macroDesk");
  const desk = new THREE.Mesh(box(8, 0.1, 8), toon("#fff", { map: deskT })); desk.position.y = -0.06; desk.receiveShadow = true; scene.add(desk);
  // paper as a thick slab with big typed letters (1 unit = ~1 cm of real paper)
  const letters = tex("macroPage", 1024, 1024, (g) => {
    g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 1024, 1024); noiseFill(g, 1024, 1024, 9000, "#b9a98f", 0.04, 0.12, 3, 31);
    for (let i = 0; i < 60; i++) { g.strokeStyle = "rgba(170,150,120,0.12)"; g.lineWidth = 2; g.beginPath(); const y = Math.random() * 1024; g.moveTo(0, y); g.bezierCurveTo(300, y + 20, 700, y - 20, 1024, y + 5); g.stroke(); }
    g.fillStyle = "#1c1c1c"; g.font = "bold 300px Courier New, monospace"; g.textAlign = "center"; g.fillText("r e i", 512, 640);
    g.font = "bold 150px Courier New, monospace"; g.fillStyle = "rgba(28,28,28,0.9)"; g.fillText("rec      ved", 512, 300); g.fillText("the account", 512, 920);
  });
  const paper = new THREE.Mesh(box(3.2, 0.12, 3.2), faces(toon("#f6f0e2"), toon("#f6f0e2"), toon("#fff", { map: letters })));
  paper.position.y = 0.06; paper.receiveShadow = true; scene.add(paper);
  // white paint blob grows over the wrong letters
  const paintAt = sp.paintAt ?? -1;
  const blob = inked(new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), toon("#fbfaf7"), 2.4);
  blob.scale.set(0.001, 0.001, 0.001); blob.position.set(0, 0.12, 0.1); scene.add(blob);
  // brush tip
  const brush = new THREE.Group();
  put(brush, inked(cyl(0.12, 0.12, 1.8, 16), toon("#b5651d"), 2.4), 0, 1.2, 0);
  put(brush, inked(cyl(0.13, 0.13, 0.3, 16), toon("#c0c4c8"), 2), 0, 0.2, 0);
  put(brush, inked(new THREE.ConeGeometry(0.13, 0.4, 16).rotateX(Math.PI), toon("#fbfaf7"), 2), 0, -0.15, 0);
  brush.rotation.z = 0.6; scene.add(brush);
  // pigment grains + light rays (reveal)
  const grains = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 1), toon("#ffffff"), 160);
  const r = rand(77); const m4 = new THREE.Matrix4();
  for (let i = 0; i < 160; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * 0.75; m4.makeTranslation(Math.cos(a) * rr, 0.14 + r() * 0.12, 0.1 + Math.sin(a) * rr * 0.7); grains.setMatrixAt(i, m4); }
  grains.visible = false; scene.add(grains);
  const rays: THREE.Mesh[] = [];
  const rayMat = new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff0b8").multiplyScalar(1.15), transparent: true, opacity: 0.8 });
  const rayPaths: [THREE.Vector3, THREE.Vector3, THREE.Vector3][] = [];
  for (let i = 0; i < 5; i++) {
    const x = -0.5 + i * 0.25;
    const hit = new THREE.Vector3(x, 0.22 + (i % 2) * 0.05, 0.1 + (i - 2) * 0.05);
    rayPaths.push([new THREE.Vector3(x - 1.6, 2.4, hit.z - 0.4), hit, new THREE.Vector3(x + 0.9 + (i % 3) * 0.3, 2.3, hit.z + 0.6)]);
    for (let k = 0; k < 2; k++) { const ray = new THREE.Mesh(cyl(0.018, 0.018, 1, 8), rayMat); ray.geometry.translate(0, 0.5, 0); scene.add(ray); rays.push(ray); }
  }
  const rayAt = sp.raysAt as number | undefined;
  const setSeg = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, f: number) => {
    const dir = b.clone().sub(a); const L = dir.length() * Math.max(0.001, f);
    m.position.copy(a); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  };
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  const update = (t: number) => {
    const p = paintAt < 0 ? (sp.painted ? 1 : 0) : Math.min(1, Math.max(0, (t - paintAt) / 1.6));
    const e = 1 - Math.pow(1 - p, 3);
    blob.scale.set(Math.max(0.001, 0.95 * e), Math.max(0.001, 0.09 * e), Math.max(0.001, 0.55 * e));
    brush.visible = paintAt >= 0 && t > paintAt - 0.6 && t < paintAt + 2.2;
    brush.position.set(-0.6 + 1.2 * Math.min(1, Math.max(0, (t - paintAt) / 1.6)) + 0.05 * Math.sin(t * 9), 0.45, 0.1);
    grains.visible = rayAt !== undefined && t > rayAt - 0.2;
    rays.forEach((m, i) => {
      const path = rayPaths[Math.floor(i / 2)], k = i % 2;
      if (rayAt === undefined || t < rayAt) { m.visible = false; return; }
      const local = t - rayAt - Math.floor(i / 2) * 0.12;
      const f1 = Math.min(1, Math.max(0, local / 0.6)), f2 = Math.min(1, Math.max(0, (local - 0.6) / 0.6));
      m.visible = k === 0 ? f1 > 0 : f2 > 0;
      if (k === 0) setSeg(m, path[0], path[1], f1); else setSeg(m, path[1], path[2], f2);
    });
  };
  return { scene, shadowGroup, update, grade: [1.04, 1.0, 0.97] };
}

// shared with sets3.ts
export { rand, box, cyl, put, faces, noiseFill, woodTex, checkerTex, plasterTex, sign, wallClock, windowWall, interiorLights, ceilingLamp, plant, fileCabinet, bottle, deskLamp, shadeHex };
