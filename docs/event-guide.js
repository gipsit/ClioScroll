"use strict";

// Published local stories, catalog claims, illustrations and the visible
// border observation each carry their own attribution and caveat.
const eventGuide = (() => {
  const categories = {
    all: "All events", featured: "Featured accounts", battle: "Battles",
    war: "War and conflict", empire: "Empires", politics: "Politics",
    civilization: "Society and culture", exploration: "Exploration",
    science: "Science", disaster: "Natural hazards", quake: "Earthquakes",
  };
  const regions = {
    all: "All regions", europe: "Europe", africa: "Africa", asia: "Asia",
    americas: "Americas", pacific: "Pacific and Oceania",
  };
  const wikiItem = (id) => "https://www.wikidata.org/wiki/" + id;
  function title({ scene, battle, quake }) {
    if (scene) return localText(scene.title);
    if (battle) return battle[language] || battle.en;
    return t("Earthquake · {0}", quake.location);
  }
  function category(e) { return t(categories[e.battle ? "battle" : e.quake ? "quake" : e.kind]); }
  function label(e) {
    return [date(e.y), category(e), e.scene && t("Featured")].filter(Boolean).join(" · ");
  }
  function alternate(e) {
    if (e.scene && e.battle) return e.battle[language] || e.battle.en;
    if (e.scene) return journeyCore.placeName(e.scene.place);
    if (e.quake) return t("Catalog magnitude {0}", e.quake.m.toLocaleString(language));
    return e.battle.war;
  }

  function reading(reference, label) {
    const edition = reference[language] ? language : "en", topic = reference[edition],
      url = "https://" + edition + ".wikipedia.org/wiki/" + encodeURIComponent(topic.replaceAll(" ", "_"));
    const anchor = link(url, label || topic).replace("<a ", '<a hreflang="' + edition + '" ');
    return '<bdi lang="' + (label ? language : edition) + '">' + anchor + "</bdi>" +
      (edition !== language ? " · " + t("English source") : "");
  }
  function references({ reference, story }) {
    const part = stories.indexOf(story) < 10 ? "01-10" : "11-22";
    return reading(reference) + " · " + link("credits/stories-" + part + ".txt", t("Editorial references"));
  }
  function sceneText(e) {
    const { scene, story } = e;
    return `<p class="scene">${esc(localText(scene.body))}</p>
      <p class="meta"><bdi>${esc(journeyCore.placeName(scene.place))}</bdi> · ${esc(localText(story.title))}<br>
      ${references(e)}</p>`;
  }

  function battleText(e) {
    const b = e.battle, participants = belligerents.roles[b.id]?.participants || [],
      outcome = outcomes[b.id], original = !b[language],
      text = b.desc[allowed.indexOf(language)], catalog = text || b.desc[0];
    const links = participants.map((id) => {
      const names = belligerents.entities[id], lang = names[allowed.indexOf(language)] ? language : "en";
      return `<bdi lang="${lang}">${link(wikiItem(id), localText(names))}</bdi>`;
    });
    return `${e.scene ? '<h3><bdi>' + esc(b[language] || b.en) + "</bdi></h3>" : ""}
      <p class="meta">${t("Conflict")} · <bdi lang="en">${esc(b.war)}</bdi>
      ${original && language !== "en" ? " · " + t("English source") : ""}</p>
      ${!e.scene && !outcome && catalog ?
        '<p dir="auto" lang="' + (text ? language : "en") + '">' + esc(catalog) + "</p>" : ""}
      ${outcome ? `<section class="outcome"><h3>${t("Outcome")}</h3>
        <p>${esc(localText(outcome.text))}</p>
        <p class="meta">${link(outcome.url, t("Supporting evidence"))}</p></section>` : ""}
      ${!outcome && !e.scene ? '<p class="meta">' + t("No separate outcome is documented here.") + "</p>" : ""}
      ${links.length ? `<section class="participants"><h3>${t("Recorded participants")}</h3>
        <p>${links.join(language === "ar" ? "، " : ", ")}</p>
        <p class="meta">${t("Wikidata lists some participants. The order does not identify opposing sides.")}</p></section>` :
        '<p class="meta">' + t("No participant list is available here.") + "</p>"}
      <p class="meta">${t("The catalog year can mark the start of a longer conflict.")}<br>
      ${link(wikiItem(b.id), "Wikidata · " + b.id)} ·
      ${link("https://github.com/Tristan-Hotham/every-battle/tree/67bf276d93ef942dc592d1732630e05c530a1fc5",
        "Every Battle · Tristan Hotham")} · ${link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}</p>`;
  }

  function quakeText(e) {
    const q = e.quake;
    return `<h3>${esc(alternate(e))}</h3>
      <p>${t("Magnitudes include historical estimates and instrumental measurements on several scales.")}</p>
      ${q.tsunami ? "<p>" + t("NOAA links a tsunami record. Its impact is not assessed here.") + "</p>" : ""}
      <p class="meta">${t("The locality name comes from the NOAA catalog and may be modern.")}<br>
      ${link("https://www.ngdc.noaa.gov/hazel/view/hazards/earthquake/event-more-info/" + q.id, "NOAA · " + q.id)}
      · ${link("https://doi.org/10.7289/V5TD9V7K", "NCEI/WDS · 10.7289/V5TD9V7K")}</p>`;
  }

  function render(e, catalog) {
    const info = boundaryInfo(e.y, shown, 0),
      related = catalog.byId.get(e.related);
    return `<small>${esc(label(e))}</small>
      <h2><bdi${e.battle && !e.scene && !e.battle[language] ? ' lang="en"' : ""}>${esc(title(e))}</bdi></h2>
      <p class="meta" id="eventDate">${t("Map")} · ${esc(info.when)} · ${link(info.link, info.source)}</p>
      <button id="eventBack">${t("Back to events")}</button>
      ${e.scene ? sceneText(e) : ""}
      ${e.battle ? battleText(e) : ""}
      ${e.quake ? quakeText(e) : ""}
      ${related ? '<button id="eventRelated">' + esc(t("Related date")) + " · " + date(related.y) + " · " +
        esc(title(related)) + "</button>" : ""}
      <p class="meta">${t("Approximate location")} · ${esc(locationHistory.coordinates(e.x, e.z))}<br>
      ${link("credits/sources.txt", t("Data credits"))}</p>
      <button id="eventHistory">${t("History at a point")}</button>
      <div id="eventImage"></div><button class="archiveOpen" id="eventArchive">${t("Archive for {0}", date(year))}</button>`;
  }

  async function illustrate(e) {
    if (!e.scene) return;
    const host = $("eventImage");
    const find = () => {
      // The earlier collection explicitly describes the Norman conquest.
      if (e.id === "normans-4") return gallery.find((g) => g.img === "gallery/32.webp");
      if (e.id === "napoleon-2") return gallery.find((g) => g.img === "gallery/43.webp");
      const candidates = picks("art", e.scene.place, null, e.y, e.x, e.z);
      return candidates.find((g) => g.places.includes(e.scene.place));
    };
    let work = find();
    if (!work) {
      try {
        await livingData.load("archive");
        if (!host.isConnected || $("story").dataset.event !== e.id) return;
        work = find();
      } catch { /* The event's narrative and references remain available. */ }
    }
    if (!work || !host.isConnected || $("story").dataset.event !== e.id) return;
    const label = document.createElement("p");
    label.className = "meta";
    label.textContent = t("Period context. The image may depict a different subject.");
    host.append(label, archiveFigure(work));
  }

  const index = new WeakMap();
  function searchText(e) {
    if (!index.has(e)) {
      const { scene, battle, quake, reference } = e;
      const words = [e.id, e.y];
      if (scene) words.push(...scene.title, ...scene.body, ...e.story.title, scene.place,
        ...journeyCore.placeTerms(scene.place), ...Object.values(reference));
      if (battle) {
        words.push(battle.id, battle.war, battle.en, battle.fr, battle.ar);
        for (const id of belligerents.roles[battle.id]?.participants || []) words.push(...belligerents.entities[id]);
      }
      if (quake) words.push(quake.location, quake.m);
      index.set(e, norm(words.filter(Boolean).join(" ")));
    }
    return index.get(e);
  }
  return { title, category, label, regions, categories, alternate, searchText, render, illustrate, reading, references };
})();
