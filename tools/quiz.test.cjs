const { test } = require("node:test");
const a = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const atlas = vm.createContext({});
function read(name) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../docs", name + ".js"), "utf8"), atlas);
}
read("stories");
const { stories: journeys, storyrefs: refs } = atlas;
function load() {
  read("questions");
  return JSON.parse(JSON.stringify(atlas.questions));
}
const all = journeys.flatMap(j=>j.steps)
const byId = new Map(all.map(s=>[s.id,s]))

// Independent source and answer anchors, ordered EN, FR, AR.
// Source language must be present in the step. Answer anchors must select one option in each language.
const anchors = `
rome-1|settlements|habitats|تجمعات|settlements|habitats|تجمعات
rome-3|Augustus|Auguste|أغسطس|Augustus|Auguste|أغسطس
rome-5|Black Sea|mer Noire|البحر الأسود|Black Sea|mer Noire|البحر الأسود
caliphs-1|calendar|calendrier|التقويم|calendar|calendrier|التقويم
caliphs-4|Iberia|Ibérie|الإيبيرية|Iberian|Ibérique|الإيبيرية
caliphs-6|circular|circulaire|مدوّرة|circle|cercle|دائر
mongols-1|Genghis Khan|Gengis Khan|جنكيز خان|Genghis Khan|Gengis Khan|جنكيز خان
mongols-4|Abbasid|abbasside|العباسي|Abbasid|abbasside|العباسي
mongols-5|Yuan|Yuan|يوان|Yuan|Yuan|يوان
ottomans-1|Marmara|Marmara|مرمرة|Marmara|Marmara|مرمرة
ottomans-2|Mehmed|Mehmed|محمد الثاني|Mehmed|Mehmed|محمد الثاني
ottomans-4|crown|couronne|عرش|crown|couronne|عرش
silk-1|allies|alliés|حلفاء|allies|alliés|حلفاء
silk-3|Dunhuang|Dunhuang|دونهوانغ|Dunhuang|Dunhuang|دونهوانغ
silk-4|father and uncle|père et son oncle|أبيه وعمه|father and uncle|père et son oncle|أبوه وعمه
oceans-2|Indian Ocean|océan Indien|المحيط الهندي|Indian Ocean|océan Indien|المحيط الهندي
oceans-3|disputed|débattue|خلاف|island|île|جزيرة
oceans-5|Victoria|Victoria|فيكتوريا|Victoria|Victoria|فيكتوريا
niger-1|gold|or distribué|الذهب|Gold|L’or|الذهب
niger-3|Sahara|Sahara|الصحراء|Sahara|Sahara|الصحراء
niger-4|climb|monter|تسلق|climb|grimper|تسلق
napoleon-1|Consulate|Consulat|القناصل|Consulate|Consulat|القناصل
napoleon-3|Austria and Russia|Autriche et de la Russie|النمساوية والروسية|Austria and Russia|Autriche et la Russie|النمسا وروسيا
napoleon-4|no peace|sans obtenir la paix|لم يعرض الصلح|peace|paix|الصلح
coldwar-1|aircraft|avions|طائرات|air|avion|الطائرات
coldwar-2|armistice|armistice|هدنة|armistice|armistice|هدنة
coldwar-3|invade|envahir|غزو|invade|envahir|غزو
greatwar-2|Dardanelles|Dardanelles|الدردنيل|Dardanelles|Dardanelles|الدردنيل
greatwar-4|Brest-Litovsk|Brest-Litovsk|بريست ليتوفسك|Brest-Litovsk|Brest-Litovsk|بريست ليتوفسك
greatwar-5|railway carriage|wagon|عربة قطار|railway carriage|wagon|عربة قطار
mexica-1|causeways|chaussées|طرق مرتفعة|causeways|chaussées|طرق مرتفعة
mexica-2|Tlacopan|Tlacopan|تلاكوبان|Tlacopan|Tlacopan|تلاكوبان
mexica-5|Cuauhtémoc|Cuauhtémoc|كواوتيموك|Cuauhtémoc|Cuauhtémoc|كواوتيموك
mughals-1|field guns|canons|المدافع|field guns|canons de campagne|مدافع ميدانية
mughals-3|Mumtaz|Mumtaz|ممتاز|Mumtaz|Mumtaz|ممتاز
mughals-4|terraces|terrasses|مدرجات|terraces|terrasses|مدرجات
qin-2|writing|écriture|الكتابة|writing|écriture|الكتابة
qin-3|grain|céréales|الحبوب|grain|céréales|الحبوب
qin-4|clay|terre cuite|فخارية|clay|terre cuite|طين
inca-1|Cusco|Cuzco|كوسكو|Cusco|Cuzco|كوسكو
inca-3|gold and silver|or et en argent|الذهب والفضة|gold and silver|or et de l’argent|الذهب والفضة
inca-4|Vilcabamba|Vilcabamba|فيلكابامبا|Vilcabamba|Vilcabamba|فيلكابامبا
waitangi-2|right to govern|droit de gouverner|الحكم|right to govern|droit de gouverner|الحكم
waitangi-4|peaceful|pacifiquement|سلميًا|peaceful|pacifique|سلمي
waitangi-5|petition|pétition|عريضة|petition|pétition|عريضة
normans-2|Norwegian|norvégienne|النرويجي|Norwegian|norvégienne|النرويجي
normans-4|ridge|crête|مرتفع|ridge inland|crête|مرتفع
normans-6|estates|domaines|الضياع|estates|domaines|الضياع
westphalia-1|Thirty Years|Trente Ans|الثلاثين|Thirty Years|Trente Ans|الثلاثين
westphalia-4|Dutch Republic|Provinces-Unies|الجمهورية الهولندية|Dutch Republic|Provinces-Unies|الجمهورية الهولندية
westphalia-6|France and Spain|France et l’Espagne|فرنسا وإسبانيا|France and Spain|France et l’Espagne|فرنسا وإسبانيا
germany-1|refused|refuse|رفض|refused|refus|رفض
germany-3|Prussian|Prusse|بروسيا|Prussia|Prusse|بروسيا
germany-5|Versailles|Versailles|فرساي|Versailles|Versailles|فرساي
venus-2|apparent path|trajectoire apparente|المسار الظاهري|apparent path|trajectoire apparente|المسار الظاهري
venus-4|dark blur|tache sombre|لطخة داكنة|dark blur|tache sombre|لطخة داكنة
venus-5|pictures|clichés|صور|pictures in rapid succession|série rapide de clichés|صور متتابعة
printing-1|pagodas|pagodes|الباغودا|pagodas|pagodes|الباغودا
printing-3|movable metal|métalliques mobiles|معدنية متحرّكة|movable metal|métalliques mobiles|معدنية متحرّكة
printing-6|steam|vapeur|بخارية|steam|vapeur|بخار
independence-2|Asian and African|Asie et d’Afrique|آسيوية وأفريقية|Asia and Africa|Asie et l’Afrique|آسيا وأفريقيا
independence-4|political status|statut politique|وضعها السياسي|political status|statut politique|وضعها السياسي
independence-6|Addis Ababa|Addis-Abeba|أديس أبابا|Addis Ababa|Addis-Abeba|أديس أبابا
volcanoes-1|letters|lettres|رسائل|letters|lettres|رسائل
volcanoes-2|reflected|réfléchissent|عكست|reflected|réfléchi|عكست
volcanoes-3|Java and Sumatra|Java et de Sumatra|جاوة وسومطرة|Java and Sumatra|Java et Sumatra|جاوة وسومطرة
`.trim().split('\n').map(line=>line.trim().split('|'))

test('Source anchors match three distinct stops per journey in all three texts',()=>{
  a.equal(journeys.length,22)
  a.equal(all.length,123)
  a.equal(byId.size,all.length)
  a.equal(anchors.length,66)
  a.equal(new Set(anchors.map(row=>row[0])).size,anchors.length)
  for(const j of journeys) a.equal(anchors.filter(([id])=>j.steps.some(s=>s.id===id)).length,3,j.id)
  for(const [id,...parts] of anchors){
    a.equal(parts.length,6,id)
    const step=byId.get(id)
    a.ok(step && refs[step.ref]?.en && /^Q\d+$/.test(refs[step.ref].qid),id)
    for(let l=0;l<3;l++) a.ok(step.body[l].includes(parts[l]),id+' '+parts[l])
  }
})

test('Bank covers selected stops, has varied positions and one key per item',()=>{
  const rows=load(), counts=[0,0,0,0]
  a.deepEqual(rows.map(r=>r.step),anchors.map(([id])=>id))
  for(const j of journeys){
    const set=rows.filter(q=>j.steps.some(s=>s.id===q.step))
    a.ok(new Set(set.map(r=>r.answer)).size>=2,j.id)
  }
  for(const [i,row] of rows.entries()){
    const {step,answer,options}=row
    a.deepEqual(Object.keys(row).sort(),['answer','explanation','options','prompt','step'])
    a.ok(Number.isInteger(answer)&&answer>=0&&answer<4,step)
    counts[answer]++
    a.equal(options.length,4,step)
    for(let l=0;l<3;l++){
      const choices=options.map(o=>o[l].toLowerCase())
      const key=anchors[i][4+l].toLowerCase()
      a.equal(new Set(choices).size,4,step)
      a.deepEqual(choices.map(x=>x.includes(key)),choices.map((x,k)=>k===answer),step+' '+key)
      a.ok(!row.prompt[l].toLowerCase().includes(choices[answer]),step+' gives the answer')
    }
  }
  console.log('Answer counts',counts)
  a.ok(Math.max(...counts)-Math.min(...counts)<=2)
})

test('All prompts, options and explanations are clean, concise and numerically aligned',()=>{
  const rows=load()
  for(let l=0;l<3;l++) a.equal(new Set(rows.map(q=>q.prompt[l])).size,rows.length)
  for(const {step,prompt,options,explanation} of rows){
    for(const parts of [prompt,...options,explanation]){
      a.equal(parts.length,3,step)
      const limit=parts===prompt?150:(parts===explanation?230:85)
      for(const [l,s] of parts.entries()){
        a.ok(typeof s==='string'&&s===s.trim()&&s.length>=2&&s.length<=limit,step+' '+s)
        a.ok(s===s.normalize('NFC')&&!/[<>|:;]|\s{2}|[\p{Cc}\p{Cf}�]/u.test(s),step+' '+s)
        a.ok(l===2?/\p{Script=Arabic}/u.test(s):/\p{Script=Latin}/u.test(s),step+' '+s)
        a.deepEqual(s.match(/\d+/g)||[],parts[0].match(/\d+/g)||[],step+' '+s)
      }
    }
    a.match(prompt[0],/\?$/)
    a.match(prompt[1],/\s\?$/)
    a.match(prompt[2],/؟$/)
    for(const s of explanation) a.match(s,/\.$/)
  }
})

test('Years refer to the selected stop or a documented detail of its narrative',()=>{
  const additional = {
    'greatwar-2':[1916],     // January withdrawal
    'greatwar-4':[1918],     // March treaty
    'normans-6':[1086],      // survey following the 1085 commission
    'westphalia-6':[1659],   // end of the separate war
    'germany-1':[1849],      // crown offered the following year
    'volcanoes-2':[1816],    // year after Tambora
    'independence-4':[1514], // resolution number
    'napoleon-1':[18],       // Brumaire
    'greatwar-5':[11],       // November
    'mexica-5':[13],         // August
    'printing-6':[29],       // November
    'independence-2':[29],   // delegations
    'independence-6':[32]    // founding states
  }
  for(const {step,prompt,options,explanation} of load()){
    const source=byId.get(step)
    const numbers=[prompt,...options,explanation].flatMap(arr=>arr[0].match(/\d+/g)||[]).map(Number)
    const allowed=[Math.abs(source.y),...(additional[step]||[])]
    for(const n of numbers) a.ok(allowed.includes(n),step+' '+n)
    for(const n of additional[step]||[]) a.ok(numbers.includes(n),step+' '+n)
    if(source.y<0 && numbers.length) {
      a.match(prompt[0],/BCE/)
      a.match(prompt[1],/av\. J\.-C\./)
      a.match(prompt[2],/ق\.م\./)
    }
  }
})
