const { parse } = require("csv-parse/sync"),
  pole = require("polylabel").default,
  fs = require("node:fs"),
  path = require("node:path");
const ctx = {
  settlements: require("./frozen/settlement-exclusions.json"),
  norm: (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ـ/g, "").toLowerCase().trim(),
};
const round = (n) => +n.toFixed(3);
function mapPolygons(properties, geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  if (properties.Name !== "Maynila" || properties.Wikidata !== "Q4401247")
    return { polygons, area: Math.round(properties.Area) };
  // In v0.2.2 the 1521–1571 records include disconnected Ryukyu
  // polygons. Retain only the original Luzon polygon, without clipping
  // or positing replacement borders. The total area no longer applies.
  const luzon = polygons.filter(([outer]) =>
    outer.every(([x, y]) => x > 120 && x < 122 && y > 14 && y < 15),
  );
  if (
    luzon.length !== 1 ||
    polygons.some(
      (poly) =>
        poly !== luzon[0] && !poly[0].every(([x, y]) => x > 123 && x < 130 && y > 24 && y < 29),
    )
  )
    throw new Error("Review the Maynila source polygons");
  return { polygons: luzon, area: null };
}
function generateAtlas(dir, features, write) {
  const csv = (file) =>
    parse(fs.readFileSync(path.join(dir, file + ".csv")), {
      columns: true,
      skip_empty_lines: true,
      bom: true,
    });
  const outOfView = (x, z) =>
    !Number.isFinite(x + z) || Math.abs(x) > 180 || z < -90 || z > 60 || (!x && !z);
  const yearOk = (n) => Number.isInteger(n) && n !== 0 && n >= -5000 && n <= 2022;
  const compact = (s) => s.trim().replace(/\s+/gu, " ");
  function sites() {
    const ids = new Set(
      csv("places_place_types")
        .filter((d) => ["settlement", "fortified-settlement"].includes(d.place_type))
        .map((d) => d.place_id),
    );
    const points = new Map();
    for (const loc of csv("location_points")) {
      if (
        !ids.has(loc.place_id) ||
        loc.association_certainty !== "certain" ||
        loc.location_precision !== "precise" ||
        !(+loc.accuracy_radius > 0 && +loc.accuracy_radius <= 500)
      )
        continue;
      const start = +loc.year_after_which,
        end = +loc.year_before_which;
      if (!yearOk(start) || !yearOk(end) || start >= end || !loc.geometry_wkt.startsWith("POINT ("))
        continue;
      const [x, lat] = loc.geometry_wkt.slice(7, -1).split(" ").map(Number),
        z = -lat;
      if (outOfView(x, z)) continue;
      const p = {
        x: round(x),
        z: round(z),
        start,
        end,
        radius: +loc.accuracy_radius,
        loc: loc.uri.split("/").at(-1),
      };
      // Use one documented location and one window. Do not bridge disjoint attestations.
      const old = points.get(loc.place_id);
      if (!old || old.radius > p.radius) points.set(loc.place_id, p);
    }
    const rows = [];
    for (const place of csv("places")) {
      const { id } = place,
        p = points.get(id);
      if (!p || place.location_precision !== "precise") continue;
      let text = compact(place.description),
        name = compact(place.title);
      if (
        !name ||
        name.length > 70 ||
        /\?|^unnamed|\[|\]|^unknown|^unidentified|^unlocated|^\*|^modern|^settlement |^fort |^site |^ancient settlement/i.test(
          name,
        ) ||
        text.length <= 80 ||
        text.length > 1100 ||
        /<[a-z]|&[a-z]+;|\uFFFD|https?:/i.test(text)
      )
        continue;
      if (
        ctx.settlements.some(
          (q) =>
            Math.hypot(p.x - q.x, p.z - q.z) < 0.045 ||
            name.split("/").some((n) => ctx.norm(n) === ctx.norm(q.name)),
        )
      )
        continue;
      rows.push({ id, name, ...p, text });
    }
    const output = [],
      used = new Set(),
      texts = new Set();
    for (const p of rows.sort((a, b) => b.text.length - a.text.length || +a.id - +b.id)) {
      let key = ctx.norm(p.name);
      if (
        used.has(key) ||
        texts.has(p.text) ||
        output.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.015)
      )
        continue;
      used.add(key);
      texts.add(p.text);
      output.push(p);
    }
    write("sites", output);
  }
  function maps(features) {
    const years = [
      -800, -600, -450, -250, -146, -44, -27, 14, 50, 117, 150, 250, 313, 330, 395, 410, 450, 476,
      550, 622, 632, 661, 711, 750, 850, 950, 1066, 1099, 1150, 1187, 1206, 1215, 1250, 1258, 1347,
      1350, 1453, 1498, 1517, 1521, 1526, 1560, 1571, 1588, 1603, 1618, 1648, 1683, 1750, 1757,
      1776, 1789, 1799, 1804, 1812, 1821, 1830, 1848, 1857, 1861, 1868, 1871,
    ];

    const mapping = {},
      cache = new Map(),
      details = {};

    for (const y of years) {
      let rows = [];
      for (const feature of features) {
        const { properties: p, geometry: g } = feature;
        if (p.Type !== "POLITY" || p.FromYear > y || p.ToYear < y || !g) continue;
        // Aggregates are redundant with their component polities.
        if (p.Components && p.Name.startsWith("(")) continue;
        if (cache.has(feature)) {
          rows.push(cache.get(feature));
          continue;
        }
        let d = "",
          b = [180, 90, -180, -90],
          best,
          size = -1;
        const { polygons, area } = mapPolygons(p, g);
        for (const poly of polygons) {
          const rings = [];
          for (const sourceRing of poly) {
            let ring = [];
            for (const [lon, lat] of sourceRing) {
              const x = round(lon),
                z = round(-lat);
              if (!ring.length || x !== ring.at(-1)[0] || z !== ring.at(-1)[1]) ring.push([x, z]);
            }
            if (ring.some(([x], i) => i && Math.abs(x - ring[i - 1][0]) > 180))
              throw Error("dateline " + p.Name);
            if (ring.length < 4) {
              if (sourceRing === poly[0]) break;
              continue;
            }
            rings.push(ring);
          }
          if (!rings.length) continue;
          let center = pole(rings, 0.03);
          if (center.distance > size) {
            size = center.distance;
            best = center;
          }
          for (const ring of rings) {
            d += "M" + ring.join("L") + "Z";
            for (const [x, z] of ring)
              b = [Math.min(b[0], x), Math.min(b[1], z), Math.max(b[2], x), Math.max(b[3], z)];
          }
        }
        if (!d || !best || outOfView(...best)) {
          console.log("omitted", p.Name, y);
          continue;
        }
        const n = compact(p.Name),
          parent = (p.MemberOf || "").replace(/[()]/g, "").replaceAll(";", ", ");
        if (/^Q\d+$/.test(p.Wikidata)) (mapping[n] ??= new Set()).add(p.Wikidata);
        const src = {
          from: p.FromYear,
          to: p.ToYear === 0 ? -1 : p.ToYear,
          area,
          qid: p.Wikidata || "",
          wiki: p.Wikipedia || "",
        };
        const row = [
          n,
          d,
          round(best[0]),
          round(best[1]),
          round(size),
          parent === n ? "" : parent,
          b,
          1,
          src,
        ];
        rows.push(row);
        cache.set(feature, row);
      }
      rows.sort((a, b) => (b[8].area ?? 0) - (a[8].area ?? 0));
      write("maps/" + y, rows);
    }
    for (const { properties: p } of features) {
      if (p.Type !== "POLITY" || !p.Area || p.FromYear > 2022 || p.Name.startsWith("(")) continue;
      (details[p.Name] ??= []).push([
        p.FromYear,
        Math.min(2022, p.ToYear === 0 ? -1 : p.ToYear),
        p.Name === "Maynila" ? null : Math.round(p.Area),
      ]);
    }
    write("dates", years);
    write(
      "polities",
      Object.fromEntries(
        Object.entries(mapping)
          .filter(([, s]) => s.size === 1)
          .map(([name, s]) => [name, [...s][0]]),
      ),
    );
    write("areas", details);
  }

  function events() {
    const local = require("./frozen/battle-labels.json");
    let rows = [];
    for (const r of csv("battles")) {
      const x = +r.lon,
        z = -r.lat;
      let y = +r.year;
      if (y <= 0) y--;
      if (
        !r.year ||
        !r.lat ||
        !r.lon ||
        !r.label ||
        !r.war ||
        r.coord_from !== "own" ||
        +r.sitelinks < 10 ||
        !yearOk(y) ||
        outOfView(x, z) ||
        !/^Q\d+$/.test(r.qid) ||
        /^Q\d+$/.test(r.label) ||
        /^Q\d+$/.test(r.war)
      )
        continue;
      const [fr, ar, desc] = local[r.qid] || ["", "", ["", "", ""]];
      rows.push({
        id: r.qid,
        y,
        x: round(x),
        z: round(z),
        en: r.label,
        fr,
        ar,
        war: r.war,
        desc,
        weight: +r.sitelinks,
      });
    }
    rows.sort((a, b) => b.weight - a.weight);
    write("battles", rows);
  }
  sites();
  maps(features);
  events();
}
module.exports = { generateAtlas, mapPolygons };
