"use strict";

// Keep links small and data-only. Unknown versions and partial groups fail
// closed. No labels, storage keys, web addresses or bookmark text are shared.
function validView(v) {
  const number = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi,
    year = (n) => Number.isInteger(n) && n !== 0 && number(n, -5000, 2022),
    percent = (n) => number(n, 0, 100),
    id = /^(?:r-?\d{1,4}_\d{1,6}|c-?\d{1,6}_-?\d{1,5}_-?\d{1,4})?$/;
  return !!v && year(v.year) && number(v.x, -178, 178) && number(v.z, -78, 72) &&
    number(v.zoom, 0.01, 48) && ["en", "fr", "ar"].includes(v.lang) &&
    typeof v.id === "string" && id.test(v.id) &&
    (v.focus === undefined || (v.focus === true && !!v.id)) &&
    ["border", "map", "art"].includes(v.tab) &&
    typeof v.layers === "string" && /^[01]{5}$/.test(v.layers) &&
    ["classic", "night", "paper"].includes(v.theme) &&
    ["standard", "accessible"].includes(v.palette) &&
    (v.compare === undefined || (year(v.compare?.year) &&
      ["split", "overlay", "difference"].includes(v.compare.mode) &&
      percent(v.compare.amount))) &&
    (v.overlay === undefined || (typeof v.overlay?.id === "string" &&
      /^[a-zA-Z0-9_-]{1,64}$/.test(v.overlay.id) && percent(v.overlay.opacity))) &&
    (v.events === undefined || typeof v.events === "boolean") &&
    (v.extra === undefined || (!!v.extra && typeof v.extra === "object" && !Array.isArray(v.extra) &&
      Object.keys(v.extra).length <= 10 && Object.entries(v.extra).every(([key, value]) =>
        /^[a-z][a-z0-9_]{0,23}$/.test(key) && !Object.hasOwn(Object.prototype, key) &&
        typeof value === "string" && /^[a-zA-Z0-9.,_-]{1,80}$/.test(value))));
}

function encodeView(v) {
  if (!validView(v)) return "";
  const round = (n) => +n.toFixed(5);
  const params = new URLSearchParams({
    v: 1, y: v.year, x: round(v.x), z: round(v.z), zoom: round(v.zoom),
    lang: v.lang, id: v.id, tab: v.tab, layers: v.layers,
    theme: v.theme, palette: v.palette,
  });
  if (v.focus) params.set("focus", "1");
  if (v.compare) {
    params.set("compare", v.compare.year);
    params.set("mode", v.compare.mode);
    params.set("amount", round(v.compare.amount));
  }
  if (v.overlay) {
    params.set("overlay", v.overlay.id);
    params.set("opacity", round(v.overlay.opacity));
  }
  if (v.events !== undefined) params.set("events", v.events ? "1" : "0");
  for (const key of Object.keys(v.extra || {}).sort()) params.set("x_" + key, v.extra[key]);
  return "#" + params.toString().replaceAll("%2C", ",");
}

function decodeView(hash) {
  if (typeof hash !== "string" || hash.length > 1500 ||
      !/^#[a-zA-Z0-9_.,=&-]+$/.test(hash)) return null;
  const p = new URLSearchParams(hash.slice(1)),
    numeric = (key) => /^-?\d{1,5}(?:\.\d{1,5})?$/.test(p.get(key)) ? +p.get(key) : NaN,
    any = (...keys) => keys.some((k) => p.has(k)),
    allowed = new Set([
      "v", "y", "x", "z", "zoom", "lang", "id", "focus", "tab", "layers", "theme", "palette",
      "compare", "mode", "amount", "overlay", "opacity", "events",
    ]),
    extras = [];
  if (p.get("v") !== "1" || hash.includes("&&") || hash.endsWith("&")) return null;
  for (const key of p.keys()) {
    if (p.getAll(key).length !== 1) return null;
    if (key.startsWith("x_")) extras.push([key.slice(2), p.get(key)]);
    else if (!allowed.has(key)) return null;
  }
  const v = {
    year: numeric("y"), x: numeric("x"), z: numeric("z"), zoom: numeric("zoom"),
    lang: p.get("lang"), id: p.get("id"), tab: p.get("tab"), layers: p.get("layers"),
    theme: p.get("theme"), palette: p.get("palette"),
  };
  if (p.has("focus")) {
    if (p.get("focus") !== "1") return null;
    v.focus = true;
  }
  if (any("compare", "mode", "amount"))
    v.compare = { year: numeric("compare"), mode: p.get("mode"), amount: numeric("amount") };
  if (any("overlay", "opacity"))
    v.overlay = { id: p.get("overlay"), opacity: numeric("opacity") };
  if (p.has("events")) {
    if (!["0", "1"].includes(p.get("events"))) return null;
    v.events = p.get("events") === "1";
  }
  if (extras.length) v.extra = Object.fromEntries(extras);
  return validView(v) ? v : null;
}

function readCollections(raw) {
  if (typeof raw !== "string" || raw.length > 16000000) return [];
  const named = (v) => typeof v?.name === "string" && v.name.trim() && v.name.length <= 80;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c) => named(c) && Array.isArray(c.items)).slice(0, 40)
      .map((c, i) => ({
        name: c.name,
        ...(typeof c.id === "string" && /^[\w-]{1,64}$/.test(c.id) ? { id: c.id } : {}),
        ...(i === 0 && typeof c.stamp === "string" && /^[\d-]{1,64}$/.test(c.stamp) ? { stamp: c.stamp } : {}),
        ...(c.builtin === true ? { builtin: true } : {}),
        items: c.items.slice(0, 200).filter((item) => named(item) && decodeView(item.hash))
          .map(({ name, hash }) => ({ name, hash })),
      }));
  } catch {
    return [];
  }
}
