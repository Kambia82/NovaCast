import { getColors, isLiveBait, type ColorRec } from './recommendations';

/**
 * What a "best bait" card shows for one lure: a drawing, the size, the speed,
 * colors for today's water, and short reasons tied to the conditions.
 * All from the lure's name and the conditions the app already has; nothing
 * here counts catches (we don't have any, and won't pretend to).
 */
export type BaitShape =
  | 'worm' | 'jig' | 'grub' | 'tube' | 'crank' | 'lipless' | 'spinnerbait' | 'chatter'
  | 'spinner' | 'spoon' | 'topwater' | 'buzz' | 'fly' | 'bait' | 'creature' | 'shad';

export type Speed = 'Still' | 'Slow' | 'Medium' | 'Fast';

export interface BaitConditions {
  water?: string | null; temp?: string | null; pressure?: string | null;
  time?: string | null; sky?: string | null; fish?: string | null; reel?: string | null;
  /** 0 = January. With no temperature set, Dec–Feb counts as cold water. */
  month?: number;
}

export interface BaitInfo {
  shape: BaitShape;
  size: string;
  speed: Speed;
  colors: ColorRec[];
  colorNote: string;
  tags: string[];
  live: boolean;
}

export function baitShape(name: string): BaitShape {
  const n = name.toLowerCase();
  if (/buzzbait/.test(n)) return 'buzz';
  if (/topwater|popper|frog|walking|spook/.test(n)) return 'topwater';
  if (/chatterbait|bladed jig/.test(n)) return 'chatter';
  if (/spinnerbait/.test(n)) return 'spinnerbait';
  if (/lipless/.test(n)) return 'lipless';
  if (/crankbait/.test(n)) return 'crank';
  if (/spoon|kastmaster|cleo/.test(n)) return 'spoon';
  if (/inline spinner|rooster tail|mepps|beetle spin|road runner|spinner jig/.test(n)) return 'spinner';
  if (/woolly|nymph|midge|caddis|adams|popper fly|clouser|wet fly|streamer|\bfly\b/.test(n)) return 'fly';
  if (/tube/.test(n)) return 'tube';
  if (/grub|curly/.test(n)) return 'grub';
  if (/baby shad|shad plastic|swimbait/.test(n)) return 'shad';
  if (/lizard|brush hog|craw(fish)? trailer|creature/.test(n)) return 'creature';
  if (/jig/.test(n) && !/worm/.test(n)) return 'jig';
  if (isLiveBait(name) || /liver|cut shad|stink|punch|dough|powerbait|cricket|minnow|wax worm|red worm|nightcrawler/.test(n)) return 'bait';
  return 'worm';
}

/** Typical size for the lure, from its name when it says so. */
function sizeFor(name: string, shape: BaitShape, fish: string): string {
  const oz = name.match(/(\d+\/\d+)\s*oz/i);
  if (oz && !/jig/i.test(shape)) return `${oz[1]} oz`;
  const inch = name.match(/(\d+(?:\.\d+)?)\s*(?:"|in\b)/i);
  if (inch) return `${inch[1]} in`;
  const panfish = fish === 'crappie' || fish === 'bluegill' || fish === 'trout';
  switch (shape) {
    case 'worm': return /drop shot|finesse/i.test(name) ? '4–6 in' : /ned/i.test(name) ? '2.5–3 in' : /senko|wacky/i.test(name) ? '5 in' : panfish ? '1–2 in' : '4–7 in';
    case 'grub': return panfish ? '1.5–2 in' : '3–4 in';
    case 'shad': return '1.5–2.5 in';
    case 'tube': return panfish ? '1.5–2 in' : '2.5–3.5 in';
    case 'creature': return '4–6 in';
    case 'jig': return oz ? `${oz[1]} oz` : panfish ? '1/32–1/16 oz' : '3/8–1/2 oz';
    case 'crank': case 'lipless': return '2–2.5 in';
    case 'spinnerbait': case 'chatter': case 'buzz': return '3/8 oz';
    case 'topwater': return '2.5–3.5 in';
    case 'spinner': return panfish ? '1/16 oz' : '1/8 oz';
    case 'spoon': return '1/8–1/4 oz';
    case 'fly': return /midge/i.test(name) ? 'size 18–22' : /nymph|pheasant/i.test(name) ? 'size 14–18' : 'size 6–12';
    case 'bait': return /cricket|wax worm|red worm/i.test(name) ? 'one, on a small hook' : /minnow/i.test(name) ? '1.5–2.5 in minnow' : 'a thumbnail-size piece';
  }
}

function baseSpeed(shape: BaitShape, name: string): Speed {
  if (/under a (small )?(bobber|float)|on bobber|bobber|indicator/i.test(name)) return 'Still';
  switch (shape) {
    case 'bait': return 'Still';
    case 'worm': case 'creature': case 'tube': return 'Slow';
    case 'jig': case 'grub': case 'shad': case 'fly': return 'Slow';
    case 'topwater': case 'spoon': case 'spinner': case 'spinnerbait': case 'crank': return 'Medium';
    case 'lipless': case 'chatter': case 'buzz': return 'Fast';
  }
}

const SLOWER: Record<Speed, Speed> = { Still: 'Still', Slow: 'Slow', Medium: 'Slow', Fast: 'Medium' };

/** Colors the lure's own name gives (e.g. "Brown/Orange"), else today's water colors. */
const NAMED: [RegExp, ColorRec][] = [
  [/green pumpkin/i, { name: 'Green Pumpkin', hex: '#5a7a2a' }],
  [/chartreuse/i, { name: 'Chartreuse', hex: '#d4f542' }],
  [/white|pearl/i, { name: 'White', hex: '#f0f0ee' }],
  [/black/i, { name: 'Black', hex: '#1a1a1a' }],
  [/brown/i, { name: 'Brown', hex: '#6b4a2b' }],
  [/orange/i, { name: 'Orange', hex: '#ff7a1a' }],
  [/red craw|red/i, { name: 'Red Craw', hex: '#a8322e' }],
  [/silver/i, { name: 'Silver', hex: '#c9ced3' }],
  [/shad color|natural shad/i, { name: 'Natural Shad', hex: '#9aacb8' }],
  [/smoke/i, { name: 'Smoke', hex: '#a9a9a2' }],
  [/green/i, { name: 'Green', hex: '#4f7a3a' }],
];

export function baitInfo(name: string, c: BaitConditions): BaitInfo {
  const shape = baitShape(name);
  const fish = c.fish || 'anything';
  const live = isLiveBait(name) || shape === 'bait';
  const cold = c.temp === 'cold' || (!c.temp && c.month != null && [11, 0, 1].includes(c.month));
  const slowDay = cold || c.pressure === 'rising' || c.pressure === 'steady_high';
  let speed = baseSpeed(shape, name);
  if (slowDay) speed = SLOWER[speed];

  const water = c.water || 'stained';
  const today = getColors(c.sky || 'partly', water, c.time || 'morning');
  let named = NAMED.filter(([re]) => re.test(name)).map(([, col]) => col);
  if (named.some(n => n.name === 'Green Pumpkin')) named = named.filter(n => n.name !== 'Green');
  let colors: ColorRec[]; let colorNote: string;
  if (live) { colors = []; colorNote = 'Natural bait: no color to pick.'; }
  else if (named.length) {
    const extra = today.colors.filter(t => !named.some(n => n.name === t.name));
    colors = [...named, ...extra].slice(0, 4);
    colorNote = `Its own color first, then good colors for ${water} water.`;
  } else { colors = today.colors.slice(0, 4); colorNote = today.reason; }

  const tags: string[] = [];
  if (slowDay && (speed === 'Slow' || speed === 'Still')) tags.push('Good for slow fish');
  if (!slowDay && (speed === 'Fast' || speed === 'Medium') && (c.pressure === 'falling' || c.temp === 'warm')) tags.push('Covers water fast while fish are active');
  if (!live && c.water) tags.push(`Colors match ${c.water} water`);
  if (/night|dawn|evening/.test(c.time || '') && (shape === 'buzz' || shape === 'topwater')) tags.push('Low light: fish look up');
  if (live) tags.push('Live bait: smell does the work');
  if (!tags.length) tags.push(speed === 'Fast' ? 'A search bait: find the active fish' : 'An easy, steady producer');

  return { shape, size: sizeFor(name, shape, fish), speed, colors, colorNote, tags, live };
}
