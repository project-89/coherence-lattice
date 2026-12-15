import {fields,sample,archive,atomProof,archived,duration} from './fields.js';
import {renderer} from './volume.js';
import {settling,checkpoint,target} from './settling.js';

const choices=[
  ['Li32','Lithium · exclusion'],['Li32shared','Lithium · share one state'],
  ['H24','H · fixed control'],['He24live','He · adaptive'],['He24','He · fixed control'],
  ['Li24live','Li · adaptive'],['Li24','Li · fixed control'],
  ['Li24prior','Li · earlier solver, stopped at 70']
];

export const exclusion={
  id:'exclusion',title:'The third electron',
  question:'Where does the third electron go?',
  lead:'Watch a cloud settle. Switch from exclusion to sharing one state. What disappears?',
  kind:'replay',rate:20,end:duration,prepare:fields,renderer,camera:true,
  views:[['cut','Cutaway'],['slice','Signed slice'],['density','Probability'],['settling','Settling test']],
  renderers:{settling},beat:checkpoint,
  metricOrder:{settling:['res','step','radius','budget','ratio','energy','minK']},
  controls:[
    {id:'run',label:'Atomic run',value:'Li32',options:choices,
      help:'The first two runs compare exchange rules on a 32³ fixed grid. The rest use 24³. Both current 24³ lithium runs allow up to 450 iterations. The earlier version has a different operator and budget.'},
    {id:'core',label:'Show inner orbital',value:false,help:'Choose the lowest occupied alpha orbital. With just one, both views coincide.'},
    {id:'plane',label:'Slice depth',min:-6,max:6,step:.1,value:0,unit:' bohr',help:'Move the cut through the field. Probability integrates the whole box.'},
    {id:'ring',label:'Mean radius',value:true,advanced:true,help:'The dashed circle marks the average distance from the nucleus, in projection.'},
    {id:'brightness',label:'Exposure',min:.3,max:6,step:.1,value:2.1,advanced:true,help:'Brightness compresses the range so the faint outer lobe is visible. Raw readings stay the same.'}
  ],
  init:()=>({t:0}),step(s){s.t++;},
  metrics:{
    radius:['Mean radius','bohr',3,'Probability-weighted distance of this alpha orbital from the centre.'],
    energy:['Energy','Ha',6,'Total electronic energy of this trial state, in hartrees.'],
    node:['Radial nodes','',0,'Measured sign changes at the final observation. The radial test omits tiny values below two percent of peak.'],
    step:['Accepted steps','',0,'The solver iteration in this frame. Time on the player indexes selected observations.'],
    res:['Residual','',9,'How large the projected gradient is. The stopping target is below one millionth.'],
    budget:['Iteration limit','',0,'Maximum number of solver iterations. A check for convergence can end an iteration without taking another step.'],
    ratio:['Distance to target','×',3,'Residual divided by the stopping threshold. Below one passes.'],
    gap:['Grid gap','Ha',5,'At the last fixed fermionic frame only. Energy above the earlier LP-095 nonrelativistic reference calculation.'],
    minK:['Smallest link','',7,'Equilibrium dielectric coupling at the given observation. Constant in the fixed controls.'],
    l2:['Display error','',5,'L² amplitude error due to packing the signed field. Calculated readings use full precision.']
  },
  measure(s,p){
    const {run,frame,orb,node,end}=sample(s,p);
    const gap=end&&!run.living&&!run.shared?frame.energy-archive.refinement[run.atom].lp095_nr_ref_Ha:null;
    return {radius:orb.radius,energy:frame.energy,node,step:frame.iteration,res:frame.residual,
      gap,minK:frame.kMin,l2:orb.l2_error,budget:run.budget,ratio:frame.residual/target};
  },
  probe(s,p){
    const {run,frame,end,node,index}=sample(s,p);
    const mark=run.historical?'Earlier operator':run.living?'Adaptive':run.shared?'Shared orbital control':'Fixed control';
    const suffix=end?(frame.residual>=1e-6?'Iteration cap · target missed':node?'One radial sign change':'No radial sign change'):'Solving';
    return `${mark} · ${run.grid}³ · α${index+1} · step ${frame.iteration} · ${suffix}`;
  },
  rows(){
    return {columns:['atom','grid','spacing_bohr','fixed_fermi_E_Ha','LP095_reference_Ha','gap_Ha','residual'],
      rows:Object.entries(archive.refinement).flatMap(([k,x])=>x.rows.map(r=>[k,r.N_grid,r.a,r.E_tot,x.lp095_nr_ref_Ha,r.err_vs_lp095_nr_Ha,r.res]))};
  },
  sound(s,p) {
    const {orb,frame}=sample(s,p);
    return [{hz:110+195/(.5+orb.radius),level:.36},{hz:330+Math.min(260,frame.residual*40),level:.13}];
  },
  steps:[
    {title:'Let the fog settle',try:'Play to the end. Switch to Signed slice. Gold and blue are the two signs of a real wave.',notice:'See the dark gap around the centre? Moving out from the nucleus, the wave passes through zero. The dashed ring is its mean radius.'},
    {title:'Make room',try:'In lithium, toggle Show inner orbital. Then compare with Share one state.',notice:'The lower orbital has no radial node. In the shared control all three occupy one compact orbital. With exclusion, two electrons have the same spin and need different spatial states.'},
    {title:'Read the fine print',try:'Choose Li · adaptive and open Settling test. Compare 70 updates with the end.',notice:'At 70 updates the slope is still 968 times the allowed value. The corrected solver reaches its target in 161 accepted steps. A familiar shape can appear much earlier.'}
  ],
  presets:[
    {title:'Switch off exclusion',params:{run:'Li32shared'},try:'Compare the final cloud with ordinary lithium on the same grid.',notice:'The shared control changes the allowed states. The energy falls, and the diffuse outer lobe disappears.'},
    {title:'A moving dielectric',params:{run:'He24live'},try:'Compare with the fixed helium control.',notice:'The smooth adaptive correction is small. Read the shift in energy beside the much larger grid error.'},
    {title:'Has it really settled?',params:{run:'Li24live'},view:'settling',pause:true,try:'Stop the corrected lithium run at 70. Look at the cloud. Continue to the end.',notice:'The energy barely changes after step 70, but the slope still needs to drop about a thousandfold to pass.'},
    {title:'The original miss',params:{run:'Li24prior'},view:'settling',try:'Look for the last pink dot. Then try Has it really settled?',notice:'An earlier operator and a smaller iteration budget both changed in the revision. Compare 70 updates within the revised calculation to isolate the benefit of continuing.'}
  ],
  science:{
    principle:'In the lithium model, two electrons share the innermost spatial orbital with opposite spins. A third needs another place. The solver starts with noise and a broad envelope. It receives the spin counts and the exchange rule. We can see which shape it finds.',
    equations:[
      {tex:String.raw`[[many|\Psi]]=[[det|\det]]\big([[wave|\phi_i(x_j)]]\big)`,
        terms:{
          many:['Joint amplitude','psi','An antisymmetric wave for all the electrons together, in a determinant convention.','state'],
          det:['Determinant','determinant','Exchanging two columns reverses the sign. Repeating the same spin orbital makes the determinant zero.','op'],
          wave:['One spin orbital','phi sub i of x sub j','The amplitude of orbital i evaluated at the position and spin of electron j.','struct']
        },note:'Shown up to normalization. Opposite-spin states can share a spatial shape. An unsigned positive transfer operator alone cannot supply this minus sign under the hypotheses in Module 97.'},
      {tex:String.raw`[[radius|\langle r\rangle]]=[[cell|a^3]][[sum|\sum_i]][[dist|r_i]][[p|\,|\phi_i|^2]]`,
        terms:{
          radius:['Mean radius','mean r','The dashed circle visualises this distance.','state'],
          cell:['Voxel volume','a cubed','The volume of one cubic grid cell.','param'],
          sum:['Add the voxels','sum over i','Add the contribution of every grid site.','op'],
          dist:['Distance','r sub i','How far this voxel lies from the centre in bohr.','struct'],
          p:['Probability density','modulus of phi sub i squared','The square of a single normalized orbital at voxel i. Its sign drops out.','state']
        },note:'The two signs in the cutaway are relative phases. Probability uses squared amplitude. Listen for a higher tone as the selected orbital contracts.'},
      {tex:String.raw`[[sym|G_{\mathrm{sym}}]] = [[avg|\tfrac12]] \left( [[g|G]] + [[back|G^{\mathsf T}]] \right)`,
        terms:{
          sym:['Reciprocal response','G symmetric','The charge response used in the corrected direct and exchange terms. It gives the same influence when source and destination swap.','struct'],
          avg:['Average','one half','Give the two directions equal weight on the uniform grid.','op'],
          g:['Forward response','G','The original linear map from charge on this grid to electric potential. Its open boundary term can distinguish the two directions.','state'],
          back:['Reverse response','G transpose','Exchange the row and column indices. Think of putting the source where the probe was.','struct']
        },note:'On this real uniform grid, differentiating a quadratic self-energy uses the symmetric part of the map. The adaptive correction uses a separate field and its adjoint derivative.'},
      {tex:String.raw`[[slope|\left\|P_X F(X)\right\|]] [[below|\lt]] [[goal|10^{-6}]]`,
        terms:{
          slope:['Remaining slope','norm of P sub X applied to F of X','Size of the Fock update after projection onto directions allowed by the orbital constraints. Both spin sectors enter the measured grid norm.','state'],
          below:['Below','less than','Equality would still miss this stopping rule.','op'],
          goal:['Tolerance','ten to the minus six','One millionth. Try reading the slope at the old limit and at the end of the revised calculation.','param']
        },note:'A small projected slope is a stationarity test on the chosen grid. A different grid or starting point can give a different answer.'}
    ],
    method:'PRELIMINARY / EXPLORATORY · EXP-LP-097B1. Replayed the corrected finite-box Hartree–Fock solver from its recorded source and seeds. Both adaptive and fixed 24³ controls have a limit of 450 iterations. Each frame samples an accepted iterate or the initial state. The timeline spaces observations evenly, with more near the start. Both lithium exchange controls use fixed couplings. The adaptive runs use the smooth reference-subtracted correction. Orbital views show one canonical alpha-spin field, with the largest-magnitude voxel made positive. Display brightness is relative to each field. Signed 8-bit square-root coding and interpolation are display choices. Open the data table for the separate fixed-grid refinement sweep.',
    limits:'The Hamiltonian, charges, spin populations, antisymmetry and effective physics enter as assumptions. Given a Slater state and the stated symmetries, Lean recovers the earlier energy functional. The origin of fermionic exchange is open. Solver iterations are not real atomic time. The first lithium calculation missed its slope target. The revised runs meet it. The 32³ lithium energy still differs from the earlier continuum calculation by about 1.75 Ha.',
    sections:[
      ['Looking past the picture','The slope measures how far the orbital update still wants to move along the allowed surface. The vertical scale is logarithmic. Each line down means one hundred times less slope. Dots mark actual observations. Connecting lines guide the eye.'],
      ['Why repeat lithium?','In the first version, two positions could disagree about their electric influence on each other. The revised calculation averages the operator with its transpose and checks the energy derivative. It also gives both arms the same maximum number of steps.'],
      ['Two changes, two questions','The earlier adaptive solver ended at 70 updates with residual 0.000936. At 70 the revised solver also misses, at 0.000968. Letting that revised solver continue brings the residual under one millionth. Comparing only the two final answers would confound the change in operator with extra time.']
    ],
    challenge:'At finer grids and tighter tolerances, does an adaptive shift survive finite-volume and resolution errors?',
    sources:[archived,{label:'Signed fields · int8, 3.46 MB',url:'/data/genesis/atomic.bin'}],
    proofs:[
      atomProof('unsigned_transfer_ground_state_is_bosonic','For strictly positive, permutation-covariant transfer with the stated maximal eigenvalue condition, the top eigenvector is symmetric.'),
      atomProof('slaterDet_antisym_pauli_and_unitary_cov','Exchange, repeated assignments and a change of orbital frame in the determinant construction.'),
      atomProof('slater_condon_recovers_module95_electronicEnergy','An exact identity for an orthonormal Slater frame with Hermitian, exchange-symmetric interactions.')
    ],
    links:[{label:'The cloud at 70 updates',url:'/genesis/?scene=exclusion&run=Li24live&view=settling&tick=132'},{label:'Inspect the field obstruction',url:'/genesis/?scene=flux'},{label:'Open the atomic observatory',url:'/genesis/?scene=atoms'}]
  }
};
