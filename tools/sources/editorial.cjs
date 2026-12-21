const fs = require("node:fs"),
  path = require("node:path");
function records(file, count) {
  const list = fs
    .readFileSync(path.join(__dirname, file), "utf8")
    .split(/\r?\n/)
    .filter((s) => s.trim().length)
    .map((x) => x.split("|"));
  if (count && list.some((row) => row.length !== count))
    throw new Error("Wrong number of columns in " + file);
  return list;
}
function index(rows, map) {
  const entries = {};
  for (const [key, ...value] of rows) {
    if (Object.hasOwn(entries, key) || !key || key === "__proto__")
      throw new Error("Bad or duplicate editorial key " + key);
    entries[key] = map(value);
  }
  return entries;
}
function readEditorial() {
  const manual = index(records("editorial.txt", 3), (value) => value);
  const outcomes = index(records("outcomes.txt", 5), ([url, ...text]) => ({ url, text }));
  const refs = require("./frozen/storyrefs.json");
  const stories = [];
  for (const f of fs
    .readdirSync(path.join(__dirname, "chapters"))
    .filter((f) => /^\d\d-.*\.txt$/.test(f))
    .sort()) {
    const [header, ...lines] = records(path.join("chapters", f));
    if (header.length !== 5 || !header[0].startsWith("@"))
      throw new Error("Bad chapter heading " + f);
    const [slug, en, fr, ar, empire] = header,
      id = slug.slice(1);
    const steps = lines.map((row, i) => {
      if (row.length !== 12) throw new Error("Invalid step in " + f);
      const [year, x, lat, kind, place, ref, ...text] = row;
      return {
        id: id + "-" + (i + 1),
        y: +year,
        x: +x,
        z: -lat,
        kind,
        place,
        ref,
        title: text.slice(0, 3),
        body: text.slice(3),
      };
    });
    stories.push({ id, title: [en, fr, ar], empire, steps });
  }
  const empires = records("dynasties.txt", 7).map(([name, ref, ...columns]) => {
    const [seats, people, conflicts, before, after] = columns.map((s) =>
      s.split(";").filter(Boolean),
    );
    return { name, ref, seats, people, conflicts, before, after };
  });
  const topics = new Set(stories.flatMap((s) => s.steps.map((p) => p.ref)));
  for (const { ref, seats, people, conflicts, before, after } of empires)
    for (const title of [ref, ...seats, ...people, ...conflicts, ...before, ...after])
      topics.add(title);
  for (const title of topics)
    if (!refs[title]?.qid || !refs[title]?.en) throw new Error("Missing article " + title);
  return { manual, outcomes, refs, stories, empires };
}
module.exports = { readEditorial };
