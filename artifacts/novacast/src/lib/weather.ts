// Weather auto-fill shared by App (Game Plan / On the Bank) and the Wizard.
//
// Source: Open-Meteo (api.open-meteo.com): free, no API key, nationwide.
// (The OpenWeatherMap key the app used before was rejected with 401 "Invalid
// API key" on 2026-11-16, so auto-fill silently never worked.)
//
// Pressure TREND is measured, not guessed: the current sea-level pressure is
// compared with the reading 3 hours ago. If that history is missing, pressure
// is left unset instead of inventing a trend.

export type Sky = 'sunny' | 'partly' | 'overcast' | 'rainy';
export type AirTemp = 'cold' | 'cool' | 'warm';
export type Wind = 'calm' | 'light' | 'strong';
export type PressureTrend = 'falling' | 'rising' | 'steady_low' | 'steady_high';

export interface WeatherAutoFill {
  placeName: string;
  tempF: number;
  windMph: number;
  pressureHpa: number;
  sky: Sky;
  temp: AirTemp;
  wind: Wind;
  /** null when no trend could be measured — the user can set it themselves. */
  pressure: PressureTrend | null;
  /** hPa change over the last ~3h, when known. */
  pressureDeltaHpa: number | null;
  /** Direction the wind blows FROM, in degrees (0 = north), when known. */
  windFromDeg: number | null;
  summary: string;
}

const SKY_LABEL: Record<Sky, string> = { sunny: 'Sunny', partly: 'Partly Cloudy', overcast: 'Overcast', rainy: 'Rainy' };
const WIND_LABEL: Record<Wind, string> = { calm: 'Calm', light: 'Light Breeze', strong: 'Windy' };
const PRESSURE_LABEL: Record<PressureTrend, string> = {
  falling: 'Pressure falling',
  rising: 'Pressure rising',
  steady_low: 'Pressure steady (low)',
  steady_high: 'Pressure steady (high)',
};

/** Change of at least this many hPa over ~3h counts as a real trend. */
const TREND_THRESHOLD_HPA = 1;

/** `earlierHpa` → `laterHpa`: a drop is "falling", a rise is "rising". */
export function classifyPressureTrend(earlierHpa: number, laterHpa: number): { trend: PressureTrend; delta: number } {
  const delta = Math.round((laterHpa - earlierHpa) * 10) / 10;
  if (delta <= -TREND_THRESHOLD_HPA) return { trend: 'falling', delta };
  if (delta >= TREND_THRESHOLD_HPA) return { trend: 'rising', delta };
  return { trend: laterHpa >= 1013 ? 'steady_high' : 'steady_low', delta };
}

/** WMO weather code (Open-Meteo) + cloud cover → the app's sky options. */
export function skyFrom(code: number, cloudPct: number): Sky {
  if (code >= 51) return 'rainy'; // drizzle, rain, snow, showers, thunderstorms
  if (code === 45 || code === 48) return 'overcast'; // fog
  return cloudPct >= 80 ? 'overcast' : cloudPct >= 30 ? 'partly' : 'sunny';
}

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const COMPASS_WORD: Record<string, string> = { N: 'north', NE: 'northeast', E: 'east', SE: 'southeast', S: 'south', SW: 'southwest', W: 'west', NW: 'northwest' };
/** 0–360° → "NW". */
export const compass = (deg: number) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
/** "NW" → "northwest". */
export const compassWord = (c: string) => COMPASS_WORD[c] ?? c;

const LAST_POS_KEY = 'novacast_last_pos';
/** Last place weather was fetched for (used for sunrise/sunset before a spot is chosen). */
export function lastKnownPosition(): { lat: number; lon: number } | null {
  try {
    const p = JSON.parse(localStorage.getItem(LAST_POS_KEY) || 'null');
    return p && typeof p.lat === 'number' && typeof p.lon === 'number' ? p : null;
  } catch { return null; }
}

/**
 * The phone's position for weather, without waiting forever: GPS can be slow
 * in a moving car or indoors. Uses a recent fix if there is one, gives the
 * phone 8 s, then falls back to the last place weather was fetched for.
 */
export function getPositionForWeather(): Promise<{ lat: number; lon: number } | null> {
  return new Promise(resolve => {
    const fallback = () => resolve(lastKnownPosition());
    if (typeof navigator === 'undefined' || !navigator.geolocation) { fallback(); return; }
    let done = false;
    const timer = setTimeout(() => { if (!done) { done = true; fallback(); } }, 9000);
    navigator.geolocation.getCurrentPosition(
      pos => { if (!done) { done = true; clearTimeout(timer); resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }); } },
      () => { if (!done) { done = true; clearTimeout(timer); fallback(); } },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

export async function fetchWeatherAutoFill(lat: number, lon: number): Promise<WeatherAutoFill> {
  try {
    return await fetchWeatherOnce(lat, lon);
  } catch {
    // One retry: phone connections drop for a moment, especially while driving.
    await new Promise(r => setTimeout(r, 1500));
    return fetchWeatherOnce(lat, lon);
  }
}

async function fetchWeatherOnce(lat: number, lon: number): Promise<WeatherAutoFill> {
  const url = 'https://api.open-meteo.com/v1/forecast'
    + `?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}`
    + '&current=temperature_2m,cloud_cover,wind_speed_10m,wind_direction_10m,weather_code,pressure_msl'
    + '&hourly=pressure_msl&past_hours=4&forecast_hours=1'
    + '&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  let data: any;
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Weather service returned an error (${res.status}).`);
    data = await res.json();
  } catch (err) {
    throw new Error(err instanceof Error && err.name === 'AbortError' ? 'The weather service took too long to answer.' : (err instanceof Error ? err.message : 'Weather unavailable.'));
  } finally {
    clearTimeout(timer);
  }
  const c = data?.current;
  if (!c || typeof c.temperature_2m !== 'number') throw new Error('Weather unavailable for this spot.');
  try { localStorage.setItem(LAST_POS_KEY, JSON.stringify({ lat, lon })); } catch { /* ignore */ }

  const tempF = Math.round(c.temperature_2m);
  const windMph = Math.round(c.wind_speed_10m ?? 0);
  const pressureHpa = Math.round(c.pressure_msl);
  const sky = skyFrom(Number(c.weather_code ?? 0), Number(c.cloud_cover ?? 0));
  const temp: AirTemp = tempF < 45 ? 'cold' : tempF < 60 ? 'cool' : 'warm';
  const wind: Wind = windMph <= 5 ? 'calm' : windMph <= 14 ? 'light' : 'strong';
  const windFromDeg = typeof c.wind_direction_10m === 'number' ? Math.round(c.wind_direction_10m) : null;
  const windPart = wind !== 'calm' && windFromDeg !== null ? `${WIND_LABEL[wind]} from the ${compass(windFromDeg)} (${windMph} mph)` : WIND_LABEL[wind];

  // Reading from ~3 hours before "now" in the hourly history.
  let pressure: PressureTrend | null = null;
  let pressureDeltaHpa: number | null = null;
  const times: string[] = data?.hourly?.time ?? [];
  const values: (number | null)[] = data?.hourly?.pressure_msl ?? [];
  const nowMs = new Date(String(c.time)).getTime();
  let earlier: number | null = null;
  for (let i = 0; i < times.length; i++) {
    const t = new Date(times[i]).getTime();
    if (typeof values[i] === 'number' && nowMs - t >= 2.5 * 3600e3 && nowMs - t <= 4 * 3600e3) earlier = values[i] as number;
  }
  if (earlier !== null && typeof c.pressure_msl === 'number') {
    const t = classifyPressureTrend(earlier, c.pressure_msl);
    pressure = t.trend;
    pressureDeltaHpa = t.delta;
  }

  const pressurePart = pressure
    ? `${PRESSURE_LABEL[pressure]} (${pressureHpa} hPa, ${pressureDeltaHpa! > 0 ? '+' : ''}${pressureDeltaHpa} over the last 3h)`
    : `${pressureHpa} hPa`;

  return {
    placeName: '',
    tempF, windMph, pressureHpa,
    sky, temp, wind, pressure, pressureDeltaHpa, windFromDeg,
    summary: `${tempF}°F · ${SKY_LABEL[sky]} · ${windPart} · ${pressurePart}`,
  };
}
