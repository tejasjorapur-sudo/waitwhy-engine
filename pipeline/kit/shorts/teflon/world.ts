// Teflon short · THE WORLD: lights per place + the five places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildLab, buildKitchen, buildPlant, buildRiver, buildShop, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, TANK, TANK_H, RIG, PILE, PAN, MARC_R, shotAt, tankState, pourK, pileK, eggX, gasketK, castK, sm, type Place } from "./layout";
import { royPose, marcKitchen, marcRiver, buyer0, buyer1, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  lab: { sun: [0.4, 0.8, 0.5], strength: 2.5, warm: "#fff4e4", fill: 1.25, sky: "#d0e0ff", ground: "#e0dcd0", env: 0.34, char: CH },
  kitchen: { sun: [-0.4, 0.8, 0.5], strength: 2.4, warm: "#ffecd0", fill: 1.2, sky: "#c8d8f0", ground: "#f0e2c0", env: 0.32, char: CH },
  plant: { sun: [0.3, 0.85, 0.45], strength: 2.4, warm: "#f0f4ff", fill: 1.2, sky: "#c8d4e0", ground: "#a8b0a0", env: 0.32, char: { ...CH, color: "#f4f8ff" } },
  river: { sun: [0.5, 0.75, 0.45], strength: 2.8, warm: "#fff2dc", fill: 1.4, sky: "#a8ccf0", ground: "#8ab87a", env: 0.4, char: CH },
  shop: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#fff0e0", fill: 1.3, sky: "#d8dcf0", ground: "#efe2cc", env: 0.36, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.lab, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const lab = buildLab(), kitchen = buildKitchen(), plant = buildPlant(), river = buildRiver(), shop = buildShop();
  const groups: Record<Place, THREE.Group> = { lab: lab.g, kitchen: kitchen.g, plant: plant.g, river: river.g, shop: shop.g };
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
    if (place === "lab") { const j = joints(royPose(F), camLocal), L = lab, st = tankState(name, F), T = L.tank;
      L.tick(F + 500);
      if (st.held) { const mid = j.R.clone().add(j.L).multiplyScalar(0.5); T.g.position.set(mid.x, mid.y + HAND_R - 0.02, mid.z); T.g.rotation.set(0, 0, st.tilt); T.g.position.addScaledVector(new THREE.Vector3(-Math.sin(st.tilt), Math.cos(st.tilt), 0), -TANK_H * 0.45); }
      else { T.g.position.set(...TANK); T.g.rotation.set(0, 0, 0); }
      T.cap.visible = !st.open || (name === "open" && F < B.open + 10); if (name === "open" && F >= B.open && F < B.open + 10) { const k = (F - B.open) / 10; T.cap.position.set(-0.05 * k, TANK_H - 0.02 + 0.25 * k - 0.2 * k * k, 0); } else T.cap.position.set(0, TANK_H - 0.02, 0);
      L.hose.visible = false; if (L.hose.visible) { const a = new THREE.Vector3(TANK[0], TANK[1] + TANK_H, TANK[2]), b = new THREE.Vector3(RIG[0] + 0.17, RIG[1] + 0.2, RIG[2]); L.hose.position.copy(a).add(b).multiplyScalar(0.5); L.hose.scale.set(1, a.distanceTo(b), 1); L.hose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); }
      const pk = pileK(name, F); L.pile.visible = pk > 0.02; L.pile.scale.set(pk, 0.55 * pk, pk);
      const pr = pourK(name, F), mouth = new THREE.Vector3(0, TANK_H + 0.02, 0).applyEuler(T.g.rotation).add(T.g.position);
      L.pile.position.set(PILE[0], PILE[1], PILE[2]); if (st.held && st.tilt > 1) L.pile.position.set(mouth.x, PILE[1], mouth.z);
      L.stream.set(mouth, new THREE.Vector3(mouth.x, PILE[1] + 0.06 * pk, mouth.z), 0.022 * pr);
      L.flakes.children.forEach((c, i) => { c.visible = pr > 0.1; const t = ((F * 0.07 + i * 0.1) % 1); c.position.set(mouth.x + 0.04 * Math.sin(i * 2.1), mouth.y + (PILE[1] - mouth.y) * t, mouth.z + 0.04 * Math.cos(i * 1.7)); });
      const tests = name === "whip"; L.glue.visible = L.beaker.visible = L.dropper.visible = tests; L.beads.forEach((b) => (b.visible = false));
      if (tests) { const h = j.R.clone().add(new THREE.Vector3(0, HAND_R, 0));
        const which = F < B.water - 4 ? -1 : F < B.glue - 4 ? 0 : F < B.acid - 4 ? 1 : 2;
        L.glue.position.set(PILE[0] + 0.35, PILE[1], PILE[2] + 0.05); L.glue.rotation.set(0, 0, 0); L.beaker.position.set(PILE[0] - 0.3, PILE[1], PILE[2] + 0.05); L.beaker.rotation.set(0, 0, 0); L.dropper.position.set(PILE[0] + 0.2, PILE[1] + 0.06, PILE[2] + 0.15); L.dropper.rotation.set(0, 0, Math.PI / 2);
        if (which === 0) { L.dropper.position.copy(h).add(new THREE.Vector3(0, 0.02, 0)); L.dropper.rotation.set(0, 0, 0); }
        if (which === 1) { L.glue.position.copy(h).add(new THREE.Vector3(0, 0.02, 0)); L.glue.rotation.set(0, 0, Math.PI); }
        if (which === 2) { L.beaker.position.copy(h).add(new THREE.Vector3(0, 0.0, 0)); L.beaker.rotation.set(0, 0, 1.9); }
        const t0 = [B.water, B.glue, B.acid][Math.max(0, which)];
        if (which >= 0) L.beads.forEach((b, i) => { const u = (F - t0 - i * 4) / 18; if (u < 0 || u > 1.2) return; b.visible = true; const ang = i * 1.9 + which, top = new THREE.Vector3(PILE[0], PILE[1] + 0.09, PILE[2]);
          const fall = Math.min(1, u * 1.6), roll = Math.max(0, u * 1.6 - 1); b.position.set(top.x + Math.cos(ang) * 0.17 * roll, top.y + (1 - fall) * 0.25 - 0.08 * roll, top.z + Math.sin(ang) * 0.17 * roll); (b.material as THREE.MeshStandardMaterial).color.set(["#4ab0e8", "#f2c230", "#7ad84a"][which]); }); } }
    if (place === "kitchen") { const K = kitchen; K.tick(F + 200); const j = joints(marcKitchen(F), camLocal);
      const tilt = name === "pan" ? 0.12 * sm((F - 80) / 20) : name === "home" && F >= B.eggs - 2 ? 0.12 : 0; K.pan.rotation.set(0, -0.9, -tilt);
      K.egg.position.set(0.09 * eggX(name, F), 0, 0);
      const brushing = name === "home" && F >= B.does - 4 && F < B.eggs - 2; K.brush.visible = brushing; if (brushing) { K.brush.position.set(j.R.x, j.R.y + HAND_R - 0.02, j.R.z); K.brush.rotation.set(0.3, 0, 0.2); }
      void PAN; }
    if (place === "plant") { const k = gasketK(F); plant.gasket.position.x = 0.35 + 0.3 * (1 - k); }
    if (place === "river") { const R = river, j = joints(marcRiver(F), camLocal), c = castK(F), base = j.R.clone().add(new THREE.Vector3(0, HAND_R, 0));
      const dir = new THREE.Vector3(0.35, 0.55 + 0.35 * c, -1).normalize(), tip = base.clone().addScaledVector(dir, 1.6);
      R.rod.position.copy(base).addScaledVector(dir, 0.8); R.rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      const bob = new THREE.Vector3(0.9 + 0.3 * c, 0.02, MARC_R[1] - 3.2 - 0.6 * c); R.line.set(tip, bob, 0.012); R.bob.position.copy(bob);
      R.rings.forEach((r, i) => { const t = ((F * 0.02 + i * 0.5) % 1); r.position.set(bob.x, 0.015, bob.z); r.scale.setScalar(0.5 + 2.5 * t); (r.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t); }); }
    if (place === "shop") { [buyer0, buyer1].forEach((bp, i) => { const kj = joints(bp(F), camLocal), p = shop.held[i], g = sm((F - B.tefal - i * 8) / 8);
      if (g > 0.4) { p.position.set(kj.R.x, kj.R.y + HAND_R + 0.2, kj.R.z); p.rotation.set(0, 0.4 * (i ? -1 : 1), 0); } else { p.position.set(-0.6 + i * 1.3, 1.37, -3.1); p.rotation.set(0, 0, 0); } }); }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
