// Saccharin short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** FAHLBERG (the hook's "he", 1879): a white lab coat over a green waistcoat, black side-parted hair, a moustache */
export const FAHL = m("fahl", {
  clothes: [{ t: "plain", color: "#F6F6F2" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.06, a1: 0.18, inner: "#2F7A55" }, { t: "panel", s0: 0.85, s1: 1.18, a: 0.05, color: "#C8362E" }],
  hair: { color: "#1F1A22", theta: 0.6, spikes: 4, amp: 0.04 }, mark: { t: "mustache" } as Style3["mark"],
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 } });
/** at home: shirt sleeves and a green waistcoat */
export const FAHL_HOME = m("fahl_home", { clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "panel", s0: 0.35, s1: 1.1, a: 0.22, color: "#2F7A55" }, { t: "panel", s0: 0.85, s1: 1.18, a: 0.05, color: "#C8362E" }], hair: { color: "#1F1A22", theta: 0.6, spikes: 4, amp: 0.04 }, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "moon", lid: 0.4, mouth: "smile" });
/** rich: a black coat over a gold waistcoat */
export const FAHL_RICH = m("fahl_rich", { width: 1.08, clothes: [{ t: "plain", color: "#1E1E26" }, { t: "panel", s0: 0.35, s1: 1.1, a: 0.2, color: "#E8B830" }, { t: "buttons", ang: 0, s0: 0.45, s1: 0.95, n: 3, r: 0.03, color: "#1E1E26" }], hair: { color: "#1F1A22", theta: 0.6, spikes: 4, amp: 0.04 }, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "arc", mouth: "smile" });
/** REMSEN, his boss: grey coat, grey hair, a stern face */
export const REMSEN = m("remsen", { width: 1.05, clothes: [{ t: "plain", color: "#6E7480" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.08, color: "#F4F2EC" }, { t: "panel", s0: 0.6, s1: 1.15, a: 0.03, color: "#26365E" }], hair: { color: "#B8B8B8", theta: 0.72, spikes: 3, amp: 0.03 } }, { eyes: "moon", lid: 0.5, mouth: "line", brows: { ang: -0.15, height: 0.0 } });
/** the wartime shop CLERK and two BUYERS */
export const CLERK = m("clerk", { clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "panel", s0: 0.3, s1: 1.1, a: 0.24, color: "#6B4A35" }], hair: { color: "#C9A060", theta: 0.66, spikes: 3, amp: 0.03 }, ponytail: { color: "#C9A060", band: "#C8362E" } }, { eyes: "arc", mouth: "smile" });
export const BUYER1 = m("buyer1", { clothes: [{ t: "plain", color: "#3D63A8" }], hair: { color: "#6B4A35", theta: 0.66, spikes: 3, amp: 0.03 } }, { eyes: "O", mouth: "smile" });
export const BUYER2 = m("buyer2", { clothes: [{ t: "stripes", a: "#C8362E", b: "#F9F0E7" }], skin: "#C88A5E", skinShade: [0.8, 0.76, 0.86], hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.025 } }, { eyes: "O", mouth: "smile" });
/** the PRESIDENT: a brown suit, round build, a big moustache */
export const PRES = m("pres", { width: 1.15, clothes: [{ t: "plain", color: "#6B4A35" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.08, color: "#F4F2EC" }, { t: "buttons", ang: 0.2, s0: 0.45, s1: 0.9, n: 3, r: 0.03, color: "#2C2C30" }], hair: { color: "#6B4A35", theta: 0.62, spikes: 3, amp: 0.03 }, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "moon", lid: 0.35, mouth: "teeth" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: FAHL.face,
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
