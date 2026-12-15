// Soaker short · the compositions: the video, the same without subtitles (for checkers/flaw_scan.py) and with the skeleton drawn on top.
import React from "react";
import { Composition } from "remotion";
import { Soaker } from "./Soaker";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <>
    <Composition id="Soaker" component={Soaker} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="SoakerNoCaptions" component={Soaker} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="SoakerSkeleton" component={Soaker} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
  </>
);
