const {test} = require('node:test');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const {preview, mediaRow, previewPath, sizeFor, fingerprint, hamming} = require('./preview.cjs');
const map = {kind:'map', id:'wm8990', source:'https://commons.wikimedia.org/wiki/File:Example.jpg',download:'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/b/test.jpg', license:'Public domain'};
const art = {kind:'art', id:'cma973', source:'https://clevelandart.org/art/1904.112',download:'https://openaccess-cdn.clevelandart.org/1904.112/1904.112_web.jpg',license:'CC0 1.0'};
test('No other rights, foreign data hosts, paths or malformed IDs can enter the offline bundle',()=>{
  assert.equal(mediaRow(map).id,'wm8990');
  assert.equal(previewPath(art),'gallery/cma973.webp');
  for(const bad of [{...map,license:'Unknown'},{...art,license:'Public domain'},{...art,id:'../a'},{...map,download:art.download},{...art,source:'https://example.com'},{...map,source:'https://commons.wikimedia.org.evil.invalid/wiki/File:Example.jpg'}])
    assert.throws(()=>mediaRow(bad));
});
test('Both previews use bounded WebP encoding without enlarging or cropping',async()=>{
  const sample=await sharp({create:{width:2400,height:1600,channels:3,background:'#33bbee'}}).png().toBuffer();
  for (const g of [map,art]) {
    const b=await preview(g,sample),m=await sharp(b).metadata();
    assert.equal(m.format,'webp');
    assert.ok(m.width<=sizeFor(g).width);
    assert.ok(Math.abs(m.width/m.height-1.5)<0.01);
    assert.ok(b.length<=sizeFor(g).maxbytes);
  }
  const small=await sharp(sample).resize(640).png().toBuffer();
  assert.equal((await sharp(await preview(map,small)).metadata()).width,640);
});
test('Unsafe or tiny sources cannot silently become a preview',async()=>{
  await assert.rejects(preview(art,Buffer.from('bad jpg')));
  const tiny=await sharp({create:{width:100,height:200,channels:3,background:'#33bbee'}}).jpeg().toBuffer();
  await assert.rejects(preview(art,tiny));
});
test('A dense tall antique chart stays within budget without cropping',async()=>{
  const {randomBytes}=require('node:crypto');
  const dense=await sharp(randomBytes(1280*1550),{raw:{width:1280,height:1550,channels:1}}).png().toBuffer();
  const output=await preview(map,dense);
  assert.ok(output.length<=sizeFor(map).maxbytes);
});
test('Image fingerprints identify repeated scans across JPG and WebP',async()=>{
  const a=await sharp(Buffer.from('<svg width="900" height="440"><rect width="900" height="440" fill="white"/><circle cx="300" cy="150" r="130" fill="#114488"/></svg>')).jpeg().toBuffer();
  const b=await sharp(a).resize(640).webp().toBuffer();
  assert.equal(hamming('ff','80'),7);
  assert.ok(hamming(await fingerprint(a),await fingerprint(b))<8);
});
