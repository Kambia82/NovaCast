// OpenWeatherMap proxy. The API key lives only in Secret Manager
// (OPENWEATHER_API_KEY, bound to the function at deploy time) — it is never
// shipped to the browser or the native apps.
//
// Responses are passed through in OpenWeather's own JSON shape (including its
// `cod`/`message` fields) so the existing client parsing stays unchanged.
// Proxy-side failures use the same shape: { cod: "<status>", message }.

const OWM_BASE = 'https://api.openweathermap.org/data/2.5';

export type WeatherKind = 'current' | 'forecast';

const PATH: Record<WeatherKind, string> = { current: 'weather', forecast: 'forecast' };

/** Seconds a CDN/browser may reuse a response — weather changes slowly. */
export const CACHE_SECONDS: Record<WeatherKind, number> = { current: 600, forecast: 1800 };

export function parseKind(raw: unknown): WeatherKind | null {
  return raw === 'current' || raw === 'forecast' ? raw : null;
}

/** ~1 km precision: plenty for weather, better cache reuse, less location detail sent upstream. */
export function roundCoord(v: number): number {
  return Math.round(v * 100) / 100;
}

export async function fetchOpenWeather(
  kind: WeatherKind, lat: number, lon: number, apiKey: string, timeoutMs = 10000,
): Promise<{ status: number; body: unknown }> {
  const qs = new URLSearchParams({
    lat: String(roundCoord(lat)),
    lon: String(roundCoord(lon)),
    units: 'imperial',
    appid: apiKey,
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${OWM_BASE}/${PATH[kind]}?${qs.toString()}`, { signal: controller.signal });
    const body = await res.json().catch(() => ({ cod: String(res.status), message: 'invalid upstream response' }));
    return { status: res.status, body };
  } finally {
    clearTimeout(timer);
  }
}
