# 404MarketScanner

WoW Forever Auction House Intelligence — a browser-based market scanner.

## Features (v0.8.0-alpha)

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

- Gold Planner: budget-limited ranked shortlist for current flips and crafting, with optional historical recovery. Includes an aggregated, copyable shopping list and projected net profit.
- Market Watch: watch items across the scanner, save a per-unit maximum buy price, and check target status on subsequent scans.

- Disenchanting Scanner: estimate expected and lowest modeled outcome profit from gear and material prices.
- Vendor Arbitrage: compare NPC-to-AH and AH-to-NPC prices with a small cited starter catalog, plus user-entered and bulk-imported prices.
- Market Trends: compare 24-hour price changes, completed week median prices and supply, with movement/category/demand filters.

## Daily Farming Briefing

Open Farming Advisor → Daily Briefing. Uses current filtered catalog materials and the same location filters as Zone Advisor. The focus shortlist includes mapped materials with known low/moderate stock pressure and at least one estimated sale/day, ranked by the existing market score; high-pressure and unknown-pressure materials are excluded. The recommended zone is ranked by its three highest eligible material scores, not measured gold/hour. The snapshot time (or explicit demo label) is displayed.

- **Rising Demand Detector:** compares medians in the last two completed seven-day windows, requiring at least four valid observations in each. Where historical `sold_per_day` is available, a rise of at least 20% is a sales signal. Otherwise price increasing at least 10% and listed quantity decreasing at least 10% is a proxy only, not confirmed demand. Both require at least ten current estimated daily sales. No change is inferred from missing history or a zero comparison baseline.
- **Market Saturation Detector:** stock divided by estimated daily unit sales, with low pressure ≤3 days, moderate >3 to 7, and high >7. Positive stock with zero estimated sales is high pressure; missing data is unknown. This is a market-pressure heuristic, not a time-to-sale estimate. Set the minimum sales filter to zero to include zero-sales materials.
- Both detector lists respect the shared material filters and show up to 12 items. Location filters apply to recommended zones and focus items only. These thresholds are starter heuristics, not calibrated probabilities.

## Zone Advisor

Open Farming Advisor → Zone Advisor. Ranks 25 starter zones across Herbalism, Mining, Skinning, Fishing, Cloth / mobs and Elementals / mobs by the best three distinct accessible material scores (60%, 25%, 15%; missing slots count zero). Filters use the same material market prices, AH fee, selected professions and market score as Farming Advisor, with independent skill and continent filters. Recorded spawn spots are shown for context only; neither live spawn density nor hourly yield is known. Skill levels and the curated primary resource list are based on linked WoW Forever guides ([NeverFF](https://www.neverff.com/wow-forever/zones/eastern-plaguelands), [AlmostGaming](https://www.almostgaming.com/forever/mount-hyjal-gathering-map/)); not all resources/locations are covered. Mount Hyjal's Demonsage and Marefoil IDs are verified through [Umbral Market](https://umbralmarket.com/forever/item/248821-demonsage) and [Wowhead](https://www.wowhead.com/forever/item=248823/marefoil). Dark Iron Ore (11370, Mining 230) is mapped in [Searing Gorge](https://www.neverff.com/wow-forever/zones/searing-gorge) and [Burning Steppes](https://www.neverff.com/wow-forever/zones/burning-steppes). Ore node types yielding the same material count once; rare byproducts and unverified node yields are excluded.

Skinning targets list suggested skill and beast types; Fishing lists water locations and approximate effective skill (base skill plus gear/lures). Seasonal catches are excluded unless explicitly enabled, and time-dependent catches must still be checked in game. Cloth and Elemental targets are mob drops and need no gathering skill. Each supplementary target links its acquisition guide, including [Method leather](https://www.method.gg/wow-forever/leather-farming-routes-in-wow-forever-best-farming-routes), [Icy Veins fishing](https://www.icy-veins.com/wow-forever/fishing), [Method cloth](https://www.method.gg/wow-forever/best-cloth-farming-routes-in-wow-forever-best-silk-mageweave-and-runecloth-farming-spots) and individual elemental guides. These are curated recommended locations, not an exhaustive spawn database. Mob drop rates, fish catch rates and measured gold/hour are not inferred from the market score; confirm skill thresholds and availability in game.

## Disenchanting Scanner

Uses the auction feed's item class, inventory slot, quality and item level, joined to material prices. The initial table is a **Classic 1.12 probability model, not verified Forever drop rates**, based on the [Legacy of Warcraft disenchant table](https://legacyofwarcraft.com/db/forever/professions/disenchanting.html). It covers selected ordinary equipment slots and item levels 5–65; ambiguous slots and unmodeled bands are excluded. The average of each quantity range is used for expected yield. Gear variants are excluded. Net material value uses the lower of current lowest listing and historical median when at least five past daily observations exist, less the AH cut. The lowest modeled result uses the smallest quantity of each possible material and takes the minimum proceeds. This is not a guaranteed floor, because actual Forever drops, disenchant eligibility, required skill, sale prices and deposits may differ. All possible material prices must be present before calculating an estimate. No items are purchased or disenchanted automatically.

## Vendor Arbitrage

The AH API does not include NPC prices. The initial catalog is deliberately small: materials and two recipe references from [ForeverDB](https://foreverdb.net) (Tunkk, Basket of Textile Supplies, Vizzklick), plus a selection of reference vendor sell prices from [BootyBayBroker](https://bootybaybroker.com/forever/deals?page=2). Confirm each source, gold-per-unit price, faction access, recipe requirements, stock and stack size. Starter items match exact unambiguous English names in the AH feed. Faction-specific starter vendors are excluded for a neutral AH because the character faction is unknown. Use custom prices for locally verified values. Vendor → AH compares documented vendor cost to conservative AH resale after fees; AH → vendor compares lowest listing to vendor sell price, with no AH fee. Profit is per unit; listed quantity at the lowest auction price is unknown. No fictional source values appear in live scans; the demo has isolated invented examples.

The verified-price editor supports an item ID or exact listed name, buy/sell direction, gold per unit, and source note. Bulk import supports CSV rows `itemId,buy|sell,gold,source`, with optional header, up to 10,000 rows per import. Item IDs not currently listed are kept for future scans. Custom prices are local to the browser and override a starter price for the same item and direction. Demo custom prices are separate. No paid API key or backend required. No claim of comprehensive NPC coverage.

## Market Trends

24-hour price movement uses the feed's reported market-value change. The 7-day trend compares two successive completed 7-day windows using their median daily market values, with at least four valid observations in each. Listed quantity is compared the same way, where a positive baseline exists. Current market value versus a 14-day median is shown when five daily samples exist. Incomplete current UTC day is excluded. No missing observations are replaced by zero. Estimated current sales/day is a demand filter, not historical sales growth; rising prices and declining supply are signals, not forecasts or profits. Items can be added to Market Watch from all three new modules.

## Gold Planner

Choose the available gold, strategy, minimum ROI, profit, estimated sales and score. High market-risk candidates are excluded by default; enable them explicitly if desired. Recovery is speculative and must be selected as a strategy as well. Crafting honors the selected professions from the Crafting tab (all if none are selected). The plan uses the scanner's current AH cut.

The greedy algorithm sorts by Smart Score and then ROI/profit, selects at most 20 distinct output items, one unit or one craft each, and skips candidates exceeding the remaining budget or aggregate listed reagent supply. Shared inputs are consolidated in the shopping list. It does not optimize the portfolio for absolute maximum gold, assume the lowest listing is available in bulk, or estimate sale time. Actual buyout prices, stack sizes, cooldowns, recipe access, relisting costs and availability must be checked in game. Projected net profit assumes all outputs sell at the estimated target.

## Market Watch

Click Watch next to any item in the scanner or planner, then use Market Watch to enter a maximum buy price (gold per unit). On each loaded scan, current lowest buyout and the historical median (at least five days) are compared to show target status. Watchlist and targets are stored per market in local storage, with demo isolated. No background checking, notifications or automated purchases.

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

Run `node tests/intelligence.test.cjs` from the repository root. Tests use synthetic data and a minimal DOM simulation, covering score behavior, filtered raw-material lists, fee and hourly calculations, per-market local rates and tab filter persistence, plus planner budget/stock limits, shared reagent aggregation, duplicate-output prevention and watchlist target status.

## Limitations

Estimates are not guaranteed sales. Lowest prices can change quickly; the API does not provide executable trade quotes. Regional sales estimates are not exact realm-specific sales. Crafting estimates do not account for deposit/relisting costs, known recipes, cooldowns, vendor-only materials or market depth. AH fees can be adjusted. Confirm prices, stack sizes and recipe access in-game.

This tool is read-only and does not automate purchases, sales or interactions with the game. It is an independent fan project.


