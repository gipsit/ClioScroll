const { fileHash } = require("./inputs.cjs");
function hashOutput(output) {
  return Object.fromEntries(
    Object.keys(output)
      .sort()
      .map((file) => [file, fileHash(output[file])]),
  );
}
function verifyResult(output) {
  const sums = require("./frozen/checksums.json");
  const actual = hashOutput(output);
  for (const [file, hash] of Object.entries(sums)) {
    if (!Object.hasOwn(output, file)) throw new Error("Missing release data " + file);
    if (actual[file] !== hash) throw new Error("Changed release data " + file);
  }
  for (const file of Object.keys(output))
    if (!Object.hasOwn(sums, file)) throw new Error("New data " + file);
}
module.exports = { hashOutput, verifyResult };
