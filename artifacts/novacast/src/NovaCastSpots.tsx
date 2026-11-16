// My Spots: waters the angler saved from Recon (feature list #1).
// Private and optional: stored on this device only, never required.

import { useState } from 'react';
import { Navigation, Fish, Trash2, Star } from 'lucide-react';
import type { SavedSpot } from './lib/localData';

const fmtAcres = (a: number | null) =>
  typeof a === 'number' && a > 0 ? ` · approx. ${a < 10 ? a.toFixed(1) : Math.round(a)} acres` : '';

export function MySpots({ spots, distanceOf, directionsHref, onDirections, onFishHere, onRemove, onNote, onShow }: {
  spots: SavedSpot[];
  /** Miles from the angler, or null when Recon doesn't know where they are. */
  distanceOf: (s: SavedSpot) => number | null;
  directionsHref: (s: SavedSpot) => string;
  onDirections?: (s: SavedSpot) => void;
  onFishHere: (s: SavedSpot) => void;
  onRemove: (id: string) => void;
  onNote: (id: string, note: string) => void;
  /** Show it on the map (only when the map is open). */
  onShow?: (s: SavedSpot) => void;
}) {
  const [open, setOpen] = useState(true);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  if (spots.length === 0) return null;

  const sorted = [...spots].sort((a, b) => {
    const da = distanceOf(a), db = distanceOf(b);
    if (da !== null && db !== null) return da - db;
    return b.savedAt.localeCompare(a.savedAt);
  });

  return (
    <div className="mb-4">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between px-1 mb-2 text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold">
        <span className="flex items-center gap-1.5"><Star className="w-3 h-3 text-[#E6B45A]" fill="#E6B45A" /> My Spots ({spots.length})</span>
        <span className="normal-case tracking-normal text-[#7CCBE8]">{open ? 'Hide' : 'Show'}</span>
      </button>
      {open && sorted.map(s => {
        const d = distanceOf(s);
        return (
          <div key={s.id} className="bg-[#0c1822] border border-[rgba(230,180,90,0.25)] rounded-xl p-3 mb-2">
            <div className="flex items-start justify-between gap-2">
              <button onClick={() => onShow?.(s)} className={`text-left ${onShow ? 'cursor-pointer' : 'cursor-default'}`}>
                <div className="text-sm text-[#C8E4F0] font-medium">{s.name}</div>
                <div className="text-[11px] text-[#4A6878]">{s.kind}{fmtAcres(s.areaAcres)} · {s.source}</div>
                {s.streets.length > 0 && <div className="text-[11px] text-[#A8C8D8]">Streets around it: {s.streets.join(', ')}</div>}
              </button>
              {d !== null && <div className="text-xs text-[#7CCBE8] shrink-0">{d.toFixed(1)} mi</div>}
            </div>

            {editId === s.id ? (
              <div className="flex gap-2 mt-2">
                <input
                  autoFocus
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { onNote(s.id, draft.trim()); setEditId(null); } }}
                  placeholder="e.g. park by the gate, bass off the dam"
                  className="flex-1 bg-[#060b10] border border-[#1A3346] rounded-lg text-[#C8E4F0] text-xs px-2.5 py-2 outline-none focus:border-[rgba(186,232,255,0.4)] placeholder-[#4A6878]"
                />
                <button onClick={() => { onNote(s.id, draft.trim()); setEditId(null); }} className="px-3 text-xs text-[#BAE8FF] border border-[#1A3346] rounded-lg">Save</button>
              </div>
            ) : s.note ? (
              <button onClick={() => { setEditId(s.id); setDraft(s.note); }} className="block text-left text-xs text-[#A8C8D8] mt-1.5 border-l-2 border-[#1A3346] pl-2">{s.note}</button>
            ) : null}

            <div className="flex items-center gap-2 mt-2.5">
              <a href={directionsHref(s)} target="_blank" rel="noreferrer" onClick={() => onDirections?.(s)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#1A3346] text-[#7CCBE8] text-xs font-semibold no-underline">
                <Navigation className="w-3.5 h-3.5" /> Directions
              </a>
              <button onClick={() => onFishHere(s)} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.3)] text-[#BAE8FF] text-xs font-semibold">
                <Fish className="w-3.5 h-3.5" /> Fish Here
              </button>
              {editId !== s.id && !s.note && (
                <button onClick={() => { setEditId(s.id); setDraft(''); }} className="text-xs text-[#4A6878] hover:text-[#7CCBE8]">+ Note</button>
              )}
              <button
                onClick={() => { if (confirmId === s.id) { onRemove(s.id); setConfirmId(null); } else setConfirmId(s.id); }}
                aria-label="Remove spot"
                className={`ml-auto flex items-center gap-1 text-xs ${confirmId === s.id ? 'text-[#FC8181]' : 'text-[#4A6878] hover:text-[#FC8181]'}`}
              >
                <Trash2 className="w-3.5 h-3.5" />{confirmId === s.id && ' Tap again to remove'}
              </button>
            </div>
          </div>
        );
      })}
      {open && <div className="text-[10px] text-[#4A6878] px-1">Saved on this phone only.</div>}
    </div>
  );
}
