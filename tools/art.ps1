param([string]$Dist)
$ErrorActionPreference='Stop'
$headers=@{'User-Agent'='ClioScroll/1.0 (https://github.com/gipsit/ClioScroll)'}
$topics='Colosseum','Roman Forum','Pantheon, Rome','Acropolis of Athens','Hagia Sophia','Forbidden City','Great Wall of China','Taj Mahal','Eiffel Tower','Tower Bridge','Brandenburg Gate','Red Square','Machu Picchu','Chichen Itza','Pyramids of Giza','Petra','Angkor Wat','Great Zimbabwe','Dome of the Rock','Parthenon','Pompeii','Terracotta Army','Palace of Versailles','Tenochtitlan','Great Mosque of Djenné','Alhambra','Himeji Castle','Statue of Liberty','Sydney Opera House','Tikal','Palace of Westminster','Topkapı Palace','Florence Cathedral','St. Basil''s Cathedral','Babylon','Persepolis','Lalibela','Borobudur','Kremlin','Vienna State Opera','Brooklyn Bridge','Qutub Minar','Sphinx of Giza','Luxor Temple','Great Mosque of Córdoba','Trajan''s Column','Djoser','Dome of Florence'
$art=[ordered]@{}
New-Item -ItemType Directory -Force "$Dist/art"|Out-Null
foreach($t in $topics){try{
 $a=Invoke-RestMethod ('https://en.wikipedia.org/api/rest_v1/page/summary/'+[uri]::EscapeDataString($t.Replace(' ','_'))) -Headers $headers
 $file=[uri]::UnescapeDataString(([uri]$a.originalimage.source).Segments[-1]) -replace '^\d+px-',''
 if($file -notmatch '\.jpe?g$'){continue}
 $q=Invoke-RestMethod ('https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&titles='+[uri]::EscapeDataString("File:$file")) -Headers $headers
 $m=$q.query.pages.psobject.Properties.Value.imageinfo.extmetadata
 $license=$m.LicenseShortName.value
 if($license -notmatch '^(Public domain|CC0|CC BY(-SA)? [1-4]\.0)$'){continue}
 $author=[Net.WebUtility]::HtmlDecode(($m.Artist.value -replace '<[^>]+>','')).Trim()
 if(!$author -or $author.Length -gt 240){continue}
 $path='art/'+($topics.IndexOf($t))+'.jpg'
 Invoke-WebRequest $a.thumbnail.source -Headers $headers -OutFile "$Dist/$path"
 $art[$t]=@($path,$file,$author,$license,$m.LicenseUrl.value)
 ('var art='+($art|ConvertTo-Json -Compress -Depth 4))|Set-Content "$Dist/art.js"
 Write-Output $t
 Start-Sleep -Milliseconds 400
}catch{Write-Output "$t skipped $($_.Exception.Message)"}}



