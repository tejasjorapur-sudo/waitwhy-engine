// WD-40 short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** the CHEMIST (the hook's "he", 1953): a white lab coat over a red tie, side-parted brown hair, a moustache */
export const CHEMIST = m("chemist", {
  width: 1.03,
  clothes: [{ t: "plain", color: "#F6F6F2" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.06, a1: 0.18, inner: "#E9E2D0" }, { t: "panel", s0: 0.6, s1: 1.18, a: 0.05, color: "#C8362E" }],
  hair: { color: "#6B4A35", theta: 0.62, spikes: 4, amp: 0.05 }, mark: { t: "mustache" } as Style3["mark"],
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 } });
/** the other two of the tiny company: a woman in a green cardigan with a bun-like ponytail, a big man in a brown vest */
export const PARTNER1 = m("partner1", { clothes: [{ t: "plain", color: "#2F8A5E" }, { t: "buttons", ang: 0, s0: 0.45, s1: 1.0, n: 3, r: 0.03, color: "#F2D9A0" }], hair: { color: "#1F1A22", theta: 0.7, spikes: 4, amp: 0.04 }, ponytail: { color: "#1F1A22", band: "#E54826" } }, { eyes: "O", mouth: "line" });
export const PARTNER2 = m("partner2", { width: 1.1, clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "panel", s0: 0.4, s1: 1.18, a: 0.22, color: "#8A6A44" }], skin: "#C88A5E", skinShade: [0.8, 0.76, 0.86], hairs: 3 }, { eyes: "O", mouth: "line" });
/** the WORKER (rocket plant, then at home): orange overalls over a blue shirt, red hair tufts */
export const WORKER = m("worker", { clothes: [{ t: "plain", color: "#E8873A" }, { t: "band", s0: 1.0, s1: 1.18, color: "#3D63A8" }, { t: "buttons", ang: 0, s0: 0.6, s1: 0.95, n: 2, r: 0.035, color: "#F2C230" }], hair: { color: "#C8481E", theta: 0.6, tufts: 4 } }, { eyes: "moon", lid: 0.5, mouth: "smile" });
/** the store CLERK and a BUYER */
export const CLERK = m("clerk", { clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "panel", s0: 0.3, s1: 1.1, a: 0.24, color: "#2F6B3E" }], hair: { color: "#C9A060", theta: 0.66, spikes: 3, amp: 0.03 } }, { eyes: "arc", mouth: "smile" });
export const BUYER = m("buyer", { clothes: [{ t: "stripes", a: "#3D63A8", b: "#F9F0E7" }], skin: "#9A6440", skinShade: [0.8, 0.76, 0.86], hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.025 } }, { eyes: "O", mouth: "smile" });
/** two bank GUARDS in navy uniforms with gold buttons */
const GUARD = { clothes: [{ t: "plain", color: "#26365E" }, { t: "buttons", ang: 0, s0: 0.45, s1: 1.05, n: 4, r: 0.03, color: "#F2C230" }, { t: "band", s0: 0.55, s1: 0.62, color: "#1A1414" }] } as Partial<Style3>;
export const GUARD1 = m("guard1", { ...GUARD, hair: { color: "#2A1E18", theta: 0.62, spikes: 3, amp: 0.03 } }, { eyes: "moon", lid: 0.6, mouth: "line", brows: { ang: -0.15, height: 0.0 } });
export const GUARD2 = m("guard2", { ...GUARD, width: 1.1, skin: "#9A6440", skinShade: [0.8, 0.76, 0.86], hairs: 2 }, { eyes: "moon", lid: 0.6, mouth: "line", brows: { ang: -0.15, height: 0.0 } });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: CHEMIST.face,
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
  snob: { eyes: "moon", lid: 0.75, mouth: "wavy", mouthTilt: 0.2, brows: { ang: -0.2, height: 0.06 }, eyesY: 0.04 },
};
