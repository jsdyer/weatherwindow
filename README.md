# Weather Window

A live Canadian weather board for current conditions, text and hourly forecasts, regional air quality, official alert areas and personally chosen outdoor limits.

Use https://coolcode.ca/weatherwindow/

<!-- coolcode:guide -->
Choose a Canadian place or coordinates and set outdoor limits. In the hourly planner, select one of the next six forecast hours to jump to its temperature, wind, gusts and precipitation probability. Check the separate alerts and air quality reports. Saving a place bookmarks it. Under Past weather, choose a month and open a nearby station in Weather Archive. Compare saved airport predictions with later measurements in Forecast Receipt. These archives cannot replay the city board.
Choose Forecast range worldwide to see how many forecasts meet a threshold. Try Langley at freezing, then change to hourly precipitation and find the hour with the most disagreement.
<!-- /coolcode:guide -->

The blue window and sun are the app mark, independent of current conditions. On narrow screens, expand **Quick picks and coverage** for the preset cities. The hourly preview repeats up to six available rows, using the same source time, limits and missing-value rules as the full table. Select a preview by touch, mouse or keyboard to focus the corresponding row. Times use the device time zone, including when looking at a distant place.

## What the board means

- The directory contains every ECCC City Page Weather place returned by the national source (844 in the verified initial capture). The city API is explicitly experimental. Coordinates select the nearest forecast place and show its distance; observations name the actual station, which can differ from the forecast place. This is not a street-level forecast.
- Observations, text forecasts and hourly forecasts retain their separate official times. The source's hourly issue timestamp can occasionally be future-dated; it remains visible with a warning rather than being replaced with retrieval time. Hourly times are shown in the visitor's device timezone.
- AQHI observations request `latest=true`, then choose the nearest reporting location within the configured distance. AQHI forecast periods are a different source: they request that location, `aqhi_type=AQHI-Forecast-Period`, and `sortby=-publication_datetime`; the newest returned publication is selected. Applying `latest=true` to the forecast source incorrectly returns no data. Readings remain numeric source values, not interpolated values for the chosen address. Quebec observations are not published in this federal feed.
- Alerts retain official polygon geometry, publication/expiration times, type, colour and English text. A point-in-polygon test, including polygon holes, determines which active areas contain the selected point. The map also shows nearby alert areas. An empty successful response and a failed request are visibly different.
- Matching hours use temperature, sustained wind (and gusts when present), and precipitation probability. They do not forecast AQHI from an observation and do not treat an absence of displayed alerts as a safety certification. Missing hourly inputs stay unknown.
- Source failures retain successful values for the same selected place with their original source and retrieval times. Switching places clears the previous place's values. Nothing auto-refreshes without a visitor action. Press **Refresh sources** to check again.

## What history can I recover?

Weather Window keeps the current board in memory. A saved place opens a fresh request. The daily job checks access and retains directory metadata. It does not collect city forecasts, local alert histories, observations or AQHI time series for replay.

- [Find earlier weather](https://coolcode.ca/weatherwindow/?place=ns-19&month=2024-11#history). Select Find stations for November 2024. Try Halifax Windsor Park (8202255). This sends a bounding box around the selected point to ECCC’s climate station inventory. Results use straight-line distance and overlapping listed daily dates. A listed month can have missing measurements. Select a station to request that month directly in [Weather Archive](https://coolcode.ca/weatherarchive/). Its live ECCC queries cover up to 30 years per comparison. Different station IDs can represent different periods near the same place.
- [Forecast Receipt](https://coolcode.ca/forecastreceipt/airports/halifax/) saves separate provider predictions and later ECCC airport temperatures. Langley and Halifax began November 19, 2026. Eleven additional GFS locations began December 4. Check actual receipt dates and eligible hours by provider. The board suggests the nearest covered airport, which can be far away. It only passes an airport or climate ID and selected filters in the links.
- [Flight Weather](https://coolcode.ca/flightweather/) and [Buoy Bench](https://coolcode.ca/buoybench/) retain aviation and marine forecast editions in rolling 90-day windows by default. Both cover selected locations. [Air Pair](https://coolcode.ca/airpair/?station=lake-major&start=2023-05-27) compares selected historical pollutant observations and model estimates. These collections have their own coverage and cannot reconstruct this board’s forecasts, alert polygons or AQHI.
- To preserve the exact city forecast you see here, keep a dated copy including the forecast place, issue time and valid hours.

## Sources and privacy

[ECCC City Page Weather](https://eccc-msc.github.io/open-data/msc-data/citypage-weather/readme_citypageweather_en/), [AQHI](https://eccc-msc.github.io/open-data/msc-data/aqhi/readme_aqhi_en/) and [weather alerts](https://eccc-msc.github.io/open-data/msc-data/alerts/readme_alerts-geomet_en/) are accessed directly through the public CORS-enabled `api.weather.gc.ca` API. No key or Worker gateway is needed. API schema/availability changes are checked daily; the board exposes a place's official weather.gc.ca link as a fallback. An API failure is not silently replaced with a different model.

Choosing a place sends its ID/coordinates to ECCC. Map tiles come from OpenStreetMap for the visible area. Browser location is requested only after the visitor presses **Use my location**. Places and limits are saved in `coolcode:weatherwindow:places` and `coolcode:weatherwindow:limits` local storage, not cookies or a server account. **Clear saved places** removes the saved-place list; limits can be changed in the form. Private browsing or clearing site storage removes preferences. The shared CoolCode counter records aggregate opens only.

Application code is MIT licensed; upstream data and the vendored map library keep their original terms. ECCC data is attributed under its [data licence](https://eccc-msc.github.io/open-data/licence/readme_en/). The map attributes OpenStreetMap contributors. Leaflet 1.9.4 is vendored only for the interactive map; its licence is in `web/vendor/LICENSE`. No build or production npm dependency is needed.

## Expand or customize

`web/config.json` controls starting place/preset IDs, thresholds, request timeout, pagination cap, observation staleness (minutes), and suggested AQHI distance (km). Presets are shortcuts, not coverage restrictions. Visitors can choose any directory place or valid Canadian coordinates. For example, add `on-83` to `presets` to add Deep River without changing validation or count logic. IDs and names can be found in `web/data/catalog.json`; add no invented forecast places to the directory.

For historical lookups, edit `history_radius_km` (default 50) and `history_page_limit` in the same file. A truncated response is reported as unavailable. To review new Forecast Receipt airports or aviation links, run `python3 scripts/history_airports.py`. It reads Forecast Receipt’s published `data/index.json` and `data/flight-codes.json`. Check names, coordinates, climate IDs, airport links and directory date in `web/data/history-airports.json`. Review the examples in `web/index.html` when coverage changes. Test, commit and publish as below. This small directory is independent of the daily ECCC check.

Run `python3 scripts/refresh.py` to fetch the complete directory and validate live city weather, AQHI observation, AQHI forecast and alert schemas plus CORS. It writes `web/data/catalog.json` and `web/data/source-health.json` only after all checks pass. These dates describe directory/API checks, not fresh weather measurements. The app fetches weather on demand.

**Browser tool · Check and publish** (`pages.yml`) refreshes these source checks daily at **09:23 UTC**, and on manual dispatch. Scheduled failures keep the previous deployment and its dates. Code pushes build offline from retained directory data; to adopt new source metadata, run the collector or manually dispatch the workflow, then test and push/deploy. A separate weekly allowlisted guard helps restore inactivity-disabled workflows. The hub's independent refresh watchdog must register `pages.yml` with the daily cadence and `data/source-health.json` → `checked_at` freshness probe. Source-check step: **Check ECCC sources and refresh place directory**.

Supported direct links:

- `https://coolcode.ca/weatherwindow/?place=ns-19`
- `https://coolcode.ca/weatherwindow/?place=ns-19&month=2024-11#history` selects a month. Press Find stations to request the nearby directory.
- `https://coolcode.ca/weatherwindow/?lat=44.65&lon=-63.6`

Build and verify:

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
```

The build is offline and creates relative, content-versioned assets in `dist/`; do not commit `dist/`. Browser checks run under Chrome in CI at the project subpath with real-shape fixtures, test saved places, unknown values, source failure retention and mobile overflow. CI publishes successful `main` builds through GitHub Pages. Enable GitHub Actions as the Pages source. Follow the hub [tool lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) for catalogue, guide, watchdog, audit, Worker ID and sitemap integration. Weather Window requires no secret or new API route.

## Forecast range worldwide

At [Forecast range](https://coolcode.ca/weatherwindow/outlook/) the visitor can choose a preset, look up a public place in [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) or enter a latitude and longitude. The query goes to the geocoder on submission. Choosing a location or refreshing sends coordinates directly to the [Open-Meteo Ensemble API](https://open-meteo.com/en/docs/ensemble-api). No history, signup or API key. No changes to Canadian weather collection. The worldwide view reads live data in the browser only.

Join on the hourly Unix timestamp and location. The Canadian GEM global control and each numbered member count once. At each time use finite members only. Interpolate linearly at the 10th, 50th and 90th percentiles of ordered values (index p × (n − 1)). A zero stays zero. Unavailable hours are gaps. Warm and cold runs of one model do not establish calibrated probabilities. Most disagreement picks the first future hour with a split closest to half. Widest spread uses the difference between the 90th and 10th percentiles. Downloading includes the active threshold, counts and quantiles in UTC. Selected place, grid location and retrieval time appear with the graph. Precipitation is liquid-equivalent millimetres in the preceding hour, including frozen forms.

Data by ECCC via Open-Meteo and GeoNames via Open-Meteo, adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [Open-Meteo terms](https://open-meteo.com/en/terms). This feature is for non-commercial use. Edit presets in web/outlook/ensemble.mjs for quick picks. Run the tests and static build described above. Push to main to publish. The existing daily directory refresh is independent of this live tab.
