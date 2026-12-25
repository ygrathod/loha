/* Loha 3D coach: a skinned human (MakeHuman, CC0) posed with inverse kinematics.
   Pose space: metres, y up, person faces +z, their left is +x. Rest height 1.78 for both models. */
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),A=a=>V(a[0],a[1],a[2]),D=Math.PI/180,Q=()=>new THREE.Quaternion();
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);
const orth=(v,d)=>{const r=v.clone().addScaledVector(d,-v.dot(d));if(r.lengthSq()<1e-8){r.copy(Math.abs(d.y)<.9?Y:Z);r.addScaledVector(d,-r.dot(d))}return r.normalize()};
const basis=(d,s)=>{const y=d.clone().normalize(),z=orth(s,y),x=y.clone().cross(z);return new THREE.Matrix4().makeBasis(x,y,z)};
const rotTo=(d0,s0,d,s)=>Q().setFromRotationMatrix(basis(d,s).multiply(basis(d0,s0).transpose()));
const mix=(a,b,t)=>typeof a==='number'?a+(b-a)*t:a.map((x,i)=>x+(b[i]-x)*t);
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};

export class Human{
  constructor(j,tex,base){
    this.g=new THREE.Group();this.names=j.bones;this.ix={};j.bones.forEach((b,i)=>this.ix[b]=i);
    this.J={};for(const b in j.joints)this.J[b]=j.joints[b].map(A);
    this.bones=j.bones.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=false;b.matrixWorldAutoUpdate=false;return b});
    this.sk=new THREE.Skeleton(this.bones,this.bones.map(()=>new THREE.Matrix4()));this.q={};this.o={};
    const M=(o)=>new THREE.MeshStandardMaterial(o),t=(n,c=true)=>{const x=tex(base+n);if(c)x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=4;return x};const sx=j.sex;
    const skin=t(sx+'-skin.jpg'),mats={skin:new THREE.MeshPhysicalMaterial({map:skin,roughness:.52,bumpMap:skin,bumpScale:.9,sheen:.25,sheenRoughness:.5,sheenColor:new THREE.Color('#ff9a78')}),shoes:M({map:t('shoes.jpg'),roughness:.7,side:2}),hair:M({map:t(sx+'-hair.webp'),roughness:.6,alphaTest:.35,side:2}),eyes:M({map:t(sx+'-eyes.webp'),roughness:.15}),brow:M({map:t(sx+'-brow.webp'),transparent:true,alphaTest:.05,roughness:.9,depthWrite:false}),lash:M({map:t(sx+'-lash.webp'),transparent:true,alphaTest:.05,side:2,depthWrite:false})};
    for(const p of j.parts){const n=p.c,g=new THREE.BufferGeometry(),q=b64(p.p,Uint16Array),u=b64(p.u,Uint16Array),P=new Float32Array(n*3),U=new Float32Array(n*2);
      for(let i=0;i<n*3;i++)P[i]=p.lo[i%3]+q[i]/65535*(p.hi[i%3]-p.lo[i%3]);for(let i=0;i<n*2;i++)U[i]=p.tl[i%2]+u[i]/65535*(p.th[i%2]-p.tl[i%2]);
      g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('normal',new THREE.BufferAttribute(b64(p.m,Int8Array),3,true));g.setAttribute('skinIndex',new THREE.BufferAttribute(b64(p.j,Uint8Array),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(b64(p.w,Uint8Array),4,true));g.setIndex(new THREE.BufferAttribute(b64(p.i,Uint16Array),1));
      const m=mats[p.n]||M({color:p.col,roughness:p.n==='leggings'?.62:.85,side:2}),s=new THREE.SkinnedMesh(g,m);s.bindMode='detached';s.bind(this.sk,new THREE.Matrix4());s.frustumCulled=false;s.castShadow=!['brow','lash','eyes'].includes(p.n);s.receiveShadow=true;s.name=p.n;if(p.n==='lash'||p.n==='brow')s.renderOrder=2;this.g.add(s)}
    const J=this.J,sub=(a,b)=>a.clone().sub(b);
    this.hc=J.thigh_l[0].clone().add(J.thigh_r[0]).multiplyScalar(.5);this.S={};
    for(const s of'lr'){const u=J['upperarm_'+s][0],e=J['lowerarm_'+s][0],w=J['hand_'+s][0],h=J['thigh_'+s][0],k=J['calf_'+s][0],a=J['foot_'+s][0],b=J['ball_'+s][0],f=sub(J['middle_01_'+s][0],w).normalize(),ac=orth(sub(J['index_01_'+s][0],J['pinky_01_'+s][0]),f);
      let n=f.clone().cross(ac);const tip=sub(J['middle_03_'+s][1],J['middle_01_'+s][0]);if(tip.dot(n)<0)n.negate();
      const yaw=Math.atan2(b.x-a.x,b.z-a.z);
      this.S[s]={la:u.distanceTo(e),lb:e.distanceTo(w),lt:h.distanceTo(k),ls:k.distanceTo(a),f0:f,a0:ac,n0:n,ua0:sub(e,u).normalize(),fa0:sub(w,e).normalize(),th0:sub(k,h).normalize(),sh0:sub(a,k).normalize(),fy:yaw,side:s==='l'?1:-1,ball:b.clone(),ank:a.clone(),yaxis:n.clone().cross(f)}}
    this.ankY=J.foot_l[0].y;this.leg=this.S.l.lt+this.S.l.ls;this.rest=this.hc.y;
  }
  set(b,q,pos){ // rotate about the rest joint, which moves to pos
    this.q[b]=q;const o=pos.clone().sub(this.J[b][0].clone().applyQuaternion(q));this.o[b]=o;this.put(b,q,o)}
  put(b,q,o){const m=this.bones[this.ix[b]].matrixWorld;m.makeRotationFromQuaternion(q);m.setPosition(o)}
  at(b,p){return p.clone().applyQuaternion(this.q[b]).add(this.o[b])}
  child(b,par,q){this.set(b,q,this.at(par,this.J[b][0]))}
  frame(rel){ // [quaternion, transform] of a body part a target is attached to
    const m={c:'spine_03',p:'pelvis',h:'head',b:'spine_02',tl:'thigh_l',tr:'thigh_r'}[rel];return m}
  pt(spec,p){const b=this.frame(spec.rel);return b?this.at(b,A(p)):A(p)}
  dir(spec,d){const b=this.frame(spec.rel);return b?A(d).applyQuaternion(this.q[b]):A(d)}
  pose(p){
    const e=new THREE.Euler(),J=this.J,E=(x,y,z)=>Q().setFromEuler(e.set(x*D,y*D,z*D,'YXZ'));
    const qp=E(p.rx||0,p.ry||0,p.rz||0),pos=A(p.p);
    this.q.pelvis=qp;this.o.pelvis=pos.clone().sub(this.hc.clone().applyQuaternion(qp));this.put('pelvis',qp,this.o.pelvis);
    const s=p.s||[0,0,0],st=[.3,.35,.35];let q=qp,par='pelvis';
    ['spine_01','spine_02','spine_03'].forEach((b,i)=>{q=q.clone().multiply(E(s[0]*st[i],s[1]*st[i],s[2]*st[i]));this.child(b,par,q);par=b});
    const h=p.h||[0,0,0];const qn=q.clone().multiply(E(h[0]*.45,h[1]*.45,h[2]*.45));this.child('neck_01','spine_03',qn);this.child('head','neck_01',qn.clone().multiply(E(h[0]*.55,h[1]*.55,h[2]*.55)));
    this.out={};for(const k of'lr'){this.arm(k,p[k==='l'?'L':'R'],p);this.legS(k,p[k==='l'?'l':'r'])}
  }
  /* arm spec: grip {g,a,c} / flat {w,f,n,c} / angles {el,az,fx,ro,pro,c}; rel = body part it is attached to; e = elbow direction */
  target(k,sp,S0){
    const G=this.S[k],sd=G.side;
    if(sp.A){const a=this.target(k,sp.A,S0),b=this.target(k,sp.B,S0),t=sp.t,r={};for(const n of['W','f','n','e'])r[n]=a[n].clone().lerp(b[n],t);r.f.normalize();r.n=orth(r.n,r.f);r.c=a.c+(b.c-a.c)*t;r.gr=a.gr&&b.gr;return r}
    const mir=d=>[d[0]*sd,d[1],d[2]],r={c:sp.c??(sp.g||sp.el!==undefined?1:.12)};
    if(sp.el!==undefined){ // angles
      const el=sp.el*D,az=(sp.az??90)*D,out=V(Math.sin(az)*sd,0,Math.cos(az)),d=V(0,-Math.cos(el),0).addScaledVector(out,Math.sin(el)).normalize();
      let fl=Z.clone().applyQuaternion(Q().setFromUnitVectors(V(0,-1,0),d));fl=orth(fl,d).applyAxisAngle(d,(sp.ro||0)*D*sd);
      if(sp.rel){d.copy(this.dir(sp,d.toArray()));fl.copy(this.dir(sp,fl.toArray()))}
      const ax=d.clone().cross(fl),fd=d.clone().applyAxisAngle(ax,(sp.fx||0)*D),th=orth(fl.clone().applyAxisAngle(ax,(sp.fx||0)*D),fd);
      r.W=S0.clone().addScaledVector(d,G.la).addScaledVector(fd,G.lb);r.e=fl.negate();r.f=fd.clone();
      const pr=(sp.pro||0)*D,ac=th.clone().applyAxisAngle(fd,-pr*sd);r.f=fd.clone().applyAxisAngle(ac,(sp.wr||0)*D*sd);r.n=this.pal(k,r.f,ac);r.gr=1;return r}
    r.e=A(mir(sp.e||[.25,-.7,-.6]));if(sp.erel)r.e=this.dir({rel:sp.erel},r.e.toArray());r.e.normalize();
    if(sp.g){const g=this.pt(sp,mir(sp.g)),a=this.dir(sp,mir(sp.a||[-1,0,0])).normalize();let f=g.clone().sub(S0);if(sp.f)f=this.dir(sp,mir(sp.f));
      for(let i=0;i<4;i++){f=orth(f,a);const n=this.pal(k,f,a),W=g.clone().addScaledVector(f,-.082).addScaledVector(n,-.026);r.W=W;r.f=f.clone();r.n=n;if(sp.f)break;const el=this.elbow(S0,W,G.la,G.lb,r.e);f=W.clone().sub(el)}
      r.gr=1;return r}
    r.W=this.pt(sp,mir(sp.w));r.f=this.dir(sp,mir(sp.f||[0,0,1])).normalize();r.n=orth(this.dir(sp,mir(sp.n||[0,-1,0])),r.f);return r}
  pal(k,f,a){const G=this.S[k],q=rotTo(G.f0,G.a0,f,a);return G.n0.clone().applyQuaternion(q)}
  elbow(S,W,a,b,pole){const v=W.clone().sub(S);let d=v.length();const mx=(a+b)*.9985,mn=Math.abs(a-b)+.03;if(d>mx)d=mx;if(d<mn)d=mn;const u=v.normalize(),x=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x));return S.clone().addScaledVector(u,x).addScaledVector(orth(pole,u),h)}
  arm(k,sp,p){
    const G=this.S[k],sd=G.side,C='clavicle_'+k,U='upperarm_'+k,L='lowerarm_'+k,H='hand_'+k,qc=this.q.spine_03;
    this.child(C,'spine_03',qc);let S0=this.at(C,this.J[U][0]),T=this.target(k,sp,S0);
    // shoulder girdle follows the arm
    let e0=this.elbow(S0,T.W,G.la,G.lb,T.e);const d=e0.clone().sub(S0).normalize().applyQuaternion(qc.clone().invert());
    const up=THREE.MathUtils.clamp((d.y+.15)/1.15,0,1)*26+(sp.sh||(sp.A?(sp.A.sh||0)*(1-sp.t)+(sp.B.sh||0)*sp.t:0)),fw=THREE.MathUtils.clamp(d.z,-1,1)*13+(sp.pr||(sp.A?(sp.A.pr||0)*(1-sp.t)+(sp.B.pr||0)*sp.t:0));
    const qk=qc.clone().multiply(Q().setFromAxisAngle(Y,-fw*D*sd)).multiply(Q().setFromAxisAngle(Z,up*D*sd));this.child(C,'spine_03',qk);
    S0=this.at(C,this.J[U][0]);T=this.target(k,sp,S0);const E=this.elbow(S0,T.W,G.la,G.lb,T.e),ud=E.clone().sub(S0).normalize();
    const reach=T.W.clone().sub(E),fd=reach.normalize(),W=E.clone().addScaledVector(fd,G.lb);
    const v=W.clone().sub(S0).normalize(),pole=orth(T.e,v),fs=pole.clone().negate(); // flexion side
    const r0=orth(Z.clone().multiplyScalar(1).addScaledVector(X,-.15*sd),G.ua0),qu=rotTo(G.ua0,r0,ud,orth(fs,ud)),r1=orth(Z.clone().addScaledVector(X,-.15*sd),G.fa0),sf=orth(fs.clone().addScaledVector(ud,.0),fd);
    // when bent, the forearm flexion side leans back over the upper arm
    const hinge=ud.clone().cross(orth(fs,ud)),sf2=hinge.clone().cross(fd).negate();const ql=rotTo(G.fa0,r1,fd,sf2.lengthSq()>1e-6?(sf2.dot(sf)<0?sf2.negate():sf2):sf);
    this.set(U,qu,S0);this.set(L,ql,E);
    const swing=Q().setFromUnitVectors(G.ua0.clone().applyQuaternion(qk),ud).multiply(qk);this.tw(U+'_tw',U,swing.slerp(qu,.45),S0);
    const qh=rotTo(G.f0,G.n0,T.f,T.n);this.set(H,qh,W);
    const aw=G.a0.clone().applyQuaternion(qh),qr=rotTo(G.fa0,orth(G.a0,G.fa0),fd,orth(aw,fd));let a=ql.clone();if(a.dot(qr)<0)qr.set(-qr.x,-qr.y,-qr.z,-qr.w);this.tw(L+'_tw',L,a.slerp(qr,.72),E);
    // fingers
    const c=T.c,ax=G.a0.clone(),sg=G.f0.clone().cross(G.n0).dot(ax)>0?1:-1;
    for(const f of['index','middle','ring','pinky']){let pr=H,qq=qh;[62,78,48].forEach((m,i)=>{const b=`${f}_0${i+1}_${k}`;qq=qq.clone().multiply(Q().setFromAxisAngle(ax,sg*m*c*D));this.child(b,pr,qq);pr=b})}
    let pr=H,qq=qh;[[10,-46],[20,-30],[10,-34]].forEach(([m,n],i)=>{const b=`thumb_0${i+1}_${k}`;qq=qq.clone().multiply(Q().setFromAxisAngle(ax,sg*m*c*D)).multiply(Q().setFromAxisAngle(G.n0,-sg*0*c*D)).multiply(Q().setFromAxisAngle(G.f0,(sd)*-n*c*.6*D));this.child(b,pr,qq);pr=b});
    const n=G.n0.clone().applyQuaternion(qh),f=G.f0.clone().applyQuaternion(qh);this.out[k==='l'?'L':'R']={g:W.clone().addScaledVector(f,.082).addScaledVector(n,.026),a:aw,f,n,w:W,e:E,s:S0,q:qh}}
  tw(b,like,q,pos){const o=pos.clone().sub(this.J[like][0].clone().applyQuaternion(q));this.put(b,q,o)}
  /* leg spec: {f:[x,z],y,yaw,h} planted foot (h = heel lift degrees, y = height of the surface) or {w:[x,y,z],pf,yaw} free ankle; k = knee direction */
  legT(k,sp){const G=this.S[k],sd=G.side;if(sp.A){const a=this.legT(k,sp.A),b=this.legT(k,sp.B),t=sp.t,ds=Math.hypot(a.W.x-b.W.x,a.W.z-b.W.z),li=this.step&&a.qf&&b.qf&&ds>.12?Math.sin(t*Math.PI)*Math.min(.09,ds*.14):0;a.W.lerp(b.W,t);a.W.y+=li;return{W:a.W,k:a.k.lerp(b.k,t).normalize(),qf:a.qf&&b.qf?a.qf.slerp(b.qf,t):null,qb:a.qb&&b.qb?a.qb.slerp(b.qb,t):null,pf:a.pf+(b.pf-a.pf)*t,m:[a,b],t}}
    const yaw=(sp.yaw??8)*D*sd,r={pf:sp.pf??25};
    if(sp.f){const qy=Q().setFromAxisAngle(Y,yaw-G.fy),qh=Q().setFromAxisAngle(V(Math.cos(yaw),0,-Math.sin(yaw)),(sp.h||0)*D),ti=Q().setFromEuler(new THREE.Euler((sp.tilt||0)*D,0,0));const b=G.ball.clone().sub(G.ank);b.y=-G.ank.y+.012;
      const bw=b.clone().applyQuaternion(qy),an=V(sp.f[0]*sd,(sp.y||0)+G.ank.y,sp.f[1]);let W=an;if(sp.h){const bp=an.clone().add(bw);W=bp.sub(bw.clone().applyQuaternion(qh))}
      r.W=W;r.qf=ti.clone().multiply(qh).multiply(qy);r.qb=sp.h>0?ti.clone().multiply(qy):r.qf;r.k=A([(sp.k||[Math.sin(yaw*sd)+.05,0.15,1])[0]*sd,...(sp.k||[0,.15,1]).slice(1)]).normalize();return r}
    r.W=this.pt(sp,[sp.w[0]*sd,sp.w[1],sp.w[2]]);const kk=sp.k||[.05,0,1];r.k=this.dir(sp,[kk[0]*sd,kk[1],kk[2]]).normalize();if(sp.ft){const f=this.dir(sp,[sp.ft[0]*sd,sp.ft[1],sp.ft[2]]).normalize(),u=this.dir(sp,sp.fu?[sp.fu[0]*sd,sp.fu[1],sp.fu[2]]:[0,1,0]);r.qf=rotTo(V(Math.sin(G.fy),0,Math.cos(G.fy)),Y,f,u);r.qb=r.qf}return r}
  legS(k,sp){const G=this.S[k],T='thigh_'+k,C='calf_'+k,F='foot_'+k,B='ball_'+k,H=this.at('pelvis',this.J[T][0]),t=this.legT(k,sp),K=this.elbow(H,t.W,G.lt,G.ls,t.k),td=K.clone().sub(H).normalize(),cd=t.W.clone().sub(K).normalize(),W=K.clone().addScaledVector(cd,G.ls);
    const v=W.clone().sub(H).normalize(),fr=orth(t.k,v),qt=rotTo(G.th0,Z,td,orth(fr,td)),qk=rotTo(G.sh0,Z,cd,orth(fr,cd));this.set(T,qt,H);const sw=Q().setFromUnitVectors(G.th0.clone().applyQuaternion(this.q.pelvis),td).multiply(this.q.pelvis);this.tw(T+'_tw',T,sw.slerp(qt,.5),H);this.set(C,qk,K);
    let qf=t.qf,qb=t.qb;if(!qf){const ax=X.clone().applyQuaternion(qk);qf=Q().setFromAxisAngle(ax,t.pf*D).multiply(qk);qb=qf}this.set(F,qf,W);this.child(B,F,qb||qf);
    this.out[k]={k:K,a:W,h:H,q:qf,ball:this.at(F,this.J[B][0])}}
}
/* keyframe blending: numbers and arrays blend, limb specs blend by their solved targets */
const DEF={rx:0,ry:0,rz:0,s:[0,0,0],h:[0,0,0]};
export function blend(a,b,t){const o={p:mix(a.p,b.p,t)};for(const k in DEF)o[k]=mix(a[k]??DEF[k],b[k]??DEF[k],t);for(const k of['L','R','l','r'])o[k]=a[k]===b[k]||t===0?a[k]:t===1?b[k]:(a[k].el!==undefined&&b[k].el!==undefined?Object.fromEntries(['el','az','fx','ro','pro','wr','c','sh','pr'].map(n=>[n,mix(a[k][n]??{az:90,c:1}[n]??0,b[k][n]??{az:90,c:1}[n]??0,t)]).concat([['rel',a[k].rel]])):{A:a[k],B:b[k],t});return o}
export {V,A,THREE,D,orth,rotTo};
