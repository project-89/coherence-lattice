import {linkTheorem,twinTheorem} from '../notation.js';
import {makeSheet,advanceSheet,patchEvent,readSheet,sheetRows,sheetContact,END_SIGNAL} from './patch.js';
import {sheetRenderer} from './membrane.js';

const turnAt=tick=>[{tick,id:'turn'}];
function report(s) {
  if(!s.trial)return s.t<END_SIGNAL?
    'Only the bright edges receive a signal. Each interior cell feels its immediate neighbours.':
    'The edges are quiet. Turn a patch to start a fresh comparison.';
  const m=readSheet(s);
  return 'Turn '+s.trial+' · '+m.turned+' cells. '+m.near+' live and '+m.fixed+
    ' fixed match the paths without this turn. '+m.old+' live and '+m.oldFixed+
    ' fixed are close to their pre-turn angles.';
}

export default {
  id:'tissue',title:'A seam of cells',kind:'model',accent:'#8ee9bf',rate:40,
  question:'Can a pattern mend?',
  lead:'Watch the two edges set a rhythm, then turn a patch of cells and follow its return.',
  accepts:['pulse'],
  controls:[
    {id:'radius',label:'Patch radius',min:.7,max:5,step:.1,value:2.7,unit:' sites',
      help:'The next turn rotates every clock in this circle by 153°. The radius is in neighbour spacings.'},
    {id:'axis',label:'Signal axis',min:0,max:180,step:15,value:0,unit:'°',restart:true,
      help:'Choose the two edges that receive a signal at birth. At 90° they are at the top and bottom.'},
    {id:'preference',label:'Two preferred angles',value:true,
      help:'Give each clock a local pull toward one of two opposite directions. Applies to all sheets.'},
    {id:'jitter',label:'Initial scatter',min:0,max:.6,step:.02,value:0,unit:' rad',restart:true,advanced:true,
      help:'Add the same seeded variation to both sheets before the signals start. At zero all seeds share a single preparation.'}
  ],
  actions:[
    {id:'turn',label:'Turn left patch',help:'Turn the same patch in both sheets, four sites left of centre.'},
    {id:'centre',label:'Turn centre',help:'Turn a patch at the middle of the sheet. Try crossing a boundary.'}
  ],
  views:[['cells','Two sheets'],['trace','Last turn'],['links','Junctions'],['detail','Live close-up']],
  point:'Tap either sheet to turn the same patch in both. Each tap starts a new comparison.',
  steps:[
    {title:'Find the seam',try:'Wait until the bright arcs fade. Choose Junctions.',
      notice:'Each cell has a clock. Mint and amber mean opposite directions. The upper or left sheet can change its links. On the fixed control every link stays at one.'},
    {title:'Disturb a patch',try:'Choose Turn left patch. Watch the two counts below the sheets.',
      notice:'Each sheet gets its own untouched copy just before the turn. The count shows how many turned cells are now close to those moving copies.'},
    {title:'Look beyond the circle',try:'Choose Last turn and tap the boundary.',
      notice:'Coral means that a cell differs from its untouched copy. A fine ring marks the angle on that copy. Effects can spread outside the original circle.'},
    {title:'Find a failure',try:'Try Across the seam. Pause at tick 740 and open Measure.',
      notice:'Compare the old angles with the paths without this turn. A clock can miss its own past and still be following a familiar path.'}
  ],
  presets:[
    {title:'Deep inside a region',params:{axis:0,radius:2.7},events:turnAt(350),
      try:'At tick 350, turn 25 cells within one region. Compare at tick 740.',
      notice:'Without an incoming pulse, all 25 live clocks match the untouched sheet, alongside 22 fixed clocks.'},
    {title:'Across the seam',params:{axis:90,radius:1.5},events:turnAt(350),view:'trace',
      try:'Move the boundary through a patch of seven. Compare at tick 740.',
      notice:'Without an incoming pulse, two live clocks and all seven fixed clocks match their untouched copies. None of the seven live clocks return to their old angles.'},
    {title:'While the pattern forms',params:{axis:30,radius:3},events:turnAt(35),view:'trace',
      try:'Turn a patch while both edges are still sending signals.',
      notice:'A changing reference matters most while the whole sheet is already moving. Compare Past and Match under Measure.'},
    {title:'Without a preferred angle',params:{preference:false},events:turnAt(350),
      try:'Remove the shared preference in both sheets.',
      notice:'Inspect contrast before the turn. How much of the pattern depended on a rule we supplied?'}
  ],
  science:{
    principle:'We supply a sheet of clocks and two short signals at opposite edges. Neighbours tug on each other. They can reinforce a rhythm or weaken the link between two regions. After a turn, each sheet is compared with a copy that missed just that turn.',
    equations:[
      {tex:'[[rate|\\dot\\theta_i]]=0.36\\sum_{j\\sim i}[[link|K_{ij}]][[pull|\\sin(\\theta_j-\\theta_i)]]-[[choice|g]]\\sin(2\\theta_i)+[[edge|s_i]]',
        terms:{
          rate:['Relative turn','theta dot i','How fast this clock turns in a frame following the common rhythm.','state'],
          link:['Junction strength','K i j','One shared bond between adjacent sites. In the fixed control each bond stays at one.','struct'],
          pull:['Neighbour pull','sine of theta j minus theta i','A clockwise pull on one hand gives the other an equal counterclockwise pull.','op'],
          choice:['Local preference','g','At 0.16 a cell prefers either zero or half a turn. Switch it off to set this term to zero.','param'],
          edge:['Edge signal','s i','At the two poles, plus or minus 1.65 times the sine of this angle until tick 180. Zero elsewhere.','state']
        },note:'The 364 sites have at most six neighbours each. The bright arcs mark opposite caps more than 7.7 spacings along the chosen axis.'},
      {tex:'[[change|\\dot K]]=0.39\\big([[agree|c]] [[curve|R(K)]]-[[loss|R(1)K]]\\big)',
        terms:{
          change:['Junction change','K dot','Instantaneous rate at a live bond.','state'],
          agree:['Agreement','c','Cosine of the angle difference across the bond.','state'],
          curve:['Circular response','R of K','The modified Bessel ratio I₁(K) over I₀(K), evaluated by a truncated series.','op'],
          loss:['Decay','R of one times K','This cost sets the balance point for perfect agreement at unit strength.','param']
        },note:'The circular coherence learning rule uses a different decay coefficient here from the one in the tide pool.'},
      {tex:'[[match|M]]=\\sum_{i\\in [[patch|P]]} [[indicator|\\mathbf{1}]]\\{\\cos([[here|\\theta_i]]-[[there|\\theta_i^*]])>\\cos(\\pi/8)\\}',
        terms:{
          match:['Matched cells','M','The count under each dish. Divide by the number turned for a fraction.','state'],
          patch:['Turned patch','P','The set of cells moved in the latest intervention.','struct'],
          indicator:['Count one','indicator','Add one if the shortest angle gap is strictly below 22.5 degrees.','op'],
          here:['Current angle','theta i','The cell on the sheet you disturbed.','state'],
          there:['Untouched angle','theta i star','The same cell at the same tick on a copy that skipped the latest turn.','state']
        },note:'Past uses the angle just before the turn instead. Neither reference exerts a force.'}
    ],
    method:'PRELIMINARY / EXPLORATORY · This uses the solver from The living universe. The two sheets start with the same small phase variation and unit links. Simultaneous Euler steps last 0.1 model units. Each new disturbance preserves earlier ones and replaces both untouched copies. Changes in local preference also reach those copies. The optional tones follow the contrast of the live and fixed sheets. A carried pulse seeds the central row and can change the example counts. On exit we resample its 20 hands into 32 angles and include overall phase order.',
    limits:'This step from molecules to cells is an analogy. The sites, positions, cues and two preferred angles are supplied. The cell walls are illustrations. No chemical mechanism, division, growth or regeneration is simulated. In Across the seam, the fixed control matches more cells at tick 740.',
    challenge:'Do changing links always help a region return? Rotate the edge signals by 90°, choose radius 1.5, turn the left patch at tick 350 and count matches at tick 740. A fixed control that ties or wins defeats that claim.',
    proofs:[linkTheorem,twinTheorem],
    sources:[{label:'Inspect the tissue equations',url:'/js/physics/life-model.js'},
      {label:'Inspect the moving references',url:'/js/genesis/life/patch.js'}],
    links:[{label:'The living universe',url:'/physics/life/'},
      {label:'Explore a single junction',url:'/curriculum/living-k/sections/03-repair.html'}]
  },
  init:makeSheet,step:advanceSheet,event:patchEvent,measure:readSheet,
  metrics:{
    contrast:['Live contrast','',3,'Half the absolute difference in mean horizontal hand positions across the chosen axis. One means opposite horizontal directions.'],
    near:['Match · live','',0,'How many turned live cells lie within 22.5° of their untouched copies now.'],
    fixed:['Match · fixed','',0,'The same count for the fixed-link control against its own untouched copy.'],
    turned:['Turned','',0,'All sites in the most recently turned patch, the denominator of each count.'],
    old:['Past · live','',0,'Turned live cells close to their own angle just before this intervention.'],
    oldFixed:['Past · fixed','',0,'Turned fixed cells close to their own angle just before this intervention.'],
    leak:['Outside · live','',0,'Untouched live cells at least 22.5° away from their counterparts.'],
    leakFixed:['Outside · fixed','',0,'Untouched fixed cells at least 22.5° away from their counterparts.'],
    seam:['Live seam','',5,'Mean link strength crossing the original dividing line. The moving colour boundary may be elsewhere.'],
    fixedContrast:['Fixed contrast','',3,'The contrast of the fixed sheet, using the same axis.'],
    since:['Since turn',' ticks',0,'Ticks since the latest disturbance.']
  },
  probe:report,
  beat(s){
    if(s.trial)return {question:'How many find their way back?',
      lead:'The counts compare turned cells with untouched copies at this instant. Choose Last turn to see the differences.'};
    if(s.t>=END_SIGNAL)return {question:'What holds after the signal fades?',
      lead:'Tap a sheet to turn the same patch in both. The fixed control keeps its original links.'};
    if(s.carried)return {lead:'Your earlier pulse set the middle row of clocks. The bright edges now send their own signals.'};
    return {};
  },
  sound(s){
    const m=readSheet(s);
    return [m.contrast,m.fixedContrast].map((value,i)=>({
      hz:[196,294][i]+28*value,pan:i===0?-.72:.72,level:.13+.41*value
    }));
  },
  rows:sheetRows,contact:sheetContact,renderer:sheetRenderer
};
