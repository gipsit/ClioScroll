const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createHash } = require("node:crypto");
const pins = require("./sources/frozen/checksums.json");
const docs = path.resolve(__dirname, "../docs");
const hash = (item) => createHash("sha256").update(JSON.stringify(item)).digest("hex");
function read(...scripts) {
  const c = vm.createContext({});
  for (const file of scripts)
    vm.runInContext(fs.readFileSync(path.join(docs, file + ".js"), "utf8"), c, { filename: file });
  return c;
}
const languages = ["en", "fr", "ar"];
const triples = (list) => list.length === 3 && list.every((text) => text.trim().length > 1) &&
  /\p{Script=Arabic}/u.test(list[2]);

test("22 journeys retain all 123 dated stops in source order on available maps", () => {
  const c = read("index", "core", "names", "labels", "translations", "language", "evidence",
    "time-core", "stories", "event-core", "journey-core", "empires");
  assert.equal(c.stories.length, 22);
  assert.equal(hash(c.stories), pins["stories.json"]);
  assert.equal(hash(c.storyrefs), pins["storyrefs.json"]);
  assert.equal(new Set(c.stories.map((s) => s.id)).size, 22);
  for (const id of ["rome", "caliphs", "mongols", "ottomans", "silk", "oceans", "niger", "napoleon", "coldwar"])
    assert.ok(c.stories.some((s) => s.id === id), id);
  let total = 0, earlier = 0;
  for (const story of c.stories) {
    assert.ok(triples(story.title) && story.steps.length >= 5);
    if (story.empire) assert.ok(c.empires.some((e) => e.name === story.empire));
    for (const [i, step] of story.steps.entries()) {
      total++;
      assert.equal(step.id, story.id + "-" + (i + 1));
      assert.ok(triples(step.title) && triples(step.body));
      assert.ok(step.place && Math.abs(step.x) < 180 && step.z >= -90 && step.z <= 60);
      assert.ok(step.y && step.y >= -5000 && step.y <= 2022 && (!i || step.y >= story.steps[i - 1].y));
      const y = c.snapshot(c.years, step.y);
      if (y !== step.y) earlier++;
      assert.equal(y, c.years.findLast((n) => n <= step.y));
      const file = c.annual.includes(y) ? "annual/" + Math.floor(y / 10) * 10 : "data/" + y;
      assert.ok(fs.statSync(path.join(docs, file + ".js")).size > 100, file);
      for (const lang of languages) {
        c.language = lang;
        const info = c.boundaryInfo(step.y, y, 0);
        assert.ok(info.when.includes(c.date(y)) && info.source && info.link);
        const name = c.journeyCore.placeName(step.place);
        assert.ok(name && (lang !== "ar" || /\p{Script=Arabic}/u.test(name)), step.place);
      }
      assert.match(c.storyrefs[step.ref].qid, /^Q\d+$/);
    }
  }
  assert.equal(total, 123);
  assert.ok(earlier > 0 && earlier < total);
});

test("surprises visit every chapter once per round and suggestions connect different journeys", () => {
  const c = read("stories", "event-core", "journey-core");
  const pick = c.journeyCore.surprises(c.stories);
  let last;
  for (let i = 0; i < 4; i++) {
    const round = Array.from({ length: 22 }, pick);
    assert.equal(new Set(round).size, 22);
    assert.notEqual(round[0], last);
    last = round.at(-1);
  }
  for (const s of c.stories) {
    const next = c.journeyCore.related(s, c.stories);
    assert.ok(next && next !== s && c.stories.includes(next));
  }
});

test("all 106 stop names and 271 profile labels are localized separately from article editions", () => {
  const c = read("names", "labels", "translations", "language", "stories", "journey-core", "empires");
  const names = new Set(c.stories.flatMap((s) => s.steps.map((step) => step.place)));
  const refs = new Set(c.empires.flatMap((e) => [e.ref, ...e.seats, ...e.people, ...e.conflicts, ...e.before, ...e.after]));
  assert.equal(names.size, 106);
  assert.equal(refs.size, 271);
  for (const lang of languages) {
    c.language = lang;
    const pattern = lang === "ar" ? /\p{Script=Arabic}/u : /\p{Script=Latin}/u;
    for (const name of names) assert.match(c.journeyCore.placeName(name), pattern, name);
    for (const name of refs) assert.match(c.journeyCore.subject(name), pattern, name);
    for (const e of c.empires) assert.match(c.journeyCore.empireName(e.name), pattern);
  }
  assert.match(c.journeyCore.subject("Kalinga War"), /كالينغا/);
  c.language = "fr";
  assert.match(c.journeyCore.subject("Mughal–Maratha wars"), /Marathes/);
});

test("quiz and empire scripts reproduce the reviewed inputs and stable file IDs byte for byte", () => {
  const { scripts } = require("./journey-data.cjs");
  const c = read("empires", "stories", "questions", "journey-core", "time-core");
  assert.equal(hash(c.empires), pins["empires.json"]);
  assert.equal(c.empires.length, 32);
  assert.equal(hash(c.questions), "304c688f7fb8043c2807c7417274d280c95fade40a5458eaaef3c377ee16d8da");
  const table = { "empires.json": JSON.stringify(c.empires) };
  let current, count = 0, gaps = 0, groups = 0;
  c.empireSeries = { receive(id, value) { current = { id, value }; } };
  for (const [i, empire] of c.empires.entries()) {
    const n = i + 1;
    for (const key of [empire.ref, ...empire.seats, ...empire.people, ...empire.conflicts,
      ...empire.before, ...empire.after])
      assert.ok(c.storyrefs[key].en && /^Q\d+$/.test(c.storyrefs[key].qid), key);
    const key = "evolution/" + encodeURIComponent(empire.name) + ".json";
    vm.runInContext(fs.readFileSync(path.join(docs, "evolution/" + n + ".js"), "utf8"), c);
    assert.equal(current.id, n);
    const data = current.value;
    assert.equal(data.name, empire.name);
    assert.equal(hash(data), pins[key], key);
    table[key] = JSON.stringify(data);
    assert.ok(c.journeyCore.validSeries(data, empire.name));
    assert.ok(!c.journeyCore.validSeries({ ...data, paths: [] }, empire.name));
    assert.ok(!c.journeyCore.validSeries(data, "Other name"));
    if (data.components) {
      groups++;
      assert.equal(data.components.length, data.dates.length);
      assert.ok(data.components.every((names) => names.length && names.every(Boolean)));
    }
    const spans = c.journeyCore.intervals(data);
    count += data.dates.length;
    let x = 0;
    for (const [j, v] of spans.entries()) {
      if (j > 0) assert.equal(v.from, c.ruler.step(spans[j - 1].to, 1));
      assert.ok(v.to >= v.from && v.from && v.to && v.width > 0);
      assert.equal(v.x, x);
      x += v.width;
      assert.equal(c.ruler.step(v.from, v.width - 1), v.to);
      if (v.index === null) {
        gaps++;
        assert.equal(v.area, null);
        assert.equal(v.path, null);
      } else {
        const [from, to, area, k] = data.dates[v.index];
        assert.deepEqual([v.from, v.to, v.area, v.path], [from, to, area, data.paths[k]]);
        const [left, top, right, bottom] = c.journeyCore.bounds(data.paths[k]);
        assert.ok(left >= -180 && right <= 180 && top >= -90 && bottom <= 90 && left < right && top < bottom);
      }
    }
  }
  assert.deepEqual([count, gaps, groups], [1290, 5, 4]);
  const generated = scripts((name) => table[name]);
  assert.equal(Object.keys(generated).length, 34);
  for (const [name, source] of Object.entries(generated))
    assert.equal(fs.readFileSync(path.join(docs, name), "utf8").replaceAll("\r\n", "\n"), source, name);
  const broken = { ...table, "evolution/Roman%20Empire.json": "{}" };
  assert.throws(() => scripts((name) => broken[name]), /Roman/);
});

test("a missing interval stays blank across 1 BCE to 1 CE without a year zero", () => {
  const { journeyCore } = read("time-core", "journey-core");
  const data = { dates: [[-5, -2, 20, 0], [2, 3, 30, 1]], paths: ["a", "b"] };
  const spans = journeyCore.intervals(data);
  assert.deepEqual(Array.from(spans, (v) => [v.from, v.to, v.x, v.width, v.area]),
    [[-5, -2, 0, 4, 20], [-1, 1, 4, 2, null], [2, 3, 6, 2, 30]]);
});
