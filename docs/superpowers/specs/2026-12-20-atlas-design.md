# ClioScroll 2.0 design

**Delivery update, 20 December 2026.** The project owner chose a full local test run and one Pages deployment. The original proposal included hosted tests. This delivery uses npm run verify and ships without a GitHub Actions test workflow.

The owner approved the six releases proposed in the review of 173c224 and a single deployment after v2.0. This is the acceptance contract. Keep the application free, multilingual, static and usable from an extracted ZIP. No paid services, telemetry, accounts or required build step. Do not invent historical boundaries, silently interpolate missing dates or remove license information.

## Approaches

The selected approach extends the existing Canvas renderer and HTML controls with modular JavaScript, generated static data, bounded caches and optional browser storage. This keeps GitHub Pages and local file use. A server-based GIS would add infrastructure, and a framework rewrite would displace the existing offline UI and tests. Those alternatives are outside the approved direction. The builder chooses specific modules and eligible datasets.

## Experiences and scope

1. Reliability. Rank active aliases correctly, choose nearest date across repeated names, pause on search, dismiss one surface at a time, reset date validation and keep offline home inside the atlas. Stable geographic references preserve the same polygon on language changes. Exercise all seven regressions, slow and missing map requests, duplicate names, invalid dates, blocked storage and missing media. Add data validation and repeatable local checks.
2. Exploration. Share and restore validated fragment state including selected location, viewport, language, layers and comparison. Support bookmark collections, opt-in session restore, PNG exports with provenance, grouped search, suggestions and onboarding. Provide three themes, neighbor-aware and accessible map colors, magnification and selection of small nearby features, and three mobile sheet heights with touch and button controls.
3. Time Machine. Synchronized draggable split, overlay and difference views show actual dates, distinguish source changes and separate observed differences from historical explanations. Query a fixed point through all observations with progress, gaps and jumps. Support zoomable timeline, reverse playback, custom range, speed, loop and optional crossfade. Honor reduced motion. Preload adjacent maps, reuse articles and use a worker for expensive queries.
4. Living History. Add offline sourced events and battles with category, time and region filters, event detail, participants and consequences where documented, reference links and dated illustrations. Expand local notes, settlement records, dated maps, images and French and Arabic names. Target 500+ notes, 1000+ historical settlement records, 250+ archive maps, 500+ period images and 1000+ historical events. Prefer reliable dated geography for 117, 476, 632, 750, 1066, 1206, 1453, 1521, 1648, 1789, 1812 and 1871. Where no appropriate boundary source exists use separately dated events and the actual preceding map. Track provenance and uncertainty and report translation coverage. Never pad counts with synthetic records.
5. Journeys. At least 20 guided stories including Rome, Islamic history, Mongols, Ottomans, Silk Road, exploration, African kingdoms, Napoleon and the Cold War. Each step locates a time, region and narrative. Empire profiles show dated extent, capitals, rulers, conflicts, succession and area estimates where defensible. Include interactive quizzes with explanations and a discovery path.
6. Interactive Atlas. Historic raster overlays with alignment, opacity, coverage caveats and credits. Include further sourced datasets. Installable offline app with optional offline packs, IndexedDB and cache management. Versioned standalone ZIP, reproducible data tools, documentation of limitations and license separation. Maintain the existing direct-open path.

## Design evidence

New controls, hand-written narratives, guided journeys and quiz prompts ship in English, French and Arabic. Translate structured descriptions using localized templates. Dynamically imported names, catalog descriptions, source titles and quotations can retain their original language, marked when appropriate. Distinguish these from locally authored summaries.

The 1914 default view and profile screenshots show that the map and date are the two primary controls. Preserve the classic navy and gold palette, serif place names and compass. Give curious readers and teachers one compact exploration entry and quick access to comparison, with contextual tools off the map until needed. Keep profile and timeline legible at 1440x900, 390x844, 320x844 and 844x390. Verify touch, keyboard, visible focus, screen reader names, contrast, motion preferences, English, French and RTL Arabic. Preserve geographic direction and keep time left to right. On narrow screens avoid covering the map with a profile by default.

Loading shows progress and allows exit. Empty results explain filters or gaps and offer another search. Errors allow retry. Partial coverage identifies missing data and gives dates. Success shows the result with a clear way back. Clipboard and storage failures leave manual copying or in-memory use available.

## Delivery

Work sequentially by release, test first and keep intermediate commits local. Check geometry, sources, licenses, content counts, desktop and mobile flows, storage, direct-open and HTTP install behavior. Inspect rendered UI and export. Run the full suite locally, test a packaged build and confirm remote state. Publish the tested tree once and verify Pages. Keep development dependencies out of the served runtime.
