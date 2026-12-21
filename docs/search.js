"use strict";
const aliases = {
  "United Kingdom of Great Britain and Ireland": "United Kingdom",
  "United States of America": "United States",
  "Republic of China": "China",
  "Dominion of Newfoundland": "Newfoundland",
  "Austro-Hungarian Empire": "Austria-Hungary",
  "Kingdom of Italy": "Italy",
  "Arabia (Nejd)": "Nejd",
};

// The historical timeline goes directly from 1 BCE to 1 CE.
function yearDistance(a, b) {
  return Math.abs((a < 0 ? a + 1 : a) - (b < 0 ? b + 1 : b));
}
function nearestYear(dates, y) {
  return dates.reduce((a, b) => {
    const delta = yearDistance(a, y) - yearDistance(b, y);
    if (!delta) return Math.min(a, b);
    return delta < 0 ? a : b;
  });
}

let modernSearch;
function* searchCandidates(y, activeCities, activeRegions, includeModern = true) {
  for (const p of activeCities) yield { p, y };
  for (const p of activeRegions) yield { p, y };
  for (const [name, dates] of Object.entries(catalog))
    yield { p: { name }, y: nearestYear(dates, y) };
  for (const p of settlements)
    yield { p, y: Math.min(p.end, Math.max(y, p.start)) };
  if (includeModern && y !== 2022) {
    modernSearch ??= places(2022);
    for (const p of modernSearch) yield { p, y: 2022 };
  }
}

// The vocabulary comes only from the bundled source catalog. Keep the cache
// bounded even if an extension supplies additional places.
const normalized = new Map();
function searchKey(text) {
  if (!normalized.has(text)) {
    if (normalized.size >= 32768) normalized.delete(normalized.keys().next().value);
    normalized.set(text, norm(text));
  }
  return normalized.get(text);
}
// Site names can refer to archaeological localities. The two spellings
// belong to this Pleiades record alone. The final field credits the source.
function alternateSiteNames(p) {
  return p.pleiades && typeof siteAliases !== "undefined" ? siteAliases[p.pleiades] : undefined;
}
function nameRank(p, q) {
  if (!q) return 0;
  let rank = Infinity;
  const item = !p.city && typeof qualifications !== "undefined" && qualifications[p.name];
  for (const key of [p.name, aliases[p.name], item?.title]) {
    if (!key) continue;
    for (const label of [key, ...(placeNames[key] || []).slice(0, 2)]) {
      if (!label) continue;
      const text = searchKey(label);
      if (text === q) return 0;
      if (text.startsWith(q)) rank = 1;
      else if (text.includes(q)) rank = Math.min(rank, 2);
    }
  }
  const alternate = alternateSiteNames(p);
  if (alternate) for (const label of alternate.slice(0, 2)) {
    if (!label) continue;
    const text = searchKey(label);
    if (text === q) return 0;
    if (text.startsWith(q)) rank = 1;
    else if (text.includes(q)) rank = Math.min(rank, 2);
  }
  // A related article is a weaker hint than the actual name or map label.
  const topic = item && Object.hasOwn(item, "topic") ? item.topic : p.wiki;
  if (rank === Infinity && topic && searchKey(topic).includes(q)) return 3;
  return rank;
}

function rankPlaces(query, currentYear, candidates) {
  const q = norm(query),
    matches = [],
    seen = new Set();
  for (const { p, y } of candidates) {
    if (!p.name) continue;
    const rank = nameRank(p, q);
    if (rank !== Infinity)
      matches.push({ p, y, rank, distance: yearDistance(currentYear, y) });
  }
  // Stable ordering preserves the active geometry ahead of its catalog entry.
  matches.sort((a, b) => a.rank - b.rank || a.distance - b.distance || a.y - b.y);
  return matches.filter(({ p }) => {
    const key = p.pleiades ? "p:" + p.pleiades : (p.city ? "c:" : "r:") + p.name;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
