"use strict";

function discoveryChoices() {
  return [["Rome", 100], ["Angkor", 1200], ["Timbuktu", 1400], ["Tenochtitlan", 1500]].map(
    ([name, y]) => ({ p: settlements.find((p) => p.name === name && p.start <= y && p.end >= y), y }),
  ).filter(({ p }) => p);
}

const applyLanguage = initLanguage();
const exploration = (() => {
  const panel = $("explorer"), extensions = new Set(),
    layerKeys = ["borders", "names", "towns", "relief", "grid"],
    lens = installLens(),
    sectionTitles = new Map();
  let initial, sharedHash = "", syncTimer, restoring = false, reserved = {},
    lastSnapshot = "", holdResume = false, beforeAction = "";
  const ready = () => shown === snapshot(years, year);
  const exportReady = () => ready() && [...extensions].every((feature) => feature.exportReady?.() !== false);
  const notebook = installNotebook(capture, restore, ready, protectResume);
  function protectResume() {
    holdResume = true;
    beforeAction = lastSnapshot = "";
  }
  // A focused place or journey recomputes its center and scale as panels
  // load or resize. A manual pan or zoom removes the focus flag.
  function choice(view) {
    return encodeView(view.focus || view.extra?.eventfocus
      ? { ...view, x: 0, z: 0, zoom: 1 } : view);
  }
  function beforeInput() {
    if (holdResume && !beforeAction)
      beforeAction = choice(!ready() && initial ? initial : capture());
  }
  for (const type of ["pointerdown", "keydown", "wheel", "click", "input"])
    window.addEventListener(type, beforeInput, { capture: true, passive: true });
  // The toggle writes or removes the saved view directly. A previous sync
  // can no longer tell us what is stored after either action.
  $("resumeView").addEventListener("change", () => {
    lastSnapshot = "";
    holdResume = false;
  });

  function capture() {
    const view = {
      ...reserved, year, x: cx, z: cz, zoom, lang: language, id: selected?.id || "",
      tab: activeView, layers: layerKeys.map((key) => +$(key).checked).join(""),
      theme: mapTheme, palette: mapPalette,
    };
    if (selectionFocused()) view.focus = true;
    for (const feature of extensions) feature.capture?.(view);
    return view;
  }
  function appearance(theme, palette) {
    mapTheme = theme;
    mapPalette = palette;
    document.documentElement.dataset.theme = theme;
    $("theme").value = theme;
    $("accessiblePalette").checked = palette === "accessible";
    if (selected && activeView === "border")
      exhibits(selected, selected.city ? region(selected.x, selected.z) : selected);
    schedule();
  }
  $("theme").onchange = $("accessiblePalette").onchange = () =>
    appearance($("theme").value, $("accessiblePalette").checked ? "accessible" : "standard");

  function restore(view, passive = false) {
    if (!validView(view)) return;
    restoring = true;
    stop();
    lens.stopInspect();
    for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
    hideSearch();
    layers(false);
    search.value = "";
    dismissPlace();
    applyLanguage(view.lang, false);
    marks();
    appearance(view.theme, view.palette);
    for (const [i, key] of layerKeys.entries()) $(key).checked = view.layers[i] === "1";
    cx = view.x;
    cz = view.z;
    zoom = view.zoom;
    scale = base * zoom;
    activeView = view.tab;
    target = view.id ? { id: view.id, focus: view.focus, year: view.year } : null;
    reserved = {};
    for (const key of ["compare", "overlay", "events", "extra"])
      if (view[key] !== undefined) reserved[key] = view[key];
    initial = view;
    // An explicit bookmark visit may replace resume. Opening a link or
    // reloading a saved view must wait for a deliberate view change.
    protectResume();
    holdResume = passive;
    setYear(view.year);
    for (const feature of extensions) feature.restore?.(view);
    restoring = false;
    map.focus({ preventScroll: true });
  }

  function updateAddress(hash) {
    if (!hash || location.protocol === "file:") return;
    try {
      history.replaceState(history.state, "", hash);
      sharedHash = hash;
    } catch {
      // Clipboard and manual copying still work if the browser restricts history.
    }
  }
  function sync() {
    clearTimeout(syncTimer);
    if (restoring || !ready() || (!sharedHash && !notebook.enabled())) return;
    const view = capture(), hash = encodeView(view);
    if (!hash || hash === lastSnapshot) return;
    lastSnapshot = hash;
    if (holdResume && beforeAction && choice(view) !== beforeAction) holdResume = false;
    if (!holdResume) notebook.saveResume(hash);
    if (sharedHash && location.hash === sharedHash && sharedHash !== hash) updateAddress(hash);
  }
  function changed() {
    if (restoring || (!sharedHash && !notebook.enabled())) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(sync, 120);
  }
  window.addEventListener("pagehide", sync);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) sync();
  });
  window.addEventListener("hashchange", () => {
    const view = decodeView(location.hash);
    sharedHash = view ? location.hash : "";
    if (view) restore(view, true);
  });
  document.addEventListener("atlas-tab", changed);
  document.addEventListener("atlas-map-loading", () => {
    if (panel.open) refreshSharing();
  });
  document.addEventListener("atlas-draw", () => {
    lens.drawLens();
    changed();
    if (panel.open) refreshSharing();
  });

  function shareURL() {
    const hash = ready() ? encodeView(capture()) : "";
    const origin = location.protocol === "file:" ? "https://gipsit.github.io/ClioScroll/"
      : location.origin + location.pathname;
    return hash && origin + hash;
  }
  function refreshSharing() {
    const url = shareURL();
    if ($("shareLink").value !== url) {
      $("shareLink").value = url;
      $("copyStatus").textContent = "";
    }
    $("copyView").disabled = $("saveBookmark").disabled = !url;
    $("savePng").disabled = !url || !exportReady();
    const hint = !$("eventFailure").hidden
      ? t("Events unavailable. Retry on the map before exporting.")
      : $("savePng").disabled ? t("Wait for a map or select the year again.") : "";
    $("savePng").title = hint;
    if ($("exportHint").textContent !== hint) $("exportHint").textContent = hint;
    $("exportHint").hidden = !hint;
    if (!url) $("copyStatus").textContent = t("Wait for a map or select the year again.");
  }
  $("shareLink").onclick = () => $("shareLink").select();
  $("copyView").onclick = async () => {
    refreshSharing();
    const link = $("shareLink");
    if (!link.value) return;
    const url = new URL(link.value);
    updateAddress(url.hash);
    try {
      await navigator.clipboard.writeText(link.value);
      $("copyStatus").textContent = t("Link copied.");
    } catch {
      link.focus();
      link.select();
      $("copyStatus").textContent = t("Copy the selected link manually.");
    }
  };
  let exportRequest = 0;
  function clearExport() {
    exportRequest++;
    const link = $("exportStatus").querySelector("a");
    // Allow a download already handed to the browser to finish.
    if (link) setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    $("exportStatus").replaceChildren();
  }
  $("savePng").onclick = async () => {
    if (!exportReady()) return;
    clearExport();
    const ticket = exportRequest;
    try {
      const link = await downloadMap(extensions);
      if (ticket !== exportRequest || !panel.open) {
        URL.revokeObjectURL(link.href);
        return;
      }
      $("exportStatus").append(t("Map prepared with source credits."), " ", link);
      link.click();
    } catch {
      if (ticket === exportRequest && !$("exportStatus").querySelector("a"))
        $("exportStatus").textContent = t("Export unavailable. Reload the map and try again.");
    }
  };

  const tips = [
    "Press / to search or pick a suggested visit. Use the arrow keys and Enter to choose a result.",
    "Drag the map or use the arrow keys. Zoom in for cities, or open the magnifier to pick a small territory.",
    "Select a year on the timeline. Check the map date before drawing conclusions about borders.",
    "Open a place to see its sources. Save the view to a collection or share a link without your bookmarks.",
  ];
  let currentTip = 0;
  function tour(step) {
    const active = step >= 0 && step < tips.length;
    $("startTour").hidden = active;
    $("tour").hidden = !active;
    if (active) {
      currentTip = step;
      $("tipCount").textContent = t("Tip {0} of {1}", step + 1, tips.length);
      $("tipText").textContent = t(tips[step]);
      $("nextTip").textContent = t(step === tips.length - 1 ? "Finish" : "Next tip");
      $("nextTip").focus();
    } else if (panel.open) $("startTour").focus();
  }
  $("startTour").onclick = () => tour(0);
  $("nextTip").onclick = () => tour(currentTip + 1);
  $("endTour").onclick = () => tour(-1);
  function translate() {
    for (const [node, key] of sectionTitles) node.textContent = t(key);
    $("suggestions").replaceChildren(...discoveryChoices().map(({ p, y }) =>
      placeButton(p, y, () => {
        panel.close();
        goToPlace(p, y);
      })));
  }
  document.addEventListener("atlas-language", translate);
  function open(section) {
    stop();
    hideSearch();
    layers(false);
    lens.stopInspect();
    notebook.render();
    $("copyStatus").textContent = "";
    clearExport();
    refreshSharing();
    for (const feature of extensions) feature.open?.();
    if (section) $(section).open = true;
    if (!panel.open) panel.showModal();
    if (section) $(section).querySelector("summary").focus();
  }
  $("explore").onclick = () => open();
  // Native grouped disclosures collapse the previous section. On a short
  // screen its replacement can move above the scroll window after Enter.
  $("exploreSections").addEventListener("toggle", ({ target }) => {
    const active = document.activeElement;
    if (target.open && active?.tagName === "SUMMARY" && active.parentElement === target)
      active.scrollIntoView({ block: "start" });
  }, true);
  $("exploreSections").addEventListener("focusin", ({ target }) => {
    if (target.matches(":focus-visible"))
      target.scrollIntoView({ block: "nearest", inline: "nearest" });
  });
  panel.addEventListener("close", () => {
    clearExport();
    tour(-1);
  });
  $("inspect").onclick = () => {
    panel.close();
    comparison?.end();
    lens.start();
  };

  // Additional tools share one disclosure list and the existing link lifecycle.
  function addSection(id, title, glyph = "explore") {
    const section = document.createElement("details"), summary = document.createElement("summary"),
      body = document.createElement("div"), label = document.createElement("span"),
      symbol = document.createElement("span");
    section.id = id;
    section.name = "exploreSection";
    sectionTitles.set(label, title);
    label.textContent = t(title);
    icon(symbol, glyph);
    summary.append(symbol, label);
    body.className = "sectionBody";
    section.append(summary, body);
    $("exploreSections").append(section);
    return body;
  }
  function register(feature) {
    extensions.add(feature);
    if (initial) feature.restore?.(initial);
  }

  function start() {
    translate();
    installSheet();
    terrain.onload = schedule;
    window.addEventListener("resize", resize);
    resize();
    const linked = decodeView(location.hash), saved = notebook.resume();
    sharedHash = linked ? location.hash : "";
    if (linked || saved) restore(linked || saved, true);
    else setYear(year);
  }
  return { ...lens, start, addSection, register, open, close: () => panel.close(),
    capture, restore, changed, ready, shareURL };
})();
exploration.register(timelineState);
exploration.start();
