"use strict";

var journeyCore = (() => {
  // The catalog retains its original lookup keys. Some stops use regional
  // names or modern spellings absent from the settlement and territory lists.
  const locations = {
    Gibraltar: ["Gibraltar", "جبل طارق"],
    "Great Zab": ["Grand Zab", "الزاب الكبير"],
    "Onon River": ["Onon", "نهر أونون"],
    Zhongdu: ["Zhongdu", "تشونغدو"],
    Khanbaliq: ["Khanbaliq", "خان بالق"],
    Mohács: ["Mohács", "موهاج"],
    "Talas Valley": ["Vallée du Talas", "وادي طلاس"],
    Taicang: ["Taicang", "تايتسانغ"],
    "Mossel Bay": ["Mossel Bay", "خليج موسل"],
    "Sanlúcar de Barrameda": ["Sanlúcar de Barrameda", "سانلوكار دي باراميدا"],
    Tondibi: ["Tondibi", "تونديبي"],
    "Saint-Cloud": ["Saint-Cloud", "سان كلو"],
    Austerlitz: ["Austerlitz", "أوسترليتز"],
    Waterloo: ["Waterloo", "واترلو"],
    Panmunjom: ["Panmunjom", "بانمونجوم"],
    "Bornholmer Straße": ["Bornholmer Straße", "شارع بورنهولمر"],
    Gallipoli: ["Gallipoli", "غاليبولي"],
    Somme: ["Somme", "السوم"],
    Compiègne: ["Compiègne", "كومبيين"],
    Versailles: ["Versailles", "فرساي"],
    Azcapotzalco: ["Azcapotzalco", "أزكابوتزالكو"],
    Tlaxcala: ["Tlaxcala", "تلاكسكالا"],
    Tlatelolco: ["Tlatelolco", "تلاتيلولكو"],
    Panipat: ["Panipat", "باني بت"],
    "Fatehpur Sikri": ["Fatehpur Sikri", "فاتح بور سيكري"],
    Dujiangyan: ["Dujiangyan", "دوجيانغيان"],
    Xianyang: ["Xianyang", "شيانيانغ"],
    "Xing'an County": ["District de Xing’an", "مقاطعة شينغ آن"],
    "Mount Li": ["Mont Li", "جبل لي"],
    Dazexiang: ["Dazexiang", "داتسه شيانغ"],
    Cajamarca: ["Cajamarca", "كاخاماركا"],
    Vilcabamba: ["Vilcabamba", "فيلكابامبا"],
    Waitangi: ["Waitangi", "وايتانغي"],
    Waitara: ["Waitara", "وايتارا"],
    Parihaka: ["Parihaka", "باريهاكا"],
    Ngāruawāhia: ["Ngāruawāhia", "نغارواواهيا"],
    Fulford: ["Fulford", "فولفورد"],
    "Stamford Bridge": ["Stamford Bridge", "ستامفورد بريدج"],
    Pevensey: ["Pevensey", "بيفينسي"],
    Battle: ["Battle", "باتل"],
    Westminster: ["Westminster", "وستمنستر"],
    Gloucester: ["Gloucester", "غلوستر"],
    "White Mountain": ["Montagne Blanche", "الجبل الأبيض"],
    Magdeburg: ["Magdebourg", "ماغدبورغ"],
    Münster: ["Münster", "مونستر"],
    Osnabrück: ["Osnabrück", "أوسنابروك"],
    "Frankfurt am Main": ["Francfort-sur-le-Main", "فرانكفورت أم ماين"],
    Dybbøl: ["Dybbøl", "ديبول"],
    Königgrätz: ["Königgrätz", "كونيغراتس"],
    Sedan: ["Sedan", "سيدان"],
    "Much Hoole": ["Much Hoole", "ماتش هول"],
    Pondicherry: ["Pondichéry", "بونديشيري"],
    "Point Venus": ["Pointe Vénus", "رأس فينوس"],
    "Jingde County": ["District de Jingde", "مقاطعة جينغده"],
    Cheongju: ["Cheongju", "تشونغجو"],
    Mainz: ["Mayence", "ماينتس"],
    "New York City": ["New York", "نيويورك"],
    "Mount Vesuvius": ["Vésuve", "بركان فيزوف"],
    "Mount Tambora": ["Tambora", "بركان تامبورا"],
    Krakatau: ["Krakatoa", "كراكاتوا"],
    "Saint-Pierre, Martinique": ["Saint-Pierre, Martinique", "سان بيير، مارتينيك"],
    "Mount Pinatubo": ["Pinatubo", "بركان بيناتوبو"],
    "Hunga Tonga–Hunga Haʻapai": ["Hunga Tonga–Hunga Haʻapai", "هونغا تونغا–هونغا هاباي"],
  };
  const profiles = {
    "Qin Dynasty": ["Dynastie Qin", "سلالة تشين الحاكمة"],
    "Union of Soviet Socialist Republics": ["Union des républiques socialistes soviétiques", "الاتحاد السوفيتي"],
  };
  // Supply display labels for a few missing article editions. Keep the
  // linked publication's actual title and language in the original index.
  const subjects = {
    "Niani, Guinea": ["Niani (site proposé)", "نياني (موقع مقترح)"],
    "Kingdom of Odoacer": ["", "مملكة أودواكر"],
    Pataliputra: ["", "باتاليبوترا"],
    "Kalinga War": ["", "حرب كالينغا"],
    "Chen Sheng and Wu Guang uprising": ["", "انتفاضة تشن شنغ ورفيقه وو غوانغ"],
    "Qin (state)": ["", "دولة تشين"],
    "Dendi (province)": ["", "دندي"],
    "Tumu Crisis": ["", "أزمة تومو"],
    "Texcoco (altepetl)": ["", "مدينة تيكسكوكو"],
    Itzcoatl: ["", "إتزكواتل"],
    "Kingdom of Cusco": ["", "مملكة كوسكو"],
    "Jayavarman II": ["", "جايافارمان الثاني"],
    "Mughal–Maratha wars": ["Guerres entre Moghols et Marathes", ""],
    "Khmer–Cham wars": ["Guerres entre Khmers et Chams", "حروب الخمير والتشام"],
  };
  // Count explicit translations separately from any English fallback.
  const labels = {
    place: (key) => translated(locations, key) || translated(placeNames, key),
    empire: (key) => translated(profiles, key) || translated(placeNames, key),
    subject: (key) => translated(subjects, key) || storyrefs[key][language],
  };
  const placeName = (key) => labels.place(key) || key;
  const placeTerms = (key) => [...(locations[key] || []), ...(placeNames[key] || [])];
  const empireName = (key) => labels.empire(key) || key;
  const subject = (key) => language === "en" && key === "Niani, Guinea" ? "Niani (proposed site)" :
    labels.subject(key) || storyrefs[key].en;

  function surprises(list) {
    let pool = [], previous;
    return () => {
      if (!pool.length) pool = [...list];
      const choices = pool.length > 1 ? pool.filter((s) => s !== previous) : pool;
      previous = choices[Math.floor(Math.random() * choices.length)];
      pool.splice(pool.indexOf(previous), 1);
      return previous;
    };
  }
  // Suggest a different chapter with a stop near this journey's final date.
  // Break ties in favor of the same subject, without implying causation.
  function related(story, list) {
    const end = story.steps.at(-1);
    const score = (s) => Math.min(...s.steps.map((p) => 2 * Math.abs(p.y - end.y) + (p.kind !== end.kind)));
    return list.filter((s) => s !== story).sort((a, b) => score(a) - score(b))[0];
  }

  function validSeries(data, name) {
    const validYear = (v) => Number.isInteger(v) && v !== 0 && v >= -5000 && v <= 2022;
    return data?.name === name && typeof data.source === "string" &&
      Array.isArray(data.paths) && data.paths.length > 0 &&
      data.paths.every((d) => typeof d === "string" && d.startsWith("M") && d.endsWith("Z")) &&
      Array.isArray(data.dates) && data.dates.length > 0 &&
      data.dates.every(([from, to, area, k], i) => validYear(from) && validYear(to) &&
        from <= to && (!i || from > data.dates[i - 1][1]) && Number.isFinite(area) && area > 0 &&
        Number.isInteger(k) && k >= 0 && k < data.paths.length) &&
      (data.components === undefined || data.components.length === data.dates.length &&
        data.components.every((row) => row.length > 0 && row.every((s) => typeof s === "string")));
  }
  const ordinal = (y) => y < 0 ? y : y - 1;
  // All intervals include both end years. Keep their true widths, including
  // the unobserved windows, so the chart never connects across a data gap.
  function intervals(data) {
    const result = [], origin = ordinal(data.dates[0][0]);
    function add(from, to, index, area, path) {
      result.push({ from, to, index, area, path, x: ordinal(from) - origin, width: ordinal(to) - ordinal(from) + 1 });
    }
    for (const [i, [from, to, area, k]] of data.dates.entries()) {
      if (i) {
        const next = ruler.step(data.dates[i - 1][1], 1);
        if (from > next) add(next, ruler.step(from, -1), null, null, null);
      }
      add(from, to, i, area, data.paths[k]);
    }
    return result;
  }
  function bounds(path) {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [, x, z] of path.matchAll(/([-\d.]+),([-\d.]+)/g)) {
      box[0] = Math.min(box[0], +x);
      box[1] = Math.min(box[1], +z);
      box[2] = Math.max(box[2], +x);
      box[3] = Math.max(box[3], +z);
    }
    return box;
  }
  return { labels, placeName, placeTerms, empireName, subject, surprises, related, validSeries, ordinal, intervals, bounds };
})();
