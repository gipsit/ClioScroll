// Optional importer. Numeric script IDs follow the order of the pinned
// empire index. Preserve these positions when preparing a future edition.
const fs = require("node:fs");
const path = require("node:path");
const { fileHash } = require("./sources/inputs.cjs");
const checksums = require("./sources/frozen/checksums.json");

function scripts(read) {
  function verified(name) {
    const bytes = read(name);
    if (fileHash(bytes) !== checksums[name]) throw Error("Changed release data " + name);
    return JSON.parse(bytes);
  }
  const index = verified("empires.json");
  const files = {
    "empires.js": "var empires=" + JSON.stringify(index) + ";\n",
    "questions.js": "var questions=" + JSON.stringify(require("./sources/questions.json")) + ";\n",
  };
  for (const [i, empire] of index.entries()) {
    const data = verified("evolution/" + encodeURIComponent(empire.name) + ".json");
    files["evolution/" + (i + 1) + ".js"] = "empireSeries.receive(" + (i + 1) + "," + JSON.stringify(data) + ");\n";
  }
  return files;
}

if (require.main === module) {
  const dir = process.argv[2], target = path.resolve(__dirname, "../docs");
  if (!dir) throw Error("Use node tools/journey-data.cjs TABLES");
  const files = scripts((name) => fs.readFileSync(path.join(dir, name)));
  fs.mkdirSync(path.join(target, "evolution"), { recursive: true });
  for (const [name, source] of Object.entries(files)) fs.writeFileSync(path.join(target, name), source);
  console.log("Installed 32 empire profiles, their source intervals and the journey quizzes.");
}
module.exports = { scripts };
