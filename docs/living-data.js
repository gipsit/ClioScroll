"use strict";

// Classic scripts keep the same offline path on file:// and HTTPS. Only a
// fixed set of local filenames can be requested. Share work between panels.
const livingData = (() => {
  const checks = {
    "site-notes": () => typeof siteNotes === "object" && Object.keys(siteNotes).length === sites.length,
    archive: () => typeof archive !== "undefined" && Array.isArray(archive) && archive.length === 831,
    stories: () => typeof stories !== "undefined" && stories.length === 22 && typeof storyrefs === "object",
    questions: () => typeof questions !== "undefined" && Array.isArray(questions) && questions.length === 66,
    empires: () => typeof empires !== "undefined" && Array.isArray(empires) && empires.length === 32,
    "event-records": () => typeof battles !== "undefined" && battles.length === 2378 &&
      typeof quakes !== "undefined" && quakes.length === 965 &&
      typeof belligerents === "object" && typeof outcomes === "object",
  }, jobs = new Map(), states = new Map();
  function state(name) { return states.get(name) || "idle"; }
  function signal(name, state) {
    states.set(name, state);
    document.dispatchEvent(new CustomEvent("atlas-content", { detail: { name, state } }));
  }
  function load(name) {
    if (!Object.hasOwn(checks, name)) return Promise.reject(Error("Unknown atlas resource"));
    if (!jobs.has(name)) {
      const script = document.createElement("script");
      jobs.set(name, new Promise((resolve, reject) => {
        function finish(ok) {
          clearTimeout(timer);
          script.onload = script.onerror = null;
          script.remove();
          if (ok) resolve();
          else {
            jobs.delete(name);
            reject(Error("Unavailable atlas resource " + name));
          }
          signal(name, ok ? "ready" : "error");
        }
        const timer = setTimeout(() => finish(false), 20000);
        script.src = name + ".js?v=" + (name === "questions" || name === "empires" ? 8 : 7);
        script.onload = () => {
          let valid = false;
          try { valid = checks[name](); } catch {}
          finish(valid);
        };
        script.onerror = () => finish(false);
      }));
      signal(name, "loading");
      document.head.append(script);
    }
    return jobs.get(name);
  }
  return { state, load };
})();

function sourceNote(row, qualification) {
  let detail = "";
  const ownTopic = qualification && Object.hasOwn(qualification, "topic");
  if (qualification) {
    detail += '<p class="qualification">' + esc(localText(qualification.note)) + "</p>";
    if (qualification.source)
      detail += '<p class="meta">' + link(qualification.source, t("Editorial reference")) + "</p>";
  }
  if (qualification?.title || (row.name && row.name !== regionName(row.name)))
    detail += '<p class="meta">' + t("Source entry") + " · <bdi>" + esc(row.name) + "</bdi></p>";
  if (row.from !== undefined) {
    const published = row.wiki && !ownTopic;
    detail += '<section class="sourceWindow"><h3>' + t("Boundary evidence") + "</h3><p>" +
      esc(t("Source interval from {0} through {1}. The outline is approximate.", date(row.from), date(row.to))) + "</p>";
    if (Number.isFinite(row.area))
      detail += '<p class="mappedArea">' +
        esc(t("Approximate mapped area of {0} km²", row.area.toLocaleString(language))) + "</p>";
    detail += '<p class="meta">' +
      link("credits/sources.txt", "Cliopatria v0.2.2 · Bennett et al.") + " · " +
      link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0") +
      (row.qid && !ownTopic ? " · " + link("https://www.wikidata.org/wiki/" + row.qid, row.qid) : "") +
      (published ? " · " + link(wiki(row.wiki), row.wiki) : "") + "</p></section>";
  }
  return detail;
}

function siteContext(p) {
  const names = alternateSiteNames(p);
  let aliases = "";
  if (names) {
    const [fr, ar, qid] = names;
    const source = qid ? link("https://www.wikidata.org/wiki/" + qid, "Wikidata · " + qid) + " · CC0" :
      "Pleiades · CC BY 3.0";
    aliases = '<p>' + esc(t("Other names")) + " · " +
      [fr && '<bdi lang="fr">' + esc(fr) + '</bdi>', ar && '<bdi lang="ar">' + esc(ar) + '</bdi>']
        .filter(Boolean).join(" · ") + '</p><p class="meta">' +
      esc(t("These names may refer to the modern locality used to identify the site.")) + " " +
      source + " · " + link("credits/site-aliases.txt", t("Data credits")) + "</p>";
  }
  return '<section class="sourceWindow"><h3>' + esc(t("Settlement evidence")) + "</h3>" + aliases + "<p>" +
    esc(t("Evidence for this point spans {0} to {1}. Occupation may have been intermittent.",
      date(p.start), date(p.end))) + '</p><p class="meta">' +
    esc(t("Reported position accuracy within {0} m", p.radius.toLocaleString(language))) + "<br>" +
    esc(t("Lat. {0}° · Lon. {1}°", (-p.z).toFixed(3), p.x.toFixed(3))) +
    '</p><div id="siteNote" role="status"></div><p class="meta">' +
    link("https://pleiades.stoa.org/places/" + p.pleiades,
      t("Pleiades contributors") + " · " + p.pleiades) + " · " +
    link("https://creativecommons.org/licenses/by/3.0/", "CC BY 3.0") + "</p></section>";
}
async function showSite(p) {
  const host = $("siteNote");
  host.textContent = t("Loading the catalog…");
  try {
    await livingData.load("site-notes");
    if (!host.isConnected || selected !== p) return;
    const value = siteNotes[p.pleiades];
    if (!value) throw Error("Missing description");
    host.innerHTML = '<span class="meta">' + t("English source") + '</span><p lang="en" dir="ltr" id="siteText">' +
      esc(value) + "</p>";
  } catch {
    if (!host.isConnected || selected !== p) return;
    host.innerHTML = '<p class="meta">' + t("Catalog unavailable.") + '</p><button id="siteRetry">' +
      t("Retry") + "</button>";
    $("siteRetry").onclick = () => showSite(p);
  }
}
