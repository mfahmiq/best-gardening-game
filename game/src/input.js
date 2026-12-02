// Mouse + keyboard: every click in the game, and every shortcut. The
// canvas is a fixed 1280x800 logical surface scaled by CSS, so client
// coordinates are mapped back through the canvas bounding box.

import {
  BASKET, END_DAY_BTN, MUTE_BTN, W, H, inside, plotAt, seedRowRect,
  harvestRowRect, toolRect,
} from './layout.js';
import { CROPS, CROP_BY_ID } from './crops.js';
import {
  buySeed, compostPlot, endDay, harvestPlot, plantSeed, refillCan,
  sellHarvest, waterPlot,
} from './garden.js';
import { setMuted, sfx } from './audio.js';

function toLogical(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((clientX - r.left) / r.width) * W,
    y: ((clientY - r.top) / r.height) * H,
  };
}

/** Apply the active tool to a plot and play its sound. */
function useToolOnPlot(state, idx) {
  if (state.tool === 'can') {
    state.message = waterPlot(state, idx);
    sfx.water();
  } else if (state.tool === 'hand') {
    const before = state.stats.harvested;
    state.message = harvestPlot(state, idx);
    if (state.stats.harvested > before) sfx.harvest();
    else sfx.error();
  } else {
    state.message = compostPlot(state, idx);
    sfx.click();
  }
}

/** One click (or drag step) at logical coordinates. */
export function handleClick(state, px, py) {
  if (inside(px, py, END_DAY_BTN)) {
    state.message = endDay(state);
    sfx.day();
    return;
  }
  if (inside(px, py, MUTE_BTN)) {
    state.muted = !state.muted;
    setMuted(state.muted);
    state.message = state.muted ? 'Sound off. Press M to turn it back on.' : 'Sound on.';
    return;
  }
  // Seed pouch rows: body selects, BUY button buys.
  for (let i = 0; i < CROPS.length; i++) {
    const r = seedRowRect(i);
    if (inside(px, py, r)) {
      const crop = CROPS[i];
      const buy = { x: r.x + r.w - 52, y: r.y + 16, w: 44, h: 28 };
      if (inside(px, py, buy)) {
        state.message = buySeed(state, crop.id);
        sfx.coin();
      } else if ((state.seeds[crop.id] ?? 0) > 0) {
        state.selectedSeed = crop.id;
        state.message = `${crop.name} selected — click an empty bed to plant it.`;
        sfx.click();
      } else {
        state.message = `No ${crop.name} seeds — click BUY to get one for ${crop.seedPrice} coins.`;
        sfx.error();
      }
      return;
    }
  }
  // Harvest basket rows: SELL button sells one.
  for (let i = 0; i < CROPS.length; i++) {
    const r = harvestRowRect(i);
    const sell = { x: r.x + r.w - 52, y: r.y + 7, w: 44, h: 26 };
    if (inside(px, py, sell)) {
      state.message = sellHarvest(state, CROPS[i].id);
      sfx.coin();
      return;
    }
  }
  // Sell-all button.
  const sellAll = { x: BASKET.x + 8, y: BASKET.y + 108 + 8 * 44 + 6, w: BASKET.w - 16, h: 32 };
  if (inside(px, py, sellAll)) {
    state.message = sellHarvest(state, 'all');
    sfx.coin();
    return;
  }
  // Tool buttons.
  const tools = ['can', 'hand', 'compost'];
  for (let i = 0; i < 3; i++) {
    if (inside(px, py, toolRect(i))) {
      state.tool = tools[i];
      state.message = tools[i] === 'can'
        ? 'Watering can in hand — click a bed to pour.'
        : tools[i] === 'hand'
          ? 'Harvest hand ready — click a ripe crop to pick it.'
          : 'Compost in hand — click a planted bed to feed it (2c).';
      sfx.click();
      return;
    }
  }
  // Well refill button.
  const well = { x: BASKET.x + 8, y: BASKET.y + 518 + 64 + 10, w: BASKET.w - 16, h: 28 };
  if (inside(px, py, well)) {
    state.message = refillCan(state);
    sfx.water();
    return;
  }
  // A bed: plant with the selected seed, or use the active tool.
  const idx = plotAt(px, py);
  if (idx >= 0) {
    const plot = state.plots[idx];
    if (!plot.crop && state.tool === 'can' && (state.seeds[state.selectedSeed] ?? 0) > 0) {
      state.message = plantSeed(state, idx);
      sfx.plant();
    } else {
      useToolOnPlot(state, idx);
    }
  }
}

/** Wire the canvas and the keyboard to one game state. */
export function attachInput(canvas, state) {
  const move = (e) => {
    const p = toLogical(canvas, e.clientX, e.clientY);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.overPlot = plotAt(p.x, p.y);
    if (state.mouse.down && state.tool === 'can') {
      const idx = plotAt(p.x, p.y);
      if (idx >= 0 && state._lastWatered !== idx) {
        state._lastWatered = idx;
        state.message = waterPlot(state, idx);
        sfx.water();
      }
    }
  };
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(canvas, e.clientX, e.clientY);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.down = true;
    state._lastWatered = -1;
    handleClick(state, p.x, p.y);
  });
  window.addEventListener('mouseup', () => {
    state.mouse.down = false;
    state._lastWatered = -1;
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouse.overPlot = -1;
  });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '8') {
      const crop = CROPS[Number(k) - 1];
      if ((state.seeds[crop.id] ?? 0) > 0) {
        state.selectedSeed = crop.id;
        state.message = `${crop.name} selected — click an empty bed to plant it.`;
      } else {
        state.message = `No ${crop.name} seeds — buy one from the pouch first.`;
        sfx.error();
      }
    } else if (k === 'b') {
      state.message = buySeed(state, state.selectedSeed);
      sfx.coin();
    } else if (k === 'w') {
      state.tool = 'can';
      state.message = 'Watering can in hand — click a bed to pour.';
    } else if (k === 'h') {
      state.tool = 'hand';
      state.message = 'Harvest hand ready — click a ripe crop to pick it.';
    } else if (k === 'c') {
      state.tool = 'compost';
      state.message = 'Compost in hand — click a planted bed to feed it (2c).';
    } else if (k === 'r') {
      state.message = refillCan(state);
      sfx.water();
    } else if (k === 'm') {
      state.muted = !state.muted;
      setMuted(state.muted);
      state.message = state.muted ? 'Sound off.' : 'Sound on.';
    } else if (k === ' ' || k === 'enter') {
      e.preventDefault();
      state.message = endDay(state);
      sfx.day();
    }
  });
}
