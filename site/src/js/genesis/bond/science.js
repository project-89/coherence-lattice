import {linkTheorem} from '../notation.js';
import {bondSource,linkEquation} from '../matter/chemistry.js';

const angle=['Electronic angle','alpha','Twice the angle of the real coefficient pair. Opposite coefficient pairs describe the same ray.','state'];
const mean=['Centre energy','m','Mean of the two diagonal entries, including nuclear repulsion.','struct'];
const split=['Half difference','a','Half the difference of the g squared and u squared energies.','struct'];
const mix=['Mixing term','b','The off-diagonal interaction between the two configurations. Its sign depends on the orbital convention.','struct'];
const amp=['Half the splitting','capital A','The length of the two Hamiltonian coefficients a and b. This is half the energy gap inside the even sector.','struct'];
const chord=['Distance on the dial','d','Straight line distance between the two unit tips. The dial has radius one.','state'];
const force=['Trial force','F','Outward radial force. Positive means a push towards a longer bond.','state'];

const equations=[
  {tex:String.raw`[[E|E]]= [[mean|m]]+[[a|a]]\cos [[ang|\alpha]]+[[b|b]]\sin [[ang|\alpha]]`,
    terms:{E:['Pair energy','E','Electronic expectation and nuclear repulsion at this geometry in hartree.','state'],mean,a:split,b:mix,ang:angle},
    note:'A single hand gives the energy anywhere on the dial. A pair of real amplitudes at angle θ becomes a hand at twice that angle. Try reflecting the hand across the horizontal axis.'},
  {tex:String.raw`[[velocity|\dot\alpha]]=[[link|K]]\sin([[target|\varphi]]-[[ang|\alpha]])`,
    terms:{ang:angle,velocity:['Turning rate','alpha dot','The rate of turn per unit of electronic settling time.','state'],
      link:['Living link','K','A positive response strength that changes as the hand aligns.','param'],
      target:['Lower energy direction','phi','The unit vector opposite (a, b). Its angle changes as the nuclei move.','struct']},
    note:'The gold hand moves towards the green ring. The torque vanishes directly opposite it, too. The calculation detects that case and holds the nuclei.'},
  {...linkEquation,terms:{...linkEquation.terms,coherence:['Ray fidelity','c','Squared overlap with the ground ray. This is one minus a quarter of the squared chord.','state']},
    note:'A choice of physical solver. Here the alignment supplied to the circular coherence learning rule is the squared overlap. It sets the speed of settling, with no extra bond energy.'},
  {tex:String.raw`[[loss|E-E_*]]=\tfrac12 [[A|A]][[d|d]]^2`,
    terms:{loss:['Energy above the floor','E minus E star','Difference from the analytic minimum in this sector at the same separation.','state'],A:amp,d:chord},
    note:'Halving the tip distance divides the energy error by four at the same geometry.'},
  {tex:String.raw`[[force|F]]= -[[mean|m^\prime]]-[[a|a^\prime]]\cos [[ang|\alpha]]-[[b|b^\prime]]\sin [[ang|\alpha]]`,
    terms:{force,ang:angle,mean:['Centre slope','m prime','Derivative of the mean energy with respect to separation R.','struct'],
      a:['Slope of the half difference','a prime','Change of a with R, including the changing overlap.','struct'],
      b:['Slope of the mixing term','b prime','Change of b with R, including the changing overlap.','struct']},
    note:'Differentiate while holding the hand fixed. At the lowest energy, the angular derivative vanishes and this gives the slope of the minimum with its sign reversed.'},
  {tex:String.raw`[[error|\,|F-F_*|\,]]\le [[length|\sqrt{(a^\prime)^2+(b^\prime)^2}]]\,[[d|d]]`,
    terms:{error:['Force error','absolute value of F minus F star','Difference in radial force at this geometry relative to the analytic minimum.','state'],
      length:['Slope length','square root of a prime squared plus b prime squared','Length of the two changing coefficients. Multiply by the chord for the local force bound.','op'],d:chord},
    note:'Halving the distance only halves this bound. A hand close enough for the energy can still pull the wrong way.'}
];

const topics=[
  ['The folded state',[
    ['orthonormal_products','Two shapes with unit length','The product overlap becomes an ordinary dot product in the even basis when the atomic overlap has magnitude below one.'],
    ['even_span','Which states fit on the dial?','Two products span the entire real sector unchanged by exchanging both centres.'],
    ['block_invariant','When the sector stays closed','A Hamiltonian that commutes with centre exchange preserves this sector.'],
    ['double_angle','One hand is enough','An ordinary symmetric two by two expectation on a real unit vector reduces to a single double angle.'],
    ['normalized_target','A direction to follow','A nonzero splitting fixes a unique opposite direction.'],
    ['ray_fidelity','The dial measures overlap','Squared overlap of the real coefficient rays is a function of the chord alone.']
  ]],
  ['The force on the nuclei',[
    ['energy_excess','The square of the error','At a fixed geometry the energy excess is half the splitting radius times the squared chord.'],
    ['ground_state','A unique low point','With a positive radius the circle minimum is unique.'],
    ['stationary_ground','An actual eigenvector','There is a real unit coefficient pair representing the target that solves the eigenvalue equation.'],
    ['ground_derivative','Differentiate the lower energy','For differentiable matrix terms and positive splitting, the moving minimum has this derivative.'],
    ['force_error','A local error bound','The squared force error is bounded by the squared slope length times squared chord.'],
    ['force_margin','A decision that survives folding','A strict margin wider than the error bound protects a threshold decision at this geometry.']
  ]],
  ['A hand that settles',[
    ['half_angle','Unroll the short arc','The signed half-angle coordinate gives the angular deficit away from the antipode.'],
    ['antipode_guard','A false resting place','A stationary hand can point exactly away from the goal.'],
    ['reciprocal_chart','Near the far side','An equivalent reciprocal expression avoids a subtraction near the antipode.'],
    ['relaxation_flow','One piece of the turn','With fixed goal and gain, exponential contraction in the half-angle coordinate gives the sine law.'],
    ['relaxation_step','One strict improvement','A positive piece decreases the deficit for nonzero finite error.'],
    ['living_history','Let the link change','A sequence of positive pieces can vary its gain at every step. The target here stays fixed.']
  ]]
];
export const science={
  principle:'In a small model of two hydrogen atoms, every allowed real electronic state in one symmetry sector fits on a circle. Turn the hand and you change both the electron density and the force on the nuclei.',
  equations,
  method:'One normalized STO-3G orbital on each centre. Add or subtract the two orbitals and normalize with their current overlap. Both electrons can occupy the sum g or the difference u. In the real even singlet sector, these two configurations form an orthonormal basis. At each separation the browser contracts the Gaussian integrals and their derivatives. The even matrix has diagonal entries m + a and m − a and off-diagonal entry b. The two other symmetry sectors are checked separately.',
  sections:[
    ['Why the hand can drive a bond','The sine torque follows the downhill direction of the electronic energy with its amplitude divided out. It uses the two matrix coefficients at each new geometry. The minimum is available analytically here. That gives us an independent reference for the angular relaxation. The hand supplies the force in both tested policies. The exact option uses the analytic minimum directly.'],
    ['Two clocks','The first 36 ticks show the initial relaxation with the nuclei held. Each piece takes 0.2 units of artificial settling time at the current gain. We integrate the sine law exactly for that piece, then advance the coupling with two RK4 substeps using the new overlap. Each subsequent tick attempts 0.04 fs of nuclear velocity Verlet motion. At each new separation the old hand is the starting point. A failed check holds the last accepted nuclear position. A hand at the antipode needs an intervention.'],
    ['What to check','A and B share the same numerical energy tolerance in hartree. A also requires the local force bound to clear the corresponding tolerance in hartree per bohr. B records both the bound and the actual force error without enforcing either. Count every accepted force once. The second trajectory uses the analytic lower-state force at its own coordinates with the same nuclear step. Their separation measures accumulated error. The local bound alone cannot bound the whole path.'],
    ['Reading the light','The glow is a logarithmic slice of electron density through the nuclei. Contours follow density, and the textured light is illustrative. Arrows point with the trial force and saturate in length. The scale widens at large separations. In Error history, the upper plot follows both nuclear trajectories. The lower logarithmic plot shows local force error in gold, the bound in blue and the chosen limit in coral. Values below 10⁻¹⁰ share the floor.'],
    ['Where the calculation stops','We restrict separation to 0.65 through 10 bohr. We hold when any competing sector comes within 10⁻⁷ hartree of the ground state. This is a conservative diagnostic. Different spin sectors can be close without mixing. A carried signal can set the initial electronic hand from its first sample. This convention has no physical calibration.']
  ],
  proofs:[...topics.flatMap(([group,rows])=>rows.map(([name,title,note])=>({
    decl:'Genesis.Bond.'+name,title,note,group,file:'Bond.lean',repo:'genesis'
  }))),{...linkTheorem,group:'A hand that settles'}],
  sources:[{label:'Gaussian basis, mass and unit conventions',url:'/data/genesis/molecule.json'},bondSource],
  links:[{label:'The one-electron molecular ion',url:'/physics/chemistry/'},{label:'Take this dial into a reaction',url:'/genesis/?scene=compass'},{label:'The three-electron collision',url:'/genesis/?scene=molecule'}],
  limits:'The exact reduction is conditional on the two-orbital basis, real coefficients and symmetry. The Coulomb Hamiltonian, electron statistics, masses and orbital functions are inputs. This calculation does not derive them from a Planck lattice. The settling clock is an algorithm for finding a stationary electronic state. The nuclei are classical. A stronger fixed gain can settle in fewer steps. The analytic two-state answer costs less than following the hand.',
  challenge:'Run both stopping tests, halve the nuclear step, then tighten the electronic tolerance. Which change reduces the separation from the analytic trajectory? Compare equal and stronger fixed links before crediting adaptation.'
};
