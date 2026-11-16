// Sun and moon, computed (never hard-coded).
//
// Sunrise/sunset: the standard solar-position equations (same math as the
// widely used SunCalc library), accurate to about a minute. Moon phase: age
// since a known new moon (2000-01-06 18:14 UTC) over the mean synodic month,
// accurate to within about a day.

const RAD = Math.PI / 180;
const DAY_MS = 86400000;
const J1970 = 2440588;
const J2000 = 2451545;
const OBLIQUITY = RAD * 23.4397;

const toJulian = (d: Date) => d.valueOf() / DAY_MS - 0.5 + J1970;
const fromJulian = (j: number) => new Date((j + 0.5 - J1970) * DAY_MS);
const toDays = (d: Date) => toJulian(d) - J2000;
const solarMeanAnomaly = (d: number) => RAD * (357.5291 + 0.98560028 * d);
const eclipticLongitude = (M: number) => {
  const C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  return M + C + RAD * 102.9372 + Math.PI;
};
const J0 = 0.0009;

export interface SunTimes { sunrise: Date; sunset: Date }

/** Sunrise and sunset for the calendar day containing `date`, at lat/lon. null in polar day/night. */
export function sunTimes(date: Date, lat: number, lon: number): SunTimes | null {
  const lw = RAD * -lon;
  const phi = RAD * lat;
  const noonLocal = new Date(date); noonLocal.setHours(12, 0, 0, 0);
  const d = toDays(noonLocal);
  const n = Math.round(d - J0 - lw / (2 * Math.PI));
  const ds = J0 + lw / (2 * Math.PI) + n;
  const M = solarMeanAnomaly(ds);
  const L = eclipticLongitude(M);
  const dec = Math.asin(Math.sin(OBLIQUITY) * Math.sin(L));
  const Jnoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const cosW = (Math.sin(-0.833 * RAD) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (cosW < -1 || cosW > 1) return null;
  const w = Math.acos(cosW);
  const a = J0 + (w + lw) / (2 * Math.PI) + n;
  const Jset = J2000 + a + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
  const Jrise = Jnoon - (Jset - Jnoon);
  return { sunrise: fromJulian(Jrise), sunset: fromJulian(Jset) };
}

export interface MoonPhase { name: string; icon: string; age: number; illumination: number; tip: string; strong: boolean }

const SYNODIC = 29.530588853;
const KNOWN_NEW_MOON_MS = Date.UTC(2000, 0, 6, 18, 14);

export function moonPhase(date: Date = new Date()): MoonPhase {
  const age = (((date.valueOf() - KNOWN_NEW_MOON_MS) / DAY_MS) % SYNODIC + SYNODIC) % SYNODIC;
  const illumination = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100);
  const f = age / SYNODIC;
  // Days around new and full moon are the traditional "strong" feeding periods.
  const nearNew = age < 2 || age > SYNODIC - 2;
  const nearFull = Math.abs(age - SYNODIC / 2) < 2;
  const strong = nearNew || nearFull;
  const pick = (name: string, icon: string, tip: string) => ({ name, icon, age, illumination, tip, strong });
  if (f < 0.0339 || f >= 0.9661) return pick('New Moon', '🌑', 'New moon: traditionally one of the strongest feeding periods. Dark nights; dawn and dusk matter most.');
  if (f < 0.2161) return pick('Waxing Crescent', '🌒', 'Waxing crescent: an average moon. Focus on dawn and dusk.');
  if (f < 0.2839) return pick('First Quarter', '🌓', 'First quarter: an average moon. Fish structure at dawn and dusk.');
  if (f < 0.4661) return pick('Waxing Gibbous', '🌔', 'Waxing gibbous: building toward the full moon. Evenings can be good.');
  if (f < 0.5339) return pick('Full Moon', '🌕', 'Full moon: traditionally a strong feeding period, including at night.');
  if (f < 0.7161) return pick('Waning Gibbous', '🌖', 'Waning gibbous: still bright nights. Early morning can be good.');
  if (f < 0.7839) return pick('Last Quarter', '🌗', 'Last quarter: an average moon. Focus on dawn and dusk.');
  return pick('Waning Crescent', '🌘', 'Waning crescent: an average moon, heading toward a strong new moon.');
}

/**
 * Time-of-day slots for the angler's day, built around the real sunrise and
 * sunset so "Dawn" and "Evening" mean the actual low-light windows.
 */
export interface DaySlots {
  sun: SunTimes | null;
  /** True when the position is a rough guess (no location known yet). */
  approximate: boolean;
  /** [start, end] for each slot, as Dates today. */
  ranges: Record<'night' | 'dawn' | 'morning' | 'midday' | 'afternoon' | 'evening', [Date, Date]>;
}

const at = (base: Date, h: number, m = 0) => { const d = new Date(base); d.setHours(h, m, 0, 0); return d; };
const addMin = (d: Date, m: number) => new Date(d.valueOf() + m * 60000);

export function daySlots(pos: { lat: number; lon: number } | null, date: Date = new Date()): DaySlots {
  // No location yet: a rough position from the phone's time zone (longitude)
  // and the middle of the US (latitude). Labeled as approximate.
  const approximate = !pos;
  const p = pos ?? { lat: 38.5, lon: -(date.getTimezoneOffset() / 60) * 15 };
  const sun = sunTimes(date, p.lat, p.lon);
  const sunrise = sun?.sunrise ?? at(date, 6, 30);
  const sunset = sun?.sunset ?? at(date, 18, 30);
  const dawn: [Date, Date] = [addMin(sunrise, -60), addMin(sunrise, 60)];
  const evening: [Date, Date] = [addMin(sunset, -60), addMin(sunset, 60)];
  const morningEnd = at(date, 11);
  const middayEnd = at(date, 15);
  const morning: [Date, Date] = [dawn[1], morningEnd > dawn[1] ? morningEnd : addMin(dawn[1], 60)];
  const midday: [Date, Date] = [morning[1], middayEnd > morning[1] ? middayEnd : addMin(morning[1], 60)];
  const afternoon: [Date, Date] = [midday[1], evening[0] > midday[1] ? evening[0] : midday[1]];
  const night: [Date, Date] = [evening[1], addMin(dawn[0], 24 * 60)];
  return { sun, approximate, ranges: { night, dawn, morning, midday, afternoon, evening } };
}

/** Which slot a moment falls in. */
export function slotAt(slots: DaySlots, when: Date = new Date()): keyof DaySlots['ranges'] {
  const t = when.valueOf();
  const order: (keyof DaySlots['ranges'])[] = ['dawn', 'morning', 'midday', 'afternoon', 'evening'];
  for (const k of order) {
    const [s, e] = slots.ranges[k];
    if (t >= s.valueOf() && t < e.valueOf()) return k;
  }
  return 'night';
}

export const fmtTime = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
/** "6–8am" style short range for buttons. */
export function fmtRange([s, e]: [Date, Date]): string {
  const h = (d: Date) => {
    const hr = d.getHours() % 12 || 12;
    const m = d.getMinutes();
    return m === 0 ? `${hr}` : `${hr}:${String(m).padStart(2, '0')}`;
  };
  const ap = (d: Date) => (d.getHours() < 12 ? 'am' : 'pm');
  return ap(s) === ap(e) ? `${h(s)}–${h(e)}${ap(e)}` : `${h(s)}${ap(s)}–${h(e)}${ap(e)}`;
}
