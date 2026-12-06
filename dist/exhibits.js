// The selected date, map observation and image date are independent evidence.
let activeView = "border";
function link(url, label) {
  return (
    '<a target="_blank" rel="noopener noreferrer" href="' +
    esc(url) +
    '">' +
    esc(label) +
    "</a>"
  );
}
function badge(type, label) {
  return '<span class="badge ' + type + '">' + esc(t(label)) + "</span>";
}
function credit(g) {
  return (
    link(g.source, g.credit + " · Wikimedia Commons") +
    " · " +
    (g.terms ? link(g.terms, g.license) : esc(t(g.license))) +
    " · " +
    t("Resized")
  );
}
function enlarge(title, node, caption) {
  stop();
  const box = $("large"),
    h = document.createElement("h2"),
    foot = document.createElement("p");
  h.textContent = title;
  foot.innerHTML = caption;
  box.replaceChildren(h, node, foot);
  $("viewer").showModal();
}
function exhibitButton(node, label, onClick) {
  const b = document.createElement("button");
  b.className = "enlarge";
  b.setAttribute("aria-label", t("Enlarge") + " " + label);
  b.title = t("Enlarge") + " " + label;
  b.append(node);
  const mark = document.createElement("span");
  icon(mark, "full");
  b.append(mark);
  b.onclick = onClick;
  return b;
}
function borderFigure(p, r, info) {
  const fig = document.createElement("figure"),
    canvas = document.createElement("canvas");
  canvas.id = "inset";
  canvas.width = 960;
  canvas.height = 500;
  const c = canvas.getContext("2d"),
    b = r?.box;
  let x = p.x,
    z = p.z,
    s = 31;
  if (b && !p.city) {
    x = (b[0] + b[2]) / 2;
    z = (b[1] + b[3]) / 2;
    s = clamp(
      Math.min(
        870 / Math.max(0.01, b[2] - b[0]),
        420 / Math.max(0.01, b[3] - b[1]),
      ),
      2,
      900,
    );
  }
  c.translate(480, 250);
  c.scale(s, s);
  c.translate(-x, -z);
  paint(c, s);
  if (r) {
    c.fillStyle = "#ffe59c66";
    c.fill(r.path, "evenodd");
    c.strokeStyle = "#162535";
    c.lineWidth = 6 / s;
    c.stroke(r.path);
    c.strokeStyle = "#ffe186";
    c.lineWidth = 3.5 / s;
    c.stroke(r.path);
  }
  if (p.city) {
    c.beginPath();
    c.arc(p.x, p.z, 10 / s, 0, 7);
    c.fillStyle = "#ffdf85";
    c.fill();
    c.strokeStyle = "#132735";
    c.lineWidth = 4 / s;
    c.stroke();
  }
  const name = place(p.name) || t("Unnamed area"),
    caption =
      (r?.name
        ? t("Gold outline") + " · " + esc(place(r.name))
        : t("No named boundary at this point")) +
      " · " +
      info.when +
      "<br>" +
      link(info.link, info.source) +
      (r?.original
        ? "<br>" +
          t("Source entry") +
          " · " +
          esc(r.original) +
          " (GW " +
          r.code +
          ")"
        : "");
  canvas.setAttribute("aria-label", name + " · " + info.when);
  fig.append(
    exhibitButton(canvas, name, () => {
      let large = document.createElement("canvas");
      large.width = canvas.width;
      large.height = canvas.height;
      large.getContext("2d").drawImage(canvas, 0, 0);
      enlarge(name, large, caption);
    }),
  );
  let cap = document.createElement("figcaption");
  cap.innerHTML = caption;
  fig.append(cap);
  return fig;
}
function archiveFigure(g, p, r) {
  g = picture(g);
  const fig = document.createElement("figure"),
    img = new Image(),
    cap = document.createElement("figcaption"),
    heading = document.createElement("h3");
  heading.textContent = g.title;
  const scope = g.reconstruction
    ? t("Modern reconstruction")
    : g.places.includes("*")
      ? t("World map")
      : g.places.includes("@Europe")
        ? t("Regional map")
        : p.city && !g.places.includes(p.name)
          ? t("Territory context") + " · " + place(r?.name || "")
          : "";
  const citation = esc(g.dating) + "<br>" + credit(g);
  cap.innerHTML = citation;
  img.alt = g.title;
  img.loading = "lazy";
  img.decoding = "async";
  img.src = g.img;
  fig.innerHTML =
    badge(...matchLabel(g, year)) +
    ' <span class="meta">' +
    esc(g.from === g.to ? date(g.from) : date(g.from) + " – " + date(g.to)) +
    "</span>" +
    (scope ? ' <span class="meta">' + esc(scope) + "</span>" : "");
  fig.append(
    heading,
    exhibitButton(img, g.title, () =>
      enlarge(g.title, img.cloneNode(), citation),
    ),
    cap,
  );
  return fig;
}
function exhibits(p, r) {
  const host = $("exhibits"),
    info = boundaryInfo(year, shown, r?.precision);
  host.innerHTML =
    '<div class="quality">' +
    badge(
      year === shown ? "exact" : "approx",
      t("Map") + " · " + t(info.dateLabel),
    ) +
    " <span>" +
    info.when +
    '</span></div><div class="precision">' +
    esc(t(r ? info.precision : "No boundary record here")) +
    '</div><div class="switches" role="group" aria-label="' +
    t("Historical views") +
    '"></div><div id="exhibitBody"></div>';
  const tabs = host.querySelector(".switches"),
    body = $("exhibitBody");
  const items = {
    map: picks("map", p.name, r?.name, year, p.x, p.z),
    art: picks("art", p.name, r?.name, year, p.x, p.z),
  };
  function render(kind) {
    activeView = kind;
    for (let b of tabs.children)
      b.setAttribute("aria-pressed", String(b.dataset.kind === kind));
    body.replaceChildren();
    if (kind === "border") {
      body.append(borderFigure(p, r, info));
      let hint = document.createElement("p");
      hint.className = "meta";
      hint.textContent = t(
        "{0} map images · {1} period images",
        items.map.length,
        items.art.length,
      );
      body.append(hint);
      return;
    }
    let list = items[kind],
      exact = list.some((g) => matchLabel(g, year)[0] === "exact");
    let note = document.createElement("p");
    note.className = "archiveNote";
    note.textContent = t(
      !list.length
        ? kind === "map"
          ? "No verified archive map for this place and period."
          : "No verified period image for this place and period."
        : exact
          ? "Dates refer to the original work or object. Check the caption for later copies."
          : "No verified image from this exact year. Related material is dated below.",
    );
    body.append(note);
    for (let g of list.slice(0, 3)) body.append(archiveFigure(g, p, r));
    if (list.length > 3) {
      let more = document.createElement("button");
      more.textContent = t("Show {0} more", list.length - 3);
      more.onclick = () =>
        more.replaceWith(...list.slice(3).map((g) => archiveFigure(g, p, r)));
      body.append(more);
    }
    const source = document.createElement("p");
    source.className = "meta";
    source.innerHTML =
      t("Boundary source") + " · " + link(info.link, info.source);
    body.append(source);
    const more = document.createElement("p"),
      q = [
        p.name,
        year < 0 ? Math.abs(year) + " BC" : year,
        kind === "map" ? "historical map" : "art photograph artifact",
      ].join(" ");
    more.innerHTML =
      link(
        "https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=" +
          encodeURIComponent(q),
        t("Search Wikimedia Commons"),
      ) +
      '<br><span class="meta">' +
      t("External results have not been checked.") +
      "</span>";
    body.append(more);
  }
  for (let [key, label] of [
    ["border", "Borders"],
    ["map", "Old maps"],
    ["art", "Period images"],
  ]) {
    let b = document.createElement("button");
    b.dataset.kind = key;
    b.textContent = t(label);
    b.onclick = () => render(key);
    tabs.append(b);
  }
  render(activeView);
}
