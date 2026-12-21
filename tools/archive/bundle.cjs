'use strict';
// Usage: node bundle.cjs build OUT [--fetch] | verify OUT | metadata SNAPSHOT
// The manifest is a reviewed selection. Discovery never replaces it automatically.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const previews=require('./preview.cjs');
const align=require('./align.cjs');
const {clean,checkURL}=require('./sources.cjs');
const {signature,duplicates}=require('./screen.cjs');
const manifest=require('./manifest.json'),calibrations=require('./calibration.json');
const sum=rows=>rows.reduce((n,g)=>n+g.bytes,0);
const plain=v=>typeof v==='string'&&v.trim().length>0&&!/[<>\u0000-\u001f]/.test(v);
const positive=v=>Number.isSafeInteger(v)&&v>0;
const pick=(g,keys)=>Object.fromEntries(keys.filter(k=>g[k]!=null).map(k=>[k,g[k]]));
const unique=(rows,key)=>assert.equal(new Set(rows.map(g=>g[key])).size,rows.length,'Duplicate '+key);
const citation=['id','title','originalTitle','from','to','dating','credit','source','license','terms','provider','region','area','approx','uncertain'];
function catalogRow(g){
  return pick(g,[...citation,'kind','window','places','scope','windowOnly','reconstruction','img','width','height','culture','type','technique','collection','accession','creditline']);
}
function layerRow(c,g){
  assert.ok(g&&g.id===c.id&&g.kind==='map','Missing source map '+c.id);
  for(const k of ['original','sha1','width','height'])assert.equal(c[k],g[k],'Registration source differs '+c.id+' '+k);
  assert.equal(c.year,g.from);
  assert.equal(c.year,g.to);
  align.validate(c);
  const [w,s,e,n]=c.bounds;
  assert.equal(c.outputHeight,Math.round(c.outputWidth*(n-s)/(e-w)),'Output aspect ratio');
  assert.match(c.outputHash,/^[0-9a-f]{64}$/);
  assert.ok(positive(c.bytes));
  const accuracy=align.metrics(c);
  for(const key of ['gridRMSEpx','checkRMSEpx','checkRMSEkm','landmarkRMSEkm','checkMaxKm','landmarkMaxKm'])assert.ok(Number.isFinite(accuracy[key]),'Invalid accuracy '+c.id);
  return {
    ...pick(g,citation),...pick(c,['year','model','bounds','notes','references','bytes']),
    img:'overlays/'+c.id+'.webp',width:c.outputWidth,height:c.outputHeight,
    projection:'equirectangular',interpolation:'bilinear',...accuracy
  };
}
function validateRecords(rows,cal){
  const maps=rows.filter(g=>g.kind==='map'),art=rows.filter(g=>g.kind==='art');
  assert.ok(maps.length>=225&&art.length>=470&&cal.length>=8,'Insufficient coverage');
  assert.ok(sum(rows)+sum(cal)<=110000000,'Media budget exceeded');
  for(const key of ['id','img','title','source','download','inputHash','outputHash'])unique(rows,key);
  for(const key of ['original','sha1'])unique(maps,key);
  unique(art,'accession');
  unique(cal,'id');
  unique([...rows,...cal],'outputHash');
  for(const g of rows){
    assert.equal(previews.previewPath(g),g.img);
    for(const key of ['title','originalTitle','rawDate','dating','source','area','credit','provider','region','scope'])assert.ok(plain(g[key]),g.id+' '+key);
    assert.equal(g.originalTitle,clean(g.sourceTitle.split(' label QS:')[0]));
    for(const v of Object.values(catalogRow(g)))if(typeof v==='string')assert.ok(plain(v),'Unsafe text '+g.id);
    for(const k of ['inputHash','outputHash'])assert.match(g[k],/^[0-9a-f]{64}$/);
    for(const k of ['approx','uncertain','windowOnly'])assert.equal(typeof g[k],'boolean');
    assert.equal(g.reconstruction,false);
    assert.ok(Array.isArray(g.places)&&g.places.length&&g.places.every(plain)&&new Set(g.places).size===g.places.length);
    assert.ok(['region','city','culture','world'].includes(g.scope));
    assert.ok(['Africa','Asia','Europe','North America','South America','Oceania','World'].includes(g.region));
    assert.ok(Number.isInteger(g.from)&&Number.isInteger(g.to)&&g.from!==0&&g.to!==0&&g.from>=-5000&&g.to<=2022&&g.from<=g.to,g.id);
    assert.ok(positive(g.window)&&positive(g.height)&&positive(g.width)&&Math.max(g.width,g.height)>=510);
    assert.ok(positive(g.bytes)&&g.bytes>2000&&g.bytes<=previews.sizeFor(g).maxbytes);
    if(g.kind==='map'){
      assert.equal(g.provider,'Wikimedia Commons');
      assert.equal(g.terms,'https://creativecommons.org/publicdomain/mark/1.0/');
      assert.equal(checkURL(g.original).hostname,'upload.wikimedia.org');
      assert.match(g.sha1,/^[0-9a-f]{40}$/);
      assert.ok(g.rights.includes('CC-PD-Mark')&&g.rights.some(t=>/^PD-/.test(t)));
      assert.ok(g.rawDate.includes(String(g.from))&&g.from===g.to);
    }else{
      assert.equal(g.provider,'The Cleveland Museum of Art');
      assert.equal(g.terms,'https://creativecommons.org/publicdomain/zero/1.0/');
      assert.deepEqual(g.rights,['CC0']);
      assert.equal(g.rawDate,g.dating);
      assert.equal(g.originalTitle,g.title);
      assert.ok(plain(g.accession)&&plain(g.culture)&&plain(g.creditline));
    }
  }
  for(const c of cal)layerRow(c,maps.find(g=>g.id===c.id));
}
function compareMetadata(rows,snapshot){
  const byID=new Map(snapshot.map(g=>[g.id,g]));
  for(const g of rows){
    const raw=byID.get(g.id);
    assert.ok(raw,'Record missing from eligible provider data '+g.id);
    const check=(key,value)=>assert.deepEqual(g[key],value,g.id+' '+key+' has changed');
    for(const key of ['kind','source','download','provider','license','terms'])check(key,raw[key]);
    check('sourceTitle',raw.kind==='map'?raw.originalTitle:raw.title);
    check('sourceCredit',raw.credit||'');
    check('rawDate',raw.dating);
    if(g.kind==='map'){
      for(const key of ['original','sha1'])check(key,raw[key]);
      assert.ok(g.rights.every(t=>raw.categories.includes(t)),'Missing public domain tags '+g.id);
    }else{
      for(const key of ['accession','from','to','type','collection'])check(key,raw[key]);
      check('culture',raw.culture.map(clean).join(' · '));
      check('technique',clean(raw.technique));
      check('creditline',clean(raw.creditline));
    }
  }
}
function coverage(rows,cal){
  const breakdown=(list,key)=>{
    const counts={};
    for(const g of list)counts[g[key]]=(counts[g[key]]||0)+1;
    return counts;
  };
  const section=kind=>{
    const a=rows.filter(g=>g.kind===kind);
    return {
      count:a.length,bytes:sum(a),firstYear:Math.min(...a.map(g=>g.from)),lastYear:Math.max(...a.map(g=>g.to)),
      byRegion:breakdown(a,'region'),byScope:breakdown(a,'scope'),
      windowOnly:a.filter(g=>g.windowOnly).length,distinctAtlasNames:new Set(a.flatMap(g=>g.places).filter(k=>k!=='*'&&!k.startsWith('@'))).size,
      approx:a.filter(g=>g.approx).length,uncertain:a.filter(g=>g.uncertain).length
    };
  };
  const count=key=>cal.reduce((s,c)=>s+c[key].length,0);
  return {
    map:section('map'),art:section('art'),
    layers:{count:cal.length,bytes:sum(cal),controls:count('grid'),checks:count('checks'),landmarks:count('landmarks')},
    bytes:sum(rows)+sum(cal)
  };
}
function products(rows,cal){
  return {'archive.json':rows.map(catalogRow),'layers.json':cal.map(c=>layerRow(c,rows.find(g=>g.id===c.id))),'coverage.json':coverage(rows,cal)};
}
function writeMetadata(out,rows=manifest,cal=calibrations){
  validateRecords(rows,cal);
  fs.mkdirSync(out,{recursive:true});
  for(const [name,data] of Object.entries(products(rows,cal)))fs.writeFileSync(path.join(out,name),JSON.stringify(data)+'\n');
}
async function verify(out,rows=manifest,cal=calibrations){
  validateRecords(rows,cal);
  const data=products(rows,cal);
  for(const [name,value] of Object.entries(data))assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out,name))),value,'Changed '+name);
  const signatures=[];
  for(const g of [...rows,...data['layers.json']]){
    const bytes=fs.readFileSync(path.join(out,g.img));
    assert.equal(bytes.length,g.bytes,g.id);
    assert.equal(previews.sha256(bytes),g.outputHash||cal.find(c=>c.id===g.id).outputHash,g.id);
    const image=sharp(bytes);
    const meta=await image.metadata();
    assert.equal(meta.format,'webp');
    assert.equal(meta.width,g.width,g.id);
    assert.equal(meta.height,g.height,g.id);
    assert.ok(!meta.pages||meta.pages===1);
    await image.raw().toBuffer();
    if(g.kind)signatures.push({id:g.id,signature:await signature(bytes)});
  }
  assert.deepEqual(duplicates(signatures),[],'Check visually similar previews');
  console.log('Verified',rows.length,'previews and',cal.length,'layers,',data['coverage.json'].bytes,'media bytes');
}
async function main([action,out,flag,...extra]){
  assert.ok(out&&!extra.length&&(!flag||(action==='build'&&flag==='--fetch')),'Use build, verify or metadata with a directory');
  validateRecords(manifest,calibrations);
  if(action==='metadata'){
    const snapshot=['map','art'].flatMap(kind=>JSON.parse(fs.readFileSync(path.join(out,kind+'.json'))));
    compareMetadata(manifest,snapshot);
    console.log('Checked',manifest.length,'records against',snapshot.length,'eligible records');
    return;
  }
  if(action==='build'){
    const fetch=flag==='--fetch';
    await previews.build(manifest,out,{fetch});
    if(process.exitCode)throw Error('Preview assembly failed');
    await align.buildLayers(calibrations,out,{fetch});
    writeMetadata(out);
  }else assert.equal(action,'verify','Unknown action');
  await verify(out);
}
module.exports={catalogRow,layerRow,validateRecords,compareMetadata,coverage,writeMetadata,verify};
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
