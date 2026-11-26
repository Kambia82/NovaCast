// "Rig It Right": a small game in Learn & Fun. Each level gives a fish and a
// situation; the player builds the rig from the rod tip down by tapping
// pieces, then checks it. Pure data + one check function (testable).
// The advice matches getRigPlan() in data/onTheBank.ts.

export interface RigPiece {
  id: string;
  label: string;
  icon: string;
  /** Why this piece is wrong here, when it's a decoy for a level. */
}

export interface RigLevel {
  id: string;
  title: string;
  fish: string;
  situation: string;
  /** The rig from rod tip down. */
  answer: string[];
  /** Pieces that may be added anywhere without being wrong. */
  optional?: string[];
  /** Pieces offered that don't belong, with the reason. */
  decoys: Record<string, string>;
  /** Shown after a correct check. */
  lesson: string;
}

export const PIECES: Record<string, RigPiece> = {
  bobber: { id: 'bobber', label: 'Bobber (float)', icon: '🔴' },
  splitShot: { id: 'splitShot', label: 'Split shot (small pinch-on weight)', icon: '⚫' },
  baitholder8: { id: 'baitholder8', label: 'Baitholder hook #8', icon: '🪝' },
  worm: { id: 'worm', label: 'Nightcrawler (piece)', icon: '🪱' },
  bullet: { id: 'bullet', label: 'Bullet weight 1/8–1/4 oz', icon: '🔻' },
  ewg30: { id: 'ewg30', label: 'EWG worm hook 3/0', icon: '🪝' },
  plasticWorm: { id: 'plasticWorm', label: 'Plastic worm (Texas-rigged)', icon: '〰️' },
  jighead16: { id: 'jighead16', label: 'Jighead 1/16 oz', icon: '🔘' },
  grub: { id: 'grub', label: 'Curly-tail grub', icon: '🌀' },
  microJig: { id: 'microJig', label: 'Micro jig 1/32 oz', icon: '🔹' },
  egg: { id: 'egg', label: 'Egg sinker 1/2–3/4 oz (slides on the line)', icon: '🥚' },
  egg1: { id: 'egg1', label: 'Egg sinker 1–2 oz (slides on the line)', icon: '🥚' },
  leader3: { id: 'leader3', label: 'Leader line, 2–3 ft', icon: '📏' },
  lizard: { id: 'lizard', label: 'Plastic lizard or creature bait', icon: '🦎' },
  nedHead: { id: 'nedHead', label: 'Ned jighead 1/10 oz (mushroom shape)', icon: '🍄' },
  nedBait: { id: 'nedBait', label: 'Ned bait (short floating plastic)', icon: '〰️' },
  wackyHook: { id: 'wackyHook', label: 'Wacky hook size 1', icon: '🪝' },
  stickWorm: { id: 'stickWorm', label: 'Stick worm, hooked in the middle', icon: '〰️' },
  oRing: { id: 'oRing', label: 'O-ring (saves worms)', icon: '⭕' },
  indicator: { id: 'indicator', label: 'Strike indicator (small fly-fishing float)', icon: '🟠' },
  tippet: { id: 'tippet', label: 'Leader + 5X tippet', icon: '🧵' },
  nymph: { id: 'nymph', label: 'Pheasant Tail nymph #16', icon: '🪲' },
  stop: { id: 'stop', label: 'Bobber stop (sets the depth)', icon: '➖' },
  slipBobber: { id: 'slipBobber', label: 'Slip bobber', icon: '🎈' },
  bead: { id: 'bead', label: 'Bead', icon: '🟡' },
  swivel: { id: 'swivel', label: 'Barrel swivel', icon: '🔗' },
  leader: { id: 'leader', label: 'Leader line, 18 in', icon: '📏' },
  circle: { id: 'circle', label: 'Circle hook 2/0–4/0', icon: '🪝' },
  cutBait: { id: 'cutBait', label: 'Cut bait or chicken liver', icon: '🍗' },
  dsHook: { id: 'dsHook', label: 'Drop shot hook #1 (tied 12–18 in up)', icon: '🪝' },
  finesse: { id: 'finesse', label: 'Finesse worm, hooked through the nose', icon: '〰️' },
  dsWeight: { id: 'dsWeight', label: 'Drop shot weight (at the very end)', icon: '💧' },
  spinner: { id: 'spinner', label: 'Rooster Tail spinner 1/16 oz', icon: '✨' },
  treble: { id: 'treble', label: 'Big treble hook', icon: '⚓' },
  powerBait: { id: 'powerBait', label: 'PowerBait dough (floats)', icon: '🟢' },
  trout8: { id: 'trout8', label: 'Small hook #8', icon: '🪝' },
  eggSmall: { id: 'eggSmall', label: 'Egg sinker 1/8 oz (slides on the line)', icon: '🥚' },
};

export const LEVELS: RigLevel[] = [
  {
    id: 'trout-worm', title: 'Worm under a bobber', fish: 'Trout',
    situation: 'A stocked trout lake. You have a bobber, some worms and a small hook.',
    answer: ['bobber', 'splitShot', 'baitholder8', 'worm'],
    decoys: { ewg30: 'A 3/0 bass hook is far too big for a trout\'s mouth: they\'ll steal the worm.', bullet: 'A heavy bullet weight sinks the bobber. A small split shot is all you need.' },
    lesson: 'Bobber 2½–3 ft above the hook, a split shot about 10 inches above the hook, and a small piece of worm that hides the hook. When the bobber dips, reel up the slack and lift.',
  },
  {
    id: 'bass-texas', title: 'Texas-rigged worm', fish: 'Bass',
    situation: 'Weedy bank, bass hiding in cover. You want a weedless plastic worm.',
    answer: ['bullet', 'ewg30', 'plasticWorm'],
    decoys: { bobber: 'Bass dig in cover: the worm needs to sink to the bottom, not hang under a float.', treble: 'An open treble hook snags every weed. The EWG hook is buried in the worm so it slides through.' },
    lesson: 'The bullet weight goes on the line point-up, then tie on the EWG hook. Push the hook point in the worm\'s nose, out, and back in so the point just touches the plastic: weedless.',
  },
  {
    id: 'crappie-jig', title: 'Jig under a dock', fish: 'Crappie',
    situation: 'Crappie hold around a dock in about 6 ft of water.',
    answer: ['jighead16', 'grub'],
    optional: ['bobber'],
    decoys: { ewg30: 'Crappie have small, paper-thin mouths. A big bass hook tears out.', bullet: 'The jighead is already the weight. Extra lead makes it fall too fast.' },
    lesson: 'A 1/16 oz jighead with a curly-tail grub is the classic crappie lure. Add a bobber to keep it at one depth, or drop it straight down beside the dock posts.',
  },
  {
    id: 'bluegill-micro', title: 'Panfish with a micro jig', fish: 'Bluegill',
    situation: 'Kids\' fishing at a pond. Bluegill are by the bank. No live bait today.',
    answer: ['bobber', 'microJig'],
    decoys: { egg: 'A heavy egg sinker pulls a little float under. Bluegill bite light.', circle: 'A 2/0 hook is too big for a bluegill\'s tiny mouth.' },
    lesson: 'Clip a small bobber 1–2 ft above a 1/32 oz micro jig. Twitch it now and then. Bluegill will nip at it all day.',
  },
  {
    id: 'cat-bottom', title: 'Catfish on the bottom', fish: 'Catfish',
    situation: 'Evening on a lake. Catfish feed on the bottom by smell.',
    answer: ['egg1', 'bead', 'swivel', 'leader', 'circle', 'cutBait'],
    decoys: { bobber: 'Catfish feed on the bottom. This rig lays the bait right on it.', treble: 'A circle hook sets itself in the corner of the mouth as the fish swims off. Don\'t jerk it.' },
    lesson: 'Sinker slides on the main line, then a bead (protects the knot), the swivel, an 18-inch leader and a circle hook. The fish picks up the bait without feeling the weight. When the rod bends, just reel.',
  },
  {
    id: 'trout-powerbait', title: 'PowerBait on the bottom', fish: 'Trout',
    situation: 'Stocked trout cruising just off the bottom of a lake.',
    answer: ['eggSmall', 'swivel', 'leader', 'trout8', 'powerBait'],
    decoys: { bobber: 'PowerBait floats. The sliding sinker holds it on the bottom while the dough floats up off it.', bullet: 'Too heavy and the wrong shape. A small egg sinker slides so trout don\'t feel it.' },
    lesson: 'Sliding sinker, swivel, a 18–24 inch leader and a small hook. Mold the dough over the whole hook. It floats up off the bottom right where trout swim.',
  },
  {
    id: 'bass-dropshot', title: 'Drop shot in deep water', fish: 'Bass',
    situation: 'Cold water, bass sitting deep and not chasing.',
    answer: ['dsHook', 'finesse', 'dsWeight'],
    decoys: { bobber: 'A float holds the bait shallow. Here the fish are deep.', ewg30: 'On a drop shot the worm is hooked through the nose on a small hook so it wiggles.' },
    lesson: 'Tie the hook with a Palomar knot and leave a long tag end, 12–18 inches. Nose-hook the worm, clip the weight at the end of the tag. The weight sits on the bottom; the worm floats just above it.',
  },
  {
    id: 'trout-spinner', title: 'Spinner in a creek', fish: 'Trout',
    situation: 'A clear creek. You have a Rooster Tail spinner.',
    answer: ['spinner'],
    optional: ['swivel'],
    decoys: { splitShot: 'The spinner already has its own weight. Extra lead makes it drag the bottom.', bobber: 'A spinner works by moving: cast and reel. A bobber stops it.', baitholder8: 'The spinner has its own hook. Nothing else goes on it.' },
    lesson: 'Tie the spinner straight on (a small swivel above it helps stop line twist). Cast across and slightly upstream, and reel just fast enough to feel the blade thump.',
  },
  {
    id: 'smallmouth-ned', title: 'Ned rig on a rocky bank', fish: 'Smallmouth',
    situation: 'A rocky river bank. Smallmouth are picky today.',
    answer: ['nedHead', 'nedBait'],
    decoys: { bobber: 'The Ned crawls on the bottom where smallmouth feed on crawfish.', ewg30: 'The Ned has its own mushroom jighead. A big bass hook makes it unnatural.', bullet: 'The jighead is already the weight. Extra lead snags in the rocks.' },
    lesson: 'Thread the short plastic onto the mushroom jighead just to the hook bend. Cast, let it sink to the bottom, then drag and hop it slowly. The floating tail stands up like a crawfish.',
  },
  {
    id: 'fly-nymph', title: 'Fly rod: nymph under an indicator', fish: 'Trout',
    situation: 'A trout stream with a fly rod. Nothing is rising, so trout are eating under the surface.',
    answer: ['tippet', 'indicator', 'splitShot', 'nymph'],
    decoys: { spinner: 'On a fly rod you cast the line, not the lure. A spinner is for a spinning reel.', bullet: 'Far too heavy for a fly rod. One tiny split shot is plenty.' },
    lesson: 'Put the indicator on the leader about 1½ times the water depth above the fly. Pinch a tiny split shot 8–12 inches above the nymph. Cast upstream and let it drift; when the indicator dips or stops, lift.',
  },
  {
    id: 'bass-wacky', title: 'Wacky rig', fish: 'Bass',
    situation: 'Clear water, bass near docks and weed edges. You have stick worms.',
    answer: ['wackyHook', 'stickWorm'],
    optional: ['oRing'],
    decoys: { bullet: 'No weight. The worm falls slowly and shimmies on its own, which is the whole point.', ewg30: 'A Texas hook goes through the nose. Wacky style hooks the worm right through the middle.' },
    lesson: 'Hook the stick worm right through the middle so both ends hang down (an O-ring around the middle saves worms). Cast near cover and let it fall on a slack line. Watch the line: if it twitches or swims off, reel up and set the hook.',
  },
  {
    id: 'bass-carolina', title: 'Carolina rig', fish: 'Bass',
    situation: 'Bass on a deep, flat bottom. You want to cover water slowly.',
    answer: ['egg', 'bead', 'swivel', 'leader3', 'ewg30', 'lizard'],
    decoys: { bobber: 'The Carolina rig drags on the bottom: no float.', circle: 'Bass anglers set the hook on a Carolina rig, so use an offset worm hook, not a circle hook.' },
    lesson: 'A heavy egg sinker slides on the main line, then a bead (it clicks and protects the knot) and a swivel. Then a 2–3 ft leader to a 3/0 hook with a lizard, Texas-rigged so it doesn\'t snag. Drag it slowly; the bait floats behind the weight.',
  },
  {
    id: 'crappie-slip', title: 'Slip bobber over deep brush', fish: 'Crappie',
    situation: 'Crappie are 10 ft down over a brush pile, deeper than your rod is long.',
    answer: ['stop', 'bead', 'slipBobber', 'jighead16', 'grub'],
    decoys: { ewg30: 'Crappie have soft mouths. Use a small jighead or light-wire hook.', egg1: 'A heavy sinker drags the bobber under. The jighead\'s weight is enough.' },
    lesson: 'Tie the bobber stop on the line at the depth you want, then a bead, then the slip bobber, then the jig. When you cast, the bobber slides down; in the water the jig sinks until the stop hits the bobber. That\'s how you fish 10 ft deep with a short rod.',
  },
];

export interface RigCheck {
  correct: boolean;
  notes: string[];
}

/** Compare the player's rig (rod tip down) to the level's answer. */
export function checkRig(level: RigLevel, built: string[]): RigCheck {
  const notes: string[] = [];
  const opt = new Set(level.optional ?? []);
  for (const id of built) {
    if (level.decoys[id]) notes.push(`✗ ${PIECES[id].label}: ${level.decoys[id]}`);
  }
  const core = built.filter(id => !opt.has(id) && !level.decoys[id]);
  const missing = level.answer.filter(id => !core.includes(id));
  for (const id of missing) notes.push(`Missing: ${PIECES[id].label}.`);
  const dupes = core.filter((id, i) => core.indexOf(id) !== i);
  if (dupes.length) notes.push('Some pieces are on the line twice.');
  const orderOk = !missing.length && !dupes.length && core.every((id, i) => id === level.answer[i]);
  if (!missing.length && !dupes.length && !orderOk) {
    notes.push(`Right pieces, wrong order. From the rod tip down it's: ${level.answer.map(id => PIECES[id].label.split(' (')[0]).join(' → ')}.`);
  }
  const correct = orderOk && !built.some(id => level.decoys[id]);
  return { correct, notes };
}

/** Pieces to show for a level: the answer, optional pieces and decoys, in a stable shuffled order. */
export function trayFor(level: RigLevel): string[] {
  const all = [...level.answer, ...(level.optional ?? []), ...Object.keys(level.decoys)];
  const uniq = all.filter((id, i) => all.indexOf(id) === i);
  // Stable "shuffle" from the level id so the answer isn't just listed in order.
  let seed = [...level.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  return uniq.map(id => ({ id, k: (seed = (seed * 9301 + 49297) % 233280) })).sort((a, b) => a.k - b.k).map(x => x.id);
}

// ── Cast it + fish it ───────────────────────────────────────────────────
// How each rig is cast and retrieved. Kept next to the rigs so they agree.

export type ReelKind = 'spinning' | 'baitcaster' | 'fly';
export type Heft = 'light' | 'medium' | 'heavy';
export type RetrieveKind = 'wait' | 'steady' | 'drag' | 'liftDrop' | 'shake' | 'bottomWait';

export interface PlayPlan {
  reel: ReelKind;
  heft: Heft;
  /** Where to land it. */
  target: string;
  retrieve: RetrieveKind;
  /** What the angler watches for (wait / bottomWait). */
  cue?: string;
  /** How to fish it, shown before the retrieve. */
  how: string;
  /** What you caught. */
  catchName: string;
}

export const PLAY: Record<string, PlayPlan> = {
  'trout-worm': { reel: 'spinning', heft: 'light', target: 'the drop-off past the weeds', retrieve: 'wait', cue: 'bobber', how: 'Let it sit. Watch the bobber. Set the hook when it goes under, not when it just wiggles.', catchName: 'rainbow trout' },
  'bass-texas': { reel: 'baitcaster', heft: 'medium', target: 'the weed edge', retrieve: 'liftDrop', how: 'Lift the rod tip, then let the worm fall back to the bottom. Bass hit it on the fall. Pause before every lift.', catchName: 'largemouth bass' },
  'crappie-jig': { reel: 'spinning', heft: 'light', target: 'the dock', retrieve: 'liftDrop', how: 'Lift the jig a little, let it fall. Crappie grab it as it sinks.', catchName: 'crappie' },
  'bluegill-micro': { reel: 'spinning', heft: 'light', target: 'the shady bank', retrieve: 'wait', cue: 'bobber', how: 'Let the bobber sit. Bluegill nibble first; set the hook when the bobber goes under.', catchName: 'bluegill' },
  'cat-bottom': { reel: 'baitcaster', heft: 'heavy', target: 'the deep channel', retrieve: 'bottomWait', cue: 'rod tip', how: 'Set the rod down and watch the tip. A circle hook sets itself: when the rod bends, just reel. Don\'t jerk.', catchName: 'channel catfish' },
  'trout-powerbait': { reel: 'spinning', heft: 'medium', target: 'the deep end', retrieve: 'wait', cue: 'rod tip', how: 'Keep the line a little tight and watch the rod tip. When it pulls down and stays down, set the hook.', catchName: 'rainbow trout' },
  'bass-dropshot': { reel: 'spinning', heft: 'medium', target: 'the deep brush pile', retrieve: 'shake', how: 'Don\'t reel. Give tiny shakes with the rod tip so the worm wiggles in place. Feel for a tap-tap.', catchName: 'largemouth bass' },
  'trout-spinner': { reel: 'spinning', heft: 'light', target: 'across the riffle', retrieve: 'steady', how: 'Reel steadily, just fast enough to feel the blade thump. Too slow and the blade stops; too fast and it skips out of the water.', catchName: 'brown trout' },
  'smallmouth-ned': { reel: 'spinning', heft: 'medium', target: 'the rock pile', retrieve: 'liftDrop', how: 'Hop it off the bottom and let it settle. Slow. Smallmouth pick it up when it lands.', catchName: 'smallmouth bass' },
  'fly-nymph': { reel: 'fly', heft: 'light', target: 'the seam (where fast water meets slow)', retrieve: 'wait', cue: 'indicator', how: 'Let the nymph drift with the current. When the indicator dips or stops, lift the rod.', catchName: 'rainbow trout' },
  'bass-wacky': { reel: 'spinning', heft: 'medium', target: 'the dock', retrieve: 'wait', cue: 'line', how: 'Let it fall slowly on a slack line. Watch the line: when it jumps or swims off, set the hook.', catchName: 'largemouth bass' },
  'bass-carolina': { reel: 'baitcaster', heft: 'heavy', target: 'the flat point', retrieve: 'drag', how: 'Drag it slowly along the bottom with the reel, a turn at a time. Slow is the whole trick.', catchName: 'largemouth bass' },
  'crappie-slip': { reel: 'spinning', heft: 'light', target: 'the brush pile', retrieve: 'wait', cue: 'bobber', how: 'The jig sinks to the depth you set. Watch the slip bobber; set the hook when it goes under.', catchName: 'crappie' },
};

/** Power window (0–100) that lands on target, by how heavy the rig is. */
export function castWindow(heft: Heft): [number, number] {
  const c = heft === 'heavy' ? 55 : heft === 'medium' ? 68 : 80;
  return [c - 9, c + 9];
}

/** Triangle wave: the cast meter rises to 100 in 1.2 s, then falls back. */
export function powerAt(ms: number): number {
  const t = (ms % 2400) / 1200;
  return Math.round((t <= 1 ? t : 2 - t) * 100);
}

/** Stars for a catch: 3, minus one for each step that needed a second try. */
export function starsFor(rigTries: number, castMisses: number, fishMisses: number): number {
  return Math.max(1, 3 - (rigTries > 1 ? 1 : 0) - (castMisses > 0 ? 1 : 0) - (fishMisses > 0 ? 1 : 0));
}

// ── Lessons (Learn → Rigs) ──────────────────────────────────────────────
// Step by step, rod tip down. The Play game checks the same rigs.
export const RIG_STEPS: Record<string, string[]> = {
  'trout-worm': [
    'Slide the bobber onto your line (or clip it on).',
    'Tie a small baitholder hook, size 8, to the end of the line with an improved clinch knot.',
    'Pinch one split shot onto the line about 10 inches above the hook. It keeps the worm down under the bobber.',
    'Move the bobber so it sits 2½–3 feet above the hook.',
    'Thread a 1-inch piece of nightcrawler onto the hook so the point is hidden.',
  ],
  'bass-texas': [
    'Slide a 1/8–1/4 oz bullet weight onto the line, pointy end toward the rod.',
    'Tie a 3/0 EWG worm hook to the end with a Palomar or improved clinch knot.',
    'Push the hook point ¼ inch into the nose of the plastic worm and out the side.',
    'Slide the worm up the hook until its nose covers the knot eye, and turn the hook around.',
    'Push the point back into the worm so it just touches the plastic. Now it\'s weedless.',
  ],
  'crappie-jig': [
    'Tie a 1/16 oz jighead to the end of the line with an improved clinch knot.',
    'Thread a curly-tail grub onto the jighead, straight, with the tail curling up.',
    'Optional: clip a small bobber 2–4 ft above it to hold it at one depth.',
  ],
  'bluegill-micro': [
    'Tie a 1/32 oz micro jig to the end of the line.',
    'Clip a small bobber 1–2 feet above the jig.',
    'That\'s it. Light and small: bluegill have tiny mouths.',
  ],
  'cat-bottom': [
    'Slide a 1–2 oz egg sinker onto the main line.',
    'Slide on a plastic bead (it protects the knot from the sinker).',
    'Tie a barrel swivel to the end of the main line. The sinker and bead now slide above it.',
    'Tie about 18 inches of leader line to the other end of the swivel.',
    'Tie a 2/0–4/0 circle hook to the end of the leader.',
    'Put a chunk of cut bait or chicken liver on the hook.',
  ],
  'trout-powerbait': [
    'Slide a small 1/8 oz egg sinker onto the main line.',
    'Tie a small barrel swivel to the end. The sinker slides above it.',
    'Tie 18–24 inches of leader line to the swivel.',
    'Tie a small size 8 hook (or a size 10–14 treble) to the leader.',
    'Mold a marble-size ball of PowerBait around the whole hook. It floats up off the bottom.',
  ],
  'bass-dropshot': [
    'Tie a size 1 drop-shot hook with a Palomar knot, leaving a long tag end of 12–18 inches below it.',
    'Turn the hook so the point faces up.',
    'Hook a finesse worm through the very tip of its nose.',
    'Clip the drop-shot weight onto the end of the tag line.',
  ],
  'trout-spinner': [
    'Tie the Rooster Tail spinner straight to your line with an improved clinch knot.',
    'Optional: tie a small swivel 1–2 ft above it to stop line twist.',
    'No extra weight, no extra hook: the spinner has both.',
  ],
  'smallmouth-ned': [
    'Tie the mushroom-shaped Ned jighead (1/10 oz) to the line.',
    'Thread the short Ned plastic onto the hook just to the bend.',
    'Leave the floating tail sticking up off the jighead.',
  ],
  'fly-nymph': [
    'Tie a tapered leader to the end of your fly line, then add 2 feet of 5X tippet.',
    'Put a strike indicator on the leader, about 1½ times the water depth above the fly.',
    'Pinch a tiny split shot 8–12 inches above the end of the tippet.',
    'Tie the Pheasant Tail nymph (size 16) to the end of the tippet.',
  ],
  'bass-wacky': [
    'Tie a size 1 wacky hook to the end of the line.',
    'Optional: roll an O-ring onto the middle of the stick worm.',
    'Hook the worm right through the middle (through the O-ring if you used one), so both ends hang down.',
    'No weight: it sinks slowly by itself.',
  ],
  'bass-carolina': [
    'Slide a 1/2–3/4 oz egg sinker onto the main line.',
    'Slide on a bead.',
    'Tie a barrel swivel to the end of the main line.',
    'Tie 2–3 feet of leader line to the swivel.',
    'Tie a 3/0 EWG hook to the end of the leader.',
    'Texas-rig a plastic lizard on the hook (point tucked back into the plastic).',
  ],
  'crappie-slip': [
    'Tie a bobber stop onto the main line at the depth you want (10 ft above the jig for 10 ft deep).',
    'Slide on a small bead, then the slip bobber.',
    'Tie a 1/16 oz jighead to the end of the line.',
    'Thread a curly-tail grub onto the jighead.',
    'When you cast, the bobber slides down; in the water the jig sinks until the stop hits the bobber.',
  ],
};
