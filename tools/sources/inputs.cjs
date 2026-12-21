const { createHash } = require("node:crypto"),
  fs = require("node:fs"),
  path = require("node:path"),
  { inflateRawSync } = require("node:zlib");
const origin = "https://raw.githubusercontent.com/";
const pleiades =
  origin + "isawnyu/pleiades.datasets/b6a6790f71c45e4a4ef60fce296c506f28f458bf/data/gis/";
const manifest = [
  [
    "cliopatria.zip",
    origin +
      "Seshat-Global-History-Databank/cliopatria/04b4e06bb4cce4f4834a057efbd23d4453619256/cliopatria.geojson.zip",
    "20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003",
  ],
  [
    "battles.csv",
    origin +
      "Tristan-Hotham/every-battle/67bf276d93ef942dc592d1732630e05c530a1fc5/data/battles.csv",
    "12d7567a1a0dd1be15c65ae660437211e724ce8074eb616e64e2719e5817a20a",
  ],
  [
    "places.csv",
    pleiades + "places.csv",
    "5dd09b1a92c53e50cb9962bab44df12c5f0b7b683d4f228367d843637cfe5a59",
  ],
  [
    "places_place_types.csv",
    pleiades + "places_place_types.csv",
    "846acc52098771ead0ee673bf92e8304906389fc681c1750107f28d584e09d24",
  ],
  [
    "location_points.csv",
    pleiades + "location_points.csv",
    "20edc5ef9748354fe917a17ba949a17c7af8cc593e07522926924eada64d080d",
  ],
].map(([name, url, sha256]) => ({ name, url, sha256 }));
const fileHash = (data) => createHash("sha256").update(data).digest("hex");
function verify(name, buffer, sha256) {
  if (fileHash(buffer) !== sha256) throw new Error("Input integrity check failed for " + name);
}
// Only the pinned single-member ZIP is supported. Never extract to a member-supplied path.
function unzipCliopatria(data) {
  const expected = "cliopatria.geojson";
  if (
    data.length < 30 ||
    data.readUInt32LE(0) !== 0x04034b50 ||
    data.readUInt16LE(6) !== 0 ||
    data.readUInt16LE(8) !== 8 ||
    data.readUInt32LE(22) !== 177317136
  )
    throw new Error("Unexpected Cliopatria ZIP header");
  const nameLength = data.readUInt16LE(26),
    start = 30 + nameLength + data.readUInt16LE(28);
  if (data.toString("utf8", 30, 30 + nameLength) !== expected)
    throw new Error("Unexpected ZIP member");
  const raw = inflateRawSync(data.subarray(start, start + data.readUInt32LE(18)), {
    maxOutputLength: 177317136,
  });
  verify(
    expected,
    raw,
    "b099e8dd5efb1e7572b3ad59f5b69e2229fcd1688a46aaaefcb45cd99eb6d8d9".toLowerCase(),
  );
  return raw;
}
async function ensureInputs(dir, fetchMissing = false) {
  if (fetchMissing) fs.mkdirSync(dir, { recursive: true });
  for (const { name, url, sha256 } of manifest) {
    const target = path.join(dir, name),
      exists = fs.existsSync(target);
    if (!exists && !fetchMissing)
      throw new Error("Missing " + name + " in " + dir + " (run inputs.cjs to download)");
    let buffer;
    if (exists) buffer = fs.readFileSync(target);
    else {
      console.log("Fetching " + name);
      const r = await fetch(url, {
        signal: AbortSignal.timeout(150000),
        headers: { "User-Agent": "ClioScroll/2.0 (https://github.com/gipsit/ClioScroll)" },
      });
      if (!r.ok) throw new Error(name + " HTTP " + r.status);
      buffer = Buffer.from(await r.arrayBuffer());
    }
    verify(name, buffer, sha256);
    if (!exists) fs.writeFileSync(target, buffer, { flag: "wx" });
  }
  console.log("Verified " + manifest.length + " source files.");
}
module.exports = { manifest, verify, unzipCliopatria, ensureInputs, fileHash };
if (require.main === module) {
  if (process.argv.length !== 3) throw new Error("Usage: node inputs.cjs /path/to/temporary-data");
  ensureInputs(path.resolve(process.argv[2]), true).catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
