// Sunpatch Garden rules and state: beds, moisture, growth, tools, coins and the day rollover.
// Nothing here draws or listens; render.js paints this state and input.js turns clicks into the
// action functions exported at the bottom (plantInBed, waterBed, harvestBed, advanceToNextDay).

import { GRID, SEASON, WATER } from './config.js';
import { CROP_LIST, findCrop, growthStageFor, isRipeBed } from './crops.js';
import { buildSeasonForecast, weatherForDay, WEATHER_RAINY, WEATHER_SUNNY } from './weather.js';

export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';

export function createEmptyBed() {
  return { cropId: null, growthDays: 0, moisture: 55, dryDays: 0, ripeDays: 0, dead: false, justActedAt: 0 };
}

export function createGardenState(random) {
  const seeds = {};
  const harvested = {};
  for (const crop of CROP_LIST) { seeds[crop.id] = 3; harvested[crop.id] = 0; }
  seeds.pea = 5;
  return {
    screen: 'title', // title | play | dawn | over
    day: 1,
    forecast: buildSeasonForecast(random, SEASON.days),
    beds: Array.from({ length: GRID.cols * GRID.rows }, createEmptyBed),
    seeds,
    harvested,
    coins: SEASON.startCoins,
    waterTank: SEASON.startWaterTank,
    selectedTool: { type: 'seed', cropId: 'pea' },
    message: 'Pick a seed pouch, then click an empty bed to plant.',
    dawnSummary: null,
    totalHarvested: 0,
    harvestByCrop: {},
    coinsEarned: 0,
    bestCropId: null,
    actionSerial: 0,
    finalScore: 0,
  };
}

export function selectSeedTool(state, cropId) {
  state.selectedTool = { type: 'seed', cropId };
  state.message = `${findCrop(cropId).name} seeds in hand. Click an empty bed to plant.`;
}

export function selectWaterTool(state) {
  state.selectedTool = { type: TOOL_WATER };
  state.message = 'Watering can in hand. Click a dry planted bed to water it.';
}

export function selectHarvestTool(state) {
  state.selectedTool = { type: TOOL_HARVEST };
  state.message = 'Harvest basket in hand. Click a RIPE bed to pick it.';
}

export function buySeedPacket(state, cropId) {
  const crop = findCrop(cropId);
  if (state.coins < crop.seedCost) { state.message = `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`; return false; }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 2;
  state.message = `Bought 2 ${crop.name} seeds for ${crop.seedCost} coins.`;
  return true;
}

function markActed(state, bed) { state.actionSerial += 1; bed.justActedAt = state.actionSerial; }

export function plantInBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.dead) { Object.assign(bed, createEmptyBed()); state.message = 'Cleared the withered plant. The bed is empty again.'; return 'cleared'; }
  if (bed.cropId) { state.message = 'That bed is already planted. Pick an empty bed.'; return 'busy'; }
  const cropId = state.selectedTool.type === 'seed' ? state.selectedTool.cropId : 'pea';
  if (state.seeds[cropId] <= 0) { state.message = `No ${findCrop(cropId).name} seeds left. Buy more on the seed shelf.`; return 'noseed'; }
  state.seeds[cropId] -= 1;
  bed.cropId = cropId; bed.growthDays = 0; bed.dryDays = 0; bed.ripeDays = 0; bed.dead = false;
  markActed(state, bed);
  state.message = `Planted ${findCrop(cropId).name}. It grows on days when its soil is watered.`;
  return 'planted';
}

export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed.cropId) { bed.moisture = 100; markActed(state, bed); state.message = 'Watered the empty soil. Nice and dark and ready.'; return 'watered'; }
  if (bed.dead) { state.message = 'That plant has withered. Click it with any tool to clear it.'; return 'dead'; }
  if (state.waterTank < WATER.costPerBed) { state.message = 'The watering can is empty. Sleep to refill it at the well.'; return 'notank'; }
  state.waterTank -= WATER.costPerBed;
  bed.moisture = 100; bed.dryDays = 0;
  markActed(state, bed);
  state.message = `Watered the ${findCrop(bed.cropId).name}. It will grow tonight.`;
  return 'watered';
}

export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (bed.dead) { Object.assign(bed, createEmptyBed()); state.message = 'Cleared the withered plant.'; return 'cleared'; }
  if (!bed.cropId) { state.message = 'Nothing to harvest in an empty bed.'; return 'empty'; }
  if (!isRipeBed(bed)) { state.message = `Not ripe yet: ${findCrop(bed.cropId).name} is at the ${['Seed', 'Sprout', 'Leafy', 'Budding'][growthStageFor(bed)]} stage.`; return 'unripe'; }
  const crop = findCrop(bed.cropId);
  state.harvested[crop.id] += 1;
  state.totalHarvested += 1;
  state.harvestByCrop[crop.id] = (state.harvestByCrop[crop.id] ?? 0) + 1;
  state.coins += crop.sellPrice;
  state.coinsEarned += crop.sellPrice;
  if (!state.bestCropId || crop.sellPrice > findCrop(state.bestCropId).sellPrice) state.bestCropId = crop.id;
  markActed(state, bed);
  Object.assign(bed, createEmptyBed(), { moisture: bed.moisture });
  state.message = `Harvested ${crop.name}! Sold fresh for ${crop.sellPrice} coins.`;
  return 'harvested';
}

/** Apply whichever tool is in hand to a bed; returns a short result code for sound and animation. */
export function applySelectedToolToBed(state, bedIndex) {
  if (state.selectedTool.type === TOOL_WATER) return waterBed(state, bedIndex);
  if (state.selectedTool.type === TOOL_HARVEST) return harvestBed(state, bedIndex);
  return plantInBed(state, bedIndex);
}

export function finalScoreFor(state) {
  let produceValue = 0;
  for (const crop of CROP_LIST) produceValue += state.harvested[crop.id] * crop.sellPrice;
  return state.coins + produceValue * 0; // harvested produce is already sold into coins at pick time
}

/** End the day: weather lands, moisture dries, watered crops grow, dry crops wilt, ripe crops spoil. */
export function advanceToNextDay(state) {
  const weather = weatherForDay(state.forecast, state.day);
  const summary = { grew: 0, ripened: 0, wilted: 0, withered: 0, weather, dayEnded: state.day };
  if (weather === WEATHER_RAINY) {
    for (const bed of state.beds) bed.moisture = 100;
    state.waterTank = WATER.tankMax;
  }
  const dryOut = weather === WEATHER_SUNNY ? WATER.dryOutSunny : weather === WEATHER_RAINY ? WATER.dryOutRainy : WATER.dryOutCloudy;
  for (const bed of state.beds) {
    if (!bed.cropId) { bed.moisture = Math.max(0, bed.moisture - dryOut); continue; }
    if (bed.dead) continue;
    const crop = findCrop(bed.cropId);
    const wasRipe = isRipeBed(bed);
    if (bed.moisture >= WATER.wetThreshold) {
      if (!wasRipe) { bed.growthDays += 1; summary.grew += 1; if (isRipeBed(bed)) summary.ripened += 1; }
      bed.dryDays = 0;
    } else if (bed.moisture >= WATER.dampThreshold) {
      if (!wasRipe) { bed.growthDays += 0.4; summary.grew += 1; }
      bed.dryDays += 1;
    } else {
      bed.dryDays += 1;
    }
    if (wasRipe) {
      bed.ripeDays += 1;
      if (bed.ripeDays > WATER.spoilAfterRipeDays) { bed.dead = true; summary.withered += 1; }
    } else if (bed.dryDays >= WATER.witherAfterDryDays) { bed.dead = true; summary.withered += 1; }
    else if (bed.dryDays >= WATER.wiltAfterDryDays) summary.wilted += 1;
    bed.moisture = Math.max(0, bed.moisture - dryOut);
    void crop;
  }
  state.day += 1;
  state.waterTank = WATER.tankMax; // the well refills the can every morning
  if (state.day > SEASON.days) {
    state.screen = 'over';
    state.finalScore = state.coins;
    state.dawnSummary = summary;
  } else {
    state.screen = 'dawn';
    state.dawnSummary = summary;
  }
  return summary;
}

export function bedIndexAt(col, row) { return row * GRID.cols + col; }
