import { isLiveBait } from './recommendations';

/**
 * What a "best bait" card shows for one lure: a drawing, the size, the speed,
 * colors for today's water, and short reasons tied to the conditions.
 * All from the lure's name and the conditions the app already has; nothing
 * here counts catches (we don't have any, and won't pretend to).
 */
export type BaitShape =
  | 'worm' | 'jig' | 'grub' | 'tube' | 'crank' | 'lipless' | 'spinnerbait' | 'chatter'
  | 'spinner' | 'spoon' | 'topwater' | 'buzz' | 'fly' | 'bait' | 'creature' | 'shad' | 'hairjig';

/** A real lure color: base, optional second color (belly, tail or back), flake, bars, metal. */
export interface LureColor { name: string; a: string; b?: string; flake?: string; bars?: string; metal?: 'silver' | 'gold'; }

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
  colors: LureColor[];
  colorNote: string;
  tags: string[];
  live: boolean;
}

export function baitShape(name: string): BaitShape {
  const n = name.toLowerCase();
  if (/bream bug|foam popper/.test(n)) return 'fly';
  if (/buzzbait/.test(n)) return 'buzz';
  if (/topwater|popper|frog|walking|spook/.test(n)) return 'topwater';
  if (/chatterbait|bladed jig/.test(n)) return 'chatter';
  if (/spinnerbait/.test(n)) return 'spinnerbait';
  if (/lipless/.test(n)) return 'lipless';
  if (/crankbait/.test(n)) return 'crank';
  if (/spoon|kastmaster|cleo/.test(n)) return 'spoon';
  if (/inline spinner|rooster tail|mepps|beetle spin|road runner|spinner jig/.test(n)) return 'spinner';
  if (/woolly|nymph|midge|caddis|adams|popper fly|clouser|wet fly|streamer|\bfly\b/.test(n)) return 'fly';
  if (/\bned\b/.test(n)) return 'worm';
  if (/tube/.test(n)) return 'tube';
  if (/grub|curly/.test(n)) return 'grub';
  if (/baby shad|shad plastic|swimbait/.test(n)) return 'shad';
  if (/lizard|brush hog|creature/.test(n)) return 'creature';
  if (/marabou|micro jig|hair jig/.test(n)) return 'hairjig';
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
    case 'hairjig': return oz ? `${oz[1]} oz` : '1/32–1/16 oz';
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
    case 'jig': case 'hairjig': case 'grub': case 'shad': case 'fly': return 'Slow';
    case 'topwater': case 'spoon': case 'spinner': case 'spinnerbait': case 'crank': return 'Medium';
    case 'lipless': case 'chatter': case 'buzz': return 'Fast';
  }
}

const SLOWER: Record<Speed, Speed> = { Still: 'Still', Slow: 'Slow', Medium: 'Slow', Fast: 'Medium' };

/** Real lure colors, as anglers name them. */
export const LURE_COLORS: Record<string, LureColor> = {
  greenPumpkin: { name: 'Green Pumpkin', a: '#6b6a2e', flake: '#1c1c14' },
  watermelonRed: { name: 'Watermelon Red', a: '#6f8a3c', flake: '#c0283c' },
  junebug: { name: 'Junebug', a: '#3b1f52', flake: '#3fae6a' },
  blackBlue: { name: 'Black/Blue', a: '#141414', b: '#2448c8', flake: '#4f7bff' },
  chartPepper: { name: 'Chartreuse Pepper', a: '#d2ec3c', flake: '#232323' },
  chartWhite: { name: 'Chartreuse/White', a: '#d2ec3c', b: '#f4f3ee' },
  white: { name: 'White', a: '#f4f2ec', flake: '#b9cbe0' },
  smoke: { name: 'Smoke', a: '#a9a69b', flake: '#2c2c2c' },
  pinkChart: { name: 'Pink/Chartreuse', a: '#f5b3cc', b: '#d2ec3c' },
  natShad: { name: 'Natural Shad', a: '#7f93a3', b: '#eef2f5', flake: '#d8e2ea' },
  chartBlue: { name: 'Chartreuse Blue Back', a: '#2f68c9', b: '#d2ec3c' },
  firetiger: { name: 'Firetiger', a: '#b8e03a', b: '#ff7a1a', bars: '#1d1d1d' },
  redCraw: { name: 'Red Craw', a: '#a0302b', b: '#e3813a' },
  brownOrange: { name: 'Brown/Orange', a: '#5a3a20', b: '#e3813a' },
  black: { name: 'Black', a: '#151515', flake: '#3a3a3a' },
  bone: { name: 'Bone', a: '#efe6cf' },
  frog: { name: 'Frog Green', a: '#4f7a2c', b: '#f1ecd2', bars: '#2b3d18' },
  silver: { name: 'Silver', a: '#d9dee3', metal: 'silver' },
  gold: { name: 'Gold', a: '#e2b64a', metal: 'gold' },
  yellowBlack: { name: 'Yellow/Black', a: '#f2d22b', b: '#1a1a1a' },
  olive: { name: 'Olive', a: '#5c6b2e', flake: '#2c3315' },
  brown: { name: 'Brown', a: '#6b4a2b', flake: '#2a1a0c' },
};
const C = LURE_COLORS;

/** Colors each kind of lure really comes in, best first for each water color. */
const PALETTE: Record<BaitShape, Record<string, LureColor[]>> = (() => {
  const soft = { clear: [C.greenPumpkin, C.smoke, C.watermelonRed, C.natShad], stained: [C.watermelonRed, C.greenPumpkin, C.junebug, C.blackBlue], murky: [C.blackBlue, C.junebug, C.chartPepper, C.white], green: [C.white, C.chartPepper, C.watermelonRed, C.greenPumpkin] };
  const hard = { clear: [C.natShad, C.silver, C.redCraw, C.chartBlue], stained: [C.chartBlue, C.redCraw, C.firetiger, C.natShad], murky: [C.firetiger, C.chartBlue, C.chartWhite, C.black], green: [C.chartBlue, C.white, C.firetiger, C.natShad] };
  const skirt = { clear: [C.white, C.natShad, C.greenPumpkin, C.chartWhite], stained: [C.chartWhite, C.white, C.blackBlue, C.greenPumpkin], murky: [C.chartWhite, C.blackBlue, C.chartPepper, C.white], green: [C.white, C.chartWhite, C.chartPepper, C.blackBlue] };
  const metal = { clear: [C.silver, C.gold, C.natShad, C.black], stained: [C.gold, C.silver, C.chartWhite, C.firetiger], murky: [C.gold, C.chartWhite, C.firetiger, C.silver], green: [C.silver, C.gold, C.chartWhite, C.white] };
  return {
    worm: soft, creature: soft, tube: soft, grub: soft, shad: hard,
    jig: { clear: [C.greenPumpkin, C.brownOrange, C.blackBlue], stained: [C.blackBlue, C.greenPumpkin, C.brownOrange], murky: [C.blackBlue, C.black, C.brownOrange], green: [C.blackBlue, C.greenPumpkin, C.brownOrange] },
    hairjig: { clear: [C.olive, C.white, C.brown, C.black], stained: [C.yellowBlack, C.white, C.pinkChart, C.olive], murky: [C.yellowBlack, C.pinkChart, C.chartWhite, C.black], green: [C.white, C.yellowBlack, C.pinkChart, C.olive] },
    crank: hard, lipless: hard, spinnerbait: skirt, chatter: skirt,
    buzz: { clear: [C.white, C.black, C.chartWhite], stained: [C.black, C.white, C.chartWhite], murky: [C.black, C.chartWhite, C.white], green: [C.white, C.black, C.chartWhite] },
    topwater: { clear: [C.natShad, C.bone, C.frog], stained: [C.bone, C.frog, C.black], murky: [C.black, C.bone, C.frog], green: [C.frog, C.bone, C.white] },
    spinner: metal, spoon: metal,
    fly: { clear: [C.olive, C.brown, C.black, C.white], stained: [C.olive, C.black, C.white, C.brown], murky: [C.black, C.white, C.olive, C.chartWhite], green: [C.white, C.olive, C.black, C.brown] },
    bait: { clear: [], stained: [], murky: [], green: [] },
  };
})();
// Panfish soft plastics come in their own colors.
const PANFISH_SHAPES: BaitShape[] = ['grub', 'shad', 'tube', 'worm'];

/** Colors the lure's own name gives, e.g. "Brown/Orange" or "Shad Color". */
const NAMED: [RegExp, LureColor][] = [
  [/green pumpkin/i, C.greenPumpkin],
  [/black\/blue/i, C.blackBlue],
  [/chart(reuse)?\s*\/\s*white|white\s*\/\s*chart(reuse)?|chartreuse & white/i, C.chartWhite],
  [/olive/i, C.olive],
  [/brown\/orange/i, C.brownOrange],
  [/red craw/i, C.redCraw],
  [/shad color|natural shad/i, C.natShad],
  [/smoke/i, C.smoke],
  [/silver/i, C.silver],
  [/black/i, C.black],
  [/white|pearl/i, C.white],
  [/chartreuse/i, C.chartPepper],
];

export function lureColors(name: string, shape: BaitShape, water: string, fish: string): LureColor[] {
  if (shape === 'bait') return [];
  const w = ['clear', 'stained', 'murky', 'green'].includes(water) ? water : 'stained';
  const panfish = ['crappie', 'bluegill', 'trout'].includes(fish) && PANFISH_SHAPES.includes(shape);
  const pal = panfish ? { clear: [C.smoke, C.natShad, C.white, C.greenPumpkin], stained: [C.pinkChart, C.chartWhite, C.white, C.smoke], murky: [C.chartPepper, C.pinkChart, C.blackBlue, C.chartWhite], green: [C.white, C.chartPepper, C.pinkChart, C.smoke] }[w] : PALETTE[shape][w];
  const named: LureColor[] = [];
  let rest = name;
  for (const [re, col] of NAMED) if (re.test(rest)) { if (!named.some(n => n.name === col.name)) named.push(col); rest = rest.replace(re, ' '); }
  const out = [...named, ...(pal ?? []).filter(p => !named.some(n => n.name === p.name))];
  return out.slice(0, 4);
}

export function baitInfo(name: string, c: BaitConditions): BaitInfo {
  const shape = baitShape(name);
  const fish = c.fish || 'anything';
  const live = isLiveBait(name) || shape === 'bait';
  const cold = c.temp === 'cold' || (!c.temp && c.month != null && [11, 0, 1].includes(c.month));
  const slowDay = cold || c.pressure === 'rising' || c.pressure === 'steady_high';
  let speed = baseSpeed(shape, name);
  if (slowDay) speed = SLOWER[speed];

  const water = c.water || 'stained';
  const colors = lureColors(name, shape, water, fish);
  const colorNote = live ? 'Natural bait: no color to pick.'
    : c.water ? `Best colors for ${c.water} water first.` : 'Water color not set: colors are for slightly stained water. Tap a water color to change.';

  const tags: string[] = [];
  if (slowDay && (speed === 'Slow' || speed === 'Still')) tags.push('Good for slow fish');
  if (!slowDay && (speed === 'Fast' || speed === 'Medium') && (c.pressure === 'falling' || c.temp === 'warm')) tags.push('Covers water fast while fish are active');
  if (!live && c.water) tags.push(`Colors match ${c.water} water`);
  if (/night|dawn|evening/.test(c.time || '') && (shape === 'buzz' || shape === 'topwater')) tags.push('Low light: fish look up');
  if (live) tags.push('Live bait: smell does the work');
  if (!tags.length) tags.push(speed === 'Fast' ? 'A search bait: find the active fish' : 'An easy, steady producer');

  return { shape, size: sizeFor(name, shape, fish), speed, colors, colorNote, tags, live };
}
