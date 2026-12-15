import {garden,contact,evolve,lesson,observe,order,pressure,clamp,N,cueControl,
  angleControl,readerControl,marginControl,frozenControl,clrProof,
  coreProof,source,carryNote,signedTurn,nameOf,nameCue} from './garden.js';
import {layer,sun} from './ink.js';
import {plant,butterfly} from './bloom.js';

function intervene(s,p,e) {
  if(e.id==='param') {
    s.mode='ready';
    s.last=null;
    return;
  }
  if(e.id==='point' && e.view==='links') {
    s.selected=clamp(Math.floor((e.x-.074)*N/.852),0,N-1);
    return;
  }
  s.selected=-1;
  const action=e.id==='point' ? e.x<.25?'left':e.x>.75?'right':'probe' : e.id;
  if(action==='quiet') {
    s.mode='quiet';
    s.body.flow=0;
    s.last=null;
  } else if(action==='probe') {
    s.last=observe(s.body,p);
    s.mode='probe';
    s.body.flow=s.last.choice;
    s.tests++;
    if(!s.last.choice) s.holds++;
  } else if(action==='left' || action==='right') {
    s.mode='teach';
    s.side=action==='right'?1:-1;
    lesson(s.body,p,s.side);
    s.last=null;
  }
}

function report(s,p) {
  const g=s.body;
  if(s.selected>=0){
    const i=s.selected;
    return 'Site '+(i+1)+' · left '+g.left[i].toFixed(3)+' · right '+g.right[i].toFixed(3)+' · ring '+g.ring[i].toFixed(3);
  }
  if(s.mode==='quiet') return 'Quiet. The ring can turn without adding a lesson. Try a probe.';
  if(s.mode==='probe') {
    if(!g.lessons) return 'Hold. No outside lesson has reached this garden.';
    const decision=s.last.choice ? nameOf(s.last.choice)+' gate opened.' : 'Hold. The pull did not clear the margin.';
    return nameCue(s.last.cue)+' · '+decision+' The probe added no lesson.';
  }
  if(s.mode==='teach'){
    if(p.frozen) return 'Static baseline. The cue reached the ring while every link stayed fixed.';
    return nameCue(p.cue)+' reached the '+nameOf(s.side).toLowerCase()+' gate. Try the same cue without help.';
  }
  if(g.lessons) return 'The next probe reads '+nameCue(p.cue).toLowerCase()+'. Earlier links remain in place.';
  return g.origin==='pulse' ? 'Incoming phases set the starting ring. Both gates still need evidence.' :
    'Teach one gate, then probe the same weather.';
}

function beat(s,p) {
  if(s.mode==='teach')return {
    question:'What will survive silence?',label:'Silence',action:'quiet',
    lead:p.frozen?'The contacts stayed frozen through that lesson. Let the ring turn, then test the gate.':
      nameCue(p.cue)+' reached the '+nameOf(s.side).toLowerCase()+' gate. Let the ring turn without another lesson.'
  };
  if(s.mode==='quiet')return {
    question:'Can it choose without help?',label:'Probe',action:'probe',
    lead:'The ring can keep moving on its own. A probe gives it the weather again and withholds the outcome.'
  };
  if(s.mode==='probe'){
    if(!s.last.choice)return {question:'Why did both gates stay shut?',
      lead:!s.body.lessons?'A cold probe gives no lesson. Teach one gate, then repeat the probe.':
        'The pull stayed inside the margin. Inspect Links or give another lesson.'};
    return {question:'The '+nameOf(s.last.choice).toLowerCase()+' gate opened.',
      lead:'Reverse the weather and probe again. See whether the same final cue still releases water.'};
  }
  if(s.body.lessons)return {lead:'The earlier gate contacts are still here. Probe this weather or add another lesson.'};
  return {};
}

export const pullEquation = {
  tex:'[[pull|P]]=\\frac{\\sum_i ([[right|K_i^R]]-[[left|K_i^L]])\\cos [[angle|\\theta_i]]}{\\sum_i (K_i^R+K_i^L)}',
  terms:{
    pull:['Gate pull','P','The signed preference. Left is negative and right is positive. A zero denominator gives zero pull.','op'],
    right:['Right contact','K i right','The strength of the link from site i to the right gate.','state'],
    left:['Left contact','K i left','The strength of the link from site i to the left gate.','state'],
    angle:['Probe angle','theta i','The final phase of site i on a driven copy.','state']
  },
  note:'After at least one lesson, a probe opens a gate only when the magnitude of P exceeds the chosen margin.'
};

export default {
  id:'organism', title:'A living garden', question:'Which gate will open?',
  lead:'Teach the left gate a weather pattern, wait in silence, then probe it again.',
  kind:'model', accent:sun, rate:24, accepts:['pulse','garden'],
  controls:[cueControl,angleControl,{...readerControl,advanced:true},marginControl,frozenControl],
  actions:[
    {id:'left',label:'Teach left',help:'Supply the selected weather and an external left outcome.'},
    {id:'right',label:'Teach right',help:'Supply the selected weather and an external right outcome.'},
    {id:'probe',label:'Probe',help:'Measure a driven and an unforced copy. Release water only for a decisive pull.'},
    {id:'quiet',label:'Silence',help:'Stop water flow and let the ring move on its own.'}
  ],
  point:'Tap either outer gate to teach it or the middle to probe. Inspect individual bars in Links.',
  views:[['garden','Garden'],['links','Links']],
  presets:[
    {title:'First rain',params:{cue:'sr'},events:[{tick:3,id:'left'},{tick:31,id:'quiet'},{tick:68,id:'probe'}],
      try:'Watch the first lesson, pause and probe.',notice:'The unseen outcome is withheld on the second visit.'},
    {title:'Conflicting advice',params:{margin:.1},events:[{tick:2,id:'left'},{tick:26,id:'right'},{tick:50,id:'probe'}],
      try:'Give opposite lessons for the same weather.',notice:'Competing links can leave the gate shut. Teach one side again.'},
    {title:'Frozen control',params:{frozen:true},events:[{tick:2,id:'left'},{tick:34,id:'probe'}],
      try:'Teach the left gate from a fresh start.',notice:'At equal birth links the pull stays zero even with an outside lesson.'}
  ],
  steps:[
    {title:'Give the garden a reason',try:'Choose Sun then rain. Teach left and open Links.',notice:'Each bar belongs to one petal. Taller gold bars pull toward the left for a positive phase projection.'},
    {title:'Leave it alone',try:'Choose Silence, wait a few turns, then Probe.',notice:'The inner dots keep moving. Silence changes the ring while leaving the count of external lessons alone.'},
    {title:'Ask a different question',try:'Switch the weather to Rain then sun and probe again.',notice:'At 90° the new order usually gives a small pull. A hold still counts as a probe.'},
    {title:'Make two associations',try:'Teach right to that reversed order. Probe each order in turn.',notice:'Only the sequence changes. Set the signal angle to zero to take the distinction away.'}
  ],
  science:{
    principle:'Thirty-two phase oscillators share a ring. The sun and drop above it preview the two input directions. A lesson pairs them with a gate. Aligned links can grow while opposing links weaken. Petals curl with phase, extend with ring strength and take the color of their stronger gate. Water briefly pulls on the ring after a release.',
    equations:[
      {tex:'[[speed|\\dot\\theta_i]]=[[free|\\omega_i]]+0.34\\sum_{j\\sim i}[[link|K_{ij}]]\\sin(\\theta_j-\\theta_i)+[[input|D_i]]-0.6[[flow|F]]\\sin\\theta_i',
        terms:{
          speed:['Site speed','theta dot sub i','The instantaneous phase velocity of this site.','state'],
          free:['Free speed','omega i','A small variation around 0.36 radians per model unit.','param'],
          link:['Ring contact','K i j','A changing link to one of the two neighboring sites.','struct'],
          input:['Sensory pull','D i','Six times the sine of the difference between a target angle and the current phase. The drive vanishes in silence.','state'],
          flow:['Motor feedback','F','A release sends a signed pulse of size one, decaying at rate 0.85. Silence clears it immediately.','state']
        },note:'Each target is the site’s bearing on the ring plus an angle from the weather. The paired histories instrument explains the signed turn.'},
      {tex:'[[rate|\\dot K]]=1.4\\left([[match|c]]\\frac{[[bessel|I_1(K)]]}{I_0(K)}-\\frac{[[bond|K]]}{4}+0.16[[seed|(c-0.5)_+]]\\right)',
        terms:{
          rate:['Link change','K dot','Instantaneous change during contact, before numerical clipping.','op'],
          match:['Alignment','c','The cosine of the phase difference across this link.','state'],
          bessel:['Bessel response','I one of K','The ratio of modified Bessel functions I₁ and I₀ gives the scalar coherence response.','struct'],
          bond:['Coupling','K','The nonnegative strength of a contact, bounded here by four.','state'],
          seed:['Extra source','positive part','Only positive excess over one half contributes. This exploratory term lets a nearly absent link grow.','param']
        },note:'This teaching version of the coherence learning rule uses coordination eight. The adjacent ring links remain live during silence.'},
      pullEquation
    ],
    method:'PRELIMINARY / EXPLORATORY · A browser model of the Continuous Organism garden proposal. Each visit applies two six-step signals, then a common neutral cue with 22 steps of internal drive from their signed turn. A lesson adds 14 feedback steps. Euler steps last 0.06 model units. A probe evaluates independent driven and quiet copies and releases a decaying motor signal on the original ring. Optional sound maps current pull and water flow to left and right tones. '+carryNote,
    limits:'The weather transducer and release rule are supplied. The model has no language, independent judge or developmental benchmark. In Living Mind C1, intact recognition reached 26 of 32 queries and a matched static sensor also hit 26. That comparison leaves a specific advantage of live sensing open.',
    challenge:'Would these links guide an unfamiliar sequence better than a fixed rule? Compare both against a reader with the same evidence. Count wrong gates, holds and missed opportunities separately.',
    proofs:[signedTurn,clrProof,coreProof('self/Channels.lean','Coherence.SelfModel.no_self_evidence',
      'For the formal split history, equal external observations give the same external record even when private events differ.')],
    sources:[source],links:[{label:'Follow a signal through Living Mind',url:'/mind/sections/04-living-mind-arch.html'},
      {label:'How links change',url:'/curriculum/living-k/'}]
  },
  init(p,seed,carry){return {t:0,body:garden(seed,carry),mode:'ready',last:null,side:0,tests:0,holds:0,selected:-1};},
  step(s,p){evolve(s.body,p.frozen); s.t++;},
  event:intervene,
  measure(s) {
    return {pressure:pressure(s.body),lessons:s.body.lessons,pull:s.last?.score??null,holds:s.holds,
      flow:s.body.flow,probes:s.tests,quiet:s.last?.quiet??null,coherence:order(s.body)};
  },
  metrics:{
    pressure:['Garden pressure','',6,'Instantaneous pressure on the current body before a new probe. A transferred estuary ring uses a rotated frame to preserve this reading on arrival.'],
    lessons:['Lessons','',0,'All external lessons including those given to the frozen control.'],
    pull:['Gate pull','',3,'Last probe only. Negative favors left, positive favors right.'],
    holds:['Holds','',0,'Probes this session for which neither gate opened.'],
    flow:['Water flow','',3,'Current signed motor signal. Left is negative, right is positive.'],
    probes:['Probes','',0,'Every attempted release, including holds.'],
    quiet:['Quiet pull','',3,'Read the second copy after equally many steps with the weather drive off.'],
    coherence:['Phase order','',3,'Length of the mean unit phase on the actual ring.']
  },
  probe:report,beat,
  sound(s){
    const g=s.body, pull=pressure(g);
    return [-1,1].map(side=>({
      hz:side<0?196:294,pan:.78*side,
      level:clamp(.09+.44*Math.max(0,side*pull)+.64*Math.max(0,side*g.flow))
    }));
  },
  rows(s) {
    const g=s.body;
    return {columns:['Site','Phase (rad)','Ring link to next','Left link','Right link','Last probe (rad)'],
      rows:g.theta.map((a,i)=>[i+1,a,g.ring[i],g.left[i],g.right[i],s.last?.theta[i]??null])};
  },
  contact:s=>contact(s.body),
  renderer:canvas=>layer(canvas,(c,w,h,s,p,info)=>{
    if(info.view==='links') butterfly(c,w,h,s.body,s.selected);
    else plant(c,w,h,s,p,info);
  })
};
