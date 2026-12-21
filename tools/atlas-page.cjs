const { before, after } = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url"),
  launch = require("./launch.cjs");

const root = path.resolve(__dirname, "../docs"), file = pathToFileURL(path.join(root, "index.html")).href,
  host = "https://atlas.test/ClioScroll/", output = process.env.CLIO_EVIDENCE || os.tmpdir();
let browser;
before(async () => {
  fs.mkdirSync(output, { recursive: true });
  browser = await launch();
});
after(async () => { await browser?.close(); });

async function atlas(t, { offline = false, intercept, width = 1440, height = 900, deviceScaleFactor = 1 } = {}) {
  // Only the real loopback origin in offline.cjs should install a worker.
  // A routed fixture must see exactly the test's own responses.
  const p = await browser.newPage({ offline, serviceWorkers: "block", viewport: { width, height }, deviceScaleFactor, hasTouch: true,
    reducedMotion: "reduce" }), errors = [];
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(async () => {
    await p.close();
    assert.deepEqual(errors, []);
  });
  if (!offline) await p.context().route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "blob:") return route.continue();
    if (await intercept?.(url, route)) return;
    const local = path.resolve(root, url.pathname.slice("/ClioScroll/".length) || "index.html");
    if (!url.href.startsWith(host) || !local.startsWith(root + path.sep) || !fs.existsSync(local)) return route.abort();
    await route.fulfill({ path: local });
  });
  await p.goto(offline ? file : host);
  await p.waitForFunction(() => shown === 1914 && !frame);
  return p;
}
const shot = (p, key) => p.screenshot({ path: path.join(output, key + ".png") });
async function access(p) {
  if (!await p.evaluate(() => !!window.axe)) await p.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  assert.deepEqual(await p.evaluate(async () => {
    const { violations } = await axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    return violations.map((v) => [v.id, v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary])]);
  }), []);
}
module.exports = { file, host, atlas, shot, access, context: (options) => browser.newContext(options) };
