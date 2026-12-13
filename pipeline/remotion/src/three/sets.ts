// Procedural toon sets. Each builder returns a scene plus an update(t) for
// anything that moves (bar falling, crowd bobbing, flags, clouds). All state
// is derived from t so frames can be rendered in any order.
import * as THREE from "three";
import { inked, toon } from "./engine";
import { worldFromParams } from "../actors";
import { macro, office, workshop } from "./sets2";
import { lab, molecules, studio } from "./sets3";

export interface SetBuild {
  scene: THREE.Scene;
  update: (t: number) => void;
  grade?: [number, number, number];
  shadowGroup: THREE.Group; // where character blob shadows go
}

type P = Record<string, any>;

// ------------------------------------------------------------------ helpers

function rand(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (r1: number, r2: number, h: number, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s);
const sph = (r: number, s = 14) => new THREE.IcosahedronGeometry(r, 2);
void sph;

function add(parent: THREE.Object3D, o: THREE.Object3D, x = 0, y = 0, z = 0, ry = 0) {
  o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o;
}

function sky(scene: THREE.Scene, top: string, horizon: string, sunDir: THREE.Vector3) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: { value: new THREE.Color(top) }, horizon: { value: new THREE.Color(horizon) }, sun: { value: sunDir.clone().normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 top; uniform vec3 horizon; uniform vec3 sun;
      void main(){ float h = clamp(vDir.y, 0.0, 1.0); vec3 c = mix(horizon, top, pow(h, 0.55));
        float s = max(dot(normalize(vDir), sun), 0.0); c += vec3(1.0,0.9,0.7) * (pow(s, 60.0)*0.6 + pow(s, 8.0)*0.12);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), mat);
  m.renderOrder = -1;
  scene.add(m);
}

function lights(scene: THREE.Scene, opt: { sun?: string; sunI?: number; skyC?: string; ground?: string; hemiI?: number; pos?: [number, number, number]; area?: number } = {}) {
  const hemi = new THREE.HemisphereLight(opt.skyC ?? "#cfe8ff", opt.ground ?? "#8aa86a", opt.hemiI ?? 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(opt.sun ?? "#fff0d8", opt.sunI ?? 2.1);
  sun.position.set(...(opt.pos ?? [9, 16, 7]));
  sun.castShadow = true;
  const a = opt.area ?? 16;
  sun.shadow.camera.left = -a; sun.shadow.camera.right = a; sun.shadow.camera.top = a; sun.shadow.camera.bottom = -a;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  scene.add(sun.target);
  return sun;
}

function grass(scene: THREE.Scene, size = 260, a = "#7cc45a", b = "#72b951") {
  const tex = canvasTex(256, 256, (g) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 32, 256, 32); }
    const r = rand(3);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(40,90,30,${0.08 + r() * 0.1})`; g.fillRect(r() * 256, r() * 256, 2, 5); }
  }, [size / 16, size / 16]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), toon("#ffffff", { map: tex }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  scene.add(m);
}

function tree(parent: THREE.Object3D, x: number, z: number, s = 1, seed = 1, color = "#4f9d48") {
  const g = new THREE.Group();
  const r = rand(seed);
  add(g, inked(cyl(0.16 * s, 0.24 * s, 2.2 * s, 8), toon("#7a4e2d"), 2.2), 0, 1.1 * s, 0);
  const n = 4 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const rr = (0.8 + r() * 0.6) * s;
    const leaf = inked(new THREE.IcosahedronGeometry(rr, 1), toon(i % 2 ? color : new THREE.Color(color).offsetHSL(0.02, 0, 0.06).getStyle()), 2.6);
    add(g, leaf, (r() - 0.5) * 1.4 * s, (2.4 + r() * 1.3) * s, (r() - 0.5) * 1.2 * s);
    leaf.rotation.set(r() * 3, r() * 3, 0);
  }
  add(parent, g, x, 0, z);
  return g;
}

function cloud(parent: THREE.Object3D, x: number, y: number, z: number, s: number, seed: number) {
  const g = new THREE.Group();
  const r = rand(seed);
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry((1.2 + r() * 1.3) * s, 2), toon("#ffffff", { emissive: 0.25 }));
    m.position.set((i - 2.5) * 1.3 * s, r() * 0.9 * s, (r() - 0.5) * s);
    m.scale.y = 0.7;
    g.add(m);
  }
  add(parent, g, x, y, z);
  return g;
}

function hills(scene: THREE.Scene, colors = ["#8fc97a", "#a6d38e", "#7fb6a0"], dist = 120) {
  const r = rand(11);
  for (let i = 0; i < 9; i++) {
    const a = -1.2 + i * 0.3 + r() * 0.1;
    const m = new THREE.Mesh(new THREE.SphereGeometry(30 + r() * 25, 24, 12), toon(colors[i % colors.length]));
    m.scale.y = 0.35 + r() * 0.2;
    m.position.set(Math.sin(a) * dist, -4, -Math.cos(a) * dist);
    scene.add(m);
  }
}

function fog(scene: THREE.Scene, color: string, near = 35, far = 240) {
  scene.fog = new THREE.Fog(color, near, far);
}

// --------------------------------------------------------------- high jump

function stripeTex(a: string, b: string, n = 8) {
  return canvasTex(256, 16, (g) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect((i * 256) / n, 0, 256 / n + 1, 16); } });
}

function highJump(scene: THREE.Scene, sp: P) {
  const w = worldFromParams(sp);
  const g = new THREE.Group();
  scene.add(g);
  const H = w.barHeight;
  // standards
  for (const z of [-2.15, 2.15]) {
    add(g, inked(box(0.12, H + 0.5, 0.12), toon("#f4f4f4"), 2.6), 0, (H + 0.5) / 2, z);
    add(g, inked(box(0.5, 0.06, 0.5), toon("#3a3a3a"), 2.2), 0, 0.03, z);
    // measuring marks
    for (let k = 0; k < Math.floor((H + 0.4) / 0.25); k++) add(g, new THREE.Mesh(box(0.13, 0.015, 0.13), toon("#d62828")), 0, 0.25 * (k + 1), z);
    add(g, inked(box(0.1, 0.04, 0.1), toon("#ffd166"), 1.6), 0.05, H - 0.04, z);
  }
  const barTex = stripeTex("#ffffff", "#e63946", 10);
  const bar = inked(new THREE.CylinderGeometry(0.03, 0.03, 4.3, 12), toon("#ffffff", { map: barTex }), 2.4);
  bar.rotation.x = Math.PI / 2;
  const barG = new THREE.Group();
  barG.add(bar);
  add(g, barG, 0, H, 0);
  // landing pit
  const pitW = w.pitX1 - w.pitX0;
  if ((sp.pit ?? "foam") === "sand") {
    add(g, inked(box(pitW + 0.3, 0.1, w.pitZ * 2 + 0.3), toon("#8b5a2b"), 2.4), w.pitX0 + pitW / 2, 0.05, 0);
    add(g, inked(box(pitW, 0.13, w.pitZ * 2), toon("#e9c46a"), 2.0), w.pitX0 + pitW / 2, 0.065, 0);
    const r = rand(5);
    for (let i = 0; i < 14; i++) add(g, new THREE.Mesh(new THREE.SphereGeometry(0.12 + r() * 0.12, 8, 6), toon("#ddb85e")), w.pitX0 + r() * pitW, 0.1, (r() - 0.5) * w.pitZ * 1.8);
  } else {
    const mt = w.matTop;
    add(g, inked(box(pitW, mt - 0.08, w.pitZ * 2), toon("#2b6cd4"), 3.0), w.pitX0 + pitW / 2, (mt - 0.08) / 2, 0);
    add(g, inked(box(pitW + 0.05, 0.1, w.pitZ * 2 + 0.05), toon("#3d85f0"), 2.4), w.pitX0 + pitW / 2, mt - 0.05, 0);
    // seams + logo strip
    for (let k = 1; k < 3; k++) add(g, new THREE.Mesh(box(0.03, 0.02, w.pitZ * 2), toon("#1e4fa3")), w.pitX0 + (pitW * k) / 3, mt + 0.001, 0);
    add(g, new THREE.Mesh(box(pitW, 0.12, 0.02), toon("#ffffff")), w.pitX0 + pitW / 2, mt * 0.55, w.pitZ + 0.011);
  }
  const fallAt = sp.barFallAt as number | undefined;
  const update = (t: number) => {
    if (fallAt === undefined || t < fallAt) { barG.position.set(0, H, 0); barG.rotation.set(0, 0, 0); return; }
    const dt = t - fallAt;
    const floor = w.matTop + 0.04;
    const drop = H - floor;
    const tFall = Math.sqrt((2 * drop) / 9.8);
    let y: number;
    if (dt < tFall) y = H - 0.5 * 9.8 * dt * dt;
    else { const b = dt - tFall; y = floor + Math.max(0, 0.18 * Math.sin(b * 9) * Math.exp(-b * 5)); }
    barG.position.set(Math.min(0.5, dt * 0.9), y, 0);
    barG.rotation.set(0.12 * Math.min(1, dt * 2), 0, 0.2 * Math.min(1, dt * 3));
  };
  return { update };
}

function bleachers(parent: THREE.Object3D, x: number, z: number, len: number, rows: number, seed: number, crowd = 0.6) {
  const g = new THREE.Group();
  for (let i = 0; i < rows; i++) {
    add(g, inked(box(len, 0.4 * (i + 1), 0.7), toon(i % 2 ? "#b8c0c8" : "#a9b2bb"), 2.0), 0, 0.2 * (i + 1), -i * 0.7);
    add(g, inked(box(len, 0.07, 0.35), toon("#d9dde2"), 1.6), 0, 0.4 * (i + 1) + 0.035, -i * 0.7 + 0.1);
  }
  const r = rand(seed);
  const cols = ["#e63946", "#457b9d", "#f4a261", "#2a9d8f", "#ffb703", "#8338ec", "#fb8500", "#06d6a0"];
  const n = Math.floor(rows * len * 1.3 * crowd);
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.32, 3, 8), toon("#ffffff"), n);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 10, 8), toon("#f1c27d"), n);
  const m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const row = Math.floor(r() * rows);
    const px = (r() - 0.5) * (len - 0.4), py = 0.4 * (row + 1) + 0.33, pz = -row * 0.7 - 0.05;
    m.makeTranslation(px, py, pz); body.setMatrixAt(i, m); body.setColorAt(i, new THREE.Color(cols[Math.floor(r() * cols.length)]));
    m.makeTranslation(px, py + 0.38, pz); head.setMatrixAt(i, m);
    head.setColorAt(i, new THREE.Color(["#f1c27d", "#c68642", "#8d5524", "#ffdbac", "#e0ac69"][Math.floor(r() * 5)]));
  }
  body.castShadow = true;
  g.add(body, head);
  add(parent, g, x, 0, z);
  return g;
}

function fence(parent: THREE.Object3D, x0: number, x1: number, z: number) {
  const g = new THREE.Group();
  for (let x = x0; x <= x1; x += 2.5) add(g, inked(cyl(0.04, 0.04, 1.3, 6), toon("#9aa3ab"), 1.6), x, 0.65, z);
  add(g, inked(box(x1 - x0, 0.04, 0.04), toon("#9aa3ab"), 1.4), (x0 + x1) / 2, 1.28, z);
  const mesh = canvasTex(64, 64, (g2) => { g2.strokeStyle = "rgba(120,130,140,0.9)"; g2.lineWidth = 3; for (let i = -64; i < 128; i += 16) { g2.beginPath(); g2.moveTo(i, 0); g2.lineTo(i + 64, 64); g2.stroke(); g2.beginPath(); g2.moveTo(i + 64, 0); g2.lineTo(i, 64); g2.stroke(); } }, [(x1 - x0) / 0.6, 2]);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 1.25), new THREE.MeshToonMaterial({ map: mesh, transparent: true, alphaTest: 0.3, gradientMap: undefined, side: THREE.DoubleSide }));
  add(g, m, (x0 + x1) / 2, 0.65, z);
  parent.add(g);
}

function trackStraight(parent: THREE.Object3D, z: number, x0: number, x1: number, lanes = 6) {
  const width = lanes * 1.22;
  const tex = canvasTex(64, 512, (g) => {
    g.fillStyle = "#c8553d"; g.fillRect(0, 0, 64, 512);
    g.fillStyle = "#f6f1e9"; for (let i = 0; i <= lanes; i++) g.fillRect(0, Math.min(509, (i * 512) / lanes - 2), 64, 4);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, width), toon("#ffffff", { map: tex }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  add(parent, m, (x0 + x1) / 2, 0.012, z);
}

function apron(parent: THREE.Object3D, color = "#c8553d") {
  const m = new THREE.Mesh(new THREE.CircleGeometry(7.5, 48), toon(color));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.scale.set(1.25, 1, 1);
  add(parent, m, -2.5, 0.008, 0.2);
}

function school(parent: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group();
  const win = canvasTex(512, 256, (c) => {
    c.fillStyle = "#c96b4b"; c.fillRect(0, 0, 512, 256);
    c.fillStyle = "rgba(0,0,0,0.08)"; for (let y = 0; y < 256; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 512; x += 16) c.fillRect(x, y, 15, 7);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) {
      c.fillStyle = "#f5f0e1"; c.fillRect(20 + i * 62, 40 + r * 110, 44, 64);
      c.fillStyle = "#8ecae6"; c.fillRect(24 + i * 62, 44 + r * 110, 36, 56);
      c.fillStyle = "#f5f0e1"; c.fillRect(40 + i * 62, 44 + r * 110, 4, 56);
    }
  });
  add(g, inked(box(30, 8, 8), [toon("#c96b4b", { map: win }), toon("#c96b4b", { map: win }), toon("#8d99ae"), toon("#c96b4b"), toon("#c96b4b", { map: win }), toon("#c96b4b", { map: win })] as any, 3), 0, 4, 0);
  add(g, inked(box(31, 0.6, 9), toon("#6c757d"), 2.5), 0, 8.3, 0);
  add(g, inked(box(4, 5, 0.4), toon("#f5f0e1"), 2.5), 0, 2.5, 4.1);
  add(g, inked(cyl(0.05, 0.05, 6, 6), toon("#ced4da"), 1.5), 12, 11, 2);
  const flag = new THREE.Mesh(box(1.6, 1.0, 0.03), toon("#2a9d8f"));
  add(g, flag, 12.8, 13.4, 2);
  add(parent, g, x, 0, z);
}

// ------------------------------------------------------------------- crowd

function stadiumBowl(scene: THREE.Scene, sp: P, palette: string[]) {
  const pts: THREE.Vector2[] = [];
  const R0 = 42, steps = 14;
  pts.push(new THREE.Vector2(R0 - 0.5, 0));
  for (let i = 0; i < steps; i++) {
    const r = R0 + i * 2.0, y = 1.5 + i * 1.15;
    pts.push(new THREE.Vector2(r, y), new THREE.Vector2(r + 2.0, y));
  }
  pts.push(new THREE.Vector2(R0 + steps * 2.0 + 1, 0));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 120), toon("#c9ccd1"));
  bowl.material = toon("#c9ccd1"); (bowl.material as THREE.Material).side = THREE.DoubleSide;
  bowl.receiveShadow = true;
  scene.add(bowl);
  // front wall with banner stripes
  const ban = canvasTex(1024, 64, (g) => { for (let i = 0; i < 32; i++) { g.fillStyle = palette[i % palette.length]; g.fillRect(i * 32, 0, 32, 64); } g.fillStyle = "rgba(255,255,255,0.9)"; g.font = "bold 36px sans-serif"; for (let i = 0; i < 6; i++) g.fillText("★", 60 + i * 170, 46); }, [6, 1]);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R0 - 0.4, R0 - 0.4, 1.5, 120, 1, true), toon("#ffffff", { map: ban }));
  (wall.material as THREE.Material).side = THREE.DoubleSide;
  wall.position.y = 0.75;
  scene.add(wall);
  // crowd
  const density = sp.crowd ?? 1;
  const r = rand(21);
  const per = [] as [number, number, number, number][];
  for (let i = 0; i < steps; i++) {
    const rr = R0 + i * 2.0 + 0.9, y = 1.5 + i * 1.15;
    const n = Math.floor(((2 * Math.PI * rr) / 0.75) * density);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r() * 0.01;
      per.push([Math.sin(a) * rr, y, Math.cos(a) * rr, r()]);
    }
  }
  const body = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.28, 0.4, 2, 6), toon("#ffffff"), per.length);
  const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), toon("#ffffff"), per.length);
  const skins = ["#f1c27d", "#c68642", "#8d5524", "#ffdbac", "#e0ac69"];
  per.forEach((p, i) => {
    body.setColorAt(i, new THREE.Color(palette[Math.floor(p[3] * 977) % palette.length]));
    head.setColorAt(i, new THREE.Color(skins[Math.floor(p[3] * 131) % skins.length]));
  });
  const m = new THREE.Matrix4();
  const update = (t: number) => {
    per.forEach((p, i) => {
      const bob = Math.max(0, Math.sin(t * (5 + p[3] * 3) + p[3] * 40)) * 0.18 * (p[3] > 0.55 ? 1 : 0.3);
      m.makeTranslation(p[0], p[1] + 0.45 + bob, p[2]); body.setMatrixAt(i, m);
      m.makeTranslation(p[0], p[1] + 1.0 + bob, p[2]); head.setMatrixAt(i, m);
    });
    body.instanceMatrix.needsUpdate = true; head.instanceMatrix.needsUpdate = true;
  };
  update(0);
  scene.add(body, head);
  // roof canopy over the back third
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(R0 + steps * 2 + 2, R0 + steps * 2 - 6, 1.2, 120, 1, true, Math.PI * 0.75, Math.PI * 0.5), toon("#e9ecef"));
  (roof.material as THREE.Material).side = THREE.DoubleSide;
  roof.position.y = 1.5 + steps * 1.15 + 5;
  scene.add(roof);
  // floodlight towers
  for (const a of [0.7, 2.45, 3.85, 5.6]) {
    const R = R0 + steps * 2 + 3;
    const tw = new THREE.Group();
    add(tw, new THREE.Mesh(cyl(0.6, 0.9, 34, 8), toon("#adb5bd")), 0, 17, 0);
    add(tw, inked(box(6, 3.5, 0.8), toon("#f8f9fa"), 2.0), 0, 35, 0);
    add(scene, tw, Math.sin(a) * R, 0, Math.cos(a) * R, a);
  }
  return { update };
}

function trackRing(scene: THREE.Scene, rIn = 26, rOut = 34) {
  const ring = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 128, 1), toon("#c8553d"));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.receiveShadow = true;
  scene.add(ring);
  for (let i = 0; i <= 6; i++) {
    const r = rIn + ((rOut - rIn) * i) / 6;
    const l = new THREE.Mesh(new THREE.RingGeometry(r - 0.04, r + 0.04, 160, 1), toon("#f6f1e9"));
    l.rotation.x = -Math.PI / 2; l.position.y = 0.014;
    scene.add(l);
  }
}

function flags(scene: THREE.Scene, R: number, y: number, colors: string[]) {
  const list: THREE.Mesh[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const g = new THREE.Group();
    add(g, new THREE.Mesh(cyl(0.06, 0.06, 6, 6), toon("#dee2e6")), 0, 3, 0);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3, 8, 1), toon(colors[i % colors.length]));
    (f.material as THREE.Material).side = THREE.DoubleSide;
    f.position.set(1.1, 5.3, 0);
    g.add(f); list.push(f);
    add(scene, g, Math.sin(a) * R, y, Math.cos(a) * R, a + Math.PI / 2);
  }
  return (t: number) => list.forEach((f, i) => { f.rotation.y = Math.sin(t * 2 + i) * 0.35; });
}

function scoreboard(scene: THREE.Scene, sp: P, x: number, z: number) {
  const h = (sp.barHeight ?? 2.24).toFixed(2);
  const tex = canvasTex(512, 256, (g) => {
    g.fillStyle = "#111827"; g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#ffd166"; g.font = "bold 54px sans-serif"; g.fillText("HIGH JUMP", 28, 80);
    g.fillStyle = "#06d6a0"; g.font = "bold 110px monospace"; g.fillText(`${h} m`, 28, 210);
  });
  const sb = inked(box(14, 7, 1), [toon("#343a40"), toon("#343a40"), toon("#343a40"), toon("#343a40"), toon("#ffffff", { map: tex, emissive: 0.0 }), toon("#343a40")] as any, 3);
  add(scene, sb, x, 22, z);
  add(scene, inked(box(1, 18, 1), toon("#495057"), 2), x, 9, z);
}

// --------------------------------------------------------------------- sets

function schoolField(sp: P): SetBuild {
  const scene = new THREE.Scene();
  const sunDir = new THREE.Vector3(0.5, 0.55, -1);
  const tint = sp.tint;
  sky(scene, tint === "reveal" ? "#5a8fd6" : "#5aa7f0", tint === "reveal" ? "#d7e6f5" : "#e8f4ff", sunDir);
  fog(scene, "#dcebf7", 40, 220);
  lights(scene, { pos: [8, 15, 9] });
  grass(scene);
  hills(scene);
  apron(scene);
  trackStraight(scene, -10, -60, 60);
  fence(scene, -30, 30, -14.5);
  bleachers(scene, -6, -16, 16, 6, 7, sp.crowd ?? 0.5);
  bleachers(scene, 14, -16, 12, 5, 9, sp.crowd ?? 0.4);
  school(scene, 4, -34);
  const r = rand(4);
  for (let i = 0; i < 16; i++) tree(scene, -40 + i * 5.3 + r() * 2, -22 - r() * 8, 1 + r() * 0.5, i + 3);
  for (let i = 0; i < 6; i++) tree(scene, -18 + i * 7 + r() * 3, 14 + r() * 6, 1.1 + r() * 0.4, i + 40, "#5fae52");
  const clouds = [cloud(scene, -30, 32, -90, 3, 1), cloud(scene, 20, 40, -110, 4, 2), cloud(scene, 55, 30, -80, 2.6, 3), cloud(scene, -60, 45, -120, 3.5, 4)];
  // details: kit bag, water bottle, cones, rake for the sand
  add(scene, inked(new THREE.CapsuleGeometry(0.25, 0.6, 4, 8).rotateZ(Math.PI / 2), toon("#e76f51"), 2.4), -2.2, 0.25, -2.6);
  add(scene, inked(cyl(0.05, 0.05, 0.25, 10), toon("#48cae4"), 1.6), -1.8, 0.125, -2.4);
  for (let i = 0; i < 5; i++) add(scene, inked(new THREE.ConeGeometry(0.14, 0.32, 10), toon("#ff9f1c"), 1.8), -6 + i * 1.2, 0.16, 2.9);
  const hj = highJump(scene, sp);
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  const update = (t: number) => { hj.update(t); clouds.forEach((c, i) => (c.position.x += 0)); clouds.forEach((c, i) => { c.position.x = c.userData.x0 ?? (c.userData.x0 = c.position.x); c.position.x = c.userData.x0 + t * (0.4 + i * 0.1); }); };
  return { scene, update, shadowGroup, grade: tint === "reveal" ? [0.95, 1.0, 1.08] : undefined };
}

function stadium(sp: P): SetBuild {
  const scene = new THREE.Scene();
  const golden = sp.tint === "golden";
  const sunDir = golden ? new THREE.Vector3(0.2, 0.18, -1) : new THREE.Vector3(0.4, 0.6, -1);
  sky(scene, golden ? "#5d7fc9" : "#4d9de8", golden ? "#ffd9a0" : "#e4f1ff", sunDir);
  fog(scene, golden ? "#f3d9b5" : "#dbe9f6", 50, 260);
  lights(scene, golden ? { sun: "#ffc98a", sunI: 2.4, pos: [6, 7, -12], skyC: "#ffe2bd", hemiI: 1.2 } : { pos: [8, 16, 8] });
  const pal = sp.palette === "college" ? ["#d00000", "#ffba08", "#3f88c5", "#f8f9fa", "#032b43"] : ["#e63946", "#ffb703", "#219ebc", "#06d6a0", "#ff006e", "#8338ec", "#fb8500", "#f1faee"];
  grass(scene, 90, "#6fbf55", "#63b34b");
  const outer = new THREE.Mesh(new THREE.RingGeometry(34, 42, 96, 1), toon("#7a8a7a"));
  outer.rotation.x = -Math.PI / 2; outer.position.y = 0.005; scene.add(outer);
  trackRing(scene);
  apron(scene);
  const bowl = stadiumBowl(scene, sp, pal);
  hills(scene, ["#a9b8c9", "#b7c4d4", "#9fb0c4"], 170);
  let flagUpd = (_t: number) => {};
  if (sp.flags) flagUpd = flags(scene, 41, 0, pal);
  scoreboard(scene, sp, 6, -40);
  // officials' table and camera crew platform for detail
  add(scene, inked(box(2.4, 0.8, 0.9), toon("#f8f9fa"), 2.4), -4.5, 0.4, -3.2);
  add(scene, inked(box(0.5, 0.35, 0.05), toon("#264653"), 1.6), -4.8, 0.98, -3.0);
  add(scene, inked(cyl(0.05, 0.05, 1.6, 8), toon("#adb5bd"), 1.6), 5.5, 0.8, -3.5);
  add(scene, inked(box(0.5, 0.35, 0.3), toon("#212529"), 1.8), 5.5, 1.7, -3.5);
  const clouds = [cloud(scene, -40, 55, -150, 5, 6), cloud(scene, 30, 62, -170, 6, 7), cloud(scene, 80, 50, -140, 4, 8)];
  const hj = highJump(scene, sp);
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  const update = (t: number) => { hj.update(t); bowl.update(t); flagUpd(t); clouds.forEach((c, i) => { c.userData.x0 ??= c.position.x; c.position.x = c.userData.x0 + t * 0.6 * (i + 1); }); };
  return { scene, update, shadowGroup, grade: golden ? [1.08, 0.99, 0.88] : undefined };
}

function townStreet(sp: P): SetBuild {
  const scene = new THREE.Scene();
  sky(scene, "#5aa7f0", "#eef6ff", new THREE.Vector3(-0.5, 0.6, -1));
  fog(scene, "#e3eef8", 35, 200);
  lights(scene, { pos: [-6, 14, 10], ground: "#b5a48a" });
  hills(scene, ["#8fc97a", "#7fb6a0", "#a6d38e"], 110);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 9), toon("#55595f"));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.0, 7.5); scene.add(road);
  for (let x = -60; x < 60; x += 4) add(scene, new THREE.Mesh(box(2, 0.01, 0.15), toon("#f6e27f")), x, 0.006, 7.5);
  const walk = canvasTex(128, 128, (g) => { g.fillStyle = "#d9d4cc"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#b9b2a6"; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); }, [100, 3]);
  const sw = new THREE.Mesh(box(200, 0.15, 6), toon("#ffffff", { map: walk }));
  sw.position.set(0, 0.075, 0); sw.receiveShadow = true; scene.add(sw);
  add(scene, new THREE.Mesh(box(200, 0.16, 0.25), toon("#bdb6aa")), 0, 0.08, 3.0);
  const grassBack = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), toon("#86c46b"));
  grassBack.rotation.x = -Math.PI / 2; grassBack.position.set(0, -0.02, -60); scene.add(grassBack);
  // storefronts
  const shops = [["BAKERY", "#f4a261", "#e76f51"], ["HARDWARE", "#90be6d", "#2a9d8f"], ["DINER", "#8ecae6", "#e63946"], ["BOOKS", "#e9c46a", "#6d597a"], ["BARBER", "#f1faee", "#1d3557"], ["CINEMA", "#ffafcc", "#7b2cbf"]];
  shops.forEach(([name, wall, trim], i) => {
    const g = new THREE.Group();
    const h = 6 + (i % 3) * 1.4;
    const facade = canvasTex(256, 256, (c) => {
      c.fillStyle = wall; c.fillRect(0, 0, 256, 256);
      c.fillStyle = "#f8f9fa"; for (let k = 0; k < 3; k++) c.fillRect(24 + k * 76, 24, 56, 60);
      c.fillStyle = "#a8dadc"; for (let k = 0; k < 3; k++) c.fillRect(30 + k * 76, 30, 44, 48);
    });
    add(g, inked(box(7.6, h, 4), [toon(wall), toon(wall), toon("#8d99ae"), toon(wall), toon("#ffffff", { map: facade }), toon(wall)] as any, 3), 0, h / 2, 0);
    add(g, inked(box(7.8, 0.4, 4.2), toon(trim), 2.4), 0, h + 0.2, 0);
    // big shop window + door
    add(g, inked(box(4.2, 2.2, 0.1), toon("#bde0fe"), 2.4), -1.2, 1.5, 2.02);
    add(g, inked(box(1.3, 2.5, 0.1), toon(trim), 2.4), 2.4, 1.25, 2.02);
    const sign = canvasTex(512, 96, (c) => { c.fillStyle = trim; c.fillRect(0, 0, 512, 96); c.fillStyle = "#fff"; c.font = "bold 64px sans-serif"; c.textAlign = "center"; c.fillText(name, 256, 72); });
    add(g, inked(box(5.5, 0.9, 0.15), [toon(trim), toon(trim), toon(trim), toon(trim), toon("#ffffff", { map: sign }), toon(trim)] as any, 2.2), 0, 3.4, 2.1);
    const awn = canvasTex(256, 32, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? "#ffffff" : trim; c.fillRect(k * 32, 0, 32, 32); } });
    const aw = inked(box(7.2, 0.12, 1.6), toon("#ffffff", { map: awn }), 2.2);
    aw.rotation.x = 0.35; add(g, aw, 0, 2.9, 2.8);
    add(scene, g, -19 + i * 7.8, 0.15, -5);
  });
  // newsstand with today's mocking headline
  const headline = String(sp.headline ?? "EXTRA! EXTRA!");
  const front = canvasTex(512, 640, (c) => {
    c.fillStyle = "#f4f1e8"; c.fillRect(0, 0, 512, 640);
    c.fillStyle = "#111"; c.font = "bold 46px serif"; c.textAlign = "center"; c.fillText("THE VALLEY DAILY", 256, 62);
    c.fillRect(20, 78, 472, 4); c.fillRect(20, 88, 472, 2);
    c.font = "bold 66px sans-serif";
    const words = headline.split(" "); let line = "", y = 165;
    for (const w of words) { const test = line ? line + " " + w : w; if (c.measureText(test).width > 460) { c.fillText(line, 256, y); line = w; y += 72; } else line = test; }
    c.fillText(line, 256, y);
    c.fillStyle = "#cfcac0"; c.fillRect(40, y + 30, 230, 200);
    c.strokeStyle = "#111"; c.lineWidth = 5; c.beginPath(); c.arc(150, y + 110, 26, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(70, y + 190); c.quadraticCurveTo(150, y + 120, 240, y + 200); c.stroke();
    c.fillStyle = "#777"; for (let k = 0; k < 9; k++) c.fillRect(290, y + 40 + k * 22, 180, 8);
    for (let k = 0; k < 4; k++) c.fillRect(40, y + 250 + k * 22, 430, 8);
  });
  const ns = new THREE.Group();
  add(ns, inked(box(2.6, 2.4, 1.4), toon("#2a9d8f"), 3), 0, 1.2, 0);
  add(ns, inked(box(3.0, 0.2, 1.8), toon("#e76f51"), 2.4), 0, 2.5, 0.1);
  const board = inked(new THREE.PlaneGeometry(1.5, 1.9), toon("#ffffff", { map: front }), 2.4, false);
  add(ns, board, 0, 1.35, 0.72);
  const r = rand(9);
  for (let k = 0; k < 6; k++) add(ns, inked(box(0.5, 0.06, 0.35), toon("#f4f1e8"), 1.4), -1.05 + (k % 2) * 2.1, 0.6 + Math.floor(k / 2) * 0.35, 0.55);
  void r;
  add(scene, ns, 1.3, 0.15, -0.4, -0.25);
  // street furniture
  for (const x of [-9, 6, 14]) {
    const lp = new THREE.Group();
    add(lp, inked(cyl(0.07, 0.1, 4.2, 8), toon("#2b2d42"), 2), 0, 2.1, 0);
    add(lp, inked(new THREE.SphereGeometry(0.28, 12, 8), toon("#fff3b0", { emissive: 0.4 }), 2), 0, 4.3, 0);
    add(scene, lp, x, 0.15, 2.4);
  }
  tree(scene, -5, 2.0, 0.8, 31); tree(scene, 10, 2.0, 0.85, 32);
  add(scene, inked(box(0.6, 0.9, 0.6), toon("#264653"), 2.2), -2.6, 0.6, 2.2);
  // parked car
  const car = new THREE.Group();
  add(car, inked(box(4.2, 0.9, 1.9), toon("#e63946"), 3), 0, 0.75, 0);
  add(car, inked(box(2.4, 0.75, 1.7), toon("#f1faee"), 2.6), -0.2, 1.5, 0);
  for (const [x, z] of [[-1.4, 0.95], [1.4, 0.95], [-1.4, -0.95], [1.4, -0.95]]) { const w = inked(cyl(0.38, 0.38, 0.25, 16), toon("#222"), 2); w.rotation.x = Math.PI / 2; add(car, w, x, 0.38, z); }
  add(scene, car, -7.5, 0, 4.4);
  const clouds = [cloud(scene, -25, 30, -80, 3, 11), cloud(scene, 25, 36, -100, 3.6, 12)];
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  const update = (t: number) => clouds.forEach((c, i) => { c.userData.x0 ??= c.position.x; c.position.x = c.userData.x0 + t * 0.5 * (i + 1); });
  return { scene, update, shadowGroup };
}

function classroom(sp: P): SetBuild {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f2e8d5");
  lights(scene, { pos: [-8, 9, 6], skyC: "#fff4e0", ground: "#9c7b5b", hemiI: 1.5, sunI: 1.6, area: 10 });
  const floorTex = canvasTex(256, 256, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#c99a6a" : "#bf8f5f"; g.fillRect(0, i * 32, 256, 32); g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect((i * 97) % 256, i * 32, 3, 32); } }, [8, 8]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), toon("#ffffff", { map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wallM = toon("#f3dfb8");
  add(scene, inked(box(30, 4, 0.3), wallM, 0), 0, 2, -3.2);
  add(scene, new THREE.Mesh(box(30, 1.0, 0.32), toon("#9fbf8f")), 0, 0.5, -3.18);
  const side = inked(box(0.3, 4, 30), wallM, 0); add(scene, side, -6.5, 2, 0);
  const ceil = new THREE.Mesh(box(30, 0.2, 30), toon("#fbf4e6")); add(scene, ceil, 0, 4.1, 0);
  // chalkboard drawing of the reveal
  const board = canvasTex(1024, 512, (g) => {
    g.fillStyle = "#2f4f3a"; g.fillRect(0, 0, 1024, 512);
    g.globalAlpha = 0.08; g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 1024, Math.random() * 512, 160, 18); g.globalAlpha = 1;
    g.strokeStyle = "#f8f8f2"; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath(); g.moveTo(260, 470); g.lineTo(260, 250); g.moveTo(560, 470); g.lineTo(560, 250); g.stroke();
    g.beginPath(); g.moveTo(240, 255); g.lineTo(580, 255); g.stroke();
    g.lineWidth = 16; g.beginPath(); g.moveTo(330, 320); g.quadraticCurveTo(410, 150, 500, 320); g.stroke();
    g.beginPath(); g.arc(320, 330, 22, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(410, 290, 17, 0, Math.PI * 2); g.fill();
    g.setLineDash([14, 12]); g.lineWidth = 5; g.strokeStyle = "#ffd23f"; g.beginPath(); g.moveTo(140, 420); g.quadraticCurveTo(410, 180, 690, 420); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#f8f8f2"; g.font = "bold 44px sans-serif"; g.fillText("CENTER OF MASS", 600, 120);
    g.strokeStyle = "#f8f8f2"; g.lineWidth = 5; g.beginPath(); g.moveTo(640, 140); g.lineTo(440, 280); g.stroke();
    g.fillStyle = "#ff9bb3"; g.font = "bold 52px sans-serif"; g.fillText("LESS ENERGY!", 640, 420);
    g.fillStyle = "#f8f8f2"; g.font = "36px sans-serif"; g.fillText("E = m g h", 60, 90);
  });
  add(scene, inked(box(5.4, 2.5, 0.12), toon("#7b4b2a"), 3), 0.6, 2.1, -3.0);
  add(scene, new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.25), toon("#ffffff", { map: board, emissive: 0.0 })), 0.6, 2.1, -2.93);
  add(scene, inked(box(5.4, 0.1, 0.25), toon("#7b4b2a"), 2.2), 0.6, 0.85, -2.9);
  // window with sunlight
  for (const z of [-1.5, 1.5]) {
    add(scene, inked(box(0.15, 1.9, 2.0), toon("#ffffff"), 2.4), -6.3, 2.2, z);
    add(scene, new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.7), toon("#bfe3ff", { emissive: 0.6 })).rotateY(Math.PI / 2), -6.2, 2.2, z);
  }
  // desks, teacher desk, plant, clock, shelf
  const desk = (x: number, z: number) => { const g = new THREE.Group(); add(g, inked(box(1.2, 0.08, 0.7), toon("#d4a373"), 2.2), 0, 0.75, 0); for (const [dx, dz] of [[-0.5, -0.28], [0.5, -0.28], [-0.5, 0.28], [0.5, 0.28]]) add(g, inked(box(0.06, 0.75, 0.06), toon("#495057"), 1.4), dx, 0.375, dz); add(scene, g, x, 0, z); };
  for (const [x, z] of [[-3.6, 3.3], [3.8, 3.2], [-3.8, 0.6], [4.0, 0.2]]) desk(x, z);
  add(scene, inked(box(2.2, 0.95, 0.9), toon("#8d5524"), 2.8), 3.4, 0.475, -1.6);
  add(scene, inked(new THREE.SphereGeometry(0.17, 12, 10), toon("#e63946"), 1.8), 3.0, 1.12, -1.5);
  add(scene, inked(cyl(0.25, 0.2, 0.45, 10), toon("#e76f51"), 2), -5.4, 0.225, -2.4);
  for (let i = 0; i < 5; i++) add(scene, inked(new THREE.IcosahedronGeometry(0.3, 1), toon("#52b788"), 2), -5.4 + Math.sin(i * 1.3) * 0.25, 0.7 + i * 0.12, -2.4 + Math.cos(i * 1.3) * 0.2);
  add(scene, inked(cyl(0.32, 0.32, 0.06, 24).rotateX(Math.PI / 2), toon("#ffffff"), 2.4), -3.0, 3.2, -3.0);
  const shelf = new THREE.Group();
  add(shelf, inked(box(1.6, 2.2, 0.4), toon("#a47148"), 2.6), 0, 1.1, 0);
  const cols = ["#e63946", "#457b9d", "#f4a261", "#2a9d8f", "#ffb703", "#8338ec"];
  for (let s = 0; s < 3; s++) for (let k = 0; k < 6; k++) add(shelf, inked(box(0.16, 0.42, 0.3), toon(cols[(k + s) % 6]), 1.4), -0.6 + k * 0.22, 0.45 + s * 0.68, 0.05);
  add(scene, shelf, 4.9, 0, -2.8);
  const poster = canvasTex(256, 320, (g) => { g.fillStyle = "#fefae0"; g.fillRect(0, 0, 256, 320); g.fillStyle = "#264653"; g.font = "bold 40px sans-serif"; g.fillText("F = ma", 40, 90); g.strokeStyle = "#e76f51"; g.lineWidth = 8; g.beginPath(); g.arc(128, 200, 60, 0, Math.PI * 2); g.stroke(); });
  add(scene, new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.15), toon("#ffffff", { map: poster })), -4.4, 2.3, -3.03);
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  return { scene, update: () => {}, shadowGroup, grade: [1.03, 1.0, 0.96] };
}

const BUILDERS: Record<string, (sp: P) => SetBuild> = { schoolField, stadium, townStreet, classroom, office, workshop, macro, lab, studio, molecules };
export const SET_NAMES = Object.keys(BUILDERS);

const cache = new Map<string, SetBuild>();
export function getSet(name: string, sp: P = {}): SetBuild {
  const key = name + JSON.stringify(sp);
  let s = cache.get(key);
  if (!s) {
    const b = BUILDERS[name];
    if (!b) throw new Error(`Unknown set "${name}". Known: ${SET_NAMES.join(", ")}`);
    s = b(sp);
    if (cache.size > 4) { const first = cache.keys().next().value!; cache.delete(first); }
    cache.set(key, s);
  }
  return s;
}
