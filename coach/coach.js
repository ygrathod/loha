/* Puts the 3D coach into whichever [data-3d] box is on screen. app.js calls Coach.seat() after every render. */
import {Stage} from './stage.js';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,cv=document.createElement('canvas');
cv.className='cv';cv.setAttribute('role','img');
let st=null,cur='',play=!calm,slow=false,t=0,last=0,host=null,bad=false;
const start=()=>{if(st||bad)return st;try{st=new Stage(cv,'coach/')}catch{bad=true;document.body.classList.add('no3d')}return st};
const pick=()=>{const s=document.querySelector('#sheet');return(s&&!s.hidden?s:document.querySelector('#app')).querySelector('[data-3d]')};
function size(){if(!host||!st)return;const w=host.clientWidth,h=host.clientHeight;if(w&&h&&(w!==size.w||h!==size.h)){size.w=w;size.h=h;st.size(w,h,Math.min(devicePixelRatio||1,2));if(st.mv)st.frame(st.u)}}
const ro=new ResizeObserver(size);
let q=0;const seat=()=>{cancelAnimationFrame(q);q=requestAnimationFrame(place)};
async function place(){const h=pick();if(!h){host=null;return}if(!start())return;if(h!==host||cv.parentNode!==h){host=h;ro.disconnect();ro.observe(h);h.append(cv);size.w=0}
  size();const key=h.dataset['3d']+'|'+h.dataset.sex;cv.setAttribute('aria-label','3D coach showing '+(h.dataset.name||'the exercise'));
  if(key===cur){h.classList.add('ready');return}cv.style.opacity=0;h.classList.remove('ready');
  try{if(!await st.load(h.dataset['3d'],h.dataset.sex))return;cur=key;t=0;size();if(calm)st.frame(.42);cv.style.opacity=1;h.classList.add('ready')}catch(e){cur='';h.classList.add('fail')}}
function loop(n){requestAnimationFrame(loop);const dt=Math.min(.05,(n-last)/1000);last=n;if(!st||!st.mv||!host||!host.isConnected||document.hidden||cv.style.opacity==='0')return;const r=cv.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;if(play||dirty){if(play)t=(t+dt*(slow?.4:1)/st.tl.d)%1;dirty=false;st.frame(t)}}
let dirty=false;requestAnimationFrame(loop);
/* turn with a sideways drag; up and down still scrolls the page */
let px=null;cv.addEventListener('pointerdown',e=>{px=e.clientX;cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(px===null||!st?.mv)return;st.az-=(e.clientX-px)*.6;px=e.clientX;st.fit();dirty=true});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>px=null);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cur=''});cv.addEventListener('webglcontextrestored',()=>seat());
window.Coach={seat,state:()=>({play,slow}),toggle(){play=!play;return play},slow(){slow=!slow;return slow},view(a){if(!st?.mv)return;st.az=a==='main'?0:a-st.mv.c[0];st.el=a==='main'?0:4-st.mv.c[1]*.5;st.fit();dirty=true}};
document.body.classList.add('has3d');seat();
