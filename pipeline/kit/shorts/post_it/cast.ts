// Post-it short · THE CAST: data only (styles and resting faces). Invented designs: no names, logos or symbols from any series.
// Rule (references/character_sheet.md): 2-4 big saturated shapes per character, read by the hair and one or two garments; at most ONE face mark.
import type { Style3 } from "../../kit/character/build";
import type { Face } from "../../kit/character/skeleton";

const SKIN = "#FFF4E8";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6", skin: SKIN, skinShade: [0.84, 0.8, 0.94] as [number, number, number], hat: null };

export interface CastMember { id: string; style: Style3; face: Face }
const m = (id: string, style: Partial<Style3>, face: Face): CastMember => ({ id, style: { ...BASE, ...style } as Style3, face });

/** the CHEMIST (the lead, "he"): white lab coat open over a blue shirt and red tie, brown swept hair */
export const CHEMIST = m("chemist", {
  width: 1.04,
  clothes: [{ t: "plain", color: "#F3F1EA" }, { t: "open", s0: 0.3, s1: 1.28, a0: 0.16, a1: 0.32, inner: "#3E70D6" }, { t: "panel", s0: 0.55, s1: 1.2, a: 0.06, color: "#D8342C" },
    { t: "buttons", ang: 0.55, s0: 0.35, s1: 0.85, n: 3, r: 0.035, color: "#C9C4B8" }],
  hair: { color: "#5A3420", theta: 0.72, spikes: 5, amp: 0.06 },
}, { eyes: "moon", lid: 0.4, mouth: "smirk", brows: { ang: 0.04, height: 0.02 }, eyesY: 0.02 });

/** the COWORKER (sings in the choir): green sweater with a yellow band, black hair and a moustache (his one mark) */
export const COWORKER = m("coworker", {
  clothes: [{ t: "plain", color: "#2E9E5B" }, { t: "band", s0: 0.62, s1: 0.78, color: "#F4C430" }, { t: "ribs", s0: 0.1, s1: 0.3, n: 4, color: "#21804A" }],
  hair: { color: "#1F1A22", theta: 0.62, tufts: 3 }, mark: { t: "mustache" },
}, { eyes: "O", mouth: "smile", eyesY: 0.02 });

/** two MOCKERS in the lab (orange sweater, purple vest) */
export const MOCKER1 = m("mocker1", { clothes: [{ t: "stripes", a: "#F08A24", b: "#F7EBDD" }], hairs: 3, width: 1.1 }, { eyes: "arc", mouth: "laugh", mouthOpen: 0.7 });
export const MOCKER2 = m("mocker2", { clothes: [{ t: "plain", color: "#7B3FB0" }, { t: "open", s0: 0.25, s1: 1.25, a0: 0.25, a1: 0.35, inner: "#F6F1E8" }],
  hair: { color: "#C8481E", theta: 0.7, spikes: 6, amp: 0.08 } }, { eyes: "arc", mouth: "laugh", mouthOpen: 0.6 });

/** the CHOIR: maroon robes with a white collar band */
const robe = (c: string) => [{ t: "plain", color: c }, { t: "band", s0: 0.98, s1: 1.14, color: "#F7F3EA" }] as Style3["clothes"];
export const CHOIR = [
  m("choir1", { clothes: robe("#8E2A3A"), hair: { color: "#E2B13C", theta: 0.7, tufts: 3 } }, { eyes: "moon", lid: 0.5, mouth: "o", eyesY: 0.02 }),
  m("choir2", { clothes: robe("#7A2434"), hairs: 4, width: 1.08 }, { eyes: "line", mouth: "o", eyesY: 0.03 }),
  m("choir3", { clothes: robe("#8E2A3A"), hair: { color: "#6B3A1E", theta: 0.9, spikes: 7, amp: 0.05 } }, { eyes: "moon", lid: 0.45, mouth: "o" }),
];
/** the coworker's choir robe for the church shots (same face, same hair) */
export const COWORKER_ROBE = { ...COWORKER, style: { ...COWORKER.style, clothes: robe("#8E2A3A") } };

/** office WORKERS in the hall (grey suit, mustard sweater) and at the desk (teal) */
export const WORKER1 = m("worker1", { clothes: [{ t: "plain", color: "#5F6675" }, { t: "open", s0: 0.3, s1: 1.25, a0: 0.12, a1: 0.28, inner: "#F4F0E6" }], hair: { color: "#2C2430", theta: 0.6 } }, { eyes: "line", mouth: "line" });
export const WORKER2 = m("worker2", { clothes: [{ t: "plain", color: "#D9A21F" }], hair: { color: "#8A4B22", theta: 0.85, tufts: 4 } }, { eyes: "moon", lid: 0.55, mouth: "wavy" });
export const DESK_WORKER = m("desker", { clothes: [{ t: "plain", color: "#1F8C8C" }, { t: "band", s0: 0.3, s1: 0.4, color: "#F2EDE2" }], hair: { color: "#D06A2A", theta: 0.75, spikes: 4, amp: 0.07 } }, { eyes: "O", mouth: "smile" });

/** the QUEUE at the free-samples booth (one of them never reacts: the joke) */
export const QUEUE_CAST = [
  m("q1", { clothes: [{ t: "stripes", a: "#2F62C9", b: "#F7F0E8" }], hair: { color: "#2A1E1A", theta: 0.7 } }, { eyes: "O", mouth: "smile" }),
  m("q2", { clothes: [{ t: "plain", color: "#E3352B" }], hair: { color: "#F0C24A", theta: 0.72, spikes: 5, amp: 0.05 } }, { eyes: "moon", lid: 0.45, mouth: "smile" }),
  m("q3", { clothes: [{ t: "plain", color: "#8F5BD0" }, { t: "band", s0: 0.4, s1: 0.55, color: "#F4C430" }], hairs: 2 }, { eyes: "line", mouth: "line" }),
  m("q4", { clothes: [{ t: "stripes", a: "#1FA36B", b: "#F7F0E8" }], hair: { color: "#5A3420", theta: 0.65, spikes: 5 } }, { eyes: "O", mouth: "smile" }),
];

// ---------- the lead's faces (a new face every 12-25 f on the word; the change snaps in 1 f) ----------
export const FACES: Record<string, Face> = {
  smug: CHEMIST.face,
  proud: { eyes: "arc", mouth: "smile", brows: { ang: 0.1, height: 0.04 }, eyesY: 0.02 },
  focus: { eyes: "moon", lid: 0.55, mouth: "line", brows: { ang: -0.12, height: -0.02 }, eyesY: 0.02 },
  surprised: { eyes: "O", mouth: "o", brows: { ang: 0.18, height: 0.07 }, eyesY: 0.01 },
  sheepish: { eyes: "moon", lid: 0.6, mouth: "wavy", brows: { ang: 0.16, height: 0.03 }, eyesY: 0.03 },
  hurt: { eyes: "line", mouth: "wavy", brows: { ang: 0.22, height: 0.02 }, eyesY: 0.04 },
  hopeful: { eyes: "O", mouth: "smile", brows: { ang: 0.14, height: 0.05 }, eyesY: 0.02 },
  sad: { eyes: "moon", lid: 0.7, mouth: "line", mouthTilt: 0.15, brows: { ang: 0.25, height: -0.01 }, eyesY: 0.05 },
  wonder: { eyes: "O", mouth: "o", mouthOpen: 0.5, brows: { ang: 0.2, height: 0.08 } },
  laugh: { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.12, height: 0.05 } },
  grin: { eyes: "moon", lid: 0.35, mouth: "teeth", brows: { ang: 0.08, height: 0.03 } },
  annoyed: { eyes: "moon", lid: 0.75, mouth: "line", mouthTilt: -0.12, brows: { ang: -0.2, height: -0.03 } },
  furious: { eyes: "ring", mouth: "teeth", mouthOpen: 0.6, brows: { ang: -0.3, height: -0.04 } },
  idea: { eyes: "O", mouth: "smile", brows: { ang: 0.24, height: 0.09 } },
  shock: { eyes: "blank", mouth: "o", mouthOpen: 1, brows: { ang: 0.3, height: 0.1 } },
};
