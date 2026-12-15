import {clockLaw,linkLaw,linkTheorem,twinTheorem} from '../notation.js';
import {wakeProofs,wakeEquations} from './wake-guide.js';
import {waveContact} from '../world/field.js';
import {makePool,stepPool,poolEvent,readPool,poolRows,short,W,H} from './pool.js';
import {afterStarts,afterReport,afterBeat,afterMetrics} from './after.js';
import {poolRenderer} from './current.js';

const names={quiet:'No wakes',others:'No neighbour wakes',fixed:'Fixed body links',blind:'No sensing',same:'Identical'};
const captions={
  quiet:'The twin swimmers leave no wakes. Look in Split paths to see which pairs stay together.',
  others:'Only one swimmer can leave wakes in the twin pool. Watch its Focus gap in Measure.',
  fixed:'The twin keeps each body link at its strength when the copies split. Its water still changes.',
  blind:'The twin swimmers still beat and leave wakes. Their feelers have no influence.',
  same:'The two copies have identical rules. Any distance between paired tracks signals a problem.'
};

const occupied=s=>s.live.bodies.length>0;
const empty=s=>!occupied(s);
const original=s=>s.removed===null;

function report(s,p){
  if(s.removed!==null)return afterReport(s);
  const a=s.live.bodies[s.selected],b=s.twin.bodies[s.selected];
  const gap=Math.hypot(short(a.x-b.x,W),short(a.y-b.y,H));
  return 'Swimmer '+(s.selected+1)+' · left link '+a.kl.toFixed(2)+' · right link '+a.kr.toFixed(2)+
    ' · '+gap.toFixed(2)+' sites from its twin. '+captions[p.control]+
    (p.control==='others'?' The focus is swimmer '+(s.focus+1)+'.':'');
}

export default {
  id:'tidepool',title:'A restless tide pool',kind:'model',accent:'#8af2d4',rate:30,
  question:'Can a swimmer feel its own wake?',
  lead:'Stir the water near the gold swimmer and compare its path with a twin that leaves no wake.',
  accepts:['pulse'],
  controls:[
    {id:'control',available:original,label:'Twin experiment',value:'quiet',options:Object.entries(names),
      help:'Changing this copies the current pool into a fresh twin. The original keeps running.'},
    {id:'sense',available:occupied,label:'Sensing',min:0,max:3,step:.1,value:1.2,
      help:'How strongly a passing wave tugs on the two side clocks. Zero cuts this route.'},
    {id:'wake',available:original,label:'Wake strength',min:0,max:3,step:.1,value:2.4,unit:' rad',
      help:'Once per central beat, turn nearby water clocks behind each swimmer.'},
    {id:'start',label:'Starting pool',value:'swim',restart:true,
      options:[['swim','Waves and swimmers'],['noise','Random hands only'],['flat','Uniform hands only']],
      help:'The last two starts give every clock the same pace and every link the same strength. No swimmer is created.'},
    {id:'inspect',available:original,label:'Tap to follow',value:false,advanced:true,
      help:'Choose the nearest swimmer for the gold highlight, readings and sound. No water is disturbed.'},
    {id:'alone',available:(_,p)=>p.start==='swim',label:'One swimmer',value:false,advanced:true,restart:true,
      help:'Keep the same water and the original gold swimmer. Exclude all neighbours and their wakes.'},
    {id:'steer',available:occupied,label:'Turning gain',min:0,max:3,step:.1,value:1.6,advanced:true,
      help:'Turn faster when the two sides disagree. At zero a swimmer keeps its heading.'},
    {id:'propel',label:'Forward motion',available:occupied,value:true,advanced:true,
      help:'Switch off propulsion without stopping the three clocks or their ability to turn.'},
    {id:'spread',available:(s,p)=>p.start==='swim'&&!s.flat,label:'Water speed spread',min:0,max:1,step:.05,value:.65,advanced:true,
      help:'Scale the seeded variation in free clock speed. Zero leaves an equal pace at every site.'}
  ],
  actions:[
    {id:'stir',label:'Stir both pools',available:s=>occupied(s)||(!s.flat&&!s.removed),
      help:'Turn the water under the left feeler at the same point in both pools. Without swimmers, stir the centre.'},
    {id:'lift',label:'Lift swimmers',available:occupied,
      help:'Remove every body from both pools. Keep all the clocks and links in the water moving.'},
    {id:'align',label:'Level clocks',available:s=>empty(s)&&(!s.flat||s.test?.peak!=null),
      help:'Give every water clock the same angle and free rate. Keep all the links, including their differences.'},
    {id:'probe',label:'Test one clock',available:s=>empty(s)&&s.flat&&!s.test,
      help:'Turn only the centre clock a quarter turn in each pool. Check the four next responses against the old link strengths.'},
    {id:'listen',label:'Send two readers',available:s=>empty(s)&&(!s.flat||s.test?.peak!=null),
      help:'Give each pool an identical new swimmer. Both can sense and turn. Neither leaves a wake.'},
    {id:'match',label:'Match twins',available:s=>s.test?.peak!==null,help:'Copy the entire live pool into its twin. During a level wait this erases the link difference too.'}
  ],
  views:[['water','Tide pool'],['close','At the feelers'],['tracks','Split paths'],['twin','Twin pool'],['mesh','Local links'],
    ['echo','Wake in the links'],['probe','Four neighbours'],['vortices','Phase windings']],
  point:'Tap to stir both pools, or use Tap to follow to select a swimmer. After Level clocks, tap any site to test its four links. Level again for another test.',
  steps:[
    {title:'Watch one beat',try:'Find the swimmer with two gold arcs. Stir both pools.',
      notice:'Blue ridges follow the phase of the water clocks. The two bright tips sample them. A shrinking mint ring marks a kick behind a swimmer.'},
    {title:'Ride with the swimmer',try:'Choose At the feelers. Tap the left dial.',
      notice:'The blue hand shows the water. The gold hand shows the side clock. The swimmer faces up in this view. Other bodies are hidden, but their wakes still reach it.'},
    {title:'Follow two versions',try:'Choose Split paths. Match twins and wait for a few beats.',
      notice:'Mint arrows trace the live paths. Gold rings and dashed tracks trace the twin. Pink water marks phase differences. Crossing an edge brings a swimmer back on the other side.'},
    {title:'Whose wake was it?',try:'Try Alone with its wake, then A neighbour passes.',
      notice:'The first experiment isolates a swimmer’s own signal. The second lets that swimmer emit in both pools and changes what the others can send.'},
    {title:'Break the loop',try:'With No wakes selected, turn Sensing down to zero and Match twins again.',
      notice:'The water can still differ. A swimmer that cannot sense the water should trace exactly the same path as its twin.'},
    {title:'Test the changing links',try:'Restore Sensing to 1.2. Choose Fixed body links and open Local links.',
      notice:'Line thickness shows the coupling. A difference in paths tells you the update mattered. It gives neither path a score.'},
    {title:'Take the swimmers out',try:'Lift swimmers. In Wake in the links, look for threads that still glow. Then choose Level clocks.',
      notice:'Each light compares a bond in the live pool with the same bond in the twin. Try Tide pool. All the water clocks are now in step.'},
    {title:'Ask the water',try:'Tap a thread or choose Test one clock. Advance once. Try Send two readers.',
      notice:'Each tip in Four neighbours reads one old link. Repeat with Match twins just after levelling to erase that difference. A reading is local to its four edges.'},
    {title:'Start without a swimmer',try:'Choose Nothing but clocks. Watch Phase windings, then try A perfectly quiet pool.',
      notice:'A winding counts a turn of phase around four clocks. Random angles already contain many. The question is which survive.'}
  ],
  presets:[
    {title:'A fork in the wake',params:{control:'quiet'},view:'tracks',events:[{tick:32,id:'stir'}],
      try:'Follow the marked pair from the same start.',notice:'The dotted line joins matching swimmers across the shortest wrap.'},
    {title:'Alone with its wake',params:{alone:true,control:'quiet'},view:'tracks',
      try:'Keep a single swimmer and watch the first pulse.',notice:'Only its own wake can distinguish the two pools. Any subsequent path gap must pass through its feelers.'},
    {title:'Two feelers',params:{alone:true},events:[{tick:22,id:'stir'}],view:'close',
      try:'Compare the two dials when the water changes under the left tip.',
      notice:'Blue shows the water at this instant. The two gold clocks steer the swimmer on the next step. Find the exact pulls in Measure.'},
    {title:'A neighbour passes',params:{control:'others'},view:'tracks',
      try:'Keep the gold swimmer’s own pulse in both pools. Silence every other wake in the twin.',
      notice:'Read Focus gap. Its paths can separate only if the neighbours’ pulses reach it through the water.'},
    {title:'Different water, same paths',params:{control:'quiet',sense:0},view:'tracks',
      try:'Cut all sensing before the first beat.',notice:'The mint arrows stay inside the gold rings even as the water changes colour.'},
    {title:'Fixed body links · control',params:{control:'fixed'},view:'mesh',
      try:'Keep the water adaptive in both pools. Freeze only the twin’s body links.',notice:'Compare paths after several turns. Open Measure to read both separation and link strength.'},
    {title:'When sensing grows strong',params:{control:'fixed',sense:2.8},view:'mesh',
      try:'Watch Body links in Measure. Repeat with Sensing at 0.8 from the start.',
      notice:'Compare at tick 600. A strong outside pull can weaken the agreement between a side clock and the centre. Check Water links separately.'},
    {title:'Exact twin check',params:{control:'same'},view:'tracks',events:[{tick:12,id:'stir'}],
      try:'Give both copies the same rules and the same disturbance.',notice:'Both gaps must stay zero for every seed.'},
    ...afterStarts
  ],
  science:{
    principle:'Each swimmer has three clocks. Two sample a wave. A difference between their angles turns the body. The middle clock sets its speed and sends a pulse back into the water once a turn. A dozen swimmers share this water. Try the solitary one to isolate its own wake.',
    equations:[
      {...clockLaw,note:'A 64 × 40 field with four neighbours per site. Opposite edges meet. Free speed is 1.23 plus a seeded variation. A tap adds a local turn.'},
      linkLaw,
      {tex:'[[side|\\dot\\theta_L]]=[[beat|\\omega_b]]+[[body|0.2 K_L]]\\sin([[centre|\\theta_C]]-\\theta_L)+[[gain|g]] [[signal|S_L]]',
        terms:{
          side:['Left clock','theta dot L','How quickly the left clock turns. The right side uses the same rule.','state'],
          beat:['Body tempo','omega b','A shared free speed between 1.94 and 2.38 radians per model unit, sampled once per swimmer.','param'],
          body:['Internal pull','point two K L','The changing link from the left clock to the centre, scaled by one fifth.','struct'],
          centre:['Centre clock','theta C','The centre feels the opposite of both internal pulls. It has no feeler of its own.','state'],
          gain:['Sensing','g','At zero the water has no influence on a side clock.','param'],
          signal:['Local signal','S L','Bilinear average of the sine of water angle minus left angle at the feeler. Opposing inputs can cancel.','op']
        },note:'Both internal links obey the same changing link rule as the water. Only the fixed body control holds them still.'},
      {tex:'[[yaw|\\dot\\psi]]=[[turn|a]]\\sin([[diff|\\theta_R-\\theta_L]]),\\quad [[speed|v]]=[[drive|u]](3.5+0.95\\cos[[beat|\\theta_C]])',
        terms:{
          yaw:['Turning rate','psi dot','Signed change in heading. Positive curves toward the right feeler.','state'],
          turn:['Turning gain','a','Sets the strongest possible turn in radians per model unit.','param'],
          diff:['Side difference','theta R minus theta L','One side can lead the other, bending the path.','op'],
          speed:['Forward speed','v','Distance moved per model unit, measured in site spacings.','state'],
          drive:['Forward motion','u','One when propulsion is on. At zero the body can still turn in place.','param'],
          beat:['Central phase','theta C','Forward speed oscillates once per cycle of this hand.','state']
        },note:'These motion rules are supplied. The centre also kicks the water on crossing half a turn, just behind the new body position.'},
      {tex:'[[kick|\\Delta\\phi]]=[[gain|A]] \\big(1-([[dist|d]]/[[radius|r]])^2\\big)_+^2',
        terms:{
          kick:['Water kick','delta phi','The angle added at this site. The positive part discards negative values before squaring.','state'],
          gain:['Wake strength','A','The central turn in radians. A manual stir uses 2.7.','param'],
          dist:['Distance','d','Shortest distance to the kick centre across the wrapping map.','op'],
          radius:['Radius','r','A wake reaches 3.8 site spacings. A manual stir reaches four.','struct']
        },note:'Water and bodies read the same old time slice. All wakes land on the next slice, so a swimmer cannot read a pulse before it arrives.'},
      ...wakeEquations
    ],
    method:'PRELIMINARY / EXPLORATORY · Euler steps of 0.04. The seed sets smooth wave patterns, varied clock speeds, body sizes and starting poses. Feelers sit 1.65 body radii forward and 1.52 to either side. The wake lands 1.15 radii behind. Each arm starts with an independent copy. Match twins copies positions, phases, links and trails again. The twin then uses the chosen control. Blue light follows the sine of phase. Fin shapes illustrate side phases. The rectangular map stretches to fit and rotates on tall screens. Sound follows the highlighted swimmer’s three phases. Without a body, the two centre clocks sound in opposite ears. An incoming pulse sets the middle row. On leaving, only 32 sampled phases and overall order travel on. Lift swimmers removes the bodies and leaves both complete water fields running. Level clocks sets every phase and speed offset to zero. At the next test the old east and south bonds predict a single update. The software uses linear interpolation in a Bessel response table. Check the numerical residual separately from the real-arithmetic proof. Fresh readers have identical clocks, pose, links and speed. They never emit.',
    sections:[
      ['Reading the colours','Wake in the links compares live minus twin strength. Mint means positive and gold means negative. Brightness follows the square root of the absolute gap and saturates at 0.3. The small strokes are the live hands. In Phase windings, walk clockwise around a square. Mint marks one positive turn and gold one negative turn.'],
      ['Reading a tiny difference','Four neighbours shows a quarter turn relative to the common hand. A hollow ring predicts a first reply. A filled dot measures it. Each signed scale shares the largest absolute magnitude. Values are in milliradians, a thousandth of a radian. Split paths keeps real positions. After a test, the pink background shows absolute phase gaps on a logarithmic scale from zero to one milliradian. Its graph shows the most recent 156 paired positions.']
    ],
    limits:'The bodies, sensing geometry, propulsion and pulse rule are supplied. Swimmers can overlap. No wakes removes all emissions. Only the solitary trial isolates a self-generated signal. No neighbour wakes keeps the swimmer selected at the last match as the only emitter in the twin. A path difference alone cannot establish benefit, self-recognition, biological life or intelligence. Water here is a periodic sheet of coupled clocks. There is no mass flow, fluid solver or mechanism for a body to form. The theorem concerns the ideal water rule. It cannot guarantee a visible wake, a measurable signal at every site or a change of path.',
    challenge:'Can swimmers diverge solely because the water changes? Start No wakes with Sensing at zero. If any paired positions separate under identical manual stirs, the claimed isolation of sensing has failed. After levelling, try Match twins. The quarter turn should now give zero contrast everywhere.',
    proofs:[linkTheorem,twinTheorem,...wakeProofs],
    sources:[{label:'Inspect the swimmer and water rules',url:'/js/genesis/life/pool.js'},
      {label:'Inspect the quarter turn and winding count',url:'/js/genesis/life/wake.js'}],
    links:[{label:'Take the field trip · After the swimmers',url:'/genesis/?path=wake'},
      {label:'Start with one oscillator',url:'/curriculum/studio/oscillators/'},
      {label:'What a changing link can store',url:'/curriculum/living-k/'}]
  },
  init:makePool,step:stepPool,event:poolEvent,measure:readPool,
  metrics:{
    distance:['Path gap',' sites',7,'Mean current distance between paired swimmers across the shortest wrap. Zero means all positions coincide.'],
    field:['Water gap',' rad',9,'Root mean square of the shortest angle differences across all matching water sites.'],
    focusGap:['Focus gap',' sites',3,'Separation of the pair selected at the last match. No neighbour wakes preserves only this swimmer’s emission in the twin pool.'],
    total:['Wakes','',0,'All pulses sent by the live swimmers since the start. Manual stirs are excluded.'],
    turn:['Gold turn',' rad/u',3,'The highlighted live swimmer’s signed turn rate. Positive bends right.'],
    pace:['Gold speed',' sites/u',2,'The highlighted live swimmer’s current forward speed per model time unit.'],
    left:['Left pull',' rad/u',3,'Instantaneous water torque on the highlighted swimmer’s left clock, including Sensing.'],
    right:['Right pull',' rad/u',3,'Instantaneous water torque on the highlighted swimmer’s right clock, including Sensing.'],
    bodyLinks:['Body links','',3,'Mean of all internal link strengths in the live pool.'],
    links:['Water links','',3,'Mean strength across all water links in the live pool.'],
    elapsed:['Since match',' ticks',0,'Number of steps since the latest exact copy.'],
    ...afterMetrics
  },
  metricOrder:{
    echo:['linkGap','flatGap','links','field','bodies'],probe:['peak','residual','outside','linkGap','field'],
    vortices:['positive','negative','ambiguous','links'],tracks:['distance','field','linkGap','bodies']
  },
  equationFocus:{echo:5,probe:6,vortices:7},
  interventionView(s,e){
    if(e.id==='lift')return 'echo';
    if(e.id==='align')return 'water';
    if(e.id==='listen')return 'tracks';
    if(e.id==='match'&&s.flat)return 'echo';
    if(e.id==='param'&&e.key==='start')return e.value==='noise'?'vortices':'water';
    if((e.id==='point'||e.id==='probe')&&s.test?.at===s.t)return 'probe';
  },
  probe:report,
  beat(s,p,view) {
    if(s.removed!==null)return afterBeat(s,p,view);
    if(!p.propel)return {question:'What moves when the body stops?',lead:'The three clocks still beat. Watch the wake travel without the swimmer. Lift the swimmers to leave only the water.'};
    if(p.control!=='quiet'||p.sense===0||p.wake===0||s.drop||s.split){
      const lead=p.control!=='quiet'?captions[p.control]:p.sense===0?
        'Match twins. With sensing off, even different water should leave the two paths together.':
        p.wake===0?'Match twins. Neither pool now receives a wake. The two histories should agree.':captions.quiet;
      return {question:'Where do the paths part?',lead};
    }
    if(p.alone)return {lead:'Leave a single swimmer in each pool. Its own pulse is the only difference between these two worlds.'};
    if(s.carried)return {lead:'Your earlier pulse seeds the middle row of water clocks. Follow the gold swimmer across it.'};
    return {};
  },
  sound(s) {
    const b=s.live.bodies[s.selected];
    if(!b)return [s.live,s.twin].map(({f},i)=>({
      hz:294,level:.08+.26*(1+Math.cos(f.phase[(W*H+W)/2])),pan:i?1:-1
    }));
    return [b.left,b.heart,b.right].map((phase,i)=>({
      hz:[196,294,392][i],level:.09+.55*(.5+.5*Math.cos(phase)),pan:(i-1)*.73
    }));
  },
  rows:poolRows,contact:s=>waveContact(s.live.f),renderer:poolRenderer
};
