// Learn → 🪢 Rigs: how to tie each rig, step by step, with a picture of the
// finished rig (rod tip down), how to cast it and how to fish it.
// These are the same 13 rigs the Play game uses.

import { useEffect, useRef, useState } from 'react';
import { LEVELS, PIECES, PLAY, RIG_STEPS } from './data/rigGame';

const REEL_WORD = { spinning: 'Spinning reel', baitcaster: 'Baitcaster', fly: 'Fly rod' } as const;
const CAST_TIP = {
  spinning: 'Open the bail and hold the line with your finger. Swing the rod back to about 1 o\'clock, flick it forward, and let go of the line at about 10 o\'clock. Close the bail by turning the handle.',
  baitcaster: 'Press the spool button and keep your thumb on the spool. Swing back and forward, ease your thumb off as the rod comes forward, and press it back down the moment the lure lands, or the spool keeps spinning into a backlash.',
  fly: 'Roll cast: lift the rod slowly until the line hangs in a loop beside you, then flick the rod forward and down. The loop rolls out across the water.',
} as const;
const HEFT_TIP = { light: 'Light rig: it doesn\'t fly far, so give it a smooth, full swing.', medium: 'Medium weight: a normal, smooth cast.', heavy: 'Heavy rig: it flies far, so an easy swing is enough.' } as const;

/** Picture of the finished rig, rod tip down. */
export function RigPicture({ ids }: { ids: string[] }) {
  return (
    <div className="bg-[#060b10] border border-[#1A3346] rounded-xl p-3">
      <div className="text-[11px] text-[#7A98A8] mb-1">🎣 Rod tip</div>
      <div className="border-l-2 border-dashed border-[#4A6878] ml-2 pl-3 space-y-1.5">
        {ids.map((id, i) => (
          <div key={`${id}-${i}`} className="flex items-center gap-2 text-[13px] text-[#E8F4FA]">
            <span className="text-base w-6 text-center">{PIECES[id].icon}</span>{PIECES[id].label}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RigGuide({ openId }: { openId?: string | null }) {
  const [open, setOpen] = useState<string | null>(openId ?? null);
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => {
    if (!openId) return;
    setOpen(openId);
    setTimeout(() => refs.current[openId]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  }, [openId]);

  return (
    <div data-testid="rig-guide">
      <div className="text-[13px] text-[#A8C8D8] leading-relaxed mb-3">
        How to tie the most useful rigs, step by step. Each one shows the finished rig from the rod tip down, then how to cast it and how to fish it. Practice them in 🎮 Play.
      </div>
      {LEVELS.map(l => {
        const p = PLAY[l.id];
        const isOpen = open === l.id;
        return (
          <div key={l.id} ref={el => { refs.current[l.id] = el; }} className="bg-[#0c1822] border border-[#1A3346] rounded-2xl mb-2 overflow-hidden" data-rig={l.id}>
            <button onClick={() => setOpen(isOpen ? null : l.id)} aria-expanded={isOpen} className="w-full text-left px-4 py-3 flex items-center justify-between gap-2">
              <span>
                <span className="block text-[14px] font-semibold text-[#E8F4FA]">{l.title}</span>
                <span className="block text-[11px] text-[#7CCBE8]">{l.fish} · {REEL_WORD[p.reel]}</span>
              </span>
              <span className="text-[#7CCBE8] text-lg">{isOpen ? '−' : '+'}</span>
            </button>
            {isOpen && (
              <div className="px-4 pb-4 space-y-3">
                <div className="text-[13px] text-[#A8C8D8] leading-relaxed">{l.situation}</div>
                <RigPicture ids={l.answer} />
                {l.optional?.length ? <div className="text-[12px] text-[#7A98A8]">Optional: {l.optional.map(id => PIECES[id].label).join(', ')}.</div> : null}
                <div>
                  <div className="text-[11px] uppercase tracking-[2px] text-[#7A98A8] font-semibold mb-1">Tie it</div>
                  <ol className="m-0 pl-5 space-y-1 text-[13px] text-[#C8E4F0] leading-relaxed">
                    {(RIG_STEPS[l.id] ?? []).map(s => <li key={s}>{s}</li>)}
                  </ol>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-[2px] text-[#7A98A8] font-semibold mb-1">Don't use</div>
                  <ul className="m-0 pl-5 space-y-1 text-[13px] text-[#C8E4F0] leading-relaxed">
                    {Object.entries(l.decoys).map(([id, why]) => <li key={id}><span className="font-semibold">{PIECES[id].label}:</span> {why}</li>)}
                  </ul>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-[2px] text-[#7A98A8] font-semibold mb-1">Cast it ({REEL_WORD[p.reel].toLowerCase()})</div>
                  <div className="text-[13px] text-[#C8E4F0] leading-relaxed">{CAST_TIP[p.reel]} {HEFT_TIP[p.heft]}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-[2px] text-[#7A98A8] font-semibold mb-1">Fish it</div>
                  <div className="text-[13px] text-[#C8E4F0] leading-relaxed">{p.how}</div>
                  <div className="text-[13px] text-[#A8C8D8] leading-relaxed mt-1">{l.lesson}</div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
