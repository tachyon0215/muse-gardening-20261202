// Sunpatch Garden boot: wires input, rules and rendering together, and stages screenshot scenes.
// ?seed=N fixes the season weather. ?shot=start|play|growth|end (with &seed=N) stages that scene
// instead of running the live game, paints it twice and sets window.__shotReady for a screenshot.

import { createSeededRandom } from './random.js';
import {
  advanceToNextDay, applySelectedToolToBed, buySeedPacket, createGardenState,
  selectHarvestTool, selectSeedTool, selectWaterTool,
} from './garden.js';
import { createGardenRenderer } from './render.js';
import { classifyCanvasClick, classifyKeyPress, eventToLogicalPoint } from './input.js';
import {
  playClickTick, playDawnArpeggio, playErrorBuzz, playHarvestChime, playPlantBlip, playWaterBlip,
} from './audio.js';
import { stageShotScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261202;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createGardenRenderer(canvas);
let state = createGardenState(createSeededRandom(seed));
let frame = 0;

function announce(message) { status.textContent = message; }

function soundForResult(result) {
  if (result === 'planted') playPlantBlip();
  else if (result === 'watered') playWaterBlip();
  else if (result === 'harvested') playHarvestChime();
  else if (result === 'cleared') playClickTick();
  else playErrorBuzz();
}

function performAction(action) {
  if (!action || action.kind === 'none') return;
  if (action.kind === 'start') { state.screen = 'play'; state.message = 'Spring begins! Plant your first seeds.'; playDawnArpeggio(); }
  else if (action.kind === 'begin-day') { state.screen = 'play'; playClickTick(); }
  else if (action.kind === 'restart') { state = createGardenState(createSeededRandom(seed)); state.screen = 'play'; playDawnArpeggio(); }
  else if (action.kind === 'confirm') {
    if (state.screen === 'title') performAction({ kind: 'start' });
    else if (state.screen === 'dawn') performAction({ kind: 'begin-day' });
    else if (state.screen === 'over') performAction({ kind: 'restart' });
  }
  else if (action.kind === 'sleep') {
    if (state.screen !== 'play') return;
    advanceToNextDay(state);
    playDawnArpeggio();
  }
  else if (action.kind === 'select-seed') { selectSeedTool(state, action.cropId); playClickTick(); }
  else if (action.kind === 'select-water') { selectWaterTool(state); playClickTick(); }
  else if (action.kind === 'select-harvest') { selectHarvestTool(state); playClickTick(); }
  else if (action.kind === 'buy-seed') { if (buySeedPacket(state, action.cropId)) playClickTick(); else playErrorBuzz(); }
  else if (action.kind === 'apply-bed') { soundForResult(applySelectedToolToBed(state, action.bedIndex)); }
  announce(state.message);
  renderer.draw(state, frame);
}

if (shot) {
  state = stageShotScene(shot, createSeededRandom(seed));
  let painted = 0;
  const paint = () => {
    renderer.draw(state, frame);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  renderer.draw(state, frame);
  canvas.addEventListener('click', (event) => {
    const point = eventToLogicalPoint(canvas, event);
    performAction(classifyCanvasClick(state, point.x, point.y));
  });
  window.addEventListener('keydown', (event) => {
    const action = classifyKeyPress(event.key);
    if (!action) return;
    if (action.kind === 'sleep' && state.screen === 'dawn') { performAction({ kind: 'begin-day' }); return; }
    performAction(action);
  });
  const loop = () => { frame += 1; if (state.screen === 'play') renderer.draw(state, frame); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  announce('Sunpatch Garden. Click Start Gardening to play.');
}

// Test hooks for the local smoke test (harmless in normal play).
window.__sunpatch = { getState: () => state, performAction };
