// Optional asset preparation with the archive toolchain. The atlas itself
// needs only the PNGs. Keep the compass within the maskable 40% safe radius.
const fs = require("node:fs"), path = require("node:path"), sharp = require("sharp");
const root = path.resolve(__dirname, "../docs"), out = path.join(root, "icons");
const compass = fs.readFileSync(path.join(root, "rose.svg"), "utf8");
async function icons() {
  fs.mkdirSync(out, { recursive: true });
  for (const [name, size, width] of [["atlas", 192, 88], ["atlas", 512, 88],
    ["maskable", 512, 74], ["touch", 180, 79]]) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="1024" height="1024">' +
      '<defs><radialGradient id="sea"><stop stop-color="#284965"/>' +
      '<stop offset="100%" stop-color="#101e2a"/></radialGradient></defs>' +
      '<rect width="100" height="100" fill="url(#sea)"/>' +
      '<circle cx="50" cy="50" r="' + (name === "maskable" ? 39.5 : 46) +
      '" fill="none" stroke="#c59a55" stroke-width=".45"/>' +
      '<g transform="translate(' + (100 - width) / 2 + ' ' + (100 - width) / 2 +
      ') scale(' + width / 100 + ')">' + compass + '</g></svg>';
    await sharp(Buffer.from(svg)).resize(size).removeAlpha().png({ compressionLevel: 9 })
      .toFile(path.join(out, name + "-" + size + ".png"));
  }
}
icons().catch((error) => { console.error(error); process.exitCode = 1; });
