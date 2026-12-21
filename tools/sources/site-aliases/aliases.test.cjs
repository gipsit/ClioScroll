const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluate, directNames, select } = require("./aliases.cjs");
const site = { id: "894019", name: "Nimrud", x: 43.328, z: -36.099, text: "In the ninth century BC" };
const row = {
  id: "894019", q: "Q237614", ids: ["894019"], points: [[43.328888888, 36.098055555]],
  types: ["Q15661340", "Q839954"], en: "Nimrud", fr: "Nimroud", ar: "كالح",
  desc: "ancient Assyrian city",
};
const direct = {
  place_id: "893987", uri: "https://pleiades.stoa.org/places/893987/tall-al-dilaiym",
  name_type: "geographic", language_tag: "ar", attested_form: "تل الدليم",
  association_certainty: "certain", transcription_accuracy: "accurate",
  transcription_completeness: "complete",
};

test("an unambiguous nearby ancient city gets search labels linked to the Pleiades record", () => {
  const a = evaluate(site, [row]);
  assert.equal(a.status, "candidate");
  assert.deepEqual(a.labels, ["Nimroud", "كالح", "Q237614"]);
  assert.equal(a.basis, "title");
  assert.ok(a.metres > 125 && a.metres < 140);
});
test("a shared authority link, distant coordinate or modern entity cannot authorize a match", () => {
  assert.equal(evaluate(site, [row, { ...row, q: "Q13" }]).status, "many-items");
  for (const [patch, status] of [
    [{ ids: ["894019", "123"] }, "many-ids"],
    [{ points: [] }, "no-point"],
    [{ points: [[43.328, 36.099], [43.335, 36.099]] }, "many-points"],
    [{ points: [[43.328, -36.099]] }, "distant"],
    [{ points: [[43.328, 36.109]] }, "distant"],
    [{ types: ["Q515"] }, "wrong-type"],
    [{ desc: "village in Iraq" }, "wrong-subject"],
  ]) assert.equal(evaluate(site, [{ ...row, ...patch }]).status, status);
});
test("a pair of co-located points must both fall within 250 m of the same source point", () => {
  const paired = (a, b) => evaluate(site, [{ ...row, points: [[43.328, a], [43.328, b]] }]);
  assert.equal(paired(36.098, 36.100).status, "candidate");
  assert.equal(paired(36.098, 36.102).status, "many-points");
  assert.equal(paired(36.102, 36.098).status, "many-points");
});
test("case, marks and punctuation do not inflate coverage or hide title variants", () => {
  for (const fr of ["NÍMRÛD", "nimruD", "Nim-rud", "Nim’rud", "Nimrud!", "Nim.rud"]) {
    assert.equal(evaluate(site, [{ ...row, fr, ar: "" }]).status, "redundant");
  }
  assert.equal(evaluate(site, [{ ...row, en: "Separate site" }]).basis, "review");
  assert.equal(evaluate(site, [{ ...row, ar: "Kalhu", fr: "" }]).status, "redundant");
});
test("Pleiades requires a direct, complete and accurate attested form, URI and language", () => {
  const dilbat = { id: "893987", name: "Dilbat" };
  const invalid = [
    { association_certainty: "less-certain" }, { name_type: "associated_modern" },
    { transcription_accuracy: "inaccurate" }, { transcription_completeness: "fragmentary" },
    { language_tag: "fa" }, { place_id: "14" }, { attested_form: "Tall al-Dilaiym" },
    { attested_form: "" }, { uri: "https://pleiades.stoa.org/places/14/x" },
  ];
  assert.deepEqual(directNames(dilbat, [direct, ...invalid.map((v) => ({ ...direct, ...v }))]),
    [{ lang: "ar", label: "تل الدليم", uri: direct.uri }]);
});

const dilbat = { id: "893987", name: "Dilbat", text: "Modern Tell ed-Duleym.", x: 44.467, z: -32.295 };
const decisions = "894019|Q237614|title\n893987|tall-al-dilaiym|geographic\n";
test("publication requires one reviewed source per record and preserves the original site", () => {
  const source = [site, dilbat], copy = structuredClone(source);
  const { aliases, counts } = select(source, [row], [direct], decisions);
  assert.deepEqual(aliases, {
    "894019": ["Nimroud", "كالح", "Q237614"],
    "893987": ["", "تل الدليم", ""],
  });
  assert.deepEqual(source, copy);
  assert.deepEqual(counts, { sites: 2, accepted: 2, wikidata: 1, pleiades: 1, fr: 1, ar: 2, both: 1 });
  for (const review of [
    "", decisions + decisions, decisions.replace("Q237614", "Q5"),
    decisions.replace("tall-al-dilaiym", "other"), decisions.replace("Q237614", "Q237614,other"),
  ]) assert.throws(() => select(source, [row], [direct], review));
});
test("non-title equivalences need an actual rationale and explicit rejection stays out", () => {
  const alternate = { ...row, en: "Ancient Kalhu" };
  assert.throws(() => select([site], [alternate], [], "894019|Q237614|title"));
  const { aliases } = select([site], [alternate], [], "894019|-|No clear evidence for this alias");
  assert.deepEqual(aliases, {});
  const rationale = "894019|Q237614|Alternate name of this Assyrian city";
  assert.deepEqual(select([site], [alternate], [], rationale).aliases["894019"],
    ["Nimroud", "كالح", "Q237614"]);
  assert.throws(() => select([site], [{ ...alternate, points: [[43, 10]] }], [], rationale));
});
test("an ambiguous direct spelling requires a specific attested URI and cannot be stacked", () => {
  const second = { ...direct, attested_form: "دلبات", uri: "https://pleiades.stoa.org/places/893987/x" };
  const testSelection = (slug) => select([dilbat], [], [direct, second],
    "893987|" + slug + "|geographic").aliases;
  assert.throws(() => testSelection("x,tall-al-dilaiym"));
  assert.deepEqual(testSelection("tall-al-dilaiym"), { "893987": ["", "تل الدليم", ""] });
});
test("one withheld translation must not be restored from the provider or mistaken for a QID", () => {
  for (const [lang, labels] of [
    ["fr", ["Nimroud", "", "Q237614"]], ["ar", ["", "كالح", "Q237614"]],
  ]) {
    const decision = "894019|Q237614." + lang + "|Omit the other label for this language";
    assert.deepEqual(select([site], [row], [], decision).aliases["894019"], labels);
  }
  assert.throws(() => select([site], [row], [], "894019|Q237614.fr|title"));
  assert.throws(() => select([site], [{ ...row, fr: "" }], [], "894019|Q237614.fr|No useful French name"));
});
test("embedded lists, hidden direction switches and strings from another script stay out", () => {
  for (const ar of ["أ ، ب", "دلبات؛تل", "ت\u202Eل", "أ;ب", "دلبات|تل", "دلباتA", "دلباتБ"])
    assert.equal(evaluate(site, [{ ...row, ar, fr: "" }]).status, "redundant");
  for (const fr of ["NiЖmroud", "Q237614", "Ferento/Vecchio"])
    assert.equal(evaluate(site, [{ ...row, ar: "", fr }]).status, "redundant");
});
