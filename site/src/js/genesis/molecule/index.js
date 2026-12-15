import {readData} from '../matter/physics.js';
import {bondSource,chemistryLink,linkEquation,reactionSource} from '../matter/chemistry.js';
import {densityAt} from './electronic.js';
import {angular,kinetic,launch,makeModel,potential,tick,TICKS} from './motion.js';
import {REACH} from './field.js';
import {fieldRenderer,pairNames,verdict} from './render.js';
import {panelRenderer} from './panels.js';

let model;
const kcal='kcal/mol';
const selection=(s,kind)=>s.probe?.kind===kind?s.probe.index:null;
const channel=s=>s.exit==='exchange'?1:s.exit==='return'?0:null;
function measure(s) {
  const {f}=s,T=kinetic(s),V=potential(s);
  const q=s.probe;
  let density=null,change=null;
  if(q?.plane) {
    density=densityAt(model.terms,s.x,f.P,q.x,q.y);
    const difference=f.P.map((v,i)=>i%4===0?v-1:v);
    change=densityAt(model.terms,s.x,difference,q.x,q.y);
  }
  const root=selection(s,'root'),entry=selection(s,'matrix'),sample=selection(s,'history');
  return {time:s.time,exchange:channel(s),gap:f.gap*1000,solves:s.solves,
    potential:V,kinetic:T,total:V+T,drift:s.drift,L:angular(s),angularDrift:s.angularDrift,
    angle:s.angle,binding:s.binding,ab:f.r[0],ac:f.r[1],bc:f.r[2],closest:s.closest,
    minGap:s.minGap*1000,electronic:f.energy,repulsion:f.nuclear,electrons:f.count,
    spin:f.spin,residual:f.residual,cAB:f.alignment[0],cAC:f.alignment[1],cBC:f.alignment[2],
    KAB:s.K[0],KAC:s.K[1],KBC:s.K[2],density,change,
    selectedRoot:root==null?null:(f.levels[root]-f.levels[0])*1000,
    coefficient:entry==null?null:f.P[entry],sampleTime:sample==null?null:s.history[sample].time};
}

function probe(s,p) {
  const q=s.probe;
  if(q?.plane) {
    const {density,change}=measure(s);
    return 'Molecular plane at ('+q.x.toFixed(2)+', '+q.y.toFixed(2)+') a₀. Density '+
      density.toFixed(5)+' e/a₀³, change '+change.toFixed(5)+' e/a₀³ relative to three isolated atoms.';
  }
  if(q?.kind==='matrix') {
    const ij='ABC'[Math.floor(q.index/3)]+'ABC'[q.index%3];
    return 'P '+ij+' is '+s.f.P[q.index].toFixed(6)+'. The basis overlaps. The electron count uses Tr(P S).';
  }
  if(q?.kind==='root')return 'Root '+(q.index+1)+' lies '+measure(s).selectedRoot.toFixed(3)+
    ' mEh above the lowest state at the current geometry.';
  if(q?.kind==='history') {
    const r=s.history[q.index];
    return r.time.toFixed(3)+' fs. Potential '+r.V.toFixed(4)+', motion '+r.T.toFixed(4)+
      ' kcal/mol. AB, AC and BC couplings '+r.K.map(x=>x.toFixed(3)).join(', ')+'.';
  }
  if(s.exit==='gap')return 'Stopped before a force update. The next gap was '+(s.tried.gap*1000).toFixed(3)+
    ' mEh, below the 10 mEh guard. No channel assigned.';
  if(s.partner!=null)return verdict(s)+'. The separated pair is bound by '+s.binding.toFixed(2)+
    ' kcal/mol in the isolated pair check. The free atom departs at '+s.angle.toFixed(1)+'°.';
  if(s.exit)return verdict(s)+'. The last accepted geometry is held. No channel assigned.';
  return 'A and B start together. C is the incoming '+(p.isotope==='D'?'deuterium':'tagged hydrogen')+
    '. Tap the cloud to probe the molecular plane.'+(p.frozen?' Frozen links are the baseline control.':'');
}

const common={incident:30,impact:.8};
const anglePair={incident:35,impact:1,orientation:20};
const vibrationShot={incident:22,impact:.5,vibration:5,phase:180};

const molecule={
  id:'molecule',title:'Three electrons',question:'Can a glancing hit trade a partner?',
  lead:'Aim an atom at H₂. At every step the browser solves for three electrons, then moves the nuclei under their forces.',
  kind:'model',accent:'#8dead5',rate:34,end:TICKS,
  controls:[
    {id:'incident',label:'Impact energy',min:6,max:120,step:.5,value:30,unit:kcal,restart:true,
      help:'Kinetic energy of relative translation. The highest settings deliberately stress the single-surface approximation.'},
    {id:'impact',label:'Impact parameter',min:-3,max:3,step:.001,value:.8,unit:'a₀',restart:true,
      help:'Signed offset of C from the target centre perpendicular to its incoming velocity. The initial centre separation stays at 6.6 a₀.'},
    {id:'vibration',label:'H₂ vibration',min:0,max:24,step:.5,value:0,unit:kcal,restart:true,
      help:'Internal energy above the starting geometry. Launch phase divides it between stretch velocity and displacement.'},
    {id:'orientation',label:'Target angle',min:-90,max:90,step:5,value:0,unit:'°',advanced:true,restart:true,
      help:'Turn the A to B axis in the molecular plane. At zero B faces the incoming atom. At 90° the target is side-on.'},
    {id:'phase',label:'Launch phase',min:0,max:360,step:15,value:0,unit:'°',advanced:true,restart:true,
      help:'0° stretches, 90° starts extended, 180° contracts and 270° starts compressed. Only active with vibration.'},
    {id:'isotope',label:'Incoming C',options:[['D','D · deuterium'],['H','H · tagged hydrogen']],value:'D',advanced:true,restart:true,
      help:'The projectile mass changes. Its closing speed adjusts to keep impact energy fixed. All charges stay the same.'},
    {id:'level',label:'Density shell',min:.015,max:.24,step:.005,value:.055,unit:'e/a₀³',advanced:true,
      help:'Highlight this local density on the 3D cloud. The 2D fallback contours the peak density on each ray.'},
    {id:'forces',label:'Show nuclear forces',value:false,advanced:true,
      help:'In Encounter, arrows show the projected forces at 4 a₀ of arrow length per Eh/a₀. With this off, the first frame shows launch velocities times 3 fs.'},
    {id:'response',label:'Link response',min:2,max:24,step:1,value:12,unit:'τ/fs',advanced:true,
      help:'Illustrative relaxation clock for three CliffordCLR observers. It supplies no force.'},
    {id:'frozen',label:'Freeze links · control',value:false,advanced:true,
      help:'Hold the current three couplings. Compare trajectories, electronic density and energy with active links.'},
    {id:'fine',label:'Halve the time step',value:false,advanced:true,restart:true,
      help:'Switch from 0.030 to 0.015 fs and solve the electronic problem twice as often per tick. Check the energy drift.'},
  ],
  views:[['flight','Encounter'],['density','Density change'],['states','Electronic states'],['energy','Energy'],['links','Living links']],
  cameraViews:['flight'],
  actions:[{id:'clear',label:'Clear probe',help:'Release the selected coordinate, root, coefficient or earlier sample.'}],
  presets:[
    {title:'A glancing exchange',params:common,view:'flight',try:'Follow mint C through the encounter. Switch on the force arrows.',notice:'At an offset of 0.8 a₀, C leaves with B. A travels away alone.'},
    {title:'A little wider',params:{...common,impact:1},view:'flight',try:'Compare with A glancing exchange at the same impact energy.',notice:'An offset of 1.0 a₀ leaves A and B together. A change of 0.2 a₀ changed the channel in these two shots.'},
    {title:'Tilt the target',params:anglePair,view:'flight',try:'Fork and turn one target from +20° to −20°.',notice:'At +20° B tilts toward the projectile’s path and exchanges. At −20° B tilts away and the original pair leaves together.'},
    {title:'A moving target',params:vibrationShot,view:'density',try:'Fork and switch the incoming isotope in one arm to H.',notice:'At this phase D exchanges while the lighter tagged H leaves alone. The isotope changes the approach time.'},
    {title:'The other partner',params:{incident:100,impact:-1.2,orientation:80},view:'flight',try:'Track A, then inspect all three couplings.',notice:'C leaves with A. Confining three nuclei to a line could exclude this route.'},
    {title:'A narrowing gap',params:{incident:120,impact:0,orientation:90,vibration:24},view:'states',try:'Follow the second root. Repeat with the smaller step.',notice:'Both resolutions stop before a trial geometry with a gap below 10 mEh. The force on one isolated state becomes questionable. No verdict is assigned.'},
    {title:'A frozen witness',params:{...common,frozen:true},view:'links',try:'Turn the frozen control off or compare with A glancing exchange.',notice:'The control erases link adaptation while the electronic calculation and nuclear trajectory agree.'},
  ],
  steps:[
    {title:'Aim above the centre',try:'Play A glancing exchange. Drag to orbit and use the wheel or pinch to zoom.',notice:'The three letters track identities. The coloured trails show recent motion with dots 1.2 fs apart. Changing the camera leaves the calculation untouched.'},
    {title:'Measure a moving cloud',try:'Pause near 17 fs. Open Density change and tap between B and C.',notice:'The colour compares the molecular plane with three isolated atoms at the same positions. Cyan shows gain, amber shows loss. Measure follows a fixed point as the atoms move.'},
    {title:'Open the calculation',try:'In Electronic states tap a bar, then a square of P.',notice:'The bars are all nine energy roots relative to the lowest at this geometry. The matrix describes the one-electron density in overlapping orbitals. Its diagonal alone does not count the electrons.'},
    {title:'Test the observer',try:'Open Living links. Compare with A frozen witness.',notice:'The top curves show the instantaneous electronic alignments. The bottom curves are the three responding couplings. Freezing the observers cannot hold two atoms together.'},
    {title:'Ask when to stop',try:'Compare both time steps in Energy, then try A narrowing gap.',notice:'Halving the step tests integration error. A small electronic gap challenges the assumed single surface even if energy drift is small.'},
  ],
  science:{
    principle:'At each nuclear geometry, all nine allowed determinants in one spin sector mix to give the lowest electronic energy in three orbitals. Its slope, including the moving basis and nuclear repulsion, sets the force on each nucleus.',
    equations:[{
      tex:String.raw`[[matrix|H]] [[state|c]]=[[energy|E]] [[metric|G]] [[state2|c]]`,
      terms:{
        matrix:['Electronic Hamiltonian','H','One-electron kinetic and attraction terms plus electron repulsion in the determinant basis.','struct'],
        state:['Electronic coefficients','c','The lowest-energy normalized combination of determinants.','state'],
        energy:['Electronic energy','E','The lowest root, before adding nuclear repulsion.','state'],
        metric:['Overlap metric','G','Determinants made from orbitals on different nuclei overlap. Their inner products form this matrix.','struct'],
        state2:['Electronic coefficients','c','The same coefficient vector as on the left.','state'],
      },note:'Select a root in Electronic states. All energies there use the current lowest root as zero.'},
    {tex:String.raw`[[force|F_i]]=-[[vector|c^{\mathsf T}]]([[diff|\partial_i]][[ham|H]]-[[energy|E]][[metric|\partial_i G]])[[vector2|c]]-[[repulsion|\partial_i V_{nn}]]`,
      terms:{
        force:['Nuclear force','F sub i','Force along one nuclear coordinate.','state'],
        vector:['Normalized bra','c transpose','The real coefficient row normalized in the determinant metric.','state'],
        diff:['Coordinate derivative','partial i','Differentiate all integrals in one nuclear direction.','op'],
        ham:['Hamiltonian','H','The electronic energy matrix at the current nuclear positions.','struct'],
        energy:['Electronic energy','E','The eigenvalue of the normalized ground state.','state'],
        metric:['Moving basis','partial i G','The overlap changes when the nuclei carry the orbitals with them. Omitting this term gives an incorrect force.','op'],
        vector2:['Normalized ket','c','The column of electronic coefficients.','state'],
        repulsion:['Nuclear repulsion derivative','partial i V n n','The slope of the repulsion of the three unit charges.','op'],
      },note:'Differentiating a simple generalized eigenvalue gives this expression. At a degeneracy the selected derivative need not be unique.'},
    linkEquation],
    method:'PRELIMINARY / EXPLORATORY · Three unit charges with classical planar motion and three electrons in three-dimensional space. One STO-3G 1s contraction per centre. The browser evaluates all Gaussian integrals, diagonalizes the full nine-determinant block with two spin-up and one spin-down electron, and differentiates the lowest root at each geometry. No stored trajectory or fitted energy surface drives the nuclei. Velocity Verlet uses four 0.030 fs steps per tick, or eight at half step.',
    sections:[
      ['Reading the cloud','The illuminated shell traces local electron density. Its colour shifts toward cyan with accumulation and amber with depletion. Marker sizes and lighting are illustrative. The 2D fallback shows a peak along each ray. Density change subtracts isolated 1s densities on the molecular plane. Taps intersect that plane, including in the 3D view. An edge-on plane is difficult to sample.'],
      ['Reading the electronics','P is the spin-summed one-body density matrix. Each pair uses half the positive difference between occupations of normalized even and odd combinations, weighted by 2s/(1+s²) for overlap s. The link equation reads those three signals separately. A seed of 0.02 above the 2/3 threshold avoids an absorbing zero. The clocks and links never feed back into the electronic or nuclear calculation.'],
      ['What counts as an exit','The free atom must recede at least 6.6 a₀ from the nearest pair’s centre of mass and lie at least 5 a₀ from each member. A fresh isolated-pair solve plus relative kinetic energy must give a bound pair. Distances below 0.75 or above 13 a₀, a failed solve, a gap below 10 mEh or the 72 fs limit leave the encounter unclassified. These cutoffs are numerical choices.'],
      ['Checks on the small basis','All 18 singlet and 18 triplet H₂ energies agree with LP-096 to within 9 × 10⁻¹⁵ hartree. A separate occupation-space calculation with pinned C99 integrals checks 28 three-centre geometries. At the 27 without tied roots, the largest force discrepancy against five-point differences was below 3 × 10⁻¹¹ Eh/a₀. The independent calculation also repeated both glancing shots with numerical forces. The saved coordinates agreed within 5 × 10⁻¹⁰ a₀. These are implementation checks.'],
    ],
    limits:'Full configuration interaction is exact only inside the stated finite basis and spin sector, up to numerical error. The symmetric collinear saddle here is 20.57 kcal/mol above separated reactants. The LP-096 archive quotes a 9.61 kcal/mol quantum Monte Carlo comparison. Classical nuclei and one Born–Oppenheimer surface omit tunnelling, zero-point motion and electronic transitions. The simple gap guard cannot certify adiabaticity. Single shots supply no experimental yields or rates. LP-096 passed 11 of 12 gates. The helium control failed G07. Those gates never assessed this browser implementation.',
    challenge:'At what offset does the outgoing pair change if the basis gains polarization functions and a second electronic surface participates?',
    proofs:[
      ['project_eigen','Project an eigenpair','A generalized eigenvector equation can be tested against any fixed vector.'],
      ['form_swap','Symmetry of a real matrix','For a symmetric matrix the two vectors in its bilinear form can exchange places.'],
      ['form_derivative','Differentiate the projection','Given derivatives of the matrix entries and the right vector, differentiate the finite sum with the left vector held fixed.'],
      ['eigenvalue_derivative','Differentiate the electronic energy','Assume a nearby eigenpair, differentiable matrix entries and coefficients, and symmetry and metric normalization at the point. Then the energy derivative includes the changing overlap. The theorem does not supply a smooth branch.'],
      ['nuclear_force','Include nuclear repulsion','On that branch, adding differentiable repulsion gives the stated force component. The proof leaves the gap cutoff, solver accuracy and browser implementation open.'],
      ['overlap_example','When the overlap matters','With a constant scalar Hamiltonian and overlap t², a normalized eigenpair has energy slope −2 at t = 1. Keeping only the Hamiltonian derivative gives zero.'],
      ['packed_weights','Count the lower triangle','A real symmetric quadratic form counts each off-diagonal term twice when stored by its lower triangle.'],
      ['repulsion_derivative','Differentiate Coulomb repulsion','For two unit charges at positive squared separation q, differentiate the inverse square root of q.'],
      ['pair_component','From a distance slope to a force','If a pair contribution has a derivative in squared separation, the force component is minus twice that slope times the coordinate difference.'],
      ['pair_balance','Balance force and torque','For a shared scalar slope, the opposite planar forces of one pair have zero total force and torque. Finite-step conservation still needs numerical checks.'],
    ].map(([name,title,note])=>({decl:'Genesis.Molecule.'+name,repo:'genesis',file:'Molecule.lean',title,note,group:'Forces in a moving basis'})),
    sources:[{label:'Three Gaussian primitives, masses and units',url:'/data/genesis/molecule.json'},
      {label:'Independent three-centre checks',url:'/data/genesis/molecule-checks.json'},
      {label:'Glancing shots with independent numerical forces',url:'/data/genesis/molecule-flight.json'},bondSource,reactionSource],
    links:[{label:'Let a turning hand supply the force',url:'/genesis/?scene=compass'},chemistryLink],
  },
  async prepare() {
    if(!model)model=makeModel(await readData('genesis/molecule'));
  },
  init:p=>launch(model,p),
  step:(s,p)=>tick(model,s,p),
  stopWhen:s=>s.exit!==null,
  event(s,p,e) {
    if(e.id==='clear')s.probe=null;
    if(e.id!=='point')return;
    if(e.view==='states')s.probe={kind:e.y<.5?'root':'matrix',index:Math.round(e.x*8)};
    else if(e.view==='links'||e.view==='energy')s.probe={kind:'history',index:Math.round(e.x*(s.history.length-1))};
    else s.probe={kind:'plane',plane:true,x:(e.x-.5)*2*REACH,y:(e.y-.5)*2*REACH};
  },
  measure,
  metrics:{
    time:['Time','fs',3,'Time at the last accepted geometry.'],
    exchange:['Exchange','',0,'1 for AC or BC, 0 for AB. Blank while in flight or if no verdict is reached.'],
    gap:['Electronic gap','mEh',3,'Difference between the two lowest roots in this spin sector.'],
    solves:['Electronic solves','',0,'Three-centre Hamiltonians solved, including launch preparation and any rejected small-gap step.'],
    potential:['Potential',kcal,5,'Electronic energy plus nuclear repulsion relative to optimized H₂ and separated H.'],
    kinetic:['Motion',kcal,5,'Classical kinetic energy of the three nuclei.'],
    total:['Total',kcal,6,'Potential plus nuclear kinetic energy.'],
    drift:['Peak |ΔE|',kcal,7,'Maximum absolute change of total energy at accepted substeps.'],
    L:['Angular momentum','u a₀²/fs',6,'Out-of-plane component about the centre of mass.'],
    angularDrift:['Peak |ΔL|','u a₀²/fs',14,'Largest absolute change of angular momentum.'],
    angle:['Exit angle','°',2,'Direction of the outgoing free atom relative to the pair. Zero follows the incoming beam. Positive angles point toward positive transverse offset.'],
    binding:['Pair binding',kcal,3,'Below separated atoms after including internal motion at detection.'],
    ab:['AB','a₀',4,'Original pair separation.'],ac:['AC','a₀',4,'First H to projectile.'],bc:['BC','a₀',4,'Second H to projectile.'],
    closest:['Closest pair','a₀',4,'Shortest distance at any accepted geometry.'],
    minGap:['Smallest gap','mEh',3,'Smallest tested gap in flight, including a rejected step.'],
    electronic:['Electronic energy','Eh',8,'Lowest root before nuclear repulsion.'],
    repulsion:['Nuclear repulsion','Eh',8,'Sum of the three inverse distances in atomic units.'],
    electrons:['Electron count','',9,'Trace of P times the atomic orbital overlap matrix.'],
    spin:['Spin ⟨S²⟩','ℏ²',7,'A pure doublet gives 0.75. The spin projection sector also contains a quartet.'],
    residual:['Eigenpair error','Eh',14,'Largest component of Hc − EGc in the determinant basis.'],
    ...Object.fromEntries(['c','K'].flatMap(key=>pairNames.map(pair=>[key+pair,[key+' · '+pair,'',5,
      key==='c'?'Overlap-weighted even–odd population contrast.':'CliffordCLR observer. The frozen setting is a control.']]))),
    density:['Plane density','e/a₀³',6,'Local density at a fixed laboratory point in the molecular plane.'],
    change:['Density change','e/a₀³',6,'Local gain or loss from three isolated atoms at these positions.'],
    selectedRoot:['Selected root','mEh',4,'Energy above the lowest root. Sorted by energy at each geometry.'],
    coefficient:['P element','',6,'Selected coefficient of the one-electron density matrix.'],
    sampleTime:['Earlier sample','fs',3,'Selected time in the recorded trace.'],
  },
  probe,
  point:'Drag Encounter to orbit. Tap a cloud to sample the molecular plane. In Electronic states tap a bar or square. Tap a trace to inspect an earlier frame.',
  rows:s=>({columns:['Time fs','Ax a₀','Ay a₀','Bx a₀','By a₀','Cx a₀','Cy a₀','V kcal/mol','T kcal/mol',
    'Total kcal/mol','Peak drift kcal/mol','Gap Eh','cAB','cAC','cBC','KAB','KAC','KBC','Result','Pair'],
    rows:s.history.map(({time,x,V,T,drift,gap,c,K},i)=>[time,...x,V,T,V+T,drift,gap,...c,...K,
      i===s.history.length-1?s.exit:null,i===s.history.length-1?pairNames[s.partner]??null:null])}),
  sound:s=>s.exit?[]:s.K.map((k,i)=>({hz:[164.81,220,246.94][i]*2**(k/2),level:.28,pan:(i-1)*.7})),
  renderer:canvas=>fieldRenderer(canvas,model,true),
  renderers:{density:canvas=>fieldRenderer(canvas,model,false),states:panelRenderer,energy:panelRenderer,links:panelRenderer},
};
export default [molecule];
