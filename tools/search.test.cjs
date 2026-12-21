const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");

const ctx = vm.createContext({});
for (const name of ["index", "core", "names", "labels", "sites", "site-aliases", "cities", "search"])
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../docs", name + ".js"), "utf8"), ctx);

test("IDs distinguish features across snapshots and cities with repeated names", () => {
  const ids = new Set();
  for (const p of [...ctx.settlements, ...ctx.places(2022).filter((p) => !p.start)]) {
    assert.match(p.id, /^c[-\d_]+$/);
    assert.ok(!ids.has(p.id), p.id);
    ids.add(p.id);
  }
  assert.notEqual(ctx.regionId(-1, 1), ctx.regionId(1, 1));
  assert.notEqual(ctx.regionId(1800, 1), ctx.regionId(1800, 2));
});

test("English, Arabic and French exact aliases rank above other dates", () => {
  const active = { name: "Republic of China", id: "r1914_1" };
  for (const q of ["China", "الصين", "Chine", "Republique de Chine", "جمهورية الصين"]) {
    const matches = ctx.rankPlaces(q, 1914, [
      { p: { name: "China" }, y: 1945 },
      { p: active, y: 1914 },
    ]);
    assert.equal(matches[0].p, active);
  }
});

test("the short China alias and both republics have distinct French and Arabic labels", () => {
  const active = { name: "Republic of China" };
  const modern = { name: "People's Republic of China" };
  assert.deepEqual(Array.from(ctx.placeNames.China), ["Chine", "الصين"]);
  assert.deepEqual(Array.from(ctx.placeNames[active.name]), ["République de Chine", "جمهورية الصين"]);
  assert.deepEqual(Array.from(ctx.placeNames[modern.name]), ["République populaire de Chine", "جمهورية الصين الشعبية"]);
  for (const q of ctx.placeNames[modern.name]) {
    const matches = ctx.rankPlaces(q, 1914, [{ p: active, y: 1914 }, { p: modern, y: 2022 }]);
    assert.deepEqual(Array.from(matches, (r) => r.p), [modern]);
  }
});

test("deduplication keeps the closest window, with city and region separate", () => {
  const p = { name: "Saint Petersburg", city: true };
  const matches = ctx.rankPlaces("saint petersburg", 1990, [
    { p, y: 1913 }, { p, y: 1991 }, { p: { name: p.name }, y: 1920 },
  ]);
  assert.deepEqual(Array.from(matches, (r) => r.y), [1991, 1920]);
  assert.equal(ctx.nearestYear([-1, 3], 1), -1);
  assert.equal(ctx.nearestYear([3, -1], 1), -1);
  assert.equal(ctx.nearestYear([5, -1], 2), -1);
  assert.equal(ctx.nearestYear([4, -1], 2), -1);
});

test("search keeps the requested date when its border map is from an earlier year", () => {
  const active = { name: "France", id: "r1500_1" };
  const matches = ctx.rankPlaces("France", 1501, ctx.searchCandidates(1501, [], [active]));
  assert.equal(matches[0].p, active);
  assert.equal(matches[0].y, 1501);
});

test("secondary names select an ancient site or its dated namesake without merging either", () => {
  function exact(term, year) {
    return Array.from(ctx.rankPlaces(term, year, ctx.searchCandidates(year, ctx.places(year), [])))
      .filter((m) => m.rank === 0).map(({ p, y }) => [p.pleiades || p.name, y]);
  }
  for (const q of ["سوسة", "Sousse"]) {
    assert.deepEqual(exact(q, 117), [["324716", 117], ["Sousse", 2022]]);
    assert.deepEqual(exact(q, 2022), [["Sousse", 2022], ["324716", 640]]);
  }
  for (const q of ["Trébizonde", "Trebizonde"]) {
    assert.deepEqual(exact(q, 117), [["857359", 117], ["Trebizond", 1279]]);
    assert.deepEqual(exact(q, 1300), [["Trebizond", 1300], ["857359", 640]]);
  }
  assert.deepEqual(exact("تل الدليم", -800), [["893987", -750]]);
  assert.deepEqual(exact("Nimroud", 117), [["894019", -30]]);
  assert.deepEqual(exact("ألبا لونغا", -400), [["422824", -550]]);
  assert.deepEqual(exact("Q237614", -100), []);
  assert.equal(ctx.nameRank({ name: "Nimrud", city: true }, "nimroud"), Infinity);
});
