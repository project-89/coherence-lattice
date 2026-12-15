import {readData} from '../matter/physics.js';
import {densityAt} from '../molecule/electronic.js';
import {REACH} from '../molecule/field.js';
import {TICKS,LIMIT} from '../molecule/motion.js';
import {fieldRenderer,pairNames} from '../molecule/render.js';
import {compassModel,start,tick,readings} from './motion.js';
import {science} from './science.js';
import {lantern} from './lantern.js';
import {auditPlot} from './audit.js';

let model;
const seam={impact:.988};
const force='Eh/a₀';
const stop={
  budget:'The hand used its allowance. We withheld the proposed step. Try giving it more turns.',
  gap:'Could another direction have lower energy? The isolation test failed, so we held the nuclei.',
  solve:'The numerical basis check failed. We held the last valid state.',
  timeout:'No outgoing pair passed the separation test in the available 72 fs.',
  close:'Two nuclei reached the inner distance limit. No product assigned.',
  range:'A separation reached the outer distance limit. No product assigned.'
};
function observe(s){
  if(!s.plane)return null;
  return densityAt(model.terms,s.x,s.f.P,s.plane.x,s.plane.y);
}
function probe(s,p){
  if(s.probe!=null){
    const v=s.orbit.y[s.probe];
    return 'Petal '+(s.probe+1)+' · component '+v.toFixed(5)+'. Its square gives '+(100*v*v).toFixed(3)+'% of the normalized weight in this frame.';
  }
  if(s.plane)return 'Density in the molecular plane here is '+observe(s).toFixed(6)+' electrons per cubic bohr.';
  if(s.reading!=null){
    const q=s.history[s.reading];
    if(!s.checks)return stop[s.exit];
    return 'At '+q.time.toFixed(2)+' fs the force error bound was '+q.bound.toExponential(3)+' Eh/a₀.'+
      (p.audit?' The direct comparison gave '+q.error.toExponential(3)+'.':'')+' The last solve took '+q.corrections+' turns.';
  }
  if(s.exit&&s.partner==null)return stop[s.exit];
  if(s.clearNext)return 'Next step starts from the original coefficients. The link keeps its current strength.';
  const now=s.partner==null?'In flight':pairNames[s.partner]+' leaves together';
  return now+' · '+s.work.toLocaleString('en-US')+' turns. '+
    (p.audit?s.misses+' of '+s.checks+' force samples exceeded the tolerance.':'Direct comparison off. The hand still supplies the force.');
}
const compass={
  id:'compass',title:'The electronic compass',question:'Can a compass steer a reaction?',
  lead:'A hand keeps turning to find a lower energy. The force it finds moves the atoms. Watch the nine petals change as one atom finds a new partner.',
  kind:'model',accent:'#96ebd6',end:TICKS,rate:35,
  views:[['lantern','Nine petals'],['flight','Encounter'],['audit','Force check']],
  cameraViews:['flight'],
  point:'Tap a petal to read its weight. Drag Encounter to orbit the molecule or tap the cloud to measure it. Tap Force check to inspect an earlier moment.',
  controls:[
    {id:'impact',label:'Aim above the pair',min:-3,max:3,value:.8,step:.001,unit:'a₀',restart:true,
      help:'Signed impact parameter in bohr. Compare 0.800, 0.988 and 1.000. The learning example at 0.988 was chosen for sensitivity.'},
    {id:'incident',label:'Incoming energy',min:6,max:120,value:30,step:.5,unit:'kcal/mol',restart:true,
      help:'Relative kinetic energy. The initial H₂ has no added vibration.'},
    {id:'rule',label:'Before each move',value:'both',options:[['both','Check energy and force'],['energy','Check only energy']],restart:true,
      help:'Either way the entire space must pass the isolation test. A force release also needs a small upper bound on every component error.'},
    {id:'grade',label:'Tolerance',value:'careful',options:[['study','0.001'],['careful','0.00001'],['strict','0.0000001']],restart:true,
      help:'Energy excess in hartree, force error in hartree per bohr.'},
    {id:'cold',label:'Forget between steps',value:false,restart:true,
      help:'At each geometry, use the original A+B and C coefficients as a guess. Keep the same coupling rule.'},
    {id:'budget',label:'Allowed turns per geometry',min:1,max:256,value:128,step:1,restart:true,
      help:'A refused geometry gets no kick and no exit verdict. Try a limit of 24.'},
    {id:'audit',label:'Check against all nine states',value:true,restart:true,
      help:'After accepting each step, diagonalize the full matrix for comparison. The compass has no access to that answer.'},
    {id:'gain',label:'Initial coupling',min:.05,max:3,step:.05,value:1.25,advanced:true,restart:true,
      help:'Positive gain in the sine law. A different rate can change the number of turns needed.'},
    {id:'frozen',label:'Fix coupling · control',value:false,advanced:true,restart:true,
      help:'Hold the gain at its initial value through the entire encounter. Keep the same turning and stopping laws.'},
    {id:'fine',label:'Halve the time step',value:false,advanced:true,restart:true,
      help:'Switch from 0.030 to 0.015 fs. Each displayed tick still spans at most 0.120 fs.'},
    {id:'orientation',label:'Target angle',min:-90,max:90,value:0,step:1,unit:'°',restart:true,advanced:true,
      help:'Rotate the starting pair about its centre in the plane.'},
    {id:'isotope',label:'Incoming atom',value:'D',options:[['D','Deuterium'],['H','Tagged hydrogen']],restart:true,advanced:true,
      help:'The mass and speed of C change at fixed impact energy. The charges are the same.'},
    {id:'forces',label:'Show nuclear forces',value:false,advanced:true,
      help:'Encounter arrows show the trial forces at four bohr per hartree per bohr. At launch the default arrows show velocity times three femtoseconds.'},
    {id:'level',label:'Density shell',min:.015,max:.24,step:.005,value:.055,unit:'e/a₀³',advanced:true,
      help:'The shell follows the current trial state. The 2D fallback shows a peak along each ray.'}
  ],
  actions:[
    {id:'forget',label:'Forget once',help:'Use the initial electronic guess at the very next geometry. Keep the gain and the current nuclear motion.',
      available:(s,p)=>!s.exit&&!s.clearNext&&!p.cold},
    {id:'clear',label:'Clear probe',help:'Release a coordinate, petal or sample.',available:s=>s.probe!=null||s.plane||s.reading!=null}
  ],
  presets:[
    {title:'A glancing exchange',params:{},view:'lantern',try:'Play, then pause as the atoms meet. Tap a petal.',notice:'The nine squared coordinates share one unit of weight. Their pattern changes as the atoms rearrange.'},
    {title:'On the boundary',params:seam,view:'flight',try:'Launch the prepared pair and compare the departing atoms.',notice:'This offset was selected near a change of partner. Testing only energy changes the predicted product here. Try the same comparison at 0.8.'},
    {title:'Too few turns',params:{...seam,budget:24},view:'audit',try:'Watch the work approach the limit.',notice:'The last accepted geometry stays in view. A failed trial step never becomes a reaction verdict.'},
    {title:'No help from an answer',params:{...seam,audit:false},view:'flight',try:'Turn the comparison back on in a copy.',notice:'The checks still run. Only the readings from full three-electron diagonalization are blank.'},
    {title:'Forget the last direction',params:{...seam,cold:true},view:'lantern',try:'Compare the final number of turns with On the boundary.',notice:'Starting from the original orbitals every time takes more turns in this encounter.'},
    {title:'A steady beat',params:{...seam,frozen:true},view:'audit',try:'Compare with the adaptive link at the same aim.',notice:'Holding the gain at 1.25 takes fewer turns in this example. Each turn has its own cost.'}
  ],
  steps:[
    {title:'Follow the colour',try:'Follow mint C. The petals show the electronic calculation that supplies the force. Tap a petal as C draws close.',notice:'A larger area means a larger squared component. The choice of axes matters. Each petal belongs to a coordinate in this calculation.'},
    {title:'Look inside',try:'Change to Encounter. Drag to orbit and tap the blue cloud.',notice:'This is the electron density of the current trial state. The three letters track individual nuclei through a change of partner.'},
    {title:'Ask how close is close enough',try:'Open the prepared pair. A checks energy and force. B releases on energy alone. Both require isolation.',notice:'At this deliberately sensitive aim, B keeps the original pair and A exchanges. At 0.8 both exchange. Halve the step before drawing conclusions.'},
    {title:'Read the two traces',try:'Switch to Force check. Tap the traces. The pink line marks the tolerance.',notice:'The mint bound can lie far above the measured gold error. Counts cover every nuclear step, even those between plotted samples.'},
    {title:'Test memory separately',try:'Try Forget the last direction and A steady beat. Compare total turns in Measure.',notice:'Reusing an electronic guess and changing the speed of the hand are separate operations. It is possible for only one to help.'}
  ],
  science,
  async prepare(){model=compassModel(await readData('genesis/molecule'));},
  init:p=>start(model,p),
  step:(s,p)=>tick(model,s,p),
  stopWhen:s=>!!s.exit,
  event(s,p,e){
    if(e.id==='forget'){if(!s.exit&&!p.cold)s.clearNext=true;return;}
    s.probe=null;s.plane=null;s.reading=null;
    if(e.id!=='point')return;
    if(e.view==='lantern')s.probe=Math.min(8,Math.floor(e.x*9));
    else if(e.view==='audit'){
      let n=0;
      for(let i=1;i<s.history.length;i++)if(Math.abs(s.history[i].time-e.x*LIMIT)<Math.abs(s.history[n].time-e.x*LIMIT))n=i;
      s.reading=n;
    }else s.plane={plane:true,x:(e.x-.5)*2*REACH,y:(e.y-.5)*2*REACH};
  },
  beat(s,p,view){
    if(s.exit&&s.partner==null)return {question:'Why did the motion stop?',lead:stop[s.exit]};
    if(s.partner!=null)return {question:s.partner?'The pair changed partners':'The original pair stayed together',lead:probe(s,p)};
    if(view==='audit')return {question:'When is the force ready?',lead:'Mint is an upper bound. Pink marks the tolerance. '+(p.audit?'Gold measures the actual error against the full calculation.':'The direct comparison is off.')};
    if(view==='flight')return {question:'Who leaves together?',lead:'The cloud follows the electronic hand. Drag to orbit or tap to sample its density in the plane.'};
  },
  probe,
  measure:(s,p)=>({...readings(s,p),density:observe(s)}),
  rows:s=>({columns:['Time fs','Ax','Ay','Bx','By','Cx','Cy','Residual Eh','Force bound Eh/a₀','Actual error Eh/a₀','Turns','Total turns','K'],
    rows:s.history.map(r=>[r.time,...r.x,r.defect,r.bound,r.error,r.corrections,r.work,r.gain])}),
  sound:s=>s.exit?[]:s.orbit.y.map((v,i)=>({hz:146.83*2**([0,7,12,14,16,19,21,24,26][i]/12),level:v*v,pan:(i-4)/5})),
  frameExtent:runs=>({
    time:Math.max(...runs.map(t=>t.state.time)),
    turns:Math.max(...runs.map(t=>Math.max(...t.state.history.map(row=>row.corrections))))
  }),
  renderer:lantern,renderers:{flight:canvas=>fieldRenderer(canvas,model,true),audit:auditPlot},
  metrics:{
    time:['Time','fs',3,'Physical time at the last accepted step.'],
    exchange:['Exchange','',0,'One for AC or BC, zero for AB. Blank when no product has been assigned.'],
    work:['Total turns','',0,'Plane rotations, including any rejected step. This is a work count, separate from wall time.'],
    checks:['Forces used','',0,'Accepted force samples including the initial one, each counted once.'],
    misses:['Forces above tolerance','',0,'Accepted samples with any component outside tolerance against the direct solver.'],
    outside:['Wide bounds','',0,'Accepted samples whose force error bound exceeds tolerance.'],
    violations:['Bound violations','',0,'Measured force or energy errors above their bounds, allowing 10⁻¹¹ for floating-point error.'],
    peakError:['Worst actual error',force,11,'Maximum absolute component error at an accepted geometry.'],
    peakBound:['Largest bound',force,10,'Largest per-component force error bound.'],
    defect:['Residual','Eh',12,'Euclidean length of Ay − μy in the orthonormal frame.'],
    bound:['Current force bound',force,10,'Applies to each component at this geometry in real arithmetic under the isolation condition.'],
    error:['Current force error',force,11,'Largest Cartesian component difference from the direct three-electron calculation here.'],
    gain:['Coupling','',6,'Current rate of the electronic oscillator.'],
    steps:['Latest turns','',0,'Turns used for the displayed electronic state.'],
    erased:['Single resets','',0,'Number of requested one-time seed resets used.'],
    energy:['Energy bound','Eh',12,'Upper bound on electronic excess energy at the current nuclear geometry.'],
    energyError:['Actual excess','Eh',12,'Absolute energy difference relative to direct diagonalization.'],
    peakEnergy:['Largest energy bound','Eh',12,'Largest upper bound on excess energy over accepted samples.'],
    peakLoss:['Worst energy error','Eh',12,'Peak difference from direct electronic energy.'],
    gapCheck:['Isolation passed','',0,'Result for the last attempted solve. A failure withholds the new step.'],
    held:['No verdict','',0,'One after a refusal or an unresolved exit.'],
    choice:['Petal','',0,'Selected coordinate in the Cholesky frame.'],
    weight:['Petal weight','',7,'Squared coordinate. All nine sum to one in this frame.'],
    density:['Local density','e/a₀³',6,'Approximate electron density at the sampled position in the molecular plane.'],
    sampled:['Trace time','fs',3,'Selected point on the force chart.'],
    angle:['Deflection','°',5,'Outgoing free atom direction relative to the incoming axis.'],
    binding:['Binding','kcal/mol',5,'Isolated pair binding after relative kinetic energy.'],
    A:['AB','a₀',5,'A to B separation.'],B:['AC','a₀',5,'A to C separation.'],C:['BC','a₀',5,'B to C separation.'],
    kinetic:['Kinetic energy','kcal/mol',5,'Motion of the three nuclei.'],
    potential:['Potential','kcal/mol',5,'Energy relative to the separated pair and atom.'],
    drift:['Peak energy drift','kcal/mol',7,'Largest change in the computed total energy from launch.'],
    electrons:['Electrons','',7,'Density integrated with the orbital overlap.'],
    spin:['Spin squared','ℏ²',6,'Expectation of the squared spin.']
  }
};
export default [compass];
