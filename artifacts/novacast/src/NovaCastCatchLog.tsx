// Optional Catch Log (blueprint §13, §15).
// Pre-fills only what NovaCast actually knows right now; never seeded, never nagging.

import { useState } from 'react';
import { Trash2, X, Fish } from 'lucide-react';
import type { CatchEntry, CatchConditions, GearItem } from './lib/localData';
import { newId, SPECIES_OPTIONS } from './lib/localData';

export interface CatchDefaults {
  waterName: string;
  species: string;
  conditions: CatchConditions;
  weatherSummary: string;
  lat: number | null;
  lon: number | null;
  suggestedLures: string[];
}

const COND_LABELS: Record<string, Record<string, string>> = {
  time: { night: 'Night', dawn: 'Dawn', morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', evening: 'Evening' },
  sky: { sunny: 'Sunny', partly: 'Partly cloudy', overcast: 'Overcast', rainy: 'Rainy' },
  water: { clear: 'Clear water', stained: 'Stained water', murky: 'Murky water', green: 'Green water' },
  temp: { cold: 'Cold', cool: 'Cool', warm: 'Warm' },
  wind: { calm: 'Calm', light: 'Light breeze', strong: 'Windy' },
  pressure: { falling: 'Pressure falling', rising: 'Pressure rising', steady_low: 'Pressure steady (low)', steady_high: 'Pressure steady (high)' },
};

export function describeConditions(c: CatchConditions): string {
  return (Object.keys(COND_LABELS) as (keyof CatchConditions)[])
    .map(k => { const v = c[k]; return v ? COND_LABELS[k][v] || v : null; })
    .filter(Boolean)
    .join(' · ');
}

const speciesLabel = (s: string) => SPECIES_OPTIONS.find(o => o.value === s)?.label || s;

const inputCls = 'w-full bg-[#060b10] border border-[#1A3346] rounded-lg text-[#C8E4F0] text-sm px-3 py-2 outline-none focus:border-[rgba(186,232,255,0.4)] placeholder-[#4A6878]';
const labelCls = 'text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-1 block';

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CatchLogForm({ defaults, gear, onSave, onCancel }: {
  defaults: CatchDefaults;
  gear: GearItem[];
  onSave: (c: CatchEntry) => void;
  onCancel: () => void;
}) {
  const rodReels = gear.filter(g => g.category === 'Rod / Reel');
  const lines = gear.filter(g => g.category === 'Line' || g.lineType);
  const lureOptions = Array.from(new Set([
    ...gear.filter(g => g.category !== 'Rod / Reel' && g.category !== 'Line').map(g => g.name),
    ...defaults.suggestedLures,
  ]));

  const [c, setC] = useState<CatchEntry>(() => ({
    id: '', createdAt: new Date().toISOString(),
    waterName: defaults.waterName, species: defaults.species && defaults.species !== 'anything' ? defaults.species : '',
    lure: '', color: '',
    rod: rodReels[0]?.rod || '', reel: rodReels[0]?.reel || '',
    line: lines[0] ? `${lines[0].lineLb ? lines[0].lineLb + ' lb ' : ''}${lines[0].lineType}`.trim() : '',
    lengthIn: '', weightLb: '',
    conditions: defaults.conditions, weatherSummary: defaults.weatherSummary,
    lat: defaults.lat, lon: defaults.lon, notes: '',
  }));
  const set = <K extends keyof CatchEntry>(k: K, v: CatchEntry[K]) => setC(prev => ({ ...prev, [k]: v }));
  const condText = describeConditions(c.conditions);

  return (
    <div className="bg-[#0c1822] border border-[rgba(186,232,255,0.25)] rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-display text-base tracking-wide text-[#BAE8FF]">Log a Catch</div>
        <button onClick={onCancel} className="text-[#4A6878] hover:text-[#BAE8FF]" aria-label="Cancel"><X className="w-4 h-4" /></button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Species</label>
          <select className={inputCls} value={c.species} onChange={e => set('species', e.target.value)}>
            <option value="">—</option>
            {SPECIES_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            <option value="other">Other</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>When</label>
          <input
            type="datetime-local"
            className={inputCls}
            value={toLocalInput(c.createdAt)}
            onChange={e => { const d = new Date(e.target.value); if (!isNaN(d.getTime())) set('createdAt', d.toISOString()); }}
          />
        </div>
      </div>

      <div>
        <label className={labelCls}>Water</label>
        <input className={inputCls} value={c.waterName} onChange={e => set('waterName', e.target.value)} placeholder="Lake or spot name" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Lure / Bait</label>
          <input className={inputCls} list="nc-catch-lures" value={c.lure} onChange={e => set('lure', e.target.value)} placeholder="What it hit" />
          <datalist id="nc-catch-lures">{lureOptions.map(l => <option key={l} value={l} />)}</datalist>
        </div>
        <div>
          <label className={labelCls}>Color</label>
          <input className={inputCls} value={c.color} onChange={e => set('color', e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className={labelCls}>Rod</label>
          <input className={inputCls} value={c.rod} onChange={e => set('rod', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Reel</label>
          <input className={inputCls} value={c.reel} onChange={e => set('reel', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Line</label>
          <input className={inputCls} value={c.line} onChange={e => set('line', e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelCls}>Length (in)</label>
          <input className={inputCls} inputMode="decimal" value={c.lengthIn} onChange={e => set('lengthIn', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Weight (lb)</label>
          <input className={inputCls} inputMode="decimal" value={c.weightLb} onChange={e => set('weightLb', e.target.value)} />
        </div>
      </div>

      <div>
        <label className={labelCls}>Notes</label>
        <textarea className={`${inputCls} min-h-[56px]`} value={c.notes} onChange={e => set('notes', e.target.value)} placeholder="Where exactly, how you worked it…" />
      </div>

      <div className="text-[11px] text-[#4A6878] leading-relaxed bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2">
        <span className="text-[#7CCBE8]">Saved with this catch:</span>{' '}
        {condText || 'No conditions set yet.'}
        {c.weatherSummary && <><br />Weather: {c.weatherSummary}</>}
        {c.lat !== null && c.lon !== null && <><br />Location: {c.lat.toFixed(4)}, {c.lon.toFixed(4)}</>}
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => onSave({ ...c, id: newId() })}
          className="flex-1 py-2.5 bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.3)] rounded-xl text-[#BAE8FF] text-sm font-semibold"
        >
          Save Catch
        </button>
        <button onClick={onCancel} className="px-4 py-2.5 bg-transparent border border-[#1A3346] rounded-xl text-[#4A6878] text-sm">Cancel</button>
      </div>
      <div className="text-[10px] text-[#4A6878]">Stored on this device only.</div>
    </div>
  );
}

export function CatchLogList({ catches, onDelete, onAdd }: { catches: CatchEntry[]; onDelete: (id: string) => void; onAdd: () => void }) {
  const sorted = [...catches].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lureCounts = catches.reduce<Record<string, number>>((acc, c) => { if (c.lure) acc[c.lure] = (acc[c.lure] || 0) + 1; return acc; }, {});
  const topLure = Object.entries(lureCounts).sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="space-y-3 pb-6">
      <div className="flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold">Catch Log{catches.length ? ` (${catches.length})` : ''}</div>
        <button onClick={onAdd} className="text-xs text-[#7CCBE8] hover:text-[#BAE8FF]">+ Log a catch</button>
      </div>

      {catches.length === 0 && (
        <div className="text-center py-12 px-4">
          <Fish className="w-8 h-8 text-[#1A3346] mx-auto mb-3" />
          <div className="text-sm text-[#4A6878] leading-relaxed">
            Nothing logged. That's fine — logging is optional. If you want a record, tap "Log a catch" and FishINtuition fills in the conditions it already knows.
          </div>
        </div>
      )}

      {topLure && topLure[1] > 1 && (
        <div className="text-xs text-[#A8C8D8] bg-[#0c1822] border border-[#1A3346] rounded-xl px-3 py-2">
          Most-logged lure: <span className="text-[#C8E4F0] font-semibold">{topLure[0]}</span> ({topLure[1]} catches)
        </div>
      )}

      {sorted.map(c => {
        const cond = describeConditions(c.conditions);
        const size = [c.lengthIn && `${c.lengthIn}"`, c.weightLb && `${c.weightLb} lb`].filter(Boolean).join(' · ');
        const tackle = [c.rod, c.reel, c.line].filter(Boolean).join(' · ');
        return (
          <div key={c.id} className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm text-[#C8E4F0] font-semibold">
                  {c.species ? speciesLabel(c.species) : 'Catch'}{size && <span className="text-[#7CCBE8] font-normal"> · {size}</span>}
                </div>
                <div className="text-[11px] text-[#4A6878]">{new Date(c.createdAt).toLocaleString()}{c.waterName && ` · ${c.waterName}`}</div>
              </div>
              <button onClick={() => onDelete(c.id)} aria-label="Delete catch" className="text-[#FC8181] hover:text-[#FC8181]/70 shrink-0"><Trash2 className="w-4 h-4" /></button>
            </div>
            {c.lure && <div className="text-xs text-[#A8C8D8] mt-1.5">Lure: {c.lure}{c.color && ` (${c.color})`}</div>}
            {tackle && <div className="text-[11px] text-[#4A6878] mt-0.5">{tackle}</div>}
            {cond && <div className="text-[11px] text-[#4A6878] mt-0.5">{cond}</div>}
            {c.notes && <div className="text-xs text-[#A8C8D8] mt-1.5 border-l-2 border-[#1A3346] pl-2">{c.notes}</div>}
          </div>
        );
      })}
    </div>
  );
}
