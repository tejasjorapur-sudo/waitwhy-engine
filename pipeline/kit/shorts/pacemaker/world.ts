// Pacemaker short · THE WORLD: lights per place + the five places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildSquare, buildShop, buildWard, buildBarn, buildSurgery, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, L, SOCKET, OPT, shotAt, beatK, boxBlip, unitsShown, plugOut, sm, type Place } from "./layout";
import { squarePose, shopPose, janitorPose, barnPose, docPose, UNIT_UP, HAND_R, placeK } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  square: { sun: [0.45, 0.7, 0.55], strength: 2.9, warm: "#ffe6c4", fill: 1.3, sky: "#c4d6ff", ground: "#e0d4c0", env: 0.38, char: { ...CH, color: "#fff2e0" } },
  shop: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0da", fill: 1.25, sky: "#c8dcff", ground: "#efe2cc", env: 0.34, char: CH },
  ward: { sun: [0.5, 0.8, 0.4], strength: 2.6, warm: "#f4f8ff", fill: 1.35, sky: "#d0e0ff", ground: "#e8f0ec", env: 0.38, char: { ...CH, color: "#f8fbff" } },
  barn: { sun: [-0.4, 0.75, 0.5], strength: 2.2, warm: "#ffd8a0", fill: 1.05, sky: "#b8a8d8", ground: "#d8b888", env: 0.28, char: { ...CH, color: "#ffe8c8", shadow: "#4a2a1b" } },
  surgery: { sun: [0.2, 0.9, 0.4], strength: 2.6, warm: "#f4fff8", fill: 1.35, sky: "#d0f0e4", ground: "#e0f0e8", env: 0.38, char: { ...CH, color: "#f4fff8" } },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.square, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9;
  const root = new THREE.Group(); scene.add(root);
  const square = buildSquare(), shop = buildShop(), ward = buildWard(), barn = buildBarn(), surgery = buildSurgery();
  const groups: Record<Place, THREE.Group> = { square: square.g, shop: shop.g, ward: ward.g, barn: barn.g, surgery: surgery.g };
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
    scene.environmentIntensity = PL.env; light.fit(cam, place === "square" ? 16 : 14, 6); scene.userData.camera = cam;
    sky.visible = place === "square";
    INK.color.set("#2e1a10");
    if (place === "square") { const sp = square.spots; square.place((i) => beatK(F, sp[i].ph)); square.halos.visible = true;
      square.held.g.visible = UNIT_UP(F);
      if (square.held.g.visible) { const h = hands(squarePose(F), camLocal).R; square.held.g.position.set(h.x, h.y + HAND_R + 0.16, h.z); square.held.g.lookAt(camLocal.x, h.y + 0.12, camLocal.z); square.held.led.scale.setScalar(1 + 1.2 * beatK(F)); } }
    if (place === "shop") { const p = shopPose(F), hh = hands(p, camLocal), blip = name === "pulse" ? boxBlip(F) : name === "idea" ? beatK(F) : 0;
      shop.bulbHot.visible = name === "pulse" && blip > 0.05; shop.bulbHot.scale.setScalar(0.8 + 0.6 * blip); shop.glow.intensity = (name === "pulse" ? 3.5 : 0) * blip;
      shop.drawScope(F, name === "pulse" || name === "idea");
      shop.resistor.visible = name === "bin" && F >= B.bin || name === "trash";
      if (shop.resistor.visible) { shop.resistor.position.set(hh.R.x, hh.R.y + HAND_R + 0.01, hh.R.z); shop.resistor.scale.setScalar(name === "trash" ? 3.5 : 1.8); }
      shop.boxHeld.visible = name === "idea"; shop.bulb.visible = true;
      if (shop.boxHeld.visible) { shop.boxHeld.position.copy(hh.R).add(hh.L).multiplyScalar(0.5); shop.boxHeld.position.y += HAND_R + 0.09; shop.boxHeld.lookAt(camLocal.x, shop.boxHeld.position.y, camLocal.z); shop.heldBulb.scale.setScalar(0.6 + 0.8 * blip); } }
    if (place === "ward") { const on = name === "ward" || F < B.plug; ward.lights.forEach((l, i) => { l.visible = on ? (i === 0 ? beatK(F) > 0.2 : true) : false; });
      const sock = new THREE.Vector3(SOCKET[0], SOCKET[1], SOCKET[2] + 0.02);
      if (name === "plug" && F >= B.plug - 2) { const h = hands(janitorPose(F), camLocal).R; ward.setPlug(sock.clone().lerp(new THREE.Vector3(h.x, h.y, h.z), plugOut(F))); } else ward.setPlug(sock); }
    if (place === "barn") { barn.units.count = name === "fifty" ? unitsShown(F) : 0; barn.leds.count = barn.units.count;
      barn.jar.visible = name === "barn"; if (barn.jar.visible) { const h = hands(barnPose(F), camLocal).R; barn.jar.position.set(h.x, h.y + HAND_R + 0.14, h.z); barn.jar.scale.setScalar(1.8); } }
    if (place === "surgery") { const k = placeK(F), h = hands(docPose(0)(F), camLocal).R, chest = new THREE.Vector3(OPT.at[0] + 0.2, OPT.top + 0.235, OPT.at[1] + 0.05);
      const p = new THREE.Vector3(h.x, h.y + HAND_R + 0.06, h.z); surgery.held.g.position.copy(F >= B.chest12 + 2 ? chest : p);
      surgery.held.g.rotation.set(F >= B.chest12 + 2 ? -Math.PI / 2 : 0, 0, 0); surgery.held.led.scale.setScalar(1 + 1.2 * beatK(F));
      const nh = F < B.end ? (F >= B.chest12 + 2 ? 1 : 0) : 1 + Math.floor(9 * sm((F - B.ten + 4) / 24)); surgery.hearts.forEach((m, i) => { m.visible = i < nh; m.scale.setScalar(1 + 0.4 * beatK(F, i * 3)); }); void k; }
    void L;
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
