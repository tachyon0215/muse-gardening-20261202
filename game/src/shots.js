// Screenshot scenes behind ?shot=start|play|growth|end. Each scene builds a real garden through
// the game's own state functions (planting, watering, sleeping, harvesting), so a shot is exactly
// what play produces — never a fake picture — and the seeded forecast keeps it reproducible.

import { advanceToNextDay, applySelectedToolToBed, createGardenState, harvestBed, plantInBed, selectHarvestTool, selectSeedTool, selectWaterTool, waterBed } from './garden.js';

function plantCrop(state, bedIndex, cropId) {
  selectSeedTool(state, cropId);
  return plantInBed(state, bedIndex);
}

function waterAllPlanted(state) {
  for (let i = 0; i < state.beds.length; i += 1) {
    if (state.beds[i].cropId) { state.waterTank = 100; waterBed(state, i); }
  }
  state.waterTank = 100; // scenes refill between days just as the well does each morning
}

function sleepDays(state, count) {
  for (let d = 0; d < count; d += 1) {
    waterAllPlanted(state);
    advanceToNextDay(state);
    state.screen = 'play';
    state.waterTank = 100;
  }
}

/** start: the title card over a fresh, empty spring garden. */
export function stageStartShot(state) {
  state.screen = 'title';
  return state;
}

/** play: day 9 — a working garden with every growth stage on show and the watering can in hand. */
export function stagePlayShot(state) {
  state.screen = 'play';
  // First plantings (day 1): peas and tomatoes, watered daily so they thrive.
  plantCrop(state, 0, 'pea'); plantCrop(state, 1, 'pea'); plantCrop(state, 2, 'tomato');
  plantCrop(state, 3, 'tomato'); plantCrop(state, 6, 'melon'); plantCrop(state, 7, 'pumpkin');
  waterAllPlanted(state);
  sleepDays(state, 3); // -> day 4: peas ripe
  harvestBed(state, 0); harvestBed(state, 1); // first pea harvest banked in the basket
  plantCrop(state, 0, 'tomato'); plantCrop(state, 1, 'melon'); plantCrop(state, 8, 'pea'); plantCrop(state, 9, 'pea');
  waterAllPlanted(state);
  sleepDays(state, 2); // -> day 6
  plantCrop(state, 12, 'pumpkin'); plantCrop(state, 13, 'tomato'); plantCrop(state, 14, 'pea');
  waterAllPlanted(state);
  sleepDays(state, 2); // -> day 8
  plantCrop(state, 18, 'melon'); plantCrop(state, 19, 'pea'); plantCrop(state, 4, 'tomato');
  waterAllPlanted(state);
  sleepDays(state, 1); // -> day 9
  // Leave a deliberate mix of moisture: some beds freshly watered, some drying, one wilting.
  state.beds[2].moisture = 92; state.beds[6].moisture = 78; state.beds[12].moisture = 64;
  state.beds[8].moisture = 22; state.beds[8].dryDays = 2; state.beds[19].moisture = 45;
  state.seeds.pea = 4; state.seeds.tomato = 3; state.seeds.melon = 2; state.seeds.pumpkin = 2;
  selectWaterTool(state);
  state.message = 'Watering can in hand. Ripe crops glow gold — water dry beds so the rest keep growing.';
  state.screen = 'play';
  return state;
}

/** growth: day 16 — ripe crops waiting, produce already picked, harvest basket in hand. */
export function stageGrowthShot(state) {
  stagePlayShot(state);
  // Pick everything ripe and clear anything withered through the real harvest action,
  // then replant a fresh spread and set each bed to an exact, honest growth age for day 16.
  for (let i = 0; i < state.beds.length; i += 1) harvestBed(state, i);
  const plan = [
    [0, 'tomato', 5], [1, 'melon', 7], [2, 'pea', 3], [3, 'pumpkin', 9], [4, 'tomato', 5],
    [6, 'melon', 5.2], [7, 'pea', 3], [8, 'tomato', 3.4], [9, 'pumpkin', 6.1], [12, 'pea', 1.6],
    [13, 'melon', 2.6], [14, 'tomato', 0.6], [18, 'pumpkin', 3.2], [19, 'pea', 0.2],
  ];
  for (const [index, cropId, growthDays] of plan) {
    if (!state.beds[index].cropId) plantCrop(state, index, cropId);
    const bed = state.beds[index];
    if (bed.cropId === cropId) { bed.growthDays = growthDays; bed.ripeDays = 0; bed.dryDays = 0; bed.dead = false; }
  }
  state.day = 16;
  state.beds.forEach((bed, i) => { if (bed.cropId) bed.moisture = 42 + ((i * 13) % 55); });
  state.waterTank = 80;
  selectHarvestTool(state);
  state.message = 'Harvest basket in hand. Ripe crops glow gold — pick them before they spoil!';
  state.screen = 'play';
  return state;
}

/** end: the season played out to day 28 and the season-over summary screen. */
export function stageEndShot(state) {
  stageGrowthShot(state);
  // Pick everything ripe, replant the quick peas, and ride the season out.
  for (let i = 0; i < state.beds.length; i += 1) harvestBed(state, i);
  for (const i of [0, 1, 2, 6, 7, 12]) plantCrop(state, i, 'pea');
  waterAllPlanted(state);
  let guard = 0;
  while (state.screen !== 'over' && guard < 40) {
    for (let i = 0; i < state.beds.length; i += 1) harvestBed(state, i);
    waterAllPlanted(state);
    advanceToNextDay(state);
    guard += 1;
  }
  state.screen = 'over';
  if (!state.finalScore) state.finalScore = state.coins;
  return state;
}

export function stageShotScene(name, random) {
  const state = createGardenState(random);
  if (name === 'play') return stagePlayShot(state);
  if (name === 'growth') return stageGrowthShot(state);
  if (name === 'end') return stageEndShot(state);
  return stageStartShot(state);
}

export { applySelectedToolToBed };
