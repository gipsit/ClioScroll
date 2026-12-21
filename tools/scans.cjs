// Package the eight checked WebPs as independent data URL scripts. File URLs
// can draw this representation to a readable canvas and export a local PNG.
const assert = require("node:assert/strict"),
  fs = require("node:fs"), path = require("node:path"),
  { createHash } = require("node:crypto"),
  { layerRow } = require("./archive/bundle.cjs"),
  specs = require("./archive/calibration.json"), catalog = require("./archive/manifest.json");
const [stage] = process.argv.slice(2);
if (!stage) throw Error("Usage: node tools/scans.cjs STAGE");
const docs = path.join(__dirname, "../docs");
const records = JSON.parse(fs.readFileSync(path.join(stage, "layers.json"), "utf8"));
const verified = specs.map((s) => layerRow(s, catalog.find((g) => g.id === s.id)));
assert.deepEqual(records, verified, "Unexpected scan registration or citation");
const files = records.map((row, i) => {
  const image = fs.readFileSync(path.join(stage, row.img));
  assert.equal(image.length, specs[i].bytes);
  assert.equal(createHash("sha256").update(image).digest("hex"), specs[i].outputHash, row.id);
  row.img = "overlays/" + row.id + ".js";
  return [row.img, 'historicMaps.receive("' + row.id + '","data:image/webp;base64,' +
    image.toString("base64") + '");\n'];
});
fs.mkdirSync(path.join(docs, "overlays"), { recursive: true });
for (const [key, text] of files) fs.writeFileSync(path.join(docs, key), text);
fs.writeFileSync(path.join(docs, "scan-layers.js"), "var scanLayers=" + JSON.stringify(records) + ";\n");
console.log("Packaged", files.length, "aligned scans.");
