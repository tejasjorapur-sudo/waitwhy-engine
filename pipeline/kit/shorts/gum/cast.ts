// Bubble gum short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** WALTER (the hook's "he", 1928): a young accountant, white shirt, a green sweater vest, a red bow-tie band, slicked dark hair */
export const WALTER = m("walter", {
  clothes: [{ t: "plain", color: "#F6F4EE" }, { t: "panel", s0: 0.35, s1: 1.1, a: 0.22, color: "#2F7A55" }, { t: "band", s0: 1.12, s1: 1.18, color: "#D23A4A" }],
  hair: { color: "#2A1E18", theta: 0.58, spikes: 3, amp: 0.025 },
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 } });
/** the FOUNDER in the flashback: grey suit, bald with three hairs, a moustache */
export const FOUNDER = m("founder", { width: 1.12, clothes: [{ t: "plain", color: "#6E7480" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.08, color: "#F4F2EC" }, { t: "buttons", ang: 0.2, s0: 0.45, s1: 0.9, n: 3, r: 0.03, color: "#2C2C30" }], hairs: 3, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "O", mouth: "line" });
/** the BOSS at the office (1928): navy suit, grey side hair */
export const BOSS = m("boss", { width: 1.1, clothes: [{ t: "plain", color: "#26365E" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.07, color: "#F4F2EC" }, { t: "panel", s0: 0.6, s1: 1.15, a: 0.03, color: "#C8362E" }], hair: { color: "#B8B8B8", theta: 0.75, spikes: 3, amp: 0.03 } }, { eyes: "moon", lid: 0.4, mouth: "smile" });
/** the candy store CLERK (striped apron) and two KIDS */
export const CLERK = m("clerk", { clothes: [{ t: "stripes", a: "#E85A8A", b: "#F9F0E7" }], hair: { color: "#C9A060", theta: 0.66, spikes: 3, amp: 0.03 }, ponytail: { color: "#C9A060", band: "#3D63A8" } }, { eyes: "arc", mouth: "smile" });
export const KID1 = m("kid1", { clothes: [{ t: "plain", color: "#3D63A8" }, { t: "band", s0: 0.4, s1: 0.55, color: "#F2C230" }], hair: { color: "#C8481E", theta: 0.6, tufts: 4 } }, { eyes: "O", mouth: "smile" });
export const KID2 = m("kid2", { clothes: [{ t: "plain", color: "#F2C230" }], skin: "#9A6440", skinShade: [0.8, 0.76, 0.86], hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.025 } }, { eyes: "arc", mouth: "smile" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: WALTER.face,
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
