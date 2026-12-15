import {garden,evolve,wrap,contact,N,TAU} from '../mind/garden.js';
import {theorem} from './response.js';
import {filaments} from './filaments.js';

const DT=.06;
const labels=['0','A0','B0','A1','B1','AB','BA'];
const fill=fn=>Float64Array.from({length:N},(_,i)=>fn(i));
const rms=x=>Math.sqrt(x.reduce((sum,a)=>sum+a*a,0)/x.length);

// All seven arms start at exactly the same point. The recorded observation
// is the unwrapped angular chart, so the linear comparator has a linear read.
function kick(g,where,amount) {
  g.theta[where]=wrap(g.theta[where]+amount);
  g.chart[where]+=amount;
}
function move(g,rule) {
  const old=g.theta.slice();
  if(rule==='linear') {
    const x=g.chart.slice();
    for(let i=0;i<N;i++){
      const j=(i+1)%N,k=(i+N-1)%N;
      const net=g.ring[i]*(x[j]-x[i])+g.ring[k]*(x[k]-x[i]);
      // Common drift is independent of the input. No motor nonlinearity
      // in this affine control. All links are fixed for this arm.
      g.chart[i]+=DT*(.36+.13*Math.sin(TAU*i*3/N)+.34*net);
      g.theta[i]=wrap(g.chart[i]);
    }
  }else{
    evolve(g,rule==='sine',null,0,DT);
    for(let i=0;i<N;i++)g.chart[i]+=wrap(g.theta[i]-old[i]);
  }
}

function score(s,p) {
  const [zero,a0,b0,a1,b1,ab,ba]=s.arms.map(x=>x.chart);
  const bare=fill(i=>ab[i]-ba[i]);
  const excess=fill(i=>ab[i]-a0[i]-b1[i]+zero[i]);
  const reverse=fill(i=>ba[i]-b0[i]-a1[i]+zero[i]);
  const contrast=fill(i=>excess[i]-reverse[i]);
  s.signal=contrast;
  s.cut=bare;
  s.history.push({live:contrast,cut:bare});
  s.aExcess=excess;s.bExcess=reverse;
  const energy=rms(contrast)**2;
  if(s.age>=p.lag+p.wait){s.lateSum+=energy;s.lateN++;}
  s.data={naive:rms(bare),contrast:rms(contrast),forward:rms(excess),back:rms(reverse),
    late:s.lateN?Math.sqrt(s.lateSum/s.lateN)/p.amplitude**2:null,count:s.lateN};
}
function trigger(s,p) {
  kick(s.arms[3],s.site,p.amplitude);
  kick(s.arms[4],s.other,p.amplitude);
  kick(s.arms[5],s.other,p.amplitude);
  kick(s.arms[6],s.site,p.amplitude);
}
function init(p,seed,carry) {
  const start=garden(seed,carry);
  start.chart=Float64Array.from(start.theta);
  const s={site:p.a-1,other:p.b-1,age:0,history:[],lateN:0,lateSum:0,
    arms:labels.map(()=>structuredClone(start))};
  kick(s.arms[1],s.site,p.amplitude);kick(s.arms[5],s.site,p.amplitude);
  kick(s.arms[2],s.other,p.amplitude);kick(s.arms[6],s.other,p.amplitude);
  if(!p.lag)trigger(s,p);
  score(s,p);
  return s;
}
function step(s,p){
  s.age++;
  for(const arm of s.arms)move(arm,p.rule);
  if(s.age===p.lag)trigger(s,p);
  score(s,p);
}

export const commutator={
  id:'sequence',title:'The order of two touches',question:'Does the order of a touch matter?',
  lead:'Swap the order of two pulses. Subtract what either pulse could have done alone.',
  kind:'model',end:132,rate:19,accent:'#e7c7fa',init,step,measure:s=>s.data,
  accepts:['pulse','garden'],contact:s=>contact(s.arms[5]),renderer:c=>filaments(c,true),
  views:[['signal','After subtraction'],['cut','Before subtraction'],['history','Time map']],
  controls:[
    {id:'rule',label:'Response',options:[['living','Adaptive sine'],['sine','Fixed sine · control'],['linear','Linear · control']],value:'living',restart:true,help:'A linear response may still depend on when a signal arrives. Subtract both single-pulse responses to test for interaction.'},
    {id:'lag',label:'Delay',value:6,min:0,max:32,step:1,unit:' ticks',restart:true,help:'Number of integrator steps between the two events.'},
    {id:'amplitude',label:'Angle per pulse',min:.05,max:2.4,step:.05,value:1.5,unit:' rad',restart:true,help:'Both sites receive exactly the same angle.'},
    {id:'a',label:'First site (A)',min:1,max:32,step:1,value:1,restart:true,advanced:true,help:'Index of the gold light.'},
    {id:'b',label:'Second site (B)',min:1,max:32,step:1,value:2,restart:true,advanced:true,help:'Index of the blue light. Set A and B equal for a control.'},
    {id:'wait',label:'Wait after pulse B or A',min:0,max:60,step:1,value:12,unit:' ticks',restart:true,advanced:true,help:'Start the late window this long after the second pulse.'}
  ],
  presets:[
    {title:'A deceptive difference',params:{rule:'linear'},view:'cut',try:'Play the linear control. Switch between Before and After subtraction.',notice:'The raw outputs differ because the first impulse has had longer to spread. The corrected contrast should vanish.'},
    {title:'Sine without adaptation',params:{rule:'sine'},try:'Try the same separation, freezing the links.',notice:'The response can still be nonlinear. A nonzero difference alone cannot identify a learning rule.'},
    {title:'Two pulses at once',params:{lag:0},try:'Remove the order by setting both pulse times equal.',notice:'Any meaningful order contrast should disappear.'}
  ],
  metrics:{
    contrast:['Corrected gap',' rad',7,'RMS difference of the two interaction residuals.'],
    naive:['Raw gap',' rad',7,'RMS difference of AB and BA before subtraction.'],
    forward:['A then B',' rad',7,'Magnitude of the interaction beyond the two single touches.'],
    back:['B then A',' rad',7,'Magnitude for the reverse ordering.'],
    late:['Late contrast','',7,'RMS of corrected differences across late samples divided by squared pulse amplitude.'],
    count:['Late samples','',0,'Included times so far.']
  },
  probe:(s,p)=>`A is clock ${s.site+1}, B is clock ${s.other+1}. ${s.age<p.lag?'Waiting for the second pulse.':s.lateN?'Accumulating the late contrast.':'The second pulse has arrived.'}`,
  rows(s){return {columns:['site',...labels,'dAB','dBA','contrast'],rows:Array.from(s.signal,(v,i)=>
    [i+1,...s.arms.map(x=>x.chart[i]),s.aExcess[i],s.bExcess[i],v])};},
  steps:[
    {title:'Watch the wrong comparison',try:'Run A deceptive difference.',notice:'A then B gives a different endpoint from B then A even for a linear system.'},
    {title:'Take away both single pulses',try:'Choose After subtraction.',notice:'All that remains is a difference in how the two pulses interact.'},
    {title:'Challenge the interpretation',try:'Run Sine without adaptation.',notice:'Order sensitivity can survive when the learning rule is off. Nonlinearity alone can account for it.'}
  ],
  science:{
    principle:'A difference between A then B and B then A could mean that one signal simply had longer to travel. Seven copies separate the effect of timing from the extra response when a second signal meets the first.',
    equations:[{tex:String.raw`[[extra|D_{AB}]]=[[together|X_{AB}]]-[[first|X_{A0}]]-[[second|X_{B1}]]+[[base|X_0]]`,
      terms:{extra:['Interaction','D sub A B','What neither isolated pulse explains.','state'],
        together:['Two touches','X sub A B','Response after A at the early time and B at the late time.','state'],
        first:['A alone','X sub A zero','Response to A at the early time with no B.','struct'],
        second:['B alone','X sub B one','Response to B alone at the late time.','struct'],
        base:['No touches','X zero','Shared drift was removed twice. Restore one copy.','struct']},
      note:'Repeat with A and B exchanged. The order contrast is the difference between the two interactions.'}],
    method:'Seven deterministic garden copies. Record unwrapped angles at all 32 sites. The baseline and each single input occur at the matching times. Use a root mean square across sites, then across late ticks. The linear control replaces sine by the difference on the unwrapped chart and removes motor feedback. The fixed sine control retains nonlinear interaction.',
    limits:'An interactive, noise-free illustration of the subtraction in the F test. The archived protocol instead uses independent noisy trials, split-half cross-fitting, a physical time grid and multiple sites. A nonzero residual in this illustration is no evidence for subjective experience.',
    challenge:'Under the linear control, is the raw difference predictive of a nonlinear effect? Set the lag to zero, move the sites apart and compare late windows.',
    proofs:[theorem('lti_superposition_perturbation_commutator_vanishes','The four-term interaction cancels for a linear observation of additive inputs. Here each entire time schedule is an input.')],
    links:[{url:'/curriculum/studio/oscillators/',label:'Understand the sine response'},{url:'/curriculum/gauge-holonomy/',label:'A different kind of order dependence'}]
  }
};
