export type Vec3 = [number, number, number];

export interface CharDef {
  height?: number; build?: "skinny" | "normal" | "round";
  skin?: string; shirt?: string; pants?: string; shoes?: string; hair?: string;
  hairStyle?: "mop" | "short" | "bald" | "cap" | "fedora" | "bun" | "bob" | "curls" | "slick";
  lips?: string; tie?: string; earrings?: string;
  cap?: string; hat?: string; glasses?: boolean; mustache?: boolean; bowtie?: string;
  number?: string; prop?: "clipboard" | "newspaper";
}

export interface Act {
  do: string; t0?: number; t1?: number; x0?: number; x1?: number; z?: number;
  timeWarp?: "apex" | "freeze"; prop?: string;
}

export interface ActorSpec { id: string; x?: number; z?: number; face?: number; acts?: Act[]; }

export interface CameraSpec {
  move?: string; target?: Vec3 | string; dist?: number; height?: number; angle?: number;
  fov?: number; amount?: number; focus?: string | number; aperture?: number;
  from?: Vec3; to?: Vec3; lookFrom?: Vec3; lookTo?: Vec3; roll?: number; rollTo?: number;
}

export interface Overlay { type: "tag" | "com" | "archArrows"; text?: string; at?: Vec3; actor?: string; t0?: number; }

export interface Word { text: string; start: number; end: number; emph: boolean; shot?: number; }

export interface Shot {
  index: number; text: string; from: number; durationInFrames: number; seconds: number;
  set: string; setParams?: Record<string, any>; ambience?: string;
  camera: CameraSpec; actors?: ActorSpec[]; talker?: string | null;
  overlay?: Overlay[]; emphasis?: string[]; words: Word[];
}

export interface Timeline {
  name: string; meta: Record<string, any>; fps: number; width: number; height: number;
  durationInFrames: number; characters: Record<string, CharDef>; shots: Shot[]; words: Word[];
  mouth: { open: number[]; round: number[] }; audio: string;
}
