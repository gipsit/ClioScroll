const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  { createHash } = require("node:crypto");

const root = path.resolve(__dirname, "../docs");
function environment(...scripts) {
  const c = vm.createContext({});
  function load(file) {
    const src = path.join(root, file + ".js");
    assert.ok(fs.existsSync(src), "Missing " + file);
    vm.runInContext(fs.readFileSync(src, "utf8"), c, { filename: src });
  }
  for (const file of scripts) load(file);
  return { c, load };
}
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex"),
  copy = (value) => JSON.parse(JSON.stringify(value)),
  date = (y) => Number.isInteger(y) && y && y >= -5000 && y <= 2022,
  point = (p) => Number.isFinite(p.x) && Math.abs(p.x) <= 180 &&
    Number.isFinite(p.z) && p.z >= -90 && p.z <= 60;

function translated(text) {
  assert.ok(text?.length === 3 && text.every((s) => typeof s === "string" && s.trim()));
  assert.match(text[2], /[ء-ي]/u);
}

test("Cliopatria retains all licensed map rows, intervals and the Luzon correction", () => {
  const { c, load } = environment("index", "core", "evidence", "history-index");
  assert.equal(c.years.length, 238);
  const hashes = require("./sources/frozen/checksums.json");
  assert.equal(c.cliopatria.length, 62);
  assert.deepEqual(copy(c.historyIndex.cl.dates), copy(c.cliopatria));
  for (const y of [117, 476, 632, 750, 1066, 1206, 1453, 1521, 1648, 1789, 1812, 1871])
    assert.ok(c.cliopatria.includes(y) && c.snapshot(c.years, y) === y);
  const corrections = [];
  c.receive = (y, rows, context) => {
    assert.equal(hash(JSON.stringify(rows)), hashes["maps/" + y + ".json"], "source " + y);
    const info = c.boundaryInfo(y, y, 1);
    assert.match(info.source, /Cliopatria/);
    assert.match(info.attribution.join(" "), /CC BY 4.0/);
    assert.ok(context["12.49,-41.9"] || y < -750);
    for (const [name, , , , , , , precision, meta] of rows) {
      assert.ok(name && precision === 1 && meta.from && meta.to && meta.from <= y && meta.to >= y);
      if (meta.qid) assert.match(meta.qid, /^Q\d+$/);
      if (meta.area === null) {
        assert.equal(meta.qid, "Q4401247");
        corrections.push(y);
      } else assert.ok(Number.isFinite(meta.area) && meta.area >= 0);
    }
  };
  for (const y of c.cliopatria) load("data/" + y);
  assert.deepEqual(corrections, [1521, 1526, 1560, 1571]);
});

test("adjacent map descriptions include exact boundaries just like point history", () => {
  const { c, load } = environment("index");
  c.receive = (y, rows, h) => {
    assert.equal(y, -323);
    assert.deepEqual(copy(h["35.19,-24.4"]), ["Blemmyes", "Saharan pastoral nomads"]);
  };
  load("data/-323");
});

test("all dated site notes retain source IDs, English text and precise evidence windows", () => {
  const { c } = environment("index", "core", "sites", "cities", "site-notes", "notes");
  const fields = c.settlements.filter((p) => p.pleiades);
  assert.equal(fields.length, 1257);
  const restored = c.sites.map((p) => ({ ...p, text: c.siteNotes[p.id] }));
  assert.equal(hash(JSON.stringify(restored)), require("./sources/frozen/checksums.json")["sites.json"]);
  assert.equal(c.settlements.length, 1454);
  assert.equal(new Set(fields.map((p) => p.pleiades)).size, fields.length);
  assert.equal(new Set(Object.values(c.siteNotes)).size, fields.length);
  assert.ok(c.notes.length + fields.length >= 500);
  for (const p of fields) {
    assert.match(p.pleiades, /^\d+$/);
    assert.ok(point(p) && p.loc && p.radius > 0 && p.radius <= 500);
    assert.ok(date(p.start) && date(p.end) && p.start <= p.end && !p.wiki);
    assert.ok(c.siteNotes[p.pleiades]?.length >= 80);
    assert.equal(c.cityId(p.x, p.z, p.start), p.id);
  }
  for (const name of ["Beirut", "Tbilisi", "Dushanbe"]) {
    const old = c.places(100).find((p) => p.name === name);
    const current = c.places(2022).find((p) => p.name === name);
    assert.ok(old.pleiades && !current.pleiades && current.id !== old.id);
  }
});

test("reviewed secondary names stay on the original 200 site IDs and retain the source", () => {
  const { c } = environment("sites", "site-notes", "site-aliases");
  const sites = c.sites.map((p) => ({ ...p, text: c.siteNotes[p.id] }));
  const names = copy(c.siteAliases);
  assert.deepEqual(names, require("./sources/site-aliases/build.cjs").build(copy(sites)).aliases);
  assert.equal(Object.keys(names).length, 200);
  assert.deepEqual(names["893987"], ["", "تل الدليم", ""]);
  assert.deepEqual(names["894019"], ["Nimroud", "كالح", "Q237614"]);
  assert.deepEqual(names["422824"], ["Albe la Longue", "ألبا لونغا", "Q335070"]);
  assert.deepEqual(names["324716"], ["Sousse", "سوسة", ""]);
  const report = require("./coverage.cjs").coverage();
  assert.deepEqual(report.siteAliases, { total: 200, fr: 125, ar: 128 });
  assert.deepEqual(report.historicalSettlements, { total: 1454, fr: 202, ar: 202 });
  assert.match(fs.readFileSync(path.join(root, "credits/site-aliases.txt"), "utf8"), /Wikidata.*CC0/);
});

test("modern deduplication preserves the full 2022 order with linear normalization calls", () => {
  const { c } = environment("index", "core", "cities");
  let calls = 0;
  const norm = c.norm;
  c.norm = (value) => { calls++; return norm(value); };
  const list = c.places(2022);
  assert.equal(list.length, 1130);
  assert.equal(hash(JSON.stringify(list)), "54fc6e0a1479ece547aba8f2d40f55fb172df5e266a2ad98449f16ecc63d532b");
  assert.ok(calls <= c.modern.length + c.settlements.length, calls + " norm() calls");
});

test("search keeps source titles, qualified names and both dated cities, with warm name lookup", () => {
  const { c } = environment("index", "core", "names", "labels", "language", "sites", "cities", "search");
  assert.equal(Object.keys(c.qualifications).length, 109);
  assert.equal(c.regionName("M?ori"), "Māori");
  assert.equal(c.regionName("?"), "Unidentified area");
  for (const [name, item] of Object.entries(c.qualifications)) {
    translated(item.note);
    assert.ok(c.catalog[name], name);
    if (item.source) assert.equal(new URL(item.source).protocol, "https:");
    if (item.title) {
      assert.equal(c.regionName(name), item.title);
      assert.equal(c.nameRank({ name }, c.norm(item.title)), 0);
      assert.equal(c.nameRank({ name }, c.norm(name)), 0);
    }
  }
  assert.notDeepEqual(c.placeNames.Wei, c.placeNames.Wey);
  for (const [name, years] of Object.entries(c.catalog)) {
    if (years.some((n) => c.annual.includes(n))) assert.ok(c.placeNames[name]?.every(Boolean), name);
    if (c.placeNames[name]) assert.equal(c.placeNames[name].length, 2);
  }
  const lookup = (q) => c.rankPlaces(q, 1914, c.searchCandidates(1914, c.places(1914), []));
  assert.equal(lookup("Tbilisi").filter(({ p }) => p.city && p.name === "Tbilisi").length, 2);
  const norm = c.norm;
  let calls = 0;
  c.norm = (value) => { calls++; return norm(value); };
  assert.equal(lookup("Dilbat")[0].p.pleiades, "893987");
  assert.ok(calls < 50, calls + " calls after warming the index");
});

test("the event catalog preserves story order and distinct dates when reconciling battle IDs", () => {
  const { c } = environment("core", "stories", "event-records", "event-core");
  const hashes = require("./sources/frozen/checksums.json");
  for (const key of ["stories", "storyrefs", "battles", "belligerents", "outcomes", "quakes"])
    assert.equal(hash(JSON.stringify(c[key])), hashes[key + ".json"], key);
  const all = c.eventCatalog.build(c.stories, c.storyrefs, c.battles, c.quakes);
  const scenes = c.stories.flatMap((s) => s.steps);
  assert.equal(scenes.length, 123);
  assert.equal(c.battles.length, 2378);
  assert.equal(c.quakes.length, 965);
  assert.equal(all.rows.length, 3448);
  assert.equal(new Set(all.rows.map((e) => e.id)).size, all.rows.length);
  assert.equal(all.rows.filter((e) => e.battle).length, 2378);
  for (const event of all.rows) {
    assert.ok(date(event.y) && point(event), event.id);
    assert.equal(all.byId.get(event.id), event);
    assert.ok(all.byYear.get(event.y)?.includes(event));
  }
  for (const p of scenes) {
    translated(p.title);
    translated(p.body);
    assert.ok(c.storyrefs[p.ref].en);
    assert.equal(all.byId.get(p.id).y, p.y);
  }
  assert.equal(all.byId.get("ottomans-1").y, 1326);
  assert.equal(all.byId.get("Q1099263").y, 1317);
  assert.equal(all.byId.get("Q48314"), all.byId.get("napoleon-5"));
  assert.equal(Object.keys(c.belligerents.roles).length, 1350);
  for (const [id, data] of Object.entries(c.belligerents.roles)) {
    assert.ok(all.byId.get(id)?.battle);
    for (const key of data.participants) assert.ok(c.belligerents.entities[key]?.[0]);
  }
  assert.equal(Object.keys(c.outcomes).length, 54);
  for (const [id, detail] of Object.entries(c.outcomes)) {
    assert.ok(all.byId.get(id)?.battle);
    translated(detail.text);
    assert.equal(new URL(detail.url).protocol, "https:");
  }
  for (const q of c.quakes) assert.ok(q.location && q.m >= 7.5 && typeof q.tsunami === "boolean");
  for (const lon of [-179.9, 179.9]) assert.ok(c.eventCatalog.inRegion({ x: lon, z: 20 }, "pacific"));
});

test("all 928 gallery records have dated local previews with individual rights", () => {
  const { c } = environment("gallery", "archive");
  const files = [...c.gallery, ...c.archive];
  assert.equal(files.length, 928);
  assert.equal(files.filter((g) => g.kind === "map").length, 286);
  assert.equal(files.filter((g) => g.kind === "art").length, 642);
  assert.equal(new Set(files.map((g) => g.img)).size, files.length);
  const manifest = require("./archive/manifest.json");
  assert.equal(c.archive.length, manifest.length);
  for (const [i, g] of c.archive.entries()) {
    const source = manifest[i];
    assert.equal(g.id, source.id);
    for (const [k, value] of Object.entries(copy(g))) assert.deepEqual(value, source[k], g.id);
    assert.ok(date(g.from) && date(g.to) && g.from <= g.to);
    assert.ok(g.provider && g.credit && g.license && g.source && g.scope && g.dating);
    assert.match(g.img, /^gallery\/(wm|cma)[0-9]+\.webp$/);
    for (const url of [g.source, g.terms]) assert.equal(new URL(url).protocol, "https:");
    const bytes = fs.readFileSync(path.join(root, g.img));
    assert.equal(hash(bytes), source.outputHash, g.id);
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
  }
});

test("coverage and credits describe the released data and separate original text from translations", () => {
  const { coverage } = require("./coverage.cjs");
  const report = coverage();
  assert.deepEqual(report, JSON.parse(fs.readFileSync(path.join(root, "coverage.json"), "utf8")));
  assert.equal(report.sites.total, 1257);
  assert.equal(report.battles.fr, 2307);
  assert.equal(report.battles.ar, 1361);
  assert.equal(report.mapNames.cs.total, report.mapNames.cs.ar);
  assert.equal(report.mapNames.cl.fr, 5982);
  assert.equal(report.mapNames.cl.ar, 5982);
  for (const [key, expected] of [["total", 36899], ["fr", 35129], ["ar", 35069]])
    assert.equal(Object.values(report.mapNames).reduce((sum, item) => sum + item[key], 0), expected);
  assert.equal(report.notes.total, 46);
  assert.equal(report.archive.total, 928);
  for (const [key, total] of [["journeys", 22], ["journeyPlaces", 106], ["quizQuestions", 66],
    ["empireProfiles", 32], ["profileReferences", 271]])
    assert.deepEqual(report[key], { total, fr: total, ar: total }, key);
  assert.deepEqual(report.profileArticles, { total: 271, fr: 269, ar: 258 });
  for (const [name, word] of [["sources", "Pleiades"], ["archive", "Cleveland Museum of Art"]])
    assert.ok(fs.readFileSync(path.join(root, "credits", name + ".txt"), "utf8").includes(word));
});
