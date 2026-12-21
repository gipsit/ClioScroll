"use strict";

// A script delivers its data only to the request that inserted it. Old
// scripts can still execute after a network timeout or a newer selection.
const empireSeries = (() => {
  const jobs = new Map(), cache = new Map();
  function receive(id, data) {
    const job = jobs.get(id);
    if (!job || job.tag !== document.currentScript) return;
    try {
      if (journeyCore.validSeries(data, empires[id - 1].name)) job.value = data;
    } catch { /* The load handler rejects incomplete records. */ }
  }
  function load(id) {
    if (!Number.isInteger(id) || id < 1 || id > empires.length) return Promise.reject(Error("Unknown profile"));
    if (cache.has(id)) return Promise.resolve(cache.get(id));
    if (jobs.has(id)) return jobs.get(id).promise;
    const tag = document.createElement("script"), job = { tag };
    jobs.set(id, job);
    job.promise = new Promise((resolve, reject) => {
      function finish(ok) {
        clearTimeout(timeout);
        tag.onload = tag.onerror = null;
        tag.remove();
        jobs.delete(id);
        if (!ok || !job.value) return reject(Error("Unavailable empire series"));
        cache.set(id, job.value);
        if (cache.size > 3) cache.delete(cache.keys().next().value);
        resolve(job.value);
      }
      const timeout = setTimeout(() => finish(false), 20000);
      tag.onload = () => finish(true);
      tag.onerror = () => finish(false);
      tag.src = "evolution/" + id + ".js?v=8";
      document.head.append(tag);
    });
    return job.promise;
  }
  return { receive, load };
})();

// This inset has its own geography and source dates. A fixed frame can be
// used for comparing intervals, or a close view for very small outlines.
function empireMap(data) {
  const boxes = new Map();
  let all;
  function bounds(path) {
    if (!boxes.has(path)) boxes.set(path, journeyCore.bounds(path));
    return boxes.get(path);
  }
  function extent(path, fit) {
    if (fit) return bounds(path);
    if (!all) {
      const entries = data.paths.map(bounds);
      all = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...entries.map((box) => box[i])));
    }
    return all;
  }
  function draw(canvas, path, fit) {
    const [west, north, east, south] = extent(path, fit),
      w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const s = 0.86 * Math.min(w / (east - west), h / (south - north)),
      ctx = canvas.getContext("2d"), theme = mapThemes[mapTheme];
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    ctx.fillStyle = theme.sea;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2 - (west + east) / 2 * s, h / 2 - (north + south) / 2 * s);
    ctx.scale(s, s);
    if (coast) {
      ctx.fillStyle = theme.neutral;
      ctx.fill(coast, "evenodd");
    }
    if (terrain.naturalWidth && s < 52) {
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.48;
      ctx.drawImage(terrain, 0, 0, terrain.width, terrain.height * 5 / 6, -180, -90, 360, 150);
      ctx.restore();
    }
    const shape = new Path2D(path);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0a1827";
    ctx.lineWidth = 3.4 / s;
    ctx.stroke(shape);
    ctx.fillStyle = mapTheme === "night" ? "#8fe7da" : "#ffcd6e";
    ctx.fill(shape, "evenodd");
    ctx.strokeStyle = "#fff0b8";
    ctx.lineWidth = 1.35 / s;
    ctx.stroke(shape);
  }
  return { draw, bounds };
}

function empireChart(windows) {
  const total = windows.at(-1).x + windows.at(-1).width;
  const max = Math.max(...windows.map((w) => w.area));
  // The unpainted portion below the axis is always zero. Hatch unavailable
  // windows across the full height so that missing data cannot look like zero.
  const bars = windows.map((w) => {
    const height = w.area === null ? 100 : 100 * w.area / max;
    return `<rect x="${w.x}" width="${w.width}" height="${height}" y="${100 - height}"
      fill="${w.area === null ? "url(#missingYears)" : "currentColor"}"></rect>`;
  });
  return `<div class="meta empireScale"><span>${esc(t("Mapped area · 0 to {0} km²", max.toLocaleString(language)))}</span>
      <bdi id="empireSelected"></bdi></div>
    <div id="empireChart" dir="ltr">
      <svg viewBox="0 0 ${total} 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><pattern id="missingYears" width="${total / 45}" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 16 L${total / 45} 0" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
        </pattern></defs>${bars.join("")}
      </svg><div id="empireCursor"></div>
      <input type="range" min="0" max="${total - 1}" step="1" id="empireYear" aria-label="${t("Profile year")}">
    </div>
    <div class="empireAxis" dir="ltr"><bdi>${date(windows[0].from)}</bdi>
      <bdi>${date(windows.at(-1).to)}</bdi></div>
    ${windows.some((v) => v.index === null) ? '<p class="meta">' +
      t("Hatching marks years without observations.") + "</p>" : ""}`;
}
