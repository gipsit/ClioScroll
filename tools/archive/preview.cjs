'use strict';
// Usage: node preview.cjs selection.json STAGING_DIRECTORY [map|art] [--fetch]
// Requires Node 22+ and sharp. No network access without --fetch.
const fs=require('node:fs');
const path=require('node:path');
const { createHash }=require('node:crypto');
const sharp=require('sharp');
const { download,checkURL }=require('./sources.cjs');
const { strict:assert }=require('node:assert');
const sha256=b=>createHash('sha256').update(b).digest('hex');

function mediaRow(g){
  const source=new URL(g.source),image=checkURL(g.download);
  if(source.protocol!=='https:'||source.username||source.password||source.port)throw Error('Invalid record URL');
  if(g.kind==='map'&&/^wm\d+$/.test(g.id)&&g.license==='Public domain'&&source.hostname==='commons.wikimedia.org'&&source.pathname.startsWith('/wiki/File:')&&['thumb.wikimedia.org','upload.wikimedia.org'].includes(image.hostname))return g;
  if(g.kind==='art'&&/^cma\d+$/.test(g.id)&&g.license==='CC0 1.0'&&['www.clevelandart.org','clevelandart.org'].includes(source.hostname)&&source.pathname.startsWith('/art/')&&image.hostname==='openaccess-cdn.clevelandart.org')return g;
  throw Error('Unapproved archive source for '+g.id);
}
function previewPath(g){return 'gallery/'+mediaRow(g).id+'.webp'}
function sizeFor(g){return g.kind==='map'?{width:1280,height:1520,quality:83,maxbytes:290000}:{width:900,height:900,quality:82,maxbytes:92000}}
async function preview(g,b){
  const m=await sharp(b).metadata(),{width,height,quality,maxbytes}=sizeFor(g);
  if(!['jpeg','png','webp'].includes(m.format)||Math.min(m.width,m.height)<245||Math.max(m.width,m.height)<540||m.pages>1)throw Error('Unsuitable source image dimensions or format '+g.id+' '+m.width+'x'+m.height);
  for(const factor of [1,0.92,0.84,0.76,0.69,0.61,0.54,0.48]){
    for(const q of [quality,quality-6,quality-12,quality-18,quality-24]){
      const result=await sharp(b).rotate().resize({width:Math.round(width*factor),height:Math.round(height*factor),fit:'inside',withoutEnlargement:true}).webp({quality:q,effort:5,smartSubsample:true}).toBuffer();
      if(result.length<=maxbytes)return result;
    }
  }
  throw Error('Unable to meet image budget '+g.id);
}
// Median-based 16x16 luminance hash, robust against small JPEG or WebP differences.
async function fingerprint(b){
  const pixels=await sharp(b).resize(16,16,{fit:'fill'}).greyscale().raw().toBuffer();
  const pivot=[...pixels].sort((a,b)=>a-b)[127];
  let bits=0n;
  for(const v of pixels)bits=(bits<<1n)|(v>pivot?1n:0n);
  return bits.toString(16).padStart(64,'0');
}
function hamming(a,b){
  let v=BigInt('0x'+a)^BigInt('0x'+b),n=0;
  while(v){n++;v&=v-1n}
  return n;
}
async function build(selection,out,{fetch=false,kind}={}){
  const rows=selection.filter(g=>!kind||kind===g.kind).map(mediaRow);
  assert.ok(rows.length,'Empty selection');
  const gallery=path.join(out,'gallery'),raw=path.join(out,'cache','images');
  fs.mkdirSync(gallery,{recursive:true});
  fs.mkdirSync(raw,{recursive:true});
  const stats=[],failed=[];
  for(const g of rows){
    const input=path.join(raw,g.id+'.jpg'),dest=path.join(out,previewPath(g));
    try{
      if(!fs.existsSync(input)){
        if(!fetch)throw Error('No local copy. Supply --fetch to acquire original image.');
        const data=await download(g.download,true);
        if(g.inputHash)assert.equal(sha256(data),g.inputHash,'Source bytes changed. Review before updating.');
        fs.writeFileSync(input,data);
      }
      const data=fs.readFileSync(input);
      if(g.inputHash)assert.equal(sha256(data),g.inputHash,'Source bytes changed. Review before updating.');
      let image=fs.existsSync(dest)?fs.readFileSync(dest):null;
      if(!image||g.outputHash&&g.outputHash!==sha256(image))image=await preview(g,data);
      if(g.outputHash)assert.equal(sha256(image),g.outputHash,'Encoded WebP differs. Check sharp/libwebp versions.');
      const meta=await sharp(image).metadata();
      assert.equal(meta.format,'webp');
      if(!fs.existsSync(dest))fs.writeFileSync(dest,image);
      else if(sha256(fs.readFileSync(dest))!==sha256(image))throw Error('Prior output differs. Use a new empty staging directory.');
      stats.push({id:g.id,img:previewPath(g),width:meta.width,height:meta.height,bytes:image.length,inputHash:sha256(data),outputHash:sha256(image),fingerprint:await fingerprint(image)});
    }catch(e){
      failed.push({id:g.id,error:e.message});
      console.error(g.id,e.message,e.cause?.message||'');
      if(failed.length>=5&&stats.length<5)break;
    }
    if((stats.length+failed.length)%10===0||stats.length===1)console.log(rows.length,stats.length,failed.length);
  }
  const file=path.join(out,'stats-'+(kind||'all')+'.json');
  fs.writeFileSync(file,JSON.stringify({stats,failed},null,2)+'\n');
  console.log(file,stats.length,'previews',stats.reduce((a,b)=>a+b.bytes,0),'bytes',failed.length,'errors');
  if(failed.length)process.exitCode=1;
}
module.exports={preview,mediaRow,previewPath,sizeFor,fingerprint,hamming,build,sha256};
if(require.main===module){
  const [file,out,...flags]=process.argv.slice(2);
  if(!file||!out)throw Error('Supply selection.json and a staging directory');
  build(JSON.parse(fs.readFileSync(file)),out,{fetch:flags.includes('--fetch'),kind:flags.find(f=>['art','map'].includes(f))}).catch(e=>{console.error(e);process.exitCode=1;});
}
