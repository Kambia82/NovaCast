// "Today's water": the lake or pond the angler picked in Recon, kept on the
// phone so it survives a trip to Google Maps (Android often reloads the tab)
// and is waiting when they open the app at the water. Expires after 18 hours.

import type { SelectedWater } from '../NovaCastRecon';

const KEY = 'novacast_today_water';
const ON_LINE_KEY = 'novacast_on_line';
const MAX_AGE_MS = 18 * 3600e3;

export function saveTodayWater(w: SelectedWater) {
  try {
    let json = JSON.stringify({ ...w, savedAt: Date.now() });
    // Keep the outline only if it's a reasonable size for phone storage.
    if (json.length > 150000) json = JSON.stringify({ ...w, geometry: null, savedAt: Date.now() });
    localStorage.setItem(KEY, json);
  } catch { /* ignore */ }
}

export function readTodayWater(): SelectedWater | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!v || typeof v.lat !== 'number' || typeof v.lon !== 'number' || Date.now() - (v.savedAt || 0) > MAX_AGE_MS) return null;
    const { savedAt: _s, ...w } = v;
    return w as SelectedWater;
  } catch { return null; }
}

export function clearTodayWater() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(ON_LINE_KEY); } catch { /* ignore */ }
}

/** The lure the angler said is on their line today. */
export function readOnLine(): string {
  try {
    const v = JSON.parse(localStorage.getItem(ON_LINE_KEY) || 'null');
    return v && Date.now() - (v.at || 0) < MAX_AGE_MS && typeof v.lure === 'string' ? v.lure : '';
  } catch { return ''; }
}

export function saveOnLine(lure: string) {
  try {
    if (lure) localStorage.setItem(ON_LINE_KEY, JSON.stringify({ lure, at: Date.now() }));
    else localStorage.removeItem(ON_LINE_KEY);
  } catch { /* ignore */ }
}
