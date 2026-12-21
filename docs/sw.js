"use strict";

// tools/packs.cjs stamps both files. Never install half of a deployment.
const RELEASE = "9dc081a8a027a9e1136b2778";
importScripts("packs.js");
if (atlasPacks.revision !== RELEASE) throw Error("Incomplete atlas release");

const { groups, version } = atlasPacks, scope = self.registration.scope;
const prefix = "clioscroll:" + encodeURIComponent(scope) + ":";
const corePrefix = prefix + "core:", shell = corePrefix + RELEASE;
const packPrefix = prefix + "pack:", channel = "clioscroll-2";
const absolute = (key) => new URL(key, scope).href;
const optional = Object.keys(groups).filter((id) => id !== "core");
const resources = new Map();
for (const [id, group] of Object.entries(groups))
  for (const file of group.files) resources.set(absolute(file[0]), { id, file });

// Only the worker writes pack records. Each record refers to a complete,
// immutable cache. The old record remains readable until the new one commits.
let connection;
function database() {
  if (!connection) connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(prefix + "downloads", 1);
    let expired = false;
    const fail = () => {
      expired = true;
      clearTimeout(timer);
      reject(request.readyState === "done" && request.error || Error("Storage unavailable"));
    };
    const timer = setTimeout(fail, 8000);
    request.onupgradeneeded = () => request.result.createObjectStore("packs", { keyPath: "id" });
    request.onerror = request.onblocked = fail;
    request.onsuccess = () => {
      clearTimeout(timer);
      const db = request.result;
      if (expired) return db.close();
      db.onversionchange = db.onclose = () => { connection = null; db.close(); };
      resolve(db);
    };
  }).catch((error) => { connection = null; throw error; });
  return connection;
}
async function records(method, value, signal) {
  const db = await database();
  if (signal?.aborted) throw Error("Cancelled");
  return new Promise((resolve, reject) => {
    const tx = db.transaction("packs", method.startsWith("get") ? "readonly" : "readwrite");
    const request = tx.objectStore("packs")[method](value);
    const abort = () => { try { tx.abort(); } catch {} };
    const timer = setTimeout(abort, 8000);
    signal?.addEventListener("abort", abort);
    tx.oncomplete = tx.onabort = (event) => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      if (event.type === "abort") reject(tx.error || request.error || Error("Cancelled"));
      else resolve(request.result);
    };
  });
}
function packCache(name, id) {
  const start = packPrefix + id + ":";
  return typeof name === "string" && name.startsWith(start) &&
    /^[a-f0-9]{24}:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(name.slice(start.length));
}
function owned(item) {
  return item && optional.includes(item.id) && packCache(item.cache, item.id);
}
function current(item) {
  return owned(item) && item.revision === groups[item.id].revision;
}
async function discard(name) {
  try { await caches.delete(name); } catch { /* Retry abandoned cache cleanup on the next start. */ }
}
let cleanup;
function prepare() {
  // A worker can be terminated during a download. Do this once before new
  // writes, and never delete an optional cache if the database cannot open.
  if (!cleanup) cleanup = (async () => {
    const kept = new Set((await records("getAll")).filter(owned).map((item) => item.cache));
    for (const key of await caches.keys())
      if (!kept.has(key) && optional.some((id) => packCache(key, id))) await discard(key);
  })().catch((error) => { cleanup = null; throw error; });
  return cleanup;
}

async function valid(response, file) {
  if (!response || response.status !== 200 || response.redirected) return false;
  const bytes = await response.clone().arrayBuffer();
  if (bytes.byteLength !== file[1]) return false;
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return btoa(String.fromCharCode(...new Uint8Array(hash))) === file[2];
}
async function download(file, signal) {
  const controller = new AbortController(), abort = () => controller.abort();
  const timer = setTimeout(abort, 40000);
  signal?.addEventListener("abort", abort);
  try {
    if (signal?.aborted) throw Error("Cancelled");
    const url = absolute(file[0]) + (file[3] ? "?v=" + file[3] : "");
    const response = await fetch(url, { signal: controller.signal, cache: "no-store",
      mode: "same-origin", redirect: "error" });
    if (!await valid(response, file)) throw Error("Unexpected atlas bytes");
    return response;
  } finally {
    signal?.removeEventListener("abort", abort);
    clearTimeout(timer);
  }
}
async function fill(group, name, controller, onProgress) {
  const box = await caches.open(name);
  let cursor = 0, failure;
  async function next() {
    while (cursor < group.files.length && !controller.signal.aborted) {
      const file = group.files[cursor++];
      try {
        const response = await download(file, controller.signal);
        if (controller.signal.aborted) break;
        await box.put(absolute(file[0]), response);
        onProgress?.(file[1]);
      } catch (error) {
        failure ||= error;
        controller.abort();
      }
    }
  }
  // Do not discard staging while a sibling request can still write to it.
  await Promise.all(Array.from({ length: 5 }, next));
  if (failure || controller.signal.aborted) throw failure || Error("Cancelled");
  if (!await complete(name, group)) throw Error("Incomplete cache");
}
async function complete(name, group) {
  if (!await caches.has(name)) return false;
  const urls = new Set((await (await caches.open(name)).keys()).map((request) => request.url));
  return group.files.every(([key]) => urls.has(absolute(key)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(fill(groups.core, shell, new AbortController()).catch(async (error) => {
    await discard(shell);
    throw error;
  }));
});
self.addEventListener("activate", (event) => {
  // Let existing tabs finish with the previous release. Only here, after
  // a successful install, can the old shell be removed.
  event.waitUntil((async () => {
    for (const key of await caches.keys())
      if (key !== shell && key.startsWith(corePrefix) && /^[a-f0-9]{24}$/.test(key.slice(corePrefix.length)))
        await discard(key);
    await self.clients.claim();
  })());
});

async function serve({ id, file }) {
  const key = absolute(file[0]);
  let name;
  try {
    if (id === "core") name = shell;
    else {
      const item = await records("get", id);
      if (current(item)) name = item.cache;
    }
    if (name) {
      const response = await caches.match(key, { cacheName: name });
      if (await valid(response, file)) return response;
      if (response && await caches.has(name)) await (await caches.open(name)).delete(key);
    }
  } catch { /* A denied storage API should leave the connected atlas usable. */ }
  try {
    const response = await download(file);
    if (id === "core") {
      try { await (await caches.open(shell)).put(key, response.clone()); } catch {}
    }
    return response;
  } catch {
    return new Response("Atlas resource unavailable", { status: 503 });
  }
}
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const url = new URL(request.url), version = url.searchParams.get("v");
  url.search = url.hash = "";
  const item = resources.get(url.href === scope ? absolute("index.html") : url.href);
  if (!item) return;
  if (version && item.file[3] && version !== item.file[3])
    event.respondWith(new Response("Atlas version changed", { status: 409 }));
  else event.respondWith(serve(item));
});

// One queue per registration, shared by every controlled tab. Cancel is
// immediate, even when a different pack is being written first.
const jobs = new Map(), issues = new Map();
let sequence = Promise.resolve(), turn = 0;
async function send(message) {
  const windows = await self.clients.matchAll({ type: "window" });
  for (const client of windows)
    if (client.url.startsWith(scope)) client.postMessage({ channel, ...message });
}
async function snapshot() {
  const result = { type: "status", version, release: RELEASE, bytes: groups.core.bytes };
  try {
    result.core = await complete(shell, groups.core);
    await prepare();
    const stored = (await records("getAll")).filter(owned);
    result.packs = await Promise.all(optional.map(async (id) => {
      const group = groups[id], item = stored.find((row) => row.id === id);
      const state = !item ? "available" : !current(item) ? "outdated" :
        await complete(item.cache, group) ? "installed" : "missing";
      const job = jobs.get(id), issue = issues.get(id);
      return { id, bytes: group.bytes, revision: group.revision, saved: item?.revision,
        version: item?.version, issue, state: job ? job.state : issue ? "error" : state, done: job?.done };
    }));
  } catch { result.blocked = true; }
  return result;
}
async function report() {
  const ticket = ++turn, result = await snapshot();
  if (ticket === turn) await send(result);
}
async function change(job) {
  if (jobs.get(job.id) !== job) return;
  job.started = true;
  const { id, controller } = job, { signal } = controller, group = groups[id];
  let pending;
  try {
    await prepare();
    const old = await records("get", id);
    if (job.state === "removing") {
      await records("delete", id);
    } else {
      if (signal.aborted) return;
      const estimate = await navigator.storage?.estimate?.().catch(() => null);
      if (estimate && estimate.quota - estimate.usage < group.bytes) throw new DOMException("", "QuotaExceededError");
      pending = packPrefix + id + ":" + group.revision + ":" + crypto.randomUUID();
      let last = 0;
      await fill(group, pending, controller, (bytes) => {
        job.done += bytes;
        if (Date.now() - last < 160) return;
        last = Date.now();
        send({ type: "progress", id, done: job.done }).catch(() => {});
      });
      await records("put", { id, cache: pending, version, revision: group.revision }, signal);
      pending = null;
    }
    if (owned(old)) await discard(old.cache);
  } catch (error) {
    if (pending) await discard(pending);
    if (!job.cancelled) issues.set(id, error.name === "QuotaExceededError" ? "space" : "failed");
  } finally {
    if (jobs.get(id) === job) jobs.delete(id);
    await report();
  }
}
function handle(action, id) {
  if (action === "status") return report();
  if (action === "repair") {
    sequence = sequence.then(() => fill(groups.core, shell, new AbortController()))
      .catch(() => {}).then(report).catch(() => {});
    return sequence;
  }
  if (!optional.includes(id)) return;
  const active = jobs.get(id);
  if (action === "cancel" && active?.state === "downloading") {
    active.cancelled = true;
    active.controller.abort();
    if (!active.started) {
      jobs.delete(id);
      return report();
    }
    return;
  }
  if (active || !["save", "remove"].includes(action)) return report();
  const job = { id, state: action === "save" ? "downloading" : "removing", done: 0,
    controller: new AbortController() };
  jobs.set(id, job);
  issues.delete(id);
  sequence = sequence.then(() => change(job)).catch(() => {});
  return Promise.all([report(), sequence]);
}
self.addEventListener("message", (event) => {
  if (!event.source?.url?.startsWith(scope) || event.data?.channel !== channel) return;
  event.waitUntil(Promise.resolve(handle(event.data.action, event.data.id)).catch(() => {}));
});
