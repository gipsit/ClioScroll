// Count actual bundled strings. An original title or a fallback does not
// qualify as a translation unless the language has an explicit entry.
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const root = path.join(__dirname, "../docs");
function coverage() {
  const c = vm.createContext({});
  for (const name of ["index", "translations", "names", "labels", "language", "core", "sites", "cities",
    "site-aliases", "notes", "stories", "event-records", "event-core", "gallery", "archive", "journey-core", "empires", "questions"])
    vm.runInContext(fs.readFileSync(path.join(root, name + ".js"), "utf8"), c);
  const count = (list, read) => {
    const totals = { total: list.length, fr: 0, ar: 0 };
    for (const [i, lang] of ["fr", "ar"].entries())
      for (const item of list) if (read(item, lang, i)) totals[lang]++;
    return totals;
  };
  const names = (list) => count(list, (n, lang, i) => c.placeNames[n]?.[i]),
    groups = { hb: [], cs: [], cl: [], ne: [] };
  for (const [name, dates] of Object.entries(c.catalog))
    for (const y of dates) {
      const source = y === 2022 ? "ne" : c.cliopatria.includes(y) ? "cl" : c.annual.includes(y) ? "cs" : "hb";
      groups[source].push(name);
    }
  const catalog = c.eventCatalog.build(c.stories, c.storyrefs, c.battles, c.quakes);
  const places = new Set(c.stories.flatMap((s) => s.steps.map((p) => p.place)));
  const references = new Set(c.empires.flatMap((e) =>
    [e.ref, ...e.seats, ...e.people, ...e.conflicts, ...e.before, ...e.after]));
  const labels = (list, kind) => count([...list], (key, lang) => {
    c.language = lang;
    return c.journeyCore.labels[kind](key);
  });
  return {
    observationDates: c.years.length,
    territoryNames: names(Object.keys(c.catalog)),
    mapNames: Object.fromEntries(Object.entries(groups).map(([key, list]) => [key, names(list)])),
    historicalSettlements: names(c.settlements.map((p) => p.name)),
    modernSettlements: names(c.places(2022).map((p) => p.name)),
    sites: names(c.sites.map((p) => p.name)),
    siteAliases: count(Object.values(c.siteAliases), (names, lang, i) => names[i]),
    siteCatalogDescriptions: count(c.sites, () => false),
    notes: count(c.notes, (row, lang, i) => c.localNotes[row[0] + "|" + row[1]]?.[i]),
    qualifications: count(Object.values(c.qualifications), (item, lang, i) => item.note[i + 1]),
    battles: count(c.battles, (b, lang) => b[lang]),
    battleDescriptions: count(c.battles, (b, lang, i) => b.desc[i + 1]),
    participantLabels: count(Object.values(c.belligerents.entities), (labels, lang, i) => labels[i + 1]),
    outcomes: count(Object.values(c.outcomes), (row, lang, i) => row.text[i + 1]),
    earthquakeLocalities: count(c.quakes, () => false),
    featured: count(c.stories.flatMap((s) => s.steps), (p, lang, i) => p.body[i + 1] && p.title[i + 1]),
    journeys: count(c.stories, (s, lang, i) => s.title[i + 1]),
    journeyPlaces: labels(places, "place"),
    quizQuestions: count(c.questions, (q, lang, i) =>
      q.prompt[i + 1] && q.explanation[i + 1] && q.options.every((option) => option[i + 1])),
    empireProfiles: labels(c.empires.map((e) => e.name), "empire"),
    profileReferences: labels(references, "subject"),
    profileArticles: count([...references], (key, lang) => c.storyrefs[key][lang]),
    eventDates: catalog.rows.length,
    archive: count(c.gallery.concat(c.archive), (g, lang, i) => {
      const id = path.basename(g.img, ".webp");
      return c.localPictures[id]?.[i] || id.startsWith("late");
    }),
    interface: count(Object.values(c.messages), (labels, lang, i) => labels[i]),
  };
}
if (require.main === module) {
  const output = JSON.stringify(coverage(), null, 2) + "\n";
  if (process.argv.includes("--write")) fs.writeFileSync(path.join(root, "coverage.json"), output);
  process.stdout.write(output);
}
module.exports = { coverage };
