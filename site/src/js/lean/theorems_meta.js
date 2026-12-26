/**
 * Curated KaTeX formulas, plain-English summaries, exhibit back-links,
 * 6-stage Story Spine metadata, and Lean 4 syntax highlighting helpers
 * for the Foundation Lean 4 Explorer.
 */

export const STORY_STAGES = [
  {
    id: 'spine',
    step: 'Stage 1',
    title: 'Mother Spine Primitives',
    stat: 'Mother Spine',
    summary: 'Minimal energy and phase-drift laws on circles, graphs, and Lie groups from 3 standard axioms.',
    view: 'dag',
    group: 'Rung0_Substrate',
    keystoneFilter: 'lohe',
    focusDecl: 'Foundation.Rung0.motherEnergy_u1_eq_kuramoto',
    moduleHint: 'Foundation.Rung0_Substrate.MotherPrimitive',
  },
  {
    id: 'oscillators',
    step: 'Stage 2',
    title: 'Oscillator & Coherence Laws',
    stat: 'Rooted theorems',
    summary: 'Kuramoto gradient ascent, Bessel monotonicity R₀(K) = I₁/I₀, CLR, and symmetry cancellation.',
    view: 'keystone',
    group: 'Rung0_Substrate',
    keystoneFilter: 'lohe',
    focusDecl: 'Foundation.Rung0.kuramoto_hasGradientAt',
    moduleHint: 'Foundation.Rung0_Substrate.Kuramoto',
  },
  {
    id: 'manifold',
    step: 'Stage 3',
    title: 'Platonic Rotation & Zero-NN Manifold',
    stat: 'Rung-0 & Acoustic/BCI',
    summary: 'Exact Procrustes SVD optimality, InfoNCE = Nematic Lohe identity, Coherence Capital, FoldCore, and causal prefix repulsion.',
    view: 'keystone',
    group: 'Rung0_Substrate',
    keystoneFilter: 'manifold',
    focusDecl: 'Foundation.Rung0.PlatonicProcrustes.orthogonal_procrustes_optimal',
    moduleHint: 'Foundation.Rung0_Substrate.PlatonicProcrustes',
  },
  {
    id: 'living_mind',
    step: 'Stage 4',
    title: 'Living Mind & GoC Architecture',
    stat: 'Waves 7–26 unified',
    summary: '2T/Q24 non-Abelian obstructions, delayed-credit bounds, binding contraction, GoC invariance laws, and dK/dt ≠ 0 plasticity.',
    view: 'keystone',
    group: 'Rung0_Substrate',
    keystoneFilter: 'mind',
    focusDecl: 'Foundation.Rung0.binding_omegaLimit_subset_critical',
    moduleHint: 'Foundation.Rung0_Substrate.BindingRelaxation',
    extraLink: { label: 'Open Living Mind Organ Flow →', href: '/mind/sections/04-living-mind-arch.html' },
  },
  {
    id: 'bkt_wall',
    step: 'Stage 5',
    title: '2D K_BKT Wall',
    stat: '1 assumed premise',
    summary: 'Explicit physical boundary K_BKT = 2/π imported from 2D-XY vortex marginality (R₀ ≈ 0.3032).',
    view: 'keystone',
    group: 'Rung1_EM_2D',
    keystoneFilter: 'bessel',
    focusDecl: 'Foundation.Rung1.K_BKT',
    moduleHint: 'Foundation.Rung1_EM_2D.Critical',
  },
  {
    id: 'matter_3d',
    step: 'Stage 6',
    title: '3D/4D Matter & Emergent Gravity',
    stat: 'Rung-2 · z = 4 & Gravity',
    summary: 'Spanning coherence corridors select tetrahedral z = 4 diamond, Valley Dirac spin, Sakharov emergent gravity, and 11 .rooted bridges.',
    view: 'keystone',
    group: 'Rung2_Matter_3D',
    keystoneFilter: 'bessel',
    focusDecl: 'Foundation.Rung2.CoherenceSelection.coherent_spanning_corridor_forces_z4',
    moduleHint: 'Foundation.Rung2_Matter_3D.CoherenceSelection',
  },
];

const h = (sym, role, tex) => `\\htmlData{symbol=${sym}}{\\htmlClass{eq-symbol ${role}}{${tex}}}`;

export const THEOREM_META = {
  'Foundation.Rung0.SpineGauge.gauge_invariance': {
    plain: 'Choose a different north at each site and adjust the links to match. The energy, local rates of turning and net turn around every closed path stay the same. The last part follows because each local change appears once with each sign.',
    katex: `${h('dth_hol','state','\\Delta\\theta_{\\mathrm{hol}}')}^{\\prime}=${h('dth_hol','state','\\Delta\\theta_{\\mathrm{hol}}')}+ ${h('chi_gauge','param','\\chi')}_{0}-${h('chi_gauge','param','\\chi')}_{0}`,
    exhibits: [
      { label: 'Turn the compasses', href: '/lean/#compass-heading' },
      { label: 'Explore parallel transport', href: '/curriculum/gauge-holonomy/sections/01-parallel-transport.html' },
    ],
  },
  'Foundation.Bessel.I1_pos': {
    plain: 'For any positive coupling K > 0, the first modified Bessel function I₁(K) is strictly positive, establishing that aligned neighbors always pull harder than anti-aligned neighbors.',
    katex: `${h('K','param','K')} > 0 \\implies ${h('I1_bessel','state','I_1(K)')} = \\frac{1}{\\pi}\\int_0^{\\pi/2} (e^{${h('K','param','K')}\\cos u} - e^{-${h('K','param','K')}\\cos u})\\cos u\\,du > 0`,
    exhibits: [
      { label: 'Von Mises & Bessel Primer', href: '/curriculum/sections/06-von-mises.html' },
      { label: 'α = 1/137 Bessel Skeleton', href: '/physics/alpha/sections/13-alpha-formula.html' },
    ],
  },
  'Foundation.Bessel.R0_deriv_pos': {
    plain: 'The von Mises alignment response R₀(K) = I₁(K)/I₀(K) strictly increases with coupling K > 0 because its derivative equals the circular variance Var[cos θ] / (π I₀²) > 0.',
    katex: `${h('dR0dK','op','\\frac{dR_0}{dK}')} = \\frac{${h('Var_vM','struct','\\mathrm{Var}_{\\mathrm{vM}}(\\cos\\theta)')}}{\\pi\\, ${h('I0_bessel','state','I_0(K)')}^2} > 0 \\quad (${h('K','param','K')} > 0)`,
    exhibits: [
      { label: 'Von Mises Order Parameter', href: '/curriculum/sections/06-von-mises.html' },
      { label: 'The Edge of Coherence', href: '/mind/sections/01-the-edge.html' },
    ],
  },
  'Foundation.Bessel.R0_two_div_pi_bound': {
    plain: 'Kernel-certified interval bound pinning the alignment order parameter at K_BKT = 2/π between 0.3031 and 0.3033 (≈ 0.30320246, ruling out the older 0.2975 erratum).',
    katex: `${h('R0','state','R_0')}\\!\\left(${h('KBKT','param','\\frac{2}{\\pi}')}\\right) = \\frac{${h('I1_bessel','op','I_1(2/\\pi)')}}{${h('I0_bessel','op','I_0(2/\\pi)')}} \\in ${h('tau_star','struct','(0.3031,\\, 0.3033)')}`,
    exhibits: [
      { label: 'BKT Wall Exhibit', href: '/physics/alpha/sections/11-bkt-wall.html' },
      { label: 'α Formula & Rigor', href: '/physics/alpha/sections/13-alpha-formula.html' },
    ],
  },
  'Foundation.Bessel.band_edge_is_KBKT': {
    plain: 'The hot edge of the Living Mind legality corridor coincides identically with the inverse temperature β = K/D = K_BKT = 2/π via strict monotonicity of R₀.',
    katex: `${h('R0','state','R_0(K/D)')} = ${h('tau_star','struct','\\tau^\\star')} \\iff ${h('beta_invT','param','\\beta')} = \\frac{${h('K','param','K')}}{${h('D_noise','param','D')}} = ${h('KBKT','struct','K_{\\mathrm{BKT}} = \\frac{2}{\\pi}')}`,
    exhibits: [
      { label: 'The Edge of Coherence', href: '/mind/sections/01-the-edge.html' },
      { label: 'BKT Wall Exhibit', href: '/physics/alpha/sections/11-bkt-wall.html' },
    ],
  },
  'Foundation.Bessel.inv_R0_pow4_skeleton': {
    plain: 'Rigorous kernel bound on the fourth-power diamond lattice skeleton 1/R₀(2/π)⁴ ∈ (118.1, 118.6) (exact value ≈ 118.32), carrying ~97% of ln(1/α) before living-lattice corrections.',
    katex: `\\frac{1}{${h('R0_fourth','struct','R_0(2/\\pi)^4')}} \\in (118.1,\\, 118.6) \\quad (\\approx ${h('alpha_bkt','param','118.32')})`,
    exhibits: [
      { label: 'α = 1/137 Formula', href: '/physics/alpha/sections/13-alpha-formula.html' },
      { label: 'Living vs Static Endpoint', href: '/physics/alpha/sections/12-living-vs-static.html' },
    ],
  },
  'Foundation.Rung0.motherEnergy_u1_eq_kuramoto': {
    plain: 'Headline Mother Primitive identity: at unit rank d = 1 with U_k = e^{iφ_k} and trivial connection R = 1, the universal matrix bond energy −∑ K_ij Re Tr(Uᵢᴴ Rᵢⱼ Uⱼ) reduces identically to the classical Kuramoto energy.',
    katex: `${h('E_mother','struct','H_{\\mathrm{mother}}')}(${h('K','param','K')}, R=1, ${h('U_mat','state','U_k = e^{i\\varphi_k}')}) = ${h('E_kura','op','E_{\\mathrm{Kuramoto}}(K, \\varphi)')}`,
    exhibits: [
      { label: 'Track 1 · Oscillators & Core Law', href: '/foundations/sections/01-oscillators.html' },
      { label: 'Coherence Capital', href: '/foundations/sections/02-capital.html' },
    ],
  },
  'Foundation.Rung0.Spine.clr_eq_clrDrift': {
    plain: 'The discrete Coherence-Locked Reinforcement update equals the canonical continuous drift vector field along the spine.',
    katex: `${h('Kdot','state','\\dot{K}_{ij}')} = ${h('g_gain','param','g')}[${h('cos_dth','op','\\cos(\\theta_i - \\theta_j)')}]_+(1 - ${h('Kij','param','K_{ij}')}) - ${h('ell_decay','param','\\ell')} ${h('Kij','param','K_{ij}')}`,
    exhibits: [
      { label: 'Coherence-Locked Reinforcement', href: '/foundations/sections/03-clr.html' },
      { label: 'Coherence Theorem', href: '/foundations/sections/04-coherence-theorem.html' },
    ],
  },
  'Foundation.Rung0.Spine.energy_unit_eq_kuramoto': {
    plain: 'At unit bond normalization, the Spine energy reduces identically to the classical Kuramoto oscillator potential.',
    katex: `${h('E_spine','struct','E_{\\mathrm{spine}}(\\theta)')} = -\\sum_{i<j} ${h('Kij','param','K_{ij}')}${h('cos_dth','op','\\cos(\\theta_i - \\theta_j)')}`,
    exhibits: [
      { label: 'Track 1 · Core Law', href: '/foundations/' },
      { label: 'Oscillators Primer', href: '/foundations/sections/01-oscillators.html' },
    ],
  },
  'Foundation.Rung0.PlatonicProcrustes.orthogonal_procrustes_optimal': {
    plain: 'Whenever BᵀA = U diag(σ) Vᵀ is a singular value decomposition with σ ≥ 0, the closed-form rotation/reflection Q⋆ = U Vᵀ ∈ O(d) globally minimizes ‖A Qᵀ − B‖_F² over every orthogonal matrix Q.',
    katex: `${h('Qstar','op','Q^\\star')} = ${h('UVt','struct','U V^\\top')} = ${h('argminO','op','\\arg\\min_{Q \\in O(d)}')} ${h('frob_AB','struct','\\|A Q^\\top - B\\|_F^2')}, \\quad ${h('AtB','state','B^\\top A')} = ${h('USVt','struct','U\\,\\mathrm{diag}(\\sigma)\\,V^\\top')}`,
    exhibits: [
      { label: 'Platonic Rotation 3D Lab', href: '/manifold/01-platonic-rotation.html' },
      { label: 'SVD & Procrustes Primer', href: '/curriculum/sections/svd-procrustes.html' },
    ],
  },
  'Foundation.Rung0.ZeroNNFrontier.infonce_second_order_eq_mean_plus_nematic': {
    plain: 'Exact algebraic identity: the second-order Taylor expansion of pairwise InfoNCE / Boltzmann kernel energy equals 1 + β‖mean(z)‖² + (β²/2)‖M₂(z)‖_F², proving second-order InfoNCE is Nematic Lohe physics.',
    katex: `${h('InfoNCE2','op','\\frac{1}{N^2}\\sum_{i,j=1}^N \\left(1 + \\beta\\langle z_i, z_j\\rangle + \\frac{\\beta^2}{2}\\langle z_i, z_j\\rangle^2\\right)')} = 1 + ${h('beta_invT','param','\\beta')}\\|${h('z_bar','state','\\bar{z}')}\\|^2 + \\frac{${h('beta_invT','param','\\beta')}^2}{2}${h('M2_norm','struct','\\|M_2(z)\\|_F^2')}`,
    exhibits: [
      { label: 'Nematic Lohe Equivalence Lab', href: '/manifold/02-nematic-lohe-equivalence.html' },
      { label: 'Lohe Hypersphere Primer', href: '/curriculum/lohe-hypersphere/' },
    ],
  },
  'Foundation.Rung0.ZeroNNFrontier.tangProj_ascent_nonneg': {
    plain: 'Tangential ascent & Lagrange stationarity on S^{D−1}: ⟨g, tangProj z g⟩ = ‖tangProj z g‖² ≥ 0, vanishing iff tangProj z g = 0 iff g = λz (with unique λ = ⟨g, z⟩).',
    katex: `\\langle ${h('grad_g','state','g')}, ${h('PTx','op','P_{T_z}(g)')}\\rangle = \\|${h('PTx','op','P_{T_z}(g)')}\\|^2 \\ge 0, \\quad ${h('PTx','op','P_{T_z}(g)')}=0 \\iff ${h('grad_g','state','g')}=${h('lambda_lag','param','\\lambda')}${h('z_state','state','z')}`,
    exhibits: [
      { label: 'Nematic Lohe Equivalence Lab', href: '/manifold/02-nematic-lohe-equivalence.html' },
      { label: 'Zero-NN Frontier E6–E7', href: '/manifold/04-zero-nn-frontier-e6-e7.html' },
    ],
  },
  'Foundation.Rung0.ZeroNNFrontier.unit_sphere_nematic_isotropy_bound': {
    plain: 'Unit-sphere nematic isotropy bound: on S^{D−1}, the quadratic nematic covariance satisfies 1/D ≤ ‖M₂(z)‖_F², attaining the isotropic floor iff M₂(z) = (1/D)I rather than collapsing to rank-1.',
    katex: `${h('M2_norm','struct','\\|M_2(z)\\|_F^2')} = \\frac{1}{${h('dim_D','param','D')}} + \\left\\|${h('M2_norm','struct','M_2(z)')} - \\frac{1}{${h('dim_D','param','D')}}I\\right\\|_F^2 \\ge \\frac{1}{${h('dim_D','param','D')}}`,
    exhibits: [
      { label: 'Nematic Lohe Equivalence Lab', href: '/manifold/02-nematic-lohe-equivalence.html' },
      { label: 'Zero-NN Frontier E6–E7', href: '/manifold/04-zero-nn-frontier-e6-e7.html' },
    ],
  },
  'Foundation.Rung0.ZeroNNFrontier.frozen_bath_zero_anchor_drift': {
    plain: 'T-step decoupled frozen-bath online updates preserve all anchor coordinates, meanVec, and nematicCov identically—zero anchor drift and strictly zero interference.',
    katex: `(${h('frozen_bath','op','\\mathrm{frozenBathStep}^T')}(${h('anc_state','state','\\mathrm{anc}')}, q))_1 = ${h('anc_state','state','\\mathrm{anc}')}, \\quad \\Delta ${h('M2_norm','struct','M_2(\\mathrm{anc})')} = 0`,
    exhibits: [
      { label: 'Zero-NN Frontier E6–E7', href: '/manifold/04-zero-nn-frontier-e6-e7.html' },
      { label: 'LoheCore Architecture', href: '/lohecore/05-lohecore-architecture.html' },
    ],
  },
  'Foundation.Rung0.ZeroNNFrontier.block_domain_swap_obstruction': {
    plain: 'With N = 0 anchors across K unlabeled domains, every domain permutation π ∈ S_K embeds injectively into gramAut G with K! ≤ |gramAut G| (≥ 120 for K = 5), creating the E7b symmetry barrier.',
    katex: `${h('SK_perm','struct','S_K')} \\hookrightarrow ${h('AutG','struct','\\mathrm{Aut}(G)')}, \\quad K! \\le |${h('AutG','struct','\\mathrm{Aut}(G)')}| \\; (5! = 120)`,
    exhibits: [
      { label: 'Zero-NN Frontier E6–E7 (E7b)', href: '/manifold/04-zero-nn-frontier-e6-e7.html' },
    ],
  },
  'Foundation.Rung0.ZeroNNFrontier.orthoProjector_grassmann_transfer_bound': {
    plain: 'Orthogonal subspace projector P = QQᵀ is O(r)-invariant with ‖P‖_F² = r, chordal distance ‖P_A − P_B‖_F² = 2(r − ‖Q_Aᵀ Q_B‖_F²), and triangle transfer bound.',
    katex: `${h('Proj_PA','struct','\\|P_A - P_B\\|_F^2')} = 2\\left(${h('rank_r','param','r')} - \\|${h('subspace_QA','state','Q_A^\\top Q_B')}\\|_F^2\\right), \\quad ${h('Proj_PA','struct','P_A = P_B')} \\iff \\exists R \\in O(${h('rank_r','param','r')}): ${h('subspace_QA','state','Q_B = Q_A R')}`,
    exhibits: [
      { label: 'Molecular Electron Density & R3D', href: '/manifold/05-molecular-electron-density-r3d.html' },
      { label: 'Zero-NN Frontier E6–E7', href: '/manifold/04-zero-nn-frontier-e6-e7.html' },
    ],
  },
  'Foundation.Rung0.AnswerBalance.dirCut_spares_orthogonal': {
    plain: 'Cutting an answer exclusively along the produced action direction leaves every orthogonal coordinate unchanged—preventing cross-concept interference.',
    katex: `${h('inner_vu','op','\\langle v, u\\rangle')} = 0 \\implies ${h('dirCut_P','op','P_{u^\\perp}(v)')} = ${h('z_state','state','v')}`,
    exhibits: [
      { label: 'E1–E5 Causal Steering', href: '/manifold/03-causal-steering-e1-e5.html' },
    ],
  },
  'Foundation.Rung0.OrthogonalHub.exactIsometryHub_iff_symm_and_triangle': {
    plain: 'Linear-isometry hub factorization: pairwise linear isometries R_{ij} : E ≃ₗᵢ E factor through a shared hub U_i ∈ O(E) iff inverse-consistent and all triangles close.',
    katex: `${h('IsHub','struct','\\mathrm{IsExactIsometryHub}(R)')} \\iff \\mathrm{Symm}(R) \\land \\forall i,j,k:\\, ${h('cocycle_R','op','R_{ij} R_{jk} R_{ki} = I')}`,
    exhibits: [
      { label: 'Platonic Rotation Lab', href: '/manifold/01-platonic-rotation.html' },
      { label: 'Gate 18 Portable Memory', href: '/lohecore/04-gate18-portable-memory.html' },
    ],
  },
  'Foundation.Rung0.normalizedResidualUpdate_eq_retractionEuler': {
    plain: 'Normalized residual addition (Pre-LN shell update) equals a sphere retraction-Euler step onto S^{D−1}; establishes exact geometric retraction without claiming continuous ODE flow.',
    katex: `${h('normResid','op','\\mathrm{normalizedResidualUpdate}')}(h, F, ${h('z_state','state','x')}) = ${h('retract','struct','\\mathrm{sphereRetraction}')}(${h('z_state','state','x')},\\, h\\cdot F(${h('z_state','state','x')}))`,
    exhibits: [
      { label: 'Transformer Anatomy (Pre-LN Shell)', href: '/lohecore/01-transformer-anatomy.html' },
      { label: 'LoheCore Architecture', href: '/lohecore/05-lohecore-architecture.html' },
    ],
  },
  'Foundation.Rung0.contraction_depth_le_log': {
    plain: 'Nested fold complexity bound: any nonempty terminal layer under genuine c-fold contraction (c > 1) has tree depth at most log_c(size 0), bounding hierarchical KV/fold runtime.',
    katex: `${h('contraction_c','param','c > 1')} \\land \\mathrm{GeometricContraction}(c, d) \\implies ${h('tree_depth','struct','d \\le \\lfloor \\log_c(\\mathrm{size}(0)) \\rfloor')}`,
    exhibits: [
      { label: 'Fold-KV & IR-Radar', href: '/lohecore/03-fold-kv-and-ir-radar.html' },
    ],
  },
  'Foundation.Rung1.K_BKT': {
    plain: 'EXPLICIT ASSUMED PREMISE: The critical 2D-XY vortex-unbinding coupling K_BKT = 2/π is imported from Berezinskii–Kosterlitz–Thouless statistical physics rather than derived inside CLR alone.',
    katex: `${h('KBKT','param','K_{\\mathrm{BKT}}')} := ${h('KBKT','struct','\\frac{2}{\\pi}')} \\approx 0.63661977 \\quad \\text{(imported 2D-XY premise)}`,
    exhibits: [
      { label: 'BKT Wall Exhibit', href: '/physics/alpha/sections/11-bkt-wall.html' },
      { label: 'α = 1/137 Honesty Tiers', href: '/physics/alpha/' },
    ],
  },
  'Foundation.Rung2.CoherenceSelection.coherent_spanning_corridor_forces_z4': {
    plain: 'Conditional selection theorem: a 3D spanning lattice with homogeneous balance/tightness response and an explicit z < 6 ceiling forces tetrahedral coordination z = 4 (diamond).',
    katex: `${h('span_R3','struct','\\text{3D spanning}')} \\land \\text{balance/tightness} \\land (${h('z_coord','param','z')} < 6) \\implies ${h('z_coord','state','z = 4')}`,
    exhibits: [
      { label: '3D Diamond Lattice (z = 4)', href: '/physics/alpha/sections/08-diamond.html' },
    ],
  },
  'Foundation.Rung2.diamond_z_ge_four': {
    plain: 'Geometric floor: any bipartite 2-site Bravais lattice spanning 3D space ℝ³ must have nearest-neighbor coordination z ≥ 4.',
    katex: `${h('span_R3','struct','\\mathrm{span}_{\\mathbb{R}^3}(\\text{bipartite})')} \\implies ${h('z_coord','param','z \\ge 4')}`,
    exhibits: [
      { label: '3D Diamond Lattice (z = 4)', href: '/physics/alpha/sections/08-diamond.html' },
    ],
  },
  'Foundation.Rung2.bravais_bound_tight': {
    plain: 'The Bravais coordination floor z ≥ d + 1 is exact: the d-dimensional corner simplex achieves z = d + 1.',
    katex: `\\min_{\\mathrm{span}\\,\\mathbb{R}^d} ${h('z_coord','param','z')} = ${h('dim_d','struct','d')} + 1 \\quad (${h('dim_d','struct','d=3')} \\implies ${h('z_coord','state','z=4')})`,
    exhibits: [
      { label: '3D Diamond Lattice (z = 4)', href: '/physics/alpha/sections/08-diamond.html' },
    ],
  },
  'Foundation.Rung0.kuramoto_hasGradientAt': {
    plain: 'At every phase configuration φ, the reciprocal Kuramoto energy has exact Fréchet gradient ∑ K_ij sin(φ_i − φ_j)(e_i − e_j).',
    katex: `${h('grad_H','op','\\nabla_\\varphi H(\\varphi)')} = \\sum_{i,j} ${h('Kij','param','K_{ij}')}${h('sin_dth','op','\\sin(\\varphi_i - \\varphi_j)')}(e_i - e_j)`,
    exhibits: [
      { label: 'Living Mind Organ Flow', href: '/mind/sections/04-living-mind-arch.html' },
      { label: 'Track 1 · Core Law', href: '/foundations/' },
    ],
  },
  'Foundation.Rung0.kuramoto_converges_to_PLMs': {
    plain: 'Unconditional LaSalle ascent law for reciprocal Kuramoto flow: every bounded trajectory converges to the phase-locked critical manifold {∇H = 0}.',
    katex: `${h('omega_lim','struct','\\omega(\\varphi(0))')} \\subseteq \\{${h('theta','state','\\varphi')} : ${h('grad_H','op','\\nabla H(\\varphi)')} = 0\\}`,
    exhibits: [
      { label: 'Memory Basins & Attractors', href: '/foundations/sections/05-memory-basins.html' },
      { label: 'Living Mind Organ Flow', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.kuramotoGrad_eq_symPart': {
    plain: 'Cancellation theorem: the Kuramoto force depends ONLY on the symmetric part K⁺ = (K + Kᵀ)/2; any antisymmetric (Q ≠ K) part cancels identically inside a scalar energy.',
    katex: `${h('grad_H','op','\\nabla H_K(\\varphi)')} = \\nabla H_{${h('K_sym','struct','K^+')}}(${h('theta','state','\\varphi')}), \\quad ${h('K_sym','struct','K^+ = \\tfrac{1}{2}(K + K^\\top)')}`,
    exhibits: [
      { label: 'Living Mind Organ Flow (WIRE)', href: '/mind/sections/04-living-mind-arch.html' },
      { label: 'Spectral Collapse & Bundle (XFER)', href: '/lohecore/02-spectral-collapse-and-bundle.html' },
    ],
  },
  'Foundation.Rung0.finiteTempEP': {
    plain: 'Finite-temperature Equilibrium Propagation: the derivative of free-phase loss with respect to reciprocal coupling K equals the negative two-phase nudged thermal contrast.',
    katex: `${h('EP_loss','state','\\frac{\\partial \\langle L\\rangle_{\\mathrm{free}}}{\\partial K}')} = ${h('EP_nudge','op','-\\left.\\frac{\\partial}{\\partial\\lambda}\\right|_0 \\langle \\partial_K u\\rangle_{\\mathrm{nudged}}')}`,
    exhibits: [
      { label: 'Living Mind Organ Flow (EP)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.clrDrift_eq_neg_grad_vonMisesPotential': {
    plain: 'Bulk Shannon Coherence-Locked Reinforcement drift K̇ = η[c R₀(K) − 2K/r] is an exact gradient flow −∇_K V of the von Mises potential.',
    katex: `${h('Kdot','state','\\dot{K}')} = ${h('eta','param','\\eta')}\\!\\left[${h('c_align','param','c')}\\,${h('R0','state','R_0(K)')} - \\frac{2${h('K','param','K')}}{${h('r_param','param','r')}}\\right] = -\\nabla_K ${h('VK','struct','V(K)')}, \\quad ${h('VK','struct','V(K)')} = ${h('eta','param','\\eta')}\\!\\left[-${h('c_align','param','c')}${h('lnI0','op','\\ln I_0(K)')} + \\frac{${h('K','param','K')}^2}{${h('r_param','param','r')}}\\right]`,
    exhibits: [
      { label: 'CLR Law & Dead Zone', href: '/foundations/sections/03-clr.html' },
      { label: 'Living K Primer', href: '/curriculum/living-k/sections/02-the-rule.html' },
    ],
  },
  'Foundation.Rung0.binding_omegaLimit_subset_critical': {
    plain: 'Clamped Kuramoto-Heisenberg binding dynamics form a gradient flow whose ω-limit set lies inside the joint critical set {∇H_S = 0}.',
    katex: `${h('omega_lim','struct','\\omega(\\theta(0))')} \\subseteq \\{${h('theta','state','\\theta')} : \\nabla ${h('H_S_bind','op','H_S(\\theta)')} = 0\\}`,
    exhibits: [
      { label: 'Living Mind Organ Flow (BINDING)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.binding_unique_critical_of_strictMonoGrad': {
    plain: 'Conditional uniqueness: on a strictly monotone convex branch C, the clamped equilibrium is unique (not global across non-convex XY space).',
    katex: `${h('StrictMono','struct','\\mathrm{StrictMonoGradOn}(g_S, C)')} \\implies \\exists!\\,${h('theta','state','\\theta^\\star')} \\in C : \\nabla ${h('H_S_bind','op','H_S(\\theta^\\star)')} = 0`,
    exhibits: [
      { label: 'Living Mind Organ Flow (BINDING)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.binding_omegaLimit_indep_of_init': {
    plain: 'Free-state erasure corollary: two clamped trajectories entering the convex branch C from different initial states settle to the exact same fixed point.',
    katex: `${h('omega_lim','struct','\\omega(\\theta_1),\\,\\omega(\\theta_2)')} \\subseteq C \\implies \\lim_{t\\to\\infty}\\|${h('theta','state','\\theta_1(t) - \\theta_2(t)')}\\| = 0`,
    exhibits: [
      { label: 'Living Mind Organ Flow (BINDING)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.edge_law_pinned': {
    plain: 'A KKT stationary point with non-vanishing drive gradient is strictly boundary-pinned (g(K⋆) = 0 with Lagrange multiplier μ > 0).',
    katex: `${h('f_prime_K','op',"f'(K^\\star) \\neq 0")} \\land ${h('KKT','struct','\\mathrm{KKT}(K^\\star)')} \\implies ${h('g_constraint','state','g(K^\\star) = 0')} \\land ${h('mu_kkt','param','\\mu > 0')}`,
    exhibits: [
      { label: 'The Edge of Coherence', href: '/mind/sections/01-the-edge.html' },
      { label: 'Living Mind Organ Flow (HOMEOSTAT)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.qlro_amplitude': {
    plain: 'Spin-wave quasi-long-range-order amplitude ⟨e^{iθ}⟩ = exp(−Var(θ)/2) for a centered Gaussian phase fluctuation.',
    katex: `${h('qlro_exp','state','\\langle e^{i\\theta}\\rangle')} = \\exp\\!\\left(-\\tfrac{1}{2}${h('Var_th','param','\\mathrm{Var}(\\theta)')}\\right)`,
    exhibits: [
      { label: 'BKT Transition & QLRO', href: '/curriculum/bkt-transition/sections/03-the-wall.html' },
    ],
  },
  'Foundation.Rung0.fluidWeightedGradientDecomposition': {
    plain: 'Finite weighted vorticity-gradient orthogonal decomposition: unit direction n ⊥ dn_j splits the weighted gradient norm squared into amplitude and direction terms.',
    katex: `\\sum_j \\|${h('amp_grad','state','(da_j)\\,n')} + ${h('dir_grad','struct','a\\,dn_j')}\\|^2 = \\sum_j ${h('amp_grad','state','(da_j)^2')} + a^2 \\sum_j ${h('dir_grad','struct','\\|dn_j\\|^2')}`,
    exhibits: [
      { label: 'Holonomy & Parallel Transport', href: '/mind/sections/02-holonomy-strange-loop.html' },
    ],
  },
  'Foundation.Rung0.BinaryTetrahedralObstruction.binaryTetrahedralToSU2_injective': {
    plain: 'Frontier obstruction: the binary tetrahedral group 2T (order 24) embeds faithfully into SU(2) spinors, whereas no faithful embedding exists into SO(3).',
    katex: `${h('grp_2T','state','2T')} \\hookrightarrow ${h('SU2_grp','struct','\\mathrm{SU}(2)')} \\quad (|${h('grp_2T','state','2T')}|=24,\\; ${h('grp_2T','state','2T')} \\not\\hookrightarrow ${h('SO3_grp','struct','\\mathrm{SO}(3)')})`,
    exhibits: [
      { label: 'Living Mind Organ Flow (N2)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.FrobeniusSchurObstruction.extraspecial32Minus_no_nonabelian_su2': {
    plain: 'Frontier obstruction: the Frobenius–Schur indicator forces the 32-element extraspecial group Q32⁻ to have no non-Abelian representation inside SU(2) (requires Sp(2)/SO(8)).',
    katex: `${h('FS_nu2','op','\\nu_2(\\rho_-) = -1')} \\implies ${h('ES32','state','\\mathrm{ES}_{32}^-')} \\not\\hookrightarrow ${h('SU2_grp','struct','\\mathrm{SU}(2)')}`,
    exhibits: [
      { label: 'Living Mind Organ Flow (d404 / N2)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung0.WorkingContextDelayedCredit.forwardElig_terminal_credit_eq_reverse_sum': {
    plain: 'Frontier delayed-credit identity: forward exponential eligibility traces sum to a backward discounted credit signal. d411 v3 is FALSIFIED history (its TEMPORAL-1 exactness gate failed on seed 627 at init, 19/20, and trained 18/20, seeds 622 & 626); d411 v4 study-defined TEMPORAL-1/2/3 CONFIRMED on fresh seeds 641–660, while canonical rungs remain open and Δ = 64 is untested.',
    katex: `${h('credit_eq','op','\\sum_{t=0}^{T}')} ${h('lam_decay','param','\\lambda^{T-t}')} ${h('eligibility','state','e_t')} \\quad (\\text{decays as }${h('lam_decay','param','\\lambda^\\Delta')}\\text{ in d411})`,
    exhibits: [
      { label: 'Living Mind Organ Flow (d411 v3 history / v4 confirmed)', href: '/mind/sections/04-living-mind-arch.html' },
    ],
  },
  'Foundation.Rung2.ValleyDiracFrobeniusSchur.valleyDiracGroup_faithful_sp2_and_so8': {
    plain: 'Frontier 3D Valley Dirac theorem: the Valley Dirac symmetry group matches ES₃₂⁻ and acts faithfully in Sp(2) and SO(8) (minimum real faithful dimension = 8).',
    katex: `${h('Valley_G','state','G_{\\mathrm{Valley}}')} \\cong ${h('ES32','state','\\mathrm{ES}_{32}^-')} \\hookrightarrow ${h('Sp2_SO8','struct','\\mathrm{Sp}(2),\\; \\mathrm{SO}(8)')} \\quad (${h('dmin_R','param','d_{\\min}^{\\mathbb{R}} = 8')})`,
    exhibits: [
      { label: 'Living Mind Organ Flow (d404)', href: '/mind/sections/04-living-mind-arch.html' },
      { label: '3D Diamond & Valley Physics', href: '/physics/alpha/sections/08-diamond.html' },
    ],
  },
};

export function getExhibitLinks(n) {
  const decl = n?.decl || '';
  const mod = n?.module || '';
  const meta = THEOREM_META[decl];
  if (meta?.exhibits?.length) return meta.exhibits;

  const s = `${decl} ${mod}`;
  if (/PlatonicProcrustes|OrthogonalHub/i.test(s)) {
    return [
      { label: 'Platonic Rotation 3D Lab', href: '/manifold/01-platonic-rotation.html' },
      { label: 'SVD & Procrustes Primer', href: '/curriculum/sections/svd-procrustes.html' },
    ];
  }
  if (/ZeroNNFrontier/i.test(s)) {
    return [
      { label: 'Nematic Lohe Equivalence', href: '/manifold/02-nematic-lohe-equivalence.html' },
      { label: 'Zero-NN Frontier E6–E7', href: '/manifold/04-zero-nn-frontier-e6-e7.html' },
    ];
  }
  if (/AnswerBalance/i.test(s)) {
    return [{ label: 'E1–E5 Causal Steering', href: '/manifold/03-causal-steering-e1-e5.html' }];
  }
  if (/FlatFold|ApproximateLocked|FoldRuntime|RoPE|ResidualRetraction|GeneralizedDirectedLohe/i.test(s)) {
    return [
      { label: 'Fold-KV & IR-Radar', href: '/lohecore/03-fold-kv-and-ir-radar.html' },
      { label: 'LoheCore Architecture', href: '/lohecore/05-lohecore-architecture.html' },
    ];
  }
  if (/Bessel|R0|VortexMarginality|BandEdge/i.test(s)) {
    return [
      { label: 'BKT Wall Exhibit', href: '/physics/alpha/sections/11-bkt-wall.html' },
      { label: 'Von Mises Primer', href: '/curriculum/sections/06-von-mises.html' },
    ];
  }
  if (/Rung1|K_BKT|V_star|alpha_bkt/i.test(s)) {
    return [
      { label: 'α = 1/137 Formula', href: '/physics/alpha/sections/13-alpha-formula.html' },
      { label: 'Living vs Static Endpoint', href: '/physics/alpha/sections/12-living-vs-static.html' },
    ];
  }
  if (/Rung2|CoherenceSelection|Bravais|Diamond|Dirac|Simplex/i.test(s)) {
    return [{ label: '3D Diamond Lattice (z = 4)', href: '/physics/alpha/sections/08-diamond.html' }];
  }
  if (/Obstruction|WorkingContext|Binding|Homeostat|Zeeman|FiniteTempEP|Mouth|Cycle|Winding|FluidPacket/i.test(s) || n?.frontier_only) {
    return [
      { label: 'Living Mind Organ Flow', href: '/mind/sections/04-living-mind-arch.html' },
      { label: 'Holonomy & Strange Loops', href: '/mind/sections/02-holonomy-strange-loop.html' },
    ];
  }
  if (/CLR|Kuramoto|Spine|MotherPrimitive|MotherSpine/i.test(s)) {
    return [
      { label: 'Track 1 · The Core Law', href: '/foundations/' },
      { label: 'Coherence-Locked Reinforcement', href: '/foundations/sections/03-clr.html' },
    ];
  }
  return [{ label: 'Track 1 · The Core Law', href: '/foundations/' }];
}

export function getTheoremEnrichment(n) {
  const decl = n?.decl || '';
  const curated = THEOREM_META[decl] || null;
  return {
    plainHtml: curated ? curated.plain : null,
    katexFormula: curated ? curated.katex : null,
    exhibits: getExhibitLinks(n),
  };
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function cleanDocProse(docComment, title) {
  const src = (docComment && docComment.trim()) || (title && title.trim()) || '';
  if (!src) return '';
  let html = escapeHtml(src);
  // Render **bold** and `code` cleanly
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  return html;
}

const LEAN_KW_RE = /\b(noncomputable|private|protected|theorem|lemma|def|abbrev|axiom|structure|inductive|instance|class|where|forall|exists|let|in|fun|if|then|else|match|with|by|Prop|Type|Sort)\b/g;
const LEAN_TY_RE = /\b(Matrix|Fin|Real|Complex|EuclideanSpace|IsOrthogonal|Function|Injective|Continuous|Measurable|HasDerivAt|HasFDerivAt|Set|List|Vector|Nat|Int)\b|[ℝℕℤℂ]/g;
const LEAN_SYM_RE = /∀|∃|→|↔|≤|≥|≠|∈|∉|⊆|‖|⟨|⟩|ᵀ|⋆|∑|∏|∫|π|⁻¹|×|⊕|⊥/g;

export function highlightLeanCode(signature) {
  const raw = String(signature || '').trim();
  if (!raw) return '<span class="lean-cm">-- signature unavailable</span>';
  const esc = escapeHtml(raw);
  // Tokenize safely without matching inside already-emitted span tags
  const tokenRe = /(--[^\n]*|\/-[\s\S]*?-\/|\b(?:noncomputable|private|protected|theorem|lemma|def|abbrev|axiom|structure|inductive|instance|class|where|forall|exists|let|in|fun|if|then|else|match|with|by|Prop|Type|Sort)\b|\b(?:Matrix|Fin|Real|Complex|EuclideanSpace|IsOrthogonal|Function|Injective|Continuous|Measurable|HasDerivAt|HasFDerivAt|Set|List|Vector|Nat|Int)\b|[ℝℕℤℂ]|∀|∃|→|↔|≤|≥|≠|∈|∉|⊆|‖|⟨|⟩|ᵀ|⋆|∑|∏|∫|π|⁻¹|×|⊕|⊥)/g;
  return esc.replace(tokenRe, (tok) => {
    if (tok.startsWith('--') || tok.startsWith('/-')) return `<span class="lean-cm">${tok}</span>`;
    if (LEAN_KW_RE.test(tok)) {
      LEAN_KW_RE.lastIndex = 0;
      return `<span class="lean-kw">${tok}</span>`;
    }
    if (LEAN_TY_RE.test(tok)) {
      LEAN_TY_RE.lastIndex = 0;
      return `<span class="lean-ty">${tok}</span>`;
    }
    if (LEAN_SYM_RE.test(tok)) {
      LEAN_SYM_RE.lastIndex = 0;
      return `<span class="lean-sym">${tok}</span>`;
    }
    return tok;
  });
}
