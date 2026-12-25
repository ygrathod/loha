/* 3D stage: loads the coach, plays one exercise, fits the camera, lets the viewer turn the figure. */
import {Human,blend,V,THREE,D} from './rig.js';
import {GEAR} from './gear.js';
import {MOVES} from './moves.js';
const ease=t=>t*t*(3-2*t);
export function timeline(m){
  if(m.fn)return{d:m.d,at:u=>m.fn(u)};
  let seq=m.k,t=m.t;const n=m.k.length;
  if(m.cyc){t=t||m.k.map(()=>.8)}
  else if(m.pp){seq=[...m.k,...m.k.slice(1,-1).reverse()];const h=t||[];t=seq.map((_,i)=>i<n-1?(h[i]??.9):(h[2*n-3-i]??h[0]??.9))}
  else{const[a,b,c,d]=t||[1.1,.25,1.5,.2];seq=[m.k[n-1],m.k[0],m.k[0],m.k[n-1]];t=[a,b,c,d]}
  const T=t.reduce((a,b)=>a+b,0);
  return{d:T,at:u=>{let s=u*T;for(let i=0;i<seq.length;i++){if(s<=t[i]||i===seq.length-1){const a=seq[i],b=seq[(i+1)%seq.length];return blend(a,b,a===b?0:ease(Math.min(1,s/(t[i]||1e-6))))}s-=t[i]}}}}
export class Stage{
  constructor(canvas,base){this.c=canvas;this.base=base;this.h={};this.az=0;this.el=0;this.zoom=1;this.u=0;this.speed=1;
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
    const s=this.s=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(26,1,.1,40);
    s.add(new THREE.HemisphereLight('#ffffff','#6d7278',1.55));const k=this.key=new THREE.DirectionalLight('#fff6ea',3.1);k.castShadow=true;k.shadow.mapSize.set(1024,1024);Object.assign(k.shadow.camera,{left:-2,right:2,top:2.2,bottom:-2,near:.5,far:12});k.shadow.bias=-.0005;k.shadow.normalBias=.025;k.shadow.radius=4;s.add(k,k.target);const b=new THREE.DirectionalLight('#cfe0ff',2.2);b.position.set(-3,3.2,-3.5);s.add(b);const f=new THREE.DirectionalLight('#ffe9dd',.7);f.position.set(-3,1.5,3);s.add(f);
    const g=this.floor=new THREE.Mesh(new THREE.CircleGeometry(9,48),new THREE.ShadowMaterial({opacity:.34}));g.rotation.x=-Math.PI/2;g.receiveShadow=true;s.add(g);this.set3=new THREE.Group();s.add(this.set3)}
  async human(sex){if(!this.h[sex])this.h[sex]=(async()=>{const m=new THREE.LoadingManager(),tl=new THREE.TextureLoader(m);const j=await(await fetch(this.base+sex+'.json')).json();j.sex=sex;const done=new Promise(q=>{m.onLoad=q;m.onError=q});const h=new Human(j,u=>tl.load(u),this.base);await Promise.race([done,new Promise(q=>setTimeout(q,15000))]);return h})();return this.h[sex]}
  async load(name,sex){const tok=this.tok={};let h;try{h=await this.human(sex)}catch(e){delete this.h[sex];throw e}if(this.tok!==tok)return false;const m=MOVES[name];
    if(this.m){this.s.remove(this.m.g)}this.m=h;this.s.add(h.g);this.set3.traverse(o=>{o.geometry&&o.geometry.dispose()});this.set3.clear();
    this.mv=m;h.step=!!m.cyc;this.tl=timeline(m);this.name=name;h.pose(this.tl.at(0));this.ups=m.g.map(([n,o])=>GEAR[n](this.set3,o)).filter(f=>typeof f==='function');
    const pts=[],bx=new THREE.Box3();for(let i=0;i<12;i++){h.pose(this.tl.at(i/12));for(const k of['L','R'])pts.push(h.out[k].g.clone(),h.out[k].e.clone(),h.out[k].s.clone());for(const k of['l','r'])pts.push(h.out[k].h.clone().add(V(0,.1,0)),h.out[k].k.clone(),h.out[k].a.clone().add(V(0,-.08,0)),h.out[k].ball.clone());if(m.g.some(g=>g[0]==='bar'||g[0]==='smith')){const q=h.out.L.g.clone().add(h.out.R.g).multiplyScalar(.5);if(m.rel)0;for(const x of[-.8,.8])for(const y of[-.2,.2])pts.push(V(q.x+x,q.y+y,q.z))}const hd=h.at('head',h.J.head[1]);pts.push(hd,h.at('head',V(0,1.6,.1)))}
    for(const n in(m.fit||{}))0;this.pts=pts;this.az=0;this.el=0;this.zoom=1;this.fit();this.frame(0);return true}
  fit(){const c=this.mv.c,az=(c[0]+this.az)*D,el=Math.max(-4,Math.min(80,c[1]+this.el))*D,d=V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),cam=this.cam;
    const f=d.clone().negate(),r=V(0,1,0).cross(d).normalize(),u=d.clone().cross(r).normalize();const box=new THREE.Box3().setFromPoints(this.pts),ct=box.getCenter(V());
    const tv=Math.tan(cam.fov*D/2),th=tv*cam.aspect;let L=1.2;const m=this.mv.mg||.13;
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const p of this.pts){const q=p.clone().sub(ct),x=q.dot(r),y=q.dot(u);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    ct.addScaledVector(r,(x0+x1)/2).addScaledVector(u,(y0+y1)/2);for(const p of this.pts){const q=p.clone().sub(ct),z=q.dot(d);L=Math.max(L,z+(Math.abs(q.dot(r))+m)/th,z+(Math.abs(q.dot(u))+m)/tv)}
    cam.position.copy(ct).addScaledVector(d,L*this.zoom);this.ct=ct;cam.up.set(0,1,0);cam.lookAt(ct);const ka=az-.75;this.key.target.position.copy(ct);this.key.position.set(ct.x+Math.sin(ka)*2.6,ct.y+3.6,ct.z+Math.cos(ka)*2.6);this.floor.visible=el>-2*D}
  size(w,h,dpr){this.r.setPixelRatio(dpr);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();if(this.mv)this.fit()}
  frame(u){this.u=u;this.m.pose(this.tl.at(u));for(const f of this.ups)f(this.m.out,u);this.r.render(this.s,this.cam)}
}
