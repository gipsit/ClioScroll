# Settlement search aliases

The atlas can search additional French and Arabic spellings by Pleiades ID. These are alternative search terms. Some name a modern archaeological site, a local designation or an ancient variant. The heading, point, evidence window and English description continue to come from the original settlement table. Count these aliases separately from translated profile titles.

## Offline build

Use Node 22.12 or newer from this directory. Supply the original 1,257-entry site table produced by the historical data generator. Choose a fresh scratch directory for OUTPUT.

```sh
node --test *.test.cjs
node build.cjs TABLES/sites.json OUTPUT
```

Only `site-aliases.json` is needed as input to the static site generator. The same object is available as `require("./build.cjs").build(sites).aliases` for a previously verified site array. Its keys are string Pleiades IDs. Values have three fields in order, French, Arabic and Wikidata item ID. An empty language field has no extra search label. An empty item ID denotes a direct Pleiades name. Keep each entry scoped to the source settlement. Never apply a shared alias to a territory or another city with a similar name.

The build checks the selected site array, source snapshot, decisions, output and counts against their pinned values. `audit.json` is a maintenance report for every source site. It includes the Wikidata screening outcome, count of eligible Pleiades forms and publication decision. For accepted Wikidata rows it also shows the largest distance to the atlas point rounded to metres and the name evidence category. Keep the audit, source snapshot, tests, raw downloads and caches outside the served site.

## Evidence and review

- Wikidata contributors provide [CC0 structured data](https://www.wikidata.org/wiki/Wikidata:Licensing). The query requires the [Pleiades identifier P1584](https://www.wikidata.org/wiki/Property:P1584). Direct statements use the best non-deprecated rank. For a Wikidata match, one site must map to one item and that item to one site. [P31](https://www.wikidata.org/wiki/Property:P31) must include [archaeological site](https://www.wikidata.org/wiki/Q839954) or [ancient city](https://www.wikidata.org/wiki/Q15661340). A single [P625](https://www.wikidata.org/wiki/Property:P625) coordinate must be within 1,000 m of the rounded settlement point. If multiple coordinates are recorded, **all** must be within 250 m. The calculation uses the haversine formula on a sphere of radius 6,371,008.8 m. These are editorial screening limits. They do not increase the accuracy of the original point.
- The [Pleiades v4.1 release](https://github.com/isawnyu/pleiades.datasets/releases/tag/v4.1) supplies names under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Its [GIS field guide](https://github.com/isawnyu/pleiades.datasets/blob/b6a6790f71c45e4a4ef60fce296c506f28f458bf/data/gis/README.md) distinguishes original forms from romanizations. Direct names require the same place ID and name URI, a geographic name, a certain association, an accurate complete transcription and a nonempty attested form. Accepted language tags are fr, ar, arb, arz, arq and aeb, including recorded regional Arabic forms. The filter excludes records typed `associated_modern`, uncertain associations and romanized-only forms.
- Pleiades can classify a modern locality's name as `geographic` when that name is conventionally used for the site. [Barzan](https://pleiades.stoa.org/places/138496/barzan-site-gallo-romain) names a nearby community often used to identify Novioregum. [Al-Maadi](https://pleiades.stoa.org/places/718296310/al-maadi) names the surrounding area. A shared geographic name does not establish an uninterrupted settlement history.
- Both providers use explicit language fields. The selection removes surrounding whitespace and direction marks and normalizes Unicode to NFC. It screens out empty forms, malformed text, lists, wrong scripts, five sites with existing local labels and spelling equivalents already contained in a title after ignoring case, diacritics, Arabic elongation, spacing and punctuation.
- Every candidate needs a decision in `review.txt`. Each line has three pipe-separated fields, the site ID, the chosen identifier and the review basis. A Wikidata Q number accepts useful labels from that item. A suffix `.fr` or `.ar` withholds the other language. A Pleiades slug selects the attested form at `https://pleiades.stoa.org/places/{id}/{slug}`. Two comma-separated slugs can select one form per language. A dash rejects the candidate. The build forbids unreviewed candidates and mixed providers within a row.
- The audit distinguishes a correspondence with a title component, a possible catalog mention and cases requiring further review. A catalog text match is a hint only. All unusual title matches have a recorded explanation or rejection. For instance, [Nimrud and ancient Kalhu](https://archeologie.culture.gouv.fr/nimrud/ar) correspond to one archaeological site. The label for a kingdom at Hatra and a mineral spring at Aquae Cutiliae are excluded. Variant spellings and homonyms remain possible. Historical identity should be checked in the underlying sources.
- The captured English description for [Q496002](https://www.wikidata.org/wiki/Q496002) gives the wrong country for Uronarti. [Pleiades 228359733](https://pleiades.stoa.org/places/228359733) and the [Uronarti Regional Archaeological Project](https://www.cambridge.org/core/journals/antiquity/article/uronarti-regional-archaeological-project-second-cataract-fortresses-and-the-western-desert-of-sudan/E26AB262D6EF7132C7B41C17F71FEB79) place it in Sudan, south of the Second Cataract. The ID, coordinates and name agree. The maintenance snapshot preserves the original Wikidata description for auditing. The reader receives only the Arabic search name أورونارتي and its item ID.

## Updating the snapshot

Refresh only for a deliberate editorial review. Use the existing csv-parse dependency in the historical data tools for the freeze step. A normal offline build requires no packages or network service.

```sh
node refresh.cjs TABLES/sites.json SCRATCH
node build.cjs TABLES/sites.json SCRATCH --freeze
```

The first command downloads one [pinned names.csv](https://github.com/isawnyu/pleiades.datasets/blob/b6a6790f71c45e4a4ef60fce296c506f28f458bf/data/gis/names.csv) and checks its SHA-256 digest. It submits at most eight batches of up to 160 literal Pleiades IDs to the [Wikidata Query Service](https://www.wikidata.org/wiki/Wikidata:Data_access#Wikidata_Query_Service), serially and 180 seconds apart. It identifies the project, caches responses in SCRATCH and stops on failure. Respect [service limits](https://www.mediawiki.org/wiki/Wikidata_Query_Service/User_Manual#Query_limits), including any Retry-After header. Avoid concurrent runs. After a suitable pause, an interrupted run can reuse the same cache. Start a new edition with a fresh folder.

The second command writes an unreviewed `frozen.json` in SCRATCH. The `wd` and `forms` tuples follow the named field lists in `build.cjs`. They retain conflicts, labels, coordinates and directly attested name evidence for independent checks. Never replace the released data automatically. Compare candidates, check source rights, examine mismatches and ambiguous items, then update the review, snapshot, hashes and counts together. Validate the offline build and the site search before release. Preserve [source credits](SOURCES.txt) with the atlas.
