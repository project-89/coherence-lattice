import {linkEquation,bondSource} from '../matter/chemistry.js';
import {linkTheorem} from '../notation.js';

const trial=['Current energy','mu','Electronic expectation in the current normalized state. Nuclear repulsion is added separately.','state'];
const A=['Energy operator','capital A','Hamiltonian after using the overlap matrix to make ordinary Euclidean lengths meaningful.','struct'];
const y=['Electronic direction','y','Nine real coordinates of length one. The ray represents the state, so reversing all signs changes no observable.','state'];
const defect=['Residual size','s','Length of the part of Ay that points away from the current direction. A small length alone can also indicate an excited state.','state'];
const gap=['Required separation','delta','The chosen isolation margin, 0.01 hartree. The test must cover all directions perpendicular to y.','param'];
const low=['Lowest energy','lambda','Smallest eigenvalue of the same finite electronic problem. Used here in the guarantee.','struct'];
const equations=[
  {tex:String.raw`[[A|A]]=[[B|L^{-1}]] [[H|H]] [[BT|L^{-\mathsf T}]]`,
    terms:{A,B:['Undo overlap','L inverse','The orbital products overlap. Their metric G factors as L times L transpose.','op'],
      H:['Electronic matrix','H','Integrals between nine allowed configurations, without nuclear repulsion.','struct'],
      BT:['Back to coefficients','L inverse transpose','Converts y to coefficients c in the original overlapping basis.','op']},
    note:'Normalize in the new coordinates. Then ordinary lengths and angles describe the metric of the electronic problem.'},
  {tex:String.raw`[[s|s]]=\|[[A|A]] [[y|y]]-[[mu|\mu]][[y|y]]\|`,
    terms:{s:defect,A,y,mu:trial},
    note:'The negative residual gives a second direction perpendicular to the first. They span a plane where the energy can decrease.'},
  {tex:String.raw`[[E|E(\beta)]]=[[m|m]]+[[a|a]]\cos [[b|2\beta]]-[[s|s]]\sin [[b|2\beta]]`,
    terms:{s:defect,E:['Energy in one plane','E of beta','The energy as a unit direction turns in the current plane.','state'],
      m:['Centre','m','Average energy of the two axes.','struct'],a:['Half difference','a','Half the energy of the starting axis minus half the energy of the tangent axis.','struct'],
      b:['Dial angle','two beta','Twice the angle turned by the electronic coefficients. A half-turn in the coefficients brings the hand all the way around.','state']},
    note:'One hydrogen dial reappears. Turn the hand partway towards the low point. Build another plane at the new direction.'},
  {tex:String.raw`[[speed|\dot\alpha]]=[[K|K]]\sin([[goal|\varphi]]-[[alpha|\alpha]])`,
    terms:{speed:['Turning speed','alpha dot','Rate per unit of numerical settling time.','state'],
      K:['Gain','K','Positive strength of the aligning pull for this turn.','param'],
      goal:['Lower direction','phi','The dial direction opposite the two varying energy coefficients.','struct'],
      alpha:['Electronic hand','alpha','The doubling of the coefficient angle beta. Each plane starts from angle zero.','state']},
    note:'A held-gain piece lasts 1.25 settling units. A separate physical clock for the nuclei advances only after the checks pass.'},
  {...linkEquation,terms:{...linkEquation.terms,coherence:['Agreement in this plane','c','Squared overlap with the lowest ray of the current two-dimensional problem after turning.','state']},
    note:'Between turns a living coupling responds to agreement in the current plane. A fixed gain is available as a control.'},
  {tex:String.raw`[[form|\langle z,Az\rangle]]\ge([[mu|\mu]]+[[delta|\delta]])[[norm|\|z\|^2]]`,
    terms:{mu:trial,delta:gap,
      form:['Energy off the chosen direction','inner product of z with A z','Test every vector z perpendicular to the current ray y, including directions missing from the last plane.','op'],
      norm:['Squared length','norm of z squared','Normalization factor for a vector of any length.','state']},
    note:'A wrong stationary direction can have zero residual. Looking through the rest of the space catches a lower state.'},
  {tex:String.raw`0\le [[mu|\mu]]-[[low|\lambda]]\le \frac{[[s|s]]^2}{[[delta|\delta]]}`,
    terms:{mu:trial,low,s:defect,delta:gap},
    note:'Once the isolation check holds, the bound on the energy shrinks as the square of the residual.'},
  {tex:String.raw`[[f|\left|\Delta F\right|]]\le (2\sqrt{2}\,[[M|M]]+[[N|N]][[s|s]])\frac{[[s|s]]}{[[delta|\delta]]}`,
    terms:{s:defect,delta:gap,f:['Force error','absolute value of delta F','Error of one Cartesian component relative to the lowest state at the same geometry.','state'],
      M:['Slope bound','capital M','Frobenius norm of the transformed Hamiltonian derivative plus absolute mu times the corresponding overlap derivative norm.','struct'],
      N:['Overlap bound','capital N','Frobenius norm of the overlap derivative in the current orthonormal frame.','struct']},
    note:'This bound can fall much more slowly than the energy bound. The careful release checks every component before it lets the atoms move.'}
];

const topics=[
  ['Can the atoms move?',[
    ['budget_release','Permission to take a step','For symmetric data, normalized directions and a positive margin, passing both thresholds and the isolation test suffices for a local bound on the energy and all six forces. The theorem makes no convergence assumption.'],
    ['checked_index','What did we accept?','A reported candidate is inside the budget and has passed both tests.'],
    ['budget_withhold','Hold a failed step','If no index within the budget meets all conditions, the search yields no candidate.']
  ]],
  ['One dial at a time',[
    ['tangent_entries','Choose a turning plane','When the residual is nonzero, its negative normalized direction supplies a perpendicular axis with a downhill slope.'],
    ['rayleigh_plane','The hand returns','On the chosen plane, the electronic energy has the same double-angle form as the two-level hydrogen dial.']
  ]],
  ['Check the other directions',[
    ['expanded_test','Open the matrix calculation','The rank updates used by the solver give the projected operator in real arithmetic.'],
    ['projection_geometry','Remove the chosen direction','Project away a unit vector and account for the remaining length.'],
    ['projected_form','The full quadratic test','Separate the complement test from a positive contribution along the ray.'],
    ['projected_psd','At the threshold','Positive semidefiniteness matches the weak complement bound.'],
    ['projected_spd','Above the threshold','Positive definiteness matches strict separation on nonzero perpendicular vectors.'],
    ['guard_from_spd','When the test suffices','Together with symmetry, normalization, the energy and positive margin, this implies the guard.'],
    ['mode_exists','Find a mode','A finite symmetric operator has a normalized mode no higher than the trial energy, with its sign oriented towards the trial ray.'],
    ['positive_overlap','Do the rays meet?','The mode cannot be orthogonal to the trial direction under the guard.'],
    ['shifted_form','Remove an eigencomponent','Expand the quadratic form after taking away a multiple of an eigenvector.'],
    ['complement_order','Order the remaining directions','A lower bound on the trial complement transfers to the mode complement.'],
    ['rayleigh_floor','Identify the floor','The isolated ray attains the global minimum in this finite problem.'],
    ['guarded_stationary','Reject false stillness','Zero residual becomes meaningful after the rest of the space has passed the guard.']
  ]],
  ['Measure distance from a solution',[
    ['residual_orthogonal','A tangent direction','The residual is perpendicular to a normalized trial ray at its Rayleigh energy.'],
    ['residual_identities','Separate the errors','Resolve a mode along and across the trial direction.'],
    ['scaled_angle','A weighted angular error','Control the part of the mode perpendicular to the trial direction.'],
    ['residual_angle','Read the angle','Divide the residual size by the positive separation margin.'],
    ['state_error','Bound the full distance','Use the consistent choice of sign to control the distance between unit vectors.'],
    ['quadratic_gap','Keep the extra term','A stronger inequality retains the unknown energy excess inside the product.'],
    ['temple_bound','A quadratic energy budget','Control energy excess using only residual size and margin.']
  ]],
  ['Release the nuclei',[
    ['quadratic_change','Change the state','Bound how far a bilinear observable can move between unit vectors.'],
    ['whitened_coordinates','Change to an orthonormal frame','An exact invertible factor of the metric carries the quadratic forms and the generalized eigenproblem into the new frame and back.'],
    ['fixed_ray_force','Differentiate the trial energy','Holding the original coefficient direction fixed, a normalized quotient gives the transformed partial derivative including the nuclear term.'],
    ['force_split','Account for the moving basis','Separate the change of direction from the change in energy that multiplies the overlap slope.'],
    ['force_bound','Bound one force','Use the state and energy estimates together with bounds on both forms.'],
    ['frobenius_formula','Read a matrix norm','Write the squared Frobenius norm as a sum over the entries.'],
    ['frobenius_bound','A computable ceiling','The Frobenius norm supplies the bilinear bound for finite matrices.'],
    ['moving_form','Combine the two slopes','Use the triangle inequality to avoid relying on cancellation.'],
    ['coordinate_formula','Read the component budget','Expand the radius in terms of two Frobenius norms, the residual size, energy and isolation margin.'],
    ['coordinate_force','Test a Cartesian component','The finite formula uses derivative matrices and a common nuclear slope at this geometry.'],
    ['all_coordinates','Include all six directions','The largest component budget covers each x and y force on each nucleus.']
  ]]
];

export const science={
  principle:'The compass explores nine dimensions by turning in one plane at a time. The approximate direction supplies the electron density and forces. The other directions still matter when we check whether to trust a turn.',
  equations,
  method:'Use the same three-centre integrals, moving metric and detector as Three electrons. In an orthonormal frame take the electronic direction and its negative normalized residual as two axes. Solve the sine law for one piece in that plane. Update the strength by four Runge–Kutta substeps of the circular coupling rule. Iterate, then check isolation with a Cholesky test on the entire projected matrix. A nonpositive or tiny pivot withholds the step.',
  sections:[
    ['Reading the glass','A filled area gives the weight of one coordinate. Warm and cool mark the two signs. All nine weights sum to one. Reversing all signs gives the same physical state. These are coordinates in a moving Cholesky frame. They are neither atom populations nor nine separate electrons. The dial makes one turn in 72 fs with motion enabled. Dashed marks the nearest pair, solid marks a confirmed exit. Each petal controls the amplitude of a sine tone.'],
    ['One step to the next','Carry the coefficient direction into the new orbital basis as an initial guess. Normalize again there. This is numerical continuation. An electron in a real molecule need not follow these intermediate turns. Forget once replaces only the next guess with the launch direction and preserves the current coupling.'],
    ['Where the force comes from','At a fixed coefficient direction, differentiate the normalized energy with the changing metric. Include nuclear repulsion. A changing coefficient direction would contribute a separate residual term. Here we bound the error of the partial force against the stationary one at each geometry. Verlet uses four 0.030 fs substeps per displayed tick or eight at half the step.'],
    ['A difficult shot','PRELIMINARY / EXPLORATORY. We searched near the transition from exchange to return and chose an offset of 0.988 bohr for contrast. Both time steps give exchange with the force check and return on energy alone. The full solver and independent finite differences predict exchange. At 0.8 both stopping rules predict exchange. At 1.0 both predict return. These examples do not estimate how often the shortcut fails.'],
    ['Read the control','The optional full three-electron calculation sees accepted positions only. It reports component errors without setting any force or stopping threshold. The initial separation and final isolated pair test always use the separate hydrogen solver. Reusing the guess saves turns on the selected shot. Fixing the gain at 1.25 also beats the live gain in turn count. Neither result establishes a general speed advantage.']
  ],
  proofs:[...topics.flatMap(([group,rows])=>rows.map(([name,title,note])=>({
    decl:'Genesis.Compass.'+name,title,note,group,file:'Compass.lean',repo:'genesis'
  }))),{...linkTheorem,group:'A changing gain'}],
  sources:[{label:'Orbitals, masses and units',url:'/data/genesis/molecule.json'},
    {label:'Independent flight at the boundary',url:'/data/genesis/compass-reference.json'},bondSource],
  links:[{label:'A clock and one bond',url:'/genesis/?scene=bond-clock'},
    {label:'Diagonalize at this aim',url:'/genesis/?scene=molecule&impact=0.988&tick=388'}],
  limits:'The Coulomb model, orbital functions, masses and spin rules are inputs. This tiny basis overestimates the barrier. The proof applies at one geometry with exact inputs. It cannot certify floating-point arithmetic, global trajectory error, a reaction rate, or a derivation of chemistry from a lattice. The release threshold is an educational choice. A direct solve may cost less.',
  challenge:'Find an aim where the force agrees to the requested precision at every accepted step and the product still changes on halving the time step. What would it take to bound the outcome itself?'
};
