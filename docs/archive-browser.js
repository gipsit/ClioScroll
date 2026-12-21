"use strict";

const livingArchive = (() => {
  const regions = { all: "All regions", Europe: "Europe", Africa: "Africa", Asia: "Asia",
    "North America": "North America", "South America": "South America", Oceania: "Oceania", World: "World" };
  // The older gallery predates region tags. These browsing groups refer to
  // the subject of the work. Source titles, places and dates stay intact.
  const legacyRegions = {
    Europe: "1 18 22 23 24 32 33 38 39 40 41 42 43 45 46 47 48 57 58 59 60 61 62 63 70 74 75 76 78 81 82 84 m10 m12 m13 m15 m16",
    Africa: "3 25 28 29 55 m20 m23",
    Asia: "0 2 14 15 26 27 30 31 34 36 37 m24 m26 m27 m28",
    "North America": "49 53 54 80 m30",
  };
  const regional = new Map(Object.entries(legacyRegions).flatMap(([region, keys]) =>
    keys.split(" ").map((key) => [key, region])));
  const name = (g) => g.id || g.img.slice(8, -5);
  const group = (g) => g.region || regional.get(name(g)) || "World";
  const vocabulary = new WeakMap();
  function key(g) {
    if (!vocabulary.has(g)) {
      const terms = [name(g), g.title, g.originalTitle, g.dating, g.area, g.credit, g.culture, g.accession,
        g.type, g.provider, g.collection, g.technique, g.license,
        ...g.places.flatMap((n) => [n, ...(placeNames[n] || [])]), ...(localPictures[name(g)] || [])];
      vocabulary.set(g, norm(terms.filter(Boolean).join(" ")));
    }
    return vocabulary.get(g);
  }
  function card(g) {
    const button = document.createElement("button"), img = new Image(), item = picture(g);
    button.type = "button";
    button.dataset.id = name(g);
    button.setAttribute("aria-haspopup", "dialog");
    button.innerHTML = `<span class="archiveThumb"></span>
      <small>${esc(t(g.kind === "map" ? "Old maps" : "Period images"))} · ${esc(archiveDate(g))}</small>
      <bdi${g.provider ? ' lang="en"' : ""}>${esc(item.title)}</bdi>
      <span class="meta">${esc(t(group(g)))} · ${esc(t(matchLabel(g, year)[1]))}</span>`;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    img.onerror = () => { button.firstElementChild.textContent = t("Image unavailable"); };
    img.src = g.img;
    button.firstElementChild.append(img);
    button.onclick = () => viewArchive(item);
    return button;
  }
  const browser = installCatalog("archive", "Historical archive", "gallery", {
    summary: "Explore original maps, works of art and objects by date and region.",
    action: "Browse the full archive",
    search: "Title, place, artist or accession",
    kinds: { all: "All works", map: "Old maps", art: "Period images" }, regions, card,
    credits: () => t("Dates refer to the work or object. Reproductions may be later.") + " " +
      link("credits/archive.txt", t("Archive rights")),
    async load() {
      await livingData.load("archive");
      return gallery.concat(archive);
    },
    filter(items, [from, to], query, { kind, region }) {
      const gap = (g) => year < g.from ? yearDistance(year, g.from) : year > g.to ? yearDistance(year, g.to) : 0;
      return items.filter((g) => (kind === "all" || g.kind === kind) && g.from <= to && g.to >= from &&
        (region === "all" || region === group(g)) && (!query || key(g).includes(query) || norm(picture(g).title).includes(query)))
        .sort((a, b) => gap(a) - gap(b) || (+a.uncertain - +b.uncertain) ||
          (a.to - a.from) - (b.to - b.from) || a.from - b.from);
    },
  });
  return { open: (category = "all", current = false) => browser.open({ category, current, resetFilters: true }) };
})();
