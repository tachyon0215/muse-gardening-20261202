// Sunpatch Garden renderer: paints the whole game on one canvas — header, season calendar strip,
// the soil beds (the hero), the tool shelf with seed pouches / watering can / harvest basket, the
// seed + harvest inventory, the held-tool panel, and the title / dawn / season-over overlays.

import { FONT, GRID, PALETTE, SEASON, SIDEBAR, SLEEP_BAR, VIEW } from './config.js';
import { CROP_LIST, STAGE_NAMES, findCrop, growthStageFor, isRipeBed } from './crops.js';
import { WEATHER_LABELS, weatherForDay } from './weather.js';
import { TOOL_HARVEST, TOOL_WATER } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

export function bedRect(index) {
  const col = index % GRID.cols; const row = Math.floor(index / GRID.cols);
  return { x: GRID.x + col * (GRID.cellW + GRID.gap), y: GRID.y + row * (GRID.cellH + GRID.gap), w: GRID.cellW, h: GRID.cellH };
}
export function seedCardRect(i) { return { x: SIDEBAR.x, y: SIDEBAR.y + 26 + i * 56, w: SIDEBAR.width, h: 50 }; }
export function buyStripRect(i) { const r = seedCardRect(i); return { x: r.x + r.w - 74, y: r.y, w: 74, h: r.h }; }
export function waterCardRect() { return { x: SIDEBAR.x, y: SIDEBAR.y + 26 + 4 * 56 + 8, w: 116, h: 58 }; }
export function harvestCardRect() { return { x: SIDEBAR.x + 124, y: SIDEBAR.y + 26 + 4 * 56 + 8, w: 116, h: 58 }; }
export function sleepButtonRect() { return { x: SLEEP_BAR.x + SLEEP_BAR.width - 196, y: SLEEP_BAR.y + 34, w: 180, h: 64 }; }
export function startButtonRect() { return { x: VIEW.width / 2 - 130, y: 512, w: 260, h: 64 }; }
export function dawnButtonRect() { return { x: VIEW.width / 2 - 120, y: 486, w: 240, h: 58 }; }
export function restartButtonRect() { return { x: VIEW.width / 2 - 130, y: 560, w: 260, h: 62 }; }

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawWeatherIcon(ctx, kind, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy);
  if (kind === 'sunny') {
    ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85); ctx.lineTo(Math.cos(a) * s * 1.2, Math.sin(a) * s * 1.2); ctx.stroke(); }
    ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = kind === 'rainy' ? '#8fa9bd' : '#c9ced4';
    ctx.beginPath(); ctx.arc(-s * 0.5, s * 0.15, s * 0.55, 0, Math.PI * 2); ctx.arc(s * 0.15, -s * 0.2, s * 0.7, 0, Math.PI * 2); ctx.arc(s * 0.6, s * 0.18, s * 0.5, 0, Math.PI * 2); ctx.fill();
    if (kind === 'rainy') { ctx.strokeStyle = '#3d8fd1'; ctx.lineWidth = 2.5; for (const dx of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(dx * s, s * 0.7); ctx.lineTo(dx * s - s * 0.2, s * 1.25); ctx.stroke(); } }
  }
  ctx.restore();
}

export function drawWateringCan(ctx, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = '#2e7fa8';
  ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(14, -8); ctx.lineTo(18, 14); ctx.lineTo(-12, 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#2e7fa8'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-14, -2); ctx.lineTo(-30, 10); ctx.stroke(); // spout
  ctx.fillStyle = '#3d8fd1'; ctx.beginPath(); ctx.arc(-33, 12, 6, 0, Math.PI * 2); ctx.fill(); // rose head
  ctx.strokeStyle = '#1d5a7a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(4, -14, 13, Math.PI, 0); ctx.stroke(); // handle
  ctx.fillStyle = '#bfe3f7'; ctx.fillRect(-10, -4, 18, 6);
  ctx.restore();
}

export function drawHarvestBasket(ctx, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -6, 16, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#a06a38';
  ctx.beginPath(); ctx.moveTo(-20, -4); ctx.lineTo(20, -4); ctx.lineTo(14, 16); ctx.lineTo(-14, 16); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2483a'; ctx.beginPath(); ctx.arc(-8, -8, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.arc(4, -10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#79c94f'; ctx.beginPath(); ctx.arc(13, -7, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSeedPouch(ctx, cx, cy, s, crop) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
  ctx.fillStyle = crop.fruit;
  ctx.beginPath(); ctx.moveTo(-11, -14); ctx.lineTo(11, -14); ctx.lineTo(14, 14); ctx.lineTo(-14, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fffdf2'; ctx.fillRect(-14, -18, 28, 6);
  ctx.fillStyle = crop.fruitDark; ctx.beginPath(); ctx.arc(0, 3, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, bed, rect, frame) {
  const cx = rect.x + rect.w / 2; const groundY = rect.y + rect.h - 22;
  if (bed.dead) {
    ctx.strokeStyle = '#7a6248'; ctx.lineWidth = 3;
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(cx + dx, groundY); ctx.quadraticCurveTo(cx + dx + 6, groundY - 22, cx + dx + 14, groundY - 30); ctx.stroke(); }
    return;
  }
  const crop = findCrop(bed.cropId);
  const stage = growthStageFor(bed);
  const wilted = bed.dryDays >= 2 && stage !== 4;
  const leaf = wilted ? '#8a8a4d' : crop.leaf;
  if (stage === 0) {
    ctx.fillStyle = '#6f4525'; ctx.beginPath(); ctx.ellipse(cx, groundY - 2, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.fruitDark;
    for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.ellipse(cx + dx, groundY - 5, 4, 3, 0, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  ctx.strokeStyle = wilted ? '#7a7a3d' : '#35702e'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(cx, groundY); ctx.lineTo(cx, groundY - (stage === 1 ? 16 : 26)); ctx.stroke();
  const leafSize = stage === 1 ? 9 : stage === 2 ? 13 : 15;
  ctx.fillStyle = leaf;
  const leafCount = stage === 1 ? 2 : stage === 2 ? 5 : 7;
  for (let i = 0; i < leafCount; i += 1) {
    const a = -Math.PI / 2 + (i - (leafCount - 1) / 2) * 0.55;
    const lx = cx + Math.cos(a) * (10 + (i % 3) * 6); const ly = groundY - 14 + Math.sin(a) * 10 - (i % 2) * 6;
    ctx.beginPath(); ctx.ellipse(lx, ly, leafSize, leafSize * 0.55, a, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 3) {
    ctx.fillStyle = crop.flower;
    for (const [dx, dy] of [[-16, -34], [0, -42], [16, -34], [-8, -26], [10, -27]]) {
      ctx.beginPath(); ctx.arc(cx + dx, groundY + dy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruitDark; ctx.beginPath(); ctx.arc(cx + dx, groundY + dy, 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = crop.flower;
    }
  }
  if (stage === 4) {
    const spots = [[-18, -30], [0, -40], [18, -30], [-9, -20], [10, -19]];
    for (const [dx, dy] of spots) {
      const fx = cx + dx; const fy = groundY + dy;
      ctx.fillStyle = crop.fruit; ctx.strokeStyle = crop.fruitDark; ctx.lineWidth = 2;
      if (crop.shape === 'pod') { ctx.beginPath(); ctx.ellipse(fx, fy, 5, 11, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      else if (crop.shape === 'oval') { ctx.beginPath(); ctx.ellipse(fx, fy, 11, 8, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.strokeStyle = crop.fruitDark; ctx.beginPath(); ctx.moveTo(fx - 8, fy - 3); ctx.lineTo(fx + 8, fy - 3); ctx.stroke(); }
      else if (crop.shape === 'ribbed') { ctx.beginPath(); ctx.arc(fx, fy, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(fx, fy, 5, -1.2, 1.2); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(fx, fy, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd94d'; ctx.beginPath(); ctx.arc(fx - 3, fy - 3, 2.4, 0, Math.PI * 2); ctx.fill(); }
    }
    void frame;
  }
}

function drawBed(ctx, state, index, frame) {
  const bed = state.beds[index]; const r = bedRect(index);
  const ripe = isRipeBed(bed);
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
  ctx.fillStyle = ripe ? '#e8a91c' : PALETTE.grassDark; ctx.fill();
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  const wet = bed.moisture >= 30;
  ctx.fillStyle = bed.cropId || bed.moisture > 60 ? (wet ? PALETTE.soilWet : PALETTE.soil) : PALETTE.soil;
  if (!bed.cropId) ctx.fillStyle = bed.moisture >= 60 ? PALETTE.soilWet : PALETTE.soil;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1;
  for (let i = 1; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + i * 26); ctx.lineTo(r.x + r.w - 8, r.y + i * 26); ctx.stroke(); }
  if (!bed.cropId) {
    ctx.fillStyle = 'rgba(255,253,242,0.55)'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('EMPTY BED', r.x + r.w / 2, r.y + 46);
  } else {
    drawPlant(ctx, bed, r, frame);
    const crop = findCrop(bed.cropId); const stage = growthStageFor(bed);
    const stageLabel = ['Seed', 'Sprout', 'Leafy', 'Bud', 'RIPE'][stage];
    ctx.fillStyle = '#fffdf2'; ctx.font = `700 10.5px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 6, r.y + 14);
    ctx.textAlign = 'right';
    ctx.fillStyle = ripe ? '#ffe9a8' : 'rgba(255,253,242,0.9)';
    ctx.fillText(bed.dead ? 'DEAD' : stageLabel, r.x + r.w - 6, r.y + 14);
    if (bed.dryDays >= 2 && !bed.dead && !ripe) { ctx.fillStyle = '#ffb3a3'; ctx.textAlign = 'center'; ctx.fillText('WILTING — WATER!', r.x + r.w / 2, r.y + 30); }
    // growth progress bar
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(r.x + 7, r.y + r.h - 17, r.w - 14, 5);
    ctx.fillStyle = '#79c94f'; ctx.fillRect(r.x + 7, r.y + r.h - 17, (r.w - 14) * Math.min(1, bed.growthDays / crop.growDays), 5);
  }
  // moisture bar (always visible per bed)
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(r.x + 7, r.y + r.h - 9, r.w - 14, 5);
  ctx.fillStyle = bed.moisture >= 30 ? '#57b6f0' : bed.moisture >= 10 ? '#e8a91c' : '#c0452f';
  ctx.fillRect(r.x + 7, r.y + r.h - 9, (r.w - 14) * (bed.moisture / 100), 5);
}

function drawHeader(ctx, state) {
  ctx.fillStyle = PALETTE.sky; ctx.fillRect(0, 0, VIEW.width, 50);
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 26px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('Sunpatch Garden', 22, 34);
  ctx.font = `600 15px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('a cosy season of planting, watering and picking', 268, 33);
  ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.ink; ctx.font = `800 22px ${FONT}`;
  ctx.fillText(`${state.coins} coins`, VIEW.width - 22, 34);
  ctx.textAlign = 'left'; ctx.font = `700 12.5px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Water tank ${state.waterTank}/100`, 672, 41);
  ctx.fillStyle = '#dceefb'; ctx.fillRect(672, 12, 150, 11);
  ctx.fillStyle = PALETTE.water; ctx.fillRect(672, 12, 150 * (state.waterTank / 100), 11);
}

function drawCalendar(ctx, state) {
  const today = Math.min(state.day, SEASON.days);
  const weather = weatherForDay(state.forecast, today);
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 19px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`${SEASON.name} — Day ${today} of ${SEASON.days}`, 22, 76);
  ctx.font = `600 15px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  const daysLeft = Math.max(0, SEASON.days - state.day);
  ctx.fillText(`${daysLeft} days left after today · Today: ${WEATHER_LABELS[weather]}${weather === 'rainy' ? ' (rain waters every bed)' : weather === 'sunny' ? ' (sun dries soil fast)' : ''}`, 300, 76);
  const cellW = (VIEW.width - 44) / SEASON.days;
  for (let d = 1; d <= SEASON.days; d += 1) {
    const x = 22 + (d - 1) * cellW; const w = weatherForDay(state.forecast, d);
    roundRect(ctx, x + 1, 88, cellW - 2, 56, 6);
    ctx.fillStyle = d === today && state.screen !== 'over' ? '#ffe9a8' : d < today || state.screen === 'over' ? '#e5ddc8' : '#fffdf2';
    ctx.fill();
    if (d === today && state.screen !== 'over') { ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.fillStyle = PALETTE.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, 104);
    drawWeatherIcon(ctx, w, x + cellW / 2, 124, 8);
  }
}

function drawSidebar(ctx, state) {
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('SEED POUCHES + SHOP', SIDEBAR.x, SIDEBAR.y + 16);
  CROP_LIST.forEach((crop, i) => {
    const r = seedCardRect(i);
    const selected = state.selectedTool.type === 'seed' && state.selectedTool.cropId === crop.id;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fillStyle = selected ? '#ffe9a8' : PALETTE.panel; ctx.fill();
    ctx.strokeStyle = selected ? '#e8a91c' : PALETTE.panelEdge; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
    drawSeedPouch(ctx, r.x + 22, r.y + 26, 0.85, crop);
    ctx.fillStyle = PALETTE.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(`${crop.name}  x${state.seeds[crop.id]}`, r.x + 42, r.y + 21);
    ctx.font = `600 10.5px ${FONT}`; ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`${crop.blurb} · sells ${crop.sellPrice}c`, r.x + 42, r.y + 39);
    const b = buyStripRect(i);
    ctx.fillStyle = '#7fae4c'; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#fff'; ctx.font = `800 12px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('BUY +2', b.x + b.w / 2, b.y + 21);
    ctx.font = `700 11px ${FONT}`; ctx.fillText(`${crop.seedCost} coins`, b.x + b.w / 2, b.y + 38);
  });
  const w = waterCardRect(); const h = harvestCardRect();
  for (const [r, kind] of [[w, TOOL_WATER], [h, TOOL_HARVEST]]) {
    const selected = state.selectedTool.type === kind;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fillStyle = selected ? '#dceefb' : PALETTE.panel; ctx.fill();
    ctx.strokeStyle = selected ? '#3d8fd1' : PALETTE.panelEdge; ctx.lineWidth = selected ? 3 : 1.5; ctx.stroke();
  }
  drawWateringCan(ctx, w.x + 32, w.y + 28, 0.78);
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('WATER', w.x + 56, w.y + 24); ctx.font = `600 11px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('can · key W', w.x + 56, w.y + 41);
  drawHarvestBasket(ctx, h.x + 28, h.y + 30, 0.95);
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 13px ${FONT}`;
  ctx.fillText('HARVEST', h.x + 52, h.y + 24); ctx.font = `600 11px ${FONT}`; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('basket · key H', h.x + 52, h.y + 41);
  // Harvest inventory, always on screen
  const invY = harvestCardRect().y + 74;
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 16px ${FONT}`;
  ctx.fillText('HARVEST BASKET — PICKED', SIDEBAR.x, invY);
  CROP_LIST.forEach((crop, i) => {
    const y = invY + 24 + i * 30;
    roundRect(ctx, SIDEBAR.x, y - 18, SIDEBAR.width, 26, 6); ctx.fillStyle = PALETTE.panel; ctx.fill();
    ctx.fillStyle = crop.fruit; ctx.beginPath(); ctx.arc(SIDEBAR.x + 16, y - 5, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.ink; ctx.font = `700 13.5px ${FONT}`; ctx.textAlign = 'left';
    ctx.fillText(crop.name, SIDEBAR.x + 30, y);
    ctx.textAlign = 'right'; ctx.fillText(`x ${state.harvested[crop.id]}  (${state.harvested[crop.id] * crop.sellPrice}c)`, SIDEBAR.x + SIDEBAR.width - 8, y);
  });
  ctx.textAlign = 'left'; ctx.font = `700 14px ${FONT}`; ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`Total picked this season: ${state.totalHarvested}`, SIDEBAR.x, invY + 24 + 4 * 30 + 12);
}

function drawSleepBar(ctx, state) {
  roundRect(ctx, SLEEP_BAR.x, SLEEP_BAR.y, SLEEP_BAR.width, SLEEP_BAR.height, 10);
  ctx.fillStyle = PALETTE.panel; ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
  // Held tool, big and unmistakable
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText('IN HAND:', SLEEP_BAR.x + 16, SLEEP_BAR.y + 24);
  const tool = state.selectedTool;
  if (tool.type === TOOL_WATER) { drawWateringCan(ctx, SLEEP_BAR.x + 68, SLEEP_BAR.y + 80, 1.25); ctx.fillStyle = PALETTE.ink; ctx.font = `800 15px ${FONT}`; ctx.fillText('Watering Can', SLEEP_BAR.x + 104, SLEEP_BAR.y + 70); ctx.font = `600 13px ${FONT}`; ctx.fillStyle = PALETTE.muted; ctx.fillText(`tank ${state.waterTank}/100 — click a bed to water`, SLEEP_BAR.x + 104, SLEEP_BAR.y + 92); }
  else if (tool.type === TOOL_HARVEST) { drawHarvestBasket(ctx, SLEEP_BAR.x + 58, SLEEP_BAR.y + 78, 1.7); ctx.fillStyle = PALETTE.ink; ctx.font = `800 15px ${FONT}`; ctx.fillText('Harvest Basket', SLEEP_BAR.x + 104, SLEEP_BAR.y + 70); ctx.font = `600 13px ${FONT}`; ctx.fillStyle = PALETTE.muted; ctx.fillText('click a RIPE bed to pick it', SLEEP_BAR.x + 104, SLEEP_BAR.y + 92); }
  else { const crop = findCrop(tool.cropId); drawSeedPouch(ctx, SLEEP_BAR.x + 58, SLEEP_BAR.y + 78, 1.7, crop); ctx.fillStyle = PALETTE.ink; ctx.font = `800 15px ${FONT}`; ctx.fillText(`${crop.name} Seeds x${state.seeds[crop.id]}`, SLEEP_BAR.x + 104, SLEEP_BAR.y + 70); ctx.font = `600 13px ${FONT}`; ctx.fillStyle = PALETTE.muted; ctx.fillText('click an empty bed to plant', SLEEP_BAR.x + 104, SLEEP_BAR.y + 92); }
  ctx.fillStyle = PALETTE.ink; ctx.font = `600 14.5px ${FONT}`;
  wrapText(ctx, state.message, SLEEP_BAR.x + 16, SLEEP_BAR.y + 110, 545, 18);
  const b = sleepButtonRect();
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fillStyle = '#3b5a8a'; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 19px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('Sleep → Next Day', b.x + b.w / 2, b.y + 30);
  ctx.font = `600 12.5px ${FONT}`; ctx.fillText('(key N) — crops grow tonight', b.x + b.w / 2, b.y + 50);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(' '); let line = ''; let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line, x, yy); line = word; yy += lineHeight; } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function dimScreen(ctx) { ctx.fillStyle = 'rgba(24,32,18,0.62)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }

function drawTitleOverlay(ctx, state) {
  dimScreen(ctx);
  roundRect(ctx, 250, 150, 600, 440, 16); ctx.fillStyle = '#fffdf2'; ctx.fill();
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 46px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('Sunpatch Garden', VIEW.width / 2, 226);
  drawWateringCan(ctx, VIEW.width / 2 - 150, 286, 1.6); drawHarvestBasket(ctx, VIEW.width / 2 + 150, 286, 1.6);
  CROP_LIST.forEach((crop, i) => drawSeedPouch(ctx, VIEW.width / 2 - 66 + i * 44, 286, 1.1, crop));
  ctx.font = `600 17px ${FONT}`; ctx.fillStyle = PALETTE.ink;
  const lines = [
    'One spring, 28 days, 24 soil beds. Plant seeds, keep the soil',
    'watered so crops grow overnight, and pick them ripe for coins.',
    'Rain waters everything; hot sun dries beds out. Dry crops wilt,',
    'and ripe crops left too long will spoil — timing is the game.',
    'Keys 1-4 seeds · W watering can · H harvest basket · N next day',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 356 + i * 27));
  const b = startButtonRect();
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = '#5d8a35'; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 24px ${FONT}`;
  ctx.fillText('Start Gardening', b.x + b.w / 2, b.y + 40);
  void state;
}

function drawDawnOverlay(ctx, state) {
  dimScreen(ctx);
  const s = state.dawnSummary;
  roundRect(ctx, 300, 190, 500, 360, 16); ctx.fillStyle = '#fffdf2'; ctx.fill();
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 30px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText(`Dawn — Day ${state.day} of ${SEASON.days}`, VIEW.width / 2, 248);
  drawWeatherIcon(ctx, s.weather, VIEW.width / 2, 292, 16);
  ctx.font = `600 17px ${FONT}`;
  const lines = [
    `Yesterday was ${WEATHER_LABELS[s.weather]}.`,
    `${s.grew} crops grew overnight · ${s.ripened} ripened`,
    s.wilted ? `${s.wilted} crops are wilting — water them today!` : 'No crops wilting. The garden looks content.',
    s.withered ? `${s.withered} crops withered and were lost.` : '',
    `Today: ${WEATHER_LABELS[weatherForDay(state.forecast, state.day)]} · Water tank refilled to 100.`,
  ].filter(Boolean);
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 348 + i * 30));
  const b = dawnButtonRect();
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = '#5d8a35'; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 20px ${FONT}`;
  ctx.fillText('Begin Day', b.x + b.w / 2, b.y + 37);
}

function drawSeasonOverOverlay(ctx, state) {
  dimScreen(ctx);
  roundRect(ctx, 260, 130, 580, 520, 16); ctx.fillStyle = '#fffdf2'; ctx.fill();
  ctx.fillStyle = PALETTE.ink; ctx.font = `800 36px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('Season Over — Spring Done!', VIEW.width / 2, 196);
  ctx.font = `800 30px ${FONT}`; ctx.fillStyle = '#b35f14';
  ctx.fillText(`Final Score: ${state.finalScore} coins`, VIEW.width / 2, 252);
  ctx.fillStyle = PALETTE.ink; ctx.font = `600 18px ${FONT}`;
  const best = state.bestCropId ? findCrop(state.bestCropId) : null;
  const lines = [
    `Crops harvested all season: ${state.totalHarvested}`,
    `Coins earned from harvests: ${state.coinsEarned}`,
    best ? `Best crop: ${best.name} (${state.harvestByCrop[best.id] ?? 0} picked, ${best.sellPrice}c each)` : 'Best crop: none picked this season',
    '',
    ...CROP_LIST.map((crop) => `${crop.name}: ${state.harvested[crop.id]} picked`),
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 30));
  const b = restartButtonRect();
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fillStyle = '#5d8a35'; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `800 22px ${FONT}`;
  ctx.fillText('Restart — New Spring', b.x + b.w / 2, b.y + 39);
}

export function createGardenRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(state, frame) {
    ctx.fillStyle = PALETTE.page; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#476b32'; ctx.fillRect(0, 50, VIEW.width, VIEW.height - 50);
    ctx.fillStyle = '#f7efcd'; ctx.fillRect(0, 50, VIEW.width, 100);
    drawHeader(ctx, state);
    drawCalendar(ctx, state);
    for (let i = 0; i < state.beds.length; i += 1) drawBed(ctx, state, i, frame);
    drawSidebar(ctx, state);
    drawSleepBar(ctx, state);
    if (state.screen === 'title') drawTitleOverlay(ctx, state);
    else if (state.screen === 'dawn') drawDawnOverlay(ctx, state);
    else if (state.screen === 'over') drawSeasonOverOverlay(ctx, state);
  }
  return { draw };
}
