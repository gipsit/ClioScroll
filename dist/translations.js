function pairs(lines) {
  return Object.fromEntries(
    lines
      .trim()
      .split("\n")
      .map((line) => {
        let [key, ...values] = line.split("|");
        return [key, values];
      }),
  );
}
var messages = pairs(`
Language|Langue|اللغة
Search places…|Chercher un lieu…|ابحث عن مكان…
World History Atlas|Atlas historique du monde|أطلس تاريخ العالم
ClioScroll home|Accueil de ClioScroll|الصفحة الرئيسية
Search places and empires|Rechercher des lieux et des empires|البحث عن الأماكن والإمبراطوريات
Search countries, empires, cities…|Rechercher un pays, un empire, une ville…|ابحث عن بلد أو إمبراطورية أو مدينة…
Layers|Calques|الطبقات
About|À propos|حول الأطلس
Map source and accuracy|Source et précision de la carte|مصدر الخريطة ودقتها
Map sources and accuracy|Sources et précision de la carte|مصادر الخريطة ودقتها
Historical world map. Use arrow keys to pan, plus and minus to zoom, or search to select places.|Carte historique du monde. Utilisez les flèches pour déplacer la carte, + et − pour zoomer ou la recherche pour sélectionner un lieu.|خريطة تاريخية للعالم. استخدم الأسهم للتنقل وعلامتي الجمع والطرح للتكبير والتصغير، أو ابحث عن مكان.
Map layers|Calques de la carte|طبقات الخريطة
Political borders|Frontières politiques|الحدود السياسية
Territory names|Noms des territoires|أسماء الأقاليم
Cities on zoom|Villes au zoom|إظهار المدن عند التكبير
Terrain relief|Relief|التضاريس
Coordinate grid|Grille de coordonnées|شبكة الإحداثيات
Zoom in|Zoom avant|تكبير
Zoom out|Zoom arrière|تصغير
Fit world|Afficher le monde entier|عرض العالم كاملًا
Toggle fullscreen|Basculer en plein écran|تبديل وضع ملء الشاشة
Fullscreen is unavailable in this browser.|Le plein écran est indisponible dans ce navigateur.|وضع ملء الشاشة غير متاح في هذا المتصفح.
Close place|Fermer la fiche|إغلاق بطاقة المكان
Close image|Fermer l’image|إغلاق الصورة
Close|Fermer|إغلاق
N|N|ش
Historical timeline|Frise chronologique|الخط الزمني
Play timeline|Lire la chronologie|تشغيل الخط الزمني
Pause timeline|Suspendre la lecture|إيقاف مؤقت
Playback speed|Vitesse de lecture|سرعة التشغيل
Previous map year|Carte précédente|سنة الخريطة السابقة
Next map year|Carte suivante|سنة الخريطة التالية
Go to year|Aller à une année|الانتقال إلى سنة
Year|Année|السنة
Era|Ère|الحقبة
BCE|av. J.-C.|ق.م
CE|apr. J.-C.|م
Show map|Afficher la carte|عرض الخريطة
Choose from 5000 BCE to 2022 CE. Between maps, the last available borders stay visible.|Choisissez une année entre 5000 av. J.-C. et 2022 apr. J.-C. Entre deux cartes, les dernières frontières connues restent visibles.|اختر سنة بين 5000 ق.م و2022 م. بين تاريخي خريطتين، تظهر حدود آخر خريطة متاحة.
The latest map is 2022 CE.|La carte la plus récente date de 2022.|أحدث خريطة تعود إلى عام 2022 م.
Loading {0} map…|Chargement de la carte de {0}…|جارٍ تحميل خريطة {0}…
Selecting {0}…|Sélection de {0}…|جارٍ اختيار {0}…
Borders from {0}|Frontières de {0}|حدود عام {0}
Map unavailable. Select the year again to retry.|Carte indisponible. Sélectionnez à nouveau l’année pour réessayer.|الخريطة غير متاحة. اختر السنة مجددًا لإعادة المحاولة.
No named territory|Territoire sans nom|إقليم بلا اسم
Unnamed area|Zone sans nom|منطقة بلا اسم
City|Ville|مدينة
Region|Région|منطقة
CITY|VILLE|مدينة
TERRITORY|TERRITOIRE|إقليم
No matching place. Try another spelling.|Aucun lieu trouvé. Essayez une autre orthographe.|لم يُعثر على مكان مطابق. جرّب كتابة الاسم بطريقة أخرى.
Map|Carte|الخريطة
Borders|Frontières|الحدود
Old maps|Cartes anciennes|خرائط قديمة
Period images|Images d’époque|صور الحقبة
Historical views|Vues historiques|المشاهد التاريخية
Year match|Même année|السنة مطابقة
Earlier map|Carte antérieure|خريطة أقدم
Date uncertain|Date incertaine|التاريخ غير مؤكد
Approximate period|Période approximative|فترة تقريبية
Earlier context|Époque antérieure|فترة أقدم
Later context|Époque ultérieure|فترة لاحقة
Approximate extent|Étendue approximative|حدود تقريبية
Moderate precision|Précision moyenne|دقة متوسطة
Source classifies borders as legally defined|Frontières juridiquement définies selon la source|تصنّف المصادر هذه الحدود على أنها محددة قانونًا
Uncertain extent · precision unreported|Étendue incertaine · précision inconnue|حدود غير مؤكدة · الدقة غير مذكورة
Generalized boundaries · disputes possible|Tracé simplifié · frontières parfois contestées|حدود مبسطة قد تكون محل نزاع
Modern reference · disputed lines may vary|Référence moderne · tracés contestés variables|مرجع حديث · قد تختلف الحدود المتنازع عليها
No boundary record here|Aucune frontière documentée ici|لا توجد بيانات للحدود هنا
1 January|1er janvier|1 يناير
Enlarge|Agrandir|تكبير
Gold outline|Contour doré|حدود باللون الذهبي
No named boundary at this point|Aucun territoire nommé à cet endroit|لا يوجد إقليم مسمّى في هذه النقطة
Source entry|Nom dans la source|الاسم في المصدر
Modern reconstruction|Reconstitution moderne|إعادة رسم حديثة
World map|Carte du monde|خريطة العالم
Regional map|Carte régionale|خريطة إقليمية
Territory context|Contexte régional|سياق الإقليم
Boundary source|Source des frontières|مصدر الحدود
Resized|Image redimensionnée|صورة معدّلة الحجم
Public domain|Domaine public|الملك العام
{0} map images · {1} period images|Cartes disponibles · {0}  /  Images d’époque · {1}|عدد الخرائط {0} · صور الحقبة {1}
No verified archive map for this place and period.|Aucune carte d’archive vérifiée pour ce lieu et cette période.|لا توجد خريطة أرشيفية موثّقة لهذا المكان وهذه الفترة.
No verified period image for this place and period.|Aucune image vérifiée pour ce lieu et cette période.|لا توجد صورة موثّقة لهذا المكان وهذه الفترة.
Dates refer to the original work or object. Check the caption for later copies.|La date est celle de l’œuvre ou de l’objet d’origine. La légende précise les copies ultérieures.|تشير التواريخ إلى العمل أو القطعة الأصلية. راجع التعليق لمعرفة ما إذا كانت النسخة لاحقة.
No verified image from this exact year. Related material is dated below.|Aucune image vérifiée pour cette année précise. Les dates des documents proches figurent ci-dessous.|لا توجد صورة موثّقة لهذه السنة بالضبط. تظهر تواريخ المواد ذات الصلة أدناه.
Show {0} more|Afficher les {0} autres|عرض المزيد ({0})
Search Wikimedia Commons|Rechercher sur Wikimedia Commons|البحث في ويكيميديا كومنز
External results have not been checked.|Les résultats externes ne sont pas vérifiés.|لم تُراجع النتائج الخارجية.
Political world map|Carte politique du monde|خريطة العالم السياسية
Library of Congress edition, {0}.|Carte conservée à la Bibliothèque du Congrès, {0}.|خريطة من مجموعة مكتبة الكونغرس، {0}.
Date of the work|Date de l’œuvre|تاريخ العمل
Period reference|Référence historique|مرجع الحقبة
{0} falls within {1} on the {2} map.|Sur la carte de {2}, {0} se situe dans le territoire « {1} ».|تقع {0} ضمن إقليم {1} على خريطة {2}.
The map of {0} gives no territory name here.|La carte de {0} ne donne aucun nom à ce territoire.|لا تذكر خريطة {0} اسمًا لهذا الإقليم.
{0} appears on the {1} map.|« {0} » figure sur la carte de {1}.|يظهر اسم {0} على خريطة {1}.
Source grouping|Rattachement selon la source|التصنيف في المصدر
Mapped cities include {0}.|Villes représentées, entre autres · {0}.|من المدن الظاهرة على الخريطة {0}.
This name appears on {0} atlas maps between {1} and {2}. Coverage may be discontinuous.|Ce nom figure sur {0} cartes entre {1} et {2}, avec des interruptions possibles.|يظهر هذا الاسم على {0} خريطة بين {1} و{2}، وقد تكون التغطية متقطعة.
At this location|À cet endroit|في هذا الموقع
Nearby map dates at the marked point|Cartes précédente et suivante au point indiqué|اسم الموقع المحدد على الخريطتين السابقة والتالية
Loading illustrated background…|Chargement du contexte illustré…|جارٍ تحميل المعلومات والصور…
Read on Wikipedia|Lire sur Wikipédia|اقرأ على ويكيبيديا
Background|Contexte|نبذة
General context across periods|Contexte général, toutes périodes confondues|معلومات عامة تشمل عدة فترات
Wikipedia contributors|Contributeurs de Wikipédia|مساهمو ويكيبيديا
Illustration from|Illustration de|صورة من
Date unverified|Date non vérifiée|تاريخ غير موثّق
General context|Contexte général|سياق عام
Image credit and license|Crédit et licence de l’image|مصدر الصورة وترخيصها
Online background unavailable. The dated map is still available.|Contexte en ligne indisponible. La carte datée reste accessible.|المعلومات عبر الإنترنت غير متاحة حاليًا. لا تزال الخريطة المؤرخة متاحة.
Later view|Vue ultérieure|منظر لاحق
Later view or illustration.|Vue ou illustration postérieure.|منظر أو رسم من فترة لاحقة.
English source|Source en anglais|مصدر باللغة الإنجليزية
Data credits|Crédits des données|مصادر البيانات
NORTH ATLANTIC|ATLANTIQUE NORD|شمال الأطلسي
SOUTH ATLANTIC|ATLANTIQUE SUD|جنوب الأطلسي
PACIFIC OCEAN|OCÉAN PACIFIQUE|المحيط الهادئ
INDIAN OCEAN|OCÉAN INDIEN|المحيط الهندي
ARCTIC OCEAN|OCÉAN ARCTIQUE|المحيط المتجمد الشمالي
guide0|Le monde au fil du temps|العالم عبر الزمن
guide1|Déplacez la carte et zoomez pour voir les villes. Sélectionnez une région ou une ville pour découvrir son histoire. Appuyez sur / pour chercher à travers les époques.|حرّك الخريطة وكبّرها لرؤية المدن. اختر منطقة أو مدينة لاستكشاف تاريخها. اضغط على / للبحث عبر العصور.
guide2|Faites glisser le curseur ou cliquez sur l’année pour saisir une date. La lecture parcourt les cartes disponibles. Les siècles récents occupent plus d’espace. Il n’y a pas d’année zéro.|اسحب المؤشر أو اختر السنة لإدخال تاريخ. ينتقل التشغيل بين الخرائط المتاحة. تشغل القرون الأخيرة مساحة أكبر على الخط الزمني. لا توجد سنة صفر.
guide3|Quelle est la précision des cartes ?|ما مدى دقة الخرائط؟
guide4|L’atlas contient 176 cartes datées et couvre chaque année de 1886 à 2019. Une année identique indique la date de la source. Les frontières peuvent être simplifiées, contestées ou changer dans l’année. Entre deux dates, la carte antérieure reste affichée.|يضم الأطلس 176 خريطة مؤرخة، منها خريطة لكل سنة من 1886 إلى 2019. تطابق السنة يخص تاريخ المصدر فقط. قد تكون الحدود مبسطة أو متنازعًا عليها أو تتغير خلال السنة. عند غياب البيانات تظهر آخر خريطة سابقة.
guide5|Historical Basemaps indique parfois un niveau de précision. CShapes utilise les frontières du 1er janvier et des noms normalisés, parfois modernes. Un changement de source peut modifier le tracé sans changement politique.|يحدد Historical Basemaps درجة الدقة عند توفرها. يعتمد CShapes حدود الأول من يناير وأسماء موحّدة قد تكون حديثة. قد يختلف الرسم عند تبدّل المصدر دون تغيّر السيطرة السياسية.
guide6|Les fiches présentent les frontières, les cartes anciennes et les images d’époque. Vérifiez les dates et les sources. Une photo peut être bien plus récente que l’objet. Les cartes anciennes reflètent les connaissances et les revendications de leurs auteurs.|تعرض بطاقة المكان الحدود والخرائط القديمة وصور الحقبة. راجع التاريخ والمصدر، فقد تكون الصورة أحدث بكثير من القطعة المصوّرة. تعكس الخرائط القديمة معارف رساميها وادعاءاتهم.
guide7|Lire la carte|قراءة الخريطة
guide8|Les couleurs distinguent les territoires. Les contours peuvent représenter des peuples, des cultures, des revendications coloniales ou des États. Le gris signale une zone sans nom. Les frontières contestées suivent les conventions des sources. Le relief est moderne.|تميّز الألوان الأقاليم، وقد تمثل الحدود شعوبًا أو مناطق ثقافية أو مطالب استعمارية أو دولًا. يشير الرمادي إلى المناطق غير المسمّاة. تتبع الحدود المتنازع عليها اصطلاحات المصدر. التضاريس حديثة.
guide9|Les villes et leurs dates sont une sélection approximative. Une zone sans ville indiquée pouvait être habitée. Certaines appellations et sources restent dans leur langue d’origine.|المدن المعروضة وتواريخها مختارة وتقريبية. غياب مدينة عن الخريطة لا يعني أن المنطقة لم تكن مأهولة. تبقى بعض الأسماء والمصادر بلغتها الأصلية.
guide10|Sources et réutilisation|المصادر وإعادة الاستخدام
guide11|124 cartes annuelles adaptées de {0}, Schvitz, Rüegger, Girardin, Cederman, Weidmann et Gleditsch (2022). Données de janvier, coordonnées arrondies et certains noms modifiés. Licence {1}. {2}.|اقتبسنا 124 خريطة سنوية من {0}، إعداد Schvitz وRüegger وGirardin وCederman وWeidmann وGleditsch عام 2022. استُخدمت بيانات يناير مع تقريب الإحداثيات وتعديل بعض الأسماء. الترخيص {1}. {2}.
guide12|Frontières historiques adaptées de {0}, par André Ourednik et les contributeurs ({1}). Coordonnées arrondies et noms parfois modifiés. Géographie moderne, villes et relief de {2}, domaine public.|الحدود التاريخية مقتبسة من {0} لأندريه أوريدنيك والمساهمين ({1})، مع تقريب الإحداثيات وتعديل بعض الأسماء. الجغرافيا الحديثة والمدن والتضاريس من {2} ضمن الملك العام.
guide13|L’ouverture d’une fiche peut charger du contenu Wikimedia. Les extraits appartiennent aux contributeurs de Wikipédia sous licence {0}. Les aperçus redimensionnés en WebP conservent leur licence. Les crédits renvoient aux originaux.|قد تُحمّل مواد من ويكيميديا عند فتح بطاقة مكان. مقتطفات ويكيبيديا لمساهمي المقالة بترخيص {0}. تحتفظ صور المعاينة المصغرة بصيغة WebP بتراخيصها الأصلية. تقود روابط المصادر إلى النسخ الأصلية.
`);

// Local content keyed by name and start year, or by gallery file ID.
var localNotes = {
    "Rome|-750": [
      "La Rome primitive s’est développée sur les collines du Tibre. Les récits sur ses rois proviennent surtout d’auteurs romains postérieurs.",
      "نشأت روما على التلال المحاذية لنهر التيبر. وتأتي معظم الروايات عن ملوكها من مؤلفين رومانيين عاشوا في عصور لاحقة.",
    ],
    "Rome|-509": [
      "Rome était le centre d’une république dont les assemblées, les magistrats et le Sénat administraient un territoire en expansion.",
      "كانت روما مركز جمهورية تدير مجالسها وحكّامها ومجلس الشيوخ أراضي متوسعة.",
    ],
    "Rome|-27": [
      "La capitale impériale attirait le blé, les populations et les richesses de toute la Méditerranée. Forums, thermes et aqueducs témoignent de l’ampleur de la vie urbaine.",
      "جذبت العاصمة الإمبراطورية الحبوب والسكان والثروات من أنحاء البحر المتوسط. وتشهد ساحاتها وحمّاماتها وقنواتها المائية على اتساع الحياة الحضرية.",
    ],
    "Rome|756": [
      "Siège de la papauté, Rome a vu ses églises, ses rues et ses places transformées par les pèlerinages et le mécénat pontifical.",
      "كانت روما مقر البابوية، وأسهم الحج ورعاية البابوات للفنون في تشكيل كنائسها وشوارعها وساحاتها.",
    ],
    "Rome|1871": [
      "Capitale du royaume d’Italie, Rome s’est étendue au-delà de son centre historique avec de nouveaux quartiers et bâtiments administratifs.",
      "كانت روما عاصمة مملكة إيطاليا، وامتدت أحياؤها ومبانيها الحكومية إلى ما وراء المركز التاريخي.",
    ],
    "Roman Empire|1": [
      "Ports, routes et capitales provinciales reliaient les provinces méditerranéennes. Sous Trajan, empereur de 98 à 117, Rome étendit son territoire en Dacie.",
      "ربطت الموانئ والطرق وعواصم المقاطعات أقاليم البحر المتوسط. وفي عهد تراجان الذي حكم بين عامي 98 و117، توسعت الإمبراطورية في داقية.",
    ],
    "Roman Empire|117": [
      "Les empereurs s’appuyaient sur les gouverneurs et les élites locales. En 212, Caracalla étendit largement la citoyenneté romaine.",
      "اعتمد الأباطرة على حكام المقاطعات والنخب المحلية. وفي عام 212 وسّع كركلا نطاق المواطنة الرومانية.",
    ],
    "Roman Empire|285": [
      "Le pouvoir impérial se répartissait entre plusieurs cours régionales. Constantinople devint une grande capitale orientale en 330.",
      "توزعت الإدارة الإمبراطورية بين عدة بلاطات إقليمية. وأصبحت القسطنطينية عاصمة شرقية كبرى عام 330.",
    ],
    "Han dynasty|-206": [
      "Les Han gouvernaient par des commanderies et des districts. Après la dynastie Xin, les Han orientaux rétablis régnèrent depuis Luoyang à partir de 25.",
      "حكمت أسرة هان عبر وحدات إدارية ومقاطعات. وبعد حكم أسرة شين، اتخذت هان الشرقية من لويانغ عاصمة عام 25 م.",
    ],
    "Parthian Empire|-247": [
      "Les souverains arsacides reliaient la Mésopotamie au plateau iranien grâce aux dynasties régionales et au commerce à longue distance.",
      "ربط الحكام الأرشاكيون بلاد الرافدين بالهضبة الإيرانية عبر السلالات الإقليمية والتجارة بعيدة المدى.",
    ],
    "Alexandria|-300": [
      "La cour des Ptolémées fit d’Alexandrie un foyer de savoir grec et de commerce maritime.",
      "جعل البلاط البطلمي الإسكندرية مركزًا للعلوم اليونانية والتجارة البحرية.",
    ],
    "Alexandria|-30": [
      "Le port reliait la vallée du Nil aux marchés méditerranéens. Le blé égyptien jouait un rôle essentiel dans le ravitaillement de Rome.",
      "ربط الميناء وادي النيل بأسواق المتوسط، وكان القمح المصري أساسيًا في إمداد روما بالغذاء.",
    ],
    "Athens|-500": [
      "L’Acropole et l’Agora étaient au cœur de la vie civique et religieuse. La participation politique était réservée aux citoyens masculins.",
      "كان الأكروبول والأغورا مركزَي الحياة المدنية والدينية. واقتصرت المشاركة السياسية على المواطنين الذكور.",
    ],
    "Constantinople|330": [
      "La cour impériale et les ports du Bosphore faisaient de la ville un centre politique et commercial de l’Orient romain.",
      "جعل البلاط الإمبراطوري وموانئ البوسفور المدينة مركزًا سياسيًا وتجاريًا في الشرق الروماني.",
    ],
    "Constantinople|1453": [
      "Après 1453, la cour ottomane transforma la ville en y aménageant palais, marchés, fondations caritatives et mosquées impériales.",
      "بعد عام 1453 أعاد البلاط العثماني تشكيل المدينة ببناء القصور والأسواق والمؤسسات الخيرية والجوامع السلطانية.",
    ],
    "Cairo|969": [
      "Les Fatimides fondèrent Le Caire près de villes plus anciennes du Nil. Al-Azhar devint un centre durable d’enseignement.",
      "أسس الفاطميون القاهرة بجوار تجمعات أقدم على النيل. وأصبح الأزهر مركزًا للعلم امتد أثره عبر القرون.",
    ],
    "Cairo|1250": [
      "Le Caire était le centre du pouvoir mamelouk. Le commerce régional soutenait ses marchés et ses fondations religieuses.",
      "كانت القاهرة مركز حكم المماليك، ودعمت التجارة الإقليمية أسواقها وأوقافها الدينية.",
    ],
    "Baghdad|762": [
      "Fondée sur le Tigre comme capitale abbasside, Bagdad devint un centre de traduction, de savoir et de commerce.",
      "تأسست بغداد على نهر دجلة عاصمةً للعباسيين، وأصبحت مركزًا للترجمة والعلم والتجارة.",
    ],
    "Timbuktu|1300": [
      "Le commerce transsaharien entretenait une communauté de savants, d’enseignants et de collectionneurs de manuscrits le long du Niger.",
      "دعمت تجارة الصحراء مجتمعًا من العلماء والمدرسين وجامعي المخطوطات على طول طرق التجارة قرب نهر النيجر.",
    ],
    "Tenochtitlan|1325": [
      "Des chaussées reliaient cette cité insulaire du lac Texcoco au continent. Marchés et tributs approvisionnaient la capitale mexica.",
      "ربطت طرق مرتفعة هذه المدينة الجزرية في بحيرة تيكسكوكو بالبر. واعتمدت عاصمة المكسيكا على الأسواق والإتاوات.",
    ],
    "Inca Empire|1438": [
      "Cusco était au cœur d’un réseau de routes, d’entrepôts et de centres provinciaux qui traversait les Andes.",
      "كانت كوسكو محور شبكة من الطرق والمخازن والمراكز الإقليمية الممتدة عبر جبال الأنديز.",
    ],
    "Aztec Empire|1428": [
      "La Triple Alliance percevait des tributs dans de nombreuses communautés du Mexique central. Tenochtitlan était son principal centre politique.",
      "جمع التحالف الثلاثي الإتاوات من مجتمعات عديدة في وسط المكسيك، وكانت تينوتشتيتلان أكبر مراكزه السياسية.",
    ],
    "Ming Chinese Empire|1368": [
      "Les Ming gouvernaient par une administration impériale. Pékin devint la capitale principale en 1421.",
      "حكمت أسرة مينغ عبر جهاز إداري إمبراطوري، وأصبحت بكين العاصمة الرئيسية عام 1421.",
    ],
    "Beijing|1421": [
      "La cour des Ming gouvernait depuis le palais au centre de Pékin. Portes et salles cérémonielles réglaient l’accès au pouvoir impérial.",
      "حكم بلاط مينغ من مجمع القصور وسط بكين. ونظمت البوابات وقاعات المراسم الوصول إلى البلاط الإمبراطوري.",
    ],
    "Beijing|1644": [
      "Les Qing conservèrent Pékin comme capitale et utilisèrent la Cité interdite pour gouverner et célébrer les rites.",
      "أبقت أسرة تشينغ بكين عاصمة لها، واستخدمت المدينة المحرمة للحكم وإقامة الطقوس.",
    ],
    "Republic of China|1912": [
      "La monarchie Qing prit fin en 1912. La jeune république gouvernait depuis Pékin, tandis que les autorités régionales conservaient un pouvoir important.",
      "انتهى حكم أسرة تشينغ عام 1912. وأدارت الجمهورية الناشئة البلاد من بكين مع احتفاظ السلطات الإقليمية بنفوذ واسع.",
    ],
    "Russian Empire|1721": [
      "Les Romanov régnaient sur un empire multilingue à travers le nord de l’Eurasie. L’administration et l’autonomie variaient beaucoup selon les provinces.",
      "حكمت أسرة رومانوف إمبراطورية متعددة اللغات امتدت شمال أوراسيا. واختلفت إدارة المقاطعات ودرجة استقلالها المحلي.",
    ],
    "Ottoman Empire|1453": [
      "La cour de Constantinople gouvernait des territoires en Europe du Sud-Est, en Asie occidentale et en Afrique du Nord par l’intermédiaire des provinces et des notables locaux.",
      "أدار بلاط القسطنطينية أراضي جنوب شرق أوروبا وغرب آسيا وشمال أفريقيا عبر الولاة والوجهاء المحليين.",
    ],
    "Ottoman Empire|1909": [
      "Le Parlement se réunit de nouveau en 1908. Les guerres balkaniques de 1912–1913 réduisirent les possessions européennes avant l’entrée en guerre de l’Empire fin 1914.",
      "عاد البرلمان إلى الانعقاد عام 1908. وقلّصت حروب البلقان عامي 1912 و1913 أراضي الدولة في أوروبا قبل دخولها الحرب العالمية الأولى أواخر 1914.",
    ],
    "German Empire|1871": [
      "L’Empire réunit les États allemands sous une constitution fédérale en 1871. Berlin était sa capitale et la Prusse son plus grand État.",
      "وحّدت الإمبراطورية الولايات الألمانية بدستور اتحادي عام 1871. وكانت برلين عاصمتها وبروسيا أكبر ولاياتها.",
    ],
    "British Raj|1858": [
      "La domination britannique associait provinces administrées directement et États princiers. Le transfert de la capitale de Calcutta à Delhi fut annoncé en 1911.",
      "جمع الحكم البريطاني بين المقاطعات الخاضعة للإدارة المباشرة والإمارات المحلية. وأُعلن نقل العاصمة من كلكتا إلى دلهي عام 1911.",
    ],
    "British Raj|1912": [
      "Delhi était le siège du gouvernement de l’Inde britannique. Les provinces administrées directement côtoyaient des centaines d’États princiers.",
      "كانت دلهي مقر حكومة الهند البريطانية. وجاورت المقاطعات الخاضعة للإدارة المباشرة مئات الإمارات المحلية.",
    ],
    "Canada|1867": [
      "La Confédération débuta en 1867. L’expansion ferroviaire et la colonisation transformèrent l’Ouest et déplacèrent des communautés autochtones.",
      "بدأ الاتحاد عام 1867. وغيّر توسع السكك الحديدية والاستيطان مناطق الغرب وأدّى إلى تهجير مجتمعات من السكان الأصليين.",
    ],
    "United States|1865": [
      "L’industrie, l’immigration et les réformes urbaines transformaient le pays. La ségrégation raciale et les restrictions du droit de vote persistèrent après la Reconstruction.",
      "غيّر النمو الصناعي والهجرة والإصلاح الحضري البلاد. واستمر الفصل العنصري والقيود على التصويت بعد حقبة إعادة الإعمار.",
    ],
    "France|1871": [
      "La Troisième République gouvernait depuis Paris selon un régime parlementaire et administrait un vaste empire colonial outre-mer.",
      "حكمت الجمهورية الثالثة من باريس بنظام برلماني وأدارت إمبراطورية استعمارية واسعة فيما وراء البحار.",
    ],
    "Brazil|1889": [
      "Une république remplaça la monarchie en 1889. Les élites régionales et les exportations de café pesaient fortement sur la politique nationale.",
      "حلّت الجمهورية محل الملكية عام 1889. وأثّرت النخب الإقليمية وصادرات البن بقوة في السياسة الوطنية.",
    ],
    "Empire of Japan|1912": [
      "L’ère Taishō commença en 1912. Les villes industrielles japonaises s’étendaient et l’empire comprenait Taïwan et la Corée.",
      "بدأ عصر تايشو عام 1912. وتوسعت المدن الصناعية اليابانية فيما ضمت الإمبراطورية تايوان وكوريا.",
    ],
    "London|47": [
      "Un passage sur le fleuve et un port soumis aux marées firent de Londinium un grand centre commercial et administratif de la Bretagne romaine.",
      "أسهم معبر النهر وميناء المد والجزر في جعل لندينيوم مركزًا تجاريًا وإداريًا رئيسيًا في بريطانيا الرومانية.",
    ],
    "London|1837": [
      "Chemins de fer, docks et nouveaux réseaux d’assainissement transformèrent une capitale impériale en pleine expansion.",
      "غيّرت السكك الحديدية والأرصفة وشبكات الصرف الصحي الجديدة العاصمة الإمبراطورية سريعة النمو.",
    ],
    "London|1902": [
      "Londres était un centre administratif, financier et maritime de l’Empire. Les trains électriques reliaient le centre dense aux banlieues en expansion.",
      "كانت لندن مركزًا للإدارة الإمبراطورية والمال والنقل البحري. وربطت القطارات الكهربائية وسط المدينة المكتظ بضواحيها المتوسعة.",
    ],
    "Paris|1871": [
      "Expositions, boulevards et nouveau métro façonnèrent le Paris de la Belle Époque. La Première Guerre mondiale interrompit cette période en 1914.",
      "شكّلت المعارض والجادات والمترو الجديد ملامح باريس في الحقبة الجميلة التي انتهت مع اندلاع الحرب العالمية الأولى عام 1914.",
    ],
    "New York|1898": [
      "Les cinq arrondissements furent réunis en 1898. L’immigration par le port et le métro inauguré en 1904 accompagnèrent l’essor de la métropole.",
      "اتحدت الأحياء الإدارية الخمسة عام 1898. وأسهمت الهجرة عبر الميناء وافتتاح المترو عام 1904 في نمو المدينة.",
    ],
    "Tokyo|1868": [
      "Rebaptisée Tokyo en 1868, Edo devint le siège impérial tandis que le gouvernement Meiji réorganisait les institutions nationales.",
      "تغيّر اسم إيدو إلى طوكيو عام 1868 وأصبحت مقر الإمبراطور، بينما أعادت حكومة ميجي تنظيم مؤسسات البلاد.",
    ],
    "Berlin|1871": [
      "La capitale impériale connut une croissance rapide grâce à l’industrie, au développement ferroviaire et aux migrations.",
      "نمت العاصمة الإمبراطورية بسرعة بفضل الصناعة وبناء السكك الحديدية والهجرة.",
    ],
    "Vienna|1867": [
      "Vienne était une capitale impériale des Habsbourg et le centre politique de la partie autrichienne de la double monarchie.",
      "كانت فيينا عاصمة إمبراطورية لآل هابسبورغ ومركزًا سياسيًا للشطر النمساوي من الملكية المزدوجة.",
    ],
    "Petrograd|1914": [
      "Saint-Pétersbourg prit le nom de Petrograd en 1914. La ville fut un foyer des révolutions de 1917 et resta capitale jusqu’en 1918.",
      "تغيّر اسم سانت بطرسبرغ إلى بتروغراد عام 1914. وكانت المدينة مركزًا لثورات 1917 وظلت العاصمة حتى عام 1918.",
    ],
  },
  localPictures = {
    0: [
      "Carte babylonienne du monde~Tablette d’argile, vers 700–500 av. J.-C. Photographie moderne.",
      "خريطة العالم البابلية~لوح طيني من نحو 700–500 ق.م، في صورة حديثة.",
    ],
    1: [
      "Table de Peutinger, détail~Fac-similé de 1887 d’une copie médiévale d’une carte routière romaine. Datation approximative.",
      "جزء من خريطة بوتنغر~نسخة مطابقة من عام 1887 لمخطوط من العصور الوسطى لخريطة طرق رومانية. تاريخ المخطوط تقريبي.",
    ],
    2: [
      "Mosaïque de Madaba~Mosaïque du VIe siècle, reproduction ultérieure d’un dessin de 1901.",
      "خريطة مادبا الفسيفسائية~فسيفساء من القرن السادس، في نسخة لاحقة لرسم من عام 1901.",
    ],
    3: [
      "Le Maghreb selon al-Idrisi~Copie manuscrite vers 1300 d’une œuvre achevée en 1154.",
      "المغرب في جغرافية الإدريسي~نسخة مخطوطة نحو عام 1300 لعمل اكتمل عام 1154.",
    ],
    4: [
      "Mappemonde de Hereford~Vision médiévale du monde connu vers 1300.",
      "خريطة هيرفورد للعالم~تصوّر للعالم المعروف نحو عام 1300.",
    ],
    6: [
      "Mappemonde de Fra Mauro~Carte vénitienne des années 1450.",
      "خريطة فرا ماورو للعالم~خريطة من البندقية تعود إلى خمسينيات القرن الخامس عشر.",
    ],
    7: [
      "Carte coréenne Kangnido~Copie ultérieure de la carte de 1402.",
      "خريطة كانغنيدو الكورية~نسخة لاحقة لخريطة عام 1402.",
    ],
    8: ["Mappemonde de Waldseemüller", "خريطة فالدسيمولر للعالم"],
    9: [
      "Carte de Piri Reis~Fragment de l’Atlantique conservé, 1513.",
      "خريطة بيري ريس~الجزء الباقي من خريطة الأطلسي، 1513.",
    ],
    11: ["Mappemonde d’Ortelius", "خريطة أورتيليوس للعالم"],
    12: [
      "Planisphère de Cantino~Carte marine portugaise de 1502.",
      "خريطة كانتينو للعالم~خريطة بحرية برتغالية من عام 1502.",
    ],
    14: [
      "Carte composite de l’Empire Ming~Géographie vers 1389. La peinture conservée pourrait être postérieure.",
      "خريطة مركبة لإمبراطورية مينغ~تعكس جغرافية نحو عام 1389. قد تكون اللوحة الباقية أحدث.",
    ],
    15: [
      "Carte maritime de Mao Kun~Publiée en 1628 à partir de voyages antérieurs.",
      "خريطة ماو كون البحرية~نُشرت عام 1628 استنادًا إلى رحلات أقدم.",
    ],
    16: ["Mappemonde de Juan de la Cosa", "خريطة خوان دي لا كوسا للعالم"],
    18: [
      "Frontières européennes en 1914~Bibliothèque nationale du pays de Galles. La date de publication reste incertaine.",
      "حدود أوروبا عام 1914~مكتبة ويلز الوطنية. تاريخ النشر غير مؤكد.",
    ],
    22: [
      "Colonne Trajane~Inaugurée en 113. Photographie moderne.",
      "عمود تراجان~دُشّن عام 113 م. صورة حديثة.",
    ],
    23: [
      "Autel de la Paix~Consacré en 9 av. J.-C. Photographie moderne.",
      "مذبح السلام~دُشّن عام 9 ق.م. صورة حديثة.",
    ],
    24: [
      "Mosaïque d’Alexandre~Pompéi, vers 100 av. J.-C. La scène représente un événement antérieur.",
      "فسيفساء الإسكندر~بومبي، نحو 100 ق.م. يصوّر المشهد حدثًا أقدم.",
    ],
    25: [
      "Portrait de l’Égypte romaine~Peint vers 100–150.",
      "صورة شخصية من مصر الرومانية~رُسمت نحو 100–150 م.",
    ],
    26: [
      "Figurines en terre cuite~Fin du IIIe siècle av. J.-C. Photographie moderne.",
      "تماثيل من الطين المحروق~أواخر القرن الثالث ق.م. صورة حديثة.",
    ],
    27: [
      "Étendard d’Ur~IIIe millénaire av. J.-C. Photographie moderne.",
      "راية أور~الألفية الثالثة ق.م. صورة حديثة.",
    ],
    28: [
      "Buste de Néfertiti~XIVe siècle av. J.-C. Photographie moderne.",
      "تمثال نفرتيتي النصفي~القرن الرابع عشر ق.م. صورة حديثة.",
    ],
    29: [
      "Pierre de Rosette~Décret de 196 av. J.-C. Photographie moderne.",
      "حجر رشيد~مرسوم عام 196 ق.م. صورة حديثة.",
    ],
    30: [
      "Stèle d’Hammourabi~XVIIIe siècle av. J.-C. Photographie moderne.",
      "مسلة حمورابي~القرن الثامن عشر ق.م. صورة حديثة.",
    ],
    31: [
      "Cylindre de Cyrus~VIe siècle av. J.-C. Photographie moderne.",
      "أسطوانة قورش~القرن السادس ق.م. صورة حديثة.",
    ],
    32: [
      "Détail de la tapisserie de Bayeux~Broderie de la fin du XIe siècle sur la conquête normande.",
      "جزء من نسيج بايو~تطريز من أواخر القرن الحادي عشر يصوّر الفتح النورماني.",
    ],
    33: [
      "Page enluminée du Livre de Kells~Vers 800.",
      "صفحة مزخرفة من كتاب كيلز~نحو عام 800 م.",
    ],
    34: [
      "Au bord de la rivière, porte de la ville~Peinture des Song du Nord traditionnellement attribuée à Zhang Zeduan.",
      "على ضفاف النهر، بوابة المدينة~لوحة من عهد سونغ الشمالية تُنسب تقليديًا إلى تشانغ زيدوان.",
    ],
    36: [
      "Rouleau du Dit du Genji~Vers 1130.",
      "لفافة حكاية غنجي~نحو عام 1130.",
    ],
    37: [
      "La Grande Vague de Kanagawa~Estampe sur bois, vers 1831.",
      "الموجة الكبيرة قبالة كاناغاوا~طبعة خشبية من نحو عام 1831.",
    ],
    38: ["La Joconde", "الموناليزا"],
    39: [
      "L’École d’Athènes~Fresque du Vatican, 1509–1511.",
      "مدرسة أثينا~جدارية في الفاتيكان، 1509–1511.",
    ],
    40: ["La Ronde de nuit", "دورية الليل"],
    41: ["Les Ménines", "الوصيفات"],
    42: [
      "La Liberté guidant le peuple~La révolution de Juillet, 1830.",
      "الحرية تقود الشعب~ثورة يوليو عام 1830.",
    ],
    43: [
      "Le Sacre de Napoléon~Peint en 1805–1807, après la cérémonie de 1804.",
      "تتويج نابليون~رُسمت بين 1805 و1807 لتصوير مراسم عام 1804.",
    ],
    45: ["La Charrette de foin", "عربة القش"],
    46: [
      "Impression, soleil levant~Port du Havre, 1872.",
      "انطباع، شروق الشمس~ميناء لوهافر، 1872.",
    ],
    47: [
      "La Nuit étoilée~Peinte à Saint-Rémy en 1889.",
      "ليلة النجوم~رُسمت في سان ريمي عام 1889.",
    ],
    48: ["Le Quatrième État", "الطبقة الرابعة"],
    49: [
      "Mère migrante~Nipomo, Californie, mars 1936.",
      "أم مهاجرة~نيبومو، كاليفورنيا، مارس 1936.",
    ],
    50: [
      "Lever de Terre~Photographie d’Apollo 8, décembre 1968.",
      "شروق الأرض~صورة من رحلة أبولو 8، ديسمبر 1968.",
    ],
    51: [
      "La Bille bleue~Photographie d’Apollo 17, décembre 1972.",
      "الرخامة الزرقاء~صورة من رحلة أبولو 17، ديسمبر 1972.",
    ],
    53: [
      "Pierre du Soleil mexica~Date de sculpture discutée. Photographie moderne.",
      "حجر الشمس الأزتكي~تاريخ النحت محل خلاف. صورة حديثة.",
    ],
    54: [
      "Codex Mendoza~Manuscrit colonial évoquant la capitale mexica.",
      "مخطوطة مندوزا~مخطوطة من الحقبة الاستعمارية تصف عاصمة المكسيكا.",
    ],
    55: [
      "Mansa Moussa dans l’Atlas catalan~Représentation européenne de 1375, après son règne.",
      "منسا موسى في الأطلس الكتالوني~تصوير أوروبي عام 1375 بعد انتهاء حكمه.",
    ],
    57: ["Les Ambassadeurs", "السفيران"],
    58: [
      "La Bataille de San Romano~Peinture du XVe siècle représentant la bataille de 1432.",
      "معركة سان رومانو~لوحة من القرن الخامس عشر تصوّر معركة عام 1432.",
    ],
    59: ["Les Époux Arnolfini", "صورة الزوجين أرنولفيني"],
    60: [
      "Le Dernier Voyage du Téméraire~Scène sur la Tamise, 1839.",
      "الرحلة الأخيرة للسفينة تيميرير~مشهد على نهر التايمز، 1839.",
    ],
    61: ["Le Marché aux chevaux", "سوق الخيل"],
    62: [
      "Un dimanche après-midi à l’île de la Grande Jatte",
      "بعد ظهر يوم أحد في جزيرة لا غراند جات",
    ],
    63: [
      "Boulevard du Temple~Daguerréotype parisien, vers 1838.",
      "جادة المعبد~صورة داجيرية لباريس نحو عام 1838.",
    ],
    65: ["Mappemonde de Petrini", "خريطة بيتريني للعالم"],
    66: ["Mappemonde de Milner", "خريطة ميلنر للعالم"],
    67: ["Mappemonde de Cruchley", "خريطة كروتشلي للعالم"],
    68: [
      "Carte politique du monde de Stanford",
      "خريطة ستانفورد السياسية للعالم",
    ],
    69: ["Mappemonde Larousse", "خريطة لاروس للعالم"],
    70: [
      "La nouvelle Europe de Bartholomew~L’Europe après les traités de Paris. Le titre indique 1920.",
      "أوروبا الجديدة لبارثولوميو~أوروبا بعد معاهدات باريس. يشير العنوان إلى عام 1920.",
    ],
    71: [
      "Le monde à l’ère de l’aviation~Projection centrée sur Londres, 1945.",
      "العالم في عصر الطيران~إسقاط مركزه لندن، 1945.",
    ],
    72: [
      "Carte polaire du monde~Rand McNally, vers 1945.",
      "خريطة قطبية للعالم~راند مكنالي، نحو عام 1945.",
    ],
    74: [
      "Galeries Lafayette, Paris~Photographie du 18 avril 1914.",
      "غاليري لافاييت، باريس~صورة بتاريخ 18 أبريل 1914.",
    ],
    75: [
      "Réunion pour le droit de vote des femmes à Paris~Rue Montmartre, le 29 mars 1914.",
      "تجمع للمطالبة بحق المرأة في التصويت في باريس~شارع مونمارتر، 29 مارس 1914.",
    ],
    76: [
      "Arrestation d’une suffragette à Londres~Photographie du 21 mai 1914.",
      "اعتقال ناشطة في حركة حق المرأة في التصويت بلندن~صورة بتاريخ 21 مايو 1914.",
    ],
    78: [
      "Foule à Berlin~Le titre indique le 1er août 1914. La date reste incertaine.",
      "حشد في برلين~يشير العنوان إلى 1 أغسطس 1914. التاريخ غير مؤكد.",
    ],
    80: [
      "Le Lusitania à New York~Photographie du port, le 6 mars 1914.",
      "لوسيتانيا في نيويورك~صورة للميناء بتاريخ 6 مارس 1914.",
    ],
    81: [
      "Nicolas II~Portrait photographique daté de 1914 dans le catalogue.",
      "نيقولا الثاني~صورة شخصية مؤرخة في الفهرس بعام 1914.",
    ],
    82: [
      "L’Empire romain en 117~Reconstitution de 2011. Le tracé ne provient pas d’un relevé de l’époque.",
      "الإمبراطورية الرومانية عام 117 م~إعادة رسم من عام 2011، وليست مسحًا للحدود من الحقبة نفسها.",
    ],
    84: [
      "Denier d’argent de Trajan~Monnaie datée de 100 apr. J.-C. Photographie moderne.",
      "دينار فضي لتراجان~عملة مؤرخة بعام 100 م. صورة حديثة.",
    ],
    m0: [
      "Mappemonde de Bartholomew~John Bartholomew & Co., 1914. Bibliothèque publique de Boston.",
      "خريطة بارثولوميو للعالم~شركة جون بارثولوميو، 1914. مكتبة بوسطن العامة.",
    ],
    m2: [
      "La géographie de Ptolémée à Florence~Interprétation de la géographie antique au milieu du XVe siècle.",
      "جغرافية بطليموس في فلورنسا~تصوّر للجغرافيا القديمة من منتصف القرن الخامس عشر.",
    ],
    m4: ["Mappemonde génoise", "خريطة جنوة للعالم"],
    m8: [
      "Globe Hunt–Lenox~Globe en cuivre, vers 1510.",
      "كرة هنت لينوكس الأرضية~كرة نحاسية من نحو عام 1510.",
    ],
    m10: [
      "Ouverture du mur de Berlin~Porte de Brandebourg, 1989.",
      "فتح جدار برلين~بوابة براندنبورغ، 1989.",
    ],
    m12: [
      "La Cène~Peinture murale à Milan, 1495–1498.",
      "العشاء الأخير~جدارية في ميلانو، 1495–1498.",
    ],
    m13: ["Le Cri", "الصرخة"],
    m15: ["La Famille de Charles IV", "عائلة كارلوس الرابع"],
    m16: [
      "Le Grand Incendie de Londres~Représentation vers 1675 de l’incendie de 1666.",
      "حريق لندن الكبير~تصوير لاحق نحو عام 1675 لحريق عام 1666.",
    ],
    m20: [
      "La pesée du cœur~Papyrus de Hounéfer, vers 1275 av. J.-C.",
      "وزن القلب~بردية حونفر، نحو 1275 ق.م.",
    ],
    m23: ["Palette de Narmer~Vers 3100 av. J.-C.", "لوحة نارمر~نحو 3100 ق.م."],
    m24: [
      "Figurine en pierre de l’Indus~IIIe millénaire av. J.-C. Identité incertaine. Photographie moderne.",
      "تمثال حجري من وادي السند~الألفية الثالثة ق.م. الهوية غير مؤكدة. صورة حديثة.",
    ],
    m26: [
      "Un envoyé tibétain à la cour des Tang~Œuvre attribuée à Yan Liben. La version conservée pourrait être une copie.",
      "مبعوث تبتي في بلاط تانغ~عمل منسوب إلى يان ليبن. قد تكون النسخة الباقية لاحقة.",
    ],
    m27: [
      "Les Réjouissances nocturnes de Han Xizai~Copie des Song d’une composition antérieure.",
      "حفلات هان شيزاي الليلية~نسخة من عهد سونغ لعمل أقدم.",
    ],
    m28: [
      "La Cour de Gayumars~Détail du Shahnameh, début du XVIe siècle.",
      "بلاط كيومرث~تفصيل من الشاهنامه، أوائل القرن السادس عشر.",
    ],
    m30: [
      "Le Méandre~Vallée du Connecticut, 1836.",
      "منعطف النهر~وادي كونيتيكت، 1836.",
    ],
  };
