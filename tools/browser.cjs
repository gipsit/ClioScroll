const launch = require("./launch.cjs"),
  assert = require("node:assert/strict"),
  path = require("path");
(async () => {
  let b = await launch(),
    url =
      process.argv[2] ||
      require("url").pathToFileURL(
        path.resolve(__dirname, "../docs/index.html"),
      ).href;
  try {
    for (let width of [1440, 390]) {
      let p = await b.newPage({
          viewport: { width, height: width === 390 ? 844 : 900 },
          offline: url.startsWith("file:"),
          reducedMotion: "reduce",
        }),
        errors = [];
      p.on("pageerror", (e) => {
        console.error(e);
        errors.push(e.message);
      });
      p.setDefaultTimeout(12000);
      await p.goto(url);
      await p.waitForFunction(() => shown === 1914 && terrain.complete);
      await p.waitForTimeout(300);
      console.log(
        width,
        await p.evaluate(() => [
          years.length,
          performance.getEntriesByType("navigation")[0].loadEventEnd,
          performance
            .getEntriesByType("resource")
            .reduce((s, r) => s + r.transferSize, 0),
          performance
            .getEntriesByType("resource")
            .filter((r) => r.name.includes("/gallery/")).length,
        ]),
      );
      const snap = (n) =>
        p.screenshot({
          path: path.join(
            require("os").tmpdir(),
            "clioscroll-" + n + width + ".png",
          ),
        });
      async function go(y) {
        await p.click("#when");
        await p.fill("#number", String(Math.abs(y)));
        await p.selectOption("#era", y < 0 ? "BCE" : "CE");
        await p.click(".primary");
        await p.waitForFunction(
          (y) => year === y && shown === snapshot(years, y),
          y,
        );
      }
      async function search(n) {
        await p.fill("#search", n);
        await p.keyboard.press("Enter");
        await p.waitForSelector("#exhibits");
      }
      async function tab(k) {
        await p.click("[data-kind=" + k + "]");
        await p.waitForFunction(() => {
          if ($("exhibitBody").getAttribute("aria-busy") === "true") return false;
          let e = document.querySelector("#exhibitBody img");
          return !e || e.naturalWidth > 0;
        });
      }
      await snap("home");
      await search("Paris");
      await tab("map");
      assert.match(await p.innerText("#exhibitBody"), /Bartholomew/);
      await snap("maps");
      await p.locator("#exhibitBody .enlarge").first().click();
      await p.waitForSelector("#viewer[open]");
      await p.keyboard.press("Escape");
      await tab("art");
      assert.match(await p.innerText("#exhibitBody"), /Galeries Lafayette/);
      await snap("photos");
      await tab("border");
      await go(1915);
      assert.match(await p.innerText("#exhibitBody"), /CShapes/);
      await p.click("#detail .close");
      await p.click("#home");
      await snap("annual");
      await go(1916);
      await go(1921);
      await go(1991);
      await go(2019);
      await go(2022);
      await go(-5000);
      await go(100);
      await search("Rome");
      assert.match(await p.innerText("#exhibits"), /Approximate extent/);
      await tab("art");
      assert.match(await p.innerText("#exhibitBody"), /denarius/);
      await snap("coin");
      await tab("map");
      assert.match(await p.innerText("#exhibitBody"), /Modern reconstruction/);
      await go(101);
      assert.match(await p.innerText("#exhibits"), /Earlier map/);
      await p.click("#detail .close");
      await go(-5000);
      await search("Uruk");
      await go(-3900);
      await tab("art");
      assert.match(await p.innerText("#exhibitBody"), /No verified/);
      await p.click("#detail .close");
      assert.deepEqual(errors, []);
      console.log(width, "passed");
      await p.close();
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
