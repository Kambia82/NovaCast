// The one place the app reaches OpenWeather — always through NovaCast's own
// `weather` Cloud Function, which holds the API key server-side. No weather
// key exists in any client build (web, Android or iOS).
//
// The function returns OpenWeather's JSON unchanged (cod/message included),
// so callers parse responses exactly as they did against OpenWeather.

export type WeatherKind = 'current' | 'forecast';

// Configurable so the dev project's URL isn't baked into app logic (blueprint
// §23); the default keeps today's deployment working when it's unset.
const WEATHER_FN_URL =
  (import.meta.env.VITE_WEATHER_FN_URL as string | undefined) ||
  'https://us-central1-novacast-26e4c.cloudfunctions.net/weather';

export function weatherUrl(kind: WeatherKind, lat: number, lon: number): string {
  const qs = new URLSearchParams({ kind, lat: String(lat), lon: String(lon) });
  return `${WEATHER_FN_URL}?${qs.toString()}`;
}
