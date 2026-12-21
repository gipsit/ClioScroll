# ClioScroll 2.0

An interactive, free world history atlas. Open **docs/index.html** directly or serve the contents of **docs** on a static host. No backend, analytics, keys, paid tiles, or build step are required.

[Open the atlas](https://gipsit.github.io/ClioScroll/) or [download the source ZIP](https://github.com/gipsit/ClioScroll/archive/refs/heads/main.zip). Extract the entire source ZIP and open `ClioScroll-main/docs/index.html`. In the standalone `ClioScroll-2.0.zip`, extract the entire archive and open `index.html` at the top level. Keep its adjacent files and folders together. Both extracted editions contain every local date, story and image. The web app lets you choose what to download.

## Languages

Choose English (the default), Français or العربية in the header. Arabic uses a right-to-left layout. Geography and the timeline keep their orientation. Switching keeps the year, zoom, selected place and gallery tab. Search accepts original names and available French and Arabic names.

After a choice, the browser remembers only `en`, `fr` or `ar` in a first-party `clioscroll_lang` preference cookie for up to one year. It is scoped to the atlas directory, uses SameSite=Lax and is marked Secure on HTTPS. If cookies are unavailable the atlas tries local storage, which lasts until cleared. If both are blocked the choice works until reload. Clear site data to reset it.

The interface, historical notes and gallery captions ship with the atlas and work offline. Edit `docs/translations.js` for interface text and `docs/names.js` for the original place names. Each pair is French then Arabic. Keep the original lookup keys and numbered placeholders intact. The generated `docs/labels.js` adds reviewed names from Wikidata and `tools/sources/editorial.txt`. Place names can include transliterations and unchanged proper names. See [language coverage](#language-coverage) for the remaining gaps.

## Design and verification

The map fills the screen. Search, zoom, and a playable timeline work with mouse, touch, and keyboard. A selected territory or settlement opens a dated profile. On small screens the profile becomes a sheet. The atlas loads borders on demand, keeps a small working set, and requests optional illustrated articles only on selection. Historical geography is incomplete. Show the source year, identify gaps and distinguish contemporary illustrations from period evidence.

### Reliability in v1.1

Focusing search pauses playback. Search checks map aliases and translations, then chooses the closest dated entry for each place name and type. For example, searching for China in 1914 keeps the Republic of China on the 1914 map. Searching for Saint Petersburg in 1990 finds the 1991 name window. Press Escape to dismiss search or layers before closing a profile. The header logo opens the local atlas when files are extracted.

Changing languages keeps the selected polygon, including territories with repeated names. A territory ID identifies its source year and row. Keep source ordering stable when regenerating an existing map. City IDs use coordinates and the start of the coverage window. When you change years, a profile can follow the previous location across name changes.

When you change years, the previous map stays visible while the new borders load. The loading message shows the requested map date. The old source label and clickable places clear until the new map is ready. Click the map while waiting to dismiss a pending profile. Years that share a border observation reuse the same terrain and borders.

A late response can populate the cache without replacing the current map or reopening a dismissed profile. If a map fails, the old borders clear. Select the same year to retry. A retry keeps a place requested by a link, bookmark or search. Dismissing the place or choosing a different year cancels that request. A profile carried over from another date stays closed after a failed load. Unavailable images leave the dated text and source credits accessible.

### Exploring the atlas in v1.2

Open **Explore** using the compass button next to the language selector. Choose a suggested visit or start the optional four-tip tour. Press **/** to search. An empty search offers four starting places. Dated matches appear in groups for the current year, earlier dates and later dates. The strongest match appears first. Use the arrow keys to move between results, Enter to open a place and Escape to return to the map.

In **Map and magnifier**, choose Classic, Parchment or Modern. The alternative colorblind palette emphasizes differences in brightness and blue and yellow tones. The map checks shared vertices to separate neighboring fills. Uneven source detail can leave adjacent areas with similar colors. Always check names and outlines. Open the magnifier for a closer look. Move the pointer or pan beneath the lens with the arrow keys. Tap the map or press Enter to list nearby territories and cities, including small islands that have no visible label.

On short screens, the page can scroll to keep the lens clear of its controls. At high zoom, use Tab to reach **Nearby places** and the close button. Focusing the map and pressing an arrow key brings the lens back into view.

On a phone, a place opens as a compact sheet above the timeline. Drag its handle up or down or use the expand and shrink arrows to move between three heights. Selecting a gallery tab opens extra space for the image. In landscape, the profile sits beside the map when space permits. At high browser zoom in a small window the page scrolls vertically. Search expands when focused, and the profile follows the timeline. Use Page Down to read or Escape to return to the map.

**My collections** saves named views in this browser. Use the plus, pencil and bin controls to create, rename or delete collections. Each collection holds up to 200 views, with a maximum of 40 collections. Rename or remove individual views using the controls beside each one.

Tabs sharing the same browser storage refresh their lists without clearing the bookmark name you are typing. If another tab changes the list while a confirmation is open, check the updated entries and try the edit again. If the selected collection was removed, choose another before saving.

Where supported, Web Locks let tabs take turns saving. Each tab checks a random revision ID in IndexedDB to make sure the latest change has reached its copy of the collection. Bookmark names and views stay in localStorage. If a save is interrupted or the revisions disagree, the atlas can ask you to retry. Keep your draft and check the list first. If the warning persists, use **Share and export** to copy the view link and keep the bookmark name separately.

Without these browser features, simultaneous edits to older collections can conflict. Use one tab at a time in that case. When browser storage is blocked or full, changes last for the current tab. Browser storage is local to the device and site. A browser may isolate storage for each extracted file location. Other users of the same browser profile can access saved views.

**Reopen my last view** is off by default. Enabling it saves the current view and subsequent changes. Turn it off in any tab sharing that storage to remove the saved session and stop saving across those tabs. Clearing site data removes collections, the saved session and the language preference. The two optional view keys are `clioscroll_collections` and `clioscroll_resume`.

A shared link opens in preference to the saved view and leaves the language preference alone. Loading a journey, rotating the screen and automatically centering a marker leave the previous session intact. With resume enabled, changing the view yourself, for example by zooming or choosing a different year, saves your new view. Opening a bookmark also counts as a deliberate visit.

**Share and export** offers a link and a PNG. The link contains the date, map center, zoom, selected place, gallery tab, language, layers and color choices. Anyone with it can see that view. Collection names and bookmark text stay private. Normal visits keep the address clean. After sharing or opening a shared link, web addresses follow the current view. When clipboard access is unavailable, copy the selected text manually. Extracted copies create links to the published atlas so a local file path never leaves the computer.

Search results and suggested visits keep the selected place in view when you rotate your phone or open a saved view on another screen. If you pan, zoom or fit the world yourself, the atlas keeps your chosen center and zoom instead.

The PNG includes the visible map, selected year, actual border date, source and license credits. Gallery images and article text remain separate. The terrain WebP is packaged in `docs/terrain.js` so browsers can export the map directly from an extracted ZIP. Map licenses continue to apply to exports, including the noncommercial terms for CShapes.

### Time Machine in v1.3

**Compare maps** is available on the timeline and in Explore. Map A follows the timeline. Choose map B in the comparison settings. Both maps pan and zoom together. Read the requested year and the source date for each map, including 1 January for CShapes. Selecting an intervening year uses the preceding observation. Each map keeps its own settlement date. Select the mode name to change the comparison, or use the close button to return to A.

- **Split** keeps A on the left, including in Arabic. Drag the divider, or focus its handle and use the arrows, Page Up, Page Down, Home or End. With a profile open beside the map, the percentage measures the remaining map width. A phone sheet can expand up to the comparison controls. Very short screens tuck the profile away until comparison ends. The selected place stays in shared links.
- **Overlay** blends B over A. Use the slider to set the opacity. Names follow the more visible map, with B taking precedence at 50%.
- **Differences** uses the topmost polygon at each sampled pixel. Purple hatching means only A has a name. Blue hatching means only B has one. Gold means both maps name the location differently. Unmarked areas include matching names and places with no names on either map. The test uses stored territory names before display aliases or translation. Names and outlines can change with the source or its terminology. No conclusion about conquest, continuity or sovereignty follows from the highlighting alone. A supplies the labels. Zoom in for features smaller than one sample.

Tap a point or press Enter on the map to compare the two records. Choose one to leave comparison and open its profile, or trace the point through the atlas. Starting the magnifier returns to A. If B fails, the primary map remains usable. Retry from the comparison bar or end the comparison. PNG export waits until both maps are ready and credits both sources.

**History at a point** opens from a place profile or Explore. Choose a map point with a tap, or move the map with the arrow keys and press Enter. The crosshair tracks the same coordinates across dated observations. Expand a group to see the dates it contains. Choose a date to open the corresponding map and territory at that location. Blank outlines, places outside recorded polygons and failed downloads have distinct labels. Retry to recover missing tiles. Escape or the close button cancels a running lookup. The last point remains available in Explore for this tab.

**Timeline settings** offers a full view and scales marked in centuries, decades or individual years. Playback steps through actual observations and includes the requested range endpoints. Pick a start, end, direction, speed and optional looping, then apply the settings and press Play. With crossfade on, the previous frame stays visible while the next map loads. In Differences mode its legend stays with it. The frame clears if you stop playback, end comparison, move or resize the map, or if the request fails. Reduced motion disables crossfades. Arrow keys on the timeline step one year at a time and skip year zero.

Shared links, bookmarks and opt-in resume preserve the comparison, timeline settings and any marked history point. Playback restores paused. Point coordinates in shared links are public to recipients. Interacting with playback can preload the two neighboring observations unless the browser reports data saver mode. Successful Wikipedia summaries are reused by title and edition for up to 24 articles in memory. Closing a profile cancels its unfinished request.

### Living History in v1.4

In **Explore**, open **Events and battles**. Search by title, location or participant, or choose **Featured accounts**. Journey stops are searchable by their displayed English, French and Arabic place names in any interface language. Filter by category, broad geographic region and an inclusive date range. In both the event list and the archive, enter a positive whole year and choose BCE or CE separately for each endpoint. The closest years appear first. An event opens its own date, location and references alongside the date of the map in use. Try Hastings in 1066 or compare the siege of Bursa in 1317 with the account of its capture in 1326.

Turn on **Mark events on the map** in the catalog or **Event markers** in Layers. Markers follow the timeline year, category and region. Text and date filters narrow the list only. A numbered marker opens a list of every event grouped there. The selected event stays highlighted. The list for the current year in Layers also works by keyboard. Comparison, point picking and the magnifier temporarily hide markers. Shared links, bookmarks and optional resume keep the selected event and active marker filters. PNG credits reflect the records shown. If the event layer fails, use **Events unavailable. Retry** below the header. The profile or magnifier stays open, and PNG export becomes available again once all requested layers load.

Open **Historical archive** to browse maps, photographs, artworks and objects. Search for a title, place, creator or accession number. Dates filter by the recorded range for the work. An event profile opens the archive at its year. Each preview opens a larger copy with the original record, credit and terms. Regional matches and other period illustrations can provide context for a different subject.

Search the map for **Dilbat** to see how an ancient settlement is dated. Settlement profiles include the evidence window, rounded coordinates, reported accuracy and catalog source where available. The atlas loads settlement descriptions, event records, illustrated accounts and the archive catalog on demand from local files. If an optional file fails, use **Retry**. The original gallery remains available if the extended archive cannot load.

### Journeys in v1.5

Open **Explore → Journeys and empires → Browse journeys**. Search by title, place or year. Try **1066** to follow several events in the same year, or use **Surprise me** to visit each of the 22 journeys once per round. A featured event also offers **Follow this journey**.

Read at your own pace. The arrows move between stops. Select the stop counter to jump to any point in the journey. You can change language or continue reading while the map loads. The diamond marks an approximate location, and the text names the map source and date. Of 123 stops, 58 use an earlier map. **Locate stop** brings the marker back after a pan or comparison. On a short screen, scroll the story or use the down arrow beside the stop counter. The final stop suggests another journey nearby in time.

Close the journey panel or press Escape to return to the map. **Resume** in Explore returns to the most recent stop in this tab. Shared views, saved collections and opt-in session restore preserve an open journey. Each **Quiz** has three questions. Choose an answer to see the explanation, revisit its source stop or continue to your score. Changing languages keeps the attempt. Answers and scores stay in memory in the current tab, disappear on reload and never appear in a shared link.

Open **Empires through time** to find a historical profile by its displayed title, original name, capital or ruler. Sixteen journeys also link directly to a profile. Use the date selector or arrows to change intervals. The left arrow goes to an earlier interval and the right arrow to a later one in all three languages. Tap or drag the area chart, or focus it and press the arrow keys to select a single year. Time runs left to right and skips year zero. Hatched periods have no observation. **Fit each outline** magnifies even small territories. Turn it off to compare successive outlines at a common scale.

**Profile link** captures the profile, year and scale choice together with the underlying map. Close the profile to return to that view. **Open atlas** takes you to the selected year on the regular atlas, whose source and boundary date can differ from the profile.

## Hosting

The static folder works offline for the map and local notes. Optional Wikipedia material requires internet access. No subscription is needed to use these files. GitHub Pages supports public repositories on GitHub Free within its limits. In Settings → Pages, select **Deploy from a branch**, branch **main**, folder **/docs**. GitHub publishes changes from this folder automatically. No custom domain, paid plan or metered backend is needed. A provider can change its terms. Keep a local copy. ChatGPT Sites is a separate editing project and requires an eligible plan.

## Historical map overlays

Open **Explore → Historical map overlay**. Choose a sheet and select **Show historical map** to keep your current year or **Go to** to move the timeline to its printed year. Matching archive items also open the aligned copy. Use the percentage button to hide the image and restore the previous opacity. Adjust the slider with the arrow keys or touch. **Fit historical map** returns to the sheet’s coverage. Open its date for the source, terms and checks. Close the bar to remove it. Starting a comparison closes the scan, and opening a scan ends comparison.

Eight public-domain Geographicus maps from Wikimedia Commons cover the Arabian Peninsula (1771), Africa, South America and the eastern United States (1799), Korea and Japan (1809), Australia and neighboring islands and France (1814), and the world between 58° S and 77° N (1855). The original gallery previews include their margins. Each separate map layer has been aligned to the printed graticule and cropped. Insets or titles can leave transparent areas. The world map can show a fine join at 60° E.

The reported root mean square errors measure two different things. Independent grid intersections test alignment to the printed coordinates. Landmarks compare the depicted sites to present-day coordinates. For example, the 1771 sheet has a grid error of about 3.9 km and a landmark error of about 82 km. These figures apply to the sampled points. Geography, names and claims reflect the source. The atlas never derives a border from a scan.

The bar shows the printed date and the actual border observation separately. The scan moves with the map as you pan, zoom or use the magnifier. Saved views, links and session restore remember the sheet and opacity. A failed load offers **Retry** and prevents a misleading export. PNGs credit visible scans alongside the border sources. Use the [archive credits](docs/credits/archive.txt) for rights and [calibration records](tools/archive/calibration.json) for the measured points.

## Install and offline maps

On the hosted atlas, open **Explore → Install and offline maps**. Use **Install ClioScroll** when available or the browser’s install or home-screen menu. Installation support varies by browser. The first successful online visit saves about 4.1 MB of app resources, including the 1914 map, terrain, search indexes, translations and credits. Check for the saved-map confirmation before disconnecting. HTTPS or a secure loopback address is required for automatic offline storage. Direct file opens use the extracted assets and do not register a service worker.

Each map pack includes point history for its source dates. Save all three map packs to trace a place through every available observation. Journeys need the corresponding map dates for their backgrounds. The 1914 map stays available without optional packs.

| Optional pack | Contents | Approximate size |
| --- | --- | ---: |
| Historical Basemaps and Natural Earth | Remaining base maps and the 2022 observation | 37.0 MB |
| Cliopatria | 62 additional dates | 14.3 MB |
| CShapes | 124 annual layers for noncommercial use | 52.5 MB |
| Journeys and events | Settlement descriptions, events, stories, quizzes and empire profiles | 17.0 MB |
| Image archive | Catalog, gallery previews and portraits | 120.3 MB |
| Historical map overlays | Eight aligned scans | 9.1 MB |

Sizes describe the bundled files in decimal megabytes. Network compression and browser storage overhead vary. Downloads are opt-in and can be canceled. Progress and saved versions are shared across tabs at this atlas address. Each pack downloads into its own cache. The worker checks the exact size and SHA-256 of each file before saving the completed pack’s version and cache name in IndexedDB. Older data stays intact until its replacement succeeds. During an update, leave room for both copies.

Choose **Check for updates** while online. When an update is ready, close all tabs and app windows for that copy of ClioScroll, then reopen it. Update changed packs before using them offline. A failed update leaves the current edition in place. Reconnect and use **Retry** or **Repair** for interrupted downloads or files removed by the browser. If storage is disabled, allow site storage or use an extracted ZIP. Browsers may evict stored content at any time.

**Remove** deletes that pack only. Bookmarks and the optional saved session record view settings separately. A bookmarked date, gallery item or scan still requires the corresponding files. Clearing all site data can erase both downloads and saved views. Wikipedia articles, external images and source websites still require a connection.

## Sources

See the in-app About panel and the license files in docs. Historical outlines are approximate and may represent cultural areas, conflicting claims or colonial administration. Blank areas do not imply that nobody lived there. Dates are map observations. City coverage is selective.

## Coverage and provenance

The timeline spans 5000 BCE through 2022 CE. There are 238 observations. A piecewise timeline gives recent centuries more room. Every year from 1886 to 2019 has a map. Select any intervening year to see the preceding map, labeled with its actual date. The date is a whole-year reference and does not resolve changes within the year. Treat early outlines as interpretations. Political control, cultural affiliation and settlement patterns are different concepts even when represented by similar polygons.

- 51 historical layers come from [Historical Basemaps](https://github.com/aourednik/historical-basemaps/tree/2bc211ee968eef5706857a171e68c199ae47c80f) by André Ourednik and contributors. The adapted border data retains GPL v3. Coordinates are rounded, label points calculated, and a few names adjusted, including China and Greenland in 1914. This atlas inherits source inaccuracies. Features south of 60° S are omitted from the interactive view.
- 124 additional years use [ETH Zürich CShapes 2.0](https://icr.ethz.ch/data/cshapes/) from Schvitz and colleagues. These are 1 January observations using the Gleditsch–Ward date fields. The original 52 atlas dates retain their original sources. Switching datasets can change coastlines, classifications and names. The annual files in docs/annual are a separately licensed **CC BY-NC-SA 4.0** adaptation for noncommercial use. See [full citation and changes](docs/annual/SOURCES.txt). The background coastline is public-domain Natural Earth.
- The 2022 reference uses [Natural Earth](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2) v5.1.2 countries and populated places at 1:50m. The terrain is derived from Natural Earth shaded relief at the same scale. These are public domain.
- [Cliopatria v0.2.2](https://doi.org/10.1038/s41597-025-04516-9) by Bennett and colleagues supplies 5,982 outlines across 62 more dates, including 117, 476, 632, 750, 1066, 1206, 1453, 1521, 1648, 1789, 1812 and 1871. These CC BY 4.0 adaptations sample inclusive source intervals. Profiles show the interval and approximate area when available. Four Maynila records retain the Luzon polygon and omit disconnected islands and the combined area. Some early reconstructions use later names. Profiles preserve original entries and withhold misleading article links for reviewed ambiguities. Read the [source notes and changes](docs/credits/sources.txt).
- The historical settlement list contains 197 editorial windows and 1,257 sites from [Pleiades v4.1](https://github.com/isawnyu/pleiades.datasets/releases/tag/v4.1), © Pleiades contributors, CC BY 3.0. The 46 editorial period notes and 1,257 distinct English site descriptions are separate collections. Pleiades coverage is strongest in the ancient Mediterranean. Evidence can be discontinuous. A site window cannot establish a precise founding date. Nearby map comparisons sample the same point on adjacent maps. They do not establish the date of a political change.
- The event list has 3,448 dated records. It combines 123 trilingual featured accounts, 2,378 battles from [Tristan Hotham’s Every Battle](https://github.com/Tristan-Hotham/every-battle/tree/67bf276d93ef942dc592d1732630e05c530a1fc5) under CC BY 4.0 and 965 [NOAA earthquake records](https://doi.org/10.7289/V5TD9V7K) of magnitude 7.5 or higher. Eighteen battles share a Wikidata identifier and year with a featured account and appear once. Event regions overlap and locations are approximate. Catalog magnitude scales vary. Earthquake localities may use modern names.
- Battle coverage favors recent European conflicts. A year can refer to the start of a longer action. For 1,350 battles, partial participant lists come from Wikimedia’s CC0 Wikidata records. Their order does not identify opposing sides. Separate, referenced outcome notes cover 54 battles. Featured accounts carry their own references in [chapters 1–10](docs/credits/stories-01-10.txt) and [chapters 11–22](docs/credits/stories-11-22.txt).
- The 32 historical profiles use 1,290 inclusive intervals from Cliopatria under CC BY 4.0. Four series list their component territories. Five have a gap. Each area is a source estimate in square kilometres. Simplified outlines use coordinates rounded to 0.01°. Partial observations, including selected British dependencies, cannot establish total extent, continuous control or a date of foundation or collapse. Rulers, wars, earlier states and later associations are examples from different periods. The links do not establish legal succession. Niani is a proposed location for Mali’s medieval capital. The Holy Roman Empire had an itinerant court.
- Each question points to an account and its sources. See the [quiz references](tools/sources/quiz-sources.md) for supporting material and qualifications.
- Local Wikimedia Commons thumbnails, authors, source filenames and individual licenses are indexed in docs/art.js. Open the linked file page for the original. Photos of surviving sites and later depictions illustrate the subject. They are not claimed to be images made in the selected year. The dated inset is available even without a matching photograph.
- Opening a named place may contact Wikipedia and load a Wikimedia thumbnail. The atlas uses English Wikipedia language links to find the selected edition and labels English fallback excerpts. General article excerpts belong to Wikipedia contributors under CC BY-SA 4.0. Follow the article history for authors and the file link for image rights. No user account or API key is used.

### Language coverage

The [coverage report](docs/coverage.json) counts entries with language-specific text or labels, including proper names retained in the local spelling. An appearance counts each named territory row on each map. Repeated names share a lookup key. All 5,982 Cliopatria names, 20,219 CShapes names and 241 Natural Earth names have both added languages. Historical Basemaps has French labels for 8,687 of 10,457 appearances and Arabic for 8,627.

| Material | Total | French | Arabic |
| --- | ---: | ---: | ---: |
| Territory appearances | 36,899 | 35,129 | 35,069 |
| Distinct territory keys | 4,052 | 2,811 | 2,767 |
| Historical settlement names | 1,454 | 202 | 202 |
| Sites with additional search names | 200 | 125 | 128 |
| Modern settlement names | 1,130 | 1,130 | 1,130 |
| Pleiades descriptions | 1,257 | 0 | 0 |
| Period notes | 46 | 46 | 46 |
| Territory cautions | 109 | 109 | 109 |
| Featured accounts | 123 | 123 | 123 |
| Journey titles | 22 | 22 | 22 |
| Distinct stop names | 106 | 106 | 106 |
| Complete quiz questions | 66 | 66 | 66 |
| Historical profile names | 32 | 32 | 32 |
| Distinct profile reference labels | 271 | 271 | 271 |
| Profile references with a matching article edition | 271 | 269 | 258 |
| Battle titles | 2,378 | 2,307 | 1,361 |
| Battle records with short descriptions in this language | 2,378 | 1,631 | 545 |
| Participant labels | 982 | 918 | 723 |
| Separate outcomes | 54 | 54 | 54 |
| Earthquake localities | 965 | 0 | 0 |
| Gallery captions | 928 | 97 | 97 |

The interface and context labels work in all three languages. English Pleiades descriptions, original NOAA place names and the 831 additional archive titles retain their catalog wording. Five Pleiades sites have both French and Arabic display labels. Other missing names and descriptions fall back to the source text. Some credits, reference titles and writing inside images remain in their original language. Where an article edition is missing, a translated profile label can open an English source. These links carry a language notice.

An additional 253 search terms come from Wikidata contributors (CC0) and Pleiades contributors (CC BY 3.0). They cover 200 distinct sites, 53 with both languages. Each alias belongs to one Pleiades ID. The original title, point, evidence window and modern city record remain separate. Search for **Sousse** or **سوسة** in 117 CE and in 2022 to see how the two identities rank. A modern locality can identify an ancient site without implying continuous occupation. Profiles identify the provider and link the selected record. See the [name credits](docs/credits/site-aliases.txt).

## Reading the evidence

Select a place to switch between **Borders**, **Old maps** and **Period images**. Select a picture to enlarge it. Source links open the original file records. The local gallery contains 286 maps and 642 period images. The original 40 maps, including identified copies and a modern reconstruction, and 57 period images are joined by 246 public-domain Geographicus scans from Wikimedia Commons and 585 CC0 images from the Cleveland Museum of Art. See [archive rights](docs/credits/archive.txt). Try Paris in 1914 or Rome in 100 CE. Coverage is selective. An empty category includes a link to search Commons independently.

The map badge compares the selected year with the boundary observation. The separate precision line uses the historical source’s BORDERPRECISION field when available. A matching date does not establish territorial certainty. The image badge compares the work or object date with the selected year. Copies, uncertain dates, modern reconstructions and nearby examples carry qualifications. World maps offer broad context and can omit the selected place. No image is used to derive a border automatically.

The [original gallery](docs/gallery.js) and [extended catalog](docs/archive.js) record dates, relevance, source URLs, credits and licenses. Relevance windows are editorial limits on nearby context. Images are locally resized WebP previews under the licenses listed for each original, including applicable share-alike terms. Do not apply the application license to third-party media. General Wikipedia material remains separate.

## Maintaining the atlas

The checked-in static files are ready to serve. To regenerate the original geography, make a scratch directory with Node, polylabel and sharp. Copy tools/prepare.mjs and tools/annual.mjs there. Download [CShapes GeoJSON](https://icr.ethz.ch/data/cshapes/CShapes-2.0.geojson) as raw/cshapes.json. Place the historical index in raw/index.json and the GeoJSON snapshots in `raw/<signed year>.json`. Use Natural Earth ne_50m_admin_0_countries.geojson as raw/2022.json and ne_50m_populated_places_simple.geojson as raw/capitals.json. Unpack SR_50M.zip into relief/. Run node prepare.mjs and then node annual.mjs, each with the absolute docs path. This replaces the date index. Run the integration steps below to restore the additional dates. The optional tools/art.ps1 importer requires PowerShell 7 and the atlas directory path. Review licenses and update the illustration associations in controls.js after importing.

### Rebuilding Living History and Journeys

Use Node 22.12 or later, preferably Node 24. Read the [historical source instructions](tools/sources/README.md) and [archive instructions](tools/archive/README.md) first. Make the recorded version of sharp available to the optional archive tools. In the commands below, replace RAW, TABLES and STAGE with three separate scratch paths outside the checkout. The source downloads and initial archive build need a network connection. Keep raw downloads and caches out of the served site.

```sh
npm ci --ignore-scripts --prefix tools/sources
npm test --prefix tools/sources
node tools/sources/inputs.cjs RAW
node tools/sources/generate.cjs RAW TABLES
node --test tools/archive/*.test.cjs
node tools/archive/bundle.cjs build STAGE --fetch
node tools/archive/bundle.cjs verify STAGE
node tools/integrate.cjs TABLES STAGE
node tools/scans.cjs STAGE
node tools/journey-data.cjs TABLES
node tools/context.cjs
node tools/history.cjs --verify
node tools/coverage.cjs --write
node tools/packs.cjs --write
```

Integration verifies the 107 pinned tables and all 831 new gallery previews. It preserves existing map row order. The scan importer checks the stage’s eight records against the calibration and credit files, then verifies each WebP’s byte count and hash. It writes the lightweight `docs/scan-layers.js` index and individual data URL scripts under `docs/overlays`. The scripts load on demand and preserve readable canvas pixels for local PNG exports. Keep raw source images, caches and proofs outside `docs`.

For reviewed name changes alone, run `node tools/integrate.cjs TABLES STAGE --labels-only`. This also derives `docs/site-aliases.js` from the original site table, the separate frozen snapshot and the [reviewed name decisions](tools/sources/site-aliases/README.md). Follow that guide for provider refresh, audit and source pinning. Refresh the coverage report after any translation or collection change and regenerate the offline index last. The neighboring map descriptions and point history share the same millidegree boundary convention.

The journey importer verifies the empire index and all 32 interval tables. It writes `docs/empires.js`, one file per profile under `docs/evolution` and `docs/questions.js` from the [reviewed quiz bank](tools/sources/questions.json). Profile numbers follow the order in the index, starting at one. Preserve these numbers and the stop IDs for shared links. Individual profiles and quiz questions load only when needed. Edit stop place names and additional profile captions in `docs/journey-core.js`.

After any geography, date or source-order edit, run `node tools/history.cjs --verify` from the repository root. It reads the checked-in date index and border scripts, writes `docs/history-index.js` and independent 15° tiles under `docs/history`, and checks them against unsliced paths. The tiles retain millidegree vertices, original labels and source row numbers. See [point history sources and rights](docs/history/SOURCES.txt). Hosted lookups run in a worker. Directly opened files and browsers without workers load the same small tiles in batches on the main thread. Only tiles for the chosen point are loaded. Keep the versioned tile requests and index together.

### Offline index and standalone release

After editing any served file, run `node tools/packs.cjs --write` and commit `docs/packs.js` and the release marker in `docs/sw.js` together with the changes. Run `npm run packs` to fail on drift. The app uses a scope-relative manifest and caches scoped to each installation path. The release marker joins the worker and its index so an interrupted deployment cannot install mixed versions. Preserve the query versions for dynamic scripts and history tiles in the pack generator when changing resource URLs. Serve the files without rewriting their contents. `.gitattributes` keeps served text in LF format even with Git’s Windows line-ending conversion enabled. Use `node tools/icons.cjs` only when refreshing the install icons from `docs/rose.svg` with the archive toolchain.

Run the full local checks below, commit the reviewed tree and use Git with `git archive --mtime` support. Choose a new ZIP filename outside the checkout.

```sh
npm run release -- ../ClioScroll-2.0.zip
npm run release -- --verify ../ClioScroll-2.0.zip
```

Packaging requires a clean Git checkout. It reads canonical files from `HEAD:docs`, sets a fixed timestamp and excludes the internal plan and design. The verifier accepts stored or DEFLATE entries with zero flags, compares the local and central headers and checks the member paths, lengths, checksums and decoded content against Git, including the root page, all packs, licenses and credits. Keep the reported SHA-256 with the distribution. Extract and open `index.html` without a server before publishing. The [live atlas](https://gipsit.github.io/ClioScroll/) and [source repository](https://github.com/gipsit/ClioScroll) remain separate from the versioned standalone ZIP.

Application code and the adapted Historical Basemaps layers are distributed under GPL v3, see docs/LICENSE.txt. CShapes adaptations retain CC BY-NC-SA 4.0. Cliopatria and Every Battle adaptations retain CC BY 4.0, Pleiades retains CC BY 3.0 and Wikidata contributions are CC0. Keep the files in `docs/credits` with the atlas. Third-party images and excerpts retain their individual terms.

## Running checks

Use Node 24 and Git with `git archive --mtime` support for local verification. The release test creates a temporary Git repository to check that Windows line endings leave the ZIP unchanged. The static atlas runs independently of the development dependencies. Run the following commands from the repository root. The media preparation tests use sharp 0.35.6. Installing it with the `tools` prefix keeps it separate from the app. A matching installation on `NODE_PATH` also works. The browser checks default to Edge on Windows and Chromium elsewhere. Install Playwright Chromium where needed with `node node_modules/playwright-core/cli.js install chromium` after the first command.

```sh
npm ci --ignore-scripts
npm ci --ignore-scripts --prefix tools/sources
npm install --no-save --package-lock=false --prefix tools sharp@0.35.6
npm run verify
```

The Node tests check geometry, the date catalog, search ranking, localized names, media metadata, shared view validation and neighboring colors. The regression suite exercises the seven reliability cases plus slow, incomplete and failed resources. The browser suite opens the offline files at desktop and phone sizes. The language suite intercepts requests locally to check translations, RTL layout, cookie persistence and blocked storage. The browser and language scripts also accept a hosted URL as their first argument and write screenshots to the temporary directory.

The exploration suite checks links, private collections, unavailable storage, exports, discovery, keyboard navigation, the magnifier, touch controls and layout. It runs axe-core accessibility checks at 1440 × 900, 390 × 844, 320 × 844, 375 × 667 and 844 × 390. Set `CLIO_EVIDENCE` to choose the destination for screenshots and downloaded PNGs. The default is the temporary directory.

The Time Machine suite covers playback across BCE and CE, source labels, split and overlay controls, point history via HTTP and local files, cancellation, retry, comparison links and PNG credits. It includes accessibility checks and a short landscape phone.

Living History tests check dates, source hashes, profile warnings, search, shared links, filters, marker groups, PNG credits, gallery details, keyboard focus, slow responses, retry and accessibility. Use `npm run test:living` for these focused checks or `npm test` and `npm run test:browser` for all application tests. The source and media preparation suites listed above are separate.

Run `npm run test:journeys` to check all stop dates, translations, answer keys, source intervals and generated files. Browser checks cover a full journey, same-year stops, score and retry, saved links, profile gaps, marker recovery after an interrupted load, touch and keyboard navigation and accessibility.

`npm run verify` runs the application, source, alias and archive tests, checks coverage and pack hashes, then exercises the browser flows locally. No hosted test workflow or deployment is needed. `npm run test:interactive` focuses on visible labels and controls, short viewports, aligned scans, local ZIP behavior and the service worker. Its loopback tests install under two paths, shut down the server and exercise offline navigation, multiple tabs, cancellation, missing or corrupt data, unavailable storage and failed upgrades.

Set `CLIO_BROWSER` to `msedge`, `chromium`, `firefox` or `webkit` to choose an engine. For additional Playwright engines, install the matching binaries with `node node_modules/playwright-core/cli.js install firefox webkit`. Run `npm run test:browser` with each selected engine.
