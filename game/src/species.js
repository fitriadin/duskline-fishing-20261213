// The fish of Duskline: ten original species, where they live, when they
// bite, how hard they fight, and what the harbor buyer pays for them.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// zones: shallow (reed shallows), posts (old pier posts), deep (channel)
// hours: [earliest, latest] in minutes from midnight when the fish bites
// strength: how hard it surges while reeled, 0..1
// shape: round | long | eel | deep ; pattern: stripes | spots | bands | glow | plain
export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', rarity: 'common', zones: ['shallow'], hours: [1020, 1230],
    kg: [0.05, 0.22], pricePerKg: 40, strength: 0.08, shape: 'long', pattern: 'plain',
    body: '#bcd8d2', belly: '#eef6ef', fin: '#7fb3a8', mark: '#7fb3a8',
    blurb: 'Nearly see-through. The harbor cats adore them.' },
  { id: 'sun-perch', name: 'Sun Perch', rarity: 'common', zones: ['shallow', 'posts'], hours: [1020, 1200],
    kg: [0.25, 1.1], pricePerKg: 55, strength: 0.22, shape: 'round', pattern: 'bands',
    body: '#e8a33d', belly: '#f7dd9a', fin: '#c96f2e', mark: '#9c4f1d',
    blurb: 'Carries the last of the daylight on its flanks.' },
  { id: 'reed-dace', name: 'Reed Dace', rarity: 'common', zones: ['shallow'], hours: [1020, 1230],
    kg: [0.15, 0.6], pricePerKg: 48, strength: 0.16, shape: 'long', pattern: 'stripes',
    body: '#7fae6d', belly: '#dcebc4', fin: '#4e7d46', mark: '#33552e',
    blurb: 'Quick as a rumor among the reeds.' },
  { id: 'copper-bream', name: 'Copper Bream', rarity: 'uncommon', zones: ['posts', 'shallow'], hours: [1050, 1230],
    kg: [0.6, 2.2], pricePerKg: 70, strength: 0.34, shape: 'deep', pattern: 'spots',
    body: '#b06a3b', belly: '#e8c39a', fin: '#7e4525', mark: '#5f3018',
    blurb: 'Polished like an old coin by the pier posts.' },
  { id: 'pier-jack', name: 'Pier Jack', rarity: 'uncommon', zones: ['posts'], hours: [1020, 1230],
    kg: [0.8, 2.8], pricePerKg: 85, strength: 0.5, shape: 'long', pattern: 'stripes',
    body: '#4e7fa8', belly: '#cfe2ef', fin: '#2f5578', mark: '#1d3a54',
    blurb: 'Owns the shadow under the boards and defends it.' },
  { id: 'emberfin', name: 'Emberfin', rarity: 'rare', zones: ['posts', 'deep'], hours: [1110, 1230],
    kg: [0.7, 2.4], pricePerKg: 150, strength: 0.55, shape: 'round', pattern: 'glow',
    body: '#8e3b2e', belly: '#e8a37c', fin: '#ff9a3d', mark: '#ffd23d',
    blurb: 'Its fins smolder brighter as the sky goes dark.' },
  { id: 'lantern-eel', name: 'Lantern Eel', rarity: 'rare', zones: ['posts', 'deep'], hours: [1140, 1230],
    kg: [0.5, 1.8], pricePerKg: 170, strength: 0.46, shape: 'eel', pattern: 'glow',
    body: '#2e4a5e', belly: '#7fa8b8', fin: '#57c8a9', mark: '#aef2d8',
    blurb: 'A row of harbor lights, swimming.' },
  { id: 'silver-pike', name: 'Silver Pike', rarity: 'rare', zones: ['deep'], hours: [1020, 1230],
    kg: [1.5, 5.5], pricePerKg: 120, strength: 0.72, shape: 'long', pattern: 'spots',
    body: '#9fb4c4', belly: '#eef4f8', fin: '#5e7d94', mark: '#3d5a70',
    blurb: 'All muscle and bad intentions.' },
  { id: 'channel-catfish', name: 'Channel Catfish', rarity: 'uncommon', zones: ['deep'], hours: [1080, 1230],
    kg: [2.0, 7.5], pricePerKg: 65, strength: 0.66, shape: 'round', pattern: 'plain',
    body: '#5e6a72', belly: '#c9cfc4', fin: '#3d484f', mark: '#2c353b',
    blurb: 'Slow, stubborn, and heavier than it looks.' },
  { id: 'moon-koi', name: 'Moon Koi', rarity: 'legendary', zones: ['shallow'], hours: [1140, 1230],
    kg: [1.0, 3.2], pricePerKg: 420, strength: 0.6, shape: 'deep', pattern: 'spots',
    body: '#f2e8d5', belly: '#fffaf0', fin: '#e8b04e', mark: '#d97b3d',
    blurb: 'One rises when the moon touches the shallows. Or so they say.' },
  { id: 'old-bram', name: 'Old Bram', rarity: 'legendary', zones: ['deep'], hours: [1170, 1230],
    kg: [9.0, 16.0], pricePerKg: 160, strength: 0.95, shape: 'round', pattern: 'bands',
    body: '#46525e', belly: '#a8b2a4', fin: '#2c353d', mark: '#1d242b',
    blurb: 'The channel grandfather. Every pier has one story about him.' },
];

export const RARITY_WEIGHT = { common: 100, uncommon: 46, rare: 15, legendary: 2.2 };
export const RARITY_COLOR = {
  common: '#cfe2ef', uncommon: '#57c8a9', rare: '#c9a2f2', legendary: '#ffd23d',
};

export const BAITS = [
  { id: 'worm', name: 'Worm', note: 'endless, honest', rareBoost: 1, biteSpeed: 1 },
  { id: 'shrimp', name: 'Shrimp', note: 'faster bites', rareBoost: 1.5, biteSpeed: 0.62 },
  { id: 'glow', name: 'Glow lure', note: 'calls the rare ones', rareBoost: 3.2, biteSpeed: 0.85 },
];

export const RODS = [
  { name: 'Bamboo rod', reelRate: 3.4, castBonus: 0 },
  { name: 'Cedar rod', reelRate: 4.4, castBonus: 0.12, price: 150 },
  { name: 'Carbon rod', reelRate: 5.6, castBonus: 0.25, price: 420 },
];
export const LINES = [
  { name: 'Hemp line', snap: 100 },
  { name: 'Braided line', snap: 122, price: 130 },
  { name: 'Harbor-steel line', snap: 148, price: 360 },
];

// Pick the fish that takes the bait in a zone at a time of day.
// Returns a catch record {species, kg, value} or null if nothing bites here now.
export function rollFish(rng, zone, minutes, bait, lantern) {
  const pool = SPECIES.filter((s) => s.zones.includes(zone)
    && minutes >= s.hours[0] - (lantern ? 45 : 0) && minutes <= s.hours[1]);
  if (!pool.length) return null;
  let total = 0;
  const weights = pool.map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (s.rarity === 'rare' || s.rarity === 'legendary') w *= bait.rareBoost * (lantern ? 1.5 : 1);
    total += w;
    return w;
  });
  let roll = rng() * total;
  let species = pool[pool.length - 1];
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { species = pool[i]; break; }
  }
  // Weight skews small; a trophy is a story, not a schedule.
  const t = Math.pow(rng(), 1.6);
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const value = Math.max(2, Math.round(kg * species.pricePerKg));
  return { species, kg: Math.round(kg * 100) / 100, value };
}
