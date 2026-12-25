/* Body report reader. read(file) turns a PDF, CSV, Excel, Word, text, JSON or web page file into rows of cells.
   parse(rows) finds the body numbers in those rows. parse() has no DOM in it, so it can be tested on its own. */
(function(){
const W=typeof window!=='undefined'?window:globalThis;
/* key, name, unit, group, good direction (1 more, -1 less, 0 inside the range), lowest and highest believable value, change smaller than this counts as the same */
const G=['Body composition','Water','Fat and metabolism','Fat in each part','Muscle in each part','Tape measurements','Machine suggestions'];
const M=[
['kg','Weight','kg',0,0,30,250,.4],['fm','Body fat','kg',0,-1,1,150,.4],['sfm','Fat under the skin','kg',0,-1,1,130,.4],['ffm','Fat-free mass','kg',0,1,15,150,.4],['mus','Total muscle','kg',0,1,12,130,.4],['smm','Skeletal muscle','kg',0,1,6,90,.3],['pro','Protein','kg',0,1,2,40,.2],['mnr','Minerals','kg',0,1,.5,12,.1],['bone','Bone mass','kg',0,1,.5,10,.1],['bcm','Body cell mass','kg',0,1,8,100,.3],
['tbw','Total body water','kg',1,0,10,110,.4],['icw','Water inside cells','kg',1,0,6,70,.3],['ecw','Water outside cells','kg',1,0,4,50,.3],['wat','Body water','%',1,0,25,80,.8],
['bmi','BMI','',2,0,10,70,.2],['bf','Body fat','%',2,-1,3,65,.6],['sfr','Fat under the skin','%',2,-1,1,60,.6],['mr','Muscle rate','%',2,1,20,95,.6],['whr','Waist to hip','',2,-1,.5,1.6,.02],['vf','Visceral fat level','',2,-1,1,60,.9],['obd','Obesity degree','%',2,0,40,300,1],['bmr','Calories at rest (BMR)','kcal',2,1,600,5000,20],
...[['tr','Trunk'],['ra','Right arm'],['la','Left arm'],['rl','Right leg'],['ll','Left leg']].flatMap(([k,n])=>[['f_'+k,n+' fat','kg',3,-1,.05,80,.1],['r_'+k,n+' fat','%',3,-1,1,75,.7]]),
...[['tr','Trunk'],['ra','Right arm'],['la','Left arm'],['rl','Right leg'],['ll','Left leg']].map(([k,n])=>['m_'+k,n+' muscle','kg',4,1,.3,70,.1]),
['neck','Neck','cm',5,0,22,65,.5],['chest','Chest','cm',5,0,55,190,.7],['waist','Waist','cm',5,-1,45,220,.7],['hip','Hip','cm',5,0,55,220,.7],['arm','Upper arm','cm',5,1,14,70,.4],['thigh','Thigh','cm',5,1,28,110,.5],['calf','Calf','cm',5,1,18,75,.4],['score','Score','points',6,1,1,150,1],['bage','Body age','years',6,-1,5,120,1],['dci','Daily calories','kcal',6,0,500,8000,20],['ideal','Ideal weight','kg',6,0,30,200,.4],['wc','Weight to change','kg',6,0,-150,150,.4],['fc','Fat to change','kg',6,0,-150,150,.4],['mc','Muscle to change','kg',6,0,-60,60,.4]].map(([k,n,u,g,dir,lo,hi,th])=>({k,n,u,g,dir,lo,hi,th}));
const BY={};M.forEach(m=>BY[m.k]=m);
const MASS=new Set(M.filter(m=>m.u==='kg').map(m=>m.k)),LEN=new Set(['h',...M.filter(m=>m.u==='cm').map(m=>m.k)]);

/* which body number is this label? unit helps when the name is cut short, as in "Right Arm Fat Ra" */
function which(label,cat,unit){
  const c=label.toLowerCase().replace(/[^a-z]/g,'').replace(/^(obesitymetab(ol(ism|ic)?)?|obesityandmetab(olism)?|bodycomposition?|hydration)(?=[a-z]{3})/,''),all=((cat||'')+label).toLowerCase().replace(/[^a-z]/g,'');if(c.length<2)return null;
  if(/^(suggested|target|recommended)?(weight|fat|bodyfat|muscle)(control|tochange)$/.test(c))return/weight/.test(c)?'wc':/fat/.test(c)?'fc':'mc';
  if(/^(ideal|standard)weight$/.test(c))return'ideal';if(/^(bodyage|physicalage|metabolicage)$/.test(c))return'bage';if(/^dci$|dailycalor/.test(c))return'dci';if(/^(inbody|health|body|total|test)?score$/.test(c))return'score';
  if(/control|target|ideal|recommend|desir|goal|previous|birth|score|type|change|tolose|togain|standardweight|normalweight|normalrange/.test(c))return null;
  const pct=unit==='%'||(!unit&&/rate|ratio|percent|pct|pbf/.test(c));
  const part=/trunk|torso/.test(c)?'tr':/right.*arm|arm.*right|rightupperlimb/.test(c)?'ra':/left.*arm|arm.*left|leftupperlimb/.test(c)?'la':/right.*(leg|lowerlimb)|leg.*right/.test(c)?'rl':/left.*(leg|lowerlimb)|leg.*left/.test(c)?'ll':null;
  if(part){const own=/fat|musc|lean/.test(c)?c:all;if(/musc|lean/.test(own))return pct?null:'m_'+part;if(/fat/.test(own))return(pct?'r_':'f_')+part;return null}
  if(/^bmi|bodymassind/.test(c))return'bmi';
  if(/basal|bmr|restingmetab|metabolicrate/.test(c))return'bmr';
  if(/waist.*hip|^whr/.test(c))return'whr';
  if(/viscer|^vfa?l/.test(c))return/area/.test(c)||unit==='kg'?null:'vf';
  if(/^obesity(degree?|rate)?$|degreeofobes/.test(c)&&(unit==='%'||!unit))return'obd';
  if(/subcut|subskin|underskin/.test(c))return pct?'sfr':'sfm';
  if(/(ecw|extracell).*(tbw|ratio)/.test(c))return null;
  if(/intracell|icw/.test(c))return'icw';if(/extracell|ecw/.test(c))return'ecw';
  if(/bodywat|totalwat|^tbw|moisture|^water|hydrationrate/.test(c))return pct?'wat':'tbw';
  if(/fatfree|^removefat|^ffm|lean(body)?mass|^lbm/.test(c))return pct?null:'ffm';
  if(/skeletalmus|^smm|^skeletal/.test(c))return pct?null:'smm';
  if(/bodycell|^bcm|^cell(mass)?$/.test(c))return'bcm';
  if(/bone/.test(c))return pct?null:'bone';
  if(/protein/.test(c))return pct?null:'pro';if(/mineral/.test(c))return pct?null:'mnr';
  if(/muscle/.test(c))return/quality|strength/.test(c)?null:pct?'mr':'mus';if(/softlean|^slm/.test(c))return'mus';
  if(/bodyfat|fatmass|^bfm|^pbf|fatrate|fatpercent|percentfat|^fat$/.test(c))return pct?'bf':unit==='kg'||/mass|bfm/.test(c)?'fm':'bf';
  if(/weight/.test(c))return'kg';if(/height|^stature/.test(c))return'h';if(/^age|ageyears|yourage/.test(c))return'age';if(/^sex|^gender/.test(c))return'sex';
  const t=/^(neck|chest|waist|hips?|thigh|calf|upperarm|bicep|arm)/.exec(c);if(t&&(unit==='cm'||!unit))return{hips:'hip',upperarm:'arm',bicep:'arm'}[t[1]]||t[1];
  return null}
const UN=s=>/%|percent/i.test(s)?'%':/\bkcal|calorie|\bcal\b/i.test(s)?'kcal':/kgs?(?![a-z])|kilogram/i.test(s)?'kg':/\blbs?\b|pound/i.test(s)?'lb':/\bcms?\b|centim/i.test(s)?'cm':/\b(in|inch|inches)\b/i.test(s)?'in':'';
const N='\\d{1,3}(?:,\\d{3})+(?:\\.\\d+)?|\\d+(?:[.,]\\d+)?';
const val=t=>{t=String(t).trim();if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t))t=t.replace(/,/g,'');else t=t.replace(',','.');return Number(t)};
const clean=s=>String(s??'').replace(/ï»¿|\ufeff/g,'').replace(/m\s*(\^\s*2|²)|\bm2\b/gi,'m').replace(/[\u2010-\u2015\u2212~～]/g,'-').replace(/\u00a0/g,' ').trim();
const round=(x,d=1)=>{const k=10**d;return Math.round(x*k)/k};
const conv=(k,v,u)=>{if(u==='lb'&&MASS.has(k))v*=.45359237;if(u==='in'&&LEN.has(k))v*=2.54;if(k==='h'&&v>1&&v<2.5&&u!=='cm')v*=100;return round(v,k==='whr'?2:k==='bmr'?0:1)};
const okv=(k,v)=>k==='h'?v>=120&&v<=225:k==='age'?v>=10&&v<=95:BY[k]&&v>=BY[k].lo&&v<=BY[k].hi;

/* dates: 2026-12-20, 20/12/2026 (day first), 20 Dec 2026, Dec 20, 2026 */
const MON='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
function date(s){s=String(s);let m,y,o,d;
  if(m=/(20\d\d)[-\/.](\d{1,2})[-\/.](\d{1,2})/.exec(s))[,y,o,d]=m;
  else if(m=/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](20\d\d)\b/.exec(s)){[,d,o,y]=m;if(+o>12)[d,o]=[o,d]}
  else if(m=/\b(\d{1,2})(?:st|nd|rd|th)?[\s-]*([a-z]{3})[a-z]*\.?,?[\s-]*(20\d\d)/i.exec(s)){d=m[1];o=MON.indexOf(m[2].toLowerCase())+1;y=m[3]}
  else if(m=/\b([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)/i.exec(s)){d=m[2];o=MON.indexOf(m[1].toLowerCase())+1;y=m[3]}
  else return null;
  const t=new Date(+y,o-1,+d);if(t.getMonth()!==o-1||t.getDate()!==+d||t>Date.now()+864e5||+y<2005)return null;
  return y+'-'+String(o).padStart(2,'0')+'-'+String(d).padStart(2,'0')}

/* one line: label, number, unit, normal range, status */
function line(cells){
  const cs=cells.map(clean).filter(x=>x!=='');if(!cs.length)return null;
  let i=cs.findIndex((x,j)=>j&&new RegExp('^(-?(?:'+N+'))(?!\\s*-\\s*\\d)').test(x)),lab,cat='',rest;
  if(i>0){lab=cs[i-1];cat=cs.slice(0,i-1).join(' ');const m=new RegExp('^(-?(?:'+N+'))(.*)$','s').exec(cs[i]);rest=[m[1],m[2],...cs.slice(i+1)]}
  else{const m=new RegExp('^([^\\d]*?[a-z)%][^\\d]*?)[\\s:=]*((?:(?<=\\s)-)?(?:'+N+'))(.*)$','is').exec(cs.join('  '));if(!m){const x=/(?:^|\W)(sex|gender)\W+(male|female|man|woman|m|f)\b/i.exec(cs.join(' '));return x?{k:'sex',v:/^(f|w)/i.test(x[2])?'f':'m'}:null}lab=m[1];rest=[m[2],m[3]]}
  const tail=rest.slice(1).join(' '),before=(tail.split(/\d/)[0]||'')+' ',u=UN(before)||UN(lab);let k=which(lab,cat,u);
  if(!k&&cat){k=which(cat,'',u)}if(!k||k==='sex')return null;
  let v=conv(k,val(rest[0]),u);if(v<0&&!['wc','fc','mc'].includes(k))v=-v;if(!okv(k,v))return null;
  const r=new RegExp('('+N+')\\s*(?:-|to)\\s*('+N+')').exec(tail),o={k,v};
  if(r){const a=conv(k,val(r[1]),u),b=conv(k,val(r[2]),u);if(b>a&&a>=0&&b<v*6)o.r=[a,b]}
  const st=/(slightly |borderline |below |above |very )?(normal|low|high|optimal|average|standard|over|under|good|healthy|obese)\b/i.exec(tail);if(st&&!o.r)o.s=st[0].trim();
  return o}
const pack=(items,d)=>{const o={d,v:{},r:{},s:{},x:{}};for(const q of items){if(!q)continue;if(['h','age','sex'].includes(q.k)){o.x[q.k]??=q.v;continue}if(q.k in o.v)continue;o.v[q.k]=q.v;if(q.r)o.r[q.k]=q.r;if(q.s)o.s[q.k]=q.s}
  const v=o.v;if(v.kg){if(v.bf&&!v.fm)v.fm=round(v.kg*v.bf/100);if(v.fm&&!v.bf)v.bf=round(v.fm/v.kg*100);if(v.fm&&!v.ffm)v.ffm=round(v.kg-v.fm);if(!o.x.h&&v.bmi){o.x.h=round(Math.sqrt(v.kg/v.bmi)*100,0);o.x.hEst=1}}
  if(!o.x.sex&&o.r.bf){const[a,b]=o.r.bf;if(b<=21&&a<=13){o.x.sex='m';o.x.sEst=1}else if(a>=17){o.x.sex='f';o.x.sEst=1}}
  return o};
const size=o=>Object.keys(o.v).length;

function parse(rows){
  rows=rows.map(r=>r.map(clean)).filter(r=>r.some(Boolean));let out=[];
  /* a table with one column for each body number and one row for each day */
  for(let i=0;i<rows.length-1&&!out.length;i++){
    const ks=rows[i].map(c=>/^\d/.test(c)?null:which(c,'',UN(c)));if(new Set(ks.filter(Boolean)).size<3)continue;
    if(ks.filter((k,j)=>k&&/^\d/.test(rows[i+1][j]||'')).length<3)continue;
    for(const r of rows.slice(i+1)){const d=r.map((c,j)=>/birth|dob/i.test(rows[i][j]||'')?null:date(c)).find(Boolean)||null;
      out.push(pack(ks.map((k,j)=>{if(!k||!r[j])return null;if(k==='sex')return{k,v:/^(f|w)/i.test(r[j])?'f':'m'};const v=conv(k,val((/[\d.,]+/.exec(r[j])||[''])[0]),UN(r[j].replace(/[\d.,]/g,''))||UN(rows[i][j]));return okv(k,v)?{k,v}:null}),d))}
    out=out.filter(o=>size(o)>=2)}
  /* a table with one column for each date */
  for(let i=0;i<rows.length-1&&!out.length;i++){const ds=rows[i].map((c,j)=>[j,date(c)]).filter(x=>x[1]);if(ds.length<2||rows[i].some(c=>/birth/i.test(c)))continue;
    const t=ds.map(([j,d])=>pack(rows.slice(i+1).map(r=>r[j]?line([...r.slice(0,ds[0][0]),r[j]]):null),d)).filter(o=>size(o)>=2);if(t.length>1)out=t}
  if(!out.length){const its=rows.map(line);let d=null;const dr=rows.map(r=>r.join(' ')).filter(t=>!/birth|dob/i.test(t));d=dr.filter(t=>/date|test|time|day|on:/i.test(t)).map(date).find(Boolean)||dr.map(date).find(Boolean)||null;
    /* some reports print the name on one line and the number on the next */
    const o=pack(its,d);if(size(o)<3){const j=[];for(let i=0;i<rows.length-1;i++)if(!its[i]&&/^\d/.test(rows[i+1][0]||'')&&!/\d/.test(rows[i].join('')))j.push(line([...rows[i],...rows[i+1]]));const q=pack([...its,...j],d);if(size(q)>size(o))return size(q)?[q]:[]}
    if(size(o))out=[o]}
  const seen=new Set();return out.filter(o=>{const k=o.d||'';if(k&&seen.has(k))return false;seen.add(k);return true}).sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1).slice(-24)}

/* several files or photos: the same day (or no day) is one report */
function merge(ls){const all=ls.flat(),days=[...new Set(all.map(o=>o.d).filter(Boolean))],by={};for(const o of all){const k=o.d||(days.length===1?days[0]:'');if(!by[k]){by[k]={...o,d:o.d||(k||null)};continue}const t=by[k];for(const p of['v','r','s','x'])t[p]={...o[p],...t[p]}}
  return Object.values(by).sort((a,b)=>(a.d||'9')<(b.d||'9')?-1:1)}
/* one report as the same table people can open in Excel and add again */
function toCsv(o){const q=x=>/[",\n]/.test(x)?'"'+String(x).replace(/"/g,'""')+'"':x,rows=[['Category','Metric','Measurement','Unit','Normal Range','Status'],['Profile','Test Date',o.d,'','','']];for(const k of['age','h','sex'])if(o.x?.[k])rows.push(['Profile',{age:'Age',h:'Height',sex:'Gender'}[k],k==='sex'?(o.x[k]==='f'?'Female':'Male'):o.x[k],{age:'years',h:'cm',sex:''}[k],'','']);
  const long={fm:'Body Fat Mass',bf:'Body Fat Rate',sfm:'Subcutaneous Fat Mass',sfr:'Subcutaneous Fat Rate',icw:'Intracellular Water',ecw:'Extracellular Water',wat:'Body Water Rate',bmr:'Basal Metabolic Rate',whr:'Waist-to-Hip Ratio',wc:'Weight Control',fc:'Fat Control',mc:'Muscle Control'};
  for(const m of M)if(o.v[m.k]!=null){const r=o.r?.[m.k],p=place(o.v[m.k],r);rows.push([G[m.g],long[m.k]||m.n+(m.g===3?m.u==='%'?' Rate':' Mass':''),o.v[m.k],m.u,r?r.join(' - '):'',r?p[0].toUpperCase()+p.slice(1):o.s?.[m.k]||''])}
  return rows.map(r=>r.map(q).join(',')).join('\r\n')}
/* ---------- files ---------- */
function csv(t){const head=t.slice(0,4000),sep=['\t',';',',','|'].map(s=>[s,head.split('\n').filter(l=>l.includes(s)).length+head.split(s).length/1e4]).sort((a,b)=>b[1]-a[1])[0][0],out=[];let r=[],c='',q=false;
  for(let i=0;i<t.length;i++){const x=t[i];if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}else if(x==='"'&&!c.trim()){q=true;c=''}else if(x===sep){r.push(c);c=''}else if(x==='\n'||x==='\r'){if(c||r.length){r.push(c);out.push(r);r=[];c=''}}else c+=x}
  if(c||r.length){r.push(c);out.push(r)}return out}
function json(j){const out=[],walk=(o,p)=>{if(Array.isArray(o)&&o.length&&o.every(x=>x&&typeof x==='object'&&!Array.isArray(x))&&Object.keys(o[0]).filter(k=>which(k,'',UN(k.replace(/_/g,' ')))).length>=3){const ks=Object.keys(o[0]);out.push(ks,...o.map(x=>ks.map(k=>x[k])));return}if(Array.isArray(o)&&o.every(x=>typeof x!=='object')){out.push(o);return}
  if(o&&typeof o==='object'){if(('value'in o)&&(o.name||o.metric||o.label||p)){out.push([o.name||o.metric||o.label||p,o.value,o.unit||'',o.range||o.normal_range||(o.min!=null&&o.max!=null?o.min+' - '+o.max:'')]);return}for(const k in o)walk(o[k],Array.isArray(o)?p:k)}else if(o!=null)out.push([p.replace(/_/g,' '),o])};walk(j,'');return out}
async function unzip(buf){const d=new DataView(buf),u=new Uint8Array(buf);let e=buf.byteLength-22;while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
  const f={};let p=d.getUint32(e+16,true);for(let n=d.getUint16(e+10,true);n--;){const m=d.getUint16(p+10,true),cs=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),at=d.getUint32(p+42,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));f[name]={m,cs,at};p+=46+nl+xl+cl}
  return{names:Object.keys(f),async text(n){const x=f[n];if(!x)return'';const s=x.at+30+d.getUint16(x.at+26,true)+d.getUint16(x.at+28,true),b=u.subarray(s,s+x.cs);if(!x.m)return new TextDecoder().decode(b);
    const rd=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),ch=[];let tot=0;for(;;){const{done,value}=await rd.read();if(done)break;tot+=value.length;if(tot>4e7)throw Error('big');ch.push(value)}return new Blob(ch).text()}}}
const xml=t=>new DOMParser().parseFromString(t,'application/xml'),tags=(n,t)=>[...n.getElementsByTagName('*')].filter(e=>e.localName===t);
async function office(buf){const z=await unzip(buf);
  if(z.names.includes('word/document.xml')){const x=xml(await z.text('word/document.xml')),out=[],txt=n=>tags(n,'t').map(t=>t.textContent).join('');for(const n of[...x.getElementsByTagName('*')]){if(n.localName==='tr')out.push(tags(n,'tc').map(txt));else if(n.localName==='p'&&!n.closest('tc,w\\:tc')){let q=n.parentNode;while(q&&q.localName!=='tc')q=q.parentNode;if(!q){const s=tags(n,'t').map(t=>t.textContent).join('');if(s)out.push(s.split('\t'))}}}return out}
  if(z.names.includes('content.xml')){const x=xml(await z.text('content.xml'));return tags(x,'table-row').map(r=>tags(r,'table-cell').map(c=>c.textContent)).concat(tags(x,'p').map(p=>[p.textContent]))}
  const sh=z.names.filter(n=>/^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));if(!sh.length)throw Error('type');
  const ss=tags(xml(await z.text('xl/sharedStrings.xml')||'<a/>'),'si').map(s=>tags(s,'t').map(t=>t.textContent).join('')),out=[];
  for(const n of sh.slice(0,8))for(const r of tags(xml(await z.text(n)),'row')){const row=[];for(const c of tags(r,'c')){const col=[...(c.getAttribute('r')||'').replace(/\d/g,'')].reduce((a,x)=>a*26+x.charCodeAt(0)-64,0)-1,t=c.getAttribute('t'),v=tags(c,'v')[0]?.textContent??'';let q=t==='s'?ss[+v]??'':t==='inlineStr'?tags(c,'t').map(x=>x.textContent).join(''):v;if(t!=='s'&&/^\d+\.\d{5,}$/.test(q))q=String(round(+q,2));row[col>=0&&col<500?col:row.length]=q}
    const l=row.findIndex(x=>/date|^test/i.test(x||''));if(l>=0&&+row[l+1]>38000&&+row[l+1]<65000)row[l+1]=new Date(Math.round((+row[l+1]-25569)*864e5)).toISOString().slice(0,10);out.push(Array.from(row,x=>x??''))}
  /* a "Date" column of Excel day numbers */
  const h=out.findIndex(r=>r.some(c=>/^(test |measure\w* )?date/i.test(c)));if(h>=0){const j=out[h].findIndex(c=>/date/i.test(c));out.slice(h+1).forEach(r=>{if(+r[j]>38000&&+r[j]<65000)r[j]=new Date(Math.floor(+r[j]-25569)*864e5).toISOString().slice(0,10)})}
  return out}
async function pdf(buf){const P=await import(new URL('lib/pdf.js',document.baseURI).href);P.GlobalWorkerOptions.workerSrc=new URL('lib/pdf.worker.js',document.baseURI).href;
  const task=P.getDocument({data:new Uint8Array(buf),isEvalSupported:false,useSystemFonts:true}),doc=await task.promise,rows=[],pages=Math.min(doc.numPages,8);let chars=0;
  for(let n=1;n<=pages;n++){const pg=await doc.getPage(n),it=(await pg.getTextContent()).items.filter(x=>x.str?.trim()).map(x=>({s:x.str,x:x.transform[4],y:x.transform[5],w:x.width,h:Math.abs(x.transform[3])||8}));chars+=it.reduce((a,x)=>a+x.s.length,0);
    it.sort((a,b)=>b.y-a.y||a.x-b.x);const ls=[];for(const q of it){const l=ls.find(l=>Math.abs(l.y-q.y)<Math.max(2,q.h*.45));if(l)l.i.push(q);else ls.push({y:q.y,i:[q]})}
    for(const l of ls){l.i.sort((a,b)=>a.x-b.x);const c=[];let e=-1e9;for(const q of l.i){const gap=q.x-e,num=/^[\d.,]+$/;if(c.length&&gap<q.h*.55&&!(gap>-1&&/[a-z]$/i.test(c[c.length-1])&&/^\d/.test(q.s)&&gap>q.h*.1)){c[c.length-1]+=(gap>q.h*.12?' ':'')+q.s}else c.push(q.s);e=q.x+q.w}rows.push(c)}}
  const pics=async()=>{const out=[];for(let n=1;n<=Math.min(doc.numPages,3);n++){const pg=await doc.getPage(n),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:Math.min(3,1500/Math.max(v0.width,v0.height))}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await pg.render({canvasContext:c.getContext('2d'),canvas:c,viewport:v}).promise;out.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.85)))}return out};
  return{rows,pics,scan:chars<40}}
async function shrink(f){const u=URL.createObjectURL(f);try{const i=new Image();i.src=u;await i.decode();const k=Math.min(1,1600/Math.max(i.naturalWidth,i.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(i.naturalWidth*k);c.height=Math.round(i.naturalHeight*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',.87))}finally{URL.revokeObjectURL(u)}}
/* gives {rows} for files with text, and {pics} for photos and scans */
async function read(f){
  if(f.size>2e7)throw Error('big');if(!f.size)throw Error('empty');const buf=await f.arrayBuffer(),u=new Uint8Array(buf),hd=String.fromCharCode(...u.slice(0,1024)),ext=(f.name||'').split('.').pop().toLowerCase();
  if(hd.includes('%PDF-')){const p=await pdf(buf);return p}
  if(hd.startsWith('PK'))return{rows:await office(buf)};
  if(u[0]===0xD0&&u[1]===0xCF)throw Error('old');
  if(/^image\//.test(f.type)||/^(\xff\xd8|\x89PNG|GIF8|RIFF|BM)/.test(hd)||/^(jpe?g|png|webp|heic|heif|gif|bmp)$/.test(ext)){let b;try{b=await shrink(f)}catch{throw Error('photo')}return{rows:[],scan:true,pics:async()=>[b]}}
  let t=u[0]===0xFF&&u[1]===0xFE?new TextDecoder('utf-16le').decode(buf):u[0]===0xFE&&u[1]===0xFF?new TextDecoder('utf-16be').decode(buf):new TextDecoder().decode(buf);
  if(/\u0000/.test(t.slice(0,2000)))throw Error('type');return{rows:text(t)}}
function text(t){t=t.replace(/^\ufeff/,'');const s=t.trim();
  if(/^[\[{]/.test(s)){try{return json(JSON.parse(s))}catch{}}
  if(/<(table|html|body|tr)\b/i.test(s)){const x=new DOMParser().parseFromString(s,'text/html');x.querySelectorAll('script,style').forEach(e=>e.remove());const r=[...x.querySelectorAll('tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()));return r.length>2?r:(x.body.textContent||'').split('\n').map(l=>[l])}
  const c=csv(t);return c.filter(r=>r.length>1).length>=2?c:t.split(/\r?\n/).map(l=>l.split(/\t|\s{3,}/))}
/* same, better, worse or changed */
function verdict(k,a,b,r){const m=BY[k],d=b-a;if(Math.abs(d)<m.th-1e-9)return'same';const out=(x)=>r?x<r[0]?r[0]-x:x>r[1]?x-r[1]:0:0;
  if(m.dir===-1&&r&&b<r[0])return'worse';if(m.dir)return Math.sign(d)===m.dir?'better':'worse';if(!r)return'changed';const x=out(a),y=out(b);return y<x?'better':y>x?'worse':'changed'}
const place=(v,r)=>!r?'':v<r[0]?'low':v>r[1]?'high':'normal';
W.RP={M,BY,G,parse,read,text,merge,toCsv,verdict,place,date,which};
})();
