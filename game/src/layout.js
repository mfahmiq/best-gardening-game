// Fixed logical canvas size and every hit region the game uses. render.js
// draws from these numbers and input.js hit-tests against them, so the two
// can never drift apart.

export const W = 1280;
export const H = 800;

// Header bar.
export const HEADER = { x: 0, y: 0, w: 1280, h: 54 };
export const END_DAY_BTN = { x: 1120, y: 10, w: 148, h: 34 };
export const MUTE_BTN = { x: 1072, y: 10, w: 40, h: 34 };

// Season calendar strip: 4 seasons x 10 days.
export const CAL = { x: 8, y: 62, w: 1264, h: 46 };
export const CAL_CELL = { w: 22, h: 22, gap: 3 };

// Left panel: the seed pouch.
export const POUCH = { x: 8, y: 116, w: 228, h: 640 };
export const SEED_ROW = { h: 62, gap: 6, pad: 8 };

// Garden beds: 4 columns x 3 rows.
export const BEDS = { x: 248, y: 116, w: 752, h: 640 };
export const BED = { w: 176, h: 196, gapX: 16, gapY: 16 };

// Right panel: harvest basket, market, tools, well.
export const BASKET = { x: 1012, y: 116, w: 260, h: 640 };
export const HARVEST_ROW = { h: 40, gap: 4, pad: 8 };
export const TOOL_BTN = { w: 78, h: 64, gap: 8 };

// Footer hints.
export const FOOTER = { x: 0, y: 764, w: 1280, h: 36 };

/** Bed rectangle for column c (0..3) and row r (0..2). */
export function bedRect(c, r) {
  return {
    x: BEDS.x + c * (BED.w + BED.gapX),
    y: BEDS.y + r * (BED.h + BED.gapY),
    w: BED.w,
    h: BED.h,
  };
}

/** Plot index (0..11) for a point, or -1. */
export function plotAt(px, py) {
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const b = bedRect(c, r);
      if (px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h) return r * 4 + c;
    }
  }
  return -1;
}

/** Seed-pouch row rectangle for crop index i (0..7). */
export function seedRowRect(i) {
  return {
    x: POUCH.x + SEED_ROW.pad,
    y: POUCH.y + 30 + i * (SEED_ROW.h + SEED_ROW.gap),
    w: POUCH.w - SEED_ROW.pad * 2,
    h: SEED_ROW.h,
  };
}

/** Harvest-basket row rectangle for crop index i (0..7). */
export function harvestRowRect(i) {
  return {
    x: BASKET.x + HARVEST_ROW.pad,
    y: BASKET.y + 108 + i * (HARVEST_ROW.h + HARVEST_ROW.gap),
    w: BASKET.w - HARVEST_ROW.pad * 2,
    h: HARVEST_ROW.h,
  };
}

/** Tool button rectangle for tool index i (0..2). */
export function toolRect(i) {
  return {
    x: BASKET.x + 8 + i * (TOOL_BTN.w + TOOL_BTN.gap),
    y: BASKET.y + 518,
    w: TOOL_BTN.w,
    h: TOOL_BTN.h,
  };
}

/** Point inside a rectangle. */
export function inside(px, py, r) {
  return px >= r.x && px < r.x + r.w && py >= r.y && py < r.y + r.h;
}
