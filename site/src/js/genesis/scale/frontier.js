import {start,advance,intervene,measure,rows,readCell,atFarBank,END} from './front.js';
import {fieldLight,distantLight,superscript} from './front-light.js';
import {clockLaw,linkLaw} from '../notation.js';

const proofNotes=[
  ['oscillator_replay','Every clock on the plane','In exact arithmetic a periodic background and a square expanding by one step per tick give the same result at every address after any finite number of local updates. Interventions must fit inside the new square.'],
  ['blind_loss','The failure you can try','At rest with unit links, give the central clock a quarter turn. On the first step its east neighbour turns by 0.04 radians. A closed square of one site reports zero.'],
  ['storage_count','How many cells?','A positive tile side m takes m² cells. A square of exceptions with radius r adds (2r + 1)².'],
  ['encode_exact','How the world begins','A motif and the chosen initial square recover the full field exactly when all cells outside the square already match the motif.'],
  ['periodic_stencil','Wrap the tile','Taking integer coordinates modulo the tile size preserves the four directions, including at negative addresses.'],
  ['projected_step','Why one tile works','Applying the local rule on a repeated tile agrees with repeating the result of that rule when the neighbour maps commute.'],
  ['square_growth','Open the next layer','Every neighbour of a site still outside the new square was outside the old one.'],
  ['square_finite','A finite exception','Each square in the integer plane has finitely many addresses.'],
  ['exact_step','One step','Keep every neighbourhood that might differ. The decoded calculation then gives the same step as the full one.'],
  ['exact_replay','A history of such steps','The one-step agreement extends to any finite history under the same neighbourhood and intervention conditions at each step.'],
  ['coarsen_iff','When can you fold back?','A smaller patch decodes the same world exactly when every discarded site already matches the background.'],
  ['guarded_step','Check before throwing away','First advance the open region. Check the proposed removals against the new background before shrinking it.'],
  ['guarded_replay','Repeat checked folds','Each successful removal preserves the induction. The next expansion must start from the remaining region.'],
  ['plane_replay','The integer plane','Specialise to the periodic integer grid with a square of exceptions that grows by one each step.'],
  ['projected_pair','Translate a clock hand','Cartesian components of two unit hands give the sine pull and cosine alignment between them.'],
  ['zero_link','Dropping a zero link','A zero link exerts no pull and stays zero when the response vanishes at zero.']
];
const proofs=proofNotes.map(([name,title,note])=>({repo:'genesis',decl:'Genesis.Frontier.'+name,
  file:'Frontier.lean',title,note,group:'The repeating plane'}));
const law={
  tex:String.raw`[[cells|N]] = [[tile|m^2]] + ([[diameter|2r+1]])^2`,
  terms:{
    cells:['Cells retained','N','Each retained cell is a complete hand, a free speed and two outgoing links. Before a touch, only the tile is needed.','state'],
    tile:['One living tile','m squared','A tile m steps across supplies the recurring background everywhere in the plane. Each of its links continues to change.','struct'],
    diameter:['Width of the exception','two r plus one','The furthest row or column we still need is r steps from the origin. Keep both sides and the middle. Square the width to count all the cells inside.','param']
  },
  note:'One law, two pieces of storage. Open an extra layer at each step. Before closing it, compare the hand, free speed and both outgoing links of every site you would discard.'
};
const count=n=>n.toLocaleString('en-US');
const quarter={texture:'flat',tile:'8',link:1,brush:0,touch:false,span:15};
export const frontier={
  id:'frontier',title:'An infinite sheet',question:'Can you hold an infinite sheet?',
  lead:'One tile repeats beyond the screen. Gold marks the effect of your touch. Watch the boundary open as the disturbance spreads.',
  kind:'model',rate:8,end:END,accent:'#74e4d2',
  accepts:['pulse'],init:start,step:advance,event:intervene,measure,rows,
  metrics:{
    misses:['Different cells','',0,'Out of 36,864 reference cells. Any different stored value counts. The full check must be on.'],
    states:['Cells retained','',0,'Tile plus local square, excluding temporary storage and the optional full check.'],
    special:['Local cells','',0,'Inside the current square of exceptions.'],
    copies:['Tile cells','',0,'One evolving periodic tile represents the entire exterior.'],
    window:['Square width','sites',0,'Number of fine positions from one edge of the exception to its opposite edge.'],
    changes:['Changed addresses','',0,'Cells inside the square which differ from their repeated image on at least one of the four stored quantities.'],
    error:['Largest mismatch','',10,'Maximum absolute difference in phase, speed or link strength over the finite reference. This is a numerical check across model variables.'],
    largest:['Worst so far','',10,'Largest absolute component mismatch at any check in this run.'],
    first:['First mismatch','tick',0,'Blank while all comparisons agree or when the full check is off.'],
    work:['Local calculation','updates',0,'Cells advanced by the folded solver on the last step, before optional trimming.'],
    allSteps:['Folded updates','',0,'Cell updates since the start, including the tile. No copying, drawing or checking costs are included.'],
    baseline:['Reference updates','',0,'Cell updates by the independent finite check since the start.'],
    saving:['Updates avoided','%',2,'Reduction in cell updates against a 192 × 192 periodic calculation at the same number of steps. This is a work count. Enabling the check runs both solvers.'],
    near:['Here','rad',6,'Phase at the selected site in the intervention zone.'],
    far:['Far away','rad',6,'Phase at the same offset a whole number of tile widths to the east.'],
    reach:['Distance exponent','',0,'Raise two to this power to obtain the integer distance between the two windows, in clock spacings.'],
    gap:['Phase difference','rad',6,'Absolute unwrapped phase difference between those sites.'],
    material:['Link difference','',6,'Larger absolute change between their two corresponding outgoing links.'],
    change:['Local contrast','',8,'Maximum component difference from the untouched motif inside the square.'],
    eastern:['East neighbour','rad',6,'Hand just east of the centre, reconstructed from the compact state.'],
    referenceEast:['East in full check','rad',6,'Same hand in the independent 192 × 192 periodic field.']
  },
  controls:[
    {id:'boundary',label:'Edge of the square',value:'trim',restart:true,options:[
      ['trim','Open and check'],['safe','Keep each layer'],['shut','Hold shut · control']],
      help:'Open and check makes room for the next wave, then removes an outer layer only if all four stored values at every discarded site agree exactly with the background.'},
    {id:'angle',label:'Touch strength',value:2.5,min:-3.1,max:3.1,step:.05,unit:' rad',help:'Angle added at the centre of your next touch.'},
    {id:'brush',label:'Touch radius',value:4,min:0,max:6,step:1,unit:' sites',help:'A circular kick that fades with distance. Choose zero for a single clock.'},
    {id:'inspect',label:'Select without kicking',value:false,help:'Select a clock near the middle and compare with the remote window.'},
    {id:'depth',label:'Doublings of one tile',value:80,min:8,max:112,step:1,help:'In Two windows each step doubles the separation. The remote address is calculated as an exact integer.'},
    {id:'span',label:'Field of view',value:44,min:12,max:180,step:1,unit:' sites',help:'Minimum visible width in sites. The view also pulls back to fit the current square.'},
    {id:'tile',label:'Tile width',value:'16',options:['4','8','16','32'].map(x=>[x,x+' × '+x]),restart:true,advanced:true,
      help:'The initial state repeats at this period in both directions.'},
    {id:'texture',label:'Initial tile',value:'woven',restart:true,options:[['woven','Twists'],['noise','Scattered'],['flat','At rest']],advanced:true,
      help:'A patterned tile, a seeded random tile or a motionless tile with zero free speeds.'},
    {id:'touch',label:'Touch on arrival',value:true,advanced:true,restart:true,help:'Start with a disturbance at the origin. A scheduled event in a preset can still add a kick.'},
    {id:'link',label:'Initial strength',value:1.35,min:.05,max:3,step:.05,restart:true,advanced:true,help:'Both outgoing links on each site start at this strength.'},
    {id:'audit',label:'Full check',value:true,advanced:true,restart:true,help:'Separately evolve and compare all 36,864 sites of a large periodic square on every step. Disable it to run the folded solver alone.'},
    {id:'fixed',label:'Freeze links · control',value:false,advanced:true,help:'Hold the current links in both calculations.'}
  ],
  actions:[
    {id:'touch',label:'Touch again',help:'Disturb the currently selected site.'},
    {id:'quarter',label:'Quarter turn',help:'Turn only the central hand by a quarter revolution.'}
  ],
  presets:[
    {title:'A single difference',params:{},try:'Play through the expansion. Compare both versions.',notice:'Teal frames the open square. In the failed control it stays orange and closed.'},
    {title:'Run the counterexample',params:{...quarter,boundary:'shut'},events:[{tick:0,id:'quarter'}],pause:true,view:'difference',
      try:'Take one step. Look just right of centre.',notice:'The reference advances the eastern clock by 0.04 radians. The closed patch leaves it at rest.'},
    {title:'The same step, with room',params:{...quarter,boundary:'safe'},events:[{tick:0,id:'quarter'}],pause:true,
      try:'Take one step. Read East neighbour and East in full check.',notice:'The eastern response now survives.'},
    {title:'A very long baseline',params:{touch:false},view:'distant',try:'Watch both windows. Tap the near side.',notice:'The two patches were identical. A disturbance here takes time to reach distant places.'},
    {title:'Only the fold',params:{audit:false,texture:'noise',tile:'32'},try:'Turn off the independent check. Add a second disturbance.',notice:'The solution still runs. No reference cells are allocated.'}
  ],
  steps:[
    {title:'Draw one tile',try:'Try A very long baseline. Give the near window a touch.',notice:'Both places began with the same neighbours. Far away, the tile is still enough to describe them.'},
    {title:'Give the change room',try:'Compare a boundary that opens and one that stays shut. Select Error.',notice:'The narrow rim just outside yesterday’s square can feel it today. Pink means the independent check disagrees. Compare the running work counts too.'},
    {title:'Read a proof against a measurement',try:'Choose Run the counterexample and Step once. Inspect East neighbour. Repeat with The same step, with room.',notice:'A quarter turn creates a full unit of pull on the neighbour. The step lasts 0.04. Stopping the square too early loses the whole effect.'},
    {title:'Take away the reference',try:'Run Only the fold. Save a tape and repeat with Full check on.',notice:'The check has no path back into the solver. You can keep running the tile and square without storing the full grid.'}
  ],
  science:{
    principle:'Imagine a pattern of clocks that repeats forever. The pattern itself keeps changing. You only have to calculate it once per tick, until something happens in one place alone.',
    equations:[law,clockLaw,linkLaw],proofs,
    method:'Each site owns a phase, a natural speed and its east and south links. Advance one periodic tile. Separately advance a local square with an extra layer, reading every input from the previous square or the previous tile. Grow the square before a kick outside it. A tap can move its centre up to 24 sites from the origin with a radius of at most six. A carried pulse replaces a single row in every initial tile. The reference has periodic edges 96 sites away on the negative axes. At most 64 steps after the earliest disturbance, the furthest possible changed address is 94. Thus no returning image can contaminate the comparison. The two calculations share a cell rule and have separate states. Every sample compares all four components. Correctness of the physical law requires independent evidence.',
    sections:[['Closing a layer','In Open and check, compute the new square first. Keep a smaller square containing every site whose stored values differ from the new tile. The browser compares binary floating-point numbers exactly. Rounding can make a small real difference disappear. The real theorem allows a removal only when equality really holds.'],['Reading the light','Cyan is the evolving background. Gold brightness depends on the phase change relative to the untouched tile. The outline follows the local square. It can move ahead of the visible wave. Error shows disagreements in pink. A remote window uses integer reduction, even beyond the addresses that a floating-point number can distinguish. The two windows are the same size. The space between is omitted.']],
    limits:'A repeating initial geometry and local dependence make this possible. A long-range force, unknown structures elsewhere or arbitrary simultaneous changes need a different representation or a wider calculation. This result uses dimensionless clock spacings. It establishes no conversion from Planck lengths to atomic dynamics and no timing advantage for a general simulation.',
    challenge:'Could a whole layer of slightly different links be removed if you only needed to know which way a hand turns? What error would the next layer inherit?',
    links:[{url:'/physics/ocean/',label:'The oscillator ocean'},{url:'/curriculum/living-k/',label:'How the links change'}]
  },
  frameExtent:frames=>Math.max(...frames.map(t=>t.state.r)),
  beat(s,p,view){
    if(view==='distant')return {question:'How far away can we look?',lead:'Two windows at the same scale. Tap the gold one. Its neighbours hear the change long before the distant blue clocks can.',label:'Touch here',action:'touch'};
    if(!p.audit)return {question:'What if we turn the check off?',lead:'The live tile and the square are all that remain. The world still advances. The error reading is blank.'};
    if(s.example&&s.taps===1&&s.t<2){
      if(!s.t)return {question:'Will the neighbour move?',lead:'One clock has turned a quarter turn. Predict whether the clock just to its right will move. Then take one step.',label:'One step',seek:1};
      const a=measure(s,p);
      return {question:a.eastern===a.referenceEast?'The pull got through':'The pull went missing',
        lead:'The eastern clock moved '+a.referenceEast.toFixed(3)+' radians in the full check. Here the fold gives '+a.eastern.toFixed(3)+'.'};
    }
    if(s.t===END)return {question:s.audit.misses?'Where did the shortcut break?':'How much did we keep?',
      lead:count(measure(s,p).states)+' cells retained. '+count(s.audit.misses)+' mismatches across 36,864 checked cells. Try Two windows.'};
    if(view==='difference')return {question:'Whose motion did we miss?',lead:'Pink marks disagreements with the full check. Tap another place, or try holding the boundary shut.'};
  },
  probe(s,p,view){
    const a=measure(s,p);
    if(view==='distant')return 'Near ('+s.x+', '+s.y+'). Far ('+atFarBank(s,p.depth,s.x,s.y).x+', '+s.y+'). The gap is 2'+superscript(a.reach)+' sites. The far window has the same local neighbours as the untouched tile.';
    return count(a.states)+' retained · '+count(a.changes)+' differ from the tile. '+
      (!p.audit?'The full check is off.':count(a.misses)+' cells disagree with the full check.');
  },
  views:[['cloth','Light'],['difference','Error'],['distant','Two windows']],
  point:'Touch within 24 sites of the middle. In Two windows tap the near side. Use Select without kicking to move the probe alone.',
  renderer:fieldLight,renderers:{distant:distantLight}
};
