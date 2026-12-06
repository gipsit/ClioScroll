function date(y) {
  const era = y < 0 ? "BCE" : "CE";
  return Math.abs(y) + " " + (typeof t === "function" ? t(era) : era);
}
function snapshot(years, y) {
  return years.filter((n) => n <= y).at(-1) ?? years[0];
}
function norm(s) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ـ/g, "")
    .toLowerCase()
    .trim();
}
