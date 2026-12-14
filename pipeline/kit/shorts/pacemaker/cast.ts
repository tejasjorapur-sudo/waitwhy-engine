// Pacemaker short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** the ENGINEER (the hook's "he"): mustard cardigan over a white shirt, a red bow-tie panel, black tufted hair */
export const ENGINEER = m("engineer", {
  clothes: [{ t: "plain", color: "#D9A23A" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.08, a1: 0.2, inner: "#FBF6EC" }, { t: "panel", s0: 1.08, s1: 1.18, a: 0.09, color: "#C8362E" }],
  hair: { color: "#1F1A22", theta: 0.62, tufts: 4 },
}, { eyes: "O", mouth: "smile", brows: { ang: 0.04, height: 0.03 } });
/** the PATIENT in the ward: pale blue gown, bald with a few white hairs */
export const PATIENT = m("patient", { clothes: [{ t: "plain", color: "#9CC8E8" }, { t: "buttons", ang: 0, s0: 0.5, s1: 1.0, n: 3, r: 0.025, color: "#F4F2EC" }], hairs: 4, width: 1.06 }, { eyes: "moon", lid: 0.5, mouth: "line" });
/** the JANITOR: grey overalls with an orange band, ginger hair */
export const JANITOR = m("janitor", { clothes: [{ t: "plain", color: "#6F7A86" }, { t: "band", s0: 0.55, s1: 0.66, color: "#E8892E" }], hair: { color: "#C8481E", theta: 0.68, spikes: 5, amp: 0.05 } }, { eyes: "arc", mouth: "smile" });
/** two SURGEONS in green */
export const DOCS_CAST = [
  m("doc1", { clothes: [{ t: "plain", color: "#4FA88A" }, { t: "band", s0: 1.05, s1: 1.15, color: "#F4F2EC" }], hair: { color: "#5A3420", theta: 0.66, spikes: 4, amp: 0.04 } }, { eyes: "O", mouth: "line" }),
  m("doc2", { clothes: [{ t: "plain", color: "#4FA88A" }, { t: "band", s0: 1.05, s1: 1.15, color: "#F4F2EC" }], hair: { color: "#1F1A22", theta: 0.7, spikes: 3, amp: 0.03 }, ponytail: { color: "#1F1A22", band: "#E0533D" } }, { eyes: "moon", lid: 0.4, mouth: "line" }),
];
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
