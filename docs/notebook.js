"use strict";

// Web Locks serialize writes, but a renderer can still read the previous
// localStorage snapshot. Keep only the last random write ID in IndexedDB.
function openBookmarkDatabase(key) {
  return new Promise((resolve, reject) => {
    let request;
    try { request = indexedDB.open(key, 1); }
    catch { return resolve(null); }
    let expired = false;
    const stop = () => { expired = true; clearTimeout(timer); reject(); };
    const timer = setTimeout(stop, 2000);
    request.onupgradeneeded = () => request.result.createObjectStore("revision");
    request.onerror = request.onblocked = stop;
    request.onsuccess = () => {
      clearTimeout(timer);
      if (expired) request.result.close();
      else resolve(request.result);
    };
  });
}
function bookmarkStamp(db, value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("revision", value === undefined ? "readonly" : "readwrite"),
      store = tx.objectStore("revision"),
      request = value === undefined ? store.get(0) : value === null ? store.delete(0) : store.put(value, 0);
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = reject;
  });
}

// Per-origin storage is optional. Keep edits in memory if access is denied or full.
function installNotebook(capture, restore, ready, protectResume) {
  const libraryKey = "clioscroll_collections", resumeKey = "clioscroll_resume",
    store = localStore(), list = $("bookmarkList"), select = $("collectionChoice"),
    resume = $("resumeView"), status = $("bookmarkStatus"), draft = $("bookmarkName");
  let unavailable = !store, writeFailed = false, conflict = false, pendingOptIn = false;
  function failed() {
    unavailable = writeFailed = true;
    resume.checked = false;
    resume.disabled = true;
    report();
  }
  function read(key) {
    try { return store?.getItem(key); }
    catch { failed(); }
  }
  // Give existing collections the same identities in all tabs until the
  // first write persists them. Never identify a collection by its title.
  const newId = () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  const builtin = (id) => ({ id, name: "Bookmarks", items: [], builtin: true });
  function library(raw) {
    const rows = readCollections(raw), ids = new Set();
    for (const [i, c] of rows.entries()) {
      if (!c.id || ids.has(c.id)) c.id = "legacy-" + i;
      ids.add(c.id);
    }
    return rows.length ? rows : [builtin("default")];
  }
  let stored = read(libraryKey), collections = library(stored), chosen = collections[0].id, revision = 0, cleared;
  const saved = decodeView(read(resumeKey));
  resume.checked = !unavailable && !!saved;
  resume.disabled = unavailable;
  const current = () => collections.find((c) => c.id === chosen);
  const label = (c) => c.builtin ? t("Bookmarks") : c.name;
  function report(message) {
    status.textContent = message || (writeFailed
      ? t("Storage unavailable. Changes last only in this tab. Clear site data to remove earlier saves.")
      : unavailable ? t("Bookmarks are kept in this tab only.")
      : conflict ? t("Collections changed. Check your selection and try again.")
      : t("Saved in this browser. Links never include your collections."));
  }
  function write(key, value) {
    if (unavailable) return false;
    try {
      if (value === null) store.removeItem(key);
      else store.setItem(key, value);
      return true;
    } catch {
      failed();
      return false;
    }
  }
  function saveResume(hash) {
    if (!resume.checked || !hash) return;
    // A pending draw or pagehide can run before another tab's storage event.
    if (!pendingOptIn && !decodeView(read(resumeKey))) {
      resume.checked = false;
      return;
    }
    pendingOptIn = false;
    write(resumeKey, hash);
  }
  resume.onchange = () => {
    pendingOptIn = resume.checked;
    if (resume.checked) {
      if (ready()) saveResume(encodeView(capture()));
    } else write(resumeKey, null);
    report();
  };
  function refresh(removal = false) {
    if (unavailable) return false;
    const raw = read(libraryKey);
    if (unavailable || raw === stored) return false;
    // An observed deletion of this exact revision authorizes a fresh start.
    // A transient empty read before another tab's first save does not.
    cleared = removal && raw === null ? collections[0].stamp : undefined;
    stored = raw;
    collections = library(raw);
    revision++;
    if (!current()) conflict = true;
    return true;
  }
  window.addEventListener("storage", (e) => {
    if (unavailable || e.storageArea !== store) return;
    if ((!e.key || e.key === libraryKey) && refresh(e.newValue === null)) render(true);
    if (!e.key || e.key === resumeKey) {
      pendingOptIn = false;
      resume.checked = !!decodeView(read(resumeKey));
      protectResume();
    }
  });
  async function commit(change, savedMessage) {
    let entered = false;
    function apply(stamp) {
      const result = change();
      conflict = result === false;
      if (result === true) {
        revision++;
        if (stamp) collections[0].stamp = stamp;
        const raw = JSON.stringify(collections);
        if (write(libraryKey, raw)) {
          stored = raw;
          cleared = undefined;
        }
      }
      render(true);
      if (typeof result === "string") report(result);
      if (result === true && !unavailable && savedMessage) report(savedMessage());
      return result === true && !unavailable;
    }
    function retry() {
      conflict = true;
      render(true);
      if (!unavailable) report(t("Collections could not sync. Try again or copy the link to this view."));
    }
    async function locked() {
      entered = true;
      let db;
      try { db = await openBookmarkDatabase(libraryKey); }
      catch { return retry(); }
      if (!db) {
        // Restricted origins may still provide Web Locks and localStorage.
        refresh();
        if (collections[0].stamp) return retry();
        apply();
        await new Promise((resolve) => setTimeout(resolve, 0));
        return;
      }
      try {
        const expected = await bookmarkStamp(db), deadline = performance.now() + 1000;
        for (;;) {
          refresh();
          if (unavailable) return apply();
          if (!expected || collections[0].stamp === expected || cleared === expected) break;
          // Only a matching snapshot allows a write. A timeout keeps the draft.
          if (performance.now() >= deadline) return retry();
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
        // Reserve before mutating anything. An aborted transaction must not
        // report success or leave a new collection with the previous token.
        const stamp = newId(), snapshot = stored;
        await bookmarkStamp(db, stamp);
        let saved = false;
        try {
          refresh();
          if (snapshot !== stored) return retry();
          saved = apply(stamp);
        } finally {
          if (!saved) await bookmarkStamp(db, expected ?? null);
        }
      } catch {
        retry();
      } finally { db.close(); }
    }
    try {
      if (!unavailable && navigator.locks?.request)
        return await navigator.locks.request(libraryKey, locked);
    } catch (error) {
      if (entered) throw error;
    }
    refresh();
    if (!unavailable && collections[0].stamp) return retry();
    return apply();
  }
  function edit(title, name, remove, submit) {
    const box = $("entryDialog"), input = $("entryName"), original = revision, id = chosen;
    let submitted = false;
    $("entryTitle").textContent = t(title);
    input.value = name;
    input.disabled = input.hidden = remove;
    input.setCustomValidity("");
    input.oninput = () => input.setCustomValidity("");
    $("entryWarning").hidden = !remove;
    $("entryWarning").textContent = t("Remove “{0}” from this browser?", name);
    $("confirmEntry").textContent = t(remove ? "Delete" : "Save");
    $("entryForm").onsubmit = async (e) => {
      e.preventDefault();
      if (submitted) return;
      if (!remove && !input.value.trim()) {
        input.setCustomValidity(t("Enter a name."));
        input.reportValidity();
        return;
      }
      submitted = true;
      const value = input.value.trim();
      await commit(() => {
        // A dialog's row index and object references belong to its snapshot.
        if (revision !== original || chosen !== id) return false;
        submit(value);
        return true;
      });
      box.close();
      select.focus();
    };
    box.showModal();
    if (!remove) input.select();
  }
  $("newCollection").onclick = () => edit("New collection", "", false, (name) => {
    chosen = newId();
    collections.push({ id: chosen, name, items: [] });
  });
  $("editCollection").onclick = () => edit("Rename collection", label(current()), false,
    (name) => { current().name = name; delete current().builtin; });
  $("removeCollection").onclick = () => edit("Delete collection", label(current()), true, () => {
    collections.splice(collections.indexOf(current()), 1);
    if (!collections.length) collections.push(builtin(newId()));
    chosen = collections[0].id;
  });
  $("addBookmark").onsubmit = async (e) => {
    e.preventDefault();
    const name = draft.value.trim(), hash = encodeView(capture()), id = chosen;
    if (!name || !hash || !ready()) return report(t("Enter a name after the map loads."));
    await commit(() => {
      if (chosen !== id || !current()) return false;
      if (current().items.length >= 200) return t("This collection is full. Start a new one.");
      current().items.unshift({ name, hash });
      return true;
    }, () => t("Saved to {0}.", label(current())));
  };
  select.onchange = () => { chosen = select.value; conflict = false; render(true); };
  function control(className, title, name, glyph, action) {
    const b = document.createElement("button");
    b.className = className;
    b.title = t(title);
    b.setAttribute("aria-label", t(title) + " · " + name);
    icon(b, glyph);
    b.onclick = action;
    return b;
  }
  function render(keepDraft = false) {
    if (!keepDraft) refresh();
    const collection = current();
    select.replaceChildren(...collections.map((c) => new Option(label(c), c.id)));
    if (!collection) {
      const prompt = new Option(t("Choose a collection"), "");
      prompt.disabled = true;
      select.prepend(prompt);
    }
    select.value = collection ? chosen : "";
    $("editCollection").disabled = $("removeCollection").disabled = !collection;
    $("newCollection").disabled = collections.length >= 40;
    if (!keepDraft) draft.value = (selected?.name ? placeLabel(selected) : date(year)).slice(0, 80);
    list.replaceChildren();
    for (const [i, item] of (collection?.items || []).entries()) {
      const row = document.createElement("div"), b = document.createElement("button"),
        name = document.createElement("bdi"), when = document.createElement("small"),
        view = decodeView(item.hash);
      row.className = "row";
      b.className = "restore";
      name.textContent = item.name;
      when.textContent = date(view.year);
      b.append(name, when);
      b.onclick = () => restore(view);
      row.append(b,
        control("rename", "Rename bookmark", item.name, "edit", () =>
          edit("Rename bookmark", item.name, false, (name) => { item.name = name; })),
        control("remove", "Delete bookmark", item.name, "remove", () =>
          edit("Delete bookmark", item.name, true, () => collection.items.splice(i, 1))));
      list.append(row);
    }
    report();
  }
  return { render, saveResume, resume: () => saved, enabled: () => resume.checked };
}
