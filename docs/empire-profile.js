"use strict";

const empireViewer = (() => {
  const box = journeyDialog("empire", "empireProfile"), { main, dialog } = box,
    name = (e) => journeyCore.empireName(e.name), caption = journeyCore.subject;
  let current, ticket = 0;
  const range = ({ from, to }) => from === to ? date(from) : date(from) + " – " + date(to);
  const active = () => dialog.open && current?.windows;
  function heading() {
    box.heading(t("Historical profile"), "Empires through time", () => {
      dialog.close();
      journeys.browse("empires");
    });
  }
  function facts(empire) {
    const reading = (key) => eventGuide.reading(storyrefs[key], caption(key));
    const rows = [
      ["Capitals and seats", empire.seats], ["Rulers and leaders", empire.people],
      ["Wars and conflicts", empire.conflicts], ["Related states before", empire.before],
      ["Later states and associations", empire.after],
    ];
    const links = rows.map(([title, keys]) => {
      const text = keys.length ? keys.map(reading).join(language === "ar" ? "، " : ", ") :
        t("Itinerant court. No single capital.");
      return `<dt>${t(title)}</dt><dd>${text}</dd>`;
    });
    const related = empires.filter((s) => [...empire.before, ...empire.after].includes(s.ref));
    return `<div id="empireFacts">
      <h3>${t("People and places")}</h3>
      <p class="meta">${t("Selected examples span different periods. The links do not establish legal succession.")}</p>
      ${reading(empire.ref)}
      <dl>${links.join("")}</dl>
      ${empire.name === "Mali Empire" ?
        link("https://journals.openedition.org/palethnologie/pdf/6320#page=5", t("Evidence for the proposed site")) : ""}
      ${related.length ? '<h3>' + t("Related profiles") + '</h3><div class="storyLinks">' +
        related.map((e) => `<button data-related="${empires.indexOf(e) + 1}">${esc(name(e))}</button>`).join("") + "</div>" : ""}
    </div>`;
  }
  function credits(data) {
    return `<div class="meta empireCredits">
      <p class="meta">${t("Source entry")} · <bdi lang="en">${esc(data.source)}</bdi></p>
      ${link("credits/sources.txt", t("Data credits"))} ·
      ${link("https://doi.org/10.1038/s41597-025-04516-9", "Cliopatria v0.2.2 · Seshat · Bennett et al. (2025)")} ·
      ${link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0")}
      <p class="meta">${t("Selected intervals. Outlines simplified and rounded to 0.01°. Areas come from the source.")}</p>
      ${link("https://www.naturalearthdata.com/", "Natural Earth")} · ${t("Public domain")}
    </div>`;
  }
  function redraw() {
    if (!active()) return;
    const { item, view, fit } = current;
    if (item.path) view.draw($("empireMap"), item.path, fit);
    $("empireCoast").hidden = !!coast || loadingCoast || !item.path;
  }
  const resize = new ResizeObserver(redraw);
  document.addEventListener("atlas-coast", redraw);
  terrain.addEventListener("load", redraw);

  function syncLink() {
    if (!active()) return;
    const link = exploration.shareURL(), field = $("empireURL"), share = $("empireShare");
    if (field.value !== link) field.value = link;
    share.disabled = !link;
    share.title = link ? "" : t("Wait for a map or select the year again.");
    const label = t($("story").dataset.journey ? "Back to journey" : "Back to map");
    if ($("empireReturn").textContent !== label) $("empireReturn").textContent = label;
  }
  function choose(y) {
    const { windows, data } = current, j = windows.findIndex((v) => y >= v.from && y <= v.to);
    if (j < 0) return;
    const item = windows[j], gap = item.index === null;
    current.y = y;
    current.item = item;
    $("empireInterval").value = j;
    $("empirePrev").disabled = j === 0;
    $("empireNext").disabled = j === windows.length - 1;
    const slider = $("empireYear");
    slider.value = journeyCore.ordinal(y) - journeyCore.ordinal(windows[0].from);
    slider.setAttribute("aria-valuetext", date(y));
    $("empireSelected").textContent = date(y);
    $("empireCursor").style.left = 100 * (+slider.value + 0.5) / (+slider.max + 1) + "%";
    $("empireArea").textContent = range(item) + " · " + (gap ? t("No observation") :
      t("Approximate mapped area of {0} km²", item.area.toLocaleString(language)));
    $("empireMap").hidden = gap;
    $("empireMap").setAttribute("aria-label", name(current.empire) + " · " + $("empireArea").textContent);
    $("empireMissing").hidden = !gap;
    $("empireJump").disabled = gap;
    $("empireJump").textContent = t("Open atlas · {0}", date(y));
    $("empireFit").disabled = gap;
    const info = boundaryInfo(y, snapshot(years, y), 0);
    $("empireMapDate").textContent = gap ? "" : t("Atlas borders · {0}", info.when) + " · " + info.source;
    const components = data.components?.[item.index] || [];
    $("empireComponents").hidden = !components.length;
    $("empireComponents").innerHTML = components.length ? t("Mapped components") + " · " +
      components.map((key) => '<bdi lang="en">' + esc(key) + "</bdi>").join(" · ") : "";
    redraw();
    exploration.changed();
    syncLink();
  }

  function jump() {
    const { view, item, y } = current;
    if (!item.path) return;
    const [west, north, east, south] = view.bounds(item.path);
    dialog.close();
    comparison.end();
    exploration.stopInspect();
    locationHistory.cancelPick();
    dismissPlace();
    zoom = clamp(Math.min((W - 74) / (east - west), (H - 165) / (south - north)) * 0.84 / base, 0.01, 48);
    scale = zoom * base;
    cx = (west + east) / 2;
    cz = (north + south) / 2;
    adjust();
    setYear(y);
    map.focus({ preventScroll: true });
  }
  function render() {
    const { data, empire, windows, fit, y } = current;
    const outside = year < windows[0].from || year > windows.at(-1).to;
    main.innerHTML = `<h3 id="empireName">${esc(name(empire))}</h3>
      <p class="meta">${t("Mapped areas may cover only part of the territory. The first and last records do not establish when a state began or ended.")}</p>
      ${empire.name === "British Empire" ? '<p class="empireWarning">' +
        t("This series covers selected dependencies of the British Empire.") + "</p>" : ""}
      ${outside ? '<p class="empireWarning">' + esc(t("The atlas year {0} falls outside this series.", date(year))) + "</p>" : ""}
      <div class="empireColumns"><div class="empireVisual">
        <div class="empireDates" dir="ltr">
          <button id="empirePrev" aria-label="${t("Previous interval")}"></button>
          <select id="empireInterval" dir="${document.documentElement.dir}" aria-label="${t("Source interval")}"></select>
          <button id="empireNext" aria-label="${t("Next interval")}"></button>
        </div>
        <p id="empireArea" role="status"></p>
        <canvas id="empireMap" role="img" dir="ltr"></canvas>
        <p id="empireMissing">${t("No outline or area is available for this interval.")}</p>
        <button id="empireCoast" hidden>${t("Coastline unavailable. Retry")}</button>
        <label class="empireFit"><input type="checkbox" id="empireFit">${t("Fit each outline")}</label>
        <p class="meta">${t("Modern coastline for orientation. Turn off fitting to keep the same scale.")}</p>
        ${empireChart(windows)}
        <p class="meta" id="empireComponents"></p>
        <button class="action" id="empireJump"></button>
        <p class="meta" id="empireMapDate"></p>
      </div>${facts(empire)}</div>
      ${credits(data)}
      <div class="empireActions"><button id="empireReturn"></button>
        <button id="empireShare" aria-expanded="false" aria-controls="empireURL">${t("Profile link")}</button>
        <input id="empireURL" readonly dir="ltr" hidden aria-label="${t("Profile link")}"></div>`;
    icon($("empirePrev"), "left");
    icon($("empireNext"), "right");
    for (const [i, entry] of windows.entries()) {
      const option = new Option(range(entry) + (entry.index === null ? " · " + t("No observation") : ""), i);
      if (entry.index === null) option.dataset.gap = "true";
      $("empireInterval").append(option);
    }
    $("empireInterval").onchange = (e) => choose(windows[e.target.value].from);
    $("empirePrev").onclick = () => choose(windows[+$("empireInterval").value - 1].from);
    $("empireNext").onclick = () => choose(windows[+$("empireInterval").value + 1].from);
    $("empireYear").oninput = (e) => choose(ruler.step(windows[0].from, Number(e.target.value)));
    $("empireFit").checked = fit;
    $("empireFit").onchange = (e) => {
      current.fit = e.target.checked;
      redraw();
      exploration.changed();
      syncLink();
    };
    $("empireCoast").onclick = () => { ensureCoast(); redraw(); };
    $("empireJump").onclick = jump;
    $("empireReturn").onclick = () => dialog.close();
    $("empireShare").onclick = () => {
      const field = $("empireURL");
      syncLink();
      field.hidden = !field.hidden;
      $("empireShare").setAttribute("aria-expanded", String(!field.hidden));
      if (!field.hidden) { field.focus(); field.select(); }
    };
    $("empireURL").onclick = (e) => e.target.select();
    for (const button of main.querySelectorAll("[data-related]"))
      button.onclick = () => open(+button.dataset.related, current.y);
    resize.disconnect();
    resize.observe($("empireMap"));
    ensureCoast();
    choose(y);
  }

  async function open(which, date = year, fit = true) {
    const turn = ++ticket;
    current = { which, y: date, fit };
    resize.disconnect();
    heading();
    box.loading();
    box.open();
    try {
      await Promise.all([livingData.load("empires"), livingData.load("stories")]);
      if (turn !== ticket || !dialog.open) return;
      const id = typeof which === "string" ? empires.findIndex((e) => e.name === which) + 1 : which;
      const data = await empireSeries.load(id);
      if (turn !== ticket || !dialog.open) return;
      const windows = journeyCore.intervals(data);
      current = { id, data, windows, empire: empires[id - 1], fit, view: empireMap(data),
        y: clamp(date, windows[0].from, windows.at(-1).to) };
    } catch {
      if (turn === ticket && dialog.open) box.failed("empireRetry", () => open(which, date, fit));
      return;
    }
    render();
  }
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    ticket++;
    resize.disconnect();
    main.replaceChildren();
    current = null;
    exploration.changed();
  });
  document.addEventListener("atlas-language", () => {
    if (!dialog.open) return;
    heading();
    if (active()) render();
    else if ($("empireRetry")) box.failed("empireRetry", () => open(current.which, current.y, current.fit));
    else box.loading();
  });
  // The underlying stop can finish loading and recenter after the map.
  document.addEventListener("atlas-draw", syncLink);
  exploration.register({
    capture(view) {
      const extra = { ...view.extra };
      delete extra.empire;
      if (dialog.open && current && Number.isInteger(current.id || current.which))
        extra.empire = (current.id || current.which) + "," + current.y + (current.fit ? "" : ",0");
      if (Object.keys(extra).length) view.extra = extra;
      else delete view.extra;
    },
    restore(view) {
      const value = view.extra?.empire;
      if (!/^[1-9]\d?,-?[1-9]\d{0,3}(?:,0)?$/.test(value)) return;
      const [id, y, fit] = value.split(",").map(Number);
      if (id <= 32 && y >= -5000 && y <= 2022) open(id, y, fit !== 0);
    },
  });
  return { open, openName: open, name, caption };
})();
