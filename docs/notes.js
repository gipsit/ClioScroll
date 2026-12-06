// Each entry links to a period topic. Later illustrations are labeled as context.
var notes =
  `Rome|-750|-510|Roman Kingdom|Early Rome grew around settlements on hills beside the Tiber. Much of the surviving narrative about its kings comes from later Roman writers.
Rome|-509|-28|Roman Republic|Rome was the political center of a republic whose assemblies, magistrates and Senate governed an expanding territory.
Rome|-27|476|Ancient Rome|The imperial city drew grain, people and wealth from across the Mediterranean. Its forums, baths and aqueducts reflect the scale of urban life.
Rome|756|1869|Papal States|The city was the seat of the papacy. Pilgrimage and papal patronage shaped its churches, streets and public squares.
Rome|1871|1945|Kingdom of Italy|Rome served as the capital of the Kingdom of Italy. Government offices and new neighborhoods expanded beyond the historic center.
Roman Empire|1|116|Roman Empire|Roman administration connected Mediterranean provinces through ports, roads and provincial capitals. Under Trajan, who ruled from 98 to 117, the empire expanded into Dacia.
Roman Empire|117|284|Principate|Emperors governed through provincial officials and local civic elites. Citizenship expanded substantially in 212 under Caracalla.
Roman Empire|285|476|Late Roman Empire|Imperial government increasingly operated from several regional courts. Constantinople became a major eastern capital in 330.
Han dynasty|-206|220|Han dynasty|The Han courts governed through commanderies and counties. After the interruption of the Xin dynasty, the restored Eastern Han ruled from Luoyang from 25 CE.
Parthian Empire|-247|224|Parthian Empire|Arsacid rulers linked Mesopotamia and the Iranian plateau through regional dynasties and long-distance trade.
Alexandria|-300|-31|Ptolemaic Kingdom|The Ptolemaic court made Alexandria a center of Greek scholarship and maritime trade.
Alexandria|-30|640|Roman Egypt|The harbor connected the Nile valley to Mediterranean markets. Egyptian grain was especially important to the Roman food supply.
Athens|-500|-323|Classical Athens|The Acropolis and Agora were central to civic and religious life. Political participation was restricted to male citizens.
Constantinople|330|1203|Constantinople|The imperial court and the harbors of the Bosporus made the city a political and commercial center of the eastern Roman world.
Constantinople|1453|1922|Ottoman Istanbul|After 1453 the Ottoman court reshaped the city around palace complexes, markets, charitable foundations and imperial mosques.
Cairo|969|1170|Fatimid Caliphate|The Fatimids established Cairo beside older settlements on the Nile. Al-Azhar became a lasting center of learning.
Cairo|1250|1516|Mamluk Sultanate|Cairo was the center of Mamluk rule, with markets and religious foundations supported by regional trade.
Baghdad|762|1257|Abbasid Caliphate|Founded as an Abbasid capital on the Tigris, Baghdad became a center for translation, scholarship and commerce.
Timbuktu|1300|1600|History of Timbuktu|Saharan trade supported a community of scholars, teachers and manuscript collectors along the Niger trade routes.
Tenochtitlan|1325|1521|Tenochtitlan|Causeways connected this island city in Lake Texcoco to the mainland. Markets and tribute sustained the Mexica capital.
Inca Empire|1438|1532|Inca Empire|Cusco anchored a network of roads, storehouses and provincial centers extending across the Andes.
Aztec Empire|1428|1521|Aztec Empire|The Triple Alliance drew tribute from many communities in central Mexico. Tenochtitlan was its largest political center.
Ming Chinese Empire|1368|1644|Ming dynasty|The Ming governed through an imperial bureaucracy. Beijing became the principal capital in 1421.
Beijing|1421|1643|Forbidden City|The Ming court governed from the palace complex at the center of Beijing. Its gates and ceremonial halls organized access to imperial authority.
Beijing|1644|1911|Qing dynasty|The Qing court retained Beijing as its capital and used the Forbidden City for government and ritual.
Republic of China|1912|1927|Republic of China (1912–1949)|The Qing monarchy ended in 1912. The early republic governed from Beijing while regional authorities retained considerable power.
Russian Empire|1721|1916|Russian Empire|The Romanov monarchy governed a multilingual empire stretching across northern Eurasia. Its provinces varied widely in administration and autonomy.
Ottoman Empire|1453|1699|Classical age of the Ottoman Empire|The court in Constantinople governed territories across southeastern Europe, western Asia and North Africa through provincial officials and local intermediaries.
Ottoman Empire|1909|1918|Second Constitutional Era|Parliament had reconvened in 1908. The Balkan Wars of 1912–13 reduced Ottoman territory in Europe before the empire entered the First World War in late 1914.
German Empire|1871|1918|German Empire|The empire united German states under a federal constitution in 1871. Berlin was the imperial capital and Prussia its largest constituent state.
British Raj|1858|1947|British Raj|British rule combined directly administered provinces with princely states. The transfer of the capital from Calcutta to Delhi was announced in 1911.
British Raj|1912|1947|British Raj|Delhi was the seat of British Indian government. Directly administered provinces coexisted with hundreds of princely states.
Canada|1867|1930|History of Canada (1867–1914)|Confederation began in 1867. Railway expansion and settlement transformed the west and displaced Indigenous communities.
United States|1865|1917|Progressive Era|Industrial growth, immigration and urban reform reshaped the country. Racial segregation and restrictions on voting persisted after Reconstruction.
France|1871|1939|French Third Republic|The Third Republic governed from Paris through a parliamentary system and administered an extensive overseas colonial empire.
Brazil|1889|1930|First Brazilian Republic|A republic replaced the monarchy in 1889. Regional political elites and the coffee export economy strongly influenced national politics.
Empire of Japan|1912|1926|Taishō era|The Taishō era began in 1912. Japan’s industrial cities expanded while its empire included Taiwan and Korea.
London|47|410|Londinium|A river crossing and a tidal port helped Londinium become a major commercial and administrative center of Roman Britain.
London|1837|1901|Victorian London|Railways, docks and new sanitation works transformed a rapidly expanding imperial capital.
London|1902|1918|History of London (1900–1939)|London was a center of imperial administration, finance and shipping. Electric railways connected the dense center to growing suburbs.
Paris|1871|1914|Belle Époque|Expositions, boulevards and the new Métro shaped Paris during the Belle Époque. The First World War interrupted this period in 1914.
New York|1898|1919|History of New York City (1898–1945)|The five boroughs united in 1898. Immigration through the harbor and the subway, opened in 1904, helped shape the growing metropolis.
Tokyo|1868|1911|Meiji era|Renamed from Edo in 1868, Tokyo became the imperial seat as the Meiji government reorganized national institutions.
Berlin|1871|1918|History of Berlin|The imperial capital grew rapidly through manufacturing, railway construction and migration.
Vienna|1867|1918|Austria-Hungary|Vienna was a Habsburg imperial capital and the political center of the Austrian half of the Dual Monarchy.
Petrograd|1914|1923|Saint Petersburg|Saint Petersburg took the name Petrograd in 1914. The city was a center of the revolutions of 1917 and remained the capital until 1918.`
    .split("\n")
    .map((s) => s.split("|"));
function period(name, y) {
  return notes.findLast(([n, a, b]) => n === name && y >= +a && y <= +b);
}
