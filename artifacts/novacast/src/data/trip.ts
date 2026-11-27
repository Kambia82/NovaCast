// Trip Planner: which nearby water suits everyone's target fish.
// Pure functions. Uses only what the app knows about a water: kind (pond,
// lake, reservoir, river, creek), size, and, for curated waters, the species
// on file. General fish-habitat rules otherwise, said plainly as "usually".

export interface TripWater {
  id: string;
  name: string;
  kind: string;           // Pond / Lake / Reservoir / River / Creek / Marsh / Water
  acres: number | null;
  distanceMi: number;
  lat: number;
  lon: number;
  speciesOnFile?: string[]; // curated waters only
}

export interface Fit { fish: string; score: number; why: string }

const SPECIES_WORDS: Record<string, RegExp> = {
  bass: /largemouth|\bbass\b/i,
  smallmouth: /smallmouth/i,
  crappie: /crappie/i,
  bluegill: /bluegill|sunfish|panfish/i,
  catfish: /catfish|channel cat|flathead|blue cat/i,
  trout: /trout/i,
};

/** 0 = poor, 1 = possible, 2 = good, 3 = on file for this water. */
export function fitFor(fish: string, w: TripWater, month: number): Fit {
  const onFile = w.speciesOnFile?.some(s => SPECIES_WORDS[fish]?.test(s));
  if (onFile) return { fish, score: 3, why: 'on file for this water' };
  const k = w.kind.toLowerCase();
  const moving = /river|creek|stream/.test(k);
  const acres = w.acres ?? 0;
  const winter = month >= 10 || month <= 2; // Nov–Mar: many states stock lakes with trout
  switch (fish) {
    case 'trout':
      if (moving) return { fish, score: 2, why: 'trout need cold, clear water: many rivers and creeks hold them, warm muddy ones don\'t' };
      if (winter && acres >= 5) return { fish, score: 1, why: 'some lakes are stocked with trout in winter: check your state\'s stocking list' };
      return { fish, score: 0, why: 'trout rarely live in warm ponds' };
    case 'smallmouth':
      if (moving) return { fish, score: 2, why: 'smallmouth usually like rocky rivers and creeks' };
      return { fish, score: acres >= 50 ? 1 : 0, why: acres >= 50 ? 'big, rocky lakes can hold smallmouth' : 'smallmouth are rare in small ponds' };
    case 'crappie':
      if (moving) return { fish, score: 1, why: 'crappie hold in slow backwaters of rivers' };
      return { fish, score: acres >= 5 ? 2 : 1, why: acres >= 5 ? 'crappie usually live in lakes with brush and docks' : 'small ponds sometimes hold crappie' };
    case 'catfish':
      return { fish, score: moving || acres >= 5 ? 2 : 1, why: moving ? 'catfish usually live in rivers' : acres >= 5 ? 'most lakes hold catfish' : 'many ponds are stocked with catfish' };
    case 'bluegill':
    case 'bass':
      if (moving) return { fish, score: 1, why: `${fish === 'bass' ? 'bass' : 'bluegill'} hold in the slow, quiet parts of rivers` };
      return { fish, score: 2, why: `${fish === 'bass' ? 'largemouth bass' : 'bluegill'} live in most ponds and lakes` };
    default:
      return { fish, score: 2, why: 'most water holds something to catch' };
  }
}

export interface TripSuggestion { water: TripWater; fits: Fit[]; total: number; everyone: boolean }

/** Best waters for everyone's fish: everyone covered first, then fit, then distance. */
export function suggestWaters(waters: TripWater[], fishes: string[], month: number, max = 6): TripSuggestion[] {
  const uniq = [...new Set(fishes.filter(Boolean))];
  return waters
    .filter(w => w.kind.toLowerCase() !== 'marsh')
    .map(w => {
      const fits = uniq.map(f => fitFor(f, w, month));
      const total = fits.reduce((a, f) => a + f.score, 0);
      return { water: w, fits, total, everyone: fits.every(f => f.score >= 1) };
    })
    .sort((a, b) => Number(b.everyone) - Number(a.everyone)
      || Math.min(...b.fits.map(f => f.score)) - Math.min(...a.fits.map(f => f.score))
      || b.total - a.total
      || a.water.distanceMi - b.water.distanceMi)
    .slice(0, max);
}
