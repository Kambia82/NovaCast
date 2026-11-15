// My Gear — manual tackle entry for the Tacklebox (blueprint §12).
// Optional and device-local; matched against recommendations via
// matchOwnedGear() in data/recommendations.ts.

import { useState } from 'react';
import { Plus, Pencil, Trash2, Star, X } from 'lucide-react';
import type { GearItem } from './lib/localData';
import { newId, SPECIES_OPTIONS, CLARITY_OPTIONS, GEAR_CATEGORIES } from './lib/localData';

interface Props {
  gear: GearItem[];
  onSave: (item: GearItem) => void;
  onDelete: (id: string) => void;
}

const emptyGear = (): GearItem => ({
  id: '', name: '', category: GEAR_CATEGORIES[0], size: '', color: '', brand: '',
  rod: '', reel: '', lineType: '', lineLb: '', species: [], clarity: [], notes: '', favorite: false,
});

const inputCls = 'w-full bg-[#060b10] border border-[#1A3346] rounded-lg text-[#C8E4F0] text-sm px-3 py-2 outline-none focus:border-[rgba(186,232,255,0.4)] placeholder-[#4A6878]';
const labelCls = 'text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-1 block';

function Chips({ options, value, onChange }: { options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(o => {
        const on = value.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(on ? value.filter(v => v !== o.value) : [...value, o.value])}
            className={`text-[11px] px-2.5 py-1 rounded-full border transition-all ${on ? 'bg-[rgba(186,232,255,0.12)] border-[rgba(186,232,255,0.35)] text-[#BAE8FF]' : 'bg-[#060b10] border-[#1A3346] text-[#4A6878]'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function GearForm({ initial, onSave, onCancel }: { initial: GearItem; onSave: (g: GearItem) => void; onCancel: () => void }) {
  const [g, setG] = useState<GearItem>(initial);
  const set = <K extends keyof GearItem>(k: K, v: GearItem[K]) => setG(prev => ({ ...prev, [k]: v }));
  const isRodReel = g.category === 'Rod / Reel';
  const isLine = g.category === 'Line';

  return (
    <div className="bg-[#0c1822] border border-[rgba(186,232,255,0.25)] rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-display text-base tracking-wide text-[#BAE8FF]">{initial.id ? 'Edit Gear' : 'Add Gear'}</div>
        <button onClick={onCancel} className="text-[#4A6878] hover:text-[#BAE8FF]" aria-label="Cancel"><X className="w-4 h-4" /></button>
      </div>

      <div>
        <label className={labelCls}>Name *</label>
        <input className={inputCls} value={g.name} onChange={e => set('name', e.target.value)} placeholder='e.g. 5" Senko, Strike King KVD 1.5' />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Type</label>
          <select className={inputCls} value={g.category} onChange={e => set('category', e.target.value)}>
            {GEAR_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>Brand</label>
          <input className={inputCls} value={g.brand} onChange={e => set('brand', e.target.value)} />
        </div>
      </div>

      {!isRodReel && !isLine && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Size / Weight</label>
            <input className={inputCls} value={g.size} onChange={e => set('size', e.target.value)} placeholder="3/8 oz, 5 in" />
          </div>
          <div>
            <label className={labelCls}>Color</label>
            <input className={inputCls} value={g.color} onChange={e => set('color', e.target.value)} placeholder="Green pumpkin" />
          </div>
        </div>
      )}

      {(isRodReel || !isLine) && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>{isRodReel ? 'Rod' : 'Rod (optional)'}</label>
            <input className={inputCls} value={g.rod} onChange={e => set('rod', e.target.value)} placeholder="7' MH casting" />
          </div>
          <div>
            <label className={labelCls}>{isRodReel ? 'Reel' : 'Reel (optional)'}</label>
            <input className={inputCls} value={g.reel} onChange={e => set('reel', e.target.value)} placeholder="Baitcaster" />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Line Type</label>
          <select className={inputCls} value={g.lineType} onChange={e => set('lineType', e.target.value)}>
            <option value="">—</option>
            <option>Monofilament</option>
            <option>Fluorocarbon</option>
            <option>Braid</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Line Strength (lb)</label>
          <input className={inputCls} inputMode="numeric" value={g.lineLb} onChange={e => set('lineLb', e.target.value)} placeholder="10" />
        </div>
      </div>

      {!isRodReel && !isLine && (
        <>
          <div>
            <label className={labelCls}>Good For (leave empty = any)</label>
            <Chips options={SPECIES_OPTIONS} value={g.species} onChange={v => set('species', v)} />
          </div>
          <div>
            <label className={labelCls}>Best Water Clarity (leave empty = any)</label>
            <Chips options={CLARITY_OPTIONS} value={g.clarity} onChange={v => set('clarity', v)} />
          </div>
        </>
      )}

      <div>
        <label className={labelCls}>Notes</label>
        <textarea className={`${inputCls} min-h-[60px]`} value={g.notes} onChange={e => set('notes', e.target.value)} />
      </div>

      <label className="flex items-center gap-2 text-xs text-[#A8C8D8]">
        <input type="checkbox" checked={g.favorite} onChange={e => set('favorite', e.target.checked)} /> Favorite (shown first in recommendations)
      </label>

      <div className="flex gap-2">
        <button
          disabled={!g.name.trim()}
          onClick={() => onSave({ ...g, name: g.name.trim(), id: g.id || newId() })}
          className="flex-1 py-2.5 bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.3)] rounded-xl text-[#BAE8FF] text-sm font-semibold disabled:opacity-40"
        >
          Save
        </button>
        <button onClick={onCancel} className="px-4 py-2.5 bg-transparent border border-[#1A3346] rounded-xl text-[#4A6878] text-sm">Cancel</button>
      </div>
    </div>
  );
}

export default function NovaCastGear({ gear, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState<GearItem | null>(null);

  const describe = (g: GearItem) =>
    [g.category, g.size, g.color, g.brand, g.lineType && `${g.lineLb ? g.lineLb + ' lb ' : ''}${g.lineType}`, g.rod, g.reel]
      .filter(Boolean).join(' · ');

  return (
    <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold">My Gear{gear.length ? ` (${gear.length})` : ''}</div>
        {!editing && (
          <button onClick={() => setEditing(emptyGear())} className="flex items-center gap-1 text-xs text-[#7CCBE8] hover:text-[#BAE8FF]">
            <Plus className="w-3.5 h-3.5" /> Add gear
          </button>
        )}
      </div>

      {editing && (
        <div className="mb-3">
          <GearForm
            initial={editing}
            onSave={g => { onSave(g); setEditing(null); }}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {gear.length === 0 && !editing && (
        <div className="text-xs text-[#4A6878] leading-relaxed">
          Optional. Add the lures, rods, and line you actually own and FishINtuition will point out when something in your box fits today's plan.
        </div>
      )}

      <div className="space-y-2">
        {[...gear].sort((a, b) => Number(b.favorite) - Number(a.favorite)).map(g => (
          <div key={g.id} className="bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2.5 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm text-[#C8E4F0] flex items-center gap-1.5">
                {g.favorite && <Star className="w-3 h-3 text-[#E6B45A]" fill="currentColor" />}
                {g.name}
              </div>
              <div className="text-[11px] text-[#4A6878] leading-relaxed">{describe(g)}</div>
              {g.notes && <div className="text-[11px] text-[#A8C8D8] mt-0.5">{g.notes}</div>}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => onSave({ ...g, favorite: !g.favorite })} aria-label="Toggle favorite" className={g.favorite ? 'text-[#E6B45A]' : 'text-[#4A6878] hover:text-[#E6B45A]'}>
                <Star className="w-4 h-4" fill={g.favorite ? 'currentColor' : 'none'} />
              </button>
              <button onClick={() => setEditing(g)} aria-label={`Edit ${g.name}`} className="text-[#4A6878] hover:text-[#7CCBE8]"><Pencil className="w-4 h-4" /></button>
              <button onClick={() => onDelete(g.id)} aria-label={`Delete ${g.name}`} className="text-[#FC8181] hover:text-[#FC8181]/70"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
