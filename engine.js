/* Plan engine: body numbers, workout plan, veg diet. No DOM here, so it can be tested on its own. */
(function(){
const W=typeof window!=='undefined'?window:globalThis;
const round=(x,d=0)=>{const k=10**d;return Math.round(x*k)/k};
const ACT={1:1.2,2:1.375,3:1.55,4:1.725};
const byS={};W.EX.forEach(x=>byS[x.s]=x);
const byF={};W.FOOD.forEach(f=>byF[f.id]=f);

/* ---------- body report ---------- */
function calc(p){
  const h=p.h/100,m=p.m||{},male=p.sex==='m',bmi=p.kg/h**2,o={};
  o.bmi=round(bmi,1);o.lo=round(18.5*h*h,1);o.hi=round(23*h*h,1);
  o.bmr=round(10*p.kg+6.25*p.h-5*p.age+(male?5:-161));
  /* numbers from a body report: use the resting calories it measured when they are believable */
  if(p.rep&&m.mbmr>o.bmr*.75&&m.mbmr<o.bmr*1.25){o.bmr=round(m.mbmr);o.bmrs='report'}
  o.low=!!(p.rep&&p.rep.low);o.belly=m.vf>=10;
  o.tdee=round(o.bmr*ACT[p.act||2]);
  const inch=2.54,ok=x=>x>0;
  if(ok(m.bf)){o.bf=+m.bf;o.bfs=p.rep?'report':'gym machine'}
  else if(ok(m.waist)&&ok(m.neck)&&m.waist>m.neck&&(male||ok(m.hip))){
    const L=Math.log10;
    o.bf=male?86.010*L((m.waist-m.neck)/inch)-70.041*L(p.h/inch)+36.76:163.205*L((+m.waist+ +m.hip-m.neck)/inch)-97.684*L(p.h/inch)-78.387;
    o.bf=round(Math.min(60,Math.max(3,o.bf)),1);o.bfs='tape estimate';
  }
  if(o.bf){o.fat=round(p.kg*o.bf/100,1);o.lean=round(p.kg-o.fat,1)}
  if(ok(m.waist)&&ok(m.hip))o.whr=round(m.waist/m.hip,2);else if(ok(m.whr))o.whr=m.whr;
  if(ok(m.waist))o.whtr=round(m.waist/p.h,2);
  o.fatHigh=o.bf?o.bf>(male?24:31):bmi>=23;
  o.canLose=bmi>=20&&(!o.bf||o.bf>(male?12:20));
  o.suggest=bmi<18.5?'gain':o.fatHigh&&o.canLose?'lose':(o.bf&&bmi>=23)?'strength':'gain';
  o.minor=p.age<18;o.flag=(p.health||[]).length>0;o.noTargets=o.minor||o.flag;
  o.goal=p.goal==='lose'&&!o.canLose?(bmi<18.5?'gain':'fit'):p.goal;
  o.goalChanged=o.goal!==p.goal;
  let k=o.goal==='lose'?o.tdee*.85:o.goal==='gain'?o.tdee*1.1:o.tdee;
  k=Math.max(k,o.bmr,1200);o.kcal=round(k);
  const ref=bmi>23&&(!o.bf||o.fatHigh)?23*h*h:p.kg;
  o.pro=round(ref*(o.goal==='lose'?1.8:1.6));o.ft=round(k*.25/9);o.carb=round((k-o.pro*4-k*.25)/4);
  o.fib=round(k*15/1000);o.fe=male?19:29;o.ca=1000;o.zn=male?17:13.2;o.b12=2.2;
  o.water=round(Math.min(4,Math.max(2,p.kg*.033)),1);
  return o;
}

/* ---------- what a body report means for the plan ---------- */
function insights(p,rep,c){
  const v=rep.v,r=rep.r||{},P=k=>r[k]&&v[k]!=null?(v[k]<r[k][0]?'low':v[k]>r[k][1]?'high':'normal'):'',o=[],male=p.sex==='m',plan=!c.noTargets;
  const fat=P('bf')||P('fm')||(v.bf>(male?24:31)?'high':''),low=['smm','mus'].map(P).includes('low');
  if(fat==='high')o.push(['Body fat is high',plan&&c.goal==='lose'?`Your meals are set about 15% below what you use, with ${c.pro} g protein to protect muscle.`:plan?'Fat loss as your goal would suit this report best.':'Ask your doctor or dietitian about a safe way to lower it.','red']);
  if(low)o.push(['Muscle is a little low',plan?'The big lifts get one more set where your goal allows, and protein stays high.':'Strength training helps, once your doctor agrees.','blue']);
  if(v.vf>=10)o.push(['Belly fat around the organs is high (level '+v.vf+')',plan?'Your week has more walking and easy cardio, which helps to lower it.':'Daily walking helps. Check with your doctor first.','yellow']);
  if(P('tbw')==='low'||P('ecw')==='low')o.push(['Body water is a little low',`Aim for about ${c.water} litres of water a day.`,'blue']);
  if(P('bone')==='low')o.push(['Bone mass is a little low','Lifting weights and enough calcium (milk, curd, ragi, sesame) support your bones.','green']);
  const d=(a,b)=>v[a]&&v[b]?Math.abs(v[a]-v[b])/Math.max(v[a],v[b]):null,A=d('m_ra','m_la'),L=d('m_rl','m_ll');
  if(A!=null||L!=null)o.push((A||0)>.08||(L||0)>.08?['One side is stronger','Start each one-arm or one-leg exercise with the weaker side, and do the same reps on both.','yellow']:['Left and right are balanced','No special work is needed for one side.','green']);
  return{list:o,low,fat}}

/* ---------- workout plan ---------- */
const GEAR={gym:null,db:['Dumbbell','Bench','Bodyweight','Chair','Wall','Doorway','Towel','Box'],band:['Resistance Band','Band','Bodyweight','Chair','Wall','Doorway','Towel','Box'],body:['Bodyweight','Chair','Wall','Doorway','Towel']};
const allowed=(x,g)=>x.e==='Cardio'?(g==='gym'||['running','walking','hiking'].includes(x.s)):(!GEAR[g]||GEAR[g].includes(x.e));
/* first list = preference order; B = beginner order when different */
const PICK={
 hpress:{gym:'bench-press dumbbell-bench-press machine-chest-press',B:'machine-chest-press dumbbell-bench-press bench-press',db:'dumbbell-bench-press push-up',band:'push-up wide-push-up',body:'push-up wide-push-up',L:'incline-push-up knee-push-up'},
 ipress:{gym:'incline-dumbbell-press incline-bench-press x-incline-machine-press',B:'x-incline-machine-press incline-dumbbell-press',db:'incline-dumbbell-press decline-push-up',band:'decline-push-up diamond-push-up',body:'decline-push-up diamond-push-up',L:'knee-push-up wall-push-up'},
 vpress:{gym:'overhead-press seated-dumbbell-press machine-shoulder-press',B:'machine-shoulder-press seated-dumbbell-press',db:'seated-dumbbell-press arnold-press',band:'pike-push-up push-up-shoulder-tap',body:'pike-push-up push-up-shoulder-tap',L:'push-up-shoulder-tap wall-walk'},
 fly:{gym:'cable-fly pec-deck dumbbell-fly',B:'pec-deck x-seated-cable-fly',db:'dumbbell-fly',band:'wide-push-up',body:'wide-push-up',L:'wall-push-up'},
 lateral:{gym:'lateral-raise cable-lateral-raise machine-lateral-raise',B:'machine-lateral-raise lateral-raise',db:'lateral-raise',band:'band-pull-apart',body:'prone-y-raise'},
 vpull:{gym:'pull-up lat-pulldown wide-grip-lat-pulldown',B:'lat-pulldown assisted-pull-up close-grip-lat-pulldown',db:'x-pullover dumbbell-bent-over-row',band:'banded-lat-pulldown banded-row',body:'towel-row doorway-row'},
 row:{gym:'barbell-row seated-row one-arm-dumbbell-row',B:'seated-row machine-row one-arm-dumbbell-row',db:'one-arm-dumbbell-row dumbbell-bent-over-row',band:'banded-row doorway-row',body:'doorway-row towel-row'},
 reardelt:{gym:'face-pull reverse-pec-deck bent-over-rear-delt-raise',B:'reverse-pec-deck face-pull',db:'bent-over-rear-delt-raise prone-y-raise',band:'banded-face-pull band-pull-apart',body:'reverse-snow-angel prone-t-raise'},
 curl:{gym:'x-barbell-curl preacher-curl cable-curl',B:'cable-curl bicep-curl preacher-curl',db:'bicep-curl incline-dumbbell-curl'},
 curl2:{gym:'hammer-curl rope-hammer-curl',db:'hammer-curl concentration-curl'},
 triext:{gym:'rope-tricep-pushdown skull-crusher overhead-tricep-extension',B:'tricep-pushdown rope-tricep-pushdown',db:'dumbbell-overhead-tricep-extension tricep-kickback',band:'diamond-push-up chair-dip',body:'chair-dip diamond-push-up',L:'chair-dip'},
 squat:{gym:'squat front-squat smith-machine-squat',B:'goblet-squat smith-machine-squat',db:'goblet-squat dumbbell-sumo-squat',band:'banded-squat bodyweight-squat',body:'bodyweight-squat jump-squat',L:'bodyweight-squat wall-sit'},
 legpress:{gym:'leg-press hack-squat x-leg-press-wide',B:'leg-press',db:'heel-elevated-goblet-squat step-up',band:'wall-sit cossack-squat',body:'cossack-squat wall-sit',L:'wall-sit'},
 hinge:{gym:'romanian-deadlift deadlift sumo-deadlift',B:'dumbbell-romanian-deadlift cable-pull-through',db:'dumbbell-romanian-deadlift single-leg-romanian-deadlift',band:'lying-hamstring-walkout superman',body:'lying-hamstring-walkout superman',L:'superman'},
 lunge:{gym:'bulgarian-split-squat walking-lunge smith-machine-split-squat',B:'split-squat reverse-lunge step-up',db:'bulgarian-split-squat walking-lunge reverse-lunge',band:'forward-lunge skater-squat',body:'forward-lunge skater-squat',L:'forward-lunge lateral-lunge'},
 hamcurl:{gym:'lying-leg-curl seated-leg-curl',db:'single-leg-romanian-deadlift dumbbell-sumo-deadlift',band:'towel-hamstring-curl lying-hamstring-walkout',body:'towel-hamstring-curl lying-hamstring-walkout'},
 legext:{gym:'leg-extension',db:'front-foot-elevated-split-squat',band:'lateral-lunge',body:'lateral-lunge'},
 bridge:{gym:'hip-thrust smith-machine-hip-thrust',B:'barbell-glute-bridge hip-thrust',db:'dumbbell-hip-thrust dumbbell-glute-bridge',band:'banded-hip-thrust banded-glute-bridge',body:'single-leg-glute-bridge glute-bridge-march',L:'glute-bridge frog-pump'},
 calf:{gym:'standing-calf-raise seated-calf-raise',db:'single-leg-calf-raise calf-raise',band:'single-leg-calf-raise',body:'single-leg-calf-raise calf-raise',L:'calf-raise'},
 core:{gym:'cable-crunch hanging-knee-raise plank pallof-press',B:'plank dead-bug crunch',db:'plank russian-twist reverse-crunch',band:'banded-pallof-press plank banded-dead-bug',body:'plank bicycle-crunch reverse-crunch',L:'plank dead-bug crunch'},
};
const DAY={
 push:['Push day','red',['hpress','vpress','ipress','lateral','triext','fly','core']],
 pull:['Pull day','blue',['vpull','row','reardelt','curl','curl2','core','row']],
 legs:['Leg day','yellow',['squat','hinge','legpress','hamcurl','calf','core','lunge']],
 upper:['Upper body','blue',['hpress','row','vpress','vpull','lateral','curl','triext']],
 lower:['Lower body','yellow',['squat','hinge','lunge','hamcurl','calf','core','bridge']],
 fa:['Full body A','red',['squat','hpress','row','lateral','core','curl','calf']],
 fb:['Full body B','blue',['hinge','vpress','vpull','lunge','core','triext','reardelt']],
 fc:['Full body C','yellow',['legpress','ipress','row','bridge','core','curl','hamcurl']],
};
const SPLIT={2:['fa','fb'],3:['fa','fb','fc'],4:['upper','lower','upper','lower'],5:['push','pull','legs','upper','lower'],6:['push','pull','legs','push','pull','legs']};
const WD={2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6]};
const SCH={gain:{s:[3,3,4],r:[8,12],rest:90,rest1:120},lose:{s:[2,3,3],r:[8,12],rest:60,rest1:90},strength:{s:[3,4,5],r:[4,6],rest:120,rest1:180},fit:{s:[2,2,3],r:[10,15],rest:60,rest1:60}};
const BIG=new Set(['hpress','ipress','vpress','vpull','row','squat','legpress','hinge']);
const unit=x=>x.t==='distance_duration'?'min':x.t==='duration'?'sec':'rep';
const loaded=x=>x.t==='weight_reps';
function scheme(x,goal,lv,i,low){ // low: the body report shows little muscle, so the big lifts get one more set
  const c=SCH[goal]||SCH.fit,big=BIG.has(x.p),sets=Math.min(5,c.s[lv-1]+(low&&big&&loaded(x)&&(goal==='lose'||goal==='fit')?1:0));
  if(unit(x)==='sec')return{sets:Math.min(3,sets),lo:[20,30,45][lv-1],hi:[30,45,60][lv-1],rest:45};
  if(unit(x)==='min')return{sets:1,lo:20,hi:30,rest:0};
  let[lo,hi]=c.r;if(!big&&goal==='strength'){lo=8;hi=12}if(lv===1&&goal==='strength'){lo=Math.max(lo,6);hi=Math.max(hi,8)}
  if(!loaded(x)){lo=Math.max(lo,8);hi=Math.max(hi,15)}
  return{sets:big?sets:Math.min(3,sets),lo,hi,rest:big&&i<2?c.rest1:c.rest};
}
function choose(slot,p,nth,used,avoid){
  const P=PICK[slot],g=p.gear||'gym';let l=[];
  if(p.lv===1){if(g==='gym'&&P.B)l=P.B.split(' ');else if(g!=='gym'&&g!=='db'&&P.L)l=P.L.split(' ')}
  l=l.concat((P[g]||'').split(' ')).filter((s,i,a)=>s&&a.indexOf(s)===i&&byS[s]&&allowed(byS[s],g)&&!avoid.has(s));
  const free=l.filter(s=>!used.has(s));if(!free.length)return null;
  return free[nth%Math.min(free.length,p.lv===1?1:2)]||free[0];
}
function plan(p,c,avoidList){
  const avoid=new Set(avoidList||[]),lv=p.lv||1,n=Math.min(6,Math.max(2,p.days||3)),count=[5,6,7][lv-1],seen={},out=[];
  SPLIT[n].forEach((k,di)=>{
    const [name,col,slots]=DAY[k],nth=seen[k]=(seen[k]??-1)+1,used=new Set(),ex=[];
    for(const s of slots){if(ex.length>=count)break;const id=choose(s,p,nth,used,avoid);if(!id)continue;used.add(id);ex.push({s:id,...scheme(byS[id],c.goal,lv,ex.length,c.low)})}
    if(ex.length<4)for(const x of W.EX){if(ex.length>=4)break;if(allowed(x,p.gear)&&!used.has(x.s)&&!avoid.has(x.s)&&['plank','crunch','antirot','bridge'].includes(x.p)&&lv<3){used.add(x.s);ex.push({s:x.s,...scheme(x,c.goal,lv,ex.length)})}}
    out.push({k,wd:WD[n][di],name:name+(nth&&n>3?' 2':''),col,ex,cardio:0});
  });
  const cs={lose:[4,25],fit:[3,30],gain:[2,20],strength:[1,20]}[c.goal]||[3,30];
  if(c.belly&&c.goal!=='lose'){cs[0]=Math.max(3,cs[0]);cs[1]=Math.max(25,cs[1])} // high visceral fat: more easy cardio
  let left=Math.min(cs[0],n);const order=out.map((_,i)=>i).sort((a,b)=>(out[a].col==='yellow')-(out[b].col==='yellow'));
  for(const i of order){if(!left)break;out[i].cardio=cs[1];left--}
  const done=out.reduce((a,d)=>a+d.cardio,0),rest=7-n;
  return{days:out,walk:Math.min(45,Math.max(20,Math.ceil((150-done)/rest/5)*5)),split:k2name(n)};
}
const k2name=n=>n<=3?'Full body each day':n===4?'Upper and lower split':n===5?'Push, pull, legs, upper, lower':'Push, pull, legs, twice';
const mins=d=>Math.round((d.ex.reduce((a,e)=>a+e.sets*((unit(byS[e.s])==='sec'?e.hi:40)+e.rest),0)+540)/60/5)*5+d.cardio;
function alts(s,p,avoid,inDay){
  const x=byS[s],av=new Set([...(avoid||[]),...(inDay||[]),s]);
  return W.EX.filter(y=>!av.has(y.s)&&allowed(y,p.gear)&&(y.p===x.p||(y.m===x.m&&y.p!=='stretch')))
    .map(y=>[y,(y.p===x.p?0:4)+(y.m===x.m?0:2)+(y.v?0:1)+(y.t===x.t?0:2)+(p.lv<3&&/weighted|archer|typewriter|handstand|dragon|pistol|shrimp|l-sit|commando|explosive|nordic/.test(y.s)?5:0)]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
}
function other(s,p,avoid,inDay){const x=byS[s];return alts(s,p,avoid,inDay).find(y=>y.p!==x.p&&y.m===x.m)||null}

/* ---------- veg diet ---------- */
const SH={b:.25,l:.32,s:.15,d:.28};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function pool(p){return W.FOOD.filter(f=>!(p.food==='vegan'&&f.al.includes('dairy'))&&!(p.food==='jain'&&!f.j)&&!(p.allergy||[]).some(a=>f.al.includes(a))&&!(p.dislike||[]).includes(f.id)&&!(f.id==='rice'&&0))}
const sum=(items,i)=>items.reduce((a,x)=>a+byF[x.f].k[i]*x.q,0);
function dayTotals(day){return[0,1,2,3,4,5,6,7,8].map(i=>['b','l','s','d'].reduce((a,s)=>a+sum(day[s]||[],i),0))}
const MAXQ=f=>f.o==='c'?2.5:f.o==='m'?2:f.id==='almonds'||f.id==='peanuts'?1.5:2;
function fit(day,c,fixed){
  const items=[];for(const s of'blsd')for(const x of day[s])items.push([s,x]);
  const cost=()=>{let k=0,pr=0,ft=0,sl={b:0,l:0,s:0,d:0},pen=0;
    for(const[s,x]of items){const f=byF[x.f].k;k+=f[0]*x.q;pr+=f[1]*x.q;ft+=f[3]*x.q;sl[s]+=f[0]*x.q;pen+=x.q>1.5?.004*(x.q-1.5)*2:x.q<1?.004:0}
    const ek=Math.abs(k/c.kcal-1),ep=pr/c.pro-1;let sc=ek*3+Math.max(0,ek-.04)*30+(ep<0?-ep*4+Math.max(0,-ep-.08)*30:Math.max(0,ep-.08)*8)+Math.max(0,ft/c.ft-1.35)*1.2;
    for(const s in SH)sc+=Math.abs(sl[s]/c.kcal-SH[s])*.35;return sc+pen};
  let best=cost();
  for(let pass=0;pass<4;pass++){let ch=false;for(const[,x]of items){if(fixed===x)continue;const o=x.q,m=MAXQ(byF[x.f]);let b=o;for(let q=.5;q<=m;q+=.5){x.q=q;const v=cost();if(v<best-1e-9){best=v;b=q;ch=true}}x.q=b}if(!ch)break}
  return best;
}
function dayPlan(p,c,seed,recent){
  const P=pool(p),R=rng(seed),reg=f=>p.region&&p.region!=='mix'?(f.r==='*'||f.r.includes(p.region)?1:.18):1;
  const pickw=l=>{if(!l.length)return null;const w=l.map(f=>reg(f)/(1+2.5*(recent[f.id]||0)));let t=R()*w.reduce((a,b)=>a+b,0);for(let i=0;i<l.length;i++){t-=w[i];if(t<=0)return l[i]}return l[l.length-1]};
  const by=(s,o)=>P.filter(f=>f.s.includes(s)&&o.includes(f.o));let best=null,bs=1e9;
  const meal=(s,no)=>{ // lunch or dinner
    const m=pickw(by(s,'m').filter(f=>!no.has(f.id)));if(!m){const c=pickw(by(s,'c'));return c?[{f:c.id,q:1}]:[]}no.add(m.id);const it=[{f:m.id,q:1}],self=m.s.includes('b')&&!/bhurji/.test(m.id);
    if(!self){const south=m.r==='S';let cb=pickw(by(s,'c').filter(f=>south?f.id==='rice':f.id==='roti'||f.id==='rice'||(f.id==='khichdi'&&/kadhi/.test(m.id))));cb=cb||pickw(by(s,'c'));if(cb)it.push({f:cb.id,q:1})}
    const v=pickw(by(s,'v').filter(f=>!no.has(f.id)));if(v&&R()<.85){no.add(v.id);it.push({f:v.id,q:1})}
    const x=pickw(by(s,'x').filter(f=>!no.has(f.id)));if(x&&R()<(c.kcal>1900?.75:.5)){no.add(x.id);it.push({f:x.id,q:1})}
    return it};
  for(let t=0;t<260;t++){
    const no=new Set(),day={b:[],l:[],s:[],d:[]},b=pickw(by('b','m'));
    if(b){no.add(b.id);day.b.push({f:b.id,q:1})}
    const bx=pickw(by('b','x').filter(f=>!no.has(f.id)));if(bx&&(R()<.7||!b)){no.add(bx.id);day.b.push({f:bx.id,q:1})}
    day.l=meal('l',no);day.d=meal('d',no);
    const n=c.kcal>2300?2+(R()<.4):1+(R()<.75);for(let i=0;i<n;i++){const x=pickw(P.filter(f=>f.s.includes('s')&&(f.o==='x'||i===0)&&!no.has(f.id)));if(x){no.add(x.id);day.s.push({f:x.id,q:1})}}
    let sc=fit(day,c);for(const s of'blsd')for(const x of day[s])if(byF[x.f].o==='m')sc+=.05*(recent[x.f]||0)+(reg(byF[x.f])<1?.06:0);
    if(sc<bs){bs=sc;best=day}
  }
  return best;
}
function diet(p,c,seed=1){const recent={},out=[];for(let i=0;i<7;i++){const d=dayPlan(p,c,seed*997+i*31,recent);for(const k in recent)recent[k]*=.75;for(const s of'blsd')for(const x of d[s])recent[x.f]=(recent[x.f]||0)+1;out.push(d)}return out}
function foodSwaps(id,q,slot,p,day){
  const f=byF[id],inday=new Set('blsd'.split('').flatMap(s=>day[s].map(x=>x.f)));
  return pool(p).filter(g=>g.id!==id&&!inday.has(g.id)&&g.s.includes(slot)&&(g.o===f.o||(f.o+g.o).match(/^[vx]{2}$/))).map(g=>{let b=1,bs=1e9;for(let u=.5;u<=MAXQ(g);u+=.5){const s=Math.abs(g.k[0]*u-f.k[0]*q)/100+Math.abs(g.k[1]*u-f.k[1]*q)/6;if(s<bs){bs=s;b=u}}return{f:g.id,q:b,sc:bs}}).sort((a,b)=>a.sc-b.sc);
}
W.E={calc,insights,plan,alts,other,scheme,mins,unit,loaded,diet,dayTotals,foodSwaps,pool,sum,byS,byF,allowed,round,PICK};
})();
