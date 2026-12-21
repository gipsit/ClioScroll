const { test, before, after } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  { pathToFileURL } = require("node:url"),
  launch = require("./launch.cjs");
const root = path.resolve(__dirname, "../docs"),
  output = process.env.CLIO_EVIDENCE || os.tmpdir(),
  host = "https://atlas.test/ClioScroll/",
  file = pathToFileURL(path.join(root, "index.html")).href;
let browser;
before(async () => {
  fs.mkdirSync(output, { recursive: true });
  browser = await launch();
});
after(async () => { await browser?.close(); });

async function atlas(t, { width = 1440, height = width === 1440 ? 900 : 844, offline = false, blocked = false } = {}) {
  const context = await browser.newContext({ offline, serviceWorkers: "block", viewport: { width, height }, reducedMotion: "reduce", hasTouch: true }),
    errors = [];
  context.on("page", (tab) => tab.on("pageerror", (e) => errors.push(e.message)));
  const p = await context.newPage();
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  p.setDefaultTimeout(6500);
  if (!offline)
    await p.context().route("**/*", (route) => {
      const url = new URL(route.request().url()),
        local = path.resolve(root, url.pathname.slice("/ClioScroll/".length) || "index.html");
      // WebKit surfaces Blob previews as requests through the route handler.
      if (url.protocol === "blob:" && url.origin === new URL(host).origin) return route.continue();
      return url.href.startsWith(host) && local.startsWith(root + path.sep)
        ? route.fulfill({ path: local }) : route.abort();
    });
  await p.addInitScript((blocked) => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: () => Promise.reject(new Error("Denied")) },
    });
    if (blocked) Object.defineProperty(window, "localStorage", { get() { throw Error("blocked"); } });
  }, blocked);
  await p.goto(offline ? file : host);
  await ready(p);
  assert.ok(await p.isVisible("#explore"), "Explore entry");
  return p;
}
const ready = (p) => p.waitForFunction(() => shown === snapshot(years, year) && terrain.complete);
async function section(p, id) {
  if (!await p.isVisible("#explorer")) await p.click("#explore");
  if (!await p.isVisible("#" + id + "[open]")) await p.click("#" + id + " summary");
}
async function confirmEntry(p) {
  await p.click("#confirmEntry");
  await p.waitForSelector("#entryDialog", { state: "hidden" });
}
async function pick(p, name) {
  await p.fill("#search", name);
  await p.keyboard.press("Enter");
  await p.waitForFunction((name) => selected?.name === name, name);
}
async function screenshot(p, mark) {
  await p.screenshot({ path: path.join(output, "explore-" + mark + ".png") });
}
async function axe(p) {
  if (!await p.evaluate(() => !!window.axe))
    await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const failures = await p.evaluate(async () => {
    const { violations } = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return violations.map((v) => [v.id, v.nodes.slice(0, 5).map((n) => [n.target, n.failureSummary])]);
  });
  assert.deepEqual(failures, []);
}

test("sharing restores the actual polygon, map styling and viewport without replacing saved language", async (t) => {
  const p = await atlas(t);
  await p.selectOption("#language", "ar");
  await p.evaluate(() => setYear(1800));
  await ready(p);
  await p.evaluate(() => focusPlace(rows.find((r) => r.name === "United Kingdom" && r.x < -70)));
  await p.click("[data-kind=map]");
  const expected = await p.evaluate(() => [selected.id, cx, cz, zoom]);
  await p.click("#layers");
  await p.uncheck("#names");
  await p.keyboard.press("Escape");
  await section(p, "appearance");
  await p.selectOption("#theme", "paper");
  await p.check("#accessiblePalette");
  await section(p, "sharing");
  await p.click("#copyView");
  const link = await p.inputValue("#shareLink");
  assert.ok(link.startsWith(host + "#v=1&"));
  await p.waitForFunction(() => document.activeElement === $("shareLink") && $("shareLink").selectionEnd > 0);
  await p.keyboard.press("Escape");
  await p.selectOption("#language", "fr");
  await p.waitForFunction(() => location.hash.includes("lang=fr"));
  await p.goto(link);
  await p.waitForFunction(() => selected?.x < -70 && language === "ar");
  const actual = await p.evaluate(() => [selected.id, cx, cz, zoom]);
  assert.equal(actual[0], expected[0]);
  actual.slice(1).forEach((v, i) => assert.ok(Math.abs(v - expected[i + 1]) < 0.0001));
  assert.deepEqual(await p.evaluate(() => [
    year, activeView, $("names").checked, $("theme").value, $("accessiblePalette").checked,
  ]), [1800, "map", false, "paper", true]);
  assert.equal((await p.context().cookies(host)).find((c) => c.name === "clioscroll_lang").value, "fr");
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  await p.reload();
  await p.waitForFunction(() => selected?.x < -70 && language === "ar");
  await p.goto(host + "#v=1&y=100&x=NaN");
  await p.reload();
  await ready(p);
  assert.deepEqual(await p.evaluate(() => [year, language, selected]), [1914, "fr", null]);
});

test("a search-focused Arabic link keeps Rome visible across layouts and rotation", async (t) => {
  const landscape = { width: 844, height: 390 }, phone = { width: 320, height: 844 },
    source = await atlas(t, landscape), receiver = await atlas(t, phone);
  const marker = async (p, width) => {
    await p.waitForFunction((w) => W === w && selected?.name === "Rome" && language === "ar", width);
    const result = await p.evaluate(() => {
      const [x, y] = project(selected.x, selected.z);
      const screenY = map.getBoundingClientRect().top + y;
      return { x, screenY, visible: document.elementFromPoint(x, screenY) === map };
    });
    assert.ok(result.visible, JSON.stringify(result));
    return result;
  };
  await source.selectOption("#language", "ar");
  await pick(source, "Rome");
  const original = await marker(source, landscape.width);
  await section(source, "sharing");
  const link = await source.inputValue("#shareLink");
  await receiver.goto(link);
  const narrow = await marker(receiver, phone.width);
  assert.ok(Math.abs(narrow.x - phone.width / 2) < 1);
  await screenshot(receiver, "shared-ar-phone");
  await receiver.reload();
  await marker(receiver, phone.width);
  await receiver.setViewportSize(landscape);
  assert.deepEqual(await marker(receiver, landscape.width), original);
  await screenshot(receiver, "shared-ar-landscape");
  await receiver.setViewportSize(phone);
  assert.deepEqual(await marker(receiver, phone.width), narrow);
});

test("manual pans after search keep the chosen center on another screen and on rotation", async (t) => {
  const source = await atlas(t, { width: 844, height: 390 }),
    receiver = await atlas(t, { width: 320, height: 844 });
  await source.selectOption("#language", "ar");
  await pick(source, "Rome");
  for (let i = 0; i < 6; i++) await source.keyboard.press("ArrowRight");
  const center = await source.evaluate(() => [cx, cz, zoom]);
  await section(source, "sharing");
  const link = await source.inputValue("#shareLink");
  assert.doesNotMatch(link, /[&]focus=/);
  await receiver.goto(link);
  await receiver.waitForFunction(() => selected?.name === "Rome" && language === "ar");
  for (const size of [{ width: 320, height: 844 }, { width: 844, height: 390 }]) {
    await receiver.setViewportSize(size);
    await receiver.waitForFunction((width) => W === width, size.width);
    const actual = await receiver.evaluate(() => [cx, cz, zoom]);
    actual.forEach((v, i) => assert.ok(Math.abs(v - center[i]) < 0.0001));
  }
});

test("bookmark names stay local and both bookmarks and collections can be managed", async (t) => {
  const p = await atlas(t);
  await pick(p, "Rome");
  await section(p, "bookmarks");
  await p.click("#newCollection");
  await p.fill("#entryName", "Private 1");
  await confirmEntry(p);
  await p.fill("#bookmarkName", "Private <img onerror=alert(1)>");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  assert.equal(await p.locator("#bookmarkList img").count(), 0);
  assert.match(await p.innerText("#bookmarkList"), /<img/);
  await p.click("#editCollection");
  await p.fill("#entryName", "My notes");
  await confirmEntry(p);
  await p.click("#bookmarkList .rename");
  await p.fill("#entryName", "Italian sites");
  await confirmEntry(p);
  assert.match(await p.innerText("#bookmarkList"), /Italian sites/);
  await section(p, "sharing");
  assert.doesNotMatch(await p.inputValue("#shareLink"), /Private|Italian|notes/);
  await p.reload();
  await ready(p);
  assert.equal(await p.evaluate(() => selected), null);
  await section(p, "bookmarks");
  await p.selectOption("#collectionChoice", { label: "My notes" });
  await p.click("#bookmarkList .restore");
  await p.waitForFunction(() => selected?.name === "Rome");
  await section(p, "bookmarks");
  await p.click("#bookmarkList .remove");
  await confirmEntry(p);
  assert.equal(await p.locator("#bookmarkList .restore").count(), 0);
  await p.click("#removeCollection");
  await confirmEntry(p);
  assert.doesNotMatch(await p.textContent("#collectionChoice"), /My notes/);
});

async function otherTab(p) {
  const tab = await p.context().newPage();
  tab.setDefaultTimeout(6500);
  await tab.goto(host);
  await ready(tab);
  await section(tab, "bookmarks");
  return tab;
}

test("three tabs keep bookmark drafts and simultaneous additions in the same collection", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  const q = await otherTab(p), tabs = [p, q, await otherTab(p)], names = [];
  for (let round = 1; round <= 3; round++) {
    const batch = ["Paris", "Rome", "بغداد"].map((name) => name + " " + round);
    names.push(...batch);
    await Promise.all(tabs.map((tab, i) => tab.fill("#bookmarkName", batch[i])));
    const start = Date.now() + 100;
    await Promise.all(tabs.map((tab) => tab.evaluate((start) => new Promise((done) => {
      setTimeout(() => { $("addBookmark").requestSubmit(); done(); }, Math.max(0, start - Date.now()));
    }), start)));
    for (const tab of tabs) {
      await tab.waitForFunction((n) => $("bookmarkList").children.length === n, names.length);
      assert.deepEqual((await tab.locator("#bookmarkList bdi").allTextContents()).sort(), names.toSorted());
    }
  }
  await q.fill("#bookmarkName", "Still typing");
  await p.fill("#bookmarkName", "Madrid");
  await p.click("#saveBookmark");
  await q.waitForFunction(() => $("bookmarkList").textContent.includes("Madrid"));
  assert.equal(await q.inputValue("#bookmarkName"), "Still typing");
  await q.click("#saveBookmark");
  await p.waitForFunction(() => $("bookmarkList").textContent.includes("Still typing"));
  await p.reload();
  await ready(p);
  await section(p, "bookmarks");
  assert.deepEqual((await p.locator("#bookmarkList bdi").allTextContents()).sort(),
    [...names, "Madrid", "Still typing"].sort());
});

test("a lock holder waits for an earlier bookmark write to reach its storage snapshot", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  const q = await otherTab(p);
  await p.fill("#bookmarkName", "Baghdad");
  await p.click("#saveBookmark");
  await q.waitForSelector("#bookmarkList .restore");
  // Simulate a renderer seeing the old snapshot even after it enters the lock.
  await q.evaluate(() => {
    const get = Storage.prototype.getItem, key = "clioscroll_collections", prior = localStorage.getItem(key);
    window.stale = true;
    window.reads = 0;
    Storage.prototype.getItem = function (name) {
      if (name === key && stale) { reads++; return prior; }
      return get.call(this, name);
    };
  });
  await p.fill("#bookmarkName", "Rome");
  await p.click("#saveBookmark");
  await p.waitForFunction(() => $("bookmarkList").children.length === 2);
  await q.fill("#bookmarkName", "Paris");
  await q.evaluate(() => { reads = 0; $("addBookmark").requestSubmit(); });
  await q.waitForFunction(() => reads > 1 || $("bookmarkList").textContent.includes("Paris"));
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.clioscroll_collections)[0].items.map((i) => i.name)),
    ["Rome", "Baghdad"]);
  await q.evaluate(() => { stale = false; });
  await q.waitForFunction(() => $("bookmarkList").children.length === 3);
  await p.reload();
  await ready(p);
  await section(p, "bookmarks");
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Paris", "Rome", "Baghdad"]);
});

test("a persistently stale empty snapshot leaves the draft and a retry notice", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  const q = await otherTab(p);
  await q.evaluate(() => {
    const get = Storage.prototype.getItem;
    window.stale = true;
    Storage.prototype.getItem = function (name) {
      return name === "clioscroll_collections" && stale ? null : get.call(this, name);
    };
  });
  await p.fill("#bookmarkName", "Keep");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  await q.fill("#bookmarkName", "Retry");
  await q.click("#saveBookmark");
  await q.evaluate(() => navigator.locks.request("clioscroll_collections", () => {}));
  assert.match(await q.innerText("#bookmarkStatus"), /try again/i);
  assert.match(await q.innerText("#bookmarkStatus"), /copy.*link/i);
  assert.equal(await q.inputValue("#bookmarkName"), "Retry");
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Keep"]);
  await q.evaluate(() => { stale = false; });
  await q.click("#saveBookmark");
  await p.waitForFunction(() => $("bookmarkList").children.length === 2);
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Retry", "Keep"]);
});

test("an aborted bookmark revision keeps the last write intact and the draft retryable", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  await p.fill("#bookmarkName", "First");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  await p.evaluate(() => navigator.locks.request("clioscroll_collections", () => {}));
  await p.evaluate(() => {
    const transaction = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (...args) {
      const tx = transaction.apply(this, args);
      if (tx.mode === "readwrite") {
        IDBDatabase.prototype.transaction = transaction;
        queueMicrotask(() => tx.abort());
      }
      return tx;
    };
  });
  await p.fill("#bookmarkName", "Second");
  await p.click("#saveBookmark");
  await p.evaluate(() => navigator.locks.request("clioscroll_collections", () => {}));
  assert.match(await p.innerText("#bookmarkStatus"), /try again/i);
  assert.equal(await p.inputValue("#bookmarkName"), "Second");
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.clioscroll_collections)[0].items.map((i) => i.name)),
    ["First"]);
  await p.click("#saveBookmark");
  await p.waitForFunction(() => $("bookmarkList").children.length === 2);
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Second", "First"]);
});

test("a cleared collection can accept a new save without recovering an old bookmark", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  await p.fill("#bookmarkName", "Old");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  const q = await otherTab(p);
  await q.evaluate(() => localStorage.removeItem("clioscroll_collections"));
  await p.waitForFunction(() => $("bookmarkList").children.length === 0);
  await p.fill("#bookmarkName", "New");
  await p.click("#saveBookmark");
  await p.evaluate(() => navigator.locks.request("clioscroll_collections", () => {}));
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["New"]);
  await q.waitForSelector("#bookmarkList .restore");
  assert.deepEqual(await q.locator("#bookmarkList bdi").allTextContents(), ["New"]);
});

test("blocked revision access closes late connections and never overwrites an unseen first save", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  const q = await otherTab(p);
  await q.evaluate(() => {
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function (name) {
      return name === "clioscroll_collections" ? null : get.call(this, name);
    };
    window.closedLate = false;
    indexedDB.open = () => {
      const request = { result: { close() { closedLate = true; } } };
      queueMicrotask(() => { request.onblocked(); request.onsuccess(); });
      return request;
    };
  });
  await p.fill("#bookmarkName", "Keep");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  await q.fill("#bookmarkName", "Local draft");
  await q.click("#saveBookmark");
  await q.evaluate(() => navigator.locks.request("clioscroll_collections", () => {}));
  assert.ok(await q.evaluate(() => closedLate));
  assert.match(await q.innerText("#bookmarkStatus"), /try again/i);
  assert.equal(await q.inputValue("#bookmarkName"), "Local draft");
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.clioscroll_collections)[0].items.map((i) => i.name)),
    ["Keep"]);
});

test("legacy collections still save without IndexedDB", async (t) => {
  const p = await atlas(t);
  await p.evaluate(() => {
    localStorage.clioscroll_collections = JSON.stringify([{ name: "Travel", items: [
      { name: "First", hash: encodeView(exploration.capture()) },
    ] }]);
    Object.defineProperty(window, "indexedDB", { get() { throw new DOMException("Disabled", "SecurityError"); } });
  });
  await section(p, "bookmarks");
  await p.selectOption("#collectionChoice", { label: "Travel" });
  await p.fill("#bookmarkName", "Second");
  await p.click("#saveBookmark");
  await p.waitForFunction(() => $("bookmarkList").children.length === 2);
  await p.reload();
  await ready(p);
  await section(p, "bookmarks");
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Second", "First"]);
});

test("a stale bookmark confirmation cannot delete a newer item or restore a deleted collection", async (t) => {
  const p = await atlas(t);
  await p.selectOption("#language", "fr");
  await section(p, "bookmarks");
  await p.fill("#bookmarkName", "Paris");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .remove");
  const q = await otherTab(p);
  await p.click("#bookmarkList .remove");
  await q.fill("#bookmarkName", "Rome");
  await q.click("#saveBookmark");
  await q.waitForFunction(() => $("bookmarkList").children.length === 2);
  await confirmEntry(p);
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Rome", "Paris"]);
  assert.match(await p.innerText("#bookmarkStatus"), /réessayez/i);
  await p.click("#editCollection");
  await p.fill("#entryName", "Draft");
  await q.click("#removeCollection");
  await confirmEntry(q);
  await q.waitForFunction(() => !$("bookmarkList").children.length);
  assert.equal(await p.inputValue("#entryName"), "Draft");
  await confirmEntry(p);
  assert.match(await p.innerText("#bookmarkStatus"), /réessayez/i);
  assert.doesNotMatch(await p.innerText("#collectionChoice"), /Draft/);
  assert.equal(await p.locator("#bookmarkList .restore").count(), 0);
  await p.reload();
  await ready(p);
  await section(p, "bookmarks");
  assert.equal(await p.locator("#bookmarkList .restore").count(), 0);
});

test("remote collection deletion never redirects a draft to a different collection with the same name", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  await p.click("#newCollection");
  await p.fill("#entryName", "Bookmarks");
  await confirmEntry(p);
  await p.waitForFunction(() => $("collectionChoice").options.length === 2);
  const q = await otherTab(p);
  await q.selectOption("#collectionChoice", { index: 1 });
  await q.fill("#bookmarkName", "Rome");
  await p.click("#removeCollection");
  await confirmEntry(p);
  await p.waitForFunction(() => $("collectionChoice").options.length === 1);
  await q.evaluate(() => $("addBookmark").requestSubmit());
  await q.waitForFunction(() => $("bookmarkStatus").textContent.includes("try again"));
  assert.equal(await q.inputValue("#bookmarkName"), "Rome");
  assert.equal(await q.evaluate(() => JSON.parse(localStorage.clioscroll_collections).flatMap(c => c.items).length), 0);
  await q.selectOption("#collectionChoice", { label: "Bookmarks" });
  assert.equal(await q.inputValue("#bookmarkName"), "Rome");
  await q.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  assert.equal(await p.innerText("#bookmarkList bdi"), "Rome");
});

test("one confirmed deletion removes only its intended row even with queued submissions", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  for (const title of ["Keep", "Remove"]) {
    await p.fill("#bookmarkName", title);
    await p.click("#saveBookmark");
    await p.waitForFunction((text) => $("bookmarkList").textContent.includes(text), title);
  }
  await p.locator("#bookmarkList .remove").first().click();
  await p.evaluate(() => {
    $("entryForm").requestSubmit();
    $("entryForm").requestSubmit();
  });
  await p.waitForSelector("#entryDialog", { state: "hidden" });
  await p.evaluate(() => navigator.locks?.request("clioscroll_collections", () => {}));
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Keep"]);
});

test("a delete dialog opened while a local addition is queued never deletes the new item", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  await p.fill("#bookmarkName", "Original");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .remove");
  await p.evaluate(() => new Promise((resolve) => {
    navigator.locks.request("clioscroll_collections", () => new Promise((done) => {
      window.releaseEdit = done;
      resolve();
    }));
  }));
  try {
    await p.fill("#bookmarkName", "New");
    await p.click("#saveBookmark");
    await p.click("#bookmarkList .remove");
    await p.click("#confirmEntry");
  } finally { await p.evaluate(() => releaseEdit()); }
  await p.waitForSelector("#entryDialog", { state: "hidden" });
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["New", "Original"]);
  assert.match(await p.innerText("#bookmarkStatus"), /try again/i);
});

test("a quota failure keeps local edits when another tab updates its copy", async (t) => {
  const p = await atlas(t), q = await otherTab(p);
  await section(p, "bookmarks");
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("quota exceeded"); }; });
  await p.fill("#bookmarkName", "Local only");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  await q.fill("#bookmarkName", "Another tab");
  await q.click("#saveBookmark");
  await q.waitForSelector("#bookmarkList .restore");
  await p.keyboard.press("Escape");
  await section(p, "bookmarks");
  assert.match(await p.innerText("#bookmarkStatus"), /this tab/i);
  assert.deepEqual(await p.locator("#bookmarkList bdi").allTextContents(), ["Local only"]);
  assert.deepEqual(await q.locator("#bookmarkList bdi").allTextContents(), ["Another tab"]);
});

test("an idle tab does not overwrite another tab's newly enabled session on page hide", async (t) => {
  const p = await atlas(t), q = await otherTab(p);
  await pick(p, "Paris");
  await section(p, "bookmarks");
  await p.check("#resumeView");
  const saved = await p.evaluate(() => localStorage.clioscroll_resume);
  await q.waitForFunction(() => $("resumeView").checked);
  await q.evaluate(() => dispatchEvent(new Event("pagehide")));
  assert.equal(await q.evaluate(() => localStorage.clioscroll_resume), saved);
  await q.keyboard.press("Escape");
  await q.click("#next");
  await q.waitForFunction(() => decodeView(localStorage.clioscroll_resume)?.year === 1915);
});

test("opting out disables other tabs before a zoom, page hide or delayed storage event can save", async (t) => {
  const p = await atlas(t);
  await section(p, "bookmarks");
  await p.check("#resumeView");
  const q = await otherTab(p);
  assert.ok(await q.isChecked("#resumeView"));
  await p.uncheck("#resumeView");
  await q.keyboard.press("Escape");
  await q.click("#plus");
  await q.evaluate(() => dispatchEvent(new Event("pagehide")));
  assert.equal(await p.evaluate(() => localStorage.getItem("clioscroll_resume")), null);
  assert.equal(await q.isChecked("#resumeView"), false);
  await p.check("#resumeView");
  await q.waitForFunction(() => $("resumeView").checked);
  // Direct changes in this document have no storage event.
  await q.evaluate(() => {
    localStorage.removeItem("clioscroll_resume");
    $("plus").click();
    dispatchEvent(new Event("pagehide"));
  });
  assert.equal(await q.evaluate(() => localStorage.getItem("clioscroll_resume")), null);
  assert.equal(await q.isChecked("#resumeView"), false);
});

test("resume requires opt-in, resets cleanly and never leaks local file paths", async (t) => {
  const p = await atlas(t, { offline: true });
  await pick(p, "Paris");
  await section(p, "sharing");
  assert.match(await p.inputValue("#shareLink"), /^https:\/\/gipsit\.github\.io\/ClioScroll\/#v=/);
  await p.reload();
  await ready(p);
  assert.equal(await p.evaluate(() => selected), null);
  await section(p, "bookmarks");
  await p.check("#resumeView");
  await p.keyboard.press("Escape");
  await pick(p, "Paris");
  await p.reload();
  await p.waitForFunction(() => selected?.name === "Paris");
  await section(p, "bookmarks");
  await p.uncheck("#resumeView");
  await p.reload();
  await ready(p);
  assert.equal(await p.evaluate(() => selected), null);
  assert.equal(p.url(), file);
});

test("resume toggles save a return to the previously synchronized year", async (t) => {
  const p = await atlas(t);
  const toggle = async (checked) => {
    await section(p, "bookmarks");
    await p.setChecked("#resumeView", checked);
    await p.keyboard.press("Escape");
  };
  const visit = async (y) => {
    await p.evaluate((y) => setYear(y), y);
    await ready(p);
  };
  await toggle(true);
  await visit(1800);
  await p.waitForFunction(() => decodeView(localStorage.getItem("clioscroll_resume"))?.year === 1800);
  await toggle(false);
  assert.equal(await p.evaluate(() => localStorage.getItem("clioscroll_resume")), null);
  await visit(100);
  await toggle(true);
  assert.equal(await p.evaluate(() => decodeView(localStorage.getItem("clioscroll_resume")).year), 100);
  await visit(1800);
  await p.reload();
  await ready(p);
  assert.equal(p.url(), host);
  assert.equal(await p.evaluate(() => year), 1800);
  // Also verify the ordinary debounced write without a pagehide event.
  await toggle(false);
  await visit(100);
  await toggle(true);
  await visit(1800);
  await p.waitForFunction(() => decodeView(localStorage.getItem("clioscroll_resume"))?.year === 1800);
});

test("storage denial keeps bookmarks available for this tab", async (t) => {
  const p = await atlas(t, { blocked: true });
  await pick(p, "Paris");
  await section(p, "bookmarks");
  await p.click("#saveBookmark");
  assert.match(await p.innerText("#bookmarkStatus"), /this tab|memory/i);
  assert.ok(await p.isDisabled("#resumeView"));
  await p.keyboard.press("Escape");
  await pick(p, "Rome");
  await section(p, "bookmarks");
  await p.click("#bookmarkList .restore");
  await p.waitForFunction(() => selected?.name === "Paris");
  assert.equal(p.url(), host);
});

test("the default collection translates and custom names survive quota errors", async (t) => {
  const p = await atlas(t);
  await p.evaluate(() => {
    localStorage.setItem("clioscroll_collections", "{not-json");
    localStorage.setItem("clioscroll_resume", "#v=1&y=9999");
  });
  await p.reload();
  await ready(p);
  await section(p, "bookmarks");
  assert.equal(await p.isChecked("#resumeView"), false);
  assert.equal(await p.innerText("#collectionChoice option:checked"), "Bookmarks");
  await p.click("#saveBookmark");
  await p.waitForSelector("#bookmarkList .restore");
  await p.keyboard.press("Escape");
  await p.selectOption("#language", "fr");
  await p.reload();
  await ready(p);
  await section(p, "bookmarks");
  assert.equal(await p.innerText("#collectionChoice option:checked"), "Favoris");
  await p.evaluate(() => { Storage.prototype.setItem = () => { throw new Error("quota exceeded"); }; });
  await p.click("#editCollection");
  await p.fill("#entryName", "My Europe");
  await confirmEntry(p);
  assert.match(await p.innerText("#bookmarkStatus"), /onglet/);
  await p.keyboard.press("Escape");
  await p.selectOption("#language", "ar");
  await section(p, "bookmarks");
  assert.equal(await p.innerText("#collectionChoice option:checked"), "My Europe");
  assert.equal(await p.locator("#bookmarkList .restore").count(), 1);
});

test("opening a shared link never silently replaces an opted-in saved session", async (t) => {
  const p = await atlas(t);
  await pick(p, "Paris");
  await section(p, "bookmarks");
  await p.check("#resumeView");
  const saved = await p.evaluate(() => localStorage.getItem("clioscroll_resume"));
  assert.ok(saved);
  await p.keyboard.press("Escape");
  const hash = await p.evaluate(() => encodeView({
    ...exploration.capture(), lang: "ar", year: 100, id: "c12490_-41900_-750",
    compare: { year: 1200, mode: "split", amount: 37 },
    extra: { filter: "a,b" },
  }));
  await p.goto(host + hash);
  await p.waitForFunction(() => selected?.name === "Rome" && language === "ar");
  await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  assert.equal(await p.evaluate(() => localStorage.getItem("clioscroll_resume")), saved);
  const state = await p.evaluate(() => {
    let restore;
    exploration.register({
      restore(v) { restore = v.compare; },
      capture(v) { v.compare = { ...restore, amount: 74 }; },
      credits() { return mapCredits(1200, 1200); },
    });
    return [restore, decodeView(encodeView(exploration.capture()))];
  });
  assert.deepEqual(state[0], { year: 1200, mode: "split", amount: 37 });
  assert.equal(state[1].compare.amount, 74);
  assert.equal(state[1].extra.filter, "a,b");
});

test("Arabic PNG keeps the date together and right-aligns Latin credits left to right", async (t) => {
  const p = await atlas(t, { offline: true, width: 320 });
  await p.selectOption("#language", "ar");
  await p.evaluate(() => setYear(117));
  await ready(p);
  await p.evaluate(() => {
    window.footer = [];
    const fill = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (line) {
      if (!this.canvas.isConnected && this.canvas !== backdrop)
        footer.push([line, this.direction, this.textAlign]);
      return fill.apply(this, arguments);
    };
  });
  await section(p, "sharing");
  const download = p.waitForEvent("download", { timeout: 20000 });
  await p.click("#savePng");
  await (await download).saveAs(path.join(output, "clio-ar-117.png"));
  const lines = await p.evaluate(() => footer);
  assert.deepEqual(lines.at(-1), ["gipsit.github.io/ClioScroll/", "ltr", "right"]);
  assert.deepEqual(lines.find(([text]) => text.includes("doi.org"))?.slice(1), ["ltr", "right"]);
  assert.deepEqual(lines.find(([text]) => text.includes("الخريطة"))?.slice(1), ["rtl", "right"]);
  assert.match(lines.find(([text]) => text.includes("ClioScroll"))[0], /\u2067117 م\u2069/);
});

test("PNG includes a visible footer with requested year, real source date, adaptation and license", async (t) => {
  const p = await atlas(t, { offline: true, width: 390 });
  await p.evaluate(() => {
    window.labels = [];
    const drawText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (!this.canvas.isConnected && this.canvas !== backdrop) labels.push(args[0]);
      return drawText.apply(this, args);
    };
  });
  for (const [y, source, license, observation] of [
    [101, "Historical Basemaps", "GPL", "100 CE"],
      [117, "Cliopatria", "CC BY 4.0", "117 CE"],
    [1915, "CShapes", "CC BY-NC-SA 4.0", "1 January 1915 CE"],
    [2022, "Natural Earth", "Public domain", "2022 CE"],
  ]) {
    await p.evaluate((y) => { setYear(y); labels.length = 0; }, y);
    await ready(p);
    await section(p, "sharing");
    const download = p.waitForEvent("download", { timeout: 20000 });
    await p.click("#savePng");
    const destination = path.join(output, "clio-" + y + ".png");
    await (await download).saveAs(destination);
    const buf = fs.readFileSync(destination);
    assert.equal(buf.toString("ascii", 1, 4), "PNG");
    assert.ok(buf.readUInt32BE(20) > await p.evaluate(() => map.height));
    const pixels = await p.evaluate(async (base64) => {
      const img = new Image();
      img.src = "data:image/png;base64," + base64;
      await img.decode();
      const preview = document.createElement("canvas");
      preview.width = img.width;
      preview.height = img.height;
      const c = preview.getContext("2d");
      c.drawImage(img, 0, 0);
      const data = c.getImageData(0, map.height + 5, preview.width, preview.height - map.height - 5).data;
      let light = 0, gold = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] > 200 && data[i + 2] > 200) light++;
        if (data[i] > 200 && data[i + 2] < 160) gold++;
      }
      return { light, gold };
    }, buf.toString("base64"));
    assert.ok(pixels.light > 200 && pixels.gold > 50, JSON.stringify(pixels));
    const words = await p.evaluate(() => labels.join(" "));
    for (const text of [y + " CE", observation, source, license]) assert.ok(words.includes(text), words);
    assert.equal(words.includes("Adapted borders"), y !== 2022, words);
    if (y === 117) assert.ok(words.includes("Bennett"), words);
    assert.ok(await p.isVisible("#exportStatus a[download]"));
    await p.keyboard.press("Escape");
  }
});

test("a manual PNG link remains when the automatic download is blocked", async (t) => {
  const p = await atlas(t, { width: 320 });
  await p.evaluate(() => {
    window.automatic = 0;
    HTMLAnchorElement.prototype.click = function () { automatic++; };
  });
  await section(p, "sharing");
  await p.click("#savePng");
  await p.waitForFunction(() => $("exportStatus").textContent.length > 0);
  assert.ok(await p.isVisible("#exportStatus a[download]"));
  const blob = await p.evaluate(async () => {
    const link = $("exportStatus").querySelector("a");
    // Read the generated Blob directly, without an external request.
    const image = new Image();
    image.src = link.href;
    await image.decode();
    return [automatic, link.download, image.naturalWidth, image.naturalHeight > map.height];
  });
  assert.deepEqual(blob, [1, "ClioScroll-1914-CE.png", 320, true]);
  await p.keyboard.press("Escape");
  await section(p, "sharing");
  assert.equal(await p.isVisible("#exportStatus a"), false);
});

test("grouped suggestions retain ranked Enter and arrow navigation across headings", async (t) => {
  const p = await atlas(t);
  await p.fill("#search", "China");
  const groups = p.locator("#results [role=group]");
  assert.ok(await groups.count() >= 2);
  const last = groups.first().locator("button").last();
  await last.focus();
  await p.keyboard.press("ArrowDown");
  assert.equal(await groups.nth(1).locator("button").first().evaluate((b) => document.activeElement === b), true);
  await p.keyboard.press("ArrowUp");
  assert.equal(await last.evaluate((b) => document.activeElement === b), true);
  await p.fill("#search", "Roman Empire");
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => selected?.name === "Roman Empire" && year < 1914);
  await p.keyboard.press("Escape");
  await section(p, "discover");
  await p.click("#startTour");
  await p.click("#nextTip");
  assert.match(await p.innerText("#tour"), /2/);
  await p.click("#endTour");
  await p.click("#suggestions button:first-child");
  await p.waitForFunction(() => selected?.name === "Rome" && year === 100);
});

test("magnifier redraws at a closer scale and nearby choices include small territories", async (t) => {
  const p = await atlas(t);
  await section(p, "appearance");
  await p.click("#inspect");
  const [x, y] = await p.evaluate(() => {
    const lux = rows.find((r) => r.name === "Luxembourg");
    return project(lux.x + 1, lux.z);
  });
  const box = await p.locator("#map").boundingBox();
  await p.mouse.move(x + box.x, y + box.y);
  await p.waitForSelector("#lens:visible");
  await screenshot(p, "lens");
  await p.mouse.click(x + box.x, y + box.y);
  await p.locator("#nearby button").filter({ hasText: /Luxembourg/ }).first().click();
  await p.waitForFunction(() => selected?.name === "Luxembourg");
  assert.equal(await p.isVisible("#lens"), false);
  await section(p, "appearance");
  await p.click("#inspect");
  await p.keyboard.press("Enter");
  assert.ok(await p.isVisible("#nearby"));
  await p.keyboard.press("Escape");
  await p.keyboard.press("Escape");
  assert.equal(await p.isVisible("#lens"), false);
});

for (const [width, height] of [[1440, 900], [390, 844], [320, 844], [375, 667], [844, 390]]) {
  test("keyboard, touch, layout and accessibility at " + width + " × " + height, async (t) => {
    const p = await atlas(t, { width, height });
    const fit = async () => assert.deepEqual(await p.evaluate(() =>
      ["header", "#finder", "#explore", "#when", "#detail", "#explorer", "#story", "#exploreSections"]
        .map((s) => document.querySelector(s)).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width && (r.left < -1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2);
        }).map((el) => el.id || el.nodeName),
    ), []);
    await p.selectOption("#language", "ar");
    await fit();
    if (height < 500) {
      assert.ok(await p.isVisible("#sourceTag"));
      assert.ok(await p.evaluate(() => project(0, -83)[1] >= 0), "North remains visible");
    }
    await screenshot(p, "home-ar-" + width);
    await axe(p);
    await section(p, "discover");
    assert.equal(await p.innerText("#exploreTitle"), "استكشف");
    assert.match(await p.innerText("#discover summary"), /من أين تبدأ/);
    assert.match(await p.innerText("#appearance summary"), /الخريطة والعدسة/);
    await fit();
    await screenshot(p, "menu-ar-" + width);
    await axe(p);
    await section(p, "appearance");
    assert.equal(await p.innerText("#theme option[value=night]"), "عصري");
    assert.match(await p.innerText("#inspect"), /العدسة/);
    await p.selectOption("#theme", "paper");
    await fit();
    await axe(p);
    await p.keyboard.press("Escape");
    await pick(p, "Rome");
    await fit();
    await screenshot(p, "profile-ar-" + width);
    await axe(p);
    if (width <= 390) {
      const sheetHeight = () => p.locator("#detail").evaluate((el) => el.clientHeight);
      const small = await sheetHeight();
      assert.ok(small < height * 0.35);
      await p.tap("#expandSheet");
      const middle = await sheetHeight();
      await p.tap("#expandSheet");
      const large = await sheetHeight();
      assert.ok(small + 40 < middle && middle + 40 < large);
      assert.ok(await p.isDisabled("#expandSheet"));
      await p.tap("#shrinkSheet");
      const h = await p.locator("#sheetHandle").boundingBox(),
        [x, y] = [h.x + h.width / 2, h.y + h.height / 2];
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x, y + 100, { steps: 8 });
      await p.mouse.up();
      assert.equal(await sheetHeight(), small);
      await fit();
      await p.tap("[data-kind=art]");
      assert.equal(await sheetHeight(), middle);
      assert.ok(await p.evaluate(() => {
        const y = project(selected.x, selected.z)[1] + map.getBoundingClientRect().top;
        return y + 12 < $("detail").getBoundingClientRect().top &&
          y - 12 > $("finder").getBoundingClientRect().bottom;
      }), "The selected city remains visible above the middle sheet");
      await p.waitForFunction(() => document.querySelector("#exhibitBody img")?.naturalWidth > 0);
      await p.locator("#exhibitBody img").first().evaluate(async (img) => {
        await img.decode();
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      await screenshot(p, "gallery-ar-" + width);
    }
    await p.selectOption("#language", "fr");
    await fit();
    await section(p, "bookmarks");
    assert.equal(await p.innerText("#collectionChoice option:checked"), "Favoris");
    assert.equal(await p.innerText("#exploreTitle"), "Explorer");
    assert.match(await p.innerText("#appearance summary"), /Carte et loupe/);
    assert.match(await p.innerText("#bookmarks summary"), /Mes collections/);
    await fit();
    await screenshot(p, "bookmarks-fr-" + width);
    await axe(p);
    await p.keyboard.press("Escape");
    await p.selectOption("#language", "en");
    await section(p, "appearance");
    await p.selectOption("#theme", "night");
    await p.check("#accessiblePalette");
    await p.keyboard.press("Escape");
    await fit();
    await screenshot(p, "night-" + width);
    await axe(p);
  });
}
