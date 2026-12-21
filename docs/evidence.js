// Date correspondence is independent of the source's geographic precision.
function boundaryInfo(y, mapYear, precision) {
  if (typeof cliopatria !== "undefined" && cliopatria.includes(mapYear))
    return {
      source: "Cliopatria v0.2.2 · Seshat",
      link: "https://doi.org/10.1038/s41597-025-04516-9",
      dateLabel: y === mapYear ? "Year match" : "Earlier map",
      precision: "Approximate extent · incomplete coverage",
      when: date(mapYear),
      attribution: ["Cliopatria v0.2.2 · Seshat · Bennett et al. (2025)",
        "doi.org/10.1038/s41597-025-04516-9 · CC BY 4.0"],
    };
  const isAnnual = annual.includes(mapYear),
    modern = mapYear === 2022;
  const source = isAnnual
    ? "CShapes 2.0 · ETH Zürich"
    : modern
      ? "Natural Earth 5.1.2"
      : "Historical Basemaps";
  const link = isAnnual
    ? "https://icr.ethz.ch/data/cshapes/"
    : modern
      ? "https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2"
      : "https://github.com/aourednik/historical-basemaps/tree/2bc211ee968eef5706857a171e68c199ae47c80f/geojson";
  const quality = isAnnual
    ? "Generalized boundaries · disputes possible"
    : modern
      ? "Modern reference · disputed lines may vary"
      : {
          1: "Approximate extent",
          2: "Moderate precision",
          3: "Source classifies borders as legally defined",
        }[precision] || "Uncertain extent · precision unreported";
  return {
    source,
    link,
    dateLabel: y === mapYear ? "Year match" : "Earlier map",
    precision: quality,
    when: (isAnnual ? t("1 January") + " " : "") + date(mapYear),
  };
}
// Reserve space for the ancient and medieval periods as modern coverage becomes annual.
const anchors = [
  [-5000, 0],
  [-500, 15],
  [500, 28],
  [1000, 39],
  [1500, 51],
  [1800, 62],
  [1886, 70],
  [1914, 77],
  [2022, 100],
];
function interpolate(v, col) {
  let i = anchors.findIndex((a) => a[col] >= v);
  if (i === 0) return anchors[0][1 - col];
  if (i < 0) return anchors.at(-1)[1 - col];
  let a = anchors[i - 1],
    b = anchors[i];
  return (
    a[1 - col] + ((v - a[col]) * (b[1 - col] - a[1 - col])) / (b[col] - a[col])
  );
}
function position(y) {
  return interpolate(y, 0);
}
function yearAt(v) {
  let n = interpolate(v, 1);
  return Math.round(n) || (n < 0 ? -1 : 1);
}
function picks(kind, name, territory, y, x, z) {
  const ordinal = (n) => n < 0 ? n + 1 : n;
  let gap = (g) => Math.max(0, ordinal(g.from) - ordinal(y), ordinal(y) - ordinal(g.to));
  function matches(g) {
    if (g.kind !== kind || gap(g) > g.window) return false;
    return (
      g.places.includes("*") ||
      g.places.includes(name) ||
      g.places.includes(territory) ||
      (g.places.includes("@Europe") &&
        x >= -12 &&
        x <= 42 &&
        z <= -35 &&
        z >= -72)
    );
  }
  const items = typeof archive === "undefined" ? gallery : gallery.concat(archive);
  return items
    .filter(matches)
    .sort(
      (a, b) =>
        gap(a) - gap(b) ||
        Number(a.uncertain) - Number(b.uncertain) ||
        Number(a.approx) - Number(b.approx) ||
        Number(a.places.includes("*")) - Number(b.places.includes("*")) ||
        Number(b.places.includes(name)) - Number(a.places.includes(name)),
    );
}
function matchLabel(g, y) {
  if (g.uncertain) return ["uncertain", "Date uncertain"];
  if (y === g.from && y === g.to && !g.approx) return ["exact", "Year match"];
  return [
    "approx",
    y >= g.from && y <= g.to
      ? "Approximate period"
      : g.to < y
        ? "Earlier context"
        : "Later context",
  ];
}
