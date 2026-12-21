/* Optional maintenance command. Writes candidates outside the pinned release.
   Review changes and ambiguous records before replacing a frozen table. */
const fs = require("node:fs"),
  path = require("node:path"),
  { setTimeout: delay } = require("node:timers/promises");
const { fileHash } = require("./inputs.cjs");
const folder = process.argv[3] && path.resolve(process.argv[3]);
const frozen = (f) => require("./frozen/" + f + ".json");
const qid = (q) => /^Q\d+$/.test(q);
const round = (n) => +n.toFixed(3);
const generic = new Set(["Q11655534", "Q179637", "Q178197", "Q20642011", "Q217177"]);
const languages = ["en", "fr", "ar"];
const agent = "ClioScroll/2.0 (https://github.com/gipsit/ClioScroll; educational atlas)";
function save(name, content) {
  fs.writeFileSync(path.join(folder, name + ".json"), JSON.stringify(content), { flag: "wx" });
}
async function query(base, params) {
  const url = base + "?" + new URLSearchParams(params);
  const key = "cache/" + fileHash(url),
    file = path.join(folder, key + ".json");
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  const response = await fetch(url, {
    headers: { "User-Agent": agent },
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok)
    throw Error(
      "HTTP " +
        response.status +
        " for " +
        base +
        ". Retry after " +
        (response.headers.get("retry-after") || "a pause"),
    );
  const data = await response.json();
  if (data.error) throw Error(data.error.info || data.error.code);
  save(key, data);
  await delay(2000);
  return data;
}
function participants(entity) {
  function read(key) {
    let rows = (entity?.claims?.[key] || []).filter((x) => x.rank !== "deprecated");
    if (rows.some((x) => x.rank === "preferred")) rows = rows.filter((x) => x.rank === "preferred");
    return [...new Set(rows.map((x) => x.mainsnak.datavalue?.value?.id).filter(qid))].sort();
  }
  return { participants: read("P710"), winners: read("P1346") };
}
function combine(all, namesById) {
  const roles = {},
    entities = {};
  for (let [key, raw] of Object.entries(all)) {
    const rec = {};
    for (let field of ["participants", "winners"])
      rec[field] = raw[field].filter((q) => namesById[q]?.[0] && !generic.has(q));
    if (rec.participants.includes("Q161885") || rec.participants.includes("Q174193"))
      rec.participants = rec.participants.filter((q) => q !== "Q145");
    if (rec.participants.length || rec.winners.length) {
      roles[key] = rec;
      for (let q of [...rec.participants, ...rec.winners]) entities[q] = namesById[q];
    }
  }
  return { roles, entities };
}
async function wb(ids, props, fn) {
  const dict = {},
    size = props === "claims" ? 25 : 45;
  for (let i = 0; i < ids.length; i += size) {
    const list = ids.slice(i, i + size);
    if (!list.every(qid)) throw Error("Invalid Wikidata ID");
    const data = await query("https://www.wikidata.org/w/api.php", {
      action: "wbgetentities",
      format: "json",
      ids: list.join("|"),
      props,
      languages: languages.join("|"),
      maxlag: "5",
    });
    if (!data.entities) throw Error("Missing Wikidata entities");
    for (const id of list) dict[id] = fn(data.entities[id]);
  }
  return dict;
}
const names = (e) => languages.map((l) => e?.labels?.[l]?.value || "");
async function conflicts() {
  const all = await wb(Object.keys(frozen("battle-labels")), "claims", participants);
  const ids = [
    ...new Set(Object.values(all).flatMap((x) => [...x.participants, ...x.winners])),
  ].sort();
  save("belligerents", combine(all, await wb(ids, "labels", names)));
}
async function updateLabels() {
  const old = frozen("labels");
  const keys = Object.keys(frozen("battle-labels"));
  const all = await wb(
    [...new Set([...keys, ...Object.values(old).map((r) => r[2])])],
    "labels|descriptions",
    (e) => ({
      names: names(e),
      desc: languages.map((l) => e?.descriptions?.[l]?.value || ""),
    }),
  );
  const labels = {};
  for (let [name, [, , id]] of Object.entries(old)) {
    const clean = (s) => s?.replace(/ \([^()]*\)$/, "").trim() || "";
    const [, fr, ar] = all[id].names;
    labels[name] = [clean(fr), /[ء-ي]/.test(ar) ? clean(ar) : "", id];
  }
  save("labels", labels);
  save(
    "battle-labels",
    Object.fromEntries(
      keys.map((id) => {
        const {
          names: [, fr, ar],
          desc,
        } = all[id];
        return [id, [fr, ar, desc]];
      }),
    ),
  );
}
function topics() {
  const root = path.join(__dirname, "chapters"),
    titles = [];
  for (const name of fs.readdirSync(root).sort()) {
    if (!/^\d\d-.*\.txt$/.test(name)) continue;
    for (const line of fs
      .readFileSync(path.join(root, name), "utf8")
      .trim()
      .split(/\r?\n/)
      .slice(1))
      if (line.trim()) titles.push(line.split("|")[5]);
  }
  for (const line of fs
    .readFileSync(path.join(__dirname, "dynasties.txt"), "utf8")
    .trim()
    .split(/\r?\n/))
    titles.push(
      ...line
        .split("|")
        .slice(1)
        .flatMap((t) => t.split(";")),
    );
  return [...new Set(titles.filter(Boolean))];
}
async function articles() {
  const titles = topics(),
    db = {};
  for (let i = 0; i < titles.length; i += 30) {
    const list = titles.slice(i, i + 30);
    for (const lang of ["fr", "ar"]) {
      const { query: q } = await query("https://en.wikipedia.org/w/api.php", {
        action: "query",
        format: "json",
        formatversion: "2",
        maxlag: "5",
        redirects: "1",
        prop: "pageprops|langlinks",
        ppprop: "wikibase_item|disambiguation",
        lllang: lang,
        lllimit: "500",
        titles: list.join("|"),
      });
      for (const t of list) {
        let n = q.normalized?.find((p) => p.from === t)?.to || t;
        for (let j = 0; j < 4; j++) n = q.redirects?.find((p) => p.from === n)?.to || n;
        const row = q.pages.find((p) => p.title === n);
        if (!row?.pageprops?.wikibase_item || row.pageprops.disambiguation !== undefined)
          throw Error("Check article: " + t);
        const rec = (db[t] ??= { en: n, qid: row.pageprops.wikibase_item });
        rec[lang] = row.langlinks?.[0]?.title || "";
      }
    }
  }
  save("storyrefs", db);
}
function selectedQuakes(rows) {
  const events = [];
  for (const r of rows) {
    if (
      !r.publish ||
      !Number.isInteger(r.year) ||
      !r.year ||
      r.year < -5000 ||
      r.year > 2022 ||
      !r.locationName ||
      !Number.isFinite(r.eqMagnitude) ||
      r.eqMagnitude < 7.5 ||
      !Number.isFinite(r.longitude) ||
      !Number.isFinite(r.latitude) ||
      Math.abs(r.longitude) > 180 ||
      r.latitude < -60 ||
      r.latitude > 90 ||
      (!r.latitude && !r.longitude)
    )
      continue;
    events.push({
      id: r.id,
      y: r.year,
      x: round(r.longitude),
      z: round(-r.latitude),
      location: r.locationName.trim().replace(/\s+/gu, " "),
      m: r.eqMagnitude,
      tsunami: !!r.tsunamiEventId,
    });
  }
  if (new Set(events.map((e) => e.id)).size !== events.length)
    throw Error("Duplicate NOAA event IDs");
  return events;
}
async function earthquakes() {
  let pages = 1,
    rows = [];
  for (let i = 1; i <= pages; i++) {
    const d = await query("https://www.ngdc.noaa.gov/hazel/hazard-service/api/v1/earthquakes", {
      itemsPerPage: "200",
      page: String(i),
    });
    if (d.page !== i || !d.items?.length || !Number.isInteger(d.totalPages))
      throw Error("Unexpected NOAA response");
    pages = d.totalPages;
    rows.push(...d.items);
  }
  save("quakes", selectedQuakes(rows));
}
module.exports = { selectedQuakes, participants, combine, topics };
if (require.main === module) {
  const jobs = { earthquakes, articles, labels: updateLabels, conflicts },
    name = process.argv[2];
  if (!folder || !Object.hasOwn(jobs, name))
    throw Error("Usage: node refresh.cjs earthquakes|articles|labels|conflicts <new-scratch-dir>");
  if (folder.startsWith(path.join(__dirname, "frozen")))
    throw Error("Use a scratch directory, not frozen source data");
  fs.mkdirSync(path.join(folder, "cache"), { recursive: true });
  jobs[name]().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
