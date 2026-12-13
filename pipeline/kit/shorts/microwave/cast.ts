// Microwave short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** the INVENTOR (the lead, "he"): mustard-orange cardigan open over a white shirt with a navy bow-tie panel, grey swept hair, a moustache */
export const INVENTOR = m("inventor", {
  width: 1.06,
  clothes: [{ t: "plain", color: "#E08A2E" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.12, a1: 0.26, inner: "#F6F2EA" }, { t: "panel", s0: 1.08, s1: 1.2, a: 0.09, color: "#23366B" },
    { t: "buttons", ang: 0.42, s0: 0.35, s1: 0.95, n: 4, r: 0.035, color: "#8A4E1A" }],
  hair: { color: "#9AA0A8", theta: 0.66, spikes: 4, amp: 0.05 }, mark: { t: "mustache" },
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 }, eyesY: 0.02 });

/** the ASSISTANT (brings the popcorn, says the line): teal overalls over a red striped shirt, curly orange hair */
export const ASSISTANT = m("assistant", {
  clothes: [{ t: "stripes", a: "#D8342C", b: "#F7EFE6" }, { t: "panel", s0: 0.2, s1: 1.0, a: 0.3, color: "#1E9C9A" }],
  hair: { color: "#E0702A", theta: 0.8, tufts: 5 },
}, { eyes: "O", mouth: "smile", eyesY: 0.02 });

/** the CHEF (diner, "Where does it go?"): white double-breasted jacket, red neckerchief band, black hair */
export const CHEF = m("chef", {
  width: 1.12,
  clothes: [{ t: "plain", color: "#F7F5F0" }, { t: "band", s0: 1.0, s1: 1.14, color: "#D8342C" }, { t: "buttons", ang: 0.3, s0: 0.3, s1: 0.9, n: 3, r: 0.04, color: "#2A2A30" }],
  hair: { color: "#1F1A22", theta: 0.6, spikes: 3, amp: 0.04 },
}, { eyes: "O", mouth: "line", eyesY: 0.02 });

/** the KID and the PARENT in the modern kitchen */
export const KID = m("kid", { size: 0.8, clothes: [{ t: "plain", color: "#6C4BD8" }, { t: "band", s0: 0.55, s1: 0.68, color: "#F4C430" }], hair: { color: "#3B2418", theta: 0.75, tufts: 3 } }, { eyes: "O", mouth: "smile" });
export const PARENT = m("parent", { clothes: [{ t: "plain", color: "#2E9E5B" }], hair: { color: "#C8481E", theta: 0.72, spikes: 5, amp: 0.06 } }, { eyes: "moon", lid: 0.4, mouth: "smile" });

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
};
