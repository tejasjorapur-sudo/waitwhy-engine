// Microwave short · SUBTITLE CARDS from the word clock (references/sound_and_subtitles.md §5): one word per card, short function words
// joined to the next word (2-3 for set phrases), ≤ 18 characters, ~3 cards/s; each card holds until the next one (hard change).
import { WORDS } from "./words";
import { FRAMES } from "./layout";
const JOIN = new Set(["a", "an", "the", "to", "in", "of", "on", "he", "it", "his", "and", "so", "for", "by", "but", "it's", "that's", "all", "how", "no", "too"]);
export type Card = { text: string; f0: number; f1: number };
export const CARDS: Card[] = (() => {
  const out: Card[] = []; let buf: typeof WORDS = [];
  const flush = () => { if (buf.length) out.push({ text: buf.map((w) => w.t).join(" ").replace(/"/g, ""), f0: buf[0].f0, f1: 0 }); buf = []; };
  WORDS.forEach((w, i) => { const bare = w.t.toLowerCase().replace(/[^a-z']/g, ""), next = WORDS[i + 1];
    buf.push(w); const txt = buf.map((x) => x.t).join(" ");
    const join = JOIN.has(bare) && !/[.,!?]$/.test(w.t) && next && next.line === w.line && (txt + " " + next.t).length <= 18 && buf.length < 3;
    if (!join) flush(); });
  out.forEach((c, i) => { c.f1 = i + 1 < out.length ? Math.min(out[i + 1].f0, c.f0 + 45) : FRAMES; });
  return out;
})();
