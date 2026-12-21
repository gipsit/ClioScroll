"use strict";

// A consistent starting color helps the eye follow places across years.
// Resolve conflicts against neighbors on each observation, never by source order alone.
const mapThemes = {
  classic: {
    sea: "#16394f", grid: "#b8d9e31a", ocean: "#b3d3df", neutral: "#93988b", land: "#a6ac95",
    standard: ["#cb9775", "#94b18e", "#dfb762", "#b18faa", "#79b4af", "#d17b69",
      "#82aace", "#a5b583", "#b7a7cb", "#d4a36d", "#8daea0", "#cf8882"],
  },
  paper: {
    sea: "#bed7da", grid: "#486b7b36", ocean: "#355566", neutral: "#bfb9a7", land: "#ddcfad",
    standard: ["#deb395", "#aac49e", "#eac379", "#ceabc6", "#91c6c1", "#dc937f",
      "#8db5d1", "#bec989", "#c2afd9", "#e7af7b", "#abd1ac", "#e5a6a1"],
  },
  night: {
    sea: "#0b1728", grid: "#9ac6e026", ocean: "#acc7da", neutral: "#68747f", land: "#86928a",
    standard: ["#ad8377", "#68977c", "#c9a059", "#9672a0", "#539f9d", "#ba6959",
      "#618caf", "#8fa464", "#a58dc4", "#c19466", "#719f8d", "#bc7b81"],
  },
};
const accessibleColors = ["#5989bd", "#f5d775", "#cf8234", "#80c7e3",
  "#89608e", "#ecd2b0", "#48757b", "#dbc3e0", "#738ec8", "#e59c53"];
const signatureColors = new Map([
  ["Russian Empire", 7], ["Russia", 7], ["Canada", 11], ["United States", 6],
  ["Mexico", 2], ["Brazil", 1], ["Argentina", 8], ["Republic of China", 2], ["China", 2],
  ["British Raj", 11], ["Australia", 0], ["Ottoman Empire", 4], ["German Empire", 3],
  ["France", 6], ["Roman Empire", 5], ["Han dynasty", 2], ["Parthian Empire", 4],
  ["Mongolia", 3],
]);

// Vertex matching is a visual heuristic. It is not a claim about political borders.
// Share a color across disconnected parts of the same named territory.
const colorCache = new WeakMap();
function neighborGraph(rows) {
  const graph = new Map(), vertices = new Map();
  for (const { name, d } of rows) {
    if (!name) continue;
    if (!graph.has(name)) graph.set(name, new Set());
    const neighbors = graph.get(name);
    for (const point of d.match(/[-\d.]+,[-\d.]+/g) || []) {
      const prior = vertices.get(point);
      if (!prior) vertices.set(point, name);
      else if (prior !== name) {
        neighbors.add(prior);
        graph.get(prior).add(name);
      }
    }
  }
  return [...graph].sort((a, b) =>
    b[1].size - a[1].size || (a[0] < b[0] ? -1 : 1));
}

function regionColors(rows, theme, palette) {
  if (!colorCache.has(rows)) colorCache.set(rows, { graph: neighborGraph(rows), sets: new Map() });
  const { graph, sets } = colorCache.get(rows), key = theme + "/" + palette;
  if (sets.has(key)) return sets.get(key);
  const scheme = mapThemes[theme], accessible = palette === "accessible",
    colors = accessible ? accessibleColors : scheme.standard,
    assigned = new Map(), result = new Map();
  // Emphasize luminance and blue/yellow differences in the accessible palette.
  const rgb = colors.map((hex) => hex.slice(1).match(/../g).map((c) => parseInt(c, 16)));
  const delta = rgb.map(([r, g, b]) => rgb.map(([u, v, w]) => {
    const R = r - u, G = g - v, B = b - w;
    return accessible ? Math.hypot(0.3 * R + 0.6 * G + 0.1 * B, 0.42 * (B - R))
      : Math.hypot(R, G, B);
  }));
  for (const [name, neighbors] of graph) {
    const seed = signatureColors.get(name) ??
      [...name].reduce((v, c) => (v * 31 + c.charCodeAt(0)) >>> 0, 0);
    const used = [...neighbors].filter((n) => assigned.has(n)).map((n) => assigned.get(n));
    let best = seed % colors.length, distance = -1;
    for (let i = 0; i < colors.length; i++) {
      const candidate = (seed + i) % colors.length,
        score = Math.min(...used.map((n) => delta[candidate][n]));
      if (score > distance) {
        best = candidate;
        distance = score;
        if (score >= (accessible ? 72 : 82)) break;
      }
    }
    assigned.set(name, best);
  }
  for (const row of rows) result.set(row, colors[assigned.get(row.name)] || scheme.neutral);
  sets.set(key, result);
  return result;
}
