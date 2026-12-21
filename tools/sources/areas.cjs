// Compact Cliopatria geometry for standalone empire timelapses.
function generateEmpires(series, features, write) {
  const grouped = new Set([
    "British Empire",
    "Spanish Empire",
    "Holy Roman Empire",
    "First French Empire",
  ]);
  function simplified(points, tolerance) {
    if (points.length < 6) return points;
    const keep = new Set([0, points.length - 1]),
      stack = [[0, points.length - 1]];
    while (stack.length) {
      const [i, j] = stack.pop(),
        [x, z] = points[i],
        dx = points[j][0] - x,
        dz = points[j][1] - z,
        len = dx * dx + dz * dz;
      let pos = -1,
        dMax = tolerance * tolerance;
      for (let k = i + 1; k < j; k++) {
        const u = points[k][0] - x,
          v = points[k][1] - z;
        const t = len ? Math.min(1, Math.max(0, (u * dx + v * dz) / len)) : 0;
        const dist = (u - t * dx) ** 2 + (v - t * dz) ** 2;
        if (dist > dMax) {
          pos = k;
          dMax = dist;
        }
      }
      if (pos !== -1) {
        keep.add(pos);
        stack.push([i, pos], [pos, j]);
      }
    }
    return keep.size < 4 ? points : points.filter((_, i) => keep.has(i));
  }
  function shape(g, area) {
    let out = "";
    for (const poly of g.type === "Polygon" ? [g.coordinates] : g.coordinates) {
      for (const ring of poly) {
        const source = simplified(ring, area > 5000000 ? 0.065 : area > 500000 ? 0.04 : 0.018);
        const p = [];
        for (const [x, y] of source) {
          const point = [+x.toFixed(2), +(-y).toFixed(2)].join(",");
          if (p.at(-1) !== point) p.push(point);
        }
        if (p.at(-1) === p[0]) p.pop();
        if (p.length < 3) {
          if (ring === poly[0]) break;
          continue;
        }
        out += "M" + p.join("L") + "Z";
      }
    }
    return out;
  }
  for (const { name } of series) {
    const n = grouped.has(name) ? "(" + name + ")" : name;
    const src = features
      .filter(
        (f) =>
          f.properties.Type === "POLITY" &&
          (f.properties.Name === n ||
            (name === "Byzantine Empire" && f.properties.Name === "Eastern Roman Empire")),
      )
      .sort((a, b) => a.properties.FromYear - b.properties.FromYear);
    const pack = {
      name,
      source: name === "Byzantine Empire" ? "Eastern Roman Empire · Byzantine Empire" : n,
      dates: [],
      paths: [],
    };
    // A grouped name can refer to different territories from one interval
    // to the next. Preserve these labels even when consecutive paths match.
    if (grouped.has(name)) pack.components = [];
    for (const { properties: p, geometry: g } of src) {
      if (pack.components) {
        pack.components.push(
          p.Components.split(";")
            .map((s) => s.trim())
            .filter(Boolean),
        );
      }
      const d = shape(g, p.Area);
      let id = pack.paths.indexOf(d);
      if (id === -1) id = pack.paths.push(d) - 1;
      pack.dates.push([p.FromYear, p.ToYear === 0 ? -1 : p.ToYear, Math.round(p.Area), id]);
    }
    write("evolution/" + encodeURIComponent(name), pack);
  }
}
module.exports = { generateEmpires };
