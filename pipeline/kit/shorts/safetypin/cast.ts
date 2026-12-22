// Safety pin short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** WALTER HUNT (1849): a navy frock coat over a cream shirt with a red cravat, dark side-swept hair */
export const WALTER_S = m("walter", { clothes: [{ t: "plain", color: "#2F4A6B" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.09, color: "#F4F2EC" }, { t: "panel", s0: 0.85, s1: 1.1, a: 0.05, color: "#C8362E" }], hair: { color: "#3A2A20", theta: 0.66, spikes: 5, amp: 0.05 } }, { eyes: "O", mouth: "smile", brows: { ang: 0.1, height: 0.04 } });
/** the DRAFTSMAN he owes: a mustard coat, red hair, a moustache */
export const DRAFT_S = m("draft", { width: 1.04, clothes: [{ t: "plain", color: "#C9962E" }, { t: "buttons", ang: 0, s0: 0.4, s1: 1.0, n: 3, r: 0.03, color: "#5A3A24" }], hair: { color: "#C8562E", theta: 0.6, spikes: 4, amp: 0.04 }, mark: { t: "mustache" } as Style3["mark"] }, { eyes: "moon", lid: 0.45, mouth: "line", brows: { ang: -0.18, height: 0.0 } });
/** the BUYER of the patent: grey suit, grey hair */
export const BUYER_S = m("buyer", { width: 1.08, clothes: [{ t: "plain", color: "#6E7480" }, { t: "panel", s0: 0.3, s1: 1.18, a: 0.08, color: "#F4F2EC" }, { t: "panel", s0: 0.4, s1: 1.0, a: 0.03, color: "#2F7A4A" }], hair: { color: "#B8B8B8", theta: 0.7, spikes: 3, amp: 0.03 } }, { eyes: "moon", lid: 0.4, mouth: "smile" });
/** the OTHER MAN who patented the sewing machine: a plum coat with gold buttons, black hair */
export const RIVAL_S = m("rival", { width: 1.06, clothes: [{ t: "plain", color: "#6A3E8A" }, { t: "buttons", ang: 0, s0: 0.4, s1: 1.0, n: 4, r: 0.03, color: "#E8B830" }], skin: "#C88A5E", skinShade: [0.8, 0.76, 0.86], hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.03 } }, { eyes: "moon", lid: 0.35, mouth: "smile" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: WALTER_S.face,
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
FACES.angry = { eyes: "moon", lid: 0.4, mouth: "o", mouthOpen: 0.6, brows: { ang: -0.3, height: -0.02 } };
FACES.sad = { eyes: "moon", lid: 0.6, mouth: "wavy", mouthTilt: -0.2, brows: { ang: 0.3, height: 0.03 }, eyesY: 0.03 };
