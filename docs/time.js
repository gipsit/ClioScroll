"use strict";

const defaults = { unit: 0, from: years[0], to: last, direction: 1, loop: false, fade: false },
  reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let playback = { ...defaults }, rulerWindow = null, prefetchDelay, transition;

function signedYear(id) {
  return Number($(id).value) * ($(id + "Era").value === "BCE" ? -1 : 1);
}
function writeYear(id, value) {
  $(id).value = Math.abs(value);
  $(id + "Era").value = value < 0 ? "BCE" : "CE";
  $(id).setCustomValidity("");
}
function validDateField(id) {
  const y = signedYear(id);
  $(id).setCustomValidity(y > last ? t("The latest map is 2022 CE.") : "");
  return $(id).reportValidity();
}

const slider = $("time");
slider.max = 100;
let scrubTimer;
function setYear(y, drag = false, fade = false) {
  clearTimeout(scrubTimer);
  cancelFade();
  if (fade) prepareFade();
  year = clamp(y || 1, years[0], last);
  if (target?.year !== undefined && target.year !== year)
    target = null;
  let mapYear = snapshot(years, year),
    v = ruler.percent(rulerWindow, year);
  if (v < 0 || v > 100) {
    marks(true);
    v = ruler.percent(rulerWindow, year);
  }
  slider.value = v;
  slider.setAttribute("aria-valuetext", date(year));
  $("when").textContent = date(year);
  $("ticks").style.setProperty("--pct", v + "%");
  $("prev").disabled = year === years[0];
  $("next").disabled = year === last;
  comparison?.primaryChanged();
  if (drag) {
    mapRequest++;
    clearTimeout(backgroundDelay);
    status(t("Selecting {0}…", date(year)));
    scrubTimer = setTimeout(() => fetchMap(mapYear), 90);
  } else fetchMap(mapYear);
}
function marks(recenter = false) {
  $("search").placeholder = t(W < 1100 ? "Search places…" : "Search countries, empires, cities…");
  if (recenter || !rulerWindow) rulerWindow = ruler.window(year, playback.unit, years[0], last);
  const ticks = $("ticks"), labels = $("marks");
  ticks.replaceChildren();
  labels.replaceChildren();
  function mark(y, pct, label) {
    const node = document.createElement(label ? "button" : "i");
    node.style.left = pct + "%";
    if (!label) return ticks.append(node);
    node.textContent = y < 0 ? date(y) : y;
    node.onclick = () => { stop(); setYear(y); };
    labels.append(node);
  }
  if (!rulerWindow) {
    const list = W <= 760 ? [-5000, 500, 1500, 2022]
      : [-5000, -500, 500, 1000, 1500, 1800, 1914, 2022];
    for (const y of years) {
      if (y < 1886 || y % 5 === 0) mark(y, position(y), false);
      if (list.includes(y)) mark(y, position(y), true);
    }
  } else {
    // At narrow widths retain both endpoints and only labels with room to spare.
    const interval = W < 460 ? 10 : W < 850 ? 5 : 2;
    for (let i = 0; i <= 10; i++) {
      const y = ruler.at(rulerWindow, i * 10);
      mark(y, i * 10, false);
      if (!(i % interval)) mark(y, i * 10, true);
    }
  }
  // Reserve room for localized era names and both endpoints. Labels include
  // the entire clickable area, so consecutive buttons never share a target.
  const measured = [...labels.children].map((el) => [el, el.getBoundingClientRect()]);
  if (measured.length < 3) return;
  let edge = measured[0][1].right;
  const final = measured.at(-1)[1].left;
  for (const [el, rect] of measured.slice(1, -1)) {
    if (rect.left < edge + 4 || rect.right > final - 4) el.remove();
    else edge = rect.right;
  }
}
slider.oninput = () => {
  stop();
  setYear(ruler.at(rulerWindow, +slider.value), true);
};
slider.onchange = () => setYear(ruler.at(rulerWindow, +slider.value));
slider.onkeydown = (e) => {
  if (!e.key.startsWith("Arrow")) return;
  e.preventDefault();
  stop();
  setYear(ruler.step(year, ["ArrowRight", "ArrowUp"].includes(e.key) ? 1 : -1));
};
function step(dir) {
  let n =
    dir > 0 ? years.find((y) => y > year) : years.findLast((y) => y < year);
  if (n != null) setYear(n);
}
$("prev").onclick = () => {
  stop();
  step(-1);
};
$("next").onclick = () => {
  stop();
  step(1);
};

// Only speculate after intent to step or play. Leave failed requests to normal retry.
function prefetch() {
  if (navigator.connection?.saveData || document.hidden || shown == null) return;
  clearTimeout(prefetchDelay);
  prefetchDelay = setTimeout(() => {
    const i = years.indexOf(shown);
    if (i < 0 || pending.size > 1) return;
    for (const n of [i + playback.direction, i - playback.direction]) {
      const y = years[n];
      if (y != null && !cache.has(y)) loadSnapshot(y).catch(() => {});
    }
  }, 60);
}
for (const id of ["prev", "next", "play"]) {
  $(id).addEventListener("focus", prefetch);
  $(id).addEventListener("pointerenter", prefetch);
}

function cancelFade() {
  const layer = $("mapFade");
  if (!layer.width) return;
  transition?.cancel();
  transition = null;
  layer.hidden = true;
  layer.width = 0;
}
function prepareFade() {
  const layer = $("mapFade");
  if (reducedMotion.matches || !layer.animate || !exploration.ready()) return;
  layer.width = map.width;
  layer.height = map.height;
  layer.getContext("2d").drawImage(map, 0, 0);
  // Keep the outgoing map in view while an uncached observation loads.
  // Its stale hit targets and source tag clear as usual underneath.
  layer.hidden = false;
}
document.addEventListener("atlas-map", () => {
  if (!timer) return;
  const layer = $("mapFade");
  if (layer.width) {
    transition = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.min(360, 900 / speed) });
    transition.onfinish = cancelFade;
  }
  const end = playback.direction > 0 ? playback.to : playback.from;
  if (year === end && !playback.loop) stop(true);
  else prefetch();
});
function stop(finishFade = false) {
  clearInterval(timer);
  timer = null;
  if (!finishFade || !transition) cancelFade();
  icon($("play"), "play");
  $("play").title = t("Play timeline");
  $("play").setAttribute("aria-label", t("Play timeline"));
}
function play() {
  if (timer) return;
  cancelFade();
  const { from, to, direction, loop } = playback, start = direction === 1 ? from : to,
    end = direction === 1 ? to : from;
  if (year === end || year < from || year > to) setYear(start);
  else if (!exploration.ready()) setYear(year);
  icon($("play"), "pause");
  $("play").title = t("Pause timeline");
  $("play").setAttribute("aria-label", t("Pause timeline"));
  prefetch();
  timer = setInterval(() => {
    if (!exploration.ready()) return;
    const next = ruler.next(years, year, from, to, direction, loop);
    if (next === null) return stop();
    setYear(next, false, playback.fade);
  }, 1650 / speed);
}
$("play").onclick = () => timer ? stop() : play();
$("speed").onclick = () => {
  speed = speed === 4 ? 0.5 : speed * 2;
  $("speed").textContent = speed + "×";
  $("playSpeed").value = speed;
  exploration.changed();
  if (timer) { stop(); play(); }
};

function fillPlayback(data, rate) {
  writeYear("rangeStart", data.from);
  writeYear("rangeEnd", data.to);
  $("playDirection").value = data.direction;
  $("playSpeed").value = rate;
  $("rulerScale").value = data.unit;
  $("playLoop").checked = data.loop;
  $("playFade").checked = !reducedMotion.matches && data.fade;
  $("rangeError").hidden = true;
}
function applyPlayback(settings, rate, windowStart) {
  playback = settings;
  speed = rate;
  $("speed").textContent = speed + "×";
  $("play").classList.toggle("reverse", playback.direction < 0);
  rulerWindow = ruler.window(year, playback.unit, years[0], last);
  if (rulerWindow && Number.isInteger(windowStart)) {
    const range = { ...rulerWindow, start: windowStart };
    if (ruler.at(range, 0) >= years[0] && ruler.at(range, 0) <= year &&
        ruler.at(range, 100) >= year && ruler.at(range, 100) <= last) rulerWindow = range;
  }
  marks();
  slider.value = ruler.percent(rulerWindow, year);
  $("ticks").style.setProperty("--pct", slider.value + "%");
  fillPlayback(playback, speed);
}

// Share the visible ruler extent and options. Restoring a view never starts playback.
const timelineState = {
  capture(view) {
    const extra = { ...view.extra }, { unit, from, to, direction, loop, fade } = playback;
    delete extra.timeline;
    if (speed !== 1 || unit || from !== years[0] || to !== last || direction < 0 || loop || fade)
      extra.timeline = [unit, from, to, direction, speed, +loop, +fade, rulerWindow?.start || 0].join(",");
    if (Object.keys(extra).length) view.extra = extra;
    else delete view.extra;
  },
  restore(view) {
    const parts = view.extra?.timeline?.split(",") || [];
    if (parts.length === 8 && parts.every((v) => /^-?\d{1,4}$|^0\.5$/.test(v))) {
      const [unit, from, to, direction, rate, loop, fade, start] = parts.map(Number);
      if ([0, 1, 10, 100].includes(unit) && Number.isInteger(from) && Number.isInteger(to) &&
          from && to && from < to && from >= years[0] && to <= last && [-1, 1].includes(direction) &&
          [0.5, 1, 2, 4].includes(rate) && [0, 1].includes(loop) && [0, 1].includes(fade)) {
        applyPlayback({ unit, from, to, direction, loop: !!loop, fade: !!fade && !reducedMotion.matches }, rate, start);
        return;
      }
    }
    applyPlayback({ ...defaults }, 1);
  },
};
function motionPreference() {
  $("playFade").disabled = reducedMotion.matches;
  $("motionNote").hidden = !reducedMotion.matches;
  if (reducedMotion.matches) {
    $("playFade").checked = playback.fade = false;
    cancelFade();
  }
}
motionPreference();
reducedMotion.addEventListener("change", motionPreference);
fillPlayback(playback, speed);
$("timeOptions").onclick = () => exploration.open("timelineSettings");
$("resetPlayback").onclick = () => fillPlayback(defaults, 1);
$("playbackForm").oninput = () => {
  $("rangeError").hidden = true;
  $("rangeStart").setCustomValidity("");
  $("rangeEnd").setCustomValidity("");
};
$("playbackForm").onsubmit = (e) => {
  e.preventDefault();
  if (!validDateField("rangeStart") || !validDateField("rangeEnd")) return;
  const from = signedYear("rangeStart"), to = signedYear("rangeEnd");
  if (from >= to) {
    $("rangeError").hidden = false;
    $("rangeEnd").focus();
    return;
  }
  applyPlayback({ from, to, direction: +$("playDirection").value, unit: +$("rulerScale").value,
    loop: $("playLoop").checked, fade: $("playFade").checked && !reducedMotion.matches }, +$("playSpeed").value);
  exploration.changed();
  exploration.close();
  $("play").focus();
};
$("explorer").addEventListener("close", () => {
  if (!$("explorer").open) fillPlayback(playback, speed);
});

$("jump").onclick = $("when").onclick = () => {
  stop();
  $("number").setCustomValidity("");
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
