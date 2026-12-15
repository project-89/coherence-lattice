# The electronic compass

## Story Emerging from the Data · PRELIMINARY / EXPLORATORY

A deuterium atom approaches a hydrogen molecule. Do we know the force on each nucleus well enough to move it? In one deliberately sensitive example this is the difference between predicting a new hydrogen pair and predicting the old one.

[Play the comparison](/genesis/?scene=compass&pair=1). In the first calculation the hand must point accurately enough for both the electronic energy and the force. The second calculation permits a hand that is accurate enough for the energy alone. Both look for a lower state outside the plane of the last turn. The incoming atom C leaves with B in the first calculation. In the second, C leaves alone. At two nearby, less sensitive launch settings the methods agree. A direct electronic calculation at the chosen impact and an independent C99 and NumPy reference both recover BC.

**We selected the offset after a search.** We bisected the change in outcome between 0.8 and 1.0 bohr for the direct, energy-only and dual-check calculations at the coarse time step. We selected 0.988 in the observed disagreement region. This constructed example tests a failure mode. It cannot establish a failure probability, general predictive superiority or a new chemical measurement.

## What a visitor can try

* At [one hand and a bond](/genesis/?scene=bond-clock&tick=0), move the hand. The electron cloud and force depend on the angle. Reflect the hand. Can a cloud look unchanged and give a different force?
* In [Nine petals](/genesis/?scene=compass&tick=168), follow the third nucleus. Select the glass pieces. Each filled area gives the squared value of one coordinate in the current orthonormal frame. The colour gives the sign. Signs are relative. Reversing all signs leaves the physics unchanged.
* In [Force check](/genesis/?scene=compass&pair=1&view=audit&tick=430), pink is the chosen tolerance. Mint gives the largest upper bound and gold the largest observed error across the six force components. Both curves are ratios to the tolerance, displayed logarithmically and clipped from 10⁻⁷ to 10⁷. The trace records the last force of each displayed tick. The counters include every accepted nuclear substep and launch, with shared endpoints counted once. Local force error is evaluated at the same geometry with both methods.
* Keep going with [direct diagonalization](/genesis/?scene=molecule&impact=0.988&tick=390). Change the impact parameter, time step, angular orientation and isotope. The 3D surfaces are calculated from the current density. A nearest pair is provisional until the explicit separation, outward motion and bound-pair tests succeed.

## What drives the nuclei?

**ALGEBRAIC IDENTITY.** The [orbital projection](GENESIS_ORBITALS.md) gives a double-angle hand for real electronic states in the even sector of a two-orbital hydrogen pair. There is a similar hand inside every two-dimensional search plane of a much larger symmetric problem.

1. The [matrix builder](../src/js/genesis/molecule/electronic.js) contracts Gaussian integrals in the overlapping determinant basis. It gives the Hamiltonian H, overlap G and their Cartesian derivatives. The Cholesky factorization G = LLᵀ converts normalized coefficients c to y = Lᵀc. Transform H to A = L⁻¹HL⁻ᵀ. The trial energy is μ = yᵀAy.
2. Form the residual r = Ay − μy of length s. At nonzero residual the current ray and the negative normalized residual define an orthonormal plane. At angle β in this plane the energy is a constant plus a cosine and a sine of 2β. The sine coefficient is −s. [The plane solver](../src/js/genesis/compass/plane.js) advances the doubled angle under a held positive gain for 1.25 units of settling time. Its half-angle error contracts by exp(−1.25 K). Between turns the circular coupling rule uses squared overlap with the **plane** minimum and four RK4 substeps. Rebuild the plane after each turn. Settling time is algorithmic.
3. At release, P = I − yyᵀ. The full test matrix is P(A − (μ+δ)I)P + yyᵀ, with δ = 0.01 hartree. A positive definite matrix excludes lower directions hidden from the last search plane. The implementation uses numerical Cholesky, refusing pivots at or below 10⁻¹⁰. A stationary excited state can have a zero residual. It fails the isolation test.
4. At one accepted geometry the state supplies a partial nuclear force. The derivative of the normalized Rayleigh quotient at a fixed original coefficient direction includes H′ − μG′. Add nuclear repulsion. Differentiating along a moving nonstationary vector would require the extra residual term. This solver checks the fixed-direction partial against the force of a stationary ground state.
5. The [nuclear integrator](../src/js/genesis/compass/motion.js) takes a half kick, proposes a new geometry, and obtains a new force before accepting the drift and the second kick. It carries the coefficients from the previous geometry as a numerical guess, normalizing in the new metric. A failed guard or exhausted correction budget holds the last valid geometry and assigns no chemical outcome.

**PROVEN (Lean 4)** under stated assumptions in [Compass.lean](../public/data/genesis/Compass.lean). The release theorem uses symmetry, unit trial directions, a positive margin and the checked index of a bounded search. In exact arithmetic the test bounds energy excess by s²/δ and the distance to the consistently oriented ground vector by √2 s/δ. Let N be the Frobenius norm of the transformed overlap derivative, and M the norm of the transformed Hamiltonian derivative plus |μ|N. The force error on this component is at most (2√2 M + Ns)s/δ. The instrument takes the maximum across all six components. A finite budget guarantees a stopping point but may withhold the step. The proof does not establish numerical matrix accuracy or a global bound on the nuclear trajectory.

## Matched launches · PRELIMINARY / EXPLORATORY

The initial geometry and velocity match across the two stopping rules. The target is unexcited H₂ at its equilibrium separation in the given basis. The projectile is D, at 30 kcal/mol, starting 6.6 bohr from the target centre and offset by 0.988 bohr. The thresholds are 10⁻⁵ hartree and 10⁻⁵ hartree per bohr. The launch electronic guess occupies the symmetric A+B direction twice and C once. In the table, misses count force samples with any Cartesian error above tolerance. Time is detector time in fs, not a chemical rate. Work is the number of plane turns.

| Release | Step (fs) | Pair | Time (fs) | Deflection | Misses / accepted | Turns |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Energy and force | 0.030 | BC | 45.300 | −88.638° | 0 / 1,511 | 27,132 |
| Energy only | 0.030 | AB | 49.020 | +120.670° | 1,060 / 1,635 | 1,435 |
| Energy and force | 0.015 | BC | 45.300 | −88.641° | 0 / 3,021 | 51,354 |
| Energy only | 0.015 | AB | 48.135 | +122.725° | 2,112 / 3,210 | 1,898 |

At the coarser step the dual-check arm's peak component error was 4.26 × 10⁻⁹ hartree per bohr. For the energy-only arm it was 3.42 × 10⁻⁴ even though peak energy excess stayed below 3.22 × 10⁻⁷ hartree. Tightening only the energy tolerance to 10⁻⁷ recovered BC on this shot. At 0.8 bohr both methods gave BC. At 1.0 bohr both gave AB. Holding the electronic coupling at 1.25 gave BC in 26,092 turns. Reinitializing the electronic direction at every geometry while retaining the adaptive gain gave BC in 44,584 turns. These controls separate continuation from gain adaptation. Neither provides a wall-clock speed claim.

**Limits.** The [small-basis reference](GENESIS_MOLECULE.md) overestimates the symmetric barrier, 20.57 versus the archived 9.61 kcal/mol quantum Monte Carlo comparison. All calculations here share that modelling limitation. The Coulomb operator, atomic functions, electron statistics, spin sector, masses and classical nuclear integrator are inputs. A rearrangement inside a model cannot establish a first-principles derivation of those inputs. Electronic transitions, larger basis sets, nuclear tunnelling and experimental distributions remain open.

## Reproduce the checks

The extracted kit and the site repository use the same local runner. From their respective roots run

```sh
node scripts/genesis_run.mjs pair compass --tick 430
node scripts/genesis_run.mjs run compass --preset 1 --set fine=true
node scripts/genesis_run.mjs run compass --preset 1 --set fine=true --set rule=energy
node scripts/genesis_run.mjs run compass --preset 1 --set frozen=true
node scripts/genesis_run.mjs run compass --preset 1 --set cold=true
node scripts/genesis_run.mjs run compass --preset 1 --set audit=false
node scripts/genesis_run.mjs run molecule --set impact=0.988
```

With `audit=false`, no three-electron diagonalization supplies any decision. The separate two-centre reference still sets the initial bond length and verifies the outgoing binding energy. The optional audit computes a full answer after accepting each geometry. The [integration tests](../scripts/test_genesis_compass.mjs) replace the three-electron reference function with one that always throws and require the same final state, turns and nuclear velocities as the audited path.

The [independent reference](../public/data/genesis/compass-reference.json) uses the C99 kernel plus NumPy forces from energy differences. The first two resolutions contain sampled trajectory records. The two finer ones retain final samples. They all yield BC under the same detector. The reference is independent in force calculation and still uses the same basis and physical assumptions. Use the prerequisites in [Three electrons](GENESIS_MOLECULE.md) and the pinned Foundation Rung 2.5 checkout. From the mother repository root run

```sh
scratch=$(mktemp -d)
python3 -B site/scripts/genesis_molecule_reference.py "$FOUNDATION_RESEARCH" "$scratch/ref" --compass --check
cd site
node --test scripts/test_genesis_matrices.mjs scripts/test_genesis_compass.mjs
```
