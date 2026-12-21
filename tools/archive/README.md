# Historical archive preparation

Use this optional offline build tool to check the selected source files, regenerate the gallery previews, and align the historical scans. The served atlas needs none of the development dependencies.

## Reproduction

Run the commands from this directory. Use Node 22 or newer with `sharp` available to CommonJS. The recorded Windows x64 build used Node 24.18.0, sharp 0.35.6, libvips 8.18.8 and libwebp 1.6.0. In a scratch copy, `npm install --no-save --package-lock=false sharp@0.35.6` installs the image dependency. A matching installation on `NODE_PATH` also works.

```shell
node --test archive.test.cjs align.test.cjs bundle.test.cjs preview.test.cjs proof.test.cjs screen.test.cjs
node bundle.cjs build STAGE --fetch
node bundle.cjs verify STAGE
node proof.cjs STAGE SHEETS
```

Use fresh scratch directories for STAGE and SHEETS. The build reads the reviewed selection in `manifest.json` and the measurements in `calibration.json`. Only `--fetch` permits the build to request missing images. Rerun without that option for cached inputs. For an offline rebuild into an empty directory, copy only `cache/images/<id>.jpg` and `cache/full/<id>.jpg` into the new stage. The latter holds the eight original map scans.

The build emits `archive.json`, `layers.json`, `coverage.json`, `gallery/*.webp` and `overlays/*.webp`. Keep the metadata files, media and archive rights notice together when preparing an atlas release. Leave `cache`, `stats-all.json`, `alignment.json` and all proof images outside the served tree. The verifier checks the three metadata products against their source records and fully decodes the images, comparing their dimensions, WebP format, file lengths and SHA-256 digests. It also checks the previews for blank or repeated images. For comparison against the original gallery, supply its directory of numbered WebPs as a final argument to `proof.cjs`. Review contact sheets for near duplicates or content issues that automated checks may miss.

The separate provider audit makes new requests when the pagination cache is absent. Run sequentially in a fresh scratch directory for a live comparison.

```shell
node sources.cjs map SNAPSHOT
node sources.cjs art SNAPSHOT
node bundle.cjs metadata SNAPSHOT
```

The historical download used the [Wikimedia Commons Geographicus collection](https://commons.wikimedia.org/wiki/Category:Images_from_Geographicus) and [Cleveland Museum of Art Open Access API](https://openaccess-api.clevelandart.org/api/docs) on 20 December 2026. The importer filters individual licenses, reports an identifying user agent, serializes requests, spaces requests by provider and backs off on transient errors. Follow the [Wikimedia API guidelines](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_API_Usage_Guidelines) and [user agent policy](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy/en). Avoid concurrent downloads or repeatedly requesting the same files.

A changed provider URL, removed file, rights update, metadata correction or new image encoding can stop the comparison or build. Check the individual record before reviewing any change to the pins. Providers can re-encode thumbnails. An exact live replay depends on those source bytes remaining available. No online source is needed to verify the outputs.

## How to read the catalog

- Every `id` starts with `wm` plus a Commons page ID or `cma` plus a museum object ID. `source` links to the individual record. `download` pins the input preview. `original` and `sha1` identify the original Commons file. `inputHash` and `outputHash` are SHA-256 for the downloaded preview and local WebP, respectively.
- A map must have Public domain status, a negative copyright flag, no stated restrictions, the Public Domain Mark and a public-domain category. The manifest records the category names under `rights`. Museum images require a CC0 flag for that object. The gallery retains the provider, source, credit, rights link and original title. Museum rows also retain the credit line, accession, culture, type, collection and technique.
- `sourceTitle`, `sourceCredit` and `rawDate` preserve the normalized provider values, including machine annotations where supplied. `originalTitle` and `dating` remove stray markup and machine tags for display. `title` gives a concise map description or the museum’s own title. A credit may denote the cartographer, publisher or source collection. An accession identifies an unattributed object.
- `from` and `to` are inclusive signed years with negative BCE values and no zero. Map years refer to the cataloged map. Object years use the museum’s earliest and latest estimates. They can differ from the shorter inscription or date in `dating`. A work can depict older subjects and a photograph can be modern. The widest object ranges span centuries. `approx` flags ranges or approximate descriptions and `uncertain` marks explicit qualifications. Keep the literal dates visible.
- `scope` distinguishes city views, regional subjects, world maps and objects associated through a culture. `area` describes the subject or the museum’s cultural attribution. `region` is a broad browsing category. `places` uses the original atlas names as contextual search keys. The special keys `*` and `@Europe` have global and European reach. For instance, an item indexed under Ur may offer broader Sumerian context. A key alone cannot establish the excavation site, governing power, or a boundary.
- `window` widens discovery by a limited number of years on either side. `windowOnly` means the original atlas could only match the key in that extended interval. The date of the object remains unchanged. Coverage counts exclude the two special search keys from distinct name counts.

## Alignment and accuracy

Each derived layer reuses its gallery map ID. The original unwarped preview remains available separately. The outputs are north-up, equirectangular rasters with `bounds` ordered west, south, east, north in degrees. The pixel centers have uniform longitude and latitude spacing. Transparent areas indicate excluded or unavailable content. Some place names, titles, insets, and borders fall outside the chosen area. The world chart excludes polar regions and joins the original sheet edges at 60° E.

In `calibration.json`, the map dimensions describe the uncropped gallery preview. Each control or checkpoint is [longitude, latitude, x, y]. The x and y values start at the upper left in preview pixels and scale to the original JPEG. The algorithm fits the printed graticule to a local quadratic or cubic model, a sinusoidal approximation, or a Mercator model as specified per sheet. It reads the full-resolution original with bilinear interpolation. No modern shoreline or city was used as a fit target.

`gridRMSEpx` measures residuals at fitted graticule points. `checkRMSEpx` and `checkRMSEkm` measure separate intersections withheld from the fit. `landmarkRMSEkm` measures historical landmark marks against present coordinates. The kilometer errors use great-circle distances and an Earth radius of 6,371.0088 km. Individual checks and maxima accompany the RMS values. Measurements cover the source sheet and can extend past the final crop. Historical chart errors and manual reading uncertainty both contribute to the landmark discrepancies. These sparse samples cannot establish precision at unsampled points.

The city checks use ClioScroll’s original settlement coordinates. The 1814 Australia sheet also uses [Geoscience Australia](https://www.ga.gov.au/scientific-topics/national-location-information/geography/extreme-points), the [Cape Leeuwin lighthouse location](https://www.legislation.gov.au/F2022L01056/asmade/2022-08-11/text/original/pdf#page=13) and [Maritime New Zealand’s East Cape lighthouse](https://maritimenz.govt.nz/about-us/who-we-are/our-history-and-heritage/lighthouses-of-new-zealand/east-cape/). The 1771 Arabian Peninsula chart has two longitude scales, checked against the [Paris](https://epsg.io/8903-primem) and [Ferro](https://epsg.io/1055-datum) meridians. Layer notes explain the registration choices. Use the overlays for historical comparison. Read the original scan for printed details.
