/**
 * A supplied task on the continuing ocean. No labels enter the ring.
 *
 * A day lasts 120 ticks. The gate takes one snapshot at 48. Irrigation
 * follows the decision. Demand is released at 64. The next 20 intervals
 * adapt two banks of links against this one held observation. The rest
 * of the day is quiet. Phases and links evolve from where they were.
 */
import {DT,ETA,pulse,response,rnd,wrap} from './field.js';
import {interrupt} from './cone.js';
import {send} from './listener.js';

const N=32;
export const DAY=120, CHOOSE=48, REVEAL=64, REST=84, BAND=.01;
const bank=()=>new Float64Array(N).fill(.8);
const carrier=g=>wrap(g.age*DT*1.16);
const clamp=x=>Math.min(1,Math.max(0,x));

function weather(seed,day) {
  // Two of each order in four days. The same block for every matched cut.
  const block=Math.floor((day-1)/4),slot=(day-1)%4;
  const roll=rnd((seed^0xa71c39^Math.imul(block+1,0x9e3779b9))>>>0);
  const schedule=[1,-1,1,-1];
  for(let i=3;i;i--){
    const j=Math.floor(roll()*(i+1));
    [schedule[i],schedule[j]]=[schedule[j],schedule[i]];
  }
  return schedule[slot];
}

function morning(s) {
  const g=s.estuary;
  g.day++;
  g.first=weather(s.seed,g.day);
  g.cue=g.first;
  g.choice=g.revealed=g.sent=null;
  g.strength=g.radius=0;
  g.trace.fill(0);
}
export function plant(s) {
  if(!s.ear||s.estuary)return;
  s.estuary={
    age:0,day:0,dawn:0,water:[.55,.55],polarity:1,
    left:bank(),right:bank(),trace:new Float64Array(N),
    scores:[],correct:0,wrong:0,holds:0,reversals:0,delivered:0
  };
  morning(s);
}
export function operate(s,id){
  if(id==='plant')plant(s);
  const g=s.estuary;
  if(!g)return;
  if(id==='reverse'){g.polarity*=-1;g.reversals++;}
  if(id==='exchange')[g.left,g.right]=[g.right,g.left];
  if(id==='erasePorts'){g.right.fill(.8);g.left.fill(.8);}
}

export function weatherDrive(s,p){
  const g=s.estuary;
  if(!g||!g.cue||p.sense==='none'||(p.sense==='last'&&g.dawn<20))return null;
  return {angle:carrier(g)+g.cue*Math.PI/2,gain:5};
}

// Separated from the environment by construction. The gate can inspect
// only the present projections and the two banks carried into this day.
export function decide(x,left,right) {
  let sum=0,scale=0;
  for(let i=0;i<x.length;i++){
    const k=right[i]-left[i];
    sum+=x[i]*k;scale+=Math.abs(k);
  }
  const strength=sum/x.length;
  const choice=Math.abs(strength)>BAND?Math.sign(strength):0;
  // A strictly smaller componentwise error preserves the recorded decision
  // for these links. We display zero for holds, where no side was chosen.
  const radius=choice?(Math.abs(strength)-BAND)*x.length/scale:0;
  return {strength,choice,radius};
}
export function teach(x,left,right,demand) {
  for(let i=0;i<x.length;i++){
    const c=x[i]*demand;
    right[i]+=DT*ETA*(c*response(right[i])-.25*right[i]);
    left[i]+=DT*ETA*(-c*response(left[i])-.25*left[i]);
  }
}
function choose(s,p){
  const g=s.estuary,reference=carrier(g);
  g.trace.set(s.ear.body.phase.map(angle=>Math.sin(angle-reference)));
  Object.assign(g,decide(g.trace,g.left,g.right));
  g.sent=p.motor?g.choice:0;
  if(!g.sent)return;
  const f=s.f,k=s.ear.ports[g.sent===1?0:16];
  const radius=.04*f.w;
  pulse(f,(k%f.w+.5)/f.w,(Math.floor(k/f.w)+.5)/f.h,radius,g.sent*1.7);
  interrupt(s,k,radius);
}
function reveal(g){
  g.revealed=g.first*g.polarity;
  const i=g.revealed>0?1:0;
  g.water[i]=clamp(g.water[i]-.29);
  if(!g.choice)g.holds++;
  else if(g.choice===g.revealed)g.correct++;
  else g.wrong++;
  if(g.sent===g.revealed)g.delivered++;
  g.scores.push([g.day,g.first,g.strength,g.choice,g.sent,g.revealed,
    g.choice===g.revealed?1:0,g.sent===g.revealed?1:0,g.radius,...g.water,g.reversals]);
  if(g.scores.length>128)g.scores.shift();
}
export function tide(s,p){
  const g=s.estuary;
  if(!g)return;
  if(g.dawn>=CHOOSE&&g.dawn<REVEAL&&g.sent){
    const i=g.sent>0?1:0;
    g.water[i]=clamp(g.water[i]+.023);
  }
  if(g.dawn>=REVEAL&&g.dawn<REST&&!p.fixed&&!p.freezePorts)
    teach(g.trace,g.left,g.right,g.revealed);
  g.age++;
  g.dawn=g.age%DAY;
  if(!g.dawn)morning(s);
  if(g.dawn===20){
    g.common=p.morning==='common';
    g.cue=g.common?-1:-g.first;
  }
  if(g.dawn===26&&g.common)g.cue=0;
  if(g.dawn===40)g.cue=0;
  if(g.dawn===CHOOSE)choose(s,p);
  if(g.dawn===REVEAL)reveal(g);
}

// The destination measures a cosine in a body frame. This is one
// instantaneous projection, not a continuation of the environment.
export function handoff(ear,g){
  const contact=send(ear);
  if(!g)return contact;
  const reference=carrier(g);
  return {...contact,
    profile:Array.from(ear.body.phase,a=>wrap(a-reference-Math.PI/2)/Math.PI),
    left:Array.from(g.left),right:Array.from(g.right),
    lessons:g.correct+g.wrong+g.holds,
    flow:g.dawn>=CHOOSE&&g.dawn<REVEAL?g.sent:0};
}
export function frameRead(g,ear){
  if(!g)return {instant:null,pressure:null,converted:null};
  let total=0,sum=0;
  const phase=ear.body.phase,ref=carrier(g);
  for(let i=0;i<N;i++){
    total+=g.left[i]+g.right[i];
    sum+=(g.right[i]-g.left[i])*Math.sin(phase[i]-ref);
  }
  return {instant:sum/N,pressure:total>0?sum/total:0,converted:total>0?BAND*N/total:null};
}
export const gardenMeasures={
  days:['Days seen','',0,'Every revealed demand, including days when no valve opened.'],
  tended:['Right choices','',0,'Correct gate decisions before the demand was visible. A closed pipe can still make a correct decision.'],
  incorrect:['Wrong choices','',0,'The gate chose the other bank.'],
  held:['Holds','',0,'A preference within the dead band opens neither valve.'],
  watered:['Water delivered','days',0,'Days when the open pipe actually sent water to the side of demand.'],
  preference:['Gate preference','',5,'Signed score at decision time. Negative leans left, positive leans right.'],
  tolerance:['Safe change','',5,'If each projection at decision time changed by strictly less than this amount and links were unchanged, the same bank would win in exact arithmetic. Zero for holds.'],
  coral:['Left water','%',1,'Stored water in the coral bed.'],
  violet:['Right water','%',1,'Stored water in the violet bed.'],
  bankGap:['Link gap','',5,'Mean absolute difference between corresponding valve links.'],
  instant:['Current vote','',6,'What the gate would read from the current ring and valve links. The recorded vote used the snapshot at 48.'],
  pressure:['Garden pressure','',6,'This instant’s vote expressed in the receiving garden’s units, divided by total valve strength instead of clock count. Compare at arrival before the next step.'],
  converted:['Equivalent threshold','',6,'The estuary threshold expressed in the receiving units, when the strength sum is positive. The garden has its own threshold.']
};
export function gardenRead(g){
  if(!g)return blankGarden;
  return {days:g.correct+g.wrong+g.holds,tended:g.correct,incorrect:g.wrong,held:g.holds,
    watered:g.delivered,preference:g.choice===null?null:g.strength,
    tolerance:g.choice===null?null:g.radius,coral:g.water[0]*100,violet:g.water[1]*100,
    bankGap:g.left.reduce((v,l,i)=>v+Math.abs(l-g.right[i]),0)/N};
}
const blankGarden=Object.fromEntries(Object.keys(gardenMeasures).map(k=>[k,null]));
export function gardenRows(g) {
  return {columns:['day','first_sun_1_rain_neg1','preference','choice_left_neg1_right_1','flow','demand',
    'chosen_correctly','delivered_correctly','safe_error_exclusive','left_water','right_water','reversals'],
    rows:g?.scores.map(row=>[...row])??[]};
}

export const valveControls=[
  {id:'morning',label:'Estuary weather',value:'opposite',options:[['opposite','Two orders'],['common','Same ending']],
    help:'Two orders swaps sun and rain. Same ending gives both mornings the same last six ticks of rain. The next second cue uses this setting.'},
  {id:'sense',label:'Let the ring feel',value:'all',options:[['all','Both cues'],['last','Last cue only'],['none','No weather']],
    help:'Cut the weather drive for the first cue or the entire day. The ocean and teaching signal are still present.'},
  {id:'motor',label:'Open the pipes',value:true,help:'At decision time, let a choice add water and send a wave back through the ocean. Switch off to keep the decision alone.'},
  {id:'freezePorts',label:'Freeze valve links · control',value:false,help:'Interrupt teaching in the estuary while the rest of the world keeps learning.'}
];
export const valveActions=[
  {id:'plant',label:'Tend two flowers',help:'Give this ring two banks of links, two valves and a recurring task.',available:s=>!!s.ear&&!s.estuary},
  {id:'reverse',label:'Reverse seasons',help:'Exchange the needs of the two flowers at future reveals. Keep all learned links.',available:s=>!!s.estuary,advanced:true},
  {id:'exchange',label:'Swap valve links',help:'Exchange the two banks of links. A choice already made stands.',available:s=>!!s.estuary,advanced:true},
  {id:'erasePorts',label:'Erase valve learning',help:'Set both banks of valve links to 0.8. Leave ring, water, clock and any current observation intact.',available:s=>!!s.estuary,advanced:true}
];
export const valveLaw={
  tex:String.raw`[[vote|v]]=\frac{1}{[[count|N]]}[[sum|\sum_i]] [[trace|x_i]]\big([[R|R_i]]-[[L|L_i]]\big)`,
  terms:{
    vote:['Gate preference','v','A preference above 0.01 opens the right side, below minus 0.01 the left. Between them, including the boundary, the gate holds.','state'],
    count:['Number of clocks','N','There are 32 clocks on this ring. Dividing by their number gives an average.','param'],
    sum:['Pool the pulls','sum over i','Add the contributions of the individual ring clocks.','op'],
    trace:['Observation','x sub i','At tick 48 of the day, take the sine of clock i’s angle relative to the weather carrier. Hold this sample for later teaching.','state'],
    R:['Right bank','R sub i','Link from clock i to the violet valve.','struct'],
    L:['Left bank','L sub i','Link from clock i to the coral valve.','struct']
  },
  note:'Equal banks cancel. At the reveal, use the same link law with the held projection times the side of demand as alignment on the right. Use its negative on the left. Test a swap before a choice. Does the sign turn around?'
};
export const valveMethod='A task we attach to the ring, with externally supplied feedback. Each block of four days has two of each first cue, in seeded order. Sun and rain pull all ring hands towards phases a quarter turn ahead of and behind a carrier at 1.16 radians per model time. Gain is five. The first cue lasts 20 ticks. The second is either the opposite cue for 20 ticks, or the same six ticks of rain for both histories. In the first setting, the last cue by itself identifies the first one. Test that shortcut. At tick 48 the gate samples the actual ring. Opening a pipe rotates a local patch of the ocean by up to 1.7 radians and adds 0.023 water per tick for 16 ticks, capped at one. At tick 64, demand takes up to 0.29 from one bed. Sun first initially means right, rain first means left. Reverse seasons changes future demands. Full feedback teaches both banks for 20 steps even after a hold. The next day starts at tick 120. Water and all couplings persist. The beds record the consequence. They do not report future need. CSV in Estuary holds the last 128 revealed days, including holds. The trial tape preserves the entire experiment.';
export const valveProofs=[
  ['same_gate','What a gate can know','With a common start, identical inputs until the choice and the same deterministic update, later signals cannot change the vote. Test that the implementation respects that separation by reversing the season.'],
  ['neutral','Before the first lesson','Equal links on both sides give no preference for any ring.'],
  ['swap','Exchange the links','On the same observation the swapped banks give the opposite vote.'],
  ['signed_step','One step of teaching','The new vote on a held observation equals its faded old value plus a signed sum of squared projections, weighted by both link responses.'],
  ['signed_gain','How far does this guarantee go?','For nonnegative responses and learning step, teaching at least matches simple fading along the desired direction on that same observation. Tomorrow’s ring may be different.'],
  ['vote_error','Allow noisy observations','A bound on every projection error gives a bound on the total change in preference. Both banks must stay fixed.'],
  ['right_survives','Keep a decision','A strict margin above the dead band and the error allowance preserves a right choice. Swap the two sides for a left choice.'],
  ['handoff_frame','A change of coordinates','Turn a hand back by the weather angle and a quarter turn. Its old relative height is now its horizontal coordinate, even if you wrap it by whole turns.'],
  ['handoff_pressure','What crosses between bodies?','The garden divides by the total valve strength. Convert the signed vote by the ratio of clock count to total strength. This identity holds on arrival, before either body takes another step.'],
  ['handoff_margin','Carry the units too','When valve mass is positive, scaling the threshold with the vote preserves the right-side decision. A new threshold or a different probe can change the outcome.']
].map(([name,title,note])=>({decl:'Genesis.Valve.'+name,title,note,group:'Watering the estuary',repo:'genesis',file:'Valve.lean'}));
