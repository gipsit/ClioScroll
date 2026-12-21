const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  { atlas, shot, access, file } = require("./atlas-page.cjs");

test("the dated search keeps both Sousse and Trebizond identities through language changes", async (t) => {
  const p = await atlas(t, { offline: true, width: 390, height: 844 });
  for (const [y, lang, query, title] of [
    [117, "ar", "سوسة", "Hadrumetum/Iustinianopolis"], [2022, "fr", "Sousse", "Sousse"],
    [117, "fr", "Trebizonde", "Trapezus"], [1300, "en", "Trébizonde", "Trebizond"],
  ]) {
    await p.selectOption("#language", lang);
    await p.evaluate((y) => { dismissPlace(); setYear(y); }, y);
    await p.waitForFunction((y) => year === y && exploration.ready(), y);
    await p.fill("#search", query);
    const results = await p.locator("#results button").allTextContents();
    assert.ok(results.length >= 2, results);
    await p.press("#search", "Enter");
    await p.waitForFunction(() => selected && exploration.ready());
    const id = await p.evaluate(() => selected.id);
    await p.selectOption("#language", lang === "ar" ? "fr" : "ar");
    assert.deepEqual(await p.evaluate(() => [year, selected.id, selected.name]), [y, id, title]);
  }
  await p.fill("#search", "كالح");
  assert.match((await p.locator("#results button").first().textContent()), /Nimrud.*كالح/);
  await p.press("#search", "Enter");
  await p.waitForSelector("#siteText");
  const hash = await p.evaluate(() => encodeView(exploration.capture()));
  await p.goto("about:blank");
  await p.goto(file + hash);
  await p.waitForSelector("#siteText");
  assert.deepEqual(await p.evaluate(() => [year, selected.name, selected.pleiades]), [-30, "Nimrud", "894019"]);
  for (const url of ["https://pleiades.stoa.org/places/894019", "https://www.wikidata.org/wiki/Q237614"])
    assert.equal(await p.locator('#story a[href="' + url + '"]').count(), 1);
  await p.click("#expandSheet");
  await p.click("#expandSheet");
  await shot(p, "site-alias-ar");
});

test("a city label cannot drift into the map from an offscreen marker", async (t) => {
  const p = await atlas(t, { offline: true, width: 390, height: 844 });
  await p.evaluate(() => setYear(117));
  await p.waitForFunction(() => shown === 117 && !frame);
  const result = await p.evaluate(() => {
    cx = 15; cz = -40; scale = 10;
    $("towns").checked = $("names").checked = true;
    const cropped = [], fill = ctx.fillText;
    ctx.fillText = function (text, x, y) {
      const m = this.measureText(text);
      if (x - Math.max(m.actualBoundingBoxLeft, m.width / 2) < 0 ||
          x + Math.max(m.actualBoundingBoxRight, m.width / 2) > W ||
          y - m.actualBoundingBoxAscent < 0 || y + m.actualBoundingBoxDescent > H) cropped.push(text);
      fill.apply(this, arguments);
    };
    draw();
    ctx.fillText = fill;
    const detached = hits.filter(([p]) => {
      const [x, y] = project(p.x, p.z);
      return p.city && (x < 0 || x > W || y < 0 || y > H);
    }).map(([p]) => p.name);
    const count = hits.length, city = cities.find((p) => p.name === "Rome");
    cx = city.x - (W / 2 - 12) / scale;
    cz = city.z;
    hits = [];
    drawLabels(ctx, [], [city]);
    return { cropped, detached, count, left: hit(W - 30, mid)?.name, marker: hit(W - 12, mid)?.name };
  });
  assert.deepEqual(result.detached, []);
  assert.deepEqual(result.cropped, []);
  assert.ok(result.count > 5);
  assert.equal(result.left, "Rome");
  assert.equal(result.marker, "Rome");
});

test("the Carthage name stays clear of the selected journey marker", async (t) => {
  const p = await atlas(t, { offline: true, width: 390, height: 844 });
  await p.selectOption("#language", "fr");
  await p.evaluate(() => journeys.open("rome-2"));
  await p.waitForFunction(() => year === -146 && exploration.ready() && !frame);
  const gap = await p.evaluate(() => {
    const pin = livingEvents.get("rome-2"), [u, v] = project(pin.x, pin.z);
    let distance;
    const fill = ctx.fillText;
    ctx.fillText = function (text, x, y) {
      if (text === "Carthage" && Math.abs(y - v) < 15) distance = Math.abs(x - u) - this.measureText(text).width / 2;
      fill.apply(this, arguments);
    };
    draw();
    ctx.fillText = fill;
    return distance;
  });
  assert.ok(gap >= 17, "Carthage text starts " + gap + " px from the pin");
  await shot(p, "carthage-fr");
});

test("selecting Nimrud gives its own label priority over neighboring Nineveh", async (t) => {
  const p = await atlas(t, { offline: true, width: 320, height: 680 });
  await p.selectOption("#language", "fr");
  await p.evaluate(() => setYear(-750));
  await p.waitForFunction(() => year === -750 && exploration.ready());
  await p.fill("#search", "Nimroud");
  await p.press("#search", "Enter");
  await p.waitForFunction(() => selected?.name === "Nimrud" && !frame);
  assert.equal(await p.evaluate(() => {
    const [x, y] = project(selected.x, selected.z);
    return hit(x + 24, y)?.name;
  }), "Nimrud");
  await shot(p, "nimrud-fr");
});

const compact = (t) => atlas(t, { offline: true, width: 320, height: 225, deviceScaleFactor: 4 });
test("a focused place and the map controls stay clear of sheets, scans and paired dates", async (t) => {
  const p = await atlas(t, { offline: true, width: 320, height: 568 });
  await p.fill("#search", "Paris");
  await p.press("#search", "Enter");
  await p.waitForFunction(() => selected?.name === "Paris");
  const city = await p.evaluate(() => exploration.capture());
  await p.evaluate(() => journeys.open("napoleon-2"));
  await p.waitForFunction(() => $("story").dataset.event === "napoleon-2" && exploration.ready());
  const journey = await p.evaluate(() => exploration.capture());
  const failures = [];
  for (const [view, lang, mode, width, height, size] of [
    [city, "fr", "scan", 320, 568, 0], [journey, "ar", "scan", 390, 844, 1],
    [city, "en", "scan", 568, 320, 0], [city, "en", "plain", 540, 720, 2],
    [city, "ar", "split", 350, 600, 2], [city, "en", "difference", 568, 320, 0],
    [city, "fr", "overlay", 320, 568, 0],
  ]) {
    await p.setViewportSize({ width, height });
    const layer = mode === "scan" ? { overlay: { id: "wm14692606", opacity: 60 } } :
      mode === "plain" ? {} : { compare: { year: 1812, mode, amount: 50 } };
    await p.evaluate((v) => exploration.restore(v), { ...view, lang, ...layer });
    await p.waitForFunction((mode) => (selected || $("story").dataset.event) && exploration.ready() &&
      (mode === "plain" || (mode === "scan" ? historicMaps.ready() : comparison.ready())), mode);
    for (let i = 0; i < size; i++) await p.click("#expandSheet");
    const covered = await p.evaluate(async () => {
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      const place = selected || livingEvents.visiblePin(), [x, y] = project(place.x, place.z);
      const hidden = ["home", "full"].filter((id) => {
        const el = $(id), r = el.getBoundingClientRect();
        return r.width && !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      for (const offset of [-10, 0, 10]) {
        const hit = document.elementFromPoint(x, y + map.getBoundingClientRect().top + offset);
        if (hit !== map) hidden.push("place under " + hit?.closest("[id]")?.id);
      }
      return hidden;
    });
    if (covered.length) failures.push({ mode, width, lang, size, covered });
    if (mode === "scan") await shot(p, "pin-" + width + "-" + lang);
  }
  assert.deepEqual(failures, []);
});

async function reachable(p, selectors) {
  for (const selector of selectors) {
    const el = p.locator(selector);
    if (selector === "#full" && !await el.isVisible()) continue;
    await el.focus();
    await el.scrollIntoViewIfNeeded();
    assert.ok(await el.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.left >= -1 && r.right <= innerWidth + 1 && el === document.activeElement &&
        el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), selector + " needs an unobstructed focus target");
  }
}

test("at 400% zoom the comparison handle leaves the ruler, year and map available", async (t) => {
  const p = await compact(t);
  await p.selectOption("#language", "fr");
  await p.click("#compare");
  await p.click("#applyCompare");
  await p.waitForFunction(() => comparison.ready() && !frame);
  await shot(p, "zoom-comparison-fr");
  const mapRoom = await p.evaluate(() => document.querySelector(".timeline").getBoundingClientRect().top -
    $("compareBar").getBoundingClientRect().bottom);
  assert.ok(mapRoom >= 115, mapRoom + " px for the map");
  const handle = await p.locator("#compareDivider").boundingBox();
  assert.ok(handle.y > 0 && handle.y + handle.height < 225, "Show the map divider when comparison starts");
  await reachable(p, ["#compareDivider", "#when", "#time", "#endCompare"]);
  await p.press("#endCompare", "Enter");
  await p.keyboard.press("/");
  await p.keyboard.press("Escape");
  await reachable(p, ["#plus", "#minus", "#home", "#full"]);
});

test("at 400% zoom the search, answers and profile tabs reflow in both directions", async (t) => {
  const p = await compact(t);
  for (const lang of ["en", "ar"]) {
    await p.selectOption("#language", lang);
    await p.keyboard.press("/");
    await p.fill("#search", "Paris");
    await shot(p, "zoom-search-" + lang);
    assert.ok((await p.locator("#search").boundingBox()).width >= 180);
    assert.ok((await p.locator("#results").boundingBox()).width >= 250);
    await p.press("#search", "Enter");
    await p.waitForFunction(() => selected?.name === "Paris" && !frame);
    await reachable(p, ["[data-kind=border]", "[data-kind=map]", "[data-kind=art]"]);
    await p.press("[data-kind=art]", "Enter");
    await p.waitForSelector("#exhibitBody img");
    assert.equal(await p.evaluate(() => $("detail").scrollWidth > $("detail").clientWidth), false);
    const strip = await p.locator(".switches").boundingBox();
    assert.ok(strip.y + strip.height < 170, "Leave room for gallery content under the focused tab");
    await shot(p, "zoom-profile-" + lang);
    await p.keyboard.press("Escape");
  }
});

test("keyboard focus follows a stacked profile and returns to the map when closed", async (t) => {
  const p = await compact(t);
  await p.keyboard.press("/");
  await p.fill("#search", "Paris");
  await p.keyboard.press("ArrowDown");
  await p.keyboard.press("Enter");
  await p.waitForFunction(() => selected?.name === "Paris" && !frame);
  assert.ok(await p.evaluate(() => $("detail").contains(document.activeElement)));
  await p.keyboard.press("PageDown");
  await p.waitForFunction(() => $("story").scrollTop > 0);
  await p.press("#sheetBar .close", "Enter");
  assert.ok(await p.evaluate(() => document.activeElement === map &&
    map.getBoundingClientRect().bottom > innerHeight / 2));
});

test("a compact journey leaves room to read French comparison notes in every mode", async (t) => {
  const p = await atlas(t, { offline: true, width: 320, height: 568 });
  assert.equal(await p.locator('link[rel="manifest"]').count(), 0, "Direct files do not need an install manifest");
  await p.selectOption("#language", "fr");
  await p.evaluate(() => journeys.open("napoleon-2"));
  await p.waitForFunction(() => year === 1804 && !frame);
  for (const mode of ["overlay", "difference", "split"]) {
    await p.evaluate((mode) => exploration.restore({ ...exploration.capture(),
      compare: { mode, year: 1812, amount: 50 } }), mode);
    await p.waitForFunction(() => comparison.ready() && !frame && $("journeyRead"));
    await shot(p, "compact-fr-" + mode);
    assert.ok((await p.locator("#journeyRead").boundingBox()).height >= 48, mode);
    await reachable(p, ["#journeyRoute", "#endCompare", "#search"]);
  }
});

test("a compact Arabic journey stays readable above the timeline while comparing", async (t) => {
  const p = await atlas(t, { offline: true, width: 320, height: 568 });
  await p.selectOption("#language", "ar");
  await p.evaluate(() => journeys.open("normans-2"));
  await p.waitForFunction(() => year === 1066 && !frame);
  await p.click("#compare");
  await p.click("#applyCompare");
  await p.waitForFunction(() => comparison.ready() && !frame);
  assert.ok((await p.locator("#journeyRead").boundingBox()).height >= 48);
  await reachable(p, ["#journeyScroll", "#journeyNext", "#compareDivider", "#endCompare"]);
  await shot(p, "journey-compare-ar");
});

test("each aligned sheet follows the map projection and opacity after a pan and zoom", async (t) => {
  const p = await atlas(t, { offline: true, width: 750, height: 660 });
  for (const spec of require("./archive/calibration.json")) {
    const dst = await p.evaluate(async ({ id, bounds: [w, s, e, n] }) => {
      const rendered = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const view = exploration.capture();
      view.layers = "00000";
      view.x = (w + e) / 2;
      view.z = -(s + n) / 2;
      view.zoom = Math.min(40, (W - 20) / (e - w) / base, (H - 150) / (n - s) / base);
      view.overlay = { id, opacity: 100 };
      exploration.restore(view);
      await rendered();
      return view.overlay;
    }, spec);
    await p.waitForFunction((id) => historicMaps.ready() && !frame && exploration.capture().overlay.id === id, spec.id);
    const results = await p.evaluate(async ({ id, bounds: [w, s, e, n] }) => {
      const scan = new Image(), source = await new Promise((resolve, reject) => {
        const receiver = historicMaps.receive;
        const load = document.createElement("script");
        historicMaps.receive = (key, data) => { if (key === id) resolve(data); };
        load.src = "overlays/" + id + ".js";
        load.onload = () => { historicMaps.receive = receiver; load.remove(); };
        load.onerror = reject;
        document.head.append(load);
      });
      scan.src = source;
      await scan.decode();
      // Use one stable readback surface for the two independent projections.
      // Keep the opacity and endpoint checks on the real hardware canvas.
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const reference = canvas.getContext("2d", { willReadFrequently: true });
      const data = (context) => context.getImageData(0, 0, W, H).data;
      const paintAt = (value) => {
        $("overlayOpacity").value = value;
        $("overlayOpacity").dispatchEvent(new Event("input"));
        draw();
        return data(ctx);
      };
      const readings = [];
      for (const factor of [1, 2.1]) {
        magnify(factor, W / 2 - 12, mid + 24);
        const clean = paintAt(0);
        const [x, y] = project(w, -n), [east, south] = project(e, -s);
        const opaque = paintAt(100);
        reference.clearRect(0, 0, W, H);
        reference.drawImage(scan, x, y, east - x, south - y);
        const expected = data(reference);
        reference.clearRect(0, 0, W, H);
        historicMaps.draw(reference, project, scale);
        const projected = data(reference), half = paintAt(50);
        let changed = 0, different = 0, midpoint = 0;
        for (let k = 0; k < expected.length; k += 32) {
          if (Math.abs(opaque[k] - clean[k]) > 20) changed++;
          if (Math.abs(projected[k] - expected[k]) > 6) different++;
          if (Math.abs(half[k] - (clean[k] + opaque[k]) / 2) > 3) midpoint++;
        }
        readings.push({ changed, different, midpoint });
      }
      return readings;
    }, spec);
    for (const m of results) {
      assert.ok(m.changed > 500, dst.id);
      assert.ok(m.different < 60, [dst.id, m.different]);
      assert.ok(m.midpoint < 60, [dst.id, m.midpoint]);
    }
  }
});

test("the historical map bar, source and exit remain usable at each supported size", async (t) => {
  const p = await atlas(t, { offline: true });
  for (const [width, height, lang] of [[1440, 900, "en"], [390, 844, "fr"], [320, 844, "ar"],
    [844, 390, "fr"], [320, 225, "ar"]]) {
    await p.setViewportSize({ width, height });
    await p.selectOption("#language", lang);
    await p.evaluate(() => exploration.open("overlaySection"));
    await p.selectOption("#overlaySelect", "wm14680332");
    await p.waitForSelector("#overlayInfo a");
    await shot(p, "scan-menu-" + width + "-" + height);
    await access(p);
    await p.tap("#overlayShow");
    await p.waitForFunction(() => historicMaps.ready() && !frame);
    await shot(p, "scan-view-" + width + "-" + height);
    await reachable(p, ["#overlayEdit", "#overlayToggle", "#overlayFit", "#overlayOpacity", "#overlayClose", "#when"]);
    await access(p);
    await p.press("#overlayClose", "Enter");
  }
});

test("the focused Explore summary remains visible when the preceding section collapses", async (t) => {
  const p = await atlas(t, { offline: true, width: 320, height: 568 });
  for (const [width, height] of [[320, 568], [320, 225], [844, 390]]) {
    await p.setViewportSize({ width, height });
    await p.click("#compare");
    await p.focus("#applyCompare");
    await p.keyboard.press("Tab");
    const summary = p.locator("#timelineSettings summary");
    assert.ok(await summary.evaluate((el) => el === document.activeElement));
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => $("timelineSettings").open && !$("comparison").open);
    assert.ok(await summary.evaluate(async (el) => {
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
      const r = el.getBoundingClientRect(), box = $("exploreSections").getBoundingClientRect();
      return el === document.activeElement && r.top >= box.top - 1 && r.bottom <= box.bottom + 1 &&
        el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), width + " × " + height);
    await shot(p, "focus-summary-" + height);
    await p.keyboard.press("Escape");
  }
});

test("at high zoom Tab reveals the full palette and PNG controls inside Explore", async (t) => {
  const p = await compact(t);
  const clipped = [];
  for (const [lang, id, source, dest] of [
    ["en", "appearance", "theme", "accessiblePalette"], ["fr", "sharing", "copyView", "savePng"],
  ]) {
    await p.selectOption("#language", lang);
    await p.evaluate((id) => exploration.open(id), id);
    await p.waitForSelector("#" + source);
    await p.keyboard.press("Tab");
    if (id === "sharing") await p.keyboard.press("Tab");
    assert.equal(await p.evaluate(() => document.activeElement.id), source);
    await p.keyboard.press("Tab");
    await p.waitForFunction((id) => document.activeElement === $(id), dest);
    const visible = await p.evaluate(async (id) => {
      for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
      const el = $(id), r = el.getBoundingClientRect(), box = $("exploreSections").getBoundingClientRect();
      return r.top - 2 >= box.top && r.bottom + 2 <= box.bottom &&
        el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }, dest);
    if (!visible) clipped.push(dest);
    await shot(p, "focus-control-" + id);
    await p.keyboard.press("Escape");
  }
  assert.deepEqual(clipped, []);
});
