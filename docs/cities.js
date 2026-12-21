// Source points are recorded to at most three decimals. Include the window
// start so different periods at the same location get distinct references.
function cityId(x, z, start) {
  return "c" + Math.round(x * 1000) + "_" + Math.round(z * 1000) + "_" + start;
}
// Approximate coverage windows, not claims of exact foundation or abandonment.
var settlements = `Rome|12.49|41.9|-750
Bruges|3.22|51.21|900
Athens|23.73|37.98|-3000
Alexandria|29.92|31.2|-331
Jerusalem|35.22|31.78|-3000
Babylon|44.42|32.54|-2200|100
Ur|46.1|30.96|-3800|-500
Uruk|45.64|31.32|-4000|500
Eridu|45.99|30.82|-5000|-600
Jericho|35.44|31.87|-5000
Byblos|35.65|34.12|-5000
Susa|48.26|32.19|-4200|1200
Damascus|36.29|33.51|-2000
Aleppo|37.16|36.2|-2000
Memphis|31.25|29.85|-3000|640
Thebes|32.65|25.72|-2500|600|Thebes, Egypt
Cairo|31.24|30.04|969
Luxor|32.65|25.69|641
Giza|31.2|30.01|-2500
Carthage|10.33|36.85|-800|-146
Carthage|10.33|36.85|-29|698
Tunis|10.18|36.8|698
Byzantium|28.98|41.01|-650|329
Constantinople|28.98|41.01|330|1929
Istanbul|28.98|41.01|1930
Antioch|36.16|36.2|-300|1268
Ephesus|27.34|37.94|-900|1200
Sparta|22.43|37.07|-900|600
Corinth|22.93|37.94|-1000
Pompeii|14.49|40.75|-600|79
Ravenna|12.2|44.42|-200
Milan|9.19|45.46|-400
Venice|12.32|45.44|500
Florence|11.25|43.77|-59
Naples|14.27|40.85|-500
London|-0.12|51.51|47
Paris|2.35|48.86|-50
Lyon|4.84|45.76|-43
Marseille|5.37|43.3|-600
Lisbon|-9.14|38.72|-200
Madrid|-3.7|40.42|860
Barcelona|2.17|41.39|-10
Córdoba|-4.78|37.89|-152|9999|Córdoba, Spain
Seville|-5.99|37.39|-200
Granada|-3.6|37.18|1013
Vienna|16.37|48.21|100
Prague|14.44|50.08|880
Berlin|13.4|52.52|1237
Cologne|6.96|50.94|50
Amsterdam|4.9|52.37|1275
Brussels|4.35|50.85|979
Dublin|-6.26|53.35|841
Edinburgh|-3.19|55.95|1100
Copenhagen|12.57|55.68|1167
Stockholm|18.07|59.33|1252
Oslo|10.75|59.91|1050
Warsaw|21.01|52.23|1300
Kraków|19.94|50.06|965
Kyiv|30.52|50.45|882
Moscow|37.62|55.75|1147
Saint Petersburg|30.31|59.94|1703|1913
Petrograd|30.31|59.94|1914|1923|Saint Petersburg
Leningrad|30.31|59.94|1924|1990|Saint Petersburg
Saint Petersburg|30.31|59.94|1991
Budapest|19.04|47.5|1873
Belgrade|20.45|44.82|878
Sarajevo|18.41|43.86|1462
Tyre|35.2|33.27|-2500|9999|Tyre, Lebanon
Petra|35.44|30.33|-300|700
Nineveh|43.15|36.36|-3000|-612
Ctesiphon|44.58|33.09|-100|700
Baghdad|44.37|33.32|762
Mosul|43.12|36.34|640
Mecca|39.83|21.42|500
Medina|39.61|24.47|-500
Sana'a|44.21|15.37|100
Muscat|58.41|23.59|100
Riyadh|46.68|24.71|1744
Dubai|55.27|25.2|1833
Persepolis|52.89|29.94|-515|-330
Isfahan|51.68|32.65|224
Tehran|51.39|35.69|1200
Tabriz|46.29|38.08|800
Samarkand|66.97|39.65|-500
Bukhara|64.42|39.77|-300
Merv|62.18|37.66|-500|1221
Kabul|69.2|34.56|1
Mohenjo-daro|68.14|27.33|-2500|-1900
Harappa|72.87|30.63|-2600|-1900
Taxila|72.84|33.75|-500|500
Pataliputra|85.15|25.61|-490|700
Patna|85.15|25.61|1541
Varanasi|83|25.32|-800
Delhi|77.21|28.61|736
Agra|78.01|27.18|1504
Lahore|74.36|31.52|1000
Jaipur|75.79|26.91|1727
Bombay|72.88|19.08|1534|1994|Mumbai
Mumbai|72.88|19.08|1995
Calcutta|88.36|22.57|1690|2000|Kolkata
Kolkata|88.36|22.57|2001
Madras|80.27|13.08|1639|1995|Chennai
Chennai|80.27|13.08|1996
Dhaka|90.41|23.81|1608
Kathmandu|85.32|27.72|723
Lhasa|91.13|29.65|637
Chang’an|108.94|34.26|-202|904|Chang'an
Xi’an|108.94|34.26|1369|9999|Xi'an
Luoyang|112.45|34.62|-1000
Anyang|114.39|36.1|-1250|-1046|Yinxu
Kaifeng|114.31|34.8|-360
Nanjing|118.8|32.06|229
Dadu|116.4|39.9|1272|1368|Khanbaliq
Beijing|116.4|39.9|1403
Shanghai|121.47|31.23|1291
Guangzhou|113.27|23.13|-214
Hangzhou|120.16|30.27|589
Chengdu|104.07|30.57|-311
Hong Kong|114.17|22.32|1841
Karakorum|102.83|47.2|1235|1388
Pyongyang|125.76|39.04|427
Seoul|126.98|37.57|1394
Kyoto|135.77|35.01|794
Nara|135.8|34.69|710
Osaka|135.5|34.69|1583
Edo|139.69|35.68|1457|1867
Tokyo|139.69|35.68|1868
Hanoi|105.83|21.03|1010
Angkor|103.87|13.41|802|1431
Ayutthaya|100.57|14.35|1351|1767|Ayutthaya Kingdom
Bangkok|100.5|13.76|1782
Bagan|94.86|21.17|849|1287
Manila|120.98|14.6|1571
Singapore|103.82|1.35|1819
Malacca|102.25|2.19|1400|9999|Malacca City
Batavia|106.85|-6.2|1619|1941|Batavia, Dutch East Indies
Jakarta|106.85|-6.2|1942
Aksum|38.72|14.13|100
Meroë|33.75|16.94|-500|350
Addis Ababa|38.76|9.03|1886
Lalibela|39.04|12.03|1200
Khartoum|32.56|15.5|1821
Fez|-5|34.03|789|9999|Fez, Morocco
Marrakesh|-7.98|31.63|1070
Algiers|3.06|36.75|944
Timbuktu|-3|16.77|1100
Gao|-0.04|16.27|700
Djenné|-4.56|13.91|900
Kano|8.52|12|1000
Benin City|5.63|6.34|1200
Lagos|3.38|6.52|1600
Accra|-0.19|5.6|1600
Dakar|-17.45|14.72|1857
Mombasa|39.67|-4.04|1100
Mogadishu|45.32|2.04|1000
Kilwa Kisiwani|39.52|-8.96|900|1600
Great Zimbabwe|30.93|-20.27|1100|1450
Nairobi|36.82|-1.29|1899
Cape Town|18.42|-33.92|1652
Johannesburg|28.05|-26.2|1886
Teotihuacan|-98.84|19.69|-100|650
Monte Albán|-96.77|17.04|-500|850
Tikal|-89.62|17.22|-400|900
Palenque|-92.05|17.48|226|900
Chichén Itzá|-88.57|20.68|600|1250
Tenochtitlan|-99.13|19.43|1325|1521
Mexico City|-99.13|19.43|1522
Cahokia|-90.06|38.65|700|1350
Cusco|-71.97|-13.53|1200
Machu Picchu|-72.55|-13.16|1450|1572
Caral|-77.52|-10.89|-2600|-2000
Chan Chan|-79.08|-8.11|900|1470
Lima|-77.04|-12.05|1535
Quito|-78.47|-0.18|1500
Bogotá|-74.07|4.71|1538
Santiago|-70.67|-33.45|1541|9999|Santiago, Chile
Buenos Aires|-58.38|-34.6|1580
Rio de Janeiro|-43.17|-22.91|1565
São Paulo|-46.63|-23.55|1554
Havana|-82.37|23.11|1519
New Amsterdam|-74.01|40.71|1625|1663
New York|-74.01|40.71|1664|9999|New York City
Boston|-71.06|42.36|1630
Philadelphia|-75.17|39.95|1682
Washington, D.C.|-77.04|38.91|1790
Chicago|-87.63|41.88|1833
New Orleans|-90.07|29.95|1718
Los Angeles|-118.24|34.05|1781
San Francisco|-122.42|37.77|1776
Montreal|-73.57|45.5|1642
Quebec City|-71.21|46.81|1608
Toronto|-79.38|43.65|1834
Sydney|151.21|-33.87|1788
Melbourne|144.96|-37.81|1835
Auckland|174.76|-36.85|1840
Honolulu|-157.86|21.31|1800
Nan Madol|158.33|6.84|1200|1650`
  .split("\n")
  .map((s) => {
    let [name, x, z, start, end, wiki] = s.split("|");
    return {
      id: cityId(+x, -z, +start),
      name,
      x: +x,
      z: -z,
      start: +start,
      end: +end || 9999,
      wiki: wiki || name,
      city: true,
    };
  });
if (typeof sites !== "undefined")
  for (const { id: pleiades, ...p } of sites)
    settlements.push({ ...p, id: cityId(p.x, p.z, p.start), pleiades, city: true });

function places(y) {
  const list = settlements.filter((p) => p.start <= y && p.end >= y);
  if (y < 2022) return list;
  // Keep the original source order and strict distance test, even for points
  // just across cell edges. Normalize each label only once.
  const names = new Set(), cells = new Map();
  function index(p, name) {
    names.add(name);
    const key = Math.floor(p.x) * 200 + Math.floor(p.z);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(p);
  }
  function nearby(x, z) {
    for (let i = Math.floor(x - 0.05); i <= Math.floor(x + 0.05); i++)
      for (let j = Math.floor(z - 0.05); j <= Math.floor(z + 0.05); j++)
        if (cells.get(i * 200 + j)?.some((p) => Math.hypot(p.x - x, p.z - z) < 0.05))
          return true;
    return false;
  }
  for (const p of list) index(p, norm(p.name));
  for (const [name, x, lat] of modern) {
    const key = norm(name);
    if (names.has(key) || nearby(x, -lat)) continue;
    const p = { id: cityId(x, -lat, 2022), name, x, z: -lat, wiki: name, city: true };
    list.push(p);
    index(p, key);
  }
  return list;
}
