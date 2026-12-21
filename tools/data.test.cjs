const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");

const root = path.resolve(__dirname, "../docs"),
  ctx = vm.createContext({});
function load(file) {
  vm.runInContext(fs.readFileSync(path.join(root, file + ".js"), "utf8"), ctx);
}
for (const file of ["index", "sites", "cities", "notes", "gallery", "archive", "core"]) load(file);

function validYear(y) {
  return Number.isInteger(y) && y !== 0;
}

function geometry(d, x, z, size, box) {
  assert.ok([x, z, size, ...box].every(Number.isFinite));
  assert.ok(size >= 0 && box.length === 4);
  const [west, top, east, bottom] = box;
  assert.ok(west >= -180 && east <= 180 && top >= -90 && bottom <= 90);
  // Label anchors are stored to two decimal places, vertices to three.
  assert.ok(x >= west - 0.0051 && x <= east + 0.0051);
  assert.ok(z >= top - 0.0051 && z <= bottom + 0.0051);
  const token = /([ML])(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)|Z/gy;
  let offset = 0, vertices = 0, a = 180, b = 90, c = -180, e = -90;
  while (offset < d.length) {
    const m = token.exec(d);
    if (!m) throw new Error("Malformed path at " + offset);
    offset = token.lastIndex;
    if (m[0] === "Z") {
      assert.ok(vertices >= 3, "short ring");
      vertices = 0;
      continue;
    }
    if (m[1] !== (vertices ? "L" : "M")) throw new Error("Malformed ring");
    const u = +m[2], v = +m[3];
    a = Math.min(a, u);
    b = Math.min(b, v);
    c = Math.max(c, u);
    e = Math.max(e, v);
    vertices++;
  }
  assert.ok(d.length && vertices === 0, "unclosed ring");
  assert.deepEqual(Array.from(box), [a, b, c, e]);
}

test("geometry validation rejects malformed rings, bounds and coordinates", () => {
  const check = (d) => geometry(d, 0.3, 0.3, 1, [0, 0, 1, 1]);
  check("M0,0L1,0L0,1Z");
  for (const invalid of [
    "M0,0L1,1Z", "M0,0L1,0L0,1", "M0,0L1,0L0,1Z?", "M0,0L1,0L0,2Z",
    "M0,0L1,0L0,NaNZ", "M0,0M1,0L0,1Z",
  ]) assert.throws(() => check(invalid));
});

test("the date catalog matches every named geometry, including duplicates", () => {
  const years = Array.from(ctx.years),
    names = Object.create(null);
  assert.deepEqual(years, [...new Set(years)].sort((a, b) => a - b));
  assert.ok(years.every(validYear));
  assert.ok(ctx.annual.every((y) => years.includes(y)));
  function record(name, y) {
    assert.equal(typeof name, "string");
    if (name) (names[name] ??= []).push(y);
  }

  let pack, expected;
  ctx.receive = (y, rows) => {
    assert.equal(y, expected);
    assert.ok(rows.length);
    for (const [name, d, x, z, size, , box] of rows) {
      geometry(d, x, z, size, box);
      record(name, y);
    }
    expected = null;
  };
  ctx.registerDecade = (k, data) => {
    assert.equal(k, Math.floor(expected / 10) * 10);
    for (const y of Object.keys(data.dates))
      assert.ok(ctx.annual.includes(+y) && Math.floor(+y / 10) * 10 === k);
    for (const shape of Object.values(data.geometry)) geometry(...shape);
    pack = data;
  };
  for (const y of years) {
    expected = y;
    if (ctx.annual.includes(y)) {
      if (!pack?.dates[y]) load("annual/" + (Math.floor(y / 10) * 10));
      assert.ok(pack.dates[y].length);
      for (const [id, name] of pack.dates[y]) {
        assert.ok(Object.hasOwn(pack.geometry, id));
        record(name, y);
      }
    } else {
      load("data/" + y);
      assert.equal(expected, null, "missing observation " + y);
    }
  }
  assert.deepEqual(Object.keys(ctx.catalog).sort(), Object.keys(names).sort());
  for (const [name, ys] of Object.entries(names))
    assert.deepEqual(Array.from(ctx.catalog[name]), ys, name);
});

test("settlements, notes and gallery records have valid dates and local images", () => {
  for (const { name, x, z, start, end } of ctx.settlements) {
    assert.ok(name && Math.abs(x) <= 180 && Math.abs(z) <= 90, name);
    assert.ok(validYear(start) && validYear(end) && start <= end, name);
  }
  for (const [name, from, to, topic, text] of ctx.notes) {
    assert.ok(name && topic && text);
    assert.ok(validYear(+from) && validYear(+to) && +from <= +to, name);
  }
  for (const g of ctx.gallery.concat(ctx.archive)) {
    assert.ok(["map", "art"].includes(g.kind));
    assert.ok(validYear(g.from) && validYear(g.to) && g.from <= g.to, g.title);
    assert.ok(Number.isInteger(g.window) && g.window >= 0);
    assert.ok(g.places.length && g.places.every(Boolean));
    assert.equal(new URL(g.source).protocol, "https:");
    assert.ok(g.license && g.credit && g.dating);
    const file = path.resolve(root, g.img);
    assert.ok(file.startsWith(root + path.sep));
    const data = fs.readFileSync(file);
    assert.equal(data.toString("ascii", 0, 4), "RIFF");
    assert.equal(data.toString("ascii", 8, 12), "WEBP");
  }
});
