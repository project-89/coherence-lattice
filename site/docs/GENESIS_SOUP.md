# Two threads in a turning field

## Story Emerging from the Data

**PRELIMINARY / EXPLORATORY.** The gold and mint loops at the [end of Direct 2](/genesis/?scene=soup&view=threads&tick=175) link once. There was no ring in the initial instructions. Pick two spin directions and follow the positions that match. Hundreds of curves at the start give way to one of each colour. This example was chosen for visibility. Its numerical fragility makes it worth studying.

Can one set of directions replace eight? Here two checks let us pool 383 of 512 blocks while retaining the spin winding and every signed clock vortex on the mesh. The very same replacement raises the energy by **54.89%**. Fold a little earlier and two initially identical vortex maps evolve differently. Even before folding, shortening the time step changes the answer for this starting field.

Start with the [guided experiment](/genesis/?scene=soup&path=twist). The [numerical model](../src/js/genesis/soup/lattice.js) evolves a candidate field in dimensionless units. Its unit core is an operational classification from EXP-LP-093. A physical identification with a particle in nature remains open. The next experiment uses a separately specified nuclear model.

## How to look

1. **[Threads](/genesis/?scene=soup&view=threads&tick=175).** Turn the pair with a drag. Change the latitude of the two spin directions. Only the question you ask of the field has changed. A thread can leave one wall and return through the opposite wall. The two sine voices follow the numbers of closed curves. Unresolved links have no number.
2. **[Winding cloud](/genesis/?scene=soup&view=core&tick=175).** The blue and gold clouds mark opposite signs of local oriented volume. Brightness is scaled to this frame. Early colours in a disordered field can be poor estimates. Read the signed degree separately.
3. **[Inside a fold](/genesis/?scene=soup&view=section&tick=175).** Inspect the same cell in the fine field and in the proposed projection. Tap the stack to cut another layer. A boundary around a group marks its treatment in the proposal. Export both fields from Measure.
4. **[Vortices](/genesis/?scene=soup&pair=1&tick=175).** Pink marks a changed signed face, including a move, a disappearance or a reversal. Both copies still integrate the original grid. Choose a copy and use **Apply fold** for a real intervention. A failed test leaves the directions alone.
5. **[Smaller steps](/genesis/?scene=soup&view=resolution).** Choose a row. The dots show complete independent C99 integrations. Only the rings passed the separate unit-core criterion. Blank cells were never run. Full step and Half step start new JS trials.
6. **[All 448 runs](/genesis/?scene=soup&view=cohorts).** Compare boundaries and controls. Use the two menus to select an individual light. The original field is included for three of these runs in the first row. Where Replay appears, it begins at the end of that trial's thermal ramp.

## What actually moves

**PRELIMINARY / EXPLORATORY.** Each of 4,096 sites carries a circle hand and a unit four-vector. Their two alignments contribute one third and two thirds of a shared alignment on each of 12,288 positive lattice edges. Each strength advances with the joint response, coordination six and rate one half. The living model takes a midpoint step in log strength at the old alignment. Holding strengths fixed is a baseline control. The spin energy charges for squared areas of pairs of chords to neighbours on distinct axes. The command **No cost for area** sets its coefficient to zero.

Directions take tangent steps followed by normalization. Backtracking starts over for the hold. Steps 1 to 40 each occupy a display tick. Four steps then occupy a tick, so the end of relaxation at step 440 is tick 140 and the end of hold at 580 is tick 175. Half step doubles the solver counts. Read simulated time in Measure because backtracking can shorten an interval. Ramp 8 ends its original run at 8.6832421875, short of the nominal 8.7.

There are three separate geometric questions.

* **Clock faces.** Sum the four oriented principal turns around each square. Divide by one full turn to get the signed circulation. Draw each nonzero value as a segment of the dual grid. The boundary of every cube has zero net flux.
* **Spin degree.** Split each cell into six oriented tetrahedra and interpolate before normalizing. Count the signed preimages of three targets on the unit three-sphere. Display a degree when the three answers agree. Reversing the diagonal tests mesh sensitivity. The volume integral uses the eleven-point Keast rule. The browser's absolute volume sums absolute **cube totals**. The archive's `B_abs_keast11` sums absolute contributions at a different stage. Only the signed integral is compared between implementations.
* **A visible link.** Express a spin as two complex coordinates and apply a complex linear form. Its two real zeros together cut out a segment inside a generic tetrahedron. [Join segments](../src/js/genesis/soup/threads.js) across shared faces. In one open periodic box with a single compact pair, sum signed crossings and divide by two. Three oblique views must agree. A blank is an undetermined reading. Zero is a determined net count. With more components or noncontractible loops we leave this question open.

## What survives a fold

**PROVEN (Lean 4), conditional.** [Homotopy.lean](../public/data/genesis/Homotopy.lean) treats the exact real interpolation. One common positive projection at the four old and four proposed corners of a tetrahedron keeps every barycentric interpolation away from zero through the deformation. Adjacent faces agree when they use the same corners. The normalized field then has a continuous path. A separate principal-turn bound protects circle circulation throughout a vertex rotation. The changes telescope around a face. The file supplies these sufficient conditions. The displayed numerical degree, the evolution in time and the polygon extraction require separate checks.

**PRELIMINARY / EXPLORATORY.** The [proposal](../src/js/genesis/soup/topology.js) uses the direction of the sum as a test pole and a numerical buffer of 10⁻⁸. It reopens all blocks touched by an unresolved tetrahedron or unsafe edge, then checks again. For each accepted intervention the implementation retains all individual strengths. The number of pooled groups describes the representation of the directions. There is no runtime speed claim.

* The original LP-092 face rule with threshold 0.05 and a six-neighbour halo lets **zero** groups pool at these eleven small endpoints. The archived T4 comparison on a different, deliberately seeded 32³ configuration pooled 70.21% with a relative energy change of 1.97%. The 383-group result uses a new test.
* On Direct 2 at tick 175, checking spin alone lets all 512 groups pool and preserves spin degree −1, while 364 signed faces change. The segment total falls from 270 to 208. Commit is refused. Checking both channels leaves 129 groups open, keeps all 270 segments in place and changes energy by about 712.34 from 1,297.82.
* [Fold once at tick 140](/genesis/?scene=soup&path=twist&stop=4). The committed field preserves the signed faces then. At tick 175 the untouched field has 270 segments and the other has 262. The two spin degrees still agree.

## Which runs are we looking at?

**PRELIMINARY / EXPLORATORY.** The [archive](../public/data/genesis/soup.json) retains 14 configurations with 32 seeds each from T2. Each used a thermal ramp. Among the periodic 16³ trials, the shared adaptive arm had 19 starts with a persistent unit core. The fixed control had 13 and the separately adaptive arm had 12. With open boundaries the shared arm had zero. A unit core must meet the spatial and resolution criteria across the hold. One net turn or a beautiful loop is insufficient. These descriptive counts do not establish a general advantage for adaptation.

The [stored inputs](../public/data/genesis/soup.bin) contain **eight** direct starts without a ramp from a sensitivity test and three selected ramp endpoints from the shared periodic arm. These eleven inputs are examples, distinct from the 448-run denominator. A fresh notebook seed generates its own input. It earns no archived flag.

The [37 step-size runs](../public/data/genesis/soup-time.json) reuse those eleven fields with one, two and four steps per original step. Direct 2 and 3 add eight and sixteen. Six of eleven change degree at the first halving, five at the next. Direct 2 reads −1, −2, −2, −2, −2. Direct 3 reads +1, +1, 0, +1, +1. Finer time steps alone cannot demonstrate a continuum limit.

## Reproduce

From `site/` or the extracted Genesis directory, with Node 22 or newer, run

```sh
node scripts/genesis_run.mjs walk twist 4
node scripts/genesis_run.mjs walk twist 5
node scripts/genesis_run.mjs pair soup --tick 175
node scripts/genesis_soup_exact.mjs
node --test scripts/test_genesis_soup.mjs
```

The [exact audit](../scripts/genesis_soup_exact.mjs) lifts the actual binary64 values of the two Direct 2 fields and the two complex forms into dyadic arithmetic. Integer predicates check spin clearance above 3/5, clock edge clearance above 1/1000 radian, every signed face, a fourth degree target and the two polygonal curves. Four additional projections give signed linking number −1 at both endpoints. This check makes no claim that the individual curves keep their shape throughout the deformation.

The [regressions](../scripts/test_genesis_soup.mjs) also compare linking with a three-dimensional solid-angle integral, differentiate the energy numerically, check both mesh diagonals and verify all 66 original native checkpoints. Tolerances are absolute, including 10⁻⁷ for energy, 5 × 10⁻¹² for mean strength and 10⁻⁸ for signed quadrature. Matching a discrete solver is a different test from convergence.

To regenerate the native evidence, use the [reconstruction script](../scripts/genesis_soup_reference.py) in the mother checkout with a Foundation Git store containing `8991bf39354599224e3a1d93f606bccffdbddafa`. The script verifies the original driver, receipt and Lean digests. Supply an existing worktree path in `FOUNDATION_RESEARCH`. Python with NumPy, SciPy, Matplotlib and a C99 compiler are needed. From the mother root run

```sh
scratch=$(mktemp -d)
python3 -B site/scripts/genesis_soup_reference.py "$FOUNDATION_RESEARCH" "$scratch/replay" --check
python3 -B site/scripts/genesis_soup_reference.py "$FOUNDATION_RESEARCH" "$scratch/time" --check --refine
```

The second run uses the verified input bytes from the website. Both checks compare the new files to the committed copies without modifying the research worktree.
