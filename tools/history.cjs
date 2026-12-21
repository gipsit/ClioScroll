// Regenerate independent, point-queryable 15° tiles from the checked-in observations.
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  { createHash } = require("node:crypto"),
  { gzipSync } = require("node:zlib");

const root = path.resolve(__dirname, "../docs"), step = 15000;

// Replace a chain strictly outside one side of a closed tile with its chord.
// Arc and chord lie in the same exterior half-plane, preserving crossing parity.
function simplify(ring, axis, min, max) {
  const kept = [];
  for (let i = 0, n = ring.length; i < n; i++) {
    const a = ring[(i + n - 1) % n][axis], b = ring[i][axis], c = ring[(i + 1) % n][axis];
    if ((b < min && a < min && c < min) || (b > max && a > max && c > max)) continue;
    kept.push(ring[i]);
  }
  return kept.length >= 3 ? kept : [];
}

function encode(rings) {
  const bytes = [];
  function write(n) {
    while (n > 127) {
      bytes.push((n & 127) | 128);
      n >>>= 7;
    }
    bytes.push(n);
  }
  const delta = (d) => write((d << 1) ^ (d >> 31));
  for (const ring of rings) {
    write(ring.length);
    let x = 0, z = 0;
    for (const [a, b] of ring) {
      delta(a - x);
      delta(b - z);
      x = a;
      z = b;
    }
  }
  return Buffer.from(bytes).toString("base64");
}

function vertices(d) {
  const integer = (s) => {
    const n = Number(s) * 1000;
    if (!Number.isFinite(n) || Math.abs(Math.round(n) - n) > 1e-6)
      throw Error("Unexpected coordinate precision");
    return Math.round(n);
  };
  return d.split("Z").filter(Boolean).map((r) =>
    r.slice(1).split("L").map((pair) => pair.split(",").map(integer)));
}

function tiles(rings) {
  const parts = new Map(),
    ix = (x) => Math.min(11, Math.floor(x / step)),
    iz = (z) => Math.min(3, Math.floor(z / step));
  for (const ring of rings) {
    let west = 180000, east = -180000, north = 90000, south = -90000;
    for (const [x, z] of ring) {
      west = Math.min(west, x);
      north = Math.min(north, z);
      east = Math.max(east, x);
      south = Math.max(south, z);
    }
    if (north > 60000) continue;
    for (let a = ix(west); a <= ix(east); a++) {
      const strip = simplify(ring, 0, a * step, (a + 1) * step);
      for (let b = iz(north); b <= iz(south); b++) {
        const arc = simplify(strip, 1, b * step, (b + 1) * step);
        if (!arc.length) continue;
        const key = a + "_" + b;
        if (!parts.has(key)) parts.set(key, []);
        parts.get(key).push(arc);
      }
    }
  }
  return new Map([...parts].map(([id, part]) => [id, encode(part)]));
}

function check(index, rings, encoded) {
  const sliced = new Map([...encoded].map(([key, data]) => [key, index.decode(data)]));
  let seed = 5412312, tests = 0;
  const random = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  for (const ring of rings) {
    const [x, z] = ring[Math.floor(random() * ring.length)];
    for (const [a, b] of [[x, z], [x + random() - 0.5, z + random() - 0.5],
      [Math.round(x / step) * step, z + random() - 0.5],
      [x + random() - 0.5, Math.round(z / step) * step]]) {
      const key = index.tile(a / 1000, b / 1000);
      if (!key) continue;
      if (index.contains(rings, a, b) !== index.contains(sliced.get(key) || [], a, b))
        throw Error("Tile disagrees with the original at " + a + "," + b);
      tests++;
    }
  }
  return tests;
}

function generate(verify) {
  const ctx = vm.createContext({ atob }), manifest = {}, sizes = new Map();
  const load = (file) => vm.runInContext(fs.readFileSync(path.join(root, file + ".js"), "utf8"), ctx);
  load("history-core");
  load("index");
  const sources = { hb: [], cs: [], ne: [], cl: [] };
  for (const y of ctx.years) {
    const group = ctx.annual.includes(y) ? "cs" : y === 2022 ? "ne"
      : ctx.cliopatria?.includes(y) ? "cl" : "hb";
    sources[group].push(y);
  }
  let tests = 0, rows = 0, totalBytes = 0;
  for (const [source, dates] of Object.entries(sources)) {
    if (!dates.length) continue;
    const memo = new Map(), packs = new Map(), versions = {};
    manifest[source] = { dates, tiles: versions };
    function add(y, row, label, d) {
      rows++;
      if (!memo.has(d)) {
        const rings = vertices(d), parts = tiles(rings);
        if (verify) tests += check(ctx.pointIndex, rings, parts);
        memo.set(d, parts);
      }
      for (const [key, geometry] of memo.get(d)) {
        if (!packs.has(key)) packs.set(key, { dict: new Map(), path: [], rows: {} });
        const pack = packs.get(key);
        if (!pack.dict.has(geometry)) pack.dict.set(geometry, pack.path.push(geometry) - 1);
        (pack.rows[y] ??= []).push([pack.dict.get(geometry), row, label]);
      }
    }
    ctx.receive = (y, records) => records.forEach(([name, d], i) => add(y, i, name, d));
    ctx.registerDecade = (_, p) => {
      for (const [y, records] of Object.entries(p.dates)) {
        if (!dates.includes(+y)) throw Error("Unexpected annual date " + y);
        records.forEach(([key, name], i) => add(+y, i, name, p.geometry[key][0]));
      }
    };
    if (source === "cs") {
      for (const decade of new Set(dates.map((y) => Math.floor(y / 10) * 10))) load("annual/" + decade);
    } else {
      for (const year of dates) load("data/" + year);
    }

    const dir = path.join(root, "history", source);
    fs.mkdirSync(dir, { recursive: true });
    for (const [key, pack] of [...packs].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) {
      const id = source + "/" + key, data = JSON.stringify({ path: pack.path, rows: pack.rows }),
        version = createHash("sha256").update(data).digest("hex").slice(0, 16),
        text = 'receiveHistory("' + id + '","' + version + '",' + data + ')\n';
      versions[key] = version;
      sizes.set(key, (sizes.get(key) || 0) + gzipSync(text).length);
      totalBytes += Buffer.byteLength(text);
      fs.writeFileSync(path.join(dir, key + ".js"), text);
    }
    const stale = fs.readdirSync(dir).filter((file) => !packs.has(path.basename(file, ".js")));
    if (stale.length) throw Error("Review obsolete " + source + " tiles before release: " + stale.join(", "));
    console.log(source, dates.length, "dates,", packs.size, "tiles,", memo.size, "unique shapes");
  }
  fs.writeFileSync(path.join(root, "history-index.js"), "var historyIndex=" + JSON.stringify(manifest) + ";\n");
  console.log({ rows, totalBytes, maxGzipAtPoint: Math.max(...sizes.values()), tests });
}
if (require.main === module) generate(process.argv.includes("--verify"));
module.exports = { encode, simplify };
