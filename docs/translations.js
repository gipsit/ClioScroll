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
Install and offline maps|Installation et cartes hors ligne|التثبيت والخرائط دون اتصال
Install ClioScroll|Installer ClioScroll|تثبيت ClioScroll
This copy already includes every pack. Keep the extracted folders beside index.html.|Cette copie contient déjà tous les packs. Gardez les dossiers extraits à côté du fichier index.html.|تضم هذه النسخة جميع الحزم. أبقِ المجلدات المستخرجة بجوار ملف index.html.
Installation needs a secure connection and a compatible browser. You can also use the extracted ZIP.|L’installation nécessite une connexion sécurisée et un navigateur compatible. Vous pouvez aussi extraire le fichier ZIP.|يتطلب التثبيت اتصالًا آمنًا ومتصفحًا متوافقًا. يمكنك أيضًا استخدام ملفات ZIP بعد استخراجها.
ClioScroll is installed. Choose what to keep on this device.|ClioScroll est installé. Choisissez les cartes à garder sur cet appareil.|تم تثبيت ClioScroll. اختر ما تريد الاحتفاظ به على هذا الجهاز.
To install, open Share and choose Add to Home Screen if available.|Pour installer l’atlas, ouvrez Partager et choisissez Sur l’écran d’accueil si cette option est disponible.|للتثبيت، افتح قائمة المشاركة واختر «إضافة إلى الشاشة الرئيسية» إذا توفر الخيار.
Look for Install or Add to Home Screen in your browser menu.|Dans le menu du navigateur, cherchez Installer ou Ajouter à l’écran d’accueil.|ابحث في قائمة المتصفح عن خيار «تثبيت» أو «إضافة إلى الشاشة الرئيسية».
Check for updates|Rechercher des mises à jour|البحث عن تحديثات
Repair offline map|Réparer la carte hors ligne|إصلاح الخريطة المحفوظة
1914 map saved · {0} · v{1}|Carte de 1914 enregistrée · {0} · v{1}|حُفظت خريطة 1914 · {0} · الإصدار {1}
The browser removed part of the offline map. Reconnect to repair it.|Le navigateur a effacé une partie de la carte. Reconnectez-vous pour la réparer.|حذف المتصفح جزءًا من الخريطة المحفوظة. اتصل بالإنترنت لإصلاحها.
Preparing the 1914 map for offline use…|Préparation de la carte de 1914 pour une utilisation hors ligne…|يجري إعداد خريطة 1914 للاستخدام دون اتصال…
Allow site storage in this browser to save maps.|Pour enregistrer des cartes, autorisez ce site à stocker des données dans le navigateur.|لحفظ الخرائط، اسمح لهذا الموقع بتخزين البيانات في المتصفح.
Offline maps are unavailable. Check your connection and site storage, then retry.|Cartes hors ligne indisponibles. Vérifiez la connexion et le stockage du site, puis réessayez.|الخرائط المحفوظة غير متاحة. تحقّق من الاتصال ومساحة التخزين المسموح بها للموقع، ثم أعد المحاولة.
Save the packs you need. Each map pack includes point history for its dates. Removing a pack keeps your bookmarks.|Enregistrez les packs de votre choix. Chaque pack de cartes inclut l’historique des points aux dates couvertes. Supprimer un pack conserve vos favoris.|احفظ الحزم التي تحتاج إليها. تضم كل حزمة خرائط تاريخ النقاط في التواريخ التي تغطيها. ستبقى مفضلاتك عند حذف أي حزمة.
Historical Basemaps and Natural Earth|Historical Basemaps et Natural Earth|Historical Basemaps وNatural Earth
Earlier maps and 2022|Cartes historiques et carte de 2022|خرائط تاريخية وخريطة 2022
62 additional historical dates|62 dates historiques supplémentaires|62 تاريخًا إضافيًا
Annual layers · Noncommercial use|Cartes annuelles · Usage non commercial|خرائط سنوية · للاستخدام غير التجاري
Journeys and events|Parcours et événements|الرحلات والأحداث
Stories, quizzes, empires and settlement notes|Récits, quiz, empires et notices des sites|قصص واختبارات وإمبراطوريات ونبذات عن المواقع
Image archive|Archives d’images|أرشيف الصور
Catalog, period images and portraits|Catalogue, images d’époque et portraits|الفهرس وصور الفترات التاريخية والصور الشخصية
Historical map overlays|Cartes anciennes à superposer|خرائط تاريخية للتراكب
Eight aligned scans|Huit cartes numérisées et calées|ثماني خرائط ممسوحة ضوئيًا ومضبوطة الموضع
{0} MB|{0} Mo|{0} م.ب.
Stored version {0}|Version enregistrée {0}|الإصدار المحفوظ {0}
Download|Télécharger|تنزيل
Update|Mettre à jour|تحديث
Repair|Réparer|إصلاح
Remove|Supprimer|حذف
Available offline|Disponible hors ligne|متاح دون اتصال
Some files are missing. Reconnect to repair this pack.|Il manque des fichiers. Reconnectez-vous pour réparer ce pack.|بعض الملفات مفقودة. اتصل بالإنترنت لإصلاح هذه الحزمة.
Update this pack to use it with this atlas.|Mettez ce pack à jour pour l’utiliser avec cet atlas.|حدّث الحزمة لاستخدامها مع هذا الإصدار من الأطلس.
Removing…|Suppression…|جارٍ الحذف…
Saving…|Enregistrement…|جارٍ الحفظ…
Free up storage on this device and retry.|Libérez de l’espace sur cet appareil, puis réessayez.|حرّر مساحة على هذا الجهاز، ثم أعد المحاولة.
Could not save changes. Check your connection and storage or check for updates.|Échec de l’enregistrement. Vérifiez la connexion et l’espace disponible ou recherchez une mise à jour.|تعذّر حفظ التغييرات. تحقّق من الاتصال ومساحة التخزين أو ابحث عن تحديثات.
Update ready. Close all ClioScroll tabs and windows, then reopen the atlas.|Mise à jour prête. Fermez tous les onglets et fenêtres de ClioScroll, puis rouvrez l’atlas.|التحديث جاهز. أغلق جميع نوافذ ClioScroll وعلامات التبويب الخاصة به، ثم أعد فتح الأطلس.
The update failed. Your current version is still available.|La mise à jour a échoué. Votre version actuelle reste disponible.|فشل التحديث. لا يزال الإصدار الحالي متاحًا.
Checking for updates…|Recherche de mises à jour…|جارٍ البحث عن تحديثات…
Preparing an update…|Préparation d’une mise à jour…|جارٍ إعداد تحديث…
The atlas is up to date.|L’atlas est à jour.|الأطلس محدّث.
Could not check for updates. Reconnect and retry.|Vérification impossible. Reconnectez-vous et réessayez.|تعذّر البحث عن تحديثات. اتصل بالإنترنت وأعد المحاولة.
project ZIP|fichier ZIP du projet|ملف المشروع المضغوط بصيغة ZIP
guide17|Wikidata (CC0) et Pleiades (CC BY 3.0) fournissent des noms supplémentaires pour 200 sites. Un nom de lieu moderne peut servir à identifier un site ancien. {0}|توفّر ويكي بيانات (CC0) وPleiades (CC BY 3.0) أسماء إضافية لمئتي موقع. قد يساعد اسم بلدة حديثة في تحديد موقع أثري. {0}
guide18|Consulter l’atlas hors ligne|استخدام الأطلس دون اتصال
guide19|Dans Explorer, ouvrez Installation et cartes hors ligne. L’application web enregistre d’abord la carte de 1914. Ajoutez des packs pour les autres dates, les récits et les images. Le navigateur peut effacer ces fichiers pour libérer de l’espace. Les favoris sont enregistrés séparément. Les articles en ligne nécessitent une connexion.|افتح «التثبيت والخرائط دون اتصال» من قائمة الاستكشاف. يحفظ تطبيق الويب خريطة 1914 أولًا. اختر الحزم الإضافية للتواريخ الأخرى والقصص والصور. قد يحذف المتصفح الملفات لتحرير مساحة. تُحفظ المفضلات بشكل مستقل. تتطلب المقالات على الويب اتصالًا بالإنترنت.
guide20|Pour disposer d’une copie complète, décompressez le {0} et ouvrez <bdi>ClioScroll-main/docs/index.html</bdi>. Dans le ZIP autonome de l’atlas, ouvrez <bdi>index.html</bdi> à la racine.|للحصول على نسخة محلية كاملة، استخرج محتويات {0} وافتح <bdi>ClioScroll-main/docs/index.html</bdi>. في ملف الأطلس المستقل، افتح <bdi>index.html</bdi> في المجلد الرئيسي.
Historical map overlay|Superposer une carte ancienne|تراكب خريطة تاريخية
Fit historical map|Cadrer la carte ancienne|إظهار الخريطة التاريخية كاملة
Remove historical map|Retirer la carte ancienne|إزالة الخريطة التاريخية
Scan opacity|Opacité de la carte ancienne|عتامة الخريطة التاريخية
Show historical map|Afficher la carte ancienne|عرض الخريطة التاريخية
Choose a dated scan|Choisir une carte datée|اختر خريطة مؤرخة
The scan dates from {0}. Changing the timeline moves only the atlas.|La carte ancienne date de {0}. La frise ne change que la date de l’atlas.|تعود الخريطة المطبوعة إلى {0}. يغيّر الشريط الزمني تاريخ الأطلس وحده.
Go to {0}|Aller en {0}|الانتقال إلى {0}
Scan · {0}|Carte · {0}|المطبوعة · {0}
Borders · {0}|Frontières · {0}|الحدود · {0}
Scan unavailable|Carte ancienne indisponible|الخريطة التاريخية غير متاحة
Loading scan…|Chargement de la carte…|جارٍ تحميل الخريطة…
The scan follows the printed grid. Coastlines and settlements may differ from their modern positions. The atlas traces no borders from the scan.|Le calage suit le quadrillage imprimé. Les côtes et les villes peuvent s’écarter de leur position actuelle. Les frontières de l’atlas ne sont pas tirées de cette carte.|جرى ضبط موضع الخريطة وفق شبكتها المطبوعة. قد تختلف مواضع السواحل والمدن عن مواقعها الحالية. لم تُستمدّ حدود الأطلس من هذه الخريطة.
Printed grid · {0} checks|Grille imprimée · {0} points|الشبكة المطبوعة · {0} نقاط تحقق
Landmarks · {0} checks|Repères · {0} points|المعالم · {0} نقاط تحقق
{0} km RMS|{0} km d’écart quadratique moyen|{0} كم جذر متوسط مربعات الخطأ
Root mean square errors apply only to the samples. Grid checks use separate intersections. Landmark checks use modern coordinates.|L’écart quadratique moyen vaut uniquement pour l’échantillon. Les contrôles utilisent des intersections exclues du calage et les coordonnées actuelles des repères.|ينطبق جذر متوسط مربعات الخطأ على العيّنات فقط. استُخدمت تقاطعات مستقلة لفحص الشبكة وإحداثيات حديثة لفحص المعالم.
Transparent areas include cropped margins and masked insets.|Les zones transparentes comprennent des marges rognées et des encarts masqués.|تشمل المساحات الشفافة هوامش مقتصّة وخرائط فرعية محجوبة.
Aligned and cropped|Carte calée et recadrée|ضبط الموضع وقصّ الهوامش
Arabian Peninsula|Péninsule Arabique|شبه الجزيرة العربية
Eastern United States|Est des États-Unis|شرق الولايات المتحدة
Korea and Japan|Corée et Japon|كوريا واليابان
Australia, New Zealand and New Guinea|Australie, Nouvelle-Zélande et Nouvelle-Guinée|أستراليا ونيوزيلندا وغينيا الجديدة
France|France|فرنسا
World · 58° S to 77° N|Monde · de 58° S à 77° N|العالم · من 58° جنوبًا إلى 77° شمالًا
Two longitude scales are 20° apart. The upper scale is read from Paris, converted eastward by 2.33722917°. The lower numbers correspond to Ferro, despite the printed header above the other scale.|Les deux graduations de longitude diffèrent de 20°. L’échelle du haut part de Paris, avec un décalage de 2,33722917° vers l’est. Les chiffres du bas correspondent au méridien de l’île de Fer, malgré la mention imprimée au-dessus de l’autre échelle.|يفصل بين تدريجَي خطوط الطول 20°. يبدأ التدريج الأعلى من باريس مع إزاحة قدرها 2٫33722917° شرقًا. تتوافق الأرقام السفلى مع خط زوال جزيرة فيرو رغم العنوان المطبوع فوق التدريج الآخر.
The separately scaled Sierra Leone inset and a cropped title are masked. Cape Town is checked at the Dutch fort on Table Bay.|Le carton de la Sierra Leone, à une autre échelle, et le titre tronqué sont masqués. Le fort néerlandais de la baie de la Table sert de repère pour Le Cap.|حُجبت خريطة سيراليون الفرعية ذات المقياس المختلف وعنوان مبتور. استُخدم الحصن الهولندي في خليج تيبل للتحقق من موضع كيب تاون.
Buenos Ayres uses the coastal label leader, with no clear circular dot. Rio de Janeiro is marked S. Sebastian on the bay.|Pour Buenos Ayres, le trait reliant le nom à la côte remplace un point peu lisible. Rio de Janeiro porte le nom de S. Sebastian dans la baie.|استُخدم الخط الواصل بين اسم بوينس آيرس والساحل لعدم وضوح النقطة الدائرية. يظهر اسم ريو دي جانيرو على الخليج بصيغة S. Sebastian.
Tokyo appears as Jedo, Kyoto as Meaco. Seoul uses the provincial capital symbol below King Ki Tao.|Tokyo figure sous le nom de Jedo et Kyoto sous celui de Meaco. Le symbole de capitale provinciale sous King Ki Tao indique Séoul.|تظهر طوكيو باسم Jedo وكيوتو باسم Meaco. يشير رمز عاصمة المقاطعة تحت King Ki Tao إلى سيول.
Cape Leeuwin and East Cape are compared against modern lighthouse coordinates. South East Cape is in Tasmania.|Les caps Leeuwin et Est sont comparés aux coordonnées actuelles de leurs phares. Le cap du Sud-Est se trouve en Tasmanie.|قورنت مواقع رأسي ليوين وإيست بالإحداثيات الحديثة لمنارتيهما. يقع رأس ساوث إيست في تسمانيا.
The partial title along the northeast edge is masked.|Le titre incomplet sur le bord nord-est est masqué.|حُجب العنوان المبتور على الحافة الشمالية الشرقية.
The original Mercator chart wraps at 60° east. The printed map edges can leave a fine join there. Polar areas outside 58° S to 77° N have no coverage.|Les bords de la carte originale en projection de Mercator se rejoignent à 60° est. Une mince ligne peut y rester visible. La carte s’arrête à 58° sud et à 77° nord.|تلتقي حافتا خريطة مركاتور الأصلية عند خط طول 60° شرقًا. قد يظهر خط رفيع عند الوصلة. تنتهي التغطية عند 58° جنوبًا و77° شمالًا.
Journeys and empires|Parcours et empires|رحلات وإمبراطوريات
Stop {0} of {1}|Étape {0} sur {1}|المحطة {0} من {1}
Follow 22 journeys at your own pace, try a quiz or explore 32 historical profiles.|Suivez 22 parcours à votre rythme, répondez à un quiz ou découvrez 32 États et empires.|تنقّل بين 22 رحلة بالوتيرة التي تناسبك، أو اختبر معلوماتك، أو تعرّف إلى 32 دولة وإمبراطورية.
Browse journeys|Découvrir les parcours|تصفّح الرحلات
Surprise me|Au hasard|رحلة عشوائية
Empires through time|Les empires au fil du temps|الإمبراطوريات عبر الزمن
Resume {0}|Reprendre « {0} »|متابعة «{0}»
Journey stops|Étapes du parcours|محطات الرحلة
Guided journeys|Parcours guidés|رحلات إرشادية
{0} stops|{0} étapes|{0} محطات
Historical profile|Fiche historique|ملف تاريخي
Empire, capital or ruler|Empire, capitale ou souverain|إمبراطورية أو عاصمة أو حاكم
Journey, place or year|Parcours, lieu ou année|رحلة أو مكان أو سنة
Each marker locates the place or region described.|Chaque repère situe le lieu ou la région évoquée.|تحدّد كل علامة المكان أو المنطقة التي تتناولها الرواية.
Exit journey|Quitter le parcours|مغادرة الرحلة
Event details|Détails de l’événement|تفاصيل الحدث
Locate stop|Recentrer la carte|تحديد موقع المحطة
Read more|Lire la suite|تابع القراءة
Journey account|Récit de l’étape|رواية المحطة
Back to top|Revenir en haut|العودة إلى الأعلى
Previous stop|Étape précédente|المحطة السابقة
Next stop|Étape suivante|المحطة التالية
Quiz|Quiz|اختبار
Profile · {0}|Fiche · {0}|ملف · {0}
Nearby in time · {0}|À la même époque · {0}|فترة قريبة · {0}
Follow this journey|Suivre ce parcours|متابعة هذه الرحلة
Mapped area · 0 to {0} km²|Superficie cartographiée · de 0 à {0} km²|المساحة المرسومة · من 0 إلى {0} كم²
Profile year|Année de la fiche|سنة العرض
Hatching marks years without observations.|Les hachures indiquent les années sans données.|تشير الخطوط المائلة إلى سنوات لا تتوفر لها بيانات.
Capitals and seats|Capitales et sièges du pouvoir|العواصم ومقار الحكم
Rulers and leaders|Souverains et dirigeants|الحكام والقادة
Wars and conflicts|Guerres et conflits|الحروب والنزاعات
Related states before|États antérieurs liés|دول سابقة ذات صلة
Later states and associations|États et associations ultérieurs|دول وتجمّعات لاحقة
Itinerant court. No single capital.|Cour itinérante, sans capitale unique.|بلاط متنقّل بلا عاصمة واحدة.
People and places|Personnages et lieux|شخصيات وأماكن
Selected examples span different periods. The links do not establish legal succession.|Ces exemples relèvent de différentes époques. Ces liens ne prouvent aucune succession juridique.|تنتمي هذه الأمثلة إلى فترات مختلفة. ولا تثبت الروابط خلافة قانونية.
Evidence for the proposed site|Sources sur le site proposé|الأدلة على الموقع المقترح
Related profiles|Fiches associées|ملفات ذات صلة
Selected intervals. Outlines simplified and rounded to 0.01°. Areas come from the source.|Intervalles choisis. Contours simplifiés et arrondis à 0,01°. Les superficies proviennent de la source.|فترات مختارة. بُسّطت الحدود وقُرّبت الإحداثيات إلى 0.01 درجة. والمساحات من المصدر.
No observation|Aucune donnée|لا توجد بيانات
Open atlas · {0}|Ouvrir l’atlas · {0}|فتح الأطلس · {0}
Atlas borders · {0}|Frontières de l’atlas · {0}|حدود الأطلس · {0}
Mapped components|Territoires représentés|الأقاليم المرسومة
This series covers selected dependencies of the British Empire.|Cette série ne couvre que certaines dépendances de l’Empire britannique.|تقتصر هذه السلسلة على أقاليم مختارة كانت تابعة للإمبراطورية البريطانية.
Mapped areas may cover only part of the territory. The first and last records do not establish when a state began or ended.|Les superficies peuvent ne couvrir qu’une partie du territoire. Les dates extrêmes de la série ne suffisent pas à dater la naissance ou la disparition d’un État.|قد تقتصر المساحات المرسومة على جزء من الإقليم. ولا يحدّد أول سجل وآخره تاريخ قيام الدولة أو زوالها.
The atlas year {0} falls outside this series.|L’année de l’atlas ({0}) est hors de cette série.|تقع سنة الأطلس ({0}) خارج نطاق هذه السلسلة.
No outline or area is available for this interval.|Aucun contour ni aucune superficie pour cet intervalle.|لا تتوفر حدود أو مساحة لهذه الفترة.
Coastline unavailable. Retry|Littoral indisponible. Réessayer|خط الساحل غير متاح. إعادة المحاولة
Fit each outline|Ajuster à chaque contour|ملاءمة العرض لكل حدود
Modern coastline for orientation. Turn off fitting to keep the same scale.|Le littoral actuel sert de repère. Désactivez l’ajustement pour garder la même échelle.|يظهر الساحل الحديث للاستدلال. أوقف الملاءمة لتثبيت المقياس.
Previous interval|Intervalle précédent|الفترة السابقة
Source interval|Intervalle de la source|الفترة في المصدر
Next interval|Intervalle suivant|الفترة التالية
Back to journey|Retour au parcours|العودة إلى الرحلة
Back to map|Retour à la carte|العودة إلى الخريطة
Profile link|Lien vers la fiche|رابط الملف
Journey quiz|Quiz du parcours|اختبار الرحلة
Score · {0} of {1}|Score · {0} sur {1}|النتيجة · {0} من {1}
Revisit a stop to read its account and sources.|Revenez à une étape pour lire le récit et ses sources.|عُد إلى إحدى المحطات لقراءة الرواية ومصادرها.
Try again|Recommencer|المحاولة من جديد
Correct|Bonne réponse|إجابة صحيحة
Incorrect|Réponse incorrecte|إجابة غير صحيحة
Incorrect. The correct answer is “{0}”.|Réponse incorrecte. Il fallait choisir « {0} ».|إجابة غير صحيحة. الإجابة الصحيحة هي «{0}».
Read the stop · {0}|Relire l’étape · {0}|قراءة المحطة · {0}
See score|Voir le score|عرض النتيجة
Next question|Question suivante|السؤال التالي
Question {0} of {1}|Question {0} sur {1}|السؤال {0} من {1}
This is a reconstruction. Some names come from later periods. The lines do not establish jurisdiction.|Cette carte est une reconstitution. Certains noms sont postérieurs à la période représentée. Le tracé ne détermine aucune juridiction.|هذه الخريطة إعادة رسم تاريخية. تعود بعض الأسماء إلى فترات لاحقة. ولا تثبت الخطوط حقّ الولاية على الأراضي.
Archive for {0}|Archives de {0}|أرشيف عام {0}
Events and battles|Événements et batailles|الأحداث والمعارك
Read featured accounts or find battles and earthquakes across the timeline.|Lisez les récits à la une ou recherchez des batailles et des séismes au fil du temps.|اقرأ الروايات المختارة أو ابحث عن المعارك والزلازل عبر الزمن.
Browse all events|Parcourir les événements|تصفّح كل الأحداث
Event, place or participant|Événement, lieu ou participant|الحدث أو المكان أو المشارك
Geographic filters use broad, overlapping areas. Coverage varies by date and region.|Les filtres géographiques couvrent de vastes zones qui se chevauchent. La couverture varie selon l’époque et la région.|تشمل التصفية الجغرافية مناطق واسعة ومتداخلة. تختلف التغطية حسب التاريخ والمنطقة.
Event markers|Repères des événements|علامات الأحداث
Mark events on the map|Situer les événements sur la carte|إظهار الأحداث على الخريطة
Markers follow the timeline year, category and region. Text and date filters narrow the list only.|Les repères suivent l’année de la frise, la catégorie et la région. La recherche et les dates filtrent uniquement la liste.|تتبع العلامات سنة الخط الزمني والفئة والمنطقة. ينطبق البحث ونطاق التاريخ على القائمة فقط.
Events unavailable. Retry|Événements indisponibles. Réessayer|الأحداث غير متاحة. أعد المحاولة
Events unavailable. Retry on the map before exporting.|Événements indisponibles. Réessayez sur la carte avant l’exportation.|الأحداث غير متاحة. أعد المحاولة على الخريطة قبل التصدير.
Events in {0}|Événements en {0}|أحداث عام {0}
{0} events|{0} événements|عدد الأحداث {0}
All events|Tous les événements|كل الأحداث
Featured accounts|Récits à la une|روايات مختارة
Featured|À la une|مختار
Battles|Batailles|المعارك
War and conflict|Guerres et conflits|الحروب والنزاعات
Empires|Empires|الإمبراطوريات
Politics|Politique|السياسة
Society and culture|Société et culture|المجتمع والثقافة
Exploration|Exploration|الاستكشاف
Science|Sciences|العلوم
Natural hazards|Risques naturels|الأخطار الطبيعية
Earthquakes|Séismes|الزلازل
Americas|Amériques|الأمريكتان
Pacific and Oceania|Pacifique et Océanie|المحيط الهادئ وأوقيانوسيا
Earthquake · {0}|Séisme · {0}|زلزال · {0}
Catalog magnitude {0}|Magnitude répertoriée de {0}|مقدار الزلزال حسب الفهرس {0}
Editorial references|Sources du récit|مراجع الرواية
Conflict|Conflit|النزاع
Outcome|Issue de la bataille|نتيجة المعركة
Supporting evidence|Source du récit|المصدر
No separate outcome is documented here.|Aucune conclusion distincte n’est documentée ici.|لا تتوفر هنا نتيجة موثّقة مستقلة.
Recorded participants|Participants recensés|المشاركون المسجّلون
Wikidata lists some participants. The order does not identify opposing sides.|Wikidata recense une partie des participants. L’ordre des noms ne distingue pas les camps.|تسرد ويكي بيانات بعض المشاركين. لا يدلّ ترتيب الأسماء على أطراف النزاع.
No participant list is available here.|Aucune liste de participants n’est disponible ici.|لا تتوفر هنا قائمة بالمشاركين.
The catalog year can mark the start of a longer conflict.|L’année indiquée peut marquer le début d’un conflit plus long.|قد تشير سنة الفهرس إلى بداية نزاع أطول.
Magnitudes include historical estimates and instrumental measurements on several scales.|Les magnitudes comprennent des estimations historiques et des mesures instrumentales sur différentes échelles.|تشمل مقادير الزلازل تقديرات تاريخية وقياسات بأجهزة وفق مقاييس مختلفة.
NOAA links a tsunami record. Its impact is not assessed here.|La NOAA associe une fiche de tsunami à ce séisme. Ses effets ne sont pas évalués ici.|تربط NOAA هذا الزلزال بسجلّ تسونامي. لا تتضمن هذه الصفحة تقييمًا لأثره.
The locality name comes from the NOAA catalog and may be modern.|Le nom du lieu provient du catalogue de la NOAA et peut être moderne.|يأتي اسم المكان من فهرس NOAA وقد يكون حديثًا.
Back to events|Retour aux événements|العودة إلى الأحداث
Related date|Date associée|تاريخ ذو صلة
Approximate location|Emplacement approximatif|الموقع التقريبي
Period context. The image may depict a different subject.|Contexte d’époque. L’image peut représenter un autre sujet.|صورة لسياق الحقبة. قد تتناول موضوعًا مختلفًا.
Choose a tab to look for dated illustrations.|Choisissez un onglet pour trouver des illustrations datées.|اختر علامة تبويب للبحث عن صور مؤرخة.
Only the original collection is available.|Seule la collection initiale est disponible.|المجموعة الأصلية وحدها متاحة.
Browse the full archive|Parcourir toutes les archives|تصفّح الأرشيف الكامل
Historical archive|Archives historiques|الأرشيف التاريخي
Explore original maps, works of art and objects by date and region.|Découvrez des cartes, des œuvres et des objets par date et par région.|استكشف الخرائط والأعمال الفنية والقطع التاريخية حسب التاريخ والمنطقة.
Title, place, artist or accession|Titre, lieu, artiste ou n° d’inventaire|العنوان أو المكان أو الفنان أو رقم القطعة
All works|Toutes les œuvres|كل الأعمال
All regions|Toutes les régions|كل المناطق
Europe|Europe|أوروبا
Africa|Afrique|إفريقيا
Asia|Asie|آسيا
North America|Amérique du Nord|أمريكا الشمالية
South America|Amérique du Sud|أمريكا الجنوبية
Oceania|Océanie|أوقيانوسيا
World|Monde|العالم
Dates refer to the work or object. Reproductions may be later.|La date est celle de l’œuvre ou de l’objet. La reproduction peut être plus récente.|تعود التواريخ إلى العمل أو القطعة. وقد تكون النسخ أحدث.
Cultural context · findspot unknown here|Contexte culturel · lieu de découverte non indiqué|سياق ثقافي · مكان الاكتشاف غير مبيّن هنا
City view|Vue de ville|منظر للمدينة
Regional context|Contexte régional|سياق إقليمي
The original atlas matched this subject in a nearby period only.|L’atlas d’origine associait ce sujet à une époque proche seulement.|ربط الأطلس الأصلي هذا الموضوع بفترة قريبة فقط.
Local preview · {0} × {1} pixels|Aperçu local · {0} × {1} pixels|معاينة محلية · {0} × {1} بكسل
Category|Catégorie|الفئة
Dates|Dates|التواريخ
All dates|Toutes les dates|كل التواريخ
Date range|Intervalle|نطاق زمني
Reset filters|Effacer les filtres|مسح عوامل التصفية
Previous page|Page précédente|الصفحة السابقة
Next page|Page suivante|الصفحة التالية
Back to Explore|Retour à Explorer|العودة إلى الاستكشاف
{0} of {1}|{0} sur {1}|{0} من {1}
{0} results|{0} résultats|النتائج {0}
{0} events at this marker|{0} événements à ce repère|عدد الأحداث عند هذه العلامة {0}
Choose valid dates in chronological order.|Choisissez des dates valides dans l’ordre chronologique.|اختر تاريخين صالحين بالترتيب الزمني.
No matches. Try a different spelling or reset the filters.|Aucun résultat. Essayez une autre orthographe ou effacez les filtres.|لا توجد نتائج. جرّب تهجئة أخرى أو امسح عوامل التصفية.
Ancient site|Site historique|موقع تاريخي
Editorial reference|Référence de la rédaction|مرجع الملاحظة التحريرية
Boundary evidence|Sources du tracé|مصادر الحدود
Source interval from {0} through {1}. The outline is approximate.|La source couvre la période de {0} à {1} inclus. Le tracé est approximatif.|تمتد فترة المصدر من {0} إلى {1} شاملًا. الحدود تقريبية.
Approximate mapped area of {0} km²|Superficie cartographiée estimée à {0} km²|المساحة التقريبية على الخريطة {0} كم²
Settlement evidence|Traces d’occupation|شواهد الاستيطان
Other names|Autres noms|أسماء أخرى
These names may refer to the modern locality used to identify the site.|Ces noms peuvent désigner la localité actuelle qui sert à situer le site.|قد تشير هذه الأسماء إلى البلدة المعاصرة التي يُعرَف الموقع باسمها.
Evidence for this point spans {0} to {1}. Occupation may have been intermittent.|Les données pour ce point vont de {0} à {1}. L’occupation a pu être intermittente.|تمتد الشواهد في هذه النقطة من {0} إلى {1}. وقد يكون الاستيطان متقطعًا.
Reported position accuracy within {0} m|Précision indiquée dans un rayon de {0} m|دقة الموقع حسب المصدر ضمن نطاق {0} م
Pleiades contributors|Contributeurs de Pleiades|المساهمون في Pleiades
Loading the catalog…|Chargement du catalogue…|جارٍ تحميل الفهرس…
Catalog unavailable.|Catalogue indisponible.|الفهرس غير متاح.
Archive rights|Droits des archives|حقوق الأرشيف
translation counts|statistiques de traduction|إحصاءات الترجمة
Approximate extent · incomplete coverage|Étendue approximative · couverture partielle|نطاق تقريبي · تغطية جزئية
guide14|Les 62 cartes supplémentaires adaptent Cliopatria v0.2.2 de Bennett et ses collègues sous licence CC BY 4.0. Les notices des sites sont dues aux contributeurs de Pleiades sous licence CC BY 3.0. Les événements s’appuient sur Every Battle, Wikidata et la NOAA. {0}|تستند الخرائط التاريخية الإضافية البالغ عددها 62 إلى بيانات Cliopatria v0.2.2 لبينيت وزملائه بترخيص CC BY 4.0. وصف المواقع من مساهمي Pleiades بترخيص CC BY 3.0. وتستند سجلات الأحداث إلى Every Battle وWikidata وNOAA. {0}
guide15|Les archives comprennent des cartes du domaine public offertes à Wikimedia Commons par Geographicus et des images CC0 du Cleveland Museum of Art. {0}|يضم الأرشيف خرائط في الملك العام أتاحتها Geographicus عبر ويكيميديا كومنز وصورًا من متحف كليفلاند للفنون بترخيص CC0. {0}
guide16|Consultez les {0}. Les titres des catalogues, les descriptions de Pleiades et certains noms conservent leur langue d’origine.|انظر {0}. تظل عناوين الفهارس وأوصاف Pleiades وبعض الأسماء بلغتها الأصلية.
Search places…|Chercher un lieu…|ابحث عن مكان…
World History Atlas|Atlas historique du monde|أطلس تاريخ العالم
ClioScroll home|Accueil de ClioScroll|ClioScroll · الصفحة الرئيسية
Explore|Explorer|استكشف
Place profile|Fiche du lieu|بطاقة المكان
Expand profile|Agrandir la fiche|توسيع البطاقة
Shrink profile|Réduire la fiche|تصغير البطاقة
Where to start|Par où commencer|من أين تبدأ
Suggested visits|Suggestions de visite|زيارات مقترحة
At {0}|En {0}|في عام {0}
Earlier dates|Dates antérieures|تواريخ أقدم
Later dates|Dates ultérieures|تواريخ أحدث
How to use the atlas|Découvrir le fonctionnement de l’atlas|كيفية استخدام الأطلس
Tip {0} of {1}|Conseil {0} sur {1}|نصيحة {0} من {1}
End tour|Quitter la visite|إنهاء الجولة
Next tip|Conseil suivant|النصيحة التالية
Finish|Terminer|إنهاء
Press / to search or pick a suggested visit. Use the arrow keys and Enter to choose a result.|Appuyez sur / pour rechercher un lieu ou choisissez une visite. Utilisez les flèches et Entrée pour choisir un résultat.|اضغط على / للبحث أو اختر زيارة مقترحة. استخدم الأسهم ومفتاح الإدخال لاختيار نتيجة.
Drag the map or use the arrow keys. Zoom in for cities, or open the magnifier to pick a small territory.|Faites glisser la carte ou utilisez les flèches. Zoomez pour voir les villes ou utilisez la loupe pour sélectionner un petit territoire.|اسحب الخريطة أو استخدم الأسهم. كبّر الخريطة لرؤية المدن أو افتح العدسة لاختيار إقليم صغير.
Select a year on the timeline. Check the map date before drawing conclusions about borders.|Sélectionnez une année sur la frise. Vérifiez la date de la carte avant d’interpréter les frontières.|اختر سنة على الخط الزمني. تحقّق من تاريخ الخريطة قبل استخلاص أي نتائج بشأن الحدود.
Open a place to see its sources. Save the view to a collection or share a link without your bookmarks.|Ouvrez la fiche d’un lieu pour consulter ses sources. Enregistrez la vue dans une collection ou partagez un lien sans vos favoris.|افتح بطاقة مكان لعرض مصادره. احفظ العرض في مجموعة أو شارك رابطًا لا يتضمن إشاراتك المرجعية.
My collections|Mes collections|مجموعاتي
Bookmarks|Favoris|الإشارات المرجعية
Collection|Collection|مجموعة
New collection|Nouvelle collection|مجموعة جديدة
Rename collection|Renommer la collection|تغيير اسم المجموعة
Delete collection|Supprimer la collection|حذف المجموعة
Bookmark name|Nom du favori|اسم الإشارة المرجعية
Save view|Enregistrer|حفظ العرض
Reopen my last view|Rouvrir ma dernière vue|إعادة فتح آخر عرض
Choose a collection|Choisissez une collection|اختر مجموعة
Collections changed. Check your selection and try again.|Les collections ont changé. Vérifiez votre sélection et réessayez.|تغيّرت المجموعات. تحقّق من اختيارك وحاول مجددًا.
Collections could not sync. Try again or copy the link to this view.|Synchronisation des collections impossible. Réessayez ou copiez le lien vers cette vue.|تعذّرت مزامنة المجموعات. انتظر قليلًا وحاول مجددًا أو انسخ رابط هذا العرض.
Rename bookmark|Renommer le favori|تغيير اسم الإشارة المرجعية
Delete bookmark|Supprimer le favori|حذف الإشارة المرجعية
Save|Enregistrer|حفظ
Delete|Supprimer|حذف
Name|Nom|الاسم
Enter a name.|Saisissez un nom.|أدخل اسمًا.
Enter a name after the map loads.|Saisissez un nom une fois la carte chargée.|أدخل اسمًا بعد تحميل الخريطة.
Remove “{0}” from this browser?|Supprimer « {0} » de ce navigateur ?|هل تريد حذف «{0}» من هذا المتصفح؟
This collection is full. Start a new one.|Cette collection est pleine. Créez-en une autre.|هذه المجموعة ممتلئة. أنشئ مجموعة جديدة.
Saved to {0}.|Vue enregistrée dans « {0} ».|تم الحفظ في «{0}».
Bookmarks are kept in this tab only.|Les favoris restent dans cet onglet uniquement.|تُحفظ الإشارات المرجعية في علامة التبويب هذه فقط.
Saved in this browser. Links never include your collections.|Enregistrement dans ce navigateur. Les liens ne contiennent jamais vos collections.|يتم الحفظ في هذا المتصفح. لا تتضمن الروابط مجموعاتك أبدًا.
Storage unavailable. Changes last only in this tab. Clear site data to remove earlier saves.|Stockage indisponible. Les modifications restent dans cet onglet. Effacez les données du site pour supprimer les anciens enregistrements.|التخزين غير متاح. تبقى التغييرات في علامة التبويب هذه فقط. امسح بيانات الموقع لحذف ما حفظته سابقًا.
Share and export|Partager et exporter|مشاركة وتصدير
View link|Lien vers la vue|رابط العرض
Copy link|Copier le lien|نسخ الرابط
Link copied.|Lien copié.|تم نسخ الرابط.
Copy the selected link manually.|Copiez le lien sélectionné manuellement.|انسخ الرابط المحدد يدويًا.
Wait for a map or select the year again.|Attendez la carte ou sélectionnez à nouveau l’année.|انتظر تحميل الخريطة أو اختر السنة من جديد.
Download map as PNG|Télécharger la carte en PNG|تنزيل الخريطة بصيغة PNG
Map prepared with source credits.|Carte prête avec mention des sources.|الخريطة جاهزة مع ذكر المصادر.
Export unavailable. Reload the map and try again.|Export indisponible. Rechargez la carte et réessayez.|التصدير غير متاح. أعد تحميل الخريطة وحاول مجددًا.
Adapted borders|Frontières adaptées|حدود معدّلة
Map and magnifier|Carte et loupe|الخريطة والعدسة
Theme|Thème|المظهر
Classic|Classique|كلاسيكي
Parchment|Parchemin|رقّي
Modern|Moderne|عصري
Colorblind palette|Palette pour daltoniens|ألوان ملائمة لعمى الألوان
Magnifier|Loupe|العدسة المكبّرة
Close magnifier|Fermer la loupe|إغلاق العدسة المكبّرة
Tap the map or press Enter to choose a nearby place. Use the arrow keys to move the map under the lens.|Touchez la carte ou appuyez sur Entrée pour choisir un lieu proche. Déplacez la carte sous la loupe avec les flèches.|المس الخريطة أو اضغط على مفتاح الإدخال لاختيار مكان قريب. استخدم الأسهم لتحريك الخريطة تحت العدسة.
Nearby places|Lieux proches|أماكن قريبة
No nearby place. Move the lens or zoom out and try again.|Aucun lieu proche. Déplacez la loupe ou dézoomez puis réessayez.|لا توجد أماكن قريبة. حرّك العدسة أو صغّر الخريطة وحاول مجددًا.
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
Timeline settings|Réglages de la frise|إعدادات الخط الزمني
Scale|Échelle|المقياس
Full timeline|Toute la frise|الخط الزمني كاملًا
Century|Siècle|قرن
Decade|Décennie|عقد
Start|Début|البداية
End|Fin|النهاية
Start era|Ère du début|حقبة البداية
End era|Ère de fin|حقبة النهاية
The end must be later than the start.|La fin doit être postérieure au début.|يجب أن تكون النهاية بعد البداية.
Direction|Sens de lecture|الاتجاه
Forward|Avance|إلى الأمام
Reverse|Retour|إلى الخلف
Loop|En boucle|تكرار
Crossfade|Fondu enchaîné|تلاشٍ متبادل
Crossfade is off with reduced motion.|Le fondu est désactivé si vous réduisez les animations.|يتوقف التلاشي المتبادل عند تفعيل تقليل الحركة.
Reset|Réinitialiser|إعادة الضبط
Apply settings|Appliquer|تطبيق الإعدادات
Compare maps|Comparer les cartes|مقارنة الخرائط
End comparison|Quitter la comparaison|إنهاء المقارنة
Map A|Carte A|الخريطة A
Map B|Carte B|الخريطة B
Era of map B|Ère de la carte B|حقبة الخريطة B
View|Vue|العرض
Split|Volets|تقسيم
Overlay|Superposition|تراكب
Differences|Différences|الفروق
Opacity of map B|Opacité de la carte B|عتامة الخريطة B
Split position|Position du séparateur|موضع الفاصل
A only|A seule|A فقط
B only|B seule|B فقط
Different names|Noms distincts|اسمان مختلفان
Drag the divider or move it with the arrow keys. A stays on the left.|Faites glisser le séparateur ou déplacez-le avec les flèches. La carte A reste à gauche.|اسحب الفاصل أو حرّكه بمفاتيح الأسهم. تبقى الخريطة A على اليسار.
Adjust the opacity of B on the map. Labels follow the more visible map.|Réglez l’opacité de B sur la carte. Les noms suivent la carte la plus visible.|اضبط عتامة B على الخريطة. تتبع التسميات الخريطة الأوضح.
Purple hatching marks a name on A only. Blue hatching marks a name on B only. Gold marks different names. Labels are from A.|Les hachures violettes indiquent un nom sur A seulement, les bleues sur B seulement. Le doré indique deux noms différents. Les étiquettes viennent de A.|يشير التهشير البنفسجي إلى اسم على الخريطة A فقط، والأزرق إلى اسم على الخريطة B فقط. ويدلّ اللون الذهبي على اسمين مختلفين. التسميات من الخريطة A.
Outlines and names can vary by source. A difference alone does not establish a change of control.|Les tracés et les noms dépendent des sources. Une différence ne prouve pas un changement de pouvoir.|قد تختلف الحدود والأسماء باختلاف المصادر. ولا يكفي الاختلاف وحده لإثبات تغيّر السيطرة.
Different sources|Sources différentes|مصادر مختلفة
Same observation|Même carte datée|نفس الخريطة المؤرخة
Map unavailable|Carte indisponible|الخريطة غير متاحة
Retry|Réessayer|إعادة المحاولة
Open map A|Ouvrir la carte A|فتح الخريطة A
Open map B|Ouvrir la carte B|فتح الخريطة B
History at a point|Histoire d’un point|تاريخ نقطة على الخريطة
Lat. {0}° · Lon. {1}°|Lat. {0}° · Long. {1}°|خط العرض {0}° · خط الطول {1}°
Select a point on the map, or use the arrow keys to pan and press Enter to trace the center.|Choisissez un point sur la carte, ou déplacez-la avec les flèches et appuyez sur Entrée pour consulter le point central.|اختر نقطة على الخريطة، أو حرّكها بالأسهم واضغط على مفتاح الإدخال لتتبّع نقطة المركز.
Trace center point|Suivre le point central|تتبّع نقطة المركز
Choose a point|Choisir un point|اختر نقطة
Last point|Dernier point|آخر نقطة
Choose another point|Choisir un autre point|اختر نقطة أخرى
Cancel|Annuler|إلغاء
Each date is a separate observation. Missing names do not imply an empty landscape.|Chaque date correspond à une carte. L’absence de nom ne signifie pas que le lieu était inhabité.|يمثّل كل تاريخ رصدًا منفصلًا. غياب الأسماء لا يعني خلوّ المكان من السكان.
Maps checked|Cartes consultées|الخرائط المفحوصة
{0} of {1} maps checked|{0} cartes consultées sur {1}|تم فحص {0} من أصل {1} خريطة
{0} maps · {1} named records|{0} cartes · {1} mentions d’un nom|{0} خريطة · {1} سجلًّا باسم
No named territory at this point.|Aucun territoire nommé à ce point.|لا يوجد إقليم مسمّى عند هذه النقطة.
{0} maps unavailable. Retry to complete the list.|{0} cartes indisponibles. Réessayez pour compléter la liste.|تعذّر تحميل {0} خريطة. أعِد المحاولة لإكمال القائمة.
Outside the mapped area. Choose a different point.|Hors de la zone cartographiée. Choisissez un autre point.|النقطة خارج نطاق الخريطة. اختر نقطة أخرى.
History unavailable|Historique indisponible|السجل غير متاح
Observations|Cartes datées|المشاهدات
Tap a point to read both names.|Touchez un point pour lire les deux noms.|اضغط على نقطة لقراءة الاسمين.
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
Image unavailable|Image indisponible|الصورة غير متاحة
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
guide4|L’atlas contient 238 cartes datées et couvre chaque année de 1886 à 2019. Une année identique indique la date de la source. Les frontières peuvent être simplifiées, contestées ou changer dans l’année. Entre deux dates, la carte antérieure reste affichée.|يضم الأطلس 238 خريطة مؤرخة، منها خريطة لكل سنة من 1886 إلى 2019. تطابق السنة يخص تاريخ المصدر فقط. قد تكون الحدود مبسطة أو متنازعًا عليها أو تتغير خلال السنة. عند غياب البيانات تظهر آخر خريطة سابقة.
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
