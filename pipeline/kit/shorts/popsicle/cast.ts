// Popsicle short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** young FRANK (the hook's "he", 1905, eleven): a red-and-white striped shirt, messy brown hair */
export const KID_S = m("kid", { clothes: [{ t: "stripes", a: "#C8362E", b: "#F9F0E7" }], hair: { color: "#6B4A35", theta: 0.62, spikes: 6, amp: 0.05 } }, { eyes: "O", mouth: "smile", brows: { ang: 0.1, height: 0.04 } });
/** grown FRANK (1922-25): a brown suit over a cream shirt, a moustache */
export const FRANK_S = m("frank", { clothes: [{ t: "plain", color: "#8A5A36" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.08, color: "#F4F2EC" }, { t: "panel", s0: 0.4, s1: 0.95, a: 0.03, color: "#2F5FA8" }], hair: { color: "#6B4A35", theta: 0.62, spikes: 4, amp: 0.04 }, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "moon", lid: 0.35, mouth: "smile" });
/** two FIREMEN: navy tunics with brass buttons */
export const FIRE1 = m("fire1", { width: 1.08, clothes: [{ t: "plain", color: "#26365E" }, { t: "buttons", ang: 0, s0: 0.4, s1: 1.0, n: 4, r: 0.03, color: "#E8B830" }], hair: { color: "#1F1A22", theta: 0.6, spikes: 3, amp: 0.03 }, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "O", mouth: "smile" });
export const FIRE2 = m("fire2", { clothes: [{ t: "plain", color: "#26365E" }, { t: "buttons", ang: 0, s0: 0.4, s1: 1.0, n: 4, r: 0.03, color: "#E8B830" }], skin: "#C88A5E", skinShade: [0.8, 0.76, 0.86], hair: { color: "#C8362E", theta: 0.62, spikes: 5, amp: 0.03 } }, { eyes: "O", mouth: "smile" });
/** the beach QUEUE */
export const Q1 = m("q1", { clothes: [{ t: "plain", color: "#4FB06A" }], hair: { color: "#C9A060", theta: 0.66, spikes: 3, amp: 0.03 }, ponytail: { color: "#C9A060", band: "#3D63A8" } }, { eyes: "O", mouth: "smile" });
export const Q2 = m("q2", { clothes: [{ t: "stripes", a: "#3D63A8", b: "#F9F0E7" }], skin: "#C88A5E", skinShade: [0.8, 0.76, 0.86], hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.025 } }, { eyes: "O", mouth: "smile" });
/** his KIDS (1924) */
export const KID1 = m("kid1", { clothes: [{ t: "plain", color: "#F2C230" }, { t: "panel", s0: 0.25, s1: 0.4, a: 0.3, color: "#FBF6EA" }], hair: { color: "#6B4A35", theta: 0.74, spikes: 4, amp: 0.03 }, ponytail: { color: "#6B4A35", band: "#C8362E" } }, { eyes: "O", mouth: "smile" });
export const KID2 = m("kid2", { clothes: [{ t: "plain", color: "#4FB06A" }, { t: "buttons", ang: 0, s0: 0.45, s1: 0.9, n: 3, r: 0.03, color: "#FBF6EA" }], hair: { color: "#6B4A35", theta: 0.62, spikes: 6, amp: 0.05 } }, { eyes: "O", mouth: "smile" });
/** the BUYER of the rights: grey suit, grey hair */
export const BUYER_S = m("buyer", { width: 1.06, clothes: [{ t: "plain", color: "#6E7480" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.08, color: "#F4F2EC" }, { t: "panel", s0: 0.4, s1: 1.0, a: 0.03, color: "#C8362E" }], hair: { color: "#B8B8B8", theta: 0.7, spikes: 3, amp: 0.03 } }, { eyes: "moon", lid: 0.4, mouth: "smile" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: KID_S.face,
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
