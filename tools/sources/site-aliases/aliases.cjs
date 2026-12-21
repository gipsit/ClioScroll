// Search aliases only. The source name, date range, coordinates and profile stay independent.
const assert = require("node:assert/strict");
const permittedTypes = new Set(["Q839954", "Q15661340"]);
const localLabel = new Set(["49863", "383737", "863903", "971748", "678060"]);
const names = { fr: "fr", ar: "ar", arb: "ar", arz: "ar", arq: "ar", aeb: "ar" };

function folded(label) {
  return label.normalize("NFD").replace(/[\p{M}ـ]/gu, "")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}
function usable(site, raw, lang) {
  const label = raw.replace(/^[\s\u200E\u200F]+|[\s\u200E\u200F]+$/gu, "").normalize("NFC");
  if (!label || label.length > 80 || /[\p{C}<>;,؛،|{}?/\\�]/u.test(label)) return "";
  const letters = label.match(/\p{L}/gu) || [];
  const script = lang === "ar" ? /\p{Script_Extensions=Arabic}/u : /\p{Script=Latin}/u;
  if (!letters.length || /^Q\d+$/i.test(label) || !letters.every((c) => script.test(c))) return "";
  const key = folded(label);
  if (!key || folded(site.name).includes(key)) return "";
  return label;
}
function metres(site, [lon, lat]) {
  assert(Number.isFinite(lon) && Math.abs(lon) <= 180 && Number.isFinite(lat) && Math.abs(lat) <= 90);
  const rad = Math.PI / 180;
  const a = Math.sin((lat + site.z) * rad / 2) ** 2 +
    Math.cos(-site.z * rad) * Math.cos(lat * rad) * Math.sin((lon - site.x) * rad / 2) ** 2;
  return 12742017.6 * Math.asin(Math.min(1, Math.sqrt(a)));
}
function titleEvidence(site, row) {
  const titles = site.name.split("/").map(folded);
  const en = row.en.replace(/ \([^()]*\)$/, "");
  if ([en, row.fr].some((v) => v && titles.includes(folded(v)))) return "title";
  if (folded(en).length >= 5 && folded(site.text).includes(folded(en))) return "catalog";
  return "review";
}
function evaluate(site, rows) {
  if (localLabel.has(site.id)) return { status: "existing" };
  if (!rows.length) return { status: "no-item" };
  if (rows.length !== 1) return { status: "many-items" };
  const [row] = rows;
  assert(row.id === site.id && row.ids.includes(site.id) && /^Q[1-9]\d*$/.test(row.q));
  if (row.ids.length !== 1) return { status: "many-ids" };
  if (!row.points.length) return { status: "no-point" };
  // Never choose the closest point from conflicting locations.
  const distance = Math.max(...row.points.map((p) => metres(site, p)));
  if (row.points.length > 1 && distance > 250) return { status: "many-points" };
  if (!(distance <= 1000)) return { status: "distant" };
  if (!row.types.some((t) => permittedTypes.has(t))) return { status: "wrong-type" };
  if (/\b(?:village|comune|commune|municipality|district|island|province|castle|church|building|region) (?:of|in)\b/iu
      .test(row.desc.split(/, |; /u)[0])) return { status: "wrong-subject" };
  if (!row.fr && !row.ar) return { status: "no-label" };
  const fr = usable(site, row.fr, "fr"), ar = usable(site, row.ar, "ar");
  if (!fr && !ar) return { status: "redundant" };
  return { status: "candidate", labels: [fr, ar, row.q], basis: titleEvidence(site, row),
    metres: Math.round(distance) };
}
function directNames(site, rows) {
  if (localLabel.has(site.id)) return [];
  const prefix = "https://pleiades.stoa.org/places/" + site.id + "/";
  const selected = [];
  for (const r of rows) {
    if (r.place_id !== site.id || r.name_type !== "geographic" ||
      r.association_certainty !== "certain" || r.transcription_accuracy !== "accurate" ||
      r.transcription_completeness !== "complete" || !Object.hasOwn(names, r.language_tag) ||
      !r.uri.startsWith(prefix) || !/^[A-Za-z0-9._-]+$/.test(r.uri.slice(prefix.length))) continue;
    const lang = names[r.language_tag];
    const label = usable(site, r.attested_form, lang);
    if (label) selected.push({ lang, label, uri: r.uri });
  }
  return selected;
}
function select(sites, wd, pleiades, review) {
  const items = Object.groupBy(wd, (row) => row.id);
  const forms = Object.groupBy(pleiades, (row) => row.place_id);
  const indices = new Set(sites.map((s) => s.id));
  assert(indices.size === sites.length && [...Object.keys(items), ...Object.keys(forms)]
    .every((id) => indices.has(id)), "Site table and snapshot do not match");
  const decisions = new Map();
  for (const line of review.trim().split(/\r?\n/)) {
    if (!line) continue;
    const [id, source, reason, ...rest] = line.split("|");
    assert(indices.has(id) && source && reason && !rest.length && !decisions.has(id),
      "Invalid or repeated review for " + id);
    decisions.set(id, { source, reason });
  }
  const aliases = {}, status = {}, qids = new Set();
  const counts = { sites: sites.length, accepted: 0, wikidata: 0, pleiades: 0, fr: 0, ar: 0, both: 0 };
  for (const site of sites) {
    const id = site.id, item = evaluate(site, items[id] || []);
    const direct = directNames(site, forms[id] || []);
    const decision = decisions.get(id);
    const candidate = item.status === "candidate" || direct.length > 0;
    assert.equal(!!decision, candidate, "Missing or stale review for " + id);
    status[id] = { wikidata: item.status, direct: direct.length, outcome: "excluded" };
    if (!decision) continue;
    const { source, reason } = decision;
    if (source === "-") {
      assert(reason.length >= 12, "Explain rejection " + id);
      status[id].outcome = "rejected";
      continue;
    }
    const choice = /^(Q[1-9]\d*)(?:\.(ar|fr))?$/.exec(source);
    if (choice) {
      const [, qid, only] = choice;
      assert(item.status === "candidate" && qid === item.labels[2] && !qids.has(qid),
        "Unverified Wikidata match " + id);
      assert((!only && item.basis === "title" && reason === "title") || reason.length >= 12,
        "Explain alternate name " + id);
      qids.add(qid);
      const [fr, ar] = item.labels;
      aliases[id] = [only === "ar" ? "" : fr, only === "fr" ? "" : ar, qid];
      assert(aliases[id][0] || aliases[id][1], "Empty alias " + id);
      status[id].basis = item.basis;
      status[id].metres = item.metres;
      status[id].outcome = "wikidata";
      counts.wikidata++;
    } else {
      const labels = ["", "", ""];
      for (const slug of source.split(",")) {
        const matching = direct.filter((r) => r.uri.endsWith("/" + slug));
        assert.equal(matching.length, 1, "Unverified Pleiades name " + id);
        const [{ lang, label }] = matching;
        const slot = lang === "fr" ? 0 : 1;
        assert(!labels[slot], "Multiple names in one language " + id);
        labels[slot] = label;
      }
      aliases[id] = labels;
      status[id].outcome = "pleiades";
      counts.pleiades++;
    }
    const [fr, ar] = aliases[id];
    counts.accepted++;
    if (fr) counts.fr++;
    if (ar) counts.ar++;
    if (fr && ar) counts.both++;
  }
  return { aliases, counts, status };
}
module.exports = { evaluate, directNames, select };
