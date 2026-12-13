// "Bean" character style: big round shaded white head, thick dark plum outline,
// stick limbs, ball hands, expressive brows and mouth, small clothed torso.
// Uses the same skeleton as the classic style (actors.ts, rig "bean").
import React from "react";
import { ActorState, SEG, skeleton } from "./actors";
import { MouthInput, shade } from "./Character";
import { CharDef } from "./types";

export const PLUM = "#2a1530";
type Pt = [number, number];
const d = (pts: Pt[]) => "M" + pts.map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" L");

const Stick: React.FC<{ pts: Pt[]; w?: number; color?: string }> = ({ pts, w = 3.2, color = PLUM }) => (
  <path d={d(pts)} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
);

function Prop({ name, at, ang, o }: { name?: string; at: Pt; ang: number; o: number }) {
  if (!name) return null;
  const tr = `translate(${at[0]},${at[1]}) rotate(${ang})`;
  switch (name) {
    case "brush":
      return <g transform={tr}><rect x={-1.3} y={-2} width={2.6} height={17} rx={1.2} fill="#b5651d" stroke={PLUM} strokeWidth={o * 0.6} />
        <rect x={-1.8} y={13} width={3.6} height={3} fill="#c0c0c0" stroke={PLUM} strokeWidth={o * 0.5} />
        <path d="M-2,16 Q0,23 2,16 Z" fill="#f7f4ec" stroke={PLUM} strokeWidth={o * 0.5} /></g>;
    case "cup":
      return <g transform={tr}><path d="M-5,-6 L5,-6 L4,7 L-4,7 Z" fill="#cfe8f3" fillOpacity={0.9} stroke={PLUM} strokeWidth={o * 0.6} />
        <path d="M-4.6,0 L4.6,0 L4,7 L-4,7 Z" fill="#fbfaf6" /><path d="M5,-3 q4,2 0,6" fill="none" stroke={PLUM} strokeWidth={o * 0.6} /></g>;
    case "spoon":
      return <g transform={tr}><rect x={-0.8} y={-2} width={1.6} height={16} fill="#d9d9d9" stroke={PLUM} strokeWidth={o * 0.4} /><ellipse cx={0} cy={15} rx={2.6} ry={3.4} fill="#e9e9e9" stroke={PLUM} strokeWidth={o * 0.5} /></g>;
    case "bottle":
      return <g transform={`translate(${at[0]},${at[1]})`}>
        <rect x={-4} y={-1} width={8} height={11} rx={2} fill="#fbfaf6" stroke={PLUM} strokeWidth={o * 0.6} />
        <rect x={-2.4} y={10} width={4.8} height={4} rx={1} fill="#1d3557" stroke={PLUM} strokeWidth={o * 0.5} />
        <rect x={-3.4} y={2} width={6.8} height={4.5} fill="#e63946" />
      </g>;
    case "box":
      return <g transform={`translate(${at[0]},${at[1] + 4})`}>
        <rect x={-12} y={-9} width={24} height={17} rx={1} fill="#c8a165" stroke={PLUM} strokeWidth={o * 0.7} />
        <rect x={-12} y={-1.5} width={24} height={3} fill="#e6c98f" />
        <rect x={-6} y={-6} width={12} height={4} fill="#fff" stroke={PLUM} strokeWidth={0.5} />
      </g>;
    case "paper":
      return <g transform={tr}><rect x={-7} y={-3} width={14} height={18} fill="#fffef8" stroke={PLUM} strokeWidth={o * 0.6} />
        {[0, 3, 6, 9].map((y) => <rect key={y} x={-5} y={y} width={10} height={0.9} fill="#777" />)}</g>;
    default:
      return null;
  }
}

export const BeanCharacter: React.FC<{
  id: string; def: CharDef; st: ActorState; x: number; y: number; pxPerUnit: number; mouth: MouthInput; t: number;
  sx?: number; sy?: number; screenRot?: number;
}> = ({ id, def, st, x, y, pxPerUnit, mouth, t, sx = 1, sy = 1, screenRot = 0 }) => {
  const s = skeleton(st.pose);
  const o = 2.4;
  const R = SEG.head;
  const shirt = def.shirt ?? "#3a86ff", pants = def.pants ?? "#3d405b", shoes = def.shoes ?? "#2b2d42";
  const dress = def.build === "round" ? false : (def as any).dress;
  const hc = s.head;
  const ex = st.expr;
  const flip = st.face;
  const u = pxPerUnit;

  // eyes sit on the facing side for a three-quarter read
  const eyeY = hc[1] + 2 + (ex === "think" ? 2 : 0);
  const eyes: Pt[] = [[hc[0] + 4, eyeY], [hc[0] + 12.5, eyeY]];
  const eyeR = ex === "shock" ? 3.8 : 2.9;
  const browY = eyeY + (ex === "shock" ? 9 : ex === "proud" || ex === "think" ? 7.5 : 6.2);
  const brow = (e: Pt, i: number) => {
    let a = 0, lift = 0;
    if (ex === "angry") a = i === 0 ? -22 : 22;
    else if (ex === "worried") a = i === 0 ? 20 : -20;
    else if (ex === "think") { a = i === 1 ? -14 : 6; lift = i === 1 ? 1.8 : 0; }
    else if (ex === "proud") a = i === 0 ? -6 : 6;
    const cx = e[0], cy = browY + lift, L = 3.6, r = (a * Math.PI) / 180;
    return <path key={i} d={`M${cx - L * Math.cos(r)},${cy - L * Math.sin(r)} Q${cx},${cy + 1.4} ${cx + L * Math.cos(r)},${cy + L * Math.sin(r)}`} stroke={PLUM} strokeWidth={2.8} fill="none" strokeLinecap="round" />;
  };

  const mc: Pt = [hc[0] + 8.5, hc[1] - 7.5];
  let mouthEl: React.ReactNode;
  if (mouth.talking && mouth.open > 0.04) {
    const w = 5.5 * (1 - 0.4 * mouth.round) + 1.5, h = 1 + 7 * mouth.open;
    mouthEl = <g>
      <path d={`M${mc[0] - w},${mc[1] + 1} Q${mc[0]},${mc[1] + 2.2} ${mc[0] + w},${mc[1] + 1} Q${mc[0] + w * 0.8},${mc[1] - h} ${mc[0]},${mc[1] - h} Q${mc[0] - w * 0.8},${mc[1] - h} ${mc[0] - w},${mc[1] + 1} Z`} fill="#5b1f2e" stroke={PLUM} strokeWidth={1.8} strokeLinejoin="round" />
      {mouth.open > 0.3 && <ellipse cx={mc[0] + 0.5} cy={mc[1] - h * 0.68} rx={w * 0.55} ry={h * 0.3} fill="#ef6f86" />}
      {mouth.open > 0.2 && <rect x={mc[0] - w * 0.6} y={mc[1] - 0.6} width={w * 1.2} height={1.6} rx={0.6} fill="#fff" />}
    </g>;
  } else if (ex === "laugh") {
    const k = 0.7 + 0.3 * Math.abs(Math.sin(t * 9));
    mouthEl = <path d={`M${mc[0] - 6.5},${mc[1] + 1.5} Q${mc[0]},${mc[1] - 9 * k} ${mc[0] + 6.5},${mc[1] + 1.5} Z`} fill="#5b1f2e" stroke={PLUM} strokeWidth={1.8} strokeLinejoin="round" />;
  } else if (ex === "shock") {
    mouthEl = <ellipse cx={mc[0]} cy={mc[1] - 1.5} rx={3.2} ry={4.6} fill="#5b1f2e" stroke={PLUM} strokeWidth={1.8} />;
  } else if (ex === "worried" || ex === "angry") {
    mouthEl = <path d={`M${mc[0] - 4.5},${mc[1] - 2} Q${mc[0] - 2},${mc[1] + 0.5} ${mc[0]},${mc[1] - 1} Q${mc[0] + 2},${mc[1] - 2.5} ${mc[0] + 4.5},${mc[1] - 0.5}`} stroke={PLUM} strokeWidth={2} fill="none" strokeLinecap="round" />;
  } else if (ex === "think") {
    mouthEl = <path d={`M${mc[0] - 2.5},${mc[1] - 1} L${mc[0] + 3},${mc[1] - 0.2}`} stroke={PLUM} strokeWidth={2} strokeLinecap="round" />;
  } else {
    const sm = ex === "smile" || ex === "proud" ? 3.6 : ex === "focus" ? 0.6 : 2.2;
    mouthEl = <path d={`M${mc[0] - 5},${mc[1] + 1} Q${mc[0]},${mc[1] - sm * 1.4} ${mc[0] + 5},${mc[1] + 1}`} stroke={PLUM} strokeWidth={2} fill="none" strokeLinecap="round" />;
  }

  const hair = def.hair ?? "#3b2a1a";
  const [cx, cy] = hc;
  const hairBack = def.hairStyle === "bob" || def.hairStyle === "curls"
    ? <path d={`M${cx - R - 3},${cy - 6} C${cx - R - 6},${cy + R + 8} ${cx + R + 5},${cy + R + 8} ${cx + R + 2},${cy - 2} L${cx + R - 2},${cy - 8} L${cx - R + 1},${cy - 9} Z`} fill={hair} stroke={PLUM} strokeWidth={o} strokeLinejoin="round" />
    : null;
  const hairFront = (() => {
    switch (def.hairStyle) {
      case "bob":
        return <path d={`M${cx - R + 1},${cy + 4} C${cx - R + 2},${cy + R + 3} ${cx + R - 2},${cy + R + 4} ${cx + R - 0.5},${cy + 6} Q${cx + 14},${cy + 9} ${cx + 9},${cy + 8.5} Q${cx + 4},${cy + 13} ${cx - 1},${cy + 9} Q${cx - 6},${cy + 12} ${cx - 10},${cy + 7} Z`} fill={hair} stroke={PLUM} strokeWidth={o} strokeLinejoin="round" />;
      case "curls":
        return <g>{[-14, -7, 0, 7, 14].map((dx, i) => <circle key={i} cx={cx + dx} cy={cy + R - 2 - Math.abs(dx) * 0.25} r={6} fill={hair} stroke={PLUM} strokeWidth={o} />)}</g>;
      case "slick":
        return <path d={`M${cx - R + 0.8},${cy + 3} C${cx - R + 1},${cy + R + 4} ${cx + R - 1},${cy + R + 4} ${cx + R - 0.6},${cy + 7} Q${cx + 4},${cy + 15} ${cx - 3},${cy + 11} Q${cx - 9},${cy + 9} ${cx - R + 0.8},${cy + 3} Z`} fill={hair} stroke={PLUM} strokeWidth={o} strokeLinejoin="round" />;
      case "short":
        return <path d={`M${cx - R + 1},${cy + 5} C${cx - R + 1},${cy + R + 4} ${cx + R - 1},${cy + R + 4} ${cx + R - 1},${cy + 8} Q${cx + 4},${cy + 12} ${cx - 8},${cy + 9} Z`} fill={hair} stroke={PLUM} strokeWidth={o} strokeLinejoin="round" />;
      case "bald":
        return <path d={`M${cx - R + 1},${cy - 1} Q${cx - R - 2},${cy + 5} ${cx - R + 3},${cy + 9}`} stroke={hair} strokeWidth={4} fill="none" strokeLinecap="round" />;
      default:
        return null;
    }
  })();

  // torso: rounded tapered shape from hip to neck
  const tx = s.neck[0] - s.hip[0], ty = s.neck[1] - s.hip[1];
  const tl = Math.hypot(tx, ty) || 1;
  const nx = -ty / tl, ny = tx / tl;
  const wHip = 6.5, wSh = 8;
  const top: Pt = [s.neck[0] - (tx / tl) * 2, s.neck[1] - (ty / tl) * 2];
  const bot: Pt = [s.hip[0] - (tx / tl) * 3, s.hip[1] - (ty / tl) * 3];
  const torso = `M${bot[0] + nx * wHip},${bot[1] + ny * wHip} L${top[0] + nx * wSh},${top[1] + ny * wSh} Q${top[0] + (tx / tl) * 4},${top[1] + (ty / tl) * 4} ${top[0] - nx * wSh},${top[1] - ny * wSh} L${bot[0] - nx * wHip},${bot[1] - ny * wHip} Z`;
  const skirt = dress ? `M${s.hip[0] + nx * 6},${s.hip[1] + ny * 6} L${s.hip[0] - 12},${s.hip[1] - 15} L${s.hip[0] + 13},${s.hip[1] - 15} L${s.hip[0] - nx * 6},${s.hip[1] - ny * 6} Z` : null;

  const shoe = (knee: Pt, f: Pt, c: string) => {
    const dx = f[0] - knee[0], dy = f[1] - knee[1];
    const L = Math.hypot(dx, dy) || 1;
    const fx = -dy / L, fy = dx / L;
    return <path d={d([[f[0] - fx * 1.5, f[1] - fy * 1.5], [f[0] + fx * 4.5, f[1] + fy * 4.5]])} stroke={PLUM} strokeWidth={7.5} strokeLinecap="round" />;
  };
  const shoeFill = (knee: Pt, f: Pt, c: string) => {
    const dx = f[0] - knee[0], dy = f[1] - knee[1];
    const L = Math.hypot(dx, dy) || 1;
    const fx = -dy / L, fy = dx / L;
    return <path d={d([[f[0] - fx * 1.5, f[1] - fy * 1.5], [f[0] + fx * 4.5, f[1] + fy * 4.5]])} stroke={c} strokeWidth={3.5} strokeLinecap="round" />;
  };
  const sh: Pt = [s.shoulder[0], s.shoulder[1]];
  const handR = 4.6;
  const gid = `hs-${id}`;
  const propAng = (Math.atan2(s.fHand[0] - s.fElbow[0], -(s.fHand[1] - s.fElbow[1])) * 180) / Math.PI;
  const twoHand = st.propName === "box" || st.propName === "paper";
  const propAt: Pt = twoHand ? [(s.fHand[0] + s.bHand[0]) / 2, (s.fHand[1] + s.bHand[1]) / 2] : s.fHand;
  const footY = Math.min(s.fFoot[1], s.bFoot[1]) - 2.5;

  return (
    <g transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${(st.rot + screenRot).toFixed(2)}) translate(0,${(-footY * u * (1 - sy)).toFixed(2)}) scale(${(flip * u * sx).toFixed(4)},${(-u * sy).toFixed(4)})`}>
      <defs>
        <radialGradient id={gid} cx="0.36" cy="0.32" r="0.78">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.62" stopColor="#f6f2f4" />
          <stop offset="0.86" stopColor="#ddd3e0" />
          <stop offset="1" stopColor="#c6b8ce" />
        </radialGradient>
      </defs>
      {/* front arm drawn behind the head when the pose says so (hanging) */}
      {(st.pose.behind ?? 0) > 0.5 && <><Stick pts={[[sh[0] + 2, sh[1]], s.fElbow, s.fHand]} /><circle cx={s.fHand[0]} cy={s.fHand[1]} r={handR} fill="#ffffff" stroke={PLUM} strokeWidth={o} /></>}
      {/* back limbs */}
      <Stick pts={[[sh[0] - 2, sh[1]], s.bElbow, s.bHand]} />
      <circle cx={s.bHand[0]} cy={s.bHand[1]} r={handR} fill="#e9e3ec" stroke={PLUM} strokeWidth={o} />
      <Stick pts={[s.bHip, s.bKnee, s.bFoot]} color={shade(PLUM, 1)} />
      {shoe(s.bKnee, s.bFoot, shoes)}{shoeFill(s.bKnee, s.bFoot, shade(shoes, 0.8))}
      {/* body */}
      <path d={torso} fill={shirt} stroke={PLUM} strokeWidth={o} strokeLinejoin="round" />
      {skirt && <path d={skirt} fill={shirt} stroke={PLUM} strokeWidth={o} strokeLinejoin="round" />}
      {!dress && <path d={`M${bot[0] + nx * wHip},${bot[1] + ny * wHip} L${bot[0] - nx * wHip},${bot[1] - ny * wHip}`} stroke={pants} strokeWidth={4.5} strokeLinecap="round" />}
      {def.tie && <path d={`M${top[0]},${top[1] - 1} l-1.6,-8 l1.6,-2.5 l1.6,2.5 Z`} fill={def.tie} stroke={PLUM} strokeWidth={1} strokeLinejoin="round" />}
      {def.bowtie && <path d={`M${top[0]},${top[1]} l-3.5,-2.2 l0,4.4 Z M${top[0]},${top[1]} l3.5,-2.2 l0,4.4 Z`} fill={def.bowtie} stroke={PLUM} strokeWidth={1} />}
      {/* front leg */}
      <Stick pts={[s.fHip, s.fKnee, s.fFoot]} />
      {shoe(s.fKnee, s.fFoot, shoes)}{shoeFill(s.fKnee, s.fFoot, shoes)}
      {/* neck + head */}
      <Stick pts={[s.neck, [s.neck[0] + (hc[0] - s.neck[0]) * 0.3, s.neck[1] + (hc[1] - s.neck[1]) * 0.3]]} w={3.4} />
      {hairBack}
      <circle cx={cx} cy={cy} r={R} fill={`url(#${gid})`} stroke={PLUM} strokeWidth={o + 0.4} />
      <ellipse cx={cx - 6} cy={cy + 9} rx={4.2} ry={2.6} fill="#ffffff" opacity={0.95} transform={`rotate(-25 ${cx - 6} ${cy + 9})`} />
      {hairFront}
      {st.blink
        ? eyes.map((e, i) => <path key={i} d={`M${e[0] - 2.6},${e[1]} Q${e[0]},${e[1] - 1.6} ${e[0] + 2.6},${e[1]}`} stroke={PLUM} strokeWidth={1.9} fill="none" strokeLinecap="round" />)
        : eyes.map((e, i) => <g key={i}><circle cx={e[0]} cy={e[1]} r={eyeR} fill={PLUM} /><circle cx={e[0] + 0.9} cy={e[1] + 1} r={eyeR * 0.32} fill="#fff" /></g>)}
      {def.glasses && <g fill="none" stroke={PLUM} strokeWidth={1.5}><circle cx={eyes[0][0]} cy={eyes[0][1]} r={4.6} /><circle cx={eyes[1][0]} cy={eyes[1][1]} r={4.6} /><path d={`M${eyes[0][0] + 4.6},${eyes[0][1]} L${eyes[1][0] - 4.6},${eyes[1][1]}`} /></g>}
      {eyes.map((e, i) => brow(e, i))}
      {def.mustache && <path d={`M${mc[0] - 6},${mc[1] + 3} Q${mc[0]},${mc[1] + 7} ${mc[0] + 6},${mc[1] + 3} Q${mc[0]},${mc[1] + 4.5} ${mc[0] - 6},${mc[1] + 3} Z`} fill={hair} stroke={PLUM} strokeWidth={1.2} />}
      {mouthEl}
      {def.lips && !mouth.talking && <path d={`M${mc[0] - 3},${mc[1] + 0.5} Q${mc[0]},${mc[1] - 1.5} ${mc[0] + 3},${mc[1] + 0.5}`} stroke={def.lips} strokeWidth={1.4} fill="none" strokeLinecap="round" />}
      <ellipse cx={cx + 2} cy={cy - 6} rx={3.2} ry={2} fill="#ff8fa3" opacity={0.5} />
      <ellipse cx={cx + 15} cy={cy - 6} rx={2.2} ry={1.8} fill="#ff8fa3" opacity={0.45} />
      {def.earrings && <circle cx={cx - 3} cy={cy - 11} r={1.6} fill={def.earrings} stroke={PLUM} strokeWidth={0.8} />}
      {/* prop + front arm on top */}
      <Prop name={st.propName} at={propAt} ang={propAng} o={o} />
      {(st.pose.behind ?? 0) <= 0.5 && <><Stick pts={[[sh[0] + 2, sh[1]], s.fElbow, s.fHand]} />
      <circle cx={s.fHand[0]} cy={s.fHand[1]} r={handR} fill="#ffffff" stroke={PLUM} strokeWidth={o} /></>}
    </g>
  );
};
