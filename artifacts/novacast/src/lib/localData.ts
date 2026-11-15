// Optional, device-local user data (no account required).
// Same approach as the existing `novacast_tacklebox` key in App.tsx.
// Firestore sync is deliberately deferred to Priority 6 (optional auth).

export interface GearItem {
  id: string;
  name: string;
  category: string;          // e.g. Soft Plastic, Crankbait, Spinnerbait, Jig, Topwater, Live/Natural Bait, Terminal, Other
  size: string;              // weight / length, free text ("3/8 oz", '5"')
  color: string;
  brand: string;
  rod: string;
  reel: string;
  lineType: string;          // Monofilament | Fluorocarbon | Braid | ''
  lineLb: string;
  species: string[];         // species keys: bass, smallmouth, crappie, catfish, bluegill, trout
  clarity: string[];         // clear, stained, murky, green
  notes: string;
  favorite: boolean;
}

export interface CatchConditions {
  time?: string | null;
  sky?: string | null;
  water?: string | null;
  temp?: string | null;
  wind?: string | null;
  pressure?: string | null;
}

export interface CatchEntry {
  id: string;
  createdAt: string;         // ISO timestamp
  waterName: string;
  species: string;
  lure: string;
  color: string;
  rod: string;
  reel: string;
  line: string;
  lengthIn: string;
  weightLb: string;
  /** Only values NovaCast actually had (auto-filled or user-entered). */
  conditions: CatchConditions;
  /** The weather auto-fill summary at the time, if weather was fetched. */
  weatherSummary: string;
  lat: number | null;
  lon: number | null;
  notes: string;
}

export const GEAR_KEY = 'novacast_gear';
export const CATCHES_KEY = 'novacast_catches';
export const SPOTS_KEY = 'novacast_spots';

/** A water the angler saved from Recon. Private: stored on this device only. */
export interface SavedSpot {
  id: string;
  savedAt: string;
  name: string;
  note: string;
  lat: number;
  lon: number;
  kind: string;
  areaAcres: number | null;
  /** Where the map data came from (USGS 3DHP / OpenStreetMap / NovaCast database). */
  source: string;
  curatedKey: string | null;
  /** Streets around an unnamed pond, when Recon had looked them up. */
  streets: string[];
}

/** Same water, regardless of tiny float differences between lookups. */
export const spotKey = (lat: number, lon: number) => `${lat.toFixed(4)},${lon.toFixed(4)}`;

export function loadList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveList<T>(key: string, list: T[]): void {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* storage full or blocked */ }
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const SPECIES_OPTIONS: { value: string; label: string }[] = [
  { value: 'bass', label: 'Bass' },
  { value: 'smallmouth', label: 'Smallmouth' },
  { value: 'crappie', label: 'Crappie' },
  { value: 'catfish', label: 'Catfish' },
  { value: 'bluegill', label: 'Bluegill' },
  { value: 'trout', label: 'Trout' },
];

export const CLARITY_OPTIONS: { value: string; label: string }[] = [
  { value: 'clear', label: 'Clear' },
  { value: 'stained', label: 'Stained' },
  { value: 'murky', label: 'Murky' },
  { value: 'green', label: 'Green / Algae' },
];

export const GEAR_CATEGORIES = [
  'Soft Plastic', 'Crankbait', 'Spinnerbait / Bladed', 'Jig', 'Topwater', 'Spinner / Spoon',
  'Fly', 'Live / Natural Bait', 'Terminal (hooks, weights, rigs)', 'Rod / Reel', 'Line', 'Other',
];
