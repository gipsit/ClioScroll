// The preference contains only a language code. Storage can be unavailable on file URLs.
var language = "en";
const allowed = ["en", "fr", "ar"],
  pref = "clioscroll_lang";
function readLanguage(doc, storage) {
  try {
    let value = doc.cookie
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(pref + "="))
      ?.slice(pref.length + 1);
    if (allowed.includes(value)) return value;
  } catch {}
  try {
    let value = storage?.getItem(pref);
    if (allowed.includes(value)) return value;
  } catch {}
  return "en";
}
function localStore() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
function remember(code) {
  let saved = false;
  try {
    const path = location.pathname.replace(/[^/]*$/, "");
    document.cookie =
      pref +
      "=" +
      code +
      "; Max-Age=31536000; Path=" +
      path +
      "; SameSite=Lax" +
      (location.protocol === "https:" ? "; Secure" : "");
    saved = document.cookie
      .split(";")
      .some((x) => x.trim() === pref + "=" + code);
  } catch {}
  try {
    if (saved) localStore()?.removeItem(pref);
    else localStore()?.setItem(pref, code);
  } catch {}
}
function translated(table, key) {
  return language === "en"
    ? undefined
    : table[key]?.[language === "fr" ? 0 : 1];
}
function t(key, ...args) {
  return (translated(messages, key) || key).replace(
    /\{(\d+)\}/g,
    (_, i) => args[i] ?? "",
  );
}
function place(name) {
  return translated(placeNames, name) || name;
}
function regionName(name) {
  const title = typeof qualifications !== "undefined" && qualifications[name]?.title;
  return translated(placeNames, name) || title || name;
}
function placeLabel(p) {
  return p.city ? place(p.name) : regionName(p.name);
}
function localText(values) {
  return values[allowed.indexOf(language)] || values[0];
}
function noteText(n) {
  return translated(localNotes, n[0] + "|" + n[1]) || n[4];
}
function picture(g) {
  if (language === "en") return g;
  const id = g.img.split("/").pop().split(".")[0];
  const text = translated(localPictures, id);
  if (id.startsWith("late"))
    return {
      ...g,
      title: t("Political world map") + " · " + g.from,
      dating: t("Library of Congress edition, {0}.", g.from),
    };
  if (!text) return g;
  const [title, dating] = text.split("~");
  return {
    ...g,
    title,
    dating:
      dating ||
      t("Date of the work") +
        " · " +
        (g.from === g.to ? date(g.from) : date(g.from) + " – " + date(g.to)),
  };
}
function initLanguage() {
  const select = $("language"),
    guide = $("guide");
  const staticText = [],
    attrs = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode,
      key = node.data.trim().replace(/\s+/g, " ");
    if (
      key &&
      messages[key] &&
      !guide.contains(node) &&
      !node.parentElement.closest("script,#language")
    )
      staticText.push([node, key]);
  }
  for (let el of document.querySelectorAll(
    "[aria-label],[title],[placeholder]",
  ))
    for (let attr of ["aria-label", "title", "placeholder"])
      if (el.hasAttribute(attr)) attrs.push([el, attr, el.getAttribute(attr)]);
  const guideParts = [...guide.querySelectorAll("h2,h3,p")].map((el) => [
    el,
    el.innerHTML,
    [...el.querySelectorAll("a")].map((a) => a.outerHTML),
  ]);
  function apply(code, refresh) {
    const wasRTL = language === "ar";
    language = allowed.includes(code) ? code : "en";
    select.value = language;
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.title = "ClioScroll · " + t("World History Atlas");
    for (let [node, key] of staticText) node.data = t(key);
    for (let [el, attr, key] of attrs) el.setAttribute(attr, t(key));
    guideParts.forEach(([el, html, links], i) => {
      el.innerHTML = language === "en" ? html : t("guide" + i, ...links);
    });
    guide.querySelector(".close").setAttribute("aria-label", t("Close"));
    for (const credit of guide.querySelectorAll('[href="annual/SOURCES.txt"], [href="credits/sources.txt"], [href="credits/site-aliases.txt"]'))
      credit.textContent = t("Data credits");
    guide.querySelector('[href$="main.zip"]').textContent = t("project ZIP");
    guide.querySelector('[href="credits/archive.txt"]').textContent = t("Archive rights");
    guide.querySelector('[href="coverage.json"]').textContent = t("translation counts");
    $("number").setCustomValidity("");
    $("when").dir = language === "ar" ? "rtl" : "ltr";
    document.dispatchEvent(new Event("atlas-language"));
    if (refresh) {
      if (selected && innerWidth > 760 && wasRTL !== (language === "ar")) {
        if (selectionFocused()) positionPlace(selected);
        else cx = clamp(cx + (language === "ar" ? 310 : -310) / scale, -178, 178);
      }
      stop();
      hideSearch();
      layers(false);
      $("tip").hidden = true;
      marks();
      setYear(year);
      schedule();
    }
  }
  select.onchange = () => {
    remember(select.value);
    apply(select.value, true);
  };
  apply(readLanguage(document, localStore()), false);
  return apply;
}
