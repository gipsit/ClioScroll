const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  { createHash } = require("node:crypto");

const root = path.resolve(__dirname, "../docs");
const hash = (bytes, mode = "hex") => createHash("sha256").update(bytes).digest(mode);
function load(file, scope = {}) {
  const local = path.join(root, file);
  assert.ok(fs.existsSync(local), "Missing " + file);
  vm.runInNewContext(fs.readFileSync(local, "utf8"), scope, { filename: file });
  return scope;
}

test("aligned scan pixels match each independently calibrated gallery source", () => {
  const { scanLayers } = load("scan-layers.js"), expected = require("./archive/calibration.json");
  const { archive } = load("archive.js");
  assert.equal(scanLayers.length, 8);
  for (const spec of expected) {
    const layer = scanLayers.find((g) => g.id === spec.id);
    const original = archive.find((g) => g.id === spec.id);
    assert.equal(layer.source, original.source);
    assert.equal(layer.terms, original.terms);
    assert.equal(layer.year, spec.year);
    assert.deepEqual([...layer.bounds], spec.bounds);
    assert.equal(layer.checkCount, spec.checks.length);
    assert.equal(layer.landmarkCount, spec.landmarks.length);
    assert.ok(layer.landmarkRMSEkm > layer.checkRMSEkm);
    let image;
    load(layer.img, { historicMaps: { receive(id, data) {
      assert.equal(id, layer.id);
      assert.match(data, /^data:image\/webp;base64,/);
      image = Buffer.from(data.split(",")[1], "base64");
    } } });
    assert.equal(image.length, spec.bytes);
    assert.equal(hash(image), spec.outputHash, spec.id);
  }
});

test("each release resource belongs to one pack with its actual size and digest", () => {
  const { atlasPacks } = load("packs.js"), files = new Map();
  for (const [id, pack] of Object.entries(atlasPacks.groups)) {
    let bytes = 0;
    for (const [key, length, digest] of pack.files) {
      assert.match(key, /^[a-zA-Z0-9_./-]+$/);
      assert.ok(!key.startsWith("/") && !key.includes("..") && !files.has(key), key);
      const payload = fs.readFileSync(path.join(root, key));
      assert.equal(payload.length, length, key);
      assert.equal(hash(payload, "base64"), digest, key);
      files.set(key, id);
      bytes += length;
    }
    assert.equal(bytes, pack.bytes);
  }
  const visible = fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => path.relative(root, path.join(e.parentPath, e.name)).split(path.sep).join("/"))
    .filter((name) => !name.startsWith("superpowers/") && ![".nojekyll", "sw.js", "packs.js"].includes(name));
  assert.deepEqual([...files.keys()].sort(), visible.sort());
  for (const name of ["index.html", "data/1914.js", "terrain.js", "annual/land.js",
    "annual/SOURCES.txt", "history/SOURCES.txt", "credits/archive.txt", "LICENSE.txt"]) assert.equal(files.get(name), "core");
  assert.equal(files.get("evolution/22.js"), "stories");
  assert.equal(files.get("data/117.js"), "cliopatria");
  assert.equal(files.get("annual/1910.js"), "annual");
  assert.equal(files.get("data/2022.js"), "basemaps");
  assert.equal(files.get("gallery/wm14675489.webp"), "archive");
  assert.equal(files.get("overlays/wm14675489.js"), "overlays");
  assert.ok(atlasPacks.groups.core.bytes < 6000000, "The default shell should stay small");
});

test("the worker and release index agree about storage and tile versions", () => {
  const { atlasPacks } = load("packs.js"), { historyIndex } = load("history-index.js");
  assert.equal(atlasPacks.version, "2.0");
  assert.match(atlasPacks.revision, /^[a-f0-9]{24}$/);
  assert.ok(fs.readFileSync(path.join(root, "sw.js"), "utf8").includes(atlasPacks.revision));
  let count = 0;
  for (const [src, data] of Object.entries(historyIndex)) {
    const id = ({ hb: "basemaps", ne: "basemaps", cs: "annual", cl: "cliopatria" })[src];
    const pack = atlasPacks.groups[id];
    for (const [key, version] of Object.entries(data.tiles)) {
      const item = pack.files.find(([name]) => name === "history/" + src + "/" + key + ".js");
      assert.equal(item?.[3], version);
      count++;
    }
  }
  assert.equal(count, 636);
  const { generate } = require("./packs.cjs");
  assert.equal(generate().index, fs.readFileSync(path.join(root, "packs.js"), "utf8"));
  assert.throws(() => generate({ worker: "" }), /release/);
});
