import { Heart } from 'lucide-react';
import type { Lure } from './data/recommendations';
import { baitInfo, type BaitConditions, type BaitShape } from './data/baitCard';

/** Simple line drawing of a lure, tinted with its first color. */
export function BaitDrawing({ shape, c1, c2 }: { shape: BaitShape; c1: string; c2: string }) {
  const hook = <path d="M118 34 v14 a7 7 0 0 1 -14 0 v-3" fill="none" stroke="#5b6670" strokeWidth="2" strokeLinecap="round" />;
  const eye = (x: number, y: number) => <circle cx={x} cy={y} r="2.2" fill="#111" />;
  const blade = (x: number, y: number, rx = 9, ry = 5) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#d9dde1" stroke="#9aa3ab" />;
  const wire = (d: string) => <path d={d} fill="none" stroke="#8a939b" strokeWidth="1.5" />;
  const s = { stroke: 'rgba(0,0,0,0.25)', strokeWidth: 1 };
  const body = (() => {
    switch (shape) {
      case 'worm': return <><path d="M20 38 C45 26 70 50 95 36 S130 34 142 38" fill="none" stroke={c1} strokeWidth="7" strokeLinecap="round" />{hook}</>;
      case 'grub': return <><circle cx="40" cy="36" r="8" fill={c2} {...s} />{eye(37, 34)}<path d="M46 36 C70 30 82 40 92 36 C110 30 112 52 128 44 C138 40 136 30 128 30" fill="none" stroke={c1} strokeWidth="7" strokeLinecap="round" /></>;
      case 'shad': return <><circle cx="38" cy="36" r="8" fill={c2} {...s} />{eye(35, 34)}<path d="M44 30 Q90 24 118 34 L132 26 L130 46 L118 38 Q90 48 44 42 Z" fill={c1} {...s} /></>;
      case 'tube': return <><circle cx="38" cy="36" r="7" fill={c2} {...s} /><path d="M44 30 H104 Q110 36 104 42 H44 Z" fill={c1} {...s} />{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M104 ${32 + i * 2.5} L${132 + (i % 2) * 6} ${28 + i * 5}`} stroke={c1} strokeWidth="2" />)}</>;
      case 'creature': return <><path d="M30 36 Q60 26 100 34 L130 24 M100 34 L132 44 M70 31 L60 18 M80 40 L74 54" fill="none" stroke={c1} strokeWidth="7" strokeLinecap="round" />{hook}</>;
      case 'jig': return <><circle cx="38" cy="34" r="9" fill={c2} {...s} />{eye(35, 32)}{[0, 1, 2, 3, 4, 5, 6].map(i => <path key={i} d={`M46 ${30 + i * 1.5} Q90 ${22 + i * 4} 132 ${24 + i * 5}`} fill="none" stroke={c1} strokeWidth="2.4" />)}</>;
      case 'crank': return <><path d="M24 40 L10 52 L20 40 Z" fill="#cfd6dc" /><path d="M24 38 Q60 18 110 32 Q128 38 110 46 Q60 58 24 38 Z" fill={c1} {...s} />{eye(36, 36)}<path d="M60 52 v8 M90 48 v8" stroke="#5b6670" strokeWidth="1.5" /></>;
      case 'lipless': return <><path d="M22 36 Q40 14 110 30 Q130 38 110 46 Q60 56 22 36 Z" fill={c1} {...s} />{eye(34, 32)}<path d="M64 50 v8 M100 46 v8" stroke="#5b6670" strokeWidth="1.5" /></>;
      case 'spinnerbait': return <>{wire('M30 44 L70 20 L120 20')}{blade(124, 20, 10, 6)}<circle cx="34" cy="44" r="6" fill={c2} {...s} />{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M40 ${42 + i} Q80 ${40 + i * 4} 116 ${44 + i * 4}`} fill="none" stroke={c1} strokeWidth="2.4" />)}</>;
      case 'chatter': return <>{blade(26, 36, 9, 7)}<circle cx="40" cy="36" r="7" fill={c2} {...s} />{[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M46 ${33 + i * 1.4} Q90 ${28 + i * 4} 130 ${28 + i * 5}`} fill="none" stroke={c1} strokeWidth="2.4" />)}</>;
      case 'buzz': return <>{wire('M30 46 L70 22 L118 22')}<path d="M112 14 L132 22 L112 30 Z" fill="#d9dde1" stroke="#9aa3ab" /><circle cx="34" cy="46" r="6" fill={c2} {...s} />{[0, 1, 2, 3, 4].map(i => <path key={i} d={`M40 ${44 + i} Q80 ${42 + i * 4} 116 ${46 + i * 3}`} fill="none" stroke={c1} strokeWidth="2.4" />)}</>;
      case 'topwater': return <><path d="M20 36 Q24 24 40 26 Q90 24 120 32 Q128 36 120 40 Q90 48 40 46 Q24 48 20 36 Z" fill={c1} {...s} /><ellipse cx="22" cy="36" rx="3" ry="8" fill="rgba(0,0,0,0.25)" />{eye(32, 32)}<path d="M60 46 v8 M100 42 v8" stroke="#5b6670" strokeWidth="1.5" /></>;
      case 'spinner': return <>{wire('M14 36 H60')}{blade(44, 30, 10, 6)}<path d="M60 32 Q74 30 80 36 Q74 42 60 40 Z" fill={c2} {...s} /><path d="M80 36 Q110 28 130 36 Q110 44 80 36" fill={c1} {...s} /></>;
      case 'spoon': return <><path d="M24 36 Q40 20 90 26 Q130 32 132 36 Q130 40 90 46 Q40 52 24 36 Z" fill={c1} {...s} /><path d="M40 33 Q70 28 100 32" stroke="rgba(255,255,255,0.6)" strokeWidth="3" fill="none" /><path d="M132 36 v10 a6 6 0 0 1 -12 0" fill="none" stroke="#5b6670" strokeWidth="2" /></>;
      case 'fly': return <><path d="M60 34 Q80 30 104 34 L104 40 Q80 44 60 40 Z" fill={c1} {...s} /><path d="M104 30 L136 22 M104 36 L140 36 M104 42 L136 50" stroke={c2} strokeWidth="3" strokeLinecap="round" />{hook}</>;
      case 'bait': return <><path d="M26 34 C50 24 80 46 110 34" fill="none" stroke={c1} strokeWidth="9" strokeLinecap="round" /><path d="M120 20 v24 a8 8 0 0 1 -16 0 v-4" fill="none" stroke="#5b6670" strokeWidth="2" strokeLinecap="round" /></>;
    }
  })();
  return <svg viewBox="0 0 150 70" className="w-full h-full" aria-hidden>{body}</svg>;
}

export const CLARITY_CHOICES: [string, string][] = [['clear', 'Clear'], ['stained', 'Stained'], ['murky', 'Muddy'], ['green', 'Green']];
const COND_LABEL = (c: BaitConditions) => [
  c.temp === 'cold' ? 'Cold water' : c.temp === 'cool' ? 'Cool water' : c.temp === 'warm' ? 'Warm water' : null,
  c.pressure === 'falling' ? 'Pressure falling' : c.pressure === 'rising' ? 'Pressure rising' : c.pressure?.startsWith('steady') ? 'Pressure steady' : null,
  c.sky === 'sunny' ? 'Sunny' : c.sky === 'overcast' ? 'Cloudy' : c.sky === 'rainy' ? 'Rain' : c.sky === 'partly' ? 'Partly cloudy' : null,
].filter(Boolean) as string[];

interface Props {
  lures: Lure[];
  cond: BaitConditions;
  onClarity?: (v: string) => void;
  onPick?: (name: string) => void;
  pickLabel?: string;
  saved?: (name: string) => boolean;
  onSave?: (name: string) => void;
  detail?: boolean;
}

/** "Best baits right now": one card per lure, Fishbrain-style but from our own rules. */
export default function BaitCards({ lures, cond, onClarity, onPick, pickLabel = 'Tie this on', saved, onSave, detail }: Props) {
  const chips = COND_LABEL(cond);
  return (
    <div data-testid="bait-cards">
      {onClarity && (
        <div className="mb-2">
          <div className="text-[10px] uppercase tracking-[1.5px] text-[#4A6878] mb-1.5">Water color (tap to change)</div>
          <div className="flex flex-wrap gap-1.5" data-testid="bait-clarity">
            {CLARITY_CHOICES.map(([v, l]) => (
              <button key={v} onClick={() => onClarity(v)}
                className={`text-[12px] px-3 py-1.5 rounded-full border cursor-pointer ${cond.water === v ? 'bg-[#BAE8FF] text-[#060b10] border-[#BAE8FF] font-semibold' : 'bg-transparent text-[#A8C8D8] border-[#1A3346]'}`}>{l}</button>
            ))}
          </div>
        </div>
      )}
      {chips.length > 0 && <div className="text-[11px] text-[#4A6878] mb-2">Picked for: {chips.join(' · ')}</div>}
      <div className="space-y-2.5">
        {lures.map((l, i) => {
          const b = baitInfo(l.name, cond);
          const c1 = b.colors[0]?.hex || '#c9a27a';
          const c2 = b.colors[1]?.hex || b.colors[0]?.hex || '#8a6a4a';
          return (
            <div key={l.name} data-testid="bait-card" className="rounded-2xl bg-[#F4F7F9] text-[#0d1b24] p-3.5 shadow-sm">
              <div className="flex items-center gap-1.5 mb-1">
                {i === 0 && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#12A37A] text-white">Top pick</span>}
                <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full border border-[#cfd8de] text-[#3c4a54]" data-testid="bait-size">{b.size}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full border border-[#cfd8de] text-[#3c4a54]" data-testid="bait-speed">{b.speed === 'Still' ? 'Let it sit' : `${b.speed} speed`}</span>
              </div>
              <div className="h-16 my-1"><BaitDrawing shape={b.shape} c1={c1} c2={c2} /></div>
              <div className="flex items-start justify-between gap-2">
                <div className="text-[15px] font-semibold leading-snug">{l.name}</div>
                {onSave && saved && (
                  <button onClick={() => onSave(l.name)} aria-label="Save" className={`shrink-0 bg-transparent border-none cursor-pointer ${saved(l.name) ? 'text-[#e0565b]' : 'text-[#8a98a2]'}`}>
                    <Heart className="w-4 h-4" fill={saved(l.name) ? 'currentColor' : 'none'} />
                  </button>
                )}
              </div>
              <div className="text-[12px] text-[#12865f] mt-0.5" data-testid="bait-tags">{b.tags.join(' · ')}</div>
              {b.colors.length > 0 && (
                <div className="flex items-center gap-1.5 mt-2" title={b.colorNote}>
                  {b.colors.map(col => (
                    <span key={col.name} className="flex flex-col items-center">
                      <span className="block w-9 h-4 rounded-full border border-black/10" style={{ background: col.hex }} />
                      <span className="text-[9px] text-[#5f6b74] mt-0.5 max-w-[56px] truncate">{col.name}</span>
                    </span>
                  ))}
                </div>
              )}
              <div className="text-[12px] text-[#3c4a54] leading-relaxed mt-2">{l.reason}</div>
              {detail && l.talkingPoint && <div className="text-[12px] text-[#3c4a54] leading-relaxed mt-1.5 border-l-2 border-[#cfd8de] pl-2">Why: {l.talkingPoint}</div>}
              {detail && l.technique && <div className="text-[12px] text-[#3c4a54] leading-relaxed mt-1.5 border-l-2 border-[#cfd8de] pl-2">How: {l.technique}</div>}
              {onPick && (
                <button onClick={() => onPick(l.name)} className="mt-2.5 text-[12px] font-semibold px-3 py-1.5 rounded-full bg-[#0d1b24] text-white border-none cursor-pointer">{pickLabel}</button>
              )}
            </div>
          );
        })}
      </div>
      <div className="text-[10px] text-[#4A6878] mt-2">Picked from today's conditions by FishINtuition's rules, not from catch reports.</div>
    </div>
  );
}
