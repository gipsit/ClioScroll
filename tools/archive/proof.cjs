'use strict';
// Usage: node proof.cjs BUNDLE SHEETS [ORIGINAL_GALLERY]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require('sharp');
const {signature,duplicates}=require('./screen.cjs');
const {layerRow,validateRecords}=require('./bundle.cjs');
const manifest=require('./manifest.json'),calibrations=require('./calibration.json');
function pages(rows,n){
  assert.ok(Number.isInteger(n)&&n>0);
  const parts=[];
  for(let i=0;i<rows.length;i+=n)parts.push(rows.slice(i,i+n).map((g,j)=>({g,index:i+j})));
  return parts;
}
async function sheet(items,{columns=5,tileWidth=225,tileHeight=211}={}){
  const rows=Math.ceil(items.length/columns),layers=[];
  for(const {g,index,data} of items){
    const left=(layers.length/2%columns)*tileWidth,top=Math.floor(layers.length/2/columns)*tileHeight;
    const tile=await sharp(data).resize({width:tileWidth-6,height:tileHeight-24,fit:'contain',background:'#e8e8e6'}).png().toBuffer();
    const label=String(index)+'  '+g.id+'  '+(g.from??'');
    assert.match(label,/^[a-z0-9 -]+$/);
    const text=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+tileWidth+'" height="20"><text x="4" y="15" font-family="Arial" font-size="14" font-weight="bold" fill="#161616">'+label+'</text></svg>');
    layers.push({input:tile,left:left+3,top:top+2},{input:text,left,top:top+tileHeight-21});
  }
  return sharp({create:{width:columns*tileWidth,height:rows*tileHeight,channels:3,background:'#f7f7f4'}}).composite(layers).jpeg({quality:90}).toBuffer();
}
function legacyNames(names){
  return names.filter(f=>/^(?:m|late)?\d+\.webp$/.test(f));
}
async function screenLegacy(fresh,legacy){
  const samples=[];
  for(const list of [fresh,legacy]){
    for(const g of list)samples.push({id:g.id,legacy:list===legacy,signature:await signature(g.data)});
  }
  return duplicates(samples);
}
async function main([bundle,out,prior]){
  assert.ok(bundle&&out,'Supply input bundle and proof directory');
  validateRecords(manifest,calibrations);
  const layers=calibrations.map(c=>layerRow(c,manifest.find(g=>g.id===c.id)));
  const layouts=[
    {kind:'map',columns:5,rows:6,tileWidth:244,tileHeight:216},
    {kind:'art',columns:6,rows:6,tileWidth:204,tileHeight:202},
    {kind:'layers',columns:2,rows:2,tileWidth:650,tileHeight:565}
  ];
  fs.mkdirSync(out,{recursive:true});
  for(const cfg of layouts){
    const source=cfg.kind==='layers'?layers:manifest.filter(g=>g.kind===cfg.kind);
    const parts=pages(source,cfg.rows*cfg.columns);
    for(const [i,part] of parts.entries()){
      const items=part.map(g=>({...g,data:path.join(bundle,g.g.img)}));
      fs.writeFileSync(path.join(out,cfg.kind+'-'+i+'.jpg'),await sheet(items,cfg));
    }
    console.log(cfg.kind,parts.length,'proof sheets');
  }
  if(prior){
    const original=legacyNames(fs.readdirSync(prior));
    assert.ok(original.length>=97,'Expected all 97 original WebP files');
    const legacy=original.map(f=>({id:f,data:path.join(prior,f)}));
    const fresh=manifest.map(g=>({id:g.id,data:path.join(bundle,g.img)}));
    const matches=await screenLegacy(fresh,legacy);
    fs.writeFileSync(path.join(out,'matches.json'),JSON.stringify(matches)+'\n');
    assert.deepEqual(matches,[],'Check these matches against prior media');
    console.log('Compared',fresh.length,'new images with',legacy.length,'originals');
  }
}
module.exports={sheet,pages,screenLegacy,legacyNames};
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
