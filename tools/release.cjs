// git archive reads Git objects, independent of checkout settings. Verify
// the ZIP's directory, local headers and decompressed bytes before delivery.
const fs = require("node:fs"), path = require("node:path"),
  { createHash } = require("node:crypto"), { execFileSync } = require("node:child_process"),
  { crc32, inflateRawSync } = require("node:zlib"), { check, runtimeFiles } = require("./packs.cjs");

const repo = path.resolve(__dirname, "..");
function git(...args) {
  return execFileSync("git", args, { cwd: repo, maxBuffer: 350 * 1024 * 1024,
    env: { ...process.env, TZ: "UTC" } });
}
function tracked(tree) {
  const files = new Map();
  const entries = git("ls-tree", "-rlz", tree).toString().split("\0").filter(Boolean);
  for (const line of entries) {
    const [ref, name] = line.split("\t");
    if (name.startsWith("superpowers/")) continue;
    const [mode, type, hash, length] = ref.split(/\s+/);
    if (type !== "blob" || mode !== "100644") throw Error("Unexpected Git entry " + name);
    files.set(name, { hash, size: Number(length) });
  }
  const runtime = runtimeFiles();
  if (files.size !== runtime.length || runtime.some((key) => !files.has(key)))
    throw Error("Atlas files differ from Git");
  for (const key of ["index.html", ".nojekyll", "sw.js", "packs.js", "manifest.webmanifest", "LICENSE.txt",
    "annual/SOURCES.txt", "history/SOURCES.txt", "credits/archive.txt", "credits/sources.txt",
    "credits/site-aliases.txt", "credits/stories-01-10.txt", "credits/stories-11-22.txt"])
    if (!files.has(key)) throw Error("Missing release file " + key);
  return files;
}

// The standalone edition is a single-volume ZIP with no comment. Only
// stored and raw DEFLATE members from the selected Git tree are accepted.
function verify(zip, files) {
  const u32 = (i) => zip.readUInt32LE(i), u16 = (i) => zip.readUInt16LE(i);
  const end = zip.length - 22, start = u32(end + 16), seen = new Set();
  if (u32(end) !== 0x06054b50 || u32(end + 4) || u16(end + 20) ||
      u16(end + 8) !== u16(end + 10) || start + u32(end + 12) !== end)
    throw Error("Invalid ZIP directory");
  let cursor = start;
  for (let i = 0; i < u16(end + 10); i++) {
    if (u32(cursor) !== 0x02014b50) throw Error("Missing ZIP entry");
    const method = u16(cursor + 10), crc = u32(cursor + 16), packed = u32(cursor + 20),
      size = u32(cursor + 24), n = u16(cursor + 28), local = u32(cursor + 42),
      name = zip.toString("utf8", cursor + 46, cursor + 46 + n);
    // Git emits zero flags. Compare version needed through filename length,
    // including the flags, method, timestamp, CRC and both sizes.
    if (u32(local) !== 0x04034b50 || u16(cursor + 8) !== 0 ||
        !zip.subarray(local + 4, local + 28).equals(zip.subarray(cursor + 6, cursor + 30)) ||
        zip.toString("utf8", local + 30, local + 30 + n) !== name ||
        (method !== 0 && method !== 8) || name.startsWith("/") || name.includes("..") || name.includes("\\"))
      throw Error("Invalid ZIP path or header " + name);
    cursor += 46 + n + u16(cursor + 30) + u16(cursor + 32);
    if (name.endsWith("/")) {
      if (size || packed || ![...files.keys()].some((key) => key.startsWith(name)))
        throw Error("Unexpected ZIP directory " + name);
      continue;
    }
    const entry = files.get(name), pos = local + 30 + n + u16(local + 28);
    if (!entry || seen.has(name) || entry.size !== size || pos + packed > start)
      throw Error("Unexpected ZIP file " + name);
    const data = zip.subarray(pos, pos + packed);
    const bytes = method === 0 ? data : inflateRawSync(data, { maxOutputLength: size + 1 });
    const hash = createHash(entry.hash.length === 40 ? "sha1" : "sha256")
      .update("blob " + size + "\0").update(bytes).digest("hex");
    if (bytes.length !== size || crc32(bytes) !== crc || hash !== entry.hash)
      throw Error("Invalid ZIP payload " + name);
    seen.add(name);
  }
  if (cursor !== end || files.size !== seen.size) throw Error("Incomplete atlas ZIP");
  return seen.size;
}

function packTree(tree, invoke = git) {
  // HEAD:docs excludes the top-level .gitattributes. Preserve the stored
  // bytes even when the operator normally checks out CRLF files.
  return invoke("-c", "core.autocrlf=false", "-c", "core.eol=lf",
    "archive", "--format=zip", "--mtime=2026-12-20T00:00:00Z", tree,
    "--", ".", ":(exclude)superpowers/**");
}

function release(args) {
  const verifyOnly = args[0] === "--verify";
  if (verifyOnly) args.shift();
  if (args.length !== 1 || !args[0].toLowerCase().endsWith(".zip"))
    throw Error("Usage: node tools/release.cjs [--verify] ../ClioScroll-2.0.zip");
  const target = path.resolve(args[0]);
  if (!verifyOnly && !path.relative(repo, target).startsWith(".." + path.sep) &&
      !path.isAbsolute(path.relative(repo, target))) throw Error("Choose a ZIP path outside the checkout");
  if (git("status", "--porcelain", "-z").length) throw Error("Commit the reviewed changes before packaging");
  const manifest = check(), tree = git("rev-parse", "HEAD:docs").toString().trim();
  const files = tracked(tree);
  const zip = verifyOnly ? fs.readFileSync(target) : packTree(tree);
  const count = verify(zip, files);
  if (!verifyOnly) fs.writeFileSync(target, zip, { flag: "wx" });
  console.log("ClioScroll", manifest.version, manifest.revision, count, "files", zip.length, "bytes");
  console.log("SHA-256", createHash("sha256").update(zip).digest("hex"));
}
if (require.main === module) {
  try { release(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { packTree, verify };
