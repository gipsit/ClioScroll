# Rebuilding the historical data

The atlas uses static files. These optional Node 22.12+ tools create an intermediate set of JSON tables for maintainers. The generated runtime needs neither Node nor a live API. See [source credits and conditions](SOURCES.txt), [sources for chapters 1–10](story-sources-01-10.md) and [chapters 11–22](story-sources-11-22.md).

The [quiz bank](questions.json) is an editorial input separate from the 107 generated tables. Each question points to a journey stop. See the [question sources and checks](quiz-sources.md). After rebuilding the tables, run `node tools/journey-data.cjs TABLES` from the repository root to package the quizzes, empire index and individual profiles. Keep the empire order stable because the one-based row numbers identify profiles in shared links.

## Reproduce the checked-in edition

Run these commands **from this directory**. Choose a scratch location outside your checkout for the large downloads and use an empty directory for each build.

```sh
npm ci --ignore-scripts
npm test
node inputs.cjs /scratch/clio/downloads
node generate.cjs /scratch/clio/downloads /scratch/clio/tables
```

On Windows, replace the paths with paths such as `D:\scratch\clio\downloads`. Only `inputs.cjs` requires the network after dependency installation. It downloads about 77 MB from specific repository commits, checks the SHA-256 of each file and never overwrites a failed input. The generator checks the raw bytes again, decodes one known ZIP member in memory and checks the extracted GeoJSON. It checks the 107 JSON tables against `frozen/checksums.json` before writing. A standalone build uses about 200 MB of disk space and can be run with less after dropping the raw inputs.

## How to interpret the tables

- The 62 `maps` files sample Cliopatria POLITY records on dates in `dates.json`. Inclusive source intervals can extend beyond the slider range. Display the actual map date, the interval and the source. Rows use name, SVG path, label longitude and negative latitude, label clearance, parent name, bounds, map class and a metadata object with the source interval, area, Wikidata ID and Wikipedia article. Overlapping areas are sorted largest first. Dependent aggregates are omitted. A blank region is a gap in coverage. For Maynila on the 1521, 1526, 1560 and 1571 maps, the importer only uses the original Luzon outline and withholds the combined area. The additional Ryukyu polygons are left unassigned. The check fails if the source geometry changes unexpectedly. See the editorial notes in SOURCES.txt.
- `evolution` contains 32 separate profiles. Each date tuple gives the inclusive start and end, source area in square kilometres, and an index into the path array. Grouped empires retain a parallel list of source components at every step. The name can span changes in political form or refer to a subset of territories. The first and last windows do not establish dates of foundation and dissolution. Area peaks refer only to the coverage of this series. Never infer a rate of expansion across a data gap. The geometry is simplified for display. Reported areas come from the source and are independent of the simplified outlines.
- `sites` uses the Pleiades place type and a single precisely located point with certain association. The chosen time bounds describe evidence associated with the point. They do not establish continuous occupation. The source place page identifies its contributors. `frozen/settlement-exclusions.json` records the original atlas towns and coordinates for repeatable exclusion of duplicates. Locations near an existing town, duplicate descriptions and uncertain names are filtered out. The catalog text is in English.
- `battles` uses Every Battle at the commit pinned in `inputs.cjs`. Astronomical years at or below zero are reduced by one to give 1 BCE immediately before 1 CE. Select labeled battles with their own coordinates, at least ten Wikimedia article links and a named conflict. Names and short descriptions in the three languages are keyed to verified Wikidata IDs. `belligerents` contains selective participation statements. Do not infer opponents from the order of the names. `outcomes` contains multilingual summaries with separate links to supporting evidence. The journey steps include additional featured accounts. Reconcile duplicate QIDs when building the event index.
- `quakes` uses published NOAA rows of magnitude 7.5 and above with a valid location and date. The selection ends in 2022. Records can use historical estimates or different instrumental scales. A reference to a tsunami record is not an estimate of its impact.
- `labels` gives French, Arabic and a Wikidata ID. Use just the first two entries for UI labels. Keys were reviewed against the atlas and retained only for matching names. `manual` holds additional editorial translations and overrides. Keep the original source key for matching, fall back to it for untranslated names and do not substitute modern states for ancient peoples.
- `stories` and `empires` are compiled from the pipe-delimited files in `chapters` and `dynasties.txt`. Steps preserve itinerary order, including distinct stops in the same year. Titles and original texts are in English, French and Arabic. The geographic columns in the text sources are longitude and latitude. JSON converts latitude to the atlas’s south-positive vertical axis. `storyrefs` gives canonical article titles, available translations and item IDs. People, places, conflicts, earlier political entities and successors are selected examples. The location of Mali’s medieval capital is uncertain. Mark Niani as a proposed site.

## Updating the edition

The core build is reproducible because it uses curated snapshots of the changing APIs. Optional refresh commands write candidates in a separate scratch directory. Do not use this process as part of a routine build. Public API responses, aliases, identifiers and pagination can change. Respect provider limits. A failed run can reuse its cache. Use a fresh directory for a new edition.

```sh
node refresh.cjs earthquakes /scratch/clio/edition
node refresh.cjs labels /scratch/clio/edition
node refresh.cjs conflicts /scratch/clio/edition
node refresh.cjs articles /scratch/clio/edition
```

The commands gather published HazEL records, multilingual labels for the curated IDs, non-deprecated Wikidata participation statements, and article redirects and language links for the editorial texts. Review each changed item for homonyms, merged or missing records, anachronistic labels, conflicting dates and licensing before updating `frozen`. Keep at least one source for every featured account. Add new identifiers deliberately when changing the selection. Keep raw downloads and network caches out of the repository.

To inspect a deliberate change, run the generator with `--candidate` and a fresh output path. Compare its tables and checksum file with the released version, verify the subject matter and source rights, then update the pinned checksum file only after that review. Rebuild without the flag, run the data integration and regenerate the atlas point indexes. Keep existing source row order stable wherever possible because shared links reference those rows. Run the application tests and inspect the results in all three languages before publishing any future edition.

## Displaying names and warnings

The editorial table includes conventional translations and approximate transliterations. A French label identical to the original is sometimes a retained proper name. Spellings of Indigenous names vary, particularly in Arabic. The map dates and outlines should never be used to establish continuous occupation, a legal border or a precise location.

The separate editorial table `qualifications.json` accompanies the 107 generated tables. Its keys are the unmodified source names of territories. Display each trilingual note with its reference when available. An optional title changes the English label while the catalog retains the original. A topic string replaces the suggested background article. Where topic is null, withhold the original article and the potentially misleading Wikidata link. Omission of that field keeps normal background handling. Some source references describe an individual, a different place or a language. Retain the unmodified source fields in the archived data for checking the original.
