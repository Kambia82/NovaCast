import { useState, useEffect, useCallback, useRef } from 'react';
import NovaCastWizard from './NovaCastWizard';
import NovaCastReference from './NovaCastReference';
import NovaCastTacklebox from './NovaCastTacklebox';
import NovaCastRecon, { ACCESS_WORDS } from './NovaCastRecon';
import type { SelectedWater } from './NovaCastRecon';
import ConditionsPanel from './ConditionsPanel';
import RigItRight from './RigItRight';
import { seasonNow } from './data/explain';
import BankMap from './BankMap';
import RigCheck, { rigQuestion } from './RigCheck';
import TripPlanner from './TripPlanner';
import { buildAiPrompt } from './lib/aiPrompt';
import OwnAiCard from './OwnAiCard';
import SaveToGearGrab from './SaveToGearGrab';
import NovaCastVoiceCoach from './NovaCastVoiceCoach';
import type { CoachContext } from './NovaCastVoiceCoach';
import { CatchLogForm, describeConditions } from './NovaCastCatchLog';
import type { CatchDefaults } from './NovaCastCatchLog';
import { fetchWeatherAutoFill, lastKnownPosition, getPositionForWeather } from './lib/weather';
import { saveTodayWater, readTodayWater, clearTodayWater, readOnLine, saveOnLine } from './lib/todayWater';
import { getStartingBank, getCastPlan, getRigPlan } from './data/onTheBank';
import { daySlots, slotAt } from './lib/astro';
import { loadList, saveList, GEAR_KEY, CATCHES_KEY } from './lib/localData';
import type { GearItem, CatchEntry } from './lib/localData';
import { TACTICAL_ADAPTATIONS } from './data/troubleshooting';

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
  getGamePlanABC,
  getBeginnerGuidance,
  getTroutSeasonTip,
  planShoppingItems,
  shoppingBasics,
  getRetrieveSpeed,
  isLiveBait,
  usesBaitAnyway,
  matchOwnedGear,
} from './data/recommendations';
import { REGION_LABELS, TYPE_LABELS } from './data/waterBodies';
import type { Spot, Lure, ColorRec, WalmartItem } from './data/recommendations';
import {
  Navigation, Settings, Trash2, Droplets, Thermometer,
  Wind, Heart, MapPin, BookOpen, X, Info, Fish, ChevronLeft,
  Clock, FileText, ShoppingCart, ChevronDown, LifeBuoy, Headphones, Compass,
  Car, Users, CalendarDays,
} from 'lucide-react';


type WaterBodyRow = WaterBodyRecord;
type CustomLakeRow = CustomLakeRecord;
type AdminLakeRow = AdminLakeRecord;

interface WizardState {
  loc: string | null; locName: string | null; locLat: number | null; locLon: number | null;
  time: string | null; sky: string | null; water: string | null; temp: string | null;
  wind: string | null; pressure: string | null; fish: string | null; reel: string | null;
  recentWeather: string[];
  /** Set when the water came from Recon ("Fish Here"): Pond / Lake / Reservoir / River / Marsh. */
  waterKind?: string | null;
  waterAcres?: number | null;
  waterSource?: string | null;
  waterAccess?: string | null;
  /** Outline / line of the picked water (Recon), for On the Bank's map. */
  waterGeometry?: any;
}

type AppView = 'discovery' | 'wizard' | 'workspace' | 'recon' | 'walmartrun' | 'trip' | 'coach' | 'play';
type WorkspaceTab = 'recommendations' | 'learn' | 'tacklebox';
/** 'bank' = at the water now (short steps); 'plan' = planning ahead (full detail). */
type PlanMode = 'bank' | 'plan';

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
  const [adminAuthed, setAdminAuthed] = useState(false);
  const [adminPw, setAdminPw] = useState('');
  const [adminMsg, setAdminMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [adminForm, setAdminForm] = useState({ name: '', location: '', region: '', type: '', species: '', spot1: '', spot2: '', spot3: '', regs: '', notes: '' });
  const [walmartChecked, setWalmartChecked] = useState<string[]>(() => {
    try { const s = localStorage.getItem('novacast_walmart_checked'); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [tacklebox, setTacklebox] = useState<{ lures: string[]; colors: string[]; walmart: string[] }>(() => {
    try { const s = localStorage.getItem('novacast_tacklebox'); return s ? JSON.parse(s) : { lures: [], colors: [], walmart: [] }; } catch { return { lures: [], colors: [], walmart: [] }; }
  });
  const [tooltipOpen, setTooltipOpen] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherLoaded, setWeatherLoaded] = useState('');
  // Only set when weather was actually fetched — used for catch-log pre-fill and the voice coach.
  const [weatherSummary, setWeatherSummary] = useState('');
  const [gear, setGear] = useState<GearItem[]>(() => loadList<GearItem>(GEAR_KEY));
  const [catches, setCatches] = useState<CatchEntry[]>(() => loadList<CatchEntry>(CATCHES_KEY));
  const [loggingCatch, setLoggingCatch] = useState(false);
  const [catchSaved, setCatchSaved] = useState(false);
  const [openAdapt, setOpenAdapt] = useState<string | null>(null);
  const [mode, setMode] = useState<PlanMode>('plan');
  const [windFromDeg, setWindFromDeg] = useState<number | null>(null);
  const [weatherTempF, setWeatherTempF] = useState<number | null>(null);
  /** Cast was tapped while a water from earlier is saved: ask before using it. */
  const [askToday, setAskToday] = useState<{ water: SelectedWater; coach: boolean } | null>(null);
  /** Which Learn & Fun tab to open (e.g. "weather" from "Why these lures?"). */
  const [learnTab, setLearnTab] = useState('reels');
  /** Which rig lesson to open in Learn → Rigs (from Play's "Learn this rig"). */
  const [learnRig, setLearnRig] = useState<string | null>(null);
  const [onLine, setOnLineState] = useState<string>(() => readOnLine());
  const [otherLure, setOtherLure] = useState('');
  const [coachOpen, setCoachOpen] = useState(false);
  const [reconDrive, setReconDrive] = useState(false);
  const [reconStreams, setReconStreams] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [showSpotsMore, setShowSpotsMore] = useState(false);
  const [showAdaptations, setShowAdaptations] = useState(false);
  // Artificial lures by default; live bait only if the angler turns it on (remembered on the phone).
  const [liveBait, setLiveBaitState] = useState<boolean>(() => { try { return localStorage.getItem('novacast_live_bait') === '1'; } catch { return false; } });
  const setLiveBait = (v: boolean) => { setLiveBaitState(v); try { localStorage.setItem('novacast_live_bait', v ? '1' : '0'); } catch { /* ignore */ } };
  const baitOk = (name: string, fish: string | null) => liveBait || usesBaitAnyway(fish || '') || !isLiveBait(name);
  const setOnLine = (lure: string) => { setOnLineState(lure); saveOnLine(lure); };
  const [showOtherLures, setShowOtherLures] = useState(false);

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

  useEffect(() => { localStorage.setItem('novacast_tacklebox', JSON.stringify(tacklebox)); }, [tacklebox]);
  useEffect(() => { saveList(GEAR_KEY, gear); }, [gear]);
  useEffect(() => { saveList(CATCHES_KEY, catches); }, [catches]);

  const saveGear = (item: GearItem) => setGear(prev => prev.some(g => g.id === item.id) ? prev.map(g => g.id === item.id ? item : g) : [...prev, item]);
  const deleteGear = (id: string) => setGear(prev => prev.filter(g => g.id !== id));
  const saveCatch = (entry: CatchEntry) => setCatches(prev => [...prev, entry]);
  const deleteCatch = (id: string) => setCatches(prev => prev.filter(c => c.id !== id));

  const toggleTacklebox = (category: 'lures' | 'colors' | 'walmart', item: string) => {
    setTacklebox(prev => {
      const list = prev[category];
      return { ...prev, [category]: list.includes(item) ? list.filter(i => i !== item) : [...list, item] };
    });
  };

  const loadWaterBodies = async () => { const data = await fetchWaterBodies(); setWaterBodies(data); };
  const loadCustomLakes = async () => { const data = await fetchCustomLakes(); setCustomLakes(data); };
  const loadAdminLakes = async () => { const data = await fetchAdminLakes(); setAdminLakes(data); };

  const resetAll = () => {
    setState({ loc: null, locName: null, locLat: null, locLon: null, time: null, sky: null, water: null, temp: null, wind: null, pressure: null, fish: null, reel: null, recentWeather: [], waterKind: null, waterAcres: null, waterSource: null, waterGeometry: null });
    setView('discovery');
    setActiveTab('recommendations');
    setWeatherLoaded('');
    setWeatherSummary('');
    setLoggingCatch(false);
    setCoachOpen(false);
    setShowMore(false);
    setWindFromDeg(null);
    setWeatherTempF(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setCondition = useCallback((key: string, value: string | null) => {
    setState(prev => ({ ...prev, [key]: value } as WizardState));
  }, []);

  // Weather is pulled for the selected water when we know where it is;
  // otherwise for the device's current position.
  const waterPosRef = useRef<{ lat: number; lon: number } | null>(null);
  waterPosRef.current = state.locLat !== null && state.locLon !== null ? { lat: state.locLat, lon: state.locLon } : null;

  const loadWeather = useCallback((at?: { lat: number; lon: number }) => {
    const fetchFor = async (lat: number, lon: number, fromDevice: boolean) => {
      try {
        const wx = await fetchWeatherAutoFill(lat, lon);
        // Pressure is only set when a real trend could be measured from the forecast.
        setState(s => ({
          ...s, sky: wx.sky, temp: wx.temp, wind: wx.wind, pressure: wx.pressure ?? s.pressure,
          // Keep the device position if we didn't already have one (used by the AI coach and catch log).
          locLat: s.locLat ?? (fromDevice ? lat : s.locLat), locLon: s.locLon ?? (fromDevice ? lon : s.locLon),
        }));
        setWeatherLoaded(wx.summary);
        setWeatherSummary(wx.summary);
        setWindFromDeg(wx.windFromDeg);
        setWeatherTempF(wx.tempF);
      } catch { setWeatherLoaded("Couldn't load weather. Fill in manually."); }
      setWeatherLoading(false);
    };
    setWeatherLoading(true); setWeatherLoaded('');
    const target = at ?? waterPosRef.current;
    if (target) { fetchFor(target.lat, target.lon, false); return; }
    getPositionForWeather().then(pos => {
      if (pos) fetchFor(pos.lat, pos.lon, true);
      else { setWeatherLoaded("Couldn't get your location for the weather. Pick a lake in Recon, or fill it in."); setWeatherLoading(false); }
    });
  }, []);

  // Recon → "Fish Here": carry the chosen water into Game Plan / On the Bank.
  const fishHere = useCallback((w: SelectedWater) => {
    saveTodayWater(w);
    setMode('bank');
    setShowMore(false);
    setCoachOpen(false);
    const time = slotAt(daySlots({ lat: w.lat, lon: w.lon }));
    setState(prev => ({
      ...prev,
      loc: w.curatedKey, locName: w.name, locLat: w.lat, locLon: w.lon,
      time: prev.time ?? time,
      waterKind: w.kind, waterAcres: w.areaAcres, waterSource: w.source, waterAccess: w.access ?? null, waterGeometry: w.geometry ?? null,
    }));
    setWeatherSummary('');
    setView('workspace');
    setActiveTab('recommendations');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    loadWeather({ lat: w.lat, lon: w.lon });
  }, [loadWeather]);

  // Zero-friction "On the Bank" mode: no manual conditions form.
  // Auto-detects time of day, snaps to nearest saved water body if within 5mi,
  // auto-pulls weather, and drops straight into recommendations.
  // Cast = "I'm here": fish where the phone is now.
  const startHere = useCallback(() => {
    setMode('bank');
    setShowMore(false);
    setCoachOpen(false);
    // Time of day from the real sunrise/sunset (refined once GPS answers).
    const time = slotAt(daySlots(lastKnownPosition()));
    setState(prev => ({ ...prev, time, loc: null, locName: 'Your Current Spot', waterKind: null, waterAcres: null, waterSource: null, waterAccess: null, waterGeometry: null }));
    setView('workspace');
    setActiveTab('recommendations');

    if (!navigator.geolocation) { loadWeather(); return; }

    // Don't wait forever on GPS (slow in a moving car): after 9 s, get the
    // weather from the last known spot instead.
    let settled = false;
    const gpsTimer = setTimeout(() => { if (!settled) { settled = true; loadWeather(lastKnownPosition() ?? undefined); } }, 9000);
    navigator.geolocation.getCurrentPosition((pos) => {
      if (settled) return;
      settled = true; clearTimeout(gpsTimer);
      const { latitude, longitude } = pos.coords;
      const toRad = (d: number) => d * Math.PI / 180;
      const calcDist = (lat1: number, lon1: number, lat2: number, lon2: number) => {
        const R = 3959; const dLat = toRad(lat2 - lat1); const dLon = toRad(lon2 - lon1);
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      };
      const nearest = waterBodies
        .filter(w => w.latitude && w.longitude)
        .map(w => ({ w, dist: calcDist(latitude, longitude, w.latitude as number, w.longitude as number) }))
        .sort((a, b) => a.dist - b.dist)[0];

      // Only treat a curated lake as "where you are" when you're actually at it
      // (about a quarter mile); otherwise the workspace and Navigate button
      // pointed at a lake miles away.
      const atLake = nearest && nearest.dist < 0.25;
      setState(prev => ({
        ...prev,
        time: slotAt(daySlots({ lat: latitude, lon: longitude })),
        locLat: latitude,
        locLon: longitude,
        loc: atLake ? nearest.w.key : null,
        locName: atLake ? nearest.w.name : 'Your Current Spot',
        waterKind: null, waterAcres: null, waterSource: null, waterGeometry: null,
      }));
      loadWeather({ lat: latitude, lon: longitude });
    }, () => { if (settled) return; settled = true; clearTimeout(gpsTimer); loadWeather(); }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 5 * 60 * 1000 });
  }, [waterBodies, loadWeather]);

  // A water picked earlier (Recon, Directions) is only a guess: ask first.
  const startOnTheBank = useCallback((coach = false) => {
    const today = readTodayWater();
    if (today) { setAskToday({ water: today, coach }); return; }
    startHere();
    if (coach) setTimeout(() => setCoachOpen(true), 60);
  }, [startHere]);

  const adminLogin = () => { if (adminPw === 'castmaster2025') { setAdminAuthed(true); setAdminMsg(null); } else { setAdminPw(''); setAdminMsg({ text: 'Wrong password', type: 'error' }); } };
  const deleteAdminLake = async (id: string) => { await deleteAdminLakeRecord(id); loadAdminLakes(); };

  const getLocSpots = (): Spot[] => {
    const dbBody = waterBodies.find(w => w.key === state.loc); if (dbBody?.spots && dbBody.spots.length > 0) return dbBody.spots;
    const adminBody = adminLakes.find(l => l.id === state.loc); if (adminBody?.spots && adminBody.spots.length > 0) return adminBody.spots;
    const custom = customLakes.find(l => l.id === state.loc); if (custom) return getCustomSpots(custom.type, custom.notes);
    if (state.waterKind) {
      // Water picked in Recon that isn't in our database: tips for that kind of water.
      const k = state.waterKind.toLowerCase();
      return getCustomSpots(k === 'river' || k === 'creek' ? 'river' : k === 'pond' ? 'pond' : 'lake', '');
    }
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

  const Tooltip = ({ term }: { term: string }) => {
    const def = TOOLTIPS[term];
    if (!def) return null;
    return (
      <span className="relative inline-flex ml-1">
        <button onClick={e => { e.stopPropagation(); setTooltipOpen(tooltipOpen === term ? null : term); }} className="text-[#BAE8FF] opacity-50 hover:opacity-100 transition-opacity"><Info className="w-3 h-3" /></button>
        {tooltipOpen === term && (
          <span className="absolute left-0 bottom-6 z-50 bg-[#122030] border border-[#1A3346] rounded-lg px-3 py-2 text-xs text-[#C8E4F0] w-56 shadow-xl" onClick={e => e.stopPropagation()}>
            <strong className="text-[#BAE8FF]">{term}</strong><br />{def}
          </span>
        )}
      </span>
    );
  };

  // ── HOME DASHBOARD (6-tile grid) ──────────────────────────────────────
  const renderDiscovery = () => (
    <div className="animate-fade-up pb-6">
      <div className="pt-12 pb-8 text-center">
        <div className="text-[#7CCBE8] text-2xl mb-3 tracking-widest select-none">✦</div>
        <h1 aria-label="FishINtuition" className="font-display text-[46px] tracking-[3px] text-[#BAE8FF] leading-none nova-glow m-0 font-normal">Fish<span className="text-[#7CCBE8]">IN</span>tuition</h1>
        <div className="text-[11px] text-[#A8C8D8] tracking-[4px] uppercase mt-3 mb-1">Your Fishing Mentor</div>
        <div className="text-[11px] text-[#4A6878] tracking-[1px]">{currentMonth}</div>
        {(() => { const sn = seasonNow(MONTH); return <div className="text-[12px] text-[#7A98A8] mt-2 max-w-[300px] mx-auto leading-relaxed" data-testid="season-line">{sn.title}: {sn.lines[0].charAt(0).toLowerCase() + sn.lines[0].slice(1)}</div>; })()}
      </div>

      {(() => {
        const today = readTodayWater();
        if (!today) return null;
        return (
          <div className="bg-[#0c1822] border border-[rgba(186,232,255,0.35)] rounded-2xl p-4 mb-3">
            <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mb-1">Today's water</div>
            <div className="font-display text-xl tracking-wide text-[#C8E4F0] leading-tight mb-3">At {today.name}?</div>
            <button onClick={() => fishHere(today)} className="w-full py-3 rounded-xl bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.35)] text-[#BAE8FF] text-sm font-semibold cursor-pointer flex items-center justify-center gap-2">
              <Fish className="w-4 h-4" /> Start fishing
            </button>
            <button onClick={() => { clearTodayWater(); setOnLineState(''); setState(s => ({ ...s })); }} className="w-full text-center text-[11px] text-[#4A6878] hover:text-[#7CCBE8] mt-2 bg-transparent border-none cursor-pointer">
              Not today, forget it
            </button>
          </div>
        );
      })()}

      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => { setReconDrive(false); setView('recon'); }} data-testid="recon-tile" className="text-left bg-[#0c1822] border border-[#1A3346] hover:border-[rgba(186,232,255,0.3)] rounded-2xl p-5 cursor-pointer transition-all">
          <MapPin className="w-6 h-6 text-[#7CCBE8] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Find Water</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">Map</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">Lakes, ponds, rivers and creeks around you, on a map.</div>
        </button>
        <button onClick={() => startOnTheBank()} className="text-left bg-[#0c1822] border border-[rgba(230,180,90,0.25)] hover:border-[rgba(230,180,90,0.5)] rounded-2xl p-5 cursor-pointer transition-all">
          <Fish className="w-6 h-6 text-[#E6B45A] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Cast</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">I'm Here</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">At the water: where to start, what to tie on, how to fish it.</div>
        </button>
        <button onClick={() => { setReconDrive(true); setView('recon'); }} data-testid="drive-tile" className="text-left bg-[#0c1822] border border-[rgba(230,180,90,0.25)] hover:border-[rgba(230,180,90,0.5)] rounded-2xl p-5 cursor-pointer transition-all">
          <Car className="w-6 h-6 text-[#E6B45A] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Drive</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">On the Road</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">Map follows you and shows water nearby. Tap one for a detour, or save it.</div>
        </button>
        <button onClick={() => setView('wizard')} data-testid="planday-tile" className="text-left bg-[#0c1822] border border-[#1A3346] hover:border-[rgba(186,232,255,0.3)] rounded-2xl p-5 cursor-pointer transition-all">
          <CalendarDays className="w-6 h-6 text-[#7CCBE8] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Plan a Day</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">Game Plan</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">Going later? Best times, lures to bring, shopping list.</div>
        </button>
        <button onClick={() => setView('trip')} data-testid="trip-tile" className="text-left bg-[#0c1822] border border-[#1A3346] hover:border-[rgba(186,232,255,0.3)] rounded-2xl p-5 cursor-pointer transition-all">
          <Users className="w-6 h-6 text-[#7CCBE8] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Trip</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">With Friends</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">Everyone picks their fish; we find water that suits you all.</div>
        </button>
        <button onClick={() => setView('coach')} className="text-left bg-[#0c1822] border border-[#1A3346] hover:border-[rgba(186,232,255,0.3)] rounded-2xl p-5 cursor-pointer transition-all">
          <Headphones className="w-6 h-6 text-[#7CCBE8] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Coach</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">Help Me</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">Talk it through hands-free, check your rig with a photo, ask your own AI.</div>
        </button>
        <button onClick={() => setView('walmartrun')} className="text-left bg-[#0c1822] border border-[#1A3346] hover:border-[rgba(186,232,255,0.3)] rounded-2xl p-5 cursor-pointer transition-all">
          <ShoppingCart className="w-6 h-6 text-[#7CCBE8] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Gear Grab</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">Shopping List</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">What to buy for today's plan, plus anything you saved.</div>
        </button>
        <button onClick={() => { setLearnTab('reels'); setLearnRig(null); setView('workspace'); setActiveTab('learn'); }} className="text-left bg-[#0c1822] border border-[#1A3346] hover:border-[rgba(186,232,255,0.3)] rounded-2xl p-5 cursor-pointer transition-all">
          <BookOpen className="w-6 h-6 text-[#7CCBE8] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Learn</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">How To</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">Knots, rigs, line, reels, fly fishing, fixes.</div>
        </button>
        <button onClick={() => { setView('workspace'); setActiveTab('tacklebox'); }} className="text-left bg-[#0c1822] border border-[#1A3346] hover:border-[rgba(186,232,255,0.3)] rounded-2xl p-5 cursor-pointer transition-all">
          <Heart className="w-6 h-6 text-[#7CCBE8] mb-5" />
          <div className="font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Tacklebox</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1 mb-1.5">My Stuff</div>
          <div className="text-xs text-[#4A6878] leading-relaxed">Your gear, saved picks and catches.</div>
        </button>
        <button onClick={() => { setView('play'); window.scrollTo({ top: 0 }); }} data-testid="play-tile" className="col-span-2 text-left bg-[linear-gradient(135deg,rgba(0,229,199,0.12),rgba(30,127,216,0.12))] border border-[rgba(0,229,199,0.4)] hover:border-[rgba(0,229,199,0.7)] rounded-2xl p-5 cursor-pointer transition-all flex items-center gap-4">
          <span className="text-3xl">🎮</span>
          <span>
            <span className="block font-display text-lg tracking-wide text-[#C8E4F0] leading-none">Play</span>
            <span className="block text-[10px] uppercase tracking-[2px] text-[#00e5c7] font-semibold mt-1 mb-1.5">Rig It Right</span>
            <span className="block text-xs text-[#4A6878] leading-relaxed">Rig it, cast it, catch it: a fishing game for 13 rigs.</span>
          </span>
        </button>
      </div>

    </div>
  );

  // ── GEAR GRAB (was "Walmart Run"): a shopping list for today's plan ────
  const STORES: { name: string; why: string }[] = [
    { name: 'Walmart', why: 'Basics, line, hooks and popular lures in the fishing aisle. Many stores sell crickets, worms and licenses at the sporting goods counter.' },
    { name: 'Bass Pro Shops / Cabela\'s', why: 'The biggest selection of lures, rods and reels, and staff who fish.' },
    { name: 'Academy Sports + Outdoors', why: 'Good prices on lures and gear (mostly in the South and Midwest).' },
    { name: 'Dick\'s Sporting Goods / Field & Stream', why: 'Rods, reels and the basics.' },
    { name: 'Local bait & tackle shop', why: 'Live bait (minnows, crawlers), what\'s biting locally, and tips on nearby water.' },
  ];
  const wherToBuy = (
    <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
      <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Where to find it</div>
      <div className="space-y-2">
        {STORES.map(st => (
          <div key={st.name} className="text-xs leading-relaxed"><span className="text-[#C8E4F0] font-semibold">{st.name}:</span> <span className="text-[#A8C8D8]">{st.why}</span></div>
        ))}
      </div>
      <a href="https://www.google.com/maps/search/bait+and+tackle+shop+near+me" target="_blank" rel="noreferrer"
        className="mt-3 flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[rgba(186,232,255,0.3)] text-[#BAE8FF] text-xs font-semibold no-underline">
        <MapPin className="w-3.5 h-3.5" /> Find bait & tackle shops near me
      </a>
      <div className="text-[10px] text-[#4A6878] mt-2">Stock varies by store. No prices here: they change too often.</div>
    </div>
  );
  const renderWalmartRun = () => {
    const f = state.fish || 'anything';
    const reel = state.reel;
    const t = state.time || slotAt(daySlots(lastKnownPosition()));
    const lures = getLures(state.sky || 'partly', state.water || 'stained', state.temp || 'cool', f, t, state.pressure || undefined, reel, liveBait);
    const plan = getGamePlanABC(f, lures, matchOwnedGear(gear, state.fish, state.water), reel, liveBait);
    const forToday = planShoppingItems(plan);
    const extras = getWalmart(f, state.water || 'stained', t, reel).filter(w => !plan.some(p => p.lure === w.name) && baitOk(w.name, f));
    const basics = shoppingBasics(f, reel);
    const toggle = (name: string) => setWalmartChecked(prev => {
      const next = prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name];
      try { localStorage.setItem('novacast_walmart_checked', JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
    const pill = (active: boolean) => `px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${active ? 'bg-[rgba(186,232,255,0.15)] border-[rgba(186,232,255,0.4)] text-[#BAE8FF]' : 'bg-[#060b10] border-[#1A3346] text-[#4A6878]'}`;
    const section = (title: string, items: WalmartItem[]) => (
      <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
        <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">{title}</div>
        {items.map(w => {
          const got = walmartChecked.includes(w.name);
          return (
            <button key={w.name} onClick={() => toggle(w.name)} className="w-full text-left flex gap-3 bg-[#060b10] border border-[#1A3346] rounded-xl p-3 mb-2 last:mb-0">
              <span className={`mt-0.5 w-4 h-4 shrink-0 rounded border ${got ? 'bg-[#7CCBE8] border-[#7CCBE8]' : 'border-[#4A6878]'}`} aria-hidden />
              <span>
                <span className={`block font-semibold text-sm ${got ? 'text-[#4A6878] line-through' : 'text-[#C8E4F0]'}`}>{w.name}</span>
                <span className="block text-xs text-[#7CCBE8] leading-relaxed">{w.detail}</span>
              </span>
            </button>
          );
        })}
      </div>
    );
    return (
      <div className="animate-fade-up pt-6 pb-6 space-y-3">
        <button onClick={() => setView('discovery')} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs bg-transparent border-none cursor-pointer">
          <ChevronLeft className="w-3.5 h-3.5" /> Back
        </button>
        <div className="font-display text-[28px] tracking-[2px] text-[#BAE8FF]">Gear Grab</div>
        <div className="text-xs text-[#A8C8D8] leading-relaxed">A shopping list built from today's plan. Tap an item when it's in your cart.</div>
        <div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Fishing for</div>
          <div className="flex flex-wrap gap-1.5">
            {[['bass', 'Bass'], ['smallmouth', 'Smallmouth'], ['crappie', 'Crappie'], ['bluegill', 'Bluegill'], ['catfish', 'Catfish'], ['trout', 'Trout'], ['anything', 'Anything']].map(([v, l]) => (
              <button key={v} onClick={() => setCondition('fish', v)} className={pill(f === v)}>{l}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Your reel</div>
          <div className="flex flex-wrap gap-1.5">
            {[['spinning', 'Spinning'], ['spincast', 'Spincast'], ['baitcaster', 'Baitcaster'], ['fly', 'Fly']].map(([v, l]) => (
              <button key={v} onClick={() => setCondition('reel', reel === v ? null : v)} className={pill(reel === v)}>{l}</button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Bait</div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setLiveBait(false)} className={pill(!liveBait)}>Artificial lures</button>
            <button onClick={() => setLiveBait(true)} className={pill(liveBait)}>Live bait</button>
          </div>
        </div>
        <button onClick={() => loadWeather()} disabled={weatherLoading} className="w-full py-2.5 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-xs font-semibold">
          {weatherLoading ? 'Getting weather…' : state.sky ? 'Update for current weather' : 'Match it to today\'s weather'}
        </button>
        {weatherLoaded && <div className="text-[11px] text-[#7CCBE8] text-center">{weatherLoaded}</div>}
        {section(reel === 'fly' ? 'Flies for today\'s plan' : 'Lures for today\'s plan', forToday)}
        {extras.length > 0 && section('Also worth grabbing', extras)}
        {section('Basics', basics)}
        {tacklebox.walmart.length > 0 && (
          <div className="bg-[#0c1822] border border-[rgba(230,180,90,0.3)] rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-[2px] text-[#E6B45A] font-semibold mb-3">Saved for later</div>
            {tacklebox.walmart.map(name => {
              const got = walmartChecked.includes(name);
              return (
                <div key={name} className="flex items-center gap-3 bg-[#060b10] border border-[#1A3346] rounded-xl p-3 mb-2 last:mb-0">
                  <button onClick={() => toggle(name)} aria-label={`Got ${name}`} className={`w-4 h-4 shrink-0 rounded border ${got ? 'bg-[#7CCBE8] border-[#7CCBE8]' : 'border-[#4A6878]'}`} />
                  <span className={`flex-1 text-sm ${got ? 'text-[#4A6878] line-through' : 'text-[#C8E4F0]'}`}>{name}</span>
                  <button onClick={() => toggleTacklebox('walmart', name)} className="text-[11px] text-[#4A6878] hover:text-[#FC8181] bg-transparent border-none cursor-pointer">Remove</button>
                </div>
              );
            })}
          </div>
        )}
        {walmartChecked.length > 0 && (
          <button onClick={() => { setWalmartChecked([]); try { localStorage.removeItem('novacast_walmart_checked'); } catch { /* ignore */ } }} className="text-[11px] text-[#4A6878] hover:text-[#FC8181]">Clear checkmarks</button>
        )}
        {wherToBuy}
      </div>
    );
  };

  // ── COMING SOON PLACEHOLDER (Walmart Run) ──────────────────────
  const renderComingSoon = (title: string, tagline: string) => (
    <div className="animate-fade-up pt-12 pb-6 text-center">
      <button onClick={() => setView('discovery')} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs transition-colors bg-transparent border-none cursor-pointer mb-8 mx-auto w-fit">
        <ChevronLeft className="w-3.5 h-3.5" /> Back
      </button>
      <div className="text-[#7CCBE8] text-2xl mb-3 tracking-widest select-none">✦</div>
      <div className="font-display text-[32px] tracking-[3px] text-[#BAE8FF] leading-none nova-glow mb-3">{title}</div>
      <div className="text-[11px] uppercase tracking-[3px] text-[#4A6878] mb-6">Coming Soon</div>
      <div className="text-sm text-[#A8C8D8] leading-relaxed max-w-[320px] mx-auto">{tagline}</div>
    </div>
  );

  // ── CATCH-LOG PRE-FILL (only values NovaCast actually has) ────────────
  // ── COACH ("Help me"): voice coach, rig photo check, your own AI ──────
  const coachNow = () => startOnTheBank(true);
  const renderCoach = () => {
    const f = state.fish || 'anything';
    const plan = getGamePlanABC(f, currentLures(), matchOwnedGear(gear, state.fish, state.water), state.reel, liveBait);
    const rig = onLine ? getRigPlan(onLine, state.fish, state.reel) : (plan[0] ? getRigPlan(plan[0].lure, state.fish, state.reel) : null);
    const today = readTodayWater();
    const water = state.locName && state.locName !== 'Your Current Spot' ? state.locName : today?.name;
    const bait = liveBait || usesBaitAnyway(f) ? 'live bait is fine' : 'artificial lures only, no live bait';
    const prompt = buildAiPrompt({
      waterName: water, waterKind: state.waterKind ?? today?.kind, waterAcres: state.waterAcres ?? today?.areaAcres ?? null,
      lat: getLocCoords().lat ?? today?.lat, lon: getLocCoords().lon ?? today?.lon,
      weather: weatherSummary || undefined, fish: state.fish, reel: state.reel, bait,
      onLine: onLine || undefined, rig: rig ? `${rig.hook} ${rig.weight}` : undefined,
      plan: plan.map(p => `Plan ${p.letter}: ${p.lure}`), gear: gear.map(g => [g.name, g.size, g.color].filter(Boolean).join(' ')),
    });
    const pill = (on: boolean) => `px-3 py-1.5 rounded-xl text-xs font-semibold border ${on ? 'bg-[rgba(186,232,255,0.15)] border-[rgba(186,232,255,0.4)] text-[#BAE8FF]' : 'bg-[#060b10] border-[#1A3346] text-[#4A6878]'}`;
    return (
      <div className="animate-fade-up pt-6 pb-8 space-y-3">
        <button onClick={() => setView('discovery')} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs bg-transparent border-none cursor-pointer">
          <ChevronLeft className="w-3.5 h-3.5" /> Back
        </button>
        <div>
          <div className="font-display text-[28px] tracking-[2px] text-[#BAE8FF] leading-none">Coach</div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mt-1">Help Me</div>
        </div>
        <div className="text-xs text-[#A8C8D8] leading-relaxed">Stuck, unsure, or hands full? Three ways to get help{water ? ` at ${water}` : ''}.</div>
        <div>
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Fishing for</div>
          <div className="flex flex-wrap gap-1.5">
            {[['bass', 'Bass'], ['smallmouth', 'Smallmouth'], ['crappie', 'Crappie'], ['bluegill', 'Bluegill'], ['catfish', 'Catfish'], ['trout', 'Trout']].map(([v, l]) => (
              <button key={v} onClick={() => setCondition('fish', v)} className={pill(state.fish === v)}>{l}</button>
            ))}
          </div>
        </div>
        <button onClick={coachNow} className="w-full text-left bg-[#0c1822] border border-[rgba(186,232,255,0.25)] rounded-2xl p-4 cursor-pointer flex items-center gap-3">
          <span className="shrink-0 w-10 h-10 rounded-full bg-[rgba(186,232,255,0.1)] flex items-center justify-center"><Headphones className="w-5 h-5 text-[#BAE8FF]" /></span>
          <span>
            <span className="block text-sm font-semibold text-[#C8E4F0]">Talk it through (hands-free)</span>
            <span className="block text-xs text-[#4A6878] leading-relaxed">Opens Cast and starts the voice coach. It knows your spot, the weather and what's on your line.</span>
          </span>
        </button>
        <RigCheck question={rigQuestion({ fish: state.fish, onLine: onLine || undefined, reel: state.reel, bait, rigAdvice: rig ? `${rig.hook} ${rig.weight}` : undefined, water })} />
        <OwnAiCard aiPromptText={prompt} startOpen />
      </div>
    );
  };

  const currentLures = (): Lure[] => {
    const { sky, water, temp, wind, pressure, fish, time, reel } = state;
    // The seasonal shortcut is bass-oriented; trout and fly fishing get their own picks.
    if (!sky && !water && !temp && !wind && !pressure && fish !== 'trout' && reel !== 'fly') return getGeneralBestRecommendation(MONTH).lures.filter(l => baitOk(l.name, fish));
    return getLures(sky || 'partly', water || 'stained', temp || 'cool', fish || 'anything', time || 'morning', pressure || undefined, reel, liveBait);
  };
  const getCatchDefaults = (): CatchDefaults => {
    const coords = getLocCoords();
    return {
      waterName: state.locName && state.locName !== 'Your Current Spot' ? state.locName : (state.loc || ''),
      species: state.fish || '',
      conditions: { time: state.time, sky: state.sky, water: state.water, temp: state.temp, wind: state.wind, pressure: state.pressure },
      weatherSummary,
      lat: coords.lat, lon: coords.lon,
      suggestedLures: currentLures().map(l => l.name),
    };
  };
  const openCatchLog = () => { setCatchSaved(false); setLoggingCatch(true); };

  // ── AI COACH CONTEXT (only what NovaCast actually has) ────────────────
  const buildCoachContext = (plan: { letter: string; lure: string; how: string }[]): CoachContext => {
    const coords = getLocCoords();
    const round = (n: number) => Math.round(n * 1000) / 1000; // ~100 m, enough for regional advice
    const conditions: Record<string, string> = {};
    (['time', 'sky', 'water', 'temp', 'wind', 'pressure', 'reel'] as const).forEach(k => {
      const v = state[k];
      if (v) conditions[k === 'temp' ? 'airTemp' : k === 'water' ? 'waterClarity' : k === 'pressure' ? 'pressureTrend' : k] = v;
    });
    conditions.bait = liveBait || usesBaitAnyway(state.fish || '') ? 'live bait is fine' : 'artificial lures only (no live bait)';
    const regs = getLocSpecialRegs();
    return {
      localTime: new Date().toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }),
      month: currentMonth,
      locationName: state.locName && state.locName !== 'Your Current Spot'
        ? [state.locName, state.waterKind && `(${state.waterKind.toLowerCase()}${typeof state.waterAcres === 'number' && state.waterAcres > 0 ? `, about ${state.waterAcres < 10 ? state.waterAcres.toFixed(1) : Math.round(state.waterAcres)} acres` : ''})`].filter(Boolean).join(' ')
        : undefined,
      lat: coords.lat !== null ? round(coords.lat) : undefined,
      lon: coords.lon !== null ? round(coords.lon) : undefined,
      weather: weatherSummary || undefined,
      targetSpecies: state.fish || undefined,
      conditions,
      lakeSpecies: getLocSpecies(),
      lakeRegulations: regs || undefined,
      ownedGear: gear.map(g => [g.name, g.category, g.size, g.color].filter(Boolean).join(', ')),
      currentPlan: plan.map(p => `${p.letter}: ${p.lure} — ${p.how}`),
    };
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
      const ownPicks = (f === 'trout' || state.reel === 'fly') && f !== 'catfish';
      lures = ownPicks ? getLures(s, w, tp, f, t, undefined, state.reel, liveBait) : general.lures.filter(l => baitOk(l.name, f));
      if (lures.length < 2) lures = getLures(s, w, tp, f, t, undefined, state.reel, liveBait);
      colors = general.colors; walmart = getWalmart(f, 'stained', t, state.reel);
      proTip = ownPicks ? getTroutSeasonTip(MONTH, state.reel) : general.tip;
      mv = { title: 'Seasonal Best — ' + currentMonth, depthPct: 40, moveText: `You skipped conditions, so here's the ${currentMonth.toLowerCase()} best bet. ${proTip}` };
    } else {
      mv = getFishMovement(t, s);
      mv = applyRecentWeatherToDepth(mv, recentWeather);
      if (pressure) { const baroImpact = getBarometricImpact(pressure); if (baroImpact) mv = { ...mv, depthPct: Math.max(5, Math.min(95, mv.depthPct + baroImpact.depthAdj)) }; }
      lures = getLures(s, w, tp, f, t, pressure || undefined, state.reel, liveBait);
      colors = getColors(s, w, t);
      walmart = getWalmart(f, w, t, state.reel);
      proTip = getProTip(s, w, tp, wind || 'light', f, t, loc || '', pressure || undefined);
    }

    const ownedMatches = matchOwnedGear(gear, fish, water);
    const plan = getGamePlanABC(f, lures, ownedMatches, state.reel, liveBait);
    // Shopping list leads with today's plan, so it changes with the conditions.
    walmart = [...planShoppingItems(plan), ...walmart.filter(w => !plan.some(p => p.lure === w.name) && baitOk(w.name, f))].slice(0, 7);
    const beginner = getBeginnerGuidance(f, time, sky, state.reel, liveBait);
    const retrieve = getRetrieveSpeed(temp, pressure, time, state.reel);
    const condText = describeConditions({ time, sky, water, temp, wind, pressure });
    const voiceConditions = [condText, weatherSummary && `Weather: ${weatherSummary}`].filter(Boolean).join('. ');

    const rwImpacts = getRecentWeatherImpact(recentWeather);
    const spots = getSpots(getLocSpots(), time || 'morning', sky || 'partly');
    const regs = getLocSpecialRegs();
    const coords = getLocCoords();

    // ── Shared between On the Bank and Game Plan ──
    const pickedWater = !!(state.loc || state.waterKind);
    const atWaterNow = pickedWater;
    const startBank = getStartingBank({ windFromDeg, wind, temp, sky, time, month: MONTH, waterKind: state.waterKind, fish });
    const nameForSpeech = locName && locName !== 'Your Current Spot' ? locName : '';
    // Until the angler says otherwise, they're fishing Plan A: show how to fish it right away.
    const lineNow = onLine || plan[0]?.lure || '';
    const lureInfo = lineNow ? lures.find(l => l.name === lineNow) : undefined;
    const cast = lineNow ? getCastPlan(lineNow, mv.depthPct, state.reel) : null;
    const rigLine = lineNow ? getRigPlan(lineNow, fish, state.reel) : null;
    const rigA = plan[0] ? getRigPlan(plan[0].lure, fish, state.reel) : null;
    const onLineIdx = plan.findIndex(p => p.lure === lineNow);
    const nextStep = lineNow ? (onLineIdx >= 0 ? plan[onLineIdx + 1] : plan[0]) : plan[1];
    const coachOpener = mode === 'bank'
      ? `Coach on${nameForSpeech ? ` at ${nameForSpeech}` : ''}. ${startBank.headline}. ${onLine && cast ? `You've got ${onLine} on. ${cast.castWhere}` : `Tie on ${plan[0]?.lure ?? 'your Plan A lure'}.`} Ask me anything.`
      : undefined;
    const whyLink = !isSkipped && (
      <button onClick={() => { setLearnTab('weather'); setActiveTab('learn'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
        className="w-full text-left flex items-center gap-2 text-[13px] text-[#7CCBE8] bg-transparent border-none cursor-pointer px-1 py-1">
        💡 <span className="underline underline-offset-2">Why these lures? See how the weather changes things</span>
      </button>
    );
    const coachContext: CoachContext = {
      ...buildCoachContext(plan),
      onLine: onLine || undefined,
      whereToStart: `${startBank.headline}. ${startBank.reason}`,
    };

    const aiPromptText = buildAiPrompt({
      waterName: nameForSpeech || undefined,
      waterKind: state.waterKind, waterAcres: state.waterAcres ?? null,
      lat: coords.lat, lon: coords.lon,
      weather: weatherSummary || undefined, conditions: condText || undefined,
      fish, reel: state.reel,
      bait: liveBait || usesBaitAnyway(fish || '') ? 'live bait is fine' : 'artificial lures only, no live bait',
      whereToStart: mode === 'bank' ? `${startBank.headline}. ${startBank.reason}` : undefined,
      onLine: onLine || undefined,
      rig: rigLine ? `${rigLine.hook} ${rigLine.weight}` : undefined,
      plan: plan.map(p => `Plan ${p.letter}: ${p.lure}`),
      gear: gear.map(g => [g.name, g.size, g.color].filter(Boolean).join(' ')),
    });
    const ownAiCard = <OwnAiCard aiPromptText={aiPromptText} />;

    const coachButton = (
      <button onClick={() => setCoachOpen(true)}
        className="w-full text-left bg-[#0c1822] border border-[rgba(186,232,255,0.25)] rounded-2xl p-4 cursor-pointer hover:border-[rgba(186,232,255,0.45)] transition-all flex items-center gap-3">
        <span className="shrink-0 w-10 h-10 rounded-full bg-[rgba(186,232,255,0.1)] flex items-center justify-center"><Headphones className="w-5 h-5 text-[#BAE8FF]" /></span>
        <span>
          <span className="block text-sm font-semibold text-[#C8E4F0]">Hands-free coach (optional)</span>
          <span className="block text-xs text-[#4A6878] leading-relaxed">Hands busy? Just talk. It already knows {nameForSpeech ? 'this water' : 'your spot'}, the weather{onLine ? ' and what\'s on your line' : ''}.</span>
        </span>
      </button>
    );

    const overlays = (
      <>
        {coachOpen && (
          <div className="fixed inset-0 z-50 bg-[#060b10] overflow-y-auto p-4" onClick={e => e.stopPropagation()}>
            <div className="max-w-[480px] mx-auto pt-4 pb-20 space-y-3">
              <button onClick={() => setCoachOpen(false)} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs bg-transparent border-none cursor-pointer">
                <ChevronLeft className="w-3.5 h-3.5" /> Back to {mode === 'bank' ? 'Cast' : 'your plan'}
              </button>
              <div className="font-display text-2xl tracking-[2px] text-[#BAE8FF]">Hands-Free Coach</div>
              <NovaCastVoiceCoach
                locName={nameForSpeech}
                plan={plan}
                beginner={beginner}
                retrieve={retrieve}
                conditionsSummary={voiceConditions}
                ownedMatches={ownedMatches}
                hasAnyGear={gear.length > 0}
                adaptations={TACTICAL_ADAPTATIONS}
                onLogCatch={openCatchLog}
                aiContext={coachContext}
                onEnsureConditions={() => { if (!weatherSummary && !weatherLoading) loadWeather(); }}
                autoStart
                opener={coachOpener}
                onClose={() => setCoachOpen(false)}
              />
            </div>
          </div>
        )}
        {loggingCatch && (
          <div className="fixed inset-0 z-50 bg-[rgba(6,11,16,0.94)] overflow-y-auto p-4" onClick={e => e.stopPropagation()}>
            <div className="max-w-[480px] mx-auto pt-6 pb-20">
              <CatchLogForm
                defaults={getCatchDefaults()}
                gear={gear}
                onSave={c => { saveCatch(c); setLoggingCatch(false); setCatchSaved(true); }}
                onCancel={() => setLoggingCatch(false)}
              />
            </div>
          </div>
        )}
      </>
    );

    const card = 'bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4';
    const onMovingWater = /river|creek|stream/i.test(state.waterKind || '');
    const troutRiverHint = fish === 'trout' && !onMovingWater ? (
      <button onClick={() => { setReconStreams(true); setView('recon'); }}
        className="w-full text-left bg-[#0c1822] border border-[rgba(186,232,255,0.25)] rounded-2xl p-4 cursor-pointer">
        <span className="block text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mb-1">Trout tip</span>
        <span className="block text-[13px] text-[#A8C8D8] leading-relaxed">Trout live mostly in cold rivers and creeks (and lakes stocked for winter). <span className="text-[#BAE8FF] font-semibold">Find rivers and creeks near you →</span></span>
      </button>
    ) : null;
    const stepLabel = (n: number, text: string) => (
      <div className="flex items-center gap-2 mb-2">
        <span className="w-5 h-5 rounded-full bg-[rgba(186,232,255,0.12)] text-[#BAE8FF] text-[11px] font-bold flex items-center justify-center shrink-0">{n}</span>
        <span className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold">{text}</span>
      </div>
    );

    if (mode === 'bank') {
      const ownedLures = gear.filter(g => !/rod|line|terminal/i.test(g.category)).map(g => [g.name, g.color].filter(Boolean).join(' '));
      const lureChoices = Array.from(new Set([
        ...plan.map(p => p.lure),
        ...lures.map(l => l.name),
        ...ownedLures,
      ])).slice(0, 9);
      const planLetter = (name: string) => plan.find(p => p.lure === name)?.letter;
      const pill = (active: boolean) => `px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all text-left ${active ? 'bg-[rgba(186,232,255,0.15)] border-[rgba(186,232,255,0.4)] text-[#BAE8FF]' : 'bg-[#060b10] border-[#1A3346] text-[#A8C8D8] hover:border-[rgba(186,232,255,0.2)]'}`;

      return (
        <div className="animate-slide-in space-y-3 pb-6">
          {!pickedWater && (
            <button onClick={() => setView('recon')}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[rgba(186,232,255,0.3)] text-[#BAE8FF] text-sm font-semibold bg-[rgba(186,232,255,0.06)] cursor-pointer">
              <MapPin className="w-4 h-4" /> Which lake or pond are you at? Pick it on the map
            </button>
          )}
          {regs && <div className="bg-[rgba(252,129,129,0.06)] border border-[rgba(252,129,129,0.2)] rounded-xl px-3 py-2.5 text-xs text-[#FC8181]">{regs}</div>}
          {troutRiverHint}
          {whyLink}

          {/* 1 · Where to start */}
          <div className={card}>
            {stepLabel(1, 'Where to start')}
            {weatherLoading && windFromDeg === null ? (
              <div className="text-sm text-[#4A6878]">Checking the wind…</div>
            ) : (
              <>
                <div className="font-display text-xl tracking-wide text-[#C8E4F0] leading-tight mb-1.5 flex items-center gap-2"><Compass className="w-5 h-5 text-[#7CCBE8] shrink-0" />{startBank.headline}</div>
                <div className="text-[13px] leading-relaxed text-[#A8C8D8]">{startBank.reason}</div>
                {state.waterGeometry && state.locLat !== null && state.locLon !== null && (
                  <>
                    <BankMap geometry={state.waterGeometry} lat={state.locLat} lon={state.locLon} towardDeg={startBank.towardDeg}
                      windFromDeg={state.wind && state.wind !== 'calm' ? windFromDeg : null} />
                    <div className="text-[10px] text-[#4A6878] mt-1.5 leading-relaxed">
                      {typeof startBank.towardDeg === 'number' && !/river|creek|stream/i.test(state.waterKind || '') ? 'Gold = the bank to start on, from the lake\'s outline and today\'s wind. ' : ''}The map can't see trees, docks, or where you can walk: pick the closest open spot on that side.
                    </div>
                  </>
                )}
              </>
            )}
            <button onClick={() => setShowSpotsMore(v => !v)} className="mt-2 text-[11px] text-[#7CCBE8] bg-transparent border-none cursor-pointer flex items-center gap-1 p-0">
              {showSpotsMore ? 'Less' : 'Other good spots, and how to read the wind'} <ChevronDown className={`w-3 h-3 transition-transform ${showSpotsMore ? 'rotate-180' : ''}`} />
            </button>
            {showSpotsMore && (
              <div className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#A8C8D8]">
                {startBank.alsoTry.map((t, i) => <div key={i}>• {t}</div>)}
                <div className="text-[#4A6878] pt-1">{startBank.howToTell}</div>
              </div>
            )}
          </div>

          {/* 2 · What's on your line */}
          <div className={card}>
            {stepLabel(2, 'Tie this on')}
            {onLine ? (
              <div className="flex items-center justify-between gap-2" data-testid="on-line">
                <div className="text-sm text-[#C8E4F0] font-semibold">{onLine}{planLetter(onLine) && <span className="ml-2 text-[10px] text-[#4A6878] font-normal">Plan {planLetter(onLine)}</span>}</div>
                <button onClick={() => { setOnLine(''); setShowOtherLures(true); }} className="text-[11px] text-[#7CCBE8] bg-transparent border-none cursor-pointer shrink-0">Change</button>
              </div>
            ) : plan[0] ? (
              <div data-testid="tie-this-on">
                <div className="text-[10px] uppercase tracking-[1.5px] text-[#7CCBE8] font-semibold">Plan A</div>
                <div className="text-base text-[#E8F4FA] font-semibold leading-snug mb-1">{plan[0].lure}</div>
                <div className="text-xs text-[#A8C8D8] leading-relaxed mb-2">{plan[0].how}</div>
                <div className="text-[11px] text-[#4A6878] mb-2">How to rig and fish it is right below.</div>
              </div>
            ) : null}
            {!onLine && (
              <>
                <button onClick={() => setShowOtherLures(v => !v)} className="text-[12px] text-[#7CCBE8] bg-transparent border-none cursor-pointer p-0 flex items-center gap-1">
                  Tied on something else? <ChevronDown className={`w-3 h-3 transition-transform ${showOtherLures ? 'rotate-180' : ''}`} />
                </button>
                {showOtherLures && (
                  <>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {lureChoices.map(name => (
                        <button key={name} onClick={() => { setOnLine(name); setShowOtherLures(false); }} className={pill(false)}>
                          {planLetter(name) && <span className="text-[#7CCBE8] mr-1">{planLetter(name)}</span>}{name}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-1.5 mt-2">
                      <input value={otherLure} onChange={e => setOtherLure(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && otherLure.trim()) { setOnLine(otherLure.trim()); setOtherLure(''); setShowOtherLures(false); } }}
                        placeholder="Something else? Type it" className="flex-1 bg-[#060b10] border border-[#1A3346] rounded-xl text-[#C8E4F0] text-xs px-3 py-2 outline-none placeholder-[#4A6878] focus:border-[rgba(186,232,255,0.4)]" />
                      <button onClick={() => { if (otherLure.trim()) { setOnLine(otherLure.trim()); setOtherLure(''); setShowOtherLures(false); } }} disabled={!otherLure.trim()} className="px-3 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-xs disabled:opacity-40">OK</button>
                    </div>
                  </>
                )}
              </>
            )}
            <div className="mt-3">
              <div className="text-[10px] uppercase tracking-[1.5px] text-[#4A6878] mb-1.5">Your reel (optional)</div>
              <div className="flex flex-wrap gap-1.5">
                {[['spinning', 'Spinning'], ['baitcaster', 'Baitcaster'], ['spincast', 'Spincast'], ['fly', 'Fly']].map(([v, l]) => (
                  <button key={v} onClick={() => setCondition('reel', state.reel === v ? null : v)} className={pill(state.reel === v)}>{l}</button>
                ))}
              </div>
            </div>
            <div className="mt-3">
              <div className="text-[10px] uppercase tracking-[1.5px] text-[#4A6878] mb-1.5">Bait</div>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => setLiveBait(false)} className={pill(!liveBait)}>Artificial lures</button>
                <button onClick={() => setLiveBait(true)} className={pill(liveBait)}>Live bait</button>
              </div>
              {usesBaitAnyway(fish || '') && <div className="text-[11px] text-[#4A6878] mt-1.5">Catfish are caught on bait almost every time, so the plan uses bait either way.</div>}
            </div>
          </div>

          <RigCheck question={rigQuestion({
            fish, onLine: onLine || undefined, reel: state.reel,
            bait: liveBait || usesBaitAnyway(fish || '') ? 'live bait is fine' : 'artificial lures',
            rigAdvice: rigLine ? `${rigLine.hook} ${rigLine.weight}` : undefined,
            water: nameForSpeech || undefined,
          })} />

          {/* 3 · How to fish it */}
          {lineNow && cast && (
            <div className={card}>
              {stepLabel(3, 'How to fish it')}
              {rigLine && (
                <div className="bg-[#060b10] border border-[#1A3346] rounded-xl p-3 mb-3 space-y-1.5 text-xs leading-relaxed text-[#A8C8D8]">
                  <div className="text-[10px] uppercase tracking-[1.5px] text-[#7CCBE8] font-semibold">How to rig it</div>
                  <div><span className="text-[#C8E4F0] font-semibold">Hook:</span> {rigLine.hook}</div>
                  <div><span className="text-[#C8E4F0] font-semibold">Weight:</span> {rigLine.weight}</div>
                  <div><span className="text-[#C8E4F0] font-semibold">Line:</span> {rigLine.line}</div>
                  <div><span className="text-[#C8E4F0] font-semibold">Knot:</span> {rigLine.knot}</div>
                </div>
              )}
              <div className="text-sm text-[#C8E4F0] font-semibold mb-2">Cast: {cast.castWhere}</div>
              <div className="space-y-1.5 text-[13px] leading-relaxed text-[#A8C8D8]">
                {cast.steps.map((t, i) => <div key={i}>{i + 1}. {t}</div>)}
              </div>
              {lureInfo?.technique && <div className="text-xs text-[#7CCBE8] leading-relaxed mt-2 border-l-2 border-[#1A3346] pl-2.5">With this lure: {lureInfo.technique}</div>}
              <div className="text-xs text-[#A8C8D8] leading-relaxed mt-2"><span className="text-[#C8E4F0] font-semibold">Speed:</span> {retrieve}</div>
            </div>
          )}

          {/* 4 · Not biting */}
          {lineNow && (
            <div className={card}>
              {stepLabel(4, 'No bites?')}
              {onLineIdx >= 0 && plan[onLineIdx] && <div className="text-xs text-[#4A6878] leading-relaxed mb-2">Switch when: {plan[onLineIdx].switchWhen}</div>}
              {nextStep ? (
                <>
                  <div className="text-[13px] text-[#A8C8D8] leading-relaxed"><span className="text-[#C8E4F0] font-semibold">Then try {nextStep.lure}.</span> {nextStep.how}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button onClick={() => setOnLine(nextStep.lure)} className="px-3 py-2 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-xs font-semibold bg-transparent cursor-pointer">I switched to it</button>
                    <SaveToGearGrab name={nextStep.lure} saved={tacklebox.walmart.includes(nextStep.lure)} onToggle={n => toggleTacklebox('walmart', n)} />
                  </div>
                </>
              ) : (
                <div className="text-[13px] text-[#A8C8D8] leading-relaxed">That was your last plan. The fish probably aren't on this bank: move to the next spot from step 1 and start over.</div>
              )}
              <button onClick={() => setShowAdaptations(v => !v)} className="mt-3 text-[11px] text-[#7CCBE8] bg-transparent border-none cursor-pointer flex items-center gap-1 p-0">
                Something changed? (bites but no hookups, sun came out, muddy water…) <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${showAdaptations ? 'rotate-180' : ''}`} />
              </button>
              {showAdaptations && (
                <div className="mt-2">
                  {TACTICAL_ADAPTATIONS.map(a => {
                    const isOpen = openAdapt === a.id;
                    return (
                      <div key={a.id} className="bg-[#060b10] border border-[#1A3346] rounded-xl mb-2 last:mb-0 overflow-hidden">
                        <button onClick={() => setOpenAdapt(isOpen ? null : a.id)} className="w-full flex items-center justify-between px-3 py-2.5 text-left bg-transparent border-none cursor-pointer">
                          <span className="text-sm text-[#C8E4F0]">{a.problem}</span>
                          <ChevronDown className={`w-4 h-4 text-[#4A6878] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {isOpen && (
                          <div className="px-3 pb-3 space-y-1.5 text-xs leading-relaxed">
                            <div className="text-[#4A6878]">{a.diagnosis}</div>
                            <div className="text-[#A8C8D8]"><span className="text-[#7CCBE8] font-semibold">Do this:</span> {a.adjustment}</div>
                            <div className="text-[#A8C8D8]"><span className="text-[#7CCBE8] font-semibold">Try:</span> {a.swap}</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {coachButton}

          {ownAiCard}

          {/* Everything else, folded away */}
          <button onClick={() => setShowMore(v => !v)} className="w-full py-2.5 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-xs font-semibold bg-transparent cursor-pointer flex items-center justify-center gap-1">
            {showMore ? 'Hide details' : 'More details: fish depth, colors, all lures'} <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showMore ? 'rotate-180' : ''}`} />
          </button>
          {showMore && (
            <div className="space-y-3">
              <div className={card}>
                <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Fish Depth Right Now</div>
                <div className="font-display text-base tracking-wide text-[#7CCBE8] mb-2">{mv.title}</div>
                <div className="text-[13px] leading-relaxed text-[#A8C8D8]">{mv.moveText}</div>
              </div>
              <div className={card}>
                <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Spots on This Kind of Water</div>
                {spots.map((sp, i) => <div key={i} className="mb-2 last:mb-0"><div className="text-sm text-[#C8E4F0] font-semibold">{sp.name}</div><div className="text-xs text-[#4A6878] leading-relaxed">{sp.detail}</div></div>)}
              </div>
              <div className={card}>
                <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">All Good Lures Today</div>
                {lures.map((l, i) => <div key={i} className="mb-2 last:mb-0"><div className="text-sm text-[#C8E4F0] font-semibold">{l.name}</div><div className="text-xs text-[#4A6878] leading-relaxed">{l.reason}</div></div>)}
              </div>
              <div className={card}>
                <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Best Colors Today</div>
                <div className="flex flex-wrap gap-2">
                  {colors.colors.map((c, i) => (
                    <div key={i} className="flex items-center gap-2 bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2 text-xs">
                      <div className="w-4 h-4 rounded-full border border-[rgba(255,255,255,0.12)]" style={{ background: c.hex }} />
                      <span className="text-[#C8E4F0]">{c.name}</span>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-[#4A6878] mt-2 leading-relaxed">{colors.reason}</div>
              </div>
              <div className={`${card} text-[13px] text-[#A8C8D8] leading-relaxed`}><strong className="text-[#C8E4F0]">Pro Tip:</strong> {proTip}</div>
            </div>
          )}

          <div className="text-center">
            {catchSaved
              ? <span className="text-xs text-[#7CCBE8]">Catch saved to your Tacklebox → Catches.</span>
              : <button onClick={openCatchLog} className="text-xs text-[#4A6878] hover:text-[#7CCBE8] bg-transparent border-none cursor-pointer underline underline-offset-2">Caught one? Log it (optional)</button>}
          </div>

          {overlays}

          <button onClick={() => { clearTodayWater(); setOnLineState(''); resetAll(); }} className="w-full py-3 bg-transparent text-[#4A6878] text-sm border border-[#1A3346] rounded-2xl cursor-pointer hover:border-[rgba(186,232,255,0.2)] hover:text-[#A8C8D8] transition-all">
            Done fishing here
          </button>
        </div>
      );
    }

    return (
      <div className="animate-slide-in space-y-3 pb-6">
        {whyLink}

        {/* Maps + special regs */}
        {/* Directions only to a water the angler actually picked (Recon or a curated lake), never to their own GPS spot. */}
        {(state.loc || state.waterKind) && coords.lat && coords.lon ? (
          <button onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lon}`, '_blank')}
            className="flex items-center gap-1.5 text-xs text-[#7CCBE8] hover:text-[#BAE8FF] transition-colors cursor-pointer bg-transparent border-none mb-1">
            <Navigation className="w-3.5 h-3.5" /> Directions to {state.locName || 'this water'}
          </button>
        ) : (
          <button onClick={() => setView('recon')}
            className="flex items-center gap-1.5 text-xs text-[#7CCBE8] hover:text-[#BAE8FF] transition-colors cursor-pointer bg-transparent border-none mb-1">
            <MapPin className="w-3.5 h-3.5" /> Which lake or pond are you at? Pick it on the map for spot tips
          </button>
        )}
        {regs && <div className="bg-[rgba(252,129,129,0.06)] border border-[rgba(252,129,129,0.2)] rounded-xl px-3 py-2.5 text-xs text-[#FC8181]">{regs}</div>}

        {troutRiverHint}
        {/* Hands-free coach: optional, on its own screen */}
        {coachButton}
        {ownAiCard}
        {atWaterNow && (
          <button onClick={() => { setMode('bank'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
            className="w-full py-2.5 rounded-xl border border-[#1A3346] text-[#7CCBE8] text-xs font-semibold bg-transparent cursor-pointer">
            At the water now? Switch to Cast
          </button>
        )}

        {/* Fish movement */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">Fish Depth Right Now</div>
          <div className="font-display text-lg tracking-wide text-[#7CCBE8] mb-3">{mv.title}</div>
          <div className="bg-[rgba(255,255,255,0.04)] rounded-full h-2 mb-2 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-[#BAE8FF] to-[#0E7490] depth-bar-animate" style={{ width: `${mv.depthPct}%` }} />
          </div>
          <div className="flex justify-between text-[9px] text-[#4A6878] mb-3">
            <span>Shallow (0–3 ft)</span><span>Mid (4–8 ft)</span><span>Deep (9 ft+)</span>
          </div>
          <div className="text-[13px] leading-relaxed text-[#A8C8D8]">{mv.moveText}</div>
        </div>

        {/* Barometric pressure */}
        {pressure && getBarometricImpact(pressure) && (
          <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-2">Barometric Pressure</div>
            <div className="font-display text-base tracking-wide text-[#7CCBE8] mb-2">{getBarometricImpact(pressure)!.title}</div>
            <div className="text-[13px] leading-relaxed text-[#A8C8D8]">{getBarometricImpact(pressure)!.text}</div>
          </div>
        )}

        {/* Recent weather impacts */}
        {rwImpacts && rwImpacts.length > 0 && (
          <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">How Recent Weather Affects Today</div>
            {rwImpacts.map((impact, i) => <div key={i} className="text-[13px] leading-relaxed mb-2.5 last:mb-0 text-[#A8C8D8]" dangerouslySetInnerHTML={{ __html: impact }} />)}
          </div>
        )}

        {/* Where to set up */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">Where to Set Up</div>
          {spots.map((sp, i) => (
            <div key={i} className="bg-[#060b10] border border-[#1A3346] rounded-xl p-3 mb-2 last:mb-0">
              <div className={`inline-block text-[9px] px-2 py-0.5 rounded-full mb-2 font-semibold tracking-wide ${i === 0 ? 'bg-[rgba(186,232,255,0.12)] text-[#BAE8FF]' : i === 1 ? 'bg-[rgba(168,200,216,0.1)] text-[#A8C8D8]' : 'bg-[rgba(255,255,255,0.05)] text-[#4A6878]'}`}>
                {i === 0 ? 'Best Right Now' : i === 1 ? 'Also Try' : 'Backup'}
              </div>
              <div className="font-semibold text-sm text-[#C8E4F0] mb-1">{sp.name}</div>
              <div className="text-xs text-[#4A6878] leading-relaxed">{sp.detail}</div>
            </div>
          ))}
        </div>

        {/* Start simple — plain-language beginner guidance */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">New to This? Start Simple</div>
          <div className="space-y-2 text-[13px] leading-relaxed text-[#A8C8D8]">
            <div><span className="text-[#C8E4F0] font-semibold">Tie on:</span> {beginner.tieOn}</div>
            {rigA && <div><span className="text-[#C8E4F0] font-semibold">Rig Plan A ({plan[0].lure}):</span> {rigA.hook} {rigA.weight}</div>}
            <div><span className="text-[#C8E4F0] font-semibold">Cast to:</span> {beginner.castWhere}</div>
            <div><span className="text-[#C8E4F0] font-semibold">Work it:</span> {beginner.howToWork}</div>
          </div>
        </div>

        {/* Lures — lure colors take spotlight on dark background */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">Best Lures For These Conditions</div>
          {lures.map((l, i) => (
            <div key={i} className={`rounded-xl p-3.5 mb-2 last:mb-0 border ${i === 0 ? 'border-[rgba(186,232,255,0.2)] bg-[rgba(186,232,255,0.03)]' : 'border-[#1A3346] bg-[#060b10]'}`}>
              <div className="flex justify-between items-start mb-1.5">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="font-semibold text-sm text-[#C8E4F0]">{l.name}</span>
                  {l.isBold && <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[rgba(168,200,216,0.1)] text-[#A8C8D8] font-semibold shrink-0">BOLD</span>}
                  <button onClick={() => toggleTacklebox('lures', l.name)} className={`shrink-0 transition-colors ${tacklebox.lures.includes(l.name) ? 'text-[#FC8181]' : 'text-[#4A6878] hover:text-[#BAE8FF]'}`}>
                    <Heart className="w-3.5 h-3.5" fill={tacklebox.lures.includes(l.name) ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className={`text-[9px] px-2 py-0.5 rounded-full font-semibold shrink-0 ml-2 ${i === 0 ? 'bg-[rgba(186,232,255,0.15)] text-[#BAE8FF]' : 'bg-[rgba(168,200,216,0.08)] text-[#4A6878]'}`}>
                  {i === 0 ? 'BEST PICK' : 'GOOD'}
                </div>
              </div>
              <div className="text-xs text-[#4A6878] leading-relaxed mb-1.5">{l.reason}</div>
              {l.talkingPoint && <div className="text-xs text-[#7CCBE8] leading-relaxed mb-1.5 border-l-2 border-[#1A3346] pl-2.5">Why: {l.talkingPoint}</div>}
              {l.technique && <div className="text-xs text-[#A8C8D8] leading-relaxed border-l-2 border-[rgba(168,200,216,0.15)] pl-2.5">How: {l.technique}</div>}
            </div>
          ))}
        </div>

        {/* Plan A → B → C */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-1">Your Plan If It's Not Working</div>
          <div className="text-xs text-[#4A6878] leading-relaxed mb-3">There's no magic lure. Start with A, and switch when the "switch when" happens.</div>
          {plan.map(p => (
            <div key={p.letter} className="bg-[#060b10] border border-[#1A3346] rounded-xl p-3 mb-2 last:mb-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-display text-base text-[#BAE8FF] w-5">{p.letter}</span>
                <span className="text-[10px] uppercase tracking-[1.5px] text-[#4A6878] font-semibold">{p.title}</span>
                {p.owned && <span className="text-[9px] px-2 py-0.5 rounded-full bg-[rgba(230,180,90,0.12)] text-[#E6B45A] font-semibold">IN YOUR BOX</span>}
              </div>
              <div className="font-semibold text-sm text-[#C8E4F0] mb-1 flex items-center justify-between gap-2"><span>{p.lure}</span>
                {!p.owned && <SaveToGearGrab name={p.lure} saved={tacklebox.walmart.includes(p.lure)} onToggle={n => toggleTacklebox('walmart', n)} />}</div>
              <div className="text-xs text-[#A8C8D8] leading-relaxed mb-1.5">{p.how}</div>
              <div className="text-[11px] text-[#7CCBE8] leading-relaxed border-l-2 border-[#1A3346] pl-2.5">Switch when: {p.switchWhen}</div>
            </div>
          ))}
          <div className="text-xs text-[#A8C8D8] leading-relaxed mt-3"><span className="text-[#C8E4F0] font-semibold">Retrieve speed:</span> {retrieve}</div>
        </div>

        {/* From the user's own saved gear (only if they've added any) */}
        {gear.length > 0 && (
          <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
            <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">From Your Tacklebox</div>
            {ownedMatches.length === 0 ? (
              <div className="text-xs text-[#4A6878] leading-relaxed">Nothing in My Gear is marked for {fish && fish !== 'anything' ? fish : 'this species'}{water ? ` in ${water} water` : ''}. Go with the plan above.</div>
            ) : ownedMatches.slice(0, 4).map(g => (
              <div key={g.id} className="bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2.5 mb-2 last:mb-0">
                <div className="text-sm text-[#C8E4F0]">{g.name}</div>
                <div className="text-[11px] text-[#4A6878]">{[g.category, g.size, g.color].filter(Boolean).join(' · ')}</div>
              </div>
            ))}
          </div>
        )}

        {/* Fish aren't biting? — in-session adjustments */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3 flex items-center gap-1.5"><LifeBuoy className="w-3.5 h-3.5" /> Fish Aren't Biting? What Changed?</div>
          {TACTICAL_ADAPTATIONS.map(a => {
            const isOpen = openAdapt === a.id;
            return (
              <div key={a.id} className="bg-[#060b10] border border-[#1A3346] rounded-xl mb-2 last:mb-0 overflow-hidden">
                <button onClick={() => setOpenAdapt(isOpen ? null : a.id)} className="w-full flex items-center justify-between px-3 py-2.5 text-left bg-transparent border-none cursor-pointer">
                  <span className="text-sm text-[#C8E4F0]">{a.problem}</span>
                  <ChevronDown className={`w-4 h-4 text-[#4A6878] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-3 pb-3 space-y-1.5 text-xs leading-relaxed">
                    <div className="text-[#4A6878]">{a.diagnosis}</div>
                    <div className="text-[#A8C8D8]"><span className="text-[#7CCBE8] font-semibold">Do this:</span> {a.adjustment}</div>
                    <div className="text-[#A8C8D8]"><span className="text-[#7CCBE8] font-semibold">Try:</span> {a.swap}</div>
                    <div className="text-[#4A6878]">Why: {a.why}</div>
                  </div>
                )}
              </div>
            );
          })}
          <div className="text-[11px] text-[#4A6878] mt-2">Snagged, backlashed, or tangled? See Learn → 🛠️ Fix It.</div>
        </div>

        {/* Colors — swatches pop against dark */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">Best Colors Today</div>
          <div className="flex flex-wrap gap-2">
            {colors.colors.map((c, i) => (
              <div key={i} className="flex items-center gap-2 bg-[#060b10] border border-[#1A3346] rounded-xl px-3 py-2 text-xs">
                <div className="w-5 h-5 rounded-full flex-shrink-0 border border-[rgba(255,255,255,0.12)] shadow-lg" style={{ background: c.hex, boxShadow: `0 0 8px ${c.hex}40` }} />
                <span className="text-[#C8E4F0]">{c.name}</span>
                {c.tooltip && <Tooltip term={c.name} />}
                <button onClick={() => toggleTacklebox('colors', c.name)} className={`ml-0.5 transition-colors ${tacklebox.colors.includes(c.name) ? 'text-[#FC8181]' : 'text-[#4A6878] hover:text-[#BAE8FF]'}`}>
                  <Heart className="w-3 h-3" fill={tacklebox.colors.includes(c.name) ? 'currentColor' : 'none'} />
                </button>
              </div>
            ))}
          </div>
          <div className="text-xs text-[#4A6878] mt-2.5 leading-relaxed">{colors.reason}</div>
        </div>

        {/* Walmart */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl p-4">
          <div className="text-[10px] uppercase tracking-[2px] text-[#4A6878] font-semibold mb-3">Gear Grab: What to Get</div>
          {walmart.map((w, i) => (
            <div key={i} className="bg-[#060b10] border border-[#1A3346] rounded-xl p-3 mb-2 last:mb-0">
              <div className="flex items-center justify-between mb-1">
                <div className="font-semibold text-sm text-[#C8E4F0]">{w.name}</div>
                <button onClick={() => toggleTacklebox('walmart', w.name)} className={`transition-colors ${tacklebox.walmart.includes(w.name) ? 'text-[#FC8181]' : 'text-[#4A6878] hover:text-[#BAE8FF]'}`}>
                  <Heart className="w-3.5 h-3.5" fill={tacklebox.walmart.includes(w.name) ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div className="text-xs text-[#7CCBE8] leading-relaxed">{w.detail}</div>
              {w.price && <div className="text-[11px] text-[#A8C8D8] font-semibold mt-1">{w.price}</div>}
            </div>
          ))}
          <button onClick={() => setView('walmartrun')} className="text-[11px] text-[#7CCBE8] mt-2 bg-transparent border-none cursor-pointer p-0 underline underline-offset-2">Open Gear Grab: checklist and where to buy (Walmart, Bass Pro, Academy, bait shops)</button>
        </div>

        {/* Pro tip */}
        <div className="bg-[#0c1822] border border-[#1A3346] rounded-2xl px-4 py-3.5 text-[13px] text-[#A8C8D8] leading-relaxed">
          <strong className="text-[#C8E4F0]">Pro Tip:</strong> {proTip}
        </div>

        {/* Optional catch log — quiet, never pushed */}
        <div className="text-center">
          {catchSaved
            ? <span className="text-xs text-[#7CCBE8]">Catch saved to your Tacklebox → Catches.</span>
            : <button onClick={openCatchLog} className="text-xs text-[#4A6878] hover:text-[#7CCBE8] bg-transparent border-none cursor-pointer underline underline-offset-2">Caught one? Log it (optional)</button>}
        </div>

        {overlays}

        {/* Redo */}
        <button onClick={resetAll} className="w-full py-3 bg-transparent text-[#4A6878] text-sm border border-[#1A3346] rounded-2xl cursor-pointer hover:border-[rgba(186,232,255,0.2)] hover:text-[#A8C8D8] transition-all">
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
          <button onClick={resetAll} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs transition-colors bg-transparent border-none cursor-pointer mb-4">
            <ChevronLeft className="w-3.5 h-3.5" /> New Search
          </button>
          <div className="font-display text-[32px] tracking-[3px] text-[#BAE8FF] leading-none nova-glow">{locName}</div>
          {state.waterKind && (
            <div className="text-[11px] text-[#4A6878] mt-2">
              {state.waterKind}
              {typeof state.waterAcres === 'number' && state.waterAcres > 0 && <> · approx. {state.waterAcres < 10 ? state.waterAcres.toFixed(1) : Math.round(state.waterAcres)} acres</>}
              {state.waterSource && <> · Source: {state.waterSource}</>}
              {' '}· {ACCESS_WORDS[state.waterAccess || 'unknown'] || 'Access unknown'}
            </div>
          )}
          {species.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {species.map((sp, i) => (
                <span key={i} className="text-[10px] px-2.5 py-1 rounded-full bg-[rgba(186,232,255,0.07)] border border-[#1A3346] text-[#7CCBE8] font-medium">{sp}</span>
              ))}
            </div>
          )}
        </div>

        {/* Tab bar */}
        <div className="sticky top-0 z-30 bg-[#060b10] border-b border-[#1A3346] mb-4 -mx-4 px-4">
          <div className="flex">
            <button className={`workspace-tab ${activeTab === 'recommendations' ? 'active' : ''}`} onClick={() => setActiveTab('recommendations')}>
              <Fish className="w-[18px] h-[18px]" />
              {mode === 'bank' ? 'Cast' : 'Plan'}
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
          <div className="relative h-[2px] bg-[#1A3346]">
            <div
              className="absolute top-0 h-full bg-[#BAE8FF] transition-all duration-200 rounded-full"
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
              onAutoFillWeather={() => loadWeather()}
              weatherLoading={weatherLoading}
              weatherLoaded={weatherLoaded}
              liveBait={liveBait}
              onLiveBait={setLiveBait}
              summary={weatherSummary || describeConditions({ time: state.time, sky: state.sky, water: state.water, temp: state.temp, wind: state.wind, pressure: state.pressure })}
            />
            <div className="pt-4">
              {renderRecommendations()}
            </div>
          </div>
        )}
        {activeTab === 'learn' && (
          <div className="-mx-4">
            <NovaCastReference onClose={() => setActiveTab('recommendations')} inline initialTab={learnTab} rigId={learnRig} today={{ temp: state.temp, pressure: state.pressure, sky: state.sky, time: state.time, wind: state.wind, water: state.water }} />
          </div>
        )}
        {activeTab === 'tacklebox' && (
          <div className="-mx-4">
            <NovaCastTacklebox
              onBack={() => setActiveTab('recommendations')}
              externalTacklebox={tacklebox}
              onToggleSaved={toggleTacklebox}
              gear={gear}
              onSaveGear={saveGear}
              onDeleteGear={deleteGear}
              catches={catches}
              onSaveCatch={saveCatch}
              onDeleteCatch={deleteCatch}
              catchDefaults={getCatchDefaults()}
            />
          </div>
        )}
      </div>
    );
  };

  // ── ADMIN ──────────────────────────────────────────────────────────
  const renderAdmin = () => (
    <div className="fixed inset-0 bg-[#060b10] z-50 overflow-y-auto p-6 pb-20">
      <div className="max-w-[480px] mx-auto">
        <div className="font-display text-[28px] tracking-[2px] text-[#A8C8D8] mb-1">Admin</div>
        <div className="text-xs text-[#4A6878] mb-5">Hidden panel</div>
        {!adminAuthed ? (
          <div className="flex flex-col gap-2.5">
            <input type="password" value={adminPw} onChange={e => setAdminPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && adminLogin()} placeholder="Password" className="w-full bg-[#0c1822] border border-[#1A3346] rounded-lg text-[#C8E4F0] text-sm px-3 py-2.5 outline-none focus:border-[rgba(186,232,255,0.4)]" />
            {adminMsg && <div className={`text-sm text-center py-2 rounded-lg ${adminMsg.type === 'success' ? 'bg-[rgba(186,232,255,0.1)] text-[#BAE8FF]' : 'bg-[rgba(252,129,129,0.1)] text-[#FC8181]'}`}>{adminMsg.text}</div>}
            <button onClick={adminLogin} className="w-full py-3.5 bg-[#A8C8D8] text-[#060b10] font-display text-lg tracking-[2px] rounded-xl cursor-pointer border-none">UNLOCK</button>
            <button onClick={() => setShowAdmin(false)} className="w-full py-2.5 bg-transparent text-[#4A6878] text-sm border border-[#1A3346] rounded-xl cursor-pointer hover:border-[#4A6878] transition-all">Back</button>
          </div>
        ) : (
          <div>
            {adminMsg && <div className={`text-sm text-center py-2 rounded-lg mb-2.5 ${adminMsg.type === 'success' ? 'bg-[rgba(186,232,255,0.1)] text-[#BAE8FF]' : 'bg-[rgba(252,129,129,0.1)] text-[#FC8181]'}`}>{adminMsg.text}</div>}
            <div className="text-sm text-[#7CCBE8] mb-4">Admin lakes: {adminLakes.length}</div>
            {adminLakes.map(l => (
              <div key={l.id} className="bg-[#0c1822] border border-[#1A3346] rounded-xl p-3 mb-2 flex justify-between items-center">
                <div><div className="font-semibold text-sm text-[#C8E4F0]">{l.name}</div><div className="text-xs text-[#4A6878]">{l.location}</div></div>
                <button onClick={() => deleteAdminLake(l.id)} className="text-[#FC8181] bg-transparent border-none cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={() => setShowAdmin(false)} className="w-full py-2.5 bg-transparent text-[#4A6878] text-sm border border-[#1A3346] rounded-xl cursor-pointer hover:border-[#4A6878] transition-all mt-4">Back</button>
          </div>
        )}
      </div>
    </div>
  );

  // ── MAIN RENDER ──────────────────────────────────────────────────────
  return (
    <div className="relative z-10 max-w-[480px] mx-auto px-4" onClick={() => setTooltipOpen(null)}>
      {view === 'discovery' && renderDiscovery()}
      {askToday && (
        <div className="fixed inset-0 z-[2000] bg-[rgba(0,0,0,0.6)] flex items-end sm:items-center justify-center p-4" role="dialog" aria-label="Where are you fishing?">
          <div className="w-full max-w-[420px] bg-[#0c1822] border border-[rgba(186,232,255,0.3)] rounded-2xl p-5">
            <div className="text-[10px] uppercase tracking-[2px] text-[#7CCBE8] font-semibold mb-1">Where are you fishing?</div>
            <div className="font-display text-xl tracking-wide text-[#C8E4F0] leading-tight mb-4">At {askToday.water.name}?</div>
            <button
              onClick={() => { const { water, coach } = askToday; setAskToday(null); fishHere(water); if (coach) setTimeout(() => setCoachOpen(true), 60); }}
              className="w-full py-3 rounded-xl bg-[rgba(186,232,255,0.12)] border border-[rgba(186,232,255,0.35)] text-[#BAE8FF] text-sm font-semibold cursor-pointer mb-2"
            >
              Yes, I'm at {askToday.water.name}
            </button>
            <button
              onClick={() => { const { coach } = askToday; setAskToday(null); clearTodayWater(); setOnLineState(''); startHere(); if (coach) setTimeout(() => setCoachOpen(true), 60); }}
              className="w-full py-3 rounded-xl border border-[#1A3346] text-[#A8C8D8] text-sm font-semibold cursor-pointer bg-transparent"
            >
              No, somewhere else (use where I am now)
            </button>
            <button onClick={() => setAskToday(null)} className="w-full text-center text-[11px] text-[#4A6878] mt-3 bg-transparent border-none cursor-pointer">Cancel</button>
          </div>
        </div>
      )}

      {view === 'recon' && (
        <NovaCastRecon onBack={() => { setReconStreams(false); setView('discovery'); }} waterBodies={waterBodies} onFishHere={w => { setReconStreams(false); fishHere(w); }} onGoing={saveTodayWater} startOnStreams={reconStreams}
          onPlanTrip={() => setView('trip')} onPlanDay={() => setView('wizard')} startInDrive={reconDrive} />
      )}

      {view === 'walmartrun' && renderWalmartRun()}

      {view === 'coach' && renderCoach()}
      {view === 'play' && (
        <div className="animate-fade-up pt-4 pb-6">
          <button onClick={() => setView('discovery')} className="flex items-center gap-1 text-[#4A6878] hover:text-[#7CCBE8] text-xs transition-colors bg-transparent border-none cursor-pointer mb-4">
            <ChevronLeft className="w-3.5 h-3.5" /> Back
          </button>
          <div className="font-display text-[28px] tracking-[2px] text-[#BAE8FF] leading-none mb-1">Play: Rig It Right</div>
          <div className="text-[12px] text-[#7A98A8] mb-4">Rig it, cast it, catch it. Stuck? Each level links to its lesson in Learn.</div>
          <RigItRight onLearn={id => { setLearnTab('rigs'); setLearnRig(id); setView('workspace'); setActiveTab('learn'); window.scrollTo({ top: 0 }); }} />
        </div>
      )}

      {view === 'trip' && (
        <TripPlanner onBack={() => setView('recon')} curated={waterBodies} onFishHere={fishHere}
          savedGear={tacklebox.walmart} onSaveGear={(name: string) => toggleTacklebox('walmart', name)} />
      )}

      {view === 'wizard' && (
        <NovaCastWizard
          onComplete={(wizardState: WizardState) => {
            setState(wizardState);
            setMode('plan');
            setCoachOpen(false);
            setView('workspace');
            setActiveTab('recommendations');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenRecon={(wizardState: WizardState) => { setState(wizardState); setView('recon'); }}
          onPlanTrip={() => setView('trip')}
          waterBodies={waterBodies}
          customLakes={customLakes}
          adminLakes={adminLakes}
        />
      )}

      {view === 'workspace' && renderWorkspace()}

      {showAdmin && renderAdmin()}
    </div>
  );
}
