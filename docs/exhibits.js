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
    link(g.source, g.credit + " · " + (g.provider || "Wikimedia Commons")) +
    " · " +
    (g.terms ? link(g.terms, t(g.license)) : esc(t(g.license))) +
    " · " +
    t("Resized") +
    (g.creditline ? '<br><bdi lang="en">' + esc(g.creditline) + "</bdi>" : "")
  );
}
function archiveDate(g) {
  return g.from === g.to ? date(g.from) : date(g.from) + " – " + date(g.to);
}
function archiveScope(g, p, r) {
  if (g.reconstruction) return t("Modern reconstruction");
  if (g.scope === "culture") return t("Cultural context · findspot unknown here");
  if (g.scope === "world" || g.places.includes("*")) return t("World map");
  if (g.places.includes("@Europe")) return t("Regional map");
  if (p?.city && !g.places.includes(p.name)) return t("Territory context") + " · " + regionName(r?.name || "");
  if (g.scope === "city") return t("City view");
  if (g.scope === "region") return t("Regional context");
  return "";
}
function archiveCaption(g, p, r, full = false) {
  const scope = archiveScope(g, p, r);
  const lines = [
    full && [badge(...matchLabel(g, year)), esc(archiveDate(g)), esc(scope)].filter(Boolean).join(" · "),
    g.provider && g.area && '<bdi lang="en">' + esc(g.area) + "</bdi>",
    '<bdi' + (g.provider ? ' lang="en"' : "") + '>' + esc(g.dating) + "</bdi>",
    g.windowOnly && t("The original atlas matched this subject in a nearby period only."),
    full && g.originalTitle && g.originalTitle !== g.title && "<bdi>" + esc(g.originalTitle) + "</bdi>",
    full && g.technique && '<bdi lang="en">' + esc(g.technique) + "</bdi>",
    full && g.width && esc(t("Local preview · {0} × {1} pixels", g.width, g.height)),
    credit(g),
  ];
  return lines.filter(Boolean).join("<br>");
}
function viewArchive(g, p, r) {
  const full = new Image();
  full.alt = g.title;
  handleMissingImage(full);
  full.src = g.img;
  enlarge(g.title, full, archiveCaption(g, p, r, true));
  historicMaps?.offer(g, $("large"));
  if (g.provider) $("large").querySelector("h2").lang = "en";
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
  const name = placeLabel(p) || t("Unnamed area"),
    caption =
      (r?.name
        ? t("Gold outline") + " · " + esc(regionName(r.name))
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
function handleMissingImage(img) {
  img.onerror = () => {
    const message = document.createElement("div"), retry = document.createElement("button"),
      target = img.closest(".enlarge") || img;
    message.className = "meta";
    message.textContent = t("Image unavailable") + " · " + img.alt;
    retry.textContent = t("Retry");
    retry.onclick = () => {
      message.replaceWith(target);
      img.src = img.src;
      if (target.tagName === "BUTTON") target.focus();
    };
    message.append(" ", retry);
    target.replaceWith(message);
  };
}
function archiveFigure(g, p, r) {
  g = picture(g);
  const fig = document.createElement("figure"),
    img = new Image(),
    cap = document.createElement("figcaption"),
    heading = document.createElement("h3");
  heading.textContent = g.title;
  if (g.provider) heading.lang = "en";
  heading.dir = "auto";
  const scope = archiveScope(g, p, r);
  cap.innerHTML = archiveCaption(g, p, r);
  img.alt = g.title;
  handleMissingImage(img);
  img.loading = "lazy";
  img.decoding = "async";
  img.src = g.img;
  fig.innerHTML =
    badge(...matchLabel(g, year)) +
    ' <span class="meta">' +
    esc(archiveDate(g)) +
    "</span>" +
    (scope ? ' <span class="meta">' + esc(scope) + "</span>" : "");
  fig.append(
    heading,
    exhibitButton(img, g.title, () => viewArchive(g, p, r)),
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
  const items = (kind) => picks(kind, p.name, r?.name, year, p.x, p.z);
  function render(kind, originalOnly = false) {
    activeView = kind;
    document.dispatchEvent(new Event("atlas-tab"));
    for (let b of tabs.children)
      b.setAttribute("aria-pressed", String(b.dataset.kind === kind));
    body.replaceChildren();
    body.setAttribute("aria-busy", "false");
    if (kind === "border") {
      body.append(borderFigure(p, r, info));
      let hint = document.createElement("p");
      hint.className = "meta";
      hint.textContent = livingData.state("archive") === "ready"
        ? t("{0} map images · {1} period images", items("map").length, items("art").length)
        : t("Choose a tab to look for dated illustrations.");
      body.append(hint);
      return;
    }
    if (!originalOnly && livingData.state("archive") !== "ready") {
      const progress = document.createElement("p");
      progress.className = "meta";
      progress.setAttribute("role", "status");
      progress.textContent = t("Loading the catalog…");
      body.setAttribute("aria-busy", "true");
      body.append(progress);
      livingData.load("archive").then(() => {
        if (progress.isConnected && selected === p) render(kind);
      }, () => {
        if (progress.isConnected && selected === p) render(kind, true);
      });
      return;
    }
    if (originalOnly) {
      const progress = document.createElement("p"), retry = document.createElement("button");
      progress.className = "meta";
      progress.textContent = t("Only the original collection is available.");
      retry.textContent = t("Retry");
      retry.onclick = () => render(kind);
      progress.append(" ", retry);
      body.append(progress);
    }
    let list = items(kind),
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
      let seen = 3;
      const update = () => more.textContent = t("Show {0} more", Math.min(6, list.length - seen));
      update();
      more.onclick = () => {
        const next = list.slice(seen, seen + 6).map((g) => archiveFigure(g, p, r));
        more.before(...next);
        seen += next.length;
        if (seen === list.length) more.remove();
        else update();
        next[0].querySelector("button").focus();
      };
      body.append(more);
    }
    const open = document.createElement("button");
    open.className = "archiveOpen";
    open.textContent = t("Browse the full archive");
    open.onclick = () => livingArchive.open(kind);
    body.append(open);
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
