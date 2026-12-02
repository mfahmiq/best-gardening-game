// Garden rules: planting, watering, composting, harvesting, selling and the
// end-of-day cycle. Water and soil carry between days; a dry bed does not
// grow; a season's own crops grow and sell for 1.5x.

import { CROP_BY_ID, seasonOf } from './crops.js';
import { rollMarket, stageOf } from './state.js';

export const COMPOST_PRICE = 2;

/** Plant the selected seed in a plot. Returns a message for the footer. */
export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  const crop = CROP_BY_ID[state.selectedSeed];
  if (!crop) return 'Pick a seed from the pouch first.';
  if (plot.crop) return 'That bed is already planted — harvest it first.';
  if ((state.seeds[crop.id] ?? 0) <= 0) return `${crop.name} seeds are out — buy more from the pouch.`;
  state.seeds[crop.id]--;
  plot.crop = crop.id;
  plot.growth = 0;
  state.stats.planted++;
  return `${crop.name} planted. Keep it watered and it will be ready in about ${crop.growDays} watered days.`;
}

/** Pour the can on a plot. Returns a message. */
export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.can <= 0) return 'The can is empty — click the well to refill it.';
  state.can--;
  plot.moisture = Math.min(1, plot.moisture + 0.45);
  state.stats.watered++;
  if (!plot.crop) return 'Watered bare soil. Plant a seed here and it will drink it up.';
  if (stageOf(plot) === 4) return 'Watered a ripe crop — it is ready to pick with the hand tool.';
  return `Watered the ${CROP_BY_ID[plot.crop].name}. Moisture carries into tomorrow.`;
}

/** Spread compost on a plot (costs coins, boosts growth 1.5x until harvest). */
export function compostPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.compostStock <= 0) return 'Out of compost — a fresh sack arrives each morning.';
  if (!plot.crop) return 'Compost feeds a planted crop — plant a seed here first.';
  if (plot.compost) return 'This bed is already composted.';
  if (state.coins < COMPOST_PRICE) return 'Not enough coins for compost.';
  state.coins -= COMPOST_PRICE;
  state.compostStock--;
  plot.compost = true;
  return 'Compost worked in — this crop will grow half again as fast.';
}

/** Pick a ripe crop into the harvest basket. Returns a message. */
export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot.crop) return 'Nothing to pick here — plant a seed first.';
  if (stageOf(plot) < 4) {
    const crop = CROP_BY_ID[plot.crop];
    return `${crop.name} is not ripe yet — ${Math.ceil((1 - plot.growth) * crop.growDays)} watered day(s) to go.`;
  }
  const crop = CROP_BY_ID[plot.crop];
  state.harvest[crop.id]++;
  state.stats.harvested++;
  plot.crop = null;
  plot.growth = 0;
  plot.compost = false;
  return `${crop.name} harvested! Sell it from the basket — ${state.prices[crop.id]} coins today.`;
}

/** Buy one seed of a crop. Returns a message. */
export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return '';
  if (state.coins < crop.seedPrice) return `Not enough coins for ${crop.name} seeds (${crop.seedPrice}c). Sell a harvest first.`;
  state.coins -= crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  state.selectedSeed = cropId;
  return `Bought a ${crop.name} seed. Click a bed to plant it.`;
}

/** Sell harvested crops: one crop, or 'all'. Returns a message. */
export function sellHarvest(state, cropId) {
  const sellOne = (id) => {
    if ((state.harvest[id] ?? 0) <= 0) return 0;
    const gain = state.prices[id];
    state.harvest[id]--;
    state.coins += gain;
    state.seasonCoins += gain;
    state.stats.earned += gain;
    return gain;
  };
  if (cropId === 'all') {
    let total = 0;
    let count = 0;
    for (const id of Object.keys(state.harvest)) {
      while ((state.harvest[id] ?? 0) > 0) {
        total += sellOne(id);
        count++;
      }
    }
    if (count === 0) return 'The basket is empty — harvest something first.';
    return `Sold ${count} harvest(s) for ${total} coins at the market stall.`;
  }
  const crop = CROP_BY_ID[cropId];
  const gain = sellOne(cropId);
  if (gain === 0) return `No ${crop.name} in the basket to sell.`;
  return `Sold a ${crop.name} for ${gain} coins.`;
}

/** Refill the watering can at the well (free, instant). */
export function refillCan(state) {
  if (state.can >= state.canMax) return 'The can is already full.';
  state.can = state.canMax;
  return 'Can refilled at the well — 10 pours ready.';
}

/**
 * End the day: crops grow on wet soil, soil dries a little, rain soaks the
 * beds, the season may turn, and the market rolls fresh prices. Returns a
 * one-line summary shown in the footer and the day-summary panel.
 */
export function endDay(state) {
  const seasonBefore = seasonOf(state.day);
  let grew = 0;
  let ripened = 0;
  for (const plot of state.plots) {
    if (!plot.crop) {
      plot.moisture = Math.max(0, plot.moisture - 0.08);
      continue;
    }
    const crop = CROP_BY_ID[plot.crop];
    const wet = plot.moisture > 0.2;
    if (wet) {
      const was = stageOf(plot);
      let rate = 1 / crop.growDays;
      if (crop.season === seasonBefore) rate *= 1.5;
      if (plot.compost) rate *= 1.5;
      plot.growth = Math.min(1, plot.growth + rate);
      grew++;
      if (was < 4 && stageOf(plot) === 4) ripened++;
    }
    plot.moisture = Math.max(0, plot.moisture - 0.28);
  }
  state.day++;
  const seasonNow = seasonOf(state.day);
  rollMarket(state);
  state.compostStock = Math.min(6, state.compostStock + 1);
  if (state.weather === 'rain') {
    for (const plot of state.plots) plot.moisture = 1;
  }
  let summary = `Day ${state.day - 1} done: ${grew} crop(s) grew${ripened ? `, ${ripened} ripened` : ''}.`;
  if (state.weather === 'rain') summary += ' Overnight rain soaked every bed.';
  else if (state.weather === 'sun') summary += ' A sunny day ahead — keep the beds damp.';
  else summary += ' A cloudy day ahead.';
  if (seasonNow !== seasonBefore) {
    summary += ` ${seasonNow} begins! ${seasonNow} crops grow and sell for 1.5x.`;
    const met = state.seasonCoins >= state.seasonGoal;
    summary += met
      ? ` Season goal met (${state.seasonCoins}c earned)!`
      : ` Season goal was ${state.seasonGoal}c — you earned ${state.seasonCoins}c.`;
    state.seasonCoins = 0;
  }
  state.daySummary = summary;
  state.message = summary;
  return summary;
}
