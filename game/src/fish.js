// The trench catalogue: ten species over five fight archetypes.
// depth = where it lives, price = base dollars per fish before weight bonus.
export const SPECIES = [
  { name: 'Glass Anchovy',      rarity: 'common',    lo: 50,   hi: 200,  kg: [0.1, 0.5],   price: 12,   style: 'passive',  hue: 190, size: 0.55 },
  { name: 'Neon Lanternfish',   rarity: 'common',    lo: 100,  hi: 400,  kg: [0.3, 1.2],   price: 25,   style: 'twitchy',  hue: 160, size: 0.7 },
  { name: 'Copper Viperfish',   rarity: 'uncommon',  lo: 300,  hi: 700,  kg: [1.5, 4],     price: 65,   style: 'diver',    hue: 28,  size: 0.9 },
  { name: 'Void Jelly',         rarity: 'uncommon',  lo: 500,  hi: 1000, kg: [2, 8.5],     price: 90,   style: 'passive',  hue: 275, size: 1.15 },
  { name: 'Abyssal Hatchetfish',rarity: 'rare',      lo: 800,  hi: 1500, kg: [0.8, 2.5],   price: 140,  style: 'darter',   hue: 205, size: 0.8 },
  { name: 'Prism Squid',        rarity: 'rare',      lo: 1200, hi: 2000, kg: [5, 15],      price: 280,  style: 'twitchy',  hue: 320, size: 1.25 },
  { name: 'Trench Viper',       rarity: 'epic',      lo: 1800, hi: 2800, kg: [12, 35],     price: 600,  style: 'diver',    hue: 350, size: 1.5 },
  { name: 'Phantom Angler',     rarity: 'epic',      lo: 2200, hi: 3500, kg: [8, 20],      price: 750,  style: 'deceiver', hue: 45,  size: 1.45 },
  { name: 'Cthulhoid Larva',    rarity: 'legendary', lo: 3000, hi: 4500, kg: [40, 90],     price: 2000, style: 'darter',   hue: 120, size: 1.9 },
  { name: 'Leviathan Prime',    rarity: 'mythic',    lo: 4500, hi: 5000, kg: [150, 300],   price: 5500, style: 'deceiver', hue: 265, size: 2.6 },
];

const RARITY_WEIGHT = { common: 46, uncommon: 26, rare: 15, epic: 8, legendary: 3.4, mythic: 1.6 };

// Pick a species whose band covers `depth`; bait tier lifts the rare weights.
export function rollSpecies(rng, depth, rareBoost = 0) {
  const pool = SPECIES.filter((s) => depth >= s.lo - 120 && depth <= s.hi + 250);
  const list = pool.length ? pool : [SPECIES[0]];
  let total = 0;
  const weights = list.map((s) => {
    const deep = s.rarity === 'common' ? 1 : 1 + rareBoost;
    const w = RARITY_WEIGHT[s.rarity] * deep;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < list.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return list[i];
  }
  return list[list.length - 1];
}

// A caught individual: weight rolled in band, value scales with how big it is.
export function rollCatch(rng, species) {
  const kg = rng.range(species.kg[0], species.kg[1]);
  const frac = (kg - species.kg[0]) / Math.max(0.001, species.kg[1] - species.kg[0]);
  const value = Math.round(species.price * (0.7 + frac * 0.9));
  const cm = Math.round(18 + Math.sqrt(kg) * 26 + rng.range(-4, 6));
  return { species, kg: Math.round(kg * 10) / 10, cm, value };
}

// Struggle force 0..1 at fight-time t for each archetype; the deceiver
// goes slack on purpose, baiting you into over-reeling when it surges.
export function struggleAt(style, t, phase) {
  switch (style) {
    case 'passive': return 0.12 + 0.05 * Math.sin(t * 1.3 + phase);
    case 'twitchy': return 0.35 + (Math.sin(t * 3.1 + phase) > 0.55 ? 0.45 : 0.05);
    case 'diver': return 0.55 + 0.3 * Math.sin(t * 0.9 + phase);
    case 'darter': return Math.sin(t * 2.2 + phase) > 0.72 ? 0.95 : 0.25;
    case 'deceiver': {
      const cycle = (t + phase) % 4.2;
      return cycle < 1.6 ? 0.04 : cycle < 2.1 ? 1.0 : 0.45;
    }
    default: return 0.3;
  }
}
