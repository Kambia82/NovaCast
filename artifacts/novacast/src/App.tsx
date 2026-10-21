import { useState, useEffect, useCallback, useRef } from 'react';
import NovaCastWizard from './NovaCastWizard';
import NovaCastReference from './NovaCastReference';
import NovaCastTacklebox from './NovaCastTacklebox';
import NovaCastRecon from './NovaCastRecon';
import type { ReconSelection } from './NovaCastRecon';
import NovaCastCatchLog from './NovaCastCatchLog';
import ConditionsPanel from './ConditionsPanel';

import { fetchWaterBodies, fetchAdminLakes, fetchCustomLakes, deleteAdminLake as deleteAdminLakeRecord } from './services/database';
import type { WaterBodyRecord, AdminLakeRecord, CustomLakeRecord } from './services/database';
import {
  getFishMovement,
  applyRecentWeatherToDepth,
  getRecentWeatherImpact,
  getBarometricImpact,
  getGeneralBestRecommendation,
  getSpots,
  getLures,
  getColors,
  getWalmart,
  getProTip,
  getCustomSpots,
  DEFAULT_SPOTS,
  TOOLTIPS,
  KNOT_GUIDES,
} from './data/recommendations';
import { REGION_LABELS, TYPE_LABELS } from './data/waterBodies';
import type { Spot, Lure, ColorRec, WalmartItem } from './data/recommendations';
import { getFishingIntelligence, buildFishingContext } from './services/ai';
import type { FishingInsight, CtxObservations } from './services/ai';
import NovaCastOnTheBank from './NovaCastOnTheBank';
import NovaCastStarterKit from './NovaCastStarterKit';
import { getCatchLogStore } from './services/catchLog';
import type { CatchRecord } from './services/catchLog';
import { useAuth } from './hooks/useAuth';
import { useEntitlements } from './hooks/useEntitlements';
import { isStaff } from './services/entitlements';
import { getSpecies } from './data/species';
import { getUserDataStore, migrateGuestDataToAccount, EMPTY_TACKLEBOX } from './services/userData';
import type { Tacklebox } from './services/userData';
import { getGearOffers } from './services/retail';
import type { GearItemResult } from './services/retail';
import { getPosition, locationAlreadyGranted } from './lib/geo';
import type { Coords } from './lib/geo';
import { isNative } from './lib/platform';
import { getForecast } from './services/forecast';
import type { ForecastResult } from './services/forecast';
import BottomNav from './components/nc/BottomNav';
import type { NavKey } from './components/nc/BottomNav';
import WeatherIcon, { skyToOwmId } from './components/nc/WeatherIcon';
import { LureTile } from './components/nc/LureIcon';
import { buildLakeSnapshot } from './services/lakeSnapshot';
import type { LakeSnapshot } from './services/lakeSnapshot';
import NovaCastLakeSnapshot from './NovaCastLakeSnapshot';
import NovaCastLearnLink from './NovaCastLearnLink';
import type { LearnTarget } from './lib/learnLink';
import {
  Navigation, Trash2, Droplets, Wind, Heart, MapPin, BookOpen, Info, Fish,
  ChevronLeft, ChevronRight, Clock, FileText, ShoppingCart, Sparkles, ExternalLink,
  Gauge, Sunrise, Moon, CalendarDays, WifiOff, RefreshCw, LocateFixed, CloudOff,
} from 'lucide-react';


type WaterBodyRow = WaterBodyRecord;
type CustomLakeRow = CustomLakeRecord;
type AdminLakeRow = AdminLakeRecord;

interface WizardState {
  loc: string | null; locName: string | null; locLat: number | null; locLon: number | null;
  time: string | null; sky: string | null; water: string | null; temp: string | null;
  wind: string | null; pressure: string | null; fish: string | null; reel: string | null;
  recentWeather: string[];
}

type AppView = 'discovery' | 'wizard' | 'workspace' | 'recon' | 'walmartrun' | 'catchlog' | 'onthebank' | 'forecast';
type WorkspaceTab = 'recommendations' | 'learn' | 'tacklebox';

const MONTH = new Date().getMonth();
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const currentMonth = MONTH_NAMES[MONTH];

function getMonthBanner() {
  if (MONTH >= 3 && MONTH <= 4) return 'Spawn season is on. Bass and crappie are moving shallow — one of the best times to get out.';
  if (MONTH === 5) return 'Post-spawn bass are hungry and feeding again. Great topwater month.';
  if (MONTH >= 6 && MONTH <= 8) return 'Summer patterns: early morning and evening are your best windows. Fish deep during midday heat.';
  if (MONTH >= 9 && MONTH <= 10) return 'Fall feed is on. Bass and crappie are aggressively feeding before winter.';
  if (MONTH >= 11 || MONTH <= 1) return 'Slow and deep — winter fishing means slow presentations in the deepest water. Fish are lethargic but catchable.';
  return 'Good fishing conditions. Check conditions and pick your spot.';
}

const WEATHER_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY as string | undefined;

const toRad = (d: number) => d * Math.PI / 180;
function distMi(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 3959; const dLat = toRad(lat2 - lat1); const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

interface HereState {
  status: 'idle' | 'locating' | 'loading' | 'ready' | 'error';
  coords: Coords | null;
  snapshot: LakeSnapshot | null;
  error: string | null;
  updatedAt: number | null;
}

function fmtClock(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export default function App() {
  const [view, setView] = useState<AppView>('discovery');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('recommendations');
  const [state, setState] = useState<WizardState>({
    loc: null, locName: null, locLat: null, locLon: null, time: null, sky: null, reel: null,
    water: null, temp: null, wind: null, pressure: null, fish: null, recentWeather: [],
  });
  const [waterBodies, setWaterBodies] = useState<WaterBodyRow[]>([]);
  const [customLakes, setCustomLakes] = useState<CustomLakeRow[]>([]);
  const [adminLakes, setAdminLakes] = useState<AdminLakeRow[]>([]);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminMsg, setAdminMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [adminForm, setAdminForm] = useState({ name: '', location: '', region: '', type: '', species: '', spot1: '', spot2: '', spot3: '', regs: '', notes: '' });
  const [tacklebox, setTacklebox] = useState<Tacklebox>(() => {
    // Instant guest load from localStorage so there's no first-paint flash;
    // the store effect below reconciles with the account when signed in.
    try { const s = localStorage.getItem('novacast_tacklebox'); return s ? { ...EMPTY_TACKLEBOX, ...JSON.parse(s) } : EMPTY_TACKLEBOX; } catch { return EMPTY_TACKLEBOX; }
  });
  const tackleboxLoadedRef = useRef(false);
  const [tooltipOpen, setTooltipOpen] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherLoaded, setWeatherLoaded] = useState('');
  const [insight, setInsight] = useState<FishingInsight | null>(null);
  const [insightLoading, setInsightLoading] = useState(false);
  const [snapshot, setSnapshot] = useState<LakeSnapshot | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const [catches, setCatches] = useState<CatchRecord[]>([]);
  const [observations, setObservations] = useState<CtxObservations>({});
  const [catchLogOrigin, setCatchLogOrigin] = useState<AppView>('discovery');
  const [gearResults, setGearResults] = useState<GearItemResult[]>([]);
  const [gearLoading, setGearLoading] = useState(false);
  const [gearChecked, setGearChecked] = useState<Set<string>>(new Set());
  const [shopMode, setShopMode] = useState<'list' | 'starter'>('list');
  const [learnTarget, setLearnTarget] = useState<LearnTarget | null>(null);
  const [here, setHere] = useState<HereState>({ status: 'idle', coords: null, snapshot: null, error: null, updatedAt: null });
  const [hereInsight, setHereInsight] = useState<FishingInsight | null>(null);
  const [forecastTarget, setForecastTarget] = useState<{ name: string; lat: number; lon: number } | null>(null);
  const [forecastOrigin, setForecastOrigin] = useState<AppView>('discovery');
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [forecastLoading, setForecastLoading] = useState(false);
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  const auth = useAuth();
  const { entitlements } = useEntitlements();
  const userDataStore = getUserDataStore(auth.user?.uid);
  const catchStore = getCatchLogStore(auth.user?.uid);

  const openCatchLog = useCallback(() => {
    setCatchLogOrigin(view === 'catchlog' ? catchLogOrigin : view);
    setView('catchlog');
  }, [view, catchLogOrigin]);

  // Contextual learning (blueprint: recommendation -> "Learn this technique"
  // without losing fishing context). Learning lives inside the workspace tab
  // bar, so this switches there; the angler's water/conditions stay in `state`
  // untouched and Game Plan is one tap back via the tab bar.
  const openLearn = useCallback((target: LearnTarget) => {
    setLearnTarget(target);
    setView('workspace');
    setActiveTab('learn');
  }, []);

  const loadCatches = useCallback(() => {
    catchStore.list().then(setCatches).catch(() => setCatches([]));
  }, [catchStore]);

  useEffect(() => {
    loadWaterBodies(); loadCustomLakes(); loadAdminLakes();
    if (window.location.hash === '#admin') setShowAdmin(true);
    const handler = () => { if (window.location.hash === '#admin') setShowAdmin(true); };
    window.addEventListener('hashchange', handler);
    if (window.location.hash === '#workspace') {
      setState(prev => ({ ...prev, locName: 'Meramec River', fish: 'bass', time: 'morning', sky: 'partly', water: 'stained', temp: 'warm' }));
      setView('workspace');
    }
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  // Load the Tacklebox + catches from whichever store matches the auth state.
  // On first sign-in, migrate the guest's device data into the account first.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const uid = auth.user?.uid;
      if (uid) {
        try { await migrateGuestDataToAccount(uid); } catch { /* keep going with guest data */ }
      }
      const store = getUserDataStore(uid);
      const tb = await store.getTacklebox();
      if (!cancelled) { setTacklebox(tb); tackleboxLoadedRef.current = true; }
      loadCatches();
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.user?.uid]);

  // Persist Tacklebox changes to the active store (skip the initial hydrate).
  useEffect(() => {
    if (!tackleboxLoadedRef.current) { tackleboxLoadedRef.current = true; return; }
    void userDataStore.setTacklebox(tacklebox);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tacklebox]);

  const toggleTacklebox = (category: 'lures' | 'colors' | 'walmart', item: string) => {
    setTacklebox(prev => {
      const list = prev[category];
      return { ...prev, [category]: list.includes(item) ? list.filter(i => i !== item) : [...list, item] };
    });
  };

  const loadWaterBodies = async () => { const data = await fetchWaterBodies(); setWaterBodies(data); };
  const loadCustomLakes = async () => { const data = await fetchCustomLakes(); setCustomLakes(data); };
  const loadAdminLakes = async () => { const data = await fetchAdminLakes(); setAdminLakes(data); };

  // Keep the catch cache fresh for the fishing-intelligence layer: reload
  // whenever we're not sitting in the Catch Log itself (i.e. after add/edit).
  useEffect(() => { if (view !== 'catchlog') loadCatches(); }, [view, loadCatches]);

  const resetAll = () => {
    setState({ loc: null, locName: null, locLat: null, locLon: null, time: null, sky: null, water: null, temp: null, wind: null, pressure: null, fish: null, reel: null, recentWeather: [] });
    setView('discovery');
    setActiveTab('recommendations');
    setWeatherLoaded('');
    setInsight(null);
    setSnapshot(null);
    setObservations({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setCondition = useCallback((key: string, value: string | null) => {
    setState(prev => ({ ...prev, [key]: value } as WizardState));
  }, []);

  const loadWeather = useCallback(async () => {
    setWeatherLoading(true); setWeatherLoaded('');
    try {
      const pos = await getPosition();
      if (!WEATHER_KEY) throw new Error("Live weather isn't configured in this build. Fill in conditions manually.");
      let data: any;
      try {
        const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&appid=${WEATHER_KEY}&units=imperial`);
        data = await res.json();
      } catch {
        throw new Error("Couldn't reach the weather service. Check your connection, or fill in manually.");
      }
      if (String(data?.cod) !== '200') throw new Error(`The weather service returned an error${data?.message ? ` (${data.message})` : ''}. Fill in manually.`);
      const tempF = Math.round(data.main.temp), windMph = Math.round(data.wind.speed);
      const cloudPct = data.clouds.all, wId = data.weather[0].id, pressureHpa = data.main.pressure;
      let sky: string;
      if (wId >= 200 && wId < 600) sky = 'rainy';
      else if (cloudPct >= 80) sky = 'overcast';
      else if (cloudPct >= 30) sky = 'partly';
      else sky = 'sunny';
      const temp = tempF < 45 ? 'cold' : tempF < 60 ? 'cool' : 'warm';
      const wind = windMph <= 5 ? 'calm' : windMph <= 14 ? 'light' : 'strong';
      // One reading is a LEVEL, never a trend — 'falling'/'rising' are only
      // ever the angler's own report (same rule as lakeSnapshot/build.ts).
      const pressure = pressureHpa < 1013 ? 'steady_low' : 'steady_high';
      setState(s => ({ ...s, sky, temp, wind, pressure }));
      const skyL: Record<string,string> = { sunny: 'Sunny', partly: 'Partly Cloudy', overcast: 'Overcast', rainy: 'Rainy' };
      const windL: Record<string,string> = { calm: 'Calm', light: 'Light Breeze', strong: 'Windy' };
      setWeatherLoaded(`${data.name} — ${tempF}°F · ${skyL[sky]} · ${windL[wind]}`);
    } catch (err) {
      setWeatherLoaded(err instanceof Error && err.message ? err.message : "Couldn't load weather. Fill in manually.");
    }
    setWeatherLoading(false);
  }, []);

  // Zero-friction "On the Bank" mode: no manual conditions form.
  // Auto-detects time of day, snaps to nearest saved water body if within 5mi,
  // auto-pulls weather, and drops straight into recommendations.
  const startOnTheBank = useCallback(() => {
    const hour = new Date().getHours();
    const time = hour < 11 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
    setState(prev => ({ ...prev, time, locName: prev.locName || 'Your Current Spot' }));
    setObservations({});
    setView('onthebank');
    setActiveTab('recommendations');

    getPosition().then((pos) => {
      const { latitude, longitude } = pos.coords;
      const nearest = waterBodies
        .filter(w => w.latitude && w.longitude)
        .map(w => ({ w, dist: distMi(latitude, longitude, w.latitude as number, w.longitude as number) }))
        .sort((a, b) => a.dist - b.dist)[0];

      setState(prev => ({
        ...prev,
        locLat: latitude,
        locLon: longitude,
        loc: nearest && nearest.dist < 5 ? nearest.w.key : null,
        locName: nearest && nearest.dist < 5 ? nearest.w.name : 'Your Current Spot',
      }));
      loadWeather();
    }).catch((err) => { setWeatherLoaded(err instanceof Error ? err.message : "Couldn't get your location."); });
  }, [waterBodies, loadWeather]);

  // ── CONDITIONS HERE (home dashboard) ────────────────────────────────
  // The angler's current location → the same Lake Snapshot model the Game
  // Plan uses (real weather when a key exists, computed sun/moon/season
  // always). Only loaded on tap, or automatically when location permission
  // was already granted earlier — opening the app never triggers a prompt.
  const loadHere = useCallback(async () => {
    setHere(h => ({ ...h, status: 'locating', error: null }));
    let coords: Coords;
    try {
      const pos = await getPosition();
      coords = { lat: pos.coords.latitude, lon: pos.coords.longitude };
    } catch (err) {
      setHere(h => ({ ...h, status: 'error', error: err instanceof Error ? err.message : "Couldn't get your location." }));
      return;
    }
    setHere(h => ({ ...h, status: 'loading', coords }));
    try {
      const snap = await buildLakeSnapshot({
        water: { name: null, type: null, areaAcres: null, curatedKey: null, lat: coords.lat, lon: coords.lon, species: [], specialRegs: null, source: 'manual' },
        weatherApiKey: WEATHER_KEY,
      });
      setHere({ status: 'ready', coords, snapshot: snap, error: null, updatedAt: Date.now() });
    } catch {
      setHere(h => ({ ...h, status: 'error', error: "Couldn't build current conditions. Try again." }));
    }
  }, []);

  useEffect(() => {
    locationAlreadyGranted().then(ok => { if (ok) void loadHere(); });
  }, [loadHere]);

  // Fishing intelligence for "right here, right now" — same provider seam as
  // Game Plan, fed only with what is actually known (snapshot-derived enums).
  useEffect(() => {
    if (!here.snapshot) { setHereInsight(null); return; }
    let cancelled = false;
    const d = here.snapshot.derived;
    const ctx = buildFishingContext({
      snapshot: here.snapshot,
      conditions: {
        fish: null, time: d.timeOfDay, sky: d.sky, water: null,
        temp: d.temp, wind: d.wind, pressure: d.pressure, recentWeather: [],
      },
      observations: {},
      tackle: tacklebox.lures,
      catches,
    });
    getFishingIntelligence(ctx)
      .then(res => { if (!cancelled) setHereInsight(res); })
      .catch(() => { if (!cancelled) setHereInsight(null); });
    return () => { cancelled = true; };
  }, [here.snapshot, tacklebox.lures, catches]);

  const nearestKnownWater = (() => {
    if (!here.coords) return null;
    const best = waterBodies
      .filter(w => w.latitude && w.longitude)
      .map(w => ({ w, dist: distMi(here.coords!.lat, here.coords!.lon, w.latitude as number, w.longitude as number) }))
      .sort((a, b) => a.dist - b.dist)[0];
    return best && best.dist <= 30 ? best : null;
  })();

  // "Plan here": carry the dashboard's location + measured conditions into
  // Game Plan (snapshot-derived values only; nothing filled in that isn't known).
  const planFromHere = () => {
    if (!here.coords) return;
    const d = here.snapshot?.derived;
    const near = nearestKnownWater && nearestKnownWater.dist < 5 ? nearestKnownWater.w : null;
    setState(prev => ({
      ...prev,
      loc: near ? near.key : null,
      locName: near ? near.name : (here.snapshot?.weather.place || 'Your Current Spot'),
      locLat: here.coords!.lat,
      locLon: here.coords!.lon,
      time: d?.timeOfDay ?? prev.time,
      sky: d?.sky ?? prev.sky,
      temp: d?.temp ?? prev.temp,
      wind: d?.wind ?? prev.wind,
      pressure: d?.pressure ?? prev.pressure,
    }));
    setInsight(null);
    setSnapshot(null);
    setView('workspace');
    setActiveTab('recommendations');
    window.scrollTo({ top: 0 });
  };

  // ── FORECAST ────────────────────────────────────────────────────────
  const openForecast = (target: { name: string; lat: number; lon: number }) => {
    setForecastTarget(target);
    setForecastOrigin(view === 'forecast' ? forecastOrigin : view);
    setView('forecast');
    window.scrollTo({ top: 0 });
  };

  const loadForecast = useCallback(() => {
    if (!forecastTarget) return;
    setForecastLoading(true);
    getForecast(forecastTarget.lat, forecastTarget.lon, WEATHER_KEY)
      .then(setForecast)
      .finally(() => setForecastLoading(false));
  }, [forecastTarget]);

  useEffect(() => { if (view === 'forecast') loadForecast(); }, [view, loadForecast]);

  // ── ANDROID SHELL (no-ops on the web) ───────────────────────────────
  // Hardware back walks back through NovaCast's own screens instead of
  // closing the app; resume refreshes stale "conditions here"; the status bar
  // uses light icons over the dark UI.
  const backRef = useRef<() => boolean>(() => false);
  backRef.current = () => {
    if (showAdmin) { setShowAdmin(false); return true; }
    if (view === 'discovery') return false;
    if (view === 'catchlog') { setView(catchLogOrigin === 'catchlog' ? 'discovery' : catchLogOrigin); return true; }
    if (view === 'forecast') { setView(forecastOrigin === 'forecast' ? 'discovery' : forecastOrigin); return true; }
    setView('discovery');
    return true;
  };
  const resumeRef = useRef<() => void>(() => {});
  resumeRef.current = () => {
    if (view === 'discovery' && here.status === 'ready' && here.updatedAt && Date.now() - here.updatedAt > 15 * 60 * 1000) void loadHere();
  };

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => { window.removeEventListener('online', goOnline); window.removeEventListener('offline', goOffline); };
  }, []);

  useEffect(() => {
    if (!isNative) return;
    const handles: { remove: () => Promise<void> }[] = [];
    let disposed = false;
    (async () => {
      try {
        const { StatusBar, Style } = await import('@capacitor/status-bar');
        await StatusBar.setStyle({ style: Style.Dark });
      } catch { /* cosmetic only */ }
      try {
        const { App: CapApp } = await import('@capacitor/app');
        const back = await CapApp.addListener('backButton', () => {
          if (!backRef.current()) void CapApp.minimizeApp();
          else window.scrollTo({ top: 0 });
        });
        const resume = await CapApp.addListener('resume', () => resumeRef.current());
        if (disposed) { void back.remove(); void resume.remove(); } else handles.push(back, resume);
      } catch { /* plugin missing — the web behaviour still works */ }
    })();
    return () => { disposed = true; handles.forEach(h => void h.remove()); };
  }, []);

  // Recon → "Fish Here": carry the chosen waterbody into the workspace so the
  // rest of NovaCast (lake info, conditions, Game Plan) works off that water.
  const selectReconWater = useCallback((sel: ReconSelection) => {
    setState(prev => ({
      ...prev,
      loc: sel.curatedKey,
      locName: sel.name,
      locLat: sel.lat,
      locLon: sel.lon,
    }));
    setWeatherLoaded('');
    setInsight(null);
    setSnapshot(null);
    setView('workspace');
    setActiveTab('recommendations');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Admin access is the server-set role claim (services/entitlements), never a
  // password in the bundle. Firestore rules enforce the same claim on writes.
  const adminAuthed = isStaff(entitlements);
  const deleteAdminLake = async (id: string) => {
    try { await deleteAdminLakeRecord(id); setAdminMsg({ text: 'Deleted', type: 'success' }); }
    catch (e) { setAdminMsg({ text: `Delete failed: ${(e as Error)?.message ?? 'permission denied'}`, type: 'error' }); }
    loadAdminLakes();
  };

  const getLocSpots = (): Spot[] => {
    const dbBody = waterBodies.find(w => w.key === state.loc); if (dbBody?.spots && dbBody.spots.length > 0) return dbBody.spots;
    const adminBody = adminLakes.find(l => l.id === state.loc); if (adminBody?.spots && adminBody.spots.length > 0) return adminBody.spots;
    const custom = customLakes.find(l => l.id === state.loc); if (custom) return getCustomSpots(custom.type, custom.notes);
    return DEFAULT_SPOTS;
  };
  const getLocSpecialRegs = (): string | null => {
    const dbBody = waterBodies.find(w => w.key === state.loc); if (dbBody?.special_regs) return dbBody.special_regs;
    const adminBody = adminLakes.find(l => l.id === state.loc); if (adminBody?.special_regs) return adminBody.special_regs;
    return null;
  };
  const getLocCoords = (): { lat: number | null; lon: number | null } => {
    if (state.locLat && state.locLon) return { lat: state.locLat, lon: state.locLon };
    const dbBody = waterBodies.find(w => w.key === state.loc);
    if (dbBody?.latitude && dbBody?.longitude) return { lat: dbBody.latitude, lon: dbBody.longitude };
    return { lat: null, lon: null };
  };
  const getLocSpecies = (): string[] => {
    const dbBody = waterBodies.find(w => w.key === state.loc); if (dbBody?.species?.length) return dbBody.species;
    const adminBody = adminLakes.find(l => l.id === state.loc); if (adminBody?.species?.length) return adminBody.species;
    return [];
  };
  const getLocType = (): string | null => {
    const dbBody = waterBodies.find(w => w.key === state.loc);
    if (dbBody?.type) return dbBody.type;
    const adminBody = adminLakes.find(l => l.id === state.loc);
    return adminBody?.type ?? null;
  };

  // ── LAKE SNAPSHOT (environmental model) ─────────────────────────────
  // Built when a waterbody is in play. Represents measured/computed conditions
  // for that water (weather from OpenWeather when a key + coords exist, astro +
  // season computed locally). User-entered condition pills are merged in at the
  // fishing-intelligence layer, not here — this stays cache-friendly and keyed
  // to the water, not every pill toggle.
  useEffect(() => {
    const wantsSnapshot = view === 'workspace' || view === 'onthebank';
    if (!wantsSnapshot || (!state.locName && !state.loc)) { setSnapshot(null); return; }
    let cancelled = false;
    setSnapshotLoading(true);
    const dbBody = waterBodies.find(w => w.key === state.loc);
    const coords = getLocCoords();
    buildLakeSnapshot({
      water: {
        name: state.locName,
        type: getLocType(),
        areaAcres: null,
        curatedKey: dbBody ? dbBody.key : null,
        lat: coords.lat,
        lon: coords.lon,
        species: getLocSpecies(),
        specialRegs: getLocSpecialRegs(),
        source: dbBody ? 'curated' : 'manual',
      },
      weatherApiKey: WEATHER_KEY,
    })
      .then(res => { if (!cancelled) setSnapshot(res); })
      .catch(() => { if (!cancelled) setSnapshot(null); })
      .finally(() => { if (!cancelled) setSnapshotLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, state.loc, state.locName, state.locLat, state.locLon, waterBodies]);

  // ── NOVACAST READ (fishing-intelligence layer) ──────────────────────
  // Recomputed whenever the water, snapshot or conditions change. Provider
  // selection (local rules engine vs. optional hosted model) lives in
  // services/ai; the wide context is assembled by buildFishingContext.
  useEffect(() => {
    const wantsInsight = (view === 'workspace' && activeTab === 'recommendations') || view === 'onthebank';
    if (!wantsInsight) return;
    let cancelled = false;
    setInsightLoading(true);
    const ctx = buildFishingContext({
      snapshot,
      conditions: {
        fish: state.fish, time: state.time, sky: state.sky, water: state.water,
        temp: state.temp, wind: state.wind, pressure: state.pressure,
        recentWeather: state.recentWeather,
      },
      observations,
      tackle: tacklebox.lures,
      catches,
    });
    getFishingIntelligence(ctx)
      .then(res => { if (!cancelled) setInsight(res); })
      .catch(() => { if (!cancelled) setInsight(null); })
      .finally(() => { if (!cancelled) setInsightLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    view, activeTab, snapshot, state.loc, state.fish, state.time, state.sky,
    state.water, state.temp, state.wind, state.pressure, state.recentWeather,
    tacklebox.lures, catches, observations,
  ]);

  // ── WALMART RUN — real shopping list from tacklebox + seasonal picks ──
  const gearFromBox = [...tacklebox.walmart, ...tacklebox.lures];
  const gearShoppingTerms: string[] = gearFromBox.length > 0
    ? Array.from(new Set(gearFromBox))
    : getWalmart(state.fish || 'anything', state.water || 'stained', state.time || 'morning').map(w => w.name);

  useEffect(() => {
    if (view !== 'walmartrun') return;
    let cancelled = false;
    setGearLoading(true);
    getGearOffers(gearShoppingTerms.map(term => ({ term, category: 'lure' })))
      .then(res => { if (!cancelled) setGearResults(res); })
      .catch(() => { if (!cancelled) setGearResults([]); })
      .finally(() => { if (!cancelled) setGearLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, tacklebox.walmart, tacklebox.lures, state.fish, state.water, state.time]);

  const Tooltip = ({ term }: { term: string }) => {
    const def = TOOLTIPS[term];
    if (!def) return null;
    return (
      <span className="relative inline-flex ml-1">
        <button onClick={e => { e.stopPropagation(); setTooltipOpen(tooltipOpen === term ? null : term); }} className="text-nc-lime opacity-50 hover:opacity-100 transition-opacity"><Info className="w-3 h-3" /></button>
        {tooltipOpen === term && (
          <span className="absolute left-0 bottom-6 z-50 bg-nc-surface border border-nc-border rounded-lg px-3 py-2 text-xs text-nc-text w-56 shadow-xl" onClick={e => e.stopPropagation()}>
            <strong className="text-nc-lime">{term}</strong><br />{def}
          </span>
        )}
      </span>
    );
  };

  // ── HOME DASHBOARD (6-tile grid) ──────────────────────────────────────
  const renderDiscovery = () => (
    <div className="animate-fade-up pb-6">
      <div className="pt-12 pb-8 text-center">
        <div className="text-nc-sky text-2xl mb-3 tracking-widest select-none">✦</div>
        <div className="font-display text-[52px] tracking-[5px] text-nc-text leading-none nova-glow">Novacast</div>
        <div className="text-[11px] text-nc-text-2 tracking-[4px] uppercase mt-3 mb-1">Your Fishing Mentor</div>
        <div className="text-[11px] text-nc-muted tracking-[1px]">{currentMonth}</div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setView('recon')} className="text-left bg-nc-surface border border-nc-border rounded-2xl p-5 cursor-pointer hover:border-nc-lime/30 transition-all">
          <MapPin className="w-6 h-6 text-nc-sky mb-6" />
          <div className="font-display text-lg tracking-wide text-nc-text mb-1">Recon</div>
          <div className="text-xs text-nc-muted leading-relaxed">Live map. Find water near you, right now.</div>
        </button>

        <button onClick={() => setView('wizard')} className="text-left bg-nc-surface border border-nc-amber/25 rounded-2xl p-5 cursor-pointer hover:border-nc-amber/50 transition-all">
          <FileText className="w-6 h-6 text-nc-amber mb-6" />
          <div className="font-display text-lg tracking-wide text-nc-text mb-1">Game Plan</div>
          <div className="text-xs text-nc-muted leading-relaxed">Tell us conditions, get the bait first.</div>
        </button>

        <button onClick={startOnTheBank} className="text-left bg-nc-surface border border-nc-border rounded-2xl p-5 cursor-pointer hover:border-nc-lime/30 transition-all">
          <Clock className="w-6 h-6 text-nc-sky mb-6" />
          <div className="font-display text-lg tracking-wide text-nc-text mb-1">On the Bank</div>
          <div className="text-xs text-nc-muted leading-relaxed">Here now. What do I throw?</div>
        </button>

        <button onClick={() => { setView('workspace'); setActiveTab('tacklebox'); }} className="text-left bg-nc-surface border border-nc-border rounded-2xl p-5 cursor-pointer hover:border-nc-lime/30 transition-all">
          <Heart className="w-6 h-6 text-nc-sky mb-6" />
          <div className="font-display text-lg tracking-wide text-nc-text mb-1">Tacklebox</div>
          <div className="text-xs text-nc-muted leading-relaxed">Everything you've saved. Lures, spots, catches.</div>
        </button>

        <button onClick={() => { setView('workspace'); setActiveTab('learn'); }} className="text-left bg-nc-surface border border-nc-border rounded-2xl p-5 cursor-pointer hover:border-nc-lime/30 transition-all">
          <BookOpen className="w-6 h-6 text-nc-sky mb-6" />
          <div className="font-display text-lg tracking-wide text-nc-text mb-1">Learn &amp; Fun</div>
          <div className="text-xs text-nc-muted leading-relaxed">Knots, rigs, colors — and a lure library.</div>
        </button>

        <button onClick={() => setView('walmartrun')} className="text-left bg-nc-surface border border-nc-border rounded-2xl p-5 cursor-pointer hover:border-nc-lime/30 transition-all">
          <ShoppingCart className="w-6 h-6 text-nc-sky mb-6" />
          <div className="font-display text-lg tracking-wide text-nc-text mb-1">Shopping</div>
          <div className="text-xs text-nc-muted leading-relaxed">Your list or a beginner kit — Walmart, Amazon, Bass Pro & more.</div>
        </button>
      </div>

      {/* Optional account — never required (blueprint §14–15). */}
      <div className="mt-8 text-center">
        {!auth.available ? (
          <div className="text-[10px] text-nc-faint">Cross-device sync coming soon — everything works offline on this device.</div>
        ) : auth.user ? (
          <div className="text-[10px] text-nc-muted">
            Synced as {auth.user.email || auth.user.displayName || 'your account'} ·{' '}
            <button onClick={auth.signOut} disabled={auth.busy} className="underline hover:text-nc-sky disabled:opacity-50">Sign out</button>
          </div>
        ) : (
          <button onClick={auth.signIn} disabled={auth.busy} className="text-[10px] text-nc-muted underline hover:text-nc-sky disabled:opacity-50">
            {auth.busy ? 'Signing in…' : 'Sign in to sync your tacklebox & catches'}
          </button>
        )}
        {auth.error && <div className="text-[10px] text-nc-danger mt-1">{auth.error}</div>}
      </div>

      <div className="mt-6 text-[10px] text-nc-faint text-center">Powered by orionae.dev</div>
    </div>
  );

  // ── WALMART RUN (real shopping list) ────────────────────────────────
  const renderWalmartRun = () => {
    const toggleChecked = (term: string) => setGearChecked(prev => {
      const next = new Set(prev);
      next.has(term) ? next.delete(term) : next.add(term);
      return next;
    });
    const usingSeasonal = gearFromBox.length === 0;

    const COST_LABEL = { low: '$', mid: '$$', high: '$$$' } as const;

    return (
      <div className="animate-fade-up pt-8 pb-10">
        <button onClick={() => setView('discovery')} className="flex items-center gap-1 text-nc-muted hover:text-nc-sky text-xs transition-colors bg-transparent border-none cursor-pointer mb-6">
          <ChevronLeft className="w-3.5 h-3.5" /> Back
        </button>
        <div className="font-display text-[32px] tracking-[3px] text-nc-text leading-none nova-glow mb-1">Shopping</div>
        <div className="text-xs text-nc-muted mb-5">
          A convenience to find what NovaCast recommends — Walmart, Amazon, Bass Pro, Academy, Dick's. Not a Walmart-only feature.
        </div>

        {/* Mode toggle */}
        <div className="flex gap-2 mb-5 bg-nc-surface border border-nc-border rounded-2xl p-1.5">
          <button
            onClick={() => setShopMode('list')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all ${shopMode === 'list' ? 'bg-nc-lime/[0.12] text-nc-lime' : 'text-nc-muted'}`}
          >
            From my Tacklebox
          </button>
          <button
            onClick={() => setShopMode('starter')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all ${shopMode === 'starter' ? 'bg-nc-lime/[0.12] text-nc-lime' : 'text-nc-muted'}`}
          >
            Beginner Starter Kit
          </button>
        </div>

        {shopMode === 'starter' ? (
          <NovaCastStarterKit onLearnTopic={openLearn} />
        ) : (
          <>
            <div className="text-xs text-nc-muted mb-3">
              {usingSeasonal
                ? 'Seasonal starter list — heart lures and Walmart picks in Game Plan to build your own.'
                : `${gearShoppingTerms.length} item${gearShoppingTerms.length === 1 ? '' : 's'} from your Tacklebox.`}
            </div>

            {gearLoading ? (
              <div className="text-sm text-nc-muted py-10 text-center">Building your list…</div>
            ) : (
              <div className="space-y-2">
                {gearResults.map((item, i) => {
                  const checked = gearChecked.has(item.query.term);
                  return (
                    <div key={i} className={`bg-nc-surface border rounded-2xl p-4 transition-all ${checked ? 'border-nc-sky/40 opacity-60' : 'border-nc-border'}`}>
                      <button onClick={() => toggleChecked(item.query.term)} className="flex items-start gap-2.5 w-full text-left">
                        <span className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked ? 'bg-nc-sky border-nc-sky' : 'border-nc-muted'}`}>
                          {checked && <span className="text-nc-bg text-[10px] font-bold">✓</span>}
                        </span>
                        <span className={`text-sm font-semibold flex items-center gap-1.5 ${checked ? 'text-nc-muted line-through' : 'text-nc-text'}`}>
                          {item.query.term}
                          {item.relativeCost && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-nc-lime/10 text-nc-lime font-semibold no-underline">
                              {COST_LABEL[item.relativeCost]}
                            </span>
                          )}
                        </span>
                      </button>
                      <div className="flex flex-wrap gap-1.5 mt-2.5 pl-6">
                        {item.offers.map((offer, j) => (
                          <a key={j} href={offer.url} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-nc-bg border border-nc-border text-nc-sky hover:border-nc-lime/30 transition-all no-underline">
                            {offer.retailer}
                            {offer.offerType === 'verified-product' && offer.price ? (
                              <span className="text-nc-lime font-semibold">{offer.price}{offer.priceIsEstimate ? '*' : ''}</span>
                            ) : (
                              <span className="text-nc-muted">search</span>
                            )}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                      {item.note && <div className="text-[10px] text-nc-muted mt-2 pl-6">{item.note}</div>}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="text-[10px] text-nc-faint text-center mt-8">
              "search" opens a store's results page. A price only ever comes from a real retailer API — NovaCast never shows a made-up number.
            </div>
          </>
        )}
      </div>
    );
  };

  // ── RECOMMENDATIONS TAB CONTENT ──────────────────────────────────────
  const renderRecommendations = () => {
    const { loc, locName, time, sky, water, temp, wind, pressure, fish, recentWeather } = state;
    const isSkipped = !sky && !water && !temp && !wind && !pressure;
    const f = fish || 'anything';
    const t = time || 'morning';
    const s = sky || 'partly';
    const w = water || 'stained';
    const tp = temp || 'cool';

    let lures: Lure[]; let colors: { colors: ColorRec[]; reason: string }; let walmart: WalmartItem[]; let proTip: string; let mv: { title: string; depthPct: number; moveText: string };

    if (isSkipped) {
      const general = getGeneralBestRecommendation(MONTH);
      lures = general.lures; colors = general.colors; walmart = getWalmart(f, 'stained', t); proTip = general.tip;
      mv = { title: 'Seasonal Best — ' + currentMonth, depthPct: 40, moveText: `You skipped conditions, so here's the ${currentMonth.toLowerCase()} best bet. ${general.tip}` };
    } else {
      mv = getFishMovement(t, s);
      mv = applyRecentWeatherToDepth(mv, recentWeather);
      if (pressure) { const baroImpact = getBarometricImpact(pressure); if (baroImpact) mv = { ...mv, depthPct: Math.max(5, Math.min(95, mv.depthPct + baroImpact.depthAdj)) }; }
      lures = getLures(s, w, tp, f, t, pressure || undefined);
      colors = getColors(s, w, t);
      walmart = getWalmart(f, w, t);
      proTip = getProTip(s, w, tp, wind || 'light', f, t, loc || '', pressure || undefined);
    }

    const rwImpacts = getRecentWeatherImpact(recentWeather);
    const spots = getSpots(getLocSpots(), time || 'morning', sky || 'partly');
    const regs = getLocSpecialRegs();
    const coords = getLocCoords();

    return (
      <div className="animate-slide-in space-y-3 pb-6">

        {/* Maps + special regs */}
        {coords.lat && coords.lon && (
          <button onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lon}`, '_blank')}
            className="flex items-center gap-1.5 text-xs text-nc-sky hover:text-nc-lime transition-colors cursor-pointer bg-transparent border-none mb-1">
            <Navigation className="w-3.5 h-3.5" /> Navigate to this lake
          </button>
        )}
        {regs && <div className="bg-nc-danger/[0.06] border border-nc-danger/20 rounded-xl px-3 py-2.5 text-xs text-nc-danger">{regs}</div>}

        {/* Lake Snapshot — coherent environmental model for the selected water */}
        {snapshot && <NovaCastLakeSnapshot snapshot={snapshot} loading={snapshotLoading} />}

        {/* NovaCast Read — the fishing-intelligence layer's synthesized take */}
        {(insight || insightLoading) && (
          <div className="bg-nc-lime/[0.04] border border-nc-lime/[0.18] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-nc-lime" />
              <span className="text-[10px] uppercase tracking-[2px] text-nc-sky font-semibold">NovaCast Read</span>
              {insight && (
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-nc-lime/10 text-nc-muted ml-auto">
                  {insight.provider} · {insight.confidence} confidence
                </span>
              )}
            </div>
            {insightLoading && !insight ? (
              <div className="text-[13px] text-nc-muted">Reading the water…</div>
            ) : insight ? (
              <>
                <div className="text-[13px] leading-relaxed text-nc-text mb-3">{insight.summary}</div>
                <div className="text-[11px] text-nc-sky leading-relaxed mb-2 border-l-2 border-nc-border pl-2.5">{insight.depthStrategy}</div>
                {insight.techniques.length > 0 && (
                  <div className="space-y-1.5 mb-3">
                    {insight.techniques.map((t, i) => (
                      <div key={i} className="text-[12px] text-nc-text-2 leading-relaxed">
                        <span className="text-nc-text font-semibold">{i + 1}. {t.lure}</span>
                        {t.owned && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-nc-sky/15 text-nc-sky ml-1.5">IN YOUR BOX</span>}
                        <NovaCastLearnLink topic={t.lure} onLearn={openLearn} className="ml-1.5" />
                        {' — '}{t.presentation}
                      </div>
                    ))}
                  </div>
                )}
                {insight.adjustments.length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold mb-1.5">If it's not working</div>
                    {insight.adjustments.map((a, i) => (
                      <div key={i} className="text-[12px] text-nc-text-2 leading-relaxed mb-1 last:mb-0">• {a}</div>
                    ))}
                  </div>
                )}
              </>
            ) : null}
          </div>
        )}

        {/* Fish movement */}
        <div className="bg-nc-surface border border-nc-border rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold mb-3">Fish Depth Right Now</div>
          <div className="font-display text-lg tracking-wide text-nc-sky mb-3">{mv.title}</div>
          <div className="bg-white/[0.04] rounded-full h-2 mb-2 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-nc-lime to-nc-water depth-bar-animate" style={{ width: `${mv.depthPct}%` }} />
          </div>
          <div className="flex justify-between text-[9px] text-nc-muted mb-3">
            <span>Shallow (0–3 ft)</span><span>Mid (4–8 ft)</span><span>Deep (9 ft+)</span>
          </div>
          <div className="text-[13px] leading-relaxed text-nc-text-2">{mv.moveText}</div>
        </div>

        {/* Barometric pressure */}
        {pressure && getBarometricImpact(pressure) && (
          <div className="bg-nc-surface border border-nc-border rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold">Barometric Pressure</div>
              <NovaCastLearnLink topic="barometric pressure" onLearn={openLearn} />
            </div>
            {snapshot?.weather.pressureInHg.available && (
              <div className="text-xs text-nc-muted mb-1.5">
                <span className="text-nc-text font-semibold">{snapshot.weather.pressureInHg.value} inHg</span> measured · interpreted level below
              </div>
            )}
            <div className="font-display text-base tracking-wide text-nc-sky mb-2">{getBarometricImpact(pressure)!.title}</div>
            <div className="text-[13px] leading-relaxed text-nc-text-2">{getBarometricImpact(pressure)!.text}</div>
          </div>
        )}

        {/* Recent weather impacts */}
        {rwImpacts && rwImpacts.length > 0 && (
          <div className="bg-nc-surface border border-nc-border rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold mb-3">How Recent Weather Affects Today</div>
            {rwImpacts.map((impact, i) => <div key={i} className="text-[13px] leading-relaxed mb-2.5 last:mb-0 text-nc-text-2" dangerouslySetInnerHTML={{ __html: impact }} />)}
          </div>
        )}

        {/* Where to set up */}
        <div className="bg-nc-surface border border-nc-border rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold mb-3">Where to Set Up</div>
          {spots.map((sp, i) => (
            <div key={i} className="bg-nc-bg border border-nc-border rounded-xl p-3 mb-2 last:mb-0">
              <div className={`inline-block text-[9px] px-2 py-0.5 rounded-full mb-2 font-semibold tracking-wide ${i === 0 ? 'bg-nc-lime/[0.12] text-nc-lime' : i === 1 ? 'bg-nc-text-2/10 text-nc-text-2' : 'bg-white/5 text-nc-muted'}`}>
                {i === 0 ? 'Best Right Now' : i === 1 ? 'Also Try' : 'Backup'}
              </div>
              <div className="font-semibold text-sm text-nc-text mb-1">{sp.name}</div>
              <div className="text-xs text-nc-muted leading-relaxed">{sp.detail}</div>
            </div>
          ))}
        </div>

        {/* Lures — lure colors take spotlight on dark background */}
        <div className="bg-nc-surface border border-nc-border rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold mb-3">Best Lures For These Conditions</div>
          {lures.length === 0 && (
            <div className="text-sm text-nc-muted leading-relaxed">
              NovaCast doesn't have tested lure picks for {getSpecies(state.fish)?.label ?? 'this species'} yet — rather than guess, check local bait-shop advice. Spots, conditions and timing above still apply.
            </div>
          )}
          {lures.map((l, i) => (
            <div key={i} className={`rounded-xl p-3.5 mb-2 last:mb-0 border ${i === 0 ? 'border-nc-lime/20 bg-nc-lime/[0.03]' : 'border-nc-border bg-nc-bg'}`}>
              <div className="flex justify-between items-start mb-1.5">
                <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
                  <span className="font-semibold text-sm text-nc-text">{l.name}</span>
                  {l.isBold && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-nc-text-2/10 text-nc-text-2 font-semibold shrink-0">BOLD</span>}
                  {tacklebox.lures.includes(l.name) && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-nc-sky/15 text-nc-sky font-semibold shrink-0">IN YOUR TACKLEBOX</span>
                  )}
                  <NovaCastLearnLink topic={l.name} onLearn={openLearn} />
                  <button onClick={() => toggleTacklebox('lures', l.name)} className={`shrink-0 transition-colors ${tacklebox.lures.includes(l.name) ? 'text-nc-danger' : 'text-nc-muted hover:text-nc-lime'}`}>
                    <Heart className="w-3.5 h-3.5" fill={tacklebox.lures.includes(l.name) ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className={`text-[9px] px-2 py-0.5 rounded-full font-semibold shrink-0 ml-2 ${i === 0 ? 'bg-nc-lime/15 text-nc-lime' : 'bg-nc-text-2/[0.08] text-nc-muted'}`}>
                  {i === 0 ? 'BEST PICK' : 'GOOD'}
                </div>
              </div>
              <div className="text-xs text-nc-muted leading-relaxed mb-1.5">{l.reason}</div>
              {l.talkingPoint && <div className="text-xs text-nc-sky leading-relaxed mb-1.5 border-l-2 border-nc-border pl-2.5">Why: {l.talkingPoint}</div>}
              {l.technique && <div className="text-xs text-nc-text-2 leading-relaxed border-l-2 border-nc-text-2/15 pl-2.5">How: {l.technique}</div>}
            </div>
          ))}
        </div>

        {/* Colors — swatches pop against dark */}
        <div className="bg-nc-surface border border-nc-border rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold mb-3">Best Colors Today</div>
          <div className="flex flex-wrap gap-2">
            {colors.colors.map((c, i) => (
              <div key={i} className="flex items-center gap-2 bg-nc-bg border border-nc-border rounded-xl px-3 py-2 text-xs">
                <div className="w-5 h-5 rounded-full flex-shrink-0 border border-white/[0.12] shadow-lg" style={{ background: c.hex, boxShadow: `0 0 8px ${c.hex}40` }} />
                <span className="text-nc-text">{c.name}</span>
                {c.tooltip && <Tooltip term={c.name} />}
                <button onClick={() => toggleTacklebox('colors', c.name)} className={`ml-0.5 transition-colors ${tacklebox.colors.includes(c.name) ? 'text-nc-danger' : 'text-nc-muted hover:text-nc-lime'}`}>
                  <Heart className="w-3 h-3" fill={tacklebox.colors.includes(c.name) ? 'currentColor' : 'none'} />
                </button>
              </div>
            ))}
          </div>
          <div className="text-xs text-nc-muted mt-2.5 leading-relaxed">{colors.reason}</div>
        </div>

        {/* Walmart */}
        <div className="bg-nc-surface border border-nc-border rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-nc-muted font-semibold mb-3">What to Grab at Walmart</div>
          {walmart.map((w, i) => (
            <div key={i} className="bg-nc-bg border border-nc-border rounded-xl p-3 mb-2 last:mb-0">
              <div className="flex items-center justify-between mb-1">
                <div className="font-semibold text-sm text-nc-text">{w.name}</div>
                <button onClick={() => toggleTacklebox('walmart', w.name)} className={`transition-colors ${tacklebox.walmart.includes(w.name) ? 'text-nc-danger' : 'text-nc-muted hover:text-nc-lime'}`}>
                  <Heart className="w-3.5 h-3.5" fill={tacklebox.walmart.includes(w.name) ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div className="text-xs text-nc-sky leading-relaxed">{w.detail}</div>
              <div className="text-[11px] text-nc-text-2 font-semibold mt-1">{w.price}</div>
            </div>
          ))}
          <div className="text-[11px] text-nc-muted mt-2">Findable in the fishing aisle at most Walmart stores.</div>
        </div>

        {/* Pro tip */}
        <div className="bg-nc-surface border border-nc-border rounded-2xl px-4 py-3.5 text-[13px] text-nc-text-2 leading-relaxed">
          <strong className="text-nc-text">Pro Tip:</strong> {proTip}
        </div>

        {/* Log a catch — optional, pre-filled from this water + conditions */}
        <button onClick={openCatchLog} className="w-full py-3 bg-transparent text-nc-sky text-sm border border-nc-border rounded-2xl cursor-pointer hover:border-nc-lime/30 transition-all flex items-center justify-center gap-2">
          <Fish className="w-3.5 h-3.5" /> Caught one? Log it
        </button>

        {/* Redo */}
        <button onClick={resetAll} className="w-full py-3 bg-transparent text-nc-muted text-sm border border-nc-border rounded-2xl cursor-pointer hover:border-nc-lime/20 hover:text-nc-text-2 transition-all">
          Search a Different Lake
        </button>
      </div>
    );
  };

  // ── LAKE WORKSPACE ───────────────────────────────────────────────────
  const renderWorkspace = () => {
    const locName = state.locName || state.loc || 'Your Lake';
    const species = getLocSpecies();

    return (
      <div className="animate-fade-up">
        {/* Workspace header */}
        <div className="pt-6 pb-4">
          <button onClick={resetAll} className="flex items-center gap-1 text-nc-muted hover:text-nc-sky text-xs transition-colors bg-transparent border-none cursor-pointer mb-4">
            <ChevronLeft className="w-3.5 h-3.5" /> New Search
          </button>
          <div className="font-display text-[32px] tracking-[3px] text-nc-text leading-none nova-glow">{locName}</div>
          {species.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {species.map((sp, i) => (
                <span key={i} className="text-[10px] px-2.5 py-1 rounded-full bg-nc-lime/[0.07] border border-nc-border text-nc-sky font-medium">{sp}</span>
              ))}
            </div>
          )}
        </div>

        {/* Tab bar */}
        <div className="sticky top-0 z-30 bg-nc-bg border-b border-nc-border mb-4 -mx-4 px-4">
          <div className="flex">
            <button className={`workspace-tab ${activeTab === 'recommendations' ? 'active' : ''}`} onClick={() => setActiveTab('recommendations')}>
              <Fish className="w-[18px] h-[18px]" />
              Game Plan
            </button>
            <button className={`workspace-tab ${activeTab === 'learn' ? 'active' : ''}`} onClick={() => setActiveTab('learn')}>
              <BookOpen className="w-[18px] h-[18px]" />
              Learn
            </button>
            <button className={`workspace-tab ${activeTab === 'tacklebox' ? 'active' : ''}`} onClick={() => setActiveTab('tacklebox')}>
              <Heart className="w-[18px] h-[18px]" />
              Tacklebox
            </button>
          </div>
          {/* Active tab indicator line */}
          <div className="relative h-[2px] bg-nc-border">
            <div
              className="absolute top-0 h-full bg-nc-lime transition-all duration-200 rounded-full"
              style={{
                width: '33.33%',
                left: activeTab === 'recommendations' ? '0%' : activeTab === 'learn' ? '33.33%' : '66.66%',
              }}
            />
          </div>
        </div>

        {/* Tab content */}
        {activeTab === 'recommendations' && (
          <div>
            <ConditionsPanel
              fish={state.fish}
              reel={state.reel}
              time={state.time}
              sky={state.sky}
              water={state.water}
              temp={state.temp}
              wind={state.wind}
              pressure={state.pressure}
              onChange={setCondition}
              onAutoFillWeather={loadWeather}
              weatherLoading={weatherLoading}
              weatherLoaded={weatherLoaded}
            />
            <div className="pt-4">
              {renderRecommendations()}
            </div>
          </div>
        )}
        {activeTab === 'learn' && (
          <div className="-mx-4">
            <NovaCastReference
              onClose={() => setActiveTab('recommendations')}
              inline
              initialTab={learnTarget?.tab}
              focusEntryId={learnTarget?.entryId ?? null}
            />
          </div>
        )}
        {activeTab === 'tacklebox' && (
          <div className="-mx-4">
            <NovaCastTacklebox
              onBack={() => setActiveTab('recommendations')}
              externalTacklebox={tacklebox}
              onToggleSaved={toggleTacklebox}
              onOpenCatchLog={openCatchLog}
              onLearnTopic={openLearn}
              recommendedLures={insight ? insight.techniques.map(t => t.lure) : []}
            />
          </div>
        )}
      </div>
    );
  };

  // ── ADMIN ──────────────────────────────────────────────────────────
  const renderAdmin = () => (
    <div className="fixed inset-0 bg-nc-bg z-50 overflow-y-auto p-6 pb-20" style={{ paddingTop: 'calc(var(--nc-safe-top) + 1.5rem)' }}>
      <div className="max-w-[480px] mx-auto">
        <div className="font-display text-[28px] tracking-[2px] text-nc-text-2 mb-1">Admin</div>
        <div className="text-xs text-nc-muted mb-5">Hidden panel</div>
        {!adminAuthed ? (
          <div className="flex flex-col gap-2.5">
            <div className="text-sm text-nc-muted text-center py-2">
              {auth.user ? 'This account doesn’t have an admin role.' : 'Sign in with an admin account to manage curated waters.'}
            </div>
            {!auth.user && auth.available && (
              <button onClick={auth.signIn} className="w-full py-3.5 bg-nc-text-2 text-nc-bg font-display text-lg tracking-[2px] rounded-xl cursor-pointer border-none">SIGN IN</button>
            )}
            <button onClick={() => setShowAdmin(false)} className="w-full py-2.5 bg-transparent text-nc-muted text-sm border border-nc-border rounded-xl cursor-pointer hover:border-nc-muted transition-all">Back</button>
          </div>
        ) : (
          <div>
            {adminMsg && <div className={`text-sm text-center py-2 rounded-lg mb-2.5 ${adminMsg.type === 'success' ? 'bg-nc-lime/10 text-nc-lime' : 'bg-nc-danger/10 text-nc-danger'}`}>{adminMsg.text}</div>}
            <div className="text-sm text-nc-sky mb-4">Admin lakes: {adminLakes.length}</div>
            {adminLakes.map(l => (
              <div key={l.id} className="bg-nc-surface border border-nc-border rounded-xl p-3 mb-2 flex justify-between items-center">
                <div><div className="font-semibold text-sm text-nc-text">{l.name}</div><div className="text-xs text-nc-muted">{l.location}</div></div>
                <button onClick={() => deleteAdminLake(l.id)} className="text-nc-danger bg-transparent border-none cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={() => setShowAdmin(false)} className="w-full py-2.5 bg-transparent text-nc-muted text-sm border border-nc-border rounded-xl cursor-pointer hover:border-nc-muted transition-all mt-4">Back</button>
          </div>
        )}
      </div>
    </div>
  );

  // ── MAIN RENDER ──────────────────────────────────────────────────────
  return (
    // Safe-area padding here covers every view at once (notch / status bar /
    // gesture bar in the native apps and iOS standalone PWA; 0 in a browser tab).
    <div className="relative z-10 max-w-[480px] mx-auto px-4" style={{ paddingTop: 'var(--nc-safe-top)', paddingBottom: 'var(--nc-safe-bottom)' }} onClick={() => setTooltipOpen(null)}>
      {view === 'discovery' && renderDiscovery()}

      {view === 'recon' && (
        <NovaCastRecon onBack={() => setView('discovery')} waterBodies={waterBodies} onSelectWater={selectReconWater} />
      )}

      {view === 'walmartrun' && renderWalmartRun()}

      {view === 'wizard' && (
        <NovaCastWizard
          onComplete={(wizardState: WizardState) => {
            setState(wizardState);
            setView('workspace');
            setActiveTab('recommendations');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          waterBodies={waterBodies}
          customLakes={customLakes}
          adminLakes={adminLakes}
        />
      )}

      {view === 'workspace' && renderWorkspace()}

      {view === 'onthebank' && (
        <NovaCastOnTheBank
          waterName={state.locName}
          snapshot={snapshot}
          insight={insight}
          insightLoading={insightLoading}
          observations={observations}
          onObservationsChange={setObservations}
          onOpenFullPlan={() => { setView('workspace'); setActiveTab('recommendations'); }}
          onLogCatch={openCatchLog}
          onLearnTopic={openLearn}
          onBack={resetAll}
        />
      )}

      {view === 'catchlog' && (
        <NovaCastCatchLog
          onBack={() => setView(catchLogOrigin === 'catchlog' ? 'discovery' : catchLogOrigin)}
          store={catchStore}
          savedLures={tacklebox.lures}
          onLearnTopic={openLearn}
          prefill={{
            waterName: state.locName,
            waterKey: state.loc,
            lat: getLocCoords().lat,
            lon: getLocCoords().lon,
            species: state.fish,
            conditions: {
              time: state.time, sky: state.sky, water: state.water, temp: state.temp,
              wind: state.wind, pressure: state.pressure,
              pressureInHg: snapshot?.weather.pressureInHg.value ?? null,
              weatherText: weatherLoaded || null,
            },
          }}
        />
      )}

      {showAdmin && renderAdmin()}
    </div>
  );
}
