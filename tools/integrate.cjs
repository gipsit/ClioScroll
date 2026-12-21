// Rebuild the static atlas from the reviewed historical tables and archive stage.
// Regenerating context and point history follows this command, as in README.md.
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  assert = require("node:assert/strict"),
  { verifyResult } = require("./sources/verify.cjs"),
  { fileHash } = require("./sources/inputs.cjs");

const docs = path.resolve(__dirname, "../docs");
function verified(directory, stage) {
  const tables = Object.fromEntries(Object.keys(require("./sources/frozen/checksums.json"))
    .map((name) => [name, fs.readFileSync(path.join(directory, name), "utf8")]));
  verifyResult(tables);
  const archive = JSON.parse(fs.readFileSync(path.join(stage, "archive.json"), "utf8")),
    manifest = require("./archive/manifest.json");
  assert.equal(archive.length, manifest.length);
  for (const [i, item] of archive.entries()) {
    // Compare every served field to the reviewed source manifest. Exclude
    // download-only and provider-specific audit data from the served catalog.
    const { download, sha1, rawDate, filename, rights, sourceTitle, sourceCredit, original,
      bytes, inputHash, outputHash, ...record } = manifest[i];
    assert.deepEqual(item, record);
    assert.match(item.img, /^gallery\/(?:wm|cma)\d+\.webp$/);
    const buf = fs.readFileSync(path.join(stage, item.img));
    assert.equal(buf.length, bytes);
    assert.equal(fileHash(buf), outputHash, item.img);
  }
  return { archive, table: (key) => JSON.parse(tables[key + ".json"]) };
}

function script(filename, values, extra = "") {
  fs.writeFileSync(path.join(docs, filename + ".js"), Object.entries(values)
    .map(([key, value]) => "var " + key + "=" + JSON.stringify(value) + ";\n").join("") + extra);
}

function installLabels(table) {
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(docs, "names.js"), "utf8"), ctx);
  const labels = table("labels"), manual = table("manual"), values = {};
  for (const name of new Set([...Object.keys(labels), ...Object.keys(manual)]))
    values[name] = [0, 1].map((i) =>
      manual[name]?.[i] || ctx.placeNames[name]?.[i] || labels[name]?.[i] || "");
  script("labels", { qualifications: require("./sources/qualifications.json") },
    "Object.assign(placeNames," + JSON.stringify(values) + ");\n");
  fs.mkdirSync(path.join(docs, "credits"), { recursive: true });
  fs.copyFileSync(path.join(__dirname, "sources/SOURCES.txt"), path.join(docs, "credits/sources.txt"));
  const siteAliases = require("./sources/site-aliases/build.cjs").build(table("sites")).aliases;
  script("site-aliases", { siteAliases });
  fs.copyFileSync(path.join(__dirname, "sources/site-aliases/SOURCES.txt"), path.join(docs, "credits/site-aliases.txt"));
}

function integrate(directory, stage, mode) {
  const { archive, table } = verified(directory, stage);
  installLabels(table);
  if (mode === "--labels-only") return;
  const ctx = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(docs, "index.js"), "utf8"), ctx);
  const cliopatria = table("dates"),
    old = new Set(ctx.cliopatria || []),
    years = ctx.years.filter((n) => !old.has(n)),
    catalog = Object.create(null);
  assert.ok(cliopatria.every((y) => !years.includes(y)), "Cannot replace an existing map");
  // Erase previous edition entries only. Keep one date for each source row,
  // including repeated names in the same observation.
  for (const [key, list] of Object.entries(ctx.catalog)) {
    const dates = list.filter((n) => !old.has(n));
    if (dates.length) catalog[key] = dates;
  }
  for (const y of cliopatria) {
    const rows = table("maps/" + y);
    for (const [name] of rows) if (name) (catalog[name] ??= []).push(y);
    fs.writeFileSync(path.join(docs, "data", y + ".js"), "receive(" + y + "," + JSON.stringify(rows) + ")");
  }
  for (const dates of Object.values(catalog)) dates.sort((a, b) => a - b);
  years.push(...cliopatria);
  years.sort((a, b) => a - b);
  script("index", { years, annual: ctx.annual, cliopatria, modern: ctx.modern, catalog });

  const sites = table("sites");
  script("sites", { sites: sites.map(({ text, ...d }) => d) });
  script("site-notes", { siteNotes: Object.fromEntries(sites.map(({ id, text }) => [id, text])) });
  script("stories", { stories: table("stories"), storyrefs: table("storyrefs") });
  script("event-records", Object.fromEntries(["battles", "quakes", "belligerents", "outcomes"]
    .map((key) => [key, table(key)])));
  script("archive", { archive });
  for (const item of archive)
    fs.copyFileSync(path.join(stage, item.img), path.join(docs, item.img));

  for (const [from, to] of [
    ["archive/LICENSE.md", "archive"],
    ["sources/story-sources-01-10.md", "stories-01-10"], ["sources/story-sources-11-22.md", "stories-11-22"],
  ]) fs.copyFileSync(path.join(__dirname, from), path.join(docs, "credits", to + ".txt"));
  console.log("Installed", years.length, "observations,", sites.length, "sites and", archive.length, "additional images.");
}

if (require.main === module) {
  const [directory, stage, mode] = process.argv.slice(2);
  if (!directory || !stage || (mode && mode !== "--labels-only"))
    throw Error("Use node tools/integrate.cjs TABLES STAGE [--labels-only]");
  integrate(directory, stage, mode);
}
module.exports = { verified };
