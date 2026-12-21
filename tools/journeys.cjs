const { test } = require("node:test");
const assert = require("node:assert/strict");
const { file, host, atlas, access, shot } = require("./atlas-page.cjs");

async function launch(p, action = "journeyOpen") {
  await p.click("#explore");
  const section = p.locator("#journeySection");
  assert.ok(await section.count(), "missing Journeys in Explore");
  if (!await section.evaluate((node) => node.open)) await section.locator("summary").click();
  await p.tap("#" + action);
}
async function arrived(p, id) {
  await p.waitForFunction((id) => $("story").dataset.event === id &&
    $("story").dataset.journey && exploration.ready() && !frame, id);
  const state = await p.evaluate(() => {
    const e = livingEvents.get($("story").dataset.event), [x, y] = project(e.x, e.z);
    const point = document.elementFromPoint(x, y + map.getBoundingClientRect().top);
    const data = boundaryInfo(year, shown, 0);
    return { y: year, expected: e.y, title: $("story").querySelector("h2").textContent,
      correct: localText(e.scene.title), body: $("story").querySelector(".scene").textContent,
      sentence: localText(e.scene.body), date: $("eventDate").textContent, actual: data.when,
      source: data.source, target: point?.id, marker: livingEvents.preview(x, y), playing: !!timer };
  });
  assert.equal(state.y, state.expected, id);
  assert.equal(state.title, state.correct, id);
  assert.equal(state.body, state.sentence, id);
  assert.ok(state.date.includes(state.actual) && state.date.includes(state.source), state.date);
  assert.equal(state.target, "map", id);
  assert.ok(state.marker && !state.playing, id);
}
async function begin(p, id) {
  await launch(p);
  await p.click('#journeyResults [data-journey="' + id + '"]');
  await arrived(p, id + "-1");
}

test("a slow shared journey and passive recentering preserve resume until the reader changes the view", async (t) => {
  const source = await atlas(t);
  await begin(source, "rome");
  const link = await source.evaluate(() => exploration.shareURL());
  assert.match(link, /x_eventfocus=1/);
  let release;
  const gate = new Promise((done) => { release = done; });
  const p = await atlas(t, { width: 390, height: 844, async intercept(url) {
    if (url.pathname.endsWith("/event-records.js")) await gate;
  } });
  await p.click("#explore");
  await p.click("#bookmarks summary");
  await p.check("#resumeView");
  const saved = await p.evaluate(() => localStorage.clioscroll_resume);
  assert.match(saved, /y=1914/);
  const flush = () => p.evaluate(() => {
    dispatchEvent(new Event("pagehide"));
    return localStorage.clioscroll_resume;
  });
  try {
    await p.goto("about:blank");
    await p.goto(link, { waitUntil: "domcontentloaded" });
    await p.waitForFunction(() => exploration.ready() && year === -753 && !frame);
    assert.equal(await flush(), saved);
  } finally { release(); }
  await arrived(p, "rome-1");
  assert.equal(await flush(), saved);
  await p.click("#expandSheet");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForFunction(() => W === 844 && !frame);
  assert.equal(await flush(), saved);
  await p.click("#plus");
  const updated = await flush();
  assert.match(updated, /y=-753/);
  assert.match(updated, /x_journey=rome/);
  await p.goto("about:blank");
  await p.goto(host);
  await arrived(p, "rome-1");
});

for (const path of ["catalog", "retry", "journey"]) {
  test("event marker recovery through " + path + " clears the error and honors shared selections", async (t) => {
    let blocked = true;
    const p = await atlas(t, { async intercept(url, route) {
      if (blocked && url.pathname.endsWith("/event-records.js")) { await route.abort(); return true; }
    } });
    if (path === "catalog") {
      await p.click("#layers");
      await p.check("#eventMarkers");
    } else {
      await p.evaluate(() => exploration.restore({ ...exploration.capture(), year: 1066, events: true,
        extra: { event: "normans-4", eventfocus: "1", journey: "normans" } }));
    }
    await p.waitForSelector("#eventFailure");
    blocked = false;
    if (path === "retry") await p.click("#eventFailure");
    else if (path === "catalog") {
      await p.click("#eventAtYear");
      await p.waitForSelector("#eventResults button");
      assert.equal(await p.locator("#eventResults button").count(), 12);
      await p.click("#eventClose");
    } else {
      await launch(p);
      await p.waitForSelector("#journeyResults button");
      await p.click("#journeyClose");
    }
    await p.waitForFunction(() => !!livingEvents.get("normans-4") && !frame);
    assert.ok(!await p.isVisible("#eventFailure"), "stale retry message");
    if (path !== "catalog") await arrived(p, "normans-4");
    await begin(p, "rome");
    await p.click("#journeyEvent");
    await p.waitForSelector("#eventBack");
    assert.equal(await p.getAttribute("#story", "data-event"), "rome-1");
    await p.click("#eventJourney");
    await arrived(p, "rome-1");
  });
}

test("a complete journey follows its real map dates and supports nonconsecutive and same-year stops", async (t) => {
  const p = await atlas(t, { offline: true });
  await launch(p);
  await p.waitForSelector("#journeyResults [data-journey]");
  assert.equal(await p.locator("#journeyResults [data-journey]").count(), 22);
  await p.fill("#journeySearch", "بغداد");
  assert.ok(await p.isVisible('#journeyResults [data-journey="caliphs"]'));
  await p.fill("#journeySearch", "___no_chapter___");
  assert.ok(await p.isVisible("#journeyEmpty"));
  await p.click("#journeyReset");
  await p.click('#journeyResults [data-journey="rome"]');
  await arrived(p, "rome-1");
  assert.ok(await p.isDisabled("#journeyPrev"));
  assert.match(await p.innerText("#eventDate"), /Earlier map/);
  const credits = await p.evaluate(() => livingEvents.credits());
  assert.ok(credits.includes(await p.innerText("#journeyRead h2")));
  assert.ok(credits.includes("ClioScroll · Featured accounts"));
  for (let i = 2; i <= 7; i++) {
    await p.focus("#journeyNext");
    await p.keyboard.press("Enter");
    await arrived(p, "rome-" + i);
  }
  assert.ok(await p.isVisible("#journeyRelated"));
  await p.click("#journeyPrev");
  await arrived(p, "rome-6");
  await p.click("#journeyRoute");
  assert.equal(await p.locator('#journeyResults [aria-current="step"]').getAttribute("data-step"), "rome-6");
  await p.click('#journeyResults [data-step="rome-3"]');
  await arrived(p, "rome-3");
  await p.keyboard.press("Escape");
  assert.ok(!await p.isVisible("#detail"));
  await launch(p, "journeyResume");
  await arrived(p, "rome-3");
  await begin(p, "normans");
  for (let i = 2; i <= 5; i++) {
    await p.tap("#journeyNext");
    await arrived(p, "normans-" + i);
    assert.equal(await p.evaluate(() => year), 1066);
  }
  await p.click("#journeyRoute");
  await p.keyboard.press("Escape");
  assert.ok(await p.isVisible("#journeyNext"));
  await p.keyboard.press("Escape");
  assert.equal(await p.evaluate(() => exploration.capture().extra?.journey), undefined);
});

test("quizzes give one score per question, preserve translated feedback and revisit the supporting stop", async (t) => {
  const p = await atlas(t, { offline: true });
  await begin(p, "rome");
  const before = await p.evaluate(() => encodeView(exploration.capture()));
  await p.click("#journeyQuiz");
  for (let i = 0; i < 3; i++) {
    await p.waitForSelector("#quizOptions [data-option]");
    const q = await p.evaluate((i) => questions[i], i);
    assert.equal(await p.locator("#quizOptions button").count(), 4);
    assert.equal(await p.innerText("#quizPrompt"), q.prompt[0]);
    const chosen = i ? q.answer : (q.answer + 1) % 4;
    await p.click('[data-option="' + chosen + '"]');
    const feedback = await p.innerText("#quizFeedback");
    assert.ok(feedback.includes(q.explanation[0]) && feedback.includes(q.options[q.answer][0]));
    assert.match(feedback, i ? /^Correct/ : /^Incorrect\. The correct answer is/);
    await p.evaluate((k) => document.querySelector('[data-option="' + k + '"]').click(), q.answer);
    assert.equal(await p.innerText("#quizFeedback"), feedback);
    if (i === 0) {
      assert.equal(await p.evaluate(() => encodeView(exploration.capture())), before);
      for (const lang of ["ar", "fr", "en"]) {
        await p.selectOption("#quizLanguage", lang);
        assert.ok((await p.innerText("#quizFeedback")).includes(q.explanation[["en", "fr", "ar"].indexOf(lang)]));
      }
    }
    if (i === 1) {
      await p.click("#quizSource");
      await arrived(p, q.step);
      await p.click("#journeyQuiz");
      assert.equal(await p.innerText("#quizFeedback"), feedback);
    }
    await p.click("#quizNext");
  }
  assert.match(await p.innerText("#quizScore"), /2 of 3/);
  await p.click("#quizRetry");
  assert.equal(await p.locator("#quizOptions button").count(), 4);
  assert.ok(!await p.isVisible("#quizFeedback"));
  await p.keyboard.press("Escape");
  await arrived(p, "rome-3");
});

test("a short landscape reader offers an explicit way to read, return and refocus the pin", async (t) => {
  const p = await atlas(t, { offline: true, width: 844, height: 390 });
  await p.selectOption("#language", "fr");
  assert.equal(await p.evaluate(() => journeys.open("venus-4")), true);
  await arrived(p, "venus-4");
  assert.ok(await p.isVisible("#journeyScroll"));
  assert.match(await p.getAttribute("#journeyScroll", "aria-label"), /suite/);
  await p.focus("#journeyScroll");
  await p.keyboard.press("Enter");
  assert.ok(await p.evaluate(() => $("journeyRead").scrollTop > 0));
  await shot(p, "journey-scrolled-fr");
  await p.evaluate(() => { $("journeyRead").scrollTop = $("journeyRead").scrollHeight; });
  await p.waitForFunction(() => $("journeyScroll").dataset.direction === "up");
  await p.click("#journeyScroll");
  assert.equal(await p.evaluate(() => $("journeyRead").scrollTop), 0);
  await p.focus("#map");
  await p.keyboard.press("ArrowLeft");
  assert.equal(await p.evaluate(() => exploration.capture().extra.eventfocus), undefined);
  const overlap = await p.evaluate(() => {
    const close = $("detail").querySelector(".close").getBoundingClientRect();
    const read = $("journeyRead"), prose = read.querySelector(".scene");
    const range = document.createRange();
    range.selectNodeContents(prose);
    read.scrollTop = prose.getBoundingClientRect().top - close.top;
    return [...range.getClientRects()].some((r) =>
      r.x < close.right && r.right > close.x && r.y < close.bottom && r.bottom > close.y);
  });
  assert.ok(!overlap, "the close button overlaps the text");
  await p.click("#journeyLocate");
  assert.equal(await p.evaluate(() => exploration.capture().extra.eventfocus), "1");
  await arrived(p, "venus-4");
});

test("year controls omit zero and the profile link restores a fixed geographic frame", async (t) => {
  const p = await atlas(t, { offline: true });
  await begin(p, "rome");
  await p.evaluate(() => empireViewer.open(1, -1));
  await p.waitForSelector("#empireYear");
  await p.focus("#empireYear");
  await p.keyboard.press("ArrowRight");
  assert.equal(await p.innerText("#empireSelected"), "1 CE");
  await p.keyboard.press("ArrowLeft");
  assert.equal(await p.innerText("#empireSelected"), "1 BCE");
  await p.uncheck("#empireFit");
  await p.click("#empireShare");
  const link = new URL(await p.inputValue("#empireURL"));
  assert.equal(link.protocol, "https:");
  assert.match(link.hash, /x_empire=1,-1,0/);
  await p.goto(file + link.hash);
  await p.reload();
  await p.waitForSelector("#empireInterval");
  assert.ok(!await p.isChecked("#empireFit"));
  assert.equal(await p.innerText("#empireSelected"), "1 BCE");
  await p.click("#empireReturn");
  await arrived(p, "rome-1");
});

test("a failed shared stop cannot reappear after the reader dismisses it", async (t) => {
  let blocked = true;
  const p = await atlas(t, { async intercept(url, route) {
    if (blocked && url.pathname.endsWith("/event-records.js")) { await route.abort(); return true; }
  } });
  await p.evaluate(() => exploration.restore({ ...exploration.capture(), year: 1066,
    extra: { event: "normans-4", eventfocus: "1", journey: "normans" } }));
  await p.waitForSelector("#eventFailure");
  await p.keyboard.press("Escape");
  blocked = false;
  await p.evaluate(() => livingEvents.load().then(() => true));
  assert.ok(!await p.isVisible("#detail"));
  assert.equal(await p.evaluate(() => exploration.capture().extra?.journey), undefined);
});

test("a profile link updates when its underlying journey finishes restoring late", async (t) => {
  let resume;
  const waiting = new Promise((done) => { resume = done; });
  const p = await atlas(t, { async intercept(url) {
    if (url.pathname.endsWith("/event-records.js")) await waiting;
  } });
  try {
    await p.evaluate(() => exploration.restore({ ...exploration.capture(), year: -753,
      extra: { event: "rome-1", journey: "rome", eventfocus: "1", empire: "1,-1" } }));
    await p.waitForSelector("#empireInterval");
    await p.waitForFunction(() => exploration.ready() && !frame);
    await p.click("#empireShare");
    resume();
    await p.waitForSelector("#journeyRoute");
    await p.waitForFunction(() => !frame);
    assert.equal(await p.innerText("#empireReturn"), "Back to journey");
    assert.equal(await p.inputValue("#empireURL"), await p.evaluate(() => exploration.shareURL()));
    await p.click("#empireReturn");
    await arrived(p, "rome-1");
  } finally { resume(); }
});

test("locating a stop exits the comparison that suppresses its map pin", async (t) => {
  const p = await atlas(t, { offline: true, width: 390, height: 844 });
  await p.evaluate(() => journeys.open("normans-4"));
  await arrived(p, "normans-4");
  await p.tap("#compare");
  await p.fill("#compareYear", "1453");
  await p.selectOption("#compareYearEra", "CE");
  await p.selectOption("#compareMode", "difference");
  await p.tap("#applyCompare");
  await p.waitForFunction(() => comparison.ready() && !frame);
  await p.tap("#journeyLocate");
  await p.waitForFunction(() => exploration.ready() && !frame);
  assert.equal(await p.evaluate(() => exploration.capture().compare?.mode), undefined);
  await arrived(p, "normans-4");
  await shot(p, "journey-locate-390");
});

test("each displayed profile title finds its own card in English, French and Arabic", async (t) => {
  const p = await atlas(t, { offline: true });
  await launch(p, "empireOpen");
  await p.waitForSelector("#journeyResults [data-empire]");
  const missing = [];
  for (const language of ["en", "fr", "ar"]) {
    await p.selectOption("#journeyLanguage", language);
    await p.fill("#journeySearch", "");
    const cards = await p.locator("#journeyResults [data-empire]").evaluateAll((items) =>
      items.map((card) => [card.dataset.empire, card.querySelector("bdi").textContent]));
    assert.equal(cards.length, 32);
    for (const [id, title] of cards) {
      await p.fill("#journeySearch", title);
      if (!await p.isVisible('#journeyResults [data-empire="' + id + '"]')) missing.push([language, id, title]);
    }
  }
  assert.deepEqual(missing, []);
});

test("Arabic profile controls move right for later dates and left for earlier dates", async (t) => {
  const p = await atlas(t, { offline: true, width: 320, height: 844 });
  await p.selectOption("#language", "ar");
  await p.evaluate(() => empireViewer.open(29, 1706));
  await p.waitForSelector("#empireInterval");
  for (const [width, height] of [[320, 844], [844, 390]]) {
    await p.setViewportSize({ width, height });
    const positions = await p.evaluate(() => ["empirePrev", "empireInterval", "empireNext"]
      .map((id) => $(id).getBoundingClientRect().x));
    assert.ok(positions[0] < positions[1] && positions[1] < positions[2], positions);
    assert.equal(await p.locator("#empireInterval").evaluate((el) => getComputedStyle(el).direction), "rtl");
    assert.equal(await p.getAttribute("#empireNext", "aria-label"), "الفترة التالية");
    assert.equal(await p.getAttribute("#empirePrev", "aria-label"), "الفترة السابقة");
    assert.equal(await p.innerText("#empireSelected"), "1706 م");
    await p.tap("#empireNext");
    assert.equal(await p.innerText("#empireSelected"), "1709 م");
    await p.tap("#empirePrev");
    assert.equal(await p.innerText("#empireSelected"), "1706 م");
    await shot(p, "journey-interval-ar-" + width);
  }
});

test("empire profiles show mapped components, qualified seats, gaps and jumps to the selected year", async (t) => {
  const p = await atlas(t, { offline: true });
  await launch(p, "empireOpen");
  await p.waitForSelector("#journeyResults [data-empire]");
  assert.equal(await p.locator("#journeyResults [data-empire]").count(), 32);
  await p.click('[data-empire="29"]');
  await p.waitForSelector("#empireInterval");
  await p.selectOption("#empireInterval", "0");
  assert.match(await p.innerText("#empireArea"), /249 km²/);
  assert.match(await p.innerText("#empireComponents"), /British Colonial Empire/);
  assert.match(await p.innerText("#empireProfile"), /selected dependencies/);
  assert.match(await p.innerText("#empireProfile"), /CC BY 4\.0/);
  assert.ok(await p.isVisible('#empireProfile a[href="credits/sources.txt"]'));
  await p.click("#empireNext");
  assert.equal(await p.inputValue("#empireInterval"), "1");
  await p.click("#empirePrev");
  await p.click("#empireBack");
  await p.click('[data-empire="13"]');
  await p.waitForSelector("#empireInterval");
  for (const [lang, text] of [["en", "Niani (proposed site)"], ["fr", "Niani (site proposé)"], ["ar", "نياني (موقع مقترح)"]]) {
    await p.selectOption("#empireLanguage", lang);
    assert.ok((await p.innerText("#empireFacts")).includes(text));
  }
  await p.selectOption("#empireLanguage", "en");
  await p.click("#empireBack");
  await p.click('[data-empire="23"]');
  await p.waitForSelector("#empireInterval");
  assert.match(await p.innerText("#empireFacts"), /Itinerant court/);
  await p.click("#empireBack");
  await p.click('[data-empire="3"]');
  await p.waitForSelector("#empireInterval");
  await p.selectOption("#empireInterval", await p.locator("#empireInterval option[data-gap]").getAttribute("value"));
  assert.ok(!await p.isVisible("#empireMap"));
  assert.match(await p.innerText("#empireArea"), /1227 CE.*1278 CE/);
  assert.ok(await p.isDisabled("#empireJump"));
  await p.click("#empireNext");
  assert.match(await p.innerText("#empireArea"), /1279 CE/);
  await p.click("#empireJump");
  await p.waitForFunction(() => year === 1279 && !frame && exploration.ready());
  assert.ok(!await p.isVisible("#empireProfile"));
});

test("an incomplete coastline script leaves a legible small territory and a working retry", async (t) => {
  let partial = true;
  const p = await atlas(t, { width: 320, height: 844, async intercept(url, route) {
    if (partial && url.pathname.endsWith("/annual/land.js")) {
      await route.fulfill({ contentType: "application/javascript", body: "" });
      return true;
    }
  } });
  await p.evaluate(() => empireViewer.open(29, 1706));
  await p.waitForSelector("#empireCoast", { timeout: 2500 });
  const pixels = await p.evaluate(() => {
    const canvas = $("empireMap");
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let count = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i] === 255 && data[i + 1] === 205 && data[i + 2] === 110) count++;
    return count;
  });
  assert.ok(pixels > 200, "tiny territory remains visible");
  partial = false;
  await p.tap("#empireCoast");
  await p.waitForFunction(() => !!coast && $("empireCoast").hidden);
  await shot(p, "journey-small-320");
});

async function delayedCarthage(t, options = {}) {
  let release;
  const pending = new Promise((resolve) => { release = resolve; });
  t.after(() => release());
  const p = await atlas(t, { ...options, async intercept(url) {
    if (url.pathname.endsWith("/data/-146.js")) await pending;
  } });
  return { p, release };
}

test("a language change keeps the reader usable while the requested map is pending", async (t) => {
  const { p, release } = await delayedCarthage(t, { width: 390, height: 844 });
  await begin(p, "rome");
  await p.tap("#journeyNext");
  await p.waitForSelector('#story[data-event="rome-2"]');
  await p.selectOption("#language", "ar");
  assert.equal(await p.getAttribute("#map", "aria-busy"), "true");
  assert.ok(await p.isVisible("#journeyNext"), "the active chapter should stay visible");
  assert.equal(await p.getAttribute("#story", "lang"), "ar");
  assert.equal(await p.innerText("#journeyRead h2"), await p.evaluate(() => livingEvents.get("rome-2").scene.title[2]));
  assert.match(await p.innerText("#eventDate"), /تحميل خريطة 146 ق\.م/);
  await shot(p, "journey-loading-ar");
  await p.tap("#journeyNext");
  await arrived(p, "rome-3");
  release();
  await p.waitForFunction(() => cache.has(-146));
  await arrived(p, "rome-3");
});

test("changing the atlas year or dismissing a loading stop keeps the reader closed", async (t) => {
  const { p, release } = await delayedCarthage(t);
  await begin(p, "rome");
  await p.evaluate(() => setYear(-146));
  await p.selectOption("#language", "fr");
  assert.ok(!await p.isVisible("#detail"));
  await p.evaluate(() => journeys.open("rome-2"));
  await p.waitForSelector("#journeyNext");
  await p.keyboard.press("Escape");
  await p.selectOption("#language", "ar");
  assert.ok(!await p.isVisible("#detail"));
  release();
  await p.waitForFunction(() => shown === -146 && !frame);
  assert.ok(!await p.isVisible("#detail"));
  assert.equal(await p.evaluate(() => exploration.capture().extra?.journey), undefined);
});

test("a same-year place search supersedes the journey while its map is loading", async (t) => {
  const { p, release } = await delayedCarthage(t);
  await p.evaluate(() => journeys.open("rome-2"));
  await p.waitForSelector("#journeyNext");
  await p.fill("#search", "Rome");
  await p.press("#search", "Enter");
  assert.equal(await p.evaluate(() => target?.year), -146);
  assert.ok(!await p.isVisible("#detail"), "the new place owns the pending map");
  release();
  await p.waitForFunction(() => shown === -146 && selected?.name === "Rome" && !frame);
  assert.equal(await p.evaluate(() => exploration.capture().extra?.journey), undefined);
});

test("late and missing map scripts never replace a newer stop and allow retry or exit", async (t) => {
  let resume, blocked = true;
  const pending = new Promise((resolve) => { resume = resolve; });
  const p = await atlas(t, { async intercept(url, route) {
    if (url.pathname.endsWith("/data/-146.js")) await pending;
    if (url.pathname.endsWith("/data/-27.js") && blocked) { await route.abort(); return true; }
  } });
  try {
    await begin(p, "rome");
    await p.click("#journeyNext");
    await p.waitForSelector('#story[data-event="rome-2"]');
    assert.equal(await p.getAttribute("#map", "aria-busy"), "true");
    await p.click("#journeyNext");
    await p.waitForSelector("#journeyRetryMap");
    await p.click("#journeyEmpire");
    await p.waitForSelector("#empireShare");
    assert.ok(await p.isDisabled("#empireShare"), "an unavailable base map cannot create a blank link");
    await p.click("#empireReturn");
    blocked = false;
    await p.click("#journeyRetryMap");
    await arrived(p, "rome-3");
    resume();
    await p.waitForFunction(() => cache.has(-146));
    await arrived(p, "rome-3");
  } finally { resume(); }
});

test("the optional quiz and empire scripts retry, and a delayed series cannot reopen after leaving", async (t) => {
  let resume, blocked = true;
  const waiting = new Promise((done) => { resume = done; }), calls = [];
  const p = await atlas(t, { async intercept(url, route) {
    if (/\/(stories|event-records|questions|empires|evolution\/\d+)\.js$/.test(url.pathname)) calls.push(url.pathname);
    if (url.pathname.endsWith("/evolution/2.js")) await waiting;
    if (blocked && /\/(questions|evolution\/1)\.js$/.test(url.pathname)) { await route.abort(); return true; }
  } });
  try {
    assert.deepEqual(calls, []);
    await begin(p, "rome");
    assert.ok(!calls.some((v) => v.includes("/evolution/") || v.endsWith("/questions.js")));
    await p.click("#journeyQuiz");
    await p.waitForSelector("#quizRetryLoad");
    blocked = false;
    await p.click("#quizRetryLoad");
    await p.waitForSelector("#quizOptions button");
    await p.keyboard.press("Escape");
    blocked = true;
    await p.click("#journeyEmpire");
    await p.waitForSelector("#empireRetry");
    blocked = false;
    await p.click("#empireRetry");
    await p.waitForSelector("#empireInterval");
    await p.click("#empireBack");
    await p.click('[data-empire="2"]');
    await p.waitForFunction(() => document.querySelector('script[src*="evolution/2.js"]'));
    await p.click("#empireClose");
    await p.click("#journeyNext");
    await arrived(p, "rome-2");
    resume();
    await p.waitForFunction(() => !document.querySelector('script[src*="evolution/2.js"]'));
    assert.ok(!await p.isVisible("#empireProfile"));
    await arrived(p, "rome-2");
  } finally { resume(); }
});

for (const [width, height, lang] of [[1440, 900, "en"], [390, 844, "fr"], [320, 844, "ar"], [844, 390, "ar"]]) {
  test("journeys, profiles, quizzes and cold links fit at " + width + " in " + lang, async (t) => {
    const p = await atlas(t, { width, height, offline: true });
    await p.selectOption("#language", lang);
    async function check(key, selector) {
      assert.ok(await p.locator(selector).evaluate((el) => el.scrollWidth <= el.clientWidth + 1), key);
      await shot(p, "journey-" + key + "-" + width);
      await access(p);
    }
    await launch(p);
    await p.waitForSelector("#journeyResults [data-journey]");
    await check("index", "#journeyBrowser");
    await p.tap('[data-journey="westphalia"]');
    await arrived(p, "westphalia-1");
    await check("scene", "#story");
    await p.tap("#journeyQuiz");
    await p.tap('[data-option="0"]');
    await check("quiz", "#quizDialog");
    await p.keyboard.press("Escape");
    await p.tap("#journeyEmpire");
    await p.waitForSelector("#empireInterval");
    await check("empire", "#empireProfile");
    const hash = await p.evaluate(() => encodeView(exploration.capture()));
    assert.match(hash, /x_journey=westphalia/);
    assert.match(hash, /x_empire=23,/);
    assert.doesNotMatch(hash, /answer|score|quiz/i);
    await p.goto(file + hash);
    await p.reload();
    await p.waitForSelector("#empireInterval");
    assert.equal(await p.getAttribute("html", "lang"), lang);
    await p.keyboard.press("Escape");
    await arrived(p, "westphalia-1");
    await p.tap("#journeyNext");
    await arrived(p, "westphalia-2");
  });
}
