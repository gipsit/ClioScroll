const test = require("node:test"),
  a = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const dir = path.join(__dirname, "../dist"),
  ctx = vm.createContext({});
function load(name) {
  vm.runInContext(fs.readFileSync(path.join(dir, name + ".js"), "utf8"), ctx);
}
test("dates skip year zero and never use a future map", () => {
  load("core");
  a.equal(ctx.date(-1), "1 BCE");
  a.equal(ctx.date(1914), "1914 CE");
  a.equal(ctx.snapshot([-1, 100, 200], 99), -1);
  a.equal(ctx.snapshot([-1, 100], 100), 100);
});
test("settlements respect time and changing names", () => {
  load("cities");
  a.ok(ctx.places(100).some((p) => p.name === "Rome"));
  a.ok(!ctx.places(100).some((p) => p.name === "New York"));
  a.ok(
    ctx
      .places(1500)
      .some((p) => p.name === "Istanbul" || p.name === "Constantinople"),
  );
  a.ok(ctx.places(1914).some((p) => p.name === "New York"));
});
test("every snapshot has usable geometry", () => {
  load("index");
  a.ok(ctx.years.length >= 50);
  ctx.receive = (y, rows) => {
    a.ok(rows.length);
    for (const [n, d, x, z] of rows) {
      a.ok(d.startsWith("M"));
      a.ok(Number.isFinite(x + z));
      a.ok(!d.includes("NaN"));
    }
    ctx.last = y;
  };
  for (let y of ctx.years) {
    load("data/" + y);
    a.equal(ctx.last, y);
  }
});
test("date-specific profiles retain image credits and point comparisons", () => {
  load("notes");
  load("art");
  a.match(ctx.period("Rome", 100)[4], /imperial/);
  a.notEqual(ctx.period("Rome", 100)[3], ctx.period("Rome", 1900)[3]);
  for (let [file, title, author, license] of Object.values(ctx.art)) {
    a.ok(title && author && license);
    a.ok(fs.statSync(path.join(dir, file)).size > 500);
  }
  ctx.receive = (y, rows, h) => {
    a.ok(h["12.49,-41.9"]);
    a.ok(rows.some((r) => r[0] === "Roman Empire"));
  };
  load("data/100");
});
