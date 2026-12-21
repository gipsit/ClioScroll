// Run from a scratch directory containing raw/ and relief/ with sharp and polylabel installed.
// Copy this file there first. Pass the destination docs directory as the first argument.
import fs from "node:fs";
import sharp from "sharp";
import pole from "polylabel";
const out = process.argv[2],
  read = (n) => JSON.parse(fs.readFileSync("raw/" + n + ".json")),
  write = (n, s) => fs.writeFileSync(out + "/" + n + ".js", s);
const years = read("index")
  .years.map((x) => x.year)
  .filter((y) => y >= -5000)
  .concat(2022);
const modern = read("capitals")
  .features.map((f) => f.properties)
  .filter((p) => p.adm0cap || p.scalerank <= 4)
  .map((p) => [p.name, +p.longitude.toFixed(3), +p.latitude.toFixed(3)]);
const catalog = {};
for (const y of years) {
  const rows = [];
  const features = read(y).features;
  if (y === 1914) {
    const dk = features.find((f) => f.properties.NAME === "Denmark").geometry;
    const green = (p) => p[0][0][0] < -20;
    features.push({
      properties: { NAME: "Greenland", SUBJECTO: "Denmark" },
      geometry: {
        type: "MultiPolygon",
        coordinates: dk.coordinates.filter(green),
      },
    });
    dk.coordinates = dk.coordinates.filter((p) => !green(p));
  }
  for (const { properties: p, geometry: g } of features) {
    if (!g || !["Polygon", "MultiPolygon"].includes(g.type)) continue;
    let name = (y === 2022 ? p.NAME_LONG : p.NAME || "").trim();
    if (name === "Antarctica") continue;
    if (y === 1914 && name === "Manchu Empire") name = "Republic of China";
    if (name === "Han" && y <= 200) name = "Han dynasty";
    let subject = y === 2022 ? p.SOVEREIGNT : p.SUBJECTO;
    if (
      subject === name ||
      subject === "Manchu Empire" ||
      subject === "Han" ||
      !name
    )
      subject = "";
    let d = "",
      best = [0, 0],
      size = -1,
      extent = [180, 90, -180, -90];
    for (let rings of g.type === "Polygon" ? [g.coordinates] : g.coordinates) {
      let poly = rings.map((r) =>
        r.map(([x, z]) => [+x.toFixed(3), +(-z).toFixed(3)]),
      );
      if (!poly[0]?.length) continue;
      for (let ring of poly) {
        if (ring.length < 3) continue;
        d += "M" + ring.join("L") + "Z";
        for (let [x, z] of ring) {
          extent = [
            Math.min(extent[0], x),
            Math.min(extent[1], z),
            Math.max(extent[2], x),
            Math.max(extent[3], z),
          ];
        }
      }
      let pt = pole(poly, 0.1);
      if (pt.distance > size) {
        size = pt.distance;
        best = pt;
      }
    }
    if (!d) continue;
    rows.push([
      name,
      d,
      +best[0].toFixed(2),
      +best[1].toFixed(2),
      +size.toFixed(2),
      subject || "",
      extent,
      Number(p.BORDERPRECISION)||0,
    ]);
    if (name) (catalog[name] ??= []).push(y);
  }
  write("data/" + y, "receive(" + y + "," + JSON.stringify(rows) + ")");
}
write(
  "index",
  "var years=" +
    JSON.stringify(years) +
    ",modern=" +
    JSON.stringify(modern) +
    ",catalog=" +
    JSON.stringify(catalog),
);
const terrain = await sharp("relief/SR_50M.tif")
  .resize(5400)
  .greyscale()
  .linear(2.1, -302)
  .webp({ quality: 82 })
  .toBuffer();
// A separate file:// image makes the Canvas unreadable in some browsers.
write("terrain", 'terrain.src = "data:image/webp;base64,' + terrain.toString("base64") + '";\n');
