// Game state: what a Sunward Allotment save is, and how a fresh one starts.
// Pure data — garden.js mutates it, render.js reads it, nothing else.

import { CROPS, seasonOf } from './crops.js';

/** A mulberry32 seeded RNG, so screenshot staging is reproducible. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One empty bed: no crop, dry-ish soil, no compost. */
export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0.35, compost: false };
}

/** A fresh game: 40 coins, a starter pouch, 12 empty beds, Spring day 1. */
export function newGame(seed = 20261201) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    day: 1,
    coins: 40,
    seasonCoins: 0,
    seasonGoal: 120,
    can: 10,
    canMax: 10,
    compostStock: 4,
    seeds: { starberry: 3, cloudbean: 3, goldcarrot: 2, embertomato: 0, sunnycorn: 0, violetkale: 0, moonmelon: 0, honeypumpkin: 0 },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    plots: Array.from({ length: 12 }, () => emptyPlot()),
    tool: 'can',
    selectedSeed: 'cloudbean',
    weather: 'sun',
    demand: 'embertomato',
    prices: Object.fromEntries(CROPS.map((c) => [c.id, c.sellBase])),
    message: 'Welcome to Sunward Allotment! Pick a seed, click a bed to plant, then water it with the can.',
    muted: false,
    mouse: { x: 640, y: 400, down: false, overPlot: -1 },
    daySummary: null,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0 },
  };
  rollMarket(state);
  return state;
}

/** Roll today's weather and market prices (called at day start). */
export function rollMarket(state) {
  const r = state.rng();
  state.weather = r < 0.25 ? 'rain' : r < 0.6 ? 'cloud' : 'sun';
  state.demand = CROPS[Math.floor(state.rng() * CROPS.length)].id;
  for (const c of CROPS) {
    let p = c.sellBase * (0.8 + state.rng() * 0.5);
    if (c.id === state.demand) p *= 1.6;
    if (c.season === seasonOf(state.day)) p *= 1.5;
    state.prices[c.id] = Math.max(1, Math.round(p));
  }
}

/** Growth stage of a plot: 0 empty, 1 seed, 2 sprout, 3 growing, 4 mature. */
export function stageOf(plot) {
  if (!plot.crop) return 0;
  if (plot.growth >= 1) return 4;
  if (plot.growth >= 0.5) return 3;
  if (plot.growth >= 0.22) return 2;
  return 1;
}

export const STAGE_NAMES = ['', 'Seed', 'Sprout', 'Growing', 'Ready!'];
