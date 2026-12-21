'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const {sheet,pages,screenLegacy,legacyNames}=require('./proof.cjs');
test('All original gallery naming conventions survive checks after integration',()=>{
  assert.deepEqual(legacyNames(['0.webp','late0.webp','m10.webp','wm14675489.webp','cma94127.webp','README.md']),['0.webp','late0.webp','m10.webp']);
});
test('Proof pages hold a full row at the first boundary and reset positions for the next page',()=>{
  const rows=Array.from({length:61},(_,i)=>({id:'wm'+i}));
  assert.deepEqual(pages(rows,30).map(p=>[p.length,p[0].index,p.at(-1).index]),[[30,0,29],[30,30,59],[1,60,60]]);
  assert.throws(()=>pages(rows,0));
});
test('Review images preserve the intended grid and reject malformed labels',async()=>{
  const data=await sharp({create:{width:320,height:500,channels:3,background:'blue'}}).webp().toBuffer();
  const g={id:'wm2',from:1809};
  const m=await sharp(await sheet([{g,index:5,data}],{columns:2,tileWidth:230,tileHeight:240})).metadata();
  assert.equal(m.width,460);
  assert.equal(m.height,240);
  await assert.rejects(sheet([{g:{id:'<script>'},index:0,data}]));
});
test('Legacy duplicates are ignored within the old set and reported across the boundary',async()=>{
  const image=await sharp(Buffer.from('<svg width="250" height="200"><rect width="250" height="110" fill="#ee4"/><circle cx="110" cy="60" r="40" fill="#234"/></svg>')).webp().toBuffer();
  const result=await screenLegacy([{id:'wm6',data:image}],[{id:'0',data:image},{id:'1',data:image}]);
  assert.deepEqual(result.map(p=>[p.first,p.second]),[['wm6','0'],['wm6','1']]);
});
