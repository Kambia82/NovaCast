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
  egg: { id: 'egg', label: 'Egg sinker 1/2 oz (slides on the line)', icon: '🥚' },
  bead: { id: 'bead', label: 'Bead', icon: '🟡' },
  swivel: { id: 'swivel', label: 'Barrel swivel', icon: '🔗' },
  leader: { id: 'leader', label: 'Leader line, 18 in', icon: '📏' },
  circle: { id: 'circle', label: 'Circle hook 2/0', icon: '🪝' },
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
    decoys: { egg: 'A 1/2 oz sinker pulls a little float under. Bluegill bite light.', circle: 'A 2/0 hook is too big for a bluegill\'s tiny mouth.' },
    lesson: 'Clip a small bobber 1–2 ft above a 1/32 oz micro jig. Twitch it now and then. Bluegill will nip at it all day.',
  },
  {
    id: 'cat-bottom', title: 'Catfish on the bottom', fish: 'Catfish',
    situation: 'Evening on a lake. Catfish feed on the bottom by smell.',
    answer: ['egg', 'bead', 'swivel', 'leader', 'circle', 'cutBait'],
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
