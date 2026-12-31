# 404MarketScanner

WoW Forever Auction House Intelligence — a browser-based market scanner.

## Features (v0.3.1-alpha)

- Scan the current market by region, realm type and faction.
- Find potential item flips using the current market spread or a separately labeled historical recovery target (90% of the recent historical median with at least five valid days). Historical recovery earns a 20% score penalty because a price rebound is uncertain.
- Flipping and crafting have separate minimum profit/ROI/sales filters; the Show more flips button clears restrictive thresholds. The unfiltered positive-item count distinguishes no opportunities from restrictive filters.
- Estimate crafting costs and profits using available recipes and market prices.
- Filter by maximum cost, minimum net profit, ROI, estimated daily sales and profession.
- Select multiple crafting professions at once, with a saved selection and a My professions shortcut (Tailoring, Enchanting, Engineering, Mining, Herbalism).
- Rank opportunities with Smart Opportunity Score, including demand, competition, historical stability, data confidence and a visible risk label. Expand a score to see its contributing factors.
- Farming Advisor: filter a curated catalog of raw gathering and mob-drop materials by category, net price, estimated sales and market score. Enter your own units/hour to calculate potential net gold/hour; rates are saved locally per market and item. Export filtered targets as JSON for future 404GoldMeter integration.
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

Smart Score weights for flipping/crafting: net profit 20%, ROI 15%, estimated demand 25%, competition 15%, historical price stability 20%, affordability 5%. Profit, ROI and demand saturate at half-scores of 3g, 40% and 10 sales/day (crafting demand accounts for output quantity). Competition falls with listed units divided by estimated daily unit sales; affordability falls with upfront cost. Historical stability uses the relative deviation of prices from their median and current market price deviation, requiring five valid days. Data confidence uses price history coverage, known sales and listed quantity; the overall score is multiplied by a coverage factor (65–100%). Speculative recovery earns an additional 20% penalty. The risk label is heuristic, not a measured probability. No score guarantees a sale.

## Farming Advisor

The initial catalog matches known classic raw-material item IDs, not name fragments. It is intentionally incomplete; additional WoW Forever materials should be added only after verifying acquisition. Select one or multiple gathering professions (Herbalism, Mining, Skinning, Fishing) or other farming categories (Cloth / mobs and Elementals / mobs). All farming clears the selection; My gathering professions selects Herbalism and Mining. Selections are saved independently of crafting professions. Crafted bars, bolts and other processed materials are excluded. Mining includes gatherable byproducts (e.g. gems).

Net unit value = lower of the current lowest listed price and the historical median (when at least five valid days are available), less AH cut. Market Score weights: net unit value 30%, estimated demand 30%, competition 15%, price stability 25%, with the same confidence factor. The score is a market-side ranking, not a measure of farming difficulty or yield.

Estimated gold/hour = net unit copper × user-entered units/hour, assuming every gathered unit sells at that estimate. No rate is prefilled; empty values remain unknown. Rates persist per region/realm/faction/item in browser local storage; demo rates are isolated. Farming, travel, spawn rates, vendor income, deposits and unsold stock are not estimated. Verify prices and gather rates in game.

### Future 404GoldMeter validation

The Farming Advisor exports all currently matching targets in a JSON object with schema `404MarketScanner.farm-targets.v1`, source, snapshot time, market selectors, auction fee, demo flag and item rows containing stable item IDs, estimated unit copper, entered units/hour (nullable), projected net copper/hour (nullable), estimated sales/day, confidence and score. This is a market-side snapshot, not an actual farming or sale record. A future importer can join 404GoldMeter measured session duration and gathered item counts by item ID, and compare measured units/hour with the assumption. Comparing actual realized gold requires actual sale records and fees; gathering counts alone cannot validate sales. No addon integration or auto-import exists yet.

## Tests

Run `node tests/intelligence.test.cjs` from the repository root. Tests use synthetic data and a minimal DOM simulation, covering score behavior, filtered raw-material lists, fee and hourly calculations, per-market local rates and tab filter persistence.

## Limitations

Estimates are not guaranteed sales. Lowest prices can change quickly; the API does not provide executable trade quotes. Regional sales estimates are not exact realm-specific sales. Crafting estimates do not account for deposit/relisting costs, known recipes, cooldowns, vendor-only materials or market depth. AH fees can be adjusted. Confirm prices, stack sizes and recipe access in-game.

This tool is read-only and does not automate purchases, sales or interactions with the game. It is an independent fan project.

