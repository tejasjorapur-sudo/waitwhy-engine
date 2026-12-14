// Christmas lights short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** the INVENTOR (the hook's "he", 1882): burgundy frock coat over a cream waistcoat, a dark green bow-tie panel, wavy brown hair, a moustache */
export const INVENTOR = m("inventor", {
  width: 1.03,
  clothes: [{ t: "plain", color: "#8A2E3A" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.08, a1: 0.22, inner: "#F2E4C4" }, { t: "panel", s0: 1.08, s1: 1.18, a: 0.08, color: "#2F6B3E" }],
  hair: { color: "#5A3420", theta: 0.6, spikes: 5, amp: 0.06 }, mark: { t: "mustache" } as Style3["mark"],
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 } });
/** the REPORTER: brown check-free suit, a straw boater with a red band, a notepad */
export const REPORTER = m("reporter", { clothes: [{ t: "plain", color: "#8A6A44" }, { t: "panel", s0: 0.55, s1: 1.18, a: 0.07, color: "#F4F2EC" }], hat: { t: "straw", color: "#E8C878", band: "#C8362E" } }, { eyes: "O", mouth: "o", brows: { ang: 0.2, height: 0.07 } });
/** the candle-tree FAMILY: dad in a blue waistcoat with grey hair tufts, mom in a striped green dress with a red ponytail */
export const DAD = m("dad", { clothes: [{ t: "plain", color: "#3D63A8" }, { t: "buttons", ang: 0, s0: 0.45, s1: 1.0, n: 3, r: 0.03, color: "#F2D9A0" }], hair: { color: "#8E8A86", theta: 0.62, tufts: 4 } }, { eyes: "O", mouth: "smile" });
export const MOM = m("mom", { clothes: [{ t: "stripes", a: "#2FA36B", b: "#F7EFD8" }], hair: { color: "#C8481E", theta: 0.7, spikes: 4, amp: 0.04 }, ponytail: { color: "#C8481E", band: "#F2B630" } }, { eyes: "moon", lid: 0.4, mouth: "smile" });
/** the store CLERK and a BUYER */
export const CLERK = m("clerk", { clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "panel", s0: 0.3, s1: 1.1, a: 0.24, color: "#C8362E" }], hair: { color: "#1F1A22", theta: 0.66, spikes: 3, amp: 0.03 } }, { eyes: "arc", mouth: "smile" });
export const BUYER = m("buyer", { clothes: [{ t: "plain", color: "#A05AD2" }, { t: "band", s0: 0.55, s1: 0.66, color: "#F2C230" }], hairs: 3, width: 1.06 }, { eyes: "O", mouth: "smile" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: INVENTOR.face,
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
