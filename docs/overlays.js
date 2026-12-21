"use strict";

// Gallery images preserve the entire sheet. The separate registered images
// use longitude and latitude directly, with north at the top like the atlas.
historicMaps = (() => {
  const records = new Map(scanLayers.map((g) => [g.id, g]));
  const areas = {
    wm14675489: "Arabian Peninsula", wm14687297: "Africa", wm14688986: "South America",
    wm14687545: "Eastern United States", wm14687588: "Korea and Japan",
    wm14634358: "Australia, New Zealand and New Guinea", wm14692606: "France",
    wm14680332: "World · 58° S to 77° N",
  };
  const bar = $("overlayBar"), slider = $("overlayOpacity"), toggle = $("overlayToggle");
  const body = exploration.addSection("overlaySection", "Historical map overlay", "layers");
  body.innerHTML = '<label for="overlaySelect"></label><select id="overlaySelect"></select>' +
    '<p id="overlayCaption"></p><div class="scanChoices"><button id="overlayShow" class="action"></button>' +
    '<button id="overlayDate"></button></div><div id="overlayInfo"></div>';
  const chooser = $("overlaySelect");
  const title = (g) => g.year + " · " + t(areas[g.id]);
  const ready = () => !!image;
  let layer, image, job, failed = false, opacity = 65, previous = 65;

  function describe() {
    const g = records.get(chooser.value);
    const km = (n) => n.toLocaleString(language, { maximumFractionDigits: 1 });
    $("overlayCaption").textContent = t("The scan dates from {0}. Changing the timeline moves only the atlas.",
      date(g.year));
    $("overlayDate").textContent = t("Go to {0}", date(g.year));
    $("overlayInfo").innerHTML = '<h3>' + esc(t(areas[g.id])) + '</h3><p class="meta">' +
      '<bdi lang="en">' + esc(g.title) + "</bdi> · " + link(g.source, g.credit + " · " + g.provider) +
      " · " + link(g.terms, t(g.license)) + " · " + link("credits/archive.txt", t("Archive rights")) +
      "</p><p>" + esc(t("The scan follows the printed grid. Coastlines and settlements may differ from their modern positions. The atlas traces no borders from the scan.")) +
      '</p><div class="scanErrors"><p>' +
      esc(t("Printed grid · {0} checks", g.checkCount)) + "<strong>" +
      esc(t("{0} km RMS", km(g.checkRMSEkm))) + "</strong></p><p>" +
      esc(t("Landmarks · {0} checks", g.landmarkCount)) + "<strong>" +
      esc(t("{0} km RMS", km(g.landmarkRMSEkm))) + "</strong></p></div>" +
      '<p class="meta">' + esc(t("Root mean square errors apply only to the samples. Grid checks use separate intersections. Landmark checks use modern coordinates.")) +
      " " + esc(t("Transparent areas include cropped margins and masked insets.")) + "</p>" +
      (g.notes ? '<p class="meta">' + esc(t(g.notes)) + '</p>' : "");
  }
  function controls() {
    bar.hidden = !layer;
    if (!layer) return;
    bar.setAttribute("aria-busy", !!job);
    const edit = $("overlayEdit");
    const label = t("Scan · {0}", layer.year);
    edit.innerHTML = '<bdi>' + esc(label) + '</bdi><span>' +
      esc(exploration.ready() ? t("Borders · {0}", boundaryInfo(year, shown, 0).when) : t("Map unavailable")) +
      "</span>";
    edit.title = t("Historical map overlay") + " · " + title(layer);
    slider.value = opacity;
    toggle.textContent = Math.round(opacity) + "%";
    toggle.setAttribute("aria-label", t("Show historical map") + " · " + toggle.textContent);
    toggle.setAttribute("aria-pressed", opacity > 0);
    $("overlayBlend").hidden = !image;
    $("overlayRetry").hidden = !failed;
    $("overlayStatus").hidden = !!image;
    $("overlayStatus").textContent = failed ? t("Scan unavailable") : job ? t("Loading scan…") : "";
    bar.classList.toggle("waiting", !image);
  }
  function translate() {
    const id = chooser.value;
    body.querySelector("label").textContent = t("Choose a dated scan");
    chooser.replaceChildren(...scanLayers.map((g) => new Option(title(g), g.id)));
    if (records.has(id)) chooser.value = id;
    $("overlayShow").textContent = t("Show historical map");
    describe();
    controls();
  }

  // Retire both pending script and decode callbacks before switching scans.
  // A late script for the very same ID must also pass the element check.
  function retire() {
    if (!job) return;
    clearTimeout(job.timer);
    job.script.onload = job.script.onerror = null;
    job.script.remove();
    job = null;
  }
  function receive(id, data) {
    if (job && job.script === document.currentScript && layer.id === id &&
        typeof data === "string" && data.startsWith("data:image/webp;base64,")) job.src = data;
  }
  function close() {
    if (!layer) return;
    paintedView = null;
    cancelFade();
    retire();
    layer = image = null;
    controls();
    schedule();
  }
  function load(g, amount) {
    paintedView = null;
    cancelFade();
    retire();
    if (g !== layer) image = null;
    layer = g;
    chooser.value = g.id;
    opacity = amount;
    previous = opacity || 65;
    failed = false;
    if (!image) {
      const script = document.createElement("script");
      const item = job = { script };
      function finish(result) {
        if (item !== job) return;
        retire();
        image = result;
        failed = !result;
        controls();
        schedule();
      }
      script.src = g.img + "?v=9";
      script.onload = async () => {
        if (!item.src) return finish(null);
        const raster = new Image();
        raster.src = item.src;
        try {
          await raster.decode();
          finish(raster.naturalWidth === g.width && raster.naturalHeight === g.height ? raster : null);
        } catch { finish(null); }
      };
      script.onerror = () => finish(null);
      item.timer = setTimeout(() => finish(null), 20000);
      document.head.append(script);
    }
    controls();
    schedule();
  }
  function draw(c, projectPoint, density) {
    if (!image || !opacity || !exploration.ready()) return;
    const [west, south, east, north] = layer.bounds;
    const [x, y] = projectPoint(west, -north);
    c.save();
    c.globalAlpha = opacity / 100;
    c.drawImage(image, x, y, (east - west) * density, (north - south) * density);
    c.restore();
  }
  function fit() {
    if (!layer) return;
    const top = map.getBoundingClientRect().top;
    const rail = document.querySelector(".tools").getBoundingClientRect();
    let a = bar.getBoundingClientRect().bottom - top + 10;
    const b = document.querySelector(".timeline").getBoundingClientRect().top - top - 10;
    const [w, s, e, n] = layer.bounds;
    // Wide sheets can use the entire width below the tools. Tall ones
    // fit beside the tools, including when the rail moves for Arabic.
    const below = Math.max(a, rail.bottom - top + 6);
    const wide = (W - 20) * (n - s) <= (b - below) * (e - w);
    if (wide) a = below;
    const l = !wide && language === "ar" ? rail.right + 6 : 10;
    const r = !wide && language !== "ar" ? rail.left - 6 : W - 10;
    zoom = clamp(Math.min((r - l) / (e - w), (b - a) / (n - s)) / base, 0.01, 48);
    scale = base * zoom;
    cx = (w + e) / 2 - ((l + r) / 2 - W / 2) / scale;
    cz = -(n + s) / 2 - ((a + b) / 2 - mid) / scale;
    adjust();
    map.focus();
    if (H > innerHeight) map.scrollIntoView({ block: "start" });
  }
  function show(g, dated = false) {
    stop();
    exploration.close();
    exploration.stopInspect();
    locationHistory.cancelPick();
    comparison.end();
    dismissPlace();
    load(g, opacity || previous);
    if (dated) setYear(g.year);
    fit();
  }
  function blend(value) {
    paintedView = null;
    cancelFade();
    opacity = value;
    if (opacity) previous = opacity;
    controls();
    schedule();
  }
  function offer(g, box) {
    if (!records.has(g.id)) return;
    const button = document.createElement("button");
    button.className = "action";
    button.id = "archiveAlign";
    button.textContent = t("Show historical map");
    button.onclick = () => {
      $("viewer").close();
      $("archiveBrowser").close();
      show(records.get(g.id));
    };
    box.append(button);
  }
  chooser.onchange = describe;
  $("overlayShow").onclick = () => show(records.get(chooser.value));
  $("overlayDate").onclick = () => show(records.get(chooser.value), true);
  $("overlayEdit").onclick = () => exploration.open("overlaySection");
  $("overlayClose").onclick = () => { close(); map.focus(); };
  $("overlayRetry").onclick = () => load(layer, opacity);
  $("overlayFit").onclick = () => { stop(); dismissPlace(); fit(); };
  slider.oninput = () => blend(+slider.value);
  toggle.onclick = () => blend(opacity ? 0 : previous);
  document.addEventListener("atlas-language", translate);
  for (const name of ["atlas-map", "atlas-map-loading", "atlas-map-failed"])
    document.addEventListener(name, controls);
  translate();
  exploration.register({
    open() { if (layer) chooser.value = layer.id; describe(); },
    capture(view) {
      if (layer) view.overlay = { id: layer.id, opacity };
      else delete view.overlay;
    },
    restore(view) {
      const g = records.get(view.overlay?.id);
      if (g && !view.compare) load(g, view.overlay.opacity);
      else close();
    },
    exportReady: () => !layer || !!image,
    credits() {
      if (!image || !opacity) return [];
      return [t("Historical map overlay") + " · " + title(layer) + " · " + Math.round(opacity) + "%",
        layer.credit, layer.provider + " · " + t(layer.license) + " · " + t("Aligned and cropped"),
        "commons.wikimedia.org/?curid=" + layer.id.slice(2)];
    },
  });
  return { receive, draw, offer, close, ready };
})();
