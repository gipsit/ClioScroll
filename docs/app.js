"use strict";
const $ = (id) => document.getElementById(id),
  map = $("map"),
  ctx = map.getContext("2d"),
  terrain = new Image();
const icons = {
  locate: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  gallery: "M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 8h.01",
  event: "M5 21V3m0 1q4-3 8 0t7 0v10q-4 3-8 0t-7 0",
  search: "M21 21l-5-5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
  layers: "M12 3L2 8l10 5 10-5z M2 12l10 5 10-5M2 16l10 5 10-5",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.5",
  explore: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M17 7l-3 7-7 3 3-7zM12 12h.01",
  bookmark: "M6 3h12v18l-6-4-6 4z",
  share: "M6 11v10h12V11M12 15V3M7 8l5-5 5 5",
  style: "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 3v18M15 6v12M18 8v8",
  up: "M5 15l7-7 7 7",
  down: "M5 9l7 7 7-7",
  edit: "M4 20l1-5L17 3l4 4L9 19zM14 6l4 4",
  remove: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  close: "M5 5l14 14M19 5L5 19",
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  play: "M7 4l13 8-13 8Z",
  pause: "M7 5h3v14H7zM14 5h3v14h-3z",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  compare: "M12 2v20M7 5H3v14h4M17 5h4v14h-4M9 12H5l2-2m-2 2 2 2M15 12h4l-2-2m2 2-2 2",
  sliders: "M3 5h4m4 0h10M3 12h10m4 0h4M3 19h4m4 0h10M7 3h4v4H7zM13 10h4v4h-4zM7 17h4v4H7z",
  history: "M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v5l3 2",
};
function icon(el, key) {
  el.innerHTML =
    '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="' +
    (["play", "pause"].includes(key) ? "currentColor" : "none") +
    '"><path d="' +
    icons[key] +
    '"/></svg>';
}
document.querySelectorAll("[data-i]").forEach((e) => icon(e, e.dataset.i));
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  last = years.at(-1),
  cache = new Map(),
  pending = new Map();
let year = 1914,
  shown = null,
  rows = [],
  cities = [],
  selected = null,
  drawsPleiades = false,
  W,
  H,
  mid,
  dpr,
  base,
  scale,
  cx = 0,
  cz = -13,
  zoom = 1,
  frame = 0,
  hits = [],
  timer,
  speed = 1,
  request = 0;
let mapTheme = "classic", mapPalette = "standard";
let comparison = null, locationHistory = null, livingEvents = null, historicMaps = null;
let focusedPlaceId = "";
function selectionFocused() {
  return !!selected && selected.id === focusedPlaceId;
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function resize() {
  cancelFade();
  paintedView = null;
  W = map.clientWidth;
  H = map.clientHeight;
  const short = innerHeight <= 520;
  mid = (H - (short ? 100 : W <= 760 ? 78 : 136)) / 2;
  dpr = Math.min(devicePixelRatio, 2);
  map.width = W * dpr;
  map.height = H * dpr;
  base =
    short ? Math.max(0.4, Math.min(W / 364, (H - 110) / 148))
    : W <= 760
      ? Math.max(W / 355, (H - 180) / 155)
      : Math.min(W / 364, (H - 115) / 128);
  scale = base * zoom;
  if (selectionFocused()) positionPlace(selected);
  marks();
  schedule();
}
function project(x, z) {
  return [W / 2 + (x - cx) * scale, mid + (z - cz) * scale];
}
function invert(x, z) {
  return [cx + (x - W / 2) / scale, cz + (z - mid) / scale];
}
// Manual pan, zoom and fit-world all pass through here without a focus ID.
function adjust(focusId = "") {
  cancelFade();
  focusedPlaceId = focusId;
  if (!focusId && target?.focus) delete target.focus;
  cx = clamp(cx, -178, 178);
  cz = clamp(cz, -78, 72);
  schedule();
}
function magnify(f, x = W / 2, z = mid) {
  let [a, b] = invert(x, z);
  zoom = clamp(zoom * f, Math.min(0.45, W / 370 / base), 48);
  scale = base * zoom;
  cx = a - (x - W / 2) / scale;
  cz = b - (z - mid) / scale;
  adjust();
}
function home() {
  cx = 0;
  cz = -12;
  zoom = Math.max(0.01, Math.min(W / 366, (H - (innerHeight <= 520 ? 110 : 155)) / 144) / base);
  scale = zoom * base;
  adjust();
}
function paint(c, s, focus = null, data = rows, mapYear = shown, muted = false) {
  const theme = mapThemes[mapTheme], colors = regionColors(data, mapTheme, mapPalette);
  c.save();
  c.resetTransform();
  c.fillStyle = theme.sea;
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.restore();
  if ($("grid").checked) {
    c.beginPath();
    for (let x = -180; x <= 180; x += 15) {
      c.moveTo(x, -90);
      c.lineTo(x, 90);
    }
    for (let z = -75; z <= 75; z += 15) {
      c.moveTo(-180, z);
      c.lineTo(180, z);
    }
    c.strokeStyle = theme.grid;
    c.lineWidth = 0.75 / s;
    c.stroke();
  }
  const m = c.getTransform(),
    x0 = -m.e / m.a,
    z0 = -m.f / m.d,
    x1 = x0 + c.canvas.width / m.a,
    z1 = z0 + c.canvas.height / m.d;
  const visible = data.filter(
    (r) =>
      r.box[2] >= x0 &&
      r.box[0] <= x1 &&
      r.box[3] >= z0 &&
      r.box[1] <= z1 &&
      r.box[1] < 60,
  );
  if (usesCoast(mapYear) && coast) {
    c.fillStyle = theme.neutral;
    c.fill(coast, "evenodd");
  }
  for (let r of visible) {
    c.fillStyle = $("borders").checked && !muted ? colors.get(r) : theme.land;
    c.fill(r.path, "evenodd");
  }
  if ($("relief").checked && terrain.naturalWidth) {
    c.save();
    c.globalCompositeOperation = "overlay";
    c.globalAlpha = muted || mapPalette === "accessible" ? 0.28 : 0.68;
    c.drawImage(
      terrain,
      0,
      0,
      terrain.width,
      (terrain.height * 5) / 6,
      -180,
      -90,
      360,
      150,
    );
    c.restore();
  }
  for (let r of visible) {
    c.strokeStyle = $("borders").checked ? "#392e2caf" : "#0d2e4033";
    c.lineWidth = (mapPalette === "accessible" ? 2 : 1.25) / s;
    c.stroke(r.path);
    if ($("borders").checked) {
      c.strokeStyle = "#fff2cfbb";
      c.lineWidth = 0.54 / s;
      c.stroke(r.path);
    }
  }
  if (focus && !focus.city) {
    c.strokeStyle = "#fff1a2";
    c.lineWidth = 2.4 / s;
    c.stroke(focus.path);
  }
}
const oceans = [
  ["NORTH ATLANTIC", -40, -30],
  ["SOUTH ATLANTIC", -15, 28],
  ["PACIFIC OCEAN", -144, 4],
  ["INDIAN OCEAN", 78, 22],
  ["PACIFIC OCEAN", 162, 4],
  ["ARCTIC OCEAN", 65, -81],
];
// Reuse the terrain and polygon raster during short pans. Text and hit targets stay crisp.
const backdrop = document.createElement("canvas");
const pad = 96;
let stamp = "",
  anchorX = 0,
  anchorZ = 0;
function geography() {
  const muted = comparison?.difference();
  const key = [
    muted,
    mapTheme,
    mapPalette,
    shown,
    rows.length,
    W,
    H,
    dpr,
    scale,
    terrain.naturalWidth,
    selected?.id,
    $("grid").checked,
    $("relief").checked,
    $("borders").checked,
  ].join("|");
  if (
    key !== stamp ||
    Math.abs(cx - anchorX) * scale > pad ||
    Math.abs(cz - anchorZ) * scale > pad
  ) {
    anchorX = cx;
    anchorZ = cz;
    stamp = key;
    backdrop.width = Math.ceil((W + 2 * pad) * dpr);
    backdrop.height = Math.ceil((H + 2 * pad) * dpr);
    let c = backdrop.getContext("2d");
    c.scale(dpr, dpr);
    c.translate(pad + W / 2 - cx * scale, pad + mid - cz * scale);
    c.scale(scale, scale);
    paint(c, scale, selected, rows, shown, muted);
  }
  const rect = [
    Math.round((anchorX - cx) * scale) - pad,
    Math.round((anchorZ - cz) * scale) - pad,
    backdrop.width / dpr,
    backdrop.height / dpr,
  ];
  ctx.drawImage(backdrop, ...rect);
  return rect;
}
// The visible canvas already holds the last complete map. Leave its pixels
// alone while the next borders load, even if a late resource schedules a draw.
let paintedView = null;
function draw() {
  frame = 0;
  hits = [];
  if (paintedView && map.getAttribute("aria-busy") === "true" &&
      paintedView.cx === cx && paintedView.cz === cz && paintedView.scale === scale &&
      $("mapFade").hidden) return;
  paintedView = shown === null ? null : { cx, cz, scale, difference: comparison?.difference() };
  // Track the actual labels drawn across both halves of a comparison.
  drawsPleiades = false;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const rect = geography();
  if (comparison?.ready()) comparison.draw(rect);
  else {
    historicMaps?.draw(ctx, project, scale);
    drawLabels(ctx);
  }
  document.dispatchEvent(new Event("atlas-draw"));
}
function drawLabels(ctx, features = rowsBySize, towns = cities, focus = selected, targets = hits) {
  // Reserve the selected pin before laying out text. A name can share its
  // own marker but must clear the ring. The physical map edge always wins.
  const pin = focus?.city ? focus : livingEvents?.visiblePin(),
    [px, py] = pin ? project(pin.x, pin.z) : [],
    gap = pin?.city ? 14 : 23,
    coversPin = (x, y, w, h) => pin &&
      Math.abs(x - px) < w / 2 + gap && Math.abs(y - py) < h / 2 + gap;
  function fits(m, x, y) {
    return x - Math.max(m.width / 2, m.actualBoundingBoxLeft) >= 2 &&
      x + Math.max(m.width / 2, m.actualBoundingBoxRight) <= W - 2 &&
      y - m.actualBoundingBoxAscent >= 2 && y + m.actualBoundingBoxDescent <= H - 2;
  }
  const used = [],
    put = (x, y, w, h) => {
      if (
        x - w / 2 < 0 || x + w / 2 > W || y - h / 2 < 0 || y + h / 2 > H ||
        used.some(
          ([a, b, c, d]) =>
            Math.abs(x - a) < (w + c) / 2 && Math.abs(y - b) < (h + d) / 2,
        )
      )
        return false;
      used.push([x, y, w, h]);
      return true;
    };
  ctx.direction = language === "ar" ? "rtl" : "ltr";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  if ($("names").checked && scale >= 1.8 && scale < 14)
    for (let [name, a, b] of oceans) {
      let [x, y] = project(a, b);
      ctx.font = "italic 13px Georgia";
      ctx.letterSpacing = language === "ar" ? "0px" : "2.4px";
      ctx.fillStyle = mapThemes[mapTheme].ocean;
      const label = t(name), m = ctx.measureText(label);
      if (fits(m, x, y) && !coversPin(x, y, m.width, 20)) ctx.fillText(label, x, y);
    }
  if ($("towns").checked && scale >= 6)
    for (let p of focus?.city ? [focus, ...towns.filter((p) => p !== focus)] : towns) {
      let [x, y] = project(p.x, p.z);
      if (y < 12 || y > H - 12 || x > W - 6 || x < 6) continue;
      ctx.font = "500 14px system-ui";
      ctx.letterSpacing = "0px";
      const name = place(p.name), m = ctx.measureText(name);
      let label;
      for (const sign of [1, -1]) {
        const offset = coversPin(x, y, 0, 23) ? Math.max(9, gap + 1 + (px - x) * sign) : 9;
        const u = x + sign * (offset + m.width / 2);
        if (!fits(m, u, y) || coversPin(u, y, m.width, 23)) continue;
        const left = Math.min(x - 6, u - m.width / 2 - 5),
          right = Math.max(x + 6, u + m.width / 2 + 5);
        if (!put((left + right) / 2, y, right - left, 23)) continue;
        targets.push([p, left, y - 11, right - left, 22]);
        label = u;
        break;
      }
      if (label === undefined) continue;
      if (p.pleiades) drawsPleiades = true;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 7);
      ctx.fillStyle = "#15212c";
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = "#ffe4a0";
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#13202aee";
      ctx.strokeText(name, label, y);
      ctx.fillStyle = "#fff9e9";
      ctx.fillText(name, label, y);
    }
  if ($("names").checked)
    for (let r of features) {
      if (!r.name || r.size * scale < 7) continue;
      let [x, y] = project(r.x, r.z),
        name = regionName(aliases[r.name] || r.name);
      let size = clamp(9 + Math.sqrt(r.size * scale) * 1.1, 12, 22);
      ctx.font = "600 " + size + "px Georgia";
      ctx.letterSpacing = language === "ar" ? "0px" : size * 0.105 + "px";
      let lines = [name.toUpperCase()];
      if (name.length > 10 && name.includes(" ")) {
        let i = name
          .split(" ")
          .slice(0, Math.ceil(name.split(" ").length / 2))
          .join(" ").length;
        lines = [
          name.slice(0, i).toUpperCase(),
          name.slice(i + 1).toUpperCase(),
        ];
      }
      const metrics = lines.map((t) => ctx.measureText(t)),
        baseline = (i) => y + (i - (lines.length - 1) / 2) * (size + 2),
        w = Math.max(...metrics.map((m) => m.width)),
        h = lines.length * (size + 2);
      if (w > r.size * scale * 4.6 + 14 || coversPin(x, y, w, h) ||
        !metrics.every((m, i) => fits(m, x, baseline(i))) || !put(x, y, w + 16, h + 10)) continue;
      ctx.strokeStyle = mapPalette === "accessible" ? "#fffbed" : "#f6e7bfdd";
      ctx.lineWidth = mapPalette === "accessible" ? 3.25 : 2.25;
      ctx.fillStyle = "#242523";
      lines.forEach((t, i) => {
        let b = baseline(i);
        ctx.strokeText(t, x, b);
        ctx.fillText(t, x, b);
      });
      targets.push([r, x - w / 2, y - h / 2, w, h]);
    }
  if (focus?.city) {
    let [x, y] = project(focus.x, focus.z);
    if (x >= 0 && x <= W && y >= 0 && y <= H) targets.unshift([focus, x - 9, y - 9, 18, 18]);
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, 7);
    ctx.fillStyle = "#f5c56f";
    ctx.fill();
    ctx.strokeStyle = "#16202b";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}
let rowsBySize = [];
function region(x, z, data = rows) {
  if (z > 60) return;
  ctx.save();
  ctx.resetTransform();
  let r = data.findLast(
    (r) =>
      x >= r.box[0] &&
      x <= r.box[2] &&
      z >= r.box[1] &&
      z <= r.box[3] &&
      ctx.isPointInPath(r.path, x, z, "evenodd"),
  );
  ctx.restore();
  return r;
}
function hit(x, y) {
  if (shown !== snapshot(years, year)) return;
  return (
    hits.find(
      ([, a, b, w, h]) => x >= a && x <= a + w && y >= b && y <= b + h,
    )?.[0] || region(...invert(x, y))
  );
}
function status(s, kind = "") {
  $("status").textContent = s;
  $("status").dataset.kind = kind;
  $("status").hidden = !s;
}
const decades = new Map();
let coast = null,
  loadingCoast = false;
function usesCoast(y) {
  return annual.includes(y) || cliopatria.includes(y);
}
function ensureCoast() {
  if (coast || loadingCoast) return;
  loadingCoast = true;
  let s = document.createElement("script");
  s.src = "annual/land.js";
  s.onload = () => {
    if (typeof coastPath !== "string" || !coastPath.startsWith("M") || !coastPath.endsWith("Z")) {
      s.onerror();
      return;
    }
    coast = new Path2D(coastPath);
    loadingCoast = false;
    document.dispatchEvent(new Event("atlas-coast"));
    stamp = "";
    schedule();
    s.remove();
  };
  s.onerror = () => {
    loadingCoast = false;
    s.remove();
    document.dispatchEvent(new Event("atlas-coast"));
  };
  document.head.append(s);
}
function usableShape(d, x, z, size, box) {
  return typeof d === "string" && d.startsWith("M") && d.endsWith("Z") &&
    Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(size) &&
    Array.isArray(box) && box.length === 4 && box.every(Number.isFinite);
}
function registerDecade(k, pack) {
  // Do not cache partial packs. Otherwise retry would keep using the bad copy.
  const dates = annual.filter((y) => Math.floor(y / 10) * 10 === k);
  if (!dates.length || !pack?.geometry || !pack.dates) return;
  for (const y of dates) {
    const entries = pack.dates[y];
    if (!Array.isArray(entries) || !entries.length) return;
    for (const entry of entries) {
      const shape = pack.geometry[entry?.[0]];
      if (!Array.isArray(entry) || typeof entry[1] !== "string" ||
        !Array.isArray(shape) || !usableShape(...shape)) return;
    }
  }
  decades.set(k, pack);
  if (decades.size > 2) decades.delete(decades.keys().next().value);
}
function useAnnual(y, pack) {
  const data = pack.dates[y].map(([id, name, original, code]) => {
    const [d, x, z, size, box] = pack.geometry[id];
    return [name, d, x, z, size, "", box, 0, original, code];
  });
  return receive(y, data, pack.history?.[y]);
}
function receive(y, data, history = {}) {
  if (!Array.isArray(data) || !data.length || !data.every((row) =>
    Array.isArray(row) && typeof row[0] === "string" &&
    usableShape(row[1], row[2], row[3], row[4], row[6])
  )) return;
  cache.set(
    y,
    data.map(
      ([name, d, x, z, size, parent, box, precision, original, code], index) => ({
        id: regionId(y, index),
        name,
        d,
        path: new Path2D(d),
        x,
        z,
        size,
        parent,
        precision,
        ...(original && typeof original === "object"
          ? { from: original.from, to: original.to, area: original.area, qid: original.qid, wiki: original.wiki }
          : { original }),
        code,
        box,
      }),
    ),
  );
  cache.get(y).history = history;
  if (cache.size > 5) cache.delete(cache.keys().next().value);
  return cache.get(y);
}
// The data scripts register resources only. Multiple year requests can reuse
// the same decade download without a late response changing the visible map.
async function loadSnapshot(y) {
  if (!years.includes(y)) throw new Error("Unknown map year");
  if (cache.has(y)) return cache.get(y);
  const grouped = annual.includes(y),
    k = Math.floor(y / 10) * 10,
    src = (grouped ? "annual/" + k : "data/" + y) + ".js?v=7";
  if (grouped && decades.has(k)) return useAnnual(y, decades.get(k));
  if (!pending.has(src)) {
    const job = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const finish = (ok) => {
        clearTimeout(timeout);
        script.onload = script.onerror = null;
        script.remove();
        pending.delete(src);
        if (ok) resolve();
        else reject(new Error("Map unavailable: " + src));
      };
      const timeout = setTimeout(() => finish(false), 20000);
      script.src = src;
      script.onload = () => finish(true);
      script.onerror = () => finish(false);
      document.head.append(script);
    });
    pending.set(src, job);
  }
  await pending.get(src);
  if (cache.has(y)) return cache.get(y);
  if (grouped && decades.get(k)?.dates[y]) return useAnnual(y, decades.get(k));
  throw new Error("Missing observation: " + y);
}

let target = null,
  mapRequest = 0;

function clearMap() {
  shown = null;
  rows = [];
  rowsBySize = [];
  cities = [];
  hits = [];
  $("sourceTag").textContent = "";
  $("sourceTag").hidden = true;
  comparison?.primaryChanged();
  closePlace();
}

async function fetchMap(y) {
  const id = ++mapRequest;
  $("tip").hidden = true;
  if (usesCoast(y)) ensureCoast();
  if (cache.has(y)) return show(y, cache.get(y));
  if (!target && selected) target = selected;
  clearMap();
  map.setAttribute("aria-busy", "true");
  status(t("Loading {0} map…", date(y)));
  document.dispatchEvent(new Event("atlas-map-loading"));
  let data;
  try {
    data = await loadSnapshot(y);
  } catch {
    if (id !== mapRequest) return;
    // Retry explicit requests for this date only. A profile carried over
    // from the previous map has no requested year and must stay closed.
    if (target?.year !== year) target = null;
    stop();
    clearMap();
    map.setAttribute("aria-busy", "false");
    status(t("Map unavailable. Select the year again to retry."));
    comparison?.primaryChanged(true);
    document.dispatchEvent(new Event("atlas-map-failed"));
    return;
  }
  if (id === mapRequest && snapshot(years, year) === y) show(y, data);
}

function resolvePlace(old) {
  if (!old) return null;
  if (typeof old.id === "string") {
    const exact = (old.id.startsWith("c") ? cities : rows).find((p) => p.id === old.id);
    if (exact) return exact;
  }
  // A source evidence window can end centuries before a modern namesake.
  if (old.pleiades) return null;
  if (Number.isFinite(old.x) && Number.isFinite(old.z)) {
    if (old.city) {
      const nearby = cities.find((p) => !p.pleiades && Math.hypot(p.x - old.x, p.z - old.z) < 0.025);
      if (nearby) return nearby;
    } else if (!old.fromSearch) {
      const samePoint = region(old.x, old.z);
      if (samePoint) return samePoint;
    }
  }
  return old.name && (old.city ? cities : rowsBySize).find((p) => !p.pleiades && p.name === old.name);
}

function show(y, data) {
  shown = y;
  rows = data;
  hits = [];
  rowsBySize = [...rows].sort((a, b) => b.size - a.size);
  cities = places(year);
  let info = boundaryInfo(year, y, 0);
  map.setAttribute("aria-busy", "false");
  status(year === y ? "" : t("Borders from {0}", date(y)), "date");
  $("sourceTag").textContent = info.when + " · " + info.source.split(" · ")[0];
  $("sourceTag").hidden = false;
  $("sourceTag").title = t("Map sources and accuracy");
  $("sourceTag").onclick = () => $("about").click();
  const next = resolvePlace(target || selected);
  if ((target?.fromSearch || target?.focus) && next) focusPlace(next);
  else if (next) openPlace(next);
  else closePlace();
  target = null;
  if (!results.hidden) searchPlaces();
  document.dispatchEvent(new Event("atlas-map"));
  schedule();
}
