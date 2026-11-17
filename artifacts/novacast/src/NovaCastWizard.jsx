// NovaCastWizard.jsx
// Flow: target fish → reel → time → conditions → recent weather → location (optional)

import { useState, useCallback, useEffect } from 'react';
import { fetchWeatherAutoFill, lastKnownPosition, getPositionForWeather } from './lib/weather';
import { moonPhase as getMoonPhase, daySlots, fmtRange, fmtTime } from './lib/astro';
import {
  Navigation, Cloud, RefreshCw, Thermometer, Wind, Droplets,
  ChevronLeft, MapPin, ExternalLink, Search,
} from 'lucide-react';

// ─── CONSTANTS ────────────────────────────────────────────────────────────────

const FISH_OPTIONS = [
  { key: 'bass',       label: '🐟 Bass',           desc: 'Largemouth bass — the most popular fish in the U.S.' },
  { key: 'smallmouth', label: '🏔️ Smallmouth',     desc: 'Smallmouth bass — rivers and clear lakes' },
  { key: 'crappie',    label: '🐠 Crappie',         desc: 'Docks, brush piles, spawning shallows' },
  { key: 'catfish',    label: '🐱 Catfish',          desc: 'Channel or flathead — rivers and deep holes' },
  { key: 'bluegill',   label: '🫐 Bluegill',         desc: 'Great for beginners and kids — always biting' },
  { key: 'trout',      label: '🌈 Trout',            desc: 'Rainbow, brown, brook — cold streams, rivers, and stocked lakes' },
  { key: 'anything',   label: '🤷 Whatever bites',   desc: 'Open to anything — best all-around setup' },
];

const REEL_OPTIONS = [
  { key: 'spinning',   icon: '🎣', label: 'Spinning Reel',         desc: 'Open face with a bail arm. Most common setup.',        bestFor: 'Finesse baits, lighter line, most situations' },
  { key: 'spincast',   icon: '🎯', label: 'Spincast (Closed Face)', desc: 'Push-button reel. Classic Zebco style — easiest to use.',      bestFor: 'Beginners, kids, casual fishing' },
  { key: 'baitcaster', icon: '⚙️', label: 'Baitcaster',            desc: 'Sits on top of the rod. More accurate, takes practice.',        bestFor: 'Heavier lures, flipping, pitching, power fishing' },
  { key: 'fly',        icon: '🪶', label: 'Fly Rod & Reel',         desc: 'Casts the weight of the line. Your plan will be flies, not lures.',   bestFor: 'Trout streams, panfish and bass on poppers' },
];

const RECENT_WEATHER_OPTIONS = [
  { key: 'light_rain_yesterday', icon: '🌦️', label: 'Light Rain Yesterday',       desc: 'Water slightly off-color, fish transitioning back to normal.' },
  { key: 'heavy_rain_24h',       icon: '⛈️', label: 'Heavy Rain Last 24hrs',      desc: 'Runoff muddied the water. Fish pushed into newly flooded areas.' },
  { key: 'rain_2_3_days',        icon: '🌧️', label: 'Rained 2–3 Days Ago',       desc: 'Clarity recovering. Fish settling back to structure.' },
  { key: 'temp_drop',            icon: '🌡️', label: 'Big Temp Drop Recently',     desc: 'Cold front aftermath. Fish went deep and stopped chasing.' },
  { key: 'warm_streak',          icon: '☀️', label: 'Warm Streak (3+ Sunny Days)', desc: 'Fish more active and shallower than normal for this time of year.' },
  { key: 'no_rain_week',         icon: '🏜️', label: 'No Rain in a Week+',         desc: 'Water clear and settled. Go finesse and natural colors.' },
];

const REGION_LABELS = {
  fenton: 'Fenton / South', westcounty: 'West County', southcounty: 'South County',
  jeffco: 'Jefferson Co.', stcharles: 'St. Charles Co.', i70: 'I-70 Belt',
  rivers: 'Rivers', springfield: 'Springfield / Joplin', stockton: 'Stockton / Neosho',
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────

function calcDistance(lat1, lon1, lat2, lon2) {
  const R = 3959;
  const toRad = d => d * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDist(miles) {
  return `${Math.round(miles * 10) / 10} mi`;
}

// Wind direction fishing tip
function getWindDirectionTip(windSpeed) {
  if (windSpeed === 'calm') return { tip: 'Calm water — fish can see everything. Go finesse and natural colors. Work slowly.', favorable: true };
  if (windSpeed === 'light') return { tip: 'Light breeze creates a ripple that breaks up light penetration. Fish are slightly less spooked. Good conditions.', favorable: true };
  if (windSpeed === 'strong') return { tip: 'Fish the wind-blown bank — baitfish pile up there and bass follow. Cast INTO the wind. Wavy side always outfishes the calm side.', favorable: true };
  return null;
}

// Spawn stage by month
function getSpawnStage(month) {
  if (month >= 2 && month <= 3) return { stage: 'Pre-Spawn', desc: 'Bass moving from deep winter haunts toward spawning flats. Feeding aggressively to build energy. Best time for reaction baits.' };
  if (month >= 3 && month <= 5) return { stage: 'Spawn', desc: 'Bass on beds in 1-4ft of water. Protective and territorial — they bite out of aggression not hunger. Sight fishing opportunity.' };
  if (month >= 5 && month <= 6) return { stage: 'Post-Spawn', desc: 'Bass recovering from spawn. Females in deeper water, males guarding fry. Slower bite but big fish are catchable with finesse.' };
  if (month >= 6 && month <= 8) return { stage: 'Summer Pattern', desc: 'Bass deep during midday heat, shallow at dawn and dusk. Structure fishing most productive.' };
  if (month >= 8 && month <= 10) return { stage: 'Fall Feed', desc: 'Bass chasing baitfish aggressively before winter. Best reaction bait season of the year.' };
  return { stage: 'Winter', desc: 'Bass lethargic and deep. Slow finesse presentations only. Patience required.' };
}

// ─── INITIAL STATE ────────────────────────────────────────────────────────────

const EMPTY = {
  fish: null, reel: null, loc: null, locName: null, locLat: null, locLon: null,
  time: null, sky: null, water: null, temp: null, wind: null, pressure: null, recentWeather: [],
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export default function NovaCastWizard({ onComplete, onOpenRecon, onPlanTrip, waterBodies = [], customLakes = [], adminLakes = [] }) {
  const [screen, setScreen] = useState(0);
  const [state, setState] = useState(EMPTY);
  const [error, setError] = useState('');

  const [nearbyResults, setNearbyResults] = useState([]);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [gpsUsed, setGpsUsed] = useState(false);
  const [userLat, setUserLat] = useState(null);
  const [userLon, setUserLon] = useState(null);
  const [cityInput, setCityInput] = useState('');
  const [cityLoading, setCityLoading] = useState(false);
  const [cityError, setCityError] = useState('');
  const [activeRegion, setActiveRegion] = useState(null);
  const [showStlFavorites, setShowStlFavorites] = useState(false);

  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherStatus, setWeatherStatus] = useState('');
  const [weatherLoaded, setWeatherLoaded] = useState('');

  const moonPhase = getMoonPhase();
  const spawnStage = getSpawnStage(new Date().getMonth());
  // Real sunrise/sunset for where the angler is (or was last), so the time
  // buttons and "best times" match the actual low-light windows today.
  const slotPos = state.locLat && state.locLon ? { lat: state.locLat, lon: state.locLon } : lastKnownPosition();
  const slots = daySlots(slotPos);

  const TOTAL = 6;

  const set = (key, val) => { setState(s => ({ ...s, [key]: val })); setError(''); };
  const toggleRW = (key) => setState(s => ({ ...s, recentWeather: s.recentWeather.includes(key) ? s.recentWeather.filter(k => k !== key) : [...s.recentWeather, key] }));
  const goTo = (n) => { setError(''); setScreen(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const goBack = () => { if (screen > 0) goTo(screen - 1); };

  const goNext = () => {
    if (screen === 0 && !state.fish) { setError("Choose what you're targeting first."); return; }
    if (screen === 2 && !state.time) { setError('Select a time of day.'); return; }
    if (screen === 5) { if (onComplete) onComplete(state); return; }
    goTo(screen + 1);
  };

  const buildNearbyList = (lat, lon) => {
    const all = [
      ...waterBodies.filter(w => w.latitude && w.longitude).map(w => ({
        key: w.key, name: w.name, location: w.location, lat: w.latitude, lon: w.longitude,
        species: w.species || [], type: w.type,
      })),
      ...adminLakes.filter(w => w.latitude && w.longitude).map(w => ({
        key: w.id, name: w.name, location: w.location, lat: w.latitude, lon: w.longitude,
        species: w.species || [], type: w.type,
      })),
    ];
    return all
      .map(w => ({ ...w, distance: calcDistance(lat, lon, w.lat, w.lon) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 20);
  };

  // Real lakes and ponds from the national water map (same server search as Recon),
  // added after any curated spots. Unnamed ponds under an acre are left out.
  const fetchUsgsWater = async (lat, lon) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const res = await fetch(`https://us-central1-novacast-26e4c.cloudfunctions.net/nearbyWater?lat=${lat}&lon=${lon}`, { signal: controller.signal });
      if (!res.ok) return [];
      const data = await res.json();
      return (data.features || [])
        .filter(f => typeof f.lat === 'number' && typeof f.lon === 'number' && (f.name || (f.areaAcres || 0) >= 1))
        .slice(0, 15)
        .map(f => {
          const t = (f.featureType || '').toLowerCase();
          const kind = /river|stream/.test(t) ? 'River' : /reservoir/.test(t) ? 'Reservoir' : /swamp|marsh/.test(t) ? 'Marsh' : (typeof f.areaAcres === 'number' && f.areaAcres > 0 && f.areaAcres < 10) ? 'Pond' : 'Lake';
          const acres = typeof f.areaAcres === 'number' ? (f.areaAcres < 10 ? f.areaAcres.toFixed(1) : Math.round(f.areaAcres)) : null;
          return {
            key: `usgs_${f.lat.toFixed(5)}_${f.lon.toFixed(5)}`, usgs: true,
            name: f.name || `${kind} (no official name)`,
            location: `${kind}${acres ? ` · about ${acres} acres` : ''} · USGS map`,
            lat: f.lat, lon: f.lon, species: [], type: kind.toLowerCase(), kind, areaAcres: f.areaAcres ?? null,
            distance: calcDistance(lat, lon, f.lat, f.lon),
          };
        });
    } catch { return []; } finally { clearTimeout(timer); }
  };
  const withUsgs = async (lat, lon, curated) => {
    const usgs = await fetchUsgsWater(lat, lon);
    const near = curated.filter(c => c.distance <= 25);
    const extra = usgs.filter(u => u.distance <= 30 && !near.some(c => calcDistance(c.lat, c.lon, u.lat, u.lon) < 0.3));
    return [...near, ...extra].sort((a, b) => a.distance - b.distance).slice(0, 20);
  };

  const findNearMe = useCallback(() => {
    if (!navigator.geolocation) { setGpsError('Location not supported on this device.'); return; }
    setGpsLoading(true); setGpsError(''); setGpsUsed(false); setNearbyResults([]);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLat(latitude); setUserLon(longitude);
        withUsgs(latitude, longitude, buildNearbyList(latitude, longitude)).then(results => {
          setNearbyResults(results);
          setGpsUsed(true);
          setGpsLoading(false);
        });
      },
      () => { setGpsError('Location permission denied. Try city search instead.'); setGpsLoading(false); },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [waterBodies, adminLakes]);

  const searchByCity = useCallback(async () => {
    if (!cityInput || cityInput.trim().length < 2) { setCityError('Enter a city or area name.'); return; }
    setCityLoading(true); setCityError(''); setNearbyResults([]); setGpsUsed(false);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      // Any U.S. city, town, or ZIP (countrycodes=us below) — not just Missouri.
      const query = encodeURIComponent(cityInput.trim());
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1&countrycodes=us`, { headers: { Accept: 'application/json' }, signal: controller.signal });
      if (!res.ok) {
        throw new Error(res.status === 429
          ? 'Location search is busy right now. Try again in a moment.'
          : `Location search returned an error (${res.status}). Try again.`);
      }
      const data = await res.json();
      if (!data.length) { setCityError("Couldn't find that location. Try another city."); setCityLoading(false); return; }
      const lat = parseFloat(data[0].lat);
      const lon = parseFloat(data[0].lon);
      setUserLat(lat); setUserLon(lon);
      const results = await withUsgs(lat, lon, buildNearbyList(lat, lon));
      setNearbyResults(results);
      setGpsUsed(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setCityError('That took too long to respond. Try again.');
      } else {
        setCityError(err instanceof Error && err.message ? err.message : 'Search failed. Check your connection and try again.');
      }
    } finally {
      clearTimeout(timer);
    }
    setCityLoading(false);
  }, [cityInput, waterBodies, adminLakes]);

  const loadWeather = useCallback(() => {
    setWeatherLoading(true); setWeatherStatus('Getting your location...'); setWeatherLoaded('');
    // A picked water's own position first; then the phone (8 s max), then the last known spot.
    const picked = state.locLat != null && state.locLon != null ? { lat: state.locLat, lon: state.locLon } : null;
    (picked ? Promise.resolve(picked) : getPositionForWeather()).then(async (pos) => {
      if (!pos) { setWeatherStatus("Couldn't get your location. Fill in the weather yourself, or skip it."); setWeatherLoading(false); return; }
      setWeatherStatus('Fetching weather...');
      try {
        const wx = await fetchWeatherAutoFill(pos.lat, pos.lon);
        // Pressure is only set when a real trend could be measured from the forecast.
        setState(s => ({ ...s, sky: wx.sky, temp: wx.temp, wind: wx.wind, pressure: wx.pressure ?? s.pressure }));
        setWeatherLoaded(wx.summary);
        setWeatherStatus('');
      } catch { setWeatherStatus("Couldn't load weather. Fill in manually."); }
      setWeatherLoading(false);
    });
  }, [state.locLat, state.locLon]);

  // Conditions step: pull the weather automatically the first time it opens.
  useEffect(() => {
    if (screen === 3 && !weatherLoaded && !weatherLoading && !state.sky && !state.temp && !state.wind) loadWeather();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // ── STYLES ────────────────────────────────────────────────────────────────

  const st = {
    card: { background: '#0f1f3d', border: '1px solid #1e3a5f', borderRadius: '16px', padding: '20px', marginBottom: '12px' },
    stepLabel: { fontSize: '10px', textTransform: 'uppercase', letterSpacing: '2px', color: '#00e5c7', fontWeight: '600', marginBottom: '8px' },
    heading: { fontFamily: "'Bebas Neue', sans-serif", fontSize: '22px', letterSpacing: '1px', marginBottom: '14px', color: '#e8f0f8' },
    muted: { fontSize: '13px', color: '#7a8ea6', marginBottom: '12px', lineHeight: '1.5' },
    sectionLabel: { fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1.5px', color: '#7a8ea6', fontWeight: '600', marginBottom: '8px', marginTop: '4px' },
    nextBtn: { width: '100%', padding: '16px', background: '#00e5c7', color: '#0a1628', fontFamily: "'Bebas Neue', sans-serif", fontSize: '20px', letterSpacing: '2px', borderRadius: '12px', border: 'none', cursor: 'pointer', marginTop: '6px' },
    skipBtn: { width: '100%', textAlign: 'center', color: '#7a8ea6', fontSize: '14px', padding: '12px', cursor: 'pointer', background: 'transparent', border: 'none', textDecoration: 'underline', textUnderlineOffset: '2px' },
    pill: (active, warn) => ({
      padding: '8px 14px', borderRadius: '999px', cursor: 'pointer',
      border: `1.5px solid ${active ? (warn ? '#c0c8d8' : '#00e5c7') : '#1e3a5f'}`,
      background: active ? (warn ? '#c0c8d8' : '#00e5c7') : '#152a4f',
      color: active ? '#0a1628' : '#7a8ea6',
      fontWeight: active ? '600' : '500', fontSize: '13px', whiteSpace: 'nowrap', transition: 'all 0.15s',
    }),
    input: { flex: 1, background: '#0f1f3d', border: '1px solid #1e3a5f', borderRadius: '10px', color: '#e8f0f8', fontSize: '14px', padding: '10px 14px', outline: 'none' },
    infoBox: (color) => ({ background: `rgba(${color},0.08)`, border: `1px solid rgba(${color},0.25)`, borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: `rgb(${color})`, marginBottom: '10px', lineHeight: '1.5' }),
  };

  const Pill = ({ groupKey, val, label, warn = false }) => (
    <button onClick={() => set(groupKey, val)} style={st.pill(state[groupKey] === val, warn)}>{label}</button>
  );

  const ErrorMsg = () => error ? <div style={{ color: '#e05c5c', fontSize: '13px', textAlign: 'center', marginTop: '8px' }}>{error}</div> : null;

  const WizardNav = () => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
      <button onClick={goBack} style={{ background: 'transparent', border: 'none', color: '#7a8ea6', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', visibility: screen > 0 ? 'visible' : 'hidden' }}>
        <ChevronLeft size={16} /> Back
      </button>
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        {Array.from({ length: TOTAL }).map((_, i) => (
          <div key={i} style={{ height: '8px', borderRadius: '4px', background: i === screen ? '#00e5c7' : i < screen ? 'rgba(0,229,199,0.4)' : '#1e3a5f', width: i === screen ? '20px' : '8px', transition: 'all 0.2s' }} />
        ))}
      </div>
      <div style={{ width: '60px' }} />
    </div>
  );

  const WaterCard = ({ w }) => {
    const isSelected = w.usgs ? (state.locLat === w.lat && state.locLon === w.lon) : state.loc === w.key;
    const satUrl = w.lat && w.lon
      ? `https://www.google.com/maps/@${w.lat},${w.lon},15z/data=!3m1!1e3`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(w.name + ' ' + (w.location || ''))}`;
    const directionsUrl = w.lat && w.lon
      ? `https://www.google.com/maps/dir/?api=1&destination=${w.lat},${w.lon}`
      : null;

    return (
      <div style={{ borderRadius: '12px', padding: '12px 14px', marginBottom: '8px', border: `1.5px solid ${isSelected ? '#00e5c7' : '#1e3a5f'}`, background: isSelected ? 'rgba(0,229,199,0.06)' : '#152a4f', transition: 'all 0.15s' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
          <div style={{ flex: 1, cursor: 'pointer' }} onClick={() => {
            if (w.usgs) setState(s => ({ ...s, loc: null, locName: w.name, locLat: w.lat, locLon: w.lon, waterKind: w.kind, waterAcres: w.areaAcres, waterSource: 'USGS' }));
            else { set('loc', w.key); set('locName', w.name); set('locLat', w.lat); set('locLon', w.lon); }
          }}>
            <div style={{ fontWeight: '600', fontSize: '14px', color: '#e8f0f8', marginBottom: '2px' }}>{w.name}</div>
            <div style={{ fontSize: '11px', color: '#7a8ea6' }}>
              {w.location && <span><MapPin size={10} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '3px' }} />{w.location}</span>}
              {w.distance !== undefined && <span style={{ marginLeft: '6px' }}>· {formatDist(w.distance)} away</span>}
            </div>
            {w.species?.length > 0 && (
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '5px' }}>
                {w.species.map(sp => <span key={sp} style={{ fontSize: '10px', padding: '2px 7px', borderRadius: '999px', background: 'rgba(0,229,199,0.12)', color: '#00e5c7', fontWeight: '500' }}>{sp}</span>)}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexShrink: 0 }}>
            <button onClick={e => { e.stopPropagation(); window.open(satUrl, '_blank'); }} style={{ background: 'rgba(0,229,199,0.1)', border: '1px solid rgba(0,229,199,0.3)', borderRadius: '8px', padding: '5px 10px', color: '#00e5c7', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Navigation size={11} /> View
            </button>
            {directionsUrl && (
              <button onClick={e => { e.stopPropagation(); window.open(directionsUrl, '_blank'); }} style={{ background: 'rgba(26,107,138,0.15)', border: '1px solid rgba(26,107,138,0.3)', borderRadius: '8px', padding: '5px 10px', color: '#5cc8e0', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ExternalLink size={11} /> Drive
              </button>
            )}
          </div>
        </div>
        {isSelected && <div style={{ marginTop: '6px', fontSize: '11px', color: '#00e5c7' }}>✓ Selected — tap Drive for directions</div>}
      </div>
    );
  };

  // ── SCREEN 0: Target Fish ─────────────────────────────────────────────────

  const Screen0 = () => (
    <div>
      <div style={st.card}>
        <div style={st.stepLabel}>Step 1 of {TOTAL}</div>
        <div style={st.heading}>What Are You Targeting?</div>
        <div style={st.muted}>This shapes every recommendation — lures, spots, techniques, shopping list.</div>

        {/* Moon phase callout */}
        <div style={{ background: 'rgba(0,229,199,0.06)', border: '1px solid rgba(0,229,199,0.2)', borderRadius: '10px', padding: '10px 14px', marginBottom: '14px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
          <span style={{ fontSize: '20px' }}>{moonPhase.icon}</span>
          <div>
            <div style={{ fontSize: '12px', fontWeight: '600', color: '#00e5c7', marginBottom: '2px' }}>{moonPhase.name} ({moonPhase.illumination}% lit){moonPhase.strong ? ' — strong feeding period' : ''}</div>
            <div style={{ fontSize: '11px', color: '#7a8ea6', lineHeight: '1.4' }}>{moonPhase.tip}</div>
          </div>
        </div>

        {/* Spawn stage */}
        <div style={{ background: 'rgba(92,200,224,0.08)', border: '1px solid rgba(92,200,224,0.2)', borderRadius: '10px', padding: '10px 14px', marginBottom: '14px' }}>
          <div style={{ fontSize: '12px', fontWeight: '600', color: '#5cc8e0', marginBottom: '2px' }}>🐟 {spawnStage.stage}</div>
          <div style={{ fontSize: '11px', color: '#7a8ea6', lineHeight: '1.4' }}>{spawnStage.desc}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {FISH_OPTIONS.map(f => (
            <div key={f.key} onClick={() => { set('fish', f.key); setTimeout(() => goTo(1), 150); }} style={{ borderRadius: '12px', padding: '12px 14px', cursor: 'pointer', border: `1.5px solid ${state.fish === f.key ? '#00e5c7' : '#1e3a5f'}`, background: state.fish === f.key ? 'rgba(0,229,199,0.06)' : '#152a4f', transition: 'all 0.15s' }}>
              <div style={{ fontWeight: '600', fontSize: '14px', marginBottom: '2px' }}>{f.label}</div>
              <div style={{ fontSize: '12px', color: '#7a8ea6' }}>{f.desc}</div>
            </div>
          ))}
        </div>
        {onPlanTrip && (
          <button onClick={onPlanTrip} style={{ marginTop: '12px', background: 'transparent', border: 'none', color: '#5cc8e0', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>
            Fishing with someone who wants a different fish? Plan a trip for both of you →
          </button>
        )}
      </div>
      <ErrorMsg />
      <button style={st.nextBtn} onClick={goNext}>NEXT: MY REEL →</button>
    </div>
  );

  // ── SCREEN 1: Reel Type ───────────────────────────────────────────────────

  const Screen1 = () => (
    <div>
      <div style={st.card}>
        <div style={st.stepLabel}>Step 2 of {TOTAL}</div>
        <div style={st.heading}>What Kind of Reel?</div>
        <div style={st.muted}>Helps us recommend lures you can actually throw. Skip if you're not sure.</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {REEL_OPTIONS.map(r => (
            <div key={r.key} onClick={() => set('reel', r.key)} style={{ borderRadius: '12px', padding: '12px 14px', cursor: 'pointer', border: `1.5px solid ${state.reel === r.key ? '#00e5c7' : '#1e3a5f'}`, background: state.reel === r.key ? 'rgba(0,229,199,0.06)' : '#152a4f', transition: 'all 0.15s' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '2px' }}>
                <span style={{ fontSize: '18px' }}>{r.icon}</span>
                <span style={{ fontWeight: '600', fontSize: '14px' }}>{r.label}</span>
              </div>
              <div style={{ fontSize: '12px', color: '#7a8ea6', marginBottom: '3px' }}>{r.desc}</div>
              <div style={{ fontSize: '11px', color: '#5cc8e0' }}>Best for: {r.bestFor}</div>
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => { set('reel', null); goTo(2); }} style={st.skipBtn}>Skip — not sure what I have →</button>
      {state.reel && <button style={st.nextBtn} onClick={goNext}>NEXT: TIME OF DAY →</button>}
      {!state.reel && <button style={{ ...st.nextBtn, background: '#1e3a5f', color: '#7a8ea6' }} onClick={() => goTo(2)}>NEXT →</button>}
    </div>
  );

  // ── SCREEN 2: Time of Day ─────────────────────────────────────────────────

  const Screen2 = () => (
    <div>
      <div style={st.card}>
        <div style={st.stepLabel}>Step 3 of {TOTAL}</div>
        <div style={st.heading}>What Time Are You Going?</div>

        {/* Best times: built from today's real sunrise and sunset */}
        <div style={{ background: 'rgba(0,229,199,0.06)', border: '1px solid rgba(0,229,199,0.15)', borderRadius: '10px', padding: '10px 14px', marginBottom: '14px' }}>
          <div style={{ fontSize: '11px', fontWeight: '600', color: '#00e5c7', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '1px' }}>🎯 Best Times Today</div>
          <div style={{ fontSize: '12px', color: '#e8f0f8', padding: '3px 0' }}>🌅 Dawn {fmtRange(slots.ranges.dawn)}{slots.sun ? ` · sunrise ${fmtTime(slots.sun.sunrise)}` : ''}</div>
          <div style={{ fontSize: '12px', color: '#e8f0f8', padding: '3px 0' }}>🌇 Evening {fmtRange(slots.ranges.evening)}{slots.sun ? ` · sunset ${fmtTime(slots.sun.sunset)}` : ''}</div>
          <div style={{ fontSize: '11px', color: '#7a8ea6', marginTop: '6px', lineHeight: '1.5' }}>
            Most fish feed hardest in the low light around sunrise and sunset. Overcast days stretch those windows. {moonPhase.icon} {moonPhase.tip}
            {slots.approximate && <><br />Times are approximate until we know where you're fishing.</>}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <Pill groupKey="time" val="dawn"      label={`🌅 Dawn (${fmtRange(slots.ranges.dawn)}) ⭐`} />
          <Pill groupKey="time" val="morning"   label={`☀️ Morning (${fmtRange(slots.ranges.morning)})`} />
          <Pill groupKey="time" val="midday"    label={`🌞 Midday (${fmtRange(slots.ranges.midday)})`} />
          {slots.ranges.afternoon[1] > slots.ranges.afternoon[0] && <Pill groupKey="time" val="afternoon" label={`🌤️ Afternoon (${fmtRange(slots.ranges.afternoon)})`} />}
          <Pill groupKey="time" val="evening"   label={`🌇 Evening (${fmtRange(slots.ranges.evening)}) ⭐`} />
          <Pill groupKey="time" val="night"     label={`🌙 Night (${fmtRange(slots.ranges.night)})`} />
        </div>
      </div>
      <ErrorMsg />
      <button style={st.nextBtn} onClick={goNext}>NEXT: CONDITIONS →</button>
    </div>
  );

  // ── SCREEN 3: Conditions ──────────────────────────────────────────────────

  const Screen3 = () => {
    const windTip = getWindDirectionTip(state.wind);
    return (
      <div>
        <div style={st.card}>
          <div style={st.stepLabel}>Step 4 of {TOTAL}</div>
          <div style={st.heading}>What Are the Conditions?</div>
          <div style={{ background: 'rgba(0,229,199,0.06)', border: '1px solid rgba(0,229,199,0.2)', borderRadius: '10px', padding: '10px 14px', fontSize: '13px', color: '#5cc8e0', marginBottom: '14px', lineHeight: '1.5' }}>
            <strong style={{ color: '#00e5c7' }}>Don't know yet?</strong> Auto-fill from weather or skip to get a seasonal recommendation.
          </div>

          <button onClick={loadWeather} disabled={weatherLoading} style={{ width: '100%', padding: '10px', background: 'rgba(0,229,199,0.08)', border: '1.5px solid #00e5c7', borderRadius: '10px', color: '#00e5c7', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            {weatherLoading ? <RefreshCw size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Cloud size={14} />}
            {weatherLoading ? 'Getting Weather...' : 'Auto-Fill from My Location'}
          </button>
          {weatherStatus && <div style={{ fontSize: '12px', color: '#00e5c7', textAlign: 'center', marginBottom: '8px' }}>{weatherStatus}</div>}
          {weatherLoaded && <div style={{ background: 'rgba(0,229,199,0.06)', border: '1px solid rgba(0,229,199,0.2)', borderRadius: '8px', padding: '10px', fontSize: '12px', color: '#00e5c7', marginBottom: '14px' }}>{weatherLoaded}<br /><span style={{ color: '#7a8ea6' }}>Sky, temperature, wind and pressure are filled in for you. Set water color yourself: weather can't tell clarity.</span></div>}

          <div style={{ marginBottom: '14px' }}>
            <div style={{ ...st.sectionLabel, display: 'flex', alignItems: 'center', gap: '6px' }}><Cloud size={13} /> Sky</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Pill groupKey="sky" val="sunny" label="☀️ Sunny" />
              <Pill groupKey="sky" val="partly" label="⛅ Partly Cloudy" />
              <Pill groupKey="sky" val="overcast" label="☁️ Overcast" />
              <Pill groupKey="sky" val="rainy" label="🌧️ Rainy" />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <div style={{ ...st.sectionLabel, display: 'flex', alignItems: 'center', gap: '6px' }}><Droplets size={13} /> Water Color</div>
            <div style={{ fontSize: '12px', color: '#7a8ea6', marginBottom: '8px' }}>Clear = see bottom in 3ft. Stained = tea-colored. Murky = can't see your hand. Green = algae bloom.</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Pill groupKey="water" val="clear" label="🔵 Clear" />
              <Pill groupKey="water" val="stained" label="🟤 Stained" />
              <Pill groupKey="water" val="murky" label="⚫ Murky" />
              <Pill groupKey="water" val="green" label="🟢 Green / Algae" />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <div style={{ ...st.sectionLabel, display: 'flex', alignItems: 'center', gap: '6px' }}><Thermometer size={13} /> Air Temp</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Pill groupKey="temp" val="cold" label="🧊 Cold (<45°F)" />
              <Pill groupKey="temp" val="cool" label="🌊 Cool (45–60°F)" />
              <Pill groupKey="temp" val="warm" label="🔆 Warm (60°F+)" />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <div style={{ ...st.sectionLabel, display: 'flex', alignItems: 'center', gap: '6px' }}><Wind size={13} /> Wind</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
              <Pill groupKey="wind" val="calm" label="😌 Calm" />
              <Pill groupKey="wind" val="light" label="🍃 Light Breeze" />
              <Pill groupKey="wind" val="strong" label="💨 Windy" />
            </div>
            {windTip && state.wind && (
              <div style={{ background: 'rgba(92,200,224,0.08)', border: '1px solid rgba(92,200,224,0.2)', borderRadius: '8px', padding: '8px 12px', fontSize: '12px', color: '#5cc8e0', lineHeight: '1.4' }}>
                💡 {windTip.tip}
              </div>
            )}
          </div>

          <div>
            <div style={st.sectionLabel}>📊 Barometric Pressure <span style={{ fontWeight: '400', textTransform: 'none', letterSpacing: '0', color: '#5cc8e0', fontSize: '11px' }}>— optional, filled in from the weather</span></div>
            <div style={{ fontSize: '12px', color: '#7a8ea6', marginBottom: '8px' }}>Air pressure changing before and after a storm changes how fish bite. You don't need to know it: we fill it in from the weather, and if it's blank the plan still works.</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <Pill groupKey="pressure" val="falling" label="📉 Falling — fish feeding hard" />
              <Pill groupKey="pressure" val="steady_low" label="🫧 Low — fish sluggish" />
              <Pill groupKey="pressure" val="rising" label="📈 Rising — fish going deep" />
              <Pill groupKey="pressure" val="steady_high" label="🔵 High/Stable — normal" />
            </div>
          </div>
        </div>
        <button onClick={() => { setState(s => ({ ...s, sky: null, water: null, temp: null, wind: null, pressure: null })); goTo(screen + 1); }} style={st.skipBtn}>Skip all — give me a seasonal recommendation →</button>
        <button style={st.nextBtn} onClick={goNext}>NEXT: RECENT WEATHER →</button>
      </div>
    );
  };

  // ── SCREEN 4: Recent Weather ──────────────────────────────────────────────

  const Screen4 = () => (
    <div>
      <div style={st.card}>
        <div style={st.stepLabel}>Step 5 of {TOTAL} — Optional</div>
        <div style={st.heading}>Did Anything Happen Recently?</div>
        <div style={{ background: 'rgba(26,107,138,0.15)', border: '1px solid #1a6b8a', borderRadius: '10px', padding: '10px 14px', fontSize: '12px', color: '#5cc8e0', marginBottom: '14px', lineHeight: '1.5' }}>
          What happened in the last 1–3 days affects where fish are holding and what they'll bite. Select all that apply.
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {RECENT_WEATHER_OPTIONS.map(opt => (
            <div key={opt.key} onClick={() => toggleRW(opt.key)} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', borderRadius: '12px', padding: '12px 14px', cursor: 'pointer', border: `1.5px solid ${state.recentWeather.includes(opt.key) ? '#c0c8d8' : '#1e3a5f'}`, background: state.recentWeather.includes(opt.key) ? 'rgba(192,200,216,0.06)' : '#152a4f', transition: 'all 0.15s' }}>
              <span style={{ fontSize: '20px', flexShrink: 0 }}>{opt.icon}</span>
              <div>
                <div style={{ fontWeight: '600', fontSize: '13px', marginBottom: '2px' }}>{opt.label}</div>
                <div style={{ fontSize: '11px', color: '#7a8ea6', lineHeight: '1.4' }}>{opt.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => { setState(s => ({ ...s, recentWeather: [] })); goTo(5); }} style={st.skipBtn}>Skip — nothing notable happened →</button>
      <button style={st.nextBtn} onClick={() => goTo(5)}>NEXT: PICK YOUR SPOT →</button>
    </div>
  );

  // ── SCREEN 5: Location (optional) ────────────────────────────────────────

  const Screen5 = () => {
    const regionKeys = [...new Set(waterBodies.map(w => w.region))].filter(Boolean);
    const currentRegion = activeRegion || regionKeys[0];
    const discoverUrl = userLat && userLon
      ? `https://www.google.com/maps/search/fishing+lake+pond/@${userLat},${userLon},12z/data=!3m1!1e3`
      : `https://www.google.com/maps/search/fishing+lake+near+me`;
    // St. Louis favorites: shown open when the angler is near St. Louis, tucked behind a
    // toggle when we don't know where they are, and hidden when they're clearly elsewhere.
    const STL = { lat: 38.627, lon: -90.199 };
    const knownLocation = userLat !== null && userLon !== null;
    const nearStl = knownLocation && calcDistance(userLat, userLon, STL.lat, STL.lon) < 100;
    const stlOpen = nearStl || showStlFavorites;

    return (
      <div>
        <div style={st.card}>
          <div style={st.stepLabel}>Step 6 of {TOTAL} — Optional</div>
          <div style={st.heading}>Where Are You Fishing?</div>
          <div style={st.muted}>Skip this and we'll give a general game plan based on your conditions. Pick a spot for specific tips on where to cast.</div>

          {/* GPS */}
          <button onClick={findNearMe} disabled={gpsLoading} style={{ width: '100%', padding: '13px', background: 'rgba(0,229,199,0.1)', border: '1.5px solid #00e5c7', borderRadius: '12px', color: '#00e5c7', fontSize: '14px', fontWeight: '600', cursor: 'pointer', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            {gpsLoading ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} /> Searching the national water map…</> : <><Navigation size={16} /> Find Water Near Me</>}
          </button>
          {gpsError && <div style={{ color: '#e05c5c', fontSize: '12px', marginBottom: '8px' }}>{gpsError}</div>}

          {/* City search */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <input
              type="text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
              value={cityInput}
              onChange={e => setCityInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchByCity()}
              placeholder="Search any U.S. city, town, or ZIP"
              style={st.input}
            />
            <button onClick={searchByCity} disabled={cityLoading} style={{ padding: '10px 14px', background: '#152a4f', border: '1px solid #1e3a5f', borderRadius: '10px', color: '#00e5c7', cursor: 'pointer', flexShrink: 0 }}>
              {cityLoading ? '...' : <Search size={16} />}
            </button>
          </div>
          {cityError && <div style={{ color: '#e05c5c', fontSize: '12px', marginBottom: '8px' }}>{cityError}</div>}

          {/* Satellite map link */}
          <a href={discoverUrl} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#5cc8e0', textDecoration: 'none', marginBottom: '14px' }}>
            <ExternalLink size={13} /> Explore all water on satellite map →
          </a>

          {/* Nearby results */}
          {gpsUsed && nearbyResults.length > 0 && (
            <div style={{ marginBottom: '12px' }}>
              <div style={st.sectionLabel}>{nearbyResults.length} lakes and ponds near you · tap one to pick it</div>
              {nearbyResults.map((w, i) => <WaterCard key={i} w={w} />)}
            </div>
          )}

          {gpsUsed && nearbyResults.length === 0 && (
            <div style={{ background: 'rgba(26,107,138,0.1)', border: '1px solid #1a6b8a', borderRadius: '10px', padding: '12px 14px', marginBottom: '12px' }}>
              <div style={{ fontSize: '13px', color: '#5cc8e0', marginBottom: '8px' }}>No spots from our own list near there yet — but there's definitely water out there.</div>
              {onOpenRecon && (
                <button onClick={() => onOpenRecon(state)} style={{ width: '100%', padding: '11px', background: 'rgba(0,229,199,0.1)', border: '1.5px solid #00e5c7', borderRadius: '10px', color: '#00e5c7', fontSize: '13px', fontWeight: '600', cursor: 'pointer', marginBottom: '8px' }}>
                  Open the Recon map — every lake and pond near you
                </button>
              )}
              <a href={discoverUrl} target="_blank" rel="noreferrer" style={{ fontSize: '13px', color: '#00e5c7', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '5px', textDecoration: 'none' }}>
                <ExternalLink size={13} /> Find it on Google Maps satellite
              </a>
            </div>
          )}

          {/* STL favorites */}
          {waterBodies.length > 0 && !stlOpen && !(knownLocation && !nearStl) && (
            <button onClick={() => setShowStlFavorites(true)} style={{ background: 'transparent', border: 'none', color: '#7a8ea6', fontSize: '12px', cursor: 'pointer', padding: '4px 0', textDecoration: 'underline' }}>
              Fishing near St. Louis? Show our St. Louis area favorites
            </button>
          )}
          {waterBodies.length > 0 && stlOpen && (
            <div>
              <div style={st.sectionLabel}>St. Louis Area Favorites</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '10px' }}>
                {regionKeys.map(r => (
                  <button key={r} onClick={() => setActiveRegion(r)} style={{ padding: '5px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: '600', cursor: 'pointer', border: `1.5px solid ${currentRegion === r ? '#00e5c7' : '#1e3a5f'}`, background: currentRegion === r ? 'rgba(0,229,199,0.1)' : '#152a4f', color: currentRegion === r ? '#00e5c7' : '#7a8ea6' }}>
                    {REGION_LABELS[r] || r}
                  </button>
                ))}
              </div>
              {waterBodies.filter(w => w.region === currentRegion).map(w => (
                <WaterCard key={w.key} w={{ key: w.key, name: w.name, location: w.location, lat: w.latitude, lon: w.longitude, species: w.species, type: w.type }} />
              ))}
            </div>
          )}

          {/* My saved spots */}
          {customLakes.length > 0 && (
            <div style={{ marginTop: '12px' }}>
              <div style={st.sectionLabel}>⭐ My Saved Spots</div>
              {customLakes.map(l => <WaterCard key={l.id} w={{ key: l.id, name: l.name, location: l.location, lat: null, lon: null, species: [], type: l.type }} />)}
            </div>
          )}
        </div>

        {/* Skip = general game plan */}
        <button onClick={() => { if (onComplete) onComplete({ ...state, loc: null, locName: null }); }} style={st.skipBtn}>
          Skip — just give me the game plan →
        </button>

        <button style={st.nextBtn} onClick={() => { if (onComplete) onComplete(state); }}>
          GET MY GAME PLAN →
        </button>
      </div>
    );
  };

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", color: '#e8f0f8' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        input::placeholder { color: #3a5070; }
        input:focus { border-color: #00e5c7 !important; }
      `}</style>
      <WizardNav />
      {/* Screens are called as functions (not <ScreenN />) so the city input is not remounted on every keystroke. */}
      {screen === 0 && Screen0()}
      {screen === 1 && Screen1()}
      {screen === 2 && Screen2()}
      {screen === 3 && Screen3()}
      {screen === 4 && Screen4()}
      {screen === 5 && Screen5()}
    </div>
  );
}
