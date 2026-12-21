const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");

function load(...files) {
  const ctx = vm.createContext({ URLSearchParams });
  for (const name of files)
    vm.runInContext(fs.readFileSync(path.resolve(__dirname, "../docs", name + ".js"), "utf8"), ctx);
  return ctx;
}
const basic = {
  year: 1914, x: 12.1234, z: -41.892, zoom: 2.23, lang: "fr",
  id: "c12490_-41900_-750", tab: "art", layers: "10110",
  theme: "paper", palette: "accessible",
};

test("views round-trip location, signed dates, languages, layers and paired maps", () => {
  const { encodeView, decodeView } = load("state");
  for (const v of [
    basic,
    { ...basic, focus: true },
    { ...basic, extra: { regions: "asia,africa", from: "-1500", to: "400" } },
    { ...basic, year: -5000, x: -178, z: 72, zoom: 0.12, id: "r-5000_45", lang: "ar" },
    { ...basic, year: 2022, id: "", tab: "border", lang: "en", zoom: 48, layers: "00000" },
    ...["split", "overlay", "difference"].map((mode) => ({
      ...basic, compare: { year: -1, mode, amount: 56 },
      overlay: { id: "map-33", opacity: 0 }, events: true,
    })),
  ]) {
    const hash = encodeView({ ...v, collection: "Private", notes: "secret" });
    assert.match(hash, /^#v=1&/);
    assert.doesNotMatch(hash, /Private|secret/);
    assert.deepEqual(JSON.parse(JSON.stringify(decodeView(hash))), v);
    assert.equal(encodeView(decodeView(hash)), hash);
  }
});

test("a malformed or ambiguous shared view is rejected as a whole", () => {
  const { encodeView, decodeView } = load("state"),
    valid = encodeView(basic);
  for (const invalid of [
    null, undefined, 17, {}, [], "", "#", "#foo", "#v=1&y=1914",
    valid.replace("v=1", "v=2"), valid + "&lang=en", valid + "&__proto__=1",
    valid + "&x_constructor=1", valid + "&x_tags=%3Cscript%3E", valid + "&x_filter=" + "z".repeat(81),
    valid + "&focus=0", valid + "&focus=yes", valid + "&focus=1&focus=1",
    valid.replace(basic.id, "") + "&focus=1",
    valid + "&other=%E0%A4%A", valid + "&mode=split", valid + "&opacity=4",
    valid + "&y=2022", valid.replace("lang=fr", "lang=de"),
    valid.replace("y=1914", "y=0"), valid.replace("y=1914", "y=2023"),
    valid.replace("y=1914", "y=-5001"), valid.replace("y=1914", "y=1e3"),
    valid.replace("x=12.1234", "x=Infinity"), valid.replace("x=12.1234", "x="),
    valid.replace("z=-41.892", "z=-91"), valid.replace("zoom=2.23", "zoom=49"),
    valid.replace("zoom=2.23", "zoom=0"), valid.replace("layers=10110", "layers=1012"),
    valid.replace("tab=art", "tab=__proto__"), valid.replace("theme=paper", "theme=foo"),
    valid.replace(basic.id, "<script>"), valid + "&overlay=../x&opacity=45",
    valid + "&compare=1910&mode=split&amount=101", valid + "x".repeat(8000),
  ]) assert.equal(decodeView(invalid), null, String(invalid).slice(0, 150));
  assert.equal(encodeView({ ...basic, x: NaN }), "");
  assert.equal(encodeView({ ...basic, year: 0 }), "");
  assert.equal(encodeView({ ...basic, focus: true, id: "" }), "");
  assert.equal(encodeView({ ...basic, focus: "1" }), "");
});

test("bookmarks are bounded plain data and reject corrupt or injected records", () => {
  const { readCollections, encodeView } = load("state"),
    item = { name: "Rome", hash: encodeView(basic) },
    good = { name: "Field notes", items: [item] },
    parse = (data) => JSON.parse(JSON.stringify(readCollections(data)));
  for (const input of ["", null, "{", "null", "false", '{"items":[]}'])
    assert.deepEqual(parse(input), []);
  const dirty = [{ name: "", items: [item] }, { ...good, items: [null, {}, item, { name: 1 }, { ...item, hash: "#?" }] }];
  assert.deepEqual(parse(JSON.stringify(dirty)), [good]);
  assert.ok(parse(JSON.stringify(Array(1000).fill(good))).length <= 40);
  assert.ok(parse(JSON.stringify([{ ...good, items: Array(4000).fill(item) }]))[0]?.items.length <= 200);
});

test("adjacent shapes with identical starting colors are separated in every palette", () => {
  const { regionColors } = load("palette"),
    rows = [
      { name: "a", d: "M0,0L1,0L1,1L0,1Z" },
      { name: "m", d: "M1,0L2,0L2,1L1,1Z" },
      { name: "y", d: "M1,1L2,1L2,2L1,2Z" },
      { name: "", d: "M5,0L6,0L6,1Z" },
    ];
  const variants = new Set();
  for (const theme of ["classic", "night", "paper"])
    for (const palette of ["standard", "accessible"]) {
      const colors = regionColors(rows, theme, palette);
      assert.notEqual(colors.get(rows[0]), colors.get(rows[1]));
      assert.notEqual(colors.get(rows[1]), colors.get(rows[2]));
      assert.match(colors.get(rows[3]), /^#[\da-f]{6}$/i);
      const again = regionColors(rows, theme, palette);
      assert.equal(again.get(rows[0]), colors.get(rows[0]));
      variants.add([...colors.values()].join(","));
    }
  assert.ok(variants.size >= 4);
});
