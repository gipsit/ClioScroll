function date(y) {
  return Math.abs(y) + (y < 0 ? " BCE" : " CE");
}
function snapshot(years, y) {
  return years.filter((n) => n <= y).at(-1) ?? years[0];
}
function norm(s) {
  return s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}
