# Genesis Matter laboratory

## Story Emerging from the Data

**PRELIMINARY / EXPLORATORY.** A patch of electron density between two nuclei can coexist with weak sharing. In the formamide scan, the density at the centre of the C–N bond rises slightly as a quarter turn weakens its second sharing channel and costs 24.88 kcal/mol. On the six reaction paths, the strongest signal can arrive after the energy saddle, and two paths have no crossing of the monitored links. The closed-shell helium check failed even though its alignment remained low. Those distinctions are the reason Genesis lets you inspect the density, energy and changing links separately.

## Five experiments

1. In **Winding and binding**, switch four wraps from 32³ to 40³ with a fixed wall. The adaptive minus frozen binding shift changes sign while the angular map stays the same. **Equal area** displays the two hemispheres, with height proportional to the cosine of polar angle. In **Shape spectrum**, tap the four bars to compare the full variation in stretch with a single angular order.
2. In **Atomic observatory**, jump to the settled gold cloud and tap a ring. Inspect the same projected radius under **Radial counts**. Turn momentum to zero under **Scattering** and check that the amplitude equals the electron count. **Ionization** can independently select any of the 118 reported elements.
3. In **A covalent bond**, orbit the cloud and tap its surface to inspect density change from two isolated atoms. Pull H₂ apart halfway through a run, then repeat with frozen coupling. The density changes with separation and the living link carries its previous value forward. Optional sound places the current link on the left and its equilibrium target on the right. In **H₂ feedback**, compare the recorded 0.01 and 0.05 hartree arms against zero feedback.
4. In **Reaction pathways**, choose proton transfer. Use **Find saddle**, then **Find peak**. Compare the saddle-based energy in **Molecule** with **Barrier heights**. Use **Two links** to compare the link paths with distance, alignment, sharing or overlap. Change the direction and response time. The molecular geometry and energies stay fixed. Tap two nuclei in the molecule view to measure the actual three-dimensional distance. **Shuffle controls** always refers to the original score.
5. In **The amide twist**, switch from **Through the bond** to **Density change** and compare 0°, 45° and 90°. Gold marks loss since the flat pose and mint marks gain. The section axes stay fixed to the C, N and O atoms. In **Diffraction**, rotate the molecule to see the directional pattern change while the Debye mean stays constant.

Two companion experiments look underneath the spherical atoms. In [A thread of flux](/genesis/?scene=flux), try to reduce the cost of a flow while maintaining its required endpoints. In [The third electron](/genesis/?scene=exclusion), compare the signed wave and the probability of an outer electron. Then check whether the solver has finished moving.

## What can a settled cloud hide?

**PRELIMINARY / EXPLORATORY · EXP-LP-097B1.** [Stop lithium at 70 updates](/genesis/?scene=exclusion&run=Li24live&view=settling&tick=132). The outer orbital looks quiet. Its projected slope is still about 968 times the target. Continue to [the end](/genesis/?scene=exclusion&run=Li24live&view=settling&tick=192). After 161 accepted updates the remaining slope is about 0.171 times the target. The outer mean radius moved by just 0.0000273 bohr. Solver steps measure progress in an optimization. They have no calibration to physical time.

The [signed fields](../public/data/genesis/atomic.bin) and [full-precision readings](../public/data/genesis/atomic.json) come from seven replays of the revised solver, archived at Foundation `83b6086d8d4b16d8005a2027c0d23bb059f1eedd`. The run used driver `7f21a5a61b1cb013beb15ffe8799e63b48f9e788`. The solver uses a reciprocal Coulomb operator for the direct and exchange terms. The adaptive correction uses the physical field on the smooth branch and the corresponding adjoint derivative. Both fixed and adaptive 24³ comparisons allow 450 iterations and use a tolerance of one millionth. A final convergence check counts as an iteration even if it accepts no new update. The stopping test concerns a constrained slope. It cannot certify a global energy minimum.

The [first run](/genesis/?scene=exclusion&run=Li24prior&view=settling&tick=192) used an earlier operator and a limit of 70. It missed with residual 0.000936. The historical input revision is `0b79d9652ea2080dbc36680363cd43be8392f82c`. The raw first extract remains under `site/references/genesis/097b1-first/`. The portal retains the signed historical lithium field under `Li24prior`. Continue the corrected run from its own step 70 to isolate the effect of taking more steps. The two versions differ in both operator and budget.

On the 24³ grid the corrected living lithium energy is 0.00326236 Ha above the fixed control. The fixed 32³ energy still lies approximately 1.75 Ha above the earlier spherical reference. Grid resolution, the charge model, the choice of spin populations and antisymmetry matter. The strong-field concentration obstruction and the origin of fermionic exchange remain open. These calculations use effective inputs.

The [extractor](../scripts/genesis_atomic.py) reads pinned Git objects. From `site/` in the mother checkout, use `python3 -B scripts/genesis_atomic.py ../foundation`. Supply a second directory argument for a scratch comparison. Run `python3 -B references/genesis/097b1-first/replay.py ../foundation` to verify the older bytes independently. The [regression tests](../scripts/test_genesis_atomic.mjs) check signed voxel decoding against field norms, the two residual tests, iteration budgets, gradient diagnostics and the spectral Poisson baseline.

## What is computed

**PRELIMINARY / EXPLORATORY · Winding.** The browser evaluates the LP-094 rational map and integrates its angular Jacobian over 16,384 nearly equal-area directions. The relief follows the square root of normalized stretch. Playback rotates a reference surface. Energy and shape measurements come from [paired LP-094 calculations](../public/data/physics/nuclei-results.json). Each binding fraction uses the corresponding isolated reference. The shape counts and binding energies can refer to different grids. Fusion dynamics and the physical nuclear mass scale remain open.

**Shape spectrum** projects this analytic stretch onto real spherical harmonics. Each of the 12 strengths for orders 2, 3, 4 and 6 and windings 2 through 4 agrees within 0.0000008 with the 48 × 96 Gauss–Legendre and longitude quadrature in LP-094. The left globe displays fractional variation from the mean. The right displays the selected order’s contribution on the same scale. Gold marks positive contributions and mint marks negative ones. The spacing between successive contours equals one quarter of the mean. The four orders represent only part of the full spectrum. A separate direct Legendre sum checks the signed probe.

**PRELIMINARY / EXPLORATORY · Atoms.** Twenty [adaptive LP-095 R2 histories](../public/data/physics/periodic-table-density.json) contain 84 radial quadrature nodes per frame. The browser evaluates the spherical form factor on each profile. The displayed shell observable is `r q(r)`, with `q(r)` already including the shell area. Radius is displayed on a logarithmic scale offset by 0.005 Bohr radii. The cut clips the optical display. A tap samples the projected radius in the central plane. The recorded checkpoints are optimizer states with uneven time spacing. The [ionization series](../public/data/physics/periodic-table-results.json) includes 98 direct NIST references, 10 evaluated references and 10 absent references. Seven elements have at least one incomplete screened calculation.

**PRELIMINARY / EXPLORATORY · Diatomics.** The [bond extract](../public/data/genesis/matter-bonds.json) covers three orbital bases, 18 distances and three electronic states. The pinned solver recovers the spin-summed one-particle density matrices for full configuration interaction in singlet and triplet H₂ and restricted Hartree–Fock in He₂. The display evaluates contracted Gaussians in the plane through the molecular axis, exploiting axial and midpoint symmetry. Helium uses its own colour scale. The unaltered browser run advances the U(1) CliffordCLR link from 0.5 for 800 fourth-order Runge–Kutta steps of 0.05. This live calculation reads a supplied alignment. Frozen coupling is a static control.

The **Bond cloud** renderer casts rays through a 241 × 145 cylindrical grid of the molecular density. Surface colour represents molecular density minus the sum of two isolated 1s densities in the same orbital basis. Mint marks gain and gold marks loss. The colours use nonlinear contrast relative to the selected surface level. The rings on the surface are spaced a quarter Bohr radius along the molecular axis. The marker through both nuclei shows K. A tap finds the first density crossing against the full contracted orbitals and marks all symmetry-equivalent azimuths. Connectivity depends on the selected density level. A connected surface alone establishes no binding energy.

**PRELIMINARY / EXPLORATORY · Feedback.** The separate 6-31G(d,p) restricted Hartree–Fock sweep reoptimizes the orbitals with a link contribution to the energy. Its 33 samples and three equilibria are recorded. At a supplied scale of 0.05 hartree the equilibrium length changes from 1.38436 to 1.37895 Bohr radii. Deriving that scale and the effective electronic Hamiltonian from the underlying lattice remains open. LP-096 R1 passed 11 of its 12 gates. G07 required every sampled He₂ interaction energy to be positive. At 6 Bohr radii the largest basis gives −1.605 μEh while STO-3G gives a positive value. The failed check remains visible. A small negative tail can reflect basis sharing.

**PRELIMINARY / EXPLORATORY · Reactions.** The [reaction extract](../public/data/genesis/matter-reactions.json) contains local mass-weighted intrinsic reaction coordinates, abbreviated IRC. The ends can lie far from relaxed reactants or products. The measured coordinate is signed distance from the known saddle in √u a₀. Film speed has no physical time interpretation. The **Molecule** chart sets the saddle to zero. **Barrier heights** adds the source barrier to each energy and names the resulting zero. The fluoride plot keeps saddle A at zero. Its absolute barrier is missing. Comparisons are the literature values transcribed in the original experiment. Energies below are in kcal/mol.

| LP-096 R1 path | Images | Energy and reference | Archived comparison | Primary peak in √u a₀ |
| --- | ---: | --- | --- | ---: |
| H₂ + D exchange | 27 | 17.881 above separated reactants | QMC 9.61 | +0.060 |
| Malonaldehyde proton transfer | 27 | 10.274 above optimized minimum | CCSD(T) 4.10 | +0.200 |
| Chloride exchange | 27 | 15.395 above entrance complex | CCSD(T) 13.40 | +0.130 |
| Diels–Alder | 21 | 41.144 above separated reactants | Approximate CCSD(T) / DFT 24.50 | +0.060 |
| Amide addition | 23 | 52.776 above separated reactants | Missing | +0.200 |
| Fluoride attack, channel A | 23 | Absolute barrier missing. Saddle B lies 23.229 above A | Missing | +0.060 |

The chloride barrier above separated reactants is 6.434 kcal/mol, with an archived comparison of 2.80. The Diels–Alder reference uses two fragments relaxed separately from the saddle. The driver identifies the starting butadiene fragment as s-cis. The R1 receipt leaves the match to the literature reference conformation unverified. Amide dehydration has a separate saddle at 53.783 kcal/mol above the same separated reagents. The archive gives no IRC for dehydration or fluoride channel B. The six traced saddles and both additional saddles each have one unstable mode at displacements of 0.002 and 0.001 a₀. The symmetric FHF⁻ minimum has none.

The [nuclear coordinates](../public/data/genesis/matter-geometry.json) cover all 148 images in the original atom order and unscaled Bohr positions. The six replays matched every archived IRC field with zero numerical difference, including both endpoint geometries on each path. The intermediate coordinates come from the matched replays. Playback visits every image in order, repeating a few images for shorter paths so all six use the same number of ticks. Only the centres of the displayed spheres encode those coordinates. Marker radii and scaffold lines are visual conventions.

After a jump to a selected image, playback fits the remaining path to the remaining ticks. A late jump back can therefore skip images. The energy chart still allows direct access to every image. The browser recomputes two link histories on the archived electronic alignments, with 80 fourth-order Runge–Kutta steps per interval. Each interval takes the chosen response time multiplied by the greater of 0.05 and the absolute change in path coordinate. Above alignment 2/3 the initial link is at least 0.02 on each new interval. The original forward calculation uses 500. Reverse starts at the opposite end. Frozen links have zero flux by design.

The default score sums the absolute link derivatives on the unequal grid. The Diels–Alder implementation uses the magnitude of the cyclic six-carbon electronic trace alone despite the longer signal name in the JSON. Its link flux peaks at +0.690. Shuffle controls replay 200 permutations, then all nonzero circular shifts and 40 contiguous block permutations using the original seed 20261215. The exported counts reproduce the original mean absolute errors. These controls rearrange a score on a known path. They do not demonstrate prospective saddle discovery.

The **Forward and reverse** view compares both directions at the same response time. The area under their summed absolute difference matches the archived area at 500. The source's separate slow comparison uses 20 forward and 500 reverse. The numerical tests repeat both comparisons. Link crossover uses linear interpolation of the scalar difference. The action selects the nearest actual image. The white dotted guide in the ring and addition cases records an extra geometric distance only.

**PRELIMINARY / EXPLORATORY · Formamide.** The [torsion scan](../public/data/genesis/matter-torsion.json) rotates only two N–H vectors at seven angles. Each 81 × 81 plane spans six Bohr radii in both directions halfway from C to N, with projected O pointing up. The orbital evaluation computes total electron density directly. Six signed differences from the planar field are formed before encoding. One planar density and six differences use 16-bit samples. The exact midpoint value is stored separately. The second C–N singular value falls by about 0.1493 while the midpoint gains about 0.002217 e/a₀³. The rigid electronic cost does not measure a free energy or establish polypeptide folding.

**PRELIMINARY / EXPLORATORY · Independent atoms.** The [T0 scattering extract](../public/data/genesis/matter-scattering.json) supplies 24 amplitudes per neutral element over 0.3 to 6 Å⁻¹. The molecule backdrop sums isolated atomic columns. The diffraction disk uses angular phases from the projected positions and interpolates amplitudes between the original momenta. Its intensity is normalized by the sum of isolated intensities. The Debye curve evaluates the rotational average using all three coordinates. Deuterium uses hydrogen amplitudes. The construction omits ionization and bond charge redistribution. The separate H₂, He₂ and formamide electronic sections come from their molecular solutions.

**Sonification.** Both instruments with audio map link strength `K` to `196 × 2^(K/2)` Hz. In reactions the left tone follows the gold link and the right follows mint. This mapping is a listening aid.

**PROVEN (Lean 4)** applies only to the cited conditional mathematical statements. The hydrogen dimer bridge requires a substrate, coordination bounds and margins on overlap and bonding. **HYPOTHESIS** covers two external assignments, the map from multi-centre electron density to physical alignment and the energy scale for reciprocal feedback. Both require independent evidence. The website has no runtime Lean kernel.

## Reproduction

From the mother repository root, exercise the committed extracts and the source instruments.

```sh
node --test site/scripts/test_genesis_matter.mjs
node site/scripts/genesis_matter_qa.mjs
(cd site/public/data/genesis && shasum -c matter*.sha256)
```

The second command uses the existing QA browser with in-memory request interception. It exercises WebGL2 where available and forces Canvas 2D in a second pass. Ordinary use and the numerical tests require no Foundation checkout.

Rebuilding the chemistry extracts requires the pinned Foundation Git objects, Python, NumPy, SciPy and a C99 compiler named `cc`. The replay environment used Python 3.11.2, NumPy 2.3.5 and SciPy 1.17.0. Set `FOUNDATION` to the companion repository or worktree containing both revisions. The optional replay takes substantial CPU time. Its separate scratch directory caches completed cases. Keep that directory to resume verification.

```sh
scratch="$(mktemp -d)"
python3 -B site/scripts/genesis_matter_replay.py "$FOUNDATION" "$scratch" --workers 3
python3 -B site/scripts/genesis_matter_data.py "$FOUNDATION" "$scratch" --check
```

Omit `--check` only to regenerate the small JSON extracts and their SHA-256 sidecars. The original LP-096 R1 receipt at Foundation `8991bf39354599224e3a1d93f606bccffdbddafa` has SHA-256 `35645e05d0749a069f1d382b15b3fac94b2434c652c8a5844f77e8c215f1fb6d`. Its clean driver revision is `1d9a7e934b4c998e0eb4cafa3f4f8e416b0c2757`. The scripts read these Git objects, verify their digests and compile the original C99 kernel in temporary storage. They leave all Foundation files untouched.

The replay adds coordinate output and omits unrelated reference calculations and the second Hessian check. The 0.002 a₀ mode that drives the IRC is unchanged. The two-displacement certificates shown come from the archived results. Before exporting a recovered path, the extractor requires exact agreement on every archived IRC field and both saved endpoints. Those matches constrain the reconstruction. They cannot independently verify intermediate Cartesian coordinates absent from the original archive. The replay supplies additional observables only. It creates no new experimental verdict.
