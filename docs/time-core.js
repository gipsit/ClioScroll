"use strict";

// A continuous integer axis makes the two adjacent years −1 and 1 one step apart.
var ruler = (() => {
  const ordinal = (y) => y < 0 ? y : y - 1,
    yearOf = (n) => n < 0 ? n : n + 1;
  function window(y, unit, first, last) {
    if (!unit) return null;
    const span = 10 * unit;
    const start = Math.max(ordinal(first), Math.min(ordinal(y) - span / 2, ordinal(last) - span));
    return { start, span };
  }
  function at(range, pct) {
    return range ? yearOf(range.start + Math.round(range.span * pct / 100)) : yearAt(pct);
  }
  function percent(range, y) {
    return range ? (ordinal(y) - range.start) * 100 / range.span : position(y);
  }
  function step(y, delta) {
    return yearOf(ordinal(y) + delta);
  }
  function next(dates, y, from, to, direction, loop) {
    // Preserve a requested end date even if it uses a preceding observation.
    if (direction > 0) {
      if (y >= to) return loop ? from : null;
      return Math.min(to, dates.find((n) => n > y) ?? to);
    }
    if (y <= from) return loop ? to : null;
    return Math.max(from, dates.findLast((n) => n < y) ?? from);
  }
  return { window, at, percent, step, next };
})();
