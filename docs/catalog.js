"use strict";

// A single accessible browser for the two large local catalogs. Only one page
// of rows or thumbnails is ever mounted. Dates remain inclusive on both ends.
function installCatalog(key, title, glyph, config) {
  const prefix = (part) => key + part, get = (part) => $(prefix(part)),
    launch = exploration.addSection(prefix("Section"), title, glyph),
    dialog = document.createElement("dialog"),
    perPage = key === "event" ? 12 : 8;
  dialog.id = prefix("Browser");
  dialog.className = "catalog";
  dialog.setAttribute("aria-labelledby", prefix("Heading"));
  document.body.append(dialog);
  const id = (part) => 'id="' + prefix(part) + '"';
  const dates = (part, label) => `<div class="catalogDate">
    <label for="${prefix(part)}" data-label="${label}"></label>
    <input ${id(part)} type="number" min="1" max="5000" inputmode="numeric" required>
    <select ${id(part + "Era")}><option value="BCE"></option><option value="CE"></option></select>
  </div>`;
  const select = (part, label) => `<label><span data-label="${label}"></span><select ${id(part)}></select></label>`;
  dialog.innerHTML = `<div class="catalogHeading">
    <button ${id("Explore")}></button><h2 ${id("Heading")}></h2>
    <button class="close" ${id("Close")}></button>
  </div>
  <div class="catalogMain">
    <div class="catalogFilters">
      <input type="search" ${id("Search")} maxlength="120" dir="auto" autocomplete="off">
      ${select("Kind", "Category")}${select("Region", "Region")}${select("Period", "Dates")}
      <div class="catalogRange" ${id("Range")} hidden>${dates("Start", "Start")}${dates("End", "End")}</div>
    </div>
    <div ${id("Options")}></div>
    <div class="catalogCount"><span role="status" ${id("Status")}></span>
      <button ${id("Reset")} data-label="Reset filters"></button></div>
    <button ${id("Retry")} data-label="Retry" hidden></button>
    <p ${id("Empty")} hidden></p>
    <div class="catalogResults" ${id("Results")}></div>
    <div class="catalogPages" ${id("Pages")} hidden>
      <button ${id("Prev")} data-label="Previous page"></button>
      <span ${id("Page")}></span>
      <button ${id("Next")} data-label="Next page"></button>
    </div>
    <div class="catalogCredits meta"></div>
  </div>`;
  launch.innerHTML = `<p class="meta" data-label="${config.summary}"></p>
    <button class="action" ${id("Open")} aria-haspopup="dialog" data-label="${config.action}"></button>`;
  get("Open").onclick = () => open();
  icon(get("Close"), "close");
  icon(get("Explore"), "explore");
  const search = get("Search"), kind = get("Kind"), region = get("Region"), period = get("Period"),
    empty = get("Empty"), results = get("Results"), status = get("Status"), retry = get("Retry");
  const criteria = () => ({ kind: kind.value, region: region.value });
  let data, page = 0, items = [], restoreFocus, limited;
  function options(el, choices) {
    const before = el.value;
    el.replaceChildren(...Object.entries(choices).map(([id, label]) => new Option(t(label), id)));
    if (Object.hasOwn(choices, before)) el.value = before;
  }
  function translate() {
    for (const host of [launch, dialog])
      for (const node of host.querySelectorAll("[data-label]")) node.textContent = t(node.dataset.label);
    get("Heading").textContent = t(title);
    get("Close").setAttribute("aria-label", t("Close"));
    get("Explore").setAttribute("aria-label", t("Back to Explore"));
    search.placeholder = t(config.search);
    search.setAttribute("aria-label", search.placeholder);
    for (const part of ["Start", "End"]) {
      const el = get(part + "Era");
      for (const option of el.options) option.textContent = t(option.value);
      el.setAttribute("aria-label", t(part === "Start" ? "Start era" : "End era"));
    }
    options(kind, config.kinds);
    options(region, config.regions);
    options(period, { all: "All dates", now: t("At {0}", date(year)), range: "Date range" });
    dialog.querySelector(".catalogCredits").innerHTML = config.credits();
    if (dialog.open && data) render();
  }
  document.addEventListener("atlas-language", translate);
  translate();
  function range() {
    if (period.value === "all") return [years[0], last];
    if (period.value === "now") return [year, year];
    if (!get("Start").validity.valid || !get("End").validity.valid) return null;
    const from = signedYear(prefix("Start")), to = signedYear(prefix("End"));
    return [from, to].every((v) => Number.isInteger(v) && v >= years[0] && v <= last && v !== 0)
      && from <= to ? [from, to] : null;
  }
  function showPage(focus) {
    const pages = Math.ceil(items.length / perPage);
    page = clamp(page, 0, Math.max(0, pages - 1));
    get("Pages").hidden = pages <= 1;
    get("Page").textContent = t("{0} of {1}", page + 1, pages);
    get("Prev").disabled = page === 0;
    get("Next").disabled = page + 1 >= pages;
    results.replaceChildren(...items.slice(page * perPage, (page + 1) * perPage).map(config.card));
    if (focus) results.querySelector("button")?.focus();
  }
  function render() {
    get("Range").hidden = period.value !== "range";
    if (!data) return;
    const bounds = range(), q = norm(search.value), filters = criteria();
    // A selected event remains visible even when another category is
    // enabled. Offer every record at the marker until a filter changes.
    items = limited || (bounds ? config.filter(data, bounds, q, filters) : []);
    status.textContent = t(limited ? "{0} events at this marker" : "{0} results", items.length.toLocaleString(language));
    empty.hidden = !!items.length;
    empty.textContent = t(!bounds ? "Choose valid dates in chronological order." :
      "No matches. Try a different spelling or reset the filters.");
    showPage(false);
  }
  function reset() {
    kind.value = region.value = period.value = "all";
    writeYear(prefix("Start"), Math.max(years[0], year < 0 ? year - 50 : year > 50 ? year - 50 : year - 51));
    writeYear(prefix("End"), Math.min(last, year > 0 ? year + 50 : year < -50 ? year + 50 : year + 51));
    limited = null;
    search.value = "";
    page = 0;
    render();
  }
  function onChange(e) {
    if (e.target.closest(".catalogFilters")) {
      limited = null;
      page = 0;
      render();
      config.changed?.(criteria());
    }
  }
  dialog.addEventListener("input", onChange);
  get("Prev").onclick = () => { page--; showPage(true); };
  get("Next").onclick = () => { page++; showPage(true); };
  get("Reset").onclick = () => { reset(); config.changed?.(criteria()); search.focus(); };
  get("Close").onclick = () => dialog.close();
  get("Explore").onclick = () => { dialog.close(); exploration.open(prefix("Section")); };
  dialog.addEventListener("close", () => {
    if (dialog.open || document.querySelector("dialog[open]")) return;
    if (restoreFocus?.isConnected && restoreFocus.getClientRects().length) restoreFocus.focus({ preventScroll: true });
    else map.focus({ preventScroll: true });
  });
  reset();

  async function load() {
    retry.hidden = true;
    if (!data) {
      status.textContent = t("Loading the catalog…");
      try { data = await config.load(); }
      catch {
        status.textContent = t("Catalog unavailable.");
        retry.hidden = false;
        return;
      }
    }
    render();
  }
  retry.onclick = load;
  function open({ resetFilters, query, category, area, current, subset } = {}) {
    stop();
    restoreFocus = $("explorer").open ? $("explore") : document.activeElement;
    exploration.close();
    layers(false);
    hideSearch();
    translate();
    if (resetFilters || current) reset();
    if (subset) {
      search.value = "";
      period.value = "now";
      page = 0;
    }
    if (query !== undefined) search.value = query;
    if (category) kind.value = category;
    if (area) region.value = area;
    if (current) period.value = "now";
    limited = subset || null;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    get("Close").focus({ preventScroll: true });
    load();
  }
  return { open, close: () => dialog.close(), criteria, get, launch, reset };
}
