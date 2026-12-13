// Play-Doh short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** JOE (the lead, "he"): bottle-green waistcoat over a yellow shirt, black slicked hair */
export const JOE = m("joe", {
  width: 1.04,
  clothes: [{ t: "plain", color: "#F2C230" }, { t: "panel", s0: 0.3, s1: 1.15, a: 0.34, color: "#1F6B4A" }, { t: "buttons", ang: 0.0, s0: 0.4, s1: 1.0, n: 4, r: 0.035, color: "#F7EFD8" }],
  hair: { color: "#1F1A22", theta: 0.62, spikes: 3, amp: 0.04 },
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 }, eyesY: 0.02 });
/** the TEACHER ("she", his sister-in-law): sky-blue dress with a white collar, red hair in a ponytail */
export const TEACHER = m("teacher", {
  clothes: [{ t: "plain", color: "#4A9BE0" }, { t: "band", s0: 1.0, s1: 1.14, color: "#FBF6EC" }, { t: "buttons", ang: 0.0, s0: 0.45, s1: 0.95, n: 3, r: 0.035, color: "#FBF6EC" }],
  hair: { color: "#C8481E", theta: 0.7, spikes: 4, amp: 0.04 }, ponytail: { color: "#C8481E", band: "#F2C230" },
}, { eyes: "O", mouth: "smile", eyesY: 0.02 });
/** three KIDS (small, one big colour each) */
export const KIDS_CAST = [
  m("kid1", { size: 0.74, clothes: [{ t: "stripes", a: "#E0533D", b: "#FBF2E6" }], hair: { color: "#3B2418", theta: 0.75, tufts: 3 } }, { eyes: "O", mouth: "smile" }),
  m("kid2", { size: 0.7, clothes: [{ t: "plain", color: "#8F5BD0" }, { t: "band", s0: 0.5, s1: 0.62, color: "#F4C430" }], hair: { color: "#F0C24A", theta: 0.7, spikes: 5, amp: 0.05 } }, { eyes: "O", mouth: "smile" }),
  m("kid3", { size: 0.76, clothes: [{ t: "plain", color: "#2FA36B" }], hair: { color: "#1F1A22", theta: 0.68, tufts: 4 } }, { eyes: "moon", lid: 0.4, mouth: "smile" }),
];
/** the TV HOST: red jacket, white shirt, yellow bow-tie panel, bald with three hairs */
export const HOST = m("host", { width: 1.1, clothes: [{ t: "plain", color: "#D8342C" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.1, a1: 0.22, inner: "#F7F3EA" }, { t: "panel", s0: 1.08, s1: 1.2, a: 0.09, color: "#F4C430" }], hairs: 3 }, { eyes: "O", mouth: "smile" });
/** a NEIGHBOUR who wipes her new washable wallpaper (modern home) */
export const NEIGHBOUR = m("neighbour", { clothes: [{ t: "plain", color: "#E07FB0" }, { t: "panel", s0: 0.2, s1: 0.9, a: 0.3, color: "#FBF6EC" }], hair: { color: "#6B3A1E", theta: 0.78, tufts: 4 } }, { eyes: "moon", lid: 0.4, mouth: "smile" });

// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: JOE.face,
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
