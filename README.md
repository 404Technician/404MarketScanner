# 404MarketScanner

WoW Forever Auction House Intelligence — a browser-based market scanner.

## Features (v0.1.0-alpha)

- Scan the current market by region, realm type and faction.
- Find potential item flips using current and historical market data.
- Estimate crafting costs and profits using available recipes and market prices.
- Filter by maximum cost, minimum net profit, ROI, estimated daily sales and profession.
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

## Limitations

Estimates are not guaranteed sales. Lowest prices can change quickly; the API does not provide executable trade quotes. Regional sales estimates are not exact realm-specific sales. Crafting estimates do not account for deposit/relisting costs, known recipes, cooldowns, vendor-only materials or market depth. AH fees can be adjusted. Confirm prices, stack sizes and recipe access in-game.

This tool is read-only and does not automate purchases, sales or interactions with the game. It is an independent fan project.
