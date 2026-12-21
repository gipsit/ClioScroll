const { test, before, after } = require("node:test"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url"),
  launch = require("./launch.cjs");

const root = path.resolve(__dirname, "../docs"),
  file = pathToFileURL(path.join(root, "index.html")).href,
  host = "https://atlas.test";
let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });

async function atlas(t, { offline = false, intercept } = {}) {
  // Only offline.cjs has a real origin for service worker installation.
  const p = await browser.newPage({ offline, serviceWorkers: "block", reducedMotion: "reduce" }),
    errors = [];
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  p.on("pageerror", (error) => errors.push(error.message));
  p.setDefaultTimeout(8000);
  if (!offline) {
    await p.route("**/*", async (route) => {
      const url = new URL(route.request().url()),
        local = path.resolve(root, url.pathname.slice(1) || "index.html");
      if (url.origin !== host || !local.startsWith(root + path.sep))
        return route.abort();
      if (await intercept?.(url.pathname, route)) return;
      await route.fulfill({ path: local });
    });
  }
  await p.goto(offline ? file : host);
  await p.waitForFunction(() => shown === 1914);
  return p;
}

async function showYear(p, y) {
  await p.evaluate((y) => setYear(y), y);
  await p.waitForFunction((y) => year === y && shown === snapshot(years, y), y);
}
async function selectParis(p) {
  await p.fill("#search", "Paris");
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => selected?.name === "Paris");
}

test("China selects the active 1914 Republic of China alias", async (t) => {
  const p = await atlas(t);
  await p.fill("#search", "China");
  assert.match(await p.locator("#results button").first().innerText(), /Republic of China.*1914/s);
  await p.keyboard.press("Enter");
  assert.deepEqual(await p.evaluate(() => [year, selected?.name]), [1914, "Republic of China"]);
});

test("1990 Saint Petersburg finds the next year across repeated windows", async (t) => {
  const p = await atlas(t);
  await showYear(p, 1990);
  await p.fill("#search", "Saint Petersburg");
  const result = p.locator("#results button").filter({ hasText: /^Saint Petersburg/ });
  assert.equal(await result.count(), 1);
  assert.match(await result.innerText(), /1991 CE/);
  await result.click();
  await p.waitForFunction(() => selected?.name === "Saint Petersburg");
  assert.equal(await p.evaluate(() => year), 1991);
});

test("language changes preserve the 1800 United Kingdom polygon west of 70° W", async (t) => {
  const p = await atlas(t);
  await showYear(p, 1800);
  const location = await p.evaluate(() => {
    const r = rows.find((p) => p.name === "United Kingdom" && p.x < -70);
    focusPlace(r);
    return [r.x, r.z];
  });
  for (const lang of ["fr", "ar", "en"]) {
    await p.selectOption("#language", lang);
    assert.deepEqual(await p.evaluate(() => [selected.x, selected.z]), location);
  }
  const id = await p.evaluate(() => selected.id);
  assert.match(id, /^[a-z0-9_-]+$/i);
  await p.reload();
  await showYear(p, 1800);
  assert.deepEqual(await p.evaluate((id) => {
    const r = rows.find((p) => p.id === id);
    return [r.x, r.z];
  }, id), location);
});

test("keyboard and pointer searches pause a playing timeline", async (t) => {
  const p = await atlas(t);
  for (const method of ["pointer", "shortcut"]) {
    await p.click("#play");
    assert.equal(await p.getAttribute("#play", "aria-label"), "Pause timeline");
    if (method === "pointer") await p.click("#search");
    else await p.keyboard.press("/");
    assert.equal(await p.getAttribute("#play", "aria-label"), "Play timeline");
    await p.fill("#search", "Paris");
    assert.equal(await p.evaluate(() => Boolean(timer)), false);
    await p.keyboard.press("Escape");
  }
});

test("Escape dismisses search or layers before the underlying profile", async (t) => {
  const p = await atlas(t);
  await selectParis(p);
  await p.fill("#search", "Rome");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Escape");
  assert.equal(await p.isVisible("#results"), false);
  assert.equal(await p.isVisible("#detail"), true);
  assert.equal(await p.evaluate(() => selected?.name), "Paris");
  await p.click("#layers");
  await p.keyboard.press("Escape");
  assert.equal(await p.isVisible("#options"), false);
  assert.equal(await p.isVisible("#detail"), true);
  await p.keyboard.press("Escape");
  assert.equal(await p.isVisible("#detail"), false);
});

test("a rejected 3000 CE does not poison the reopened year dialog", async (t) => {
  const p = await atlas(t);
  await p.click("#when");
  await p.fill("#number", "3000");
  await p.click("#yearForm .primary");
  assert.equal(await p.locator("#number").evaluate((n) => n.validity.customError), true);
  await p.click("#goto .close");
  await p.click("#when");
  assert.equal(await p.inputValue("#number"), "1914");
  assert.equal(await p.locator("#number").evaluate((n) => n.checkValidity()), true);
  await p.click("#yearForm .primary");
  assert.equal(await p.isVisible("#goto"), false);
});

test("the offline logo opens the atlas instead of a directory", async (t) => {
  const p = await atlas(t, { offline: true });
  await showYear(p, 1800);
  assert.equal(await p.locator(".brand").evaluate((a) => a.href), file);
  // Clicking the local logo may resolve before the replacement document's scripts.
  await Promise.all([p.waitForEvent("load"), p.click(".brand")]);
  await p.waitForFunction(() => shown === 1914);
  assert.equal(p.url(), file);
});

test("a missing map clears its source and selection, then retries successfully", async (t) => {
  let failures = 0;
  const p = await atlas(t, {
    async intercept(name, route) {
      if (name === "/data/1800.js" && failures++ === 0) {
        await route.abort();
        return true;
      }
    },
  });
  await selectParis(p);
  await p.waitForFunction(() => !frame);
  await p.evaluate(() => { window.previousMap = map.toDataURL(); });
  await p.evaluate(() => setYear(1800));
  await p.waitForFunction(() => $("status").textContent.includes("unavailable") && !frame);
  assert.ok(await p.evaluate(() => map.toDataURL() !== window.previousMap), "Drop the previous borders on failure");
  assert.deepEqual(await p.evaluate(() => [
    year, shown, rows.length, cities.length, selected, target, $("sourceTag").textContent,
  ]), [1800, null, 0, 0, null, null, ""]);
  await showYear(p, 1800);
  assert.match(await p.innerText("#sourceTag"), /1800.*Historical Basemaps/);
  assert.equal(await p.isVisible("#detail"), false);
  await selectParis(p);
});

for (const source of ["focused link", "suggested visit"]) {
  test("retrying a failed date restores the explicit " + source + " only until dismissal or a new date", async (t) => {
    let blocked = true;
    const p = await atlas(t, { async intercept(name, route) {
      if (blocked && name === "/data/100.js") { await route.abort(); return true; }
    } });
    const hash = await p.evaluate(() => encodeView({ ...exploration.capture(), year: 100,
      id: "c12490_-41900_-750", focus: true }));
    async function fail() {
      if (source === "focused link") {
        await p.evaluate(() => dispatchEvent(new Event("pagehide")));
        await p.goto(host + "/" + hash);
      } else {
        await p.focus("#search");
        await p.locator("#results button").filter({ hasText: /^Rome/ }).click();
      }
      await p.waitForFunction(() => $("status").textContent.includes("unavailable"));
      assert.equal(await p.isVisible("#detail"), false);
    }
    await fail();
    await showYear(p, 1914);
    assert.equal(await p.isVisible("#detail"), false);
    await fail();
    await p.setViewportSize({ width: 390, height: 844 });
    blocked = false;
    await p.click("#when");
    await p.click("#yearForm .primary");
    await p.waitForFunction(() => shown === 100 && !frame);
    assert.equal(await p.isVisible("#detail"), true);
    assert.equal(await p.innerText("#story h2"), "Rome");
    const view = await p.evaluate(() => { dispatchEvent(new Event("pagehide")); return exploration.capture(); });
    assert.equal(view.id, "c12490_-41900_-750");
    assert.equal(view.focus, true);
    if (source === "focused link") assert.match(p.url(), /id=c12490_-41900_-750.*&focus=1/);
    blocked = true;
    await p.goto(host + "/?fresh");
    await p.waitForFunction(() => shown === 1914);
    await fail();
    await p.keyboard.press("Escape");
    blocked = false;
    await showYear(p, 100);
    assert.equal(await p.isVisible("#detail"), false);
  });
}

test("year changes hold the last painted map until the requested borders are ready", async (t) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const p = await atlas(t, {
    async intercept(name) {
      if (name === "/data/1800.js" || name === "/annual/1990.js") await gate;
    },
  });
  // Compare the entire canvas, including terrain, borders and labels.
  const unchanged = () => p.evaluate(() => map.toDataURL() === window.previousMap);
  await p.waitForFunction(() => terrain.complete && !frame);
  await p.evaluate(() => {
    magnify(2);
    window.camera = [cx, cz, scale];
  });
  await p.waitForFunction(() => !frame);
  await p.evaluate(() => { window.previousMap = map.toDataURL(); });
  try {
    for (const [date, drag] of [[1991, false], [1800, true]]) {
      await p.evaluate(([y, drag]) => setYear(y, drag), [date, drag]);
      await p.waitForFunction((y) => shown === null && !frame && $("status").textContent.includes("Loading " + y), date);
      await p.evaluate(() => schedule());
      await p.waitForFunction(() => !frame);
      assert.ok(await unchanged(), "No empty frame while loading " + date);
      assert.deepEqual(await p.evaluate(() => [
        hits.length, rows.length, cities.length, $("sourceTag").hidden, exploration.ready(),
      ]), [0, 0, 0, true, false]);
    }
  } finally { release(); }
  await p.waitForFunction(() => shown === 1800 && !frame && decades.has(1990));
  assert.ok(!await unchanged(), "The new border layer was painted");
  assert.ok(await p.evaluate(() => [cx, cz, scale].every((n, i) => n === window.camera[i])));
  assert.match(await p.innerText("#sourceTag"), /1800.*Historical Basemaps/);
});

test("years sharing one observation reuse the terrain and border raster", async (t) => {
  const p = await atlas(t);
  await showYear(p, 100);
  await p.waitForFunction(() => terrain.complete && !frame);
  await p.evaluate(() => {
    const c = backdrop.getContext("2d"), fill = c.fillRect.bind(c);
    window.repaints = 0;
    c.fillRect = (...args) => { window.repaints++; fill(...args); };
  });
  await showYear(p, 101);
  await p.waitForFunction(() => !frame);
  assert.deepEqual(await p.evaluate(() => [year, shown, window.repaints]), [101, 100, 0]);
  assert.match(await p.innerText("#status"), /100 CE/);
});

test("a map click cancels the profile pending a delayed map", async (t) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const p = await atlas(t, {
    async intercept(name) {
      if (name === "/data/1800.js") await gate;
    },
  });
  await selectParis(p);
  try {
    await p.evaluate(() => setYear(1800));
    await p.waitForFunction(() => shown === null && target?.name === "Paris");
    await p.click("#map", { position: { x: 410, y: 260 } });
  } finally {
    release();
  }
  await p.waitForFunction(() => shown === 1800);
  assert.equal(await p.isVisible("#detail"), false);
  assert.equal(await p.evaluate(() => selected), null);
  // Internal clearing should still carry a selection across a normal load.
  await selectParis(p);
  await showYear(p, 1815);
  assert.equal(await p.evaluate(() => selected?.name), "Paris");
});

test("a late decade response cannot overwrite a newer request or source", async (t) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const p = await atlas(t, {
    async intercept(name) {
      if (name === "/annual/1990.js") await gate;
    },
  });
  try {
    await p.evaluate(() => { setYear(1990); setYear(1991); });
    await p.waitForFunction(() => $("status").textContent.includes("1991"));
    assert.equal(await p.textContent("#sourceTag"), "");
    await showYear(p, 1800);
  } finally {
    release();
  }
  await p.waitForFunction(() => decades.has(1990));
  assert.deepEqual(await p.evaluate(() => [year, shown]), [1800, 1800]);
  assert.match(await p.innerText("#sourceTag"), /1800.*Historical Basemaps/);
  await showYear(p, 1991);
  assert.match(await p.innerText("#sourceTag"), /1991.*CShapes/);
});

test("missing gallery media keeps credits, text, and the map available", async (t) => {
  const p = await atlas(t, {
    async intercept(name, route) {
      if (name.startsWith("/gallery/")) {
        await route.abort();
        return true;
      }
    },
  });
  await selectParis(p);
  await p.click("[data-kind=map]");
  await p.waitForFunction(() => {
      if ($("exhibitBody").getAttribute("aria-busy") === "true") return false;
    const img = document.querySelector("#exhibitBody img");
    return !img || (img.complete && !img.naturalWidth);
  });
  assert.match(await p.innerText("#exhibitBody"), /Image unavailable/);
  assert.match(await p.innerText("#exhibitBody"), /Wikimedia Commons/);
  await p.click("[data-kind=border]");
  assert.equal(await p.isVisible("#inset"), true);
});

test("empty data and incomplete annual packs can be downloaded again", async (t) => {
  const broken = new Map([
    ["/data/1800.js", "receive(1800,[])"],
    ["/annual/1990.js", "registerDecade(1990,{dates:{},geometry:{}})"],
  ]);
  const p = await atlas(t, {
    async intercept(name, route) {
      if (!broken.has(name)) return;
      const body = broken.get(name);
      broken.delete(name);
      await route.fulfill({ contentType: "text/javascript", body });
      return true;
    },
  });
  for (const y of [1800, 1991]) {
    await p.evaluate((y) => setYear(y), y);
    await p.waitForFunction(() => $("map").getAttribute("aria-busy") === "false");
    assert.equal(await p.evaluate(() => shown), null);
    assert.match(await p.innerText("#status"), /unavailable/);
    await showYear(p, y);
    assert.ok(await p.evaluate(() => rows.length));
  }
});

test("one decade request serves multiple years without replacing the main view", async (t) => {
  let requests = 0;
  const p = await atlas(t, {
    intercept(name) {
      if (name === "/annual/1990.js") requests++;
    },
  });
  const [first, second, view] = await p.evaluate(async () => {
    const [a, b] = await Promise.all([loadSnapshot(1990), loadSnapshot(1991)]);
    return [a[0].id, b[0].id, shown];
  });
  assert.match(first, /^r1990_/);
  assert.match(second, /^r1991_/);
  assert.equal(view, 1914);
  assert.equal(requests, 1);
});
