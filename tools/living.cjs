const { test } = require("node:test");
const assert = require("node:assert/strict");
const { file, atlas, access, shot } = require("./atlas-page.cjs");

async function browse(p, key = "event") {
  await p.click("#explore");
  const section = "#" + key + "Section";
  assert.ok(await p.isVisible(section + " summary"), key + " in Explore");
  if (!await p.isVisible(section + "[open]")) await p.click(section + " summary");
  await p.tap("#" + key + "Open");
  await p.waitForSelector("#" + key + "Browser[open]");
}
async function choose(p, name, y) {
  await p.evaluate((n) => setYear(n), y);
  await p.waitForFunction((n) => year === n && shown === snapshot(years, n), y);
  await p.fill("#search", name);
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => !!selected && !frame);
}
async function pngText(p) {
  return p.evaluate(async () => {
    const proto = CanvasRenderingContext2D.prototype, fill = proto.fillText, text = [];
    proto.fillText = function (line, ...args) {
      if (!this.canvas.isConnected) text.push(String(line));
      return fill.call(this, line, ...args);
    };
    try {
      const link = await downloadMap([livingEvents]);
      URL.revokeObjectURL(link.href);
      return text.join(" ");
    } finally { proto.fillText = fill; }
  });
}
test("source maps show dates, period notes, warnings and qualified links in all three languages", async (t) => {
  const requests = [];
  const p = await atlas(t, { intercept(url) { if (url.hostname === "en.wikipedia.org") requests.push(url.href); } });
  assert.ok(await p.evaluate(() => years.includes(117)));
  await choose(p, "Roman Empire", 117);
  assert.match(await p.innerText("#story"), /Cliopatria/);
  assert.match(await p.innerText("#story"), /Principate/);
  assert.match(await p.innerText("#story"), /126 CE/);
  assert.match(await p.innerText("#story"), /5,263,422/);
  assert.ok(await p.isVisible('#story a[href*="Q2277"]'));
  await choose(p, "Maynila", 1521);
  for (const lang of ["fr", "ar", "en"]) {
    await p.selectOption("#language", lang);
    assert.equal(await p.innerText(".qualification"), await p.evaluate(() => qualifications.Maynila.note[allowed.indexOf(language)]));
    assert.equal(await p.locator(".mappedArea").count(), 0);
  }
  requests.length = 0;
  await choose(p, "Maya", await p.evaluate(() => catalog.Maya[0]));
  assert.equal(await p.innerText("#story h2"), "Maya (Western Australia)");
  assert.equal(await p.locator('#story a[href*="wikipedia."],#story a[href*="wikidata."],#readMore').count(), 0);
  await p.waitForTimeout(400);
  assert.equal(requests.filter((s) => s.includes("Maya")).length, 0);
  await choose(p, "Kingdom of Numidia", await p.evaluate(() => catalog["Kingdom of Numidia"][0]));
  assert.match(await p.getAttribute("#readMore", "href"), /wiki\/Numidia$/);
  const raw = await p.evaluate(() => selected.qid);
  assert.ok(raw);
  assert.equal(await p.locator('#story a[href$="/' + raw + '"]').count(), 0);
  assert.ok(await p.isVisible('#story a[href$="/Q102679"]'));
  for (const [code, title, y] of [["?", "Unidentified area", -200], ["M?ori", "Māori", 1878]]) {
    await p.evaluate(() => dismissPlace());
    await choose(p, code, y);
    assert.equal(await p.innerText("#story h2"), title);
    assert.ok((await p.innerText("#story")).includes(code));
    if (code === "?") assert.equal(await p.locator("#readMore").count(), 0);
    else assert.match(await p.getAttribute("#readMore", "href"), /M%C4%81ori_people$/);
  }
});

test("reconstructed American and Australian entries skip unrelated articles in three languages", async (t) => {
  const requests = [];
  const p = await atlas(t, { intercept(url) {
    if (url.hostname.includes("wikipedia.org")) requests.push(url.href);
  } });
  for (const [name, year] of [["Waco", 1492], ["Fox", 1530], ["Maya", 1600]]) {
    await p.evaluate(() => dismissPlace());
    await choose(p, name, year);
    assert.equal(await p.evaluate(() => selected.name), name);
    assert.equal(await p.locator("#readMore").count(), 0);
    for (const [lang, pattern] of [["fr", /reconstitution/i], ["ar", /إعادة رسم/], ["en", /reconstruction/i]]) {
      await p.selectOption("#language", lang);
      assert.match(await p.innerText(".reconstructed"), pattern);
      assert.equal(await p.locator("#readMore").count(), 0);
    }
  }
  await p.waitForTimeout(350);
  assert.deepEqual(requests, []);
});

test("direct-file site notes, exact city links and year changes never borrow the modern biography", async (t) => {
  const p = await atlas(t, { offline: true });
  assert.ok(await p.evaluate(() => settlements.length >= 1000));
  await choose(p, "Dilbat", 100);
  await p.waitForSelector("#siteText[lang=en]");
  assert.match(await p.innerText("#siteText"), /Tell ed-Duleym/);
  assert.equal(await p.locator("#readMore").count(), 0);
  assert.ok(await p.isVisible('#story a[href="https://pleiades.stoa.org/places/893987"]'));
  assert.match(await pngText(p), /Pleiades.+CC BY 3\.0/);
  await p.selectOption("#language", "ar");
  assert.match(await p.innerText("#story"), /ق\.م/);
  await p.selectOption("#language", "en");
  await p.evaluate(() => setYear(117));
  await p.waitForFunction(() => shown === 117 && selected?.pleiades === "893987");
  for (const city of ["Tbilisi", "Dushanbe", "Beirut"]) {
    for (const y of [100, 2022]) {
      await p.evaluate(() => dismissPlace());
      await choose(p, city, y);
      const hash = await p.evaluate(() => encodeView(exploration.capture()));
      await p.goto(file + hash);
      await p.reload();
      await p.waitForFunction((city) => selected?.name === city, city);
      assert.equal(await p.evaluate(() => !!selected.pleiades), y < 2022);
      if (y === 100) await p.waitForSelector("#siteText[lang=en]");
      else assert.equal(await p.locator("#siteText").count(), 0);
    }
  }
});

test("the English event index also finds every French and Arabic journey place", async (t) => {
  const p = await atlas(t);
  await browse(p);
  await p.waitForSelector("#eventResults button");
  await p.selectOption("#eventKind", "featured");
  await p.fill("#eventSearch", "Rome");
  for (const [locale, key, id] of [["fr", "District de Xing’an", "qin-3"], ["ar", "تايتسانغ", "oceans-1"]]) {
    await p.fill("#eventSearch", key);
    assert.ok(await p.isVisible('#eventResults [data-id="' + id + '"]'), key);
    await p.click("#eventClose");
    await p.selectOption("#language", locale);
    const missing = await p.evaluate(() => stories.flatMap((story) => story.steps.filter((step) =>
      !eventGuide.searchText(livingEvents.get(step.id)).includes(norm(journeyCore.placeName(step.place))))
      .map((step) => step.id)));
    assert.deepEqual(missing, [], locale);
    await browse(p);
    await p.fill("#eventSearch", key);
    assert.ok((await p.innerText('#eventResults [data-id="' + id + '"]')).includes(key));
  }
});

test("battle filters, outcomes, reset and selection restore equally from a cold file link", async (t) => {
  const p = await atlas(t, { offline: true });
  await browse(p);
  await p.selectOption("#eventKind", "battle");
  await p.selectOption("#eventRegion", "europe");
  await p.fill("#eventSearch", "موقعة هاستنجز");
  const event = p.locator('#eventResults [data-id="normans-4"]');
  await event.waitFor();
  await event.focus();
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => shown === 1066 && $("story").dataset.event === "normans-4");
  assert.match(await p.innerText("#story"), /Hastings/);
  assert.ok(await p.isVisible('#story a[href*="Q83224"]'));
  assert.ok(await p.isVisible(".participants"));
  const hash = await p.evaluate(() => encodeView(exploration.capture()));
  await p.goto(file + hash);
  await p.reload();
  await p.waitForFunction(() => $("story").dataset.event === "normans-4" && !frame);
  assert.equal(await p.evaluate(() => year), 1066);
  await p.click("#eventBack");
  assert.equal(await p.inputValue("#eventKind"), "battle");
  await p.fill("#eventSearch", "impossible-event-99");
  await p.waitForSelector("#eventEmpty");
  await p.click("#eventReset");
  assert.equal(await p.inputValue("#eventSearch"), "");
  assert.ok(await p.locator("#eventResults button").count() < 50);
  await p.fill("#eventSearch", "Q179288");
  await p.click('#eventResults [data-id="Q179288"]');
  await p.waitForSelector(".outcome");
  assert.match(await p.innerText(".outcome"), /Accounts disagree/);
  assert.doesNotMatch(await p.innerText("#story"), /victory/i);
});

for (const mode of ["profile", "magnifier"]) {
  test("the event retry stays visible with the " + mode + " and explains the blocked export", async (t) => {
    let blocked = true;
    const p = await atlas(t, { width: 390, height: 844, async intercept(url, route) {
      if (blocked && url.pathname.endsWith("/event-records.js")) { await route.abort(); return true; }
    } });
    if (mode === "profile") await choose(p, "Rome", 1914);
    else {
      await p.click("#explore");
      await p.click("#appearance summary");
      await p.click("#inspect");
    }
    await p.click("#layers");
    await p.check("#eventMarkers");
    await p.waitForSelector("#eventFailure");
    await p.keyboard.press("Escape");
    const exposed = (id) => p.evaluate((id) => {
      const button = $(id), rect = button.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && [.1, .5, .9].every((x) =>
        [.2, .5, .8].every((y) => button.contains(document.elementFromPoint(
          rect.left + rect.width * x, rect.top + rect.height * y))));
    }, id);
    for (const [lang, width, height] of [["en", 390, 844], ["fr", 320, 568], ["ar", 844, 390]]) {
      await p.setViewportSize({ width, height });
      await p.selectOption("#language", lang);
      await p.waitForFunction((w) => W === w && !frame, width);
      if (mode === "profile" && lang === "fr") {
        await p.click("#expandSheet");
        await p.click("#expandSheet");
      }
      await p.focus("#eventFailure");
      assert.ok(await exposed("eventFailure"), lang + " retry");
      assert.ok(await exposed(mode === "profile" ? "search" : "inspectHere"), lang + " controls");
      assert.ok(await p.evaluate(() => map.clientHeight === H));
      await shot(p, "events-unavailable-" + mode + "-" + lang);
      if (mode === "magnifier") assert.ok(await p.evaluate(() =>
        $("lens").getBoundingClientRect().bottom <= $("lensBar").getBoundingClientRect().top),
      lang + " rotation leaves the lens clear of the nearby controls and timeline");
    }
    if (mode === "profile") {
      await p.click("#explore");
      await p.click("#sharing summary");
      assert.ok(await p.isDisabled("#savePng"));
      assert.match(await p.getAttribute("#savePng", "title"), /الأحداث/);
      assert.match(await p.innerText("#sharing"), /الأحداث/);
      await p.keyboard.press("Escape");
    }
    blocked = false;
    await p.focus("#eventFailure");
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => !!livingEvents.get("rome-1") && !frame);
    assert.equal(await p.isVisible("#eventFailure"), false);
    assert.ok(await p.isVisible(mode === "profile" ? "#detail" : "#lensBar"));
    assert.ok(await p.evaluate(() => map.clientHeight === H));
    await p.click("#explore");
    assert.ok(await p.isEnabled("#savePng"));
  });
}

test("the magnifier clears the retry and toolbar after rotation and every arrow key", async (t) => {
  const p = await atlas(t, { width: 568, height: 320, async intercept(url, route) {
    if (url.pathname.endsWith("/event-records.js")) { await route.abort(); return true; }
  } });
  await p.click("#layers");
  await p.check("#eventMarkers");
  await p.waitForSelector("#eventFailure");
  await p.keyboard.press("Escape");
  // Read the actual magnified map coordinate under the rendered crosshair.
  await p.evaluate(() => {
    const original = paint;
    paint = function (c, ...args) {
      if (c.canvas === $("lens")) {
        const center = c.getTransform().inverse().transformPoint({ x: c.canvas.width / 2, y: c.canvas.height / 2 });
        window.lensPoint = project(center.x, center.y);
      }
      return original(c, ...args);
    };
  });
  await p.click("#explore");
  await p.click("#appearance summary");
  await p.click("#inspect");
  const failures = [];
  for (const [width, height, lang] of [[568, 320, "en"], [844, 390, "ar"], [812, 300, "fr"], [320, 225, "en"]]) {
    await p.setViewportSize({ width, height });
    await p.selectOption("#language", lang);
    await p.focus("#map");
    await p.waitForFunction((w) => W === w && !frame, width);
    for (const key of ["open", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) {
      if (key !== "open") await p.keyboard.press(key);
      const result = await p.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const lens = $("lens").getBoundingClientRect(), rect = map.getBoundingClientRect(),
          bar = $("lensBar").getBoundingClientRect();
        return { size: lens.width, gap: Math.min(lens.top - Math.max(rect.top, 0),
          Math.min(bar.top, innerHeight) - lens.bottom),
          error: Math.hypot(lensPoint[0] - lens.left + rect.left - lens.width / 2,
            lensPoint[1] - lens.top + rect.top - lens.height / 2) };
      });
      if (result.size < 80 || result.gap < 8 || result.error > 1) failures.push({ width, key, ...result });
    }
    await shot(p, "lens-retry-" + width);
    if (height === 225) {
      await p.focus("#inspectHere");
      await p.keyboard.press("Tab");
      await p.waitForFunction(() => document.activeElement === $("stopInspect") &&
        $("stopInspect").getBoundingClientRect().bottom <= innerHeight);
      await p.focus("#map");
      await p.keyboard.press("ArrowUp");
    }
    const map = await p.locator("#map").boundingBox(), y = Math.max(18, 24 - map.y);
    await p.mouse.move(map.x + 86, map.y + y);
    await p.waitForFunction((y) => Math.hypot(lensPoint[0] - 86, lensPoint[1] - y) < 1, y);
  }
  await p.click("#stopInspect");
  await p.waitForFunction(() => map.clientHeight === H);
  assert.deepEqual(failures, []);
});

test("event and archive packs load only on demand, report missing content and retry locally", async (t) => {
  let blocked = true;
  const names = [];
  const p = await atlas(t, { async intercept(url, route) {
    if (/\/(event-records|stories|archive|site-notes)\.js$/.test(url.pathname)) {
      names.push(url.pathname);
      if (blocked) { await route.abort(); return true; }
    }
  } });
  assert.deepEqual(names, []);
  for (const key of ["event", "archive"]) {
    blocked = true;
    await browse(p, key);
    await p.waitForSelector("#" + key + "Retry");
    blocked = false;
    await p.click("#" + key + "Retry");
    await p.waitForSelector("#" + key + "Results button");
    await p.keyboard.press("Escape");
  }
  blocked = true;
  await choose(p, "Dilbat", 100);
  await p.waitForSelector("#siteRetry");
  blocked = false;
  await p.click("#siteRetry");
  await p.waitForSelector("#siteText");
});

test("slow gallery data keeps the correct tab and focus, even after a previous dismissal", async (t) => {
  let resume;
  const pending = new Promise((done) => { resume = done; });
  const p = await atlas(t, { async intercept(url) {
    if (url.pathname.endsWith("/archive.js")) await pending;
  } });
  try {
    await choose(p, "Paris", 1914);
    await p.click('.switches [data-kind="map"]');
    await p.waitForSelector('#exhibitBody[aria-busy="true"]');
    await p.keyboard.press("Escape");
    assert.ok(!await p.isVisible("#detail"));
    resume();
    await p.waitForFunction(() => livingData.state("archive") === "ready");
    assert.equal(await p.locator("#exhibitBody img").count(), 0);
    await choose(p, "Paris", 1914);
    await p.click('.switches [data-kind="art"]');
    await p.waitForFunction(() => document.querySelector("#exhibitBody img")?.naturalWidth);
    assert.equal(await p.getAttribute('.switches [data-kind="art"]', "aria-pressed"), "true");
    const thumb = p.locator("#exhibitBody .enlarge").first();
    await thumb.focus();
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => document.querySelector("#large img")?.naturalWidth);
    assert.equal(await p.getAttribute("#large img", "src"), await thumb.locator("img").getAttribute("src"));
    await p.keyboard.press("Escape");
    assert.ok(await thumb.evaluate((el) => el === document.activeElement));
  } finally { resume(); }
});

test("same-location battles have a touch list and export only the current year's event layer", async (t) => {
  const p = await atlas(t, { offline: true });
  assert.ok(await p.locator("#eventMarkers").count());
  await p.evaluate(async () => livingEvents.open("Q162250"));
  await p.waitForFunction(() => shown === 1942 && $("story").dataset.event === "Q162250");
  await p.click("#eventBack");
  await p.selectOption("#eventKind", "battle");
  await p.selectOption("#eventRegion", "africa");
  await p.check("#eventLayer");
  await p.keyboard.press("Escape");
  await p.waitForFunction(() => !frame && exploration.capture().events);
  const pos = await p.evaluate(() => {
    const [u, v] = project(28.943, -30.841);
    return [u, v + map.getBoundingClientRect().top];
  });
  await p.touchscreen.tap(...pos);
  await p.waitForSelector("#eventBrowser[open]");
  const names = await p.innerText("#eventResults");
  assert.match(names, /First Battle of El Alamein/);
  assert.match(names, /Second Battle of El Alamein/);
  assert.equal(await p.inputValue("#eventKind"), "battle");
  assert.equal(await p.inputValue("#eventRegion"), "africa");
  assert.match(await p.innerText("#eventStatus"), /marker/);
  await p.keyboard.press("Escape");
  assert.ok(await p.evaluate(() => livingEvents.credits().join(" ").includes("Every Battle")));
  assert.match(await pngText(p), /Every Battle.+CC BY 4\.0/);
  await p.evaluate(() => setYear(101));
  await p.waitForFunction(() => shown === 100 && !frame);
  assert.equal(await p.evaluate(() => exploration.capture().extra?.event), undefined);
  assert.equal(await p.isVisible("#detail"), false);
  // There is another documented battle at Tapae in 101, outside the
  // previous marker cluster, and no catalog entry at the first map.
  await p.evaluate(() => setYear(-5000));
  await p.waitForFunction(() => shown === -5000 && !frame);
  assert.deepEqual(await p.evaluate(() => livingEvents.credits()), []);
});

for (const key of ["event", "archive"]) {
  test(key + " ranges reject negative years in either era and recover in place", async (t) => {
    const p = await atlas(t, { offline: true }), id = "#" + key;
    await browse(p, key);
    await p.waitForSelector(id + "Results button");
    await p.selectOption(id + "Period", "range");
    const field = async (part, value, era) => {
      await p.fill(id + part, value);
      await p.selectOption(id + part + "Era", era);
    };
    const errors = [];
    async function rejected(label) {
      const ids = await p.locator(id + "Results button").evaluateAll((nodes) => nodes.map((n) => n.dataset.id));
      if (ids.length || !await p.isVisible(id + "Empty") ||
          !/valid dates/.test(await p.innerText(id + "Empty"))) errors.push([label, ids]);
    }
    for (const era of ["CE", "BCE"]) {
      await field("Start", "-400", era);
      await field("End", "-400", era);
      await rejected("both negative " + era);
      await field("End", "2022", "CE");
      await rejected("negative start " + era);
      await p.fill(id + "Start", "400");
      assert.equal(await p.inputValue(id + "StartEra"), era);
      assert.ok(await p.isVisible(id + "Results button"));
      await field("Start", "5000", "BCE");
      await field("End", "-400", era);
      await rejected("negative end " + era);
      await p.fill(id + "End", "400");
      assert.equal(await p.inputValue(id + "EndEra"), era);
      assert.ok(await p.isVisible(id + "Results button"));
    }
    await field("End", "2023", "CE");
    await rejected("after atlas");
    await field("End", "400", "BCE");
    await field("Start", "399", "BCE");
    await rejected("reversed");
    await field("Start", "400", "BCE");
    assert.ok(await p.isVisible(id + "Results button"));
    assert.ok(!await p.isVisible(id + "Empty"));
    if (key === "event") assert.ok(await p.isVisible('#eventResults [data-id="noaa-19"]'));
    assert.deepEqual(errors, []);
  });
}

test("a selected year, BCE range and map fallback stay distinct on an earthquake record", async (t) => {
  const p = await atlas(t, { offline: true });
  await browse(p);
  await p.selectOption("#eventKind", "quake");
  await p.selectOption("#eventPeriod", "range");
  await p.fill("#eventStart", "400");
  await p.selectOption("#eventStartEra", "BCE");
  await p.fill("#eventEnd", "1");
  await p.selectOption("#eventEndEra", "BCE");
  await p.waitForSelector('#eventResults [data-id="noaa-19"]');
  await p.fill("#eventEnd", "0");
  assert.ok(await p.isVisible("#eventEmpty"));
  await p.click("#eventReset");
  await p.fill("#eventSearch", "noaa-64");
  await p.click('#eventResults [data-id="noaa-64"]');
  await p.waitForFunction(() => $("story").dataset.event === "noaa-64");
  const text = await p.innerText("#story");
  assert.match(text, /115 CE/);
  assert.match(text, /100 CE/);
  assert.match(text, /[Tt]sunami/);
  assert.ok(await p.isVisible('#story a[href$="/event-more-info/64"]'));
  assert.ok(await p.isVisible('#story a[href$="/V5TD9V7K"]'));
  await p.selectOption("#language", "ar");
  assert.match(await p.innerText("#story"), /تسونامي/);
  await p.keyboard.press("Escape");
  assert.ok(!await p.isVisible("#detail"));
});

test("a dated archive search offers local pictures, full credits and an enlarged preview", async (t) => {
  const p = await atlas(t, { offline: true });
  await browse(p, "archive");
  await p.selectOption("#archiveKind", "art");
  await p.fill("#archiveSearch", "2016.76");
  await p.click('#archiveResults [data-id="cma290073"]');
  await p.waitForFunction(() => document.querySelector("#large img")?.naturalWidth > 0);
  assert.match(await p.innerText("#large"), /Cleveland Museum of Art/);
  assert.match(await p.innerText("#large"), /1938/);
  assert.match(await p.innerText("#large"), /CC0/);
  assert.doesNotMatch(await p.innerText("#large"), /Wikimedia Commons/);
  await p.keyboard.press("Escape");
  assert.ok(await p.isVisible("#archiveBrowser"));
  await p.click("#archiveReset");
  await p.selectOption("#archiveKind", "map");
  await p.fill("#archiveSearch", "wm14690085");
  await p.click('#archiveResults [data-id="wm14690085"]');
  assert.match(await p.innerText("#large"), /Wikimedia Commons/);
  assert.match(await p.innerText("#large"), /1574/);
});

for (const [width, height, lang] of [[1440, 900, "en"], [390, 844, "fr"], [320, 844, "ar"], [844, 390, "ar"]]) {
  test("dated catalogs fit, preserve focus and pass accessibility checks at " + width + " " + lang, async (t) => {
    const p = await atlas(t, { width, height, offline: true });
    await p.selectOption("#language", lang);
    for (const key of ["event", "archive"]) {
      await browse(p, key);
      await p.waitForSelector("#" + key + "Results button");
      if (key === "archive") await p.waitForFunction(() => {
        const images = [...document.querySelectorAll("#archiveResults img")];
        return images.length && images.every((img) =>
          img.getBoundingClientRect().top >= innerHeight || img.complete && img.naturalWidth > 0);
      });
      if (key === "archive") await p.evaluate(async () => {
        const images = [...document.querySelectorAll("#archiveResults img")];
        await Promise.all(images.filter((img) => img.getBoundingClientRect().top < innerHeight).map((img) => img.decode()));
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      });
      const selector = "#" + key + "Browser";
      assert.ok(await p.locator(selector).evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
      await shot(p, "living-" + key + "-" + width);
      await access(p);
      await p.keyboard.press("Escape");
      assert.ok(!await p.isVisible(selector));
    }
  });
}
