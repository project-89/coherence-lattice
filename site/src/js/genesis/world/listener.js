/*
 * The listener is an explicit addition to the open sheet. It uses the same
 * simultaneous circular equations and the same timestep as the water. Each
 * spoke has a single contact in the field. Only the live ring talks back.
 * Its witness receives the identical sequence of field samples, so the
 * counterfactual is conditional on that input history, not a second universe.
 */
import {at,DT,ETA,response,TAU,wrap} from './field.js';
import {localProof} from '../notation.js';
const N=32;
const vector=fn=>Float64Array.from({length:N},(_,i)=>fn(i));
const next=i=>(i+1)%N;
const previous=i=>(i+N-1)%N;
export const fraction=.17;
export function attach(s,p) {
  if(s.ear||s.level<3)return;
  const {f}=s;
  const ports=Array.from({length:N},(_,i)=>at(f,
    .5+fraction*Math.cos(TAU*i/N),.5+fraction*Math.sin(TAU*i/N)));
  const body={
    phase:vector(i=>wrap(f.phase[ports[i]])),
    edges:vector(()=>p.strength),
    joint:vector(()=>p.strength),
    speed:vector(i=>f.speed[ports[i]]),
    turns:vector(()=>0)
  };
  s.ear={ports,body,shadow:structuredClone(body),t:0,mark:0,pulses:0,trigger:-200,
    lift:vector(()=>0),measured:vector(()=>0),margin:vector(()=>0),
    feedback:0,readout:0,agree:0,segments:0};
  scan(s.ear,p);
}
export function touch(ear,index,angle) {
  if(!ear)return;
  ear.shadow=structuredClone(ear.body);
  ear.body.phase[index]=wrap(ear.body.phase[index]+angle);
  ear.mark=index;
  ear.trigger=ear.t;
  ear.pulses++;
}

function ringStep(f,ear,g,p,motor,weather) {
  const {phase,edges,joint,turns,speed}=g;
  const brake=DT*ETA;
  let square=0;
  for(let i=0;i<N;i++){
    const a=phase[i], diff=phase[next(i)]-a;
    turns[i]=edges[i]*Math.sin(diff);
    if(!p.fixed) edges[i]+=brake*(response(edges[i])*Math.cos(diff)-.25*edges[i]);
  }
  for(let i=0;i<N;i++){
    const site=ear.ports[i],x=f.x[site],y=f.y[site];
    const u=Math.cos(phase[i]),v=Math.sin(phase[i]);
    // x,y cache the pre-step tide. Reciprocal action is added after the
    // sheet's internal update, so the sampling order cannot bias the force.
    const input=p.listen?joint[i]*(u*y-v*x):0;
    if(p.listen&&!p.fixed)
      joint[i]+=brake*(response(joint[i])*(x*u+y*v)-.25*joint[i]);
    if(motor){
      ear.lift[i]=input;
      const reaction=p.reply?input:0;
      f.phase[site]-=DT*reaction;
      f.dx[site]-=reaction;
      square+=reaction*reaction;
    }
    const drive=weather?weather.gain*Math.sin(weather.angle-phase[i]):0;
    phase[i]=wrap(phase[i]+DT*(speed[i]+turns[i]-turns[previous(i)]+input+drive));
  }
  if(motor)ear.feedback=Math.sqrt(square/N);
}
export function listening(s,p,weather) {
  const ear=s.ear;
  if(!ear)return;
  ringStep(s.f,ear,ear.body,p,true,weather);
  ringStep(s.f,ear,ear.shadow,p,false,weather);
  ear.t++;
}

// A bank of isolated one-step tests, one per edge. All phases are reset to
// zero on the diagnostic copies except clock i, turned a quarter revolution.
// Its right neighbour hears exactly DT*K[i] in excess of its free advance.
export function scan(ear,p) {
  const {body,shadow,measured,margin}=ear;
  let total=0, matching=0, segments=0;
  for(let i=0;i<N;i++){
    measured[i]=p.equalize?0:DT*(body.edges[i]-shadow.edges[i]);
    total+=measured[i]**2;
    matching+=Math.cos(body.phase[i]-shadow.phase[i]);
  }
  ear.readout=Math.sqrt(total/N);
  ear.agree=matching/N;
  // Summarize direction only. Keep a block iff every member is safely
  // separated from a sign reversal. No coarsening of dynamical updates.
  for(let i=0;i<N;i+=4){
    let mean=0,worst=0;
    for(let j=i;j<i+4;j++)mean+=ear.lift[j]/4;
    for(let j=i;j<i+4;j++)worst=Math.max(worst,Math.abs(ear.lift[j]-mean));
    const surplus=Math.abs(mean)-worst;
    if(surplus>1e-12)segments++;
    for(let j=i;j<i+4;j++)margin[j]=surplus;
  }
  ear.segments=segments;
}

export function send(ear){
  let a=0,b=0;
  for(const x of ear.body.phase){a+=Math.cos(x);b+=Math.sin(x);}
  return {family:'garden',version:1,profile:Array.from(ear.body.phase,x=>wrap(x)/Math.PI),
    ring:Array.from(ear.body.edges),left:Array(N).fill(.8),right:Array(N).fill(.8),
    lessons:0,flow:0,order:Math.min(1,Math.hypot(a,b)/N)};
}

export const listenerProofs=[
  localProof('listen_identity','The change in a neighbouring hand after a quarter-turn test measures the link difference exactly in one real Euler step.'),
  localProof('safe_sector','When the sector mean clears the worst deviation, the sign of the mean gives the sign of every reading in the sector.')
];
export const listenLaw={
  tex:String.raw`[[gap|\delta\theta_{i+1}]]=[[h|h]]([[current|K_i]]-[[ref|\widetilde K_i]])`,
  terms:{
    gap:['Response difference','delta theta sub i plus one','One neighbour’s difference in motion on two reset copies of the ring.','state'],
    h:['Step','h','The same short interval for both copies.','param'],
    current:['Touched link','K sub i','Link from the clock we probe to its next neighbour on the ring.','struct'],
    ref:['Untouched link','K tilde sub i','The corresponding link on the twin that missed the last touch.','struct']
  },note:'Test each link separately on copies. Start with identical phases. Turn one clock by a quarter turn. Its neighbour feels the full pull. The common free rotation cancels when we subtract.'};
