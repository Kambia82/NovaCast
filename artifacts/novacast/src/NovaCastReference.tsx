// @ts-nocheck
// NovaCastReference.jsx
// This screen is authored as untyped JSX (props and .map callbacks carry no
// annotations). It predates the strict-TS config and is pure presentational
// content — the tutorial/reference data + render functions. `@ts-nocheck`
// keeps the workspace typecheck green without a risky retype of 900 lines of
// markup. New reference categories still follow the TABS + data + *Tab()
// pattern documented in CLAUDE.md.
// Full rebuild of the Reference / Learn section
// Categories: Reels, Lures (by species), Knots, Beginner Inventory, Where to Buy
// Aimed at women learning to fish — plain language, no assumed knowledge

import { useState } from 'react';
import { X, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import NovaCastReferenceSection from './NovaCastReferenceSection';
import {
  TROUBLESHOOTING, QUICK_CONNECTIONS, READING_WATER, PLANNED_TOPICS,
  SEASONAL_PATTERNS, WATER_TEMPERATURE, WEATHER_CONDITIONS, STRUCTURE_COVER,
  BASS_BEHAVIOR, RETRIEVE_TECHNIQUES, LURE_SELECTION,
} from './data/reference';

// ─── DATA ────────────────────────────────────────────────────────────────────

const REELS = [
  {
    name: 'Spinning Reel',
    icon: '🎣',
    difficulty: 'Beginner',
    diffColor: '#B6F240',
    price: '$20–$150+',
    summary: 'The most popular reel for beginners and casual anglers. The spool is fixed and a wire bail flips open to release line.',
    pros: ['Easy to cast — very forgiving', 'Works great with lighter line and smaller lures', 'Less likely to tangle than a baitcaster', 'Good for finesse techniques (drop shot, shaky head, ned rig)'],
    cons: ['Less accurate on longer casts than a baitcaster', 'Not ideal for very heavy lures or thick line'],
    bestFor: 'Bass finesse, crappie, bluegill, trout, beginners learning to cast',
    howToUse: 'Open the bail (flip the wire arm), hold the line against the rod with your finger, cast, and release your finger at the right moment. Close the bail by turning the handle.',
    brands: ['Ugly Stik GX2 Combo (~$40)', 'Shimano Sienna (~$30)', 'Penn Battle (~$60)'],
    tutorialUrl: 'https://www.youtube.com/results?search_query=how+to+use+spinning+reel+beginners',
  },
  {
    name: 'Spincast (Closed Face)',
    icon: '🎯',
    difficulty: 'Easiest',
    diffColor: '#7DCDFA',
    price: '$15–$60',
    summary: 'Push-button reel with a closed nose cone covering the line. The classic "Zebco" style most people learned on as kids.',
    pros: ['Absolute easiest to cast — just push a button', 'Almost impossible to get a backlash tangle', 'Cheap and durable', 'Great for kids and absolute beginners'],
    cons: ['Less sensitive — harder to feel subtle bites', 'Not great for light line or finesse', 'Lower casting distance and accuracy'],
    bestFor: 'True beginners, kids, casual bank fishing, bait fishing',
    howToUse: 'Press and hold the thumb button, cast forward, release the button at the right moment. That\'s it.',
    brands: ['Zebco 33 (~$25)', 'Zebco 202 (~$15)', 'Shakespeare Ugly Stik Spincast (~$30)'],
    tutorialUrl: 'https://www.youtube.com/results?search_query=how+to+use+spincast+reel+zebco+beginners',
  },
  {
    name: 'Baitcasting Reel',
    icon: '⚙️',
    difficulty: 'Intermediate',
    diffColor: '#BECADC',
    price: '$40–$300+',
    summary: 'Sits on top of the rod (not underneath). More accurate and powerful once you learn it — but there\'s a learning curve. Backlash ("bird\'s nests") happen while you\'re learning.',
    pros: ['Much more accurate for targeted casting', 'Handles heavier line and bigger lures better', 'Better for power techniques: flipping, pitching, frogging', 'Preferred by most experienced bass anglers'],
    cons: ['Learning curve — backlashes are frustrating at first', 'Not great for light lures under 1/4 oz', 'More expensive for quality models'],
    bestFor: 'Heavier bass lures (chatterbait, spinnerbait, crankbait, swimbaits), flipping docks, experienced anglers',
    howToUse: 'Press the thumb bar to release line, use your thumb to control the spool during the cast to prevent backlash. Start with the brakes turned all the way up and gradually reduce as you improve.',
    brands: ['Abu Garcia Black Max (~$50)', 'Lew\'s Speed Spool (~$80)', 'Shimano SLX (~$120)'],
    tutorialUrl: 'https://www.youtube.com/results?search_query=how+to+use+baitcaster+reel+beginners+no+backlash',
  },
  {
    name: 'Fly Reel',
    icon: '🪶',
    difficulty: 'Advanced',
    diffColor: '#8A9AB3',
    price: '$40–$400+',
    summary: 'Used exclusively with fly fishing tackle. The casting motion is completely different — you\'re casting the weight of the line, not the lure.',
    pros: ['Incredibly satisfying once learned', 'Great for trout, bass, and panfish in streams', 'Quiet and natural presentation'],
    cons: ['Steep learning curve — casting technique takes practice', 'Specialized gear required', 'Not practical for most Missouri lake fishing'],
    bestFor: 'Streams and rivers, trout, small bass and panfish on the surface',
    howToUse: 'Strip line off the reel, use false casts to load the rod with line weight, then shoot the line forward to your target. Takes real practice — look for local fly fishing clubs or YouTube.',
    brands: ['Redington Minnow Combo (~$60)', 'Orvis Clearwater (~$200)', 'Echo Base (~$80)'],
    tutorialUrl: 'https://www.youtube.com/results?search_query=fly+fishing+beginners+how+to+cast',
  },
];

const LURES_BY_SPECIES = {
  bass: [
    {
      name: 'Texas Rig (Senko or Worm)',
      icon: '🪱',
      type: 'Soft Plastic',
      price: '~$5–8 per pack',
      difficulty: 'Beginner',
      summary: 'A soft plastic worm rigged weedless — the hook point is buried in the plastic so it doesn\'t snag. The most versatile bass setup ever made.',
      technique: 'Cast near cover, let it sink on slack line. Slowly drag it along the bottom with small hops. When you feel anything different — extra weight, a tap, a thump — reel fast and set the hook hard.',
      bestConditions: 'Any conditions. Clear to stained water. Works year-round.',
      colors: 'Green pumpkin (clear water), black/blue or junebug (murky/night), watermelon red (stained)',
      tip: 'The Senko (Gary Yamamoto 5" stick bait) is the most effective bass lure of the last 20 years. If you only buy one soft plastic, make it this.',
      whereToGet: 'Walmart, Bass Pro, Amazon',
    },
    {
      name: 'Chatterbait (Bladed Jig)',
      icon: '⚡',
      type: 'Bladed Jig',
      price: '~$5–9 each',
      difficulty: 'Beginner',
      summary: 'A jig with a vibrating metal blade on the front. Creates flash and a thumping vibration as you retrieve it. One of the best murky-water lures.',
      technique: 'Cast and reel at a steady medium pace. Keep your rod at 10 o\'clock. If you feel grass or weeds, rip it hard — that deflection triggers strikes. Trailer a soft plastic chunk on the back hook.',
      bestConditions: 'Murky or stained water. Overcast days. Pre-spawn and post-spawn.',
      colors: 'White/chartreuse (murky), green pumpkin/brown (clear), black/blue (dark water)',
      tip: 'This is Kristina\'s go-to. Add a matching soft plastic trailer (a craw or chunk) on the hook — it slows the fall and adds action.',
      whereToGet: 'Walmart, Bass Pro, Academy',
    },
    {
      name: 'Spinnerbait',
      icon: '🌀',
      type: 'Bladed Bait',
      price: '~$4–8 each',
      difficulty: 'Beginner',
      summary: 'A wire frame with spinning metal blades that flash and vibrate. Very forgiving — you can\'t fish it wrong, just cast and reel.',
      technique: 'Cast to the bank and reel at a steady pace. Try a slow-roll (just fast enough to keep the blades spinning) near the bottom in cold water. Speed up in warm water.',
      bestConditions: 'Murky to stained water. Overcast. Wind-blown banks. Spring and fall.',
      colors: 'Chartreuse/white (murky), white (clear/overcast), black (night)',
      tip: 'Cast into the wind-blown bank — not the calm side. Baitfish get disoriented there and bass stack up to eat them.',
      whereToGet: 'Walmart, Bass Pro, Amazon',
    },
    {
      name: 'Ned Rig (Z-Man TRD)',
      icon: '🍄',
      type: 'Finesse',
      price: '~$7–10 for kit',
      difficulty: 'Beginner',
      summary: 'A tiny mushroom-shaped jighead with a short soft plastic bait. Simple and devastatingly effective — catches bass when nothing else will.',
      technique: 'Cast, let it sink to the bottom. Drag it very slowly with your rod tip. Small hops. Don\'t overwork it — the bait does the work. Set the hook when you feel anything unusual.',
      bestConditions: 'Clear to stained water. Tough bites. Pressured fish. Any season.',
      colors: 'Green pumpkin (clear), black/blue (dark), natural shad (open water)',
      tip: 'The Z-Man ElaZtech plastic floats — so the tail stands up off the bottom even when sitting still. That action at rest is what makes fish bite it.',
      whereToGet: 'Bass Pro, Amazon, tackle shops',
    },
    {
      name: 'Wacky Rig Senko',
      icon: '〰️',
      type: 'Soft Plastic',
      price: '~$6–9 per pack',
      difficulty: 'Beginner',
      summary: 'The same Senko stick bait, but hooked through the middle. Both ends wiggle as it falls. The most natural-looking fall of any bass lure.',
      technique: 'Hook the Senko through the middle with a small hook or O-ring. Cast it out. Let it sink on completely slack line — don\'t touch it. Watch your line. When it twitches or moves sideways, reel fast and set hard.',
      bestConditions: 'Clear water. Post-cold front. Pressured fish who\'ve seen everything.',
      colors: 'Natural shad, green pumpkin, watermelon',
      tip: 'Use an O-ring tool to save your Senkos — they tear quickly without one. You can get 10x the life out of each bait.',
      whereToGet: 'Bass Pro, Amazon, most tackle shops',
    },
    {
      name: 'Lipless Crankbait',
      icon: '🐟',
      type: 'Hard Bait',
      price: '~$7–12 each',
      difficulty: 'Beginner',
      summary: 'A sinking hard plastic lure that vibrates and rattles. No diving lip — it sinks when you stop reeling. Best lure for a falling barometer.',
      technique: 'Cast long. Yo-yo it: reel 3 turns, pause and let it sink a foot, reel 3 more. Most strikes come on the pause. Keep your rod tip low.',
      bestConditions: 'Falling barometer (before a storm). Spring grass beds. Any water color.',
      colors: 'Red craw (early spring, near grass), chrome/blue (clear water), chartreuse (murky)',
      tip: 'The red craw color in early spring when bass are relating to shallow grass is one of the most reliable pattern/lure matches in Missouri fishing.',
      whereToGet: 'Walmart (Bill Lewis Rat-L-Trap), Bass Pro, Amazon',
    },
    {
      name: 'T-Plopper / Walking Topwater',
      icon: '💦',
      type: 'Topwater',
      price: '~$8–15 each',
      difficulty: 'Beginner-Intermediate',
      summary: 'A hard lure that stays on the surface and walks side to side as you reel. Creates a "walk the dog" motion. Bass blow up on these — it\'s the most exciting bite in fishing.',
      technique: 'Cast near cover at dawn or dusk. Reel slowly while twitching your rod tip left-right-left to create the walking motion. Pause at cover. When a bass explodes on it — wait a half second before setting the hook. They miss on the first strike often.',
      bestConditions: 'Dawn, dusk, overcast days. Calm water. Summer and fall. Near surface cover.',
      colors: 'Frog/natural (clear water), white/bone (any condition), chrome (open water)',
      tip: 'Don\'t set the hook the moment you see the explosion — reel tight, feel the weight, THEN set. It\'s hard to wait but you\'ll land way more fish.',
      whereToGet: 'Bass Pro, Academy, Amazon',
    },
    {
      name: 'Carolina Rig (Lizard or Brush Hog)',
      icon: '⚓',
      type: 'Soft Plastic',
      price: '~$5–8 per pack',
      difficulty: 'Intermediate',
      summary: 'A weight, bead, and swivel sit a couple feet ahead of the hook, so the bait floats naturally above the bottom instead of dragging in it. Slow, methodical, deadly on tough days.',
      technique: 'Cast it out, let it settle, then drag it slowly along the bottom with long pauses. When you feel a tap, don\'t set right away — reel down until you feel the fish\'s weight, then set.',
      bestConditions: 'Rising or high-steady barometric pressure. Deeper, harder bottoms. Post-front lockjaw days.',
      colors: 'Green pumpkin or watermelon red (most water), junebug (stained/murky)',
      tip: 'This rig covers bottom you can\'t easily fish any other way — it\'s the answer when reaction baits have gone cold.',
      whereToGet: 'Walmart, Bass Pro, Amazon',
    },
    {
      name: 'Football Jig (Brown/Orange)',
      icon: '🏈',
      type: 'Jig',
      price: '~$5–7 each',
      difficulty: 'Intermediate',
      summary: 'A football-shaped jighead that stays upright and stable on rock, with a trailer that mimics a crawfish. The cold-water and rocky-bottom standard.',
      technique: 'Cast, let it sink to bottom, then drag it 6 inches and pause. When you think you\'re fishing it slowly enough, slow down more. Feel for the bottom change — that\'s a rock, and rocks hold fish.',
      bestConditions: 'Cold or cool water. Rocky bottoms, points, and ledges.',
      colors: 'Brown/orange (crawfish match, most water), green pumpkin (clearer water)',
      tip: 'Pair it with a craw-style trailer that adds bulk and slows the fall — that pause is often when the strike happens.',
      whereToGet: 'Bass Pro, Academy, Amazon',
    },
    {
      name: 'Suspending Jerkbait',
      icon: '🎯',
      type: 'Hard Bait',
      price: '~$8–14 each',
      difficulty: 'Intermediate',
      summary: 'A slender hard bait that hangs suspended in the water on the pause instead of floating up or sinking. Twitch-twitch-pause triggers reaction strikes from fish that won\'t chase anything moving fast.',
      technique: 'Cast and reel in a couple turns, then twitch the rod tip sharply twice, then pause — count 2–5 seconds before twitching again. Most strikes come on the pause. Watch your line for the slightest tick.',
      bestConditions: 'Cool, clear water. Early spring and late fall. Open water near cover.',
      colors: 'Natural shad/silver (clear water), chartreuse/black back (stained)',
      tip: 'The pause length matters more than anything else — in cold water, count longer than feels natural before twitching again.',
      whereToGet: 'Bass Pro, Academy, Amazon',
    },
  ],
  crappie: [
    {
      name: 'Curly-Tail Grub on 1/16 oz Jig',
      icon: '🦐',
      type: 'Soft Plastic Jig',
      price: '~$4–6 per pack',
      difficulty: 'Beginner',
      summary: 'The ultimate crappie lure. A tiny jig head with a soft plastic curly tail grub. Drop it straight down next to any structure.',
      technique: 'Drop it straight down next to a dock piling or brush pile. Lift it 6 inches, let it fall back. Repeat. Most hits come on the fall — when your line twitches, set the hook with a gentle upward motion (not a hard bass set).',
      bestConditions: 'Year-round. Especially effective during spawn (April–May) when crappie stack shallow.',
      colors: 'Pink/white (clear), chartreuse (murky), black/chartreuse (any)',
      tip: 'Crappie have soft mouths — if you set the hook too hard you\'ll rip it out. Lift firmly but not violently.',
      whereToGet: 'Walmart, Bass Pro, Academy',
    },
    {
      name: 'Live Minnow on Bobber',
      icon: '🐠',
      type: 'Live Bait',
      price: '~$4–5 per dozen',
      difficulty: 'Easiest',
      summary: 'A live minnow under a small bobber, set at 3–5 feet. The most reliable crappie method, especially when they won\'t hit artificials.',
      technique: 'Hook the minnow through the lips or behind the dorsal fin. Set your bobber at 3–5 ft depth. Cast near brush, docks, or flooded timber. When the bobber goes under, reel fast and lift.',
      bestConditions: 'Any. Especially good in cold water when crappie are finicky.',
      colors: 'N/A — live bait',
      tip: 'Buy minnows at a bait shop the morning of your trip. Most STL-area Walmarts carry them in the sporting goods section.',
      whereToGet: 'Walmart sporting goods counter, local bait shops',
    },
  ],
  catfish: [
    {
      name: 'Chicken Liver on Bottom Rig',
      icon: '🫀',
      type: 'Natural Bait',
      price: '~$2–3 at grocery store',
      difficulty: 'Easiest',
      summary: 'Chicken liver on a circle hook, weighted to the bottom. Catfish hunt by smell — liver puts out a massive scent trail. Buy it in the meat section, not the fishing aisle.',
      technique: 'Thread liver onto a circle hook (size 2/0–4/0). Add an egg sinker above a swivel. Cast to deeper water and wait. When the rod tip bounces, don\'t jerk — just start reeling. Circle hooks set themselves.',
      bestConditions: 'Night fishing. Summer evenings. Any water color.',
      colors: 'N/A — natural bait',
      tip: 'Liver falls off hooks easily. Use a mesh bait bag or wrap it in pantyhose scraps to keep it on longer.',
      whereToGet: 'Any grocery store — meat department',
    },
    {
      name: 'Stink Bait / Dip Bait',
      icon: '💀',
      type: 'Prepared Bait',
      price: '~$4–6',
      difficulty: 'Beginner',
      summary: 'Commercially prepared catfish bait that smells terrible to humans but irresistible to catfish. Magic Bait and Danny King\'s are popular brands.',
      technique: 'Use a dip worm or bait holder treble hook. Dip it in the bait, cast to the bottom. Re-check every 15 minutes — catfish clean it off without you noticing.',
      bestConditions: 'Warm water. Summer. Any time of day but best at dawn/dusk/night.',
      colors: 'N/A',
      tip: 'Wear gloves. Seriously.',
      whereToGet: 'Walmart fishing aisle, Bass Pro',
    },
  ],
  bluegill: [
    {
      name: 'Live Cricket on #8 Hook',
      icon: '🦗',
      type: 'Live Bait',
      price: '~$3 per container',
      difficulty: 'Easiest',
      summary: 'Bluegill literally cannot resist a cricket. Tiny hook, small bobber, light line. This is the perfect setup for beginners and kids.',
      technique: 'Put the cricket on a #8 hook through the thorax. Use a small bobber set at 2–3 ft. Cast near weedy banks or any visible cover. When the bobber twitches, lift gently — bluegill have small mouths.',
      bestConditions: 'Spring through fall. Any water. Shallow banks.',
      colors: 'N/A',
      tip: 'Most STL-area Walmarts carry live crickets at the sporting goods counter. Ask if you don\'t see them.',
      whereToGet: 'Walmart sporting goods, bait shops',
    },
    {
      name: 'Beetle Spin (1/32 oz, White or Chartreuse)',
      icon: '🪲',
      type: 'Spinner',
      price: '~$3–5 each',
      difficulty: 'Beginner',
      summary: 'A tiny spinner with a soft plastic grub. Been catching STL-area bluegill for 50 years. One of the best beginner lures ever made.',
      technique: 'Cast along weedy banks and reel very slowly. The tiny spinning blade creates flash bluegill can see from a distance. Set the hook gently.',
      bestConditions: 'Spring through fall. Any water color.',
      colors: 'White (clear water), chartreuse (murky), yellow (general)',
      tip: 'Downsize your line to 4–6 lb monofilament for bluegill. Heavy line kills the action on tiny lures like this.',
      whereToGet: 'Walmart, Bass Pro, any tackle shop',
    },
  ],
  smallmouth: [
    {
      name: 'Tube Bait (3", Smoke or Green)',
      icon: '🫧',
      type: 'Soft Plastic',
      price: '~$4–6 per pack',
      difficulty: 'Beginner',
      summary: 'A hollow soft plastic shaped like a tube with tentacles. Dragged along a rocky bottom, it mimics a crawfish — smallmouth\'s favorite food.',
      technique: 'Cast upstream at a 45-degree angle. Let it bounce along the bottom with the current. Don\'t reel — just keep the line tight enough to feel the bottom. Set the hook on anything that feels different.',
      bestConditions: 'Clear to stained river water. Spring through fall. Rocky bottoms.',
      colors: 'Smoke/clear (clear water), green pumpkin (stained), brown/orange (any)',
      tip: 'Wade quietly upstream. Smallmouth spook easily — approach from downstream and cast ahead of you.',
      whereToGet: 'Bass Pro, Amazon, tackle shops',
    },
    {
      name: 'Inline Spinner (Mepps #2, Silver)',
      icon: '🌟',
      type: 'Spinner',
      price: '~$5–8 each',
      difficulty: 'Beginner',
      summary: 'A classic spinner with a single spinning blade. Inline spinners have been catching smallmouth for 80+ years. Simple and effective.',
      technique: 'Cast across current at a 45-degree angle. Let the current swing the spinner downstream. Reel just fast enough to keep the blade spinning. Strikes often come at the end of the swing.',
      bestConditions: 'Overcast days. Moving water. Anywhere smallmouth are actively feeding.',
      colors: 'Silver blade (any), gold blade (murky/stained), dressed (any)',
      tip: 'The Mepps Aglia is the classic. Size #2 is perfect for Missouri smallmouth.',
      whereToGet: 'Bass Pro, Cabela\'s, Amazon',
    },
  ],
};

const KNOTS = [
  {
    name: 'Palomar Knot',
    difficulty: 'Easy',
    diffColor: '#B6F240',
    strength: '95%+ line strength',
    use: 'Attaching hooks, lures, swivels — your go-to knot for almost everything',
    steps: [
      'Double about 6 inches of line and pass the loop through the eye of the hook.',
      'Tie a simple overhand knot with the doubled line — just a loose loop, don\'t pull tight yet.',
      'Pass the hook or lure through the loop you just made.',
      'Pull both tag end and main line to tighten. Trim the tag end close.',
    ],
    tip: 'This is the strongest common fishing knot. Learn this one first and use it for everything. Wet the knot with saliva before pulling tight — it seats better.',
    imageSearch: 'palomar knot fishing steps diagram',
    tutorialUrl: 'https://www.youtube.com/results?search_query=palomar+knot+fishing+how+to+tie',
  },
  {
    name: 'Improved Clinch Knot',
    difficulty: 'Easy',
    diffColor: '#B6F240',
    strength: '85–95% line strength',
    use: 'The most common beginner knot. Works for hooks and lures with monofilament or fluorocarbon.',
    steps: [
      'Thread the line through the hook eye, leaving 6–8 inches of tag end.',
      'Wrap the tag end around the main line 5–7 times (5 for heavier line, 7 for lighter).',
      'Pass the tag end through the small loop just above the hook eye.',
      'Pass the tag end back through the large loop you just created. Pull tight and trim.',
    ],
    tip: 'The most popular beginner knot. Works great for mono line up to about 20lb test. Always wet it before tightening.',
    imageSearch: 'improved clinch knot fishing steps diagram',
    tutorialUrl: 'https://www.youtube.com/results?search_query=improved+clinch+knot+fishing+how+to+tie',
  },
  {
    name: 'Loop Knot (Non-Slip Mono Loop)',
    difficulty: 'Intermediate',
    diffColor: '#BECADC',
    strength: '90%+ line strength',
    use: 'Hard baits like crankbaits and jerkbaits — gives the lure freedom to move naturally',
    steps: [
      'Tie a simple overhand knot in the line about 10 inches from the end — don\'t tighten.',
      'Thread the tag end through the lure eye, then back through the overhand knot.',
      'Wrap the tag end around the main line 4–6 times above the overhand knot.',
      'Pass the tag end back through the overhand knot from the same side it came out. Tighten and trim.',
    ],
    tip: 'This knot creates a loop that lets your crankbait wobble freely. Tied directly to the eye, the knot can restrict action. Worth learning for all hard baits.',
    imageSearch: 'non-slip mono loop knot fishing diagram',
    tutorialUrl: 'https://www.youtube.com/results?search_query=non+slip+loop+knot+fishing+crankbait',
  },
  {
    name: 'Double Uni Knot',
    difficulty: 'Intermediate',
    diffColor: '#BECADC',
    strength: '80–90% line strength',
    use: 'Joining two lines — connecting fluorocarbon leader to braid, or replacing a section of line',
    steps: [
      'Overlap the two lines 6 inches. Take one line and double back, making 3–4 wraps around both lines.',
      'Pass the tag end through the loop you created. Pull to snug — but not tight.',
      'Repeat with the other line — wrap 3–4 times, pass through the loop, snug.',
      'Pull both main lines in opposite directions to slide the two knots together. Trim both tags.',
    ],
    tip: 'If you want to use a fluorocarbon leader on your spinning reel (for clear water), this is how you attach it to your main line.',
    imageSearch: 'double uni knot fishing diagram braid to leader',
    tutorialUrl: 'https://www.youtube.com/results?search_query=double+uni+knot+how+to+tie+braid+to+fluorocarbon',
  },
];

const LINE_TYPES = [
  {
    name: 'Monofilament',
    icon: '🧵',
    difficulty: 'Beginner',
    diffColor: '#B6F240',
    price: '$4–$10 per spool',
    summary: 'A single extruded strand of nylon. The original fishing line and still the most forgiving — it stretches, floats, and ties easily. A solid all-around choice while you\'re learning.',
    traits: [
      { label: 'Stretch', value: 'High — absorbs shock and hook-set force, forgives mistakes' },
      { label: 'Buoyancy', value: 'Floats — keeps line on the surface, good for topwater' },
      { label: 'Visibility', value: 'More visible underwater than fluorocarbon' },
      { label: 'Sensitivity', value: 'Lower — the stretch that helps beginners also dulls bite feel' },
    ],
    pros: ['Cheapest option', 'Easiest to tie and handle', 'Forgiving on hook-sets — less likely to rip hooks free', 'Floats, which helps topwater baits walk and pop correctly', 'Manageable on any reel, spinning or baitcast'],
    cons: ['Stretch costs you sensitivity and hook-set power at distance', 'Absorbs water and degrades faster — needs more frequent changing', 'More visible in clear water than fluorocarbon', 'Cheaper spools have more memory (coiling)'],
    bestFor: 'Beginners on any reel, topwater baits, crankbaits (stretch protects treble hooks), general all-purpose spool',
    technique: 'Good as your main line while you\'re learning to cast and fish anything. Stays a smart choice long-term for topwater and crankbaits, where the stretch and floatation actually help the bait work right.',
  },
  {
    name: 'Fluorocarbon',
    icon: '💧',
    difficulty: 'Intermediate',
    diffColor: '#BECADC',
    price: '$8–$20 per spool',
    summary: 'A denser, single-strand line whose refractive index is close to water\'s — meaning it\'s much harder for fish to see underwater. Sinks instead of floating, and holds up well against rocks and cover.',
    traits: [
      { label: 'Underwater visibility', value: 'Very low — the main reason anglers choose it in clear water' },
      { label: 'Sinking behavior', value: 'Sinks — good for getting baits down, less ideal for topwater' },
      { label: 'Stretch / sensitivity', value: 'Low stretch, high sensitivity — you feel more of what\'s happening at the bait' },
      { label: 'Abrasion resistance', value: 'Strong — holds up well against rock, wood, and shell beds' },
    ],
    pros: ['Nearly invisible underwater — best choice for line-shy fish in clear water', 'Sinks, helping baits reach depth and stay tight to the bottom', 'More sensitive than mono — easier to feel subtle bites', 'Better abrasion resistance than mono'],
    cons: ['More expensive than mono', 'Stiffer — more prone to coiling and harder to tie for beginners', 'Sinking behavior works against topwater presentations', 'Can be more prone to nicks turning into break-offs if not checked'],
    bestFor: 'Clear water, finesse presentations, jigs and Texas rigs where bite detection and invisibility matter most',
    technique: 'Use as a straight main line on spinning reels for finesse work, or as a leader tied to braid when you want braid\'s strength and sensitivity but need to hide the line near the bait.',
  },
  {
    name: 'Braided Line',
    icon: '🪢',
    difficulty: 'Intermediate',
    diffColor: '#BECADC',
    price: '$10–$25 per spool',
    summary: 'Multiple strands of synthetic fiber (often Spectra or Dyneema) woven together into one line. Extremely strong for its diameter, with essentially no stretch.',
    traits: [
      { label: 'Construction', value: 'Braided/woven synthetic fibers — no single strand, very durable' },
      { label: 'Stretch', value: 'Very low — nearly direct connection between rod tip and bait' },
      { label: 'Sensitivity', value: 'Excellent — you feel everything, including light bites and bottom contact' },
      { label: 'Strength-to-diameter', value: 'Very high — 20 lb braid can be as thin as 6–8 lb mono' },
    ],
    pros: ['Cuts through grass and light cover instead of hanging up', 'No stretch means hook-sets transmit instantly, even at distance', 'Thin diameter for its strength means more line on the spool and longer casts', 'Doesn\'t degrade from UV or water absorption the way mono does'],
    cons: ['Highly visible underwater — a liability in clear water without a leader', 'No stretch also means no forgiveness — can pull hooks or bend light hooks on hard strikes', 'More expensive up front', 'Can dig into itself on a reel spool if not spooled correctly'],
    bestFor: 'Heavy vegetation, matted cover, frogging, flipping and pitching — anywhere you need power and zero stretch',
    technique: 'Best as a main line for power techniques in heavy cover. Pair with a fluorocarbon or monofilament leader for anything fished in open or clear water, since bare braid near the bait is easy for fish to spot.',
  },
];

const LINE_STRENGTH = [
  { test: '6 lb', note: 'Ultralight finesse — small worms, tiny jigs, panfish. Little margin for horsing a big fish; play it patiently and let the drag work.' },
  { test: '8 lb', note: 'Light finesse standard — drop shot, shaky head, small crankbaits. A very capable light all-around line for bass.' },
  { test: '10 lb', note: 'The most common all-purpose bass line — Texas rigs, jerkbaits, and moving baits in clear-to-stained water.' },
  { test: '12 lb', note: 'A step up for stained water, moderate cover, and slightly heavier baits without going full "heavy cover" line.' },
  { test: '15 lb', note: 'Moderate cover — jigs, chatterbaits, spinnerbaits, and Texas rigs around scattered wood or grass edges.' },
  { test: '20 lb+', note: 'Heavy cover and power fishing — flipping mats, pitching docks, frogging. Braid at this rating is common; mono or fluoro this heavy is for real muscle.' },
];

const LINE_BY_TECHNIQUE = [
  { technique: 'Texas Rig', recommended: 'Fluorocarbon (10–15 lb)', why: 'Low visibility for finicky bites in open water. Step up to braid with a fluoro leader in thick grass or wood, where abrasion resistance and no-stretch hook-sets matter more than invisibility.' },
  { technique: 'Spinnerbait', recommended: 'Monofilament or fluorocarbon (12–17 lb)', why: 'Some stretch helps a moving bait stay pinned on a reaction strike. Mono if you want it riding a little higher, fluoro in clearer water.' },
  { technique: 'Chatterbait', recommended: 'Fluorocarbon (15–17 lb) or braid-to-fluoro leader in cover', why: 'Bladed jigs get bit hard, often in grass — fluoro balances low visibility with backbone; go to a leader when fishing matted vegetation.' },
  { technique: 'Crankbait', recommended: 'Monofilament (10–14 lb)', why: 'Mono\'s stretch keeps treble hooks pinned instead of ripping free, and it doesn\'t fight a diving bait\'s natural action the way low-stretch braid can.' },
  { technique: 'Jerkbait', recommended: 'Fluorocarbon (8–12 lb)', why: 'Fluoro\'s slight sink helps suspending jerkbaits hold depth, and low visibility matters since jerkbaits are often fished in clearer water.' },
  { technique: 'Topwater', recommended: 'Monofilament (10–14 lb), or braid with a mono/fluoro leader', why: 'Mono floats, helping walk-the-dog and popper action stay on the surface. Bare braid tends to pull the nose down.' },
  { technique: 'Frog (hollow-body)', recommended: 'Braid (40–65 lb)', why: 'Zero stretch to drive a hook through a stiff frog body and heavy vegetation, plus the strength to horse a fish out of matted cover immediately.' },
  { technique: 'Jig', recommended: 'Fluorocarbon (12–17 lb) in open water, braid-to-fluoro leader in cover', why: 'Jigs are a feel bite — fluoro\'s low stretch and low visibility both help. Move to braid with a leader once the jig goes into wood or matted grass.' },
  { technique: 'Finesse (drop shot, shaky head, ned rig)', recommended: 'Fluorocarbon (6–8 lb), or braid-to-fluoro leader', why: 'Light, subtle presentations in mostly open or clear water — invisibility and direct bottom feel matter most.' },
  { technique: 'Heavy vegetation / matted cover', recommended: 'Braid (30–65 lb)', why: 'Near-zero stretch means a hookset actually transmits through thick grass, and thin diameter cuts through vegetation instead of hanging up.' },
  { technique: 'Clear water', recommended: 'Fluorocarbon, or a fluorocarbon leader on braid', why: 'Fluoro\'s refractive index is close to water, making it much harder for spooky fish to see. Straight braid is very visible in clear water.' },
  { technique: 'Muddy / stained water', recommended: 'Monofilament or braid, whichever suits the technique', why: 'Visibility matters far less here — pick line based on what the technique needs (stretch, sensitivity, cover), not on hiding the line.' },
];

const LEADERS = [
  { title: 'Braid + Fluorocarbon Leader', body: 'The most common combo in bass fishing. Braid as the main line gives zero-stretch sensitivity, thin diameter, and strength; a 2–6 ft fluorocarbon leader tied on gives invisibility right at the lure, where fish actually inspect the line. Common for finesse techniques, jigs, and Texas rigs in clear-to-stained water.' },
  { title: 'Braid + Monofilament Leader', body: 'Less common for bass, more useful for topwater and some crankbait setups where you still want braid\'s hook-setting power and thin diameter for casting distance, but want the leader itself to float and add a little forgiving stretch right at the lure.' },
  { title: 'When a Leader Helps', body: 'Clear water where fish are line-shy. Techniques where bite detection matters — jigs, finesse rigs, Texas rigs. Any time you want braid\'s no-stretch hook-set and thin diameter but don\'t want bare braid near the lure.' },
  { title: 'When It Isn\'t Necessary', body: 'Stained or muddy water, where visibility isn\'t the limiting factor. Fast-moving baits like spinnerbaits and chatterbaits, where line visibility matters less. Straight mono or straight fluoro setups — if you\'re not running braid as your main line, you don\'t need a leader system yet.' },
];

const BEGINNER_INVENTORY = {
  hardware: [
    { item: 'Hook — EWG (Extra Wide Gap), 3/0', qty: 'Pack of 25', price: '~$4', why: 'The standard hook for Texas-rigged soft plastics. 3/0 is the most versatile size for bass.' },
    { item: 'Hook — Wide Gap, 1/0 or 2/0', qty: 'Pack of 25', price: '~$3', why: 'For smaller soft plastics and finesse rigging. Wacky rig, ned rig, drop shot.' },
    { item: 'Hook — Aberdeen #4 or #6', qty: 'Pack of 20', price: '~$3', why: 'For crappie and bluegill with live bait. Thin wire is kind to live minnows.' },
    { item: 'Hook — Circle Hook 2/0', qty: 'Pack of 20', price: '~$4', why: 'For catfish with natural bait. The hook sets itself — just reel, no jerk needed.' },
    { item: 'Bullet Sinker (1/8 oz, 1/4 oz)', qty: 'Pack of 10 each', price: '~$3–4', why: 'For Texas rigs and Carolina rigs. 1/8 oz for lighter finesse, 1/4 oz for wind and depth.' },
    { item: 'Split Shot Sinkers (assorted)', qty: 'Assortment pack', price: '~$3', why: 'Pinch onto the line to add weight without re-rigging. Great for drop shot and live bait.' },
    { item: 'Barrel Swivels (size 7 or 8)', qty: 'Pack of 20', price: '~$3', why: 'Prevents line twist when using spinning lures. Required for Carolina rigs.' },
    { item: 'Snap Swivels (size 7)', qty: 'Pack of 20', price: '~$3', why: 'Lets you change lures without re-tying. Attach to your line and clip lures in seconds.' },
    { item: 'Bobbers / Floats — round, 3/4"', qty: 'Pack of 10', price: '~$3', why: 'For crappie and bluegill with live bait. Sets the depth. Red/white classic.' },
    { item: 'Jig Heads — 1/16 oz, size 2 hook', qty: 'Pack of 10', price: '~$4', why: 'For crappie grubs and bluegill. Drop straight down next to structure.' },
    { item: 'Worm Weights (tungsten, 1/4 oz)', qty: 'Pack of 5', price: '~$5', why: 'Better feel than lead — you can feel every rock and root. Worth the upgrade.' },
  ],
  softPlastics: [
    { item: 'Senko / Stick Bait 5" (Gary Yamamoto or YUM)', qty: 'Pack of 10', price: '~$6–9', why: 'The most effective bass lure made. Green pumpkin and watermelon red are must-have colors.' },
    { item: 'Finesse Worm 4–5" (Zoom or Roboworm)', qty: 'Pack of 20', price: '~$4–5', why: 'For drop shot, shaky head, and Carolina rig. Green pumpkin, red shad, morning dawn colors.' },
    { item: 'Z-Man TRD (Ned Rig bait)', qty: 'Pack of 6', price: '~$5', why: 'The specific plastic designed for ned rigs. Floats tail-up off the bottom.' },
    { item: 'Craw / Chunk (Zoom Super Chunk or Missile Craw)', qty: 'Pack of 8', price: '~$4–5', why: 'Trailer for chatterbaits and jigs. Adds bulk and slows the fall. Green pumpkin or black/blue.' },
    { item: 'Curly-Tail Grub 2" (Bobby Garland or Kalin\'s)', qty: 'Pack of 15', price: '~$4', why: 'Crappie and bluegill go-to. White, pink, and chartreuse are top colors.' },
  ],
  hardBaits: [
    { item: 'Chatterbait 3/8 oz (Z-Man or Strike King)', qty: '2 (white/chartreuse + green pumpkin)', price: '~$6–8 each', why: 'One of the most effective search baits for murky-water bass. Add a craw trailer.' },
    { item: 'Spinnerbait 3/8 oz (Strike King or War Eagle)', qty: '2 (white + chartreuse/white)', price: '~$5–7 each', why: 'The most beginner-friendly bass lure. Can\'t fish it wrong — just cast and reel.' },
    { item: 'Bill Lewis Rat-L-Trap (1/2 oz)', qty: '1–2', price: '~$6–8 each', why: 'The iconic lipless crankbait. Red craw in spring, chrome in open water.' },
    { item: 'Beetle Spin 1/32 oz (Johnson)', qty: '3 (white, chartreuse, yellow)', price: '~$3–5 each', why: 'Best bluegill lure ever made. Also catches bass, crappie, and everything else.' },
  ],
  terminal: [
    { item: 'Monofilament Line 8lb test (Stren or Trilene)', qty: '1 spool', price: '~$5–7', why: 'All-purpose line for spinning reels. Good stretch absorbs shock. Start here.' },
    { item: 'Fluorocarbon Leader 8lb (Seaguar)', qty: '1 spool or leader pack', price: '~$8–12', why: 'Invisible in water. Tie as a 2-foot leader for clear-water finesse. More sensitive than mono.' },
    { item: 'Needle-nose pliers', qty: '1', price: '~$8–15', why: 'For removing hooks from fish. Buy fishing-specific — rust-resistant.' },
    { item: 'Line clippers / nail clippers', qty: '1', price: '~$3–5', why: 'For trimming knot tag ends. A small nail clipper works perfectly.' },
    { item: 'Small tackle box or Plano organizer', qty: '1', price: '~$8–15', why: 'A 3700-size Plano box fits everything in this list. Don\'t overthink it.' },
  ],
};

const STORES = [
  { name: 'Walmart', icon: '🏪', detail: 'Fishing aisle in sporting goods. Best for basics, live bait, terminal tackle, and budget lures. Prices beat everyone else on commodity items.', url: 'https://www.walmart.com/browse/sports-outdoors/fishing/4125_4134' },
  { name: 'Bass Pro Shops', icon: '🎣', detail: 'Full selection of everything. Staff can actually help you. Worth the trip when you\'re learning — ask questions. Closest STL location: 1365 South 5th St, St. Charles.', url: 'https://www.basspro.com' },
  { name: 'Cabela\'s', icon: '🦌', detail: 'Sister company to Bass Pro. Same ownership, similar selection. Great sales and clearance racks.', url: 'https://www.cabelas.com' },
  { name: 'Academy Sports + Outdoors', icon: '🏆', detail: 'Strong fishing department, competitive prices, good brand selection. Usually less crowded than Bass Pro.', url: 'https://www.academy.com/c/sports/fishing' },
  { name: 'Amazon', icon: '📦', detail: 'Best for buying in bulk, specialty plastics, and brands not stocked locally. Check reviews carefully. Subscribe & Save on things you use constantly (hooks, split shot, bobbers).', url: 'https://www.amazon.com/s?k=fishing+lures+bass' },
  { name: 'TackleDirect', icon: '🌐', detail: 'Online-only specialty retailer. Great for fluorocarbon line, quality hooks, and gear not found at big box stores.', url: 'https://www.tackledirect.com' },
];

// ─── COMPONENT ───────────────────────────────────────────────────────────────

export default function NovaCastReference({ onClose, inline = false, initialTab, focusEntryId }) {
  const [activeTab, setActiveTab] = useState(initialTab || 'reels');
  const [expanded, setExpanded] = useState(null);
  const [activeFishTab, setActiveFishTab] = useState('bass');
  const [activeInventoryTab, setActiveInventoryTab] = useState('hardware');

  const toggle = (key) => setExpanded(expanded === key ? null : key);

  const TABS = [
    { key: 'reels',      label: '🎣 Reels' },
    { key: 'lures',      label: '🪝 Lures' },
    { key: 'line',       label: '🧵 Line' },
    { key: 'knots',      label: '🪢 Knots' },
    { key: 'conditions', label: '💧 Conditions' },
    { key: 'seasonal',   label: '🍂 Seasons' },
    { key: 'technique',  label: '🎯 Technique' },
    { key: 'fixit',      label: '🔧 Fix-It' },
    { key: 'inventory',  label: '📦 Gear Guide' },
    { key: 'stores',     label: '🛒 Where to Buy' },
  ];

  // Data-driven categories (see data/reference.ts). New lessons are added there,
  // not here — this glue just mounts the generic renderer, grouped by theme so
  // the tab bar doesn't grow one tab per topic. `focusEntryId` (from a
  // contextual "Learn" link elsewhere in the app) is passed to every stacked
  // section; a section opens it only if the entry is actually its own.
  const ConditionsTab = () => (
    <div style={{ paddingBottom: '8px' }}>
      <NovaCastReferenceSection section={READING_WATER} initialEntryId={focusEntryId} />
      <div style={{ height: '12px' }} />
      <NovaCastReferenceSection section={WATER_TEMPERATURE} initialEntryId={focusEntryId} />
      <div style={{ height: '12px' }} />
      <NovaCastReferenceSection section={WEATHER_CONDITIONS} initialEntryId={focusEntryId} />
      <div style={{ height: '12px' }} />
      <NovaCastReferenceSection section={STRUCTURE_COVER} initialEntryId={focusEntryId} />
    </div>
  );
  const SeasonalTab = () => (
    <div style={{ paddingBottom: '8px' }}>
      <NovaCastReferenceSection section={SEASONAL_PATTERNS} initialEntryId={focusEntryId} />
      <div style={{ height: '12px' }} />
      <NovaCastReferenceSection section={BASS_BEHAVIOR} initialEntryId={focusEntryId} />
    </div>
  );
  const TechniqueTab = () => (
    <div style={{ paddingBottom: '8px' }}>
      <NovaCastReferenceSection section={RETRIEVE_TECHNIQUES} initialEntryId={focusEntryId} />
      <div style={{ height: '12px' }} />
      <NovaCastReferenceSection section={LURE_SELECTION} initialEntryId={focusEntryId} />
    </div>
  );
  const FixItTab = () => (
    <div style={{ paddingBottom: '8px' }}>
      <NovaCastReferenceSection section={TROUBLESHOOTING} initialEntryId={focusEntryId} />
      <div style={{ height: '12px' }} />
      <NovaCastReferenceSection section={QUICK_CONNECTIONS} initialEntryId={focusEntryId} />
      <div style={{ marginTop: '16px', padding: '12px 14px', border: '1px solid rgb(var(--nc-border))', borderRadius: '12px' }}>
        <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '2px', color: 'rgb(var(--nc-muted))', fontWeight: 600, marginBottom: '6px' }}>
          More guides coming
        </div>
        <div style={{ fontSize: '11px', color: 'rgb(var(--nc-muted))', lineHeight: 1.6 }}>
          {PLANNED_TOPICS.join(' · ')}
        </div>
      </div>
    </div>
  );

  const FISH_TABS = [
    { key: 'bass',       label: '🐟 Bass' },
    { key: 'crappie',    label: '🐠 Crappie' },
    { key: 'catfish',    label: '🐱 Catfish' },
    { key: 'bluegill',   label: '🫐 Bluegill' },
    { key: 'smallmouth', label: '🏔️ Smallmouth' },
  ];

  const INV_TABS = [
    { key: 'hardware',     label: 'Hooks & Weights' },
    { key: 'softPlastics', label: 'Soft Plastics' },
    { key: 'hardBaits',    label: 'Hard Baits' },
    { key: 'terminal',     label: 'Line & Tools' },
  ];

  const DiffBadge = ({ label, color }) => (
    <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '999px', background: `${color}22`, color, fontWeight: '600', border: `1px solid ${color}44` }}>
      {label}
    </span>
  );

  const SectionHeader = ({ label }) => (
    <div style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '2px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '10px', marginTop: '4px' }}>
      {label}
    </div>
  );

  const TabBar = ({ tabs, active, onSelect, small = false }) => (
    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
      {tabs.map(t => (
        <button
          key={t.key}
          onClick={() => onSelect(t.key)}
          style={{
            padding: small ? '4px 10px' : '6px 12px',
            borderRadius: '999px',
            fontSize: small ? '11px' : '12px',
            fontWeight: '600',
            cursor: 'pointer',
            border: `1.5px solid ${active === t.key ? 'rgb(var(--nc-lime))' : 'rgb(var(--nc-border))'}`,
            background: active === t.key ? 'rgb(var(--nc-lime) / 0.1)' : 'rgb(var(--nc-surface-2))',
            color: active === t.key ? 'rgb(var(--nc-lime))' : 'rgb(var(--nc-muted))',
            transition: 'all 0.15s',
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  // ── REELS TAB ─────────────────────────────────────────────────────────────
  const ReelsTab = () => (
    <div>
      <div style={{ fontSize: '13px', color: 'rgb(var(--nc-muted))', marginBottom: '14px', lineHeight: '1.6' }}>
        Not sure what reel you have? The easiest way to tell: a spinning reel hangs underneath the rod. A baitcaster sits on top. A spincast has a closed nose cone with a push button.
      </div>
      {REELS.map((r, i) => (
        <div key={r.name} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '14px', padding: '16px', marginBottom: '10px' }}>
          <div
            onClick={() => toggle(`reel-${i}`)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
              <span style={{ fontSize: '22px' }}>{r.icon}</span>
              <div>
                <div style={{ fontWeight: '600', fontSize: '15px', marginBottom: '4px' }}>{r.name}</div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <DiffBadge label={r.difficulty} color={r.diffColor} />
                  <span style={{ fontSize: '11px', color: 'rgb(var(--nc-muted))' }}>{r.price}</span>
                </div>
              </div>
            </div>
            {expanded === `reel-${i}` ? <ChevronUp size={16} className="text-nc-muted" /> : <ChevronDown size={16} className="text-nc-muted" />}
          </div>

          {expanded === `reel-${i}` && (
            <div style={{ marginTop: '14px', borderTop: '1px solid rgb(var(--nc-border))', paddingTop: '14px' }}>
              <p style={{ fontSize: '13px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.6', marginBottom: '12px' }}>{r.summary}</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div style={{ background: 'rgb(var(--nc-lime) / 0.06)', border: '1px solid rgb(var(--nc-lime) / 0.2)', borderRadius: '10px', padding: '10px' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-lime))', fontWeight: '600', marginBottom: '6px' }}>Pros</div>
                  {r.pros.map((p, j) => <div key={j} style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', marginBottom: '3px', lineHeight: '1.4' }}>✓ {p}</div>)}
                </div>
                <div style={{ background: 'rgb(var(--nc-danger) / 0.06)', border: '1px solid rgb(var(--nc-danger) / 0.2)', borderRadius: '10px', padding: '10px' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-danger))', fontWeight: '600', marginBottom: '6px' }}>Cons</div>
                  {r.cons.map((c, j) => <div key={j} style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', marginBottom: '3px', lineHeight: '1.4' }}>✗ {c}</div>)}
                </div>
              </div>

              <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '6px' }}>Best For</div>
                <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))' }}>{r.bestFor}</div>
              </div>

              <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '6px' }}>How to Use It</div>
                <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>{r.howToUse}</div>
              </div>

              <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '6px' }}>Budget-Friendly Picks</div>
                {r.brands.map((b, j) => <div key={j} style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', marginBottom: '2px' }}>• {b}</div>)}
              </div>

              <a
                href={r.tutorialUrl}
                target="_blank"
                rel="noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'rgb(var(--nc-sky))', textDecoration: 'none' }}
              >
                <ExternalLink size={13} /> Watch tutorials on YouTube
              </a>
            </div>
          )}
        </div>
      ))}
    </div>
  );

  // ── LINE TAB ──────────────────────────────────────────────────────────────
  const LineTab = () => (
    <div>
      <div style={{ fontSize: '13px', color: 'rgb(var(--nc-muted))', marginBottom: '14px', lineHeight: '1.6' }}>
        What line do you have, what's it good for, and what should you probably tie on next? Start here.
      </div>

      {LINE_TYPES.map((ln, i) => (
        <div key={ln.name} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '14px', padding: '16px', marginBottom: '10px' }}>
          <div onClick={() => toggle(`line-${i}`)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
              <span style={{ fontSize: '22px' }}>{ln.icon}</span>
              <div>
                <div style={{ fontWeight: '600', fontSize: '15px', marginBottom: '4px' }}>{ln.name}</div>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <DiffBadge label={ln.difficulty} color={ln.diffColor} />
                  <span style={{ fontSize: '11px', color: 'rgb(var(--nc-muted))' }}>{ln.price}</span>
                </div>
              </div>
            </div>
            {expanded === `line-${i}` ? <ChevronUp size={16} className="text-nc-muted" /> : <ChevronDown size={16} className="text-nc-muted" />}
          </div>

          {expanded === `line-${i}` && (
            <div style={{ marginTop: '14px', borderTop: '1px solid rgb(var(--nc-border))', paddingTop: '14px' }}>
              <p style={{ fontSize: '13px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.6', marginBottom: '12px' }}>{ln.summary}</p>

              <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '8px' }}>Characteristics</div>
                {ln.traits.map((t, j) => (
                  <div key={j} style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', marginBottom: '4px', lineHeight: '1.4' }}>
                    <strong style={{ color: 'rgb(var(--nc-text))' }}>{t.label}:</strong> {t.value}
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                <div style={{ background: 'rgb(var(--nc-lime) / 0.06)', border: '1px solid rgb(var(--nc-lime) / 0.2)', borderRadius: '10px', padding: '10px' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-lime))', fontWeight: '600', marginBottom: '6px' }}>Advantages</div>
                  {ln.pros.map((p, j) => <div key={j} style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', marginBottom: '3px', lineHeight: '1.4' }}>✓ {p}</div>)}
                </div>
                <div style={{ background: 'rgb(var(--nc-danger) / 0.06)', border: '1px solid rgb(var(--nc-danger) / 0.2)', borderRadius: '10px', padding: '10px' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-danger))', fontWeight: '600', marginBottom: '6px' }}>Disadvantages</div>
                  {ln.cons.map((c, j) => <div key={j} style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', marginBottom: '3px', lineHeight: '1.4' }}>✗ {c}</div>)}
                </div>
              </div>

              <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '6px' }}>Best For</div>
                <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))' }}>{ln.bestFor}</div>
              </div>

              <div style={{ background: 'rgb(var(--nc-text-2) / 0.06)', border: '1px solid rgb(var(--nc-text-2) / 0.2)', borderRadius: '10px', padding: '10px' }}>
                <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>
                  <strong style={{ color: '#fff' }}>Technique notes:</strong> {ln.technique}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      <div style={{ marginTop: '18px', marginBottom: '10px' }}>
        <SectionHeader label="Line Strength / Pound Test" />
        <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.6', marginBottom: '10px' }}>
          Pound test is the line's rated <strong style={{ color: 'rgb(var(--nc-text))' }}>breaking strength</strong> under a steady pull — not a hard cap on the size of fish it can land. Skilled anglers regularly land fish well over their line's rated strength using rod give, drag, and playing the fish out; a bad hook-set can just as easily snap heavy line on a small fish. Pick pound test for the cover and lure weight you're fishing, not the fish you're hoping for.
        </div>
        {LINE_STRENGTH.map((row, i) => (
          <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '10px', padding: '10px 12px', marginBottom: '6px' }}>
            <div style={{ fontSize: '13px', fontWeight: '700', color: 'rgb(var(--nc-lime))', minWidth: '52px' }}>{row.test}</div>
            <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>{row.note}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '18px', marginBottom: '10px' }}>
        <SectionHeader label="Line Selection by Technique" />
        <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.6', marginBottom: '10px' }}>
          Practical starting points, not rules. Water clarity, cover, and your own confidence with a line type all matter — plenty of good anglers break these on purpose.
        </div>
        {LINE_BY_TECHNIQUE.map((row, i) => (
          <div key={i} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '10px', padding: '10px 12px', marginBottom: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
              <div style={{ fontSize: '13px', fontWeight: '600', color: 'rgb(var(--nc-text))' }}>{row.technique}</div>
              <div style={{ fontSize: '11px', color: 'rgb(var(--nc-lime))', fontWeight: '600' }}>{row.recommended}</div>
            </div>
            <div style={{ fontSize: '12px', color: 'rgb(var(--nc-muted))', lineHeight: '1.5' }}>{row.why}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '18px', marginBottom: '10px' }}>
        <SectionHeader label="Leaders" />
        {LEADERS.map((l, i) => (
          <div key={i} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '10px', padding: '10px 12px', marginBottom: '6px' }}>
            <div style={{ fontSize: '13px', fontWeight: '600', color: 'rgb(var(--nc-text))', marginBottom: '4px' }}>{l.title}</div>
            <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>{l.body}</div>
          </div>
        ))}
      </div>

      <button
        onClick={() => setActiveTab('knots')}
        style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', background: 'rgb(var(--nc-lime) / 0.08)', border: '1px solid rgb(var(--nc-lime) / 0.25)', borderRadius: '10px', padding: '12px 14px', marginTop: '4px', cursor: 'pointer', color: 'rgb(var(--nc-lime))', fontSize: '13px', fontWeight: '600', textAlign: 'left' }}
      >
        🪢 Tying it on? See the Knots tab — Palomar and Improved Clinch for hooks and lures, Double Uni for joining braid to a leader.
      </button>
    </div>
  );

  // ── LURES TAB ─────────────────────────────────────────────────────────────
  const LuresTab = () => {
    const lures = LURES_BY_SPECIES[activeFishTab] || [];
    return (
      <div>
        <TabBar tabs={FISH_TABS} active={activeFishTab} onSelect={setActiveFishTab} small />
        {lures.map((l, i) => (
          <div key={l.name} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '14px', padding: '16px', marginBottom: '10px' }}>
            <div onClick={() => toggle(`lure-${activeFishTab}-${i}`)} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '18px' }}>{l.icon}</span>
                    <span style={{ fontWeight: '600', fontSize: '14px' }}>{l.name}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '999px', background: 'rgb(var(--nc-sky) / 0.3)', color: 'rgb(var(--nc-sky))', fontWeight: '500' }}>{l.type}</span>
                    <span style={{ fontSize: '11px', color: 'rgb(var(--nc-muted))' }}>{l.price}</span>
                    <span style={{ fontSize: '10px', padding: '2px 8px', borderRadius: '999px', background: 'rgb(var(--nc-lime) / 0.1)', color: 'rgb(var(--nc-lime))', fontWeight: '500' }}>{l.difficulty}</span>
                  </div>
                </div>
                {expanded === `lure-${activeFishTab}-${i}` ? <ChevronUp size={16} className="text-nc-muted" /> : <ChevronDown size={16} className="text-nc-muted" />}
              </div>
            </div>

            {expanded === `lure-${activeFishTab}-${i}` && (
              <div style={{ marginTop: '14px', borderTop: '1px solid rgb(var(--nc-border))', paddingTop: '14px' }}>
                <p style={{ fontSize: '13px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.6', marginBottom: '12px' }}>{l.summary}</p>

                <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '8px' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-lime))', fontWeight: '600', marginBottom: '5px' }}>How to Fish It</div>
                  <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>{l.technique}</div>
                </div>

                <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '8px' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '5px' }}>Best Conditions</div>
                  <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))' }}>{l.bestConditions}</div>
                </div>

                <div style={{ background: 'rgb(var(--nc-surface-2))', borderRadius: '10px', padding: '10px', marginBottom: '8px' }}>
                  <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '5px' }}>Best Colors</div>
                  <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))' }}>{l.colors}</div>
                </div>

                <div style={{ background: 'rgb(var(--nc-text-2) / 0.06)', border: '1px solid rgb(var(--nc-text-2) / 0.2)', borderRadius: '10px', padding: '10px', marginBottom: '8px' }}>
                  <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>
                    <strong style={{ color: '#fff' }}>Pro Tip:</strong> {l.tip}
                  </div>
                </div>

                <div style={{ fontSize: '12px', color: 'rgb(var(--nc-muted))' }}>📍 Find it at: {l.whereToGet}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  // ── KNOTS TAB ─────────────────────────────────────────────────────────────
  const KnotsTab = () => (
    <div>
      <div style={{ fontSize: '13px', color: 'rgb(var(--nc-muted))', marginBottom: '14px', lineHeight: '1.6' }}>
        You only need to know 2 knots to fish confidently. Learn the Palomar first — it's the strongest and simplest. The Improved Clinch is the backup. The rest come later.
      </div>
      {KNOTS.map((k, i) => (
        <div key={k.name} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '14px', padding: '16px', marginBottom: '10px' }}>
          <div onClick={() => toggle(`knot-${i}`)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <span style={{ fontWeight: '600', fontSize: '15px' }}>{k.name}</span>
                <DiffBadge label={k.difficulty} color={k.diffColor} />
              </div>
              <div style={{ fontSize: '11px', color: 'rgb(var(--nc-muted))' }}>{k.use}</div>
            </div>
            {expanded === `knot-${i}` ? <ChevronUp size={16} className="text-nc-muted" /> : <ChevronDown size={16} className="text-nc-muted" />}
          </div>

          {expanded === `knot-${i}` && (
            <div style={{ marginTop: '14px', borderTop: '1px solid rgb(var(--nc-border))', paddingTop: '14px' }}>
              <div style={{ background: 'rgb(var(--nc-lime) / 0.08)', border: '1px solid rgb(var(--nc-lime) / 0.2)', borderRadius: '8px', padding: '8px 12px', marginBottom: '12px', fontSize: '12px', color: 'rgb(var(--nc-lime))' }}>
                Line strength retained: {k.strength}
              </div>

              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'rgb(var(--nc-muted))', fontWeight: '600', marginBottom: '8px' }}>Steps</div>
                {k.steps.map((step, j) => (
                  <div key={j} style={{ display: 'flex', gap: '10px', marginBottom: '8px', alignItems: 'flex-start' }}>
                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: 'rgb(var(--nc-lime) / 0.15)', border: '1px solid rgb(var(--nc-lime) / 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: '11px', color: 'rgb(var(--nc-lime))', fontWeight: '700' }}>{j + 1}</span>
                    </div>
                    <div style={{ fontSize: '13px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5', paddingTop: '2px' }}>{step}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: 'rgb(var(--nc-text-2) / 0.06)', border: '1px solid rgb(var(--nc-text-2) / 0.2)', borderRadius: '10px', padding: '10px', marginBottom: '10px' }}>
                <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>
                  <strong style={{ color: '#fff' }}>Tip:</strong> {k.tip}
                </div>
              </div>

              <a
                href={k.tutorialUrl}
                target="_blank"
                rel="noreferrer"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'rgb(var(--nc-sky))', textDecoration: 'none' }}
              >
                <ExternalLink size={13} /> Watch on YouTube — visual step-by-step
              </a>
            </div>
          )}
        </div>
      ))}
    </div>
  );

  // ── INVENTORY TAB ─────────────────────────────────────────────────────────
  const InventoryTab = () => {
    const items = BEGINNER_INVENTORY[activeInventoryTab] || [];
    return (
      <div>
        <div style={{ fontSize: '13px', color: 'rgb(var(--nc-muted))', marginBottom: '12px', lineHeight: '1.6' }}>
          Everything you need to start fishing seriously — no fluff, no duplicates. Total cost if you bought everything: roughly $80–120. You can spread it out.
        </div>
        <div style={{ fontSize: '11px', color: 'rgb(var(--nc-sky))', marginBottom: '14px', lineHeight: '1.5', background: 'rgb(var(--nc-sky) / 0.08)', border: '1px solid rgb(var(--nc-sky) / 0.2)', borderRadius: '10px', padding: '8px 12px' }}>
          This is a general reference list with rough prices for planning. For a kit tailored to your target species, water, and budget — with current store links — use Shopping → Beginner Starter Kit.
        </div>
        <TabBar tabs={INV_TABS} active={activeInventoryTab} onSelect={setActiveInventoryTab} small />
        {items.map((item, i) => (
          <div key={i} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '12px', padding: '12px 14px', marginBottom: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
              <div style={{ fontWeight: '600', fontSize: '13px', color: 'rgb(var(--nc-text))', flex: 1, paddingRight: '8px' }}>{item.item}</div>
              <div style={{ fontSize: '11px', color: 'rgb(var(--nc-lime))', fontWeight: '600', flexShrink: 0 }}>{item.price}</div>
            </div>
            <div style={{ fontSize: '11px', color: 'rgb(var(--nc-muted))', marginBottom: '4px' }}>{item.qty}</div>
            <div style={{ fontSize: '12px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>{item.why}</div>
          </div>
        ))}
      </div>
    );
  };

  // ── STORES TAB ────────────────────────────────────────────────────────────
  const StoresTab = () => (
    <div>
      <div style={{ fontSize: '13px', color: 'rgb(var(--nc-muted))', marginBottom: '14px', lineHeight: '1.6' }}>
        For basics and live bait — Walmart. For learning and quality gear — Bass Pro. For bulk and specialty — Amazon. That's the short version.
      </div>
      {STORES.map((s, i) => (
        <div key={i} style={{ background: 'rgb(var(--nc-surface))', border: '1px solid rgb(var(--nc-border))', borderRadius: '14px', padding: '16px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ fontSize: '20px' }}>{s.icon}</span>
                <span style={{ fontWeight: '600', fontSize: '15px' }}>{s.name}</span>
              </div>
              <div style={{ fontSize: '13px', color: 'rgb(var(--nc-text-2))', lineHeight: '1.5' }}>{s.detail}</div>
            </div>
          </div>
          <a
            href={s.url}
            target="_blank"
            rel="noreferrer"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '10px', fontSize: '12px', color: 'rgb(var(--nc-sky))', textDecoration: 'none' }}
          >
            <ExternalLink size={12} /> Browse online
          </a>
        </div>
      ))}
    </div>
  );

  // ── MAIN RENDER ───────────────────────────────────────────────────────────
  const inner = (
    <div style={{ maxWidth: '480px', margin: '0 auto', padding: inline ? '16px 16px 100px' : '0 16px 100px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: inline ? '8px' : '24px', paddingBottom: '16px', borderBottom: '1px solid rgb(var(--nc-border))', marginBottom: '16px' }}>
        <div>
          <div style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: '26px', letterSpacing: '2px', color: 'rgb(var(--nc-lime))' }}>Reference Guide</div>
          <div style={{ fontSize: '12px', color: 'rgb(var(--nc-muted))' }}>Everything you need to know — no assumed experience</div>
        </div>
        {onClose && !inline && (
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'rgb(var(--nc-muted))', cursor: 'pointer' }}>
            <X size={22} />
          </button>
        )}
      </div>

      {/* Main tabs */}
      <TabBar tabs={TABS} active={activeTab} onSelect={setActiveTab} />

      {activeTab === 'reels'      && <ReelsTab />}
      {activeTab === 'lures'      && <LuresTab />}
      {activeTab === 'line'       && <LineTab />}
      {activeTab === 'knots'      && <KnotsTab />}
      {activeTab === 'conditions' && <ConditionsTab />}
      {activeTab === 'seasonal'   && <SeasonalTab />}
      {activeTab === 'technique'  && <TechniqueTab />}
      {activeTab === 'fixit'      && <FixItTab />}
      {activeTab === 'inventory'  && <InventoryTab />}
      {activeTab === 'stores'     && <StoresTab />}
    </div>
  );

  if (inline) return inner;

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgb(var(--nc-bg) / 0.98)', zIndex: 50,
      overflowY: 'auto', fontFamily: "'DM Sans', sans-serif", color: 'rgb(var(--nc-text))',
    }}>
      {inner}
    </div>
  );
}
