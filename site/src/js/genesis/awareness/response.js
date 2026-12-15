import {N,garden,order,contact,evolve,wrap} from '../mind/garden.js';
import {twinTheorem} from '../notation.js';
import {filaments} from './filaments.js';

export const theorem=(name,note)=>({
  repo:'foundation',rev:'b107e4a45491b6edac783beb133bed789a19843d',
  file:'Foundation/Rung0_Substrate/GoCMeasurementInvarianceAndPoiseLaws.lean',
  decl:'Foundation.Rung0.GoCMeasurementInvarianceAndPoise.'+name,note
});

const dt=.06;
const time=108;
function measureGaps(s,p) {
  let peak=0, square=0,far=0,separate=0;
  const [a,b,c,d]=s.arms;
  for(let i=0;i<N;i++){
    const v=s.signal[i]=2*Math.sin(wrap(a.theta[i]-b.theta[i])*.5);
    const vcut=s.cut[i]=2*Math.sin(wrap(c.theta[i]-d.theta[i])*.5);
    const dist=Math.min((N+i-s.site)%N,(N+s.site-i)%N);
    square+=v*v;
    if(dist>p.radius) {far+=v*v;separate+=vcut*vcut;}
    peak=Math.max(peak,Math.abs(v));
  }
  const left=N-2*p.radius-1;
  s.data={reach:Math.sqrt(far/left),severed:Math.sqrt(separate/left),rms:Math.sqrt(square/N),
    peak,order:order(a),quiet:order(b),age:s.age};
  s.history.push({live:s.signal.slice(),cut:s.cut.slice()});
  if(s.history.length>time)s.history.shift();
}
function prepare(s,p,i) {
  const seed=s.arms[0];
  const [a,b,c,d]=s.arms=[seed,structuredClone(seed),structuredClone(seed),structuredClone(seed)];
  s.site=i;s.age=0;s.history=[];
  a.theta[i]=wrap(a.theta[i]+p.amplitude);
  c.theta[i]=a.theta[i];
  // Keep the severed links at zero. The garden has a small explicit
  // regrowth term, so the intervention must persist after every update.
  s.breaks=[(N+i-p.radius-1)%N,(i+p.radius)%N];
  for(const end of s.breaks)c.ring[end]=d.ring[end]=0;
  measureGaps(s,p);
}
function init(p,seed,carry) {
  const state={arms:[garden(seed,carry)],signal:new Float64Array(N),cut:new Float64Array(N)};
  if(!carry&&p.uniform)state.arms[0].theta.fill(0);
  prepare(state,p,p.site-1);
  return state;
}
function step(s,p) {
  s.arms.forEach((g,i)=>{
    evolve(g,p.fixed,null,0,dt);
    if(i>=2)for(const end of s.breaks)g.ring[end]=0;
  });
  s.age++;
  measureGaps(s,p);
}
function action(s,p,e) {
  if(e.id==='point'||e.id==='pulse') prepare(s,p,e.id==='point'?Math.min(31,Math.floor(e.x*N)):s.site);
}
export const response={
  id:'response',title:'The listening ring',question:'Where does a touch go?',
  lead:'Touch a light. Watch its neighbours answer, then compare the same touch with two links cut.',
  kind:'model',rate:24,accent:'#ddbefe',init,step,event:action,measure:s=>s.data,
  contact:s=>contact(s.arms[0]),accepts:['pulse','garden'],
  renderer:canvas=>filaments(canvas,false),
  controls:[
    {id:'amplitude',label:'Angle of touch',min:0,max:2.8,step:.05,value:1.9,unit:' rad',help:'Applied on the next touch. Set to zero for a sham intervention.'},
    {id:'radius',label:'Neighbours inside cut',min:0,max:8,step:1,value:1,restart:true,help:'Keep this many neighbours on each side of the touched site inside the isolated arc.'},
    {id:'site',label:'First light',min:1,max:32,step:1,value:1,restart:true,help:'Count clockwise from the top.'},
    {id:'fixed',label:'Freeze links · control',value:false,advanced:true,help:'Retain the sine interaction but hold all couplings fixed.'},
    {id:'uniform',label:'Start in unison',value:false,advanced:true,restart:true,help:'Use equal starting directions for a fresh ring. An incoming profile takes precedence.'}
  ],
  views:[['signal','Intact'],['cut','Severed'],['history','Time map']],
  actions:[{id:'pulse',label:'Touch again',help:'Use the present intact state as the common start of all four new copies.'}],
  point:'Choose a light to perturb the ring. Time map selects a site by column.',
  presets:[
    {title:'The sham',params:{amplitude:0},try:'Let all four copies run.',notice:'Both gaps stay at zero even though every ring moves.'},
    {title:'A longer journey',params:{radius:4},try:'Step through the first five ticks.',notice:'A nearest-neighbour effect cannot cross five links in four simultaneous updates.'},
    {title:'A bright coincidence',params:{uniform:true,radius:0},try:'Cut both bonds around the source.',notice:'The other lights can turn together without receiving any part of the touch.'}
  ],
  metrics:{
    reach:['Beyond the cut','',6,'Root mean square chord response outside the selected arc in the intact ring.'],
    severed:['When severed','',6,'Response in the same region with both boundary links cut.'],
    rms:['Overall response','',6,'Root mean square chord change relative to the untouched twin.'],
    peak:['Largest response','',6,'Maximum individual chord displacement from the untouched twin.'],
    order:['Global order','',3,'Length of the mean hand in the touched ring.'],
    quiet:['Twin order','',3,'Length of the mean hand in the untouched ring.'],
    age:['Since touch',' ticks',0,'A new touch restarts the paired comparison.']
  },
  probe:s=>`Light ${s.site+1} was turned ${s.age} ticks ago. The two marked seams define the region used for both readings.`,
  rows(s) {return {columns:['site','phase','quiet','cut','quiet_cut','response','cut_response'],rows:
    s.signal.map?Array.from(s.signal,(v,i)=>[i+1,...s.arms.map(g=>g.theta[i]),v,s.cut[i]]):[]};},
  steps:[
    {title:'Look at a difference',try:'Touch a light. The long threads trace the last few seconds of its neighbours’ response.',notice:'Each response subtracts a twin that started at the same instant without the touch.'},
    {title:'Make a cut',try:'Switch from Intact to Severed at the same tick.',notice:'The other side can still move. Compare what changed because you touched the source.'},
    {title:'Read a causal cone',try:'Open Time map. Increase the number of neighbours inside the cut.',notice:'A narrow tip broadens with time. A simultaneous step reads the old neighbours before writing the next angles.'}
  ],
  science:{
    principle:'Watching a beautiful rhythm is a poor way to find out which parts communicate. Give the system a small disturbance. Compare it to an untouched copy. Now remove the possible route and repeat.',
    equations:[{tex:String.raw`[[delta|d_i]]=2\left|\sin\left(\frac{[[a|\theta_i]]-[[b|\theta_i^0]]}{2}\right)\right|`,
      terms:{delta:['Response','d sub i','Straight-line distance between the tips of two unit hands.','state'],
        a:['Touched system','theta sub i','The current angle after the disturbance.','state'],
        b:['Matched twin','theta sub i zero','The angle at that same time in the untouched twin.','struct']},
      note:'A complete extra revolution has zero chord distance. The reading ranges from zero to two.'}],
    method:'The same 32 clocks, speeds and link update as the living garden, at 0.06 time units per tick. A touch copies the present intact ring four ways. One pair keeps all links and another has two persistently cut. Compare one disturbed and one untouched member within each pair. The motor trace decays equally. No teaching input is applied. Colour and height amplify small response differences.',
    limits:'A causal reach experiment on a mathematical ring. Many simple systems spread impulses. This is neither a clinical protocol nor evidence of a point of view.',
    challenge:'Set the angle to zero and repeat. Does the remote response vanish? Can order remain high while response across the cut is exactly zero?',
    proofs:[twinTheorem,theorem('lyapunov_antisymmetric_drift_unidentifiable_from_static_cov','A shared static covariance can conceal a difference in the generator. This is an independent algebraic obstruction.')],
    links:[{url:'/physics/intelligence/',label:'Signals and responses'},{url:'/curriculum/living-k/',label:'Living links'}]
  }
};
