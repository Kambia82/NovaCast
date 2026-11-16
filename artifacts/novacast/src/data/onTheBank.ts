// On the Bank guidance: where to start on a lake, and how to fish the lure
// that's on the line. Pure functions, no network. Only uses what the app
// actually has (wind direction/strength from the weather service, time,
// sky, temperature, month). It can't see the lake's trees, docks or cover,
// so it gives a starting bank and an order to try things, not exact spots.

import { compass, compassWord } from '../lib/weather';

export interface StartingBank {
  /** "Start on the southeast bank" */
  headline: string;
  reason: string;
  alsoTry: string[];
  howToTell: string;
}

export function getStartingBank(o: {
  windFromDeg: number | null;
  wind: string | null;
  temp: string | null;
  sky: string | null;
  time: string | null;
  month: number;
}): StartingBank {
  const howToTell = "Can't tell the wind? Look at the water: the bank with small waves slapping it is the one the wind is blowing into. Treetops and tall grass lean away from where it's coming from. Not sure which way is north? Open your phone's map: north is at the top.";
  const alsoTry = [
    'Points and corners, where the bank sticks out or bends.',
    'Shade: overhanging trees, docks, the shady side of anything.',
    'Anywhere water runs in: a creek, ditch, pipe or drain.',
    'On a pond, the dam (the straight, built-up bank) is usually the deepest side.',
  ];
  const windy = (o.wind === 'light' || o.wind === 'strong') && o.windFromDeg !== null;
  if (windy) {
    const from = compass(o.windFromDeg!);
    const into = compass(o.windFromDeg! + 180);
    return {
      headline: `Start on the ${compassWord(into)} bank`,
      reason: `The wind is blowing from the ${compassWord(from)}, into the ${compassWord(into)} bank. Wind pushes small baitfish and food that way, and bigger fish follow. Fish that bank, casting along it or into the wind.`
        + (o.wind === 'strong' ? ' If it\'s too rough to cast there, fish a calmer corner right next to it.' : ''),
      alsoTry, howToTell,
    };
  }
  const coldSeason = o.month >= 10 || o.month <= 1; // Nov–Feb
  if (o.temp === 'cold' || coldSeason) {
    return {
      headline: 'Start on the north bank',
      reason: 'The wind is calm, so there\'s no windblown bank. In cold weather the north bank gets the most sun all day, so its shallow water warms first and fish slide toward it, especially in the afternoon.',
      alsoTry, howToTell: "Not sure which way is north? Open your phone's map: north is at the top.",
    };
  }
  if (o.time === 'midday' && (o.sky === 'sunny' || o.sky === 'partly')) {
    return {
      headline: 'Start on the shady bank or the deepest side',
      reason: 'The wind is calm and the sun is high, so fish tuck into shade or drop deeper. Look for trees hanging over the water, docks, or the dam on a pond.',
      alsoTry, howToTell,
    };
  }
  return {
    headline: 'Start at the closest point or corner',
    reason: 'The wind is calm, so there\'s no windblown bank. In low light fish roam shallow along the edges. Start where the bank sticks out or bends, then walk the bank, casting as you go.',
    alsoTry, howToTell,
  };
}

export interface CastPlan {
  kind: 'moving' | 'bottom' | 'bobber' | 'catfish' | 'fly' | 'other';
  castWhere: string;
  steps: string[];
}

const has = (s: string, words: string[]) => words.some(w => s.includes(w));

export function depthWords(depthPct: number): string {
  return depthPct < 30 ? 'shallow, about 2–5 ft' : depthPct < 60 ? 'middle depths, about 4–8 ft' : 'deep, 8 ft or more, or in shade';
}

/** Where and how to cast the lure that's on the line. */
export function getCastPlan(lureName: string, depthPct: number, reel?: string | null): CastPlan {
  const n = lureName.toLowerCase();
  const depth = depthWords(depthPct);
  if (reel === 'fly' || has(n, ['fly', 'nymph', 'woolly', 'midge', 'caddis', 'adams', 'popper bug', 'clouser'])) {
    return {
      kind: 'fly',
      castWhere: 'Along the bank and over weed edges, not straight out into open water.',
      steps: [
        'Cast at an angle along the bank, 10–20 ft out.',
        'Nymphs and dry flies: let them drift naturally. Streamers: strip back in short pulls.',
        `Fish are ${depth} right now. Add a split shot or a longer leader to go deeper.`,
      ],
    };
  }
  if (has(n, ['catfish', 'chicken liver', 'cut bait', 'stink', 'dough bait', 'punch bait'])) {
    return {
      kind: 'catfish',
      castWhere: 'Out to the deepest water you can reach, or off the dam on a pond.',
      steps: [
        'Cast out, let it sink to the bottom, and reel up the slack.',
        'Set the rod down with the line tight and watch the tip.',
        'Give a spot 20–30 minutes before moving.',
      ],
    };
  }
  if (has(n, ['bobber', 'float', 'cricket', 'minnow', 'powerbait', 'nightcrawler', 'wax worm', 'live bait', 'red worm', 'mealworm'])) {
    return {
      kind: 'bobber',
      castWhere: 'Just past where the shallow water turns darker (the drop-off), or next to weeds, brush or a dock.',
      steps: [
        'Cast it out gently so the bait stays on.',
        `Set the bobber so the bait hangs ${depth.startsWith('shallow') ? '2–3 ft' : depth.startsWith('middle') ? '4–6 ft' : '6–8 ft'} deep. No bites in 10 minutes? Change the depth before you change the spot.`,
        'When the bobber goes under, reel the slack and lift. Don\'t yank.',
      ],
    };
  }
  if (has(n, ['spinnerbait', 'crank', 'chatter', 'bladed', 'rooster', 'spinner', 'spoon', 'swimbait', 'buzz', 'topwater', 'popper', 'frog', 'jerkbait', 'rattle', 'walk', 'lipless', 'square'])) {
    return {
      kind: 'moving',
      castWhere: 'Parallel to the bank first, not straight out.',
      steps: [
        'Cast parallel to the bank, a few feet out from the edge. Fish hold along edges, and your lure stays in front of them the whole way back.',
        'Then cast at an angle, then straight out, like a fan. Take a few steps down the bank and repeat.',
        `Fish are ${depth} right now. Reel faster to keep it shallow, slower to let it run deeper.`,
      ],
    };
  }
  if (has(n, ['worm', 'ned', 'texas', 'jig', 'craw', 'grub', 'tube', 'senko', 'stick', 'plastic', 'creature', 'drop shot', 'wacky', 'shaky'])) {
    return {
      kind: 'bottom',
      castWhere: 'Right next to something: a stump, weed edge, dock post, rocks, or where shallow water turns dark.',
      steps: [
        'Cast past the target and bring it back beside it.',
        'Let it sink to the bottom on a slack line. Watch the line: a twitch or sideways move is a bite.',
        `Hop or drag it slowly back. Fish are ${depth} right now.`,
      ],
    };
  }
  return {
    kind: 'other',
    castWhere: 'Parallel to the bank first, then fan out.',
    steps: [
      'Cast along the bank first, then at an angle, then straight out.',
      `Fish are ${depth} right now.`,
      'Vary your speed every few casts until a bite tells you what they want.',
    ],
  };
}
