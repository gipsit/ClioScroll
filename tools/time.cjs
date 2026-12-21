const { test, before, after } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url"),
  launch = require("./launch.cjs");

const root = path.resolve(__dirname, "../docs"),
  file = pathToFileURL(path.join(root, "index.html")).href,
  host = "https://atlas.test/ClioScroll/",
  output = process.env.CLIO_EVIDENCE || os.tmpdir();
let browser;
before(async () => {
  fs.mkdirSync(output, { recursive: true });
  browser = await launch();
});
after(async () => { await browser?.close(); });

async function atlas(t, { offline = false, motion = false, intercept, init, width = 1440, height = 900 } = {}) {
  // Keep the simulated host independent of service worker installation.
  // offline.cjs verifies actual tile requests against a loopback server.
  const p = await browser.newPage({ offline, serviceWorkers: "block", viewport: { width, height }, hasTouch: true,
    reducedMotion: motion ? "no-preference" : "reduce" }), errors = [];
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  if (init) await p.addInitScript(init);
  if (!offline) await p.context().route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "blob:") return route.continue();
    if (await intercept?.(url, route)) return;
    const local = path.resolve(root, url.pathname.slice("/ClioScroll/".length) || "index.html");
    if (!url.href.startsWith(host) || !local.startsWith(root + path.sep) || !fs.existsSync(local)) return route.abort();
    await route.fulfill({ path: local });
  });
  await p.goto(offline ? file : host);
  await p.waitForFunction(() => shown === 1914 && terrain.complete && !frame);
  return p;
}
async function section(p, id) {
  if (!await p.isVisible("#explorer")) await p.click("#explore");
  assert.ok(await p.isVisible("#" + id + " summary"), id + " in Explore");
  if (!await p.isVisible("#" + id + "[open]")) await p.click("#" + id + " summary");
}
async function year(p, y) {
  await p.evaluate((n) => setYear(n), y);
  await p.waitForFunction((n) => shown === snapshot(years, n) && !frame, y);
}
async function setDate(p, id, y) {
  await p.fill("#" + id, String(Math.abs(y)));
  await p.selectOption("#" + id + "Era", y < 0 ? "BCE" : "CE");
}
async function compare(p, y, mode = "split", wait = true) {
  assert.ok(await p.isVisible("#compare"), "Quick comparison button");
  await p.click("#compare");
  await setDate(p, "compareYear", y);
  await p.selectOption("#compareMode", mode);
  await p.click("#applyCompare");
  if (wait) await paired(p);
}
const paired = (p) => p.waitForFunction(() =>
  !$("compareBar").hidden && $("compareBar").getAttribute("aria-busy") === "false" &&
  $("retryCompare").hidden && !frame);
async function pick(p, name) {
  await p.fill("#search", name);
  await p.keyboard.press("Enter");
  await p.waitForFunction((n) => selected?.name === n, name);
}
const shot = (p, key) => p.screenshot({ path: path.join(output, "time-" + key + ".png") });
async function accessible(p) {
  if (!await p.evaluate(() => !!window.axe))
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const issues = await p.evaluate(async () => {
    const { violations } = await axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return violations.map((v) => [v.id, v.nodes.slice(0, 5).map((n) => [n.target, n.failureSummary])]);
  });
  assert.deepEqual(issues, []);
}

test("A split labels both actual dates, follows pan and zoom, drags and restores from a link", async (t) => {
  const p = await atlas(t);
  await year(p, 101);
  await compare(p, 2021);
  assert.match(await p.innerText("#dateA"), /101 CE.*100 CE.*Historical Basemaps/s);
  assert.match(await p.innerText("#dateB"), /2021 CE.*1 January 2019 CE.*CShapes/s);
  assert.ok(!await p.isVisible("#status"), "The paired dates replace a redundant fallback banner");
  const handle = p.locator("#compareDivider"), box = await handle.boundingBox();
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await p.mouse.down();
  await p.mouse.move(1440 * 0.3, box.y, { steps: 6 });
  await p.mouse.up();
  assert.equal(await handle.getAttribute("aria-valuenow"), "30");
  await handle.press("ArrowRight");
  assert.equal(await handle.getAttribute("aria-valuenow"), "31");
  await p.locator("#map").press("ArrowLeft");
  await p.click("#plus");
  await p.waitForFunction(() => !frame);
  const center = await p.evaluate(() => [cx, cz, zoom]);
  await shot(p, "pan");
  await section(p, "sharing");
  const url = await p.inputValue("#shareLink");
  assert.match(url, /compare=2021&mode=split&amount=31/);
  await p.goto(url);
  await p.reload();
  await paired(p);
  assert.equal(await handle.getAttribute("aria-valuenow"), "31");
  const restored = await p.evaluate(() => [cx, cz, zoom]);
  center.forEach((v, i) => assert.ok(Math.abs(v - restored[i]) < 0.0001));
  await p.click("#endCompare");
  assert.ok(!await p.isVisible("#compareBar"));
  await p.waitForFunction(() => !location.hash.includes("compare="));
});

test("Overlay opacity changes the actual map, pixel matches split, selected points show both records", async (t) => {
  const p = await atlas(t);
  await p.evaluate(() => {
    cx = 12.49; cz = -41.9; zoom = 2.5; scale = base * zoom;
    for (const id of ["names", "towns", "relief"]) $(id).checked = false;
    adjust();
  });
  const sample = () => p.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    return [...ctx.getImageData(Math.floor(W / 2) + 3, Math.floor(mid), 1, 1).data];
  });
  const a = await sample();
  await compare(p, 100);
  await p.locator("#compareDivider").press("Home");
  assert.ok((await p.locator("#compareDivider").boundingBox()).x >= 0,
    "Dragging to an edge must keep the complete touch handle available");
  const b = await sample();
  assert.notDeepEqual(b, a);
  await p.locator("#compareDivider").press("End");
  const handle = await p.locator("#compareDivider").boundingBox();
  assert.ok(handle.x + handle.width <= 1440);
  await compare(p, 100, "overlay");
  await p.locator("#compareOpacity").press("End");
  assert.deepEqual(await sample(), b);
  await p.locator("#compareOpacity").press("Home");
  assert.deepEqual(await sample(), a);
  await p.locator("#compareOpacity").press("PageUp");
  await p.waitForFunction(() => exploration.capture().compare.amount > 0);
  const center = await p.evaluate(() => ({ x: W / 2, y: mid }));
  await p.tap("#map", { position: center });
  assert.ok(await p.isVisible("#comparePoint"));
  assert.match(await p.innerText("#comparePoint"), /Kingdom of Italy/);
  assert.match(await p.innerText("#comparePoint"), /Roman Empire/);
  assert.doesNotMatch(await p.innerText("#compareRecords"), /1914 CE · 1914 CE|100 CE · 100 CE/);
  await accessible(p);
  await p.click("#useB");
  await p.waitForFunction(() => shown === 100 && selected?.name === "Roman Empire");
  assert.ok(!await p.isVisible("#compareBar"));
});

test("Failed comparisons leave the primary map visible and block misleading exports until retry", async (t) => {
  let fail = true;
  const p = await atlas(t, { async intercept(url, route) {
    if (url.pathname.endsWith("/data/100.js") && fail) {
      fail = false;
      await route.abort();
      return true;
    }
  } });
  await compare(p, 100, "difference", false);
  await p.waitForSelector("#retryCompare:visible");
  assert.deepEqual(await p.evaluate(() => [shown, year, !!rows.length]), [1914, 1914, true]);
  assert.match(await p.innerText("#compareBar"), /unavailable/i);
  await section(p, "sharing");
  assert.ok(await p.isDisabled("#savePng"));
  await p.keyboard.press("Escape");
  await p.click("#retryCompare");
  await paired(p);
  assert.ok(await p.isVisible("#differenceLegend"));
  await section(p, "sharing");
  assert.ok(await p.isEnabled("#savePng"));
});

test("A delayed comparison never replaces a newer date, even if the primary changes", async (t) => {
  let unlock;
  const gate = new Promise((resolve) => { unlock = resolve; });
  const p = await atlas(t, { async intercept(url) {
    if (url.pathname.endsWith("/data/100.js")) await gate;
  } });
  try {
    await compare(p, 100, "split", false);
    await year(p, 1815);
    await compare(p, 2022, "overlay");
  } finally { unlock(); }
  await p.waitForFunction(() => cache.has(100));
  assert.match(await p.innerText("#dateA"), /1815 CE/);
  assert.match(await p.innerText("#dateB"), /2022 CE.*Natural Earth/s);
  assert.equal(await p.evaluate(() => exploration.capture().compare.mode), "overlay");
});

test("Differences, both dated licenses and adapted borders survive PNG, bookmark and resume", async (t) => {
  const p = await atlas(t, { init: () => {
    globalThis.footer = [];
    const text = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function(...args) {
      if (!this.canvas.isConnected) footer.push(args[0]);
      return text.apply(this, args);
    };
  } });
  await year(p, 101);
  await compare(p, 1915, "difference");
  await shot(p, "difference");
  await section(p, "bookmarks");
  const expected = await p.evaluate(() => encodeView(exploration.capture()));
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem("clioscroll_collections"))?.[0]?.items[0]?.hash);
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  assert.equal(await saved(), expected);
  await p.check("#resumeView");
  await p.reload();
  await paired(p);
  assert.equal(await saved(), expected);
  assert.equal(await p.evaluate(() => exploration.capture().compare.mode), "difference");
  await p.click("#endCompare");
  await section(p, "bookmarks");
  await p.click("#bookmarkList .restore");
  await paired(p);
  await section(p, "sharing");
  const download = p.waitForEvent("download", { timeout: 20000 });
  await p.click("#savePng");
  await (await download).saveAs(path.join(output, "time-export.png"));
  const lines = await p.evaluate(() => footer.join(" "));
  for (const part of ["101 CE", "100 CE", "1 January 1915 CE", "GPL v3", "CC BY-NC-SA 4.0", "Difference"])
    assert.ok(lines.includes(part), lines);
  assert.equal(lines.match(/Adapted borders/g).length, 2);
  assert.equal(lines.match(/Natural Earth/g).length, 1);
  assert.match(lines, /purple.*blue.*gold/i, "Exported difference colors need a standalone legend");
});

test("Playback validates dates, reverses and loops across BCE with no zero under reduced motion", async (t) => {
  const p = await atlas(t);
  await section(p, "timelineSettings");
  await setDate(p, "rangeStart", 100);
  await setDate(p, "rangeEnd", 1);
  await p.click("#applyPlayback");
  assert.ok(await p.isVisible("#explorer"));
  assert.ok(await p.isVisible("#rangeError"));
  await setDate(p, "rangeStart", -1);
  await p.selectOption("#rulerScale", "1");
  await p.selectOption("#playSpeed", "4");
  await p.selectOption("#playDirection", "-1");
  await p.check("#playLoop");
  assert.ok(await p.isDisabled("#playFade"));
  await p.click("#applyPlayback");
  await p.evaluate(() => {
    globalThis.datesSeen = [];
    document.addEventListener("atlas-map", () => datesSeen.push(year));
  });
  await p.click("#play");
  await p.waitForFunction(() => datesSeen.length >= 3);
  await p.click("#play");
  const seen = await p.evaluate(() => datesSeen);
  assert.deepEqual(seen.slice(0, 3), [1, -1, 1]);
  assert.equal(await p.evaluate(() => !!timer), false);
  await year(p, -1);
  await p.locator("#time").press("ArrowRight");
  assert.equal(await p.innerText("#when"), "1 CE");
  await p.locator("#time").press("ArrowLeft");
  assert.equal(await p.innerText("#when"), "1 BCE");
  assert.doesNotMatch(await p.innerText("#marks"), /5000|2022/);
});

test("Playback preloads its neighbors, crossfades on request and waits for a delayed map", async (t) => {
  let unlock;
  const gate = new Promise((resolve) => { unlock = resolve; });
  const p = await atlas(t, { motion: true, async intercept(url) {
    if (url.pathname.endsWith("/data/1945.js")) await gate;
  } });
  await year(p, 1944);
  await section(p, "timelineSettings");
  await p.selectOption("#playSpeed", "4");
  await p.check("#playFade");
  await p.click("#applyPlayback");
  try {
    await p.click("#play");
    await p.waitForFunction(() => cache.has(1943));
    await p.waitForFunction(() => year === 1945);
    await p.waitForTimeout(560);
    assert.equal(await p.evaluate(() => year), 1945);
  } finally { unlock(); }
  await p.waitForFunction(() => shown === 1945 && !$("mapFade").hidden);
  await p.click("#play");
  await p.waitForSelector("#mapFade", { state: "hidden" });
});

async function pendingFade(t, { fail = false, mode, missingB = false } = {}) {
  let unlock;
  const gate = new Promise((resolve) => { unlock = resolve; });
  const p = await atlas(t, {
    motion: true,
    init: () => Object.defineProperty(navigator, "connection", { value: { saveData: true } }),
    async intercept(url, route) {
      if (missingB && url.pathname.endsWith("/data/100.js")) { await route.abort(); return true; }
      if (!url.pathname.endsWith("/annual/1910.js")) return;
      await gate;
      if (fail) { await route.abort(); return true; }
    },
  });
  await p.evaluate(() => {
    cx = 12.49; cz = -41.9; zoom = 2.5; scale = base * zoom;
    for (const id of ["names", "towns", "relief", "grid"]) $(id).checked = false;
    adjust();
  });
  if (mode) await compare(p, 100, mode, !missingB);
  if (missingB) await p.waitForSelector("#retryCompare");
  await section(p, "timelineSettings");
  await setDate(p, "rangeStart", 1914);
  await setDate(p, "rangeEnd", 1915);
  await p.selectOption("#playSpeed", "4");
  await p.check("#playFade");
  await p.click("#applyPlayback");
  const sample = () => p.evaluate(() => {
    const layer = $("mapFade"), visible = layer.hidden ? map : layer;
    return [...visible.getContext("2d").getImageData(Math.floor(W / 2), Math.floor(mid), 1, 1).data];
  });
  const before = await sample();
  await p.click("#play");
  await p.waitForFunction(() => year === 1915 && shown === null && !frame);
  return { p, before, sample, unlock };
}

test("a manual date change keeps the difference legend with the outgoing map", async (t) => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const p = await atlas(t, { async intercept(url) {
    if (url.pathname.endsWith("/data/1800.js")) await gate;
  } });
  await compare(p, 100, "difference");
  try {
    await p.evaluate(() => setYear(1800));
    await p.waitForFunction(() => shown === null && !frame);
    assert.ok(await p.isVisible("#differenceLegend"));
    await p.click("#endCompare");
    assert.ok(!await p.isVisible("#differenceLegend"));
  } finally { release(); }
  await p.waitForFunction(() => shown === 1800 && !frame);
  assert.ok(!await p.isVisible("#compareBar"));
});

test("An uncached crossfade holds the outgoing map with loading status until the next frame", async (t) => {
  const { p, before, sample, unlock } = await pendingFade(t);
  try {
    assert.match(await p.innerText("#status"), /Loading 1915/);
    assert.equal(await p.getAttribute("#map", "aria-busy"), "true");
    assert.ok(!await p.isVisible("#sourceTag"));
    assert.deepEqual(await sample(), before, "The Rome pixel stays visible through the loading gap");
    assert.ok(await p.isVisible("#mapFade"));
    await shot(p, "fade-loading");
  } finally { unlock(); }
  await p.waitForFunction(() => shown === 1915 && $("mapFade").getAnimations().length);
  await p.waitForSelector("#mapFade", { state: "hidden" });
  assert.equal(await p.evaluate(() => !!timer), false);
});

for (const mode of ["split", "difference"]) {
  test("Ending " + mode + " during a slow crossfade discards the old comparison immediately", async (t) => {
    const { p, before, sample, unlock } = await pendingFade(t, { mode });
    const discarded = () => p.evaluate(() => {
      const fade = $("mapFade");
      return fade.hidden && !fade.width && !fade.getAnimations().length;
    });
    try {
      assert.ok(await p.isVisible("#mapFade"));
      assert.deepEqual(await sample(), before);
      if (mode === "split") assert.deepEqual(before, [255, 228, 171, 255]);
      assert.equal(await p.isVisible("#differenceLegend"), mode === "difference");
      await p.click("#endCompare");
      assert.ok(!await p.isVisible("#compareBar"));
      assert.ok(!await p.isVisible("#differenceLegend"));
      assert.equal(await p.evaluate(() => exploration.capture().compare), undefined);
      assert.ok(await discarded(), "No unlabeled comparison may remain during the request");
    } finally { unlock(); }
    await p.waitForFunction(() => shown === 1915 && !frame);
    assert.ok(await discarded(), "The old comparison cannot reappear in the incoming fade");
  });
}

test("The difference legend follows the held map when a slow transition is stopped", async (t) => {
  const { p, unlock } = await pendingFade(t, { mode: "difference" });
  try {
    assert.ok(await p.isVisible("#differenceLegend"));
    await p.click("#play");
    assert.ok(!await p.isVisible("#mapFade"));
    assert.ok(await p.isVisible("#compareBar"));
    assert.ok(!await p.isVisible("#differenceLegend"));
  } finally { unlock(); }
  await paired(p);
  assert.ok(await p.isVisible("#differenceLegend"));
});

test("Holding A alone after B failed never introduces a difference legend", async (t) => {
  const { p, unlock } = await pendingFade(t, { mode: "difference", missingB: true });
  try {
    assert.ok(await p.isVisible("#mapFade"));
    assert.ok(!await p.isVisible("#differenceLegend"));
  } finally { unlock(); }
  await p.waitForFunction(() => shown === 1915);
  assert.ok(!await p.isVisible("#differenceLegend"));
});

test("A pending crossfade is discarded on stop, zoom, resize or failed load", async (t) => {
  for (const action of ["stop", "zoom", "resize", "error"]) {
    const { p, unlock } = await pendingFade(t, { fail: action === "error" });
    try {
      if (action === "stop") await p.click("#play");
      if (action === "zoom") await p.click("#plus");
      if (action === "resize") {
        await p.setViewportSize({ width: 1024, height: 768 });
        await p.waitForFunction(() => W === 1024);
      }
      if (action !== "error") assert.equal(await p.evaluate(() => $("mapFade").width), 0, action);
    } finally { unlock(); }
    await p.waitForFunction(() => $("map").getAttribute("aria-busy") === "false");
    assert.ok(!await p.isVisible("#mapFade"), action);
    if (action === "error") assert.match(await p.innerText("#status"), /unavailable/);
  }
});

test("Shared ruler settings restore paused, preserve their extent and reject malformed options", async (t) => {
  const p = await atlas(t);
  await section(p, "timelineSettings");
  await setDate(p, "rangeStart", 1900);
  await setDate(p, "rangeEnd", 1950);
  await p.selectOption("#rulerScale", "10");
  await p.selectOption("#playSpeed", "2");
  await p.selectOption("#playDirection", "-1");
  await p.check("#playLoop");
  await p.click("#applyPlayback");
  await year(p, 1940);
  const labels = await p.innerText("#marks");
  await section(p, "sharing");
  const link = await p.inputValue("#shareLink");
  assert.match(link, /x_timeline=/);
  await p.goto(link);
  await p.reload();
  await p.waitForFunction(() => year === 1940 && shown === 1940);
  assert.equal(await p.innerText("#marks"), labels);
  assert.equal(await p.evaluate(() => !!timer), false);
  await section(p, "timelineSettings");
  for (const [id, want] of [["rangeStart","1900"], ["rangeEnd","1950"], ["playDirection","-1"],
    ["playSpeed","2"], ["rulerScale","10"]]) assert.equal(await p.inputValue("#" + id), want);
  assert.ok(await p.isChecked("#playLoop"));
  await p.keyboard.press("Escape");
  await p.goto(link.replace(/x_timeline=[^&]+/, "x_timeline=0,9999,0,-9,0,9,5,-48"));
  await p.reload();
  await p.waitForFunction(() => shown === 1940);
  assert.match(await p.innerText("#marks"), /5000/);
  assert.equal(await p.innerText("#speed"), "1×");
  assert.equal(await p.evaluate(() => exploration.capture().extra?.timeline), undefined);
});

test("The data saver prevents speculative downloads without blocking deliberate steps", async (t) => {
  const p = await atlas(t, { init: () => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  } });
  await p.focus("#play");
  await p.waitForTimeout(250);
  assert.deepEqual(await p.evaluate(() => [...cache.keys()]), [1914]);
  await p.click("#next");
  await p.waitForFunction(() => shown === 1915);
  assert.equal(await p.evaluate(() => cache.has(1913)), false);
});

test("A two-observation range finishes with its last crossfade and stops without looping", async (t) => {
  const p = await atlas(t, { motion: true });
  await section(p, "timelineSettings");
  await setDate(p, "rangeStart", 1914);
  await setDate(p, "rangeEnd", 1915);
  await p.selectOption("#playSpeed", "4");
  await p.check("#playFade");
  await p.click("#applyPlayback");
  await p.evaluate(() => {
    globalThis.framesBlended = 0;
    const check = () => {
      if (!$("mapFade").hidden && shown === 1915) framesBlended++;
      if (shown !== 1915 || !$("mapFade").hidden) requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
  await p.click("#play");
  await p.waitForFunction(() => shown === 1915 && !timer && $("mapFade").hidden);
  assert.ok(await p.evaluate(() => framesBlended > 0), "the final change is visible");
});

test("An article is reused by title and language while a failed request remains retryable", async (t) => {
  const requests = [];
  const p = await atlas(t, { async intercept(url, route) {
    if (!url.hostname.endsWith(".wikipedia.org")) return;
    requests.push(url.hostname + url.pathname);
    const headers = { "Access-Control-Allow-Origin": "*" };
    if (requests.length === 1) await route.abort();
    else if (url.pathname === "/w/api.php")
      await route.fulfill({ headers, json: { query: { pages: [{ langlinks: [{ title: "Rome en français" }] }] } } });
    else await route.fulfill({ headers, json: { title: "Rome", extract: "Example " + url.hostname } });
    return true;
  } });
  assert.deepEqual(requests, []);
  await pick(p, "Rome");
  await p.waitForFunction(() => $("extra").textContent.includes("unavailable"));
  for (const code of ["en", "fr", "en", "fr"]) {
    if (code === "en" && await p.inputValue("#language") === "en") await pick(p, "Rome");
    else await p.selectOption("#language", code);
    await p.waitForFunction((lang) => $("extra").textContent.includes(lang + ".wikipedia.org"), code);
  }
  assert.equal(requests.length, 4);
  assert.match(requests.at(-1), /fr\.wikipedia\.org.*Rome_en_fran/);
});

test("Closing a pending article aborts it and a new profile can request it again", async (t) => {
  let release, attempts = 0;
  const gate = new Promise((resolve) => { release = resolve; });
  const p = await atlas(t, { init: () => {
    const fetchOriginal = globalThis.fetch;
    globalThis.fetch = (url, options) => {
      globalThis.lastArticle = options.signal;
      return fetchOriginal(url, options);
    };
  }, async intercept(url, route) {
    if (!url.hostname.endsWith(".wikipedia.org")) return;
    if (++attempts === 1) await gate;
    await route.fulfill({ headers: { "Access-Control-Allow-Origin": "*" },
      json: { title: "Rome", extract: "Roman history" } }).catch(() => {});
    return true;
  } });
  try {
    await pick(p, "Rome");
    await p.waitForFunction(() => !!window.lastArticle);
    await p.keyboard.press("Escape");
    assert.equal(await p.evaluate(() => lastArticle.aborted), true);
  } finally { release(); }
  await pick(p, "Rome");
  await p.waitForFunction(() => $("extra").textContent.includes("Roman history"));
  assert.equal(attempts, 2);
});

for (const offline of [false, true]) test("Rome history shows dates, gaps and a jump to the correct row on " +
    (offline ? "file URLs" : "HTTP"), async (t) => {
  const paths = [];
  const p = await atlas(t, { offline });
  p.context().on("request", (req) => paths.push(new URL(req.url()).pathname));
  await pick(p, "Rome");
  assert.ok(await p.isVisible("#historyHere"), "Profile history action");
  await p.click("#historyHere");
  await p.waitForSelector("#historyRows [data-year='100']", { state: "attached" });
  const entries = await p.evaluate(() => [...$("historyRows").querySelectorAll("[data-year]")].map((b) => +b.dataset.year));
  assert.deepEqual(entries, await p.evaluate(() => years));
  assert.match(await p.textContent("#historyRows"), /Roman Empire/);
  assert.match(await p.textContent("#historyRows"), /Italy/);
  assert.match(await p.textContent("#historyRows"), /No boundary record here|Unnamed area/);
  assert.ok(await p.isVisible('#historyDialog a[href="history/SOURCES.txt"]'));
  const tiles = paths.filter((s) => /\/history\/\w+\//.test(s));
  assert.ok(tiles.length <= 4, tiles.join(", "));
  if (!offline) {
    assert.ok(paths.some((s) => s.endsWith("/history-worker.js")), paths.join(", "));
    assert.deepEqual(await p.evaluate(() => performance.getEntriesByType("resource")
      .filter((r) => /\/history\/\w+\//.test(r.name) && r.initiatorType === "script")
      .map((r) => r.name)), [], "A working worker avoids main-thread tile scripts");
  }
  assert.ok(!paths.some((s) => s.includes("/annual/") && !s.endsWith("land.js")));
  await shot(p, offline ? "history-offline" : "history");
  await accessible(p);
  await p.evaluate(() => {
    const row = document.querySelector("#historyRows [data-year='100']");
    if (row.closest("details")) row.closest("details").open = true;
  });
  await p.click("#historyRows [data-year='100']");
  await p.waitForFunction(() => shown === 100 && selected?.name === "Roman Empire");
  assert.ok(await p.evaluate(() => selected.id === region(12.49, -41.9).id));
  assert.ok(await p.evaluate(() => {
    const [x, y] = project(12.49, -41.9);
    return x > 0 && x < W && y > 0 && y < H && document.elementFromPoint(x, y + map.offsetParent.getBoundingClientRect().top) === map;
  }));
});

test("Cancellable point lookup supports keyboard, partial downloads and retry without a worker", async (t) => {
  let unlock, unavailable = true;
  const gate = new Promise((resolve) => { unlock = resolve; });
  const p = await atlas(t, { init: () => { window.Worker = undefined; }, async intercept(url, route) {
    if (url.pathname.includes("/history/hb/")) await gate;
    if (unavailable && url.pathname.includes("/history/cs/")) {
      await route.abort();
      return true;
    }
  } });
  try {
    await pick(p, "Rome");
    assert.ok(await p.isVisible("#historyHere"), "Profile history action");
    await p.click("#historyHere");
    await p.waitForSelector("#historyProgress:visible");
    await p.keyboard.press("Escape");
    assert.ok(!await p.isVisible("#historyDialog"));
    await p.evaluate(() => { cx = 12.49; cz = -41.9; adjust(); });
    await section(p, "placeHistory");
    await p.click("#pickPoint");
    await p.locator("#map").press("Enter");
  } finally { unlock(); }
  await p.waitForSelector("#historyRetry:visible");
  assert.match(await p.innerText("#historyRows"), /Roman Empire/);
  assert.match(await p.innerText("#historyRows"), /unavailable/i);
  unavailable = false;
  await p.click("#historyRetry");
  await p.waitForFunction(() => $("historyRetry").hidden && $("historyRows").textContent.includes("Italy"));
  assert.doesNotMatch(await p.innerText("#historyRows"), /unavailable/i);
  await p.keyboard.press("Escape");
  await section(p, "placeHistory");
  await p.click("#pickPoint");
  await p.keyboard.press("Escape");
  assert.ok(!await p.isVisible("#pointPrompt"));
});

test("A history jump retains the queried point across repeated lookup, sharing and rotation", async (t) => {
  const p = await atlas(t);
  await pick(p, "Rome");
  await p.click("#historyHere");
  await p.waitForSelector("#historyRows [data-year='100']", { state: "attached" });
  const point = await p.innerText("#historyCoordinates");
  await p.evaluate(() => {
    const button = document.querySelector("#historyRows [data-year='100']");
    if (button.closest("details")) button.closest("details").open = true;
  });
  await p.click("#historyRows [data-year='100']");
  await p.waitForFunction(() => selected?.name === "Roman Empire");
  await p.click("#historyHere");
  assert.equal(await p.innerText("#historyCoordinates"), point);
  await p.keyboard.press("Escape");
  await section(p, "sharing");
  const link = await p.inputValue("#shareLink");
  assert.match(link, /x_history=/);
  await p.setViewportSize({ width: 320, height: 844 });
  await p.goto(link);
  await p.reload();
  for (const [width, height] of [[320, 844], [844, 390]]) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction((w) => W === w && selected?.name === "Roman Empire" && !frame, width);
    assert.ok(await p.evaluate(() => {
      const [x, y] = project(12.49, -41.9);
      return document.elementFromPoint(x, y + map.getBoundingClientRect().top) === map;
    }), "The point stays above or beside the profile");
  }
  await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(() => exploration.capture().extra?.history), undefined);
});

test("A split with a selected profile keeps the handle, controls and profile reachable", async (t) => {
  const p = await atlas(t);
  await pick(p, "Rome");
  const id = await p.evaluate(() => selected.id);
  await p.setViewportSize({ width: 768, height: 900 });
  await compare(p, -321);
  const issues = [];
  async function check(stage) {
    const blocked = await p.evaluate(() =>
      ["compareDivider", "endCompare", "editCompare", "dateA", "dateB", "plus", "minus", "home", "full"]
        .filter((id) => {
          const el = $(id), r = el.getBoundingClientRect();
          if (!r.width && (id === "full" || id === "home")) return false;
          return !r.width || !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        }));
    if (blocked.length) issues.push({ stage, blocked });
    assert.equal(await p.evaluate(() => exploration.capture().id), id);
  }
  await check("tablet with profile");
  const handle = p.locator("#compareDivider");
  for (const [width, height, lang, fraction] of [
    [1440, 900, "en", 0.2], [568, 320, "en", 0.94], [844, 390, "ar", 0.05], [390, 844, "ar", 0.08],
  ]) {
    await p.setViewportSize({ width, height });
    await p.selectOption("#language", lang);
    await p.waitForFunction((w) => W === w && !frame, width);
    const box = await handle.boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.mouse.move(width * fraction, box.y + box.height / 2, { steps: 5 });
    await p.mouse.up();
    await check("after drag at " + width);
  }
  assert.equal(await handle.getAttribute("aria-valuenow"), "8", "The full drag reaches the left edge");
  await p.tap("#expandSheet");
  assert.equal(await p.getAttribute("#detail", "data-size"), "1");
  await p.tap("#expandSheet");
  assert.equal(await p.getAttribute("#detail", "data-size"), "2");
  await check("expanded phone sheet");
  await shot(p, "split-profile");
  await section(p, "sharing");
  const hash = new URL(await p.inputValue("#shareLink")).hash.slice(1);
  assert.equal(new URLSearchParams(hash).get("id"), id);
  await p.keyboard.press("Escape");
  assert.deepEqual(issues, []);
  await p.tap("#endCompare");
  assert.ok(await p.isVisible("#detail"));
  assert.equal(await p.evaluate(() => selected.id), id);
  assert.equal(await p.getAttribute("#detail", "data-size"), "2");
});

test("Very short landscape reserves space above the timeline for a split and fullscreen", async (t) => {
  const p = await atlas(t);
  await pick(p, "Rome");
  await compare(p, -321);
  const issues = [];
  for (const [width, height, lang] of [[500, 280, "fr"], [480, 320, "en"], [430, 360, "ar"], [568, 320, "ar"]]) {
    await p.setViewportSize({ width, height });
    await p.selectOption("#language", lang);
    await p.waitForFunction((w) => W === w && !frame, width);
    for (const key of ["Home", "End"]) {
      await p.locator("#compareDivider").press(key);
      const blocked = await p.evaluate(() => {
        const bottom = document.querySelector(".timeline").getBoundingClientRect().top;
        return ["compareDivider", "endCompare", "dateA", "dateB", "plus", "minus", "home", "full"].filter((id) => {
          const el = $(id), r = el.getBoundingClientRect();
          return !el.hidden && (r.bottom > bottom ||
            !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)));
        });
      });
      if (blocked.length) issues.push({ width, key, blocked });
    }
    await shot(p, "edge-" + width);
  }
  assert.deepEqual(issues, []);
  await p.setViewportSize({ width: 500, height: 280 });
  await p.tap("#endCompare");
  assert.ok(await p.isVisible("#detail"));
  assert.equal(await p.evaluate(() => selected.name), "Rome");
});

test("A short phone keeps zoom and drag targets visible and dated marks independently clickable", async (t) => {
  const p = await atlas(t);
  await compare(p, -323);
  const issues = [];
  for (const lang of ["fr", "en", "ar"]) {
    await p.selectOption("#language", lang);
    for (const [width, height] of [[380, 800], [320, 568], [760, 680], [1024, 768], [568, 320], [667, 375]]) {
      await p.setViewportSize({ width, height });
      await p.waitForFunction((w) => W === w && !frame, width);
      const result = await p.evaluate(() => {
        const picks = [...document.querySelectorAll(".timeline button, .timeline input, .tools button, #compareDivider")]
          .filter((e) => e.getClientRects().length && !e.disabled);
        const problems = [];
        for (const [n, current] of picks.entries()) {
          const box = current.getBoundingClientRect();
          const reached = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          if (!current.contains(reached)) problems.push("obstructed " + current.id);
          for (const other of picks.slice(n + 1)) {
            const r = other.getBoundingClientRect();
            const dx = Math.min(box.right, r.right) - Math.max(box.left, r.left),
              dy = Math.min(box.bottom, r.bottom) - Math.max(box.top, r.top);
            if (dx > 4 && dy > 4) problems.push((current.id || current.innerText) + " / " + (other.id || other.innerText));
          }
        }
        return problems;
      });
      if (result.length) issues.push({ width, height, lang, result });
      if (width === 568) await shot(p, "short-" + lang);
    }
  }
  assert.deepEqual(issues, []);
});

for (const [width, height, lang] of [[1440, 900, "en"], [320, 844, "fr"], [390, 844, "ar"], [844, 390, "ar"]]) {
  test("Touch, accessible controls, localized dates and geography at " + width + " × " + height, async (t) => {
    const p = await atlas(t, { width, height });
    await p.selectOption("#language", lang);
    const fit = async () => assert.deepEqual(await p.evaluate(() =>
      [".timeline", "#compareBar", "#dateA", "#dateB", "#explorer", "#historyDialog", "#comparePoint"]
        .map((s) => document.querySelector(s)).filter((el) => {
          if (!el) return false;
          const r = el.getBoundingClientRect();
          return r.width && (r.left < -1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2);
        }).map((el) => el.id || el.className)), []);
    await section(p, "timelineSettings");
    await fit();
    await shot(p, "play-" + width);
    await accessible(p);
    await p.keyboard.press("Escape");
    await p.tap("#compare");
    assert.equal((await p.innerText("#primaryDate")).match(/1914/g).length, 1);
    await fit();
    await shot(p, "settings-" + width);
    await accessible(p);
    await setDate(p, "compareYear", -121);
    await p.tap("#applyCompare");
    await paired(p);
    await fit();
    await shot(p, "split-" + width);
    await accessible(p);
    assert.deepEqual(await p.evaluate(() =>
      ["compareDivider", "plus", "minus", "home", "full", "compare", "endCompare"].filter((id) => {
        const r = $(id).getBoundingClientRect();
        if (!r.width) return false;
        return !$(id).contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      })), [], "The split and zoom controls remain reachable");
    assert.ok(await p.evaluate(() => $("dateA").getBoundingClientRect().x < $("dateB").getBoundingClientRect().x));
    await p.locator("#compareDivider").press("ArrowLeft");
    assert.equal(await p.locator("#compareDivider").getAttribute("aria-valuenow"), "49");
    await compare(p, 1915, "difference");
    await fit();
    await shot(p, "difference-" + width);
    await accessible(p);
    assert.ok(await p.evaluate(() => {
      const box = $("compareBar").getBoundingClientRect(), mapTop = map.getBoundingClientRect().top;
      return box.height < 0.4 * (document.querySelector(".timeline").getBoundingClientRect().top - mapTop);
    }), "Keep the majority of the map clear in short landscape");
    await p.tap("#endCompare");
    await section(p, "placeHistory");
    await p.tap("#pickPoint");
    const point = await p.evaluate(() => ({ x: W / 2, y: mid }));
    await p.tap("#map", { position: point });
    await p.waitForFunction(() => $("historyRows").children.length > 0);
    await fit();
    await shot(p, "point-" + width);
    await accessible(p);
  });
}
