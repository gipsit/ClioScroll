const {test}=require('node:test');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const {signature,duplicates}=require('./screen.cjs');
test('A re-encoded scan is found even with a new URL and format',async()=>{
  const raw=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640"><rect width="640" height="640" fill="#eee"/><circle cx="320" cy="320" r="220" fill="#353229"/><path d="M155,315l87,-89 180,132 -42,70Z" fill="#ffe6ac"/></svg>');
  const b=await sharp(raw).jpeg({quality:80}).toBuffer();
  const c=await sharp(b).resize(470).webp({quality:75}).toBuffer();
  const d=await sharp(b).flop().jpeg().toBuffer();
  const items=await Promise.all([b,c,d].map(async(data,id)=>({id,signature:await signature(data)})));
  assert.deepEqual(duplicates(items).map(p=>[p.first,p.second]),[[0,1]]);
});
test('A flat-color placeholder fails visual checks',async()=>{
  const flat=await sharp({create:{width:640,height:660,channels:3,background:'white'}}).webp().toBuffer();
  await assert.rejects(signature(flat),/no image detail/);
});
