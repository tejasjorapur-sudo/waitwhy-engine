// Putty short · the compositions: the video, the same without subtitles (for checkers/flaw_scan.py) and with the skeleton drawn on top.
import React from "react";
import { Composition } from "remotion";
import { Putty } from "./Putty";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <>
    <Composition id="Putty" component={Putty} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="PuttyNoCaptions" component={Putty} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="PuttySkeleton" component={Putty} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
  </>
);
