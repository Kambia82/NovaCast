// Species registry — the one list every species picker and the recommendation
// engine read from. Adding a species (freshwater or saltwater) starts here.
//
// `recommendations: true` means data/recommendations.ts has lures/gear written
// and checked for that species specifically. A species without it can still be
// logged in the Catch Log, but Game Plan must not pass it generic bass advice —
// it says plainly that species-specific picks don't exist yet.

export type Habitat = 'freshwater' | 'saltwater';

export interface SpeciesDef {
  /** Stable key stored in state / catches / lure `for:` arrays. Never rename. */
  id: string;
  label: string;
  habitat: Habitat;
  /** Tested, species-specific lure + gear recommendations exist. */
  recommendations: boolean;
  /** Wizard tile copy (emoji + one-liner). */
  emoji: string;
  blurb: string;
}

export const ANY_SPECIES = 'anything';

export const SPECIES: SpeciesDef[] = [
  { id: 'bass',       label: 'Bass',       habitat: 'freshwater', recommendations: true,  emoji: '🐟',  blurb: 'Largemouth bass — most popular target in STL' },
  { id: 'smallmouth', label: 'Smallmouth', habitat: 'freshwater', recommendations: true,  emoji: '🏔️', blurb: 'Smallmouth bass — rivers and clear lakes' },
  { id: 'crappie',    label: 'Crappie',    habitat: 'freshwater', recommendations: true,  emoji: '🐠',  blurb: 'Docks, brush piles, spawning shallows' },
  { id: 'catfish',    label: 'Catfish',    habitat: 'freshwater', recommendations: true,  emoji: '🐱',  blurb: 'Channel or flathead — rivers and deep holes' },
  { id: 'bluegill',   label: 'Bluegill',   habitat: 'freshwater', recommendations: true,  emoji: '🫐',  blurb: 'Great for beginners and kids — always biting' },
  // Loggable, no tested recommendations yet:
  { id: 'walleye',    label: 'Walleye',    habitat: 'freshwater', recommendations: false, emoji: '🐟',  blurb: '' },
  { id: 'trout',      label: 'Trout',      habitat: 'freshwater', recommendations: false, emoji: '🐟',  blurb: '' },
];

export function getSpecies(id: string | null | undefined): SpeciesDef | undefined {
  return id ? SPECIES.find((s) => s.id === id) : undefined;
}

/** Species a Game Plan can be built for (plus the "anything" option). */
export const RECOMMENDABLE_SPECIES: SpeciesDef[] = SPECIES.filter((s) => s.recommendations);

/** True when NovaCast has species-specific picks for `id` ("anything" counts). */
export function hasRecommendations(id: string | null | undefined): boolean {
  return id === ANY_SPECIES || !!getSpecies(id)?.recommendations;
}
