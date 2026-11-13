// Weather auto-fill shared by App (Game Plan / On the Bank) and the Wizard.
//
// Pressure TREND is only reported when we can actually measure one: we
// compare the current reading against OpenWeatherMap's forecast ~3 hours
// out (same free API key). If the forecast can't be fetched we leave
// pressure unset instead of guessing "falling" from a single reading.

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
  /** hPa change expected over ~3h, when known. */
  pressureDeltaHpa: number | null;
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

export function classifyPressureTrend(currentHpa: number, futureHpa: number): { trend: PressureTrend; delta: number } {
  const delta = Math.round((futureHpa - currentHpa) * 10) / 10;
  if (delta <= -TREND_THRESHOLD_HPA) return { trend: 'falling', delta };
  if (delta >= TREND_THRESHOLD_HPA) return { trend: 'rising', delta };
  return { trend: currentHpa >= 1013 ? 'steady_high' : 'steady_low', delta };
}

async function fetchForecastPressure(lat: number, lon: number, apiKey: string): Promise<number | null> {
  try {
    const res = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=imperial&cnt=3`);
    if (!res.ok) return null;
    const data = await res.json();
    const list: { dt: number; main?: { pressure?: number } }[] = Array.isArray(data.list) ? data.list : [];
    const target = Date.now() / 1000 + 2.5 * 3600;
    const slot = list.find(s => s.dt >= target) ?? list[list.length - 1];
    return typeof slot?.main?.pressure === 'number' ? slot.main.pressure : null;
  } catch {
    return null;
  }
}

export async function fetchWeatherAutoFill(lat: number, lon: number): Promise<WeatherAutoFill> {
  const apiKey = import.meta.env.VITE_OPENWEATHER_API_KEY;
  if (!apiKey) throw new Error('Weather API key not configured');
  const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=imperial`);
  const data = await res.json();
  if (data.cod !== 200) throw new Error(data.message);

  const tempF = Math.round(data.main.temp);
  const windMph = Math.round(data.wind.speed);
  const cloudPct: number = data.clouds.all;
  const wId: number = data.weather[0].id;
  const pressureHpa: number = data.main.pressure;

  const sky: Sky = wId >= 200 && wId < 600 ? 'rainy' : cloudPct >= 80 ? 'overcast' : cloudPct >= 30 ? 'partly' : 'sunny';
  const temp: AirTemp = tempF < 45 ? 'cold' : tempF < 60 ? 'cool' : 'warm';
  const wind: Wind = windMph <= 5 ? 'calm' : windMph <= 14 ? 'light' : 'strong';

  let pressure: PressureTrend | null = null;
  let pressureDeltaHpa: number | null = null;
  const future = await fetchForecastPressure(lat, lon, apiKey);
  if (future !== null) {
    const t = classifyPressureTrend(pressureHpa, future);
    pressure = t.trend;
    pressureDeltaHpa = t.delta;
  }

  const pressurePart = pressure
    ? `${PRESSURE_LABEL[pressure]} (${pressureHpa} hPa, forecast ${pressureDeltaHpa! > 0 ? '+' : ''}${pressureDeltaHpa} over 3h)`
    : `${pressureHpa} hPa — trend unavailable, set it yourself`;

  return {
    placeName: data.name,
    tempF, windMph, pressureHpa,
    sky, temp, wind, pressure, pressureDeltaHpa,
    summary: `${data.name} — ${tempF}°F · ${SKY_LABEL[sky]} · ${WIND_LABEL[wind]} · ${pressurePart}`,
  };
}
