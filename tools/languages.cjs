const launch = require("./launch.cjs"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  os = require("node:os");
const url = process.argv[2] || "https://atlas.test/ClioScroll/",
  root = path.resolve(__dirname, "../docs");
(async () => {
  const browser = await launch();
  try {
    for (const width of [1440, 390, 320]) {
      const p = await browser.newPage({
          locale: "fr-FR",
          serviceWorkers: process.argv[2] ? "allow" : "block",
          viewport: { width, height: width === 1440 ? 900 : 844 },
          reducedMotion: "reduce",
        }),
        errors = [];
      p.on("pageerror", (e) => {
        console.error(e);
        errors.push(e.message);
      });
      p.setDefaultTimeout(12000);
      if (!process.argv[2])
        await p.route("**/*", (route) => {
          let u = new URL(route.request().url()),
            file = path.resolve(
              root,
              u.pathname.slice("/ClioScroll/".length) || "index.html",
            );
          return u.origin === "https://atlas.test" &&
            file.startsWith(root + path.sep)
            ? route.fulfill({ path: file })
            : route.abort();
        });
      const snap = (n) =>
        p.screenshot({
          path: path.join(os.tmpdir(), "clio-" + n + width + ".png"),
        });
      const lang = async (l) => {
        await p.selectOption("#language", l);
        assert.equal(await p.getAttribute("html", "lang"), l);
        assert.equal(
          await p.getAttribute("html", "dir"),
          l === "ar" ? "rtl" : "ltr",
        );
      };
      const load = async (l) => {
        await p.goto(url);
        await p.waitForFunction(() => shown === 1914 && terrain.complete);
        assert.equal(await p.inputValue("#language"), l);
      };
      await load("en");
      await lang("fr");
      const cookie = (await p.context().cookies(url)).find(
        (c) => c.name === "clioscroll_lang",
      );
      assert.equal(cookie.value, "fr");
      assert.equal(cookie.path, new URL(".", url).pathname);
      assert.equal(cookie.secure, url.startsWith("https:"));
      assert.ok(cookie.expires > Date.now() / 1000 + 360 * 86400);
      await load("fr");
      await snap("fr");
      await p.click("#about");
      assert.doesNotMatch(await p.innerText("#guide"), /guide\d|undefined/);
      await p.keyboard.press("Escape");
      await p.fill("#search", "Londres");
      assert.match(await p.innerText("#results"), /Londres/);
      await p.keyboard.press("Escape");
      await p.click("#when");
      await p.fill("#number", "100");
      await p.selectOption("#era", "CE");
      await p.click(".primary");
      await p.waitForFunction(() => shown === 100);
      await p.fill("#search", "Rome");
      await p.keyboard.press("Enter");
      await p.click("[data-kind=art]");
      await p.waitForFunction(
        () => document.querySelector("#exhibitBody img")?.naturalWidth > 0,
      );
      await snap("rome-fr");
      const state = () =>
        p.evaluate(() => [year, zoom, selected.name, activeView]);
      const before = await state();
      assert.deepEqual([before[0], before[2], before[3]], [100, "Rome", "art"]);
      await lang("ar");
      assert.deepEqual(await state(), before);
      assert.equal(await p.innerText("#story h2"), "روما");
      assert.match(await p.innerText("#exhibitBody"), /[ء-ي]/);
      await snap("ar");
      if (process.argv[2] && width === 1440) {
        await p.waitForTimeout(3500);
        console.log(
          "Online background",
          await p.innerText("#readMore"),
          await p.getAttribute("#readMore", "href"),
        );
      }
      await load("ar");
      await snap("home-ar");
      await p.fill("#search", "روما");
      assert.match(await p.innerText("#results"), /روما/);
      await lang("en");
      await load("en");
      await p.context().clearCookies();
      await p.addInitScript(() =>
        Object.defineProperty(document, "cookie", {
          get() {
            throw Error("blocked");
          },
          set() {
            throw Error("blocked");
          },
        }),
      );
      await load("en");
      await lang("fr");
      await load("fr");
      await p.addInitScript(() =>
        Object.defineProperty(window, "localStorage", {
          get() {
            throw Error("blocked");
          },
        }),
      );
      await load("en");
      await lang("ar");
      await load("en");
      assert.deepEqual(errors, []);
      console.log(width, "passed", os.tmpdir());
      await p.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
