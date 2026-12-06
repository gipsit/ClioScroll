const pointers = new Map();
let moved = false;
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
  map.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, point(e));
  moved = pointers.size > 1;
  $("tip").hidden = true;
};
map.onpointermove = (e) => {
  let [x, y] = point(e);
  if (!pointers.has(e.pointerId)) {
    if (e.pointerType !== "mouse") return;
    let p = hit(x, y);
    map.style.cursor = p ? "pointer" : "grab";
    let tip = $("tip");
    tip.hidden = !p;
    if (p) {
      tip.textContent = place(p.name) || t("No named territory");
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
  if (!moved && pointers.has(e.pointerId)) {
    let p = hit(...point(e));
    stop();
    p ? openPlace(p) : closePlace();
  }
  pointers.delete(e.pointerId);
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
$("options").onchange = schedule;
$("about").onclick = () => {
  stop();
  $("guide").showModal();
};
document
  .querySelectorAll("dialog .close")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
document.querySelector("#detail .close").onclick = closePlace;
const search = $("search"),
  results = $("results");
function hideSearch() {
  results.hidden = true;
}
function searchPlaces() {
  let q = norm(search.value),
    found = [],
    seen = new Set();
  function add(p, y) {
    let k = p.name + " " + !!p.city;
    if (
      seen.has(k) ||
      !p.name ||
      !norm(
        p.name +
          " " +
          (placeNames[p.name] || []).join(" ") +
          " " +
          (placeNames[aliases[p.name]] || []).join(" ") +
          " " +
          (aliases[p.name] || "") +
          " " +
          (p.wiki || ""),
      ).includes(q)
    )
      return;
    seen.add(k);
    found.push({
      p,
      y,
      rank:
        ([p.name, ...(placeNames[p.name] || [])].some((n) => norm(n) === q)
          ? 0
          : norm(place(p.name)).startsWith(q)
            ? 1
            : 2) + (y === year ? 0 : 0.5),
    });
  }
  for (let p of cities.concat(rowsBySize)) add(p, year);
  for (let [name, ys] of Object.entries(catalog))
    add(
      { name },
      ys.reduce((a, b) => (Math.abs(a - year) <= Math.abs(b - year) ? a : b)),
    );
  for (let p of settlements) add(p, clamp(year, p.start, p.end));
  if (q) for (let p of places(2022)) add(p, 2022);
  results.replaceChildren();
  results.hidden = false;
  for (let { p, y } of found.sort((a, b) => a.rank - b.rank).slice(0, 16)) {
    let b = document.createElement("button");
    b.innerHTML =
      esc(place(p.name)) +
      "<small>" +
      t(p.city ? "City" : "Region") +
      " · " +
      date(y) +
      "</small>";
    b.onclick = () => {
      stop();
      hideSearch();
      search.value = "";
      target = { ...p, fromSearch: true };
      setYear(y);
      map.focus();
    };
    results.append(b);
  }
  if (!results.children.length)
    results.textContent = t("No matching place. Try another spelling.");
}
search.oninput = search.onfocus = searchPlaces;
search.onkeydown = (e) => {
  if (e.key === "Enter") results.querySelector("button")?.click();
  if (e.key === "ArrowDown") {
    e.preventDefault();
    results.querySelector("button")?.focus();
  }
};
results.onkeydown = (e) => {
  if (e.key === "ArrowDown") e.target.nextElementSibling?.focus();
  if (e.key === "ArrowUp") (e.target.previousElementSibling || search).focus();
};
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
    hideSearch();
    layers(false);
    closePlace();
    map.focus();
  }
});
function focusPlace(p) {
  zoom = clamp(
    (p.city ? 20 : clamp(85 / Math.max(1, p.size), 6, 25)) / base,
    0.45,
    48,
  );
  scale = zoom * base;
  cx = p.x - (W > 760 ? (language === "ar" ? -155 : 155) : 0) / scale;
  cz = p.z + (W <= 760 ? 100 : 0) / scale;
  adjust();
  openPlace(p);
}
function closePlace() {
  if ($("viewer").open) $("viewer").close();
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
  selected = p;
  schedule();
  $("tip").hidden = true;
  $("detail").hidden = false;
  $("detail").scrollTop = 0;
  let r = p.city ? region(p.x, p.z) : p,
    n = p.name || "Unnamed area",
    note = period(n, year),
    topic = note?.[3] || p.wiki || n;
  const display = place(p.name) || t("Unnamed area");
  let body = note
    ? "<p>" +
      esc(noteText(note)) +
      "</p><p class=meta>" +
      t("Period reference") +
      " · " +
      link(wiki(topic), topic) +
      "</p>"
    : "";
  if (p.city || !p.name)
    body +=
      "<p>" +
      esc(
        p.city && r?.name
          ? t(
              "{0} falls within {1} on the {2} map.",
              display,
              place(r.name),
              date(shown),
            )
          : t("The map of {0} gives no territory name here.", date(shown)),
      ) +
      "</p>";
  else {
    const dates = [...new Set(catalog[n] || [])],
      near = cities.filter((c) => region(c.x, c.z)?.name === n);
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
              .slice(0, 8)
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
  let adjacent = rows.history?.[[p.x, p.z]],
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
          esc(place(label)) +
          "</p>";
  }
  if ($("viewer").open) $("viewer").close();
  $("story").innerHTML =
    "<small>" +
    t(p.city ? "CITY" : "TERRITORY") +
    " · " +
    date(year) +
    "</small><h2>" +
    esc(display) +
    '</h2><div id="exhibits"></div>' +
    body +
    (p.name
      ? '<div id="extra"><p class="meta">' +
        t("Loading illustrated background…") +
        '</p></div><a id="readMore" target="_blank" rel="noopener" href="' +
        wiki(topic) +
        '">' +
        t("Read on Wikipedia") +
        "</a>"
      : "");
  exhibits(p, r);
  clearTimeout(backgroundDelay);
  if (p.name) {
    localArt(n, year);
    backgroundDelay = setTimeout(() => {
      if (id === request) background(topic, id);
    }, 250);
  }
}
let backgroundDelay;
async function article(topic, lang) {
  const options = { credentials: "omit", signal: AbortSignal.timeout(7500) };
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
initLanguage();
terrain.onload = schedule;
terrain.src = "terrain.webp";
window.addEventListener("resize", resize);
resize();
setYear(year);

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
  $("extra").before(fig);
}
