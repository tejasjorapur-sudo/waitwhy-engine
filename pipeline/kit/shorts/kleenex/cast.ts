// Kleenex short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** HER (the hook's "she", 1924): a pink dress with a white collar, a dark bob with a red band */
export const HER_S = m("her", {
  clothes: [{ t: "plain", color: "#F07FB0" }, { t: "panel", s0: 0.25, s1: 0.45, a: 0.3, color: "#FBF6EA" }],
  hair: { color: "#2A1E1A", theta: 0.78, spikes: 5, amp: 0.03 }, ponytail: { color: "#2A1E1A", band: "#C8362E" },
}, { eyes: "moon", lid: 0.35, mouth: "smile", brows: { ang: 0.08, height: 0.04 } });
/** the mill WORKER: blue overalls over a white shirt */
export const WORKER_S = m("worker", { clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "panel", s0: 0.35, s1: 1.2, a: 0.3, color: "#3D63A8" }, { t: "buttons", ang: 0.25, s0: 0.4, s1: 0.45, n: 1, r: 0.03, color: "#C9A060" }], hair: { color: "#6B4A35", theta: 0.64, spikes: 4, amp: 0.04 } }, { eyes: "O", mouth: "smile" });
/** the SOLDIER: olive tunic with brass buttons (he wears a gas mask prop) */
export const SOLDIER_S = m("soldier", { clothes: [{ t: "plain", color: "#6B7A3A" }, { t: "buttons", ang: 0, s0: 0.4, s1: 1.0, n: 4, r: 0.03, color: "#C9A060" }], hair: { color: "#6B4A35", theta: 0.6, spikes: 3, amp: 0.03 } }, { eyes: "O", mouth: "line" });
/** the NURSE: white uniform with a red cross band */
export const NURSE_S = m("nurse", { clothes: [{ t: "plain", color: "#FBFBF8" }, { t: "panel", s0: 0.55, s1: 0.65, a: 0.5, color: "#C8362E" }], hair: { color: "#C9A060", theta: 0.7, spikes: 3, amp: 0.03 }, ponytail: { color: "#C9A060", band: "#FBFBF8" } }, { eyes: "arc", mouth: "smile" });
/** the warehouse CLERK: brown apron */
export const CLERK_S = m("clerk", { clothes: [{ t: "plain", color: "#E8E0D0" }, { t: "panel", s0: 0.45, s1: 1.2, a: 0.24, color: "#8A5A36" }], hair: { color: "#B8B8B8", theta: 0.66, spikes: 3, amp: 0.03 } }, { eyes: "moon", lid: 0.5, mouth: "wavy" });
/** the BOSS: dark suit, red tie, grey hair, a moustache */
export const BOSS_S = m("boss", { width: 1.08, clothes: [{ t: "plain", color: "#2C3A5A" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.08, color: "#F4F2EC" }, { t: "panel", s0: 0.4, s1: 1.0, a: 0.03, color: "#C8362E" }], hair: { color: "#B8B8B8", theta: 0.66, spikes: 3, amp: 0.03 }, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "moon", lid: 0.4, mouth: "line", brows: { ang: -0.05, height: 0.02 } });
/** the street MAN with the cold: a grey coat and a red scarf */
export const MAN_S = m("man", { clothes: [{ t: "plain", color: "#7A7E88" }, { t: "panel", s0: 0.2, s1: 0.35, a: 0.5, color: "#C8362E" }, { t: "buttons", ang: 0, s0: 0.5, s1: 1.0, n: 3, r: 0.03, color: "#2C2C30" }], hair: { color: "#1F1A22", theta: 0.62, spikes: 4, amp: 0.04 } }, { eyes: "moon", lid: 0.6, mouth: "wavy" });
export const WALK1 = m("walk1", { clothes: [{ t: "plain", color: "#4FB06A" }], hair: { color: "#C9A060", theta: 0.66, spikes: 3, amp: 0.03 }, ponytail: { color: "#C9A060", band: "#3D63A8" } }, { eyes: "O", mouth: "smile" });
export const WALK2 = m("walk2", { clothes: [{ t: "stripes", a: "#E8873A", b: "#F9F0E7" }], skin: "#C88A5E", skinShade: [0.8, 0.76, 0.86], hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.025 } }, { eyes: "O", mouth: "smile" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: HER_S.face,
  proud: { eyes: "arc", mouth: "smile", brows: { ang: 0.1, height: 0.04 }, eyesY: 0.02 },
  focus: { eyes: "moon", lid: 0.55, mouth: "line", brows: { ang: -0.12, height: -0.02 }, eyesY: 0.02 },
  surprised: { eyes: "O", mouth: "o", brows: { ang: 0.18, height: 0.07 }, eyesY: 0.01 },
  disgust: { eyes: "moon", lid: 0.7, mouth: "wavy", mouthTilt: -0.15, brows: { ang: 0.2, height: 0.02 }, eyesY: 0.03 },
  sheepish: { eyes: "moon", lid: 0.6, mouth: "wavy", brows: { ang: 0.16, height: 0.03 }, eyesY: 0.03 },
  wonder: { eyes: "O", mouth: "o", mouthOpen: 0.5, brows: { ang: 0.2, height: 0.08 } },
  laugh: { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.12, height: 0.05 } },
  grin: { eyes: "moon", lid: 0.35, mouth: "teeth", brows: { ang: 0.08, height: 0.03 } },
  idea: { eyes: "O", mouth: "smile", brows: { ang: 0.24, height: 0.09 } },
  shock: { eyes: "blank", mouth: "o", mouthOpen: 1, brows: { ang: 0.3, height: 0.1 } },
  worried: { eyes: "O", mouth: "wavy", brows: { ang: 0.28, height: 0.06 } },
  happy: { eyes: "arc", mouth: "smile", mouthOpen: 0.4, brows: { ang: 0.1, height: 0.04 } },
  sneeze: { eyes: "moon", lid: 0.95, mouth: "o", mouthOpen: 1, brows: { ang: 0.25, height: 0.0 } },
  snob: { eyes: "moon", lid: 0.75, mouth: "wavy", mouthTilt: 0.2, brows: { ang: -0.2, height: 0.06 }, eyesY: 0.04 },
};
