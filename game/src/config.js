// Sunpatch Garden tuning and layout: one fixed 1100x760 logical canvas, scaled by the renderer.
// Every screen region (calendar, beds, tool shelf, sleep bar) is named here so render and input agree.

export const VIEW = { width: 1100, height: 760 };

export const SEASON = { name: 'Spring', days: 28, startCoins: 60, startWaterTank: 100 };

export const GRID = { cols: 6, rows: 4, x: 22, y: 158, cellW: 126, cellH: 102, gap: 9 };

export const SIDEBAR = { x: 838, y: 158, width: 240 };

export const SLEEP_BAR = { x: 22, y: 606, width: 806, height: 132 };

export const WATER = {
  tankMax: 100,
  costPerBed: 20,
  wetThreshold: 30,
  dampThreshold: 10,
  dryOutSunny: 48,
  dryOutCloudy: 32,
  dryOutRainy: 0,
  wiltAfterDryDays: 2,
  witherAfterDryDays: 4,
  spoilAfterRipeDays: 3,
};

export const PALETTE = {
  sky: '#fdf6d8',
  page: '#2c4423',
  panel: '#fffdf2',
  panelEdge: '#7a5a34',
  ink: '#2e2416',
  muted: '#6d5c40',
  soil: '#8a5a33',
  soilDark: '#6f4525',
  soilWet: '#5d3a1e',
  grass: '#7fae4c',
  grassDark: '#5d8a35',
  gold: '#e8a91c',
  water: '#3d8fd1',
  danger: '#c0452f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'sunpatch-garden.best';
