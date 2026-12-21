const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  { createHash } = require("node:crypto"),
  { gzipSync } = require("node:zlib");

const root = path.resolve(__dirname, "../docs"),
  ctx = vm.createContext({ atob, setTimeout, URLSearchParams });
function run(name) {
  const file = path.join(root, name + ".js");
  assert.ok(fs.existsSync(file), "Missing " + name);
  return vm.runInContext(fs.readFileSync(file, "utf8"), ctx);
}
for (const name of ["index", "core", "evidence", "state"]) run(name);
ctx.t = (s) => s;
function use(name, key) {
  if (!ctx[key]) run(name);
  return ctx[key];
}

test("Every ruler scale passes directly between 1 BCE and 1 CE and clamps at the ends", () => {
  const time = use("time-core", "ruler");
  for (const unit of [1, 10, 100]) {
    const window = time.window(-1, unit, -5000, 2022);
    assert.equal(time.at(window, time.percent(window, -1)), -1);
    assert.equal(time.at(window, time.percent(window, 1)), 1);
    assert.ok(Math.abs(time.percent(window, 1) - time.percent(window, -1) - 10 / unit) < 0.00001);
    assert.equal(time.at(time.window(2022, unit, -5000, 2022), 100), 2022);
    assert.equal(time.at(time.window(-5000, unit, -5000, 2022), 0), -5000);
    for (let pct = 0; pct <= 100; pct++) assert.notEqual(time.at(window, pct), 0);
  }
  assert.equal(time.at(null, 77), 1914);
  assert.equal(time.step(-1, 1), 1);
  assert.equal(time.step(1, -1), -1);
});

test("Playback includes literal range ends over gaps and wraps only on request", () => {
  const time = use("time-core", "ruler"),
    next = (y, direction, loop = false) => time.next([-200, -100, -1, 100, 200], y, -120, 30, direction, loop);
  assert.equal(next(-120, 1), -100);
  assert.equal(next(-1, 1), 30);
  assert.equal(next(30, 1), null);
  assert.equal(next(30, 1, true), -120);
  assert.equal(next(30, -1), -1);
  assert.equal(next(-100, -1), -120);
  assert.equal(next(-120, -1), null);
  assert.equal(next(-120, -1, true), 30);
});

test("Difference pixels reflect names, order, disconnected polygons and holes, independent of fill", () => {
  const diff = use("difference", "changeMask");
  const box = (name, left, right) => ({
    name, d: "M" + left + ",0L" + right + ",0L" + right + ",3L" + left + ",3Z",
    box: [left, 0, right, 3], color: "navy",
  });
  const a = [box("West", 0, 4), box("East", 4, 8), box("", 7, 8)],
    b = [box("West", 0, 1), box("West", 1, 2), box("New", 3, 5), box("East", 5, 8)];
  a[0].d += "M0,1L1,1L1,2L0,2Z";
  b[0].color = "orange";
  // 1 is a name on A only, 2 on B only, 3 is a different name at this point.
  assert.deepEqual(Array.from(diff(a, b, 8, 3, 0, 0, 1)), [
    0, 0, 1, 3, 3, 0, 0, 2,
    2, 0, 1, 3, 3, 0, 0, 2,
    0, 0, 1, 3, 3, 0, 0, 2,
  ]);
  assert.deepEqual(Array.from(diff(a, b, 4, 1, 2, 1, 2)), [1, 1, 3, 3]);
  assert.ok(diff(a, a, 30, 15, -0.2, 0.25, 4).every((v) => !v));
});

test("History handles tile edges at the dateline, the northern limit and 60° S", () => {
  const index = use("history-core", "pointIndex");
  assert.equal(index.tile(-180, -90), "-12_-6");
  assert.equal(index.tile(180, 60), "11_3");
  assert.equal(index.tile(0, -15), "0_-1");
  for (const [x, z] of [[180.1, 0], [-180.1, 0], [0, -90.1], [0, 60.1], [NaN, 0]])
    assert.equal(index.tile(x, z), null);
});

test("History treats exact hole edges as borders and corrupt tiles as unavailable", () => {
  const index = use("history-core", "pointIndex"),
    { encode, simplify } = require("./history.cjs"),
    rings = [[[0, 0], [40, 0], [40, 40], [0, 40]], [[10, 10], [20, 10], [20, 20], [10, 20]]];
  assert.deepEqual(JSON.parse(JSON.stringify(index.decode(encode(rings)))), rings);
  assert.equal(index.contains(rings, 15, 15), false);
  assert.equal(index.contains(rings, 10, 15), true);
  assert.equal(index.contains(rings, 0, 0), true);
  assert.equal(index.contains(rings, 2, 35), true);
  for (const invalid of ["AA==", "wIA=", "gICAgIA=", "!", ""])
    assert.throws(() => index.decode(invalid));
  const exterior = [[-10, -1], [-80, 3], [-70, 11], [-7, 15], [15, 8], [5, 0]];
  const clipped = [simplify(simplify(exterior, 0, 0, 10), 1, 0, 10)];
  for (let x = 0; x <= 10; x += 0.25)
    for (let z = 0; z <= 10; z += 0.25)
      assert.equal(index.contains(clipped, x, z), index.contains([exterior], x, z));
});

test("An exact decimal vertex stays on the boundary after converting to millidegrees", async () => {
  const index = use("history-core", "pointIndex"),
    { encode } = require("./history.cjs"),
    catalog = { hb: { dates: [100], tiles: { "0_0": "1" } } },
    tile = { path: [encode([[[4015, 1001], [4020, 1001], [4020, 1010], [4015, 1010]]])],
      rows: { 100: [[0, 33, "Western edge"]] } };
  const at = async (x) => (await index.query(catalog, x, 1.001, () => tile))[0].row;
  assert.equal(await at(4.015), 33);
  assert.equal(await at(4.0149999), null);
});

test("Every observation belongs to one license group and every listed history file is current", () => {
  const manifest = use("history-index", "historyIndex"), tiles = new Map(), budget = new Map(),
    dates = [];
  ctx.receiveHistory = (id, version, pack) => {
    assert.ok(!tiles.has(id), id);
    tiles.set(id, { version, pack });
  };
  for (const [source, layer] of Object.entries(manifest)) {
    dates.push(...layer.dates);
    assert.ok(layer.dates.length);
    assert.deepEqual(fs.readdirSync(path.join(root, "history", source)).sort(),
      Object.keys(layer.tiles).map((s) => s + ".js").sort());
    for (const [tile, version] of Object.entries(layer.tiles)) {
      const id = source + "/" + tile;
      run("history/" + id);
      assert.equal(tiles.get(id)?.version, version, id);
      const { pack } = tiles.get(id);
      assert.equal(createHash("sha256")
        .update(JSON.stringify(pack)).digest("hex").slice(0, 16), version, "content fingerprint of " + id);
      for (const key of Object.keys(pack.rows)) assert.ok(layer.dates.includes(+key));
      const bytes = fs.readFileSync(path.join(root, "history", id + ".js"));
      budget.set(tile, (budget.get(tile) || 0) + gzipSync(bytes).length);
    }
  }
  assert.ok(Math.max(...budget.values()) < 256 * 1024, "total compressed cost at a point");
  assert.deepEqual(dates.sort((a, b) => a - b), Array.from(ctx.years));
  assert.deepEqual(Array.from(manifest.cs.dates), Array.from(ctx.annual));
  assert.deepEqual(Array.from(manifest.ne.dates), [2022]);
});

// Independent ray casting against the complete source paths for points away from exact edges.
function lookup(rows, x, z) {
  for (let i = rows.length - 1; i >= 0; i--) {
    const [name, d, , , , , [west, north, east, south]] = rows[i];
    if (x < west || x > east || z < north || z > south) continue;
    let inside = false;
    for (const ring of d.split("Z").filter(Boolean)) {
      const points = ring.slice(1).split("L").map((s) => s.split(",").map(Number));
      for (let n = 0, j = points.length - 1; n < points.length; j = n++) {
        const [a, b] = points[n], [c, e] = points[j];
        if ((b > z) !== (e > z) && x < ((c - a) * (z - b)) / (e - b) + a) inside = !inside;
      }
    }
    if (inside) return [i, name];
  }
  return [null, null];
}

test("Point history agrees with original rows at Rome, islands, blanks and gaps in every year", async () => {
  const index = use("history-core", "pointIndex"), manifest = use("history-index", "historyIndex"),
    coordinates = [[12.49, -41.9], [14.5108, -35.8999], [-77.349, -25.039],
      [139.69, -35.68], [-129.234, -0.756], [0.034, -51.51]],
    answers = [];
  ctx.receiveHistory = (id, version, pack) => { ctx.received = pack; };
  for (const [x, z] of coordinates) {
    const result = await index.query(manifest, x, z, (id) => {
      run("history/" + id);
      return ctx.received;
    });
    assert.deepEqual(Array.from(result, (r) => r.year), Array.from(ctx.years));
    assert.ok(result.every((r) => !r.missing));
    answers.push(result);
  }
  assert.equal(answers[0].find((r) => r.year === 100).name, "Roman Empire");
  assert.equal(answers[0].find((r) => r.year === 2022).name, "Italy");
  assert.ok(answers[4].some((r) => r.name === null));
  assert.ok(answers.flat().some((r) => r.name === ""));
  let rows, pack;
  ctx.receive = (_, r) => { rows = r; };
  ctx.registerDecade = (_, p) => { pack = p; };
  for (const [j, y] of ctx.years.entries()) {
    if (ctx.annual.includes(y)) {
      if (!pack?.dates[y]) run("annual/" + Math.floor(y / 10) * 10);
      rows = pack.dates[y].map(([k, name]) => {
        const [d, , , , box] = pack.geometry[k];
        return [name, d, 0, 0, 0, "", box];
      });
    } else run("data/" + y);
    for (const [i, pt] of coordinates.entries()) {
      const hit = answers[i][j];
      assert.deepEqual([hit.row, hit.name], lookup(rows, ...pt), pt + " in " + y);
    }
  }
});

test("Unlisted empty tiles differ from failed downloads and cancellation stops later requests", async () => {
  const index = use("history-core", "pointIndex"),
    catalog = { hb: { dates: [-10, 10], tiles: {} }, cs: { dates: [1915], tiles: { "0_-3": "x" } },
      ne: { dates: [2022], tiles: { "0_-3": "y" } } };
  const failed = () => { throw Error("network"); };
  const rows = await index.query(catalog, 12.49, -41.9, failed);
  assert.deepEqual(Array.from(rows, (r) => [r.year, !!r.missing]), [[-10, false], [10, false], [1915, true], [2022, true]]);
  let stale = false, count = 0;
  const interrupted = await index.query(catalog, 12.49, -41.9, () => {
    count++;
    stale = true;
    return null;
  }, () => {}, () => stale);
  assert.equal(count, 1);
  assert.equal(interrupted, null);
});
