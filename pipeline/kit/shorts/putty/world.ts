// Silly Putty short · THE WORLD: lights per place + the four places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildOffice, buildLab, buildParty, buildMacro, inkSet, EGGS, EGG_R, SHARDS } from "./sets";
import { PLACE_AT, D_SCALE, B, L, DESK, BENCH, ENG_AT, CHAINS, FRAMES, shotAt, avalanche, bounceAt, stretchK, pullApart, hitK, type Place } from "./layout";
import { sellerPose, engineerPose, guestPose, gooHolder, gooHandsK, EGG_UP, SLAM, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const CH = { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 };
const LIGHTS: Record<Place, PlaceLight> = {
  office: { sun: [0.45, 0.8, 0.45], strength: 2.6, warm: "#ffeccc", fill: 1.25, sky: "#c8d8f8", ground: "#efdcc0", env: 0.34, char: { ...CH, color: "#fff2e0" } },
  lab: { sun: [-0.5, 0.8, 0.45], strength: 2.6, warm: "#fff0da", fill: 1.3, sky: "#c8dcff", ground: "#efe2cc", env: 0.36, char: CH },
  party: { sun: [0.5, 0.78, 0.4], strength: 2.5, warm: "#ffe2c0", fill: 1.2, sky: "#d0c8f0", ground: "#f2d4c0", env: 0.32, char: { ...CH, color: "#fff0dc", shadow: "#4a293b" } },
  macro: { sun: [-0.5, 0.75, 0.45], strength: 2.8, warm: "#fff4e2", fill: 1.35, sky: "#d2e2ff", ground: "#f6e6c8", env: 0.4, char: CH },
};
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const hash = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.office, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9;
  const root = new THREE.Group(); scene.add(root);
  const office = buildOffice(), lab = buildLab(), party = buildParty(), macro = buildMacro();
  const groups: Record<Place, THREE.Group> = { office: office.g, lab: lab.g, party: party.g, macro: macro.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const hands = (pose: Pose3, camLocal: THREE.Vector3) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam); return { R: j.handR.clone().multiplyScalar(D_SCALE), L: j.handL.clone().multiplyScalar(D_SCALE) }; };
  const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place];
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, 14, 6); scene.userData.camera = cam;
    INK.color.set("#2e1a10");
    if (place === "office") { office.live.forEach((f) => f(F));
      // the avalanche: each egg falls from above the ceiling to its spot on the heap; egg i lands at a = i·0.45
      const a = avalanche(F);
      for (let i = 0; i < EGGS; i++) { const sp = office.spots[i], land = i * 0.32, fall = 20, u = (land - a) / fall;
        if (a < 0 && a === -999 || u > 1) { dummy.position.set(sp.x, -5, sp.z); dummy.scale.setScalar(0.0001); }
        else { const t = Math.max(0, u); dummy.position.set(sp.x, sp.y + t * t * 3.2, sp.z); dummy.scale.setScalar(1); dummy.rotation.set(t * 5 + hash(i, 1) * 3, hash(i, 2) * 6, (t > 0 ? t * 4 : 0) + (hash(i, 3) - 0.5) * 1.2); }
        dummy.updateMatrix(); office.eggs.setMatrixAt(i, dummy.matrix); }
      office.eggs.instanceMatrix.needsUpdate = true; office.eggs.visible = a !== -999;
      // the egg he holds up: it opens on "Silly Putty" and the goo peeks out
      office.held.visible = EGG_UP(F);
      if (office.held.visible) { const h = hands(sellerPose(F), camLocal).R, open = sm((F - B.silly + 2) / 8);
        office.held.scale.setScalar(1.7); office.held.position.set(h.x, h.y + HAND_R + EGG_R * 2.0, h.z); const op = s.name === "loop" || F < B.silly - 12 ? 1 : open; office.top.position.set(0, 0.07 * op, -0.03 * op); office.top.rotation.x = -1.0 * op; office.goo.visible = op > 0.05; }
      // packing tray: the eggs on it fill up one by one while he packs; tin, magazine
      const packing = s.name === "broke" && F >= B.packs - 6, filled = Math.floor(Math.max(0, F - B.packs) / 6);
      office.tray.visible = s.name === "broke"; office.tin.visible = office.tray.visible;
      office.cash.visible = s.name === "broke" && F >= B.borrows - 4 && F < B.packs - 10; if (office.cash.visible) { const h = hands(sellerPose(F), camLocal).R; office.cash.position.set(h.x, h.y + HAND_R, h.z); }
      office.trayEggs.forEach((e, i) => { e.visible = !packing && s.name === "broke" ? false : i < (s.name === "magazine" ? 12 : filled); });
      office.mag.visible = s.name === "magazine";
      if (office.mag.visible) { const land = sm((F - L(11)) / 10); office.mag.position.set(DESK.at[0] - 0.05, DESK.top + 0.004 + 0.5 * (1 - land), DESK.at[1] + 0.06); office.mag.rotation.set(-Math.PI / 2, 0, 0.25 - 0.3 * land); } }
    if (place === "lab") { lab.live.forEach((f) => f(F));
      const T = BENCH.top, en = engineerPose(F), name = s.name;
      lab.flask.visible = name === "mix"; lab.stick.visible = name === "goo"; lab.hammer.visible = name === "stretch" && F >= B.hit - 14; lab.rope.visible = false; lab.goo.visible = true; lab.shards.visible = name === "stretch" && F >= B.shatters - 2;
      if (name === "mix") { const h = hands(en, camLocal).R, pour = sm((F - B.mixes + 4) / 10); lab.flask.position.set(h.x, h.y + HAND_R, h.z); lab.flask.rotation.set(0, 0, -1.9 * pour); lab.goo.visible = false; }
      if (name === "goo") { const h = hands(en, camLocal).R, droop = sm((F - B.gets + 2) / 14); lab.stick.position.set(h.x, h.y + 0.02, h.z); lab.stick.rotation.set(0, 0, 0.3);
        lab.goo.position.set(h.x + 0.05, h.y - 0.12 - 0.1 * droop, h.z); lab.goo.scale.set(1, 1 + 1.4 * droop + 0.1 * Math.sin(F * 0.3), 1); }
      if (name === "bounce") { const p = bounceAt(F), u = F - B.bounces + 4, near = Math.min(...[0, 26, 52, 78].map((b) => Math.abs(u - b)));
        lab.goo.position.set(...p); lab.goo.scale.setScalar(1.8); const sq = near < 3 ? 0.35 * (1 - near / 3) : 0; lab.goo.scale.set(1.8 * (1 + sq), 1.8 * (1 - sq), 1.8 * (1 + sq)); }
      if (name === "ask") { lab.goo.position.set(SLAM[0], T + 0.05, SLAM[2]); lab.goo.scale.setScalar(1); lab.goo.visible = false; }
      if (name === "stretch") { const st = stretchK(F);
        if (gooHandsK(F)) { const hh = hands(en, camLocal), a = hh.R, b = hh.L, mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
          lab.rope.visible = true; lab.rope.position.copy(mid); lab.rope.scale.set(1 - 0.5 * st, Math.max(0.05, len - 0.08), 1 - 0.5 * st); lab.rope.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
          lab.goo.visible = false; }
        else { lab.goo.position.set(SLAM[0], T + 0.05, SLAM[2]); lab.goo.scale.set(1.3, 0.8, 1.3); lab.goo.visible = F < B.shatters - 2;
          const hh = hands(en, camLocal).R; lab.hammer.position.set(hh.x, hh.y - 0.3, hh.z); lab.hammer.rotation.set(0, Math.PI / 2, 0); }
        if (lab.shards.visible) for (let i = 0; i < SHARDS; i++) { const u = Math.min(1.1, (F - B.shatters + 2) / 22), ang = i * 0.45, v = 0.5 + hash(i, 4) * 0.8;
          dummy.position.set(SLAM[0] + Math.cos(ang) * v * u, Math.max(T + 0.02, T + 0.05 + (1.4 + hash(i, 5)) * u - 4.9 * u * u * 0.6), SLAM[2] + Math.sin(ang) * v * u * 0.6); dummy.rotation.set(u * 8 + i, i, u * 5); dummy.scale.setScalar(1); dummy.updateMatrix(); lab.shards.setMatrixAt(i, dummy.matrix); }
        lab.shards.instanceMatrix.needsUpdate = true; } }
    if (place === "party") { party.live.forEach((f) => f(F));
      const h = gooHolder(F), hand = (i: number, f: number) => hands(guestPose(i)(f), camLocal).R;
      if (!h.flying) { const p = hand(h.i, F); party.goo.position.set(p.x, p.y + HAND_R + 0.05, p.z); }
      else { const a = hand(h.i, F), b = hand((h.i + 1) % 3, F), p = a.clone().lerp(b, h.u); p.y += 0.6 * 4 * h.u * (1 - h.u) + HAND_R + 0.05; party.goo.position.copy(p); party.goo.rotation.set(h.u * 6, 0, h.u * 4); } }
    if (place === "macro") { macro.live.forEach((f) => f(F));
      const C = CHAINS, pa = pullApart(F), hk = hitK(F), bounce = hk > 0 ? Math.abs(Math.sin((F - B.hitM) * 0.25)) * Math.exp(-(F - B.hitM) / 25) * 0.5 : 0, held = F >= B.hitM - 4;
      // chains are rows along x; neighbours hooked together; slow pull slides each chain away from the middle and the hooks drop
      const spread = held ? 0 : pa, squash = held ? 1 - 0.25 * Math.max(0, 1 - Math.abs(F - B.hitM) / 6) : 1;
      for (let c = 0; c < C.n; c++) { const side = c < C.n / 2 ? -1 : 1, z = (c - (C.n - 1) / 2) * C.gap * (1 + 1.2 * spread), dx = side * spread * 0.6;
        for (let b = 0; b < C.beads; b++) { const x = (b - (C.beads - 1) / 2) * C.pitch + dx, y = (C.r + 0.05 + 0.08 * Math.sin(b * 0.9 + c + F * 0.08)) * squash + bounce;
          dummy.position.set(x, y + 0.25, z * 0.7 - 0.2); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); macro.beads.setMatrixAt(c * C.beads + b, dummy.matrix); } }
      macro.beads.instanceMatrix.needsUpdate = true;
      for (let c = 0; c < C.n; c++) for (let k = 0; k < 4; k++) { const i = c * 4 + k, z = (c + 0.5 - (C.n - 1) / 2) * C.gap * (1 + 1.2 * spread) * 0.7 - 0.2, x = (k * 3 - 4.5) * C.pitch * 0.9, drop = held ? 0 : sm((pa - 0.2) / 0.5);
        const show = c < C.n - 1 && (!held ? drop < 1 : true);
        dummy.position.set(x, (0.42 - 0.3 * drop) * squash + bounce, z); dummy.rotation.set(Math.PI / 2, 0, F * 0.02 * (1 - drop)); dummy.scale.setScalar(show ? 1 : 0.0001); if (!show) dummy.position.y = -5; dummy.updateMatrix(); macro.hooks.setMatrixAt(i, dummy.matrix); }
      macro.hooks.instanceMatrix.needsUpdate = true;
      macro.fist.visible = F >= B.hitM - 12; macro.fist.position.set(0, 0.95 + 2.0 * (1 - hk) + bounce + (F > B.hitM + 4 ? sm((F - B.hitM - 4) / 10) * 1.6 : 0), -0.2); }
    void FRAMES; void ENG_AT;
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
