"use strict";

function installSheet() {
  const detail = $("detail"), up = $("expandSheet"), down = $("shrinkSheet"),
    handle = $("sheetHandle");
  let size = 0, start;
  // On very small windows the profile follows the timeline in page order.
  // A search or map tap should reveal it even when the map still has focus.
  const stacked = matchMedia("(max-height: 520px) and (max-width: 559px)");
  // Sheet drags, translated dates, loading states and rotated screens can
  // each change how much of the map is visible. A manual pan cancels focus.
  const layout = new ResizeObserver(() => requestAnimationFrame(() => {
    if (detail.hidden) return;
    if (selectionFocused()) positionPlace(selected);
    else livingEvents?.recenter();
  }));
  for (const el of [detail, $("overlayBar"), $("compareBar"), $("compareDivider")]) layout.observe(el);
  new MutationObserver(() => {
    if (!stacked.matches || detail.hidden || !detail.offsetHeight) return;
    detail.scrollIntoView({ block: "nearest" });
    const reader = $("journeyRead") || $("story");
    if (reader.id === "story") reader.tabIndex = -1;
    reader.focus({ preventScroll: true });
  }).observe(detail, { attributeFilter: ["hidden"] });
  function set(n) {
    size = clamp(n, 0, 2);
    detail.dataset.size = size;
    up.disabled = size === 2;
    down.disabled = size === 0;
    detail.style.removeProperty("--sheet-live");
  }
  up.onclick = () => { set(size + 1); if (up.disabled) down.focus(); };
  down.onclick = () => { set(size - 1); if (down.disabled) up.focus(); };
  handle.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    handle.setPointerCapture(e.pointerId);
    start = { y: e.clientY, h: detail.offsetHeight };
  };
  handle.onpointermove = (e) => {
    if (start && e.isPrimary)
      detail.style.setProperty("--sheet-live", start.h + start.y - e.clientY + "px");
  };
  handle.onpointerup = (e) => {
    if (!start || !e.isPrimary) return;
    const distance = start.y - e.clientY;
    set(size + (Math.abs(distance) < 30 ? 0 : Math.sign(distance)));
    start = null;
  };
  handle.onlostpointercapture = () => {
    if (start) set(size);
    start = null;
  };
  document.addEventListener("atlas-dismiss", () => set(0));
  detail.addEventListener("click", (e) => {
    const tab = e.target.closest(".switches button");
    if (!tab || (!stacked.matches && !up.getClientRects().length)) return;
    if (size === 0 && !stacked.matches) set(1);
    const story = $("story");
    story.scrollTop = tab.dataset.kind === "border" ? 0 :
      story.scrollTop + tab.parentNode.getBoundingClientRect().top - story.getBoundingClientRect().top - 6;
  });
  set(0);
}

function installLens() {
  const lens = $("lens"), bar = $("lensBar"), dlg = $("nearby");
  let active = false, x, y, repaint, width, height;
  const inset = () => lens.clientHeight / 2 + 9;
  function revealLens() {
    if (!active || H <= innerHeight || document.activeElement !== map) return;
    const center = map.getBoundingClientRect().top + y, pad = inset();
    window.scrollBy(0, center - clamp(center, pad, innerHeight - pad));
  }
  map.addEventListener("focus", revealLens);
  function centerLens() {
    const limit = bar.getBoundingClientRect().top - map.getBoundingClientRect().top,
      pad = inset();
    x = W / 2;
    y = clamp(mid, pad, limit - pad);
    width = W;
    height = H;
    revealLens();
  }
  function drawLens() {
    if (!active) return;
    // A recovery banner or rotation can put the old pixel below the map.
    if (width !== W || height !== H) centerLens();
    const side = lens.clientWidth, half = side / 2;
    x = clamp(x, 0, W);
    y = clamp(y, 0, H);
    const left = clamp(x - half, 0, W - side),
      top = clamp(y - half, 0, H - side), [a, b] = invert(x, y),
      c = lens.getContext("2d"), s = scale * 3.2;
    lens.width = lens.height = Math.round(side * dpr);
    lens.style.left = left + "px";
    lens.style.top = top + "px";
    c.scale(dpr, dpr);
    c.save();
    c.translate(half, half);
    c.scale(s, s);
    c.translate(-a, -b);
    paint(c, s);
    historicMaps?.draw(c, (x, z) => [x, z], 1);
    c.restore();
    if ($("towns").checked)
      for (const city of cities) {
        const u = (city.x - a) * s, v = (city.z - b) * s;
        if (Math.hypot(u, v) > half) continue;
        c.beginPath();
        c.arc(half + u, half + v, 3.5, 0, Math.PI * 2);
        c.fillStyle = "#141e2a";
        c.fill();
        c.strokeStyle = "#ffdf95";
        c.lineWidth = 1.5;
        c.stroke();
      }
    c.beginPath();
    c.arc(half, half, 8, 0, Math.PI * 2);
    for (const d of [-1, 1]) {
      c.moveTo(half + d * 8, half); c.lineTo(half + d * 17, half);
      c.moveTo(half, half + d * 8); c.lineTo(half, half + d * 17);
    }
    c.lineWidth = 4;
    c.strokeStyle = "#13212d";
    c.stroke();
    c.lineWidth = 2;
    c.strokeStyle = "#fff2cb";
    c.stroke();
  }
  function moveLens(u, v) {
    x = u; y = v;
    if (!repaint) repaint = requestAnimationFrame(() => { repaint = 0; drawLens(); });
  }
  function start() {
    dismissPlace();
    active = true;
    bar.hidden = lens.hidden = false;
    if (map.clientHeight !== H) resize();
    map.style.cursor = "crosshair";
    $("tip").hidden = true;
    centerLens();
    moveLens(x, y);
    map.focus();
  }
  function stopInspect() {
    if (!active) return;
    active = false;
    map.style.cursor = "";
    if (dlg.open) dlg.close();
    bar.hidden = lens.hidden = true;
    if (map.clientHeight !== H) resize();
  }
  function nearby(u = x, v = y) {
    stop();
    moveLens(u, v);
    const host = $("nearbyChoices"), [a, b] = invert(u, v), radius = 26 / scale,
      choices = [];
    host.replaceChildren();
    if (shown === snapshot(years, year)) {
      if ($("towns").checked)
        for (const p of cities) {
          const distance = Math.hypot(p.x - a, p.z - b);
          if (distance <= radius) choices.push([p, distance]);
        }
      // A stroke test finds thin territories and islands far from a label point.
      ctx.save();
      ctx.resetTransform();
      ctx.lineWidth = 2 * radius;
      ctx.lineJoin = "round";
      for (const p of rows) {
        const [west, north, east, south] = p.box;
        if (west > a + radius || north > b + radius || east < a - radius ||
          south < b - radius || north >= 60) continue;
        if (ctx.isPointInPath(p.path, a, b, "evenodd")) choices.push([p, 0]);
        else if (ctx.isPointInStroke(p.path, a, b))
          choices.push([p, Math.min(radius, Math.hypot(p.x - a, p.z - b))]);
      }
      ctx.restore();
    }
    choices.sort(([p, d], [q, e]) => d - e || (p.size || 0) - (q.size || 0));
    for (const [p] of choices)
      host.append(placeButton(p, year, () => {
        stopInspect();
        focusPlace(p);
        map.focus();
      }));
    if (!choices.length) host.textContent = t("No nearby place. Move the lens or zoom out and try again.");
    dlg.showModal();
    host.querySelector("button")?.focus();
  }
  $("stopInspect").onclick = () => { stopInspect(); map.focus(); };
  $("inspectHere").onclick = () => nearby();
  return { inspecting: () => active, start, stopInspect, centerLens, moveLens, drawLens, nearby };
}

function mapCredits(chosen, observation) {
  const info = boundaryInfo(chosen, observation, 0);
  const attribution = info.attribution || (annual.includes(observation)
    ? [info.source + " · Schvitz et al. (2022)", "icr.ethz.ch/data/cshapes/ · CC BY-NC-SA 4.0"]
    : observation === 2022
      ? [info.source + " · naturalearthdata.com · " + t("Public domain")]
      : [info.source + " · André Ourednik et al.", "github.com/aourednik/historical-basemaps · GPL v3"]);
  return [
    t("Map") + " · " + info.when + (chosen === observation ? "" : " · " + t("Earlier map")) +
      (observation !== 2022 ? " · " + t("Adapted borders") : ""),
    ...attribution,
  ];
}

async function downloadMap(extensions) {
  // Allow a pending redraw to finish before copying pixels and their matching dates.
  await new Promise(requestAnimationFrame);
  if (shown !== snapshot(years, year) || [...extensions].some((feature) => feature.exportReady?.() === false))
    throw new Error("Map loading");
  const name = "ClioScroll-" + Math.abs(year) + (year < 0 ? "-BCE" : "-CE") + ".png",
    footer = mapCredits(year, shown), out = document.createElement("canvas"),
    c = out.getContext("2d"), rtl = language === "ar",
    // One unbroken, directionally isolated date keeps the era with its year.
    title = ["ClioScroll", "·", rtl ? "\u2067" + date(year) + "\u2069" : date(year)];
  if (selected?.name) title.push("·", ...placeLabel(selected).split(" "));
  for (const feature of extensions) footer.push(...(feature.credits?.() || []));
  if (drawsPleiades || selected?.pleiades) {
    footer.push(t("Pleiades contributors") + " · pleiades.stoa.org · CC BY 3.0");
    if (selected?.pleiades) footer.push("pleiades.stoa.org/places/" + selected.pleiades);
  }
  if (!footer.some((line) => line.includes("Natural Earth")))
    footer.push("Natural Earth · " + t("Public domain"));
  footer.push("gipsit.github.io/ClioScroll/");
  const unit = Math.max(1, dpr),
    width = Math.round(map.width / unit), height = Math.round(map.height / unit),
    margin = width < 500 ? 14 : 24, max = width - 2 * margin;
  function wrap(words, font) {
    c.font = font;
    const lines = [];
    let line = "";
    for (const word of words) {
      if (line && c.measureText(line + " " + word).width > max) {
        lines.push(line);
        line = word;
      } else line += (line ? " " : "") + word;
    }
    if (line) lines.push(line);
    return lines;
  }
  const titleFont = "bold 20px Georgia, serif", sourceFont = "14px system-ui",
    headings = wrap(title, titleFont), sources = footer.flatMap((line) => wrap(line.split(" "), sourceFont));
  out.width = map.width;
  out.height = map.height + Math.ceil((32 + headings.length * 27 + sources.length * 21) * unit);
  c.drawImage(map, 0, 0);
  c.scale(unit, unit);
  c.fillStyle = "#101e2a";
  c.fillRect(0, height, width, out.height);
  c.fillStyle = "#edc780";
  c.fillRect(0, height, width, 2);
  c.textAlign = rtl ? "right" : "left";
  c.direction = rtl ? "rtl" : "ltr";
  c.textBaseline = "top";
  c.font = titleFont;
  const x = rtl ? width - margin : margin;
  let y = height + 14;
  for (const line of headings) {
    c.fillText(line, x, y, max);
    y += 27;
  }
  c.fillStyle = "#f6f3eb";
  c.font = sourceFont;
  for (const line of sources) {
    c.direction = rtl && /\p{Script=Arabic}/u.test(line) ? "rtl" : "ltr";
    c.fillText(line, x, y, max);
    y += 21;
  }
  const blob = await new Promise((resolve) => out.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG unavailable");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.textContent = name;
  return a;
}
