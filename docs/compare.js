"use strict";

// Paired observations share the primary projection, hit testing and map loader.
// Map B has its own request guard and never replaces A in the live map store.
comparison = (() => {
  const bar = $("compareBar"), divider = $("compareDivider"), amount = $("compareOpacity"),
    profile = $("detail"), tools = document.querySelector(".tools"),
    timeline = document.querySelector(".timeline"),
    modeNames = { split: "Split", overlay: "Overlay", difference: "Differences" },
    instructions = {
      split: "Drag the divider or move it with the arrow keys. A stays on the left.",
      overlay: "Adjust the opacity of B on the map. Labels follow the more visible map.",
      difference: "Purple hatching marks a name on A only. Blue hatching marks a name on B only. Gold marks different names. Labels are from A.",
    };
  let config, layer, ticket = 0, failed = false, primaryFailed = false, image, signature;
  let left, right, cut;
  const ready = () => !!layer && exploration.ready(),
    difference = () => ready() && config.mode === "difference";

  function observation(requested) {
    const actual = snapshot(years, requested), info = boundaryInfo(requested, actual, 0);
    return { requested, actual, when: info.when, source: info.source.split(" · ")[0] };
  }
  function sourceText(item) {
    return item.when + " · " + item.source;
  }
  function dated(item) {
    return (item.requested === item.actual ? "" : date(item.requested) + " · ") + sourceText(item);
  }
  function prepareForm() {
    $("cancelCompare").hidden = !config;
    writeYear("compareYear", config?.year ?? (year >= 1900 ? 1800 : 1914));
    $("compareMode").value = config?.mode || "split";
    formNote();
  }
  function formNote() {
    const a = observation(year), y = signedYear("compareYear");
    $("primaryDate").textContent = t("Map A") + " · " + dated(a);
    $("compareYear").setCustomValidity("");
    $("secondaryDate").textContent = "";
    if (Number.isInteger(y) && y !== 0 && y >= years[0] && y <= last) {
      const b = observation(y);
      $("secondaryDate").textContent = sourceText(b) + (b.source !== a.source
        ? " · " + t("Different sources") : b.actual === a.actual ? " · " + t("Same observation") : "");
    }
    $("modeNote").textContent = t(instructions[$("compareMode").value]) + " " + t("Tap a point to read both names.");
  }
  $("compare").onclick = $("editCompare").onclick = () => exploration.open("comparison");
  $("compareForm").oninput = formNote;
  $("compareForm").onsubmit = (e) => {
    e.preventDefault();
    if (!validDateField("compareYear")) return;
    const mode = $("compareMode").value;
    exploration.close();
    start({ year: signedYear("compareYear"), mode, amount: config?.mode === mode ? config.amount : 50 });
    map.focus();
    if (H > innerHeight) map.scrollIntoView({ block: "start" });
  };

  function label(letter, item, loaded, unavailable) {
    const target = $("date" + letter), main = document.createElement("bdi"),
      line = document.createElement("span");
    // Keep the requested year and actual date distinct without repeating identical dates.
    main.textContent = letter + " · " + (loaded && item.actual === item.requested ? item.when : date(item.requested));
    line.textContent = unavailable ? t("Map unavailable")
      : !loaded ? t("Loading {0} map…", date(item.actual))
        : item.actual === item.requested ? item.source : sourceText(item);
    target.replaceChildren(main, line);
    target.title = loaded ? sourceText(item) : line.textContent;
  }
  function syncLegend() {
    // Keep the legend of the frame being held. If B failed, that frame
    // contains only A and never had a classification.
    if (!ready() && !$("mapFade").hidden) return;
    $("differenceLegend").hidden = !(difference() || (paintedView?.difference && !primaryFailed));
  }
  document.addEventListener("atlas-draw", syncLegend);
  function controls() {
    bar.hidden = !config;
    $("compare").setAttribute("aria-pressed", !!config);
    divider.hidden = !ready() || config.mode !== "split";
    amount.hidden = !ready() || config.mode !== "overlay";
    syncLegend();
    $("retryCompare").hidden = !failed;
    if (!config) return;
    const a = observation(year), b = observation(config.year);
    label("A", a, exploration.ready(), primaryFailed);
    label("B", b, !!layer, failed);
    bar.setAttribute("aria-busy", (!layer && !failed) || (!exploration.ready() && !primaryFailed));
    bar.dataset.mode = config.mode;
    $("editCompare").textContent = t(modeNames[config.mode]) +
      (config.mode === "overlay" ? " · " + Math.round(config.amount) + "%" : "");
    $("editCompare").title = t("Compare maps");
    divider.setAttribute("aria-valuenow", config.amount);
    amount.value = config.amount;
    $("tip").hidden = true;
    layout();
  }
  function primaryChanged(unavailable = false) {
    primaryFailed = unavailable;
    if (config) controls();
  }
  document.addEventListener("atlas-map", () => primaryChanged());
  document.addEventListener("atlas-language", () => { if (config) controls(); });
  window.addEventListener("resize", () => { if (config) controls(); });

  // The percentage describes the exposed map beside a docked profile. Sheet
  // expansion changes only the vertical space, never the geographic split.
  function layout() {
    // On very short screens the profile returns when comparison closes.
    // Keep its selection, tab, scroll position and share-link ID intact.
    bar.classList.toggle("besideProfile", !profile.hidden && W >= 560 && innerHeight >= 320);
    const mapTop = map.getBoundingClientRect().top,
      barEnd = bar.getBoundingClientRect().bottom - mapTop,
      rail = tools.getBoundingClientRect(), toolsEnd = rail.bottom - mapTop,
      sheet = $("sheetBar").offsetHeight > 0;
    if (sheet) {
      const clearance = Math.max(barEnd + Math.max(38, divider.offsetHeight) + 12, toolsEnd + 6, H * 0.38),
        top = Math.ceil(clearance) + "px";
      if (profile.style.getPropertyValue("--compare-top") !== top)
        profile.style.setProperty("--compare-top", top);
    }
    if (divider.hidden) return;
    const panel = profile.getBoundingClientRect(), side = !sheet && panel.width,
      bottom = (sheet ? panel.top : timeline.getBoundingClientRect().top) - mapTop,
      dx = divider.offsetWidth / 2 + 4, dy = divider.offsetHeight / 2 + 4;
    left = side && panel.left < W - panel.right ? panel.right : 0;
    right = side && panel.left >= W - panel.right ? panel.left : W;
    cut = left + (right - left) * config.amount / 100;
    let x = clamp(cut, left + dx, right - dx), y = clamp(mid, barEnd + dy, bottom - dy);
    // At the outside edge, put the handle below the zoom controls if it
    // fits. In short landscape, keep it next to them instead.
    if (x + dx > rail.left && x - dx < rail.right && y - dy < toolsEnd) {
      if (toolsEnd + dy * 2 <= bottom) y = toolsEnd + dy;
      else x = rail.left < W / 2 ? rail.right + dx : rail.left - dx;
    }
    divider.style.left = x + "px";
    divider.style.top = y + "px";
  }
  // React before the next paint, including the last movement of a sheet drag.
  const layoutChanges = new MutationObserver(() => {
    if (!config) return;
    syncLegend();
    layout();
  });
  layoutChanges.observe(profile, { attributeFilter: ["hidden", "data-size", "style"] });
  layoutChanges.observe($("mapFade"), { attributeFilter: ["hidden"] });

  async function start(settings) {
    paintedView = null;
    historicMaps?.close();
    const id = ++ticket;
    config = { ...settings };
    layer = image = null;
    failed = false;
    controls();
    schedule();
    const n = snapshot(years, config.year);
    if (usesCoast(n)) ensureCoast();
    try {
      const data = await loadSnapshot(n);
      if (id !== ticket) return;
      layer = { year: n, data, sorted: [...data].sort((a, b) => b.size - a.size), cities: places(config.year) };
    } catch {
      if (id !== ticket) return;
      failed = true;
    }
    controls();
    schedule();
  }
  function end() {
    if (!config) return;
    paintedView = null;
    cancelFade();
    ticket++;
    config = layer = image = null;
    failed = false;
    controls();
    schedule();
  }
  $("cancelCompare").onclick = $("endCompare").onclick = () => {
    exploration.close();
    end();
    $("compare").focus();
  };
  $("retryCompare").onclick = () => start(config);

  function setAmount(value) {
    config.amount = clamp(Math.round(value), 0, 100);
    controls();
    schedule();
  }
  amount.oninput = () => setAmount(+amount.value);
  divider.onkeydown = (e) => {
    const deltas = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 };
    if (e.key === "Home" || e.key === "End") setAmount(e.key === "Home" ? 0 : 100);
    else if (Object.hasOwn(deltas, e.key)) setAmount(config.amount + deltas[e.key]);
    else return;
    e.preventDefault();
  };
  divider.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    // Native canvas selection can take over the drag in WebKit.
    e.preventDefault();
    stop();
    divider.setPointerCapture(e.pointerId);
    divider.focus();
  };
  divider.onpointermove = (e) => {
    if (config && divider.hasPointerCapture(e.pointerId))
      setAmount((point(e)[0] - left) / (right - left) * 100);
  };

  // Reuse the same padded extent as geography(), so short pans and divider
  // drags only composite cached pixels. Budget the identity mask independently.
  function maskCanvas(canvas) {
    const w = backdrop.width / dpr, h = backdrop.height / dpr,
      density = Math.min(dpr, Math.sqrt(3000000 / (w * h)));
    canvas.width = Math.ceil(w * density);
    canvas.height = Math.ceil(h * density);
    const west = anchorX - (pad + W / 2) / scale, north = anchorZ - (pad + mid) / scale,
      mask = changeMask(rows, layer.data, canvas.width, canvas.height, west, north, scale * density),
      context = canvas.getContext("2d"), pixels = context.createImageData(canvas.width, canvas.height),
      colors = [null, [179, 103, 176], [46, 166, 214], [249, 184, 52]];
    for (let i = 0; i < mask.length; i++) {
      const code = mask[i];
      if (!code) continue;
      const x = i % canvas.width, z = Math.floor(i / canvas.width),
        hatch = code !== 3 && Math.abs((x + (code === 1 ? z : -z)) % 9) < 2;
      const [r, g, b] = colors[code];
      pixels.data[i * 4] = hatch ? 38 : r;
      pixels.data[i * 4 + 1] = hatch ? 47 : g;
      pixels.data[i * 4 + 2] = hatch ? 62 : b;
      pixels.data[i * 4 + 3] = 209;
    }
    context.putImageData(pixels, 0, 0);
  }
  function secondaryRaster() {
    const key = [stamp, anchorX, anchorZ, layer.year, !!coast, config.mode].join("/");
    if (image && key === signature) return image;
    signature = key;
    image = document.createElement("canvas");
    if (difference()) maskCanvas(image);
    else {
      image.width = backdrop.width;
      image.height = backdrop.height;
      const c = image.getContext("2d");
      c.scale(dpr, dpr);
      c.translate(pad + W / 2 - anchorX * scale, pad + mid - anchorZ * scale);
      c.scale(scale, scale);
      paint(c, scale, null, layer.data, layer.year);
    }
    return image;
  }
  function draw(rect) {
    const raster = secondaryRaster();
    function labelsB() { drawLabels(ctx, layer.sorted, layer.cities, null, []); }
    if (config.mode === "split") {
      drawLabels(ctx);
      ctx.save();
      ctx.beginPath();
      ctx.rect(cut, 0, W - cut, H);
      ctx.clip();
      ctx.drawImage(raster, ...rect);
      labelsB();
      ctx.restore();
      ctx.fillStyle = "#172538";
      ctx.fillRect(cut - 2, 0, 4, H);
      ctx.fillStyle = "#ffe4ab";
      ctx.fillRect(cut - 1, 0, 2, H);
    } else {
      ctx.save();
      if (config.mode === "overlay") ctx.globalAlpha = config.amount / 100;
      ctx.drawImage(raster, ...rect);
      ctx.restore();
      if (config.mode === "overlay" && config.amount >= 50) labelsB();
      else drawLabels(ctx);
    }
  }

  function pointName(row) {
    return !row ? t("No boundary record here") : regionName(row.name) || t("Unnamed area");
  }
  function preview(u, v) {
    if (!ready()) return;
    const [x, z] = invert(u, v);
    return "A · " + pointName(region(x, z)) + "  /  B · " + pointName(region(x, z, layer.data));
  }
  function inspect(u, v) {
    const [x, z] = invert(u, v), dialog = $("comparePoint");
    $("tip").hidden = true;
    $("compareCoordinates").textContent = locationHistory.coordinates(x, z);
    $("compareRecords").replaceChildren();
    for (const [key, n, data] of [["A", year, rows], ["B", config.year, layer.data]]) {
      const row = region(x, z, data), item = observation(n), action = document.createElement("button");
      action.id = "use" + key;
      const chosen = key === "A" ? t("Open map A") : t("Open map B");
      action.innerHTML = "<span><bdi>" + esc(pointName(row)) + "</bdi><small>" +
        esc(dated(item)) + "</small></span><strong>" + esc(chosen) + "</strong>";
      action.onclick = () => {
        dialog.close();
        end();
        dismissPlace();
        target = row ? { id: row.id, year: n } : null;
        setYear(n);
        map.focus();
      };
      $("compareRecords").append(action);
    }
    $("compareHistory").onclick = () => { dialog.close(); locationHistory.open(x, z); };
    dialog.showModal();
  }
  function credits() {
    if (!config || !ready()) return [];
    const a = observation(year), b = observation(config.year),
      percent = config.mode === "split" ? cut / W * 100 : config.amount,
      mode = t(modeNames[config.mode]) + (difference() ? "" : " · " + Math.round(percent) + "%"),
      lines = [mode + " · A " + date(year) + " · B " + date(config.year)],
      rights = mapCredits(config.year, layer.year);
    lines.push(...(a.source === b.source ? rights.slice(0, 1) : rights));
    if (difference()) {
      lines.push(t(instructions.difference));
      lines.push(t("Outlines and names can vary by source. A difference alone does not establish a change of control."));
    }
    return lines;
  }
  exploration.register({
    capture(view) {
      if (config) view.compare = { ...config };
      else delete view.compare;
    },
    restore(view) { if (view.compare) start(view.compare); else end(); },
    exportReady: () => !config || ready(),
    open: prepareForm,
    credits,
  });
  return { ready, difference, draw, end, primaryChanged, preview, inspect, layout };
})();
