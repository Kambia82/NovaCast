// Troubleshooting / "When things go wrong" content (blueprint §19).
//
// Single source of truth: the Tacklebox Field Guide (baitcaster card) and the
// Reference "Fix It" tab both render BACKLASH_PREVENTION / BACKLASH_RECOVERY
// from here — do not add another backlash write-up elsewhere.
//
// TACTICAL_ADAPTATIONS was ported from FishINtuition (see FISHINTUITION_PORT.md
// P1) with the explanations rewritten to drop overclaimed biology.

export interface TroubleStep {
  title: string;
  text: string;
}

export interface TroubleTopic {
  key: string;
  icon: string;
  title: string;
  summary: string;
  why?: string;
  steps: TroubleStep[];
  dont?: string[];
}

// ── BACKLASH / BIRD'S NEST ──────────────────────────────────────────────

export const BACKLASH_PREVENTION: TroubleStep[] = [
  {
    title: 'Set Spool Tension First',
    text: 'Tie on your lure and tighten the spool tension knob until the lure barely falls. Slowly loosen until it drops steadily without overrunning the spool. Re-check every time you change to a lure of a noticeably different weight.',
  },
  {
    title: 'Use Brakes Aggressively While Learning',
    text: 'Set magnetic or centrifugal brakes high during practice. Reduce them gradually as your control improves.',
  },
  {
    title: 'Avoid Power Casting',
    text: 'Most beginner backlashes happen because of excessive force. Smooth casts outperform hard casts.',
  },
  {
    title: 'Master Thumb Feathering',
    text: 'Keep your thumb lightly touching the spool during flight. Apply gentle pressure if the spool begins spinning faster than the lure is traveling.',
  },
  {
    title: 'Stop Before Splashdown',
    text: 'Press your thumb firmly onto the spool just before the lure hits the water to prevent overruns.',
  },
  {
    title: 'Watch the Wind',
    text: 'Casting into the wind slows the lure while the spool keeps spinning — the classic backlash setup. Turn brakes up a notch or cast across/with the wind.',
  },
];

export const BACKLASH_RECOVERY: TroubleStep[] = [
  {
    title: 'Stop Pulling Immediately',
    text: 'The moment you see a tangle, stop. Yanking on the line pulls loops tighter and buries them deeper in the spool.',
  },
  {
    title: 'Thumb Down and Crank',
    text: 'Press your thumb firmly on the spool over the tangle and turn the handle two or three full turns. This often pulls the buried loop to the surface where you can see it.',
  },
  {
    title: 'Pull Line Out Gently',
    text: 'Release the spool (thumb bar pressed) and gently pull line off from in front of the reel. When it stops, look for the loop that is crossing over — lift it free with a fingernail and keep pulling.',
  },
  {
    title: 'Work One Loop at a Time',
    text: 'Be patient. Most bird\'s nests come out in a minute or two if you clear them loop by loop instead of all at once.',
  },
  {
    title: 'Know When to Cut',
    text: 'If the line is kinked, flattened, or crimped after clearing it, cut above the damage and retie. Damaged line breaks on the next good fish.',
  },
  {
    title: 'Then Re-Check Your Setup',
    text: 'Before the next cast, re-set spool tension and nudge the brakes up. A backlash is usually a sign one of them needs adjusting.',
  },
];

// ── OTHER TROUBLESHOOTING TOPICS ────────────────────────────────────────

export const TROUBLE_TOPICS: TroubleTopic[] = [
  {
    key: 'snag',
    icon: '🪝',
    title: 'Snagged Lure',
    summary: 'Your lure stopped and won\'t come back. Before you pull harder, figure out what it\'s stuck on.',
    why: 'A snag on the bottom (rock, log) usually feels dead and solid. A snag in cover (weeds, branches) often has a little give or "spring" to it. A fish swims; a snag doesn\'t.',
    steps: [
      { title: 'Stop and Give Slack', text: 'Let the line go slack for a few seconds. A lure with a weighted head or buoyant body will sometimes fall or float back out of the snag on its own.' },
      { title: 'Change Your Angle', text: 'Walk along the bank so you\'re pulling from a different direction — ideally from the opposite side of where the lure went in. Most snags release when pulled backward along the path they came in.' },
      { title: 'Pop the Line', text: 'Point the rod at the lure, pull the line tight with your hand (not the rod), then let it snap back. The jolt can free hooks from wood.' },
      { title: 'Steady Pressure, Not Jerks', text: 'Point the rod straight at the snag and back away slowly with steady pressure. Jerking the rod is how rods break.' },
      { title: 'Know When to Break Off', text: 'If nothing works, wrap the line around something (a gloved hand, a stick, the reel seat — never bare fingers) and walk backward until it breaks. Retie and keep fishing.' },
    ],
    dont: [
      'Don\'t whip the rod tip to "pop" it loose — most rods break this way.',
      'Don\'t wrap line around your bare hand or fingers; braid and heavy line can cut.',
      'Don\'t wade into unknown water to retrieve a lure.',
    ],
  },
  {
    key: 'fouling',
    icon: '🌿',
    title: 'Bottom Fouling (Algae, Moss, Debris)',
    summary: 'Every retrieve comes back with a wad of green or leaves on the hook. Fish won\'t eat a lure dragging salad.',
    steps: [
      { title: 'Recognize It', text: 'If your lure feels heavy or stops wobbling/vibrating mid-retrieve, it\'s probably fouled. Check it every few casts — a fouled lure is a wasted cast.' },
      { title: 'Raise Your Rod Tip / Speed Up', text: 'Keeping the rod higher or reeling slightly faster keeps the lure above the junk on the bottom.' },
      { title: 'Change Depth', text: 'Swap to a shallower-running crankbait or count down for less time before retrieving. Fish the top of the weeds, not through them.' },
      { title: 'Change the Presentation', text: 'Go weedless: Texas-rigged soft plastic, weedless frog, or a lure with a weed guard. Spinnerbaits and treble-hook lures foul easily in moss — a theoretically great lure isn\'t great if it comes back fouled every cast.' },
      { title: 'Rip It Free', text: 'With bladed jigs and lipless cranks, a sharp rod snap when you feel grass tear often clears the lure — and that sudden change sometimes triggers a strike.' },
    ],
  },
  {
    key: 'line',
    icon: '🧵',
    title: 'Line Problems',
    summary: 'Twists, tangles, fraying, and knots that slip. Most lost fish are line problems.',
    steps: [
      { title: 'Line Twist (Spinning Reels)', text: 'Coils and loops jumping off the spool mean twist. Cut off the lure, let 30+ yards trail behind in current or drag it across grass, then reel back under light tension. Prevent it by not reeling while a fish is pulling drag, and by closing the bail by hand.' },
      { title: 'Fraying / Nicks', text: 'Run the last 2–3 feet of line between your fingers after every fish and every snag. If it feels rough or looks white and scuffed, cut above it and retie.' },
      { title: 'Knot Failure', text: 'Knots that break usually weren\'t wet before tightening, or were pulled too fast. Moisten, cinch slowly and evenly, and leave a small tag. Retie after every couple of fish.' },
      { title: 'Wind Knots', text: 'Small overhand knots in the line weaken it dramatically. If you can\'t pick one out easily, cut above it and retie — don\'t fish through it.' },
      { title: 'When to Cut and Retie', text: 'After a snag, after a big fish, after a backlash that kinked the line, or any time you\'re unsure. Retying takes a minute; losing your best fish of the day takes longer to get over.' },
      { title: 'Old Line', text: 'Mono and fluoro get brittle and memory-coiled with sun and age. If it comes off the spool in springy coils, it\'s time to respool.' },
    ],
  },
  {
    key: 'cover',
    icon: '🌳',
    title: 'Stuck in Cover (Weeds, Branches, Docks)',
    summary: 'You cast into the good stuff and now you\'re hung up. Don\'t just switch lures — troubleshoot the setup.',
    steps: [
      { title: 'Free It Without Spooking the Spot', text: 'Give slack, then gently shake the rod tip. A soft-plastic rig often slides off a branch on its own. Save the hard pulls for after you\'ve fished the spot.' },
      { title: 'Cast Past, Then Swim In', text: 'Cast beyond the cover and bring the lure alongside or over it instead of landing it right on top.' },
      { title: 'Go Weedless', text: 'Bury the hook point in the soft plastic (Texas rig) or use a lure with a weed guard. Weedless rigs are made for exactly this water.' },
      { title: 'Peg Your Weight', text: 'A sliding weight separates from the bait in cover and wedges in branches. Pegging it (rubber stopper or toothpick) keeps it together so it pulls through.' },
      { title: 'Step Up Line Strength', text: 'Heavy cover is where braid or heavier fluorocarbon earns its keep — you need to pull the fish (and the lure) out before it wraps you up.' },
      { title: 'Lift and Drop, Don\'t Drag', text: 'In brush, lift the lure over each limb and let it fall on the other side. Dragging through wood is how you get stuck.' },
    ],
  },
];

// ── "FISH AREN'T BITING" — TACTICAL ADAPTATIONS ─────────────────────────

export interface TacticalAdaptation {
  id: string;
  problem: string;
  diagnosis: string;
  adjustment: string;
  swap: string;
  why: string;
  /** Short, spoken-length instruction for the Voice Coach. */
  voiceLine: string;
}

export const TACTICAL_ADAPTATIONS: TacticalAdaptation[] = [
  {
    id: 'no_bites',
    problem: 'Nothing is biting (20–30 minutes, zero bites)',
    diagnosis: 'Either the fish aren\'t where you\'re casting, or your speed doesn\'t match their mood. Both are fixable.',
    adjustment: 'Slow your retrieve way down — let the bait sit still on the bottom for a slow count of eight before moving it again. If that doesn\'t work in 10 more minutes, move to a different kind of spot (deeper, shadier, or near different cover).',
    swap: 'Downsize: Ned rig or a weightless wacky-rigged stick worm.',
    why: 'When fish won\'t chase, a small bait sitting right in front of them is easier to eat than something racing past. And if they\'re not there at all, no lure will fix it — move.',
    voiceLine: 'Nothing yet. Slow your retrieve way down and let the bait sit for a count of eight. If it\'s still quiet in ten minutes, move to a deeper or shadier spot, or downsize to a Ned rig.',
  },
  {
    id: 'short_strikes',
    problem: 'Getting bites or taps but not hooking them',
    diagnosis: 'Fish are interested but not fully committing — often nipping the tail end of the bait.',
    adjustment: 'Pause a beat before setting the hook so the fish can get the bait in its mouth. Make sure the hook is sharp.',
    swap: 'Go one size smaller, or trim a little off the soft plastic so the hook sits closer to the tail. Add a trailer hook on spinnerbaits or bladed jigs.',
    why: 'A shorter, smaller bait puts the hook point where the fish is actually biting.',
    voiceLine: 'Short strikes. Wait half a second before you set the hook, and try a smaller bait or a trailer hook.',
  },
  {
    id: 'water_muddy',
    problem: 'Water turned muddy (rain runoff or wind churn)',
    diagnosis: 'Visibility dropped. Fish now find food mostly by feel and vibration rather than sight.',
    adjustment: 'Move tight to the bank, hard cover, and where clearer water meets the mud. Slow down so fish have time to find the bait.',
    swap: 'Something that thumps and stands out: black/blue or chartreuse chatterbait, spinnerbait with a big Colorado blade, or a rattling crankbait.',
    why: 'Vibration and a strong dark or bright silhouette are easier to find in dirty water than subtle natural colors.',
    voiceLine: 'Water\'s muddy. Fish tight to the bank and cover. Switch to something that thumps, like a black and blue chatterbait or a spinnerbait.',
  },
  {
    id: 'bright_sun',
    problem: 'Sun came out bright and the bite died',
    diagnosis: 'Fish pulled back into shade and thick cover, or moved deeper.',
    adjustment: 'Target the darkest shade you can reach: under docks, overhanging trees, thick weed mats. Cast parallel to the shade line so the bait stays in it the whole retrieve.',
    swap: 'A compact jig or Texas rig you can pitch tight into cover.',
    why: 'Bright sun pushes most fish toward shade and cover. You have to put the bait where they moved to.',
    voiceLine: 'Bright sun. Find the darkest shade, like docks or overhanging trees, and pitch a jig or Texas rig right into it.',
  },
  {
    id: 'wind_up',
    problem: 'Wind picked up hard',
    diagnosis: 'Wind pushes baitfish toward the downwind (windblown) bank, and chop makes fish less spooky.',
    adjustment: 'Fish the bank or point the wind is blowing into. Cast with the wind at your back if you can for distance and control.',
    swap: 'A spinnerbait or lipless crankbait you can cover water with.',
    why: 'Baitfish get pushed onto windblown shorelines, and predators often follow them. Choppy water also hides your line and lure.',
    voiceLine: 'Wind picked up. Fish the bank the wind is blowing into, and cover water with a spinnerbait or lipless crankbait.',
  },
  {
    id: 'snag_city',
    problem: 'Snagging or fouling every cast',
    diagnosis: 'Your lure is running deeper than the cover or weeds — the lure isn\'t wrong, the setup is.',
    adjustment: 'Raise your rod tip, speed up slightly, or count down less before retrieving. Fish over the cover, not through it.',
    swap: 'Go weedless: Texas rig, weedless frog, or a lure with a weed guard.',
    why: 'A lure that comes back fouled isn\'t being seen as food. Fix the depth or go weedless before you give up on the spot.',
    voiceLine: 'You\'re fouling. Raise your rod tip or reel a little faster, or switch to a weedless Texas rig.',
  },
];
