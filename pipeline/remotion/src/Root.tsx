import React from "react";
import { Composition, staticFile } from "remotion";
import { Short } from "./Short";
import { Timeline } from "./types";

type Props = { project: string; timeline?: Timeline; withAudio?: boolean };

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Short"
    component={Short as any}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={300}
    defaultProps={{ project: "fosbury-flop", withAudio: true } as Props}
    calculateMetadata={async ({ props }) => {
      const p = props as Props;
      const timeline: Timeline = p.timeline ?? (await (await fetch(staticFile(`projects/${p.project}/timeline.json`))).json());
      return { durationInFrames: timeline.durationInFrames, fps: timeline.fps, width: timeline.width, height: timeline.height, props: { ...p, timeline } };
    }}
  />
);
