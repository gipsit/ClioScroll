# ClioScroll 2.0 implementation plan

**Delivery update, 20 December 2026.** The original plan included a hosted test run. The project owner chose full local verification with npm run verify and one Pages deployment. The release omits the proposed GitHub Actions test workflow.

> **For agentic workers** Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal** Deliver the approved atlas roadmap in six locally tested milestones and one deployment.

**Architecture** Modular plain scripts share a bounded map store and pure geography, time, search and state helpers. Use compact sourced data, lazy browser loading and local fallbacks.

**Tech stack** Canvas, Web Workers, service worker, IndexedDB, Node 22+, Playwright and GitHub Pages.

**Spec** [Acceptance contract](../specs/2026-12-20-atlas-design.md)

## Global constraints
No server, account, analytics or required build. Keep English, French and Arabic, literal source dates, offline file support and separate licenses. Never publish an intermediate version. Tests should fail first, pass after implementation and remain in later runs. Each milestone includes a README update and a local commit restricted to reviewed paths.

## Review focus
- A translated place name shared by multiple polygons must preserve its selected geometry.
- Interrupted loads must not replace the latest year or its source.
- Malformed shared state or denied storage must leave the atlas functional.
- Different datasets and missing years require explicit dates and uncertainty.
- Offline installation, updates and a failed pack download must keep the core atlas usable.

## Task 1 — Reliability
- [ ] Reproduce all seven review cases in tools/regression.cjs including 1800 United Kingdom west of 70° W, 1990 Saint Petersburg and 1914 China. Run node tools/regression.cjs and confirm failures.
- [ ] In docs/search.js rank candidates before deduplication. In docs/controls.js handle focused search and dismissal. In docs/app.js restore by stable id, handle stale responses and clear invalid state. Fix home in docs/index.html.
- [ ] Test failure and recovery, add geometry, catalog and data validation and run node --test tools/*.test.cjs tools/test.cjs, node tools/regression.cjs, node tools/browser.cjs and node tools/languages.cjs. Include these checks in local verification. Commit v1.1 locally.

## Task 2 — Exploration
- [ ] Test valid and malformed view fragments, blocked storage, private bookmarks, PNG export and phone sheet heights in tools/explore.test.cjs and tools/explore.cjs. Confirm missing features fail.
- [ ] Create docs/state.js with encodeView(view) and decodeView(hash), docs/explore.js with collection, share, resume, PNG, discovery, nearby selection, timeline options and mobile controls. Use docs/style.css and a second stylesheet for responsive themes. Apply neighbor palette and magnifier to the map. Group search results by time.
- [ ] Run new tests plus baseline, check both directions and source credits. Commit v1.2 locally.

## Task 3 — Time Machine
- [ ] Pin BCE crossing, comparison date fallback, shared comparison, history at Rome and cancellation in tools/time.test.cjs and tools/time.cjs. Confirm red.
- [ ] Implement docs/time.js and docs/compare.js, paired map retrieval, labels, drag, opacity and classification differences, timeline scales, reverse/range/loop/speed and optional crossfade. Add docs/history-worker.js and a local fallback. Cache article requests and prefetch adjacent observations.
- [ ] Run suites and inspect screenshots at narrow and wide sizes. Commit v1.3 locally.

## Task 4 — Living History
- [ ] In tools/content.test.cjs check the spec counts, physical local images, provenance, dates and coordinates. Require multilingual output and a coverage report. Exercise filters and navigation with tools/living.cjs.
- [ ] Source and validate dated layers, notes, names, settlements, events, battles and gallery media using import tools and versioned source records. Preserve licenses and reduce transfer costs. Integrate with docs/events.js, docs/exhibits.js, search, profiles and map dates.
- [ ] Run content, profile and navigation tests and compare source metadata with local results. Commit v1.4 locally.

## Task 5 — Journeys
- [ ] Require 20 or more journeys, locatable steps and answerable quizzes with references. Exercise complete journeys, empire and quiz flows via tools/journeys.cjs.
- [ ] Author docs/stories.js and implement docs/journeys.js with chapter navigation, map focus, historical areas, dated context, related figures, quizzes and discovery.
- [ ] Check every route against source dates, localized text and map availability. Commit v1.5 locally.

## Task 6 — Interactive Atlas
- [ ] Fail tools/offline.cjs on missing install support, unavailable packs and unsupported overlay controls. Check offline reload, failed downloads and recovery.
- [ ] Implement docs/overlays.js, docs/offline.js, docs/sw.js, manifest, icons and pack manifests. Document import, source and offline update procedures. Create release tooling for an extracted ZIP and validate archive contents.
- [ ] Run all Node and HTTP, direct file, RTL, responsive, error, accessibility and offline browser checks locally. Inspect rendered evidence, ZIP and clean status. Commit v2.0 locally. Verify current remote, publish once and check GitHub Pages against the tested commit.
