// The routine build uses only Node and the reviewed snapshots beside this file.
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { select } = require("./aliases.cjs");
const hash = (s) => require("node:crypto").createHash("sha256").update(s).digest("hex");
const sitesHash = "e6b34564589cca889461aca6744964f4eebcc208acabead70ae1cede5e1ba38e";
const namesHash = "04716712d78dce2b43c9d093ba908d8397ee17496ffec8644e84a4bad1dac02d";
const namesURL = "https://raw.githubusercontent.com/isawnyu/pleiades.datasets/" +
  "b6a6790f71c45e4a4ef60fce296c506f28f458bf/data/gis/names.csv";
const wdKeys = ["id", "q", "ids", "points", "types", "en", "fr", "ar", "desc"];
const formKeys = ["place_id", "uri", "name_type", "language_tag", "attested_form",
  "association_certainty", "transcription_accuracy", "transcription_completeness"];
function checkSites(sites) {
  assert.equal(hash(JSON.stringify(sites)), sitesHash, "Unexpected Pleiades selection");
}
function pack(sites, wd, names) {
  const ids = new Set(sites.map((s) => s.id));
  assert(wd.every((r) => ids.has(r.id)), "Unexpected Wikidata match");
  const forms = names.filter((r) => ids.has(r.place_id) &&
    ["fr", "ar", "arb", "arz", "arq", "aeb"].includes(r.language_tag) && r.attested_form);
  const tuples = (rows, keys) => rows.map((row) => JSON.stringify(keys.map((k) => {
    assert(Object.hasOwn(row, k), "Missing " + k);
    return row[k];
  }))).sort().join(",\n");
  return '{"wd":[\n' + tuples(wd, wdKeys) + '\n],"forms":[\n' + tuples(forms, formKeys) + "\n]}\n";
}
function unpack(s) {
  const { wd, forms } = JSON.parse(s);
  const objects = (rows, keys) => rows.map((tuple) => {
    assert(Array.isArray(tuple) && tuple.length === keys.length, "Bad evidence tuple");
    return Object.fromEntries(keys.map((k, i) => [k, tuple[i]]));
  });
  return { wd: objects(wd, wdKeys), forms: objects(forms, formKeys) };
}
function read(folder, file) {
  return fs.readFileSync(path.join(folder, file), "utf8").replaceAll("\r\n", "\n");
}
function write(folder, file, text) {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, file), text, { flag: "wx" });
}
function build(sites) {
  checkSites(sites);
  const pins = require("./release.json");
  const snapshot = read(__dirname, "frozen.json"), review = read(__dirname, "review.txt");
  assert.equal(hash(snapshot), pins.snapshot, "Changed evidence");
  assert.equal(hash(review), pins.review, "Changed review");
  const { wd, forms } = unpack(snapshot);
  const result = select(sites, wd, forms, review);
  assert.equal(hash(JSON.stringify(result.aliases)), pins.aliases, "Alias digest mismatch");
  assert.deepEqual(result.counts, pins.counts);
  return result;
}
// A refresh creates a candidate. The maintainers review it before updating any pins.
function freeze(sites, directory) {
  checkSites(sites);
  const bytes = fs.readFileSync(path.join(directory, "names.csv"));
  assert.equal(hash(bytes), namesHash, "Unexpected Pleiades 4.1 names file");
  const { parse } = require("csv-parse/sync"); // existing tools/sources maintenance dependency
  const names = parse(bytes, { columns: true, bom: true });
  const wd = JSON.parse(read(directory, "candidate.json"));
  const snapshot = pack(sites, wd, names);
  write(directory, "frozen.json", snapshot);
  return hash(snapshot);
}
module.exports = { pack, unpack, build, checkSites, namesHash, namesURL };
if (require.main === module) {
  const [file, dir, mode] = process.argv.slice(2);
  if (!file || !dir || mode && mode !== "--freeze")
    throw Error("Usage: node build.cjs TABLES/sites.json SCRATCH [--freeze]");
  const sites = JSON.parse(fs.readFileSync(file, "utf8"));
  if (mode) console.log("Candidate snapshot SHA-256", freeze(sites, dir));
  else {
    const { aliases, counts, status } = build(sites);
    write(dir, "site-aliases.json", JSON.stringify(aliases));
    write(dir, "audit.json", JSON.stringify({ counts, status }, null, 2) + "\n");
    console.log(counts);
  }
}
