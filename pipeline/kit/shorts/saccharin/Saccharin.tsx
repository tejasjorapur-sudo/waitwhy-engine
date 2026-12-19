// Saccharin short · THE VIDEO: four places, 13 shots, one camera function of the frame, characters rebuilt every frame from pure poses.
// Order inside every frame: camera (postCam) → world update (light, props) → characters (2D cards with a 3D skeleton) → site light.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { addSkeletonOverlay, skeletonDebugDefault } from "../../kit/character/debug";
import { mountWorld } from "./world";
import { actorsAt } from "./acting";
import { postCam, WIDTH, HEIGHT, HEADLINE } from "./layout";
import { CARDS, KEYS } from "./captions";

export type GumProps = { skeleton?: boolean; captions?: boolean };

const Inner: React.FC<{ skeleton: boolean }> = ({ skeleton }) => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountWorld(scene, gl), [scene, gl]);
  const [handle] = useState(() => delayRender("sky"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);
  const s = postCam(F), fwd = new THREE.Vector3(...s.target).sub(new THREE.Vector3(...s.pos)).normalize();
  cam.position.set(...s.pos); cam.up.copy(new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll))); cam.lookAt(...s.target);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const e = W.update(F, cam);
  useLayoutEffect(() => {
    const grp = W.chars[e.place], camD = grp.worldToLocal(cam.position.clone()), keyD = e.key.clone();
    const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z], shadow: e.char.shadow, shadowStrength: e.char.strength, shadowLength: 1.2 };
    const gs = actorsAt(F).map((a) => { const p = a.pose(F), g = buildCharacter(p, a.style, env); if (a.scale) { g.scale.setScalar(a.scale); g.position.set(p.hips[0] * (1 - a.scale), 0, p.hips[2] * (1 - a.scale)); } if (skeleton) addSkeletonOverlay(g); return g; });
    gs.forEach((g) => grp.add(g)); W.siteLight(grp, e); invalidate();
    return () => gs.forEach((g) => { grp.remove(g); disposeCharacter(g); });
  });
  return null;
};

const FONT = `@font-face { font-family: "SubFont"; src: url("${staticFile("fonts/Inter-ExtraBold.otf")}"); }`;
const TXT: React.CSSProperties = { fontFamily: "SubFont, Arial Black, sans-serif", fontWeight: 800, color: "#ffffff", WebkitTextStroke: "16px #120c0c", paintOrder: "stroke", lineHeight: 1.1, textAlign: "center" };
const word = (w: string, i: number, key: (w: string) => boolean) => <span key={i} style={{ color: key(w) ? "#FFD21F" : "#ffffff" }}>{w}{" "}</span>;
/** captions (Dec 15 research): 1-3 big words at ~100 px, white with a thick black stroke, the keyword in yellow, at 66 % of the height; a hard change on every card */
const Subtitles: React.FC = () => {
  const F = useCurrentFrame(), c = CARDS.find((k) => F >= k.f0 && F < k.f1);
  if (!c) return null;
  const isKey = (w: string) => KEYS.has(w.toLowerCase().replace(/[^a-z0-9']/g, ""));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <style>{FONT}</style>
      <div style={{ ...TXT, position: "absolute", top: c === CARDS[CARDS.length - 1] ? 1440 : 1267, left: 0, right: 0, transform: "translateY(-50%)", fontSize: c.text.length > 16 ? 86 : 100, padding: "0 50px" }}>{c.text.split(" ").map((w, i) => word(w, i, isKey))}</div>
    </AbsoluteFill>
  );
};
/** the headline: a static 3-6 word line over the payoff image, 0-2.5 s, at 22-35 % of the height */
const Headline: React.FC = () => {
  const F = useCurrentFrame(); if (F >= HEADLINE.f1) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <style>{FONT}</style>
      <div style={{ ...TXT, position: "absolute", top: 440, left: 0, right: 0, transform: "translateY(-50%)", fontSize: 92, padding: "0 70px", WebkitTextStroke: "18px #120c0c" }}>{HEADLINE.text.split(" ").map((w, i) => word(w, i, (x) => x === HEADLINE.key))}</div>
    </AbsoluteFill>
  );
};

export const Saccharin: React.FC<GumProps> = ({ skeleton, captions = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#cfe3f2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 87.7, near: 0.05, far: 2500 }}>
      <Inner skeleton={skeleton ?? skeletonDebugDefault()} />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 50% 46%, rgba(0,0,0,0) 66%, rgba(30,16,10,0.16) 100%)", pointerEvents: "none" }} />
    {captions && <Subtitles />}
    {captions && <Headline />}
  </AbsoluteFill>
);
