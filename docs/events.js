"use strict";

livingEvents = (() => {
  let catalog, job, active, pendingId, pendingYear, guide, chapter, intendedFocus = false, groups = [],
    ticket = 0, enabled = false, filters = { kind: "all", region: "all" };
  const options = $("eventMarkers"), button = $("eventAtYear"), retry = $("eventFailure");
  const focused = () => active && focusedPlaceId === "event:" + active.id;
  function failure(visible) {
    if (retry.hidden === !visible) return;
    retry.hidden = !visible;
    // The recovery row changes the canvas height without a window resize.
    resize();
    if (!$("compareBar").hidden) comparison.layout();
    recenter();
  }
  function load() {
    if (!job) job = Promise.all([livingData.load("stories"), livingData.load("event-records")])
      .then(() => {
        catalog = eventCatalog.build(stories, storyrefs, battles, quakes);
        // Both the catalog and the map can recover a failed layer request.
        // Complete any still-current shared selection on either path.
        failure(false);
        resolvePending();
        schedule();
        return catalog.rows;
      }).catch((error) => { job = null; throw error; });
    return job;
  }
  function card(e) {
    const item = document.createElement("button"), fallback = e.battle && !e.scene && !e.battle[language];
    item.dataset.id = e.id;
    item.innerHTML = `<small>${esc(eventGuide.label(e))}</small>
      <bdi${fallback ? ' lang="en"' : ""}>${esc(eventGuide.title(e))}</bdi>
      <span class="meta"><bdi${e.battle && !e.scene ? ' lang="en"' : ""}>${esc(eventGuide.alternate(e))}</bdi></span>`;
    item.onclick = () => select(e);
    return item;
  }
  const browser = installCatalog("event", "Events and battles", "event", {
    summary: "Read featured accounts or find battles and earthquakes across the timeline.",
    action: "Browse all events",
    search: "Event, place or participant",
    kinds: eventGuide.categories, regions: eventGuide.regions, card, load,
    credits: () => t("Geographic filters use broad, overlapping areas. Coverage varies by date and region.") +
      " " + link("credits/sources.txt", t("Data credits")),
    filter(items, [from, to], query, { kind, region }) {
      const matches = items.filter((e) => e.y >= from && e.y <= to && eventCatalog.matches(e, kind, region) &&
        (!query || eventGuide.searchText(e).includes(query)));
      return matches.sort((a, b) => yearDistance(a.y, year) - yearDistance(b.y, year)
        || +!!b.scene - +!!a.scene || a.y - b.y);
    },
    changed(value) {
      filters = value;
      schedule();
    },
  });
  const featured = document.createElement("button"), current = document.createElement("button");
  featured.id = "eventFeatured";
  current.id = "eventToday";
  featured.onclick = () => {
    setFilters("featured", "all");
    browser.open({ resetFilters: true, category: "featured" });
  };
  current.onclick = button.onclick = () =>
    browser.open({ current: true, category: filters.kind, area: filters.region });
  browser.launch.append(featured, current);
  const tools = browser.get("Options");
  tools.innerHTML = `<label><input id="eventLayer" type="checkbox"><span></span></label><p class="meta"></p>`;
  const check = $("eventLayer");
  function setFilters(kind, region) {
    filters = { kind, region };
    browser.get("Kind").value = kind;
    browser.get("Region").value = region;
    schedule();
  }
  function translate() {
    tools.querySelector("span").textContent = t("Mark events on the map");
    tools.querySelector("p").textContent = t("Markers follow the timeline year, category and region. Text and date filters narrow the list only.");
    featured.textContent = t("Featured accounts");
    current.textContent = t("Events in {0}", date(year));
    button.textContent = current.textContent;
  }
  function setLayer(value) {
    enabled = check.checked = options.checked = value;
    if (!enabled && !pendingId) failure(false);
    button.hidden = !enabled;
    if (enabled && !catalog) load().catch(() => { if (enabled) failure(true); });
    schedule();
  }
  options.onchange = check.onchange = (e) => setLayer(e.target.checked);
  translate();

  function position() {
    if (active && chapter && guide) guide.position(active);
    else if (active) positionPlace({ ...active, id: "event:" + active.id, city: true });
  }
  function show() {
    if (!active || year !== active.y || selected) return;
    if (chapter && guide) return guide.show(active);
    if (!exploration.ready()) return;
    const story = $("story");
    $("detail").hidden = false;
    $("detail").scrollTop = story.scrollTop = 0;
    story.dataset.event = active.id;
    story.innerHTML = eventGuide.render(active, catalog);
    $("eventBack").onclick = () => browser.open();
    $("eventArchive").onclick = () => livingArchive.open("all", true);
    $("eventHistory").onclick = () => locationHistory.open(active.x, active.z);
    if (active.related) $("eventRelated").onclick = () => select(catalog.byId.get(active.related));
    if (active.scene) guide?.offer(active);
    eventGuide.illustrate(active);
    schedule();
  }
  function clear() {
    ticket++;
    active = pendingId = pendingYear = null;
    chapter = "";
    guide?.clear();
    intendedFocus = false;
    if (!enabled) failure(false);
    delete $("story").dataset.event;
  }
  function select(e, route) {
    stop();
    browser.close();
    exploration.close();
    exploration.stopInspect();
    locationHistory.cancelPick();
    comparison.end();
    dismissPlace();
    active = e;
    if (route && route === e.story?.id) chapter = route;
    position();
    setYear(e.y);
    if (chapter && guide) guide.enter();
    else map.focus({ preventScroll: true });
  }
  async function open(id, route) {
    const attempt = ++ticket;
    try {
      await load();
      if (attempt !== ticket || !catalog.byId.has(id)) return false;
      select(catalog.byId.get(id), route);
      return true;
    } catch {
      if (attempt === ticket) browser.open();
      return false;
    }
  }
  function currentRows() {
    return enabled && catalog ? (catalog.byYear.get(year) || []).filter((e) =>
      eventCatalog.matches(e, filters.kind, filters.region)) : [];
  }
  function visible() {
    return exploration.ready() && $("compareBar").hidden && !locationHistory.picking() && !exploration.inspecting();
  }
  function draw() {
    groups = [];
    if (!catalog || (!enabled && !active) || !visible()) return;
    const list = currentRows();
    const focus = active?.y === year ? active : null;
    if (focus) list.unshift(...(list.includes(focus) ? list.splice(list.indexOf(focus), 1) : [focus]));
    groups = eventCatalog.clusters(list, project, W, H, focus);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.letterSpacing = "0px";
    ctx.font = "bold 12px system-ui";
    for (const { u, v, items, focused } of groups) {
      const many = items.length > 1, radius = many ? 12 : 8;
      ctx.beginPath();
      if (many) ctx.arc(u, v, radius, 0, Math.PI * 2);
      else {
        ctx.moveTo(u, v - radius);
        ctx.lineTo(u + radius, v);
        ctx.lineTo(u, v + radius);
        ctx.lineTo(u - radius, v);
        ctx.closePath();
      }
      ctx.strokeStyle = "#101e2a";
      ctx.lineWidth = focused ? 5 : 3;
      ctx.stroke();
      ctx.fillStyle = focused ? "#fff1aa" : items[0].quake ? "#96e5ec" : "#f2bf77";
      ctx.fill();
      if (many) {
        ctx.fillStyle = "#101e2a";
        ctx.fillText(items.length, u, v, 20);
      }
      if (focused) {
        ctx.beginPath();
        ctx.arc(u, v, radius + 6, 0, 2 * Math.PI);
        ctx.lineWidth = 4;
        ctx.strokeStyle = "#10202d";
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffe08e";
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  function groupAt(u, v) {
    if (!groups.length || !visible()) return;
    return groups.find((g) => Math.hypot(g.u - u, g.v - v) <= 14);
  }
  function preview(u, v) {
    const group = groupAt(u, v);
    if (!group) return;
    return group.items.length > 1 ? t("{0} events", group.items.length) :
      eventGuide.title(group.items[0]) + " · " + date(group.items[0].y);
  }
  function inspect(u, v) {
    const group = groupAt(u, v);
    if (!group) return false;
    $("tip").hidden = true;
    if (group.items.length === 1) select(group.items[0], group.items[0] === active ? chapter : "");
    else browser.open({ subset: group.items });
    return true;
  }
  function credits() {
    const items = groups.flatMap((g) => g.items);
    if (!items.length) return [];
    const result = [t("Events in {0}", date(year))];
    if (active) result.push(eventGuide.title(active));
    if (items.some((e) => e.battle)) result.push("Every Battle · Tristan Hotham · CC BY 4.0 · Wikidata CC0");
    if (items.some((e) => e.quake)) result.push("NOAA · NCEI/WDS · doi.org/10.7289/V5TD9V7K");
    if (items.some((e) => e.scene)) result.push("ClioScroll · " + t("Featured accounts"));
    return result;
  }
  function resolvePending() {
    if (!pendingId) return;
    const e = catalog.byId.get(pendingId), requestedYear = pendingYear;
    pendingId = pendingYear = null;
    if (!e || e.y !== requestedYear || year !== requestedYear || selected) {
      chapter = "";
      return;
    }
    active = e;
    if (chapter !== e.story?.id) chapter = "";
    if (intendedFocus) position();
    show();
  }
  async function restoreEvent() {
    const expected = ++ticket;
    failure(false);
    if (!enabled && !pendingId) return;
    try {
      await load();
      if (expected !== ticket) return;
      resolvePending();
      schedule();
    } catch {
      if (expected === ticket) failure(true);
    }
  }
  retry.onclick = () => { restoreEvent(); map.focus({ preventScroll: true }); };
  document.addEventListener("atlas-language", () => { translate(); if (focused()) position(); });
  window.addEventListener("resize", () => { if (focused()) position(); });
  document.addEventListener("atlas-dismiss", clear);
  document.addEventListener("atlas-place", clear);
  document.addEventListener("atlas-map", () => {
    translate();
    if (active && year !== active.y || pendingId && year !== pendingYear) clear();
    show();
  });
  document.addEventListener("atlas-map-loading", () => {
    if (!chapter) return;
    // A new place search can request the same year as this stop.
    if (target?.fromSearch) clear();
    else show();
  });
  document.addEventListener("atlas-map-failed", () => { if (chapter) show(); });
  document.addEventListener("atlas-draw", draw);
  exploration.register({
    capture(view) {
      if (enabled) view.events = true;
      else delete view.events;
      const extra = { ...view.extra };
      delete extra.event;
      delete extra.filters;
      delete extra.eventfocus;
      delete extra.journey;
      if (active?.y === year || pendingId) {
        extra.event = active?.id || pendingId;
        if (chapter) extra.journey = chapter;
        if (focused() || (pendingId && intendedFocus)) extra.eventfocus = "1";
      }
      if ((enabled || extra.event) && (filters.kind !== "all" || filters.region !== "all"))
        extra.filters = filters.kind + "," + filters.region;
      if (Object.keys(extra).length) view.extra = extra;
      else delete view.extra;
    },
    restore(view) {
      clear();
      browser.reset();
      const filter = view.extra?.filters?.split(",");
      if (filter?.length === 2 && Object.hasOwn(eventGuide.categories, filter[0]) &&
          Object.hasOwn(eventGuide.regions, filter[1])) setFilters(...filter);
      else setFilters("all", "all");
      if (!view.id && /^[A-Za-z0-9-]+$/.test(view.extra?.event || "")) {
        pendingId = view.extra.event;
        pendingYear = view.year;
        if (/^[a-z]+$/.test(view.extra.journey || "")) chapter = view.extra.journey;
        intendedFocus = view.extra.eventfocus === "1";
      }
      setLayer(!!view.events);
      restoreEvent();
    },
    exportReady: () => !pendingId && (!enabled || !!catalog),
    credits,
  });
  function installGuide(controller) {
    guide = controller;
    if (focused()) position();
    show();
  }
  const visiblePin = () => active?.y === year && visible() ? active : null;
  function recenter() { if (focused()) position(); }
  return { open, preview, inspect, visiblePin, recenter, credits, installGuide, get: (id) => catalog?.byId.get(id), load };
})();
