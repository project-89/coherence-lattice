import {scaleProof} from '../notation.js';
const tex=String.raw;

export const science={
  principle:'A smooth wave can disappear too quickly when each block moves as a solid piece. Give the links inside each block their share of the bend. How much of the original motion returns?',
  equations:[
    {
      tex:tex`[[order|R_A]]\,[[mean|U_A]] = \frac{1}{[[count|b^3]]}[[sum|\sum_{i\in A}]] [[site|u_i]]`,
      terms:{
        order:['Block order','R sub A','Length of the mean hand, from zero for complete cancellation to one for identical directions.','state'],
        mean:['Block direction','U sub A','Unit hand in the direction of the mean, defined when its length is positive. Each fold starts here.','state'],
        count:['Sites in a cube','b cubed','A block four sites wide has 64 hands and 16 links crossing each face.','struct'],
        sum:['Gather the hands','sum over i in A','Add their Cartesian vectors. Two nearly aligned hands on opposite sides of the angle cut still reinforce one another.','op'],
        site:['Fine hand','u sub i','A unit rotor at one site. The live solver keeps all rotors on the same circle, including in the spin test.','state']
      },
      note:'The fine run gives a fresh mean for scoring. Each fold keeps its own initial order and moves its own direction until you explicitly refold.'
    },
    {
      tex:tex`[[drift|\dot K_e]]=[[gain|\eta]]\left([[align|c_e]]\,[[response|R_G(K_e)]]-\frac{2[[strength|K_e]]}{[[degree|r]]}\right)`,
      terms:{
        drift:['Changing link','K dot sub e','How fast the stiffness on a single bond changes under CliffordCLR. The frozen control sets this to zero everywhere.','state'],
        gain:['Response speed','eta','One half per model time. This scale is shared by all three runs.','param'],
        align:['Neighbour agreement','c sub e','Fine sites use the dot product of their hands. The series fold estimates the face angle by multiplying the shortest block angle by G divided by the face stiffness.','state'],
        response:['Group response','R sub G of K sub e','The modified Bessel ratio I₁(K)/I₀(K) for U(1) or I₂(2K)/I₁(2K) for SU(2). This function differs from the length of a block mean.','op'],
        strength:['Local stiffness','K sub e','A single bond strength, or the average over a face. Summing the face links inside the nonlinear response would change the rule.','state'],
        degree:['Coordination','r','Each site in the periodic cube has six neighbours, so r equals six.','struct']
      },
      note:'The folds multiply face agreement by the two stored orders. The rigid fold uses the entire angular gap. In the series fold, interior links evolve with the square of their block’s stored order.'
    },
    {
      tex:tex`\frac{1}{[[series|G]]}=\frac{[[inner|b-1]]}{[[bulk|K_{\rm int}]]}+\frac{1}{[[face|\bar K]]}`,
      terms:{
        series:['Series stiffness','G','The effective stiffness from one centre to the next. It minimizes quadratic chain energy for a prescribed total phase difference.','state'],
        inner:['Internal links','b minus one','One centre-to-centre path spans b links. All but one lie inside the two blocks.','struct'],
        bulk:['Interior stiffness','K internal','One positive stiffness for the chain interior. The simulator uses the harmonic mean of the two neighbouring internal strengths.','state'],
        face:['Face stiffness','K bar','Intensive stiffness of one crossing link, estimated from the mean across the face at folding time.','state']
      },
      note:'For b ≥ 1 and positive strengths, the unique minimum shares each phase drop in proportion to inverse stiffness. Equal links give G = K/b. A rigid block assigns the whole drop to the crossing link.'
    },
    {
      tex:tex`[[turn|\dot\theta_A]]=[[sum|\sum_{B\sim A}]] \frac{[[path|G_{AB}]]}{[[size|b]]}\,[[pull|\sin(\theta_B-\theta_A)]]`,
      terms:{
        turn:['Turn of a block','theta dot sub A','Instantaneous angular speed of the representative. There is no imposed travelling speed in this relaxation test.','state'],
        sum:['Neighbouring blocks','sum over B adjacent to A','Follow the positive and negative directions of all three axes. Opposite faces of the cube wrap around.','struct'],
        path:['Neighbour connection','G sub A B','The series fold uses the whole path. The rigid fold uses the face stiffness alone.','state'],
        size:['Face to volume','b','There are b² links on each face and b³ sites to move, giving the factor one over b.','struct'],
        pull:['Tangential pull','sine of theta B minus theta A','Project the neighbouring unit hand onto the tangent at A. Reverse the direction and the pull changes sign.','op']
      },
      note:'Setting b to one and using the actual bond recovers the fine angular law. All three fields move on the same model clock.'
    },
    {
      tex:tex`[[factor|S_b(k)]]=\left(\frac{[[top|\sin(bk/2)]]}{[[bottom|b\sin(k/2)]]}\right)^2`,
      terms:{
        factor:['Discrete attenuation','S sub b of k','The series-to-fine decay rate ratio for the linearized uniform medium. It lies between zero and one.','op'],
        top:['One block step','sine of b k over two','A wave has m whole periods across the cube, giving k = 2πm/32. One block step spans b sites.','struct'],
        bottom:['One fine step','b times sine of k over two','This comparison requires a nonzero sine of half the wave number.','struct']
      },
      note:'With equal positive strengths and infinitesimal angles, the rigid ratio is b times this factor. The series ratio still falls short of one for a resolved wave of finite wavelength. These predictions concern linear rates.'
    },
    {
      tex:tex`[[rate|\widehat\lambda]]=-\frac{1}{[[time|t]]}[[log|\log]]\!\left(\frac{[[mode|a(t)]]}{[[start|a(0)]]}\right)`,
      terms:{
        rate:['Observed decay rate','lambda hat','The constant exponential decay rate that would give the observed amplitude change over this interval.','state'],
        time:['Model time','t','One tick advances 0.02 model units. Playback speed has no effect on this time step.','param'],
        log:['Natural logarithm','log','Converts repeated multiplication of an amplitude into an additive change.','op'],
        mode:['Remaining wave','a of t','Project the angles on the original cosine sampled at the centres of sites or blocks.','state'],
        start:['Launch amplitude','a of zero','Each run divides by its own initial projection. This removes the initial averaging loss from the rate comparison.','state']
      },
      note:'Compare each fitted rate with the fitted fine rate. We withhold ratios for mixed or undersampled inputs, and when the fit loses its positive numerical signal.'
    },
    {
      tex:tex`[[loss|D_A^2]]=2(1-[[order|R_A]])+[[order|R_A]]\,[[gap|\lVert U_A-V_A\rVert^2]]`,
      terms:{
        loss:['Reconstruction loss','D sub A squared','Mean squared straight-line distance from fine hands in the block to its single proposed unit hand V.','state'],
        order:['Current fine order','R sub A','Twice the missing order is the unavoidable loss of even the best single unit hand.','state'],
        gap:['Directional error','squared length of U A minus V A','Additional cost from facing the wrong way. If the mean vanishes, the direction has no effect on the total.','op']
      },
      note:'Expand the squared distances and average to get this identity. The loss chart takes a square root after averaging over all blocks. The separate phase gaps use shortest angles in radians.'
    }
  ],
  method:'PRELIMINARY / EXPLORATORY. EXP-LP-092 D2 uses a periodic 32³ lattice with a cosine along x. The aligned positive equilibrium initializes every bond. A projected midpoint step of 0.02 normalizes both stages. The spin option stays on a great circle of the unit 3-sphere. Identical transverse rows share one calculation until a turn expands all three cubes. The full cube interpolates the Bessel series with a cubic on a 1/4096 grid. No seed noise is added. For one wave at 0.12 radians with living links, the D2 check compares both measured ratios with the archived experiment at its original endpoint. An incoming signal replaces the wave with 32 fine angles repeated across both transverse directions. Sending a signal takes the selected fine row and its order.',
  limits:'The linear rate calculation assumes uniform positive links and a small perturbation. A nonlinear wave or a local turn can violate those assumptions. The screen shows a phase slice of a dissipative model. A crest flattens in place. Refold borrows the current fine state and starts both comparisons again. Neither a small gap between block means nor a successful numerical replay guarantees recovery of hidden structure or a chain of physical scales.',
  challenge:'Can you find a wave for which the rigid fold matches the mean more closely, yet both folds erase substantial detail? Hold the launch and block size fixed when you compare the two errors.',
  proofs:[
    scaleProof('kirchhoff_series_conductance_variational_and_dispersion_law','For b ≥ 1 and positive interior and face stiffness, the quadratic chain has a unique minimizing drop allocation. Equal strengths give the two linear dispersion ratios for sin(k/2) ≠ 0.'),
    scaleProof('block_dispersion_identities','For a nonempty finite set of unit hands with positive mean length R, their mean squared distance to the normalized mean is 2(1 − R).')
  ],
  sources:[{label:'EXP-LP-092 · all six D2 waves and provenance',url:'/data/genesis/scale.json'}],
  links:[{label:'Inspect the boundary of a fold',url:'/genesis/?scene=handoff'},
    {label:'Test a link after a jolt',url:'/genesis/?scene=healing'}]
};
