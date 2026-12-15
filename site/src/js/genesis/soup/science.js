const source='LivingHotSoupDerrickVirialAndSolitonEmergence';
const model=[
  ['R_plus_bounds','The two responses','The positive joint response is bounded by one and by half the strength.'],
  ['chordal_bivector_eq_sin_add_antipodal_penalty','What the triangle sees','The squared area term contains a penalty that a sine-only construction misses.'],
  ['chordalBivectorPoly_breaks_antipodal_blindness','An opposite corner','A concrete choice of corners separates the two energy terms.'],
  ['chordalBivectorPoly_hasDerivAt_line','Which way to move','A derivative of the area term along a line. The numerical solver uses a chord representation and projects to tangent planes.'],
  ['discrete_torus_degree_energy_bound','A price for wrapping','A lower bound on energy under explicit admissibility and geometric hypotheses.'],
  ['discrete_u1_cube_vortex_closure','A vortex must leave again','With antisymmetric wrapped increments the signed circulation across a cube boundary cancels.'],
  ['coupled_graph_lyapunov_dissipation','An energy that can fall','The continuous system under the stated law dissipates energy. A finite step still needs its own check.']
].map(([name,title,note])=>({repo:'foundation',rev:'8991bf39354599224e3a1d93f606bccffdbddafa',
  file:'Foundation/Rung2_Matter_3D/'+source+'.lean',decl:'Foundation.Rung2.'+source+'.'+name,
  title,note,group:'The physical model'}));

const parts=[
  ['A fold through a tetrahedron',[
    ['interpolate_corners','Two ways to mix','Combine the raw corners in space or in time first. Both orders give the same vector.'],
    ['barycentric_margin','A floor for every point','A common projection floor survives convex interpolation over the corners.'],
    ['barycentric_positive','An open half space','Strict positivity at every corner survives interpolation.'],
    ['blend_margin','Move through time','Two endpoints on the same safe side stay there throughout the straight path.'],
    ['blend_nonzero','Avoid the origin','Positive projection prevents cancellation to zero.'],
    ['cell_nonzero','Check both sets of corners','One pole covering both sets protects every position and time inside this cell.'],
    ['cell_clearance','How far from zero?','Divide a projection floor by the pole length to get a lower bound on the raw norm.'],
    ['eight_corners','Test eight directions','The minimum over four original and four proposed corners is positive exactly when each passes.'],
    ['tetra_margin','The test used here','A positive minimum against the normalized sum proves the sum is usable and certifies clearance at all intermediate points.']
  ]],
  ['From local checks to the whole field',[
    ['mesh_nonzero','A cover of cells','Continuous raw fields with compatible local weights need only local witnesses.'],
    ['tetra_nonzero','Clear every tetrahedron','The eight-corner tests suffice together on a compatible cover.'],
    ['endpoint_nonzero','Safe endpoints','Both endpoint maps avoid the origin.'],
    ['sphere_homotopy','Stay on the sphere','Normalize after mixing. With clearance this is a continuous path of sphere maps.'],
    ['tetra_homotopy','A fold without a tear','Positive tetrahedral margins give a homotopy between normalized fields. This statement assumes a continuous and compatible spatial construction.'],
    ['fold_invariant','What is preserved?','Any specified observable known to be invariant under such homotopies agrees at both ends. The numerical degree reader is a separate calculation.'],
    ['invariant_along','Between the endpoints','That invariant has the same value throughout.'],
    ['perpendicular_pass','Two different directions','Perpendicular constant unit fields pass.'],
    ['antipodal_example','Opposite fields','Even homotopic constant fields can cancel everywhere on a straight path. Failing this test leaves the question open.']
  ]],
  ['The other kind of winding',[
    ['plaquette_integer','Count turns','Four principal angle increments around a square sum to a whole number of turns.'],
    ['plaquette_constant','No jumps','Continuous increments with quantized sum keep the same integer.'],
    ['plaquette_guard','Guard the branch cut','Keep each starting and proposed unwrapped edge strictly between minus pi and pi. The extra vertex turns cancel around the face.'],
    ['plaquette_winding','One integer through the fold','Taking the short turn at every vertex preserves the same circulation integer along the entire path if every edge passes.']
  ]]
];
const local=parts.flatMap(([group,rows])=>rows.map(([name,title,note])=>({
  repo:'genesis',file:'Homotopy.lean',decl:'Genesis.Homotopy.'+name,group,title,note
})));
const equations=[
  {tex:String.raw`[[c|c]] = \frac{[[u|u_i\cdot u_j]]+2[[q|q_i\cdot q_j]]}{3}`,
    terms:{
      c:['Joint alignment','c','The two agreements determine what happens to one shared link.','state'],
      u:['Two clock hands','u i dot u j','How closely two directions on a circle agree.','state'],
      q:['Two spins','q i dot q j','Agreement of unit vectors with four coordinates, weighted twice in the trace.','state']},
    note:'Every site carries a clock hand and a spin. They share the strength of the connection to a neighbour.'},
  {tex:String.raw`[[drift|\dot K]]=[[rate|\eta]]\left([[c|c]][[mix|R_+(K)]]-\frac{[[K|K]]}{3}\right)`,
    terms:{
      drift:['Link drift','K dot','Change of coupling strength per unit of settling time.','op'],
      rate:['Response speed','eta','One half in this run.','param'],
      c:['Joint alignment','c','Weighted agreement from the first equation.','state'],
      mix:['Joint response','R plus of K','One part circle response and two parts spin response, divided by three.','op'],
      K:['Link strength','K','A positive number on the edge. The damping uses a coordination parameter of six.','state']},
    note:'At a fixed time, each link feels the two directions it joins. The directions feel that link on the next step.'},
  {tex:String.raw`[[area|A^2]] = [[len| \|v\|^2\|w\|^2]]-[[dot|(v\cdot w)^2]]`,
    terms:{
      area:['Squared area','A squared','A corner carries a cost for changing spin in two independent directions.','state'],
      len:['Two chords','length of v squared times length of w squared','Differences to two neighbours along perpendicular lattice axes.','struct'],
      dot:['Shared part','v dot w squared','Subtract the contribution from parallel change. Two parallel chords enclose no area.','op']},
    note:'Each signed corner contributes one quarter of the area weight times this quantity. Set the weight to zero and rerun.'},
  {tex:String.raw`[[a|z_1]][[c|\cos\theta]]+[[b|z_2]][[e|e^{i\delta}]][[s|\sin\theta]]=0`,
    terms:{
      a:['First pair','z one','Use the first two coordinates of the spin as one complex number.','state'],
      b:['Second pair','z two','The other two coordinates make another.','state'],
      c:['First weight','cosine theta','Theta is half the selected latitude plus forty-five degrees.','param'],
      e:['Turn','e to the i delta','Delta is the chosen longitude. Turn the second pair by this angle.','op'],
      s:['Second weight','sine theta','For the other thread add a quarter turn to theta.','param']},
    note:'A thread follows the positions that solve both real equations at once. It is an inverse image of a direction on the Hopf sphere. Normalization preserves a homogeneous zero wherever the spin is defined.'},
  {tex:String.raw`[[margin|m]]=\min_{[[i|i]]}\langle [[pole|\hat w]],[[v|v_i]]\rangle >0`,
    terms:{
      margin:['Clearance','m','The smallest of eight projections. A positive value bounds the length of every raw intermediate vector below by m.','state'],
      i:['Corner index','i','Four corners before pooling and the same four after.','struct'],
      pole:['Pole','w hat','Normalize the sum of the eight directions. An unresolved pole fails the test.','op'],
      v:['Direction','v sub i','A spin, represented by a unit vector in four dimensions.','state']},
    note:'If all eight arrows point to the same side of a plane through zero, they cannot cancel. Check all tetrahedra. This protects the spin homotopy.'},
  {tex:String.raw`\left| [[d|d_{ij}]]+[[b|\beta_j]]-[[a|\beta_i]]\right|\lt [[pi|\pi]]`,
    terms:{
      d:['Original turn','d i j','Principal angle increment along one positive edge. Its own magnitude must also be strictly below pi.','state'],
      b:['End rotation','beta j','Short turn from old to new phase at the far vertex.','state'],
      a:['Start rotation','beta i','The corresponding turn at the near vertex.','state'],
      pi:['Half a circle','pi','The boundary where the short way around the circle can switch sides.','struct']},
    note:'If every edge passes, no turn crosses the cut. The extra rotations cancel around each square. That protects the circle winding on every face.'}
];

export const science={
  principle:'Can a disordered field leave behind a persistent twist? Each site carries a clock and a spin. Neighbours tend to agree. Changes in two independent directions cost area. That competition can hold a twist open.',
  method:'A periodic cube has 16 sites on each side. Unit circle vectors and four-coordinate spins relax along projected gradients. Each edge takes a midpoint step in log strength using the old alignments. A step that raises energy beyond tolerance is shortened. The first 40 displayed ticks advance one step each, then four each. The hold begins after step 440 and lasts 140 more. Step halving doubles both counts. Time is in solver units.',
  equations,proofs:[...local,...model],
  sections:[
    ['The gold and mint threads','Choose two opposite directions on a sphere. They select two families of spins. In each tetrahedron, find where real and imaginary parts vanish together. Join the segments by shared faces. A path leaving the box continues on the opposite side. For one compact pair only, sum signed crossings and divide by two. Three viewing directions must agree. Light along a strand is shading. Each thread traces a set of positions. Its motion need not follow a material object.'],
    ['The count beneath the image','A different calculation counts oriented preimages of three fixed spin targets on the three-sphere. We also reverse the cube diagonal. Rough starts can depend on this choice. The points and slices use an eleven-point volume estimate. Near cancellation it can be wildly inaccurate. Treat the early colours as texture. A degree alone cannot tell us how many stable objects survived.'],
    ['A fold is a proposal','Each block of eight sites can share normalized means for its hands and spins. One rule uses face tilt and loss of alignment with a halo of six neighbouring blocks. A different rule starts by pooling all blocks. It opens blocks that fail a spin test, a circle test, or both. Recheck until no more open. The comparison changes the proposal alone. Apply fold explicitly writes directions to the full grid, leaves all link strengths in place and resumes the fine dynamics.'],
    ['A local guarantee','The homotopy tests concern a single change of representation. They cannot guarantee the energy, the next step, or positions of individual spin threads. The code uses floating point and a positive guard of 10⁻⁸. It checks the standard mesh. The reverse diagonal is diagnostic. Comparing the number of vertex groups measures representation size only.'],
    ['Read the original trials','The archive used a thermal ramp followed by relaxation and a hold. A persistent unit core must meet spatial and resolution criteria at both inspections, with matching sign and position. Periodic runs also check stable net degree and an alternative diagonal. The browser reports that archived flag only for the corresponding unedited trajectory. A fresh start uses its own generator.'],
    ['Changing the clock','Compare a run with the half step control. Several of these disordered starts land in a different winding class. Agreement between two implementations at one step size is a weaker question than convergence. These finite lattice examples do not identify particles in nature.']
  ],
  limits:'A candidate field model in dimensionless units. The energy, initialization and rules are supplied. The topology checks concern a specified mesh and observable. They establish no lossless passage from a Planck lattice to an atom. The archived cohorts and the selected replay starts answer different questions.',
  challenge:'Try to keep every winding number while changing what survives another 140 steps. What additional quantity would you need to protect?',
  links:[{url:'/genesis/?scene=nuclei',label:'Several units of winding'},{url:'/genesis/?scene=microscope',label:'A wave inside a folded point'}],
  sources:[{url:'/data/genesis/soup.json',label:'EXP-LP-093 · initial conditions, selected checkpoints and all trial groups'},
    {url:'/data/genesis/soup-time.json',label:'Step refinement · independent C99 solves from the selected initial fields'},
    {url:'/data/genesis/soup.bin',label:'Exact starting fields · binary doubles'}]
};
