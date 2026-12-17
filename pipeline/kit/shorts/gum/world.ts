// Bubble gum short · THE WORLD: lights per place + the four places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildKitchen, buildOffice, buildPlant, buildStore, inkSet, GUM, PINK } from "./sets";
import { PLACE_AT, D_SCALE, B, RACK, PINK_I, POT, LEDGER, JAR, KIDS, shotAt, bubbleR, stretchK, pinkK, lumpsN, jarN, sacksN, gooK, sm, type Place } from "./layout";
import { waltKitchen, waltOffice, founderPose, waltStore, kid0, kid1, HAND_R, ACTORS } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  kitchen: { sun: [0.4, 0.8, 0.5], strength: 2.4, warm: "#ffe8c8", fill: 1.2, sky: "#c8d4f0", ground: "#e8d8b8", env: 0.32, char: CH },
  office: { sun: [-0.4, 0.8, 0.5], strength: 2.5, warm: "#fff0da", fill: 1.25, sky: "#d0e0ff", ground: "#e8d8b8", env: 0.34, char: CH },
  plant: { sun: [0.3, 0.85, 0.45], strength: 2.3, warm: "#ffdcae", fill: 1.15, sky: "#e0c8a8", ground: "#c8b090", env: 0.3, char: { ...CH, color: "#ffe8c8" } },
  store: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0e8", fill: 1.3, sky: "#e8d4f0", ground: "#efe2cc", env: 0.36, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.kitchen, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const kitchen = buildKitchen(), office = buildOffice(), plant = buildPlant(), store = buildStore();
  const groups: Record<Place, THREE.Group> = { kitchen: kitchen.g, office: office.g, plant: plant.g, store: store.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const joints = (pose: Pose3, camLocal: THREE.Vector3, sc = 1) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam), hx = pose.hips[0], hz = pose.hips[2], w = (v: THREE.Vector3) => new THREE.Vector3((v.x * sc + hx * (1 - sc)) * D_SCALE, v.y * sc * D_SCALE, (v.z * sc + hz * (1 - sc)) * D_SCALE);
    return { R: w(j.handR), L: w(j.handL), head: w(j.head), toCam: camLocal.clone().sub(w(j.head)).setY(0).normalize() }; };
  /** a bubble on someone's lips: in front of the mouth, toward the camera */
  const onLips = (b: THREE.Object3D, j: ReturnType<typeof joints>, r: number, headR: number) => { b.visible = r > 0.01; if (!b.visible) return; b.scale.setScalar(r); b.position.copy(j.head).addScaledVector(j.toCam, headR * 0.8 + r * 0.8); b.position.y -= headR * 0.5 + r * 0.55; };

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place], name = s.name;
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, 10, 6); scene.userData.camera = cam;
    INK.color.set("#2e1a10");
    if (place === "kitchen") { const j = joints(waltKitchen(F), camLocal), K = kitchen;
      K.tick(F + 300); K.spoon.rotation.y = name === "mix" ? F * 0.35 : 0;
      (K.potGum.material as THREE.MeshStandardMaterial).color.copy(GUM).lerp(PINK, pinkK(name, F));
      const n = lumpsN(name, F); K.lumps.forEach((l, i) => { l.visible = i < n; });
      onLips(K.bubble, j, bubbleR(name, F), 0.25);
      const st = stretchK(name, F); K.strand.set(j.R.clone().add(new THREE.Vector3(0, HAND_R, 0)), j.L.clone().add(new THREE.Vector3(0, HAND_R, 0)), 0.03 * st + 0.006 * (st > 0.01 ? 1 : 0));
      ((K.strand.m.material as THREE.MeshStandardMaterial)).color.copy(GUM);
      const pb = K.pinkBottle; pb.rotation.set(0, 0, 0); K.stream.set(new THREE.Vector3(), new THREE.Vector3(), 0);
      if (name === "hook" || name === "loop") { pb.position.set(j.L.x, j.L.y + HAND_R - 0.03, j.L.z); }
      else if (name === "shelf" && F >= B.shelf + 2) { pb.position.set(j.R.x, j.R.y + HAND_R - 0.05, j.R.z); }
      else if (name === "dye") { pb.position.set(j.R.x, j.R.y + HAND_R - 0.05, j.R.z); const tilt = sm((F - B.pink8 + 10) / 8) * (1 - sm((F - B.so8 - 6) / 8)); pb.rotation.z = 2.0 * tilt; const mouth = new THREE.Vector3(0, 0.17, 0).applyEuler(pb.rotation).add(pb.position); K.stream.set(mouth, new THREE.Vector3(POT[0], POT[1] + 0.19, POT[2]), 0.012 * (tilt > 0.6 ? 1 : 0)); }
      else pb.position.set(...RACK[PINK_I]);
      void POT; }
    if (place === "office") { const O = office; O.tick(F + 120); const j = joints(waltOffice(F), camLocal);
      if (name === "office") { O.pen.visible = true; O.pen.position.set(j.R.x, j.R.y + HAND_R + 0.02, j.R.z); O.pen.rotation.set(0.5, 0, 0.3); } else O.pen.visible = false; void LEDGER;
      O.crank.rotation.x = name === "sales" ? F * 0.4 : 0;
      const n = sacksN(name, F); O.sacks.forEach((sk, i) => { sk.visible = i < n; const pop = name === "sales" ? sm((F - B.first - (i - 1) * 9) / 4) : 1; sk.scale.setScalar(0.6 + 0.4 * pop); });
      if (name === "royalty") { const bj = joints(ACTORS.find((a) => a.id === "boss")!.pose(F), camLocal), sk = O.sacks[7]; const mid = bj.R.clone().add(bj.L).multiplyScalar(0.5); sk.position.set(mid.x, mid.y - 0.1, mid.z); sk.scale.setScalar(0.8); } else O.sacks[7].position.set(1.75, 0.3, -1.35); }
    if (place === "plant") { const j = joints(founderPose(F), camLocal), g = gooK(F), P = plant;
      const hr = j.R.clone().add(new THREE.Vector3(0, HAND_R, 0)), hl = j.L.clone().add(new THREE.Vector3(0, HAND_R, 0));
      P.strands[0].set(hr, hl, 0.012 + 0.01 * g); P.strands[1].set(hr, hl.clone().add(new THREE.Vector3(0, -0.12 * g, 0.03)), 0.008 * g);
      P.strands[2].set(hr, j.head.clone().addScaledVector(j.toCam, 0.2).add(new THREE.Vector3(0.05, -0.08, 0)), 0.008 * g);
      P.blobs.forEach((b, i) => { b.visible = g > 0.05; b.scale.setScalar(0.6 + 0.6 * g); b.position.copy(j.head).addScaledVector(j.toCam, 0.23).add(new THREE.Vector3([-0.12, 0.1, 0.02, -0.05][i], [0.05, 0.12, -0.12, 0.18][i], 0)); }); }
    if (place === "store") { const S = store, n = jarN(name, F); S.pieces.count = n;
      const wj = name === "store" ? joints(waltStore(F), camLocal) : null; S.box.visible = name === "store";
      if (wj) { const give = sm((F - B.takes) / 12); if (give < 0.8) { const mid = wj.R.clone().add(wj.L).multiplyScalar(0.5); S.box.position.set(mid.x, mid.y + HAND_R, mid.z); } else S.box.position.set(JAR[0] - 0.45, 0.975, JAR[2] + 0.05); S.box.rotation.y = 0.5; }
      [kid0, kid1].forEach((kp, i) => { const kj = joints(kp(F), camLocal, 0.75), b = S.bubbles[i], pn = S.pennies[i];
        const r = name === "now" ? 0.06 + 0.1 * sm((F - B.gum0 - i * 6 + 10) / 20) : name === "store" ? 0.13 * sm((F - B.day - i * 6) / 14) : 0; onLips(b, kj, r, 0.19);
        const pay = name === "store" && F >= B.penny + i * 6 && F < B.sell; pn.visible = pay; if (pay) pn.position.set(kj.R.x, kj.R.y + 0.06, kj.R.z); });
      void KIDS; }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
