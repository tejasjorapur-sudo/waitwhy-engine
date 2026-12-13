// Microwave short · THE WORLD: lights (warm key, blue fill, painted sky over a CC0 HDRI, neutral tone mapping) + the four places + props per frame.
import * as THREE from "three";
import { staticFile } from "remotion";
import { palette, mountLight, paintedSky, setSky } from "../../kit/light";
import { INK } from "../../kit/ink";
import { applySiteLight } from "../../kit/character/paint";
import { solvePose, type Pose3 } from "../../kit/character/skeleton";
import { buildLab, buildMacro, buildDiner, buildKitchen, inkSet, POPS } from "./sets";
import { PLACE_AT, D_SCALE, B, L, POP, EGG_BOOM, EGG, BENCH, MAG, MICRO, OVEN, SCALE, FRAMES, shotAt, barMelt, eggWobble, ovenScale, heatK, molFlip, type Place } from "./layout";
import { inventorPose, assistantPose, barInHand, TOSS, HAND_R } from "./acting";

type PlaceLight = { sun: [number, number, number]; strength: number; warm: string; fill: number; sky: string; ground: string; env: number; char: { color: string; ambient: string; shadow: string; strength: number } };
const LIGHTS: Record<Place, PlaceLight> = {
  lab: { sun: [-0.45, 0.82, 0.5], strength: 2.6, warm: "#fff0da", fill: 1.25, sky: "#c8dcff", ground: "#efe2cc", env: 0.35, char: { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 } },
  macro: { sun: [-0.5, 0.75, 0.45], strength: 2.8, warm: "#fff4e2", fill: 1.35, sky: "#d2e2ff", ground: "#f6e6c8", env: 0.4, char: { color: "#fff8ee", ambient: "#bccaf0", shadow: "#4a293b", strength: 0.45 } },
  diner: { sun: [0.5, 0.8, 0.45], strength: 2.5, warm: "#ffe9c8", fill: 1.2, sky: "#c4d6fa", ground: "#f2dcc0", env: 0.32, char: { color: "#fff2e0", ambient: "#bcc6e6", shadow: "#3f2a3a", strength: 0.45 } },
  kitchen: { sun: [-0.55, 0.78, 0.4], strength: 2.7, warm: "#fff2dc", fill: 1.3, sky: "#d0e0ff", ground: "#efe0c8", env: 0.36, char: { color: "#fff6ea", ambient: "#b9c8ea", shadow: "#33406e", strength: 0.45 } },
};
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const hash = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

export type World = ReturnType<typeof mountWorld>;
export const mountWorld = (scene: THREE.Scene, gl: THREE.WebGLRenderer) => {
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0;
  const P = palette("#efe2c4", "#3f78c8", "#ffb050"); P.skyTop = new THREE.Color("#3a8ee4"); P.horizon = new THREE.Color("#ffe8cc");
  const L0 = LIGHTS.lab, light = mountLight(scene, gl, P, { sun: L0.sun, strength: L0.strength, fill: L0.fill, warm: L0.warm, soft: 1.6, map: 2048, skyCol: L0.sky, groundCol: L0.ground });
  const sky = paintedSky(scene, P, light.sunDir, { halo: 0.4 }); sky.renderOrder = -9;
  const root = new THREE.Group(); scene.add(root);
  const lab = buildLab(), macro = buildMacro(), diner = buildDiner(), kitchen = buildKitchen();
  const groups: Record<Place, THREE.Group> = { lab: lab.g, macro: macro.g, diner: diner.g, kitchen: kitchen.g };
  for (const [k, g] of Object.entries(groups) as [Place, THREE.Group][]) { g.position.set(PLACE_AT[k][0], 0, PLACE_AT[k][1]); root.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; }); inkSet(g); }
  const chars = {} as Record<Place, THREE.Group>;
  for (const k of Object.keys(groups) as Place[]) { const c = new THREE.Group(); c.scale.setScalar(D_SCALE); groups[k].add(c); chars[k] = c; }
  const hands = (pose: Pose3, camLocal: THREE.Vector3) => { const toCam = camLocal.clone().multiplyScalar(1 / D_SCALE).sub(new THREE.Vector3(pose.hips[0], pose.hips[1] + 1.5, pose.hips[2])).normalize();
    const j = solvePose(pose, toCam); return { R: j.handR.clone().multiplyScalar(D_SCALE), L: j.handL.clone().multiplyScalar(D_SCALE) }; };
  const dummy = new THREE.Object3D();
  const cool = { floor: new THREE.Color("#f3e4c8"), cyc: new THREE.Color("#7fb2e8") }, hot = { floor: new THREE.Color("#ffd6a0"), cyc: new THREE.Color("#ff9a5a") };
  const bigFrom = new THREE.Vector3(MICRO.at[0], 0, -1.25), bigTo = new THREE.Vector3(MICRO.at[0], 0.9, MICRO.at[1]), bigS = new THREE.Vector3(MICRO.w / OVEN.w, MICRO.h / OVEN.h, MICRO.d / OVEN.d);

  const update = (F: number, cam: THREE.PerspectiveCamera) => {
    const s = shotAt(F), place = s.place, PL = LIGHTS[place], o = PLACE_AT[place];
    for (const k of Object.keys(groups) as Place[]) groups[k].visible = k === place;
    const camLocal = cam.position.clone().sub(new THREE.Vector3(o[0], 0, o[1]));
    light.move(new THREE.Vector3(...PL.sun)); light.sun.color.set(PL.warm); light.sun.intensity = PL.strength; light.sky.intensity = PL.fill; light.sky.color.set(PL.sky); light.sky.groundColor.set(PL.ground);
    scene.environmentIntensity = PL.env; light.fit(cam, 14, 6); scene.userData.camera = cam;
    INK.color.set("#2e1a10");
    if (place === "lab") { lab.live.forEach((f) => f(F));
      const loop = F >= L(19);
      // the candy bar: hangs from his right hand in the hook, the pocket shot and the loop
      lab.bar.visible = barInHand(F); lab.drips.forEach((d) => { d.visible = false; });
      if (lab.bar.visible) { const h = hands(inventorPose(F), camLocal).R, mlt = barMelt(F);
        lab.bar.position.set(h.x, h.y - HAND_R - 0.06, h.z); lab.bar.rotation.set(0, 0.18, 0.12 * Math.sin(F * 0.09));
        lab.choc.scale.set(1 - 0.25 * mlt, 1 + 1.3 * mlt, 1); lab.choc.rotation.z = 0.25 * mlt * Math.sin(F * 0.13);
        if (mlt > 0.55) lab.drips.forEach((d, i) => { const per = 22 + i * 3, u = ((F + i * 9) % per) / per, bottom = lab.bar.position.y + 0.013 - 0.078 * (1 + 1.3 * mlt);
          d.visible = u < 0.85; d.position.set(lab.bar.position.x + (i - 2) * 0.012, bottom - u * u * 0.55, lab.bar.position.z); }); }
      // the popcorn bag: her hand → a toss → his hand (held up to the horn) → on the bench
      lab.bag.visible = s.name === "popcorn" || s.name === "snow";
      if (s.name === "popcorn") { const hb = (f: number) => (f < TOSS.f0 ? hands(assistantPose(f), camLocal).R : hands(inventorPose(f), camLocal).R);
        let p: THREE.Vector3;
        if (F < TOSS.f0) p = hb(F); else if (F >= TOSS.f1) p = hb(F); else { const a = hands(assistantPose(TOSS.f0), camLocal).R, b = hands(inventorPose(TOSS.f1), camLocal).R, u = (F - TOSS.f0) / (TOSS.f1 - TOSS.f0);
          p = a.clone().lerp(b, u); p.y += 0.45 * 4 * u * (1 - u); lab.bag.rotation.z = u * 6.28; }
        lab.bag.position.set(p.x, p.y - HAND_R - 0.06, p.z); if (F < TOSS.f0 || F >= TOSS.f1) lab.bag.rotation.set(0, 0.2, 0); }
      if (s.name === "snow") { lab.bag.position.set(MAG.horn[0] - 0.25, BENCH.top, MAG.at[1] + 0.15); lab.bag.rotation.set(0, 0.4, 0); }
      // popcorn: pops out of the bag at the horn, then snows over the whole lab; it stays where it lands (egg shot)
      const bagP = lab.bag.position;
      for (let i = 0; i < POPS; i++) { let x = 0, y = -5, z = 0, sc = 0.001;
        if (!loop && F >= POP.start) {
          const nPop = 90, born = POP.start + (i % nPop) * ((POP.snow - POP.start) / nPop);
          if (i < nPop && F < POP.snow + 40 && F >= born) { const u = (F - born) / 30, vx = (hash(i, 1) - 0.5) * 1.6, vz = (hash(i, 2) - 0.5) * 1.2 + 0.3, vy = 1.4 + hash(i, 3) * 1.3;
            const ox = s.name === "popcorn" ? bagP.x : MAG.horn[0] - 0.25, oy = s.name === "popcorn" ? bagP.y + 0.16 : BENCH.top + 0.16, oz = s.name === "popcorn" ? bagP.z : MAG.at[1] + 0.15;
            x = ox + vx * u; z = oz + vz * u; y = oy + vy * u - 4.9 * u * u; const onBench = Math.abs(x - BENCH.at[0]) < BENCH.w / 2 && Math.abs(z - BENCH.at[1]) < BENCH.d / 2, g0 = onBench ? BENCH.top + 0.015 : 0.015; y = Math.max(g0, y); sc = 1; }
          if (F >= POP.snow) { const d = hash(i, 4) * 50, u = Math.max(0, F - POP.snow - d) / 30;
            const sx = -2.6 + hash(i, 5) * 5.2, sz = -3.6 + hash(i, 6) * 5.0, sw = 0.12 * Math.sin(u * 3 + i);
            const onBench = Math.abs(sx - BENCH.at[0]) < BENCH.w / 2 && Math.abs(sz - BENCH.at[1]) < BENCH.d / 2, g0 = onBench ? BENCH.top + 0.015 : 0.015;
            const yy = 3.05 - (0.55 + hash(i, 7) * 0.35) * u; if (i >= nPop || F >= POP.snow + 40) { x = sx + (yy > g0 ? sw : 0); z = sz; y = Math.max(g0, yy); sc = F - POP.snow - d >= 0 ? 1 : 0.001; } } }
        dummy.position.set(x, y, z); dummy.rotation.set(i * 0.7, i * 1.3, F * 0.05 * (y > 0.03 ? 1 : 0)); dummy.scale.setScalar(sc); dummy.updateMatrix(); lab.pops.setMatrixAt(i, dummy.matrix); }
      lab.pops.instanceMatrix.needsUpdate = true;
      // the egg: wobbles, then bursts (shell flies, yolk splats stay); everything is reset for the loop
      const boom = !loop && F >= EGG_BOOM;
      lab.egg.visible = !boom; lab.egg.rotation.set(0, 0, eggWobble(F)); lab.egg.position.y = BENCH.top + EGG.r * 1.25 + (s.name === "egg" ? Math.abs(eggWobble(F)) * 0.04 : 0);
      for (let i = 0; i < 14; i++) { const u = boom ? Math.min(1.2, (F - EGG_BOOM) / 30) : 0, a = i * 0.45, v = 0.6 + hash(i, 8) * 0.7;
        const x = EGG.at[0] + Math.cos(a) * v * u, z = EGG.at[1] + Math.sin(a) * v * u * 0.6, y = Math.max(BENCH.top + 0.01, BENCH.top + 0.06 + (1.6 + hash(i, 9)) * u - 4.9 * u * u);
        dummy.position.set(x, boom ? y : -5, z); dummy.rotation.set(u * 9 + i, i, u * 5); dummy.scale.setScalar(boom ? 1 : 0.001); dummy.updateMatrix(); lab.shell.setMatrixAt(i, dummy.matrix); }
      lab.shell.instanceMatrix.needsUpdate = true;
      lab.splats.forEach((sp, i) => { sp.visible = boom && F >= EGG_BOOM + 2 + (i >> 1); });
    }
    if (place === "macro") { macro.live.forEach((f) => f(F)); const h = heatK(F), dance = s.name === "dance";
      macro.floorM.color.copy(cool.floor).lerp(hot.floor, h); macro.cycM.color.copy(cool.cyc).lerp(hot.cyc, h);
      macro.oM.emissive = new THREE.Color("#ff6a1a"); macro.oM.emissiveIntensity = 0.5 * h;
      for (const m of macro.mols) { m.o.rotation.z = molFlip(F, m.i, m.j); m.o.position.y = 0.31 + (m.j % 2) * 0.12 + (dance ? 0.18 * Math.abs(Math.sin(F * 0.42 + m.i * 0.8 + m.j)) : 0.04 * h * Math.sin(F * 0.9 + m.i * 2 + m.j)); }
      macro.beads.visible = s.name === "waves"; }
    if (place === "diner") { diner.live.forEach((f) => f(F));
      const w = sm((F - B.weighs + 2) / 8), wob = F > B.weighs + 6 ? 0.12 * Math.exp(-(F - B.weighs - 6) / 12) * Math.sin((F - B.weighs) * 0.9) : 0;
      diner.needle.rotation.z = -2.7 * w + wob; diner.tag.rotation.z = 0.12 * Math.sin(F * 0.11) + (F >= B.costs ? 0.25 * Math.exp(-(F - B.costs) / 15) * Math.sin((F - B.costs) * 0.6) : 0);
      diner.oven.glow.emissiveIntensity = F >= B.first ? 0.9 + 0.2 * Math.sin(F * 0.4) : 0; void SCALE; }
    if (place === "kitchen") { kitchen.live.forEach((f) => f(F));
      const k = (1 - ovenScale(F)) / 0.71;
      kitchen.big.g.visible = k < 0.999; kitchen.mw.visible = k >= 0.999;
      kitchen.big.g.position.copy(bigFrom).lerp(bigTo, k); kitchen.big.g.scale.set(1 + (bigS.x - 1) * k, 1 + (bigS.y - 1) * k, 1 + (bigS.z - 1) * k);
      kitchen.big.glow.emissiveIntensity = 0; kitchen.winM.emissiveIntensity = s.name === "hum" ? 1.1 + 0.15 * Math.sin(F * 0.5) : 0.15; }
    void FRAMES;
    return { place, char: PL.char, key: light.sunDir.clone() };
  };
  return { root, groups, chars, light, update,
    load: async () => { await setSky(scene, gl, staticFile("sky/st_fagans_interior_1k.hdr"), light.sunDir, { env: 0.35, bg: 0, blur: 0 }); scene.background = null; },
    siteLight: (g: THREE.Object3D, e: { char: { color: string; ambient: string } }) => applySiteLight(g, { color: e.char.color, ambient: e.char.ambient, lamps: [] }) };
};
