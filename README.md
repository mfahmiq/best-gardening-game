[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/mfahmiq/best-gardening-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/mfahmiq/best-gardening-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# Sunward Allotment

A complete gardening game on a sunny hillside allotment, built for the [best gardening game](https://make.fun/c/best-gardening-game-20261201-2200) bounty on make.fun. Twelve beds, eight original crops, four seasons — and a market that never pays the same price twice.

You inherit a sunny allotment with 40 coins and a pocketful of seeds. Plant what the season rewards, keep the soil damp with your watering can, and sell the harvest when the market craves it. Starberries pay in two days; Honey Pumpkins take seven — but one pumpkin is worth a week of berries.

> The rule takes ten seconds to learn: plant, water, pick, sell. Mastering it takes four seasons.

## The garden at a glance

- **A complete gardening game in one screen** — 12 beds with crops at seed, sprout, growing and ripe stages; the watering can visibly in hand; a seed pouch and a harvest basket; and the season's calendar (4 seasons × 10 days) across the top, with today's cell outlined and the season bonus named.
- **Real planting choices** — 8 crops mature in 2–7 days. Season crops grow and sell for 1.5×, a daily market craving pays 1.6×, and prices shift every morning. Plant for today, or plant for the season?
- **Water and soil carry between days** — moisture drains overnight, rain soaks every bed, a dry bed does not grow, and compost (2c a bed) makes a crop grow half again as fast until harvest.
- **Feel and polish** — planting, watering and harvesting answer in the same frame (drag the can across beds to water them all), End Day closes with a one-line summary, and growth is visible between screenshots.
- **A signature look** — warm terracotta, sage and cream, with every crop drawn in its own shape and colour at every stage: purple Starberry clusters, tall Sunnycorn, striped Moonmelons, giant Honey Pumpkins. Nothing copied from any commercial game.
- **Sound, synthesized live** — plant plips, water pours, harvest pops, coin chimes and a day-end arpeggio, all made with WebAudio. No audio files, no network. M mutes.

## How it was chosen

16 genuinely different gardening concepts — a moonlit night garden, a desert oasis, a walled kitchen garden, a mushroom cellar, a floating isle, a seedvault ark, a market tycoon, a pollinator's meadow and more — played a single-elimination pairwise tournament against the brief's criteria in weight order: completeness in screenshots first, then fun and depth, feel, look and originality, and structure. 15 matches, finalists Sunward Allotment vs Harvest Market Tycoon; the Allotment won because it puts all four checklist items in one readable frame while keeping the Tycoon's market-demand idea. See `TOURNAMENT.md` for every concept and every match.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No build step, no network — every script, style and sound is a file under `game/` or synthesized live.

- **Plant** — click a seed in the pouch (or keys 1–8), then click an empty bed. B buys a seed.
- **Water** — the watering can is in hand by default (W). Click or drag across beds to pour; the can holds 10 pours, refill free at the well (R).
- **Harvest** — switch to the hand (H) and click a ripe crop (READY ✓).
- **Sell** — click SELL beside a harvest in the basket, or SELL ALL. Watch the daily craving: it pays 1.6×.
- **Compost** — C, then click a planted bed (2c, grows 1.5× faster).
- **End Day** — Space or the End Day button. Crops grow on wet soil, the season may turn, and the market rolls fresh prices.
- **Season goal** — earn 120 coins in a season. The season's own crops are the fastest way there.

## Referral

Built by [mfahmiq](https://make.fun/r/fntpv568) — play more make.fun bounties via https://make.fun/r/fntpv568.
