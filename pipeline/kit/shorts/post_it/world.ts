// Post-it short · THE WORLD: lights (warm key, blue fill, painted sky over a CC0 HDRI, neutral tone mapping) + the five places + props per frame.
//   const W = mountWorld(scene, gl);  await W.load();      (inside delayRender)
//   every frame:  place the camera (postCam);  const e = W.update(F, cam);  …characters into W.chars[place];  W.siteLight(group, e)
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildLab, buildHall, buildChurch, buildMacro, buildOffice, noteState, inkSet, BOOKMARKS } from "./sets";
import { PLACE_AT, D_SCALE, JAR, SHELF, B, BURST, BOOTH, NOTE, LECTERN, shotAt, bookOpen, type Place } from "./layout";
import { chemistPose, coworkerPose, HAND_R, SHELF_JAR, BOOK_IN_HANDS, JAR_SMALL, LECTERN_TOP, peelK, handOut } from "./acting";

/** light of each place: key direction (where the light comes FROM), strength, warmth, fill, and what the characters read */
type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const LIGHTS: Record<Place, PlaceLight> = {
  lab: { sun: [-0.45, 0.82, 0.5], strength: 2.6, warm: "#fff0da", fill: 1.25, sky: "#cfe0ff", ground: "#f2e2c8", env: 0.35, char: { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 } },
  hall: { sun: [0.5, 0.8, 0.45], strength: 2.4, warm: "#ffe9c8", fill: 1.2, sky: "#d4defa", ground: "#f2dcc0", env: 0.32, char: { color: "#fff2e0", ambient: "#bcc6e6", shadow: "#3f2a3a", strength: 0.45 } },
  church: { sun: [0.25, 0.75, 0.65], strength: 2.2, warm: "#fff0dc", fill: 1.2, sky: "#a9c0f4", ground: "#e8cfa8", env: 0.3, char: { color: "#ffeed8", ambient: "#b0bce6", shadow: "#3f221b", strength: 0.5 } },
  macro: { sun: [-0.5, 0.75, 0.45], strength: 2.8, warm: "#fff4e2", fill: 1.35, sky: "#d2e2ff", ground: "#f6e6c8", env: 0.4, char: { color: "#fff8ee", ambient: "#bccaf0", shadow: "#4a293b", strength: 0.45 } },
  office: { sun: [-0.55, 0.78, 0.35], strength: 2.6, warm: "#fff2dc", fill: 1.25, sky: "#d0e0ff", ground: "#efe0c8", env: 0.35, char: { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 } },
};

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.lab, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9;
  const root = new THREE.Group(); scene.add(root);
  const lab = buildLab(), hall = buildHall(), church = buildChurch(), macro = buildMacro(), office = buildOffice();
  const groups: Record<Place, THREE.Group> = { lab: lab.g, hall: hall.g, church: church.g, macro: macro.g, office: office.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  // the characters' groups: one per place, 1 unit = 1 D
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const M = (v: number[]) => new THREE.Vector3(v[0] * D_SCALE, v[1] * D_SCALE, v[2] * D_SCALE);
  /** joints in place-local metres (the same solver the renderer uses), with the view direction of this frame */
  const hands = (pose: Pose3, camLocal: THREE.Vector3) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam); return { R: j.handR.clone().multiplyScalar(D_SCALE), L: j.handL.clone().multiplyScalar(D_SCALE) }; };
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], t = F / 30, o = PLACE_AT[place];
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, 14, 6); scene.userData.camera = cam;
    INK.color.set("#2e1a10");
    // ---- props of the place on screen ----
    if (place === "lab") { lab.live.forEach((f) => f(F));
      if (s.name === "shelf") { const h = hands(chemistPose(F), camLocal).R, placed = F >= B.shelf - 2;
        if (placed) lab.jar.position.set(SHELF_JAR[0] * D_SCALE, SHELF.top, SHELF_JAR[2] * D_SCALE); else lab.jar.position.set(h.x + JAR.r + HAND_R + 0.002, h.y - JAR.h * 0.5, h.z); }
      else lab.jar.position.set(JAR.at[0], 0.8, JAR.at[1]); }
    if (place === "hall") { hall.live.forEach((f) => f(F)); const h = hands(chemistPose(F), camLocal).R; hall.jar.position.set(h.x + JAR.r + HAND_R * 0.6, h.y - JAR.h * 0.5, h.z); }
    if (place === "church") { church.live.forEach((f) => f(F));
      const lect = s.name === "dab", pose = coworkerPose(F), hs = hands(pose, camLocal);
      // the book: in his hands (choir, burst) or on the lectern (dab)
      if (!lect) { const c = hs.R.clone().add(hs.L).multiplyScalar(0.5); church.book.position.set(c.x, c.y + 0.05, c.z); church.book.rotation.set(-1.1, pose.turn, 0, "YXZ"); }
      else { church.book.position.set(LECTERN.at[0] - 0.08, LECTERN_TOP(0, LECTERN.at[1]) + 0.03, LECTERN.at[1]); church.book.rotation.set(-Math.atan(0.18), 0, 0); }
      const open = lect ? Math.PI : bookOpen(F); church.cL.rotation.z = -(Math.PI - open) / 2 * 0 + (open - Math.PI) * 0.5; church.cR.rotation.z = (Math.PI - open) * 0.5;
      church.pot.visible = lect; church.pot.position.set(JAR_SMALL.at[0], LECTERN_TOP(JAR_SMALL.at[0], JAR_SMALL.at[1]), JAR_SMALL.at[1]);
      // the bookmarks: hidden before the burst, flying, then lying where they landed (they stay for the rest of the church shots)
      const bp = church.book.position, u = (F - BURST.fire) / 30;
      for (let i = 0; i < BOOKMARKS; i++) { const sd = church.seeds[i];
        if (u < 0) { dummy.position.set(0, -5, 0); dummy.scale.setScalar(0.001); }
        else { const fall = Math.max(0, u - 0.9 - (i % 7) * 0.06), up = Math.min(u, 0.9 + (i % 7) * 0.06), drag = 1 - Math.exp(-up * 2.2);
          const x = bp.x + sd.vx * drag * 0.7, z = bp.z + sd.vz * drag * 0.7, y = bp.y + sd.vy * drag * 0.6 - 0.55 * fall * fall * 1.2 - fall * 0.4;
          const land = y <= 0.004 + i * 0.0002, lx = x + (land ? 0 : 0.15 * Math.sin(u * 4 + i)), lz = z;
          dummy.position.set(lx, Math.max(0.004 + i * 0.0002, y), lz); dummy.rotation.set(land ? 0 : sd.s * u * 0.3, sd.ry + sd.s * u * 0.2, land ? 0 : 0.6 * Math.sin(u * 5 + i)); dummy.scale.setScalar(1); }
        dummy.updateMatrix(); church.bm.setMatrixAt(i, dummy.matrix); }
      church.bm.instanceMatrix.needsUpdate = true;
      // the world answers the burst: candles blown out at +1 f (and they stay out), the hymn-board card falls at +4 f and stays down, the glass flares at +12 f
      const blown = F >= BURST.fire + 1; church.candles.forEach((c) => { c.visible = !blown; c.scale.set(1, 1.7 * (1 + 0.04 * Math.sin(F * 1.7 + c.position.x)), 1); });
      const cf = Math.min(1, Math.max(0, (F - BURST.fire - 4) / 10)); church.card.position.set(2.6, 2.2 - 0.42 - 1.75 * cf * cf, -3.91 + 0.3 * cf); church.card.rotation.set(-1.4 * cf, 0, 0.6 * cf);
      if (cf >= 1) church.card.position.y = 0.075;
      church.glass.emissiveIntensity = 0.9 + 1.2 * Math.max(0, 1 - Math.abs(F - BURST.fire - 12) / 12);
      // S8: bookmarks with glue stay in the book; one is peeled off by his hand
      church.tabs.forEach((tb, i) => { tb.visible = lect && F >= B.dabs + i * 12; tb.position.set(LECTERN.at[0] - 0.2 + i * 0.08, LECTERN_TOP(0, LECTERN.at[1] + 0.12) + 0.045, LECTERN.at[1] + 0.12); tb.rotation.set(-Math.atan(0.18), 0, 0); });
      const pk = lect ? peelK(F) : 0; church.peeled.visible = lect && pk > 0; if (pk > 0) { church.tabs[3].visible = false; const h = hs.R; church.peeled.position.set(h.x, h.y - HAND_R - 0.04, h.z); church.peeled.rotation.set(0.3, 0, 0.2); }
    }
    if (place === "macro") { macro.live.forEach((f) => f(F)); const ns = noteState(F), N = NOTE.n, Rs = NOTE.sphereR;
      macro.note.position.set(NOTE.at[0], ns.bottom, NOTE.at[1]); macro.note.rotation.z = ns.tilt;   // peels up from its +x edge… tilt lifts the −x side
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const x = (i - (N - 1) / 2) * NOTE.pitch, z = (j - (N - 1) / 2) * NOTE.pitch;
        dummy.position.set(x, -0.6 * Rs * ns.squash, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1 + (1 - ns.squash) * 0.5, ns.squash, 1 + (1 - ns.squash) * 0.5); dummy.updateMatrix(); macro.sph.setMatrixAt(i * N + j, dummy.matrix); }
      macro.sph.instanceMatrix.needsUpdate = true; }
    if (place === "office") { office.live.forEach((f) => f(F)); const given = F < B.free - 10 ? 0 : Math.floor((F - B.free + 10) / 24) + (handOut(F) > 0.5 ? 1 : 0);
      office.pads.forEach((p, i) => { p.visible = i < 10 - Math.min(9, given); }); const k = handOut(F), h = hands(chemistPose(F), camLocal).R;
      office.inHand.visible = s.name === "samples" && k > 0.15; office.inHand.position.set(h.x, h.y - HAND_R - 0.015, h.z); }
    void up; void t; void BOOTH;
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
