// Kleenex short · the compositions: the video, the same without subtitles (for checkers/flaw_scan.py) and with the skeleton drawn on top.
import React from "react";
import { Composition } from "remotion";
import { Kleenex } from "./Kleenex";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <>
    <Composition id="Kleenex" component={Kleenex} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="GumNoCaptions" component={Kleenex} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="GumSkeleton" component={Kleenex} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
  </>
);
