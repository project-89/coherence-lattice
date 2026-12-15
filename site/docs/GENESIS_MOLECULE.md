# Three electrons

## Story Emerging from the Data · PRELIMINARY / EXPLORATORY

A deuterium atom arriving 0.8 bohr above a hydrogen pair leaves with one of its members. At the same impact energy, moving the beam just 0.2 bohr higher leaves the original pair together. Both outcomes persist when the time step halves and when an independent calculation supplies the forces. At a much more violent side-on impact the two lowest electronic energies draw so close that the instrument stops without assigning a product.

[Open the encounter near closest approach](/genesis/?scene=molecule&tick=145). Drag to orbit, then tap between white B and mint C. The probe stays fixed in the molecular plane as the nuclei move. Compare **A glancing exchange** with **A little wider**, then inspect **Energy** and **Living links**. The frozen baseline reproduces the same trajectories because the links observe the electronics in one direction only.

These are illustrative classical launches in a small orbital basis. The same-basis collinear saddle lies 20.57 kcal/mol above H₂ + H, over twice the 9.61 kcal/mol quantum Monte Carlo comparison quoted by LP-096. A precise solver can still give poor physical predictions. The model omits nuclear tunnelling, zero-point motion, electronic transitions, larger basis functions and experimental initial-state distributions. Individual trajectories cannot give experimental yields or rates. The LP-096 archive passed 11 of 12 gates and failed the G07 helium control. Those gates never tested this instrument.

## Launches and numerical resolution · PRELIMINARY / EXPLORATORY

The table gives the pair at detection, last accepted time in fs and peak absolute energy error in **cal/mol** for 0.030 and 0.015 fs substeps respectively. A and B are H. C is D unless marked H. E is the initial relative translation in kcal/mol, b the signed offset in bohr, θ the A-to-B angle and W the added vibration in kcal/mol. Phase is 0° unless shown. Each row uses live link adaptation.

| E | b | θ | W | C | Result at both steps | Time, coarse / fine | Peak error, coarse / fine |
|---:|---:|---:|---:|:---:|:---|---:|---:|
| 30 | 0.8 | 0° | 0 | D | BC | 33.090 / 33.075 | 0.301 / 0.075 |
| 30 | 1.0 | 0° | 0 | D | AB | 45.210 / 45.195 | 0.543 / 0.136 |
| 35 | 1.0 | 20° | 0 | D | BC | 30.330 / 30.330 | 0.103 / 0.026 |
| 35 | 1.0 | −20° | 0 | D | AB | 33.210 / 33.195 | 0.103 / 0.026 |
| 22 | 0.5 | 0° | 5 at 180° | D | BC | 35.700 / 35.700 | 1.158 / 0.289 |
| 22 | 0.5 | 0° | 5 at 180° | H | AB | 37.560 / 37.545 | 2.057 / 0.514 |
| 100 | −1.2 | 80° | 0 | D | AC | 20.400 / 20.400 | 0.992 / 0.248 |
| 120 | 0.0 | 90° | 24 | D | Gap stop | 9.390 / 9.390 | 5.889 / 1.473 |

The last row rejects proposed gaps of 8.385 and 9.423 millihartree. Energy conservation alone cannot establish that one Born–Oppenheimer surface suffices. Halving the step tests these examples only.

## How the calculation works

* **Electronic problem.** The sole runtime dataset is [molecule.json](../public/data/genesis/molecule.json). It supplies primitive exponents, normalized coefficients, masses and unit conversions with provenance. Each nucleus carries one contracted 1s STO-3G function in three dimensions. [Gaussian integrals](../src/js/genesis/molecule/gaussian.js) evaluate overlap, kinetic, electron–nucleus attraction, electron repulsion and their derivatives with respect to squared distances. The Gaussian product theorem reduces Coulomb terms to Boys functions. The implementation uses a local Taylor expansion up to order 13 and a large-argument limit from 38 onward.
* **Determinants.** [The browser solver](../src/js/genesis/molecule/electronic.js) antisymmetrizes the two spin-up orbitals and places a third electron in one spin-down orbital. Three distinct up pairs times three down choices give nine determinants in the spin-projection +½ sector. Full configuration interaction here includes doublet and quartet states in this finite basis. A Cholesky factor of the determinant overlap G converts the generalized symmetric problem to one solved by Jacobi rotations. Inspect the energy-ordered roots, residual, electron count and spin expectation.
* **Forces.** With a normalized real coefficient vector c, the electronic slope is cᵀ(dH − E dG)c. Add the derivative of the three inverse distances for nuclear repulsion. For a squared pair distance q and total slope w with respect to q, assign −2w times the displacement to the first atom and the opposite force to the second. No sampled surface or interpolation supplies forces.
* **Launch.** [The motion integrator](../src/js/genesis/molecule/motion.js) starts the target at its separately optimized distance 1.388694020684 bohr. Potential energy uses the optimized dimer plus a separated atom as zero, −1.603887901752 hartree. C starts 6.6 bohr from the target centre of mass at transverse coordinate b and moves along negative x relative to the target. All positions and velocities are shifted to the zero-momentum centre-of-mass frame. The reduced mass controls the relative speed. The finite starting separation leaves a small orientation-dependent interaction. At phase φ, bisection on the three-centre energy puts W sin²φ into displacement and W cos²φ into relative stretch motion, with signs from sin φ and cos φ respectively.
* **Motion and stopping.** All three nuclei move freely in the plane. Velocity Verlet takes four or eight steps per 0.12 fs tick. Each new geometry gets a new electronic solve before the final half-kick. The instrument holds the last accepted state if any pair falls below 0.75 or exceeds 13 bohr, the electronic checks fail or the lowest gap drops below 0.010 hartree. A gap stop retains the attempted gap separately. Reaching 72 fs without an exit gives no channel.
* **Exit.** The nearest pair must be bound in a new isolated two-body solve including its relative kinetic energy. The third atom must recede at least 6.6 bohr from the pair centre of mass and be at least 5 bohr from each member. AB means return. AC and BC mean exchange. Exit angle uses the free atom’s velocity relative to the pair, measured from negative x toward positive y. All cutoffs are numerical choices.
* **Cloud.** The one-electron matrix P comes from Hamiltonian contraction weights. The electron count is Tr(P S) with orbital overlap S. The 3D renderer samples the spin-summed density χᵀPχ along orthographic rays. Lighting, opacity and markers aid reading. The Canvas fallback projects the sampled peak along each ray. Density change subtracts the sum of three isolated 1s densities at the same positions. Cyan marks gain and amber loss. A tap intersects the plane and evaluates the full contraction there, independent of renderer resolution.
* **Living links.** For each pair, project S P S onto its normalized even and odd combinations. Half the positive occupation difference, weighted by 2s/(1+s²) for pair overlap s, supplies a dimensionless alignment c. Each CliffordCLR observer evolves by dK/dτ = c I₁(K)/I₀(K) − K/3. Initialize at the nonnegative stable fixed point. Above c = 2/3, a floor of 0.02 before integration lets a newly active link escape zero. The clock defaults to 12 units per fs and uses the mean of endpoint alignments. Freezing K is a baseline control. The time scale and seed are illustrative. Neither K nor its clock enters the electronic or nuclear solve.

## Formal boundary · PROVEN (Lean 4) under stated hypotheses

[Molecule.lean](../public/data/genesis/Molecule.lean) derives the generalized eigenvalue derivative given a nearby eigenpair with differentiable entries and coefficients, symmetry and metric normalization at the point. It includes the nuclear term, symmetric storage weights, inverse-distance derivative and pair force and torque cancellation. The scalar example with H = 1 and G = t² gives a slope of −2 at t = 1 even though H is constant. The proofs leave existence of a differentiable branch, the gap threshold, numerical algorithms, implementation and empirical accuracy open.

## Independent checks · PRELIMINARY / EXPLORATORY

[The reference script](../scripts/genesis_molecule_reference.py) reads pinned LP-096 objects, compiles their C99 Gaussian integral API in external scratch and uses independent NumPy occupation-space algebra. It builds fermionic operators on all 64 occupation words, applies symmetric orbital orthogonalization, restricts to the selected spin sector and diagonalizes the matrix. Five-point differences of total energies provide Cartesian forces. Only the test and audit paths use these comparison files.

| Check | Observed discrepancy or outcome |
|---|---|
| [LP-096 dimer archive](../public/data/genesis/matter-bonds.json) | All 18 singlet and 18 triplet energies within 9 × 10⁻¹⁵ hartree |
| [Three-centre reference](../public/data/genesis/molecule-checks.json) | 252 total energies across 28 geometries within 2.2 × 10⁻¹³ hartree |
| Ground density and force | 27 untied cases within 1.3 × 10⁻¹⁴ in P and 3 × 10⁻¹¹ hartree/bohr in force at both 0.0004 and 0.0002 bohr difference steps |
| Equilateral triangle of side 2 bohr | Tied lowest roots. No unique ground density or force was compared. The guard stops motion. |
| [Independent flights](../public/data/genesis/molecule-flight.json) | The first two rows above exit at steps 1,103 and 1,507 in both implementations. Saved coordinates every 100 steps and at detection agree within 5 × 10⁻¹⁰ bohr. |

### Reproduction

Run from the repository root with site dependencies and Chrome available. The isolated browser fixture serves sources from memory, checks real stage interaction and exercises both WebGL2 and Canvas at portrait, split and desktop sizes.

```sh
node --test site/scripts/test_genesis_molecule.mjs
node site/scripts/genesis_molecule_qa.mjs
(cd site/public/data/genesis && shasum -a 256 -c molecule.json.sha256 molecule-checks.json.sha256 molecule-flight.json.sha256)
```

For independent regeneration, use a Foundation clone containing revision `8991bf39354599224e3a1d93f606bccffdbddafa` and run revision `1d9a7e934b4c998e0eb4cafa3f4f8e416b0c2757`. The LP-096 receipt SHA-256 is `35645e05d0749a069f1d382b15b3fac94b2434c652c8a5844f77e8c215f1fb6d`. The recorded run used Python 3.11.2 and NumPy 2.3.5 with SciPy and a C99 compiler. The external path below is an example. A new scratch directory preserves source blobs, raw checks and sidecars.

```sh
FOUNDATION=../coherence-worktrees/wt-foundation-rung25
scratch=$(mktemp -d)
nice -n 15 python3 -B site/scripts/genesis_molecule_reference.py "$FOUNDATION" "$scratch/reference" --check
```

The check compares the three regenerated files and digests byte for byte. Platform, library and version differences can affect those bytes. The Node tests compare physical quantities with explicit numerical tolerances. Omitting `--check` also writes the generated files and sidecars into the portal.
