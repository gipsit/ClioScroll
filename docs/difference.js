"use strict";

// Fill scanlines at pixel centers. An identity denotes the complete source name,
// before aliases, translations, themes or antialiasing. Empty names erase earlier
// coverage in source order. A contour inside a hole toggles the parity back again.
const contours = new WeakMap();
function maskContours(row) {
  if (!contours.has(row)) {
    const rings = row.d.split("Z").filter(Boolean).map((ring) =>
      Float64Array.from(ring.slice(1).split(/[L,]/), Number));
    contours.set(row, rings);
  }
  return contours.get(row);
}

function territoryRaster(rows, identities, width, height, west, north, scale) {
  const raster = new Uint16Array(width * height), lines = new Array(height),
    east = west + width / scale, south = Math.min(60, north + height / scale);
  for (const row of rows) {
    const [x0, z0, x1, z1] = row.box;
    if (x1 < west || x0 > east || z1 < north || z0 >= south) continue;
    if (row.name && !identities.has(row.name)) identities.set(row.name, identities.size + 1);
    const id = identities.get(row.name) || 0;
    let first = height, last = -1;
    for (const ring of maskContours(row)) {
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        let x = ring[j], z = ring[j + 1], u = ring[i], v = ring[i + 1];
        if (z > v) { [z, v] = [v, z]; [x, u] = [u, x]; }
        if (z === v || v < north || z > south) continue;
        const start = Math.max(0, Math.ceil((z - north) * scale - 0.5)),
          end = Math.min(height, Math.ceil((Math.min(south, v) - north) * scale - 0.5)),
          slope = (u - x) / (v - z);
        if (start >= end) continue;
        first = Math.min(first, start);
        last = Math.max(last, end - 1);
        for (let k = start; k < end; k++) {
          const hit = (x - west) * scale + slope * (k + 0.5 - (z - north) * scale);
          (lines[k] ??= []).push(Math.min(width, Math.max(0, Math.ceil(hit - 0.5))));
        }
      }
    }
    for (let k = first; k <= last; k++) {
      const xs = lines[k];
      if (!xs?.length) continue;
      xs.sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i += 2) raster.fill(id, k * width + xs[i - 1], k * width + xs[i]);
      xs.length = 0;
    }
  }
  return raster;
}

function changeMask(left, right, width, height, west, north, scale) {
  const identities = new Map(), out = new Uint8Array(width * height);
  if (left === right) return out;
  const a = territoryRaster(left, identities, width, height, west, north, scale),
    b = territoryRaster(right, identities, width, height, west, north, scale);
  for (let i = 0; i < out.length; i++) {
    if (a[i] !== b[i]) out[i] = !b[i] ? 1 : !a[i] ? 2 : 3;
  }
  return out;
}
