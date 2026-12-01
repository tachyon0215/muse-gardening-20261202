// Mouse and keyboard input: canvas clicks are translated through the renderer's own layout
// rectangles into game actions, and keys pick tools (1-4 seeds, W can, H basket, N next day).

import { GRID } from './config.js';
import { CROP_LIST } from './crops.js';
import {
  bedRect, buyStripRect, dawnButtonRect, harvestCardRect, restartButtonRect,
  seedCardRect, sleepButtonRect, startButtonRect, waterCardRect,
} from './render.js';

function pointInRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

/** What a click at logical (x, y) means: a named action plus any payload it needs. */
export function classifyCanvasClick(state, x, y) {
  if (state.screen === 'title') return pointInRect(x, y, startButtonRect()) ? { kind: 'start' } : { kind: 'none' };
  if (state.screen === 'dawn') return pointInRect(x, y, dawnButtonRect()) ? { kind: 'begin-day' } : { kind: 'none' };
  if (state.screen === 'over') return pointInRect(x, y, restartButtonRect()) ? { kind: 'restart' } : { kind: 'none' };
  if (pointInRect(x, y, sleepButtonRect())) return { kind: 'sleep' };
  for (let i = 0; i < CROP_LIST.length; i += 1) {
    if (pointInRect(x, y, buyStripRect(i))) return { kind: 'buy-seed', cropId: CROP_LIST[i].id };
    if (pointInRect(x, y, seedCardRect(i))) return { kind: 'select-seed', cropId: CROP_LIST[i].id };
  }
  if (pointInRect(x, y, waterCardRect())) return { kind: 'select-water' };
  if (pointInRect(x, y, harvestCardRect())) return { kind: 'select-harvest' };
  for (let index = 0; index < GRID.cols * GRID.rows; index += 1) {
    if (pointInRect(x, y, bedRect(index))) return { kind: 'apply-bed', bedIndex: index };
  }
  return { kind: 'none' };
}

/** Map a keyboard key to an action name, or null when the key is not a game key. */
export function classifyKeyPress(key) {
  const k = key.toLowerCase();
  const crop = CROP_LIST.find((c) => c.key === k);
  if (crop) return { kind: 'select-seed', cropId: crop.id };
  if (k === 'w') return { kind: 'select-water' };
  if (k === 'h') return { kind: 'select-harvest' };
  if (k === 'n') return { kind: 'sleep' };
  if (k === ' ' || k === 'enter') return { kind: 'confirm' };
  return null;
}

/** Convert a browser mouse event into logical canvas coordinates (the canvas is CSS-scaled). */
export function eventToLogicalPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * canvas.width,
    y: ((event.clientY - rect.top) / rect.height) * canvas.height,
  };
}
