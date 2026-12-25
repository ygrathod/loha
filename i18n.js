/* Hindi and Gujarati. The app is written in English; this file swaps each sentence on the screen.
   lang/hi.js and lang/gu.js hold the sentences: "#" stands for a number and "{}" for any words. */
(function(){
const KEY='loha.lang',get=()=>{try{return localStorage.getItem(KEY)}catch{return null}};
const T={lang:['hi','gu'].includes(get())?get():'en',miss:null};
let D=null,R=[],W=null;const NUM=/\d+(?:[.,:]\d+)*/g;
/* exercise names: common English words kept, written in the script */
const name=t=>{const p=t.split(/([\s\-]+)/);let ok=true;const o=p.map(x=>/^[\s\-]*$/.test(x)?(x.includes('-')?' ':x):/^#$|^\d+$/.test(x)?x:(W[x.toLowerCase()]??(ok=false,x))).join('');return ok&&/[a-z]/i.test(t)?o:null};
function build(){const L=window.LOHA_LANG?.[T.lang];if(!L)return;D=new Map;R=[];W=L.words;for(const[k,v]of Object.entries(L.text)){if(k.includes('{}')){R.push([new RegExp('^'+k.split('{}').map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/#/g,'(\\d+(?:[.,:]\\d+)*)')).join('((?:(?![.!?] ).)+?)')+'$'),v,k])}else D.set(k,v)}
  R.sort((a,b)=>b[2].length-a[2].length);
  for(const x of window.EX||[]){const n=name(x.n);if(n){D.set(x.n,n);D.set(x.n.toLowerCase(),n)}}}
const fill=(v,a)=>{let i=0;return v.replace(/#(\d)?/g,(m,k)=>k?a[k-1]??'':a[i++]??'')};
/* one sentence */
function one(s){
  if(!/[A-Za-z]/.test(s))return s;if(D.has(s))return D.get(s);
  const a=s.match(NUM)||[],k=s.replace(NUM,'#');if(D.has(k))return fill(D.get(k),a);
  const wd=/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (.+)$/.exec(s);if(wd){const x=one(wd[2]);if(x!=null)return D.get(wd[1])+' '+x}
  const e=/^(.*?)([.:,!?]+)$/s.exec(s);if(e){const x=one(e[1]);if(x!=null)return x+(e[2]==='.'?(T.lang==='hi'?'।':'.'):e[2])}
  for(const[re,v,k]of R){const m=re.exec(s);if(!m)continue;const ty=k.match(/\{\}|#/g),nums=[],words=[];ty.forEach((c,n)=>c==='#'?nums.push(m[n+1]):words.push(one1(m[n+1])));let w=0,z=0;return v.replace(/\{\}|#(\d)?/g,(c,q)=>c==='{}'?words[w++]??'':q?nums[q-1]??'':nums[z++]??'')}
  return null}
const one0=s=>{const r=D.has(s)?D.get(s):null;if(r!=null)return r;const a=s.match(NUM)||[],k=s.replace(NUM,'#');return D.has(k)?fill(D.get(k),a):null};
const one1=s=>{const r=one(s)??list(s);return r??s};
/* "Roti, Dal, Salad" */
function list(s){for(const sep of[', ',' × ',' · ']){if(!s.includes(sep))continue;const p=s.split(sep),q=p.map(one);if(q.every(x=>x!=null))return q.join(sep)}return null}
function tr(t){
  if(T.lang==='en'||!D||!t||!/[A-Za-z]/.test(t))return t;const m=/^(\s*)([\s\S]*?)(\s*)$/.exec(t),s=m[2].replace(/\s+/g,' ');
  let r=one(s)??list(s);if(r==null){const p=s.split(/(?<=[.!?])\s+/);if(p.length>1){r=p.map(x=>one(x)??list(x)??(note(x),x)).join(' ')}else{note(s);r=s}}return m[1]+r+m[3]}
const note=s=>{T.miss?.add(s.replace(NUM,'#'))};
/* the page */
const src=new WeakMap,mine=new WeakSet;const ATT=['placeholder','aria-label'];
function text(n){if(T.lang==='en'&&!src.has(n))return;const v=n.nodeValue,o=src.get(n);if(o&&o[1]===v)return;if(n.parentElement?.closest('[data-raw],script,style,textarea,option.raw'))return;const r=tr(v);if(r!==v){src.set(n,[v,r]);n.nodeValue=r}}
function el(e){if(e.nodeType===3)return text(e);if(e.nodeType!==1)return;for(const a of ATT)if(e.hasAttribute(a)){const v=e.getAttribute(a),r=tr(v);if(r!==v)e.setAttribute(a,r)}}
function walk(r){if(T.lang==='en')return;if(r.nodeType===3)return text(r);if(r.nodeType!==1)return;el(r);const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);while(w.nextNode())el(w.currentNode)}
const ob=typeof MutationObserver!=='undefined'?new MutationObserver(l=>{for(const m of l){if(m.type==='characterData')text(m.target);else for(const n of m.addedNodes)walk(n)}ob.takeRecords()}):null;
function load(l){return new Promise(ok=>{if(l==='en'||window.LOHA_LANG?.[l])return ok();const s=document.createElement('script');s.src='lang/'+l+'.js';s.onload=()=>ok();s.onerror=()=>ok();document.head.append(s)})}
async function start(){document.documentElement.lang=T.lang;await load(T.lang);build();if(T.lang!=='en'){walk(document.body);ob?.observe(document.body,{childList:true,subtree:true,characterData:true})}}
T.tr=tr;T.ready=typeof document!=='undefined'?start():null;T.build=build;
T.set=l=>{try{localStorage.setItem(KEY,l)}catch{}T.lang=l;ob?.disconnect();document.documentElement.lang=l;load(l).then(()=>{build();if(l!=='en')ob?.observe(document.body,{childList:true,subtree:true,characterData:true});window.lohaRender?.()})};
window.TR=T;
})();
