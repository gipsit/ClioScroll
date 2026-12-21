// Optional. This command produces an unreviewed candidate in a scratch path.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const hash = (s) => require("node:crypto").createHash("sha256").update(s).digest("hex");
const { setTimeout: pause } = require("node:timers/promises");
const { namesURL, namesHash, checkSites } = require("./build.cjs");
const endpoint = "https://query.wikidata.org/sparql";
const agent = "ClioScroll/2.0 (https://github.com/gipsit/ClioScroll; educational atlas)";
const validId = (id) => typeof id === "string" && /^[1-9]\d{0,11}$/.test(id);
const batchSize = 160;

function query(ids) {
  assert(ids.length && ids.length <= batchSize && ids.every(validId), "Invalid Pleiades IDs");
  return [
    "SELECT ?id ?item ?other ?point ?type ?en ?fr ?ar ?desc WHERE {",
    'hint:Query hint:optimizer "None" .',
    "VALUES ?id { " + ids.map((id) => JSON.stringify(id)).join(" ") + " }",
    "?item wdt:P1584 ?id, ?other .",
    "OPTIONAL { ?item wdt:P625 ?point }",
    "OPTIONAL { ?item wdt:P31 ?type }",
    ...["en", "fr", "ar"].map((l) =>
      'OPTIONAL { ?item rdfs:label ?' + l + ' FILTER(LANG(?' + l + ')="' + l + '") }'),
    'OPTIONAL { ?item schema:description ?desc FILTER(LANG(?desc)="en") }',
    "}",
  ].join("\n");
}
function entity(field) {
  const match = /^https?:\/\/www\.wikidata\.org\/entity\/(Q[1-9]\d*)$/.exec(field?.value);
  assert(field?.type === "uri" && match, "Invalid Wikidata entity");
  return match[1];
}
function label(field, lang) {
  if (!field) return "";
  assert(field.type === "literal" && field["xml:lang"] === lang && typeof field.value === "string");
  return field.value;
}
function point(field) {
  assert.equal(field.datatype, "http://www.opengis.net/ont/geosparql#wktLiteral");
  const m = /^Point\((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(field.value);
  assert(m && Math.abs(+m[1]) <= 180 && Math.abs(+m[2]) <= 90, "Invalid Earth point");
  return [+m[1], +m[2]];
}
function extract(data, ids) {
  assert.deepEqual(data.head.vars, ["id", "item", "other", "point", "type", "en", "fr", "ar", "desc"]);
  assert(Array.isArray(data.results.bindings), "No result bindings");
  const rows = new Map();
  for (const r of data.results.bindings) {
    const id = r.id.value, q = entity(r.item), key = id + "/" + q;
    assert(ids.includes(id) && validId(r.other.value), "Unexpected Pleiades ID");
    const names = {
      en: label(r.en, "en"), fr: label(r.fr, "fr"), ar: label(r.ar, "ar"),
      desc: label(r.desc, "en"),
    };
    if (!rows.has(key)) rows.set(key, { id, q, ids: [], points: [], types: [], ...names });
    const row = rows.get(key);
    for (const [k, v] of Object.entries(names)) assert.equal(row[k], v, "Conflicting " + k);
    if (!row.ids.includes(r.other.value)) row.ids.push(r.other.value);
    if (r.type && !row.types.includes(entity(r.type))) row.types.push(entity(r.type));
    if (r.point) {
      const p = point(r.point);
      if (!row.points.some(([x, y]) => x === p[0] && y === p[1])) row.points.push(p);
    }
  }
  for (const row of rows.values()) {
    row.ids.sort();
    row.points.sort(([a, b], [x, y]) => a - x || b - y);
    row.types.sort();
    assert(row.ids.includes(row.id), "Incomplete Pleiades mapping");
  }
  return [...rows.values()].sort((a, b) => a.id - b.id || a.q.slice(1) - b.q.slice(1));
}
async function refresh(ids, cache, get = fetch) {
  assert(ids.length && ids.length <= 1257 && new Set(ids).size === ids.length && ids.every(validId));
  const results = [];
  let network = false;
  for (let start = 0; start < ids.length; start += batchSize) {
    const batch = ids.slice(start, start + batchSize);
    const url = endpoint + "?" + new URLSearchParams({ format: "json", query: query(batch) });
    const file = cache && path.join(cache, hash(url) + ".json");
    let data;
    if (file && fs.existsSync(file)) data = JSON.parse(fs.readFileSync(file, "utf8"));
    else {
      // Avoid back-to-back resource-intensive requests. Never retry automatically.
      if (network) await pause(180_000);
      network = true;
      const response = await get(url, {
        headers: { "User-Agent": agent, Accept: "application/sparql-results+json" },
        signal: AbortSignal.timeout(65000), redirect: "error",
      });
      if (!response.ok) throw Error("WDQS HTTP " + response.status +
        ". Retry after " + (response.headers.get("retry-after") || "a pause"));
      data = await response.json();
      if (file) fs.writeFileSync(file, JSON.stringify(data), { flag: "wx" });
    }
    const rows = extract(data, batch);
    results.push(...rows);
    console.log("Pleiades IDs checked:", start + batch.length, "of", ids.length,
      "· item pairs:", results.length);
  }
  return results;
}
async function namesFile(file, get = fetch) {
  const cached = file && fs.existsSync(file);
  let bytes;
  if (cached) bytes = fs.readFileSync(file);
  else {
    const response = await get(namesURL, {
      headers: { "User-Agent": agent },
      signal: AbortSignal.timeout(120000), redirect: "error",
    });
    if (!response.ok) throw Error("Pleiades HTTP " + response.status);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  assert.equal(hash(bytes), namesHash, "Unexpected Pleiades 4.1 names file");
  if (!cached && file) fs.writeFileSync(file, bytes, { flag: "wx" });
}
module.exports = { extract, refresh, namesFile };
if (require.main === module) {
  const [file, dir] = process.argv.slice(2);
  if (!file || !dir) throw Error("Usage: node refresh.cjs TABLES/sites.json SCRATCH");
  const sites = JSON.parse(fs.readFileSync(file, "utf8"));
  checkSites(sites);
  const cache = path.join(dir, "cache");
  const out = path.join(dir, "candidate.json");
  assert(!fs.existsSync(out), "Use a fresh folder for a new snapshot");
  fs.mkdirSync(cache, { recursive: true });
  namesFile(path.join(dir, "names.csv"))
    .then(() => refresh(sites.map((s) => s.id), cache))
    .then((rows) => fs.writeFileSync(out, JSON.stringify(rows) + "\n", { flag: "wx" }))
    .catch((error) => { console.error(error, error.cause || ""); process.exitCode = 1; });
}
