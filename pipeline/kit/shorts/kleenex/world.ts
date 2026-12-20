// Kleenex short · THE WORLD: lights per place + the six places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildVanity, buildMill, buildAid, buildStock, buildOffice, buildStreet, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, BOX, BIN, shotAt, hookU, creamK, wipe, stackK, lettersK, throwK, crowdK, flyK, POPS, sm, type Place } from "./layout";
import { herPose, workerPose, soldierPose, nursePose, bossPose, manPose, walk0, walk1, pulling, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  vanity: { sun: [-0.4, 0.8, 0.5], strength: 2.4, warm: "#ffe8d8", fill: 1.25, sky: "#e8d8f0", ground: "#f4d8d8", env: 0.32, char: { ...CH, color: "#fff0e4" } },
  mill: { sun: [0.4, 0.8, 0.5], strength: 2.4, warm: "#fff4e4", fill: 1.2, sky: "#d0dcf0", ground: "#c8b898", env: 0.32, char: CH },
  aid: { sun: [0.3, 0.85, 0.45], strength: 2.3, warm: "#ffecc8", fill: 1.2, sky: "#e0d8c0", ground: "#c8b888", env: 0.3, char: { ...CH, color: "#fff0d8" } },
  stock: { sun: [0.35, 0.85, 0.45], strength: 2.4, warm: "#fff0dc", fill: 1.25, sky: "#d8d8e8", ground: "#a8584a", env: 0.32, char: CH },
  office: { sun: [-0.35, 0.8, 0.5], strength: 2.5, warm: "#fff4e4", fill: 1.3, sky: "#d8e0f8", ground: "#d8e0c8", env: 0.36, char: CH },
  street: { sun: [0.5, 0.75, 0.45], strength: 2.8, warm: "#fff2dc", fill: 1.4, sky: "#a8ccf0", ground: "#b8b0a0", env: 0.4, char: CH },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.vanity, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const vanity = buildVanity(), mill = buildMill(), aid = buildAid(), stock = buildStock(), office = buildOffice(), street = buildStreet();
  const groups: Record<Place, THREE.Group> = { vanity: vanity.g, mill: mill.g, aid: aid.g, stock: stock.g, office: office.g, street: street.g };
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
    if (place === "vanity") { const V = vanity; V.tick(F + 700); const j = joints(herPose(F), camLocal), ck = creamK(name, F);
      // cream on her cheek (her left = screen right of her face) and a dab on her forehead
      V.cream.visible = ck > 0.03; V.cream.scale.set(ck, ck * 0.8, ck * 0.4); V.cream.position.copy(onFace(j, 0.34, -0.05, -0.1)); face(V.cream, j);
      V.cream2.visible = ck > 0.03; V.cream2.scale.set(ck, ck * 0.7, ck * 0.35); V.cream2.position.copy(onFace(j, 0.34, 0.08, 0.06)); face(V.cream2, j);
      const wiping = name === "hook" || name === "insert" || name === "loop" || (name === "whip" && F >= B.wiping - 8);
      V.held.visible = name !== "box"; V.held.position.copy(j.R).add(new THREE.Vector3(0, HAND_R + 0.02, 0)); V.held.rotation.set(0.2, 0, 0.3); if (wiping) { lookLocal(V.held, j.head); }
      const [wx] = wipe(hookU(name, F)); void wx;
      // the pop-up box: a tissue stands in the slot; her hand pulls it out, the next one pops up
      // the pop-up box: a tissue stands in the slot; her hand grabs it and lifts it, then the next one pops up
      const inBox = name === "box", hold = inBox && pulling(F);
      if (inBox) { V.held.visible = hold; if (hold) { V.held.position.copy(j.R).add(new THREE.Vector3(0, HAND_R + 0.04, 0)); V.held.rotation.set(0.2, 0.3, 0.1); } }
      const last = Math.max(-999, ...POPS.filter((p) => F >= p + 14)), k = inBox && last > 0 ? sm((F - last - 14) / 6) : 1, grabbed = inBox && POPS.some((p) => F - p + 2 >= 10 && F < p + 14);
      V.popped.visible = !grabbed; V.popped.position.set(BOX[0], BOX[1] + 0.1 + 0.05 * k, BOX[2]); V.popped.rotation.set(0, 0, 0); V.popped.scale.set(1, 0.3 + 0.7 * k, 1); }
    if (place === "mill") { joints(workerPose(F), camLocal); mill.roll.rotation.x = F * 0.04; mill.stripes.rotation.x = F * 0.04; }
    if (place === "aid") { const A = aid, sj = joints(soldierPose(F), camLocal), nj = joints(nursePose(F), camLocal);
      A.mask.position.copy(onFace(sj, 0.31, 0.03)); face(A.mask, sj);
      const a = nj.R.clone().add(new THREE.Vector3(0, HAND_R, 0)), b = nj.L.clone().add(new THREE.Vector3(0, HAND_R, 0));
      A.roll.position.copy(a); A.roll.rotation.set(0, 0, Math.PI / 2);
      const L2 = a.distanceTo(b); A.strip.visible = L2 > 0.12; A.strip.position.copy(a).add(b).multiplyScalar(0.5); A.strip.scale.set(L2, 1, 1); lookLocal(A.strip, A.strip.position.clone().add(nj.toCam)); }
    if (place === "stock") { const k = stackK(F); stock.cols.forEach((c, i) => { c.children.forEach((b, n) => { b.visible = n < Math.round((2 + (i % 3)) + 4 * k); }); }); }
    if (place === "office") { const O = office; O.tick(F + 400); const j = joints(bossPose(F), camLocal), k = lettersK(F);
      O.env.children.forEach((e) => { e.visible = e.userData.i < 6 + 34 * k; });
      const mid = j.R.clone().add(j.L).multiplyScalar(0.5); O.letter.position.set(mid.x, mid.y + 0.1, mid.z); O.letter.lookAt(new THREE.Vector3(cam.position.x, mid.y + 0.1, cam.position.z)); }
    if (place === "street") { const S = street, js = [joints(manPose(F), camLocal), joints(walk0(F), camLocal), joints(walk1(F), camLocal)];
      js.forEach((j, i) => { const t = S.held[i]; t.visible = true; t.position.copy(j.R).add(new THREE.Vector3(0, HAND_R + 0.03, 0)); t.rotation.set(0.3, 0, 0.2); });
      if (name === "street") { const th = throwK(F); S.held[0].visible = th < 0.95; if (th > 0.5) { const k = (th - 0.5) / 0.5; S.held[0].position.lerp(new THREE.Vector3(BIN[0], 0.55, BIN[2]), k); } }
      const fk = flyK(F), ck = crowdK(F); S.fly.forEach((t, i) => { const j = js[i % 3], t0 = Math.max(0, fk - (i >> 2) * 0.15); t.visible = name === "crowd" && fk > 0 && t0 > 0 && t0 < 1.6;
        if (t.visible) { t.position.copy(j.head).add(new THREE.Vector3(Math.sin(i * 2.3) * 0.5 * t0, 0.2 + 0.7 * t0 - 0.25 * t0 * t0, Math.cos(i * 1.7) * 0.3 * t0)); t.rotation.set(F * 0.1 + i, F * 0.07, i); } }); void ck; }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
