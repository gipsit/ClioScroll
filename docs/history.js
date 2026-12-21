"use strict";

// Local script fallback for extracted atlases and browsers with workers disabled.
// Keep only active requests. A stale version can never satisfy a newer index.
const tileRequests = new Map();
function receiveHistory(id, version, pack) {
  tileRequests.get(id + ":" + version)?.(pack);
}
function localHistoryTile(id, version, signal) {
  const key = id + ":" + version;
  return new Promise((resolve, reject) => {
    const tag = document.createElement("script");
    function finish(pack) {
      clearTimeout(timeout);
      signal.removeEventListener("abort", fail);
      tag.onload = tag.onerror = null;
      tag.remove();
      tileRequests.delete(key);
      if (pack) resolve(pack);
      else reject(Error("History tile unavailable"));
    }
    const fail = () => finish(null), timeout = setTimeout(fail, 15000);
    signal.addEventListener("abort", fail, { once: true });
    tileRequests.set(key, finish);
    tag.src = "history/" + id + ".js?v=" + version;
    tag.onload = tag.onerror = fail;
    document.head.append(tag);
  });
}

locationHistory = (() => {
  const dialog = $("historyDialog"), progress = $("historyProgress"), host = $("historyRows"),
    prompt = $("pointPrompt"), retry = $("historyRetry"), message = $("historyStatus");
  let lastPoint, job, marker;
  const picking = () => !prompt.hidden;
  const coordinates = (x, z) => t("Lat. {0}° · Lon. {1}°", (-z).toFixed(4), x.toFixed(4));
  const pointFor = (p) => marker?.id === p.id && marker?.year === year ? marker : null;

  function cancelJob() {
    if (!job) return;
    job.controller.abort();
    job.worker?.terminate();
    clearTimeout(job.timeout);
    job = null;
  }
  function cancelPick() {
    if (!picking()) return;
    prompt.hidden = true;
    map.style.cursor = "";
    schedule();
  }
  function choosePoint() {
    stop();
    exploration.close();
    dialog.close();
    exploration.stopInspect();
    cancelJob();
    dismissPlace();
    prompt.hidden = false;
    map.style.cursor = "crosshair";
    $("tip").hidden = true;
    map.focus();
    schedule();
  }
  function trace(u, v) {
    cancelPick();
    open(...invert(u, v));
  }

  function jump(record) {
    dialog.close();
    cancelJob();
    comparison.end();
    dismissPlace();
    const { x, z } = lastPoint, hasEntry = record.row != null;
    const id = hasEntry ? regionId(record.year, record.row) : "";
    marker = { x, z, year: record.year, id };
    // The point may be very far from its territory's label. Keep this place on screen.
    if (hasEntry) target = { id, focus: true, year: record.year };
    else {
      zoom = clamp(12 / base, 0.45, 48);
      scale = base * zoom;
      cx = x;
      cz = z;
      adjust();
    }
    setYear(record.year);
    map.focus();
  }
  function groupName(entry) {
    return entry.missing ? t("History unavailable") : entry.name === null ? t("No boundary record here")
      : entry.name ? regionName(entry.name) : t("Unnamed area");
  }
  function dateButton(record) {
    const button = document.createElement("button");
    button.dataset.year = record.year;
    button.textContent = boundaryInfo(record.year, record.year, 0).when;
    button.onclick = () => jump(record);
    return button;
  }
  function addGroup(group) {
    const first = group[0], many = group.length > 1,
      source = boundaryInfo(first.year, first.year, 0).source.split(" · ")[0],
      title = document.createElement(many ? "summary" : "button"),
      row = document.createElement(many ? "details" : "div");
    const name = document.createElement("bdi"), sub = document.createElement("small");
    name.textContent = groupName(first);
    sub.textContent = many
      ? [date(first.year) + " – " + date(group.at(-1).year), source, t("Observations") + " · " + group.length].join(" · ")
      : boundaryInfo(first.year, first.year, 0).when + " · " + source;
    title.append(name, sub);
    row.className = first.missing ? "incomplete" : first.name ? "named" : "gap";
    row.append(title);
    if (many) {
      const list = document.createElement("div");
      list.className = "historyDates";
      for (const record of group) list.append(dateButton(record));
      row.append(list);
    } else {
      title.dataset.year = first.year;
      title.onclick = () => jump(first);
    }
    host.append(row);
  }
  function show(entries) {
    progress.hidden = true;
    const groups = [], missing = entries.filter((r) => r.missing).length,
      names = entries.filter((r) => r.name).length;
    for (const item of entries) {
      const prior = groups.at(-1)?.[0];
      if (!prior || prior.source !== item.source || prior.name !== item.name || prior.missing !== item.missing)
        groups.push([]);
      groups.at(-1).push(item);
    }
    host.replaceChildren();
    host.scrollTop = 0;
    for (const group of groups) addGroup(group);
    message.textContent = missing ? t("{0} maps unavailable. Retry to complete the list.", missing)
      : names ? t("{0} maps · {1} named records", entries.length, names)
        : t("No named territory at this point.");
    retry.hidden = !missing;
  }

  function open(x, z) {
    stop();
    exploration.close();
    cancelPick();
    cancelJob();
    host.replaceChildren();
    retry.hidden = progress.hidden = true;
    $("historyCoordinates").textContent = coordinates(x, z);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    if (!pointIndex.tile(x, z)) {
      message.textContent = t("Outside the mapped area. Choose a different point.");
      return;
    }
    lastPoint = { x, z };
    $("recentPoint").hidden = false;
    const current = job = { controller: new AbortController() };
    const active = () => job === current && dialog.open;
    function update(completed, total) {
      if (!active()) return;
      progress.hidden = false;
      progress.max = total;
      progress.value = completed;
      message.textContent = t("{0} of {1} maps checked", completed, total);
    }
    function complete(result) {
      if (!active() || !result) return;
      cancelJob();
      show(result);
    }
    async function fallback() {
      if (!active()) return;
      current.worker?.terminate();
      clearTimeout(current.timeout);
      const { signal } = current.controller;
      await pointIndex.query(historyIndex, x, z, (id, version) => localHistoryTile(id, version, signal),
        update, () => !active()).then(complete);
    }
    update(0, years.length);
    if (location.protocol === "file:" || !window.Worker) return fallback();
    try {
      const worker = current.worker = new Worker("history-worker.js?v=7");
      worker.onmessage = ({ data }) => {
        if (data.rows) complete(data.rows);
        else update(data.completed, data.total);
      };
      worker.onerror = (e) => { e.preventDefault(); fallback(); };
      current.timeout = setTimeout(fallback, 20000);
      worker.postMessage({ index: historyIndex, x, z });
    } catch { fallback(); }
  }

  function drawPin() {
    if (!picking() && (!marker || marker.year !== year || !exploration.ready())) return;
    const [u, v] = picking() ? [W / 2, mid] : project(marker.x, marker.z);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.beginPath();
    ctx.arc(u, v, 8, 0, 2 * Math.PI);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.moveTo(u + dx * 10, v + dz * 10);
      ctx.lineTo(u + dx * 16, v + dz * 16);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#132435";
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffe6a6";
    ctx.stroke();
    ctx.restore();
  }
  document.addEventListener("atlas-draw", drawPin);
  document.addEventListener("atlas-dismiss", () => { marker = null; });
  document.addEventListener("atlas-map", () => {
    if (marker && marker.year !== year) marker = null;
  });
  document.addEventListener("atlas-place", () => {
    if (selected?.id !== marker?.id) marker = null;
    cancelPick();
  });
  dialog.addEventListener("close", () => { if (!dialog.open) cancelJob(); });
  $("pickPoint").onclick = $("anotherPoint").onclick = choosePoint;
  $("stopPoint").onclick = () => { cancelPick(); map.focus(); };
  $("queryCenter").onclick = () => trace(W / 2, mid);
  retry.onclick = $("recentPoint").onclick = () => open(lastPoint.x, lastPoint.z);
  exploration.register({
    open: cancelPick,
    capture(view) {
      const extra = { ...view.extra };
      delete extra.history;
      if (marker && marker.year === year) extra.history = marker.x.toFixed(8) + "," + marker.z.toFixed(8);
      if (Object.keys(extra).length) view.extra = extra;
      else delete view.extra;
    },
    restore(view) {
      cancelJob();
      cancelPick();
      marker = null;
      const coords = view.extra?.history;
      if (!coords || !/^-?\d{1,3}(?:\.\d{1,8})?,-?\d{1,2}(?:\.\d{1,8})?$/.test(coords)) return;
      const [x, z] = coords.split(",").map(Number);
      if (pointIndex.tile(x, z)) {
        marker = { x, z, year: view.year, id: view.id };
        if (selectionFocused() && selected.id === marker.id) positionPlace(selected);
        lastPoint = { x, z };
        $("recentPoint").hidden = false;
      }
    },
    credits() { return marker ? [t("History at a point") + " · " + coordinates(marker.x, marker.z)] : []; },
  });
  return { picking, trace, cancelPick, open, coordinates, pointFor };
})();
