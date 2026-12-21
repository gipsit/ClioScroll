"use strict";

// The library, quizzes and profiles use one dialog convention. A language
// choice inside the dialog follows the same preference rules as the header.
function journeyDialog(key, id) {
  const dialog = document.createElement("dialog"), main = document.createElement("div");
  dialog.id = id;
  dialog.className = "catalog journeyDialog";
  dialog.setAttribute("aria-labelledby", key + "Title");
  dialog.innerHTML = `<div class="catalogHeading">
    <button id="${key}Back"></button><h2 id="${key}Title"></h2>
    <button id="${key}Close" class="close"></button></div>`;
  main.className = "catalogMain";
  dialog.append(main);
  document.body.append(dialog);
  const close = $(key + "Close"), back = $(key + "Back"), title = $(key + "Title"),
    lang = $("language").cloneNode(true);
  lang.id = key + "Language";
  close.before(lang);
  icon(close, "close");
  icon(back, "left");
  close.onclick = () => dialog.close();
  lang.onchange = () => {
    $("language").value = lang.value;
    $("language").dispatchEvent(new Event("change"));
  };
  function translate() {
    lang.value = language;
    lang.setAttribute("aria-label", t("Language"));
    close.setAttribute("aria-label", t("Close"));
  }
  document.addEventListener("atlas-language", translate);
  let restoreFocus;
  function open() {
    stop();
    hideSearch();
    layers(false);
    translate();
    if (!dialog.open) {
      restoreFocus = $("explorer").open ? $("explore") : document.activeElement;
      exploration.close();
      dialog.showModal();
    }
    dialog.scrollTop = 0;
    close.focus({ preventScroll: true });
  }
  dialog.addEventListener("close", () => {
    if (document.querySelector("dialog[open]") || document.activeElement !== document.body) return;
    const focus = restoreFocus?.isConnected && restoreFocus.getClientRects().length ? restoreFocus : map;
    focus.focus({ preventScroll: true });
  });
  function heading(label, backLabel, action) {
    title.textContent = label;
    back.hidden = !action;
    back.setAttribute("aria-label", t(backLabel || "Back to Explore"));
    back.onclick = action || null;
  }
  function loading() {
    main.innerHTML = '<p role="status">' + t("Loading the catalog…") + "</p>";
  }
  function failed(id, action) {
    main.innerHTML = `<p role="alert">${t("Catalog unavailable.")}</p>
      <button id="${id}" class="action">${t("Retry")}</button>`;
    $(id).onclick = action;
  }
  return { dialog, main, heading, open, loading, failed };
}

const journeys = (() => {
  const launch = exploration.addSection("journeySection", "Journeys and empires", "history"),
    library = journeyDialog("journey", "journeyBrowser"),
    { dialog, main } = library,
    panel = $("detail"), content = $("story"), close = panel.querySelector(".close");
  $("discover").after($("journeySection"));
  launch.innerHTML = `<p class="meta"></p>
    <button id="journeyResume" hidden></button>
    <button id="journeyOpen" class="action" aria-haspopup="dialog"></button>
    <button id="journeySurprise"></button>
    <button id="empireOpen" aria-haspopup="dialog"></button>`;
  let current, recent, mode, surprise, turn = 0;
  const guided = (e) => livingEvents.open(e.id, e.story.id);
  const route = (s, i = 0) => livingEvents.open(s.steps[i].id, s.id);
  const label = (s) => localText(s.title);
  const placeAt = (step) => journeyCore.placeName(step.place);
  const stopLabel = (s, i) => t("Stop {0} of {1}", i + 1, s.steps.length);
  function translate() {
    launch.querySelector("p").textContent = t("Follow 22 journeys at your own pace, try a quiz or explore 32 historical profiles.");
    $("journeyOpen").textContent = t("Browse journeys");
    $("journeySurprise").textContent = t("Surprise me");
    $("empireOpen").textContent = t("Empires through time");
    $("journeyResume").hidden = !recent;
    if (recent) $("journeyResume").textContent = t("Resume {0}", label(recent.story)) +
      " · " + stopLabel(recent.story, recent.story.steps.indexOf(recent.scene));
  }
  function heading() {
    const stops = typeof mode === "object";
    library.heading(stops ? t("Journey stops") : t(mode === "empires" ? "Empires through time" : "Guided journeys"),
      stops ? "Browse journeys" : "Back to Explore", () => {
        if (stops) return browse();
        dialog.close();
        exploration.open("journeySection");
      });
  }
  function card(title, meta, sub, action) {
    const item = document.createElement("button");
    item.innerHTML = `<small>${esc(meta)}</small><bdi>${esc(title)}</bdi>
      <span class="meta">${esc(sub)}</span>`;
    item.onclick = () => { dialog.close(); action(); };
    return item;
  }
  function chapterCard(s) {
    const first = s.steps[0], last = s.steps.at(-1);
    const item = card(label(s), date(first.y) + " – " + date(last.y),
      [t("{0} stops", s.steps.length), placeAt(first), placeAt(last)].join(" · "), () => route(s));
    item.dataset.journey = s.id;
    return item;
  }
  function empireCard(e) {
    const id = empires.indexOf(e) + 1;
    const item = card(empireViewer.name(e), t("Historical profile") + " " + id,
      e.people.map(empireViewer.caption).join(" · "), () => empireViewer.open(id));
    item.dataset.empire = id;
    return item;
  }
  function list(query) {
    const profiles = mode === "empires";
    main.innerHTML = `<div class="journeyFilter"><input type="search" dir="auto" id="journeySearch"
      autocomplete="off" maxlength="100"><button id="journeyReset">${t("Reset filters")}</button></div>
      <p id="journeyCount" class="meta" role="status"></p>
      <p id="journeyEmpty" hidden>${t("No matches. Try a different spelling or reset the filters.")}</p>
      <div id="journeyResults" class="catalogResults"></div>`;
    const search = $("journeySearch");
    search.placeholder = t(profiles ? "Empire, capital or ruler" : "Journey, place or year");
    search.setAttribute("aria-label", search.placeholder);
    search.value = query;
    const items = profiles ? empires : stories;
    const words = items.map((s) => norm((profiles ?
      [s.name, empireViewer.name(s), ...[s.ref, ...s.seats, ...s.people, ...s.conflicts, ...s.before, ...s.after]
        .flatMap((key) => [key, empireViewer.caption(key), ...Object.values(storyrefs[key])])] :
      [...s.title, s.empire, ...s.steps.flatMap((p) => [p.y, p.place, placeAt(p), ...p.title, ...p.body])]).join(" ")));
    function update() {
      const term = norm(search.value), matches = items.filter((s, i) => words[i].includes(term));
      $("journeyCount").textContent = t("{0} results", matches.length);
      $("journeyEmpty").hidden = !!matches.length;
      $("journeyResults").replaceChildren(...matches.map(profiles ? empireCard : chapterCard));
    }
    search.oninput = update;
    $("journeyReset").onclick = () => { search.value = ""; update(); search.focus(); };
    update();
  }
  function itinerary(s) {
    main.innerHTML = `<h3>${esc(label(s))}</h3><p class="meta">${t("Each marker locates the place or region described.")}</p>
      <div id="journeyResults" class="catalogResults stops"></div>`;
    for (const [i, step] of s.steps.entries()) {
      const item = card(localText(step.title), (i + 1) + " · " + date(step.y), placeAt(step), () => route(s, i));
      item.dataset.step = step.id;
      if (step.id === current?.id) item.setAttribute("aria-current", "step");
      $("journeyResults").append(item);
    }
  }
  async function browse(next = "stories") {
    mode = next;
    const ticket = ++turn;
    heading();
    library.loading();
    library.open();
    try {
      if (mode === "empires") await Promise.all([livingData.load("stories"), livingData.load("empires")]);
      else await livingEvents.load();
    } catch {
      if (dialog.open && ticket === turn) library.failed("journeyRetry", () => browse(mode));
      return;
    }
    if (!dialog.open || ticket !== turn) return;
    if (mode === "surprise") {
      surprise ??= journeyCore.surprises(stories);
      dialog.close();
      return route(surprise());
    }
    if (typeof mode === "object") itinerary(mode);
    else list("");
  }
  $("journeyOpen").onclick = () => browse();
  $("journeySurprise").onclick = () => browse("surprise");
  $("journeyResume").onclick = () => guided(recent);
  $("empireOpen").onclick = () => browse("empires");

  // Position a focused stop in the visible map, excluding the side panel,
  // phone sheet and timeline. Manual pan and zoom keep the usual map rules.
  function position(e) {
    const { x: u, y: v, width } = focusArea();
    zoom = clamp(clamp(width / (innerHeight <= 520 ? 27 : 33), 10, 32) / base, 0.45, 48);
    scale = zoom * base;
    cx = e.x - (u - W / 2) / scale;
    cz = e.z - (v - mid) / scale;
    adjust("event:" + e.id);
  }
  function recenter() {
    if (current && !panel.hidden && focusedPlaceId === "event:" + current.id) position(current);
  }
  function scrollAction() {
    const read = $("journeyRead"), button = $("journeyScroll");
    if (!read || !button) return;
    const remaining = read.scrollHeight - read.clientHeight;
    const up = read.scrollTop >= remaining - 1, direction = up ? "up" : "down";
    button.hidden = remaining <= 1;
    if (button.dataset.direction === direction) return;
    button.dataset.direction = direction;
    button.title = t(up ? "Back to top" : "Read more");
    button.setAttribute("aria-label", button.title);
    icon(button, direction);
  }
  const readingSize = new ResizeObserver(() => requestAnimationFrame(scrollAction));
  function dates(e) {
    const element = $("eventDate");
    if (!exploration.ready()) {
      const pending = map.getAttribute("aria-busy") === "true";
      element.textContent = pending ? t("Loading {0} map…", date(snapshot(years, e.y))) : t("Map unavailable");
      if (!pending) {
        const button = document.createElement("button");
        button.id = "journeyRetryMap";
        button.textContent = t("Retry");
        button.onclick = () => guided(e);
        element.append(" ", button);
      }
      return;
    }
    const info = boundaryInfo(e.y, shown, 0);
    element.innerHTML = esc(t(e.y === shown ? "Map" : "Earlier map")) + " · " +
      esc(info.when) + " · " + link(info.link, info.source);
  }
  function show(e) {
    panel.hidden = false;
    const s = e.story, i = s.steps.indexOf(e.scene), last = i === s.steps.length - 1;
    if (current === e && content.lang === language) {
      dates(e);
      scrollAction();
      recenter();
      return;
    }
    current = recent = e;
    translate();
    content.lang = language;
    content.dataset.journey = s.id;
    content.dataset.event = e.id;
    panel.setAttribute("aria-label", t("Guided journeys"));
    close.setAttribute("aria-label", t("Exit journey"));
    close.title = t("Exit journey");
    content.innerHTML = `<div id="journeyRead" tabindex="0" role="region" aria-label="${t("Journey account")}">
      <div class="chapterName">${esc(label(s))}</div>
      <small>${esc(date(e.y))} · <bdi>${esc(placeAt(e.scene))}</bdi></small>
      <h2 tabindex="-1">${esc(eventGuide.title(e))}</h2>
      <p id="eventDate" class="meta" role="status"></p>
      <p class="scene">${esc(localText(e.scene.body))}</p>
      <p class="meta">${eventGuide.references(e)}</p>
      <div class="storyLinks"><button id="journeyEvent">${t("Event details")}</button>
        ${s.empire ? '<button id="journeyEmpire" aria-haspopup="dialog"></button>' : ""}
        <button id="journeyLocate">${t("Locate stop")}</button>
      </div>
      <p class="meta">${t("Approximate location")} · ${esc(locationHistory.coordinates(e.x, e.z))}</p>
      ${last ? '<button id="journeyRelated"></button>' : ""}
    </div>
    <div id="journeyNav">
      <button id="journeyPrev" aria-label="${t("Previous stop")}" title="${t("Previous stop")}"></button>
      <button id="journeyRoute" aria-haspopup="dialog" aria-controls="journeyBrowser"
        title="${t("Journey stops")}">${esc(stopLabel(s, i))}</button>
      <button id="journeyScroll" aria-controls="journeyRead" hidden></button>
      <button id="journeyQuiz" aria-haspopup="dialog">${t("Quiz")}</button>
      <button id="journeyNext" aria-label="${t("Next stop")}" title="${t("Next stop")}"></button>
    </div>`;
    dates(e);
    icon($("journeyPrev"), "left");
    icon($("journeyNext"), "right");
    $("journeyPrev").disabled = !i;
    $("journeyNext").disabled = last;
    $("journeyPrev").onclick = () => route(s, i - 1);
    $("journeyNext").onclick = () => route(s, i + 1);
    $(last ? "journeyQuiz" : "journeyNext").className = "action";
    $("journeyRoute").onclick = () => browse(s);
    $("journeyQuiz").onclick = () => journeyQuiz.open(s);
    $("journeyEvent").onclick = () => livingEvents.open(e.id);
    $("journeyLocate").onclick = () => {
      stop();
      comparison.end();
      exploration.stopInspect();
      locationHistory.cancelPick();
      position(e);
      map.focus({ preventScroll: true });
    };
    const read = $("journeyRead"), scroll = $("journeyScroll");
    read.onscroll = scrollAction;
    scroll.onclick = () => {
      read.scrollTop = scroll.dataset.direction === "up" ? 0 : read.scrollTop + Math.max(1, read.clientHeight - 28);
      scrollAction();
    };
    readingSize.disconnect();
    readingSize.observe(read);
    if (s.empire) {
      $("journeyEmpire").textContent = t("Profile · {0}", journeyCore.empireName(s.empire));
      $("journeyEmpire").onclick = () => empireViewer.openName(s.empire);
    }
    if (last) {
      const next = journeyCore.related(s, stories);
      $("journeyRelated").textContent = t("Nearby in time · {0}", label(next));
      $("journeyRelated").onclick = () => route(next);
    }
    panel.scrollTop = 0;
    scrollAction();
    recenter();
  }
  function enter() {
    const heading = content.querySelector("h2");
    heading.focus({ preventScroll: true });
  }
  function offer(e) {
    const action = document.createElement("button");
    action.id = "eventJourney";
    action.textContent = t("Follow this journey");
    action.onclick = () => guided(e);
    $("eventBack").after(action);
  }
  function clear() {
    current = null;
    readingSize.disconnect();
    delete content.dataset.journey;
    content.removeAttribute("lang");
    panel.setAttribute("aria-label", t("Place profile"));
    close.setAttribute("aria-label", t("Close place"));
    close.removeAttribute("title");
  }
  translate();
  document.addEventListener("atlas-language", () => {
    translate();
    if (dialog.open) {
      heading();
      if ($("journeyResults")) {
        if (typeof mode === "object") itinerary(mode);
        else list($("journeySearch").value);
      } else if ($("journeyRetry")) library.failed("journeyRetry", () => browse(mode));
      else library.loading();
    }
  });
  livingEvents.installGuide({ show, position, offer, enter, clear });
  return { browse, open: async (id) => {
    await livingEvents.load();
    const e = livingEvents.get(id);
    return e?.scene ? guided(e) : false;
  } };
})();
