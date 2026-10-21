// Forecast — hourly (3-hour steps) and daily outlook for a location.
//
// Source: OpenWeatherMap's free 5-day / 3-hour forecast endpoint, the same key
// the Lake Snapshot already uses. Everything here is a *forecast* (a model's
// prediction), never an observation, and the UI labels it that way.
//
// Daily rows are aggregated from the 3-hour steps that fall on that local
// date; a day with fewer than 8 steps (today, or the last day of the window)
// is flagged `partial` so its high/low isn't presented as a full-day value.

import { hpaToInHg } from '../../lib/units';

export interface ForecastSlot {
  atISO: string;
  /** Local (to the location) hour label, e.g. "3 PM". */
  hourLabel: string;
  /** Local hour 0-23 at the location. */
  localHour: number;
  tempF: number;
  pressureInHg: number;
  humidityPct: number;
  windMph: number;
  windDir: string | null;
  gustMph: number | null;
  /** Probability of precipitation, 0-100. */
  popPct: number;
  cloudPct: number;
  weatherId: number;
  conditionText: string;
  isNight: boolean;
}

export interface ForecastDay {
  dateKey: string;
  label: string;
  highF: number;
  lowF: number;
  maxWindMph: number;
  maxPopPct: number;
  weatherId: number;
  conditionText: string;
  slotCount: number;
  partial: boolean;
}

export interface PressureOutlook {
  fromInHg: number;
  toInHg: number;
  deltaInHg: number;
  hours: number;
}

export interface Forecast {
  provider: 'openweathermap';
  place: string | null;
  fetchedAt: string;
  slots: ForecastSlot[];
  days: ForecastDay[];
  /**
   * Change between the first forecast step and the step ~24h later. This is
   * a forecast model's projection across many values — NOT a measured trend
   * and not derived from a single reading. Labelled as such in the UI.
   */
  pressureOutlook: PressureOutlook | null;
}

export type ForecastResult =
  | { ok: true; forecast: Forecast }
  | { ok: false; reason: 'no-key' | 'no-location' | 'offline' | 'error'; message: string };

const DIRS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
const degToCompass = (deg: number) => DIRS[Math.round(deg / 22.5) % 16];
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function localParts(unixSec: number, tzOffsetSec: number) {
  const d = new Date((unixSec + tzOffsetSec) * 1000);
  return { dateKey: d.toISOString().slice(0, 10), hour: d.getUTCHours(), dow: d.getUTCDay() };
}

function hourLabel(h: number): string {
  const suffix = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export async function getForecast(
  lat: number | null,
  lon: number | null,
  apiKey: string | undefined,
): Promise<ForecastResult> {
  if (!apiKey) return { ok: false, reason: 'no-key', message: 'Forecasts need a weather API key, and this build doesn\'t have one configured.' };
  if (lat == null || lon == null) return { ok: false, reason: 'no-location', message: 'Choose a water or allow location to see a forecast.' };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, reason: 'offline', message: 'You\'re offline. Forecasts need a connection.' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=imperial`;
    const res = await fetch(url, { signal: controller.signal });
    const data: any = await res.json().catch(() => null);
    if (!res.ok || !data || String(data.cod) !== '200' || !Array.isArray(data.list)) {
      const detail = data?.message ? ` (${data.message})` : ` (${res.status})`;
      return { ok: false, reason: 'error', message: `The forecast service returned an error${detail}. Try again shortly.` };
    }

    const tz: number = typeof data.city?.timezone === 'number' ? data.city.timezone : 0;
    const slots: ForecastSlot[] = data.list
      .filter((it: any) => typeof it?.dt === 'number' && typeof it?.main?.temp === 'number')
      .map((it: any) => {
        const p = localParts(it.dt, tz);
        return {
          atISO: new Date(it.dt * 1000).toISOString(),
          hourLabel: hourLabel(p.hour),
          localHour: p.hour,
          tempF: Math.round(it.main.temp),
          pressureInHg: hpaToInHg(it.main.pressure),
          humidityPct: Math.round(it.main.humidity ?? 0),
          windMph: Math.round(it.wind?.speed ?? 0),
          windDir: typeof it.wind?.deg === 'number' ? degToCompass(it.wind.deg) : null,
          gustMph: typeof it.wind?.gust === 'number' ? Math.round(it.wind.gust) : null,
          popPct: Math.round((it.pop ?? 0) * 100),
          cloudPct: it.clouds?.all ?? 0,
          weatherId: it.weather?.[0]?.id ?? 800,
          conditionText: cap(String(it.weather?.[0]?.description ?? '')),
          isNight: String(it.sys?.pod ?? 'd') === 'n',
        };
      });

    const byDay = new Map<string, { slots: ForecastSlot[]; dow: number }>();
    data.list.forEach((it: any, i: number) => {
      if (!slots[i]) return;
      const p = localParts(it.dt, tz);
      if (!byDay.has(p.dateKey)) byDay.set(p.dateKey, { slots: [], dow: p.dow });
      byDay.get(p.dateKey)!.slots.push(slots[i]);
    });

    const todayKey = localParts(Math.floor(Date.now() / 1000), tz).dateKey;
    const days: ForecastDay[] = [...byDay.entries()].map(([dateKey, { slots: s, dow }]) => {
      // Representative condition: the step closest to local midday.
      const midday = s.reduce((best, cur) =>
        Math.abs(cur.localHour - 13) < Math.abs(best.localHour - 13) ? cur : best, s[0]);
      return {
        dateKey,
        label: dateKey === todayKey ? 'Today' : DAY_NAMES[dow],
        highF: Math.max(...s.map(x => x.tempF)),
        lowF: Math.min(...s.map(x => x.tempF)),
        maxWindMph: Math.max(...s.map(x => x.windMph)),
        maxPopPct: Math.max(...s.map(x => x.popPct)),
        weatherId: midday.weatherId,
        conditionText: midday.conditionText,
        slotCount: s.length,
        partial: s.length < 8,
      };
    });

    const later = slots[8] ?? slots[slots.length - 1];
    const pressureOutlook = slots.length >= 2 && later
      ? {
          fromInHg: slots[0].pressureInHg,
          toInHg: later.pressureInHg,
          deltaInHg: Math.round((later.pressureInHg - slots[0].pressureInHg) * 100) / 100,
          hours: Math.round((Date.parse(later.atISO) - Date.parse(slots[0].atISO)) / 3600000),
        }
      : null;

    return {
      ok: true,
      forecast: {
        provider: 'openweathermap',
        place: data.city?.name || null,
        fetchedAt: new Date().toISOString(),
        slots,
        days,
        pressureOutlook,
      },
    };
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      reason: 'error',
      message: aborted ? 'The forecast service took too long to respond. Try again.' : 'Couldn\'t reach the forecast service. Check your connection and try again.',
    };
  } finally {
    clearTimeout(timer);
  }
}
