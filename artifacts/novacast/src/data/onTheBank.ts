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
  /** Compass direction (degrees, 0 = north) of the bank to start on, when there is one to mark on a map. */
  towardDeg?: number;
}

export function getStartingBank(o: {
  windFromDeg: number | null;
  wind: string | null;
  temp: string | null;
  sky: string | null;
  time: string | null;
  month: number;
  /** River / Creek / Pond / Lake …, when a water was picked. */
  waterKind?: string | null;
  fish?: string | null;
}): StartingBank {
  const k = (o.waterKind || '').toLowerCase();
  if (/river|creek|stream/.test(k)) {
    return {
      headline: 'Start where fast water meets slow water',
      reason: 'In a river or creek, fish wait in the calmer water right beside the current and let food drift to them: the edge of a riffle, the head of a pool, behind big rocks, and the outside of bends. '
        + (o.fish === 'trout'
          ? 'Trout face upstream, so cast upstream or across and let your bait or lure drift down to them naturally.'
          : 'Cast up and across the current and let it swing or drift past those spots.'),
      alsoTry: [
        'Riffles: the shallow, bumpy, fast stretches. Fish the deeper water just below them.',
        'Pools: the deep, slow, darker water. Fish the top where the current enters, and the tail where it speeds up again.',
        'Behind boulders, logjams and fallen trees, and along undercut banks.',
        'Below a dam or spillway, if there is one and fishing is allowed.',
      ],
      howToTell: 'The seam is the line where fast water meets calm water. You can often see it as a line of bubbles or foam on the surface. Fish sit on the calm side of it.',
    };
  }
  if (o.fish === 'trout') {
    return {
      headline: 'Start where water flows in, or near the deepest bank',
      reason: 'Trout like cold, oxygen-rich water. In a lake or pond, that\'s where a creek or pipe flows in, and the deepest water (often the dam). Stocked trout also hang near where they were released for the first few days, usually close to the parking area or boat ramp.',
      alsoTry: [
        'Anywhere water runs in: a creek, ditch, pipe or spillway.',
        'The dam or the deepest, steepest bank.',
        'Near the parking lot or ramp at stocked lakes, in the first week after stocking.',
        'In warm months, trout go deep: fish the bottom near the deepest water.',
      ],
      howToTell: "Trout in lakes cruise. If you see fish rising (small rings on the surface), cast just past them. Moving water nearby? That's a good place to look too.",
    };
  }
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
      towardDeg: (o.windFromDeg! + 180) % 360,
      reason: `The wind is blowing from the ${compassWord(from)}, into the ${compassWord(into)} bank. Wind pushes small baitfish and food that way, and bigger fish follow. Fish that bank, casting along it or into the wind.`
        + (o.wind === 'strong' ? ' If it\'s too rough to cast there, fish a calmer corner right next to it.' : ''),
      alsoTry, howToTell,
    };
  }
  const coldSeason = o.month >= 10 || o.month <= 1; // Nov–Feb
  if (o.temp === 'cold' || coldSeason) {
    return {
      headline: 'Start on the north bank',
      towardDeg: 0,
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

export interface RigPlan {
  hook: string;
  weight: string;
  line: string;
  knot: string;
}

const small = (fish: string) => fish === 'trout' || fish === 'crappie' || fish === 'bluegill';

function lineFor(fish: string, reel: string | null | undefined, kind: string): string {
  if (reel === 'fly') return '5X tippet for trout and small flies, 3X–4X for bass bugs and streamers, on a 9 ft leader.';
  if (fish === 'catfish' || kind === 'catfish') return '15–20 lb monofilament.';
  if (small(fish)) return '4–6 lb monofilament or fluorocarbon. Light line gets more bites in clear water.';
  if (reel === 'baitcaster') return kind === 'frog' ? '50 lb braid (frogs live in heavy cover).' : '12–17 lb fluorocarbon or monofilament.';
  if (reel === 'spincast') return '8–10 lb monofilament (what most spincast reels come with).';
  if (fish === 'bass' || fish === 'smallmouth') return '8–10 lb fluorocarbon or monofilament on a spinning reel.';
  return '6–8 lb monofilament is a good all-around choice.';
}

/** Hook, weight, line and knot for the lure on the line. */
export function getRigPlan(lureName: string, fish: string | null, reel?: string | null): RigPlan {
  const n = lureName.toLowerCase();
  const f = fish || 'anything';
  const knot = 'Palomar or improved clinch knot (Learn → Knots shows both).';
  const jigSize = small(f) ? '1/32–1/16 oz' : f === 'bass' || f === 'smallmouth' ? '1/8–1/4 oz' : '1/16–1/8 oz';
  const rig = (hook: string, weight: string, kind = '') => ({ hook, weight, line: lineFor(f, reel, kind), knot });

  if (reel === 'fly' || has(n, ['fly', 'nymph', 'woolly', 'midge', 'caddis', 'adams', 'clouser', 'bream bug', 'crawfish pattern'])) {
    const sinks = has(n, ['nymph', 'midge', 'wet', 'woolly', 'clouser', 'crawfish']);
    return { hook: 'The hook is part of the fly. Tie the fly to the end of your tippet.', weight: sinks ? 'A bead-head fly sinks on its own. Not deep enough? Add one tiny split shot 8–12 inches above the fly.' : 'None. Dry flies and poppers float.', line: lineFor(f, 'fly', ''), knot: 'Improved clinch knot for the fly; a surgeon\'s knot to add tippet.' };
  }
  if (has(n, ['chicken liver', 'cut shad', 'cut bait', 'stink', 'dip bait', 'punch'])) {
    return rig('Size 2/0–4/0 circle hook. When it bites, don\'t jerk: just start reeling and the hook sets itself.', '1–2 oz egg sinker on a slip-sinker rig (sinker, bead, swivel, then 18 inches of line to the hook). Heavier in current.', 'catfish');
  }
  if (has(n, ['powerbait', 'dough'])) {
    return rig('Size 10–14 treble hook (or a size 8–10 single bait hook). Mold a marble-sized ball of bait around it so the hook is covered.', 'Slip-sinker rig: thread on a 1/8–1/4 oz egg sinker, tie on a small swivel, then 18–24 inches of line to the hook. The bait floats up off the bottom where trout see it.');
  }
  if (has(n, ['drop shot'])) {
    return rig('Size 1–2 drop-shot hook tied 12–18 inches above the end of the line, point up. Hook the worm through the nose.', '1/8–1/4 oz drop-shot weight clipped on the very end of the line.');
  }
  if (has(n, ['carolina'])) {
    return rig('3/0 offset worm hook, point tucked back into the bait so it doesn\'t snag.', '1/2–3/4 oz egg sinker, a bead and a swivel; then a 2–3 ft leader to the hook.');
  }
  if (has(n, ['wacky', 'senko'])) {
    return rig('Size 1–1/0 wacky or octopus hook through the middle of the worm, so both ends hang down.', 'None. It sinks slowly by itself, which is what fish like.');
  }
  if (has(n, ['shaky head'])) {
    return rig('Comes on a shaky-head jighead (hook and weight in one). Screw the worm onto the keeper and push the point just under the skin.', `The jighead is the weight: ${f === 'bass' || f === 'smallmouth' ? '3/16–1/4 oz' : '1/8 oz'}.`);
  }
  if (has(n, ['ned', 'z-man', 'trd'])) {
    return rig('Comes on a mushroom-shaped Ned jighead (hook and weight in one). Thread the bait on just to the hook bend.', 'The jighead is the weight: 1/10–1/6 oz. Lighter is better in shallow water.');
  }
  if (has(n, ['football jig', 'black jig', 'jig w/', 'jig with'])) {
    return rig('The hook comes on the jig. Add a craw or chunk trailer on the hook.', 'The jig is the weight: 3/8–1/2 oz (heavier for deeper water).');
  }
  if (has(n, ['grub', 'tube', 'small jig', 'on jig', 'marabou', 'beetle spin', 'jighead', 'jig head'])) {
    return rig(`A small jighead (hook and weight in one), ${jigSize}. Thread the grub on straight so the tail points up and swims, not spins.${small(f) ? ' A big bass hook (like an EWG) is too big for these small mouths.' : ''}`, 'None extra. The jighead is the weight. Want it deeper or out farther? Go one size heavier.');
  }
  if (has(n, ['spinnerbait', 'buzz', 'chatter', 'bladed', 'crank', 'lipless', 'spinner', 'rooster', 'spoon', 'kastmaster', 'cleo', 'mepps', 'popper', 'frog', 'jerkbait', 'swimbait', 'topwater', 'rattle'])) {
    return rig('The hooks come on the lure. Tie your line straight to it.', 'None. The lure has its own weight.', has(n, ['frog']) ? 'frog' : '');
  }
  // Real worms and anything fished under a bobber/float (before the plastic-worm rule).
  const plasticWords = ['plastic', 'senko', 'trick', 'finesse', 'zoom', 'ned', 'stick', 'wacky', 'texas', 'shaky', 'lizard', 'creature'];
  const realWorm = has(n, ['worm']) && (has(n, ['live', 'red worm', 'nightcrawler', 'crawler', 'earthworm']) || (small(f) && !has(n, plasticWords)));
  if (realWorm || (has(n, ['bobber', 'float']) && !has(n, plasticWords))) {
    const depth = f === 'trout' ? '2½–3 ft' : f === 'crappie' ? '3–5 ft' : f === 'bluegill' ? '2–3 ft' : '3–4 ft';
    return rig(
      `Size ${small(f) ? '8–10' : '6'} baitholder hook (the little barbs on the shank hold the worm). Thread on a 1–2 inch piece so it covers most of the hook, with a short tail left to wiggle.`,
      `Clip the bobber on ${depth} above the hook, and pinch one small split shot about 10 inches above the hook so the bait hangs straight down. No bites in 10 minutes? Move the bobber up or down a foot.`,
    );
  }
  if (has(n, ['worm', 'stick', 'lizard', 'creature', 'craw', 'brush hog', 'plastic'])) {
    return rig('3/0–4/0 offset (EWG) worm hook, rigged Texas style: push the point in the nose, out, then tuck it back into the body so it doesn\'t snag.', '1/8 oz bullet weight sliding in front of the hook (3/16–1/4 oz in wind or deeper water).');
  }
  if (has(n, ['minnow'])) {
    return rig(`Size ${small(f) ? '4–6 light-wire' : '1–2'} hook through both lips or just under the back fin, so it stays alive and swims.`, 'A bobber, plus one small split shot 12 inches above the hook to keep the minnow down.');
  }
  if (has(n, ['cricket', 'wax worm', 'mealworm', 'red worm'])) {
    return rig('Size 8–10 hook. Hide the hook in the bait.', 'A small bobber and one tiny split shot 8–12 inches above the hook.');
  }
  if (has(n, ['nightcrawler', 'gulp', 'live bait'])) {
    return rig(f === 'catfish' ? 'Size 1/0–2/0 circle hook, a whole nightcrawler.' : `Size ${small(f) ? '8–10' : '4–6'} baitholder hook. ${f === 'bluegill' ? 'Use a small piece, not the whole worm.' : 'Thread the worm on, leaving a little end to wiggle.'}`, f === 'trout' ? 'One small split shot 12 inches up, and let it drift naturally, or a slip-sinker rig on the bottom.' : 'A bobber with one split shot 12 inches above the hook, or a slip sinker on the bottom.');
  }
  return rig(small(f) ? 'Small hooks: size 8–10 for bait, or a 1/32–1/16 oz jighead for small soft baits.' : 'Match the hook to the bait: size 1/0–3/0 for bass plastics, size 6–8 for live bait.', 'Use only as much weight as you need to cast it and reach the fish. Start light.');
}

/**
 * Which stretch of a lake's shoreline faces a compass direction, measured from
 * the lake's center. Returns line pieces ([lat, lon] pairs) to highlight.
 * Simple geometry from the outline only: it can't see trees, docks or paths.
 */
export function shoreFacing(geometry: any, towardDeg: number, spreadDeg = 55): [number, number][][] {
  const ring = outerRingOf(geometry);
  if (!ring || ring.length < 4) return [];
  // Local flat coordinates (x east, y north), good enough at lake scale.
  const lat0 = ring[0][1];
  const k = Math.cos((lat0 * Math.PI) / 180);
  const pts = ring.map(([lon, lat]) => ({ x: lon * k, y: lat, lat, lon }));
  // Ring orientation decides which side of each edge is "outside" (the shore faces outward).
  let area2 = 0;
  for (let i = 0; i < pts.length - 1; i++) area2 += pts[i].x * pts[i + 1].y - pts[i + 1].x * pts[i].y;
  const ccw = area2 > 0;
  const n = pts.length - 1;
  const faces: boolean[] = [];
  const len: number[] = [];
  let perimeter = 0;
  for (let i = 0; i < n; i++) {
    const dx = pts[i + 1].x - pts[i].x, dy = pts[i + 1].y - pts[i].y;
    const nx = ccw ? dy : -dy, ny = ccw ? -dx : dx; // outward normal
    const b = (Math.atan2(nx, ny) * 180) / Math.PI;
    const diff = Math.abs((((b - towardDeg) % 360) + 540) % 360 - 180);
    const l = Math.hypot(dx, dy);
    faces.push(diff <= spreadDeg);
    len.push(l);
    perimeter += l;
  }
  // Group consecutive facing edges (wrapping around the ring).
  const groups: { idx: number[]; length: number }[] = [];
  let cur: number[] = [];
  const startAt = faces.findIndex(f => !f);
  if (startAt === -1) return [];
  for (let j = 1; j <= n; j++) {
    const i = (startAt + j) % n;
    if (faces[i]) cur.push(i);
    else if (cur.length) { groups.push({ idx: cur, length: cur.reduce((a, e) => a + len[e], 0) }); cur = []; }
  }
  if (cur.length) groups.push({ idx: cur, length: cur.reduce((a, e) => a + len[e], 0) });
  // Keep the real stretches of shore, not tiny wiggles: the longest, plus any at least half as long.
  groups.sort((a, b) => b.length - a.length);
  const keep = groups.filter((g, i) => i === 0 || g.length >= groups[0].length * 0.5).filter(g => g.length >= perimeter * 0.04);
  return keep.map(g => {
    const line: [number, number][] = [[pts[g.idx[0]].lat, pts[g.idx[0]].lon]];
    for (const e of g.idx) line.push([pts[e + 1].lat, pts[e + 1].lon]);
    return line;
  });
}

function outerRingOf(g: any): [number, number][] | null {
  if (!g) return null;
  if (g.type === 'Polygon') return g.coordinates?.[0] ?? null;
  if (g.type === 'MultiPolygon') {
    let best: [number, number][] | null = null;
    for (const poly of g.coordinates ?? []) if (!best || (poly[0]?.length ?? 0) > best.length) best = poly[0];
    return best;
  }
  return null;
}
