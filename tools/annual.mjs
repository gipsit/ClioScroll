// Independent CC BY-NC-SA 4.0 adaptation of CShapes 2.0. Run after prepare.
import fs from "node:fs";
import vm from "node:vm";
import pole from "polylabel";

const out = process.argv[2],
  read = (f) => JSON.parse(fs.readFileSync(f)),
  ctx = {};
vm.runInNewContext(fs.readFileSync(out + "/index.js", "utf8"), ctx);
const original = ctx.years.slice(),
  annual = [],
  packs = {},
  sources = read("raw/cshapes.json").features;
function shape(g) {
  let d = "",
    best = [0, 0],
    size = -1,
    box = [180, 90, -180, -90];
  for (let rings of g.type === "Polygon" ? [g.coordinates] : g.coordinates) {
    let poly = rings.map((r) =>
      r.map(([x, y]) => [+x.toFixed(3), +(-y).toFixed(3)]),
    );
    for (let ring of poly) {
      d += "M" + ring.join("L") + "Z";
      for (let [x, z] of ring) {
        box = [
          Math.min(box[0], x),
          Math.min(box[1], z),
          Math.max(box[2], x),
          Math.max(box[3], z),
        ];
      }
    }
    let pt = pole(poly, 0.06);
    if (pt.distance > size) {
      size = pt.distance;
      best = pt;
    }
  }
  return [d, +best[0].toFixed(2), +best[1].toFixed(2), +size.toFixed(2), box];
}
function name(n, y) {
  return (
    {
      "Russia (Soviet Union)":
        y <= 1917
          ? "Russian Empire"
          : y >= 1923 && y <= 1991
            ? "Soviet Union"
            : "Russia",
      "Turkey (Ottoman Empire)": y <= 1922 ? "Ottoman Empire" : "Turkey",
      "Germany (Prussia)": y <= 1918 ? "German Empire" : "Germany",
      "German Federal Republic": y < 1991 ? "West Germany" : "Germany",
      "Italy/Sardinia": "Italy",
      "Iran (Persia)": y <= 1935 ? "Persia" : "Iran",
      Rumania: "Romania",
      "United States of America": "United States",
      "Sri Lanka (Ceylon)": y <= 1972 ? "Ceylon" : "Sri Lanka",
      India: y <= 1947 ? "British Raj" : "India",
      China:
        y <= 1912 ? "Qing dynasty" : y <= 1949 ? "Republic of China" : "China",
      Japan: y <= 1947 ? "Empire of Japan" : "Japan",
      "Austria-Hungary": "Austro-Hungarian Empire",
      Thailand: y <= 1939 ? "Siam" : "Thailand",
    }[n] || n
  );
}
let shapes = new Map();
for (let y = 1886; y <= 2019; y++) {
  if (original.includes(y)) continue;
  annual.push(y);
  let k = Math.floor(y / 10) * 10,
    pack = (packs[k] ??= { geometry: {}, dates: {} }),
    entries = (pack.dates[y] = []);
  for (let [id, { properties: p, geometry: g }] of sources.entries()) {
    if (p.gwsyear + (p.gwsmonth + p.gwsday > 2) > y || p.gweyear < y) continue;
    if (!shapes.has(id)) shapes.set(id, shape(g));
    pack.geometry[id] = shapes.get(id);
    let n = name(p.cntry_name, y);
    entries.push([id, n, p.cntry_name, p.gwcode]);
    (ctx.catalog[n] ??= []).push(y);
  }
}
fs.mkdirSync(out + "/annual", { recursive: true });
for (let [k, pack] of Object.entries(packs))
  fs.writeFileSync(
    out + "/annual/" + k + ".js",
    "registerDecade(" + k + "," + JSON.stringify(pack) + ")",
  );
for (let ys of Object.values(ctx.catalog)) ys.sort((a, b) => a - b);
let base = "";
for (let f of read("raw/2022.json").features) {
  if (f.properties.NAME === "Antarctica") continue;
  let g = f.geometry;
  for (let rings of g.type === "Polygon" ? [g.coordinates] : g.coordinates)
    for (let ring of rings) {
      let pts = [];
      for (let [x, y] of ring) {
        let last = pts.at(-1);
        if (!last || Math.hypot(last[0] - x, last[1] + y) > 0.14)
          pts.push([+x.toFixed(2), +(-y).toFixed(2)]);
      }
      if (pts.length > 2) base += "M" + pts.join("L") + "Z";
    }
}
for (let ring of base.split("Z").filter(Boolean)) {
  const xs = ring
    .slice(1)
    .split("L")
    .map((p) => Number(p.split(",")[0]));
  if (xs.some((x, i) => i && Math.abs(x - xs[i - 1]) > 180))
    throw Error("Unsplit antimeridian in background");
}
fs.writeFileSync(
  out + "/annual/land.js",
  "var coastPath=" + JSON.stringify(base),
);
fs.writeFileSync(
  out + "/index.js",
  "var years=" +
    JSON.stringify(original.concat(annual).sort((a, b) => a - b)) +
    ",annual=" +
    JSON.stringify(annual) +
    ",modern=" +
    JSON.stringify(ctx.modern) +
    ",catalog=" +
    JSON.stringify(ctx.catalog),
);
