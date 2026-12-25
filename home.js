/* Home workouts: extra moves, step-by-step levels, daily plans, quick workouts, skills, challenges and badges.
   Loaded after data.js and before engine.js. No DOM here, so it can be tested on its own. */
(function(){
const W=typeof window!=='undefined'?window:globalThis;
const N=(s,n,e,m,h,h2,p,t='bodyweight_reps')=>({s,n,e,m,h,h2,p,t,i:-1,v:0});
W.EX.push(
 N('chair-squat','Chair Squat','Chair','Quads',['quadriceps'],['gluteal'],'squat'),
 N('chair-leg-raise','Chair Leg Raise','Chair','Quads',['quadriceps'],['abs'],'legext'),
 N('stair-step-up','Stair Step-up','Stairs','Legs',['quadriceps'],['gluteal','calves'],'lunge'),
 N('march-in-place','March in Place','Bodyweight','Legs',['quadriceps'],['calves','abs'],'condition','duration'),
 N('butt-kick','Butt Kicks','Bodyweight','Legs',['hamstring'],['calves'],'condition','duration'),
 N('standing-side-crunch','Standing Side Crunch','Bodyweight','Core',['obliques'],['abs'],'rotation'),
 N('standing-knee-to-elbow','Standing Knee to Elbow','Bodyweight','Core',['abs'],['obliques'],'rotation'),
 N('bodyweight-reverse-lunge','Bodyweight Reverse Lunge','Bodyweight','Quads',['quadriceps'],['gluteal','hamstring'],'lunge'),
 N('bodyweight-split-squat','Bodyweight Split Squat','Bodyweight','Quads',['quadriceps'],['gluteal'],'lunge'),
 N('sumo-squat','Sumo Squat','Bodyweight','Glutes',['gluteal'],['adductors','quadriceps'],'squat'),
 N('bodyweight-good-morning','Bodyweight Good Morning','Bodyweight','Hamstrings',['hamstring'],['lower-back','gluteal'],'hinge'),
 N('step-jack','Step Jack','Bodyweight','Legs',['calves'],['deltoids','quadriceps'],'condition','duration'),
 N('shadow-boxing','Shadow Boxing','Bodyweight','Shoulders',['deltoids'],['abs','triceps'],'condition','duration'),
 N('floor-pull','Floor Pull','Bodyweight','Back',['upper-back'],['lower-back','deltoids'],'reardelt'),
 N('surya-namaskar','Surya Namaskar','Bodyweight','Mobility',['hamstring'],['chest','abs','deltoids'],'stretch','duration'));

/* ---------- what each move needs, and whether it jumps ---------- */
const T=t=>new Set(t.split(' '));
const NEED={};const need=(k,t)=>t.split(' ').forEach(s=>NEED[s]=k);
need('chair','chair-squat chair-leg-raise chair-dip incline-push-up decline-push-up feet-elevated-pike-push-up bench-dip assisted-pistol-squat');
need('wall','wall-push-up wall-sit wall-walk wall-handstand-push-up handstand-push-up wall-calf-stretch');
need('door','doorway-row doorway-chest-stretch');need('towel','towel-row towel-hamstring-curl');need('stairs','stair-step-up');
need('bar','dead-hang active-hang scapular-pull-up negative-pull-up chin-up pull-up neutral-grip-pull-up hanging-knee-raise hanging-leg-raise commando-pull-up l-sit-pull-up');
const JUMP=T('jump-squat jumping-jack high-knees butt-kick burpee skater-hop seal-jack plank-jack squat-thrust sprawl fast-feet jump-rope running explosive-push-up half-burpee');
const PROPN={chair:'Chair',wall:'Wall',towel:'Towel',door:'Door frame',stairs:'Stairs',bar:'Pull-up bar'};
/* ---------- step-by-step levels, easy to hard ---------- */
const FAM={
 push:['Push','wall-push-up knee-push-up incline-push-up push-up wide-push-up diamond-push-up decline-push-up archer-push-up'],
 squat:['Squat','chair-squat bodyweight-squat sumo-squat jump-squat cossack-squat assisted-pistol-squat pistol-squat'],
 back:['Back','superman reverse-snow-angel floor-pull towel-row doorway-row dead-hang scapular-pull-up negative-pull-up chin-up pull-up'],
 glute:['Glutes','glute-bridge frog-pump glute-bridge-march bodyweight-good-morning single-leg-glute-bridge lying-hamstring-walkout nordic-hamstring-curl'],
 lunge:['Lunge','stair-step-up bodyweight-split-squat bodyweight-reverse-lunge forward-lunge lateral-lunge curtsy-lunge skater-squat shrimp-squat'],
 core:['Core','dead-bug crunch bird-dog plank reverse-crunch hollow-body-hold flutter-kick v-up'],
 side:['Waist','standing-side-crunch standing-knee-to-elbow heel-tap side-plank russian-twist bicycle-crunch side-plank-hip-dip'],
 arm:['Shoulders and arms','prone-y-raise push-up-shoulder-tap chair-dip pike-push-up wall-walk feet-elevated-pike-push-up wall-handstand-push-up handstand-push-up'],
 cardio:['Cardio','march-in-place step-jack shadow-boxing jumping-jack butt-kick high-knees mountain-climber skater-hop burpee'],
 leg2:['Hips and calves','calf-raise donkey-kick fire-hydrant wall-sit single-leg-calf-raise']};
for(const k in FAM)FAM[k][1]=FAM[k][1].split(' ');
const famOf={};for(const k in FAM)FAM[k][1].forEach((s,i)=>famOf[s]??=[k,i]);
const START={push:[0,1,3],squat:[0,1,3],back:[0,2,3],glute:[0,2,4],lunge:[1,2,4],core:[0,3,5],side:[0,2,4],arm:[0,1,3],cardio:[0,2,5],leg2:[0,1,3]};
const PROPS=['chair','wall','towel','door','stairs','bar'];
const can=(s,h)=>(!NEED[s]||(h.props||[]).includes(NEED[s]))&&!(h.quiet&&JUMP.has(s))&&!(h.avoid||[]).includes(s);
const level=(h,f)=>h.fl?.[f]??START[f][(h.lv||1)-1];
/* the move for this family: the closest one at or below the person's level that they can do at home */
function pick(h,f,off=0,used){const l=FAM[f][1],at=Math.max(0,Math.min(l.length-1,level(h,f)+off));for(let i=at;i>=0;i--)if(can(l[i],h)&&!used?.has(l[i]))return l[i];for(let i=at+1;i<l.length;i++)if(can(l[i],h)&&!used?.has(l[i])&&i<=at+2)return l[i];return null}
const next=(h,s,d)=>{const q=famOf[s];if(!q)return null;const l=FAM[q[0]][1];for(let i=q[1]+d;i>=0&&i<l.length;i+=d)if(can(l[i],h))return l[i];return null};
/* something else to do when there is no chair, wall, towel and so on */
function without(s,h){const k=NEED[s];if(!k)return null;const q=famOf[s],hh={...h,props:[]};if(!q)return null;const l=FAM[q[0]][1];for(let d=0;d<l.length;d++)for(const i of[q[1]-d,q[1]+d])if(l[i]&&!NEED[l[i]]&&can(l[i],hh))return l[i];return null}
/* ---------- the week ---------- */
const DAY={A:['Full body','red','squat push back glute core cardio side'],B:['Strong legs and core','blue','lunge core leg2 squat side glute cardio'],U:['Push and back','red','push back arm push core back side'],C:['Easy cardio','yellow','cardio squat cardio side cardio lunge core'],Y:['Yoga and stretch','green',''],K:['Skills and core','blue','arm push core squat back side core']};
const WEEK={healthy:'A C Y B C A R',lose:'A C B C A C R',strong:'U B Y U B A R',skill:'K B Y U K A R'};
const YOGA=['surya-namaskar','cat-cow-stretch','worlds-greatest-stretch','surya-namaskar','childs-pose','kneeling-hip-flexor-stretch','seated-forward-fold-stretch','surya-namaskar','torso-twist-stretch','butterfly-stretch','hamstring-stretch','cross-body-shoulder-stretch'];
const WARM='march-in-place arm-circles torso-twist-stretch leg-swings-stretch bodyweight-good-morning'.split(' '),COOL='standing-quad-stretch hamstring-stretch childs-pose cat-cow-stretch butterfly-stretch cross-body-shoulder-stretch'.split(' ');
const tm=(s,ph,sec,x={})=>({s,ph,sec,hm:1,...x});
/* sets and reps for one move, counted like in the gym */
const isStretch=s=>W.E.byS[s].p==='stretch',isCardio=s=>W.E.byS[s].p==='condition'||W.E.byS[s].p==='cardio';
function reps(h,s,sets){const lv=(h.lv||1)-1,x=W.E.byS[s],hold=W.E.unit(x)!=='rep',r=hold?[[15,25],[25,40],[40,60]][lv]:h.goal==='strong'||h.goal==='skill'?[6,10]:[[8,12],[10,15],[12,20]][lv];return{s,ph:'m',hm:1,sets,lo:r[0],hi:r[1],rest:[45,40,40][lv]}}
/* a day: warm up, sets and reps, short cardio, stretch */
function day(h,key,date=0){
  const min=h.min||20,z=min<=10?0:min<=20?1:2,ok=x=>can(x,h),w=[],m=[],c=[],s=[],[name,col,f]=DAY[key],used=new Set();
  for(const x of WARM.filter(ok).slice(0,[2,4,4][z]))w.push(tm(x,'w',30));
  if(key==='Y'){const l=YOGA.filter(ok),n=[8,15,22][z];for(let i=0;i<n;i++){const x=l[i%l.length];s.push(tm(x,'s',x==='surya-namaskar'?90:45))}return{key,name,col,w,m,c,s}}
  const moves=key==='C'?[2,2,3][z]:[3,4,5][z],sets=key==='C'?2:[2,3,3][z],l=f.split(' ');
  for(const k of l){if(m.length>=moves)break;if(k==='cardio')continue;const x=pick(h,k,0,used)||pick(h,k,-1,used);if(x&&!isCardio(x)&&!isStretch(x)){used.add(x);m.push({...reps(h,x,sets),f:k})}}
  const cm=key==='C'?[4,10,15][z]:[1,3,5][z],pool=FAM.cardio[1].slice(0,level(h,'cardio')+3).filter(ok).slice(-4),pl=pool.length?pool:['march-in-place'];
  for(let i=0;i<cm;i++)c.push(tm(pl[(i+date)%pl.length],'c',45,{rest:15}));
  let co=COOL.filter(ok);co=[...co.slice(date%co.length),...co.slice(0,date%co.length)].slice(0,[2,3,5][z]);for(const x of co)s.push(tm(x,'s',30));
  return{key,name,col,w,m,c,s}}
const mins=r=>Math.round(([...r.w,...r.c,...r.s].reduce((a,x)=>a+x.sec+(x.rest??6),0)+r.m.reduce((a,x)=>a+x.sets*(35+x.rest),0))/60);
const keyOn=(h,wd)=>(WEEK[h.goal]||WEEK.healthy).split(' ')[wd];
/* ---------- quick workouts ---------- */
const q=(id,n,d,col,on,off,rounds,list,o={})=>({id,n,d,col,on,off,rounds,list:list.split(' '),...o});
const QUICK=[
 q('seven','Full body classic','One set of each move','red',30,8,1,'jumping-jack wall-sit push-up crunch stair-step-up bodyweight-squat chair-dip plank high-knees forward-lunge push-up-shoulder-tap side-plank'),
 q('quiet','Quiet cardio, no jumping','Good for flats and late evening','blue',40,12,2,'march-in-place shadow-boxing step-jack standing-knee-to-elbow sumo-squat',{quiet:1}),
 q('morning','Morning stretch','Wake up your whole body','green',40,6,1,'arm-circles torso-twist-stretch cat-cow-stretch worlds-greatest-stretch hamstring-stretch childs-pose cross-body-shoulder-stretch'),
 q('surya','Surya Namaskar','6 slow rounds with rest','yellow',60,15,6,'surya-namaskar'),
 q('desk','Desk break','Short and no floor needed','yellow',30,6,1,'arm-circles torso-twist-stretch chair-squat standing-side-crunch calf-raise wall-push-up cross-body-shoulder-stretch'),
 q('abs','Strong abs','All on the floor','red',35,12,2,'dead-bug crunch reverse-crunch heel-tap plank'),
 q('legs','Legs and glutes','Squats, lunges and bridges','blue',40,15,2,'bodyweight-squat bodyweight-reverse-lunge glute-bridge calf-raise sumo-squat'),
 q('back','Back and posture','For people who sit all day','green',40,12,2,'cat-cow-stretch superman reverse-snow-angel floor-pull bird-dog'),
 q('gentle','Gentle start','Slow moves with a chair and wall','green',30,20,2,'march-in-place chair-squat wall-push-up chair-leg-raise standing-side-crunch calf-raise'),
 q('sweat','Sweat it out','Hard cardio with jumps','red',40,15,2,'jumping-jack jump-squat mountain-climber skater-hop high-knees burpee')];
function quick(h,id){const z=QUICK.find(a=>a.id===id),hh={...h,quiet:h.quiet||z.quiet},w=[],m=[],c=[],st=[],got=[];
  for(const s of z.list){let x=s;if(!can(x,hh)){const f=famOf[x];x=NEED[x]?without(x,hh):f?pick({...hh,fl:{...hh.fl,[f[0]]:f[1]}},f[0]):null;if(!x||!can(x,hh)||z.list.includes(x))continue}if(!got.includes(x)&&!(h.avoid||[]).includes(x))got.push(x)}
  for(const x of got)if(!isStretch(x)&&!isCardio(x))m.push({...reps(h,x,z.rounds),rest:30});
  for(let r=0;r<z.rounds;r++)for(const x of got){if(isStretch(x))(r&&id!=='surya'?[]:st).push(tm(x,'s',z.on,{rest:z.off}));else if(isCardio(x))c.push(tm(x,'c',z.on,{rest:z.off}))}
  return{key:'q-'+id,id,name:z.n,col:z.col,w,m,c,s:st}}
/* ---------- skills ---------- */
const SKILL=[
 ['pistol','Pistol squat','Squat on one leg','blue',[['bodyweight-squat','3 sets of 20'],['bodyweight-split-squat','3 sets of 12 each side'],['cossack-squat','3 sets of 8 each side'],['skater-squat','3 sets of 8 each side'],['assisted-pistol-squat','3 sets of 8 each side'],['pistol-squat','3 sets of 5 each side']]],
 ['handstand','Handstand push-up','Strong shoulders and balance','red',[['push-up','3 sets of 12'],['push-up-shoulder-tap','3 sets of 20'],['pike-push-up','3 sets of 10'],['feet-elevated-pike-push-up','3 sets of 8'],['wall-walk','3 sets of 5'],['wall-handstand-push-up','3 sets of 3']]],
 ['lsit','L-sit','Core and arm control','yellow',[['dead-bug','3 sets of 12'],['plank','3 holds of 45 seconds'],['hollow-body-hold','3 holds of 30 seconds'],['seated-knee-tuck','3 sets of 15'],['l-sit-hold','3 holds of 10 seconds']]],
 ['pushup','Archer push-up','From the wall to one-sided push-ups','green',[['wall-push-up','3 sets of 15'],['knee-push-up','3 sets of 12'],['push-up','3 sets of 12'],['diamond-push-up','3 sets of 10'],['decline-push-up','3 sets of 10'],['archer-push-up','3 sets of 6 each side']]],
 ['pullup','Pull-up','Needs a pull-up bar','blue',[['dead-hang','3 holds of 30 seconds'],['scapular-pull-up','3 sets of 10'],['negative-pull-up','3 sets of 5 slow'],['chin-up','3 sets of 5'],['pull-up','3 sets of 5']],'bar']];
/* ---------- 30-day challenges: every 4th day is a rest day ---------- */
const CHAL=[['pushup','Push-up challenge','push','reps',[5,8,12],1.6],['squat','Squat challenge','squat','reps',[15,20,30],2.6],['plank','Plank challenge',null,'seconds',[15,25,40],3]];
const target=(c,lv,d)=>d%4===0?0:Math.round((c[4][(lv||1)-1]+(d-1)*c[5]*(.7+.3*(lv||1)))/(c[3]==='seconds'?5:1))*(c[3]==='seconds'?5:1);
/* ---------- badges ---------- */
const BADGE=[['first','First workout','Finish 1 workout','red'],['w10','10 workouts','Finish 10 workouts','blue'],['w25','25 workouts','Finish 25 workouts','yellow'],['w50','50 workouts','Finish 50 workouts','green'],['w100','100 workouts','Finish 100 workouts','red'],['s3','3 days in a row','Move 3 days in a row','green'],['s7','7 days in a row','Move 7 days in a row','blue'],['s30','30 days in a row','Move 30 days in a row','yellow'],['m150','150 minutes','Move 150 minutes in 7 days','blue'],['water7','Water week','Reach your water goal on 7 days','blue'],['kg50','50 kg club','Lift 50 kg in one exercise','red'],['up','Level up','Move up to a harder move','yellow'],['chal','Challenge done','Finish a 30-day challenge','green'],['yoga','Sun salute','Do Surya Namaskar on 5 days','yellow']];
W.HM={NEED,JUMP,PROPN,PROPS,FAM,famOf,level,pick,next,without,can,day,keyOn,mins,reps,QUICK,quick,SKILL,CHAL,target,BADGE,DAY,WEEK};
})();
