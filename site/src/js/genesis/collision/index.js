import {proof, readData} from '../matter/physics.js';
import {chemistryLink, linkEquation, linkTones, reactionSource} from '../matter/chemistry.js';
import {makeSurface} from './surface.js';
import {projector, spatialDensity} from './density.js';
import {kinetic, launch, separation, tick, TICKS} from './dynamics.js';
import {collisionRenderer} from './render.js';
import {volumeRenderer} from './volume.js';
import {R_MAX,Z_MAX} from './volume-field.js';
import {describeShot,makeArchive,prepareSelection} from './launches.js';
import {outcomesRenderer} from './outcomes.js';

let surface, density, local, archive;
// The independent sweep generator needs only the electronic surface.
export async function prepareFlight() {
  if (surface) return;
  surface=makeSurface(await readData('genesis/collision'));
  density=projector(surface);
  local=spatialDensity(surface);
}
const unit='kcal/mol';
const channel=s=>s.exit==='exchange'?1:s.exit==='return'?0:null;
const presetPhase={incident:15,vibration:4,phase:60};
const pointValue=s=>{
  const q=s.probe;
  if (!q) return null;
  if (q.kind==='map') return surface.field(q.a,q.b)?.V ?? null;
  if (q.kind==='energy') return s.history[q.index].V;
  if (q.kind==='volume') return local.section(s.x).sample(q.z,q.r);
  return density.section(s.x).sample(q.z,q.r);
};

function reading(s) {
  const [left,right]=separation(s);
  const {V,c1,c2,spin}=s.f, T=kinetic(s);
  const selected=s.probe?.kind==='outcomes'?s.probe:null;
  return {
    time:s.time,left,right,exchange:channel(s),
    potential:V,kinetic:T,total:V+T,drift:s.drift,
    margin:s.energy-surface.data.saddle_kcal,peak:s.maxV,closest:s.closest,
    first:s.crossings[0]??null,passes:s.crossings.length,link:s.linkPass,K1:s.K1,K2:s.K2,c1,c2,spin,
    density:s.probe?.kind==='chamber'?pointValue(s):null,
    localDensity:s.probe?.kind==='volume'?pointValue(s):null,
    probeV:['energy','map'].includes(s.probe?.kind)?pointValue(s):null,
    archiveTime:selected?.time??null,archiveExchange:selected?channel(selected):null,
  };
}

function probe(s,p) {
  const q=s.probe;
  if (q?.kind==='outcomes') return describeShot(q);
  if (q?.kind==='map') {
    const v=pointValue(s);
    return 'r₁₂ '+q.a.toFixed(2)+' · r₂₃ '+q.b.toFixed(2)+' a₀ · '+
      (v===null?'Outside the sampled surface.':'V '+v.toFixed(3)+' kcal/mol · '+
        (v>s.energy?'above':'within')+' the shot’s energy budget.');
  }
  if (q?.kind==='energy') {
    const r=s.history[q.index];
    return r.time.toFixed(2)+' fs · potential '+r.V.toFixed(3)+' · kinetic '+r.T.toFixed(3)+
      ' kcal/mol · links '+r.K1.toFixed(2)+' and '+r.K2.toFixed(2)+'.';
  }
  if (q?.kind==='volume') return 'At '+q.z.toFixed(2)+' a₀ along the beam and '+q.r.toFixed(2)+
    ' a₀ off axis, local electron density is '+pointValue(s).toFixed(5)+' e/a₀³. The ring follows that radius.';
  if (q) return 'At '+q.z.toFixed(2)+' a₀ along the beam and '+Math.abs(q.r).toFixed(2)+
    ' a₀ off axis, projected density is '+pointValue(s).toFixed(4)+' e/a₀².';
  const status={
    return:'Rebound. The original two H atoms leave together.',
    exchange:p.isotope==='D'?'Exchange. The central H leaves with D.':'Exchange of labels. The central H leaves with the incoming H.',
    timeout:'Unresolved at 72 fs. Neither outgoing pair reached the detector.',
    boundary:'Stopped at the sampled surface boundary. No outcome assigned.',
  }[s.exit] ?? (!s.crossings.length?'The incoming atom starts on the right.':'The pair lengths have crossed. Wait for the outgoing fragments.');
  return status+(p.frozen?' Frozen links are a control.':'');
}

const collision={
  id:'collision',title:'A single collision',question:'Which atoms leave together?',
  lead:'Fire deuterium at a hydrogen molecule and follow all three nuclei through the encounter.',
  kind:'hybrid',accent:'#80e4dc',rate:42,end:TICKS,
  controls:[
    {id:'incident',label:'Impact energy',min:6,max:26,step:.5,value:23,unit,restart:true,
      help:'Relative kinetic energy of the incoming atom and the molecular centre of mass. Changing the preparation resets the shot.'},
    {id:'isotope',label:'Incoming atom',value:'D',restart:true,options:[['D','D · deuterium'],['H','H · tagged hydrogen']],
      help:'Only the incoming mass changes. The closing speed adjusts to keep impact energy fixed. H labels track classical identities.'},
    {id:'vibration',label:'H₂ vibration',min:0,max:4,step:.5,value:0,unit,restart:true,
      help:'Internal energy added to the target. Choose a nonzero amount to test the starting phase.'},
    {id:'phase',label:'Launch phase',min:0,max:360,step:15,value:0,unit:'°',restart:true,advanced:true,
      help:'0° starts stretching, 90° starts stretched, 180° starts contracting and 270° starts compressed. The vibration budget stays fixed.'},
    {id:'response',label:'Link response',min:2,max:30,step:1,value:12,unit:'τ/fs',advanced:true,
      help:'Dimensionless CliffordCLR relaxation time per femtosecond. This illustrative conversion affects only the two observers.'},
    {id:'frozen',label:'Freeze links · control',value:false,advanced:true,
      help:'Hold both couplings at their current values. Positions, density and energies should remain identical.'},
    {id:'fine',label:'Halve the time step',value:false,restart:true,advanced:true,
      help:'Use 0.005 fs instead of 0.01 fs. The physical time per displayed tick stays fixed. Compare drift and crossing count.'},
    {id:'shell',label:'3D shell density',min:.005,max:.30,step:.005,value:.045,unit:'e/a₀³',advanced:true,
      help:'In Electron cloud, the highlighted surface follows this local electron density. Raising it reveals denser regions. The forces stay fixed.'},
  ],
  actions:[{id:'clear',label:'Clear probe',help:'Release the selected density, geometry or time sample.'}],
  views:[['chamber','Collision'],['volume','Electron cloud'],['map','Energy surface'],['energy','Energy & links'],['outcomes','Outcomes']],
  presets:[
    {title:'Turn back',params:{incident:12},try:'Follow the mint trail to the detector.',notice:'Deuterium reverses direction. The original pair travels away together.'},
    {title:'Trade partners',params:{incident:23},try:'Find the first crossing in Energy & links.',notice:'The pair lengths cross before the couplings do. The outgoing pair is HD.'},
    {title:'One half-cycle apart',params:presetPhase,try:'Fork this shot and set the other phase to 240°.',notice:'Both shots have the same total energy. At 60° D captures a partner. At 240° it returns alone.'},
    {title:'The mass test',params:{incident:18.5},try:'Compare D with a tagged H at the same impact energy.',notice:'Here D exchanges and the tagged H returns. Both start above the saddle.'},
    {title:'A false start',params:{incident:16.5,vibration:3,phase:345},view:'energy',try:'Count the grey lines just after 30 fs.',notice:'Twice the two pair lengths match. D eventually returns alone. A momentary reversal of the shorter gap is insufficient evidence of exchange.'},
    {title:'Still undecided',params:{incident:16,vibration:3,phase:0},view:'energy',try:'Fork this long encounter and halve one time step.',notice:'Both shots remain unresolved at 72 fs. The shorter step reduces the energy error and changes the number of distance crossings.'},
    {title:'Hold the observers',params:{incident:23,frozen:true},view:'energy',try:'Compare this control with Trade partners.',notice:'The two couplings stay flat while the nuclei follow exactly the same trajectory.'},
    {title:'The missing verdict',params:{incident:16,vibration:3,phase:0},view:'outcomes',pause:true,try:'Tap the pink diamond at 16 kcal/mol and 0°. Launch this shot. Compare 345° and 15° in the same column.',notice:'Three neighbouring phases give three different results. D returns at 345°, remains unresolved at 0° and takes a partner at 15°. The phase wraps around at the edge of the map.'},
  ],
  steps:[
    {title:'Track the nuclei',try:'Play Turn back and then Trade partners. Tap the cloud.',notice:'The projected electron density follows the moving nuclei. Each coloured trail traces one nucleus. The detector holds the final reading.'},
    {title:'Look inside the cloud',try:'Open Electron cloud, drag to orbit and tap a point. Pause near 19 fs in Trade partners and raise 3D shell density to 0.20.',notice:'The probe finds the densest point along your viewing ray. A ring marks all equivalent points. Changing the visible surface can split a cloud into lobes without changing the atoms or their motion.'},
    {title:'Find a way through',try:'Open Energy surface. Tap near the saddle and then on the outer wall.',notice:'The axes give the two gaps. The inset enlarges the saddle. The amber line marks the energy limit. Compare the solid trajectory with the dashed archived path.'},
    {title:'Change only the phase',try:'Load One half-cycle apart, fork and switch one phase to 240° under More controls.',notice:'The central H can be moving toward or away from the projectile when it arrives. The phase changes how energy reaches the exchange motion.'},
    {title:'Pick a launch',try:'Open Outcomes. Raise H₂ vibration to 3 kcal/mol, tap a cell and choose Launch this shot. Try the next phase at the same impact energy.',notice:'Each cell records one preparation at two time steps. At zero vibration the phase has no effect, so the overview shows vibration levels at 0°. Launch starts a new calculation.'},
    {title:'Look for a delay',try:'Compare the two crossing times in Energy & links. Slow the link response or try the frozen control.',notice:'Changing the observer can delay the link crossing or remove it entirely. It cannot change the outgoing pair. Sound maps the left and right couplings to pitch.'},
  ],
  science:{
    principle:'The two gaps between three nuclei locate one point on an electronic energy surface. Its slope pushes the nuclei. Each shot evolves from the chosen velocities, so returning to the entrance and leaving by the other valley are both possible.',
    equations:[{
      tex:String.raw`[[mass|m_i]] [[acc|\ddot x_i]]=-[[gradient|\partial_{x_i}]] [[surface|V]]([[left|r_{12}]],[[right|r_{23}]])`,
      terms:{
        mass:['Atomic mass','m sub i','The isotope mass sets the response to a given force.','param'],
        acc:['Acceleration','x double dot','How quickly a nucleus changes velocity along the line.','state'],
        gradient:['Energy slope','partial by x sub i','Differentiate with respect to a nucleus while holding the others fixed.','op'],
        surface:['Potential energy','V','Electronic energy plus nuclear repulsion at the current geometry.','struct'],
        left:['Original pair','r one two','Distance between the two original hydrogen nuclei.','state'],
        right:['Incoming pair','r two three','Distance from the central hydrogen to the projectile.','state'],
      },note:'The force on the middle atom contains both slopes with opposite signs. The three forces sum to zero.',
    },{
      tex:String.raw`[[total|E]]=[[motion|\sum_i \tfrac{1}{2}m_i \dot x_i^2]]+[[potential|V]]`,
      terms:{
        total:['Total energy','E','Conserved in the continuous classical model with no driving. Numerical drift is measured at each substep.','state'],
        motion:['Kinetic energy','sum of one half m v squared','Both translation and vibration contribute.','state'],
        potential:['Potential energy','V','Zero is optimized H₂ plus a separated H atom in the same basis.','struct'],
      },note:'The incident energy alone need not equal the total. Launch occurs at finite separation. The observer supplies no work.',
    },{
      tex:String.raw`[[density|\rho(\mathbf r)]]=[[basis|\chi(\mathbf r)]]^{\mathsf T}[[matrix|P]]\,[[basis2|\chi(\mathbf r)]]`,
      terms:{
        density:['Local electron density','rho of r','Electrons per cubic Bohr radius at a point in three dimensions.','state'],
        basis:['Basis values','chi of r','The contracted Gaussian functions centred on the three nuclei, evaluated at this point.','struct'],
        matrix:['Density matrix','P','The spin-summed density matrix interpolated at the two current nuclear separations.','state'],
        basis2:['Basis values','chi of r','The same functions in a column vector. Both diagonal and cross terms contribute.','struct'],
      },note:'Electron cloud samples this local density. Collision integrates it along the line of sight, yielding electrons per square Bohr radius.',
    },linkEquation],
    method:'PRELIMINARY / EXPLORATORY · New simulations using the pinned LP-096 R1 three-electron unrestricted Hartree–Fock doublet in 6-31G(d,p). A symmetric bicubic surface uses 3,195 energy and gradient solves. The browser advances three collinear nuclei by velocity Verlet every 0.01 fs, optionally 0.005 fs. At 6.6 a₀ outgoing fragment separation it records the channel and holds the frame. The window ends at 72 fs. Electron cloud traces rays through the local density from interpolated orbital matrices. The 2D fallback displays the peak along each ray. Colour and marker sizes are illustrative. Two U(1) CliffordCLR links read electronic alignment on a separate adjustable clock.',
    sections:[
      ['Reading the Outcomes archive','Each of 15,826 distinct slider settings was run at 0.01 and 0.005 fs. At fixed isotope and positive vibration, the map spans 41 impact energies and 24 phases. Without vibration the target has no distinct phases. Its overview holds excited rows at 0°. Counts describe the displayed grid. Within each colour, brighter cells took longer. Magnified cells show the time in fs at the larger step. Tap a cell to select an archived preparation. Only its four launch settings transfer to the new live run.'],
      ['Where the detector stays silent','All resolved channels agreed across the two time steps. Two shots returned after the distances crossed twice. Small gold rings mark them on the map. The pink diamond marks the one unresolved shot. Its distances crossed four times at the larger step and twice at the smaller. Both runs reached 72 fs without a detector verdict.'],
    ],
    limits:'One classical Born–Oppenheimer surface omits bending, tunnelling, nuclear zero-point motion and electronic transitions. Spin contamination and missing correlation matter. The archived saddle is 17.88 kcal/mol above separated reactants versus its 9.61 quantum Monte Carlo comparison. The observed model outcomes give no reaction rate or experimental yield. The links have no force feedback. LP-096 passed 11 of 12 gates. The helium control failed G07. Those gates do not assess these new shots.',
    challenge:'At equal total energy, which phase-dependent outcomes survive halving the integration step, recomputing the electronic force directly and replacing this surface with a more accurate correlated one?',
    proofs:[proof(96,'continuous_corridor_rewiring_loop_and_saddle_law','Continuous links that strictly reverse their order must cross. The theorem also gives a conditional saddle result. It does not establish a reversal or certify the numerical trajectory.')],
    sources:[{label:'Electronic grid, density and direct force checks',url:'/data/genesis/collision.json'},
      {label:'Both time steps for all 15,826 shots · CSV',url:'/data/genesis/launches.csv'},
      {label:'Outcomes map and sweep provenance · JSON',url:'/data/genesis/launches.json'},reactionSource],
    links:[chemistryLink],
  },
  async prepare() {
    if (archive) return;
    const [data]=await Promise.all([readData('genesis/launches'),prepareFlight()]);
    archive=makeArchive(data);
  },
  prepareLabel:'Launch this shot',
  preparation:prepareSelection,
  init:p=>launch(surface,p),
  step:(s,p)=>tick(surface,s,p),
  stopWhen:s=>s.exit!==null,
  event(s,p,e) {
    if(e.id==='clear') s.probe=null;
    if(e.id!=='point') return;
    const kind=e.view;
    if(kind==='outcomes') s.probe={kind,...archive.pick(p,e)};
    else if(kind==='map') {
      const k=surface.data.knots, span=k.at(-1)-k[0];
      s.probe={kind,a:k[0]+e.x*span,b:k[0]+e.y*span};
    } else if(kind==='energy') s.probe={kind,index:Math.round(e.x*(s.history.length-1))};
    else if(kind==='volume') s.probe={kind,z:2*Z_MAX*(e.x-.5),r:R_MAX*e.y};
    else s.probe={kind,z:14*(e.x-.5),r:14*(e.y-.5)};
  },
  measure:reading,
  metrics:{
    time:['Time','fs',2,'Model time. One tick advances up to 0.12 fs. The detector holds the last reading.'],
    left:['Original pair','a₀',3,'Separation of the two original H nuclei.'],
    right:['Incoming pair','a₀',3,'Separation of the middle H and the incoming atom.'],
    exchange:['Exchange','',0,'1 for exchange, 0 for return. Blank until an outgoing fragment reaches the 6.6 a₀ detector.'],
    potential:['Potential',unit,4,'Electronic energy plus nuclear repulsion relative to optimized H₂ and the separated atom.'],
    kinetic:['Motion',unit,4,'Total nuclear kinetic energy in the centre-of-mass frame.'],
    total:['Total',unit,5,'Sum of potential and kinetic energy.'],
    drift:['Max |ΔE|',unit,7,'Largest absolute change in total energy over all integration substeps.'],
    margin:['Above saddle',unit,4,'Initial total energy minus the archived R1 saddle. A positive value alone cannot determine the outcome.'],
    peak:['Highest V',unit,4,'Highest potential energy actually visited so far.'],
    closest:['Closest approach','a₀',3,'Smallest gap so far between the middle and incoming nuclei.'],
    first:['Equal distances','fs',2,'First substep when the original pair is at least as far apart as the incoming pair.'],
    passes:['Distance crossings','',0,'Number of reversals of the ordering of the two gaps. These mark the grey lines in Energy & links.'],
    link:['Equal links','fs',2,'First substep when the incoming coupling matches or exceeds the original coupling.'],
    K1:['Original K','',4,'Living coupling of the initial pair. Frozen only in the control.'],
    K2:['Incoming K','',4,'Living coupling of the incoming pair. A positive 0.02 seed is available above the 2/3 threshold.'],
    c1:['Original c','',5,'Overlap-weighted leading singular value of the electronic density block for the original pair.'],
    c2:['Incoming c','',5,'Electronic alignment of the incoming pair. Both alignments use bilinear interpolation.'],
    spin:['Spin ⟨S²⟩','ℏ²',4,'A pure doublet gives 0.75. The unrestricted determinant can mix in other spin states.'],
    density:['Density probe','e/a₀²',5,'Projected electrons per square Bohr radius at a fixed point in the centre-of-mass frame.'],
    localDensity:['3D probe','e/a₀³',5,'Local density on a ring about the beam. Tapping selects the approximate maximum along a viewing ray, then holds its coordinates as the nuclei move.'],
    probeV:['Potential probe',unit,4,'Potential at a selected geometry or an earlier sample. Outside the grid this stays blank.'],
    archiveTime:['Archive time','fs',2,'Time at the selected archive cell with 0.01 fs steps. An unresolved shot shows the 72 fs window limit.'],
    archiveExchange:['Archive exchange','',0,'Archived cell only. 1 for exchange, 0 for return. Blank for unresolved shots or without a selection.'],
  },
  probe,
  rows(s) {
    return {columns:['Time fs','x1 a₀','x2 a₀','x3 a₀','r12 a₀','r23 a₀','V kcal/mol','T kcal/mol','E kcal/mol','c12','c23','K12','K23','Exit'],
      rows:s.history.map(({time,x,V,T,c1,c2,K1,K2},i)=>[time,...x,x[1]-x[0],x[2]-x[1],V,T,V+T,c1,c2,K1,K2,i===s.history.length-1?s.exit:null])};
  },
  sound:s=>s.exit?[]:linkTones(s.K1,s.K2),
  point:'Tap a cloud for density, the energy surface for a geometry or a trace for a past reading. Drag to orbit in Electron cloud. In Outcomes, tap an archived shot to select its launch settings.',
  renderer:canvas=>collisionRenderer(canvas,surface,density),
  cameraViews:['volume'],
  renderers:{volume:canvas=>volumeRenderer(canvas,local),outcomes:canvas=>outcomesRenderer(canvas,archive)},
};

export default [collision];
