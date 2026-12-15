# Two routes around a square

## Story Emerging from the Data

**ALGEBRAIC IDENTITY** · On one axis both paths give the same spin. Open a right angle between the axes and two quarter-turns leave the transported frames 120° apart. With two half-turns the ordinary frames coincide again, while the spins have opposite signs. The sphere keeps that distinction visible.

**PRELIMINARY / EXPLORATORY** · The lattice can change its response to the turns without changing the turns themselves. In the matched disturbance preset, the living links reach a mean strength of 1.4192 at tick 360. Their mean alignment is 0.8832, below the frozen control’s 0.9014. This is a single deterministic preparation at seed 89. All 144 edges enter the alignment mean, including edges that have become weak.

## Reading the instrument

- Drag to orbit. Tap a wheel to apply the same phase kick in both trials. The highlighted square is an incident face in the x,y plane. The solid path takes x first. The dashed path takes y first.
- Tap the sphere or choose **Swap turns** to exchange the prescribed turns on the whole lattice. Both endpoints move to the other path’s position. The gap stays fixed.
- Pause and choose **Change frames** to transform all 64 spins in each trial and all directed transports consistently. The bead directions change. The original frame is used for the sphere and the pulse export. **Measure** reports the largest change in any of the two trials’ bond alignments or the loop trace during the switch.
- Choose **Living and frozen** for a side-by-side comparison. Both sets of spins keep moving. Only the living bond strengths change. The highlighted path overlays in the first view mark transport order independently of bond strength.
- Keyboard controls include **Swap turns**, **Change frames** and **Nudge spin**. Focus the canvas, move the probe with arrow keys and press Enter to intervene. Shift plus arrows rotates the camera.

## Geometry and dynamics

**ALGEBRAIC IDENTITY** · Use unit quaternions in the even Clifford algebra Cl⁺(0,3), with the generator convention ij = k. In the original frame, the two turns have angle θ about axes at ±γ/2 from i in the i,j plane. For either ordering the j component cancels. The two k components are opposite, with magnitude sin(γ) sin²(θ/2). The sphere therefore uses exactly the real, i and k coordinates of each product. Its curves sweep θ from zero to the chosen angle. The faint fan shows smaller γ. The gap is the chord in quaternion space, before projection onto the screen.

**ALGEBRAIC IDENTITY** · A positive edge transports the spin at i to site j by left multiplication with U. The relative spin is the inverse of U qᵢ times qⱼ. Its real part c is the transported alignment. Its imaginary part times K gives the torque in i’s moving frame from the energy −Kc. The reciprocal edge gives the opposite torque. Under a frame change the endpoint factors cancel in the relative spin. The round trip changes by conjugation, preserving its scalar trace.

**PRELIMINARY / EXPLORATORY** · There are three open directions of length four. The z transport is identity before re-expression. All bonds start at K = 1.2. Use the bulk coordination parameter r = 6 even on the boundary. Add the free rate along i to the summed body torques and right-multiply each spin by the exponential of this velocity times 0.04. Update each living K from the same old state using CliffordCLR with rate 0.65 and response I₂(2K)/I₁(2K). The implementation cancels a common K from the series before division. A fixed connection is supplied to the two trials. This is a classical oscillator example with prescribed geometry. It makes no claim to derive a quantum particle, a spacetime or a gauge-field equation.

**PROVEN (Lean 4)** · Foundation revision `8991bf39354599224e3a1d93f606bccffdbddafa` supplies the three statements listed in the [instrument](../src/js/genesis/spin/index.js). They cover the clock and quaternion specializations, invariance of the energy and closed-loop scalar, and the existence and uniqueness criterion for a positive SU(2) coupling equilibrium under fixed positive alignment, rate and coordination. The criterion becomes c > 2/3 here. The actual alignment varies. These theorems do not certify browser arithmetic or make a convergence claim for this driven experiment.

## Transfer and reproduction

**PRELIMINARY / EXPLORATORY** · An incoming pulse sets the 32 circle phases at sites 16 through 47, ordered by x + 4y + 16z. For export, return each living spin to the reference frame. For coordinates (a,b,c,d), keep the phase of a + bi divided by π, using c + di when the first pair has magnitude at most 10⁻¹². Order is the length of the mean unit phasor from these 32 values. Other spin components, link strengths, free rates and time history stay behind.

From the repository root, run these commands without a transferred pulse.

```sh
node --test site/scripts/test_genesis_spin.mjs
node site/scripts/genesis_run.mjs run spin --preset 0 --seed 89 --tick 360
node site/scripts/genesis_run.mjs run spin --preset 1 --seed 89 --tick 360
node site/scripts/genesis_run.mjs run spin --preset 2 --seed 89 --tick 360
```

The first preset opens the axes in 45 two-degree steps from tick 36 through 168. The second uses perpendicular half-turns. The third applies a 110° phase kick at site 53 at tick 150. The table exports one row per positive edge, including both endpoint spins in both trials, the shared directed transport and the two alignments and strengths.
