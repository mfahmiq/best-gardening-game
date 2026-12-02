// The eight crops of Sunward Allotment. Every name, colour and schedule is
// original to this game. growDays is how many watered days a seed needs to
// reach maturity; season is the season that rewards the crop (1.5x growth
// and 1.5x sale price); shape picks its drawing in render.js.

export const CROPS = [
  {
    id: 'starberry', name: 'Starberry', growDays: 2, seedPrice: 2, sellBase: 6,
    season: 'Spring', leaf: '#7a4fd0', fruit: '#b678f0', shape: 'berry',
    blurb: 'Quick purple clusters. Plant early, harvest often.',
  },
  {
    id: 'cloudbean', name: 'Cloudbean', growDays: 3, seedPrice: 3, sellBase: 9,
    season: 'Spring', leaf: '#3f9e4d', fruit: '#8fd694', shape: 'bean',
    blurb: 'Climbing pods that love a spring rain.',
  },
  {
    id: 'goldcarrot', name: 'Goldcarrot', growDays: 3, seedPrice: 3, sellBase: 10,
    season: 'Autumn', leaf: '#2f8f3a', fruit: '#ff9f1c', shape: 'carrot',
    blurb: 'Sweetest after the first cool nights.',
  },
  {
    id: 'embertomato', name: 'Ember Tomato', growDays: 4, seedPrice: 4, sellBase: 13,
    season: 'Summer', leaf: '#2e7d32', fruit: '#e63946', shape: 'tomato',
    blurb: 'Sun-ripened and heavy on the vine.',
  },
  {
    id: 'sunnycorn', name: 'Sunnycorn', growDays: 5, seedPrice: 5, sellBase: 16,
    season: 'Summer', leaf: '#4c9a2a', fruit: '#ffd60a', shape: 'corn',
    blurb: 'Tall gold cobs; the summer showpiece.',
  },
  {
    id: 'violetkale', name: 'Violet Kale', growDays: 5, seedPrice: 5, sellBase: 15,
    season: 'Winter', leaf: '#6a4c93', fruit: '#9b7ede', shape: 'kale',
    blurb: 'Frost-touched leaves, hardy all winter.',
  },
  {
    id: 'moonmelon', name: 'Moonmelon', growDays: 6, seedPrice: 6, sellBase: 20,
    season: 'Autumn', leaf: '#2f7d4f', fruit: '#a8e063', shape: 'melon',
    blurb: 'Big striped melons; worth the long wait.',
  },
  {
    id: 'honeypumpkin', name: 'Honey Pumpkin', growDays: 7, seedPrice: 8, sellBase: 28,
    season: 'Autumn', leaf: '#3a7d44', fruit: '#f77f00', shape: 'pumpkin',
    blurb: 'The season prize. Seven days, one giant payoff.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export const SEASON_COLORS = {
  Spring: '#8fce6e',
  Summer: '#ffb703',
  Autumn: '#e07a2f',
  Winter: '#7fb3d5',
};

export const SEASON_BONUS_CROPS = {
  Spring: ['starberry', 'cloudbean'],
  Summer: ['embertomato', 'sunnycorn'],
  Autumn: ['moonmelon', 'honeypumpkin', 'goldcarrot'],
  Winter: ['violetkale'],
};

/** The season a day number (1-based, 10 days per season) falls in. */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / 10) % 4];
}

/** Day within its season, 1..10. */
export function dayInSeason(day) {
  return ((day - 1) % 10) + 1;
}
