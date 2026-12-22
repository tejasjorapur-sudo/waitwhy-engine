// Safety pin short · THE WORLD: lights per place + the six places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildShop, buildOffice, buildVault, buildStore, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, shotAt, clasp, smokeK, moneyK, throwK, needleK, sm, type Place } from "./layout";
import { walterShop, walterOffice, buyerPose, buyerVault, rivalPose, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  shop: { sun: [-0.4, 0.8, 0.5], strength: 2.4, warm: "#ffecd0", fill: 1.25, sky: "#c8d8f0", ground: "#f0e2c0", env: 0.32, char: CH },
  office: { sun: [-0.35, 0.8, 0.5], strength: 2.5, warm: "#fff4e4", fill: 1.3, sky: "#d8e0f8", ground: "#d8e0c8", env: 0.36, char: CH },
  vault: { sun: [0.3, 0.85, 0.45], strength: 2.4, warm: "#fff0d0", fill: 1.25, sky: "#d8e8e0", ground: "#e8dcc0", env: 0.34, char: CH },
  store: { sun: [0.35, 0.8, 0.5], strength: 2.5, warm: "#fff2e4", fill: 1.3, sky: "#e8d8f0", ground: "#f0e0e0", env: 0.36, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.shop, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const shop = buildShop(), office = buildOffice(), vault = buildVault(), store = buildStore();
  const groups: Record<Place, THREE.Group> = { shop: shop.g, office: office.g, vault: vault.g, store: store.g };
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
    const up = new THREE.Vector3(0, 1, 0);
    /** a point on someone's face: in front of the head toward the camera, dy below the head centre */
    const onFace = (j: ReturnType<typeof joints>, fwd: number, dy: number, side = 0) => { const sideV = new THREE.Vector3().crossVectors(up, j.toCam).normalize(); return j.head.clone().addScaledVector(j.toCam, fwd).addScaledVector(sideV, side).add(new THREE.Vector3(0, dy, 0)); };
    /** lookAt with a place-local target (three's lookAt takes world coordinates) */
    const lookLocal = (o: THREE.Object3D, p: THREE.Vector3) => { o.parent!.updateMatrixWorld(); o.lookAt(o.parent!.localToWorld(p.clone())); };
    const face = (o: THREE.Object3D, j: ReturnType<typeof joints>) => lookLocal(o, o.position.clone().add(j.toCam));
    /** a pop held upright in a hand (the stick in the fist) */
    const inHand = (p: THREE.Object3D, j: ReturnType<typeof joints>, tilt = 0) => { p.visible = true; p.position.copy(j.R).add(new THREE.Vector3(0, HAND_R - 0.04, 0)); p.rotation.set(0, 0, tilt); lookY(p, j); };
    const lookY = (p: THREE.Object3D, j: ReturnType<typeof joints>) => { p.rotation.y = Math.atan2(j.toCam.x, j.toCam.z); };
    /** a prop held in a hand, turned to the camera, origin a little above the fist */
    const holdAt = (p: THREE.Object3D, hand: THREE.Vector3, j: ReturnType<typeof joints>, dy = HAND_R - 0.03, tilt = 0) => { p.visible = true; p.position.copy(hand).add(new THREE.Vector3(0, dy, 0)); p.rotation.set(0, 0, tilt); lookY(p, j); };
    if (place === "shop") { const S = shop, j = joints(walterShop(F), camLocal), flash = name === "machine";
      S.machine.g.visible = flash; S.iou.visible = !flash; S.machine.needle.position.y = 0.2 - 0.05 * needleK(F); S.machine.wheel.rotation.x = F * 0.3;
      S.held.g.visible = name === "hook" || name === "insert" || name === "loop"; if (S.held.g.visible) { holdAt(S.held.g, j.R, j, HAND_R + 0.03, 0.18 + 0.05 * Math.sin(F * 0.12)); S.held.leg.rotation.z = 0; }
      S.hero.g.visible = name === "pin"; S.hero.leg.rotation.z = -0.55 * (1 - clasp(F, name));
      S.wire.visible = name === "twist"; if (S.wire.visible) { const mid = j.R.clone().add(j.L).multiplyScalar(0.5); S.wire.position.copy(mid).add(new THREE.Vector3(0, 0.03, 0)); S.wire.rotation.set(0.2, Math.atan2(j.toCam.x, j.toCam.z), F * 0.45); S.wire.scale.setScalar(1 + 0.6 * sm((F - B.twists) / 40)); }
      const k = name === "twist" ? smokeK(F) : 0; S.smoke.forEach((s, i) => { const t = ((F * 0.02 + i / 8) % 1), base = (i % 2 ? j.R : j.L); s.visible = k > 0.02; if (!s.visible) return;
        s.position.copy(base).add(new THREE.Vector3(0.04 * Math.sin(i * 2.1 + F * 0.1), 0.05 + 0.22 * t, 0.03 * Math.cos(i))); s.scale.setScalar((0.5 + 1.6 * t) * k); (s.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - t) * k; }); }
    if (place === "office") { const O = office; O.tick(F + 400); O.bills.visible = false; O.fan.visible = false; O.fan2.visible = false;
      if (name === "sells") { const k = moneyK(F), w = joints(walterOffice(F), camLocal), b = joints(buyerPose(F), camLocal); holdAt(O.bills, k < 0.6 ? b.L : w.R, k < 0.6 ? b : w, HAND_R - 0.04, 0); }
      else { const w = joints(walterOffice(F), camLocal); holdAt(O.fan, w.R, w, HAND_R - 0.04, -0.2); holdAt(O.fan2, w.L, w, HAND_R - 0.04, 0.25); } }
    if (place === "vault") { const V = vault, j = joints(buyerVault(F), camLocal), mid = j.R.clone().add(j.L).multiplyScalar(0.5), k = throwK(F);
      V.flying.forEach((c, i) => { const t = ((F - B.millions + 6) * 0.025 + i / 18) % 1; c.visible = k > 0.3 && F >= B.millions - 8; if (!c.visible) return; const a = i * 2.4;
        c.position.set(mid.x + Math.cos(a) * 0.7 * t, mid.y + 1.4 * t - 1.6 * t * t + 0.1, mid.z + Math.sin(a) * 0.4 * t + 0.1 * t); c.rotation.set(F * 0.2 + i, F * 0.15, i); });
      V.rain.forEach((p, i) => { const t = ((F * 0.012 + (i * 0.37) % 1) % 1), x = -1.6 + ((i * 0.61) % 1) * 3.2, z = -3.0 + ((i * 0.43) % 1) * 2.0; p.g.position.set(x, 3.0 - 3.0 * t, z); p.g.rotation.set(F * 0.05 + i, i, F * 0.08 + i * 0.5); p.g.visible = F >= shotAt(F).f0 + 4; }); }
    if (place === "store") { const S = store, j = joints(rivalPose(F), camLocal); holdAt(S.bag, j.R, j, HAND_R + 0.04, 0); S.machines.forEach((m, i) => { m.wheel.rotation.x = F * 0.2 + i; m.needle.position.y = 0.2 - 0.05 * needleK(F + i * 3); }); }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
