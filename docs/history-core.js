"use strict";

// Shared by the dedicated worker and the cooperative file:// path.
// Units for packed vertices are millidegrees. Query points retain sub-vertex detail.
var pointIndex = (() => {
  function tile(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 180 || z < -90 || z > 60)
      return null;
    return Math.min(11, Math.floor(x / 15)) + "_" + Math.min(3, Math.floor(z / 15));
  }

  function decode(value) {
    if (!value || typeof value !== "string") throw Error("Empty path");
    const data = atob(value), rings = [];
    let offset = 0;
    function read() {
      let n = 0;
      for (let shift = 0; shift <= 21 && offset < data.length; shift += 7) {
        const byte = data.charCodeAt(offset++);
        n |= (byte & 127) << shift;
        if (!(byte & 128)) return n;
      }
      throw Error("Invalid integer");
    }
    function delta() {
      const a = read();
      return (a >>> 1) ^ -(a & 1);
    }
    while (offset < data.length) {
      const count = read(), ring = [];
      if (count < 3 || count * 2 > data.length - offset) throw Error("Incomplete ring");
      let x = 0, z = 0;
      for (let j = 0; j < count; j++) {
        x += delta();
        z += delta();
        if (Math.abs(x) > 180000 || Math.abs(z) > 90000) throw Error("Bad vertex");
        ring.push([x, z]);
      }
      rings.push(ring);
    }
    if (!rings.length) throw Error("Missing ring");
    return rings;
  }

  function contains(rings, x, z) {
    let inside = false;
    for (const ring of rings) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = ring[i], [c, d] = ring[j],
          side = (x - a) * (d - b) - (z - b) * (c - a);
        if (!side && x >= Math.min(a, c) && x <= Math.max(a, c) &&
          z >= Math.min(b, d) && z <= Math.max(b, d)) return true;
        if ((b > z) !== (d > z) && (d > b ? side < 0 : side > 0)) inside = !inside;
      }
    }
    return inside;
  }

  function millidegrees(value) {
    // For example, 4.015 * 1000 lands immediately below 4015 in binary.
    // Snap only representational error. Retain genuine sub-vertex offsets.
    const raw = value * 1000, rounded = Math.round(raw);
    return Math.abs(raw - rounded) <= Number.EPSILON * Math.abs(raw) ? rounded : raw;
  }

  function reader(pack, x, z) {
    if (!Array.isArray(pack?.path) || !pack.path.length || !pack.rows ||
        !Object.keys(pack.rows).length) throw Error("Missing tile");
    const hits = new Map(), a = millidegrees(x), b = millidegrees(z);
    return (year) => {
      const rows = pack.rows[year] || [];
      if (!Array.isArray(rows)) throw Error("Invalid rows");
      for (let i = rows.length - 1; i >= 0; i--) {
        const [key, row, name] = rows[i];
        if (!Number.isInteger(key) || !Number.isInteger(row) || row < 0 || typeof name !== "string")
          throw Error("Invalid record");
        if (!hits.has(key)) hits.set(key, contains(decode(pack.path[key]), a, b));
        if (hits.get(key)) return { row, name };
      }
      return null;
    };
  }

  async function query(index, x, z, load, progress = () => {}, cancelled = () => false) {
    const key = tile(x, z), result = [];
    if (!key) throw Error("Outside coverage");
    const count = Object.values(index).reduce((n, source) => n + source.dates.length, 0);
    for (const [source, { dates, tiles }] of Object.entries(index)) {
      if (cancelled()) return null;
      const version = tiles[key];
      let read, missing = false;
      if (version) {
        try {
          read = reader(await load(source + "/" + key, version), x, z);
        } catch { missing = true; }
      }
      for (const year of dates) {
        if (cancelled()) return null;
        const item = { source, year, row: null, name: null };
        if (missing) item.missing = true;
        else if (read) {
          try { Object.assign(item, read(year)); }
          catch { item.missing = true; }
        }
        result.push(item);
        if (result.length % 16 === 0 || year === dates.at(-1)) {
          progress(result.length, count);
          // Allow a close, cancellation or a repaint between batches even without a worker.
          await new Promise((done) => setTimeout(done, 0));
        }
      }
    }
    return cancelled() ? null : result.sort((a, b) => a.year - b.year);
  }
  return { tile, decode, contains, millidegrees, query };
})();
