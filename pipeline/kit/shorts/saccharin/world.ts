// Saccharin short · THE WORLD: lights per place + the six places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildDining, buildLab, buildBath, buildFactory, buildShop, buildOval, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, TAR, BEAKERS, SWEET_I, TUB, CUP, shotAt, sparkK, tasting, coinsK, tabletK, sm, type Place } from "./layout";
import { fahlDining, fahlLab, fahlBath, fahlRich, buyer0, buyer1, clerkPose, presPose, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  dining: { sun: [-0.4, 0.8, 0.5], strength: 2.3, warm: "#ffe0b8", fill: 1.15, sky: "#d8c8f0", ground: "#f0d8b8", env: 0.3, char: { ...CH, color: "#ffe8cc" } },
  lab: { sun: [0.4, 0.8, 0.5], strength: 2.5, warm: "#fff4e4", fill: 1.25, sky: "#d0e0ff", ground: "#e0dcd0", env: 0.34, char: CH },
  bath: { sun: [0.4, 0.85, 0.5], strength: 2.4, warm: "#f4f8ff", fill: 1.35, sky: "#d0e8f8", ground: "#e8f0f0", env: 0.36, char: CH },
  factory: { sun: [0.3, 0.85, 0.45], strength: 2.4, warm: "#fff0dc", fill: 1.2, sky: "#c8d4e0", ground: "#b8a890", env: 0.32, char: CH },
  shop: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0e0", fill: 1.3, sky: "#d8dcf0", ground: "#efe2cc", env: 0.36, char: CH },
  oval: { sun: [0.35, 0.8, 0.5], strength: 2.5, warm: "#fff4e4", fill: 1.3, sky: "#d8e0f8", ground: "#e8dcb8", env: 0.36, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.dining, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const dining = buildDining(), lab = buildLab(), bath = buildBath(), factory = buildFactory(), shop = buildShop(), oval = buildOval();
  const groups: Record<Place, THREE.Group> = { dining: dining.g, lab: lab.g, bath: bath.g, factory: factory.g, shop: shop.g, oval: oval.g };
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
    const V = (p: number[]) => new THREE.Vector3(p[0], p[1], p[2]);
    if (place === "dining") { const Dn = dining, j = joints(fahlDining(F), camLocal); Dn.tick(F + 900);
      Dn.flame.scale.set(1, 1 + 0.15 * Math.sin(F * 0.9), 1);
      const hookish = name !== "dinner", k = sparkK(name, F);
      // the bitten roll: at his right hand in the hook/loop, at the hand while he bites at dinner
      Dn.held.visible = true; Dn.held.position.copy(j.R).add(new THREE.Vector3(0, HAND_R + 0.03, 0)); Dn.held.rotation.set(0, -0.6, 0.2);
      Dn.spark.set(j.L.clone().add(new THREE.Vector3(0, 0.05, 0)), hookish ? 0.12 : 0.09, k, F);
      Dn.spark2.set(j.R.clone().add(new THREE.Vector3(0, 0.06, 0)), 0.1, hookish ? k : 0, F); }
    if (place === "lab") { const Lb = lab; Lb.tick(F + 300); const fl = fahlLab(F), j = joints(fl, camLocal);
      // the tar bubbles and smokes
      Lb.bubbles.forEach((b, i) => { const t = ((F * 0.03 + i * 0.33) % 1); b.position.set(TAR[0] + 0.06 * Math.cos(i * 2.2), TAR[1] + 0.27 + 0.02 * Math.sin(t * Math.PI), TAR[2] + 0.06 * Math.sin(i * 2.2)); b.scale.setScalar(0.4 + t); });
      Lb.smoke.forEach((b, i) => { const t = ((F * 0.012 + i * 0.25) % 1); b.position.set(TAR[0] + 0.05 * Math.sin(t * 6 + i), TAR[1] + 0.32 + 0.6 * t, TAR[2]); b.scale.setScalar(0.6 + 1.4 * t); (b.material as THREE.MeshStandardMaterial).opacity = 0.45 * (1 - t); });
      const stirring = name === "work"; Lb.stick.position.set(TAR[0], TAR[1] + 0.4, TAR[2]); Lb.stick.rotation.set(0, 0, 0.25);
      if (stirring) { Lb.stick.position.copy(j.R).add(new THREE.Vector3(0, -0.12, 0)); Lb.stick.rotation.set(0.1, 0, 0.15); }
      Lb.beakers.forEach((b, i) => { b.position.set(...BEAKERS[i]); b.rotation.set(0, 0, 0); });
      const k = tasting(F); let heldI = -1;
      if (name === "whip" && k >= 0) heldI = k; if (name === "sweet") heldI = SWEET_I;
      if (heldI >= 0) { const b = Lb.beakers[heldI]; b.position.copy(j.R).add(new THREE.Vector3(0, HAND_R - 0.03, 0)); if (name === "sweet") b.rotation.set(0, 0, 0); }
      Lb.spark.set(name === "sweet" ? j.R.clone().add(new THREE.Vector3(0, 0.12, 0)) : V(BEAKERS[SWEET_I]), 0.16, sparkK(name, F), F);
      Lb.paper.visible = name === "patent"; if (name === "patent") { const mid = j.head.clone().addScaledVector(j.toCam, 0.28); Lb.paper.position.set(mid.x, mid.y - 0.2, mid.z); Lb.paper.lookAt(new THREE.Vector3(cam.position.x, mid.y + 0.12, cam.position.z)); } }
    if (place === "bath") { const Ba = bath, j = joints(fahlBath(F), camLocal), k = sparkK(name, F);
      Ba.water.scale.y = 1; (Ba.water.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 + 0.6 * k;
      Ba.duck.position.set(TUB.at[0] + 0.35 + 0.03 * Math.sin(F * 0.08), TUB.h - 0.06 + 0.01 * Math.sin(F * 0.2), TUB.at[1] + 0.05);
      Ba.grains.forEach((g, i) => { const t = ((F - B.pinch + 4 - i * 3) / 14); g.visible = t > 0 && t < 1; g.position.set(j.R.x + 0.02 * Math.sin(i * 2), j.R.y - (j.R.y - TUB.h + 0.06) * t, j.R.z + 0.02 * Math.cos(i * 2)); });
      Ba.spark.set(new THREE.Vector3(TUB.at[0], TUB.h, TUB.at[1]), 0.6, k, F); }
    if (place === "factory") { joints(fahlRich(F), camLocal); const ck = coinsK(F); factory.coins.children.forEach((c) => { c.visible = c.userData.i < 8 + 32 * ck; }); }
    if (place === "shop") { joints(clerkPose(F), camLocal); [buyer0, buyer1].forEach((bp, i) => { const kj = joints(bp(F), camLocal), t = shop.held[i], g = sm((F - B.saccharin13 - i * 8) / 8);
        if (g > 0.4) { t.position.set(kj.R.x, kj.R.y + HAND_R - 0.02, kj.R.z); } else { t.position.set(-0.15 + i * 0.3, 0.98, -1.75); } });
      const cj = joints(clerkPose(F), camLocal); shop.held[2].position.set(cj.R.x, cj.R.y + HAND_R - 0.02, cj.R.z); }
    if (place === "oval") { const O = oval, j = joints(presPose(F), camLocal), t = tabletK(F);
      const top = new THREE.Vector3(CUP[0], CUP[1] + 0.078, CUP[2]); O.tablet.visible = t < 0.98; O.tablet.position.copy(j.R).add(new THREE.Vector3(0, -0.01, 0)).lerp(top, t);
      const sp = (F - B.uses - 4) / 14; O.splash.visible = sp > 0 && sp < 1; O.splash.position.copy(top).add(new THREE.Vector3(0, 0.002, 0)); O.splash.scale.setScalar(1 + 3 * Math.max(0, sp)); (O.splash.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - Math.max(0, sp)); }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
