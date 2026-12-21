const fs = require("node:fs"),
  path = require("node:path"),
  a = require("node:assert/strict"),
  test = require("node:test");
const home = __dirname;
const bytes = (p) => fs.readFileSync(path.join(home, p));
test("immutable inputs are pinned and corruption fails before extraction", () => {
  const { verify, manifest, unzipCliopatria } = require("./inputs.cjs");
  a.equal(manifest.length, 5);
  for (let item of manifest) {
    a.equal(new URL(item.url).protocol, "https:");
    a.match(item.url, /\/[0-9a-f]{40}\//);
    a.throws(
      () => verify(item.name, Buffer.from("not the requested file"), item.sha256),
      /integrity/,
    );
  }
  a.throws(() => unzipCliopatria(Buffer.alloc(28)), /zip/i);
});
test("the editorial tables preserve sources and use matching tags and languages", () => {
  const { readEditorial } = require("./editorial.cjs");
  const { stories, empires, refs, outcomes, manual } = readEditorial();
  a.equal(stories.length, 22);
  a.equal(stories.flatMap((r) => r.steps).length, 123);
  a.equal(empires.length, 32);
  a.equal(Object.keys(outcomes).length, 54);
  a.equal(Object.keys(manual).length, 1616);
  for (const [key, [fr, ar]] of Object.entries(manual)) {
    a.ok(fr && ar && /[ء-ي]/u.test(ar), key);
    a.doesNotMatch(fr + ar, /[<>\p{Cc}�]/u);
  }
  a.notDeepEqual(manual.Wei, manual.Wey);
  a.match(manual["Liu Song Dynasty"][0], /Liu Song/);
  a.match(manual["Korea, People's Republic of"][0], /démocratique/);
  for (const name of ["Alabama", "Missouri", "Nayarit", "Montana"])
    a.ok(!Object.hasOwn(require("./frozen/labels.json"), name));
  for (let s of stories)
    for (let p of s.steps) {
      a.ok(refs[p.ref]?.en);
      for (let t of [p.title, p.body]) {
        a.equal(t.length, 3);
        a.match(t[2], /[ء-ي]/u);
      }
    }
  for (let [id, record] of Object.entries(outcomes)) {
    a.match(id, /^Q\d+$/);
    a.equal(new URL(record.url).protocol, "https:");
    a.equal(record.text.length, 3);
    a.match(record.text[2], /[ء-ي]/u);
  }
});
test("qualifications distinguish disputed map labels and unrelated background links", () => {
  const items = require("./qualifications.json");
  a.equal(items["Livonian Conference"].topic, null);
  a.equal(items["Kingdom of Numidia"].topic, "Numidia");
  a.equal(items["Kingdom of Monaco"].title, "Principality of Monaco");
  a.equal(items["Maya"].topic, null);
  a.equal(Object.keys(items).length, 109);
  a.equal(items["M?ori"].title, "Māori");
  a.equal(items["?"].topic, null);
  a.equal(items["Oman (British Raj)"].title, "Oman");
  a.equal(items["Kingdom of Dunoting"].topic, null);
  a.equal(items["French Louisiana"].topic, null);
  for (const { note, source, topic } of Object.values(items)) {
    a.equal(note.length, 3);
    a.match(note[2], /[ء-ي]/u);
    for (const phrase of note) a.ok(phrase && phrase.trim() === phrase);
    if (source) a.equal(new URL(source).protocol, "https:");
    if (topic) a.doesNotMatch(topic, /https?|wikipedia|[.?]/);
  }
});
test("generated manifests cover raw metadata, geometry windows and languages", () => {
  const { verifyResult } = require("./verify.cjs");
  a.throws(() => verifyResult({}), /missing/i);
  const hash = JSON.parse(bytes("frozen/checksums.json"));
  a.ok(Object.keys(hash).length >= 100);
  for (let f of [
    "sites",
    "stories",
    "labels",
    "manual",
    "empires",
    "quakes",
    "belligerents",
    "outcomes",
    "battles",
    "maps/117",
    "maps/1871",
  ])
    a.match(hash[f + ".json"], /^[\da-f]{64}$/);
});
test("an aggregate retains its source components for each interval", () => {
  const { generateEmpires } = require("./areas.cjs");
  const rows = ["British Colonial Empire", "Kingdom of Great Britain;British Colonial Empire"];
  const features = rows.map((Components, i) => ({
    properties: {
      Name: "(British Empire)",
      Type: "POLITY",
      Components,
      FromYear: 1706 + 3 * i,
      ToYear: 1708 + 3 * i,
      Area: 1000 * (i + 1),
    },
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [0, 0],
        ],
      ],
    },
  }));
  let result;
  generateEmpires([{ name: "British Empire" }], features, (_, p) => (result = p));
  a.deepEqual(
    result.components,
    rows.map((v) => v.split(";")),
  );
});
test("Maynila excludes the disconnected Ryukyu components and withholds combined area", () => {
  const { mapPolygons } = require("./atlas.cjs");
  const luzon = [
    [
      [120.95, 14.55],
      [121.1, 14.62],
      [121.1, 14.5],
      [120.95, 14.55],
    ],
  ];
  const ryukyu = [
    [
      [127, 26],
      [128, 26],
      [128, 27],
      [127, 26],
    ],
  ];
  const g = { type: "MultiPolygon", coordinates: [luzon, ryukyu] };
  const result = mapPolygons({ Name: "Maynila", Wikidata: "Q4401247", Area: 2923 }, g);
  a.deepEqual(result.polygons, [luzon]);
  a.equal(result.area, null);
  a.throws(
    () =>
      mapPolygons(
        { Name: "Maynila", Wikidata: "Q4401247" },
        { type: "Polygon", coordinates: ryukyu },
      ),
    /Maynila/,
  );
  a.deepEqual(mapPolygons({ Name: "Other", Area: 124.7 }, g), {
    polygons: [luzon, ryukyu],
    area: 125,
  });
});
test("new source observations require real dates, coordinates and published status", () => {
  const { selectedQuakes, participants, combine, topics } = require("./refresh.cjs");
  const base = {
    id: 1,
    publish: true,
    year: -3,
    locationName: " City   A ",
    eqMagnitude: 8,
    longitude: 34,
    latitude: -8,
    tsunamiEventId: 42,
  };
  const invalid = [
    { year: 0 },
    { year: 2024 },
    { publish: false },
    { longitude: null },
    { latitude: 91 },
    { eqMagnitude: 7 },
  ];
  const list = selectedQuakes([base, ...invalid.map((r) => ({ ...base, ...r }))]);
  a.deepEqual(list, [{ id: 1, y: -3, x: 34, z: 8, location: "City A", m: 8, tsunami: true }]);
  const claim = (id, rank) => ({ rank, mainsnak: { datavalue: { value: { id } } } });
  a.deepEqual(
    participants({
      claims: {
        P710: [claim("Q1", "normal"), claim("Q2", "deprecated"), claim("Q3", "preferred")],
      },
    }).participants,
    ["Q3"],
  );
  const labels = {
    Q145: ["United Kingdom", "Royaume-Uni", "المملكة المتحدة"],
    Q161885: ["Kingdom of Great Britain", "", ""],
  };
  a.deepEqual(
    combine({ Q6: { participants: ["Q145", "Q161885"], winners: [] } }, labels).roles.Q6
      .participants,
    ["Q161885"],
  );
  a.ok(topics().includes("Founding of Rome"));
});
