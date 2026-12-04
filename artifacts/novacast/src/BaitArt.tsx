import { useId, type ReactNode } from 'react';
import type { BaitShape, LureColor } from './data/baitCard';

/**
 * Detailed vector drawings of each kind of lure, painted in a real lure color
 * (gradient back-to-belly, flake, bars, metal). Head faces left, line comes in
 * from the left. viewBox 300 x 130.
 */

type P = [number, number];

// ---- color helpers ---------------------------------------------------------
const rgb = (h: string) => { const x = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16)); };
const mix = (a: string, b: string, t: number) => {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const dark = (h: string, t = 0.35) => mix(h, '#000000', t);
const light = (h: string, t = 0.4) => mix(h, '#ffffff', t);

// ---- geometry helpers ------------------------------------------------------
const f = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
function bez(p: P[], t: number): P {
  const [a, b, c, d] = p; const u = 1 - t;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
}
function normal(p: P[], t: number): P {
  const a = bez(p, Math.max(0, t - 0.01)), b = bez(p, Math.min(1, t + 0.01));
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [-dy / l, dx / l];
}
/** A body of varying width along a cubic curve (worms, tails, strands). */
function tube(p: P[], w: (t: number) => number, n = 48): string {
  const L: P[] = [], R: P[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = bez(p, t), [nx, ny] = normal(p, t), h = w(t) / 2;
    L.push([q[0] + nx * h, q[1] + ny * h]); R.push([q[0] - nx * h, q[1] - ny * h]);
  }
  return 'M' + L.map(f).join(' L') + ' L' + R.reverse().map(f).join(' L') + ' Z';
}
/** Short lines across a tube (ribs, segments). */
function ribs(p: P[], w: (t: number) => number, ts: number[]): string {
  return ts.map(t => { const q = bez(p, t), [nx, ny] = normal(p, t), h = w(t) / 2 * 0.92; return `M${f([q[0] + nx * h, q[1] + ny * h])} L${f([q[0] - nx * h, q[1] - ny * h])}`; }).join(' ');
}
/** Deterministic pseudo-random for strand layouts. */
const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

interface Paint { a: string; b: string; id: (k: string) => string; col: LureColor }

function Defs({ col, id }: { col: LureColor; id: (k: string) => string }) {
  const a = col.a, b = col.b ?? light(a, 0.35);
  const metal = col.metal === 'gold' ? ['#7a5a12', '#f7dc7a', '#c99a2e', '#fff3c4', '#8a6514'] : ['#6d7780', '#f4f7fa', '#aeb7bf', '#ffffff', '#7c868f'];
  return (
    <defs>
      <linearGradient id={id('body')} x1="0" y1="0" x2="0" y2="1">
        {col.metal ? metal.map((c, i) => <stop key={i} offset={i / (metal.length - 1)} stopColor={c} />) : <>
          <stop offset="0" stopColor={dark(a, 0.3)} />
          <stop offset="0.42" stopColor={a} />
          <stop offset="1" stopColor={col.b ? b : light(a, 0.3)} />
        </>}
      </linearGradient>
      <linearGradient id={id('gloss')} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.18" stopColor="#fff" stopOpacity="0.45" />
        <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id={id('metal')} x1="0" y1="0" x2="1" y2="1">
        {['#6d7780', '#f4f7fa', '#aeb7bf', '#ffffff', '#7c868f'].map((c, i) => <stop key={i} offset={i / 4} stopColor={c} />)}
      </linearGradient>
      <linearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
        {['#7a5a12', '#f7dc7a', '#c99a2e', '#fff3c4', '#8a6514'].map((c, i) => <stop key={i} offset={i / 4} stopColor={c} />)}
      </linearGradient>
      <linearGradient id={id('steel')} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#3b4248" /><stop offset="0.5" stopColor="#9aa4ad" /><stop offset="1" stopColor="#2f353a" />
      </linearGradient>
      <radialGradient id={id('head')} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor={light(a, 0.45)} /><stop offset="0.5" stopColor={a} /><stop offset="1" stopColor={dark(a, 0.45)} />
      </radialGradient>
      <radialGradient id={id('lead')} cx="0.35" cy="0.3" r="0.8">
        <stop offset="0" stopColor="#b8c0c6" /><stop offset="0.55" stopColor="#5c656c" /><stop offset="1" stopColor="#2a3034" />
      </radialGradient>
      {col.flake && (
        <pattern id={id('flake')} width="9" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill={col.flake} /><circle cx="6.5" cy="5.5" r="0.7" fill={col.flake} /><circle cx="7.5" cy="1.5" r="0.5" fill={col.flake} />
        </pattern>
      )}
      {col.bars && (
        <pattern id={id('bars')} width="22" height="130" patternUnits="userSpaceOnUse" patternTransform="skewX(-14)">
          <rect x="0" y="0" width="6" height="130" fill={col.bars} opacity="0.85" />
        </pattern>
      )}
      <pattern id={id('scale')} width="8" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 6 A4 4 0 0 1 8 6" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="0.7" />
      </pattern>
      <filter id={id('soft')}><feGaussianBlur stdDeviation="0.35" /></filter>
      <filter id={id('shadow')} x="-10%" y="-10%" width="120%" height="140%">
        <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#0d1b24" floodOpacity="0.22" />
      </filter>
    </defs>
  );
}

/** A painted body: gradient, flake, bars, gloss and an outline. */
function Body({ d, P: p, scales }: { d: string; P: Paint; scales?: boolean }) {
  return <>
    <path d={d} fill={`url(#${p.id('body')})`} />
    {p.col.flake && <path d={d} fill={`url(#${p.id('flake')})`} />}
    {p.col.bars && <path d={d} fill={`url(#${p.id('bars')})`} />}
    {scales && <path d={d} fill={`url(#${p.id('scale')})`} />}
    <path d={d} fill={`url(#${p.id('gloss')})`} />
    <path d={d} fill="none" stroke={p.col.metal ? '#5d666e' : dark(p.a, 0.5)} strokeOpacity="0.55" strokeWidth="0.8" />
  </>;
}

const Eye = ({ x, y, r = 4 }: { x: number; y: number; r?: number }) => <>
  <circle cx={x} cy={y} r={r} fill="#f3d23a" stroke="#1a1a1a" strokeWidth="0.6" />
  <circle cx={x + r * 0.1} cy={y} r={r * 0.55} fill="#111" />
  <circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.2} fill="#fff" />
</>;

/** J hook: shank from (x,y) to the right for len, bend of radius r; dir -1 = point up. */
function JHook({ x, y, len, r, dir = 1, id, w = 2.4 }: { x: number; y: number; len: number; r: number; dir?: 1 | -1; id: (k: string) => string; w?: number }) {
  const X = x + len, s = dir;
  const d = `M${x} ${y} L${X} ${y} C${X + 1.25 * r} ${y}, ${X + 1.25 * r} ${y + s * 2 * r}, ${X} ${y + s * 2 * r} C${X - 0.8 * r} ${y + s * 2 * r}, ${X - r} ${y + s * 1.3 * r}, ${X - r} ${y + s * 0.45 * r}`;
  const tip: P = [X - r, y + s * 0.45 * r];
  return <g>
    <path d={d} fill="none" stroke={`url(#${id('steel')})`} strokeWidth={w} strokeLinecap="round" />
    <path d={`M${f(tip)} L${f([tip[0] + 3, tip[1] + s * 4.5])}`} stroke="#3b4248" strokeWidth={w * 0.7} strokeLinecap="round" />
  </g>;
}

/** Treble hook hanging from an eyelet at (x,y). */
function Treble({ x, y, s = 1, id, feather }: { x: number; y: number; s?: number; id: (k: string) => string; feather?: string }) {
  const st = `url(#${id('steel')})`, y2 = y + 4 + 13 * s;
  return <g>
    {feather && Array.from({ length: 14 }, (_, i) => (
      <path key={i} d={`M${x} ${y + 6} Q${x + 8 + rnd(i) * 10} ${y + 10 + i * 1.6} ${x + 16 + rnd(i + 3) * 16} ${y + 14 + i * 2.4}`} stroke={i % 3 ? feather : '#d63a3a'} strokeWidth="1.3" fill="none" opacity="0.85" />
    ))}
    <circle cx={x} cy={y} r={3} fill="none" stroke={st} strokeWidth="1.6" />
    <path d={`M${x} ${y + 3} L${x} ${y2}`} stroke={st} strokeWidth="1.8" />
    <path d={`M${x} ${y2} C${x} ${y2 + 7 * s}, ${x - 10 * s} ${y2 + 7 * s}, ${x - 10 * s} ${y2 - 2 * s} l2 3`} fill="none" stroke={st} strokeWidth="1.8" strokeLinecap="round" />
    <path d={`M${x} ${y2} C${x} ${y2 + 7 * s}, ${x + 10 * s} ${y2 + 7 * s}, ${x + 10 * s} ${y2 - 2 * s} l-2 3`} fill="none" stroke={st} strokeWidth="1.8" strokeLinecap="round" />
    <path d={`M${x} ${y2} C${x + 1} ${y2 + 5 * s}, ${x + 4 * s} ${y2 + 6 * s}, ${x + 3 * s} ${y2 + 1 * s}`} fill="none" stroke="#4a5258" strokeWidth="1.4" opacity="0.7" />
  </g>;
}

/** Fan of strands (skirts, marabou, hackle) from a collar to the right. */
function Strands({ x, y, spread, len, n, colors, w = 1.5, id, curl = 1, soft }: { x: number; y: number; spread: number; len: number; n: number; colors: string[]; w?: number; id: (k: string) => string; curl?: number; soft?: boolean }) {
  return <g filter={soft ? `url(#${id('soft')})` : undefined}>
    {Array.from({ length: n }, (_, i) => {
      const t = n === 1 ? 0.5 : i / (n - 1), y0 = y + (t - 0.5) * spread * 0.35;
      const y1 = y + (t - 0.5) * spread * (0.8 + rnd(i) * 0.4);
      const L = len * (0.82 + rnd(i + 7) * 0.3);
      const wob = (rnd(i + 11) - 0.5) * 10 * curl;
      return <path key={i} d={`M${x} ${y0} C${x + L * 0.35} ${y0 + wob}, ${x + L * 0.7} ${y1 - wob}, ${x + L} ${y1 + wob * 0.5}`}
        stroke={colors[i % colors.length]} strokeWidth={w * (0.7 + rnd(i + 5) * 0.6)} fill="none" strokeLinecap="round" opacity="0.92" />;
    })}
  </g>;
}

const Line = ({ from, to }: { from: P; to: P }) => <path d={`M${f(from)} L${f(to)}`} stroke="#8d99a2" strokeWidth="1" fill="none" />;

/** Round or arky jighead with a line tie on top. */
function JigHead({ x, y, r, p }: { x: number; y: number; r: number; p: Paint }) {
  return <>
    <circle cx={x + 1} cy={y - r - 2} r={2.6} fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
    <circle cx={x} cy={y} r={r} fill={`url(#${p.id('head')})`} stroke={dark(p.a, 0.5)} strokeOpacity="0.6" strokeWidth="0.8" />
    <Eye x={x - r * 0.25} y={y - r * 0.1} r={r * 0.42} />
  </>;
}

// ---- the lures --------------------------------------------------------------
type Art = { el: ReactNode; tie: P; ownLine?: boolean };

function worm(name: string, p: Paint): Art {
  const n = name.toLowerCase();
  if (/drop shot/.test(n)) {
    const path: P[] = [[78, 52], [130, 46], [180, 66], [262, 58]];
    const w = (t: number) => (t < 0.05 ? 6 + t / 0.05 * 5 : 11) * (t > 0.7 ? Math.max(0.15, (1 - t) / 0.3) : 1);
    return { ownLine: true, tie: [60, 0], el: <>
      <Line from={[60, 0]} to={[60, 108]} />
      <path d="M54 108 h12 v16 a6 3 0 0 1 -12 0 Z" fill={`url(#${p.id('lead')})`} />
      <path d="M60 50 L74 50" stroke={`url(#${p.id('steel')})`} strokeWidth="2" />
      <Body d={tube(path, w)} P={p} />
      <path d={ribs(path, w, [0.05, 0.08, 0.11, 0.14, 0.17, 0.2])} stroke={dark(p.a, 0.4)} strokeOpacity="0.45" strokeWidth="0.8" />
      <path d="M74 50 C82 50, 84 40, 78 38 C74 37, 72 40, 73 43" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="2" strokeLinecap="round" />
    </> };
  }
  if (/ned|trd/.test(n)) {
    const path: P[] = [[96, 66], [130, 62], [170, 70], [214, 66]];
    const w = (t: number) => 15 * (t > 0.9 ? Math.max(0.6, (1 - t) / 0.1) : 1);
    return { tie: [72, 50], el: <>
      <path d="M70 66 C70 50, 96 48, 98 56 L98 76 C96 82, 70 82, 70 66 Z" fill={`url(#${p.id('lead')})`} />
      <circle cx="73" cy="50" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
      <Body d={tube(path, w)} P={p} />
      <circle cx="214" cy="66" r="7" fill={`url(#${p.id('body')})`} />
      <path d={ribs(path, w, [0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82])} stroke={dark(p.a, 0.45)} strokeOpacity="0.5" strokeWidth="1" />
      <path d="M150 60 C152 52, 150 44, 144 42" stroke={`url(#${p.id('steel')})`} strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </> };
  }
  if (/wacky|senko/.test(n)) {
    const path: P[] = [[60, 76], [110, 54], [190, 54], [240, 76]];
    const w = (t: number) => 16 - Math.abs(t - 0.5) * 6;
    return { tie: [150, 36], el: <>
      <Body d={tube(path, w)} P={p} />
      <ellipse cx="60" cy="76" rx="7" ry="7.5" fill={`url(#${p.id('body')})`} />
      <ellipse cx="240" cy="76" rx="6" ry="6.5" fill={`url(#${p.id('body')})`} />
      <path d={ribs(path, w, [0.06, 0.1, 0.14, 0.86, 0.9, 0.94])} stroke={dark(p.a, 0.45)} strokeOpacity="0.4" strokeWidth="0.8" />
      <rect x="146" y="52" width="8" height="14" rx="2" fill="#2e2e2e" opacity="0.8" />
      <circle cx="150" cy="38" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
      <path d="M150 41 L150 54 C150 72, 170 74, 172 62 L172 54" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="2.2" strokeLinecap="round" />
    </> };
  }
  // Texas-rigged / shaky head / trick worm: long ribbon tail.
  const shaky = /shaky/.test(n);
  const path: P[] = [[78, 64], [130, 48], [180, 86], [272, 64]];
  const w = (t: number) => (t < 0.04 ? 7 + t / 0.04 * 6 : 13) * (t > 0.6 ? Math.max(0.1, (1 - t) / 0.4) : 1);
  return { tie: shaky ? [64, 50] : /trick/.test(n) ? [64, 64] : [34, 64], el: <>
    {!shaky && !/trick/.test(n) && <path d="M34 64 L62 56 C66 56, 68 60, 68 64 C68 68, 66 72, 62 72 Z" fill={`url(#${p.id('lead')})`} />}
    {shaky
      ? <><path d="M56 64 C56 50, 76 48, 80 56 L80 72 C76 80, 56 78, 56 64 Z" fill={`url(#${p.id('lead')})`} /><circle cx="65" cy="50" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" /></>
      : <><circle cx="70" cy="64" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" /><path d="M72 64 L80 64" stroke={`url(#${p.id('steel')})`} strokeWidth="2" /></>}
    <path d="M96 62 C98 70, 96 84, 112 86 C124 86, 126 72, 124 58" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="2.4" strokeLinecap="round" />
    <Body d={tube(path, w)} P={p} />
    <path d={ribs(path, w, [0.05, 0.075, 0.1, 0.125, 0.15, 0.175, 0.2, 0.225])} stroke={dark(p.a, 0.45)} strokeOpacity="0.45" strokeWidth="0.8" />
    <path d="M124 57 l-2 -3" stroke="#3b4248" strokeWidth="1.6" strokeLinecap="round" />
  </> };
}

function grubLike(p: Paint, kind: 'grub' | 'shad', x0 = 70): Art {
  const head = <JigHead x={x0} y={65} r={11} p={p} />;
  if (kind === 'shad') {
    const path: P[] = [[x0 + 8, 65], [x0 + 60, 54], [x0 + 110, 60], [x0 + 142, 65]];
    const w = (t: number) => t < 0.35 ? 12 + t / 0.35 * 10 : 22 - (t - 0.35) / 0.65 * 16;
    return { tie: [x0 + 1, 52], el: <>
      <JHook x={x0} y={65} len={90} r={9} dir={-1} id={p.id} />
      <Body d={tube(path, w)} P={p} scales />
      <path d={`M${x0 + 140} 65 C${x0 + 146} 50, ${x0 + 160} 44, ${x0 + 162} 48 C${x0 + 166} 58, ${x0 + 166} 72, ${x0 + 162} 82 C${x0 + 160} 86, ${x0 + 146} 80, ${x0 + 140} 65 Z`} fill={`url(#${p.id('body')})`} stroke={dark(p.a, 0.5)} strokeOpacity="0.5" strokeWidth="0.8" />
      <path d={`M${x0 + 20} 62 C${x0 + 60} 58, ${x0 + 100} 60, ${x0 + 138} 64`} stroke="#fff" strokeOpacity="0.35" strokeWidth="1" fill="none" />
      {head}
    </> };
  }
  const path: P[] = [[x0 + 8, 65], [x0 + 40, 61], [x0 + 70, 68], [x0 + 92, 65]];
  const w = (t: number) => 13 - t * 3;
  const tail: P[] = [[x0 + 90, 65], [x0 + 140, 58], [x0 + 168, 104], [x0 + 124, 100]];
  return { tie: [x0 + 1, 52], el: <>
    <JHook x={x0} y={65} len={72} r={8} dir={-1} id={p.id} />
    <Body d={tube(tail, t => 9 - t * 6)} P={p} />
    <Body d={tube(path, w)} P={p} />
    <path d={ribs(path, w, [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84])} stroke={dark(p.a, 0.45)} strokeOpacity="0.5" strokeWidth="0.9" />
    {head}
  </> };
}

function tubeBait(p: Paint): Art {
  return { tie: [64, 50], el: <>
    {Array.from({ length: 14 }, (_, i) => {
      const y = 56 + i * 1.4, y1 = 40 + i * 4.2 + (rnd(i) - 0.5) * 6;
      return <path key={i} d={tube([[186, y], [215, y + (rnd(i + 2) - 0.5) * 10], [240, y1], [272 + rnd(i) * 10, y1]], t => 3 - t * 2.4, 16)} fill={i % 2 ? p.a : dark(p.a, 0.15)} />;
    })}
    <Body d="M66 64 C66 52, 76 52, 84 52 L190 52 L190 78 L84 78 C76 78, 66 76, 66 64 Z" P={p} />
    <circle cx="64" cy="50" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
    <path d="M150 52 C152 44, 150 38, 144 36" stroke={`url(#${p.id('steel')})`} strokeWidth="2.2" fill="none" strokeLinecap="round" />
  </> };
}

function creature(p: Paint): Art {
  // Carolina rig: egg sinker, bead, swivel, leader, lizard.
  const body: P[] = [[110, 64], [150, 56], [196, 72], [286, 60]];
  const w = (t: number) => (t < 0.1 ? 10 + t * 50 : 15) * (t > 0.35 ? Math.max(0.1, (1 - t) / 0.65) : 1);
  const leg = (x: number, y: number, dx: number, dy: number) => <path key={`${x}${y}`} d={tube([[x, y], [x + dx * 0.4, y + dy * 0.6], [x + dx * 0.8, y + dy], [x + dx, y + dy]], t => 5 - t * 3, 12)} fill={`url(#${p.id('body')})`} stroke={dark(p.a, 0.5)} strokeOpacity="0.4" strokeWidth="0.6" />;
  return { tie: [10, 64], el: <>
    <ellipse cx="26" cy="64" rx="11" ry="7" fill={`url(#${p.id('lead')})`} />
    <circle cx="41" cy="64" r="3.2" fill="#c8323a" />
    <path d="M45 64 h4 m0 -3 h8 v6 h-8 z m8 3 h4" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" fill="none" />
    <Line from={[61, 64]} to={[104, 64]} />
    {leg(132, 60, -6, -18)}{leg(136, 66, -4, 18)}{leg(176, 64, 8, -16)}{leg(178, 70, 10, 15)}
    <Body d={tube(body, w)} P={p} />
    <circle cx="106" cy="64" r="2.4" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
    <Eye x={118} y={60} r={2.6} />
  </> };
}

function skirtedJig(p: Paint): Art {
  const sk = [p.a, p.b, p.a, dark(p.a, 0.15), p.col.flake ?? p.b];
  const claw = (up: number) => tube([[236, 66], [252, 66 + up * 6], [270, 66 + up * 16], [292, 66 + up * 14]], t => t < 0.6 ? 6 + t * 14 : 14 * (1 - t) / 0.4 + 2, 20);
  return { tie: [62, 46], el: <>
    <Body d={tube([[176, 66], [200, 64], [220, 68], [238, 66]], () => 10)} P={p} />
    <Body d={claw(-1)} P={p} />
    <Body d={claw(1)} P={p} />
    <JHook x={80} y={66} len={110} r={11} dir={-1} id={p.id} w={2.8} />
    <Strands x={84} y={66} spread={56} len={110} n={34} colors={sk} w={1.6} id={p.id} curl={0.7} />
    {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M80 ${58 + i * 0.6} L${104 + i * 1.5} ${32 + i * 1.2}`} stroke="#2a2a2a" strokeOpacity="0.75" strokeWidth="0.9" />)}
    <path d="M42 66 C42 52, 60 46, 76 54 L86 60 L86 72 L76 78 C60 86, 42 80, 42 66 Z" fill={`url(#${p.id('head')})`} stroke={dark(p.a, 0.5)} strokeWidth="0.8" />
    <rect x="84" y="58" width="5" height="16" rx="1.5" fill="#c23a2e" />
    <circle cx="62" cy="46" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
    <Eye x={56} y={63} r={4} />
  </> };
}

function hairJig(p: Paint): Art {
  const head = p.col.b ? p.col.b === '#1a1a1a' ? p.a : p.col.b : p.a;
  const fibers = p.col.b ? [p.a, p.col.b, p.a] : [p.a, light(p.a, 0.2), dark(p.a, 0.15)];
  return { tie: [71, 50], el: <>
    <JHook x={70} y={65} len={92} r={9} dir={-1} id={p.id} />
    <Strands x={84} y={65} spread={30} len={112} n={46} colors={fibers} w={1.6} id={p.id} curl={1.3} soft />
    {p.col.flake && <Strands x={84} y={65} spread={20} len={90} n={6} colors={['#d9c46a']} w={0.6} id={p.id} />}
    <circle cx="70" cy="65" r="12" fill={head} />
    <circle cx="70" cy="65" r="12" fill={`url(#${p.id('gloss')})`} />
    <rect x="80" y="58" width="6" height="14" rx="2" fill="#b8282e" />
    <circle cx="71" cy="51" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
    <circle cx="66" cy="64" r="6" fill="#fff" stroke="#222" strokeWidth="0.6" />
    <circle cx="65" cy="64" r="3.6" fill="#111" />
    <circle cx="63.6" cy="62.4" r="1.2" fill="#fff" />
  </> };
}

function crank(p: Paint, lipless: boolean): Art {
  if (lipless) {
    const d = 'M62 62 C66 40, 112 28, 156 34 C202 40, 238 52, 250 64 C238 78, 202 88, 156 92 C110 96, 66 86, 62 62 Z';
    return { tie: [104, 30], el: <>
      <Treble x={136} y={92} id={p.id} /><Treble x={234} y={74} id={p.id} />
      <Body d={d} P={p} scales />
      <path d="M100 52 C96 64, 98 78, 104 86" stroke={dark(p.a, 0.5)} strokeOpacity="0.45" strokeWidth="1.2" fill="none" />
      <path d="M110 60 C160 56, 210 58, 244 64" stroke="#fff" strokeOpacity="0.3" strokeWidth="1" fill="none" />
      <circle cx="104" cy="32" r="3" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
      <Eye x={82} y={56} r={6} />
    </> };
  }
  const d = 'M72 64 C70 44, 102 36, 142 38 C192 41, 230 52, 244 64 C230 76, 192 87, 142 90 C102 92, 72 84, 72 64 Z';
  return { tie: [44, 92], el: <>
    <Treble x={150} y={90} id={p.id} /><Treble x={246} y={64} id={p.id} />
    <path d="M78 72 L36 92 C34 98, 42 104, 50 100 L86 82 Z" fill="#d7e8f2" fillOpacity="0.55" stroke="#8fb0c4" strokeWidth="1" />
    <Body d={d} P={p} scales />
    <path d="M108 50 C102 62, 104 76, 110 84" stroke={dark(p.a, 0.5)} strokeOpacity="0.45" strokeWidth="1.2" fill="none" />
    <path d="M118 62 C170 58, 214 60, 240 64" stroke="#fff" strokeOpacity="0.3" strokeWidth="1" fill="none" />
    <circle cx="44" cy="94" r="2.8" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
    <Eye x={92} y={58} r={7} />
  </> };
}

function Blade({ x, y, len, wd, rot, p, kind = 'willow' }: { x: number; y: number; len: number; wd: number; rot: number; p: Paint; kind?: 'willow' | 'colorado' }) {
  const metal = p.col.metal === 'gold' ? p.id('gold') : p.id('metal');
  const d = kind === 'willow'
    ? `M0 0 C${len * 0.3} ${-wd}, ${len * 0.8} ${-wd * 0.8}, ${len} 0 C${len * 0.8} ${wd * 0.8}, ${len * 0.3} ${wd}, 0 0 Z`
    : `M0 0 C${len * 0.1} ${-wd}, ${len} ${-wd * 1.1}, ${len} 0 C${len} ${wd * 1.1}, ${len * 0.1} ${wd}, 0 0 Z`;
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d={d} fill={`url(#${metal})`} stroke="#6b737a" strokeWidth="0.7" />
    <path d={`M${len * 0.15} ${-wd * 0.25} C${len * 0.4} ${-wd * 0.6}, ${len * 0.7} ${-wd * 0.5}, ${len * 0.85} ${-wd * 0.1}`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.2" fill="none" />
  </g>;
}

function wireBait(p: Paint, kind: 'spinnerbait' | 'buzz' | 'chatter'): Art {
  const skirt = [p.a, p.b, p.a, light(p.a, 0.2)];
  if (kind === 'chatter') {
    return { tie: [30, 56], el: <>
      <Body d={tube([[150, 70], [190, 62], [222, 68], [246, 70]], t => t < 0.3 ? 12 + t * 20 : 18 - (t - 0.3) * 20)} P={p} />
      <JHook x={80} y={70} len={92} r={9} dir={-1} id={p.id} />
      <Strands x={86} y={70} spread={44} len={86} n={30} colors={skirt} w={1.5} id={p.id} curl={0.6} />
      <path d="M22 70 L32 52 L54 50 L64 66 L54 84 L32 86 Z" fill={`url(#${p.id('metal')})`} stroke="#6b737a" strokeWidth="0.8" />
      <circle cx="30" cy="56" r="2.6" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
      <path d="M62 66 L70 68" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
      <path d="M66 70 C66 60, 80 56, 88 62 L88 78 C80 84, 66 80, 66 70 Z" fill={`url(#${p.id('head')})`} />
      <Eye x={74} y={68} r={3.2} />
    </> };
  }
  return { tie: [40, 58], el: <>
    <path d="M40 58 L66 82 M40 58 L182 30" stroke="#9aa4ad" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    {kind === 'spinnerbait' ? <>
      <circle cx="152" cy="34" r="2.2" fill="#c99a2e" />
      <Blade x={156} y={33} len={26} wd={8} rot={-4} p={p} />
      <circle cx="184" cy="30" r="2" fill="#9aa4ad" />
      <Blade x={186} y={30} len={38} wd={11} rot={2} p={p} />
    </> : <>
      <path d="M160 18 L188 30 L160 42 Z" fill={`url(#${p.id('metal')})`} stroke="#6b737a" strokeWidth="0.8" />
      <path d="M204 18 L182 30 L204 42 Z" fill={`url(#${p.id('metal')})`} stroke="#6b737a" strokeWidth="0.8" opacity="0.8" />
      <circle cx="190" cy="30" r="3" fill="#c8323a" />
    </>}
    <JHook x={74} y={84} len={110} r={9} dir={-1} id={p.id} w={2.6} />
    <Strands x={82} y={84} spread={44} len={100} n={32} colors={skirt} w={1.5} id={p.id} curl={0.6} />
    <path d="M58 84 C58 74, 72 70, 84 76 L86 80 L86 88 L84 92 C72 98, 58 94, 58 84 Z" fill={`url(#${p.id('head')})`} />
    <Eye x={68} y={82} r={3.4} />
    <circle cx="40" cy="58" r="2.4" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.4" />
  </> };
}

function topwater(p: Paint): Art {
  const d = 'M58 66 C58 50, 76 44, 112 46 C170 50, 220 58, 240 66 C220 74, 170 82, 112 86 C76 88, 58 82, 58 66 Z';
  return { tie: [56, 66], el: <>
    <Treble x={140} y={84} id={p.id} />
    <Treble x={242} y={66} id={p.id} feather={light(p.a, 0.5)} />
    <Body d={d} P={p} />
    <ellipse cx="60" cy="66" rx="5" ry="15" fill={dark(p.a, 0.55)} />
    <ellipse cx="61" cy="66" rx="2.5" ry="10" fill={dark(p.a, 0.75)} />
    <Eye x={84} y={58} r={6} />
  </> };
}

function spinner(name: string, p: Paint): Art {
  const n = name.toLowerCase();
  const body = p.col.metal ? (p.col.metal === 'gold' ? p.id('gold') : p.id('metal')) : p.id('body');
  if (/beetle|road runner|spinner jig/.test(n)) {
    const g = grubLike(p, 'grub', 90);
    return { tie: [40, 46], el: <>
      <path d="M40 46 L60 46 L92 54" stroke="#9aa4ad" strokeWidth="1.5" fill="none" />
      <path d="M40 46 L120 32" stroke="#9aa4ad" strokeWidth="1.5" fill="none" />
      <Blade x={122} y={32} len={24} wd={9} rot={6} p={{ ...p, col: { ...p.col, metal: p.col.metal ?? 'gold' } }} kind="colorado" />
      {g.el}
    </> };
  }
  const tail = /rooster/.test(n);
  return { tie: [30, 64], el: <>
    <path d="M30 64 L168 64" stroke="#9aa4ad" strokeWidth="1.6" />
    <circle cx="30" cy="64" r="3" fill="none" stroke="#9aa4ad" strokeWidth="1.4" />
    <Treble x={170} y={64} id={p.id} feather={tail ? (p.col.metal ? '#f4f2ec' : p.a) : undefined} />
    {tail && <Strands x={174} y={74} spread={20} len={70} n={22} colors={[p.col.metal ? '#f4f2ec' : p.a, '#2b2b2b']} w={1.4} id={p.id} curl={0.5} soft />}
    <path d="M56 64 l6 -4 l0 8 z" fill="#9aa4ad" />
    <Blade x={60} y={62} len={46} wd={13} rot={-14} p={p} kind="colorado" />
    {[96, 103].map(x => <circle key={x} cx={x} cy={64} r={3.4} fill="#c23a2e" />)}
    <path d="M108 64 C108 56, 116 54, 124 56 L154 60 C160 62, 160 66, 154 68 L124 72 C116 74, 108 72, 108 64 Z" fill={`url(#${body})`} stroke="#5d666e" strokeOpacity="0.5" strokeWidth="0.7" />
    {[124, 134, 144].map(x => <path key={x} d={`M${x} 57 v14`} stroke="#000" strokeOpacity="0.18" strokeWidth="1.2" />)}
  </> };
}

function spoon(p: Paint): Art {
  const metal = p.col.metal ? (p.col.metal === 'gold' ? p.id('gold') : p.id('metal')) : p.id('body');
  const d = 'M62 64 C72 46, 132 40, 196 48 C236 54, 250 60, 250 66 C248 72, 232 80, 196 84 C132 92, 72 82, 62 64 Z';
  return { tie: [50, 64], el: <>
    <Treble x={258} y={66} id={p.id} />
    <circle cx="54" cy="64" r="5" fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.6" />
    <path d={d} fill={`url(#${metal})`} stroke="#5d666e" strokeWidth="0.9" />
    {!p.col.metal && <path d={d} fill={`url(#${p.id('gloss')})`} />}
    {Array.from({ length: 18 }, (_, i) => <ellipse key={i} cx={84 + (i % 9) * 17 + (i > 8 ? 8 : 0)} cy={i > 8 ? 72 : 58} rx="5" ry="3.2" fill="#fff" opacity={0.12 + rnd(i) * 0.18} />)}
    <path d="M90 54 C130 48, 180 50, 230 60" stroke="#fff" strokeOpacity="0.7" strokeWidth="2" fill="none" />
    <circle cx="66" cy="64" r="2.2" fill="#fff" stroke="#5d666e" strokeWidth="0.7" />
    <circle cx="246" cy="66" r="2.2" fill="#fff" stroke="#5d666e" strokeWidth="0.7" />
  </> };
}

function fly(name: string, p: Paint): Art {
  const n = name.toLowerCase();
  const hook = (x: number, len: number, r: number, y = 62) => <JHook x={x} y={y} len={len} r={r} id={p.id} w={2} />;
  const eyeLoop = (x: number, y = 62) => <circle cx={x - 3} cy={y} r={2.6} fill="none" stroke={`url(#${p.id('steel')})`} strokeWidth="1.5" />;
  if (/popper|bream bug/.test(n)) {
    return { tie: [62, 62], el: <>
      {hook(66, 120, 12)}
      {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M120 ${60 + (i % 2) * 6} C140 ${50 + i * 6}, 160 ${40 + i * 10}, ${190 + i * 8} ${36 + i * 12}`} stroke={i % 2 ? '#f4f2ec' : '#1a1a1a'} strokeWidth="1.6" fill="none" />)}
      <Strands x={150} y={62} spread={16} len={40} n={12} colors={[p.a, light(p.a, 0.3)]} w={1.3} id={p.id} soft />
      <Body d="M68 62 C68 44, 84 40, 92 42 L150 54 C156 56, 156 68, 150 70 L92 82 C84 84, 68 80, 68 62 Z" P={p} />
      <Eye x={88} y={56} r={5} />
      {eyeLoop(68)}
    </> };
  }
  if (/caddis|adams/.test(n)) {
    return { tie: [96, 72], el: <>
      {hook(100, 70, 9, 72)}
      <Strands x={168} y={72} spread={8} len={28} n={6} colors={['#8c7a64']} w={0.9} id={p.id} />
      <Body d={tube([[112, 72], [130, 70], [150, 72], [168, 72]], t => 8 - t * 4)} P={p} />
      {/caddis/.test(n)
        ? <path d="M118 66 C140 52, 170 54, 190 60 C170 64, 140 66, 118 68 Z" fill="#c9b08a" stroke="#8c7a64" strokeWidth="0.6" />
        : <><path d="M120 66 C112 50, 122 38, 128 40 C130 50, 128 60, 124 66 Z" fill="#9aa1a6" /><path d="M126 66 C124 48, 136 38, 140 42 C138 52, 134 60, 130 66 Z" fill="#b9c0c5" /></>}
      {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <path key={i} d={`M114 70 L${114 + Math.cos(a) * 14} ${70 + Math.sin(a) * 12}`} stroke="#6b5a46" strokeWidth="0.9" />; })}
      {eyeLoop(100, 72)}
    </> };
  }
  if (/nymph|pheasant|midge|wet fly/.test(n)) {
    const bodyCol = /midge/.test(n) ? '#141414' : /pheasant/.test(n) ? '#7a4a28' : p.a;
    const path: P[] = [[112, 62], [140, 61], [170, 63], [196, 64]];
    const w = (t: number) => 12 - t * 7;
    return { tie: [96, 62], el: <>
      {hook(100, 94, 10)}
      <Strands x={194} y={64} spread={6} len={26} n={5} colors={['#7a4a28']} w={0.9} id={p.id} />
      <path d={tube(path, w)} fill={bodyCol} />
      <path d={ribs(path, w, [0.15, 0.3, 0.45, 0.6, 0.75, 0.9])} stroke={/midge/.test(n) ? '#d9dee3' : '#c99a2e'} strokeWidth="1.2" />
      <ellipse cx="120" cy="62" rx="9" ry="8" fill={dark(bodyCol, 0.25)} />
      <circle cx="106" cy="62" r="6.5" fill={`url(#${p.id('gold')})`} />
    </> };
  }
  // Woolly bugger / Clouser / streamers.
  const clouser = /clouser/.test(n);
  const tailCols = clouser ? ['#f4f2ec', '#f4f2ec', '#d2ec3c'] : [p.a, dark(p.a, 0.2), light(p.a, 0.15)];
  return { tie: [66, 62], el: <>
    {hook(70, 120, 11)}
    <Strands x={180} y={62} spread={22} len={90} n={28} colors={tailCols} w={1.6} id={p.id} curl={1.4} soft />
    {clouser
      ? <><Strands x={84} y={56} spread={10} len={110} n={18} colors={['#d2ec3c', '#f4f2ec']} w={1.2} id={p.id} soft /><circle cx="84" cy="62" r="6" fill={`url(#${p.id('metal')})`} /><circle cx="84" cy="62" r="2.6" fill="#c8323a" /></>
      : <>
        {Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={92 + i * 10} cy={62} rx={7} ry={9 - i * 0.2} fill={i % 2 ? p.a : dark(p.a, 0.15)} />)}
        {Array.from({ length: 30 }, (_, i) => { const x = 92 + i * 3, up = i % 2 ? -1 : 1; return <path key={i} d={`M${x} 62 L${x + 6} ${62 + up * (13 + rnd(i) * 4)}`} stroke={dark(p.a, 0.35)} strokeWidth="0.8" opacity="0.8" />; })}
        <circle cx="80" cy="62" r="7" fill={`url(#${p.id('gold')})`} />
      </>}
    {eyeLoop(70)}
  </> };
}

function bait(name: string, id: (k: string) => string): Art {
  const n = name.toLowerCase();
  const steel = `url(#${id('steel')})`;
  if (/minnow/.test(n)) {
    return { tie: [70, 56], el: <>
      <path d="M80 64 C82 44, 140 42, 190 56 L222 42 C220 54, 220 72, 222 84 L190 70 C140 86, 82 84, 80 64 Z" fill="#c9d3da" stroke="#5d666e" strokeWidth="0.8" />
      <path d="M86 58 C120 46, 160 48, 190 56 L188 60 C150 54, 120 54, 86 62 Z" fill="#5b6b5a" opacity="0.7" />
      <path d="M90 66 C130 64, 170 64, 196 64" stroke="#e9eef2" strokeWidth="2" opacity="0.8" />
      <circle cx="96" cy="60" r="4" fill="#111" stroke="#e8e8e8" strokeWidth="1.2" />
      <path d="M70 56 L82 56 C90 56, 92 46, 86 44 C82 43, 80 46, 82 50" fill="none" stroke={steel} strokeWidth="2" strokeLinecap="round" />
    </> };
  }
  if (/cricket/.test(n)) {
    return { tie: [80, 58], el: <>
      <path d="M80 58 L120 58 C128 58, 130 74, 120 78" fill="none" stroke={steel} strokeWidth="2" />
      <ellipse cx="150" cy="66" rx="34" ry="12" fill="#3a2a1a" />
      <ellipse cx="114" cy="62" rx="10" ry="9" fill="#2a1d10" />
      <path d="M150 58 L196 34 L188 64 M160 70 L200 92 M130 72 L120 92 M140 74 L150 94" stroke="#2a1d10" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M106 58 C80 40, 60 36, 40 40 M108 56 C90 30, 70 24, 52 26" stroke="#2a1d10" strokeWidth="1" fill="none" />
      <circle cx="110" cy="58" r="1.6" fill="#ccc" />
    </> };
  }
  if (/wax worm/.test(n)) {
    return { tie: [71, 50], el: <>
      <circle cx="70" cy="65" r="9" fill="#e8d040" /><circle cx="71" cy="53" r="2.4" fill="none" stroke={steel} strokeWidth="1.5" />
      <path d={tube([[80, 65], [100, 60], [120, 70], [140, 66]], () => 13)} fill="#efe3c6" stroke="#bfae86" strokeWidth="0.7" />
      <path d={ribs([[80, 65], [100, 60], [120, 70], [140, 66]], () => 13, [0.15, 0.3, 0.45, 0.6, 0.75, 0.9])} stroke="#bfae86" strokeWidth="0.8" />
      <circle cx="84" cy="64" r="3" fill="#6b4a2b" />
    </> };
  }
  if (/powerbait|dough/.test(n)) {
    return { tie: [16, 64], el: <>
      <ellipse cx="34" cy="64" rx="10" ry="7" fill={`url(#${id('lead')})`} />
      <circle cx="48" cy="64" r="3" fill="#c8323a" />
      <path d="M51 64 h10 v-3 h8 v6 h-8 v-3" stroke={steel} strokeWidth="1.5" fill="none" />
      <Line from={[69, 64]} to={[160, 58]} />
      <Treble x={164} y={56} id={id} />
      <path d="M150 74 C146 62, 160 54, 172 58 C186 62, 188 76, 178 82 C166 88, 152 84, 150 74 Z" fill="#d6ec3a" />
      <path d="M156 66 C162 60, 172 60, 176 64" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" fill="none" />
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={156 + rnd(i) * 26} cy={64 + rnd(i + 4) * 18} r="0.9" fill="#c99a2e" />)}
    </> };
  }
  if (/cut shad/.test(n)) {
    return { tie: [80, 56], el: <>
      <path d="M80 56 L120 56 C140 56, 146 90, 120 92 C104 92, 100 80, 104 74" fill="none" stroke={steel} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M112 50 L176 46 L184 82 L118 88 Z" fill="#c9d3da" />
      <path d="M112 50 L176 46 L178 56 L114 62 Z" fill="#6b7b8a" />
      <path d="M176 46 L184 82 L176 82 L170 50 Z" fill="#b5444a" />
      <path d="M118 70 L176 66" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.5" />
    </> };
  }
  if (/liver|stink|punch|dip/.test(n)) {
    const c = /liver/.test(n) ? '#7a1f28' : '#6b4a2b';
    return { tie: [96, 50], el: <>
      <Treble x={130} y={50} id={id} s={1.1} />
      <path d="M108 76 C100 60, 124 54, 140 60 C160 64, 164 84, 148 92 C130 98, 112 92, 108 76 Z" fill={c} />
      <path d="M118 66 C126 60, 138 60, 146 64" stroke="#fff" strokeOpacity="0.35" strokeWidth="2.5" fill="none" />
      <Line from={[96, 50]} to={[127, 50]} />
    </> };
  }
  // Nightcrawler / red worm / Gulp.
  const path: P[] = [[96, 60], [150, 30], [180, 100], [250, 70]];
  const w = (t: number) => 9 + Math.sin(t * Math.PI) * 4;
  return { tie: [70, 60], el: <>
    <path d="M70 60 L120 60 C134 60, 136 80, 124 84 C114 86, 110 80, 112 74" fill="none" stroke={steel} strokeWidth="2.2" strokeLinecap="round" />
    <path d={tube(path, w)} fill="#b8705f" />
    <path d={tube(path, w)} fill="none" stroke="#7a4036" strokeWidth="0.8" />
    <path d={ribs(path, w, Array.from({ length: 24 }, (_, i) => 0.04 + i * 0.04))} stroke="#8a4c40" strokeOpacity="0.55" strokeWidth="0.7" />
    <path d={tube([[bez(path, 0.18)[0], bez(path, 0.18)[1]], bez(path, 0.2), bez(path, 0.24), bez(path, 0.26)], () => 14)} fill="#d08a76" />
    {/drift/.test(n) && <circle cx="56" cy="60" r="4" fill={`url(#${id('lead')})`} />}
  </> };
}

/** Bobber, float or strike indicator over the lure, for "under a bobber" rigs. */
function Float({ name, tie }: { name: string; tie: P }) {
  const n = name.toLowerCase();
  const x = 34, y = 26;
  return <>
    <path d="M0 26 C20 22, 40 30, 60 26 S100 22, 120 26" stroke="#9fd0e8" strokeWidth="1" fill="none" opacity="0.8" />
    <Line from={[0, y]} to={[x, y]} />
    <Line from={[x, y + 10]} to={tie} />
    {/indicator/.test(n)
      ? <circle cx={x} cy={y} r="6" fill="#ff7a1a" />
      : /float/.test(n)
        ? <><path d={`M${x} ${y - 14} C${x + 6} ${y - 8}, ${x + 6} ${y + 6}, ${x} ${y + 12} C${x - 6} ${y + 6}, ${x - 6} ${y - 8}, ${x} ${y - 14} Z`} fill="#f4f2ec" stroke="#555" strokeWidth="0.6" /><path d={`M${x} ${y - 14} C${x + 5} ${y - 9}, ${x + 6} ${y - 4}, ${x + 6} ${y - 2} L${x - 6} ${y - 2} C${x - 6} ${y - 4}, ${x - 5} ${y - 9}, ${x} ${y - 14} Z`} fill="#e23b3b" /></>
        : <><circle cx={x} cy={y} r="10" fill="#f4f2ec" stroke="#555" strokeWidth="0.6" /><path d={`M${x - 10} ${y} A10 10 0 0 1 ${x + 10} ${y} Z`} fill="#e23b3b" /><circle cx={x - 3} cy={y - 4} r="2.2" fill="#fff" opacity="0.7" /></>}
  </>;
}

export default function BaitArt({ shape, name, col }: { shape: BaitShape; name: string; col?: LureColor }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (k: string) => `${uid}${k}`;
  const c: LureColor = col ?? { name: 'Natural', a: '#8a6a4a' };
  const p: Paint = { a: c.a, b: c.b ?? light(c.a, 0.35), id, col: c };
  let art: Art;
  switch (shape) {
    case 'worm': art = worm(name, p); break;
    case 'grub': art = grubLike(p, 'grub'); break;
    case 'shad': art = grubLike(p, 'shad'); break;
    case 'tube': art = tubeBait(p); break;
    case 'creature': art = creature(p); break;
    case 'jig': art = skirtedJig(p); break;
    case 'hairjig': art = hairJig(p); break;
    case 'crank': art = crank(p, false); break;
    case 'lipless': art = crank(p, true); break;
    case 'spinnerbait': art = wireBait(p, 'spinnerbait'); break;
    case 'buzz': art = wireBait(p, 'buzz'); break;
    case 'chatter': art = wireBait(p, 'chatter'); break;
    case 'topwater': art = topwater(p); break;
    case 'spinner': art = spinner(name, p); break;
    case 'spoon': art = spoon(p); break;
    case 'fly': art = fly(name, p); break;
    default: art = bait(name, id);
  }
  const float = /bobber|float|indicator/i.test(name) && !art.ownLine;
  return (
    <svg viewBox="0 0 300 130" className="w-full h-full" role="img" aria-label={`${name}${col ? `, ${col.name}` : ''}`} data-shape={shape}>
      <Defs col={c} id={id} />
      {float ? <Float name={name} tie={art.tie} /> : !art.ownLine && art.tie[0] > 0 && <Line from={[0, art.tie[1]]} to={art.tie} />}
      <g filter={`url(#${id('shadow')})`}>{art.el}</g>
    </svg>
  );
}
