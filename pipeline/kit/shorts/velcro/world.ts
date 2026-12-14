// Velcro short · THE WORLD: lights per place + the five places + the dog + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildTrail, buildStudy, buildWeave, buildMacro, buildCapsule, buildDog, inkSet, FIBRES, GEAR } from "./sets";
import { PLACE_AT, D_SCALE, B, L, DESK, HL, BURRS, shotAt, strapOpen, hookDown, tug, calYear, sm, type Place } from "./layout";
import { trailPose, homePose, lyonManPose, weaverPose, ladyPose, astroPose, dogPose, BURR_UP, SCOPE_STAGE, HAND_R, tossK, stickK } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  trail: { sun: [0.55, 0.75, 0.5], strength: 3.0, warm: "#fff2d8", fill: 1.35, sky: "#bcd6ff", ground: "#cfe0a8", env: 0.4, char: { ...CH, color: "#fff4e2" } },
  study: { sun: [-0.45, 0.8, 0.45], strength: 2.5, warm: "#ffe8c4", fill: 1.25, sky: "#c8d8f8", ground: "#efdcc0", env: 0.34, char: { ...CH, color: "#fff0da" } },
  weave: { sun: [0.5, 0.78, 0.4], strength: 2.5, warm: "#ffe6c8", fill: 1.25, sky: "#d0c8f0", ground: "#f2d8c0", env: 0.34, char: { ...CH, color: "#fff0dc", shadow: "#4a293b" } },
  macro: { sun: [-0.5, 0.75, 0.45], strength: 2.8, warm: "#fff4e2", fill: 1.35, sky: "#d2e2ff", ground: "#f6e6c8", env: 0.4, char: CH },
  capsule: { sun: [0.3, 0.85, 0.5], strength: 2.3, warm: "#eef4ff", fill: 1.4, sky: "#c8d8ff", ground: "#d8dce2", env: 0.4, char: { ...CH, color: "#f4f8ff" } },
};
const hash = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.trail, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9;
  const root = new THREE.Group(); scene.add(root);
  const trail = buildTrail(), study = buildStudy(), weave = buildWeave(), macro = buildMacro(), capsule = buildCapsule();
  const groups: Record<Place, THREE.Group> = { trail: trail.g, study: study.g, weave: weave.g, macro: macro.g, capsule: capsule.g };
  const dogs: Partial<Record<Place, ReturnType<typeof buildDog>>> = { trail: buildDog(), study: buildDog() };
  for (const [k, dg] of Object.entries(dogs)) groups[k as Place].add(dg!.g);
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const hands = (pose: Pose3, camLocal: THREE.Vector3) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam); return { R: j.handR.clone().multiplyScalar(D_SCALE), L: j.handL.clone().multiplyScalar(D_SCALE) }; };
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
  const between = (o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) => { o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize()); };

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place], name = s.name;
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, place === "trail" ? 18 : 14, 6); scene.userData.camera = cam;
    sky.visible = place === "trail";
    INK.color.set("#2e1a10");
    // the dog
    const dp = dogPose(F);
    for (const [k, dg] of Object.entries(dogs)) { dg!.g.visible = !!dp && dp.place === k; }
    if (dp) { const dg = dogs[dp.place]!; dg.g.position.set(dp.at[0], dp.y, dp.at[1]); dg.g.rotation.y = dp.turn; dg.pose(dp.trot, dp.wag, dp.head, dp.sit);
      const n = name === "hunt" || name === "wash" ? 0 : name === "home" ? Math.round(BURRS * sm((F - B.covered + 6) / (B.burrs3 + 8 - B.covered + 6))) : BURRS; dg.burrs.count = n; }
    if (place === "trail") { trail.live.forEach((f) => f(F));
      trail.strap.rotation.z = 2.3 * strapOpen(F);
      trail.burrHand.visible = BURR_UP(F);
      if (trail.burrHand.visible) { const h = hands(trailPose(F), camLocal).L; trail.burrHand.position.set(h.x, h.y + HAND_R + 0.06, h.z); trail.burrHand.rotation.set(F * 0.01, 0.4, 0); trail.burrHand.scale.setScalar(2.8); } }
    if (place === "study") { study.live.forEach((f) => f(F));
      const ps = homePose(F), hh = hands(ps, camLocal);
      study.tub.visible = name === "wash";
      study.glow.intensity = name === "nylon" ? 3.5 : 0; study.beam.visible = name === "nylon"; study.bulb.visible = name === "nylon" || name === "years";
      study.setYear(name === "years" ? calYear(F) : name === "wash" ? 1951 : 1941);
      study.pile.count = name === "years" ? Math.round(4 + 22 * sm((F - L(10)) / (B.names - L(10)))) : name === "wash" ? 26 : 3;
      study.burrHand.visible = name === "micro";
      if (study.burrHand.visible) { const put = F >= B.puts + 6; if (put) study.burrHand.position.set(SCOPE_STAGE[0] * D_SCALE, SCOPE_STAGE[1] * D_SCALE - HAND_R + 0.0, SCOPE_STAGE[2] * D_SCALE); else study.burrHand.position.set(hh.R.x, hh.R.y + HAND_R + 0.02, hh.R.z); }
      study.strip.visible = name === "idea" || name === "nylon";
      if (name === "idea") { between(study.strip, hh.R, hh.L); study.strip.scale.set(hh.R.distanceTo(hh.L) / 0.36, 1, 1); study.strip.rotateX(Math.PI / 2 * 0); }
      study.toolbox.visible = name === "nylon";
      if (name === "nylon") { study.strip.scale.set(0.7, 1, 1); study.strip.position.set(hh.R.x, hh.R.y - 0.12, hh.R.z); study.strip.rotation.set(0, 0, Math.PI / 2);
        const lifted = F >= B.finally - 4, h0 = hands(homePose(B.finally - 4), camLocal).R;
        if (lifted) study.toolbox.position.set(hh.R.x, hh.R.y - 0.25, hh.R.z); else study.toolbox.position.set(h0.x, DESK.top + 0.18, h0.z);
        study.toolbox.rotation.set(0, 0, lifted ? 0.08 * Math.sin(F * 0.3) : 0); }
      study.velvet.visible = name === "years" && F >= B.velours - 6; study.crochet.visible = name === "years" && F >= B.crochet - 6;
      if (study.velvet.visible) { study.velvet.position.set(hh.L.x, hh.L.y + HAND_R + 0.12, hh.L.z); study.velvet.lookAt(camLocal); }
      if (study.crochet.visible) { study.crochet.position.set(hh.R.x, hh.R.y - 0.05, hh.R.z); study.crochet.rotation.set(0, 0, -0.25); } }
    if (place === "weave") { weave.live.forEach((f) => f(F));
      weave.stripMan.visible = name === "lyon" && F < B.helps - 4; weave.stripHelp.visible = name === "lyon" && F >= B.helps - 4; weave.stripLady.visible = name === "fashion"; weave.fibres.visible = name === "lyon" && F >= B.wear - 4;
      if (weave.stripMan.visible) { const h = hands(lyonManPose(F), camLocal).R; weave.stripMan.position.set(h.x, h.y + HAND_R + 0.07, h.z); weave.stripMan.rotation.set(0, 0, 0.2); weave.stripMan.lookAt(camLocal); }
      if (weave.stripHelp.visible) { const hh = hands(weaverPose(1)(F), camLocal), fray = sm((F - B.wear + 4) / 20); between(weave.stripHelp, hh.R, hh.L); weave.stripHelp.position.y += 0.08; weave.stripHelp.scale.set(1.6, 1.5 * (1 - 0.55 * fray), 1.5);
        for (let i = 0; i < FIBRES; i++) { const u = ((F - B.wear + 4 + i * 2.3) % 30) / 30, x0 = (hash(i, 1) - 0.5) * 0.3;
          dummy.position.copy(weave.stripHelp.position).add(new THREE.Vector3(x0, -u * 1.0, (hash(i, 2) - 0.5) * 0.06)); dummy.rotation.set(u * 6 + i, i, u * 4); dummy.scale.setScalar(1); dummy.updateMatrix(); weave.fibres.setMatrixAt(i, dummy.matrix); }
        weave.fibres.instanceMatrix.needsUpdate = true; }
      if (weave.stripLady.visible) { const t = tossK(F), h = hands(ladyPose(F), camLocal).R;
        if (F < B.ugly + 6) { weave.stripLady.position.set(h.x, h.y + HAND_R + 0.05, h.z); weave.stripLady.rotation.set(0, 0, 0.3 + 1.5 * t); }
        else { const u = Math.min(1.4, (F - B.ugly - 6) / 14), h1 = hands(ladyPose(B.ugly + 6), camLocal).R; weave.stripLady.position.set(h1.x - 0.4 * u, h1.y + 0.5 * u - 1.6 * u * u, h1.z - 0.9 * u); weave.stripLady.rotation.set(u * 5, u * 3, 1.8 + u * 6); } } }
    if (place === "macro") { macro.live.forEach((f) => f(F));
      const dn = hookDown(F), tg = tug(F), y = 2.3 - (2.3 - 0.95) * dn + tg; macro.burrTop.position.set(0, y, -0.2);
      for (let i = 0; i < macro.n; i++) { const ix = i % HL.nx, iz = Math.floor(i / HL.nx), x = (ix - (HL.nx - 1) / 2) * HL.pitch + 0.08, z = (iz - (HL.nz - 1) / 2) * HL.pitch - 0.2, st = tg * 2.2;
        dummy.position.set(x, 0.16 + 0.1 * (1 + st) + 0.02 * Math.sin(F * 0.1 + i), z); dummy.rotation.set(0, Math.PI / 2, 0); dummy.scale.set(1, 1 + st, 1); dummy.updateMatrix(); macro.loops.setMatrixAt(i, dummy.matrix); }
      macro.loops.instanceMatrix.needsUpdate = true; }
    if (place === "capsule") { capsule.live.forEach((f) => f(F));
      const h = hands(astroPose(F), camLocal).R, k = stickK(F);
      capsule.items.forEach((it, i) => { const slot = new THREE.Vector3(-1.0 + (i % 3) * 0.36, 1.15 + Math.floor(i / 3) * 0.32, -2.33);
        if (i === GEAR - 1) { const held = new THREE.Vector3(h.x, h.y + HAND_R + 0.12, h.z); it.position.copy(held.lerp(slot, k)); it.rotation.set(0, 0, (1 - k) * 0.4 * Math.sin(F * 0.1)); }
        else { it.position.copy(slot); it.rotation.set(0, 0, 0); } });
      capsule.floaters.children.forEach((c, i) => { c.rotation.set(F * 0.02 * (i + 1), F * 0.015, F * 0.01 * i); c.position.y = 2.9 - (i % 2) * 0.4 + 0.08 * Math.sin(F * 0.05 + i); }); }
    void up; void GEAR;
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
