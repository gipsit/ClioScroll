"use strict";

// The extracted edition uses the same files directly. Only hosted readers
// need a service worker, an install prompt or a second copy of the maps.
(() => {
  const host = exploration.addSection("offlineSection", "Install and offline maps", "globe");
  const section = $("offlineSection"), local = location.protocol === "file:";
  const secure = !local && isSecureContext && "serviceWorker" in navigator;
  const workerURL = new URL("sw.js", location.href).href;
  const names = {
    basemaps: ["Historical Basemaps and Natural Earth", "Earlier maps and 2022"],
    cliopatria: ["Cliopatria", "62 additional historical dates"],
    annual: ["CShapes", "Annual layers · Noncommercial use"],
    stories: ["Journeys and events", "Stories, quizzes, empires and settlement notes"],
    archive: ["Image archive", "Catalog, period images and portraits"],
    overlays: ["Historical map overlays", "Eight aligned scans"],
  };
  const channel = "clioscroll-2", rows = new Map();
  let registration, state, prompt, last, timer, check, installed = navigator.standalone ||
    matchMedia("(display-mode: standalone)").matches;

  host.innerHTML = '<p id="installHint"></p><button class="action" id="offlineInstall" hidden></button>' +
    '<div id="offlineShell"><p id="offlineStatus" role="status"></p>' +
    '<button id="offlineUpdate"></button><p id="offlineNotice" role="status" hidden></p></div>' +
    '<p id="offlineAbout"></p><div id="offlinePacks"></div>';
  const install = $("offlineInstall"), update = $("offlineUpdate"), hint = $("installHint"),
    about = $("offlineAbout"), list = $("offlinePacks");
  function size(bytes) {
    return t("{0} MB", (bytes / 1000000).toLocaleString(language, { maximumFractionDigits: 1 }));
  }
  function offer() {
    install.hidden = installed || !prompt;
    install.textContent = t("Install ClioScroll");
    hint.textContent = local ? t("This copy already includes every pack. Keep the extracted folders beside index.html.") :
      !secure ? t("Installation needs a secure connection and a compatible browser. You can also use the extracted ZIP.") :
      installed ? t("ClioScroll is installed. Choose what to keep on this device.") :
      "standalone" in navigator ? t("To install, open Share and choose Add to Home Screen if available.") :
      t("Look for Install or Add to Home Screen in your browser menu.");
  }
  function notice(key) {
    check = key;
    $("offlineNotice").hidden = !key;
    $("offlineNotice").textContent = key ? t(key) : "";
  }
  function summary(next) {
    state = section.dataset.state = next;
    list.hidden = next !== "ready";
    update.disabled = next === "starting";
    update.textContent = next === "ready" ? t(last.core ? "Check for updates" : "Repair offline map") : t("Retry");
    $("offlineStatus").textContent = next === "ready" ?
      (last.core ? t("1914 map saved · {0} · v{1}", size(last.bytes), last.version) :
        t("The browser removed part of the offline map. Reconnect to repair it.")) :
      next === "starting" ? t("Preparing the 1914 map for offline use…") :
      next === "blocked" ? t("Allow site storage in this browser to save maps.") :
      t("Offline maps are unavailable. Check your connection and site storage, then retry.");
    about.hidden = list.hidden;
    about.textContent = t("Save the packs you need. Each map pack includes point history for its dates. Removing a pack keeps your bookmarks.");
  }
  const actionKeys = { available: "Download", error: "Retry", outdated: "Update", missing: "Repair",
    downloading: "Cancel" };
  function row(id) {
    const el = document.createElement("div");
    el.dataset.pack = id;
    el.innerHTML = '<div class="packInfo"><h3></h3><p></p><span class="packVersion"></span></div>' +
      '<div class="packActions"><span></span><button></button><button data-action="remove"></button></div>' +
      '<progress hidden></progress><p role="status" hidden></p>';
    const [primary, remove] = el.querySelectorAll("button");
    const parts = { el, primary, remove, title: el.querySelector("h3"), note: el.querySelector("p"),
      saved: el.querySelector(".packVersion"), size: el.querySelector(".packActions span"),
      progress: el.querySelector("progress"), status: el.querySelector("[role=status]") };
    list.append(el);
    rows.set(id, parts);
    return parts;
  }
  function renderPack(item) {
    if (!Object.hasOwn(names, item.id)) return;
    const { id, state, issue } = item, busy = state === "downloading", removing = state === "removing";
    const r = rows.get(id) || row(id), title = t(names[id][0]), focus = r.el.contains(document.activeElement);
    r.el.dataset.state = state;
    r.title.textContent = title;
    r.note.textContent = t(names[id][1]);
    r.size.textContent = size(item.bytes);
    r.saved.hidden = !item.saved;
    if (item.saved) r.saved.textContent = t("Stored version {0}", item.version + " · " + item.saved.slice(0, 7));
    r.primary.hidden = !actionKeys[state];
    r.primary.dataset.action = busy ? "cancel" : "save";
    r.primary.textContent = t(actionKeys[state] || "Download");
    // Keep a queued removal focusable. When it completes, move focus to
    // Download only if the reader is still on this row.
    r.remove.hidden = !removing && (!item.saved || busy);
    r.remove.setAttribute("aria-disabled", removing);
    r.remove.textContent = t(removing ? "Removing…" : "Remove");
    for (const btn of [r.primary, r.remove])
      btn.setAttribute("aria-label", btn.textContent + " · " + title);
    r.progress.hidden = !busy;
    r.progress.max = item.bytes;
    r.progress.value = item.done || 0;
    r.progress.setAttribute("aria-label", title);
    const message = state === "installed" ? "Available offline" :
      state === "missing" ? "Some files are missing. Reconnect to repair this pack." :
      state === "outdated" ? "Update this pack to use it with this atlas." :
      state === "removing" ? "Removing…" : busy ? "Saving…" :
      issue === "space" ? "Free up storage on this device and retry." :
      issue ? "Could not save changes. Check your connection and storage or check for updates." : "";
    r.status.hidden = !message;
    if (r.status.textContent !== t(message)) r.status.textContent = t(message);
    if (focus && (document.activeElement?.hidden || !r.el.contains(document.activeElement)))
      (r.primary.hidden ? r.remove : r.primary).focus({ preventScroll: true });
  }
  function translate() {
    offer();
    $("offlineShell").hidden = about.hidden = list.hidden = !secure;
    if (!secure) {
      section.dataset.state = local ? "file" : "unsupported";
      return;
    }
    summary(state || "starting");
    notice(check);
    for (const item of last?.packs || []) renderPack(item);
  }
  document.addEventListener("atlas-language", translate);
  translate();
  if (!secure) return;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event;
    offer();
  });
  window.addEventListener("appinstalled", () => { installed = true; prompt = null; offer(); });
  install.onclick = async () => {
    try { await prompt?.prompt(); } catch { /* The browser menu remains available. */ }
    prompt = null;
    offer();
  };
  const service = navigator.serviceWorker;
  const controlled = () => service.controller?.scriptURL === workerURL;
  function expect() {
    clearTimeout(timer);
    timer = setTimeout(() => summary("unavailable"), 16000);
  }
  function post(action = "status", id) {
    expect();
    try {
      if (!controlled()) return;
      service.controller.postMessage({ channel, action, id });
    } catch { summary("unavailable"); }
  }
  function watch() {
    clearTimeout(timer);
    if (last?.packs?.some((item) => ["downloading", "removing"].includes(item.state)))
      timer = setTimeout(() => post(), 12000);
  }
  service.addEventListener("message", ({ source, data }) => {
    if (source?.scriptURL !== workerURL || data?.channel !== channel) return;
    if (data.type === "progress") {
      const pack = last?.packs?.find((item) => item.id === data.id);
      if (pack?.state === "downloading") {
        pack.done = data.done;
        const r = rows.get(data.id);
        r.progress.value = data.done;
        r.size.textContent = Math.floor(100 * data.done / pack.bytes) + "%";
        watch();
      }
    } else if (data.type === "status") {
      last = data;
      summary(data.blocked ? "blocked" : "ready");
      for (const item of data.packs || []) renderPack(item);
      // A progress bar in another row can push the current action below
      // the scroll window without changing the browser's focus.
      const active = document.activeElement;
      if (list.contains(active)) active.scrollIntoView({ block: "nearest", inline: "nearest" });
      watch();
    }
  });
  list.onclick = (event) => {
    const button = event.target.closest("button");
    if (button && !button.hidden && button.getAttribute("aria-disabled") !== "true")
      post(button.dataset.action, button.closest("[data-pack]").dataset.pack);
  };
  service.addEventListener("controllerchange", () => post());
  const pending = "Update ready. Close all ClioScroll tabs and windows, then reopen the atlas.";
  function monitor(worker) {
    if (!worker) return;
    function changed() {
      if (worker.state === "installed" && controlled()) notice(pending);
      if (worker.state === "activated") post();
      if (worker.state === "redundant") {
        if (controlled()) notice("The update failed. Your current version is still available.");
        else summary("unavailable");
      }
    }
    worker.addEventListener("statechange", changed);
    changed();
  }
  async function connect() {
    summary("starting");
    expect();
    try {
      registration = await service.register("./sw.js", { scope: "./", updateViaCache: "none" });
      registration.onupdatefound = () => monitor(registration.installing);
      monitor(registration.installing);
      if (registration.waiting) notice(pending);
      if (controlled()) post();
    } catch { summary("unavailable"); }
  }
  update.onclick = async () => {
    if (!registration || !controlled()) return connect();
    if (state === "blocked") return post();
    if (last && !last.core) return post("repair");
    update.disabled = true;
    notice("Checking for updates…");
    try {
      await registration.update();
      notice(registration.waiting ? pending : registration.installing ? "Preparing an update…" :
        "The atlas is up to date.");
    } catch { notice("Could not check for updates. Reconnect and retry."); }
    update.disabled = false;
    post();
  };
  exploration.register({ open() { if (controlled()) post(); } });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && section.open && controlled()) post();
  });
  connect();
})();
