const {test}=require('node:test');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const {fitGrid,metrics,transform,renderLayer,validate,geoDistance}=require('./align.cjs');
const base={id:'wm123',width:90,height:90,bounds:[-3,-3,3,3],clip:[0,0,90,90],outputWidth:240,model:'quadratic'};
const samples=[];
for(const lon of [-3,0,3])for(const lat of [-3,0,3])samples.push([lon,lat,45+lon*10+lon*lat/2,45-lat*10+lon*lon/2]);
const c={...base,grid:samples,checks:[[1,2,56,25.5],[-2,1,24,37]],landmarks:[['Town',1,2,56,25.5]]};
test('Registration fits observed angular control points and scores withheld landmarks independently',()=>{
  const model=fitGrid(c);
  const [x,y]=transform(model,1,2);
  assert.ok(Math.abs(x-56)<0.001 && Math.abs(y-25.5)<0.001);
  const got=metrics(c,model);
  assert.ok(got.gridRMSEpx<0.001&&got.checkRMSEpx<0.001&&got.landmarkRMSEkm<0.01);
  const displaced={...c,landmarks:[['Town',1,2,55,29]]};
  assert.ok(metrics(displaced,model).landmarkRMSEkm>20);
});
test('Screening rejects singular control nets and out-of-sheet crop guides',()=>{
  assert.throws(()=>fitGrid({...c,grid:samples.map(p=>[0,0,...p.slice(2)])}));
  validate(c);
  assert.throws(()=>validate({...c,bounds:[3,3,-3,-3]}));
  assert.throws(()=>validate({...c,clip:[-20,0,90,90]}));
});
test('Geographic distance crosses the antimeridian correctly',()=>{
  assert.ok(Math.abs(geoDistance([179,0],[-179,0])-222.39)<0.1);
});
test('A wrapped world chart is continuous inside its west and east limits',()=>{
  const grid=[];
  for(const x of [-20,20,100,200,300])for(const y of [-60,0,60]){
    grid.push([x,y,(x+30)/4,40-15*Math.asinh(Math.tan(y*Math.PI/180))]);
  }
  const cal={...c,model:'mercator',wrapStart:-30,grid,bounds:[-180,-60,180,75]};
  const model=fitGrid(cal);
  assert.ok(Math.abs(transform(model,-60,0)[0]-82.5)<0.01);
  assert.ok(Math.abs(transform(model,60,0)[0]-22.5)<0.01);
});
test('A north-up overlay keeps colors, clear outside-sheet pixels, and angular aspect ratio',async()=>{
  const b=await sharp(Buffer.from('<svg width="90" height="90"><rect width="90" height="45" y="0" fill="red"/><rect width="90" height="45" y="45" fill="blue"/></svg>')).png().toBuffer();
  const out=await renderLayer({...c,clip:[30,5,60,85]},b);
  const {data,info}=await sharp(out).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  assert.equal(info.width,240);assert.equal(info.height,240);
  function pixel(x,y){const index=(x+y*info.width)*4;return data.subarray(index,index+4)}
  assert.ok(pixel(121,20)[0]>245&&pixel(121,218)[2]>245);
  assert.equal(pixel(2,98)[3],0);
});
test('Cartouches and separately scaled insets are masked in source pixels',async()=>{
  const b=await sharp({create:{width:180,height:180,channels:3,background:'white'}}).png().toBuffer();
  const exclude=[[[35,35],[55,35],[55,55],[35,55]],[[64,42],[72,42],[72,50],[64,50]]];
  const out=await renderLayer({...c,exclude},b);
  const {data,info}=await sharp(out).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const alpha=(x,y)=>data[(x+y*info.width)*4+3];
  assert.equal(alpha(120,120),0);
  assert.equal(alpha(202,120),0);
  assert.equal(alpha(48,120),255);
  assert.throws(()=>validate({...c,exclude:[[[20,30],[20,90],[94,40]]]}));
  assert.throws(()=>validate({...c,exclude:[[[30,40],[50,60]]]}));
});
test('Fit controls and check points must have distinct coordinates',()=>{
  assert.throws(()=>validate({...c,checks:[c.grid[0],c.checks[0]]}));
});
