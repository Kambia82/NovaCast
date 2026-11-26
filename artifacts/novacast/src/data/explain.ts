// "Why this plan?" and today's outlook: turn the conditions into plain
// cause → effect → what to do, so a beginner can see how the app got its
// answer. Pure functions, general angling rules of thumb, no lake-specific
// claims.

export interface WhyRow {
  /** Short label, e.g. "45°F, cold". */
  condition: string;
  /** What it does to fish. */
  effect: string;
  /** What to do about it. */
  so: string;
}

export interface ExplainInput {
  time: string | null;
  sky: string | null;
  water: string | null;
  temp: string | null;
  wind: string | null;
  pressure: string | null;
  fish: string | null;
  reel?: string | null;
  month: number;
  tempF?: number | null;
  /** "Start on the southeast bank" etc., when known. */
  startHeadline?: string | null;
  /** Plan A lure, to tie it together. */
  planA?: string | null;
}

const FISH_WORD: Record<string, string> = {
  bass: 'bass', crappie: 'crappie', bluegill: 'bluegill', catfish: 'catfish', trout: 'trout', smallmouth: 'smallmouth', anything: 'fish',
};

/** One condition per row, in the order that matters most to a beginner. */
export function explainPlan(p: ExplainInput): WhyRow[] {
  const rows: WhyRow[] = [];
  const fishWord = FISH_WORD[p.fish ?? 'anything'] ?? 'fish';
  const trout = p.fish === 'trout';
  const deg = typeof p.tempF === 'number' ? `${Math.round(p.tempF)}°F air, ` : '';

  // Temperature: the biggest driver of how fast to fish.
  if (p.temp === 'cold') rows.push({
    condition: `${deg}cold`,
    effect: trout
      ? 'Trout like cold water. They stay active when other fish slow down.'
      : 'Fish are cold-blooded: cold water slows them down, and they won\'t chase far.',
    so: trout ? 'Normal speed is fine; drift or retrieve near the bottom.' : 'Fish slowly, close to the bottom, with long pauses.',
  });
  else if (p.temp === 'cool') rows.push({
    condition: `${deg}cool`,
    effect: 'Fish are active but won\'t chase a fast lure very far.',
    so: 'Medium speed. Speed up if they hit; slow down if they don\'t.',
  });
  else if (p.temp === 'warm') rows.push({
    condition: `${deg}warm`,
    effect: trout ? 'Warm water stresses trout; they go deep, into shade or near cold inflows.' : 'Fish are active and feeding.',
    so: trout ? 'Fish early or late, deep and near cold water. Land them quickly.' : 'Moving lures work: you can cover water faster.',
  });

  // Pressure trend: feeding mood.
  if (p.pressure === 'falling') rows.push({
    condition: 'Pressure falling',
    effect: 'Weather is changing. Fish often feed before a front comes in.',
    so: 'A good time to be out. Try faster, reaction-style lures.',
  });
  else if (p.pressure === 'rising') rows.push({
    condition: 'Pressure rising',
    effect: 'After a front passes, fish often sulk and hug cover for a day or two.',
    so: 'Slow down, go smaller, and fish tight to cover.',
  });
  else if (p.pressure === 'steady_high') rows.push({
    condition: 'Pressure high and steady',
    effect: 'Clear "bluebird" weather: fish hold tight to cover and get picky.',
    so: 'Fish slowly right next to cover; natural colors.',
  });
  else if (p.pressure === 'steady_low') rows.push({
    condition: 'Pressure low and steady',
    effect: 'Stable, cloudier weather: fish are comfortable and roam.',
    so: 'A normal day. Cover water until you find them.',
  });

  // Light.
  if (p.sky === 'sunny') rows.push({
    condition: 'Sunny',
    effect: 'Bright light pushes fish into shade and deeper water.',
    so: 'Fish shade: docks, trees, weed edges and the deeper side.',
  });
  else if (p.sky === 'overcast' || p.sky === 'rainy') rows.push({
    condition: p.sky === 'rainy' ? 'Rain' : 'Cloudy',
    effect: 'Less light: fish feel safer and roam out to hunt.',
    so: 'Moving lures work well; cover more water.',
  });
  else if (p.sky === 'partly') rows.push({
    condition: 'Partly cloudy',
    effect: 'Fish move between shade and open water as clouds pass.',
    so: 'Mix it up: shade when the sun is out, open water when it\'s cloudy.',
  });

  // Time of day.
  if (p.time === 'dawn' || p.time === 'evening') rows.push({
    condition: p.time === 'dawn' ? 'Early morning' : 'Evening',
    effect: 'Low light: fish move shallow to feed.',
    so: 'Fish the shallows and the bank first.',
  });
  else if (p.time === 'midday' || p.time === 'afternoon') rows.push({
    condition: p.time === 'midday' ? 'Midday' : 'Afternoon',
    effect: p.sky === 'sunny' ? 'The sun is high: fish are deeper or in shade.' : 'Fish settle onto structure and deeper edges.',
    so: 'Fish a little deeper, and slower.',
  });
  else if (p.time === 'night') rows.push({
    condition: 'Night',
    effect: 'Many big fish feed shallow in the dark; catfish especially.',
    so: 'Dark lures or bait, near the bank. Bring a light.',
  });

  // Wind.
  if (p.wind === 'strong') rows.push({
    condition: 'Windy',
    effect: 'Wind pushes food (and fish) toward one bank and hides your line.',
    so: p.startHeadline ? `${p.startHeadline}.` : 'Fish the bank the wind blows into.',
  });
  else if (p.wind === 'light') rows.push({
    condition: 'Light breeze',
    effect: 'A ripple on the water hides your line and makes fish less shy.',
    so: 'Good conditions. Cast into the wind-blown side first.',
  });
  else if (p.wind === 'calm') rows.push({
    condition: 'Calm',
    effect: 'Flat water: fish can see you and your line more easily.',
    so: 'Long casts, quiet lures, lighter line.',
  });

  // Water clarity → colors.
  if (p.water === 'clear') rows.push({
    condition: 'Clear water',
    effect: 'Fish see well and can spot a fake.',
    so: 'Natural colors (green pumpkin, shad) and lighter line.',
  });
  else if (p.water === 'murky') rows.push({
    condition: 'Muddy water',
    effect: 'Fish find food by feel (vibration) and outline more than by sight.',
    so: 'Bright or dark colors, and lures that rattle or thump.',
  });
  else if (p.water === 'stained') rows.push({
    condition: 'Stained water',
    effect: 'Some color in the water: fish see a few feet.',
    so: 'Chartreuse or white stand out; natural colors work too.',
  });
  else if (p.water === 'green') rows.push({
    condition: 'Green / algae',
    effect: 'Weeds and algae: fish hide in and under the green.',
    so: 'Weedless lures, or fish the edges of the weeds.',
  });

  // Tie it to Plan A, and say which condition wins when they pull different ways.
  if (p.planA) {
    const wantsFast = p.pressure === 'falling' || p.sky === 'overcast' || p.sky === 'rainy' || p.temp === 'warm';
    const wantsSlow = (p.temp === 'cold' && !trout) || p.pressure === 'rising' || p.pressure === 'steady_high';
    const tiebreak = wantsFast && wantsSlow
      ? (p.temp === 'cold' && !trout
        ? ' Some signs say fish are feeding, but cold water wins: even active fish won\'t chase far, so fish it slower than you would in summer.'
        : ' Some signs say feed, some say sulk: start in between and let the first bite tell you the speed.')
      : '';
    rows.push({
      condition: 'So: Plan A',
      effect: `Put together, that's why we start with ${p.planA}${fishWord !== 'fish' ? ` for ${fishWord}` : ''}.${tiebreak}`,
      so: 'If it doesn\'t work in 15–20 minutes, Plan B is ready below.',
    });
  }
  return rows;
}

export type Outlook = 'Good' | 'Fair' | 'Tough';

/**
 * A rule-of-thumb outlook for today from the conditions. Never a promise:
 * the reasons are shown with it.
 */
export function todayOutlook(p: ExplainInput): { rating: Outlook; reasons: string[] } | null {
  if (!p.sky && !p.temp && !p.pressure && !p.wind) return null;
  let score = 0;
  const up: string[] = [], down: string[] = [];
  const trout = p.fish === 'trout';
  if (p.pressure === 'falling') { score += 2; up.push('pressure falling (fish often feed before a front)'); }
  if (p.pressure === 'steady_low') { score += 1; up.push('stable weather'); }
  if (p.pressure === 'rising') { score -= 2; down.push('pressure rising after a front'); }
  if (p.pressure === 'steady_high') { score -= 1; down.push('bright, high-pressure day'); }
  if (p.sky === 'overcast' || p.sky === 'rainy') { score += 1; up.push('clouds (fish roam more)'); }
  if (p.sky === 'sunny' && (p.time === 'midday' || p.time === 'afternoon')) { score -= 1; down.push('bright midday sun'); }
  if (p.time === 'dawn' || p.time === 'evening') { score += 1; up.push('low light (fish move shallow)'); }
  if (p.wind === 'light') { score += 1; up.push('a light breeze'); }
  if (p.temp === 'warm') { if (trout) { score -= 1; down.push('warm for trout'); } else { score += 1; up.push('warm (fish are active)'); } }
  if (p.temp === 'cold') { if (trout) { score += 1; up.push('cold (trout like it)'); } else { score -= 1; down.push('cold water (fish are slow)'); } }
  const rating: Outlook = score >= 2 ? 'Good' : score >= 0 ? 'Fair' : 'Tough';
  return { rating, reasons: [...up.map(r => `+ ${r}`), ...down.map(r => `− ${r}`)] };
}

/** What fish are generally doing this month (temperate US; earlier in the South, later in the North). */
const SEASON: { title: string; lines: string[] }[] = [
  { title: 'Winter', lines: ['Bass are deep and slow: crawl lures along the bottom.', 'Crappie group up in deep brush.', 'Many states stock trout in lakes now: a great time to try.'] },
  { title: 'Late winter', lines: ['Fish start moving up on warm, sunny afternoons.', 'Crappie begin heading toward shallow brush.', 'Trout are still stocked in many lakes.'] },
  { title: 'Early spring', lines: ['Water is warming: bass move shallow to get ready to spawn.', 'Crappie spawn in shallow brush when water hits the 50s.', 'Rivers can run high: fish slower, calmer edges.'] },
  { title: 'Spring', lines: ['Spawn time: bass and crappie are shallow and protective.', 'One of the best times of year to catch fish from the bank.', 'Bluegill start bedding in shallow, sandy spots.'] },
  { title: 'Late spring', lines: ['Bass are finishing the spawn and getting hungry.', 'Bluegill are bedding: easy to find in the shallows.', 'Topwater starts working early and late.'] },
  { title: 'Early summer', lines: ['Fish feed early and late; midday they go deeper.', 'Topwater at dawn and dusk.', 'Catfish are spawning and feeding well.'] },
  { title: 'Summer', lines: ['Fish early or late: midday heat pushes fish deep and into shade.', 'Catfish bite well at night.', 'Trout need cold water: high-mountain or spring-fed streams only.'] },
  { title: 'Late summer', lines: ['Still hot: early mornings are best.', 'Fish hold on deeper edges and in shade.', 'Bluegill are everywhere near cover: great for kids.'] },
  { title: 'Early fall', lines: ['Water cools and fish start feeding hard.', 'Bass chase schools of baitfish: moving lures shine.', 'A great month to fish all day.'] },
  { title: 'Fall', lines: ['Fall feed: bass and crappie are fattening up for winter.', 'Follow the baitfish: shad-colored lures.', 'Cooler days can be the best bite of the year.'] },
  { title: 'Late fall', lines: ['Bass are moving deeper and slowing down.', 'Crappie are schooling in brush.', 'Many lakes get stocked with trout as water turns cold.'] },
  { title: 'Winter', lines: ['Bass are deep and slow: crawl lures along the bottom.', 'Crappie group up in deep brush.', 'Stocked trout in many lakes: a good winter target.'] },
];

export function seasonNow(month: number, lat?: number | null): { title: string; lines: string[]; note: string | null } {
  const s = SEASON[month] ?? SEASON[0];
  const note = typeof lat === 'number'
    ? lat < 33 ? 'You\'re in the South: seasons run a few weeks earlier, and winters are milder.'
      : lat > 44 ? 'You\'re in the North: seasons run a few weeks later, and lakes may freeze.'
      : null
    : null;
  return { ...s, note };
}

/** Learn & Fun → "Read the Weather": every condition, one card each, grouped. */
export interface GuideSection { title: string; field: keyof ExplainInput; items: { value: string; row: WhyRow }[] }

export function weatherGuide(): GuideSection[] {
  const base: ExplainInput = { time: null, sky: null, water: null, temp: null, wind: null, pressure: null, fish: null, month: 0 };
  const one = (field: keyof ExplainInput, value: string): WhyRow | null => explainPlan({ ...base, [field]: value })[0] ?? null;
  const build = (title: string, field: keyof ExplainInput, values: string[]): GuideSection => ({
    title, field,
    items: values.map(v => ({ value: v, row: one(field, v) })).filter((x): x is { value: string; row: WhyRow } => !!x.row),
  });
  return [
    build('Temperature: how fast to fish', 'temp', ['cold', 'cool', 'warm']),
    build('Pressure: are fish in a feeding mood?', 'pressure', ['falling', 'rising', 'steady_high', 'steady_low']),
    build('Sun and clouds: where fish hide', 'sky', ['sunny', 'partly', 'overcast', 'rainy']),
    build('Time of day: shallow or deep', 'time', ['dawn', 'evening', 'midday', 'night']),
    build('Wind: which bank to fish', 'wind', ['calm', 'light', 'strong']),
    build('Water color: which lure colors', 'water', ['clear', 'stained', 'murky', 'green']),
  ];
}
