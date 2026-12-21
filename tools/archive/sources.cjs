'use strict';
// Public source metadata only. Local selection and resizing are separate steps.
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: pause } = require('node:timers/promises');
const AGENT = 'ClioScroll/2.0 (public-domain archive curation, https://github.com/gipsit/ClioScroll)';
const hosts = new Set(['commons.wikimedia.org','upload.wikimedia.org','thumb.wikimedia.org','openaccess-api.clevelandart.org','openaccess-cdn.clevelandart.org']);
const nextRequest = new Map();
function checkURL(input) {
  const u = new URL(input);
  if (u.protocol !== 'https:' || !hosts.has(u.hostname) || u.username || u.password || u.port) throw Error('Unexpected source URL '+input);
  return u;
}
function retryDelay(attempt,header) {
  const delay = header && !/^\d+$/.test(header) ? Date.parse(header)-Date.now() : Number(header)*1000;
  return Math.max(delay||0, 10000*2**attempt);
}
async function download(input, image=false) {
  const url = checkURL(input), site = url.hostname.split('.').slice(-2).join('.');
  const spacing = site==='wikimedia.org'?1550:1100;
  for (let attempt=0;attempt<5;attempt++) {
    await pause(Math.max(0,(nextRequest.get(site)||0)-Date.now()));
    nextRequest.set(site,Date.now()+spacing);
    let response, data;
    try {
      response = await fetch(url, {redirect:'error',signal:AbortSignal.timeout(90000),headers:{'User-Agent':AGENT,Accept:image?'image/jpeg,image/png,image/webp':'application/json'}});
      data = Buffer.from(await response.arrayBuffer());
    } catch(e) {
      if (attempt===4) throw e;
      console.warn('Network retry',url.hostname,e.cause?.code||e.message);
      nextRequest.set(site,Date.now()+retryDelay(attempt));
      continue;
    }
    let result;
    if (response.ok && image && /^image\/(?:jpeg|png|webp)/.test(response.headers.get('content-type'))) return data;
    if (response.ok && !image) {
      result=JSON.parse(data);
      if (!result.error) return result;
    }
    if (![429,500,502,503,504].includes(response.status) && !['maxlag','ratelimited','readonly'].includes(result?.error?.code)) {
      throw Error(url.href+' '+response.status+' '+(result?.error?.info||data.subarray(0,160).toString()));
    }
    const delay=retryDelay(attempt,response.headers.get('retry-after'));
    nextRequest.set(site,Date.now()+delay);
    console.warn('Throttled or temporarily unavailable',site,response.status,'waiting',delay,'ms');
  }
  throw Error('Source unavailable after retries '+url);
}
function mapQuery(more={}) {
  const q={action:'query',generator:'categorymembers',gcmtitle:'Category:Images_from_Geographicus',gcmtype:'file',gcmlimit:50,
    prop:'imageinfo',iiprop:'url|size|sha1|extmetadata',iiurlwidth:1280,
    iiextmetadatafilter:'Artist|DateTimeOriginal|ObjectName|LicenseShortName|License|Copyrighted|Restrictions|Categories|AttributionRequired',
    format:'json',formatversion:2,maxlag:5,...more};
  return 'https://commons.wikimedia.org/w/api.php?'+new URLSearchParams(q);
}
function artQuery(skip=0) {
  const q={cc0:1,has_image:1,limit:1000,skip,fields:'id,accession_number,title,creation_date,creation_date_earliest,creation_date_latest,culture,share_license_status,creditline,type,collection,department,images,creators,url,technique,is_highlight,cover_accession_number,find_spot,record_type'};
  return 'https://openaccess-api.clevelandart.org/api/artworks/?'+new URLSearchParams(q);
}
function clean(a) {
  const entities={nbsp:' ',amp:'&',quot:'"',lt:'<',gt:'>',apos:"'",ndash:'–',mdash:'—',rsquo:'’',lsquo:'‘'};
  return String(a??'').replace(/<[^>]*>/g,' ').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi,(ent,k)=>{
    if (k[0]!=='#') return entities[k]??ent;
    const n=Number(k.toLowerCase().replace(/^#x/,'0x').replace(/^#/,''));
    return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';
  }).replace(/\s+/g,' ').replace(/ ([,.)])/g,'$1').trim();
}
function withoutTracking(url) {
  const u=checkURL(url);
  for(const k of [...u.searchParams.keys()])if(k.startsWith('utm_'))u.searchParams.delete(k);
  return u.href;
}
function mapRow(p) {
  const i=p.imageinfo?.[0], m=i?.extmetadata;
  if (!m || !i.thumburl || !i.descriptionurl || !i.url) return null;
  const read=k=>clean(m[k]?.value);
  if(read('License')!=='pd' || read('LicenseShortName')!=='Public domain' || read('Copyrighted').toLowerCase()!=='false' || read('AttributionRequired')==='true' || read('Restrictions') || !read('DateTimeOriginal'))return null;
  return {kind:'map',id:'wm'+p.pageid,filename:p.title.slice(5),originalTitle:read('ObjectName'),
    credit:read('Artist'),dating:read('DateTimeOriginal'),source:i.descriptionurl,
    download:withoutTracking(i.thumburl),original:withoutTracking(i.url),sha1:i.sha1,
    width:i.thumbwidth,height:i.thumbheight,license:'Public domain',terms:'https://creativecommons.org/publicdomain/mark/1.0/',
    provider:'Wikimedia Commons',categories:read('Categories').split('|')};
}
function artRow(p) {
  const web=p.images?.web,from=p.creation_date_earliest,to=p.creation_date_latest;
  if(p.share_license_status!=='CC0'|| !web?.url || !p.creation_date || !p.culture?.[0] || !p.url ||
     !Number.isInteger(from)|| !Number.isInteger(to) || !from || !to || to<from)return null;
  const creator=(p.creators||[]).filter(c=>c.name && c.use_in_caption!==false).map(c=>[c.qualifier,c.name].filter(Boolean).join(' ')).join(', ');
  return {kind:'art',id:'cma'+p.id,accession:p.accession_number,title:clean(p.title),credit:creator,
    creditline:p.creditline,dating:p.creation_date,from,to,source:p.url,download:withoutTracking(web.url),
    width:+web.width,height:+web.height,license:'CC0 1.0',terms:'https://creativecommons.org/publicdomain/zero/1.0/',
    provider:'The Cleveland Museum of Art',culture:p.culture,type:p.type,collection:p.collection,department:p.department,
    technique:p.technique,highlight:p.is_highlight,cover:p.cover_accession_number,find:p.find_spot,record:p.record_type};
}
function json(file,data) {fs.writeFileSync(file,JSON.stringify(data)+'\n');}
async function collect(kind,out) {
  if(!['map','art'].includes(kind))throw Error('Use map or art');
  const cache=path.join(out,'cache',kind);
  fs.mkdirSync(cache,{recursive:true});
  let more={},index=0,seen=0,records=new Map();
  while(true) {
    const query=kind==='map'?mapQuery(more):artQuery(seen);
    const file=path.join(cache,index+'.json');
    const block=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):await download(query);
    if (block.warnings)console.warn(block.warnings);
    if (!fs.existsSync(file))json(file,block);
    const items=kind==='map'?block.query?.pages:block.data;
    if(!Array.isArray(items))throw Error('Unexpected metadata '+JSON.stringify(block).slice(0,180));
    for(const p of items){
      const row=kind==='map'?mapRow(p):artRow(p);
      if (row)records.set(row.id,row);
    }
    seen+=items.length;
    index++;
    console.log(kind,index,seen,records.size);
    if (kind==='map'?!block.continue:(!items.length || seen>=block.info.total))break;
    more=block.continue;
    if(index>100)throw Error('Unexpectedly long pagination');
  }
  json(path.join(out,kind+'.json'),[...records.values()]);
}
module.exports={mapRow,artRow,checkURL,artQuery,mapQuery,clean,retryDelay,download,collect};
if(require.main===module)collect(process.argv[2],process.argv[3]||'.').catch(e=>{console.error(e);process.exitCode=1;});
