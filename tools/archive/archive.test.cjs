const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mapRow, artRow, checkURL, mapQuery, artQuery, clean, retryDelay } = require('./sources.cjs');

const mapFixture = (extra = {}) => ({
  pageid: 123, title: 'File:1590 Map of Paris - Geographicus - Paris-test-1590.jpg',
  imageinfo: [{
    url: 'https://upload.wikimedia.org/wikipedia/commons/1/2/map.jpg?utm_source=blah',
    thumburl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/2/map.jpg/1280px-map.jpg?utm_source=blah',
    descriptionurl: 'https://commons.wikimedia.org/wiki/File:1590_Map_of_Paris.jpg',
    width: 2600, height: 2100, thumbwidth: 1280, thumbheight: 1034, sha1: 'abc12',
    extmetadata: Object.fromEntries(Object.entries({
      Artist:'<bdi>John <span>O&#039;Malley</span></bdi>', DateTimeOriginal:'1590', ObjectName:'Villes &amp; régions',
      LicenseShortName:'Public domain', License:'pd', Restrictions:'', Copyrighted:'False', Categories:'PD-Art (PD-old-100)|CC-PD-Mark|Images from Geographicus', ...extra
    }).map(([k,value])=>[k,{value}]))
  }]
});
const artFixture = (extra = {}) => ({
  id: 123, accession_number:'1976.1', title:'Vessel', share_license_status:'CC0',
  culture:['China, Yuan dynasty'], creation_date:'c. 1310', creation_date_earliest:1300, creation_date_latest:1320,
  images:{web:{width:'850',height:'600',url:'https://openaccess-cdn.clevelandart.org/1976.1/1976.1_web.jpg'}},
  url:'https://clevelandart.org/art/1976.1', type:'Ceramic', ...extra
});

test('Commons selection requires individual PD metadata and explicit permitted sources',()=>{
  const m=mapRow(mapFixture());
  assert.equal(m.id,'wm123');
  assert.equal(m.license,'Public domain');
  assert.equal(m.credit,"John O'Malley");
  assert.equal(m.dating,'1590');
  assert.ok(!m.download.includes('utm_'));
  assert.equal(m.originalTitle,'Villes & régions');
  for (const change of [{License:'cc-by-sa-4.0'}, {LicenseShortName:'Unknown'}, {Restrictions:'Trademarked'}, {Copyrighted:'True'},{DateTimeOriginal:''}])
    assert.equal(mapRow(mapFixture(change)),null);
});
test('Artwork selection requires a CC0 image, date range and culture',()=>{
  const art=artRow(artFixture());
  assert.equal(art.id,'cma123');
  assert.equal(art.license,'CC0 1.0');
  assert.deepEqual([art.from,art.to,art.dating],[1300,1320,'c. 1310']);
  for(const change of [{share_license_status:'Other'}, {images:null}, {creation_date_latest:null},{creation_date_earliest:0}, {creation_date_latest:1299},{culture:[]}])
    assert.equal(artRow(artFixture(change)),null);
});
test('Only expected public https hosts without userinfo can be fetched',()=>{
  checkURL('https://openaccess-api.clevelandart.org/api/artworks/');
  for(const url of ['http://openaccess-api.clevelandart.org/','https://example.net/', 'https://x@commons.wikimedia.org/wiki', 'https://upload.wikimedia.org:8080/','https://openaccess-api.clevelandart.org.evil.invalid'])
    assert.throws(()=>checkURL(url));
});
test('Plain display data strips metadata markup and preserves diacritics',()=>{
  assert.equal(clean('a <span>B &quot;Caf&#xE9;&quot;</span> &amp; D'), 'a B "Café" & D');
});
test('Requests are paginated and respect server backoff',()=>{
  assert.equal(new URL(mapQuery({gcmcontinue:'test'})).searchParams.get('gcmcontinue'),'test');
  assert.equal(new URL(artQuery(3000)).searchParams.get('skip'),'3000');
  assert.equal(new URL(artQuery(3000)).searchParams.get('cc0'),'1');
  assert.ok(retryDelay(0,'60')>=60000);
  assert.ok(retryDelay(0,new Date(Date.now()+61000).toUTCString())>=60000);
  assert.ok(retryDelay(2)>retryDelay(1));
});
