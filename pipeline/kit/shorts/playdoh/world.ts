// Play-Doh short · THE WORLD: lights per place (warm key, blue fill, painted sky over a CC0 HDRI, neutral tone mapping) + the five places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildHome, buildStore, buildClassroom, buildMacro, buildStudio, inkSet, SHELF_CANS, TOWER_CANS, CAN_COLS, CAN_H } from "./sets";
import { PLACE_AT, D_SCALE, B, L, FRAMES, WALL, STOVE, SHELVES, TOWER, TABLE, DESK, STROKES, STROKE_W, shotAt, sootK, radiatorK, doughGrey, cityK, soldK, towerK, type Place } from "./layout";
import { joePose, teacherPose, hostPose, canInHand, HOST_BALL, doughAt, DOUGH_R, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  home: { sun: [0.5, 0.8, 0.4], strength: 2.5, warm: "#ffe6c4", fill: 1.2, sky: "#c4d4f4", ground: "#efdcc0", env: 0.32, char: { ...CH, color: "#fff0dc" } },
  store: { sun: [0.55, 0.8, 0.35], strength: 2.6, warm: "#fff0da", fill: 1.25, sky: "#c8dcff", ground: "#efe2cc", env: 0.35, char: CH },
  classroom: { sun: [0.45, 0.82, 0.45], strength: 2.7, warm: "#fff2dc", fill: 1.3, sky: "#d0e0ff", ground: "#efe0c8", env: 0.36, char: CH },
  macro: { sun: [-0.5, 0.75, 0.45], strength: 2.8, warm: "#fff4e2", fill: 1.35, sky: "#d2e2ff", ground: "#f6e6c8", env: 0.4, char: { ...CH, shadow: "#4a293b" } },
  studio: { sun: [-0.4, 0.8, 0.5], strength: 2.7, warm: "#fff2e0", fill: 1.3, sky: "#cfe0ff", ground: "#f2dcc0", env: 0.36, char: CH },
};
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const hash = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.home, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9;
  const root = new THREE.Group(); scene.add(root);
  const home = buildHome(), store = buildStore(), classroom = buildClassroom(), macro = buildMacro(), studio = buildStudio();
  const groups: Record<Place, THREE.Group> = { home: home.g, store: store.g, classroom: classroom.g, macro: macro.g, studio: studio.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const hands = (pose: Pose3, camLocal: THREE.Vector3) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam); return { R: j.handR.clone().multiplyScalar(D_SCALE), L: j.handL.clone().multiplyScalar(D_SCALE) }; };
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  // the dough lump on the wall (lives in the home group)
  const dough = new THREE.Mesh(new THREE.SphereGeometry(DOUGH_R, 20, 14), new THREE.MeshStandardMaterial({ color: "#e9dcc0", roughness: 0.85 })); dough.scale.set(0.7, 1, 1.15); dough.castShadow = true; home.g.add(dough);
  const doughM = dough.material as THREE.MeshStandardMaterial, cleanDough = new THREE.Color("#ead9b4"), dirtyDough = new THREE.Color("#5a5450");
  // the wall canvas: paper → soot blots → clean strokes (only strokes that have started by the loop clock)
  const drawWall = (F: number) => { const w = home.wall, x = w.WC.getContext("2d")!, soot = sootK(F), loopU = F >= L(19) ? F - FRAMES : F;
    w.paper(x, soot < 0.5); if (soot > 0.001) { x.save(); x.globalAlpha = soot;
      x.fillStyle = "#3a3436"; x.fillRect(0, 0, 1024, 768); for (const [bx, by, r] of w.blot) { x.fillStyle = "rgba(20,18,20,0.35)"; x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.fill(); }
      // clean strokes: paper shows through
      x.globalCompositeOperation = "destination-out"; x.lineCap = "round"; x.lineWidth = (STROKE_W / (WALL.y1 - WALL.y0)) * 768;
      // bands he cleaned before the video starts (they stay clean all the way to the loop)
      for (const [z0, z1, y] of [[-2.35, -0.6, 1.95], [-2.2, -0.75, 1.72], [-2.35, -1.0, 0.82], [-2.1, -0.4, 0.6]] as [number, number, number][]) { x.beginPath(); x.moveTo(w.px(z0), w.py(y)); x.lineTo(w.px(z1), w.py(y)); x.stroke(); }
      for (const [z0, z1, y, a, b] of STROKES) { if (loopU < a) continue; const t = sm((loopU - a) / (b - a)), z = z0 + (z1 - z0) * t; x.beginPath(); x.moveTo(w.px(z0), w.py(y)); x.lineTo(w.px(z), w.py(y)); x.stroke(); }
      x.restore();
      // paper under the strokes: redraw the paper where destination-out cleared (draw paper behind)
      x.save(); x.globalCompositeOperation = "destination-over"; x.drawImage(paperDirty, 0, 0); x.restore(); }
    w.wallT.needsUpdate = true; };
  const paperDirty = document.createElement("canvas"); paperDirty.width = 1024; paperDirty.height = 768; home.wall.paper(paperDirty.getContext("2d")!, false);
  let lastWall = -999;

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place];
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, 14, 6); scene.userData.camera = cam;
    INK.color.set("#2e1a10");
    if (place === "home") { home.live.forEach((f) => f(F));
      if (F !== lastWall) { drawWall(F); lastWall = F; }
      const r = radiatorK(F); home.stove.visible = r < 0.5; home.rad.visible = r >= 0.5;
      home.puffs.forEach((p, i) => { const u = ((F + i * 13) % 78) / 78; p.visible = r < 0.5; p.position.set(STOVE.at[0] - 1.3 * u + 0.12 * Math.sin(u * 4 + i), STOVE.h + 0.1 + u * 1.5, STOVE.at[1] + 0.5 * u); p.scale.setScalar(0.6 + u * 1.6); (p.material as THREE.MeshStandardMaterial).opacity = 0.55 * (1 - u); });
      const d = doughAt(F), showDough = s.name !== "modern"; dough.visible = showDough; dough.position.set(d[0], d[1], d[2]);
      doughM.color.copy(cleanDough).lerp(dirtyDough, doughGrey(F)); }
    if (place === "store") { store.live.forEach((f) => f(F));
      const sales = s.name === "sales", sold = sales ? soldK(F) : 0, tk = sales ? towerK(F) : 0, per = SHELVES.perLevel, dx = (SHELVES.x1 - SHELVES.x0 - 0.2) / (per - 1);
      store.dust.visible = false;
      for (let i = 0; i < SHELF_CANS; i++) { const lv = Math.floor(i / per), k = i % per, hx = SHELVES.x0 + 0.1 + k * dx, hy = SHELVES.levels[lv], hz = SHELVES.z + (hash(i, 1) - 0.5) * 0.06;
        // in "sales" each can flies off towards the camera (the customer is the audience) in a staggered wave, then a new coloured can drops in
        const born = hash(i, 2), u = Math.max(0, Math.min(1, (sold - born * 0.6) / 0.4));
        let x = hx, y = hy, z = hz, sc = 1, c = sales ? CAN_COLS[i % 6] : "#8aa0b4";
        if (sales && u > 0 && u < 1) { x = hx + (hash(i, 3) - 0.5) * 2.5 * u; y = hy + 1.8 * u - 1.6 * u * u; z = hz + 3.8 * u; sc = 1; }
        dummy.position.set(x, y, z); dummy.rotation.set(sales ? u * 6 * hash(i, 4) : 0, 0, sales ? u * 3 : 0); dummy.scale.setScalar(sc); dummy.updateMatrix();
        store.cansG.setMatrixAt(i, dummy.matrix); dummy.position.y += CAN_H + 0.008; dummy.updateMatrix(); store.lidsG.setMatrixAt(i, dummy.matrix); store.cansG.setColorAt(i, col.set(c)); }
      store.cansG.instanceMatrix.needsUpdate = true; store.lidsG.instanceMatrix.needsUpdate = true; if (store.cansG.instanceColor) store.cansG.instanceColor.needsUpdate = true;
      // the tower of cans (billions): rings of cans stacked up past the ceiling
      const ringN = 13, lev = Math.ceil(TOWER_CANS / ringN);
      for (let i = 0; i < TOWER_CANS; i++) { const lv = Math.floor(i / ringN), a = ((i % ringN) / ringN) * Math.PI * 2 + lv * 0.24, show = tk * lev > lv;
        const drop = show ? Math.max(0, 1 - (tk * lev - lv) * 2) * 0.5 : 0;
        dummy.position.set(TOWER.at[0] + Math.cos(a) * TOWER.r * 0.5, lv * (CAN_H + 0.02) + drop, TOWER.at[1] + Math.sin(a) * TOWER.r * 0.5); if (!show) dummy.position.y = -5; dummy.rotation.set(0, a, 0); dummy.scale.setScalar(show ? 1 : 0.0001); dummy.updateMatrix();
        store.tower.setMatrixAt(i, dummy.matrix); dummy.position.y += CAN_H + 0.008; dummy.updateMatrix(); store.towerL.setMatrixAt(i, dummy.matrix); store.tower.setColorAt(i, col.set(CAN_COLS[(i + lv) % 6])); }
      store.tower.instanceMatrix.needsUpdate = true; store.towerL.instanceMatrix.needsUpdate = true; if (store.tower.instanceColor) store.tower.instanceColor.needsUpdate = true; }
    if (place === "classroom") { classroom.live.forEach((f) => f(F));
      const ck = cityK(F);
      classroom.blocks.forEach((b, i) => { const g0 = sm((ck - b.delay * 0.5) / 0.5), h = Math.max(0.0001, b.h * g0);
        dummy.position.set(b.x, g0 < 0.02 ? -5 : TABLE.top + h / 2, b.z); dummy.rotation.set(0, b.delay * 3, 0); dummy.scale.set(g0 < 0.02 ? 0.0001 : b.w, h, g0 < 0.02 ? 0.0001 : b.w); dummy.updateMatrix(); classroom.city.setMatrixAt(i, dummy.matrix); });
      classroom.city.instanceMatrix.needsUpdate = true; classroom.city.visible = s.name !== "reads" && ck > 0.001;
      // lumps sit in front of each kid; they squash with the squeezing
      classroom.lumps.forEach((l, i) => { const sq = F >= B.squish && F < B.rollK ? 0.25 * Math.abs(Math.sin((F + i * 5) * 0.45)) : 0, roll = F >= B.rollK && F < B.build ? 0.04 * Math.sin((F + i * 5) * 0.35) : 0;
        l.position.set([-0.6, 0.08, 0.75][i], TABLE.top + 0.05 * (1 - sq), TABLE.at[1] - TABLE.d / 2 + 0.12 + roll); l.scale.set(1 + sq, 1 - sq, 1 + sq * 0.5); l.visible = s.name !== "reads" && ck < 0.6; });
      // the newspaper in the teacher's hands
      classroom.paperG.visible = s.name === "reads";
      if (s.name === "reads") { const h = hands(teacherPose(F), camLocal), m = h.R.clone().add(h.L).multiplyScalar(0.5); classroom.paperG.position.set(m.x, m.y + 0.12, m.z + 0.02); classroom.paperG.rotation.set(-0.15, 0.25, 0); }
      classroom.canHeld.visible = canInHand(F);
      if (classroom.canHeld.visible) { const h = hands(teacherPose(F), camLocal).R; classroom.canHeld.position.set(h.x, h.y + HAND_R - 0.01, h.z); classroom.canHeld.rotation.set(0, 0, 0.1 * Math.sin(F * 0.15)); } }
    if (place === "macro") { macro.live.forEach((f) => f(F));
      const water = sm((F - B.water + 4) / 12), salt = sm((F - B.salt + 4) / 12), stretch = sm((F - B.stretchy + 4) / 14), germ = F >= B.spoiling - 10;
      macro.grains.forEach((g, i) => { const h = g.userData.home as THREE.Vector3, squeeze = 1 - 0.35 * stretch; g.position.set(h.x * squeeze, h.y + 0.03 * Math.sin(F * 0.1 + i), h.z * squeeze); g.rotation.y = i + F * 0.004; });
      macro.drops.forEach((d, i) => { const k = d.userData.k as number, u = Math.max(0, Math.min(1, water * 1.6 - k * 0.08)); const tx = -1.2 + (k % 4) * 0.8, tz = -0.6 + Math.floor(k / 4) * 0.7;
        d.visible = water > 0; d.position.set(tx, 3.2 - 2.95 * u + (u >= 1 ? 0.02 * Math.sin(F * 0.2 + k) : 0), tz); d.scale.set(1 + 0.25 * (u >= 1 ? 1 : 0), 1 - 0.3 * (u >= 1 ? 1 : 0), 1 + 0.25 * (u >= 1 ? 1 : 0)); });
      macro.salts.forEach((c, i) => { const k = c.userData.k as number, u = Math.max(0, Math.min(1, salt * 1.6 - k * 0.09)), tx = -1.0 + k * 0.4, tz = 0.4 + (k % 2) * 0.3;
        c.visible = salt > 0; c.position.set(tx, 3.0 - 2.9 * u, tz); c.rotation.set(u * 4 + k, k, u * 3); });
      macro.strands.forEach((st, i) => { const a = macro.grains[i].position, b = macro.grains[(i + 3) % macro.grains.length].position, mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
        st.visible = stretch > 0.01; st.position.set(mid.x, 0.22 + 0.05 * Math.sin(F * 0.15 + i), mid.z); st.scale.set(1 - 0.4 * stretch, len * stretch, 1 - 0.4 * stretch);
        st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); });
      macro.germs.forEach((gm, i) => { const k = gm.userData.k as number, u = Math.max(0, F - B.spoiling + 10 - k * 5) / 30, side = k % 2 ? 1 : -1;
        // germs fly in, hit the salt and bounce back out
        const inn = Math.min(1, u), out = Math.max(0, u - 1); gm.visible = germ && out < 1.5;
        gm.position.set(side * (3.5 - 2.6 * inn + 3.0 * out), 0.6 + 0.4 * k * 0.3 + 1.2 * out * (1 - out * 0.3), 0.3 + k * 0.2); gm.rotation.set(F * 0.1, F * 0.13 + k, 0); }); }
    if (place === "studio") { studio.live.forEach((f) => f(F));
      studio.ball.visible = HOST_BALL(F);
      if (studio.ball.visible) { const h = hands(hostPose(F), camLocal).R; studio.ball.position.set(h.x, h.y + HAND_R + 0.06, h.z); studio.ball.rotation.y = F * 0.05; }
      void DESK; }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
void joePose;
