'use strict';
// Offline reprojection into ClioScroll's longitude/latitude plane.
// Control points and checkpoints measure the printed graticule. Landmarks are
// independent checks against the modern locations, never targets for the fit.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),sharp=require('sharp');
const {createHash}=require('node:crypto');
const rad=Math.PI/180;
const meanSquare=rows=>Math.sqrt(rows.reduce((n,v)=>n+v*v,0)/rows.length);
const round=x=>Math.round(x*1000)/1000;
function validate(c){
  assert.match(c.id,/^wm\d+$/);
  assert.ok(['quadratic','cubic','sinusoidal','mercator'].includes(c.model));
  const [w,s,e,n]=c.bounds,[l,t,r,b]=c.clip;
  assert.ok(-180<=w&&w<e&&e<=180&&-89<=s&&s<n&&n<=89);
  assert.ok(l>=0&&t>=0&&r<=c.width&&b<=c.height&&r>l&&b>t);
  assert.ok(c.outputWidth>=160&&c.outputWidth<=5500);
  assert.ok(c.grid.length>=6&&c.checks.length>=2&&c.landmarks.length>=1);
  const controlKeys=[...c.grid,...c.checks].map(([lon,lat])=>[lon,lat].join(','));
  assert.equal(new Set(controlKeys).size,controlKeys.length,'Reused angular control or check point');
  for(const polygon of c.exclude||[]){
    assert.ok(polygon.length>=3);
    for(const [x,y] of polygon)assert.ok(Number.isFinite(x)&&x>=0&&x<=c.width&&Number.isFinite(y)&&y>=0&&y<=c.height);
  }
  for(const [lon,lat,x,y] of [...c.grid,...c.checks,...c.landmarks.map(v=>v.slice(1))]){
    assert.ok([lon,lat,x,y].every(Number.isFinite));
    assert.ok(Math.abs(lat)<90&&Math.abs(lon)<=540&&x>=0&&x<=c.width&&y>=0&&y<=c.height,JSON.stringify([c.id,lon,lat,x,y]));
  }
}
function inside(poly,x,y){
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>y)!==(b[1]>y)&&x<a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))hit=!hit;
  }
  return hit;
}
function terms(m,lon,lat){
  if(m.wrapStart!=null)lon=((lon-m.wrapStart)%360+360)%360+m.wrapStart;
  const l=(lon-m.cx)/m.hx,f=(lat-m.cy)/m.hy;
  if(m.model==='mercator')return [1,l,Math.asinh(Math.tan(lat*rad))];
  if(m.model==='sinusoidal'){
    const cos=Math.cos(lat*rad);
    return [1,l*cos,cos,f,f*l*cos];
  }
  const base=[1,l,f,l*l,l*f,f*f];
  if(m.model==='cubic')base.push(l*l*l,l*l*f,l*f*f,f*f*f);
  return base;
}
function fitGrid(c){
  const [w,s,e,n]=c.bounds;
  const m={model:c.model,wrapStart:c.wrapStart,cx:(w+e)/2,hx:(e-w)/2,cy:(s+n)/2,hy:(n-s)/2};
  const basis=c.grid.map(([lon,lat,x,y])=>[...terms(m,lon,lat),x,y]);
  const size=basis[0].length-2;
  const matrix=Array.from({length:size},(_,i)=>Array.from({length:size+2},(_,j)=>basis.reduce((v,t)=>v+t[i]*t[j],0)));
  for(let i=0;i<size;i++){
    let pivot=i;
    for(let j=i+1;j<size;j++)if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i]))pivot=j;
    [matrix[i],matrix[pivot]]=[matrix[pivot],matrix[i]];
    const divisor=matrix[i][i];
    if(!(Math.abs(divisor)>1e-10))throw Error('Insufficient independent graticule intersections '+c.id);
    for(let j=i;j<size+2;j++)matrix[i][j]/=divisor;
    for(let row=0;row<size;row++){
      if(row===i)continue;
      const k=matrix[row][i];
      for(let j=i;j<size+2;j++)matrix[row][j]-=k*matrix[i][j];
    }
  }
  m.x=matrix.map(r=>r[size]);m.y=matrix.map(r=>r[size+1]);
  return m;
}
function transform(m,lon,lat){
  const t=terms(m,lon,lat);let x=0,y=0;
  for(let i=0;i<t.length;i++){x+=m.x[i]*t[i];y+=m.y[i]*t[i]}
  return [x,y];
}
function invert(m,x,y,lon,lat){
  const step=0.0001;
  for(let i=0;i<10;i++){
    const [u,v]=transform(m,lon,lat),[u1,v1]=transform(m,lon+step,lat),[u2,v2]=transform(m,lon,lat+step);
    const a=(u1-u)/step,b=(v1-v)/step,c=(u2-u)/step,d=(v2-v)/step;
    const det=a*d-b*c;
    if(!Number.isFinite(det)||Math.abs(det)<1e-8)throw Error('Singular local registration');
    lon+=((x-u)*d-(y-v)*c)/det;
    lat+=((y-v)*a-(x-u)*b)/det;
    if(Math.hypot(x-u,y-v)<1e-7)break;
  }
  return [lon,lat];
}
function geoDistance([x,y],[u,v]){
  const a=Math.sin((y-v)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((x-u)*rad/2)**2;
  return 2*6371.0088*Math.asin(Math.sqrt(Math.min(a,1)));
}
function metrics(c,m=fitGrid(c)){
  const judge=([lon,lat,x,y])=>{
    const [px,py]=transform(m,lon,lat);
    const observed=invert(m,x,y,lon,lat);
    const km=geoDistance([lon,lat],observed);
    return {target:[lon,lat],observed:observed.map(round),px:round(Math.hypot(px-x,py-y)),km:round(km)};
  };
  const grid=c.grid.map(judge),checks=c.checks.map(judge),landmarks=c.landmarks.map(([name,...coords])=>({name,...judge(coords)}));
  const rms=(arr,key)=>round(meanSquare(arr.map(g=>g[key])));
  return {gridCount:grid.length,gridRMSEpx:rms(grid,'px'),checkCount:checks.length,checkRMSEpx:rms(checks,'px'),checkRMSEkm:rms(checks,'km'),landmarkCount:landmarks.length,landmarkRMSEkm:rms(landmarks,'km'),checkMaxKm:Math.max(...checks.map(g=>g.km)),landmarkMaxKm:Math.max(...landmarks.map(g=>g.km)),checks,landmarks};
}
async function renderLayer(c,input){
  validate(c);
  const m=fitGrid(c),[w,s,e,n]=c.bounds,[l,t,r,b]=c.clip;
  const {data,info}=await sharp(input).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  const rw=info.width,rh=info.height,rx=rw/c.width,ry=rh/c.height;
  assert.equal(info.channels,3);
  assert.ok(Math.abs(rx/ry-1)<0.005,'Source aspect ratio changed '+c.id);
  const width=c.outputWidth,height=Math.round(width*(n-s)/(e-w));
  assert.ok(height>=20&&height<=6000);
  const out=Buffer.alloc(width*height*4);
  const masks=(c.exclude||[]).map(poly=>{
    const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
    return {poly,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)};
  });
  for(let j=0;j<height;j++){
    const lat=n-(j+.5)*(n-s)/height;
    next:for(let i=0;i<width;i++){
      const lon=w+(i+.5)*(e-w)/width;
      const [u,v]=transform(m,lon,lat);
      if(u<l||u>=r||v<t||v>=b)continue;
      for(const mask of masks){
        if(u>=mask.minX&&u<=mask.maxX&&v>=mask.minY&&v<=mask.maxY&&inside(mask.poly,u,v))continue next;
      }
      const x=u*rx-.5,y=v*ry-.5,x0=Math.floor(x),y0=Math.floor(y);
      if(x0<0||x0+1>=rw||y0<0||y0+1>=rh)continue;
      const a=x-x0,d=y-y0,off=(j*width+i)*4,p=(y0*rw+x0)*3,q=p+rw*3;
      for(let k=0;k<3;k++){
        const p0=data[p+k]*(1-a)+data[p+3+k]*a,p1=data[q+k]*(1-a)+data[q+3+k]*a;
        out[off+k]=Math.round(p0*(1-d)+p1*d);
      }
      out[off+3]=255;
    }
  }
  return sharp(out,{raw:{width,height,channels:4}}).webp({quality:c.quality||83,effort:5,smartSubsample:true}).toBuffer();
}
async function buildLayers(config,out,{fetch=false,preview=false}={}){
  const dir=path.join(out,'overlays'),cache=path.join(out,'cache','full');
  const results=[];
  fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(cache,{recursive:true});
  for(const c of config){
    validate(c);
    const input=preview?path.join(out,'gallery',c.id+'.webp'):path.join(cache,c.id+'.jpg');
    if(!fs.existsSync(input)){
      assert.ok(fetch&&!preview,'Missing input '+input);
      const {download}=require('./sources.cjs');
      assert.equal(new URL(c.original).hostname,'upload.wikimedia.org');
      const data=await download(c.original,true);
      assert.equal(createHash('sha1').update(data).digest('hex'),c.sha1,'Changed source file '+c.id);
      fs.writeFileSync(input,data);
    }
    const raw=fs.readFileSync(input);
    if(!preview)assert.equal(createHash('sha1').update(raw).digest('hex'),c.sha1,'Changed source file '+c.id);
    const data=await renderLayer(c,raw);
    const {width,height}=await sharp(data).metadata();
    const img='overlays/'+c.id+(preview?'-proof':'')+'.webp';
    fs.writeFileSync(path.join(out,img),data);
    const result={id:c.id,year:c.year,bounds:c.bounds,img,width,height,bytes:data.length,outputHash:createHash('sha256').update(data).digest('hex'),...metrics(c)};
    results.push(result);
    console.log(c.id,'grid check',result.checkRMSEkm,'km, landmarks',result.landmarkRMSEkm,'km, bytes',data.length);
  }
  fs.writeFileSync(path.join(out,preview?'alignment-proof.json':'alignment.json'),JSON.stringify(results,null,2)+'\n');
}
module.exports={fitGrid,metrics,transform,invert,renderLayer,validate,geoDistance,buildLayers};
if(require.main===module){
  const [file,out='.',...args]=process.argv.slice(2);
  const config=JSON.parse(fs.readFileSync(file));
  if(args.includes('--check'))for(const c of config)console.log(c.id,metrics(c));
  else buildLayers(config,out,{fetch:args.includes('--fetch'),preview:args.includes('--preview')}).catch(e=>{console.error(e);process.exitCode=1;});
}
