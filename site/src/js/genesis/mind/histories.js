import {N,clamp,garden,contact,evolve,lesson,observe,cueControl,angleControl,
  marginControl,coreProof,signedTurn,source,carryNote,nameOf} from './garden.js';
import {pullEquation} from './organism.js';
import {layer,mint} from './ink.js';
import {twins,contrasts,probeMap} from './bloom.js';

// The two histories have equal exposure time and the same sequence of
// feedback. Only one thing changes in each twin control.
function prepare(s,p) {
  for(const [key,first] of [['a','sr'],['b',p.twin==='matched'?'sr':'rs']]) {
    const paired = s[key];
    const settings={...p, angle:90,frozen:paired.frozen,reader:paired.reader};
    lesson(paired.g,{...settings,cue:first},-1);
    lesson(paired.g,{...settings,cue:first==='sr'?'rs':'sr'},1);
  }
}

function reading(arm,p) {
  return observe(arm.g,{...p,frozen:arm.frozen,reader:arm.reader});
}

// A reduced, scalar version of hypothesis-directed sensing. Rank only
// the recorded contrasts. An old survey may be misleading after quiet.
export function bestProbe(bank,radius) {
  const margin=v=>Math.abs(v.a-v.b)-2*radius;
  return bank.reduce((a,b)=>margin(b)>margin(a)?b:a);
}

function survey(s,p) {
  s.bank=Array.from({length:13},(_,i)=>{
    const angle=(i-6)*15;
    const candidate={...p,cue:angle<0?'rs':'sr',angle:Math.abs(angle)};
    const response=arm=>{
      const r=reading(arm,candidate);
      return r.score-r.quiet;
    };
    return {angle,a:response(s.a),b:response(s.b)};
  });
  s.surveyTime=s.t;
  s.cost+=13*4*34;
}

function query(s,p,source='manual') {
  for (const arm of [s.a,s.b]) arm.read=reading(arm,p);
  s.angle=p.cue==='rs'?-p.angle:p.angle;
  s.selection=source;
  s.cost+=4*34;
  s.sample=s.t;
}

function separate(s,p) {
  const A=s.a.read,B=s.b.read;
  const base = Math.abs(A.quiet-B.quiet);
  const difference = Math.abs((A.score-A.quiet)-(B.score-B.quiet));
  return {base,difference,resolved:base<=2*p.radius && difference>2*p.radius};
}

function intervene(s,p,e) {
  if(e.id==='best'||(e.id==='point'&&e.view==='map')){
    const candidate=e.id==='best' ? bestProbe(s.bank,p.radius) :
      s.bank[clamp(Math.round(12*(e.x-.1)/.8),0,12)];
    query(s,{...p,cue:candidate.angle<0?'rs':'sr',angle:Math.abs(candidate.angle)},e.id);
    return;
  }
  if(e.id==='point') {
    s.take=e.x<.5?'a':'b';
    return;
  }
  if(e.id==='exchange'){
    for(const k of ['left','right','lessons']) [s.a.g[k],s.b.g[k]]=[s.b.g[k],s.a.g[k]];
  }
  if(e.id==='erase'){
    s.b.g.left.fill(.8);
    s.b.g.right.fill(.8);
    s.b.g.lessons=0;
  }
  if(e.id==='teach')prepare(s,p);
  if(e.id==='param' && e.key==='radius') return;
  if(['teach','exchange','erase'].includes(e.id))survey(s,p);
  query(s,p);
}

export default {
  id:'histories', title:'Two histories', question:'Can one cue split two lives?',
  lead:'Probe two gardens with identical weather after reversing the order of their lessons.',
  kind:'model', accent:mint, accepts:['pulse','garden'], rate:24,
  controls:[
    cueControl,
    {id:'twin',label:'Garden B',value:'reverse',restart:true,
      options:[['reverse','Reversed weather'],['matched','Identical twin'],['static','Frozen control'],['mean','Average control']],
      help:'Restart the comparison. The controls keep the reversed history except for the identical twin.'},
    {...angleControl,advanced:true,label:'Probe angle'},
    {id:'radius',label:'Reading error',min:0,max:.6,value:.12,step:.01,advanced:true,
      help:'Illustrative error radius around each quiet pull and each change in pull. No noise is added.'},
    marginControl
  ],
  actions:[
    {id:'probe',label:'Probe both',help:'Sample both current bodies and two unforced siblings without writing back.'},
    {id:'best',label:'Try best cue',help:'Choose the largest separation in the last survey. Test that cue on the two current bodies.'},
    {id:'exchange',label:'Swap gate links',help:'Trade left and right link arrays and their lesson counts between gardens. Keep the rotating rings.'},
    {id:'erase',label:'Clear B',help:'Restore equal gate links and zero outside lessons in B. Preserve all ring phases and ring links.'},
    {id:'teach',label:'Repeat lessons',help:'Deliver one left and one right lesson to both bodies again.'}
  ],
  point:'Tap a column in Probe map to test its cue. In other views tap a half to choose which garden to carry.',
  views:[['twins','Gardens'],['map','Probe map'],['pull','Site pulls']],
  presets:[
    {title:'Same past',params:{twin:'matched'},try:'Probe and swap gate links.',notice:'Two copies with matching histories give matching answers.'},
    {title:'A different past',params:{twin:'reverse'},events:[{tick:52,id:'exchange'}],
      try:'Watch which side favors left after the trade.',notice:'Each garden keeps its own phases. The learned links move.'},
    {title:'An average loses order',params:{twin:'mean'},try:'Switch the probe order.',notice:'B sees the same mean for both pairs. A retains the turn.'}
  ],
  steps:[
    {title:'Start together',try:'Try Identical twin and Probe both.',notice:'The two pulls should coincide. Each bar points toward the gate favored by the last probe.'},
    {title:'Keep rewards fixed',try:'Choose Reversed weather. Change the probe order.',notice:'Both gardens got left then right outcomes. Garden B saw the opposite weather for each.'},
    {title:'Locate the memory',try:'Swap gate links, then clear B.',notice:'The first intervention moves the contacts. The second removes the reason to release in B.'},
    {title:'Choose what to ask',try:'Open Probe map. Wait a few turns and select Try best cue.',notice:'The white ring marks the best earlier gap. The bright dots are new measurements. They can move off the earlier curves.'},
    {title:'Try to do without a probe',try:'Wait while the ring turns, then Probe both and inspect Quiet gap.',notice:'If quiet already separates the copies, an active pulse deserves no special credit.'}
  ],
  science:{
    principle:'Each garden starts from the same body. A encounters sun then rain with a left outcome and the reverse with a right outcome. B pairs the same outcomes with the opposite sequences. Both then receive one identical test. The site view plots each term of the pull numerator, teal for A and purple for B.',
    equations:[
      {tex:'[[area|A(x,y)q]]=(a-b)\\left(\\langle x,q\\rangle [[second|y]]-\\langle y,q\\rangle [[first|x]]\\right)',
        terms:{
          area:['Two arrivals','A of x and y applied to q','An antisymmetric lag operator from a pair of traces starting at rest.','op'],
          first:['First signal','x','First unit vector, sun or rain.','state'],
          second:['Second signal','y','Second unit vector. Swapping the pair changes the sign of the operator.','state']
        },note:'Fast and slow fractions are 0.75 and 0.25. Apply the operator to the sun axis. Multiply the second component by π/2 to set the internal drive angle.'},
      pullEquation,
      {tex:'[[choice|q^*]]=\\arg\\max_q\\left(\\left|[[a|C_A(q)]]-[[b|C_B(q)]]\\right|-2\\epsilon\\right)',
        terms:{
          choice:['Directed probe','q star','The cue with the largest cached contrast gap after allowing for two error radii. Ties go to the first cue on the map.','op'],
          a:['Cached response A','C A of q','The driven pull in A minus its unforced sibling, saved at survey time.','state'],
          b:['Cached response B','C B of q','The corresponding saved change in pull for B.','state']
        },note:'This small scalar version of ZeroNN directed sensing ranks only earlier readings. Each fresh sample still pays for both quiet copies.'},
      {tex:'[[rest|d_0]]\\leq 2[[radius|\\epsilon]] \\quad\\land\\quad [[contrast|d_q]]>2\\epsilon',
        terms:{
          rest:['Quiet gap','d zero','Absolute difference between the two pulls with the weather drive off.','state'],
          radius:['Error radius','epsilon','Assumed bound for each scalar quiet or contrast reading. This is an adjustable assumption.','param'],
          contrast:['Contrast gap','d q','Subtract each quiet result from its own driven pull, then take the absolute difference between gardens.','state']
        },note:'The active reading is uniquely helpful in this bounded-error test only if the quiet intervals touch or overlap while the contrasts separate.'}
    ],
    method:'PRELIMINARY / EXPLORATORY · Lessons use 90° signals. Each change to gate history triggers a 13-cue survey. Each cue costs 34 steps on four independent copies, including the two quiet siblings. The map shows cached contrasts with assumed error bands. Negative angles put rain first. Try best cue uses the survey. Probe both returns to the weather controls. Optional stereo pitch follows the last two pulls. Equal pulls sound in unison. '+carryNote,
    limits:'Separating orders can be easier than predicting the next action. In DO-17 the held test and original rule tied on joint pairs in both blocks. The ZeroNN v17 directed sensor passed five of six tests, missing its localized advantage over matched quiet and uniform checks. They used different tasks and distinct readers.',
    challenge:'Can the pulse rescue an ambiguous quiet reading and beat a uniform measurement of equal cost? Repeat with a frozen sibling and track wrong actions and refusals too.',
    proofs:[signedTurn,coreProof('lean/ProbeSeparation.lean','Coherence.Visit.probe_resolution_iff',
      'For the stated real inner product model and nonnegative error radii, resolution requires quiet overlap and strict separation of the contrasts.')],
    sources:[source],links:[{label:'Living manifold dynamics',url:'/papers/living-platonic-dynamics/'}]
  },
  init(p,seed,carry) {
    const g=garden(seed,carry);
    const s={t:0,take:'a',sample:0,cost:0,a:{g,frozen:false,reader:'turn'},
      b:{g:structuredClone(g),frozen:p.twin==='static',reader:p.twin==='mean'?'mean':'turn'}};
    prepare(s,p); survey(s,p); query(s,p); return s;
  },
  step(s){evolve(s.a.g); evolve(s.b.g,s.b.frozen); s.t++;},
  event:intervene,
  measure(s,p) {
    const {base,difference,resolved}=separate(s,p);
    return {first:s.a.read.score,second:s.b.read.score,contrast:difference,quiet:base,rescue:+resolved,
      angle:s.angle,best:bestProbe(s.bank,p.radius).angle,sample:s.sample,cost:s.cost};
  },
  metrics:{
    first:['Pull A','',3,'Last pull in A. Negative favors left, positive favors right.'],
    second:['Pull B','',3,'Last pull in B under the same probe.'],
    contrast:['Contrast gap','',3,'Difference between changes from the matched quiet copies.'],
    quiet:['Quiet gap','',3,'Absolute difference of the two quiet pulls.'],
    rescue:['Probe needed','',0,'One when quiet intervals overlap and active contrasts separate at the assumed radius.'],
    angle:['Tested angle','°',0,'Negative angles put rain first. Positive angles put sun first. Zero makes the signals identical.'],
    best:['Best cached angle','°',0,'Largest contrast gap in the stored survey.'],
    sample:['Last sample',' ticks',0,'Tick of the last paired readout.'],
    cost:['Fork steps','',0,'Cumulative cost of surveys and tests in single-body simulation steps. Lessons and time alone are separate.']
  },
  probe(s,p) {
    const {base,resolved}=separate(s,p);
    const result=resolved?'Probe separates the pair.':base>2*p.radius?'Quiet already separates them.':'Intervals overlap.';
    const cue=s.angle===0?'Same signals':(s.angle<0?'Rain':'Sun')+' first '+Math.abs(s.angle)+'°';
    return (s.selection==='best'?'Cached pick · ':'')+cue+' · A '+nameOf(s.a.read.choice)+' · B '+nameOf(s.b.read.choice)+' · '+result+' Carry '+s.take.toUpperCase()+'.';
  },
  sound(s){
    return [s.a,s.b].map((arm,i)=>({hz:247*2**(.8*arm.read.score),level:.35,pan:i?.8:-.8}));
  },
  rows(s) {
    return {columns:['Site','A left','A right','A phase at probe','B left','B right','B phase at probe'],
      rows:Array.from({length:N},(_,i)=>[i+1,...[s.a,s.b].flatMap(arm=>[arm.g.left[i],arm.g.right[i],arm.read.theta[i]])])};
  },
  contact:s=>contact(s[s.take].g),
  renderer:canvas=>layer(canvas,(c,w,h,s,p,info)=>{
    if(info.view==='pull')contrasts(c,w,h,s);
    else if(info.view==='map')probeMap(c,w,h,s,p,bestProbe(s.bank,p.radius));
    else twins(c,w,h,s,info);
  })
};
