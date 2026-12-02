// Everything the player sees: the header, the season calendar strip, the
// seed pouch, the twelve beds, the harvest basket, the tools and the cursor
// (the watering can, visibly in hand). All drawing is plain canvas 2D, no
// images, no network — every plant is drawn from its crop's own shape.

import {
  BASKET, BED, BEDS, CAL, CAL_CELL, END_DAY_BTN, FOOTER, HEADER, MUTE_BTN,
  POUCH, SEED_ROW, TOOL_BTN, W, H, bedRect, harvestRowRect, inside, seedRowRect,
  toolRect,
} from './layout.js';
import { CROPS, CROP_BY_ID, SEASONS, SEASON_BONUS_CROPS, SEASON_COLORS, dayInSeason, seasonOf } from './crops.js';
import { STAGE_NAMES, stageOf } from './state.js';

const INK = '#3b2a1a';
const PANEL = '#fff8e7';
const PANEL_EDGE = '#c98f4e';
const TERRA = '#b45309';
const TERRA_DARK = '#8c3f06';
const SAGE = '#7fae6a';

// ---------------------------------------------------------------- helpers

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sparkle(ctx, x, y, r, t) {
  const a = 0.5 + 0.5 * Math.sin(t / 300 + x);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- plants

/** Draw one crop at a growth stage, centred at (x, y) — the soil line. */
export function drawPlant(ctx, crop, stage, x, y, s, t) {
  const leafC = crop.leaf;
  const fruitC = crop.fruit;
  if (stage === 1) {
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.arc(x - 5 * s, y - 2 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5 * s, y - 2 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.ellipse(x, y, 12 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (stage === 2) {
    ctx.strokeStyle = leafC; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 14 * s); ctx.stroke();
    leaf(ctx, x, y - 12 * s, 14 * s, -0.7, leafC);
    leaf(ctx, x, y - 12 * s, 14 * s, 0.7, leafC);
    return;
  }
  const tall = crop.shape === 'corn' ? 1.7 : 1;
  const h = 34 * s * tall;
  ctx.strokeStyle = leafC; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
  leaf(ctx, x, y - h * 0.45, 20 * s, -0.8, leafC);
  leaf(ctx, x, y - h * 0.6, 20 * s, 0.8, leafC);
  leaf(ctx, x, y - h * 0.8, 16 * s, -0.4, leafC);
  leaf(ctx, x, y - h * 0.8, 16 * s, 0.4, leafC);
  if (stage === 3) {
    ctx.fillStyle = fruitC;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(x - 8 * s, y - h * 0.55, 3.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 8 * s, y - h * 0.7, 3.5 * s, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  // Stage 4: mature — the fruit itself, shaped per crop.
  ctx.fillStyle = fruitC;
  if (crop.shape === 'tomato') {
    for (const [dx, dy, r] of [[-12, -h * 0.55, 7], [10, -h * 0.75, 8], [0, -h * 0.4, 6]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8a80';
      ctx.beginPath(); ctx.arc(x + dx * s - 2 * s, y + dy * s - 2 * s, 2 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fruitC;
    }
  } else if (crop.shape === 'corn') {
    ctx.fillStyle = '#ffd60a';
    rr(ctx, x - 6 * s, y - h - 6 * s, 12 * s, 26 * s, 6 * s); ctx.fill();
    ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 1 * s;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x - 6 * s, y - h + i * 7 * s); ctx.lineTo(x + 6 * s, y - h + i * 7 * s); ctx.stroke(); }
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(x, y - h - 8 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (crop.shape === 'carrot') {
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath(); ctx.moveTo(x - 7 * s, y - 6 * s); ctx.lineTo(x + 7 * s, y - 6 * s); ctx.lineTo(x, y + 8 * s); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2f8f3a'; ctx.lineWidth = 2 * s;
    for (const dx of [-4, 0, 4]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - 6 * s); ctx.lineTo(x + dx * s * 1.6, y - 16 * s); ctx.stroke(); }
  } else if (crop.shape === 'berry') {
    for (const [dx, dy] of [[-10, -h * 0.5], [8, -h * 0.65], [0, -h * 0.85], [12, -h * 0.4], [-4, -h * 0.35]]) {
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, 5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e0b0ff';
      ctx.beginPath(); ctx.arc(x + dx * s - 1.5 * s, y + dy * s - 1.5 * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = fruitC;
    }
  } else if (crop.shape === 'bean') {
    ctx.strokeStyle = fruitC; ctx.lineWidth = 4 * s; ctx.lineCap = 'round';
    for (const [dx, dy] of [[-10, -h * 0.5], [9, -h * 0.7], [0, -h * 0.85]]) {
      ctx.beginPath(); ctx.moveTo(x + dx * s, y + dy * s); ctx.lineTo(x + dx * s, y + (dy + 12) * s); ctx.stroke();
    }
  } else if (crop.shape === 'kale') {
    ctx.fillStyle = fruitC;
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.45;
      leaf(ctx, x, y - h * 0.5, 22 * s, a, i % 2 ? leafC : fruitC);
    }
  } else if (crop.shape === 'melon') {
    ctx.fillStyle = fruitC;
    ctx.beginPath(); ctx.ellipse(x, y - 10 * s, 16 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2f7d4f'; ctx.lineWidth = 1.5 * s;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 8 * s, y - 21 * s); ctx.quadraticCurveTo(x + i * 10 * s, y - 10 * s, x + i * 8 * s, y + 1 * s); ctx.stroke(); }
  } else if (crop.shape === 'pumpkin') {
    ctx.fillStyle = fruitC;
    ctx.beginPath(); ctx.ellipse(x, y - 12 * s, 18 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d35400'; ctx.lineWidth = 1.5 * s;
    for (const dx of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(x + dx * s, y - 25 * s); ctx.quadraticCurveTo(x + dx * s, y - 12 * s, x + dx * s, y + 1 * s); ctx.stroke(); }
    ctx.strokeStyle = leafC; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(x, y - 24 * s); ctx.quadraticCurveTo(x + 4 * s, y - 32 * s, x + 10 * s, y - 30 * s); ctx.stroke();
  }
  sparkle(ctx, x + 18 * s, y - h - 4 * s, 5 * s, t);
  sparkle(ctx, x - 20 * s, y - h * 0.4, 4 * s, t + 700);
}

/** A small watering can, drawn at (x, y) — the tool in the player's hand. */
export function drawCan(ctx, x, y, s, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  ctx.fillStyle = '#4a90d9';
  rr(ctx, -14 * s, -10 * s, 26 * s, 18 * s, 5 * s); ctx.fill();
  ctx.fillStyle = '#3574b8';
  ctx.fillRect(-14 * s, 4 * s, 26 * s, 4 * s);
  ctx.strokeStyle = '#3574b8'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(10 * s, -6 * s); ctx.lineTo(24 * s, 2 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14 * s, -6 * s); ctx.quadraticCurveTo(-24 * s, -12 * s, -20 * s, -18 * s); ctx.stroke();
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath(); ctx.arc(-6 * s, -4 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
  if (pouring) {
    ctx.fillStyle = '#6ec1ff';
    for (let i = 0; i < 3; i++) {
      const dy = 10 * s + ((i * 7) % 18) * s;
      ctx.beginPath(); ctx.arc(26 * s + i * 3 * s, dy, 2.2 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- sections

function drawHeader(ctx, state) {
  ctx.fillStyle = TERRA;
  ctx.fillRect(HEADER.x, HEADER.y, HEADER.w, HEADER.h);
  ctx.fillStyle = TERRA_DARK;
  ctx.fillRect(HEADER.x, HEADER.y + HEADER.h - 4, HEADER.w, 4);
  text(ctx, '☀ Sunward Allotment', 16, 36, 26, '#fff8e7', '800');
  text(ctx, `Day ${state.day}  •  ${seasonOf(state.day)} ${dayInSeason(state.day)}/10`, 300, 35, 18, '#ffe8c2');
  text(ctx, `◉ ${state.coins} coins`, 560, 35, 18, '#ffd60a', '800');
  text(ctx, `Season goal ${state.seasonCoins}/${state.seasonGoal}c`, 700, 35, 15, '#ffe8c2');
  const wIcon = state.weather === 'rain' ? '🌧 Rain' : state.weather === 'cloud' ? '☁ Cloud' : '☀ Sunny';
  text(ctx, wIcon, 900, 35, 16, '#fff8e7');
  ctx.fillStyle = state.muted ? '#8a7a68' : PANEL;
  rr(ctx, MUTE_BTN.x, MUTE_BTN.y, MUTE_BTN.w, MUTE_BTN.h, 8); ctx.fill();
  text(ctx, state.muted ? '🔇' : '🔊', MUTE_BTN.x + 20, MUTE_BTN.y + 24, 16, INK, '700', 'center');
  ctx.fillStyle = '#ffd60a';
  rr(ctx, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 8); ctx.fill();
  ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; rr(ctx, END_DAY_BTN.x, END_DAY_BTN.y, END_DAY_BTN.w, END_DAY_BTN.h, 8); ctx.stroke();
  text(ctx, 'End Day ⏎', END_DAY_BTN.x + END_DAY_BTN.w / 2, END_DAY_BTN.y + 23, 16, INK, '800', 'center');
}

function drawCalendar(ctx, state) {
  ctx.fillStyle = PANEL;
  rr(ctx, CAL.x, CAL.y, CAL.w, CAL.h, 10); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2; rr(ctx, CAL.x, CAL.y, CAL.w, CAL.h, 10); ctx.stroke();
  text(ctx, 'SEASON CALENDAR', CAL.x + 10, CAL.y + 18, 11, TERRA, '800');
  const startX = CAL.x + 130;
  for (let s = 0; s < 4; s++) {
    const season = SEASONS[s];
    const gx = startX + s * (10 * (CAL_CELL.w + CAL_CELL.gap) + 26);
    text(ctx, season, gx, CAL.y + 13, 10, SEASON_COLORS[season], '800');
    for (let d = 0; d < 10; d++) {
      const dayNum = s * 10 + d + 1;
      const cx = gx + d * (CAL_CELL.w + CAL_CELL.gap);
      const cy = CAL.y + 18;
      const past = dayNum < state.day;
      const today = dayNum === state.day;
      ctx.fillStyle = past ? '#e8dcc8' : SEASON_COLORS[season];
      ctx.globalAlpha = past ? 0.55 : today ? 1 : 0.85;
      rr(ctx, cx, cy, CAL_CELL.w, CAL_CELL.h, 5); ctx.fill();
      ctx.globalAlpha = 1;
      if (today) {
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3;
        rr(ctx, cx - 1, cy - 1, CAL_CELL.w + 2, CAL_CELL.h + 2, 6); ctx.stroke();
      }
      text(ctx, String(d + 1), cx + CAL_CELL.w / 2, cy + 16, 11, past ? '#8a7a68' : '#fff', '700', 'center');
    }
  }
  const bonus = SEASON_BONUS_CROPS[seasonOf(state.day)].map((id) => CROP_BY_ID[id].name).join(', ');
  text(ctx, `Today: ${seasonOf(state.day)} bonus — ${bonus} grow & sell 1.5×`, CAL.x + 130, CAL.y + 43, 11, INK);
}

function drawPouch(ctx, state) {
  ctx.fillStyle = PANEL;
  rr(ctx, POUCH.x, POUCH.y, POUCH.w, POUCH.h, 12); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2; rr(ctx, POUCH.x, POUCH.y, POUCH.w, POUCH.h, 12); ctx.stroke();
  text(ctx, '🌱 SEED POUCH', POUCH.x + 12, POUCH.y + 22, 15, TERRA, '800');
  text(ctx, 'Click a seed, then a bed', POUCH.x + 12, POUCH.y + 40, 11, '#8a7a68');
  CROPS.forEach((crop, i) => {
    const r = seedRowRect(i);
    const count = state.seeds[crop.id] ?? 0;
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9b0' : count > 0 ? '#fdf3d8' : '#f0e8d8';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#b45309'; ctx.lineWidth = 2.5; rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
    drawPlant(ctx, crop, 3, r.x + 26, r.y + 46, 0.55, 0);
    text(ctx, crop.name, r.x + 48, r.y + 22, 14, INK, '700');
    text(ctx, `×${count}   ${crop.growDays}d   ${crop.seedPrice}c`, r.x + 48, r.y + 40, 12, count > 0 ? INK : '#a08a70');
    ctx.fillStyle = SEASON_COLORS[crop.season];
    ctx.beginPath(); ctx.arc(r.x + 48, r.y + 52, 4, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.season, r.x + 58, r.y + 56, 10, '#8a7a68');
    ctx.fillStyle = state.coins >= crop.seedPrice ? TERRA : '#a08a70';
    rr(ctx, r.x + r.w - 52, r.y + 16, 44, 28, 7); ctx.fill();
    text(ctx, 'BUY', r.x + r.w - 30, r.y + 35, 12, '#fff', '800', 'center');
  });
  text(ctx, 'Keys 1–8 pick a seed · B buys', POUCH.x + 12, POUCH.y + POUCH.h - 12, 11, '#8a7a68');
}

function drawBeds(ctx, state, t) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c;
      const plot = state.plots[idx];
      const b = bedRect(c, r);
      const hover = state.mouse.overPlot === idx;
      // Soil: darker and bluer the wetter it is.
      const wet = plot.moisture;
      const soilR = Math.round(176 - wet * 90);
      const soilG = Math.round(137 - wet * 62);
      const soilB = Math.round(84 - wet * 18);
      ctx.fillStyle = `rgb(${soilR},${soilG},${soilB})`;
      rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
      ctx.strokeStyle = hover ? '#ffd60a' : '#8a5a2b';
      ctx.lineWidth = hover ? 3.5 : 2;
      rr(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2;
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + f * (b.h / 4)); ctx.lineTo(b.x + b.w - 10, b.y + f * (b.h / 4)); ctx.stroke();
      }
      // Moisture bar.
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      rr(ctx, b.x + 12, b.y + b.h - 26, b.w - 24, 8, 4); ctx.fill();
      ctx.fillStyle = '#4a90d9';
      rr(ctx, b.x + 12, b.y + b.h - 26, (b.w - 24) * plot.moisture, 8, 4); ctx.fill();
      text(ctx, '💧', b.x + 14, b.y + b.h - 30, 11, '#fff');
      const stage = stageOf(plot);
      if (plot.crop) {
        const crop = CROP_BY_ID[plot.crop];
        drawPlant(ctx, crop, stage, b.x + b.w / 2, b.y + b.h - 52, 1.5, t + idx * 200);
        text(ctx, STAGE_NAMES[stage], b.x + b.w / 2, b.y + 20, 12, stage === 4 ? '#ffd60a' : '#fff8e7', '800', 'center');
        if (stage === 4) {
          ctx.fillStyle = '#ffd60a';
          rr(ctx, b.x + b.w / 2 - 34, b.y + 28, 68, 20, 10); ctx.fill();
          text(ctx, 'READY ✓', b.x + b.w / 2, b.y + 43, 12, INK, '800', 'center');
        } else {
          const pct = Math.round(plot.growth * 100);
          text(ctx, `${crop.name} · ${pct}%`, b.x + b.w / 2, b.y + 40, 11, '#fff8e7', '700', 'center');
        }
        if (plot.compost) text(ctx, '✦ compost', b.x + b.w - 10, b.y + 20, 10, '#ffe9b0', '700', 'right');
      } else {
        text(ctx, 'empty bed', b.x + b.w / 2, b.y + b.h / 2 - 6, 13, 'rgba(255,248,231,0.75)', '700', 'center');
        text(ctx, 'plant a seed', b.x + b.w / 2, b.y + b.h / 2 + 12, 11, 'rgba(255,248,231,0.6)', '400', 'center');
      }
      if (plot.moisture <= 0.2 && plot.crop && stage < 4) {
        text(ctx, 'thirsty!', b.x + b.w / 2, b.y + b.h - 36, 11, '#ffb703', '800', 'center');
      }
    }
  }
}

function drawBasket(ctx, state) {
  ctx.fillStyle = PANEL;
  rr(ctx, BASKET.x, BASKET.y, BASKET.w, BASKET.h, 12); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2; rr(ctx, BASKET.x, BASKET.y, BASKET.w, BASKET.h, 12); ctx.stroke();
  text(ctx, '🧺 HARVEST BASKET', BASKET.x + 12, BASKET.y + 22, 15, TERRA, '800');
  const demandCrop = CROP_BY_ID[state.demand];
  ctx.fillStyle = '#ffe9b0';
  rr(ctx, BASKET.x + 8, BASKET.y + 32, BASKET.w - 16, 34, 8); ctx.fill();
  text(ctx, `★ Market craves ${demandCrop.name} ×1.6`, BASKET.x + 16, BASKET.y + 54, 13, INK, '700');
  text(ctx, `Weather: ${state.weather === 'rain' ? '🌧 rain waters all beds' : state.weather === 'cloud' ? '☁ cloudy, soil holds' : '☀ sunny, beds dry fast'}`, BASKET.x + 12, BASKET.y + 84, 11, '#8a7a68');
  text(ctx, 'Click SELL to cash in a harvest', BASKET.x + 12, BASKET.y + 100, 11, '#8a7a68');
  let total = 0;
  CROPS.forEach((crop, i) => {
    const r = harvestRowRect(i);
    const count = state.harvest[crop.id] ?? 0;
    total += count;
    const isDemand = crop.id === state.demand;
    ctx.fillStyle = isDemand ? '#ffe9b0' : '#fdf3d8';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    drawPlant(ctx, crop, 4, r.x + 20, r.y + 32, 0.42, 0);
    text(ctx, crop.name, r.x + 40, r.y + 16, 13, INK, '700');
    text(ctx, `×${count} in basket`, r.x + 40, r.y + 33, 11, '#8a7a68');
    text(ctx, `${state.prices[crop.id]}c`, r.x + r.w - 62, r.y + 33, 12, count > 0 ? TERRA : '#a08a70', '700', 'right');
    ctx.fillStyle = count > 0 ? TERRA : '#c9bda6';
    rr(ctx, r.x + r.w - 52, r.y + 7, 44, 26, 7); ctx.fill();
    text(ctx, 'SELL', r.x + r.w - 30, r.y + 25, 11, '#fff', '800', 'center');
  });
  const sellAllY = BASKET.y + 108 + 8 * (40 + 4) + 6;
  ctx.fillStyle = total > 0 ? '#2e7d32' : '#a08a70';
  rr(ctx, BASKET.x + 8, sellAllY, BASKET.w - 16, 32, 8); ctx.fill();
  text(ctx, `SELL ALL  (${total} item${total === 1 ? '' : 's'})`, BASKET.x + BASKET.w / 2, sellAllY + 21, 13, '#fff', '800', 'center');
  // Tools.
  const toolsY = BASKET.y + 518;
  text(ctx, '🛠 TOOLS — the can is in hand', BASKET.x + 12, toolsY - 8, 12, TERRA, '800');
  const tools = [
    { id: 'can', label: 'Watering Can', sub: `${state.can}/${state.canMax} pours` },
    { id: 'hand', label: 'Harvest Hand', sub: 'pick ripe crops' },
    { id: 'compost', label: 'Compost', sub: `×${state.compostStock} · 2c` },
  ];
  tools.forEach((tool, i) => {
    const r = toolRect(i);
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffe9b0' : '#fdf3d8';
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
    ctx.strokeStyle = active ? '#b45309' : PANEL_EDGE;
    ctx.lineWidth = active ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
    if (tool.id === 'can') drawCan(ctx, r.x + r.w / 2, r.y + 24, 0.9, false);
    else if (tool.id === 'hand') text(ctx, '✋', r.x + r.w / 2, r.y + 32, 24, INK, '400', 'center');
    else text(ctx, '🌿', r.x + r.w / 2, r.y + 32, 24, INK, '400', 'center');
    text(ctx, tool.label, r.x + r.w / 2, r.y + 48, 10, INK, '700', 'center');
    text(ctx, tool.sub, r.x + r.w / 2, r.y + 60, 9, '#8a7a68', '400', 'center');
  });
  const wellY = BASKET.y + 518 + TOOL_BTN.h + 10;
  ctx.fillStyle = '#4a90d9';
  rr(ctx, BASKET.x + 8, wellY, BASKET.w - 16, 28, 8); ctx.fill();
  text(ctx, '💧 Refill can at the well  (R)', BASKET.x + BASKET.w / 2, wellY + 19, 12, '#fff', '700', 'center');
}

function drawFooter(ctx, state) {
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(FOOTER.x, FOOTER.y, FOOTER.w, FOOTER.h);
  const msg = state.message.length > 150 ? state.message.slice(0, 147) + '…' : state.message;
  text(ctx, msg, 12, FOOTER.y + 23, 14, '#ffe8c2');
  text(ctx, 'W can · H hand · C compost · Space end day · M mute', FOOTER.x + FOOTER.w - 12, FOOTER.y + 23, 12, '#c9bda6', '400', 'right');
}

function drawCursor(ctx, state, t) {
  const { x, y, down } = state.mouse;
  if (x == null || y == null) return;
  if (state.tool === 'can') {
    drawCan(ctx, x + 6, y - 4, 1.15, down);
    if (down) {
      ctx.fillStyle = '#6ec1ff';
      for (let i = 0; i < 4; i++) {
        const dy = 16 + ((t / 40 + i * 9) % 26);
        ctx.beginPath(); ctx.arc(x + 30 + i * 4, y + dy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (state.tool === 'hand') {
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('✋', x - 4, y + 10);
  } else {
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🌿', x - 4, y + 10);
  }
  ctx.strokeStyle = 'rgba(180,83,9,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.stroke();
}

/** Draw the whole game for this frame. */
export function render(ctx, state, t) {
  // Sky + hills backdrop.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#fdf6e3');
  sky.addColorStop(1, '#f3e2b8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = SAGE;
  ctx.beginPath();
  ctx.moveTo(0, 120); ctx.quadraticCurveTo(320, 84, 640, 112); ctx.quadraticCurveTo(960, 140, 1280, 104);
  ctx.lineTo(1280, 0); ctx.lineTo(0, 0); ctx.closePath();
  ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;

  drawHeader(ctx, state);
  drawCalendar(ctx, state);
  drawPouch(ctx, state);
  drawBeds(ctx, state, t);
  drawBasket(ctx, state);
  drawFooter(ctx, state);
  drawCursor(ctx, state, t);
}
