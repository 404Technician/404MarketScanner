# 404MarketScanner

WoW Forever Auction House Intelligence — a browser-based market scanner.

## Features (v0.2.1-alpha)

- Scan the current market by region, realm type and faction.
- Find potential item flips using the current market spread or a separately labeled historical recovery target (90% of the recent historical median with at least five valid days). Historical recovery earns a 20% score penalty because a price rebound is uncertain.
- Flipping and crafting have separate minimum profit/ROI/sales filters; the Show more flips button clears restrictive thresholds. The unfiltered positive-item count distinguishes no opportunities from restrictive filters.
- Estimate crafting costs and profits using available recipes and market prices.
- Filter by maximum cost, minimum net profit, ROI, estimated daily sales and profession.
- Select multiple crafting professions at once, with a saved selection and a My professions shortcut (Tailoring, Enchanting, Engineering, Mining, Herbalism).
- Rank opportunities by a heuristic 0–100 score: profit (30%), ROI (25%), estimated sales (25%), affordability (10%) and supply relative to sales (10%).
- Cache API responses for up to one hour in the browser.
- Explore the disconnected demo with clearly labeled sample prices.

## Run locally

Clone the repo and serve it with a static HTTP server:

```bash
git clone https://github.com/404Technician/404MarketScanner.git
cd 404MarketScanner
python -m http.server 8000
```

Open http://localhost:8000. No API key, build step or backend required.

## Data

[Data by Umbral Market](https://umbralmarket.com/forever) — [API documentation](https://umbralmarket.com/forever/developers). Source data refreshes approximately hourly. Please respect the provider's cache and attribution requirements.

## Opportunity Score

Each score component is normalized. Profit, ROI and sales use saturating curves with half-scores at 3g, 40% ROI and 10 sales/day (crafting sales are divided by output quantity). Affordability falls as cost increases, with a half-score at 10g. Supply pressure falls as estimated days of supply increases, with a half-score at three days. Unknown sales data receives zero demand and supply-pressure points. This is a relative ranking heuristic, not a calibrated probability or guaranteed profit.

## Limitations

Estimates are not guaranteed sales. Lowest prices can change quickly; the API does not provide executable trade quotes. Regional sales estimates are not exact realm-specific sales. Crafting estimates do not account for deposit/relisting costs, known recipes, cooldowns, vendor-only materials or market depth. AH fees can be adjusted. Confirm prices, stack sizes and recipe access in-game.

This tool is read-only and does not automate purchases, sales or interactions with the game. It is an independent fan project.
