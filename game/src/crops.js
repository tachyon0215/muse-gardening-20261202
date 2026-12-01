// The four Sunpatch crops: each has its own growing schedule, seed price, harvest payout and
// colours, so what to plant is a real choice against the 28 day season clock.

export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_LEAFY = 2;
export const STAGE_BUDDING = 3;
export const STAGE_RIPE = 4;

export const STAGE_NAMES = ['Seed', 'Sprout', 'Leafy', 'Budding', 'RIPE'];

export const CROP_LIST = [
  {
    id: 'pea', name: 'Snap Pea', key: '1', growDays: 3, seedCost: 4, sellPrice: 11,
    leaf: '#4d9b3a', fruit: '#79c94f', fruitDark: '#4d9b3a', flower: '#f4eefc', shape: 'pod',
    blurb: 'Fast · 3 days',
  },
  {
    id: 'tomato', name: 'Sun Tomato', key: '2', growDays: 5, seedCost: 7, sellPrice: 22,
    leaf: '#3f8a4f', fruit: '#e2483a', fruitDark: '#b92e22', flower: '#ffd94d', shape: 'round',
    blurb: 'Steady · 5 days',
  },
  {
    id: 'melon', name: 'Honey Melon', key: '3', growDays: 7, seedCost: 12, sellPrice: 40,
    leaf: '#5da24a', fruit: '#f2b134', fruitDark: '#cf8a1d', flower: '#fff3b0', shape: 'oval',
    blurb: 'Sweet · 7 days',
  },
  {
    id: 'pumpkin', name: 'Moon Pumpkin', key: '4', growDays: 9, seedCost: 18, sellPrice: 68,
    leaf: '#2f7a3d', fruit: '#e07f26', fruitDark: '#b35f14', flower: '#ffb03a', shape: 'ribbed',
    blurb: 'Grand · 9 days',
  },
];

export function findCrop(cropId) {
  return CROP_LIST.find((crop) => crop.id === cropId) ?? null;
}

/** Growth stage 0..4 for a bed, from how many growing days it has banked toward its crop. */
export function growthStageFor(bed) {
  if (!bed.cropId) return -1;
  if (bed.dead) return STAGE_SEED;
  const crop = findCrop(bed.cropId);
  const ratio = bed.growthDays / crop.growDays;
  if (ratio >= 1) return STAGE_RIPE;
  if (ratio >= 0.68) return STAGE_BUDDING;
  if (ratio >= 0.38) return STAGE_LEAFY;
  if (ratio >= 0.14) return STAGE_SPROUT;
  return STAGE_SEED;
}

export function isRipeBed(bed) {
  return Boolean(bed.cropId) && !bed.dead && growthStageFor(bed) === STAGE_RIPE;
}
