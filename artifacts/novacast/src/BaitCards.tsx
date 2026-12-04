import { useState, type CSSProperties } from 'react';
import { Heart } from 'lucide-react';
import BaitArt from './BaitArt';
import type { Lure } from './data/recommendations';
import { baitInfo, type BaitConditions, type LureColor } from './data/baitCard';

/** A textured pill for one lure color: back-to-belly fade, flake, bars or metal. */
export function swatchStyle(c: LureColor): CSSProperties {
  if (c.metal) return { background: c.metal === 'gold' ? 'linear-gradient(135deg,#7a5a12,#f7dc7a 35%,#c99a2e 60%,#fff3c4 80%,#8a6514)' : 'linear-gradient(135deg,#6d7780,#f4f7fa 35%,#aeb7bf 60%,#ffffff 80%,#7c868f)' };
  const layers: string[] = [];
  if (c.flake) layers.push(`radial-gradient(${c.flake} 0.9px, transparent 1.3px) 0 0 / 6px 5px`, `radial-gradient(${c.flake} 0.7px, transparent 1.1px) 3px 2.5px / 6px 5px`);
  if (c.bars) layers.push(`repeating-linear-gradient(100deg, ${c.bars} 0 3px, transparent 3px 10px)`);
  layers.push('linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 45%)');
  layers.push(`linear-gradient(180deg, ${c.a} 0%, ${c.a} 50%, ${c.b ?? c.a} 100%)`);
  return { background: layers.join(', ') };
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
  const [pickedColor, setPickedColor] = useState<Record<string, number>>({});
  return (
    <div data-testid="bait-cards">
      {onClarity && (
        <div className="mb-2">
          <div className="text-[10px] uppercase tracking-[1.5px] text-[#4A6878] mb-1.5">Water color (tap to change)</div>
          {!cond.water && <div className="text-[11px] text-[#A8C8D8] mb-1.5" data-testid="bait-clarity-unset">Not set yet: colors below are for slightly stained water. Tap yours.</div>}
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
          const ci = Math.min(pickedColor[l.name] ?? 0, Math.max(0, b.colors.length - 1));
          const col = b.colors[ci];
          return (
            <div key={l.name} data-testid="bait-card" className="rounded-2xl bg-[#F4F7F9] text-[#0d1b24] p-3.5 shadow-sm">
              <div className="flex items-center gap-1.5 mb-1">
                {i === 0 && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#12A37A] text-white">Top pick</span>}
                <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full border border-[#cfd8de] text-[#3c4a54]" data-testid="bait-size">{b.size}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full border border-[#cfd8de] text-[#3c4a54]" data-testid="bait-speed">{b.speed === 'Still' ? 'Let it sit' : `${b.speed} speed`}</span>
              </div>
              <div className="h-28 my-1 -mx-1" data-testid="bait-art"><BaitArt shape={b.shape} name={l.name} col={col} /></div>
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
                <div className="mt-2.5" data-testid="bait-colors">
                  <div className="flex items-center gap-2">
                    {b.colors.map((cc, k) => (
                      <button key={cc.name} onClick={() => setPickedColor(m => ({ ...m, [l.name]: k }))} aria-label={cc.name} aria-pressed={k === ci} data-testid="bait-swatch"
                        className={`block w-11 h-6 rounded-full cursor-pointer p-0 shadow-[inset_0_-2px_3px_rgba(0,0,0,0.18)] ${k === ci ? 'ring-2 ring-offset-2 ring-[#0d1b24] border-transparent' : 'border border-black/15'}`}
                        style={swatchStyle(cc)} />
                    ))}
                  </div>
                  <div className="text-[11px] text-[#5f6b74] mt-1.5" data-testid="bait-color-name"><span className="font-semibold text-[#0d1b24]">{col?.name}</span>{ci === 0 ? (cond.water ? ` · best for ${cond.water === 'murky' ? 'muddy' : cond.water} water` : ' · tap a color to see it') : ''}</div>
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
