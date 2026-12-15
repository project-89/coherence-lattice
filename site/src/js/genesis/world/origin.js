import {refocus,lensReadings,focusedIndex,side,lensRows,lensLaw,lensControls,lensProofs,meterDefinitions} from './optics.js';
import {lensRenderer} from './lens.js';
import {futureRead,futureRows,futureMeasures,issue,checkFuture,interrupt,forecastLaw,forecastNote,forecastProofs,futureMethod} from './cone.js';
import {forecastRenderer} from './predictions.js';
import {clockLaw, linkLaw, linkTheorem, localProof} from '../notation.js';
import {TAU, at, field, fieldRows, integrate, observe, pulse, rnd, waveContact, wrap} from './field.js';
import {attach,listening,scan,touch,listenLaw,listenerProofs} from './listener.js';
import {atlasRenderer} from './light.js';
import {estuaryRenderer} from './estuary-light.js';
import {gardenRead,gardenRows,gardenMeasures,operate,plant,tide,weatherDrive,frameRead,handoff,
  valveActions,valveControls,valveLaw,valveMethod,valveProofs} from './estuary.js';

const starts = ['one','two','choir','water','ocean'];
const dimension = (level,p) => [1,2,12,96,+p.size][level];

// Expansion inserts a centred, unchanged copy, including each learned edge.
// Missing edges at the former open boundary acquire a new, external neighbour.
export function grow(s,p) {
  if (s.level===4||s.ear)return;
  const last=s.f;
  const level=++s.level;
  const w=dimension(level,p), h=level<2?1:w;
  const f=field(w,h,p.strength), rand=rnd(s.seed ^ (level*0x9e3779b9));
  const offsetX=last?Math.floor((w-last.w)/2):0;
  const offsetY=last?Math.floor((h-last.h)/2):0;
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const k=j*w+i;
    const u=(i+.5)/w,v=(j+.5)/h;
    const a=rand(), b=rand();
    const r=Math.hypot(u-.66,v-.42);
    const wave=17*v+5*u+3.1*Math.cos(6*u+5*v)+2.4*Math.sin(8*u+2*v)
      +1.9*Math.cos(10*v-6*u)+1.7*Math.cos(17*r);
    const texture=p.startShape==='vortex'?
      19*(Math.hypot(u-.29,v-.51)-Math.hypot(u-.71,v-.49))
        +Math.atan2(v-.51,u-.29)-Math.atan2(v-.49,u-.71):
      p.startShape==='scatter'?a*TAU:p.startShape==='even'?0:wave;
    f.phase[k]=level===0?.42:level===1?(last.phase[0]+2.22):
      texture+(p.startShape==='even'?0:(a-.5)*.15);
    f.speed[k]=level===0?1.47:level===1?.78:
      1.16+p.spread*(.44*Math.cos(10*u-7*v)+.56*(2*b-1));
  }
  if (last) {
    for(let j=0;j<last.h;j++) for(let i=0;i<last.w;i++) {
      const from=j*last.w+i, k=(j+offsetY)*w+i+offsetX;
      f.phase[k]=last.phase[from]; f.speed[k]=last.speed[from];
      if(i+1<last.w) f.east[k]=last.east[from];
      if(j+1<last.h) f.south[k]=last.south[from];
    }
  }
  f.t=last?.t??0;
  s.f=f;
  s.core=[offsetX,offsetY,last?.w||0,last?.h||0];
  s.selected=last?offsetY*w+offsetX:0;
  s.impulse=-100;
  sample(s,p);
}

function sample(s,p) {
  if(s.ear)scan(s.ear,p);
  const f=s.f;
  refocus(s,p);
  checkFuture(s);
  const {order,link,alignment}=observe(f);
  s.reading={count:f.count+(s.ear?32:0),order,link,alignment,
    trace:s.ear?.readout??null,echo:s.ear?.feedback??null,matched:s.ear?.agree??null,
    folded:s.ear?.segments??null,age:s.ear?.t??null,angle:wrap(f.phase[s.selected]),
    separation:f.count===2?Math.abs(wrap(f.phase[0]-f.phase[1])):null,
    ...lensReadings(s.lens,p),...futureRead(s.forecast),...gardenRead(s.estuary),...frameRead(s.estuary,s.ear)};
}
function init(p,seed) {
  const s={seed,level:-1,follow:p.journey?0:null};
  for(let i=0;i<=starts.indexOf(p.start);i++) grow(s,p);
  if(p.start==='ear'){
    for(let i=0;i<=3;i++)grow(s,p);
    attach(s,p);sample(s,p);
  }
  return s;
}
function step(s,p) {
  integrate(s.f,p);
  listening(s,p,weatherDrive(s,p));
  tide(s,p);
  if(s.f.t===s.plantAt)plant(s);
  if(s.follow!==null) {
    const elapsed=s.f.t-s.follow;
    if([53,155,240,361].includes(elapsed))grow(s,p);
    if(elapsed===292)event(s,p,{id:'pulse'});
    if(elapsed===475)join(s,p);
    if(elapsed===557){
      event(s,p,{id:'touch'});
      s.plantAt=s.f.t+51;
    }
    if(elapsed>=557)s.follow=null;
  }
  sample(s,p);
}
function join(s,p){
  if(s.ear)return;
  attach(s,p);
  if(s.ear)for(const site of s.ear.ports)interrupt(s,site);
}
function event(s,p,e) {
  if(valveActions.some(a=>a.id===e.id)){operate(s,e.id);sample(s,p);return;}
  if(e.id==='point'&&e.view==='estuary')return;
  if(e.id==='predict'){issue(s,p);sample(s,p);return;}
  if(e.id==='point'&&e.view==='future'){
    if(!s.lens||!s.forecast||s.forecast.truth)return;
    const i=Math.min(side-1,Math.floor(e.x*side))+side*Math.min(side-1,Math.floor(e.y*side));
    s.lens.focus=i;
    const r=s.forecast;
    r.input=i;r.touched=s.f.t;r.reach=r.due-s.f.t;
    return event(s,p,{id:'turnHere'});
  }
  if(s.lens&&e.id==='point'&&e.view==='lens'){
    s.lens.focus=Math.min(side-1,Math.floor(e.x*side))+side*Math.min(side-1,Math.floor(e.y*side));
    s.selected=focusedIndex(s);sample(s,p);return;
  }
  if(s.lens&&e.id==='turnHere'){
    s.selected=focusedIndex(s);
    s.f.phase[s.selected]+=p.angle;
    if(p.angle)interrupt(s,s.selected);
    s.impulse=s.f.t;
  }
  if(e.id==='unfold')s.follow=s.f.t;
  if(e.id==='grow')return grow(s,p);
  if(e.id==='attach')join(s,p);
  if(e.id==='touch'&&s.ear)touch(s.ear,(s.ear.mark+5)%32,p.angle);
  if(e.id==='point'&&s.ear&&['light','trace','sectors'].includes(e.view)&&!p.inspect){
    const index=Math.round(Math.atan2(e.y-.5,e.x-.5)*32/TAU+32)%32;
    touch(s.ear,index,p.angle);
    sample(s,p);return;
  }
  if(e.id==='pulse' || e.id==='point') {
    const {f}=s;
    const i=e.id==='point'?at(f,e.x,e.y):at(f,f.count===2?.1:.5,.5);
    const u=(i%f.w+.5)/f.w, v=(Math.floor(i/f.w)+.5)/f.h;
    s.selected=p.inspect && e.id==='point'?i:pulse(f,u,v,f.w<20?0:p.radius*f.w/100,p.angle);
    if(!p.inspect || e.id!=='point') {
      s.impulse=f.t;
      if(p.angle)interrupt(s,i,p.radius*f.w/100);
    }
  }
  sample(s,p);
}

const journey = [
  ['A light that keeps time','One turn, one beat. Give this light a neighbour and watch how both change.','Give it a neighbour'],
  ['They change each other','Kick one hand. Watch the other respond, then listen as the two find a rhythm.','Grow a small world'],
  ['How far can a touch travel?','Touch one clock. Only its neighbours feel it first. Their neighbours hear it next.','Follow the wave'],
  ['A sea of local decisions','The centre still holds your first clocks. Each new clock listens to its nearest neighbours.','Open the ocean'],
  ['One rule, a world of motion','The first two clocks are still here. Give 32 places on this ocean a second way to reach one another.','Attach a listener']
];
function beat(s) {
  if(s.ear) {
    if(s.estuary)return {chapter:'One continuous world',question:'The ocean has a garden',
      lead:'The same ring now guides water to two flowers. Switch to Estuary to see how its decisions change.',
      label:'Test for memory',scene:'witness'};
    const fired=s.ear.pulses>0;
    return {chapter:'One continuous world',question:fired?'What remains after a touch?':'A body in the tide',
      lead:fired?'In Trace, gold shows a difference still stored in the links. Touch again for a new comparison.':'Touch the ring. A hidden twin will feel the same tide and miss just that touch.',
      label:fired?'Tend two flowers':'Touch the ring',action:fired?'plant':'touch',scene:'witness'};
  }
  const [question,lead,label]=journey[s.level];
  return {question,lead,label,action:s.level===4?'attach':'grow',scene:'witness',
    chapter:['One oscillator','Two oscillators','A neighbourhood','A living sheet','An ocean of clocks'][s.level]};
}

export const origin={
  id:'origin',title:'The first light',question:'What can a single light do?',
  lead:'Start with a single clock. Invite a neighbour, then grow an ocean of clocks.',
  kind:'model',rate:30,accent:'#f5ce85',
  init, step, event, beat, renderer:atlasRenderer,renderers:{lens:lensRenderer,future:forecastRenderer,estuary:estuaryRenderer},
  contact:s=>s.ear?handoff(s.ear,s.estuary):waveContact(s.f),
  pulseContact:s=>waveContact(s.f),rows:(s,p,view)=>view==='estuary'?gardenRows(s.estuary):
    view==='future'&&s.lens?futureRows(s):view==='lens'&&s.lens?lensRows(s,p):fieldRows(s.f),
  measure:s=>s.reading,
  metrics:{
    trace:['Probe gap','rad',7,'Root mean square difference on isolated, phase-matched one-step copies of the two rings.'],
    echo:['Feedback','',5,'Root mean square pull on the ocean from the 32 spokes during the last step.'],
    matched:['Twin alignment','',5,'Mean cosine between live ring and witness. One means equal phases.'],
    folded:['Safe sectors','of 8',0,'Groups of four with a verified direction at the last sample. Only a direction reading is combined.'],
    age:['Ring age','ticks',0,'Steps since a ring first touched this sheet.'],
    count:['Clocks','',0,'Sheet and live ring, excluding the shadow. Each site has an angle and a free speed.'],
    order:['Together','',3,'Length of the mean unit hand on the sheet. A single hand always gives one.'],
    link:['Mean link','',3,'Average strength across the sheet’s links.'],
    alignment:['Near agreement','',3,'Average cosine across neighbouring clocks. Compare with global order.'],
    angle:['Selected hand',' rad',3,'Angle in radians, wrapped to one turn.'],
    separation:['Pair gap',' rad',3,'Smaller arc between the two hands, available at the second stage.'],
    ...meterDefinitions,...futureMeasures,...gardenMeasures
  },
  controls:[
    {id:'start',label:'Start with',value:'one',options:[['one','One clock'],['two','A pair'],
      ['choir','12 × 12'],['water','96 × 96'],['ocean','The ocean'],['ear','Listener on 96 × 96']],restart:true,
      help:'Direct starts perform the same expansions at tick zero.'},
    {id:'angle',label:'Kick',value:2.4,min:-3.14,max:3.14,step:.02,unit:' rad',help:'Add this angle at the centre of each tap.'},
    {id:'inspect',label:'Select without kicking',value:false,help:'Report the clicked hand without disturbing the field.'},
    {id:'journey',label:'Continuous journey',value:false,restart:true,help:'From one light this grows the sheet in four stages, adds a ring, touches it at tick 557 and plants two flowers at tick 608. The world keeps running.'},
    {id:'listen',label:'Feel the ocean',value:true,help:'Couple the ring to 32 ocean clocks. Switch off to isolate the ring.'},
    {id:'reply',label:'Return the pull',value:true,help:'Uncheck to let the ring listen without affecting the water. This cuts reciprocity.'},
    {id:'equalize',label:'Match test links',value:false,help:'Give both diagnostic copies identical links. Their difference vanishes. The living world stays untouched.'},
    {id:'fixed',label:'Freeze links · control',value:false,advanced:true,help:'Keep turning the clocks but stop adapting all links.'},
    ...valveControls,
    {id:'radius',label:'Brush radius',value:6,min:0,max:30,step:1,unit:'%',advanced:true,help:'Share a kick with a smooth patch of a large field. Zero moves a single clock.'},
    {id:'strength',label:'Initial link',value:1.15,min:.05,max:3.5,step:.05,advanced:true,restart:true,help:'Shared starting strength of each new bond.'},
    {id:'spread',label:'Speed spread',value:.36,min:0,max:1.6,step:.02,advanced:true,restart:true,help:'Variation in the free speeds of the added field clocks. The first two retain their own speeds.'},
    {id:'size',label:'Ocean width',value:'512',options:['192','320','512','768'].map(v=>[v,v+' × '+v]),advanced:true,restart:true,help:'Larger fields can slow the tick rate. The step size stays the same.'},
    ...lensControls,
    {id:'look',label:'Forecast horizon',min:1,max:16,step:1,value:2,advanced:true,unit:' ticks',
      help:'How far ahead to look next time. Issued predictions keep their own settings.'},
    {id:'startShape',label:'New field texture',value:'tides',options:[['tides','Tides'],['vortex','Opposite twists'],['scatter','Scattered'],['even','Flat']],advanced:true,restart:true,
      help:'These starting patterns are supplied. Test a flat surround to see the effects of the retained centre.'}
  ],
  point:'In Folding lens, select a tile. In Forecast, tap to disturb one clock before the deadline. In Light, kick a clock or the nearest angle on the listener. Choose Plane to stir the water under the ring.', camera:true,
  views:[['light','Light'],['plane','Plane'],['hands','Hands'],['links','Links'],['core','Old centre'],['lens','Folding lens'],['future','Forecast'],['trace','Trace'],['sectors','Sectors'],['estuary','Estuary']],
  actions:[
    {id:'unfold',label:'Watch it grow',help:'Let the field expand automatically.',available:s=>s.level===0&&s.follow===null},
    {id:'touch',label:'Touch again',help:'Start a matched comparison, then turn a single ring clock.',available:s=>!!s.ear},
    {id:'attach',label:'Attach a listener',help:'Add a closed loop of 32 clocks. Leave every existing clock in place.',available:s=>s.level>=3&&!s.ear},
    ...valveActions,
    {id:'pulse',label:'Kick',help:'Turn the first light or the middle of the field.'},
    {id:'turnHere',label:'Turn one clock',help:'Give the clock selected through the folding lens one kick.',available:s=>!!s.lens,advanced:true},
    {id:'predict',label:'Predict heights',help:'Forecast future height decisions from the current patch and its surroundings.',available:s=>!!s.lens,advanced:true},
    {id:'grow',label:'Expand',help:'Preserve the entire old patch and surround it with new clocks.',available:s=>s.level<4&&!s.ear}],
  presets:[
    {title:'Two clocks, one kick',params:{start:'two'},events:[{tick:55,id:'pulse'}],
      try:'Wait for the kick at tick 55.',notice:'The kick moves one hand at once. The other responds on the following step.'},
    {title:'Twists at sea',params:{start:'ocean',startShape:'vortex'},try:'Switch between Light and Hands. Zoom in.',notice:'Look for opposite ways of turning around the two cores.'},
    {title:'A quiet surround',params:{start:'water',startShape:'even',spread:0},try:'Choose Old centre.',notice:'Growth left the earlier clocks in place.'},
    {title:'A scattered beginning',params:{start:'water',startShape:'scatter'},try:'Compare Near agreement with Together.',notice:'Small patches can agree while the whole has no shared direction.'},
    {title:'An unbroken journey',params:{journey:true,size:'320'},try:'Follow the first light all the way to two flowers.',notice:'Growth, waves, a ring, a test touch and a watering task arrive on schedule. The clocks, learned links and every interaction you add share one history.'},
    {title:'A listening tide',params:{start:'ear'},events:[{tick:42,id:'touch'}],try:'Watch the ring and choose Trace after the touch.',notice:'Only one ring receives the kick. Both hear the very same water.'},
    {title:'Inside a single wave',params:{start:'water'},view:'lens',try:'Pause on a gold tile. Turn one clock. Try trusting the mean.',notice:'A tile reopens if its clocks might give different answers about which side of the waterline they occupy.'},
    {title:'Look ahead',params:{start:'water',look:2},events:[{tick:0,id:'predict'}],view:'future',pause:true,
      try:'Make a prediction before the wave reaches the next moment. Press Check, then trust the mean.',
      notice:'Gold says above, blue says below or on the line. Slate means the calculation stays open. The guard can be correct and still answer only a few questions.'},
    {title:'Two flowers, one ring',params:{start:'ear'},view:'estuary',events:[{tick:0,id:'plant'}],
      try:'Let the day play twice. Look for a flash of gold after the gate decides.',
      notice:'The first day starts with two equal banks. The ring can hold. On later days, its choice sends a wave back through the same ocean.'},
    {title:'A change of season',params:{start:'ear'},view:'estuary',events:[{tick:0,id:'plant'},{tick:600,id:'reverse'}],
      try:'At day six the meaning of the sky reverses. The links keep what they learned.',
      notice:'An old association can become a liability. Watch the wrong choices as well as recovery.'},
    {title:'Two mornings, one ending',params:{start:'ear',morning:'common'},view:'estuary',events:[{tick:0,id:'plant'}],
      try:'Both mornings end in the same short shower. In a fork, let the ring hear only the last cue.',
      notice:'Can the ring still use the earlier weather when the last cue alone tells it nothing about the need?'}
  ],
  steps:[
    {title:'Follow a hand',try:'Pause and step once. Turn on sound if you like.',notice:'The bright point turns. Its height can also be read as a sine wave.'},
    {title:'Introduce a second',try:'Give it a neighbour and kick one light.',notice:'A reciprocal pull moves both hands. The sound maps each free rate and the live tug into audible sine tones.'},
    {title:'Find the past inside the present',try:'Expand twice, then choose Old centre.',notice:'The outlined patch carries every earlier phase, speed and internal bond. We supplied the new clocks outside it.'},
    {title:'Fold a wave',try:'In the ocean, choose Folding lens. Pause and tap a tile. Switch between the safe fold and a blind average.',notice:'A gold tip is above the waterline. Blue is at or below. The circle around the mean encloses every tip in the group. When the circle touches the line, we look one level deeper. Pink marks a mistake.'},
    {title:'Look ahead',try:'Choose Forecast. Make a prediction, touch the map and check it against the living field. Set a longer horizon.',notice:'Only nearby clocks could have altered a prediction in time. Violet marks predictions withdrawn after a possible intervention. A longer wait gives more neighbours a say. Watch the coverage as well as the errors.'},
    {title:'Build a listener',try:'Attach a listener in the ocean. Touch it, then choose Trace. Gold marks where one probe would feel a change.',notice:'The ring and ocean pull on each other. A second ring hears the same tide, including its reaction to the first. It misses only the latest touch. It has no influence on the tide.'},
    {title:'Can you hide the response?',try:'Turn on Match test links and follow the probe gap. Turn it off again.',notice:'Each probe sets the test angles equal. Matching the links too removes the last physical difference in those isolated tests. Sectors groups four pulls only where their sign is safe.'},
    {title:'Tend two flowers',try:'Give the listener two flowers. Look for a turquoise stream, then a flash of gold. After a few days reverse the season.',notice:'The stream follows the choice. Gold shows which flower needed water, even after a hold. When the weather changes meaning, old learning can hurt. Try the same ending for both mornings to remove a shortcut.'},
    {title:'Change a single rule',try:'Fork the world. Freeze links on one side and send a pulse to both.',notice:'Read the gap in mean link strength. Can phases alone distinguish the two histories?'}
  ],
  science:{
    principle:'A clock turns at its own pace. When two clocks are linked, the one ahead pulls the other forward and gives up exactly as much angular advance. A second process changes the link itself.',
    equations:[clockLaw,linkLaw,listenLaw,lensLaw,forecastLaw,valveLaw],
    method:'Simultaneous Euler steps of 0.04 on an open square grid. Each east or south edge contributes two opposite pulls. The two free rates start at 1.47 and 0.78 radians per model time. Growing the sheet copies the old states and internal links exactly at insertion. A seeded wave, a twist, scatter or a flat surround supplies the new clocks. In the large Light view the height of a point is proportional to the sine of its angle. The height map is a drawing of the data. Switch to Plane for the flat lattice. Angles map to hue. Bright trails around a clock show its direction. The supplied ring attaches to 32 sites. Its spokes obey the same link rule. In Light, spokes carry the signed pull and the hands show the ring. In Trace, each gold arc is brightened by the magnitude of a one-step probe difference on a copy. Sectors groups four pulls when the absolute mean exceeds the worst deviation. Every coupling still evolves. Folding lens observes a central 64 × 64 patch. Each group stores the two components of its mean hand. For every child we add its radius to the distance between its mean and the group mean. The largest of those sums becomes the new radius. We open a tile if its clearance falls to 10⁻¹² or less. We check all 4,096 decisions individually every tick. The bound concerns the measurement alone. Starlight is illustrative.',
    limits:'This is an interactive circle model of local coupling. We supply the new area, neighbourhood, forces, initial waves and optional watering task. A matched ring estimates a response conditional on the observed water history. A successful choice in this supervised exercise would establish neither general intelligence nor spontaneous emergence of a task. A pattern need not imply a new law of cosmology. Large fields can advance more slowly than wall time.',
    challenge:'Is the apparent memory carried by phase or by changed links? Equalise the phases while keeping the links in the next instrument. Then erase the link difference too.',
    sections:[['How a forecast works',futureMethod],['The estuary',valveMethod],
      ['A signal between bodies','Choose Take a signal, then the living garden. Without an estuary only the ring and its internal links cross. With an estuary, turn every hand back by the carrier angle and one quarter turn. This makes the old vertical coordinate the new horizontal one. Transfer the current phases, ring and valve links, active outflow and revealed lesson count. At arrival compare Garden pressure on both sides. The two bodies can read the same instantaneous pressure and still make different choices. The probe, threshold, forces and time step change.']],
    proofs:[localProof('reciprocal_sum','For a pair in unwrapped angles, the sum of the two Euler advances only depends on the free rates.'),linkTheorem,...listenerProofs,...lensProofs,...forecastProofs,...valveProofs],
    links:[{url:'/curriculum/studio/oscillators/',label:'Oscillators, from the start'},{url:'/curriculum/living-k/',label:'Why links learn'},{url:'/physics/ocean/',label:'The clock ocean'}]
  },
  probe(s,p,view) {
    if(view==='estuary'&&s.estuary){
      const g=s.estuary;
      return 'Day '+g.day+' · tick '+g.dawn+' of 120. '+(g.choice===null?'The vote comes at 48.':g.revealed===null?'Need is hidden until 64.':g.dawn<84?'Teaching the valve links.':'The sky is quiet until tomorrow.')+' CSV keeps up to 128 revealed days.';
    }
    if(view==='future'&&s.lens)return forecastNote(s);
    if(view==='lens'&&s.lens)return 'The centre window holds 4,096 clocks. Each tip is tested against a height of '+p.waterline+'. Every fold is compared with its individual answers on the same tick.';
    if(s.ear)return 'Listener attached for '+s.ear.t+' ticks · '+s.ear.pulses+' touches · '+s.ear.segments+' of 8 sectors clear the direction margin.';
    const f=s.f, i=s.selected;
    return `Clock (${i%f.w+1}, ${Math.floor(i/f.w)+1}) is at ${wrap(f.phase[i]).toFixed(3)} radians. Its free speed is ${f.speed[i].toFixed(2)}.${s.level?' The old patch spans '+s.core[2]+' × '+s.core[3]+' clocks.':''}`;
  },
  sound(s) {
    if(s.ear)return [0,5,11,16,21,27].map(i=>({hz:110*Math.pow(2,.72*s.ear.body.edges[i]),level:.29+.25*Math.cos(s.ear.body.phase[i]),pan:Math.cos(TAU*i/32)}));
    const f=s.f, indices=f.count===1?[0]:f.count===2?[0,1]:[s.selected,at(f,.74,.32),at(f,.33,.66)];
    return indices.map(i => ({
      hz:110*Math.pow(2,Math.max(-.5,Math.min(2,(f.t?f.dx[i]:f.speed[i])*.66))),
      level:.55+.35*Math.sin(f.phase[i]),
      pan:(i%f.w+.5)/f.w*1.4-.7
    }));
  }
};
