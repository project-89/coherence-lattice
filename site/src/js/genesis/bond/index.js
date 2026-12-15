import {orbitalModel,density} from './orbitals.js';
import {begin,step,measure,setHand,END,PREP} from './clock.js';
import {renderer} from './render.js';
import {readData} from '../matter/physics.js';
import {science} from './science.js';

let model;
const force='Eh/a₀';
const report={
  budget:'The electronic hand ran out of turns. The next nuclear step was withheld.',
  range:'The next separation would leave the model’s range.',
  sector:'Another state is too close in energy. We kept the last accepted position.',
  antipode:'The hand points exactly the wrong way. It feels no torque here. Tap the dial somewhere else and play again.'
};
const stamped=(s,p)=>{
  if(s.stop)return report[s.stop];
  if(s.probe!=null){
    const q=s.history[s.probe];
    return 'At tick '+q.step+' the bond length was '+q.r.toFixed(5)+' a₀ and the electronic hand had made '+q.work+' corrections.';
  }
  if(s.step<=PREP)return 'Nuclei held. The mint ring marks the lowest energy in the even sector. The gold hand sets the charge distribution.';
  const notes=p.rule==='exact'?'Analytic reference.':p.rule==='energy'?'Energy alone controls release.':'The bound is checked at every accepted force.';
  return notes+' At '+s.checked+' samples, '+s.misses+' exceeded the force tolerance. '+s.wrong+' pointed the wrong way.';
};
function readable(s){
  const rad=Math.atan2(s.w.v,s.w.u);
  return {...measure(s),angle:rad*180/Math.PI,target:Math.atan2(s.o.y,s.o.x)*180/Math.PI,
    midpoint:density(model.terms,s.o,0,0,0,s.w.u)};
}
const clock={
  id:'bond-clock',title:'One clock, one bond',kind:'model',accent:'#94eddd',end:END,rate:25,
  question:'Can a clock move two atoms?',
  lead:'Turn the gold hand. Watch the electron cloud change. As the hand settles, the force it gives the nuclei makes the bond breathe.',
  point:'Tap around the dial to move the electronic hand. In Error history, tap a time to inspect it.',
  controls:[
    {id:'distance',label:'Starting separation',value:3,min:.7,max:9,step:.05,unit:'a₀',restart:true,
      help:'Distance between the hydrogen nuclei, in bohr.'},
    {id:'angle',label:'Starting hand',value:85,min:-180,max:180,step:1,unit:'°',restart:true,
      help:'The right and left sides of the dial are pure g² and u². A carried sample, antipode experiment or analytic reference sets its own angle.'},
    {id:'rule',label:'Release the nuclei',options:[['both','Check energy and force'],['energy','Check only energy'],['exact','Analytic reference']],value:'both',restart:true,
      help:'Both tests use the current hand for the nuclear force. The reference uses the exact minimum in this basis.'},
    {id:'grade',label:'Numerical tolerance',options:[['loose','0.001'],['medium','0.00001'],['tight','0.00000001']],value:'medium',restart:true,
      help:'In hartree for energy and hartree per bohr for force. Force errors are counted even when only energy decides.'},
    {id:'kick',label:'Initial radial speed',value:0,min:-.85,max:.85,step:.05,unit:'a₀/fs',restart:true,
      help:'Positive speeds take the nuclei apart. The starting energy can exceed the dissociation threshold.'},
    {id:'fine',label:'Halve the nuclear step',value:false,restart:true,advanced:true,
      help:'Two 0.02 fs nuclear steps per tick. Each can use the full allowance of electronic turns.'},
    {id:'gain',label:'Initial coupling',value:1.25,min:.05,max:3,step:.05,advanced:true,restart:true,
      help:'An adaptive link sets the rate of electronic settling. The analytic reference bypasses it.'},
    {id:'frozen',label:'Freeze coupling · control',value:false,advanced:true,restart:true,
      help:'Keep the gain fixed during settling. Try 1.25, then 2.2. The electronic hand still turns.'},
    {id:'budget',label:'Corrections per solve',value:96,min:1,max:180,step:1,advanced:true,restart:true,
      help:'After the opening 36 ticks, cap the extra work per geometry. A failed test stops before the next nuclear step.'},
    {id:'isotope',label:'Mass',value:'H',options:[['H','Hydrogen'],['D','Deuterium']],advanced:true,restart:true,
      help:'Change both nuclear masses. This does not change the electronic energy at the same separation.'},
    {id:'opposite',label:'Start at the antipode',value:false,advanced:true,restart:true,
      help:'Point directly away from the lowest state. This overrides Starting hand unless a signal is carried.'}
  ],
  views:[['dial','Hand and cloud'],['audit','Error history']],
  actions:[
    {id:'mirror',label:'Reflect the hand',help:'Reverse its vertical component without changing the instantaneous density.',available:(s,p)=>p.rule!=='exact'},
    {id:'nudge',label:'Turn by 30°',help:'Give the hand a nonzero angular change.',available:(s,p)=>p.rule!=='exact'}
  ],
  presets:[
    {title:'A stretched bond',params:{distance:3},try:'Press Play. The nuclei wait through the first 36 ticks.',notice:'The hand carries the previous state to the next distance. It needs to keep correcting.'},
    {title:'Wrong and perfectly still',params:{opposite:true},try:'Play a step. Then turn the hand by 30° and play again.',notice:'The upper state has zero torque too. A small change lets it escape, though the link may then need more time.'},
    {title:'The same cloud twice',params:{angle:55},try:'Pause at the first instant. In Measure, reflect the hand.',notice:'The midpoint density stays the same. The force and energy change because they also see the sign of the mixing.'},
    {title:'A stronger fixed link',params:{frozen:true,gain:2.2},view:'audit',try:'Compare the number of angle updates against the adaptive start.',notice:'A strong fixed gain can finish in fewer corrections. The adaptive model makes no general speed claim.'},
    {title:'The nearby triplet',params:{kick:.75},try:'Let the atoms separate. Watch the gap to the next state.',notice:'The guard halts as the lowest spin sectors draw together. This does not demonstrate a spin transition.'},
    {title:'A very short budget',params:{budget:4},try:'Check how much physical time passes.',notice:'The clock can move for many ticks while the nuclei wait. The first requested nuclear step is refused.'}
  ],
  steps:[
    {title:'Find the middle',try:'Point the hand left, then right. Look at the space between the nuclei.',notice:'On the left the second orbital has a node in the middle. On the right the two atomic shapes add there.'},
    {title:'Let the atoms go',try:'Play from the stretched start. Watch which way the arrows point as the atoms get close.',notice:'Attraction gives way to repulsion. The angle that minimises the energy changes with the separation.'},
    {title:'Compare the two checks',try:'Run the prepared pair and switch to Error history.',notice:'The gold curve is the observed force error. How often does it cross the pink line? See Measure for the number of angle updates.'}
  ],
  science,
  prepare:async()=>{
    const inputs=await readData('genesis/molecule');
    model={...inputs,at:orbitalModel(inputs.terms)};
  },
  accepts:['pulse'],
  init:(p,seed,carry)=>begin(model,p,carry),
  step:(s,p)=>step(s,p,model),
  event(s,p,e){
    const angle=Math.atan2(s.w.v,s.w.u);
    if(e.id==='mirror')setHand(s,p,-angle);
    if(e.id==='nudge')setHand(s,p,angle+Math.PI/6);
    if(e.id==='point'&&e.view==='audit')s.probe=Math.min(s.history.length-1,Math.round(e.x*END));
    if(e.id==='point'&&e.view==='dial')setHand(s,p,(e.x-.5)*2*Math.PI);
  },
  beat(s,p){
    if(s.stop)return {question:s.stop==='antipode'?'Can stillness be a mistake?':'Why did the atoms stop?',lead:report[s.stop],
      ...(['antipode','budget'].includes(s.stop)?{label:'Turn by 30°',action:'nudge'}:{})};
    if(p.rule==='exact')return {question:'What if we use the exact angle?',lead:'The reference sets the hand directly to the lowest state in this basis. No settling steps are needed.'};
  },
  measure:readable,
  probe:stamped,
  metrics:{
    distance:['Bond length','a₀',6,'Separation of the two nuclei in bohr.'],
    time:['Nuclear time','fs',3,'Femtoseconds of accepted nuclear motion. The initial settling ticks contribute zero.'],
    force:['Outward force',force,8,'At the current hand. A negative value draws the nuclei together.'],
    exact:['Reference force',force,8,'Analytic ground force at the same geometry.'],
    excess:['Energy excess','Eh',10,'Difference from the lower even energy.'],
    bound:['Local force bound',force,9,'Slope length times chord distance.'],
    error:['Force error',force,9,'Absolute difference at the current geometry.'],
    stiffness:['Link strength','',6,'Present value of K.'],
    shared:['Ray fidelity','',7,'Squared overlap with the lowest electronic state.'],
    weight:['Weight on g²','',7,'Probability in the configuration with both electrons in the symmetric orbital.'],
    midpoint:['Midpoint density','e/a₀³',8,'Spin-summed density at the midpoint of the nuclei.'],
    angle:['Hand','°',3,'Twice the angle of the electronic coefficients.'],
    target:['Target','°',3,'Direction of the lower even state.'],
    checks:['Forces used','',0,'Accepted force samples, counting a shared endpoint only once.'],
    misses:['Above tolerance','',0,'Forces used whose actual error exceeded the selected force tolerance.'],
    wrong:['Reversed force','',0,'Used forces with the opposite sign from the analytic force.'],
    outside:['Wide bounds','',0,'Used forces whose bound exceeded the limit.'],
    maxForce:['Worst used force error',force,9,'Peak error among accepted force samples.'],
    maxEnergy:['Worst used energy excess','Eh',10,'Peak excess among accepted force samples.'],
    work:['Hand corrections','',0,'All relaxation steps, including unsuccessful attempts. The analytic reference takes none.'],
    effort:['Latest work','',0,'Number of corrections in the latest attempted tick.'],
    velocity:['Separation speed','a₀/fs',5,'Outward speed of the nuclei relative to each other.'],
    drift:['Peak mechanical drift','Eh',9,'Largest change in kinetic energy plus the analytic ground energy at the simulated position.'],
    reference:['Reference length','a₀',7,'Analytic-force trajectory at the same nuclear step, starting from the same geometry and speed.'],
    separation:['Path difference','a₀',7,'Absolute difference between the two nuclear separations at this time.'],
    binding:['Energy to separation','Eh',6,'Two isolated atoms minus the minimum at this separation in the same basis.'],
    gap:['Nearest gap','Eh',9,'Minimum energy difference to the upper even state, odd singlet or triplet.'],
    energy:['Hand energy','Eh',8,'Trial electronic energy including nuclear repulsion.'],
    minimum:['Floor','Eh',8,'Minimum even energy here.'],
    mechanical:['Mechanical energy','Eh',8,'Kinetic energy plus the minimum even energy.'],
    total:['Relative energy','Eh',8,'Mechanical energy relative to two separated atoms in the same basis.'],
    sign:['Sign protected','',0,'One if the trial force magnitude exceeds its error bound.'],
    rejected:['Held after a failure','',0,'One when a guard prevented another step.'],
    sampled:['Earlier length','a₀',6,'Select an earlier time on the Error history view.']
  },
  sound:s=>[{hz:190,level:.28,pan:-.5},{hz:190+60*(1-s.w.fidelity)+28/s.o.r,level:.28,pan:.5}],
  renderer:canvas=>renderer(canvas,model.terms)
};
export default [clock];
