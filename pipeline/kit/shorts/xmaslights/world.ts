// Christmas lights short · THE WORLD: lights per place + the six places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildParlor, buildCandle, buildLab, buildStreet, buildHall, buildStore, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, shotAt, litCount, spinAt, fireK, hallLit, houseLit, sm, type Place } from "./layout";
import { parlorPose, reporterPose, dadPose, labPose, clerkPose, ideaK, handOver, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  parlor: { sun: [0.4, 0.75, 0.55], strength: 2.3, warm: "#ffd8a8", fill: 1.1, sky: "#d8c0b0", ground: "#c89a70", env: 0.3, char: { ...CH, color: "#ffe8cc" } },
  candle: { sun: [-0.4, 0.8, 0.5], strength: 2.4, warm: "#ffe0b0", fill: 1.15, sky: "#d0d8f0", ground: "#e0c8a0", env: 0.32, char: CH },
  lab: { sun: [0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0da", fill: 1.2, sky: "#c8dcff", ground: "#e8d8b8", env: 0.34, char: CH },
  street: { sun: [-0.3, 0.7, 0.6], strength: 0.9, warm: "#a8c0ff", fill: 0.7, sky: "#4a5a9a", ground: "#5a6080", env: 0.12, char: { ...CH, color: "#c8d4ff", ambient: "#6a78b0" } },
  hall: { sun: [0.3, 0.85, 0.45], strength: 2.4, warm: "#fff4e4", fill: 1.3, sky: "#e0e4f4", ground: "#f0e4d0", env: 0.36, char: CH },
  store: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0da", fill: 1.25, sky: "#c8dcff", ground: "#efe2cc", env: 0.34, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.parlor, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const parlor = buildParlor(), candle = buildCandle(), lab = buildLab(), street = buildStreet(), hall = buildHall(), store = buildStore();
  const groups: Record<Place, THREE.Group> = { parlor: parlor.g, candle: candle.g, lab: lab.g, street: street.g, hall: hall.g, store: store.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const hands = (pose: Pose3, camLocal: THREE.Vector3) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam); return { R: j.handR.clone().multiplyScalar(D_SCALE), L: j.handL.clone().multiplyScalar(D_SCALE) }; };

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place], name = s.name;
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, place === "street" ? 22 : 12, 6); scene.userData.camera = cam;
    INK.color.set(place === "street" ? "#0e1226" : "#2e1a10");
    if (place === "parlor") { parlor.spinner.rotation.y = spinAt(name, F); const n = litCount(name, F); parlor.bulbs.setLit(n);
      const tw = 0.85 + 0.15 * Math.sin(F * 0.4); parlor.bulbs.glow(tw); parlor.glow.intensity = 2.2 * (n / 80);
      parlor.pad.visible = name === "reporter"; if (parlor.pad.visible) { const h = hands(reporterPose(F), camLocal).R; parlor.pad.position.set(h.x, h.y + HAND_R + 0.05, h.z); parlor.pad.lookAt(camLocal.x, h.y + 0.05, camLocal.z); }
      parlor.fire.scale.setScalar(0.9 + 0.1 * Math.sin(F * 0.7)); void parlorPose; }
    if (place === "candle") { const k = name === "candles" ? fireK(F) : 0; candle.blaze.visible = k > 0.02; candle.blaze.scale.setScalar(0.3 + 1.1 * k + 0.08 * Math.sin(F * 0.9)); candle.fireLight.intensity = 3 * k;
      candle.flames.forEach((f, i) => f.scale.setScalar(0.9 + 0.15 * Math.sin(F * 0.6 + i)));
      candle.bucket.visible = name === "bucket"; if (candle.bucket.visible) { const h = hands(dadPose(F), camLocal).R; candle.bucket.position.set(h.x, h.y + HAND_R + 0.02, h.z); candle.bucket.scale.setScalar(1.6); } }
    if (place === "lab") { const k = ideaK(F), h = hands(labPose(F), camLocal).R; lab.bulb.position.set(h.x, h.y + HAND_R + 0.15, h.z);
      lab.hot.visible = k > 0.05; lab.hot.scale.set(0.6 + 0.4 * k, (0.6 + 0.4 * k) * 1.25, 0.6 + 0.4 * k); lab.blight.intensity = 4 * k; lab.bulb.scale.setScalar(1.6); }
    if (place === "street") { const k = name === "houses" ? houseLit(F) : 0; street.hb.setLit(street.nRoof * k); street.hb.glow(0.9 + 0.1 * Math.sin(F * 0.5)); }
    if (place === "hall") { const k = hallLit(F); hall.bulbs.setLit(120 * k); hall.glow.intensity = 3 * k; }
    if (place === "store") { const h = handOver(F), c = hands(clerkPose(F), camLocal), mid = c.R.clone().add(c.L).multiplyScalar(0.5); store.box.position.set(mid.x, mid.y + HAND_R + 0.07, mid.z); store.box.visible = true;
      store.box.lookAt(camLocal.x, mid.y + 0.07, camLocal.z); store.box.scale.setScalar(1.3 + 0.3 * h); }
    void sm; void B;
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
