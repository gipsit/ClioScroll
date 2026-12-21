'use strict';
const sharp=require('sharp');
const side=42;
function normalized(values){
  const avg=values.reduce((v,u)=>v+u,0)/values.length;
  const norm=Math.sqrt(values.reduce((v,u)=>v+(u-avg)**2,0));
  if(norm<1e-6)throw Error('Flat preview has no image detail');
  return Float32Array.from(values,u=>(u-avg)/norm);
}
// Check both low frequencies and local detail so similarly framed coins and
// ceramics do not count as repeated scans simply because of their outlines.
async function signature(input){
  const pixels=await sharp(input).flatten({background:'white'}).resize(side,side,{fit:'fill'}).greyscale().raw().toBuffer();
  const detail=[];
  for(let j=1;j<side-1;j++)for(let i=1;i<side-1;i++){
    const p=i+j*side;
    detail.push(4*pixels[p]-pixels[p-1]-pixels[p+1]-pixels[p-side]-pixels[p+side]);
  }
  return {light:normalized([...pixels]),detail:normalized(detail)};
}
function correlation(a,b){
  let total=0;
  for(let i=0;i<a.length;i++)total+=a[i]*b[i];
  return total;
}
function duplicates(rows,{minLight=.92,minDetail=.84}={}){
  const result=[];
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const a=rows[i],b=rows[j];
    if(a.legacy&&b.legacy)continue;
    const light=correlation(a.signature.light,b.signature.light);
    if(light<minLight)continue;
    const detail=correlation(a.signature.detail,b.signature.detail);
    if(detail>=minDetail)result.push({first:a.id,second:b.id,light:+light.toFixed(4),detail:+detail.toFixed(4)});
  }
  return result.sort((a,b)=>b.detail-a.detail);
}
module.exports={signature,duplicates};
