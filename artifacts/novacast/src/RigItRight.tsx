// Learn & Fun → "Rig It Right": build a rig from the rod tip down, then check it.
// Tap a piece to add it to the bottom of the line; tap a piece on the line to take it off.

import { useState } from 'react';
import { LEVELS, PIECES, checkRig, trayFor, type RigCheck } from './data/rigGame';

const KEY = 'novacast_rig_game';
function readDone(): string[] { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } }
function saveDone(ids: string[]) { try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* ignore */ } }

export default function RigItRight() {
  const [idx, setIdx] = useState(() => { const d = readDone(); const i = LEVELS.findIndex(l => !d.includes(l.id)); return i < 0 ? 0 : i; });
  const [built, setBuilt] = useState<string[]>([]);
  const [result, setResult] = useState<RigCheck | null>(null);
  const [done, setDone] = useState<string[]>(readDone);
  const level = LEVELS[idx];
  const tray = trayFor(level);

  const go = (i: number) => { setIdx(i); setBuilt([]); setResult(null); };
  const check = () => {
    const r = checkRig(level, built);
    setResult(r);
    if (r.correct && !done.includes(level.id)) { const d = [...done, level.id]; setDone(d); saveDone(d); }
  };

  return (
    <div data-testid="rig-game">
      <div className="text-[13px] text-[#A8C8D8] leading-relaxed mb-3">
        Build the rig from the rod tip down. Tap a piece to add it to the line; tap it on the line to take it off. Then check it.
      </div>

      {done.length === LEVELS.length && (
        <div className="bg-[rgba(34,165,89,0.1)] border border-[rgba(34,165,89,0.45)] rounded-2xl p-4 mb-3" data-testid="rig-finished">
          <div className="text-[#5BD38C] font-semibold text-sm">🏆 All {LEVELS.length} rigs done!</div>
          <div className="text-[13px] text-[#C8E4F0] leading-relaxed mt-1">You can rig for bass, crappie, bluegill, catfish, smallmouth and trout, on a spinning reel or a fly rod. Tap any level to practice it again.</div>
          <button onClick={() => { setDone([]); saveDone([]); go(0); }} className="mt-3 text-[12px] text-[#7CCBE8] underline underline-offset-2">Play again from level 1</button>
        </div>
      )}

      <div className="flex gap-1.5 flex-wrap mb-3" aria-label="Levels">
        {LEVELS.map((l, i) => (
          <button key={l.id} onClick={() => go(i)} aria-label={`Level ${i + 1}`}
            className={`w-8 h-8 rounded-full text-[12px] font-semibold border ${i === idx ? 'border-[#00e5c7] text-[#00e5c7] bg-[rgba(0,229,199,0.1)]' : done.includes(l.id) ? 'border-[#22A559] text-[#5BD38C] bg-[rgba(34,165,89,0.12)]' : 'border-[#1e3a5f] text-[#7a8ea6] bg-[#152a4f]'}`}>
            {done.includes(l.id) ? '✓' : i + 1}
          </button>
        ))}
      </div>

      <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4 mb-3">
        <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold">Level {idx + 1} of {LEVELS.length} · {level.fish}</div>
        <div className="font-display text-xl tracking-wide text-[#C8E4F0] leading-tight mt-1">{level.title}</div>
        <div className="text-[13px] text-[#A8C8D8] leading-relaxed mt-1">{level.situation}</div>
      </div>

      {/* The line */}
      <div className="bg-[#060b10] border border-[#1A3346] rounded-2xl p-4 mb-3">
        <div className="text-[11px] text-[#7A98A8] mb-2">🎣 Rod tip</div>
        <div className="border-l-2 border-dashed border-[#4A6878] ml-2 pl-4 space-y-2 min-h-[48px]" aria-label="Your rig">
          {built.length === 0 && <div className="text-[12px] text-[#4A6878] py-2">Your line is empty. Tap pieces below.</div>}
          {built.map((id, i) => (
            <button key={`${id}-${i}`} onClick={() => { setBuilt(b => b.filter((_, j) => j !== i)); setResult(null); }}
              className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-xl bg-[#0c1822] border border-[rgba(186,232,255,0.25)] text-[13px] text-[#E8F4FA]">
              <span className="text-base">{PIECES[id].icon}</span> {PIECES[id].label} <span className="ml-auto text-[11px] text-[#4A6878]">✕</span>
            </button>
          ))}
        </div>
      </div>

      <div className="text-[11px] uppercase tracking-[2px] text-[#7A98A8] font-semibold mb-2">Pieces</div>
      <div className="flex flex-wrap gap-2 mb-3" aria-label="Pieces">
        {tray.map(id => (
          <button key={id} onClick={() => { setBuilt(b => [...b, id]); setResult(null); }} disabled={built.includes(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] ${built.includes(id) ? 'border-[#1A3346] text-[#4A6878] opacity-50' : 'border-[#1e3a5f] bg-[#152a4f] text-[#C8E4F0]'}`}>
            <span>{PIECES[id].icon}</span> {PIECES[id].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <button onClick={check} disabled={!built.length} className="py-3 rounded-xl bg-[#00e5c7] text-[#06201c] text-sm font-semibold disabled:opacity-40">Check my rig</button>
        <button onClick={() => { setBuilt([]); setResult(null); }} className="py-3 rounded-xl border border-[#1A3346] text-[#A8C8D8] text-sm font-semibold">Start over</button>
      </div>

      {result && (
        <div className={`rounded-2xl p-4 mb-3 border ${result.correct ? 'bg-[rgba(34,165,89,0.1)] border-[rgba(34,165,89,0.45)]' : 'bg-[rgba(224,162,27,0.08)] border-[rgba(224,162,27,0.4)]'}`} data-testid="rig-result">
          <div className={`font-semibold text-sm mb-1 ${result.correct ? 'text-[#5BD38C]' : 'text-[#F0C05A]'}`}>{result.correct ? '✓ Rigged right!' : 'Not quite. Try again:'}</div>
          {result.notes.map(n => <div key={n} className="text-[13px] text-[#C8E4F0] leading-relaxed">{n}</div>)}
          {result.correct && <div className="text-[13px] text-[#A8C8D8] leading-relaxed mt-1">{level.lesson}</div>}
          {result.correct && idx < LEVELS.length - 1 && (
            <button onClick={() => go(idx + 1)} className="w-full mt-3 py-3 rounded-xl bg-[#1E7FD8] text-white text-sm font-semibold">Next rig →</button>
          )}
          {result.correct && idx < LEVELS.length - 1 ? null : result.correct && done.length < LEVELS.length && (
            <button onClick={() => go(LEVELS.findIndex(l => !done.includes(l.id)))} className="w-full mt-3 py-3 rounded-xl bg-[#1E7FD8] text-white text-sm font-semibold">Go to a level you haven't done →</button>
          )}
        </div>
      )}
    </div>
  );
}
