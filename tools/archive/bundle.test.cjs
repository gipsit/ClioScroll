'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {catalogRow,layerRow,validateRecords,compareMetadata,coverage}=require('./bundle.cjs');
const manifest=require('./manifest.json'),calibrations=require('./calibration.json');
const c=calibrations[0],g=manifest.find(v=>v.id===c.id),a=manifest.find(v=>v.kind==='art');
test('Each item exposes its cited record, literal title and date without the bulk provenance',()=>{
  for(const row of [g,a]){
    const publicRow=catalogRow(row);
    for(const key of ['id','kind','title','originalTitle','from','to','window','img','credit','source','terms','license','provider','dating','places','scope','area','region','width','height','uncertain','approx','reconstruction'])assert.deepEqual(publicRow[key],row[key]);
    for(const key of ['inputHash','outputHash','download','sourceTitle','rawDate'])assert.ok(!(key in publicRow));
  }
});
test('Layers keep source identity and report independent angular and landmark measurements',()=>{
  const layer=layerRow(c,g);
  assert.equal(layer.id,g.id);
  assert.equal(layer.source,g.source);
  assert.equal(layer.year,g.from);
  assert.ok(layer.width>500&&layer.height>200);
  assert.equal(layer.interpolation,'bilinear');
  assert.equal(layer.projection,'equirectangular');
  assert.deepEqual(layer.bounds,c.bounds);
  assert.equal(layer.gridCount,c.grid.length);
  assert.equal(layer.checkCount,c.checks.length);
  assert.equal(layer.landmarkCount,c.landmarks.length);
  assert.ok(layer.checkRMSEkm>0&&layer.landmarkRMSEkm>0);
  assert.throws(()=>layerRow(c,a));
  assert.throws(()=>layerRow({...c,original:'https://example.invalid/'},g));
});
test('Integrity checks block publication of uncited, duplicate and malformed data',()=>{
  validateRecords(manifest,calibrations);
  for(const wrong of [{to:0},{rawDate:''},{from:1888,to:1712},{license:'Unknown'},{terms:'https://example.invalid/'},{rights:[]},{outputHash:'no'},{img:'gallery/../map.webp'},{originalTitle:''},{places:[]},{provider:'Unknown'},{width:0},{source:'https://example.invalid/'}]){
    const rows=[{...g,...wrong},...manifest.filter(k=>k!==g)];
    assert.throws(()=>validateRecords(rows,calibrations),JSON.stringify(wrong));
  }
  assert.throws(()=>validateRecords([...manifest,a],calibrations));
  assert.throws(()=>validateRecords(manifest,[...calibrations,c]));
});
test('A fresh licensed metadata snapshot is checked against the exact provider record',()=>{
  const source={id:g.id,kind:g.kind,originalTitle:g.sourceTitle,credit:g.sourceCredit,dating:g.rawDate,source:g.source,download:g.download,original:g.original,sha1:g.sha1,license:g.license,terms:g.terms,provider:g.provider,categories:g.rights};
  compareMetadata([g],[source]);
  assert.throws(()=>compareMetadata([g],[{...source,sha1:'changed'}]));
  assert.throws(()=>compareMetadata([g],[{...source,license:'restricted'}]));
  assert.throws(()=>compareMetadata([g],[]));
});
test('Coverage records every count including window-only matches and bytes',()=>{
  const c=coverage(manifest,calibrations);
  assert.ok(c.map.count>=225&&c.art.count>=470&&c.layers.count>=8);
  assert.ok(c.bytes<=110000000);
  for(const kind of ['art','map']){
    assert.equal(Object.values(c[kind].byRegion).reduce((s,n)=>s+n,0),c[kind].count);
    assert.equal(c[kind].windowOnly,manifest.filter(g=>g.kind===kind&&g.windowOnly).length);
    const keys=manifest.filter(g=>g.kind===kind).flatMap(g=>g.places).filter(s=>!s.startsWith('@')&&s!=='*');
    assert.equal(c[kind].distinctAtlasNames,new Set(keys).size);
  }
});
