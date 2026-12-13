// Big one-word captions with a pop-in, emphasis words in a highlight colour.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Word } from "./types";

export const Captions: React.FC<{ words: Word[]; color: string; emph: string; y?: number; style?: string }> = ({ words, color, emph, y = 0.6, style = "luckiest" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  let i = -1;
  for (let k = 0; k < words.length; k++) if (words[k].start - 0.02 <= t) i = k; else break;
  if (i < 0) return null;
  const w = words[i];
  const next = words[i + 1];
  const holdUntil = next ? Math.min(next.start, w.end + 0.6) : w.end + 0.6;
  if (t > holdUntil && !(next && next.shot === w.shot)) return null;
  const age = (t - w.start) * fps;
  const pop = age < 0 ? 0.6 : age < 3 ? 0.6 + (age / 3) * 0.5 : age < 6 ? 1.1 - ((age - 3) / 3) * 0.1 : 1;
  const rot = ((i * 37) % 7) - 3;
  const nunito = style === "nunito";
  // nunito: lowercase as spoken, punctuation kept (FORMULA.md); luckiest: all caps
  const text = nunito ? (w.text + (((w as any).punct ?? "").replace(/["')\]]/g, ""))).toLowerCase() : w.text.toUpperCase();
  const base = Math.min(170, (width * 0.86) / Math.max(4, text.length) * 1.55);
  const size = w.emph ? base * 1.12 : base;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: height * y - size * 0.5, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{
        fontFamily: nunito ? "Nunito, sans-serif" : "Luckiest Guy, Impact, sans-serif", fontWeight: nunito ? 900 : 400, fontSize: size, lineHeight: 1, color: w.emph ? emph : color,
        WebkitTextStroke: `${Math.round(size * 0.14)}px #111`, paintOrder: "stroke fill",
        textShadow: `0 ${size * 0.07}px 0 #111, 0 ${size * 0.12}px ${size * 0.2}px rgba(0,0,0,0.35)`,
        transform: `scale(${pop}) rotate(${rot}deg)`, letterSpacing: size * 0.02, whiteSpace: "nowrap",
      }}>{text}</div>
    </div>
  );
};
