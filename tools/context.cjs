// Derive neighboring map observations at each label point without interpolating borders.
const fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const dir = path.join(__dirname, "../dist"),
  ctx = vm.createContext({});
function load(n) {
  vm.runInContext(fs.readFileSync(path.join(dir, n + ".js"), "utf8"), ctx);
}
load("core");
load("index");
load("cities");
function read(y) {
  ctx.receive = (_, r) => (ctx.rows = r);
  load("data/" + y);
  return ctx.rows;
}
function layer(y) {
  if (!y) return [];
  return read(y)
    .reverse()
    .map(([name, d, , , , , box]) => ({
      name,
      box,
      rings: d
        .split("Z")
        .filter(Boolean)
        .map((s) =>
          s
            .slice(1)
            .split("L")
            .map((t) => t.split(",").map(Number)),
        ),
    }));
}
function at(layer, x, z) {
  for (let { name, box, rings } of layer) {
    if (x < box[0] || x > box[2] || z < box[1] || z > box[3]) continue;
    let inside = false;
    for (let ring of rings)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        let [a, b] = ring[i],
          [c, d] = ring[j];
        if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a)
          inside = !inside;
      }
    if (inside) return name;
  }
  return "";
}
for (let [i, y] of ctx.years.entries()) {
  const rows = read(y),
    prev = layer(ctx.years[i - 1]),
    next = layer(ctx.years[i + 1]),
    history = {};
  let cities = ctx.settlements.filter(
    (p) => p.start < (ctx.years[i + 1] || 2023) && p.end >= y,
  );
  if (y === 2022) cities = ctx.places(y);
  for (let [x, z] of [
    ...rows.filter((r) => r[0]).map((r) => r.slice(2, 4)),
    ...cities.map((p) => [p.x, p.z]),
  ])
    history[[x, z]] = [at(prev, x, z), at(next, x, z)];
  fs.writeFileSync(
    path.join(dir, "data/" + y + ".js"),
    "receive(" +
      y +
      "," +
      JSON.stringify(rows) +
      "," +
      JSON.stringify(history) +
      ")",
  );
}
