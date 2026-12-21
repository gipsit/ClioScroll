const { test } = require("node:test"), assert = require("node:assert/strict"),
  { createHash } = require("node:crypto"), { crc32, deflateRawSync } = require("node:zlib");

// A small archive fixture keeps the checks independent of the current Git
// working tree. It has one regular file and no directory or comment.
function archive(file, bytes, method) {
  const name = Buffer.from(file), payload = method ? deflateRawSync(bytes) : bytes;
  const entry = Buffer.alloc(30), index = Buffer.alloc(46), end = Buffer.alloc(22);
  entry.writeUInt32LE(0x04034b50);
  entry.writeUInt16LE(method, 8);
  entry.writeUInt32LE(crc32(bytes), 14);
  entry.writeUInt32LE(payload.length, 18);
  entry.writeUInt32LE(bytes.length, 22);
  entry.writeUInt16LE(name.length, 26);
  index.writeUInt32LE(0x02014b50);
  entry.copy(index, 6, 4, 30);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(index.length + name.length, 12);
  end.writeUInt32LE(entry.length + name.length + payload.length, 16);
  return Buffer.concat([entry, name, payload, index, name, end]);
}

test("the release verifier checks both compressed and stored Git blobs and every path", () => {
  const { verify } = require("./release.cjs"), bytes = Buffer.from("atlas\n");
  const hash = createHash("sha1").update("blob 6\0").update(bytes).digest("hex");
  const files = new Map([["index.html", { hash, size: 6 }]]);
  for (const method of [0, 8]) {
    const zip = archive("index.html", bytes, method);
    assert.equal(verify(zip, files), 1);
    assert.throws(() => verify(zip.subarray(0, -5), files));
    assert.throws(() => verify(archive("index.html", Buffer.from("other\n"), method), files));
    assert.throws(() => verify(archive("other.html", bytes, method), files));
    assert.throws(() => verify(archive("../index.html", bytes, method), files));
    assert.throws(() => verify(zip, new Map([...files, ["LICENSE.txt", { hash, size: 6 }]])));
    zip[30] ^= 1;
    assert.throws(() => verify(zip, files));
  }
});

for (const method of [0, 8]) {
  test((method ? "DEFLATE" : "Stored") + " entries reject unsupported flags and inconsistent local headers", () => {
    const { verify } = require("./release.cjs"), bytes = Buffer.from("atlas\n"),
      hash = createHash("sha1").update("blob 6\0").update(bytes).digest("hex"),
      files = new Map([["index.html", { hash, size: 6 }]]),
      zip = archive("index.html", bytes, method), central = zip.readUInt32LE(zip.length - 6);
    for (const [label, offsets] of [
      ["local encryption", [6]], ["central encryption", [central + 8]],
      ["matching encryption", [6, central + 8]], ["local checksum", [14]],
      ["local packed length", [18]], ["local file length", [22]],
    ]) {
      const invalid = Buffer.from(zip);
      for (const offset of offsets) invalid[offset] ^= 1;
      assert.throws(() => verify(invalid, files), /header/, label);
    }
  });
}

test("a Windows checkout setting cannot change the archived bytes of a standalone docs tree", (t) => {
  const { execFileSync } = require("node:child_process"), fs = require("node:fs"),
    path = require("node:path"), os = require("node:os"), { packTree, verify } = require("./release.cjs");
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "clioscroll-archive-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const run = (args, input) => execFileSync("git", ["-c", "core.autocrlf=true", "-c", "core.eol=crlf",
    ...args], { cwd, input });
  run(["init", "--quiet", "--bare"]);
  const bytes = Buffer.from("atlas\ncredit\n");
  const hash = run(["hash-object", "-w", "--stdin"], bytes).toString().trim();
  const tree = run(["mktree"], "100644 blob " + hash + "\tLICENSE.txt\n").toString().trim();
  const zip = packTree(tree, (...args) => run(args));
  assert.equal(verify(zip, new Map([["LICENSE.txt", { hash, size: bytes.length }]])), 1);
});
