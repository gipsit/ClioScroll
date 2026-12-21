const { chromium, firefox, webkit } = require("playwright-core");

// Default to the installed Edge on Windows and Playwright's Chromium elsewhere.
module.exports = () => {
  const engine = process.env.CLIO_BROWSER || (process.platform === "win32" ? "msedge" : "chromium");
  if (engine === "msedge") return chromium.launch({ channel: engine });
  if (engine === "chromium") return chromium.launch();
  if (engine === "firefox") return firefox.launch();
  if (engine === "webkit") return webkit.launch();
  throw new Error("Unknown CLIO_BROWSER: " + engine);
};
