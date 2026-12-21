const fs = require("node:fs"),
  path = require("node:path");
const { ensureInputs, unzipCliopatria } = require("./inputs.cjs");
const { readEditorial } = require("./editorial.cjs");
const { generateAtlas } = require("./atlas.cjs"),
  { generateEmpires } = require("./areas.cjs");
const { verifyResult, hashOutput } = require("./verify.cjs");

async function generate(raw) {
  await ensureInputs(raw);
  const { features } = JSON.parse(
    unzipCliopatria(fs.readFileSync(path.join(raw, "cliopatria.zip"))).toString("utf8"),
  );
  const output = {},
    save = (name, data) => {
      output[name + ".json"] = JSON.stringify(data);
    };
  const { manual, outcomes, refs, stories, empires } = readEditorial();
  for (const [name, obj] of Object.entries({ manual, outcomes, storyrefs: refs, stories, empires }))
    save(name, obj);
  for (const name of ["quakes", "labels", "belligerents"])
    save(name, require("./frozen/" + name + ".json"));
  generateAtlas(raw, features, save);
  generateEmpires(empires, features, save);
  return output;
}
function write(dir, output) {
  for (const [name, json] of Object.entries(output)) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, json);
  }
}
if (require.main === module) {
  let [raw, directory, mode] = process.argv.slice(2);
  if (!raw || !directory || (mode && mode !== "--candidate"))
    throw new Error("Usage: node generate.cjs <raw> <empty-output-directory> [--candidate]");
  const dir = path.resolve(directory);
  if (fs.existsSync(dir) && fs.readdirSync(dir).length)
    throw new Error("Select an empty output directory");
  generate(path.resolve(raw))
    .then((output) => {
      if (mode !== "--candidate") verifyResult(output);
      write(dir, output);
      fs.writeFileSync(
        path.join(dir, "checksums.json"),
        JSON.stringify(hashOutput(output), null, 2) + "\n",
      );
      console.log(
        Object.keys(output).length,
        mode
          ? "candidate files. Review the changes before updating the pinned checksums."
          : "files matched the release checksums.",
      );
    })
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    });
}
module.exports = { generate };
