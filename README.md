# ClioScroll

An interactive, free world history atlas. Open **docs/index.html** directly or serve the contents of **docs** on a static host. No backend, analytics, keys, paid tiles, or build step are required.

## Languages

Choose English (the default), Français or العربية in the header. Arabic uses a right-to-left layout. Geography and the timeline keep their orientation. Switching keeps the year, zoom, selected place and gallery tab. Search accepts original names and available French and Arabic names.

After a choice, the browser remembers only `en`, `fr` or `ar` in a first-party `clioscroll_lang` preference cookie for up to one year. It is scoped to the atlas directory, uses SameSite=Lax and is marked Secure on HTTPS. If cookies are unavailable the atlas tries local storage, which lasts until cleared. If both are blocked the choice works until reload. Clear site data to reset it.

The interface, historical notes and gallery captions ship with the atlas and work offline. Edit `docs/translations.js` for text and `docs/names.js` for place names. Each pair is French then Arabic. Keep the original lookup keys and numbered placeholders intact. Names draw on Natural Earth v5.1.2, Wikipedia language links and editorial translations. Coverage varies, particularly for ancient regions. Missing names, some reference titles, credits and writing within historical images retain their original language.

## Design and verification

The map fills the screen. Search, zoom, and a playable timeline work with mouse, touch, and keyboard. A selected territory or settlement opens a dated profile. On small screens the profile becomes a sheet. The atlas loads one border snapshot at a time, keeps a small working set, and requests optional illustrated articles only on selection. Historical geography is incomplete. Show the source year, identify gaps and distinguish contemporary illustrations from period evidence.

Implementation order: test date selection and dated place names, prepare compact map layers, connect the controls and profiles, then verify desktop and mobile interactions and transfer sizes. Run `node --test tools/test.cjs` with Node 22 or later.

## Hosting

The static folder works offline for the map and local notes. Optional Wikipedia material requires internet access. No subscription is needed to use these files. GitHub Pages supports public repositories on GitHub Free within its limits. In Settings → Pages, select **Deploy from a branch**, branch **main**, folder **/docs**. GitHub publishes changes from this folder automatically. No custom domain, paid plan or metered backend is needed. A provider can change its terms. Keep a local copy. ChatGPT Sites is a separate editing project and requires an eligible plan.

## Sources

See the in-app About panel and the license files in docs. Historical outlines are approximate and may represent cultural areas, conflicting claims or colonial administration. Blank areas do not imply that nobody lived there. Dates are map observations. City coverage is selective.

 
## Coverage and provenance

The timeline spans 5000 BCE through 2022 CE. There are 176 observations. A piecewise timeline gives recent centuries more room. Every year from 1886 to 2019 has a map. Select any intervening year to see the preceding map, labeled with its actual date. The date is a whole-year reference and does not resolve changes within the year. Treat early outlines as interpretations. Political control, cultural affiliation and settlement patterns are different concepts even when represented by similar polygons.

- 51 historical layers come from [Historical Basemaps](https://github.com/aourednik/historical-basemaps/tree/2bc211ee968eef5706857a171e68c199ae47c80f) by André Ourednik and contributors. The adapted border data retains GPL v3. Coordinates are rounded, label points calculated, and a few names adjusted, including China and Greenland in 1914. This atlas inherits source inaccuracies. Features south of 60° S are omitted from the interactive view.
- 124 additional years use [ETH Zürich CShapes 2.0](https://icr.ethz.ch/data/cshapes/) from Schvitz and colleagues. These are 1 January observations using the Gleditsch–Ward date fields. The original 52 atlas dates retain their original sources. Switching datasets can change coastlines, classifications and names. The annual files in docs/annual are a separately licensed **CC BY-NC-SA 4.0** adaptation for noncommercial use. See [full citation and changes](docs/annual/SOURCES.txt). The background coastline is public-domain Natural Earth.
- The 2022 reference uses [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2) v5.1.2 countries and populated places at 1:50m. The terrain is derived from Natural Earth shaded relief at the same scale. These are public domain.
- Historical city windows and short notes are editorial selections, not exhaustive records or precise founding dates. Nearby map comparisons sample the same point on adjacent maps. They do not establish the date of a political change. Wikipedia links provide further reading and may refer to wider periods. Name matches can be ambiguous.
- Local Wikimedia Commons thumbnails, authors, source filenames and individual licenses are indexed in docs/art.js. Open the linked file page for the original. Photos of surviving sites and later depictions illustrate the subject. They are not claimed to be images made in the selected year. The dated inset is available even without a matching photograph.
- Opening a named place may contact Wikipedia and load a Wikimedia thumbnail. The atlas uses English Wikipedia language links to find the selected edition and labels English fallback excerpts. General article excerpts belong to Wikipedia contributors under CC BY-SA 4.0. Follow the article history for authors and the file link for image rights. No user account or API key is used.

## Reading the evidence

Select a place to switch between **Borders**, **Old maps** and **Period images**. Select a picture to enlarge it. Source links open the original file records. The local gallery contains 40 maps (including identified copies and a modern reconstruction) and 57 period images. Examples include Paris in 1914 and Rome in 100 CE. Coverage is selective. An empty category includes a link to search Commons independently.

The map badge compares the selected year with the boundary observation. The separate precision line uses the historical source’s BORDERPRECISION field when available. A matching date does not establish territorial certainty. The image badge compares the work or object date with the selected year. Copies, uncertain dates, modern reconstructions and nearby examples carry qualifications. World maps offer broad context and can omit the selected place. No image is used to derive a border automatically.

The editable [gallery catalog](docs/gallery.js) records date ranges, relevance windows, place filters, source URLs, credits and licenses. Windows are editorial limits on nearby context, not historical validity intervals. Images are locally resized WebP previews under the licenses listed for each original, including applicable share-alike terms. Do not apply the application license to third-party media. General Wikipedia material remains separate.

## Maintaining the atlas

The checked-in static files are ready to serve. To regenerate geography, make a scratch directory with Node, polylabel and sharp. Copy tools/prepare.mjs and tools/annual.mjs there. Download [CShapes GeoJSON](https://icr.ethz.ch/data/cshapes/CShapes-2.0.geojson) as raw/cshapes.json. Place the historical index in raw/index.json and the GeoJSON snapshots in raw/<signed year>.json. Use Natural Earth ne_50m_admin_0_countries.geojson as raw/2022.json and ne_50m_populated_places_simple.geojson as raw/capitals.json. Unpack SR_50M.zip into relief/. Run node prepare.mjs and then node annual.mjs, each with the absolute docs path. Finally run node tools/context.cjs from this repository to regenerate point comparisons. The optional tools/art.ps1 importer requires PowerShell 7 and the atlas directory path. Review licenses and update the illustration associations in controls.js after importing.

Run node --test tools/test.cjs after edits. Merge tested changes into main and verify the Pages deployment. To make an offline ZIP, run `git archive --format=zip --output=../ClioScroll-offline.zip main:docs`. The live address is https://gipsit.github.io/ClioScroll/ and the source is https://github.com/gipsit/ClioScroll. GitHub Pages has [usage limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). If hosting becomes unavailable the downloaded atlas remains usable.

Application code and the adapted Historical Basemaps layers are distributed under GPL v3, see docs/LICENSE.txt. CShapes adaptations retain CC BY-NC-SA 4.0. Third-party images and excerpts retain their individual terms.

For optional browser regression checks, install playwright-core in a development environment with Edge and run node tools/browser.cjs. Pass the published URL as an argument for live checks. The default run opens the local files offline. Screenshots go to the temporary directory.

Run `node tools/languages.cjs` with the same setup to test desktop and mobile layouts, localized search, switching a selected profile, cookie persistence and blocked storage. It serves local files through browser request interception by default. Supply the published URL to check the hosted version.
