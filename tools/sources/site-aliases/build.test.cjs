const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const { pack, unpack, build } = require("./build.cjs");

const record = {
  id: "894019", q: "Q237614", ids: ["894019"], points: [[43.328888888, 36.098055555]],
  types: ["Q15661340", "Q839954"], en: "Nimrud", fr: "Nimroud", ar: "كالح",
  desc: "ancient Assyrian city",
};
const form = {
  place_id: "893987", uri: "https://pleiades.stoa.org/places/893987/tall-al-dilaiym",
  name_type: "geographic", language_tag: "ar", attested_form: "تل الدليم",
  association_certainty: "certain", transcription_accuracy: "accurate",
  transcription_completeness: "complete",
};

test("the frozen input keeps the original evidence and excludes other sites and languages", () => {
  const sites = [{ id: "893987" }, { id: "894019" }];
  const raw = [form, { ...form, place_id: "023" }, { ...form, language_tag: "es" }];
  const snapshot = pack(sites, [record], raw);
  assert.deepEqual(unpack(snapshot), { wd: [record], forms: [form] });
  assert.equal(pack(sites, [record], raw.toReversed()), snapshot);
  assert.throws(() => pack(sites, [{ ...record, id: "22" }], raw));
  assert.throws(() => unpack(snapshot.replace('"complete"', '"complete","extra"')));
});
test("a changed selection is rejected before any offline work or generated output", () => {
  assert.throws(() => build([{ id: "894019", name: "Nimrud", x: 0, z: 0 }]), /selection/);
});
test("offline edition keeps geographically distinct links, original names and source spellings", () => {
  const file = path.join(__dirname, "frozen.json");
  assert.ok(fs.existsSync(file), "Missing frozen evidence for the release");
  const data = unpack(fs.readFileSync(file, "utf8"));
  const rows = data.wd.filter((r) => r.id === "894019");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].q, "Q237614");
  assert.equal(rows[0].ar, "كالح");
  assert.equal(rows[0].fr, "Nimroud");
  assert.equal(data.forms.find((r) => r.uri === form.uri).attested_form, "تل الدليم");
  assert.ok(data.wd.filter((r) => r.id === "157802").length > 1);
});
