// Deterministic screenshot staging: ?shot=start|growth|harvest|autumn puts
// the game into a fixed, hand-chosen state so the screenshots are real
// renders of the game's own code at the moments the brief asks for — beds
// with crops at several growth stages, the watering can in hand, both
// inventories stocked, and the season calendar on screen. Nothing here is
// a mock: the same state, rules and renderer run in normal play.

import { newGame, rollMarket } from './state.js';
import { CROPS, seasonOf } from './crops.js';

/** Plant a crop in a plot at an exact growth stage and moisture. */
function setPlot(state, idx, crop, growth, moisture, compost = false) {
  state.plots[idx] = { crop, growth, moisture, compost };
}

/** Where the watering can rests in each shot (over a bed, mid-pour). */
const SHOT_MOUSE = {
  start: { x: 560, y: 300 },
  growth: { x: 750, y: 500 },
  harvest: { x: 560, y: 500 },
  autumn: { x: 940, y: 300 },
};

export const SHOT_NAMES = ['start', 'growth', 'harvest', 'autumn'];

/**
 * Stage one named shot and return the state. Each shot is a different day
 * and season so the four screenshots together show visible growth.
 */
export function stageShot(name, seed = 20261201) {
  const state = newGame(seed);
  state.tool = 'can';
  const m = SHOT_MOUSE[name] ?? SHOT_MOUSE.start;
  state.mouse.x = m.x;
  state.mouse.y = m.y;
  state.mouse.down = true;

  if (name === 'start') {
    // Spring day 1: first plantings, every early stage on show.
    state.day = 1;
    state.weather = 'sun';
    state.demand = 'cloudbean';
    setPlot(state, 0, 'cloudbean', 0.05, 0.9);
    setPlot(state, 1, 'starberry', 0.3, 0.85);
    setPlot(state, 2, 'cloudbean', 0.6, 0.7);
    setPlot(state, 3, 'goldcarrot', 0.1, 0.9);
    setPlot(state, 4, 'starberry', 0.55, 0.6);
    setPlot(state, 5, 'cloudbean', 0.05, 0.4);
    state.seeds = { starberry: 4, cloudbean: 5, goldcarrot: 3, embertomato: 2, sunnycorn: 1, violetkale: 0, moonmelon: 0, honeypumpkin: 0 };
    state.message = 'Spring, day 1 — the first seeds are in. Water every bed and watch them sprout.';
  } else if (name === 'growth') {
    // Spring day 4: beds at every stage, two crops ripe.
    state.day = 4;
    state.weather = 'cloud';
    state.demand = 'starberry';
    setPlot(state, 0, 'cloudbean', 1, 0.75);
    setPlot(state, 1, 'starberry', 1, 0.6);
    setPlot(state, 2, 'embertomato', 0.65, 0.8, true);
    setPlot(state, 3, 'goldcarrot', 0.85, 0.5);
    setPlot(state, 4, 'sunnycorn', 0.45, 0.9);
    setPlot(state, 5, 'cloudbean', 0.3, 0.35);
    setPlot(state, 6, 'starberry', 0.6, 0.7);
    setPlot(state, 8, 'embertomato', 0.2, 0.85);
    state.seeds = { starberry: 2, cloudbean: 3, goldcarrot: 2, embertomato: 3, sunnycorn: 2, violetkale: 0, moonmelon: 1, honeypumpkin: 0 };
    state.harvest = { starberry: 2, cloudbean: 1, goldcarrot: 0, embertomato: 0, sunnycorn: 0, violetkale: 0, moonmelon: 0, honeypumpkin: 0 };
    state.coins = 57;
    state.message = 'Spring, day 4 — starberries are ripe! Pick them with the hand tool, then sell.';
  } else if (name === 'harvest') {
    // Summer day 13: the summer beds in full fruit, basket full, market hot.
    state.day = 13;
    state.weather = 'sun';
    state.demand = 'embertomato';
    setPlot(state, 0, 'embertomato', 1, 0.7);
    setPlot(state, 1, 'sunnycorn', 1, 0.65);
    setPlot(state, 2, 'embertomato', 1, 0.8, true);
    setPlot(state, 3, 'sunnycorn', 0.75, 0.9);
    setPlot(state, 4, 'starberry', 1, 0.5);
    setPlot(state, 5, 'cloudbean', 0.9, 0.6);
    setPlot(state, 6, 'embertomato', 0.4, 0.85);
    setPlot(state, 7, 'sunnycorn', 0.25, 0.7);
    setPlot(state, 9, 'goldcarrot', 0.6, 0.75);
    state.seeds = { starberry: 1, cloudbean: 2, goldcarrot: 1, embertomato: 4, sunnycorn: 3, violetkale: 1, moonmelon: 0, honeypumpkin: 0 };
    state.harvest = { starberry: 4, cloudbean: 3, goldcarrot: 2, embertomato: 5, sunnycorn: 1, violetkale: 0, moonmelon: 0, honeypumpkin: 0 };
    state.coins = 96;
    state.seasonCoins = 88;
    state.message = 'Summer, day 13 — the market craves Ember Tomatoes. Sell the basket before prices turn!';
  } else if (name === 'autumn') {
    // Autumn day 21: long-season crops paying off, pumpkins nearly there.
    state.day = 21;
    state.weather = 'rain';
    state.demand = 'honeypumpkin';
    setPlot(state, 0, 'honeypumpkin', 0.85, 1, true);
    setPlot(state, 1, 'moonmelon', 1, 1);
    setPlot(state, 2, 'goldcarrot', 1, 1);
    setPlot(state, 3, 'honeypumpkin', 0.6, 1);
    setPlot(state, 4, 'moonmelon', 0.7, 1);
    setPlot(state, 5, 'violetkale', 0.5, 0.9);
    setPlot(state, 6, 'goldcarrot', 0.3, 1);
    setPlot(state, 8, 'moonmelon', 0.15, 0.95);
    state.seeds = { starberry: 0, cloudbean: 1, goldcarrot: 3, embertomato: 0, sunnycorn: 0, violetkale: 2, moonmelon: 2, honeypumpkin: 1 };
    state.harvest = { starberry: 1, cloudbean: 0, goldcarrot: 4, embertomato: 2, sunnycorn: 3, violetkale: 0, moonmelon: 2, honeypumpkin: 0 };
    state.coins = 142;
    state.seasonCoins = 64;
    state.message = 'Autumn, day 21 — overnight rain soaked every bed. The Honey Pumpkins are almost ready.';
  }

  // Market prices: roll once, then pin the shot's weather and demand and
  // price every crop honestly from its base (demand x1.6, season x1.5).
  rollMarket(state);
  state.weather = name === 'start' ? 'sun' : name === 'growth' ? 'cloud' : name === 'harvest' ? 'sun' : 'rain';
  state.demand = name === 'start' ? 'cloudbean' : name === 'growth' ? 'starberry' : name === 'harvest' ? 'embertomato' : 'honeypumpkin';
  const season = seasonOf(state.day);
  for (const crop of CROPS) {
    let p = crop.sellBase;
    if (crop.id === state.demand) p *= 1.6;
    if (crop.season === season) p *= 1.5;
    state.prices[crop.id] = Math.round(p);
  }
  return state;
}
