// Flat 2D cartoon character: round head, dot eyes, thick black outlines, flat colours.
// Drawn as SVG in local units (see actors.ts) and placed on screen by the caller.
import React from "react";
import { ActorState, skeleton, UNITS } from "./actors";
import { CharDef } from "./types";

const INK = "#141414";

export function shade(hex: string, k: number) {
  const n = parseInt(hex.replace("#", ""), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * k)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

type Pt = [number, number];
const d = (pts: Pt[]) => "M" + pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" L");

const Limb: React.FC<{ pts: Pt[]; w: number; color: string; o: number }> = ({ pts, w, color, o }) => (
  <>
    <path d={d(pts)} stroke={INK} strokeWidth={w + o * 2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d={d(pts)} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </>
);

export interface MouthInput { open: number; round: number; talking: boolean; }

export const Character: React.FC<{
  def: CharDef; st: ActorState; x: number; y: number; pxPerUnit: number; mouth: MouthInput; t: number; dim?: number;
}> = ({ def, st, x, y, pxPerUnit, mouth, t, dim = 1 }) => {
  const s = skeleton(st.pose);
  const build = def.build ?? "normal";
  const o = 1.7; // outline width in local units
  const TW = build === "skinny" ? 15 : build === "round" ? 24 : 18;
  const AW = build === "skinny" ? 5.5 : 6.5;
  const LW = build === "skinny" ? 7 : 8.5;
  const skin = def.skin ?? "#f2c29b", shirt = def.shirt ?? "#3a86ff", pants = def.pants ?? "#22223b";
  const shoes = def.shoes ?? "#ffffff";
  const back = (c: string) => shade(c, 0.78);
  // shoe direction: perpendicular to the shin, pointing "forward"
  const shoe = (knee: Pt, f: Pt): Pt[] => {
    const dx = f[0] - knee[0], dy = f[1] - knee[1];
    const L = Math.hypot(dx, dy) || 1;
    const fx = -dy / L, fy = dx / L; // rotate shin dir by +90
    return [[f[0] - fx * 1, f[1] - fy * 1], [f[0] + fx * 5, f[1] + fy * 5]];
  };
  const hc = s.head;
  const R = 15;
  const ex = st.expr;
  const eyeR = ex === "shock" ? 2.7 : 2.0;
  const eyes: Pt[] = [[hc[0] + 4.5, hc[1] + 2.5], [hc[0] + 11, hc[1] + 2.5]];
  const mouthC: Pt = [hc[0] + 8.5, hc[1] - 6];

  let mouthEl: React.ReactNode;
  if (mouth.talking && mouth.open > 0.04) {
    const rx = 4.6 * (1 - 0.45 * mouth.round) + 1.2, ry = 0.8 + 5.2 * mouth.open;
    mouthEl = (
      <g>
        <ellipse cx={mouthC[0]} cy={mouthC[1]} rx={rx} ry={ry} fill="#6b1d1d" stroke={INK} strokeWidth={1.3} />
        {mouth.open > 0.35 && <ellipse cx={mouthC[0]} cy={mouthC[1] - ry * 0.55} rx={rx * 0.6} ry={ry * 0.35} fill="#e56b6f" />}
      </g>
    );
  } else if (ex === "laugh") {
    const k = 0.6 + 0.4 * Math.abs(Math.sin(t * 9));
    mouthEl = <path d={`M${mouthC[0] - 5},${mouthC[1] + 1.5} Q${mouthC[0]},${mouthC[1] - 7 * k} ${mouthC[0] + 5},${mouthC[1] + 1.5} Z`} fill="#6b1d1d" stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />;
  } else if (ex === "shock") {
    mouthEl = <ellipse cx={mouthC[0]} cy={mouthC[1] - 1} rx={2.6} ry={3.6} fill="#6b1d1d" stroke={INK} strokeWidth={1.3} />;
  } else if (ex === "worried" || ex === "angry") {
    mouthEl = <path d={`M${mouthC[0] - 3.5},${mouthC[1] - 1.5} Q${mouthC[0]},${mouthC[1] + 1.5} ${mouthC[0] + 3.5},${mouthC[1] - 1.5}`} stroke={INK} strokeWidth={1.4} fill="none" strokeLinecap="round" />;
  } else {
    const smile = ex === "smile" ? 2.6 : ex === "focus" ? 0.4 : 1.6;
    mouthEl = <path d={`M${mouthC[0] - 3.8},${mouthC[1] + 0.8} Q${mouthC[0]},${mouthC[1] - smile} ${mouthC[0] + 3.8},${mouthC[1] + 0.8}`} stroke={INK} strokeWidth={1.4} fill="none" strokeLinecap="round" />;
  }

  const brows = ex === "angry"
    ? <path d={`M${eyes[0][0] - 2.5},${eyes[0][1] + 5} L${eyes[0][0] + 2},${eyes[0][1] + 3} M${eyes[1][0] - 2},${eyes[1][1] + 3} L${eyes[1][0] + 2.5},${eyes[1][1] + 5}`} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
    : ex === "worried" || ex === "shock"
      ? <path d={`M${eyes[0][0] - 2.5},${eyes[0][1] + 4} L${eyes[0][0] + 2},${eyes[0][1] + 5.5} M${eyes[1][0] - 2},${eyes[1][1] + 5.5} L${eyes[1][0] + 2.5},${eyes[1][1] + 4}`} stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
      : null;

  const hair = def.hair ?? "#3b2a1a";
  const hairEl = (() => {
    const [cx, cy] = hc;
    switch (def.hairStyle) {
      case "mop":
        return <path d={`M${cx - R - 0.5},${cy + 1} C${cx - R - 2},${cy + R + 6} ${cx + R + 2},${cy + R + 6} ${cx + R + 0.5},${cy + 3} Q${cx + 12},${cy + 6} ${cx + 9},${cy + 4} Q${cx + 6},${cy + 8} ${cx + 2},${cy + 5} Q${cx - 2},${cy + 9} ${cx - 6},${cy + 5} Q${cx - 11},${cy + 7} ${cx - R - 0.5},${cy + 1} Z`} fill={hair} stroke={INK} strokeWidth={o} strokeLinejoin="round" />;
      case "short":
        return <path d={`M${cx - R + 0.5},${cy + 4} C${cx - R},${cy + R + 3} ${cx + R},${cy + R + 3} ${cx + R - 0.5},${cy + 6} Q${cx + 4},${cy + 9} ${cx - 6},${cy + 7} Z`} fill={hair} stroke={INK} strokeWidth={o} strokeLinejoin="round" />;
      case "bun":
        return <g><circle cx={cx - 9} cy={cy + 13} r={5.5} fill={hair} stroke={INK} strokeWidth={o} /><path d={`M${cx - R + 0.5},${cy + 3} C${cx - R},${cy + R + 3} ${cx + R},${cy + R + 3} ${cx + R - 0.5},${cy + 5} Q${cx},${cy + 9} ${cx - R + 0.5},${cy + 3} Z`} fill={hair} stroke={INK} strokeWidth={o} /></g>;
      case "cap": {
        const c = def.cap ?? "#1d3557";
        return <g><path d={`M${cx - R + 0.3},${cy + 4} C${cx - R},${cy + R + 5} ${cx + R},${cy + R + 5} ${cx + R - 0.3},${cy + 4} Z`} fill={c} stroke={INK} strokeWidth={o} strokeLinejoin="round" /><path d={`M${cx + 4},${cy + 4.5} L${cx + R + 9},${cy + 3} L${cx + R + 9},${cy + 5.5} L${cx + 4},${cy + 7} Z`} fill={shade(c, 0.8)} stroke={INK} strokeWidth={o} strokeLinejoin="round" /></g>;
      }
      case "fedora": {
        const c = def.hat ?? "#5c4033";
        return <g><path d={`M${cx - R - 7},${cy + 8} L${cx + R + 7},${cy + 8} L${cx + R + 6},${cy + 11} L${cx - R - 6},${cy + 11} Z`} fill={shade(c, 0.85)} stroke={INK} strokeWidth={o} strokeLinejoin="round" /><path d={`M${cx - 10},${cy + 10} L${cx - 9},${cy + R + 9} Q${cx},${cy + R + 6} ${cx + 9},${cy + R + 9} L${cx + 10},${cy + 10} Z`} fill={c} stroke={INK} strokeWidth={o} strokeLinejoin="round" /><rect x={cx - 10} y={cy + 10.5} width={20} height={3} fill="#222" /></g>;
      }
      case "bald":
        return <g><path d={`M${cx - R + 0.5},${cy + 1} Q${cx - R - 2},${cy + 6} ${cx - R + 3},${cy + 8}`} stroke={hair} strokeWidth={4} fill="none" strokeLinecap="round" /></g>;
      default:
        return null;
    }
  })();

  const handR = 3.8;
  const flip = st.face;
  const u = pxPerUnit;
  const op = dim;
  // torso: pants block at the hips then the shirt from hip to neck
  const tor: Pt[] = [[s.hip[0], s.hip[1] + 4], s.neck];
  const mid: Pt = [(s.hip[0] + s.neck[0]) / 2, (s.hip[1] + s.neck[1]) / 2 + 1];
  const torsoAng = (Math.atan2(s.neck[0] - s.hip[0], s.neck[1] - s.hip[1]) * 180) / Math.PI;
  const shoeColor = shoes;

  return (
    <g transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${st.rot.toFixed(2)}) scale(${(flip * u).toFixed(4)},${(-u).toFixed(4)})`} opacity={op}>
      {/* back arm + leg */}
      <Limb pts={[[s.shoulder[0] - 2.5, s.shoulder[1]], s.bElbow, s.bHand]} w={AW} color={back(shirt)} o={o} />
      <circle cx={s.bHand[0]} cy={s.bHand[1]} r={handR} fill={back(skin)} stroke={INK} strokeWidth={o} />
      <Limb pts={[s.bHip, s.bKnee, s.bFoot]} w={LW} color={back(pants)} o={o} />
      <Limb pts={shoe(s.bKnee, s.bFoot)} w={5.5} color={back(shoeColor)} o={o} />
      {/* body */}
      <Limb pts={[[s.hip[0] - 2.5, s.hip[1]], [s.hip[0] + 2.5, s.hip[1]]]} w={TW * 0.8} color={pants} o={o} />
      <Limb pts={tor} w={TW} color={shirt} o={o} />
      {build === "round" && <ellipse cx={mid[0] + 3} cy={mid[1] - 2} rx={TW * 0.62} ry={TW * 0.6} fill={shirt} stroke={INK} strokeWidth={o} />}
      {def.number && (
        <g transform={`translate(${mid[0] + 1},${mid[1]}) rotate(${-torsoAng}) scale(${flip},-1)`}>
          <rect x={-5.5} y={-6} width={11} height={11} rx={1.5} fill="#fafafa" stroke={INK} strokeWidth={1} />
          <text x={0} y={3.3} fontSize={9} fontFamily="Luckiest Guy, sans-serif" textAnchor="middle" fill={INK}>{def.number}</text>
        </g>
      )}
      {def.bowtie && <path d={`M${s.neck[0]},${s.neck[1] - 1} l-4,-2.5 l0,5 Z M${s.neck[0]},${s.neck[1] - 1} l4,-2.5 l0,5 Z`} fill={def.bowtie} stroke={INK} strokeWidth={1} strokeLinejoin="round" />}
      {/* front leg */}
      <Limb pts={[s.fHip, s.fKnee, s.fFoot]} w={LW} color={pants} o={o} />
      <Limb pts={shoe(s.fKnee, s.fFoot)} w={5.5} color={shoeColor} o={o} />
      {/* head */}
      <circle cx={hc[0]} cy={hc[1]} r={R} fill={skin} stroke={INK} strokeWidth={o} />
      {hairEl}
      {st.blink
        ? eyes.map((e, i) => <path key={i} d={`M${e[0] - 2},${e[1]} L${e[0] + 2},${e[1]}`} stroke={INK} strokeWidth={1.3} strokeLinecap="round" />)
        : eyes.map((e, i) => <circle key={i} cx={e[0]} cy={e[1]} r={eyeR} fill={INK} />)}
      {def.glasses && <g fill="none" stroke={INK} strokeWidth={1.2}><circle cx={eyes[0][0]} cy={eyes[0][1]} r={3.6} /><circle cx={eyes[1][0]} cy={eyes[1][1]} r={3.6} /><path d={`M${eyes[0][0] + 3.6},${eyes[0][1]} L${eyes[1][0] - 3.6},${eyes[1][1]}`} /></g>}
      {brows}
      {def.mustache && <path d={`M${mouthC[0] - 5},${mouthC[1] + 2.5} Q${mouthC[0]},${mouthC[1] + 6} ${mouthC[0] + 5},${mouthC[1] + 2.5} Q${mouthC[0]},${mouthC[1] + 3.5} ${mouthC[0] - 5},${mouthC[1] + 2.5} Z`} fill={hair} stroke={INK} strokeWidth={1} />}
      {mouthEl}
      <circle cx={hc[0] + 3} cy={hc[1] - 4.5} r={2.2} fill="#ff8fa3" opacity={0.45} />
      {/* props, then front arm on top */}
      {def.prop === "newspaper" && st.prop && (
        <g transform={`translate(${(s.fHand[0] + s.bHand[0]) / 2 + 1},${(s.fHand[1] + s.bHand[1]) / 2 + 2})`}>
          <rect x={-9} y={-11} width={18} height={22} fill="#f4f1e8" stroke={INK} strokeWidth={1.2} />
          {[6, 3, 0, -3, -6].map((yy) => <rect key={yy} x={-7} y={yy} width={14} height={1.1} fill="#9a9a9a" />)}
          <rect x={-7} y={7.5} width={14} height={2.2} fill="#333" />
        </g>
      )}
      {def.prop === "clipboard" && st.prop && (
        <g transform={`translate(${s.bHand[0] + 2},${s.bHand[1] + 3}) rotate(-15)`}>
          <rect x={-7} y={-9} width={14} height={18} rx={1.2} fill="#a0703a" stroke={INK} strokeWidth={1.2} />
          <rect x={-5.5} y={-7} width={11} height={14} fill="#ffffff" />
          {[3, 0, -3].map((yy) => <rect key={yy} x={-4} y={yy} width={8} height={0.9} fill="#888" />)}
        </g>
      )}
      <Limb pts={[[s.shoulder[0] + 2.5, s.shoulder[1]], s.fElbow, s.fHand]} w={AW} color={shirt} o={o} />
      <circle cx={s.fHand[0]} cy={s.fHand[1]} r={handR} fill={skin} stroke={INK} strokeWidth={o} />
    </g>
  );
};

export { UNITS };
