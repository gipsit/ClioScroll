"use strict";
const $ = (id) => document.getElementById(id),
  map = $("map"),
  ctx = map.getContext("2d"),
  terrain = new Image();
const icons = {
  search: "M21 21l-5-5 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0",
  layers: "M12 3L2 8l10 5 10-5z M2 12l10 5 10-5M2 16l10 5 10-5",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7v.5",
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
  pending = new Set();
let year = 1914,
  shown = null,
  rows = [],
  cities = [],
  selected = null,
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
const palette = [
  "#cb9775",
  "#94b18e",
  "#cbb177",
  "#b18faa",
  "#7eafa8",
  "#c58278",
  "#8ca8bf",
  "#ada66e",
  "#b7a7cb",
  "#d4a36d",
  "#8daea0",
  "#c99c9c",
];
const colors = {
  "Russian Empire": "#a5b583",
  Russia: "#a5b583",
  Canada: "#cf8882",
  "United States": "#82abc3",
  Mexico: "#d7b26c",
  Brazil: "#92b788",
  Argentina: "#a999c6",
  "Republic of China": "#dfb762",
  China: "#dfb762",
  "British Raj": "#d68883",
  Australia: "#d39a87",
  "Ottoman Empire": "#79b4af",
  "German Empire": "#b39ac0",
  France: "#82aace",
  "Roman Empire": "#d17b69",
  "Han dynasty": "#dcb35f",
  "Parthian Empire": "#73afa3",
  Mongolia: "#af94b2",
  Greenland: "#b8bfb3",
};
function color(n) {
  return !n
    ? "#93988b"
    : colors[n] ||
        palette[
          [...n].reduce((v, c) => (v * 31 + c.charCodeAt(0)) >>> 0, 0) %
            palette.length
        ];
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function resize() {
  W = map.clientWidth;
  H = map.clientHeight;
  mid = (H - (W <= 760 ? 78 : 136)) / 2;
  dpr = Math.min(devicePixelRatio, 2);
  map.width = W * dpr;
  map.height = H * dpr;
  base =
    W < 760
      ? Math.max(W / 355, (H - 180) / 155)
      : Math.min(W / 364, (H - 115) / 128);
  scale = base * zoom;
  marks();
  schedule();
}
function project(x, z) {
  return [W / 2 + (x - cx) * scale, mid + (z - cz) * scale];
}
function invert(x, z) {
  return [cx + (x - W / 2) / scale, cz + (z - mid) / scale];
}
function adjust() {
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
  zoom = Math.min(W / 366, (H - 155) / 144) / base;
  scale = zoom * base;
  adjust();
}
function paint(c, s, focus = null) {
  c.fillStyle = "#16394f";
  c.fillRect(-2000, -2000, 4000, 4000);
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
    c.strokeStyle = "#b8d9e31a";
    c.lineWidth = 0.75 / s;
    c.stroke();
  }
  const m = c.getTransform(),
    x0 = -m.e / m.a,
    z0 = -m.f / m.d,
    x1 = x0 + c.canvas.width / m.a,
    z1 = z0 + c.canvas.height / m.d;
  const visible = rows.filter(
    (r) =>
      r.box[2] >= x0 &&
      r.box[0] <= x1 &&
      r.box[3] >= z0 &&
      r.box[1] <= z1 &&
      r.box[1] < 60,
  );
  if (annual.includes(shown) && coast) {
    c.fillStyle = "#93988b";
    c.fill(coast, "evenodd");
  }
  for (let r of visible) {
    c.fillStyle = $("borders").checked ? color(r.name) : "#a6ac95";
    c.fill(r.path, "evenodd");
  }
  if ($("relief").checked && terrain.naturalWidth) {
    c.save();
    c.globalCompositeOperation = "overlay";
    c.globalAlpha = 0.68;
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
    c.lineWidth = 1.25 / s;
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
const aliases = {
  "United Kingdom of Great Britain and Ireland": "United Kingdom",
  "United States of America": "United States",
  "Republic of China": "China",
  "Dominion of Newfoundland": "Newfoundland",
  "Austro-Hungarian Empire": "Austria-Hungary",
  "Kingdom of Italy": "Italy",
  "Arabia (Nejd)": "Nejd",
};
// Reuse the terrain and polygon raster during short pans. Text and hit targets stay crisp.
const backdrop = document.createElement("canvas");
let stamp = "",
  anchorX = 0,
  anchorZ = 0;
function geography() {
  const key = [
    shown,
    rows.length,
    W,
    H,
    dpr,
    scale,
    terrain.naturalWidth,
    selected?.name,
    $("grid").checked,
    $("relief").checked,
    $("borders").checked,
  ].join("|");
  const pad = 96;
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
    paint(c, scale, selected);
  }
  ctx.drawImage(
    backdrop,
    Math.round((anchorX - cx) * scale) - pad,
    Math.round((anchorZ - cz) * scale) - pad,
    backdrop.width / dpr,
    backdrop.height / dpr,
  );
}
function draw() {
  frame = 0;
  hits = [];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  geography();
  const used = [],
    put = (x, y, w, h) => {
      if (
        x + w / 2 < 0 ||
        x - w / 2 > W ||
        y + h / 2 < 0 ||
        y - h / 2 > H ||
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
  if ($("names").checked && scale < 14)
    for (let [name, a, b] of oceans) {
      let [x, y] = project(a, b);
      ctx.font = "italic 13px Georgia";
      ctx.letterSpacing = language === "ar" ? "0px" : "2.4px";
      ctx.fillStyle = "#99bccbd9";
      ctx.fillText(t(name), x, y);
    }
  if ($("towns").checked && scale >= 6)
    for (let p of cities) {
      let [x, y] = project(p.x, p.z);
      ctx.font = "500 14px system-ui";
      ctx.letterSpacing = "0px";
      let w = ctx.measureText(place(p.name)).width;
      if (!put(x + (w + 8) / 2, y, w + 26, 23)) continue;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 7);
      ctx.fillStyle = "#15212c";
      ctx.fill();
      ctx.lineWidth = 1.7;
      ctx.strokeStyle = "#ffe4a0";
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#13202aee";
      ctx.strokeText(place(p.name), x + 9 + w / 2, y);
      ctx.fillStyle = "#fff9e9";
      ctx.fillText(place(p.name), x + 9 + w / 2, y);
      hits.push([p, x - 9, y - 11, w + 24, 22]);
    }
  if ($("names").checked)
    for (let r of rowsBySize) {
      if (!r.name || r.size * scale < 7) continue;
      let [x, y] = project(r.x, r.z),
        name = place(aliases[r.name] || r.name);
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
      let w = Math.max(...lines.map((t) => ctx.measureText(t).width)),
        h = lines.length * (size + 2);
      if (w > r.size * scale * 4.6 + 14 || !put(x, y, w + 16, h + 10)) continue;
      ctx.strokeStyle = "#f6e7bfb0";
      ctx.lineWidth = 2.1;
      ctx.fillStyle = "#242523";
      lines.forEach((t, i) => {
        let b = y + (i - (lines.length - 1) / 2) * (size + 2);
        ctx.strokeText(t, x, b);
        ctx.fillText(t, x, b);
      });
      hits.push([r, x - w / 2, y - h / 2, w, h]);
    }
  if (selected?.city) {
    let [x, y] = project(selected.x, selected.z);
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
function region(x, z) {
  if (z > 60) return;
  ctx.save();
  ctx.resetTransform();
  let r = rows.findLast(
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
function status(s) {
  $("status").textContent = s;
  $("status").hidden = !s;
}
const decades = new Map();
let coast = null,
  loadingCoast = false;
function ensureCoast() {
  if (coast || loadingCoast) return;
  loadingCoast = true;
  let s = document.createElement("script");
  s.src = "annual/land.js";
  s.onload = () => {
    coast = new Path2D(coastPath);
    stamp = "";
    schedule();
    s.remove();
  };
  s.onerror = () => {
    loadingCoast = false;
    s.remove();
  };
  document.head.append(s);
}
function registerDecade(k, pack) {
  decades.set(k, pack);
  if (decades.size > 2) decades.delete(decades.keys().next().value);
  let wanted = snapshot(years, year);
  for (let y of Object.keys(pack.dates)) pending.delete(+y);
  if (pack.dates[wanted]) useAnnual(wanted, pack);
}
function useAnnual(y, pack) {
  const data = pack.dates[y].map(([id, name, original, code]) => {
    const [d, x, z, size, box] = pack.geometry[id];
    return [name, d, x, z, size, "", box, 0, original, code];
  });
  receive(y, data, pack.history[y]);
}
function receive(y, data, history = {}) {
  pending.delete(y);
  cache.set(
    y,
    data.map(
      ([name, d, x, z, size, parent, box, precision, original, code]) => ({
        name,
        path: new Path2D(d),
        x,
        z,
        size,
        parent,
        precision,
        original,
        code,
        box,
      }),
    ),
  );
  cache.get(y).history = history;
  if (cache.size > 5) cache.delete(cache.keys().next().value);
  if (snapshot(years, year) === y) show(y);
}
function fetchMap(y) {
  $("tip").hidden = true;
  if (annual.includes(y)) ensureCoast();
  if (cache.has(y)) return show(y);
  if (!target && selected) target = selected;
  closePlace();
  status(t("Loading {0} map…", date(y)));
  let k = Math.floor(y / 10) * 10;
  if (annual.includes(y) && decades.has(k)) return useAnnual(y, decades.get(k));
  if (
    annual.includes(y) &&
    [...pending].some(
      (v) => annual.includes(v) && Math.floor(v / 10) * 10 === k,
    )
  )
    return;
  if (pending.has(y)) return;
  pending.add(y);
  let s = document.createElement("script");
  s.src = annual.includes(y) ? "annual/" + k + ".js" : "data/" + y + ".js?v=2";
  s.onload = () => s.remove();
  s.onerror = () => {
    pending.delete(y);
    s.remove();
    let wanted = snapshot(years, year);
    if (
      wanted === y ||
      (annual.includes(y) &&
        annual.includes(wanted) &&
        Math.floor(wanted / 10) * 10 === k)
    ) {
      stop();
      status(t("Map unavailable. Select the year again to retry."));
      rows = [];
      rowsBySize = [];
      cities = [];
      closePlace();
      schedule();
    }
  };
  document.head.append(s);
}
let target = null;
function show(y) {
  stamp = "";
  shown = y;
  rows = cache.get(y);
  rowsBySize = [...rows].sort((a, b) => b.size - a.size);
  cities = places(year);
  let info = boundaryInfo(year, y, 0);
  status(year === y ? "" : t("Borders from {0}", date(y)));
  $("sourceTag").textContent = info.when + " · " + info.source.split(" · ")[0];
  $("sourceTag").title = t("Map sources and accuracy");
  $("sourceTag").onclick = () => $("about").click();
  let old = target || selected;
  let next =
    old &&
    (old.city ? cities : rowsBySize).find((p) => p.name === old.name && p.name);
  if (!next && old?.city)
    next = cities.find((p) => Math.hypot(p.x - old.x, p.z - old.z) < 0.025);
  if (!next && old && !old.city && !old.fromSearch) next = region(old.x, old.z);
  if (target?.fromSearch && next) focusPlace(next);
  else if (next) openPlace(next);
  else closePlace();
  target = null;
  schedule();
}
const slider = $("time");
slider.max = 100;
let scrubTimer;
function setYear(y, drag = false) {
  clearTimeout(scrubTimer);
  year = clamp(y || 1, years[0], last);
  let mapYear = snapshot(years, year),
    v = position(year);
  slider.value = v;
  slider.setAttribute("aria-valuetext", date(year));
  $("when").textContent = date(year);
  $("ticks").style.setProperty("--pct", v + "%");
  $("prev").disabled = year === years[0];
  $("next").disabled = year === last;
  if (drag) {
    clearTimeout(backgroundDelay);
    status(t("Selecting {0}…", date(year)));
    scrubTimer = setTimeout(() => fetchMap(mapYear), 90);
  } else fetchMap(mapYear);
}
function marks() {
  $("search").placeholder = t(
    W < 1100 ? "Search places…" : "Search countries, empires, cities…",
  );
  let set =
    W < 380 && language === "fr"
      ? [-5000, 1500, 2022]
      : W < 760
        ? [-5000, 500, 1500, 2022]
        : [-5000, -500, 500, 1000, 1500, 1800, 1914, 2022];
  $("marks").replaceChildren();
  $("ticks").replaceChildren();
  years.forEach((y, i) => {
    let left = position(y) + "%",
      tick = document.createElement("i");
    tick.style.left = left;
    if (y < 1886 || y % 5 === 0) $("ticks").append(tick);
    if (!set.includes(y)) return;
    let b = document.createElement("button");
    b.textContent = y < 0 ? date(y) : y;
    b.style.left = left;
    b.onclick = () => {
      stop();
      setYear(y);
    };
    $("marks").append(b);
  });
}
slider.oninput = () => {
  stop();
  let y = yearAt(+slider.value);
  setYear(y, true);
};
slider.onchange = () => setYear(yearAt(+slider.value));
slider.onkeydown = (e) => {
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    stop();
    let n = year + (["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1);
    setYear(n || (year === 1 ? -1 : 1));
  }
};
function step(dir) {
  let n =
    dir > 0 ? years.find((y) => y > year) : years.findLast((y) => y < year);
  if (n != null) setYear(n);
  if (dir > 0 && year === last) stop();
}
$("prev").onclick = () => {
  stop();
  step(-1);
};
$("next").onclick = () => {
  stop();
  step(1);
};
function stop() {
  clearInterval(timer);
  timer = null;
  icon($("play"), "play");
  $("play").title = t("Play timeline");
  $("play").setAttribute("aria-label", t("Play timeline"));
}
function play() {
  if (year === last) setYear(years[0]);
  icon($("play"), "pause");
  $("play").title = t("Pause timeline");
  $("play").setAttribute("aria-label", t("Pause timeline"));
  timer = setInterval(() => step(1), 1650 / speed);
}
$("play").onclick = () => (timer ? stop() : play());
$("speed").onclick = () => {
  speed = speed === 4 ? 1 : speed * 2;
  $("speed").textContent = speed + "×";
  if (timer) {
    stop();
    play();
  }
};
$("jump").onclick = $("when").onclick = () => {
  stop();
  $("number").value = Math.abs(year);
  $("era").value = year < 0 ? "BCE" : "CE";
  $("goto").showModal();
  $("number").select();
};
$("yearForm").onsubmit = (e) => {
  e.preventDefault();
  let y = +$("number").value * ($("era").value === "BCE" ? -1 : 1);
  if (y > last) {
    $("number").setCustomValidity(t("The latest map is 2022 CE."));
    $("number").reportValidity();
    return;
  }
  $("goto").close();
  setYear(y);
};
$("yearForm").oninput = () => $("number").setCustomValidity("");
