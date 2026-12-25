/* The full day (warm up, workout, cardio, stretch) and the suggested weight and reps. No DOM here, so it can be tested on its own. */
(function(){
const W=typeof window!=='undefined'?window:globalThis,{byS,allowed}=W.E,round=W.E.round;
/* ---------- the day ---------- */
const WARM={push:'arm-circles torso-twist-stretch scapular-push-up',pull:'arm-circles cat-cow-stretch torso-twist-stretch',legs:'leg-swings-stretch worlds-greatest-stretch bodyweight-squat',upper:'arm-circles torso-twist-stretch scapular-push-up',lower:'leg-swings-stretch worlds-greatest-stretch bodyweight-squat',full:'arm-circles leg-swings-stretch bodyweight-squat'};
const COOL={push:'doorway-chest-stretch cross-body-shoulder-stretch childs-pose cat-cow-stretch',pull:'childs-pose cross-body-shoulder-stretch doorway-chest-stretch seated-forward-fold-stretch',legs:'standing-quad-stretch hamstring-stretch kneeling-hip-flexor-stretch wall-calf-stretch',upper:'doorway-chest-stretch cross-body-shoulder-stretch childs-pose cat-cow-stretch',lower:'standing-quad-stretch hamstring-stretch kneeling-hip-flexor-stretch butterfly-stretch',full:'standing-quad-stretch hamstring-stretch doorway-chest-stretch childs-pose',rest:'cat-cow-stretch kneeling-hip-flexor-stretch hamstring-stretch doorway-chest-stretch childs-pose'};
const CARD={push:'treadmill-incline-walk',pull:'cycling',legs:'elliptical',upper:'treadmill-incline-walk',lower:'cycling',fa:'treadmill-incline-walk',fb:'cycling',fc:'elliptical',rest:'walking'};
const TWO=new Set(['cross-body-shoulder-stretch','standing-quad-stretch','hamstring-stretch','kneeling-hip-flexor-stretch','wall-calf-stretch']);
const kind=k=>/^f/.test(k)?'full':k;
const cardioList=p=>(p.gear&&p.gear!=='gym'?['walking','running']:['treadmill-incline-walk','cycling','elliptical','rowing','walking','stair-climber','running']).filter(s=>s!=='running'||((p.lv||1)>1&&p.kg/(p.h/100)**2<30));
function guide(p,d,avoid){
  const no=new Set(avoid||[]),ok=s=>byS[s]&&!no.has(s),k=kind(d.k),gym=!p.gear||p.gear==='gym',w=[],s=[];
  if(d.k!=='rest'){if(ok('walking'))w.push({s:'walking',ph:'w',sec:180});
    for(const x of WARM[k].split(' '))if(ok(x))w.push({s:x,ph:'w',sec:30})}
  const l=cardioList(p).filter(ok),c=l.includes(CARD[d.k])?CARD[d.k]:l[0],min=d.k==='rest'?d.cardio:d.cardio||10;
  for(const x of COOL[k].split(' '))if(ok(x))s.push({s:x,ph:'s',sec:TWO.has(x)?60:30,two:TWO.has(x)?1:0});
  return{w,c:c?[{s:c,ph:'c',sec:min*60,opt:d.cardio?0:1}]:[],s,gym}}
const secs=l=>l.reduce((a,x)=>a+x.sec+(x.ph==='c'?0:10),0);
const pulse=p=>{const m=208-.7*p.age;return[Math.round(m*.6),Math.round(m*.7)]};
/* one or two plain lines for each timed move */
const NOTE={
 walking:(p,ph)=>ph==='w'?(p.gear&&p.gear!=='gym'?'Walk or march on the spot. Lift your knees a little and swing your arms.':'Walk on the treadmill at 4 to 5 km/h, flat. Get a little faster each minute.'):'Walk fast enough to feel warm, about 5 to 6 km/h.',
 'treadmill-incline-walk':p=>`Speed ${[4.5,5,5.5][(p.lv||1)-1]} km/h, slope ${[4,6,8][(p.lv||1)-1]}%. Stay tall and do not hold the rails.`,
 cycling:()=>'Turn the pedals 70 to 90 times a minute with light resistance. Your knee stays a little bent at the bottom.',
 elliptical:()=>'Light resistance, about 3 to 5. Keep your heels down and push and pull the handles.',
 rowing:()=>'20 to 24 pulls a minute. Push with your legs first, then lean back, then pull your arms.',
 'stair-climber':()=>'Slow level, about 3 to 4. Put your whole foot on each step and stand tall.',
 running:()=>'Easy jog, about 7 to 8 km/h. Take short, soft steps.',
 'arm-circles':()=>'Small circles that grow bigger. Change direction halfway.',
 'torso-twist-stretch':()=>'Turn slowly from side to side. Keep your hips still.',
 'scapular-push-up':()=>'Arms stay straight. Pinch your shoulder blades together, then push them apart. Do it on your knees if it is hard.',
 'cat-cow-stretch':()=>'Round your back slowly, then let your belly drop. Move with your breath.',
 'leg-swings-stretch':()=>'Hold something steady. Swing one leg forward and back, then change legs halfway.',
 'worlds-greatest-stretch':()=>'Take a long step, put your hands down, then turn your chest and reach up. Change sides.',
 'bodyweight-squat':()=>'Sit back slowly and stand up tall. Go only as low as feels good.',
 'doorway-chest-stretch':()=>'Put both forearms on the door frame and lean forward gently until your chest opens.',
 'cross-body-shoulder-stretch':()=>'Bring one arm across your chest and hold it with the other arm.',
 'childs-pose':()=>'Sit back on your heels, reach your arms forward and breathe slowly.',
 'seated-forward-fold-stretch':()=>'Sit with long legs. Lean forward from your hips, with soft knees.',
 'standing-quad-stretch':()=>'Hold a wall. Pull your heel toward your hip and keep your knees together.',
 'hamstring-stretch':()=>'Keep the leg long and lean forward from your hips with a flat back.',
 'kneeling-hip-flexor-stretch':()=>'One knee on the floor. Tuck your hips under and move forward a little.',
 'wall-calf-stretch':()=>'Hands on the wall, back leg straight, heel on the floor.',
 'butterfly-stretch':()=>'Put the soles of your feet together, sit tall and let your knees drop.'};
Object.assign(NOTE,{
 'march-in-place':()=>'Lift your knees and swing your arms. Stay light on your feet.',
 'step-jack':()=>'Step to one side and raise your arms, then change sides. No jumping.',
 'shadow-boxing':()=>'Light, quick punches. Turn your hips and keep the other hand near your chin.',
 'butt-kick':()=>'Jog on the spot and bring your heels toward your hips.',
 'high-knees':()=>'Run on the spot and bring your knees up to hip height.',
 'jumping-jack':()=>'Jump your feet out as your arms go up. Land softly.',
 'mountain-climber':()=>'Hands under your shoulders. Bring one knee forward at a time and keep your hips low.',
 'skater-hop':()=>'Jump gently from side to side and land on one foot.',
 burpee:()=>'Hands down, step or jump back, come forward and stand tall. Go at your own speed.',
 'bodyweight-good-morning':()=>'Soft knees and flat back. Push your hips back, then stand tall.',
 'surya-namaskar':()=>'Move slowly from pose to pose. Breathe in when you open up, breathe out when you fold.'});
const note=(p,e)=>(NOTE[e.s]?.(p,e.ph)||'')+(e.two?' Change sides halfway.':'');

/* ---------- suggested weight ----------
   Share of body size a new man can usually lift 10 times with about 3 reps left. Dumbbells are for each hand. These are careful starting guesses. */
const T=(t)=>{const o={};t.trim().split(/\s+/).forEach(x=>{const[a,b]=x.split(':');o[a]=+b});return o};
const BASE=T(`bench-press:.4 incline-bench-press:.34 decline-bench-press:.42 overhead-press:.27 upright-row:.22 deadlift:.6 romanian-deadlift:.48 barbell-row:.36 shrug:.5 squat:.48 front-squat:.38 hip-thrust:.6 good-morning:.25 reverse-curl:.15 wrist-curl:.15 skull-crusher:.18 close-grip-bench-press:.33 landmine-press:.18 push-press:.29 pendlay-row:.34 meadows-row:.22 rack-pull:.65 sumo-deadlift:.6 trap-bar-deadlift:.65 barbell-glute-bridge:.6 landmine-squat:.33 landmine-romanian-deadlift:.33 ez-bar-curl:.2 drag-curl:.18 x-barbell-lunge:.3 x-barbell-walking-lunge:.3 x-barbell-curl:.2
 incline-dumbbell-press:.13 dumbbell-bench-press:.15 seated-dumbbell-press:.11 arnold-press:.1 lateral-raise:.055 front-raise:.055 rear-delt-fly:.05 dumbbell-bent-over-row:.15 one-arm-dumbbell-row:.18 bulgarian-split-squat:.09 walking-lunge:.1 step-up:.1 bicep-curl:.1 hammer-curl:.11 dumbbell-fly:.09 decline-dumbbell-press:.15 standing-dumbbell-press:.1 bent-over-rear-delt-raise:.05 dumbbell-shrug:.22 goblet-squat:.2 single-leg-romanian-deadlift:.11 reverse-lunge:.1 split-squat:.1 dumbbell-glute-bridge:.28 dumbbell-hip-thrust:.28 dumbbell-romanian-deadlift:.18 heel-elevated-goblet-squat:.18 dumbbell-sumo-squat:.24 dumbbell-sumo-deadlift:.24 front-foot-elevated-split-squat:.09 deficit-reverse-lunge:.09 dumbbell-lateral-lunge:.09 dumbbell-curtsy-lunge:.08 incline-dumbbell-curl:.08 concentration-curl:.09 spider-curl:.08 dumbbell-skull-crusher:.07 single-dumbbell-skullcrusher:.06 dumbbell-overhead-tricep-extension:.15 single-arm-dumbbell-tricep-extension:.06 tricep-kickback:.05 wrist-extension:.045 weighted-russian-twist:.08 dumbbell-side-bend:.15 x-pullover:.16 x-alt-curl:.1 x-single-preacher:.09
 machine-chest-press:.4 pec-deck:.33 reverse-pec-deck:.22 t-bar-row:.3 chest-supported-row:.3 machine-row:.4 hack-squat:.45 leg-press:1 leg-extension:.38 leg-curl:.32 seated-leg-curl:.35 standing-calf-raise:.55 seated-calf-raise:.35 preacher-curl:.18 smith-machine-bench-press:.35 machine-shoulder-press:.26 machine-lateral-raise:.14 smith-machine-squat:.42 belt-squat:.45 lying-leg-curl:.3 hip-abduction-machine:.42 smith-machine-hip-thrust:.5 smith-machine-romanian-deadlift:.4 machine-glute-kickback:.2 hip-adduction-machine:.42 smith-machine-bulgarian-split-squat:.2 smith-machine-reverse-lunge:.22 smith-machine-split-squat:.22 donkey-calf-raise:.5 leg-press-calf-raise:.75 x-plate-pulldown:.33 x-iso-row:.3 x-incline-machine-press:.32 x-leg-press-wide:1 x-smith-shrug:.45
 cable-fly:.09 cable-lateral-raise:.045 face-pull:.18 seated-row:.4 lat-pulldown:.43 close-grip-lat-pulldown:.43 straight-arm-pulldown:.2 cable-curl:.2 tricep-pushdown:.24 overhead-tricep-extension:.18 cable-crunch:.3 incline-cable-fly:.08 cable-front-raise:.07 cable-rear-delt-fly:.045 single-arm-cable-row:.19 wide-grip-lat-pulldown:.41 cable-kickback:.08 cable-pull-through:.28 cable-standing-hip-abduction:.07 cable-standing-hip-adduction:.08 rope-hammer-curl:.19 rope-tricep-pushdown:.21 pallof-press:.12 cable-woodchop:.14 half-kneeling-pallof-press:.12 x-vgrip-row:.4 x-single-pushdown:.09 x-cable-kickback:.06 x-incline-cable-press:.12 x-seated-cable-fly:.09 x-incline-pulldown:.18
 weighted-push-up:.08 weighted-pull-up:.05 weighted-chin-up:.05 weighted-dip:.05 plate-front-raise:.1 weighted-crunch:.09 kettlebell-romanian-deadlift:.25 kettlebell-swing:.2`);
const ONE=new Set('one-arm-dumbbell-row goblet-squat heel-elevated-goblet-squat dumbbell-sumo-squat dumbbell-sumo-deadlift dumbbell-glute-bridge dumbbell-hip-thrust single-leg-romanian-deadlift dumbbell-overhead-tricep-extension concentration-curl single-dumbbell-skullcrusher single-arm-dumbbell-tricep-extension weighted-russian-twist dumbbell-side-bend x-pullover x-single-preacher'.split(' '));
const PLATE=new Set('leg-press x-leg-press-wide hack-squat t-bar-row x-iso-row x-plate-pulldown seated-calf-raise'.split(' '));
const LOW=new Set(['squat','legpress','hinge','lunge','hamcurl','legext','bridge','calf','abduct','adduct','kick','swing']);
const SMALLBAR=new Set('reverse-curl wrist-curl skull-crusher ez-bar-curl drag-curl x-barbell-curl upright-row landmine-press landmine-squat landmine-romanian-deadlift meadows-row'.split(' '));
const step=x=>x.e==='Machine'||x.e==='Cable'?(BASE[x.s]<.12?2.5:5):2.5;
const least=x=>x.e==='Barbell'?SMALLBAR.has(x.s)?5:20:x.e==='Dumbbell'?2:/smith/.test(x.s)?10:step(x);
/* dumbbells in most gyms: 2, 3, 4, 5, 6, 7.5, 9 or 10, then 2.5 kg steps. Small ones go to whole kilos. */
const snap=(x,w,up)=>{const m=least(x);if(w<=m)return m;if(x.e==='Dumbbell'&&w<7)return Math.max(m,up?Math.ceil(w):Math.floor(w+.3));const s=step(x),v=up?Math.ceil(w/s-1e-9)*s:Math.floor(w/s+.4)*s;return Math.max(m,v)};
const bump=(x,w,dir)=>{const s=x.e==='Dumbbell'&&(dir>0?w<6:w<=6)?1:x.e==='Dumbbell'&&w<7.5&&dir>0?1.5:step(x);return Math.max(least(x),round(w+dir*s,1))};
/* body size: from lean mass when the report gives it, so extra fat does not raise the weight */
function size(p,c){const m=p.sex==='m',h=p.h/100;let r=c&&c.lean?c.lean/(m?.82:.75):Math.min(p.kg,25*h*h);r=Math.min(r,p.kg*1.05);return r*(p.age>=65?.7:p.age>=50?.85:1)*(p.age<18?.6:1)}
const e1=(w,r)=>w*(1+Math.min(r,15)/30);
const first=(s,p,c)=>{const x=byS[s],b=BASE[s];if(!b)return 0;const lo=LOW.has(x.p);return b*size(p,c)*(p.sex==='m'?1:lo?.68:.52)*(lo?[1,1.4,1.8]:[1,1.35,1.7])[(p.lv||1)-1]*(c&&c.flag?.8:1)};
const repsF=hi=>hi<=6?1.18:hi<=8?1.1:hi>=15?.9:1;
/* how strong the person is next to the guess, learned from what they have logged */
function learned(p,c,logs,skip){const r={};for(const l of logs.slice(-24))for(const e of l.ex)if(BASE[e.s]&&e.s!==skip)for(const q of e.sets)if(q[0]>0&&q[1]>0)r[e.s]=Math.max(r[e.s]||0,e1(q[0],q[1]));
  const v=Object.keys(r).map(s=>r[s]/(first(s,p,c)*1.38)).sort((a,b)=>a-b);if(v.length<2)return 1;return Math.min(1.8,Math.max(.6,v[Math.floor((v.length-1)/2)]))}
/* suggest: {w, reps:[each set], each, why, kind} ; w is null for moves without a weight */
function suggest(e,p,c,logs,o={}){
  const x=byS[e.s],n=e.sets,past=logs.filter(l=>l.ex.some(q=>q.s===e.s)).map(l=>({d:l.date,sets:l.ex.find(q=>q.s===e.s).sets})),a=past[past.length-1],b=past[past.length-2],u=W.E.unit(x);
  if(u!=='rep')return null;
  const fill=f=>Array.from({length:n},(_,i)=>f(i)),up=(i)=>Math.min(e.hi,Math.max(e.lo,((a.sets[i]||a.sets[a.sets.length-1])[1]||e.lo)+1));
  if(!W.E.loaded(x)||!BASE[e.s]){const as=x.t==='assisted_bodyweight',h=as?round(p.kg*[.5,.35,.2][(p.lv||1)-1]/5)*5:0;
    return{w:null,help:h,reps:fill(i=>a?up(i):Math.min(e.hi,e.lo+(i&&!e.hm?0:2))),kind:a?'last':'first',why:as?`Set the machine’s help to about ${h} kg. More help makes it easier.`:a?'One more rep than last time, if your form stays clean.':'Stop when you could still do about 2 more.'}}
  const each=x.e==='Dumbbell'&&!ONE.has(x.s)?1:0,top=q=>q&&q.sets.length>=Math.min(n,e.sets)&&q.sets.every(s=>s[1]>=e.hi),wt=a?Math.max(...a.sets.map(s=>s[0]||0)):0;
  if(a&&wt>0){const at=a.sets.filter(s=>s[0]===wt),avg=at.reduce((t,s)=>t+s[1],0)/at.length;let w=wt,k='same',why='Same weight as last time. Try one more rep on each set.',reps=fill(up);
    if(o.light)[w,k,why,reps]=[Math.min(wt,snap(x,wt*.9)),'light','Lighter week: a little less weight, so your body can recover.',fill(()=>e.lo)];
    else if(o.gap>=21)[w,k,why,reps]=[Math.min(wt,snap(x,wt*.85)),'back','You had a break of '+o.gap+' days, so start a little lighter.',fill(()=>e.lo)];
    else if(top(a)&&(top(b)&&Math.max(...b.sets.map(s=>s[0]||0))>=wt||a.sets.every(s=>s[1]>=e.hi+3)))[w,k,why,reps]=[bump(x,wt,1),'up','You did every rep last time. Go up a little today.',fill(()=>e.lo)];
    else if(top(a))[k,why,reps]=['same','You did every rep. Do it once more, then the weight goes up.',fill(()=>e.hi)];
    else if(avg<e.lo-1)[w,k,why,reps]=[bump(x,wt,-1),'down','Last time was heavy. Go a little lighter and do clean reps.',fill(()=>e.lo)];
    return{w,each,reps,kind:k,why,plate:PLATE.has(x.s)}}
  const f=learned(p,c,logs,e.s),raw=first(e.s,p,c)*repsF(e.hi)*f*(o.light?.9:1),w=snap(x,raw);
  return{w,each,reps:fill(i=>Math.round((e.lo+e.hi)/2)),kind:'first',plate:PLATE.has(x.s),bar:x.e==='Barbell'&&w<=20&&!SMALLBAR.has(x.s),why:f!==1?'Worked out from your other exercises. Change it if it feels wrong.':'A careful first guess from your body size and experience. You should finish with about 3 reps left.'}}
/* light sets before the first big lifts */
function ramp(s,w){const x=byS[s];if(!w||w<least(x)*1.5||w<15)return[];return[[10,.5],[5,.75]].map(([r,k])=>[r,snap(x,w*k)]).filter((q,i,a)=>q[1]<w&&(!i||q[1]>a[0][1]))}
W.GD={guide,secs,note,pulse,cardioList,suggest,ramp,bump,BASE,first};
})();
