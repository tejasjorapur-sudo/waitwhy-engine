// Silly Putty short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** the SELLER (the hook's "he", the marketing man): navy suit jacket over a white shirt with a red tie panel, spiky brown hair */
export const SELLER = m("seller", {
  width: 1.04,
  clothes: [{ t: "plain", color: "#2B4C7A" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.1, a1: 0.24, inner: "#FBF6EC" }, { t: "panel", s0: 0.55, s1: 1.18, a: 0.07, color: "#D8342C" }],
  hair: { color: "#5A3420", theta: 0.58, spikes: 6, amp: 0.07 },
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 }, eyesY: 0.02 });
/** the ENGINEER (1943): white lab coat open over a sky-blue shirt, grey hair tufts */
export const ENGINEER = m("engineer", {
  clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "open", s0: 0.25, s1: 1.25, a0: 0.08, a1: 0.2, inner: "#6FB3E8" }, { t: "buttons", ang: 0.0, s0: 0.45, s1: 1.0, n: 3, r: 0.03, color: "#2B4C7A" }],
  hair: { color: "#8E8A86", theta: 0.62, tufts: 4 },
}, { eyes: "O", mouth: "line", brows: { ang: -0.05, height: 0.02 } });
/** the ASSISTANT ("What is it for?"): green sweater with a yellow band, black ponytail */
export const ASSISTANT = m("assistant", {
  clothes: [{ t: "plain", color: "#2FA36B" }, { t: "band", s0: 0.75, s1: 0.86, color: "#F2C230" }],
  hair: { color: "#1F1A22", theta: 0.7, spikes: 4, amp: 0.04 }, ponytail: { color: "#1F1A22", band: "#E0533D" },
}, { eyes: "O", mouth: "o", brows: { ang: 0.2, height: 0.06 } });
/** three party GUESTS: one big colour each */
export const GUESTS_CAST = [
  m("g1", { clothes: [{ t: "stripes", a: "#3D7EE0", b: "#FBF2E6" }], hair: { color: "#C8481E", theta: 0.72, tufts: 3 } }, { eyes: "arc", mouth: "smile" }),
  m("g2", { width: 1.08, clothes: [{ t: "plain", color: "#A05AD2" }, { t: "panel", s0: 0.3, s1: 1.15, a: 0.2, color: "#F7EFD8" }], hair: { color: "#1F1A22", theta: 0.6, spikes: 3, amp: 0.03 } }, { eyes: "O", mouth: "smile" }),
  m("g3", { clothes: [{ t: "plain", color: "#E0533D" }, { t: "band", s0: 0.5, s1: 0.62, color: "#FBF6EC" }], hair: { color: "#F0C24A", theta: 0.7, spikes: 5, amp: 0.05 }, ponytail: { color: "#F0C24A", band: "#3D7EE0" } }, { eyes: "moon", lid: 0.4, mouth: "smile" }),
];

// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: SELLER.face,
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
