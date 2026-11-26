// "Why this plan?": shows a beginner how today's conditions led to the
// recommendation (condition → what it does to fish → what to do).

import { useState } from 'react';
import { ChevronDown, Lightbulb } from 'lucide-react';
import type { WhyRow, Outlook } from './data/explain';

const OUTLOOK_STYLE: Record<Outlook, string> = {
  Good: 'bg-[rgba(34,165,89,0.18)] text-[#5BD38C] border-[rgba(34,165,89,0.4)]',
  Fair: 'bg-[rgba(224,162,27,0.15)] text-[#F0C05A] border-[rgba(224,162,27,0.4)]',
  Tough: 'bg-[rgba(217,83,79,0.15)] text-[#F08A86] border-[rgba(217,83,79,0.4)]',
};

export function OutlookBadge({ rating }: { rating: Outlook }) {
  return <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${OUTLOOK_STYLE[rating]}`}>Today: {rating}</span>;
}

interface Props {
  rows: WhyRow[];
  outlook: { rating: Outlook; reasons: string[] } | null;
  defaultOpen?: boolean;
}

export default function WhyPlan({ rows, outlook, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  if (!rows.length) return null;
  return (
    <div className="bg-[#0c1822] border border-[rgba(186,232,255,0.2)] rounded-2xl p-4" data-testid="why-plan">
      <button onClick={() => setOpen(v => !v)} aria-expanded={open} className="w-full flex items-center justify-between gap-2 bg-transparent border-none cursor-pointer text-left p-0">
        <span className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-[#E6B45A]" />
          <span className="font-display text-base tracking-wide text-[#C8E4F0]">Why this plan?</span>
        </span>
        <span className="flex items-center gap-2">
          {outlook && <OutlookBadge rating={outlook.rating} />}
          <ChevronDown className={`w-4 h-4 text-[#7CCBE8] transition-transform ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      {!open && <div className="text-[12px] text-[#7A98A8] mt-1.5">Tap to see how today's weather led to this plan.</div>}
      {open && (
        <div className="mt-3 space-y-2.5">
          {rows.map((r, i) => (
            <div key={i} className={`rounded-xl p-3 ${r.condition.startsWith('So:') ? 'bg-[rgba(230,180,90,0.08)] border border-[rgba(230,180,90,0.25)]' : 'bg-[#060b10] border border-[#1A3346]'}`}>
              <div className="text-[12px] font-semibold text-[#BAE8FF] mb-0.5">{r.condition}</div>
              <div className="text-[13px] text-[#C8E4F0] leading-relaxed">{r.effect}</div>
              <div className="text-[13px] text-[#E6B45A] leading-relaxed mt-0.5">→ {r.so}</div>
            </div>
          ))}
          {outlook && (
            <div className="text-[12px] text-[#A8C8D8] leading-relaxed">
              <span className="font-semibold">Why "{outlook.rating}" today:</span> {outlook.reasons.length ? outlook.reasons.join(' · ') : 'nothing stands out either way'}.
              <span className="block text-[11px] text-[#4A6878] mt-1">A rule of thumb from the weather, not a promise. Fish don't read forecasts.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
