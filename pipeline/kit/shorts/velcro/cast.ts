// Velcro short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };
export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** the INVENTOR (the hook's "he"): forest-green hunting jacket with an orange collar band, a green felt hat with a red band, a moustache */
export const INVENTOR = m("inventor", {
  width: 1.02,
  clothes: [{ t: "plain", color: "#3F6B3A" }, { t: "band", s0: 1.08, s1: 1.2, color: "#E8892E" }, { t: "buttons", ang: 0.0, s0: 0.45, s1: 1.0, n: 3, r: 0.03, color: "#F2D9A0" }],
  hat: { t: "straw", color: "#4E7A3E", band: "#C8362E" },
  mark: { t: "mustache" } as Style3["mark"],
}, { eyes: "moon", lid: 0.4, mouth: "line", brows: { ang: -0.04, height: 0.02 }, eyesY: 0.02 });
/** the INVENTOR at home: same man, no hat, brown hair (the hat is off indoors) */
export const INVENTOR_HOME = m("inventor_home", { ...INVENTOR.style, hat: null, hair: { color: "#6A4424", theta: 0.6, spikes: 5, amp: 0.05 } }, INVENTOR.face);
/** three WEAVERS in Lyon: blue work smocks, one big colour each on the apron */
export const WEAVERS_CAST = [
  m("w1", { clothes: [{ t: "plain", color: "#3D63A8" }, { t: "panel", s0: 0.3, s1: 1.1, a: 0.2, color: "#F2D9A0" }], hair: { color: "#2A1C14", theta: 0.66, spikes: 4, amp: 0.05 } }, { eyes: "arc", mouth: "smile" }),
  m("w2", { width: 1.08, clothes: [{ t: "plain", color: "#3D63A8" }, { t: "band", s0: 0.55, s1: 0.68, color: "#E0533D" }], hairs: 5 }, { eyes: "O", mouth: "smile" }),
  m("w3", { clothes: [{ t: "plain", color: "#3D63A8" }, { t: "panel", s0: 0.3, s1: 1.1, a: 0.2, color: "#F7EFD8" }], hair: { color: "#C8481E", theta: 0.72, tufts: 3 }, ponytail: { color: "#C8481E", band: "#F2B630" } }, { eyes: "moon", lid: 0.4, mouth: "smile" }),
];
/** the FASHION buyer: magenta coat, a big pink hat with a black band, an earring */
export const LADY = m("lady", {
  clothes: [{ t: "plain", color: "#C2367A" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.08, a1: 0.2, inner: "#1F1A22" }],
  hat: { t: "straw", color: "#F49AC0", band: "#1F1A22" }, earring: { side: 1, color: "#F2C230" },
}, { eyes: "moon", lid: 0.6, mouth: "line", brows: { ang: 0.18, height: 0.04 } });
/** the ASTRONAUT: white flight suit with a blue band, a flag-free patch, short blond hair */
export const ASTRONAUT = m("astronaut", {
  clothes: [{ t: "plain", color: "#F2F0EA" }, { t: "band", s0: 0.75, s1: 0.85, color: "#3D63A8" }, { t: "buttons", ang: -0.35, s0: 0.95, s1: 1.0, n: 1, r: 0.07, color: "#E0533D" }],
  hair: { color: "#E8C060", theta: 0.6, spikes: 6, amp: 0.04 },
}, { eyes: "O", mouth: "smile", brows: { ang: 0.1, height: 0.04 } });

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
