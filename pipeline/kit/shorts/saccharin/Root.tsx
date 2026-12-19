// Saccharin short · the compositions: the video, the same without subtitles (for checkers/flaw_scan.py) and with the skeleton drawn on top.
import React from "react";
import { Composition } from "remotion";
import { Saccharin } from "./Saccharin";
import { FRAMES, FPS, WIDTH, HEIGHT } from "./layout";
export const Root: React.FC = () => (
  <>
    <Composition id="Saccharin" component={Saccharin} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: true }} />
    <Composition id="GumNoCaptions" component={Saccharin} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: false, captions: false }} />
    <Composition id="GumSkeleton" component={Saccharin} durationInFrames={FRAMES} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{ skeleton: true, captions: false }} />
  </>
);
