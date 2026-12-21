const test = require("node:test"),
  a = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const dir = path.join(__dirname, "../docs"),
  ctx = vm.createContext({});
function load(name) {
  vm.runInContext(fs.readFileSync(path.join(dir, name + ".js"), "utf8"), ctx);
}
load("translations");
load("names");
load("labels");
load("language");
test("dates skip year zero and never use a future map", () => {
  load("core");
  a.equal(ctx.date(-1), "1 BCE");
  a.equal(ctx.date(1914), "1914 CE");
  a.equal(ctx.snapshot([-1, 100, 200], 99), -1);
  a.equal(ctx.snapshot([-1, 100], 100), 100);
});
test("settlements respect time and changing names", () => {
  load("sites");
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
    if (ctx.annual.includes(y)) {
      const k = Math.floor(y / 10) * 10;
      if (ctx.k !== k) {
        ctx.registerDecade = (key, p) => {
          ctx.k = key;
          ctx.pack = p;
        };
        load("annual/" + k);
      }
      const p = ctx.pack;
      a.ok(p.history[y]);
      a.ok(p.dates[y].length > 100);
      ctx.receive(
        y,
        p.dates[y].map(([id, name]) => [name, ...p.geometry[id]]),
      );
    } else load("data/" + y);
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
test("annual coverage, evidence quality and timeline round trips", () => {
  load("index");
  load("core");
  load("evidence");
  for (let y = 1886; y <= 2019; y++) a.ok(ctx.years.includes(y), String(y));
  a.equal(ctx.boundaryInfo(1501, 1500, 1).dateLabel, "Earlier map");
  a.equal(ctx.boundaryInfo(1915, 1915, 0).dateLabel, "Year match");
  a.match(ctx.boundaryInfo(100, 100, 1).precision, /Approximate/);
  a.match(ctx.boundaryInfo(1915, 1915, 0).source, /CShapes/);
  for (let y of ctx.years) a.equal(ctx.yearAt(ctx.position(y)), y);
});
test("archive dates, rights, locations and gaps", () => {
  load("gallery");
  load("archive");
  a.equal(ctx.gallery.length, 97);
  for (const g of ctx.gallery.concat(ctx.archive)) {
    if (g.provider === "The Cleveland Museum of Art") {
      a.ok(g.source.startsWith("https://clevelandart.org/"));
      a.equal(g.license, "CC0 1.0");
    } else a.ok(g.source.startsWith("https://commons.wikimedia.org/"));
    a.ok(g.credit && g.license && g.title && g.dating);
    a.ok(fs.statSync(path.join(dir, g.img)).size > 1000);
  }
  a.ok(
    ctx
      .picks("map", "France", "Europe", 1914, 2, -48)
      .some((g) => g.from === 1914),
  );
  a.ok(ctx.picks("art", "Rome", "Roman Empire", 100, 12, -42).length);
  a.equal(ctx.picks("art", "Rome", "Roman Empire", -5000, 12, -42).length, 0);
});
test("English default, localized dates, labels and stored preferences", () => {
  a.equal(ctx.language, "en");
  a.equal(ctx.date(-100), "100 BCE");
  a.equal(
    ctx.readLanguage({ cookie: "other=x; clioscroll_lang=fr" }, null),
    "fr",
  );
  a.equal(
    ctx.readLanguage(
      { cookie: "clioscroll_lang=invalid" },
      { getItem: () => "ar" },
    ),
    "ar",
  );
  a.equal(
    ctx.readLanguage(
      {
        get cookie() {
          throw Error();
        },
      },
      null,
    ),
    "en",
  );
  ctx.language = "fr";
  a.equal(ctx.place("London"), "Londres");
  a.match(ctx.date(-100), /av/);
  a.equal(ctx.t("Borders"), "Frontières");
  ctx.language = "ar";
  a.equal(ctx.place("Rome"), "روما");
  a.equal(ctx.t("Borders"), "الحدود");
  a.match(ctx.date(-100), /ق/);
  for (const lang of ["fr", "ar"]) {
    ctx.language = lang;
    for (let n of ctx.notes) a.notEqual(ctx.noteText(n), n[4]);
    for (let g of ctx.gallery) a.ok(ctx.picture(g).title);
  }
  ctx.language = "en";
});
