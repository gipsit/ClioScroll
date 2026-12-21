const test = require("node:test");
const assert = require("node:assert/strict");
const { refresh, extract, namesFile } = require("./refresh.cjs");

// Hand-checked excerpt of the Wikidata Query Service response for Nimrud.
const entity = (q) => ({ type: "uri", value: "http://www.wikidata.org/entity/" + q });
const text = (value, lang) => ({
  type: "literal", value, ...(lang && { "xml:lang": lang }),
});
const nimrud = {
  id: text("894019"), item: entity("Q237614"), other: text("894019"),
  point: { ...text("Point(43.328888888 36.098055555)"),
    datatype: "http://www.opengis.net/ont/geosparql#wktLiteral" },
  type: entity("Q839954"), en: text("Nimrud", "en"), fr: text("Nimroud", "fr"),
  ar: text("كالح", "ar"), desc: text("ancient Assyrian city", "en"),
};
const sample = (...bindings) => ({
  head: { vars: Object.keys(nimrud) },
  results: { bindings },
});

test("multiple settlement types preserve one item and its actual language labels", () => {
  const raw = sample(nimrud, { ...nimrud, type: entity("Q15661340") });
  assert.deepEqual(extract(raw, ["894019", "893987"]), [{
    id: "894019", q: "Q237614", ids: ["894019"], points: [[43.328888888, 36.098055555]],
    types: ["Q15661340", "Q839954"], en: "Nimrud", fr: "Nimroud", ar: "كالح",
    desc: "ancient Assyrian city",
  }]);
});

test("identifiers and coordinates with conflicting values remain available for rejection", () => {
  const other = { ...nimrud, other: text("12345"),
    point: { ...nimrud.point, value: "Point(-2.5 -43)" } };
  const results = extract(sample(nimrud, other, { ...nimrud, item: entity("Q123") }), ["894019"]);
  assert.equal(results.length, 2);
  const first = results.find((row) => row.q === "Q237614");
  assert.deepEqual(first.ids, ["12345", "894019"]);
  assert.equal(first.points.length, 2);
  assert.ok(first.points.some(([x, lat]) => x === -2.5 && lat === -43));
});

test("wrong language tags, foreign IDs and invalid coordinates cannot enter a snapshot", () => {
  for (const patch of [
    { fr: text("Nimrud", "en") }, { item: text("Q237614") }, { id: text("112233") },
    { point: { ...nimrud.point, value: "Point(1 98)" } },
  ]) assert.throws(() => extract(sample({ ...nimrud, ...patch }), ["894019"]));
  assert.throws(() => extract(sample(nimrud, { ...nimrud, en: text("A", "en") }), ["894019"]));
});

test("a throttled refresh stops after one request and reports retry guidance", async () => {
  let calls = 0;
  await assert.rejects(refresh(["894019"], null, async () => {
    calls++;
    return new Response(null, { status: 429, headers: { "Retry-After": "300" } });
  }), /429.*300/);
  assert.equal(calls, 1);
});
test("an altered release or malformed site list cannot trigger further provider access", async () => {
  let calls = 0;
  const altered = async () => {
    calls++;
    return new Response("modified names.csv", { status: 200 });
  };
  await assert.rejects(namesFile(null, altered), /Pleiades 4.1/);
  await assert.rejects(refresh(["894019", "894019"], null, altered));
  await assert.rejects(refresh(["894019\n"], null, altered));
  assert.equal(calls, 1);
});
