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
    let t = $("tip");
    t.hidden = !p;
    if (p) {
      t.textContent = p.name || "No named territory";
      t.style.left =
        Math.max(0, Math.min(W - t.offsetWidth - 10, x + 14)) + "px";
      t.style.top = Math.max(0, y - 44) + "px";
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
    status("Fullscreen is unavailable in this browser.");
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
        p.name + " " + (aliases[p.name] || "") + " " + (p.wiki || ""),
      ).includes(q)
    )
      return;
    seen.add(k);
    found.push({
      p,
      y,
      rank:
        (norm(p.name) === q ? 0 : norm(p.name).startsWith(q) ? 1 : 2) +
        (y === year ? 0 : 0.5),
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
      esc(p.name) +
      "<small>" +
      (p.city ? "City" : "Region") +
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
    results.textContent = "No matching place. Try another spelling.";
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
  cx = p.x - (W > 760 ? 155 : 0) / scale;
  cz = p.z + (W <= 760 ? 100 : 0) / scale;
  adjust();
  openPlace(p);
}
function closePlace() {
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
  let body = note ? "<p>" + esc(note[4]) + "</p>" : "";
  if (p.city)
    body +=
      "<p>" +
      esc(n) +
      " " +
      (r?.name
        ? "falls within " + esc(r.name)
        : "has no named surrounding territory") +
      " on the " +
      date(shown) +
      " map.</p>";
  else if (!p.name)
    body +=
      "<p>The source gives no territory name here for " +
      date(shown) +
      ". Other years may have more detail.</p>";
  else {
    let dates = [...new Set(catalog[n] || [])],
      near = cities.filter((c) => region(c.x, c.z)?.name === n);
    body +=
      "<p>" +
      esc(n) +
      " appears on the " +
      date(shown) +
      " map" +
      (p.parent ? " under the source grouping “" + esc(p.parent) + "”" : "") +
      ".</p>";
    if (near.length)
      body +=
        "<p>Mapped cities include " +
        near
          .slice(0, 8)
          .map((c) => esc(c.name))
          .join(", ") +
        ".</p>";
    if (dates.length > 1)
      body +=
        '<div class="meta">This name appears on ' +
        dates.length +
        " atlas maps between " +
        date(dates[0]) +
        " and " +
        date(dates.at(-1)) +
        ". Coverage may be discontinuous.</div>";
  }
  let adjacent = rows.history?.[[p.x, p.z]],
    i = years.indexOf(shown);
  if (adjacent?.some(Boolean)) {
    body +=
      '<h3>At this location</h3><div class="meta">Nearby map dates at the marked point</div>';
    for (let [j, label] of adjacent.entries())
      if (label)
        body +=
          "<p>" + date(years[i + (j ? 1 : -1)]) + " · " + esc(label) + "</p>";
  }
  $("story").innerHTML =
    "<small>" +
    (p.city ? "CITY" : "TERRITORY") +
    " · " +
    date(year) +
    "</small><h2>" +
    esc(n) +
    '</h2><figure><canvas id="inset" width="640" height="304"></canvas><figcaption>Map detail · ' +
    date(shown) +
    "</figcaption></figure>" +
    body +
    (p.name
      ? '<div id="extra"><p class="meta">Loading illustrated background…</p></div><a target="_blank" rel="noopener" href="' +
        wiki(topic) +
        '">Read on Wikipedia</a>'
      : "");
  let c = $("inset").getContext("2d"),
    s = p.city ? 23 : clamp(85 / Math.max(p.size, 1), 2, 80);
  c.translate(320, 152);
  c.scale(s, s);
  c.translate(-p.x, -p.z);
  paint(c, s, p);
  c.beginPath();
  c.arc(p.x, p.z, 7 / s, 0, 7);
  c.fillStyle = "#ffdf85";
  c.fill();
  c.strokeStyle = "#132735";
  c.lineWidth = 3 / s;
  c.stroke();
  if (p.name) {
    localArt(n, year);
    background(topic, id);
  }
}
async function background(topic, id) {
  try {
    let res = await fetch(
      "https://en.wikipedia.org/api/rest_v1/page/summary/" +
        encodeURIComponent(topic.replaceAll(" ", "_")),
      { signal: AbortSignal.timeout(7500), credentials: "omit" },
    );
    if (!res.ok) throw Error();
    let a = await res.json();
    if (id !== request) return;
    if (a.type === "disambiguation" || !a.extract) throw Error();
    let extra = $("extra");
    extra.innerHTML =
      "<h3>Background · " +
      esc(a.title) +
      "</h3><p>" +
      esc(a.extract) +
      '</p><p class="meta">General context across periods · <a href="' +
      wiki(a.title) +
      '" target="_blank" rel="noopener">Wikipedia contributors</a>, CC BY-SA</p>';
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
      img.alt = "Illustration from " + a.title;
      img.referrerPolicy = "no-referrer";
      img.onload = () => {
        if (id !== request) return;
        fig.innerHTML =
          '<figcaption>Context image, possibly from another date · <a target="_blank" rel="noopener" href="' +
          wiki("File:" + file) +
          '">Image credit and license</a></figcaption>';
        fig.prepend(img);
        extra.prepend(fig);
        fig.style.marginTop = "14px";
      };
      img.src = src;
    }
  } catch {
    if (id === request)
      $("extra").innerHTML =
        '<p class="meta">Online background unavailable. The dated map is still available.</p>';
  }
}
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
    '<img src="' +
    src +
    '" alt="' +
    esc(title) +
    '"><figcaption>' +
    esc(title) +
    ' · Later view or illustration. <a href="https://commons.wikimedia.org/wiki/File:' +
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
  let inset = $("story").querySelector("figure");
  inset.before(fig);
  $("story").append(inset);
}
