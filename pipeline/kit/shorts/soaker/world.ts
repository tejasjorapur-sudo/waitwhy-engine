// Super Soaker short · THE WORLD: lights per place + the five places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildBath, buildYard, buildJpl, buildGarage, buildOffice, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, MIRROR, DAD_Y, CAN, shotAt, bathJet, garageShot, yardJet, dadWet, calYear, boxName, KID_S, type Place } from "./layout";
import { bathPose, kid1Pose, kid2Pose, kid3Pose, jplPose, garagePose, officePose, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  bath: { sun: [0.4, 0.8, 0.5], strength: 2.5, warm: "#fff4e4", fill: 1.3, sky: "#d8f0ff", ground: "#f0e8d8", env: 0.36, char: CH },
  yard: { sun: [0.45, 0.75, 0.55], strength: 3.0, warm: "#ffeed0", fill: 1.35, sky: "#c4d6ff", ground: "#a8d890", env: 0.4, char: { ...CH, color: "#fff4e4" } },
  jpl: { sun: [0.3, 0.9, 0.4], strength: 2.4, warm: "#f4f8ff", fill: 1.4, sky: "#e0e8f8", ground: "#e8ecf0", env: 0.4, char: { ...CH, color: "#f8fbff" } },
  garage: { sun: [-0.3, 0.8, 0.5], strength: 1.4, warm: "#ffd8a0", fill: 0.8, sky: "#7080b0", ground: "#a08868", env: 0.2, char: { ...CH, color: "#ffe8c8", ambient: "#8a90b8" } },
  office: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0da", fill: 1.25, sky: "#c8dcff", ground: "#efe2cc", env: 0.34, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.bath, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9;
  const root = new THREE.Group(); scene.add(root);
  const bath = buildBath(), yard = buildYard(), jpl = buildJpl(), garage = buildGarage(), office = buildOffice();
  const groups: Record<Place, THREE.Group> = { bath: bath.g, yard: yard.g, jpl: jpl.g, garage: garage.g, office: office.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  /** hands in place-local metres; s = the actor's draw scale (kids), about the point under the hips */
  const hands = (pose: Pose3, camLocal: THREE.Vector3, s = 1) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam), o = new THREE.Vector3(pose.hips[0], 0, pose.hips[2]), f = (v: THREE.Vector3) => v.clone().sub(o).multiplyScalar(s).add(o).multiplyScalar(D_SCALE);
    return { R: f(j.handR), L: f(j.handL) }; };
  const V = (a: [number, number, number]) => new THREE.Vector3(...a);

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place], name = s.name;
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, place === "yard" ? 16 : 10, 6); scene.userData.camera = cam;
    sky.visible = place === "yard"; INK.color.set(place === "garage" ? "#1a1410" : "#2e1a10");
    if (place === "bath") { const holding = name !== "build" && name !== "valve", h = hands(bathPose(F), camLocal).R;
      if (holding) { bath.nozzle.position.set(h.x, h.y + HAND_R * 0.5, h.z); bath.nozzle.lookAt(MIRROR[0], MIRROR[1], MIRROR[2]); } else { bath.nozzle.position.set(-0.05, 0.05, -1.75); bath.nozzle.rotation.set(0, 0.6, 0); }
      bath.hosePts(bath.nozzle.position.clone()); bath.wheel.rotation.y = name === "valve" ? -(F - B.turns) * 0.15 : 0;
      const tip = new THREE.Vector3(0, 0, 0.11).applyQuaternion(bath.nozzle.quaternion).add(bath.nozzle.position);
      const k = bathJet(name, F); bath.jet.set(tip, V(MIRROR), k, F, { lift: 0.18, reach: name === "jet" ? Math.min(1, (F - B.blast + 2) / 6) : 1 });
      if (name === "nozzle") bath.jet.set(tip, tip.clone().add(new THREE.Vector3(0, -0.5, 0.02)), (F % 20) < 6 ? 1 : 0, F, { lift: 0, r: 0.012, reach: ((F % 20) + 1) / 6, splash: 0 }); }
    if (place === "yard") { const aimY = 0.95, dadP = new THREE.Vector3(DAD_Y[0], aimY, DAD_Y[1]);
      for (const [id, pose, show] of [["kid1", kid1Pose, name === "tease" || name === "yard"], ["kid3", kid3Pose, name === "yard"], ["kid2", kid2Pose, name === "dribble" || name === "yard"]] as const) {
        const gun = yard.guns[id], jet = yard.jets[id]; gun.visible = show; if (!show) { jet.g.visible = false; continue; }
        const h = hands(pose(F), camLocal, KID_S).R; gun.position.set(h.x, h.y + HAND_R * KID_S, h.z);
        if (id === "kid2") { gun.lookAt(h.x + (camLocal.x - h.x) * 0.3, h.y - 0.25, h.z + 0.6); const tip = new THREE.Vector3(0, 0, 0.11).applyQuaternion(gun.quaternion).add(gun.position);
          jet.set(tip, new THREE.Vector3(tip.x + 0.06, 0.02, tip.z + 0.12), name === "dribble" ? 1 : 0, F, { lift: 0.0, r: 0.02, reach: 0.5 + 0.5 * ((F % 24) / 24), splash: 0 }); }
        else { gun.lookAt(dadP); const tip = new THREE.Vector3(0, 0, 0.27).applyQuaternion(gun.quaternion).add(gun.position); jet.set(tip, dadP, yardJet(id, name, F), F, { lift: 0.22, reach: 1 }); } }
      const w = name === "yard" ? dadWet(F) : 0; yard.puddle.visible = w > 0.02; yard.puddle.position.set(DAD_Y[0], 0.012, DAD_Y[1] + 0.1); yard.puddle.scale.setScalar(0.2 + 1.2 * w); }
    if (place === "jpl") { const h = hands(jplPose(F), camLocal).L; jpl.clip.position.set(h.x, h.y + HAND_R + 0.05, h.z); jpl.clip.lookAt(camLocal.x, h.y + 0.05, camLocal.z); jpl.jup.rotation.y = F * 0.01; }
    if (place === "garage") { const h = hands(garagePose(F), camLocal), mid = h.R.clone().add(h.L).multiplyScalar(0.5); garage.gun.position.set(mid.x, mid.y + HAND_R + 0.02, mid.z);
      const aimed = F >= B.bottle; if (aimed) garage.gun.lookAt(CAN[0], CAN[1] + 0.2, CAN[2]); else garage.gun.lookAt(camLocal.x, mid.y, camLocal.z);
      const tip = new THREE.Vector3(0, 0, 0.3).applyQuaternion(garage.gun.quaternion).add(garage.gun.position); garage.jet.set(tip, V([CAN[0], CAN[1] + 0.18, CAN[2]]), garageShot(F), F, { lift: 0.2 }); }
    if (place === "office") { for (const [y, p] of Object.entries(office.pages)) p.visible = Number(y) === calYear(F);
      const n = boxName(F); office.box.visible = n !== ""; office.lab.POWER.visible = n === "POWER DRENCHER"; office.lab.SUPER.visible = n === "SUPER SOAKER";
      office.box.scale.setScalar(2 * (1 + 0.25 * Math.max(0, 1 - Math.abs(F - B.super10) / 8)));
      const h = hands(officePose(F), camLocal).L; office.gun.position.set(h.x, h.y + HAND_R + 0.02, h.z); office.gun.lookAt(camLocal.x, h.y, camLocal.z); office.gun.rotateY(1.3); }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
