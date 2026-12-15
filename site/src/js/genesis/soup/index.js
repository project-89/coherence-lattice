import {LAST} from './lattice.js';
import {evidence,prepare,init,step,measure,event,archive,rows,look,ropes,extent} from './model.js';
import {renderer} from './light.js';
import {volume} from './cloud.js';
import {section} from './section.js';
import {archivePlot,evidenceLine,timeLine,addresses} from './archive.js';
import {science} from './science.js';

function beat(s,p,view){
  if(view==='cohorts')return {chapter:'The archive',question:'How often did a twist persist?',lead:evidenceLine(s)};
  if(view==='resolution')return {chapter:'Step size',question:'What changes with a smaller step?',
    lead:timeLine(s,p,evidence.refinements)};
  if(s.stalled)return {lead:'No trial step lowered the energy within the available attempts. The solver stopped at the last accepted state.'};
  const last=s.lastChange;
  if(last&&last.tick===s.tick)return {lead:last.held?last.empty?
    'Every block is still open. There is nothing to pool at this instant.':
    'At least one check failed. The original field is still here. Try checking both windings or waiting a little.':
    'Applied the fold to '+last.pooled+' blocks. The energy changed by '+last.delta.toFixed(2)+'. Try playing forward from here.'};
  const a=look(s,p);
  if(view==='vortices')return {question:'Can a fold move a vortex?',
    lead:'Mint segments keep their signed winding. Pink marks a change. '+(512-a.kept)+' blocks would be pooled. '+a.changes+' faces would change.'};
  if(view==='section')return {question:'How much can one direction hold?',
    lead:'The same layer before and after a proposed fold. Select a glass slice or tap a cell. Gold points up, mint down. Brightness follows a local volume estimate.'};
  if(view==='core')return {question:'Where is the twist concentrated?',
    lead:'Gold and blue show opposite orientations. The cloud follows a local volume estimate. Try Threads to count the loops.'};
  if(!s.n)return {};
  const t=ropes(s,p);
  if(t.singular)return {lead:'A chosen direction is too close to an ambiguous crossing. Try moving its longitude. No link count is assigned.'};
  if(s.tick<35&&t.link==null)return {lead:'The two colours follow opposite spin directions. A thread leaving the box comes back on the other side. Turn the box to see through the tangle.'};
  if(t.link==null)return {lead:t.loops.some(x=>!x.length)?
    'At least one chosen direction has disappeared from the field. Try another starting field or change the latitude.':
    'Look for one closed thread of each colour. We only count a link when a single pair fits in one open copy of the box and three viewing angles agree.'};
  const outcome=t.link===0?'The two loops have zero net linking.':Math.abs(t.link)===1?
    'One loop passes through the other once.':'The signed linking number is '+t.link+'.';
  return {lead:outcome+' Drag to turn them. Change the latitude in Controls to trace another direction.'};
}

// The static charts select a recorded trial. Only starts with the native
// bytes on hand can be rerun. A chart never manufactures a replacement.
function record(s,p,view){
  if(view==='resolution'){
    const start=s.studyIndex??(p.start==='new'?2:+p.start);
    return {start:String(start),half:true};
  }
  if(view!=='cohorts'||(s.archiveRow??0)!==0)return null;
  const row=evidence.outcomes.L16_PBC_Living_Skyrme[s.archiveCol??0];
  const id=row[evidence.outcomeColumns.indexOf('seed_idx')];
  const index=evidence.fixtures.findIndex(x=>x.seed_idx===id&&x.ramp);
  return index>=0?{start:String(index),half:false}:null;
}

const soup={
  id:'soup',title:'A twist from noise',question:'Can a twist take shape by itself?',
  lead:'There are no rings in the starting instructions. Two colours pick out two spin directions in a random field. Watch what survives as the field settles.',
  rate:22,end:LAST,kind:'hybrid',accent:'#78ebd5',
  prepare,init,step,event,measure,rows,beat,science,renderer,
  record,addresses,
  initialLabel(p,seed){
    if(p.start==='new')return 'Seed '+seed;
    return this.controls[0].options.find(([id])=>id===p.start)[1];
  },
  metricOrder:{
    core:['degree','integral','volume','other'],
    section:['z','cell','sample','pooled','uncertain','cuts'],
    vortices:['segments','changes','remaining','degree','folded','pooled','delta','folds','refused']
  },
  badge(s,p,view){
    const a=look(s,p);
    if(view==='vortices')return (s.folds?'Folded':'Live')+'   /   '+a.segments+' segments';
    if(['threads','core'].includes(view))return (p.half?'Half step':'Full step')+'   /   Winding '+(a.degree??'—');
    return '';
  },
  recordViews:['resolution','cohorts'],
  views:[['threads','Threads'],['core','Winding cloud'],['section','Inside a fold'],['vortices','Vortices'],
    ['cohorts','All 448 runs'],['resolution','Smaller steps']],
  cameraViews:['threads','core','vortices'],
  renderers:{section,core:volume,cohorts:archivePlot,resolution:archivePlot},
  point:'Drag to orbit. Tap a layer in Inside a fold, a seed in All 448 runs or a row in Smaller steps.',
  frameExtent:extent,
  stopWhen:s=>s.stalled,
  sound(s,p){
    const r=ropes(s,p);
    return r.loops.map((curve,i)=>({hz:(i?330:220)+21*Math.log2(Math.max(1,curve.length)),
      level:curve.length ? .65 : 0,pan:i ? .57 : -.57}));
  },
  controls:[
    {id:'start',label:'Starting field',value:'2',restart:true,options:[
      ...Array.from({length:8},(_,i)=>[String(i),'Direct '+i]),
      ['8','Ramp 0'],['9','Ramp 5'],['10','Ramp 8'],['new','New field from seed']],
      help:'Direct starts are disordered fields. Ramp starts have already cooled through 24 sweeps. New fields use the notebook seed.'},
    {id:'longitude',label:'Spin longitude',value:23,min:-180,max:180,step:1,unit:'°',
      help:'Move the two opposite directions whose positions trace the gold and mint threads. The field stays put.'},
    {id:'latitude',label:'Spin latitude',value:60,min:-90,max:90,step:1,unit:'°',
      help:'Trace a different pair of directions through the same field. A missing or ambiguous loop has no link reading.'},
    {id:'mask',label:'Proposed fold',value:'both',options:[['both','Check both windings'],['spin','Check spin alone'],
      ['face','Face tilt with halo'],['all','Pool all · control']],
      help:'Both checks open any group that could hide a spin cancellation or change the turn around a clock face. “Face tilt” uses the earlier LP-092 rule.'},
    {id:'half',label:'Halve the time step',value:false,restart:true,help:'Take twice as many smaller steps. Shortened steps can still change the elapsed time.'},
    {id:'weight',label:'Area weight',value:1,min:0,max:1.5,step:.05,unit:'×',restart:true,
      help:'One uses the coefficient selected before the original experiment. Zero removes the cost of a spin changing in two directions.'},
    {id:'frozen',label:'Hold links · control',value:false,restart:true,
      help:'Keep each link at its starting strength. A ramped start keeps its own post-ramp values. The archived fixed arm has a separate ramp.'},
    {id:'threshold',label:'Face tilt threshold',value:.05,min:0,max:1,step:.01,advanced:true,
      help:'For the Face tilt proposal only. The reference split keeps a block at full size if its worst misalignment or tilt exceeds 0.05, plus one halo.'},
    {id:'frame',label:'Follow a compact pair',value:true,advanced:true,
      help:'Move the camera to enclose a compact pair once the link reader can measure it. Switch off to see one fixed periodic box.'},
    {id:'background',label:'Show the field',value:true,advanced:true,help:'Add dim points of local signed volume to Threads.'}
  ],
  actions:[
    {id:'pool',label:'Apply fold',help:'Commit the proposed directions if both tests pass. The full grid continues with its own couplings. This can change the future.'},
    {id:'slice',label:'Next layer',help:'Step through the cube in Inside a fold.',advanced:true},
    {id:'backSlice',label:'Previous layer',help:'Step backwards through the cube.',advanced:true},
    {id:'follow',label:'Follow peak',help:'Release the probe and follow the strongest local signal.',available:s=>s.slice!=null}
  ],
  presets:[
    {title:'Threads from noise',params:{},view:'threads',try:'Follow two spin directions as the field cools. Drag to turn the result.',notice:'This start was chosen because a compact linked pair becomes visible. A change in the time step alters the winding.'},
    {title:'An empty ending',params:{start:'9'},view:'threads',try:'Repeat with this already cooled field.',notice:'The archived endpoint had zero net spin winding and no persistent unit core.'},
    {title:'Two twists',params:{start:'1'},view:'core',try:'Find both bright areas. Slice the volume to inspect one.',notice:'A winding of two need not mean two isolated objects. The classification also needs spatial information.'},
    {title:'An extra turn',params:{half:true},view:'threads',try:'Play the first example again at half the step.',notice:'The final net spin winding changes from −1 to −2 in both implementations.'},
    {title:'Fold at the hold',params:{},events:[{tick:140,id:'pool'}],view:'vortices',try:'The fold is applied at solver step 440. Compare this ending with an untouched copy.',notice:'The fold preserves both windings at the instant it happens. Here it changes what survives later.'},
    {title:'No cost for area',params:{weight:0},view:'threads',try:'Let neighbours align without the area term.',notice:'In this example the final integer winding vanishes. Other starting fields can keep a net turn with no resolved core.'},
    {title:'How many survive?',params:{},view:'cohorts',pause:true,try:'Tap any light to read the archived outcome. Loop means periodic edges.',notice:'A lit seed has a spatially matched unit core across the hold. Changing the walls changes what survives.'},
    {title:'What does time resolve?',params:{},view:'resolution',pause:true,try:'Read across a row as the time step shrinks.',notice:'Several starts change their final degree. Ringed numbers passed a separate persistence test.'}
  ],
  steps:[
    {title:'Watch something form',try:'Play Threads. Gold and mint each trace one chosen direction through the spin field. Drag to look from behind.',notice:'The field starts disordered. Each link adapts as neighbouring sites turn. Our choice of directions reveals paths already in the field.'},
    {title:'Look through it',try:'Pause, then move the latitude of the spin direction in Controls. Listen to the two notes.',notice:'The threads change without moving a single spin. A note rises with the number of loops of its colour. No path means silence.'},
    {title:'Try to fold it',try:'Compare both tests with spin alone. Then change View to Inside a fold.',notice:'A strong spin test can miss changes in the surrounding clocks. A pink segment is one changed face.'},
    {title:'Run past the answer',try:'Play Fold at the hold. In Measure, compare the ending with Threads from noise.',notice:'Directions can be pooled while winding is conserved. Energy and future movement can still change.'},
    {title:'Question the result',try:'Open Smaller steps and follow a single row. Then try All 448 runs.',notice:'The first view tests numerical sensitivity. The second tests survival in the original experiment. Neither is a census of particles in nature.'}
  ],
  probe(s,p,view){
    if(this.recordViews.includes(view))return 'These instruments measure your live field. The selected archive entry appears under the chart in the main window.';
    const a=look(s,p);
    if(s.probe!=null)return 'Cell '+s.probe+' · '+a.charge[s.probe].toPrecision(4)+' before and '+a.foldCharge[s.probe].toPrecision(4)+' after pooling.';
    const flag=archive(s,p);
    if(flag)return (flag.persistent_B1?'The original run passed':'The original run missed')+' the persistent unit-core test. Compare Smaller steps before interpreting it.';
    return 'The proposed fold has '+a.failed+' unresolved spin cells and '+a.bad+' unsafe circle edges. Its energy change would be '+a.delta.toFixed(3)+'.';
  },
  metrics:{
    degree:['Spin winding','',0,'Signed preimages of three fixed targets on the standard triangulation. Blank on disagreement.'],
    linked:['Linking number','',0,'One compact pair, measured from three directions by half the signed number of crossings. Blank if unresolved. Zero means zero net linking.'],
    gold:['Gold loops','',0,'Closed pieces on the first selected spin direction through the periodic box.'],
    mint:['Mint loops','',0,'Closed pieces on the opposite direction.'],
    step:['Solver step','',0,'Count of accepted moves. The last 135 screen ticks span four nominal steps each.'],
    time:['Time','',5,'Actual dimensionless settling time. Backtracking can shorten an attempted step.'],
    energy:['Field energy','',6,'Full discrete joint energy relative to the uniform vacuum at its equilibrium strength.'],
    coupling:['Mean strength','',6,'Mean shared link strength over the positive coordinate directions.'],
    quartic:['Area cost','',5,'Contribution of squared parallelogram areas in spin space.'],
    other:['Reverse diagonal','',0,'Spin winding with the x axis reversed in the cell triangulation. A sensitivity check, outside the standard-mesh certificate.'],
    integral:['Signed volume','',6,'Sum of local winding estimates by eleven-point quadrature. Rough fields can yield very poor estimates.'],
    volume:['Absolute volume','',6,'Sum of absolute cube estimates. A local diagnostic only.'],
    segments:['Vortex segments','',0,'Sum of absolute values of the integer winding on each oriented face.'],
    changes:['Changed faces','',0,'Number of signed face values changed by the proposal. Counting the total number of segments alone can hide a move.'],
    remaining:['Segments after fold','',0,'Total absolute winding on the proposed circle field.'],
    folded:['Spin after fold','',0,'Degree reading of the proposed spin field.'],
    pooled:['Pooled groups','',0,'Blocks of eight proposed for representation as one pair of directions. The strength of each link is kept.'],
    coarse:['Pooled space','%',2,'Fraction of 512 blocks sharing means in the proposal. The audit still evolves the whole grid.'],
    margin:['Spin clearance','',6,'Smallest normalized pole projection on the mesh, with an unresolved pole scored −1.'],
    uncertain:['Unresolved cells','',0,'Tetrahedra at or below the positive projection guard.'],
    clearance:['Clock clearance',' rad',7,'Smallest distance from a half turn at both ends of each unwrapped edge change. Negative means the path crossed.'],
    cuts:['Unsafe edges','',0,'Edges failing the principal-turn condition, including the numerical buffer.'],
    cycles:['Opening passes','',0,'Rounds that reopened blocks after a failed check.'],
    delta:['Energy if folded','',4,'Proposed energy minus current energy. We keep every link fixed during the calculation of this difference.'],
    folds:['Folds applied','',0,'Accepted operations that changed the state or pooled a block already in agreement.'],
    refused:['Folds held','',0,'Refused commits, including empty proposals.'],
    skipped:['Shorter attempts','',0,'Number of times the trial step was halved during backtracking.'],
    stalled:['Solver stopped','',0,'One if the line search failed at every available step size.'],
    hold:['Before hold','',0,'Spin winding at the end of relaxation, before any intervention at that tick.'],
    persistent:['Archived core','',0,'One if the corresponding original run met the persistence rule. Blank for changed dynamics, new starts and incomplete trials.'],
    error:['Archive energy gap','',10,'Absolute difference at the last step of a matching archived run.'],
    z:['Layer','',0,'Current z index on the slicing stage, from zero to fifteen.'],
    cell:['Original cell','',7,'Local volume estimate in a selected cube.'],
    sample:['Proposed cell','',7,'Local volume estimate at the same address after pooling.']
  }
};
export default [soup];
