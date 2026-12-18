// Teflon short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** ROY (the hook's "he", 1938): a white lab coat over a blue tie, wavy dark-brown hair */
export const ROY = m("roy", {
  clothes: [{ t: "plain", color: "#F6F6F2" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.06, a1: 0.18, inner: "#DCE4EE" }, { t: "panel", s0: 0.6, s1: 1.18, a: 0.05, color: "#2F5FA8" }],
  hair: { color: "#4A3222", theta: 0.62, spikes: 5, amp: 0.05 },
}, { eyes: "moon", lid: 0.4, mouth: "smile", brows: { ang: 0.06, height: 0.03 } });
/** his technician: grey work coat, red hair */
export const TECH = m("tech", { clothes: [{ t: "plain", color: "#8A929C" }, { t: "buttons", ang: 0, s0: 0.45, s1: 1.0, n: 3, r: 0.03, color: "#2C2C30" }], hair: { color: "#C8481E", theta: 0.6, tufts: 4 } }, { eyes: "O", mouth: "line" });
/** a plant WORKER: khaki coveralls, a yellow band, black hair */
export const WORKER = m("worker", { clothes: [{ t: "plain", color: "#A8946A" }, { t: "band", s0: 0.55, s1: 0.62, color: "#F2C230" }], skin: "#9A6440", skinShade: [0.8, 0.76, 0.86], hair: { color: "#1A1414", theta: 0.62, spikes: 6, amp: 0.025 } }, { eyes: "moon", lid: 0.5, mouth: "line" });
/** MARC, the French engineer: navy-and-white stripes, black hair; COLETTE: a red dress, dark ponytail */
export const MARC = m("marc", { clothes: [{ t: "stripes", a: "#26365E", b: "#F4F2EC" }], hair: { color: "#1F1A22", theta: 0.6, spikes: 4, amp: 0.04 } }, { eyes: "moon", lid: 0.4, mouth: "smile" });
export const COLETTE = m("colette", { clothes: [{ t: "plain", color: "#C8362E" }, { t: "buttons", ang: 0, s0: 0.5, s1: 1.0, n: 3, r: 0.03, color: "#F4F2EC" }], hair: { color: "#2A1E18", theta: 0.7, spikes: 4, amp: 0.04 }, ponytail: { color: "#2A1E18", band: "#F2C230" } }, { eyes: "arc", mouth: "smile" });
/** the shop CLERK and two BUYERS */
export const CLERK = m("clerk", { clothes: [{ t: "plain", color: "#F4F2EC" }, { t: "panel", s0: 0.3, s1: 1.1, a: 0.24, color: "#2F6B3E" }], hair: { color: "#C9A060", theta: 0.66, spikes: 3, amp: 0.03 } }, { eyes: "arc", mouth: "smile" });
export const BUYER1 = m("buyer1", { clothes: [{ t: "plain", color: "#E8873A" }], hair: { color: "#6B4A35", theta: 0.66, spikes: 3, amp: 0.03 }, ponytail: { color: "#6B4A35", band: "#3D63A8" } }, { eyes: "O", mouth: "smile" });
export const BUYER2 = m("buyer2", { clothes: [{ t: "stripes", a: "#2F8A5E", b: "#F9F0E7" }], skin: "#C88A5E", skinShade: [0.8, 0.76, 0.86], hairs: 3 }, { eyes: "O", mouth: "smile" });
// ---------- faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  calm: ROY.face,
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
