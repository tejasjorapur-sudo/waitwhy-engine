// Popsicle short · THE WORLD: lights per place + the six places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildPorch, buildKitchen, buildBall, buildBeach, buildOffice, buildMoon, inkSet } from "./sets";
import { PLACE_AT, D_SCALE, B, CUP_P, CUP_K, shotAt, iceK, yearAt, grabK, paperK, ladderK, sm, type Place } from "./layout";
import { kidPorch, kidKitchen, frankKitchen, kid1, kid2, frankBall, fire1, fire2, q1, q2, frankStall as frankStallSafe, frankOffice, kidMoon, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff2e0", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  porch: { sun: [0.4, 0.8, 0.5], strength: 2.0, warm: "#d8e4ff", fill: 1.3, sky: "#a8b8e8", ground: "#e0e8f4", env: 0.3, char: { ...CH, color: "#e8eeff", ambient: "#a8b8e8" } },
  kitchen: { sun: [-0.4, 0.8, 0.5], strength: 2.4, warm: "#ffecd0", fill: 1.2, sky: "#c8d8f0", ground: "#f0e2c0", env: 0.32, char: CH },
  ball: { sun: [0.3, 0.85, 0.45], strength: 2.4, warm: "#fff0dc", fill: 1.25, sky: "#e0d8f0", ground: "#f2e8d0", env: 0.34, char: CH },
  beach: { sun: [0.5, 0.75, 0.45], strength: 2.8, warm: "#fff2dc", fill: 1.4, sky: "#a8ccf0", ground: "#e8d4a0", env: 0.4, char: CH },
  office: { sun: [-0.35, 0.8, 0.5], strength: 2.5, warm: "#fff4e4", fill: 1.3, sky: "#d8e0f8", ground: "#d8e0c8", env: 0.36, char: CH },
  moon: { sun: [0.3, 0.8, -0.5], strength: 1.6, warm: "#fff4c8", fill: 1.3, sky: "#8898d8", ground: "#3a5a4a", env: 0.28, char: { ...CH, color: "#f4f0e0", ambient: "#a8b8e8" } },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.porch, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9; sky.visible = false;
  const root = new THREE.Group(); scene.add(root);
  const porch = buildPorch(), kitchen = buildKitchen(), ball = buildBall(), beach = buildBeach(), office = buildOffice(), moon = buildMoon();
  const groups: Record<Place, THREE.Group> = { porch: porch.g, kitchen: kitchen.g, ball: ball.g, beach: beach.g, office: office.g, moon: moon.g };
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
    if (place === "porch" && name === "porch") { const n = sm((F - B.night4 + 6) / 14); light.sun.intensity = PL.strength * (1 - 0.45 * n); light.sun.color.set(PL.warm).lerp(new THREE.Color("#7f9cff"), n); light.sky.intensity = PL.fill * (1 - 0.35 * n); }
    if (place === "porch") { const P = porch, j = joints(kidPorch(F), camLocal), k = name === "porch" ? iceK(F) : 1;
      P.flakes.forEach((f, i) => { const [a, b, c] = f.userData.s as number[]; const t = ((F * 0.006 + b) % 1); f.position.set(-2.0 + 4 * a + 0.1 * Math.sin(F * 0.05 + i), 2.6 - 2.6 * t, -1.0 + 3 * c - 3.0 * (c > 0.5 ? 0 : 0)); f.visible = name !== "porch" || F >= B.night4 - 10; });
      (P.frost.material as THREE.MeshStandardMaterial).opacity = 1; P.frost.visible = k > 0.3;
      P.cup.soda.visible = k < 0.6; P.cup.ice.visible = k >= 0.6;
      const holding = name === "porch" && F < B.cup + 6;
      if (holding) { P.cup.g.position.copy(j.R).add(new THREE.Vector3(0, -0.02, 0)); } else P.cup.g.position.set(...CUP_P);
      P.cup.g.visible = name === "porch";
      P.pop.visible = name !== "porch"; if (P.pop.visible) inHand(P.pop, j, 0.1); }
    if (place === "kitchen") { const K = kitchen; K.tick(F + 200); K.pops.forEach((p) => (p.visible = false)); K.pages.forEach((p) => (p.visible = false));
      if (name === "title" || name === "stir") { const j = joints(kidKitchen(F), camLocal); K.cup.stick.position.set(0.01, 0.12, 0); K.cup.stick.rotation.set(0, 0, 0.12);
        if (name === "stir") { K.cup.stick.rotation.set(0.22 * Math.sin(F * 0.45), 0, 0.22 * Math.cos(F * 0.45)); } void j; K.cup.g.visible = true; K.setYear(1905); }
      else { K.cup.g.visible = false; const j = joints(frankKitchen(F), camLocal);
        if (name === "years") { const y = yearAt(F); K.setYear(y); const flipping = y > 1905 && y < 1922; K.pages.forEach((p, i) => { p.visible = flipping; const t = ((F * 0.25 + i / 3) % 1); p.position.set(-0.15 + 0.3 * t, 1.9 + 0.4 * t, -3.3 + 0.6 * t); p.rotation.set(-1.2 * t, 0.6 * t, 0.4 * t); }); }
        else { K.setYear(1924); inHand(K.pops[0], j, 0); [kid1, kid2].forEach((kp, i) => inHand(K.pops[i + 1], joints(kp(F), camLocal, 0.72), 0)); } } }
    if (place === "ball") { const Bl = ball, j = joints(frankBall(F), camLocal), mid = j.R.clone().add(j.L).multiplyScalar(0.5);
      Bl.tray.position.set(mid.x, mid.y + HAND_R, mid.z); Bl.tray.rotation.y = Math.atan2(j.toCam.x, j.toCam.z);
      [fire1, fire2].forEach((fp, i) => { const fj = joints(fp(F), camLocal), g = grabK(i, F); Bl.onTray[i].visible = g < 0.5; Bl.held[i].visible = g >= 0.5; if (g >= 0.5) inHand(Bl.held[i], fj, 0.15); }); }
    if (place === "beach") { const Be = beach; Be.wheel.rotation.z = F * 0.006; const fj = joints(frankStallSafe(F), camLocal);
      inHand(Be.held[2], fj, 0); [q1, q2].forEach((qp, i) => inHand(Be.held[i], joints(qp(F), camLocal), 0)); }
    if (place === "office") { const O = office; O.tick(F + 400); const j = joints(frankOffice(F), camLocal);
      O.paper.visible = name === "patent" && paperK(F) > 0.05; if (O.paper.visible) { const mid = j.head.clone().addScaledVector(j.toCam, 0.42); O.paper.position.set(mid.x, mid.y - 0.28, mid.z); O.paper.rotation.set(0, Math.atan2(j.toCam.x, j.toCam.z), 0); } }
    if (place === "moon") { const M = moon, j = joints(kidMoon(F), camLocal), k = ladderK(F), n = Math.round(4 + 86 * k);
      M.rungs.forEach((r, i) => (r.visible = i < n)); const h = 0.3 + n * 0.42; M.rails.forEach((r) => { r.scale.y = h; r.position.y = h / 2; });
      inHand(M.pop, j, 0); }
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
