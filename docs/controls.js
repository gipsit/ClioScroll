const pointers = new Map();
let moved = false, tap;
const point = (e) => [
  e.clientX - map.getBoundingClientRect().left,
  e.clientY - map.getBoundingClientRect().top,
];
function pair() {
  let [a, b = a] = pointers.values();
  return [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
    Math.hypot(a[0] - b[0], a[1] - b[1]),
  ];
}
map.onpointerdown = (e) => {
  tap = null;
  map.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, point(e));
  moved = pointers.size > 1;
  $("tip").hidden = true;
};
map.onpointermove = (e) => {
  let [x, y] = point(e);
  if (exploration.inspecting()) {
    exploration.moveLens(x, y);
    if (!pointers.has(e.pointerId)) return;
  }
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType !== "mouse") return;
    if (locationHistory?.picking()) return;
    const reading = comparison?.preview(x, y) || livingEvents?.preview(x, y),
      p = reading ? null : hit(x, y);
    map.style.cursor = p || reading ? "pointer" : "grab";
    let tip = $("tip");
    tip.hidden = !p && !reading;
    if (p || reading) {
      tip.textContent = reading || placeLabel(p) || t("No named territory");
      tip.style.left =
        Math.max(0, Math.min(W - tip.offsetWidth - 10, x + 14)) + "px";
      tip.style.top = Math.max(0, y - 44) + "px";
    }
    return;
  }
  let [a, b, d] = pair(),
    old = pointers.get(e.pointerId);
  if (!moved && Math.hypot(x - old[0], y - old[1]) < 4) return;
  moved = true;
  pointers.set(e.pointerId, [x, y]);
  let [u, v, f] = pair();
  if (d && f) magnify(f / d, a, b);
  cx -= (u - a) / scale;
  cz -= (v - b) / scale;
  adjust();
};
map.onpointerup = (e) => {
  if (!moved && pointers.has(e.pointerId)) tap = point(e);
  pointers.delete(e.pointerId);
};
// Touch browsers dispatch a compatibility click after pointerup. Open dialogs
// on that click so it cannot activate a newly revealed choice underneath.
map.onclick = () => {
  if (!tap) return;
  const point = tap;
  tap = null;
  stop();
  if (locationHistory?.picking()) locationHistory.trace(...point);
  else if (comparison?.ready()) comparison.inspect(...point);
  else if (exploration.inspecting()) exploration.nearby(...point);
  else if (livingEvents?.inspect(...point)) return;
  else {
    const p = hit(...point);
    p ? openPlace(p) : dismissPlace();
  }
};
map.onpointercancel = map.onlostpointercapture = (e) =>
  pointers.delete(e.pointerId);
map.onpointerleave = () => ($("tip").hidden = true);
map.onwheel = (e) => {
  e.preventDefault();
  $("tip").hidden = true;
  magnify(
    Math.exp(-clamp(e.deltaY * (e.deltaMode ? 16 : 1), -300, 300) * 0.002),
    ...point(e),
  );
};
map.ondblclick = (e) => magnify(1.8, ...point(e));
map.onkeydown = (e) => {
  if (["Enter", " "].includes(e.key) && (locationHistory?.picking() || comparison?.ready())) {
    e.preventDefault();
    stop();
    if (locationHistory?.picking()) locationHistory.trace(W / 2, mid);
    else comparison.inspect(W / 2, mid);
    return;
  }
  if (exploration.inspecting()) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      exploration.nearby();
      return;
    }
    if (e.key.startsWith("Arrow")) exploration.centerLens();
  }
  if (["Enter", " "].includes(e.key) && livingEvents?.inspect(W / 2, mid)) {
    e.preventDefault();
    return;
  }
  let d = 70 / scale;
  if (e.key === "ArrowLeft") cx -= d;
  else if (e.key === "ArrowRight") cx += d;
  else if (e.key === "ArrowUp") cz -= d;
  else if (e.key === "ArrowDown") cz += d;
  else if (["+", "="].includes(e.key)) magnify(1.6);
  else if (e.key === "-") magnify(1 / 1.6);
  else return;
  e.preventDefault();
  adjust();
};
$("plus").onclick = () => magnify(1.65);
$("minus").onclick = () => magnify(1 / 1.65);
$("home").onclick = home;
if (!document.fullscreenEnabled) $("full").hidden = true;
$("full").onclick = async () => {
  try {
    await (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen());
  } catch {
    status(t("Fullscreen is unavailable in this browser."));
  }
};
function layers(on) {
  $("options").hidden = !on;
  $("layers").setAttribute("aria-expanded", on);
}
$("layers").onclick = () => layers($("options").hidden);
$("options").onchange = () => {
  if (selected && activeView === "border") exhibits(selected, selected.city ? region(selected.x, selected.z) : selected);
  schedule();
};
$("about").onclick = () => {
  stop();
  $("guide").showModal();
};
document
  .querySelectorAll("dialog .close")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
document.querySelector("#detail .close").onclick = () => {
  dismissPlace();
  map.focus();
  if (H > innerHeight) map.scrollIntoView({ block: "start" });
};
const search = $("search"),
  results = $("results");
function hideSearch() {
  results.hidden = true;
}
function placeButton(p, y, choose, query) {
  const b = document.createElement("button");
  const alias = query && alternateSiteNames(p)?.slice(0, 2).find((s) => s && searchKey(s).includes(query));
  b.innerHTML = "<bdi>" + esc(placeLabel(p) || t("Unnamed area")) +
    (alias ? " · <bdi>" + esc(alias) + "</bdi>" : "") +
    "</bdi><small>" + t(p.pleiades ? "Ancient site" : p.city ? "City" : "Region") + " · " + date(y) + "</small>";
  b.onclick = choose;
  return b;
}
function goToPlace(p, y) {
  stop();
  exploration.stopInspect();
  hideSearch();
  search.value = "";
  target = { ...p, fromSearch: true, year: y };
  setYear(y);
  map.focus();
}
function searchPlaces() {
  if (timer) stop();
  const q = norm(search.value),
    found = q ? rankPlaces(q, year, searchCandidates(year, cities, rowsBySize)) : discoveryChoices();
  results.replaceChildren();
  results.hidden = false;
  const groups = new Map();
  // The top-ranked item opens the first group, even if it is from a different period.
  for (const { p, y } of found.slice(0, 16)) {
    const label = !q ? t("Suggested visits") : y === year ? t("At {0}", date(year))
      : y < year ? t("Earlier dates") : t("Later dates");
    if (!groups.has(label)) {
      const group = document.createElement("div"), heading = document.createElement("strong");
      group.setAttribute("role", "group");
      group.setAttribute("aria-label", label);
      heading.textContent = label;
      group.append(heading);
      groups.set(label, group);
      results.append(group);
    }
    groups.get(label).append(placeButton(p, y, () => goToPlace(p, y), q));
  }
  if (!results.children.length)
    results.textContent = t("No matching place. Try another spelling.");
}
search.oninput = search.onfocus = searchPlaces;
search.onkeydown = (e) => {
  if (e.isComposing) return;
  if (e.key === "Enter") results.querySelector("button")?.click();
  if (e.key === "ArrowDown") {
    e.preventDefault();
    results.querySelector("button")?.focus();
  }
};
results.onkeydown = (e) => {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  e.preventDefault();
  const choices = [...results.querySelectorAll("button")], i = choices.indexOf(e.target);
  if (e.key === "ArrowDown") choices[i + 1]?.focus();
  else (choices[i - 1] || search).focus();
};
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("#finder")) hideSearch();
});
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#finder")) hideSearch();
  if (!e.target.closest("#options,#layers")) layers(false);
});
document.addEventListener("keydown", (e) => {
  if (document.querySelector("dialog[open]")) return;
  if (e.key === "/" && e.target !== search) {
    e.preventDefault();
    search.focus();
  }
  if (e.key === "Escape") {
    e.preventDefault();
    if (!results.hidden) {
      hideSearch();
      search.value = "";
    } else if (!$("options").hidden) {
      layers(false);
      $("layers").focus();
      return;
    } else if (exploration.inspecting()) exploration.stopInspect();
    else if (locationHistory?.picking()) locationHistory.cancelPick();
    else dismissPlace();
    map.focus();
  }
});
// Map coordinates are relative to the canvas. Use the space between the
// current tools and reader, including when the page itself has scrolled.
function focusArea() {
  const panel = $("detail").getBoundingClientRect(), origin = map.getBoundingClientRect(),
    rail = document.querySelector(".tools").getBoundingClientRect(),
    side = panel.width && panel.width < W * 0.75, rtl = language === "ar",
    left = side && !rtl ? panel.right : 0,
    right = side && rtl ? panel.left : W,
    start = side && rtl ? rail.right : left,
    end = side && !rtl ? rail.left : right;
  let top = origin.top, bottom = document.querySelector(".timeline").getBoundingClientRect().top;
  if (!side && panel.height) bottom = Math.min(bottom, panel.top);
  for (const id of ["finder", "overlayBar", "compareBar"]) {
    const rect = $(id).getBoundingClientRect();
    if (rect.height) top = Math.max(top, rect.bottom);
  }
  let x = (start + end) / 2;
  const divider = $("compareDivider");
  if (!divider.hidden) {
    // Prefer the primary date when there is room beside the split handle.
    const cut = left + (right - left) * Number(divider.getAttribute("aria-valuenow")) / 100;
    if (cut - 46 >= Math.max(start, rtl ? rail.right : 0) + 20) x = Math.min(x, cut - 46);
    else x = Math.max(x, cut + 46);
  }
  return { x, y: (top + bottom) / 2 - origin.top, width: end - start };
}

// Recompute the geographic center without reopening the profile or article.
function positionPlace(p) {
  const pin = locationHistory?.pointFor(p), area = focusArea();
  zoom = clamp(
    (pin ? 12 : p.city ? 20 : clamp(85 / Math.max(1, p.size), 6, 25)) / base,
    0.45,
    48,
  );
  scale = zoom * base;
  cx = (pin || p).x - (area.x - W / 2) / scale;
  cz = (pin || p).z - (area.y - mid) / scale;
  adjust(p.id);
}
function focusPlace(p) {
  openPlace(p);
  positionPlace(p);
}
// Explicit dismissal also cancels the selection saved while a map loads.
function dismissPlace() {
  document.dispatchEvent(new Event("atlas-dismiss"));
  focusedPlaceId = "";
  target = null;
  closePlace();
}
function closePlace() {
  if ($("viewer").open) $("viewer").close();
  clearTimeout(backgroundDelay);
  cancelArticle();
  stamp = "";
  request++;
  selected = null;
  $("detail").hidden = true;
  schedule();
}
const wiki = (t) =>
  "https://en.wikipedia.org/wiki/" + encodeURIComponent(t.replaceAll(" ", "_"));
function openPlace(p) {
  let id = ++request;
  stamp = "";
  if (p.id !== focusedPlaceId) focusedPlaceId = "";
  selected = p;
  document.dispatchEvent(new Event("atlas-place"));
  schedule();
  $("tip").hidden = true;
  $("detail").hidden = false;
  $("detail").scrollTop = 0;
  $("story").scrollTop = 0;
  let r = p.city ? region(p.x, p.z) : p,
    n = p.name || "Unnamed area",
    note = p.pleiades ? null : period(n, year),
    qualification = !p.city && Object.hasOwn(qualifications, n) ? qualifications[n] : null,
    unverified = !p.city && p.name && !note && !p.wiki && !qualification?.topic &&
      [1492, 1500, 1530, 1600].includes(shown) &&
      (p.x < -28 || (p.x >= 110 && p.x <= 155 && p.z > 9)),
    topic = !p.name || p.pleiades ? null :
      qualification && Object.hasOwn(qualification, "topic") ? qualification.topic :
        note?.[3] || p.wiki || (cliopatria.includes(shown) || unverified ? null : n);
  cancelArticle(topic ? language + "|" + topic : null);
  const display = placeLabel(p) || t("Unnamed area");
  let body = note
    ? "<p>" +
      esc(noteText(note)) +
      "</p><p class=meta>" +
      t("Period reference") +
      " · " +
      link(wiki(note[3]), note[3]) +
      "</p>"
    : "";
  if (!p.city) body += sourceNote(p, qualification);
  if (unverified)
    body += '<p class="meta reconstructed">' +
      t("This is a reconstruction. Some names come from later periods. The lines do not establish jurisdiction.") +
      "</p>";
  if (p.pleiades) body += siteContext(p);
  if (p.city || !p.name)
    body +=
      "<p>" +
      esc(
        p.city && r?.name
          ? t(
              "{0} falls within {1} on the {2} map.",
              display,
              regionName(r.name),
              date(shown),
            )
          : t("The map of {0} gives no territory name here.", date(shown)),
      ) +
      "</p>";
  else {
    const dates = [...new Set(catalog[n] || [])],
      near = [];
    for (const c of cities) {
      if (c.x < p.box[0] || c.x > p.box[2] || c.z < p.box[1] || c.z > p.box[3]) continue;
      if (region(c.x, c.z)?.id === p.id) near.push(c);
      if (near.length === 8) break;
    }
    body +=
      "<p>" +
      esc(t("{0} appears on the {1} map.", display, date(shown))) +
      "</p>";
    if (p.parent)
      body +=
        "<p>" + t("Source grouping") + " · " + esc(place(p.parent)) + "</p>";
    if (near.length)
      body +=
        "<p>" +
        esc(
          t(
            "Mapped cities include {0}.",
            near
              .map((c) => place(c.name))
              .join(language === "ar" ? "، " : ", "),
          ),
        ) +
        "</p>";
    if (dates.length > 1)
      body +=
        '<div class="meta">' +
        esc(
          t(
            "This name appears on {0} atlas maps between {1} and {2}. Coverage may be discontinuous.",
            dates.length,
            date(dates[0]),
            date(dates.at(-1)),
          ),
        ) +
        "</div>";
  }
  let adjacent = p.pleiades ? null : rows.history?.[[p.x, p.z]],
    i = years.indexOf(shown);
  if (adjacent?.some(Boolean)) {
    body +=
      "<h3>" +
      t("At this location") +
      '</h3><div class="meta">' +
      t("Nearby map dates at the marked point") +
      "</div>";
    for (let [j, label] of adjacent.entries())
      if (label)
        body +=
          "<p>" +
          date(years[i + (j ? 1 : -1)]) +
          " · " +
          esc(regionName(label)) +
          "</p>";
  }
  if ($("viewer").open) $("viewer").close();
  $("story").innerHTML =
    "<small>" +
    t(p.pleiades ? "Ancient site" : p.city ? "CITY" : "TERRITORY") +
    " · " +
    date(year) +
    "</small><h2>" +
    esc(display) +
    '</h2><div id="exhibits"></div><button id="historyHere"><span></span>' +
    esc(t("History at a point")) + "</button>" +
    body +
    (topic
      ? '<div id="extra"><p class="meta">' +
        t("Loading illustrated background…") +
        '</p></div><a id="readMore" target="_blank" rel="noopener" href="' +
        wiki(topic) +
        '">' +
        t("Read on Wikipedia") +
        "</a>"
      : "");
  exhibits(p, r);
  if (p.pleiades) showSite(p);
  icon($("historyHere").firstElementChild, "history");
  $("historyHere").onclick = () => {
    const point = locationHistory.pointFor(p) || p;
    locationHistory.open(point.x, point.z);
  };
  clearTimeout(backgroundDelay);
  if (topic) {
    localArt(n, year);
    backgroundDelay = setTimeout(() => {
      if (id === request) background(topic, id);
    }, 250);
  }
}
let backgroundDelay, activeArticle;
const articleCache = new Map();
function cancelArticle(keep) {
  if (activeArticle && activeArticle.key !== keep) {
    activeArticle.controller.abort();
    activeArticle = null;
  }
}
function article(topic, lang) {
  const key = lang + "|" + topic;
  if (articleCache.has(key)) {
    const result = articleCache.get(key);
    articleCache.delete(key);
    articleCache.set(key, result);
    return Promise.resolve(result);
  }
  if (activeArticle?.key === key) return activeArticle.job;
  cancelArticle();
  const controller = new AbortController(), task = { key, controller };
  const timeout = setTimeout(() => controller.abort(), 7500);
  activeArticle = task;
  task.job = requestArticle(topic, lang, controller.signal).then((result) => {
    if (!controller.signal.aborted) {
      articleCache.set(key, result);
      if (articleCache.size > 24) articleCache.delete(articleCache.keys().next().value);
    }
    return result;
  }).finally(() => {
    clearTimeout(timeout);
    if (activeArticle === task) activeArticle = null;
  });
  return task.job;
}
async function requestArticle(topic, lang, signal) {
  const options = { credentials: "omit", signal };
  let title = topic;
  if (lang !== "en") {
    const query = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      origin: "*",
      redirects: "1",
      prop: "langlinks",
      lllang: lang,
      titles: topic,
    });
    const res = await fetch(
      "https://en.wikipedia.org/w/api.php?" + query,
      options,
    );
    if (!res.ok) throw Error("Article links unavailable");
    title = (await res.json()).query?.pages?.[0]?.langlinks?.[0]?.title;
    if (!title) throw Error("No linked article");
  }
  const res = await fetch(
    "https://" +
      lang +
      ".wikipedia.org/api/rest_v1/page/summary/" +
      encodeURIComponent(title.replaceAll(" ", "_")),
    options,
  );
  if (!res.ok) throw Error("Article unavailable");
  const data = await res.json();
  if (data.type === "disambiguation" || !data.extract)
    throw Error("No summary");
  return { data, lang };
}
async function background(topic, id) {
  try {
    let result;
    try {
      result = await article(topic, language);
    } catch (error) {
      if (language === "en" || id !== request) throw error;
      result = await article(topic, "en");
    }
    if (id !== request) return;
    let { data: a, lang } = result,
      extra = $("extra"),
      url =
        "https://" +
        lang +
        ".wikipedia.org/wiki/" +
        encodeURIComponent(a.title.replaceAll(" ", "_"));
    $("readMore").href = url;
    let fallback = lang !== language ? " · " + t("English source") : "";
    $("readMore").textContent = t("Read on Wikipedia") + fallback;
    extra.innerHTML =
      "<h3>" +
      t("Background") +
      " · " +
      esc(a.title) +
      '</h3><p lang="' +
      lang +
      '" dir="auto">' +
      esc(a.extract) +
      '</p><p class="meta">' +
      t("General context across periods") +
      fallback +
      " · " +
      link(url, t("Wikipedia contributors")) +
      ", CC BY-SA</p>";
    let src = a.thumbnail?.source,
      original = a.originalimage?.source;
    if (
      src &&
      original &&
      ["upload.wikimedia.org", "thumb.wikimedia.org"].includes(
        new URL(src).hostname,
      )
    ) {
      let file = decodeURIComponent(
          new URL(original).pathname.split("/").at(-1),
        ).replace(/^\d+px-/, ""),
        fig = document.createElement("figure"),
        img = new Image();
      img.alt = t("Illustration from") + " " + a.title;
      img.referrerPolicy = "no-referrer";
      img.onload = () => {
        if (id !== request) return;
        fig.innerHTML =
          '<figcaption><span class="badge uncertain">' +
          t("Date unverified") +
          "</span> " +
          t("General context") +
          ' · <a target="_blank" rel="noopener" href="' +
          wiki("File:" + file) +
          '">' +
          t("Image credit and license") +
          "</a></figcaption>";
        fig.prepend(img);
        extra.prepend(fig);
        fig.style.marginTop = "14px";
      };
      img.src = src;
    }
  } catch {
    if (id === request)
      $("extra").innerHTML =
        '<p class="meta">' +
        t("Online background unavailable. The dated map is still available.") +
        "</p>";
  }
}

// Earliest applicable illustration year. Photographs are present-day views unless identified otherwise.
const views = `Rome|80|Colosseum
Rome|126|Pantheon, Rome
Roman Empire|80|Colosseum
Roman Empire|113|Trajan's Column
Athens|-438|Parthenon
Greece|-400|Acropolis of Athens
Constantinople|537|Hagia Sophia
Constantinople|1478|Topkapı Palace
Istanbul|537|Hagia Sophia
Ottoman Empire|1478|Topkapı Palace
Byzantine Empire|537|Hagia Sophia
Beijing|1420|Forbidden City
Republic of China|1420|Forbidden City
Ming Chinese Empire|1500|Great Wall of China
China|1500|Great Wall of China
Agra|1653|Taj Mahal
British Raj|1653|Taj Mahal
India|1653|Taj Mahal
Mughal Empire|1653|Taj Mahal
London|1876|Palace of Westminster
London|1894|Tower Bridge
United Kingdom|1876|Palace of Westminster
United Kingdom of Great Britain and Ireland|1876|Palace of Westminster
Berlin|1791|Brandenburg Gate
German Empire|1791|Brandenburg Gate
Germany|1791|Brandenburg Gate
Moscow|1561|St. Basil's Cathedral
Russian Empire|1561|Red Square
Russia|1561|Red Square
Inca Empire|1450|Machu Picchu
Cusco|1450|Machu Picchu
Machu Picchu|1450|Machu Picchu
Chichén Itzá|900|Chichen Itza
Egypt|-2500|Pyramids of Giza
Cairo|969|Pyramids of Giza
Memphis|-2500|Pyramids of Giza
Giza|-2500|Pyramids of Giza
Petra|1|Petra
Angkor|1150|Angkor Wat
Khmer Empire|1150|Angkor Wat
Great Zimbabwe|1200|Great Zimbabwe
Jerusalem|692|Dome of the Rock
Pompeii|-100|Pompeii
Xi’an|-200|Terracotta Army
Chang’an|-200|Terracotta Army
France|1682|Palace of Versailles
Paris|1682|Palace of Versailles
Tenochtitlan|1325|Tenochtitlan
Aztec Empire|1428|Tenochtitlan
Djenné|1907|Great Mosque of Djenné
Granada|1350|Alhambra
Spain|1492|Alhambra
Japan|1610|Himeji Castle
Empire of Japan|1868|Himeji Castle
New York|1886|Statue of Liberty
United States|1886|Statue of Liberty
United States of America|1886|Statue of Liberty
Sydney|1973|Sydney Opera House
Australia|1973|Sydney Opera House
Tikal|400|Tikal
Florence|1436|Florence Cathedral
Babylon|-600|Babylon
Persepolis|-500|Persepolis
Lalibela|1200|Lalibela
Vienna|1869|Vienna State Opera
Austro-Hungarian Empire|1869|Vienna State Opera
Delhi|1220|Qutub Minar
Thebes|-1300|Luxor Temple
Luxor|641|Luxor Temple
Córdoba|800|Great Mosque of Córdoba`
  .split("\n")
  .map((s) => s.split("|"));
function localArt(name, y) {
  let match = views.findLast(
    ([n, start, key]) => n === name && y >= +start && art[key],
  );
  if (!match) return;
  let title = match[2],
    [src, file, author, license, url] = art[title],
    fig = document.createElement("figure");
  fig.innerHTML =
    '<span class="badge approx">' +
    t("Later view") +
    '</span><img loading="lazy" src="' +
    src +
    '" alt="' +
    esc(title) +
    '"><figcaption>' +
    esc(title) +
    " · " +
    t("Later view or illustration.") +
    ' <a href="https://commons.wikimedia.org/wiki/File:' +
    encodeURIComponent(file) +
    '" target="_blank" rel="noopener">' +
    esc(author) +
    "</a> · " +
    (url
      ? '<a href="' +
        esc(url) +
        '" target="_blank" rel="noopener">' +
        esc(license) +
        "</a>"
      : esc(license)) +
    "</figcaption>";
  handleMissingImage(fig.querySelector("img"));
  $("extra").before(fig);
}
