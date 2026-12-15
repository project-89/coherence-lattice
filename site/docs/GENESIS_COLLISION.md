# Genesis · A single collision

## Story Emerging from the Data

**PRELIMINARY / EXPLORATORY.** Giving a collision enough energy to clear the saddle still leaves open which atoms escape together. The phase of the target's vibration changes where the middle hydrogen is going when the third atom arrives. At 15 kcal/mol of impact energy and 4 kcal/mol of vibration, starting at 60° lets D leave with H. At 240° the two original H atoms leave together. In another shot the two distances cross twice before D retreats. The experiment therefore waits for separated, receding fragments before assigning a channel.

Open [A single collision](/genesis/?scene=collision) in Matter. These are new browser trajectories on a sampled electronic energy surface. The separate [Reaction pathways](/genesis/?scene=reactions) instrument follows the archived intrinsic reaction coordinate, a local geometric path without a physical clock.

## Read the instrument

- **Collision** shows the projected three-electron density in the centre-of-mass frame. The nucleus markers share the horizontal scale of the trails below. Gold and white start as H₂. Mint marks the atom arriving from the right. Down the plot is further back in time. The initial arrows show the launch velocity multiplied by 3 fs, with values in a₀/fs. Tap the cloud for a density reading at a fixed point.
- **[Electron cloud](/genesis/?scene=collision&view=volume)** traces rays through the interpolated local electron density. Drag to orbit and scroll or pinch to magnify. Shift plus an arrow key rotates the keyboard view. Tap to find a peak along a viewing ray. The gold ring marks points at the same axial position and radius, which have identical density by symmetry. The ring stays at those coordinates as the nuclei move. Clear the probe to see the selected surface level again.
- **Energy surface** maps the original pair distance horizontally and the incoming pair distance vertically. Each is in Bohr radii (a₀). The upper-right inset magnifies the saddle region on the same axes. The amber contour is the launch energy, the ring marks the archived saddle, the dashed line joins its recorded path images and the solid line shows this shot. Tap either map to inspect a possible geometry without changing any forces.
- **Energy & links** compares kinetic and potential energy with the white total and the dashed saddle height. The lower panel shows the two living U(1) CliffordCLR links. Grey vertical marks locate changes in the ordering of the distances. Mint marks the first reversal of the link order. Tap the curves to sample the recorded past. Optional stereo tones map the two links to pitch. The frozen baseline control holds both links fixed.
- **[Outcomes](/genesis/?scene=collision&preset=7)** opens an archive of simulations at two integration steps. Tap a square to inspect that exact launch and **Launch this shot** to recalculate it from scratch in **Collision**. Switch to **Electron cloud** for a three-dimensional density reading. A tap alone leaves the live trajectory unchanged.

### Three neighbouring phases

**PRELIMINARY / EXPLORATORY.** At 16 kcal/mol of impact energy and 3 kcal/mol of H₂ vibration, the D projectile can leave alone, stay in the encounter through the end of the window or leave with H. Those three outcomes sit next to one another if you follow the cycle from 345° through 0° to 15°. The top and bottom rows of **The missing verdict** meet across the phase wrap.

| Launch phase | Channel | Time at 0.01 fs steps | Time at 0.005 fs steps | Distance crossings at the two steps |
| ---: | --- | ---: | ---: | ---: |
| 345° | Return | 55.05 fs | 55.050 fs | 0, 0 |
| 0° | Unresolved | 72 fs limit | 72 fs limit | 4, 2 |
| 15° | Exchange | 50.26 fs | 50.260 fs | 1, 1 |

The map uses **Incoming atom** and **H₂ vibration** to select a slice. With nonzero vibration, each of 24 rows sets the launch phase in 15° increments. Each of 41 columns sets impact energy from 6 to 26 kcal/mol in 0.5 kcal/mol increments. A setting of 360° returns to 0°. At zero vibration all phases describe the same preparation. The overview therefore shows the quiet row once and eight excited rows at 0°. A custom setting between slider samples previews the nearest available sample in the chosen mode. Every selectable cell corresponds to a recorded launch.

Amber marks a return and blue-green an exchange. Within each channel brighter cells took longer to reach the detector. The nominal 0.01 fs step supplies the map colours. Small gold rings identify the two returns with a second distance crossing. A pink diamond marks the timeout. The legend counts the visible samples only. A change of colour between adjacent launches locates a difference on this grid. It leaves the behaviour between samples open.

Where space permits, the white frame enlarges into a second map of detector times rounded to tenths of a femtosecond. Tap either map to store the same point on the full grid. **Measure** exposes the two step sizes, times and crossing counts for that selection. The 72 fs limit on the pink cell is a censoring time. Both its live and archived exchange readings stay blank. **Launch this shot** offers only the isotope, impact energy, vibration and phase to the solver. The current time step and observer controls remain available. No archived time, coordinates, detector result or crossing history enters the new trajectory.

### Reproducible preparations

**PRELIMINARY / EXPLORATORY** applies to every row below. Each launch uses the same surface and the same 6.6 a₀ detector. Times are first detector samples at the default 0.01 fs integration step. The extra hydrogen in the H case is tagged only for classical identity tracking.

| Preparation | Incident, kcal/mol | Vibration, kcal/mol | Phase | Incoming | Channel | Time, fs |
| --- | ---: | ---: | ---: | --- | --- | ---: |
| Turn back | 12 | 0 | 0° | D | H₂ + D | 49.55 |
| Trade partners | 23 | 0 | 0° | D | H + HD | 36.41 |
| One half-cycle apart | 15 | 4 | 60° | D | H + HD | 47.44 |
| Fork and change phase | 15 | 4 | 240° | D | H₂ + D | 50.17 |
| The mass test | 18.5 | 0 | 0° | D | H + HD | 48.27 |
| Fork and change isotope | 18.5 | 0 | 0° | H | Original pair retained | 48.88 |
| A false start | 16.5 | 3 | 345° | D | H₂ + D after two crossings | 61.76 |
| Still undecided | 16 | 3 | 0° | D | Unresolved | 72.00 limit |

In **Trade partners** the gaps change order at 19.42 fs and the default observer links at 22.24 fs. A slow or frozen observer gives the identical trajectory. The response time is a supplied display parameter. A delay in the link signal cannot be interpreted as a measured physical delay.

Pause **Trade partners** at tick 162 (19.44 fs) in **Electron cloud**. Under More controls, raise **3D shell density** from 0.045 to 0.200 e/a₀³. The highlighted surface separates into three lobes even though the nuclear positions and electronic state have stayed fixed. At this geometry both pair midpoints fall between those levels. The connectedness of a visible surface depends on where you choose to draw it. Only the outgoing detector assigns an exchange.

## How one shot is calculated

**PRELIMINARY / EXPLORATORY · Electronic surface.** The [data generator](../scripts/genesis_collision_data.py) calls the pinned LP-096 R1 unrestricted Hartree–Fock solver at three collinear unit charges with three electrons, a doublet determinant and 6-31G(d,p). At every knot it stores energy including nuclear repulsion, both analytical derivatives, two electronic alignments and spin squared. Energies use the independently recomputed reference of optimized H₂ plus an isolated atom. Isotopic substitution changes only the mass. The archived UHF barrier is 17.880639 kcal/mol. The same source quotes a quantum Monte Carlo comparison of 9.61 kcal/mol. The discrepancy is large. The largest sampled unrestricted spin squared is 0.88641 compared with 0.75 for a pure doublet.

The 93 nonuniform knots along each distance run from 0.90 through 7.02 a₀. At least one gap must be at most 2.22 a₀. Reflection exchanges the two end nuclei, giving 3,195 independent electronic solves. Bicubic Hermite interpolation uses a single mixed derivative per knot, averaging estimates from the two gradient components. Differentiating this same interpolant supplies the forces. The code stops before extrapolating outside the grid. Alignments and spin use bilinear interpolation. No reaction outcome, barrier switch or trajectory from the archive drives the integrator.

**ALGEBRAIC IDENTITY · Forces.** For positions x₁, x₂, x₃ in order, let a = x₂ − x₁, b = x₃ − x₂, P = ∂V/∂a and Q = ∂V/∂b. The chain rule gives the three forces (P, Q − P, −Q), whose sum is zero. The sum of kinetic energy and V is conserved by the continuous, time-independent classical model. The finite-step browser calculation reports its largest observed energy error separately.

**PRELIMINARY / EXPLORATORY · Dynamics.** The target centre and projectile start 6.6 a₀ apart. They have zero net momentum and relative speed set by the selected impact energy and reduced mass. The unexcited starting H₂ gap is the isolated optimum at 1.384364 a₀. Residual interaction shifts the initial potential to about −0.002925 kcal/mol. With vibration energy W and phase φ, the target receives internal kinetic energy W cos² φ and extra potential W sin² φ. A scalar solve adjusts the gap on the actual surface with the target centre held fixed. The signs of cos φ and sin φ select the stretch velocity and displacement. This convention defines a reproducible classical launch phase.

Velocity Verlet advances the nuclei by 12 steps of 0.01 fs per tick, or 24 steps of 0.005 fs under **Halve the time step**. The conversion from kcal/mol and u to squared a₀/fs uses the driver's angular-frequency conversion and the speed of light. The first receding atom–pair centre-of-mass separation of at least 6.6 a₀ assigns the exit. The reading then holds. An unresolved shot at 72 fs and a departure from the supported grid both give an empty exchange metric. Neither is counted as a return.

**PRELIMINARY / EXPLORATORY · Density.** On 828 geometries, every second knot, the extract stores the lower triangle of the spin-summed density matrix in the two s contractions and one axial p orbital per atom. Omitted transverse matrix entries are below 4 × 10⁻¹⁶ in magnitude. Reflection reverses the axial p orbitals. After bilinear interpolation of the matrices, the browser evaluates the contracted Gaussians centred at the current nuclei. The local density in electrons per a₀³ is χᵀPχ. Only the **Collision** projection adds a line integral factor √(π/(α + β)) for each Gaussian pair, yielding electrons per a₀². Coarse interpolation and signed 16-bit packing slightly perturb the electron count.

**PRELIMINARY / EXPLORATORY · 3D display.** For three collinear centres in this occupied basis, the local density depends on axial position z and transverse radius √(u² + v²). WebGL2 traces each orthographic camera ray through those physical coordinates. A single meridian of the local field suffices to evaluate every azimuth. Samples span ±8.5 a₀ along the beam and 4 a₀ radially, with 20 intervals per a₀ during playback and 36 while paused. The renderer uses bilinear filtering, a finite optical window around the nuclei and a reduced pixel budget during motion. Highlights indicate the selected density level. Lighting, opacity, colour and nucleus marker sizes are illustrative. The Canvas 2D fallback shows the peak along each ray and keeps the orbit controls. Both modes use the same numerical probe, which refines candidate peaks directly on the continuous orbital expansion. It reports the underlying uncompressed value.

**PRELIMINARY / EXPLORATORY · Living links.** The direct solver obtains each alignment from the leading singular value of an interatomic density block weighted by its valence overlap factor. Two diagnostic U(1) CliffordCLR links begin at their respective fixed points. The browser advances them by RK4 using the average endpoint alignment on each nuclear substep. As in the LP-096 observer, alignment above 2/3 allows a minimum seed of 0.02. The default response is 12 dimensionless relaxation units per fs. These links read the electronic geometry without supplying nuclear forces. A frozen control sets both coupling derivatives to zero.

## Checks and limits

**PRELIMINARY / EXPLORATORY · Numerical checks.** Fresh electronic calculations cover all 27 R1 path images and 128 additional off-grid points. The maximum absolute interpolation differences on these samples are 0.000083 kcal/mol in energy, 0.00534 kcal/mol/a₀ in a derivative and 0.000349 in electronic alignment. The energy at the archived saddle differs by 0.0000023 kcal/mol. Its two collinear curvatures retain opposite signs. At 81 points on the R1 path, independent 400-point numerical line integrals of the unrounded density differ from the browser projection by at most 0.000117 e/a₀². These sampled errors give no uniform guarantee between checks.

Independent Cartesian evaluation of all nine basis functions checks the radial reduction. Numerical integration of the local density at the same 81 points recovers the browser's analytic projection within 3 × 10⁻¹⁴ e/a₀². On 3,060 sample points over five frames, the display grid before GPU conversion differs from the continuous interpolated density by at most 0.00184 e/a₀³ during motion and 0.00075 e/a₀³ while paused. This comparison measures discretization alone. Point readings bypass the display grid.

Two separate trajectories recomputed the electronic force directly at every 0.04 fs step. At identical 0.04 fs integration steps the interpolated and direct bond distances agree to within 0.000020 a₀ over the saved samples. At the default browser step they agree to within 0.000027 a₀ at shared sample times. The finer detector can stop up to one coarse step earlier. Peak absolute energy drift in the 12 and 23 kcal/mol browser shots is 0.00000122 and 0.00000901 kcal/mol respectively.

The exhaustive resolution check covers 15,826 distinct slider preparations, omitting duplicate phases at zero vibration and the redundant 360° endpoint. At both resolutions, 8,536 returned, 7,289 exchanged, one timed out and none left the grid. Every detector classification agreed. Maximum energy drift dropped from 0.00026435 to 0.00006613 kcal/mol on halving the step. These counts describe a deliberately spaced numerical grid. They carry no thermal or experimental weighting.

The [original CSV](../public/data/genesis/launches.csv) contains both detector records and both energy drifts. A complete repeat with Node 24.20.0 reproduced all 1,508,093 bytes, SHA-256 `7b97042100e3c489b238c50329f79d7dea7970d6afd831f7e2992420378656ff`. The [browser index](../public/data/genesis/launches.json) has SHA-256 `32fc3c875bc73a78a5cc3b1117d3c89f7c4325cbef26ed72857c9b99326e7111`. It stores the nominal step count, the difference of the fine count from twice that count and a code for the two channels and crossing counts. Multiplying by the two step lengths recovers the source time values exactly. The numerical tests check every indexed cell against the original CSV.

The **Still undecided** shot is deliberately retained. Halving the step changes four distance crossings to two, and both runs stay unresolved at the detector. A small energy drift alone cannot guarantee a stable detailed trajectory. This educational experiment follows one collinear Born–Oppenheimer surface. It omits bending, tunnelling, nuclear zero-point motion, electronic transitions and correlated electronic dynamics. It establishes no experimental yield or rate. LP-096 R1 passed 11 of 12 upstream gates. Its independent G07 helium check failed. Those verdicts do not validate the new grid or browser shots.

**PROVEN (Lean 4)** is limited to the cited conditional mathematical facts in Module 96. In particular, continuous links that reverse their strict ordering have a crossing. The proof establishes no detector outcome or runtime accuracy.

## Reproduction

The [surface extract](../public/data/genesis/collision.json) has SHA-256 `96cdfb634c0c988f28cc154bdbeca5c97b1cec959f492169f6efbcae3630778c`. From the mother repository root, the following commands check the extract, pure numerical module, replay, and isolated Chrome renders. They need no Foundation checkout or site build.

```sh
(cd site/public/data/genesis && shasum -a 256 -c collision.json.sha256 launches.csv.sha256 launches.json.sha256)
node site/scripts/genesis_collision_launches.mjs --check
node --test site/scripts/test_genesis_collision.mjs
node site/scripts/genesis_collision_qa.mjs
```

The optional exhaustive comparison and independent electronic rebuild keep receipts in a fresh external directory. The sweep loads only the sampled electronic surface. The [index generator](../scripts/genesis_collision_launches.mjs) rebuilds the compact JSON and sidecars from the checked CSV when run without `--check`. For the separate electronic rebuild, set `FOUNDATION` to the checkout containing the pinned Git objects. The electronic generator uses the existing Matter loader, Python 3.11.2, NumPy 2.3.5, SciPy 1.17.0 and the source driver's strict C99 compiler command. No network call, external dataset or Foundation write is involved.

```sh
scratch="$(mktemp -d)"
nice -n 15 node site/scripts/genesis_collision_sweep.mjs > "$scratch/resolution.csv"
cmp "$scratch/resolution.csv" site/public/data/genesis/launches.csv
nice -n 15 python3 -B site/scripts/genesis_collision_data.py "$FOUNDATION" "$scratch/solver" --check
```

The rebuild uses Foundation receipt revision `8991bf39354599224e3a1d93f606bccffdbddafa` and driver revision `1d9a7e934b4c998e0eb4cafa3f4f8e416b0c2757`. It verifies the source receipt, basis, driver and C99 digests, records unrounded electronic solutions in the external scratch directory, then compares the public bytes and checksum. Omitting `--check` regenerates the public extract and sidecar. A second clean extraction on the stated environment matched byte for byte.
