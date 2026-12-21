"use strict";

// The chapter and battle may date different moments. Merge only the same
// Wikidata item in the same year. Preserve the original coordinates in both.
var eventCatalog = (() => {
  function build(stories, refs, battles, quakes) {
    const byId = new Map(), byYear = new Map(), rows = [],
      sources = new Map(battles.map((battle) => [battle.id, battle]));
    function add(row) {
      byId.set(row.id, row);
      if (!byYear.has(row.y)) byYear.set(row.y, []);
      byYear.get(row.y).push(row);
      rows.push(row);
    }
    for (const story of stories)
      for (const scene of story.steps) {
        const { id, x, z, y, kind } = scene, reference = refs[scene.ref],
          record = { id, x, z, y, kind, scene, story, reference },
          battle = sources.get(reference.qid);
        if (battle?.y === y && !byId.has(battle.id)) {
          record.battle = battle;
          byId.set(battle.id, record);
        }
        add(record);
      }
    for (const battle of battles) {
      const { id, x, z, y } = battle;
      if (!byId.has(id)) add({ id, x, z, y, kind: "war", battle });
    }
    for (const e of rows)
      if (e.scene && !e.battle && sources.has(e.reference.qid)) {
        e.related = byId.get(e.reference.qid).id;
        byId.get(e.related).related = e.id;
      }
    for (const quake of quakes) {
      const { id, x, z, y } = quake;
      add({ id: "noaa-" + id, x, z, y, kind: "disaster", quake });
    }
    return { rows, byYear, byId };
  }

  // Broad, overlapping geographic windows for discovery, never claims of
  // political membership. Longitude wraps in the Pacific window.
  const windows = {
    europe: [-25, 34, 61, 73], africa: [-26, -37, 58, 38],
    asia: [26, -13, 180, 80], americas: [-180, -60, -28, 80],
    pacific: [110, -60, -112, 65],
  };
  function inRegion({ x, z }, key) {
    if (key === "all") return true;
    if (!Object.hasOwn(windows, key)) return false;
    const [west, south, east, north] = windows[key];
    return -z >= south && -z <= north && (west <= east
      ? x >= west && x <= east : x >= west || x <= east);
  }

  function matches(e, kind, region) {
    return inRegion(e, region) && !!(kind === "all" || kind === e.kind ||
      (kind === "featured" && e.scene) || (kind === "battle" && e.battle) ||
      (kind === "quake" && e.quake));
  }

  // Cluster visually coincident markers. Keep each source record selectable.
  function clusters(events, project, w, h, focus) {
    const groups = [];
    for (const e of events) {
      const [u, v] = project(e.x, e.z);
      if (u < -12 || v < -12 || u > w + 12 || v > h + 12) continue;
      let group = groups.find((g) => Math.hypot(u - g.u, v - g.v) < 28);
      if (!group) {
        group = { u, v, items: [], focused: e === focus };
        groups.push(group);
      }
      group.items.push(e);
    }
    return groups;
  }
  return { build, matches, inRegion, clusters };
})();
