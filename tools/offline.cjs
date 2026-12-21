const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http"),
  { context, atlas, access, shot } = require("./atlas-page.cjs");

// A service worker must fetch the app from an actual secure context. Never
// forward unexpected requests to another server, including optional articles.
const docs = path.resolve(__dirname, "../docs");
async function mount(t, { prefix = "/ClioScroll/", width = 1440, height = 900, intercept, seed } = {}) {
  const requests = [], errors = [], state = { offline: false };
  const mime = { js: "text/javascript", css: "text/css", html: "text/html", txt: "text/plain",
    json: "application/json", webmanifest: "application/manifest+json", svg: "image/svg+xml",
    png: "image/png", webp: "image/webp", jpg: "image/jpeg" };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const key = url.pathname.slice(prefix.length) || "index.html", local = path.resolve(docs, key);
    if (!url.pathname.startsWith(prefix) || !local.startsWith(docs + path.sep) ||
        !fs.existsSync(local) || !fs.statSync(local).isFile()) return res.writeHead(404).end();
    requests.push(key);
    if (state.offline) return res.writeHead(503).end();
    if (intercept?.(key, res, url, req)) return;
    res.writeHead(200, { "Content-Type": mime[path.extname(local).slice(1)] || "application/octet-stream",
      "Cache-Control": "no-store" });
    res.end(fs.readFileSync(local));
  });
  await new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const url = "http://127.0.0.1:" + server.address().port + prefix;
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const ctx = await context({ viewport: { width, height }, hasTouch: true, reducedMotion: "reduce" });
  t.after(async () => {
    await ctx.close();
    assert.deepEqual(errors, []);
  });
  ctx.setDefaultTimeout(15000);
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1:)/, (r) => r.abort());
  ctx.on("page", (page) => page.on("pageerror", (e) => errors.push(e.message)));
  const p = await ctx.newPage();
  if (seed) {
    await p.goto(url + "LICENSE.txt");
    await p.evaluate(seed, url);
  }
  await p.goto(url);
  await p.waitForFunction(() => shown === 1914 && terrain.complete && !frame);
  async function disconnect() {
    state.offline = true;
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    // Firefox's offline emulation cancels navigation ahead of the worker.
    // Closing the server cuts the origin off completely on every engine.
    if (ctx.browser().browserType().name() !== "firefox") await ctx.setOffline(true);
  }
  return { p, ctx, url, state, requests, disconnect };
}

async function openPacks(p) {
  await p.click("#explore");
  assert.equal(await p.locator("#offlineSection").count(), 1, "Missing pack controls");
  if (!await p.evaluate(() => $("offlineSection").open)) await p.click("#offlineSection summary");
}
async function ready(p) {
  await openPacks(p);
  await p.waitForFunction(() => navigator.serviceWorker.controller && $("offlineSection").dataset.state === "ready");
}
const pack = (id) => '[data-pack="' + id + '"]';
const action = (id, name) => pack(id) + ' [data-action="' + name + '"]';
const status = (p, id, state) => p.waitForSelector(pack(id) + '[data-state="' + state + '"]');

for (const prefix of ["/ClioScroll/", "/school/atlas/"]) {
  test("installable shell reloads the 1914 map and a share link offline under " + prefix, async (t) => {
    const { p, ctx, url, requests, disconnect } = await mount(t, { prefix });
    const manifestURL = await p.evaluate(() => document.querySelector('link[rel="manifest"]')?.href);
    assert.ok(manifestURL?.startsWith(url), "Missing local manifest");
    const manifest = await (await ctx.request.get(manifestURL)).json();
    for (const key of ["start_url", "scope", "id"]) assert.equal(new URL(manifest[key], manifestURL).href, url);
    assert.equal(manifest.display, "standalone");
    for (const n of [192, 512]) assert.ok(manifest.icons.some((i) => i.sizes === n + "x" + n));
    assert.ok(manifest.icons.some((i) => i.purpose === "maskable"));
    await ready(p);
    assert.equal(requests.filter((key) => /^(?:history\/\w{2}|evolution|gallery|overlays)\//.test(key)).length, 0);
    assert.equal((await p.evaluate(async () => (await navigator.serviceWorker.ready).scope)), url);
    await p.keyboard.press("Escape");
    await p.selectOption("#language", "ar");
    const hash = await p.evaluate(() => encodeView(exploration.capture()));
    await disconnect();
    for (const target of [url, url + "index.html" + hash]) {
      await p.goto("about:blank");
      const response = await p.goto(target);
      assert.equal(response.status(), 200);
      await p.waitForFunction(() => shown === 1914 && rows.length > 90 && terrain.naturalWidth > 0 && !frame);
      assert.equal(await p.evaluate(() => language), "ar");
    }
    await shot(p, "offline-1914-" + prefix.split("/")[1]);
  });
}

test("a failed pack download stays out of saved maps and can be retried, used offline and removed", async (t) => {
  let fail = true;
  const { p, disconnect, url } = await mount(t, { intercept(key, response) {
    if (fail && key.endsWith("/wm14675489.js")) { response.writeHead(503).end(); return true; }
  } });
  await ready(p);
  const id = "overlays";
  await p.click(action(id, "save"));
  await status(p, id, "error");
  fail = false;
  await p.click(action(id, "save"));
  await status(p, id, "installed");
  await disconnect();
  const hash = await p.evaluate(() => encodeView({ ...exploration.capture(),
    overlay: { id: "wm14675489", opacity: 66 } }));
  await p.goto("about:blank");
  await p.goto(url + hash);
  await p.waitForFunction(() => shown === 1914 && historicMaps.ready() && !frame && !$("overlayBar").hidden);
  assert.equal(await p.inputValue("#overlayOpacity"), "66");
  await ready(p);
  await p.click(action(id, "remove"));
  await status(p, id, "available");
  await p.reload();
  await p.waitForSelector("#overlayRetry");
  assert.equal(await p.evaluate(() => shown), 1914);
});

test("the extracted atlas explains that it already includes offline resources", async (t) => {
  const p = await atlas(t, { offline: true, width: 320, height: 844 });
  await openPacks(p);
  assert.match(await p.innerText("#offlineSection"), /index\.html/);
  assert.equal(await p.locator("[data-pack]").count(), 0);
  await access(p);
  await shot(p, "offline-extracted");
});

test("the offline library explains its limits and keeps all six packs reachable in both directions", async (t) => {
  const { p } = await mount(t, { width: 320, height: 568 });
  for (const lang of ["en", "fr", "ar"]) {
    await p.selectOption("#language", lang);
    await ready(p);
    assert.equal(await p.locator("[data-pack]").count(), 6);
    assert.ok(await p.evaluate(() => {
      const panel = $("explorer");
      return panel.scrollWidth <= panel.clientWidth + 1 &&
        [...panel.querySelectorAll("[data-pack]")].every((el) => el.scrollWidth <= el.clientWidth + 1);
    }), lang);
    await access(p);
    await p.locator(action("overlays", "save")).focus();
    await shot(p, "offline-packs-" + lang);
    assert.ok(await p.locator("#explorer .close").evaluate((el) => {
      const box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    }), "Keep a visible exit when reading the last pack");
    assert.match(await p.innerText(pack("overlays")), /9[.,٫]1|٩٫١/);
    await p.tap("#explorer .close");
    const about = await p.locator("#guide").textContent();
    assert.match(about, /ClioScroll-main\/docs\/index\.html/);
    assert.doesNotMatch(about, /undefined|guide\d+/);
  }
});

test("two tabs see the same staged download and cancellation leaves completed packs alone", async (t) => {
  let hold = true, corrupt = false;
  const { p, ctx, url, requests } = await mount(t, { intercept(key, response) {
    if (!key.endsWith("/wm14675489.js")) return;
    if (hold) return true;
    if (corrupt) {
      const bytes = fs.readFileSync(path.join(docs, key));
      bytes[bytes.length - 10] ^= 1;
      response.writeHead(200, { "Content-Type": "text/javascript" }).end(bytes);
      return true;
    }
  } });
  await ready(p);
  await p.click(action("stories", "save"));
  await status(p, "stories", "installed");
  const second = await ctx.newPage();
  await second.goto(url);
  await ready(second);
  await p.click(action("overlays", "save"));
  await status(second, "overlays", "downloading");
  await second.waitForFunction(() => document.querySelector('[data-pack=overlays] progress').value > 0);
  await second.click(action("overlays", "cancel"));
  for (const page of [p, second]) {
    await status(page, "overlays", "available");
    await status(page, "stories", "installed");
  }
  assert.ok(requests.filter((key) => key === "overlays/wm14675489.js").length <= 1);
  hold = false;
  corrupt = true;
  await p.click(action("overlays", "save"));
  await status(p, "overlays", "error");
  assert.equal(await p.evaluate(async () => (await caches.keys()).some((key) => key.includes(":pack:overlays:"))), false);
  corrupt = false;
  await second.click(action("overlays", "save"));
  await status(p, "overlays", "installed");
  await status(p, "stories", "installed");
});

test("a controlled point query downloads one tile per source from the server", async (t) => {
  const { p, requests } = await mount(t);
  await ready(p);
  await p.keyboard.press("Escape");
  await p.fill("#search", "Rome");
  await p.press("#search", "Enter");
  await p.click("#historyHere");
  await p.waitForSelector("#historyRows [data-year='100']", { state: "attached" });
  const tiles = requests.filter((key) => /^history\/\w+\//.test(key));
  assert.equal(tiles.length, 4, tiles.join(", "));
  assert.equal(new Set(tiles).size, 4);
  assert.match(await p.textContent("#historyRows"), /Roman Empire/);
  assert.match(await p.textContent("#historyRows"), /Italy/);
});

test("removing a queued pack preserves keyboard focus without reclaiming it from another control", async (t) => {
  const { p, ctx, url } = await mount(t, { width: 320, height: 568,
    intercept: (key) => key === "event-records.js",
  });
  await p.selectOption("#language", "fr");
  await ready(p);
  const second = await ctx.newPage();
  await second.goto(url);
  await ready(second);
  const focused = (selector) => p.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect(), clip = $("exploreSections").getBoundingClientRect();
    return el === document.activeElement && !el.hidden && r.top >= clip.top - 1 && r.bottom <= clip.bottom + 1 &&
      el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
  });
  for (const leave of [false, true]) {
    if (leave) await p.setViewportSize({ width: 320, height: 225 });
    await p.click(action("overlays", "save"));
    await status(p, "overlays", "installed");
    const remove = action("overlays", "remove");
    await p.locator(remove).evaluate((el) => { el.focus(); el.scrollIntoView({ block: "end" }); });
    assert.ok(await focused(remove));
    await second.click(action("stories", "save"));
    await status(p, "stories", "downloading");
    assert.ok(await focused(remove), "An expanding download in another tab must not bury this action");
    await p.keyboard.press("Enter");
    await status(p, "overlays", "removing");
    assert.ok(await focused(remove), "Keep a visible target while waiting for the other pack");
    await shot(p, leave ? "queued-zoom" : "queued-phone");
    if (leave) await p.keyboard.press("Shift+Tab");
    const target = leave ? action("archive", "save") : action("overlays", "save");
    if (leave) assert.ok(await focused(target));
    await second.click(action("stories", "cancel"));
    await status(p, "overlays", "available");
    assert.ok(await focused(target), target);
    await p.keyboard.press("Tab");
    assert.ok(!await focused(target));
  }
});

test("eviction, stale tile URLs and removal preserve unrelated data", async (t) => {
  const { p } = await mount(t, { seed: async (url) => {
    const own = "clioscroll:" + encodeURIComponent(url) + ":";
    for (const key of ["core:classroom", "pack:archive:classroom"]) {
      const other = await caches.open(own + key);
      await other.put("/classroom/notes.txt", new Response("keep"));
    }
  } });
  await ready(p);
  const keys = await p.evaluate(() => caches.keys());
  assert.equal(keys.filter((key) => key.endsWith(":classroom")).length, 2);
  await p.click(action("overlays", "save"));
  await status(p, "overlays", "installed");
  await p.evaluate(async () => {
    localStorage.setItem("class-notes", "keep");
    const sibling = await caches.open("clioscroll-another-site");
    await sibling.put("/classroom/notes.txt", new Response("keep"));
    const keys = await caches.keys();
    await (await caches.open(keys.find((name) => name.includes(":pack:overlays:"))))
      .delete(new URL("overlays/wm14675489.js", location).href);
    await (await caches.open(keys.find((name) => /:core:[0-9a-f]{24}$/.test(name))))
      .delete(new URL("credits/site-aliases.txt", location).href);
  });
  await p.keyboard.press("Escape");
  await ready(p);
  await status(p, "overlays", "missing");
  await p.click("#offlineUpdate");
  await p.waitForFunction(() => $("offlineStatus").textContent.includes("1914 map saved"));
  await p.click(action("overlays", "save"));
  await status(p, "overlays", "installed");
  await p.click(action("overlays", "remove"));
  await status(p, "overlays", "available");
  const check = await p.evaluate(async () => {
    const key = Object.keys(historyIndex.hb.tiles)[0];
    const bad = await fetch("history/hb/" + key + ".js?v=old");
    const good = await fetch("history/hb/" + key + ".js?v=" + historyIndex.hb.tiles[key]);
    const box = await caches.open("clioscroll-another-site");
    return [bad.status, good.status, await (await box.match("/classroom/notes.txt")).text(),
      localStorage.getItem("class-notes")];
  });
  assert.deepEqual(check, [409, 200, "keep", "keep"]);
});

// Simulate denied APIs inside the worker, where the real operations happen.
// The local test server injects these faults into this registration only.
function withFault(code) {
  return (key, response) => {
    if (key !== "sw.js") return;
    response.writeHead(200, { "Content-Type": "text/javascript" })
      .end(code + "\n" + fs.readFileSync(path.join(docs, key), "utf8"));
    return true;
  };
}
test("blocked IndexedDB leaves the cached 1914 map usable", async (t) => {
  const { p, disconnect } = await mount(t, {
    intercept: withFault('Object.defineProperty(self, "indexedDB", {value: null});'),
  });
  await openPacks(p);
  await p.waitForSelector('#offlineSection[data-state="blocked"]');
  assert.ok(await p.isHidden("#offlinePacks"));
  assert.match(await p.innerText("#offlineStatus"), /storage/);
  await disconnect();
  await p.reload();
  await p.waitForFunction(() => shown === 1914 && rows.length > 90 && !frame);
});
test("low storage is reported before fetching an optional pack", async (t) => {
  const { p, requests } = await mount(t, { intercept: withFault(
    'Object.defineProperty(navigator, "storage", {value: {estimate: async () => ({quota: 25, usage: 24})}});'),
  });
  await ready(p);
  await p.click(action("archive", "save"));
  await status(p, "archive", "error");
  assert.match(await p.innerText(pack("archive")), /Free up storage/);
  assert.ok(!requests.some((key) => key.startsWith("gallery/")));
  assert.equal(await p.evaluate(() => shown), 1914);
});

test("a partially deployed shell cannot replace a working release", async (t) => {
  const next = require("./packs.cjs").generate({
    worker: fs.readFileSync(path.join(docs, "sw.js"), "utf8") + "\n// Simulated upgrade\n",
  });
  let deploy = false;
  const { p, disconnect } = await mount(t, { intercept(key, res) {
    if (!deploy) return;
    if (key === "data/1914.js") {
      res.writeHead(200, { "Content-Type": "text/javascript" }).end("not a complete map");
      return true;
    }
    if (key === "sw.js" || key === "packs.js") {
      res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" })
        .end(key === "sw.js" ? next.worker : next.index);
      return true;
    }
  } });
  await ready(p);
  const before = await p.evaluate(() => caches.keys());
  deploy = true;
  await p.click("#offlineUpdate");
  await p.waitForFunction(() => $("offlineNotice").textContent.includes("update failed"));
  assert.deepEqual(await p.evaluate(() => caches.keys()), before);
  await disconnect();
  await p.reload();
  await p.waitForFunction(() => shown === 1914 && rows.length > 90 && !frame);
});

test("aligned maps open from Explore, preserve both dates and export offline", async (t) => {
  const p = await atlas(t, { offline: true, width: 390, height: 844 });
  await p.tap("#explore");
  assert.equal(await p.locator("#overlaySection").count(), 1, "Missing historical map controls");
  await p.tap("#overlaySection summary");
  await p.selectOption("#overlaySelect", "wm14692606");
  assert.match(await p.innerText("#overlaySection"), /1814/);
  await p.tap("#overlayShow");
  await p.waitForFunction(() => historicMaps.ready() && !frame);
  assert.match(await p.innerText("#overlayBar"), /1814/);
  assert.match(await p.innerText("#overlayBar"), /1914/);
  await p.press("#overlayOpacity", "End");
  assert.equal(await p.evaluate(() => exploration.capture().overlay.opacity), 100);
  await p.evaluate(() => {
    window.captions = [];
    const fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text) {
      if (this.canvas !== map) captions.push(text);
      return fill.apply(this, arguments);
    };
    exploration.open("sharing");
  });
  await p.click("#savePng");
  await p.waitForSelector("#exportStatus a");
  const credits = await p.evaluate(() => captions.join(" "));
  for (const value of ["Geographicus", "1814", "1914", "Wikimedia Commons"]) assert.ok(credits.includes(value), value);
  await p.keyboard.press("Escape");
  await p.tap("#overlayClose");
  assert.equal(await p.evaluate(() => exploration.capture().overlay), undefined);
});

test("failed and superseded scans cannot leak pixels or enable an incomplete PNG", async (t) => {
  let failure = true, waiting;
  const p = await atlas(t, { intercept(url, route) {
    if (url.pathname.endsWith("wm14675489.js")) {
      waiting = route;
      return true;
    }
    if (failure && url.pathname.endsWith("wm14692606.js")) {
      route.abort();
      return true;
    }
  } });
  const show = (id) => p.evaluate((id) =>
    exploration.restore({ ...exploration.capture(), overlay: { id, opacity: 73 } }), id);
  await show("unknown");
  assert.equal(await p.evaluate(() => exploration.capture().overlay), undefined);
  await show("wm14675489");
  await p.waitForSelector('script[src*="/wm14675489.js"]', { state: "attached" });
  assert.deepEqual(await p.evaluate(() => exploration.capture().overlay), { id: "wm14675489", opacity: 73 });
  await show("wm14692606");
  await p.waitForSelector("#overlayRetry");
  await p.evaluate(() => exploration.open("sharing"));
  assert.ok(await p.isDisabled("#savePng"));
  await p.keyboard.press("Escape");
  failure = false;
  await p.click("#overlayRetry");
  await p.waitForFunction(() => historicMaps.ready() && !frame);
  await waiting.fulfill({ path: path.join(docs, "overlays/wm14675489.js") }).catch(() => {});
  await p.evaluate(() => exploration.open("sharing"));
  assert.ok(await p.isEnabled("#savePng"));
  assert.deepEqual(await p.evaluate(() => exploration.capture().overlay), { id: "wm14692606", opacity: 73 });
  await p.keyboard.press("Escape");
  await p.click("#compare");
  await p.click("#applyCompare");
  await p.waitForFunction(() => comparison.ready() && !frame);
  assert.equal(await p.evaluate(() => exploration.capture().overlay), undefined);
  assert.ok(await p.isHidden("#overlayBar"));
});

test("the archive opens the matching aligned layer and uses its geographic extent", async (t) => {
  const p = await atlas(t, { offline: true, width: 844, height: 390 });
  await p.selectOption("#language", "ar");
  await p.evaluate(() => livingArchive.open("map"));
  await p.fill("#archiveSearch", "wm14687588");
  await p.tap('[data-id="wm14687588"]');
  assert.equal(await p.locator("#archiveAlign").count(), 1);
  await p.tap("#archiveAlign");
  await p.waitForFunction(() => historicMaps.ready() && !frame);
  const view = await p.evaluate(() => exploration.capture());
  assert.equal(view.overlay.id, "wm14687588");
  assert.ok(view.x > 123 && view.x < 143 && view.z < -31 && view.z > -44);
  assert.equal(view.year, 1914);
  await p.tap("#home");
  await p.tap("#overlayFit");
  assert.equal(await p.evaluate(() => exploration.capture().zoom), view.zoom);
  await p.tap("#overlayToggle");
  assert.equal(await p.inputValue("#overlayOpacity"), "0");
  await p.tap("#overlayToggle");
  assert.equal(await p.inputValue("#overlayOpacity"), String(view.overlay.opacity));
  await access(p);
  await shot(p, "scan-korea-ar");
});
