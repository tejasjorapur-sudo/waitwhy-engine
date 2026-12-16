// WD-40 short · THE WORLD: lights per place + the five places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildLab, buildHangar, buildGarage, buildStore, buildVault, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, BOLT, MISSILE, DOOR, BIKE, shotAt, sprayK, rustK, puffK, glow40, boardText, tallyN, vaultOpen, sm, type Place } from "./layout";
import { chemPose, workerHangar, workerHome, buyerPose, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  lab: { sun: [0.4, 0.8, 0.5], strength: 2.5, warm: "#fff0da", fill: 1.25, sky: "#d0e0ff", ground: "#e8d8b8", env: 0.34, char: CH },
  hangar: { sun: [0.3, 0.85, 0.45], strength: 2.6, warm: "#f4f8ff", fill: 1.35, sky: "#d8e4f4", ground: "#d0d4d8", env: 0.38, char: { ...CH, color: "#f8fbff" } },
  garage: { sun: [-0.4, 0.8, 0.5], strength: 2.3, warm: "#ffe8c8", fill: 1.15, sky: "#c8d4f0", ground: "#d8c8a8", env: 0.3, char: CH },
  store: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0da", fill: 1.25, sky: "#c8dcff", ground: "#efe2cc", env: 0.34, char: CH },
  vault: { sun: [0.2, 0.9, 0.4], strength: 2.3, warm: "#f4f0e8", fill: 1.2, sky: "#c8d0e0", ground: "#c8ccd0", env: 0.34, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.lab, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const lab = buildLab(), hangar = buildHangar(), garage = buildGarage(), store = buildStore(), vault = buildVault();
  const groups: Record<Place, THREE.Group> = { lab: lab.g, hangar: hangar.g, garage: garage.g, store: store.g, vault: vault.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const hands = (pose: Pose3, camLocal: THREE.Vector3) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam); return { R: j.handR.clone().multiplyScalar(D_SCALE), L: j.handL.clone().multiplyScalar(D_SCALE) }; };
  /** put a can in a hand, aimed at a target; returns the straw tip */
  const hold = (can: THREE.Object3D, h: THREE.Vector3, target: THREE.Vector3, s = 1) => { can.position.set(h.x, h.y + HAND_R + 0.03 * s, h.z); can.lookAt(target.x, can.position.y, target.z);
    return new THREE.Vector3(0, 0.14, 0.12).multiplyScalar(s).applyQuaternion(can.quaternion).add(can.position); };

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place], name = s.name;
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, place === "hangar" ? 16 : 10, 6); scene.userData.camera = cam;
    INK.color.set("#2e1a10");
    if (place === "lab") { lab.drawBoard(tallyN(name, F), name === "forty" && boardText(F));
      const r = rustK(name, F); lab.rust.forEach((m, i) => m.scale.setScalar(Math.max(0.001, r * (1 + 0.2 * Math.sin(i))))); lab.gear.rotation.z = name === "hook" || name === "loop" ? F * 0.03 : 0;
      lab.puffs.forEach((p, i) => { const k = name === "fails" ? puffK(i, F) : 0; p.visible = k > 0.02; p.scale.setScalar(0.4 + 1.2 * k); });
      const gk = name === "forty" ? glow40(F) : name === "hook" || name === "loop" ? 1 : 0; lab.halo.visible = gk > 0.02; lab.halo.scale.setScalar(0.6 + 0.8 * gk + 0.05 * Math.sin(F * 0.4)); lab.glowL.intensity = 2.5 * gk;
      const spraying = name === "hook" || name === "loop"; lab.can.visible = true;
      if (spraying) { const h = hands(chemPose(F), camLocal).R, tip = hold(lab.can, h, new THREE.Vector3(...BOLT)); lab.mist.set(tip, new THREE.Vector3(BOLT[0], BOLT[1], BOLT[2] + 0.02), 1, F, 0.1); }
      else { lab.can.position.set(0.95, 1.0, -1.95); lab.can.rotation.set(0, 0.4, 0); lab.mist.set(new THREE.Vector3(), new THREE.Vector3(0, 0, 1), 0, F); } }
    if (place === "hangar") { const r = rustK(name, F); hangar.rust.forEach((m, i) => m.scale.setScalar(Math.max(0.001, name === "missile" ? sm((1 - (F - B.sprays) / 40) * 1.6 - (i % 5) * 0.12) : r)));
      const w = workerHangar(F), h = hands(w, camLocal);
      hangar.can.visible = name === "missile"; hangar.stash.visible = name === "sneak";
      if (name === "missile") { const tgt = new THREE.Vector3(MISSILE.at[0] - 0.35, 1.7 + 0.4 * Math.sin(F * 0.05), MISSILE.at[1] + 0.35), tip = hold(hangar.can, h.R, tgt, 1.3); hangar.mist.set(tip, tgt, sprayK(name, F), F, 0.25); }
      else hangar.mist.set(new THREE.Vector3(), new THREE.Vector3(0, 0, 1), 0, F);
      if (name === "sneak") { const mid = h.R.clone().add(h.L).multiplyScalar(0.5); hangar.stash.position.set(mid.x, mid.y + HAND_R + 0.1, mid.z); hangar.stash.lookAt(camLocal.x, mid.y, camLocal.z); hangar.stash.position.add(camLocal.clone().sub(hangar.stash.position).setY(0).normalize().multiplyScalar(0.12)); hangar.stash.scale.setScalar(1.3); } }
    if (place === "garage") { const h = hands(workerHome(F), camLocal).R, hinge = new THREE.Vector3(DOOR.x + 0.06, 1.65, DOOR.z - DOOR.w / 2 + 0.02);
      const tgt = name === "tease" || F < B.bikes - 4 ? hinge : F < B.bolts - 4 ? new THREE.Vector3(BIKE[0], 0.35, BIKE[2] + 0.05) : new THREE.Vector3(BIKE[0] - 0.4, 0.33, BIKE[2] + 0.15);
      const tip = hold(garage.can, h, tgt); garage.mist.set(tip, tgt, sprayK(name, F), F, 0.1);
      garage.door.rotation.y = name === "tease" ? -0.25 - 0.15 * Math.sin(F * 0.15) : -0.25 - 0.2 * sm((F - B.doors) / 10); garage.bike.children.forEach((c, i) => { if (i < 4 && i % 2 === 0) c.rotation.z = name === "home" && F > B.bikes ? (F - B.bikes) * 0.15 : 0; }); }
    if (place === "store") { const grab = sm((F - B.sells) / 8); if (grab > 0.5) { const h = hands(buyerPose(F), camLocal).R; store.held.position.set(h.x, h.y + HAND_R + 0.05, h.z); } else store.held.position.set(-0.35, 1.07, -1.75); store.held.rotation.set(0, 0.3, 0); }
    if (place === "vault") { const k = vaultOpen(F); vault.door.rotation.y = 1.7 * k; vault.wheel.rotation.z = F >= B.locked ? (F - B.locked) * 0.12 : 0; vault.book.rotation.y = 0.002 * (F - 1072); }
    void sprayK;
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
