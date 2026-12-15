// Super Soaker short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

const DARK = "#9A6440", DARK_SHADE: [number, number, number] = [0.8, 0.76, 0.86];
/** the ENGINEER (the hook's "he", 1982): a short-sleeve sky-blue shirt with a navy tie panel, short black hair, a moustache, brown skin */
export const ENGINEER = m("engineer", {
  width: 1.03, skin: DARK, skinShade: DARK_SHADE,
  clothes: [{ t: "plain", color: "#7FB6E6" }, { t: "panel", s0: 0.45, s1: 1.18, a: 0.06, color: "#26365E" }],
  hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.025 }, mark: { t: "mustache" } as Style3["mark"],
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 } });
/** the same engineer at the space lab: a white lab coat open over the blue shirt */
export const ENGINEER_LAB = m("engineer_lab", { ...ENGINEER.style, clothes: [{ t: "plain", color: "#F6F6F2" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.06, a1: 0.18, inner: "#7FB6E6" }, { t: "panel", s0: 0.6, s1: 1.18, a: 0.05, color: "#26365E" }] }, ENGINEER.face);
/** the YARD: a dad in a yellow polo, three kids (red, green, purple) */
export const DAD = m("dad", { width: 1.08, clothes: [{ t: "plain", color: "#F2C230" }, { t: "band", s0: 1.05, s1: 1.18, color: "#F7EFD8" }], hair: { color: "#6B4A35", theta: 0.6, tufts: 3 } }, { eyes: "O", mouth: "o" });
export const KID1 = m("kid1", { clothes: [{ t: "stripes", a: "#E54826", b: "#F9F0E7" }], hair: { color: "#C8481E", theta: 0.7, spikes: 5, amp: 0.06 } }, { eyes: "arc", mouth: "laugh" });
export const KID2 = m("kid2", { clothes: [{ t: "stripes", a: "#F27AB0", b: "#FFF0F6" }], skin: "#C88A5E", skinShade: DARK_SHADE, hair: { color: "#1F1A22", theta: 0.68, spikes: 3, amp: 0.04 }, ponytail: { color: "#1F1A22", band: "#F2B630" } }, { eyes: "O", mouth: "wavy" });
export const KID3 = m("kid3", { clothes: [{ t: "plain", color: "#A05AD2" }, { t: "band", s0: 0.55, s1: 0.66, color: "#F2C230" }], hairs: 3 }, { eyes: "arc", mouth: "laugh" });
/** the TOY COMPANY: two executives in grey and navy suits */
export const EXEC1 = m("exec1", { clothes: [{ t: "plain", color: "#5E6470" }, { t: "panel", s0: 0.6, s1: 1.18, a: 0.07, color: "#F4F2EC" }], hair: { color: "#B8B4AE", theta: 0.6, tufts: 4 } }, { eyes: "moon", lid: 0.75, mouth: "wavy" });
export const EXEC2 = m("exec2", { width: 1.06, clothes: [{ t: "plain", color: "#2C3E66" }, { t: "panel", s0: 0.6, s1: 1.18, a: 0.07, color: "#C8362E" }], hair: { color: "#2A1E18", theta: 0.66, spikes: 3, amp: 0.03 } }, { eyes: "moon", lid: 0.6, mouth: "line" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: ENGINEER.face,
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
