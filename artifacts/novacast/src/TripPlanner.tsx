// Trip Planner (feature #7): two or more anglers, each with their own fish,
// reel and bait. Finds nearby water that suits everyone and builds one plan
// with a section per angler. Adds to Game Plan; doesn't replace the wizard.

import { useState } from 'react';
import { ChevronLeft, Navigation, Fish, Plus, X, Users } from 'lucide-react';
import { getLures, getGamePlanABC, getRetrieveSpeed } from './data/recommendations';
import { getRigPlan, getStartingBank } from './data/onTheBank';
import { suggestWaters, type TripWater, type TripSuggestion } from './data/trip';
import { fetchWeatherAutoFill, getPositionForWeather, type WeatherAutoFill } from './lib/weather';
import { daySlots, slotAt } from './lib/astro';
import type { SelectedWater } from './NovaCastRecon';
import SaveToGearGrab from './SaveToGearGrab';

interface Angler { name: string; fish: string; reel: string | null; liveBait: boolean }
interface Curated { name: string; latitude: number | null; longitude: number | null; species?: string[] }

const FISH: [string, string][] = [['bass', 'Bass'], ['smallmouth', 'Smallmouth'], ['crappie', 'Crappie'], ['bluegill', 'Bluegill'], ['catfish', 'Catfish'], ['trout', 'Trout']];
const REELS: [string, string][] = [['spinning', 'Spinning'], ['spincast', 'Spincast'], ['baitcaster', 'Baitcaster'], ['fly', 'Fly']];
const FN = 'https://us-central1-novacast-26e4c.cloudfunctions.net/nearbyWater';
const toRad = (d: number) => (d * Math.PI) / 180;
const miles = (a: number, b: number, c: number, d: number) => {
  const x = Math.sin(toRad(c - a) / 2) ** 2 + Math.cos(toRad(a)) * Math.cos(toRad(c)) * Math.sin(toRad(d - b) / 2) ** 2;
  return 3959 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};
const kindOf = (type: string, acres: number | null) => /river|stream/i.test(type) ? 'River' : /reservoir/i.test(type) ? 'Reservoir' : /swamp|marsh/i.test(type) ? 'Marsh' : (acres !== null && acres > 0 && acres < 10) ? 'Pond' : 'Lake';
const fishLabel = (f: string) => FISH.find(x => x[0] === f)?.[1] ?? f;

async function getJson(url: string, ms: number): Promise<any> {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); return await r.json(); }
  finally { clearTimeout(t); }
}

export default function TripPlanner({ onBack, curated, onFishHere, savedGear = [], onSaveGear }: { onBack: () => void; curated: Curated[]; onFishHere: (w: SelectedWater) => void; savedGear?: string[]; onSaveGear?: (name: string) => void }) {
  const [anglers, setAnglers] = useState<Angler[]>([
    { name: 'You', fish: 'bass', reel: null, liveBait: false },
    { name: 'Angler 2', fish: 'bluegill', reel: null, liveBait: false },
  ]);
  const [status, setStatus] = useState('');
  const [suggestions, setSuggestions] = useState<TripSuggestion[] | null>(null);
  const [picked, setPicked] = useState<TripSuggestion | null>(null);
  const [wx, setWx] = useState<WeatherAutoFill | null>(null);
  const month = new Date().getMonth();

  const update = (i: number, patch: Partial<Angler>) => setAnglers(a => a.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const findWater = async () => {
    setStatus('Getting your location…'); setSuggestions(null); setPicked(null); setWx(null);
    const pos = await getPositionForWeather();
    if (!pos) { setStatus("Couldn't get your location. Turn on location for this site and try again."); return; }
    setStatus('Finding lakes, ponds, rivers and creeks near you…');
    const [water, streams] = await Promise.allSettled([
      getJson(`${FN}?lat=${pos.lat}&lon=${pos.lon}`, 60000),
      getJson(`${FN}?op=streams&lat=${pos.lat}&lon=${pos.lon}`, 60000),
    ]);
    const list: TripWater[] = [];
    if (water.status === 'fulfilled') {
      for (const f of water.value.features ?? []) {
        if (typeof f.lat !== 'number' || typeof f.lon !== 'number') continue;
        const acres = typeof f.areaAcres === 'number' ? f.areaAcres : null;
        const kind = kindOf(f.featureType || '', acres);
        const c = curated.find(cw => cw.latitude && cw.longitude && miles(cw.latitude, cw.longitude, f.lat, f.lon) < 0.3);
        list.push({
          id: `w-${f.lat.toFixed(5)},${f.lon.toFixed(5)}`, name: c?.name || f.name || `${kind} (no official name)`, kind, acres,
          distanceMi: miles(pos.lat, pos.lon, f.lat, f.lon), lat: f.lat, lon: f.lon, speciesOnFile: c?.species,
        });
      }
    }
    if (streams.status === 'fulfilled') {
      for (const s of streams.value.streams ?? []) {
        list.push({ id: `s-${s.name}`, name: s.name, kind: s.kind === 'River' ? 'River' : 'Creek', acres: null, distanceMi: miles(pos.lat, pos.lon, s.lat, s.lon), lat: s.lat, lon: s.lon });
      }
    }
    if (!list.length) { setStatus("Couldn't reach the water map right now. Try again in a minute."); return; }
    setSuggestions(suggestWaters(list, anglers.map(a => a.fish), month));
    setStatus('');
  };

  const pick = async (s: TripSuggestion) => {
    setPicked(s); setWx(null);
    try { setWx(await fetchWeatherAutoFill(s.water.lat, s.water.lon)); } catch { /* plan works without weather */ }
  };

  const pill = (on: boolean) => `px-3 py-1.5 rounded-xl text-xs font-semibold border ${on ? 'bg-[rgba(186,232,255,0.15)] border-[rgba(186,232,255,0.4)] text-[#BAE8FF]' : 'bg-[#060b10] border-[#1A3346] text-[#4A6878]'}`;
  const card = 'bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4';
  const time = picked ? slotAt(daySlots({ lat: picked.water.lat, lon: picked.water.lon })) : 'morning';
  const start = picked ? getStartingBank({
    windFromDeg: wx?.windFromDeg ?? null, wind: wx?.wind ?? null, temp: wx?.temp ?? null, sky: wx?.sky ?? null,
    time, month, waterKind: picked.water.kind, fish: anglers.some(a => a.fish === 'trout') ? 'trout' : anglers[0].fish,
  }) : null;

  return (
    <div className="animate-fade-up pt-6 pb-8 space-y-3">
      <button onClick={onBack} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs bg-transparent border-none cursor-pointer">
        <ChevronLeft className="w-3.5 h-3.5" /> Back to Recon
      </button>
      <div className="font-display text-[28px] tracking-[2px] text-[#BAE8FF] flex items-center gap-2"><Users className="w-6 h-6" /> Trip Planner</div>
      <div className="text-xs text-[#A8C8D8] leading-relaxed">Fishing with someone? Each person picks their fish and reel. We'll find nearby water that suits everyone and make one plan with a section for each of you.</div>

      {anglers.map((a, i) => (
        <div key={i} className={card}>
          <div className="flex items-center gap-2 mb-2">
            <input value={a.name} onChange={e => update(i, { name: e.target.value })} aria-label={`Angler ${i + 1} name`}
              className="flex-1 bg-[#060b10] border border-[#1A3346] rounded-lg text-[#C8E4F0] text-sm px-2.5 py-1.5 outline-none" />
            {anglers.length > 2 && <button onClick={() => setAnglers(x => x.filter((_, j) => j !== i))} aria-label="Remove angler" className="text-[#4A6878] hover:text-[#FC8181]"><X className="w-4 h-4" /></button>}
          </div>
          <div className="text-[10px] uppercase tracking-[1.5px] text-[#4A6878] mb-1.5">Fishing for</div>
          <div className="flex flex-wrap gap-1.5 mb-2">{FISH.map(([v, l]) => <button key={v} onClick={() => update(i, { fish: v })} className={pill(a.fish === v)}>{l}</button>)}</div>
          <div className="text-[10px] uppercase tracking-[1.5px] text-[#4A6878] mb-1.5">Reel (optional)</div>
          <div className="flex flex-wrap gap-1.5 mb-2">{REELS.map(([v, l]) => <button key={v} onClick={() => update(i, { reel: a.reel === v ? null : v })} className={pill(a.reel === v)}>{l}</button>)}</div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => update(i, { liveBait: false })} className={pill(!a.liveBait)}>Artificial lures</button>
            <button onClick={() => update(i, { liveBait: true })} className={pill(a.liveBait)}>Live bait too</button>
          </div>
        </div>
      ))}
      {anglers.length < 4 && (
        <button onClick={() => setAnglers(a => [...a, { name: `Angler ${a.length + 1}`, fish: 'bluegill', reel: null, liveBait: false }])}
          className="w-full py-2.5 rounded-xl border border-dashed border-[#1A3346] text-[#7CCBE8] text-xs font-semibold bg-transparent cursor-pointer flex items-center justify-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Add another person
        </button>
      )}

      <button onClick={findWater} className="w-full py-3 rounded-xl bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.35)] text-[#BAE8FF] text-sm font-semibold cursor-pointer flex items-center justify-center gap-2">
        <Navigation className="w-4 h-4" /> Find water near us that suits everyone
      </button>
      {status && <div className="text-xs text-[#7CCBE8] text-center" role="status">{status}</div>}

      {suggestions && !picked && (
        <div className="space-y-2">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold px-1">Best picks for {[...new Set(anglers.map(a => fishLabel(a.fish)))].join(' + ')}</div>
          {suggestions.map(s => (
            <button key={s.water.id} onClick={() => pick(s)} className="w-full text-left bg-[#0c1822] border border-[#1A3346] rounded-xl p-3 cursor-pointer hover:border-[rgba(186,232,255,0.3)]">
              <div className="flex justify-between gap-2">
                <span className="text-sm text-[#C8E4F0] font-semibold">{s.water.name}</span>
                <span className="text-xs text-[#7CCBE8] shrink-0">{s.water.distanceMi.toFixed(1)} mi</span>
              </div>
              <div className="text-[11px] text-[#4A6878]">{s.water.kind}{s.water.acres ? ` · about ${s.water.acres < 10 ? s.water.acres.toFixed(1) : Math.round(s.water.acres)} acres` : ''}</div>
              <div className="mt-1 space-y-0.5">
                {s.fits.map(f => (
                  <div key={f.fish} className={`text-[11px] ${f.score >= 2 ? 'text-[#7CCBE8]' : f.score === 1 ? 'text-[#E6B45A]' : 'text-[#FC8181]'}`}>
                    {f.score >= 2 ? '✓' : f.score === 1 ? '~' : '✗'} {fishLabel(f.fish)}: {f.why}
                  </div>
                ))}
              </div>
            </button>
          ))}
          <div className="text-[10px] text-[#4A6878] px-1 leading-relaxed">Based on the kind and size of each water, plus species on file where we have them. Check your state's stocking reports and posted rules.</div>
        </div>
      )}

      {picked && (
        <div className="space-y-3">
          <div className={card}>
            <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mb-1">Your trip</div>
            <div className="font-display text-xl tracking-wide text-[#C8E4F0]">{picked.water.name}</div>
            <div className="text-[11px] text-[#4A6878] mb-2">{picked.water.kind} · {picked.water.distanceMi.toFixed(1)} mi{wx ? ` · ${wx.summary}` : ''}</div>
            {start && <div className="text-[13px] text-[#A8C8D8] leading-relaxed"><span className="text-[#C8E4F0] font-semibold">{start.headline}.</span> {start.reason}</div>}
            <div className="grid grid-cols-2 gap-2 mt-3">
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${picked.water.lat},${picked.water.lon}`} target="_blank" rel="noreferrer"
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-xs font-semibold no-underline"><Navigation className="w-3.5 h-3.5" /> Directions</a>
              <button onClick={() => onFishHere({ name: picked.water.name, lat: picked.water.lat, lon: picked.water.lon, kind: picked.water.kind, areaAcres: picked.water.acres, curatedKey: null, source: 'USGS' })}
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.35)] text-[#BAE8FF] text-xs font-semibold cursor-pointer"><Fish className="w-3.5 h-3.5" /> Fish here</button>
            </div>
            <button onClick={() => setPicked(null)} className="mt-2 text-[11px] text-[#4A6878] underline underline-offset-2 bg-transparent border-none cursor-pointer">Pick a different water</button>
          </div>

          {anglers.map((a, i) => {
            const lures = getLures(wx?.sky ?? 'partly', 'stained', wx?.temp ?? 'cool', a.fish, time, wx?.pressure ?? undefined, a.reel, a.liveBait);
            const plan = getGamePlanABC(a.fish, lures, [], a.reel, a.liveBait);
            const rig = plan[0] ? getRigPlan(plan[0].lure, a.fish, a.reel) : null;
            return (
              <div key={i} className={card} data-angler={a.name}>
                <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mb-2">{a.name} · {fishLabel(a.fish)}{a.reel ? ` · ${a.reel}` : ''}</div>
                {plan.map(p => (
                  <div key={p.letter} className="mb-2 last:mb-0">
                    <div className="text-sm text-[#C8E4F0] flex items-center justify-between gap-2"><span><span className="text-[#BAE8FF] font-semibold mr-1.5">{p.letter}</span>{p.lure}</span>
                      {onSaveGear && <SaveToGearGrab name={p.lure} saved={savedGear.includes(p.lure)} onToggle={onSaveGear} />}</div>
                    <div className="text-xs text-[#4A6878] leading-relaxed">{p.how}</div>
                  </div>
                ))}
                {rig && <div className="text-xs text-[#A8C8D8] leading-relaxed mt-2 border-l-2 border-[#1A3346] pl-2.5"><span className="text-[#C8E4F0] font-semibold">Rig Plan A:</span> {rig.hook} {rig.weight} Line: {rig.line}</div>}
                <div className="text-xs text-[#A8C8D8] leading-relaxed mt-1.5"><span className="text-[#C8E4F0] font-semibold">Speed:</span> {getRetrieveSpeed(wx?.temp ?? null, wx?.pressure ?? null, time, a.reel)}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
