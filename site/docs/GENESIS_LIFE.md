# Genesis Life laboratory

## Story Emerging from the Data

**PRELIMINARY / EXPLORATORY.** The boundary that preserves two rhythms can also hold a disturbance in place. Deep inside one region all 25 disturbed clocks in the adaptive sheet rejoin their usual paths, compared with 22 in the fixed control. Move a smaller disturbance onto the seam and the result reverses. Just two of seven live clocks rejoin their paths, while every fixed clock does. Asking whether each clock returned to its old angle gives yet another answer.

**PRELIMINARY / EXPLORATORY.** A wake can change a path through the surrounding wave. In the solitary trial only the swimmer itself can create that difference. In another trial the marked swimmer can emit in both pools and the only difference is whether its neighbours can too. Turn off sensing and the waves can still differ while the swimmers follow exactly matching paths. The design supplies the bodies, their three clocks and the rule that converts a difference in timing into a turn.

**PRELIMINARY / EXPLORATORY.** Swimmers can leave differences in the links even after every hand has been put back in step. In [After the swimmers](#after-the-swimmers), a quarter turn reveals such a difference. It reaches the path of a new swimmer by a very small amount. Copy the links or remove sensing and the two paths agree again.

These are live, deterministic teaching models. The first borrows a sheet of clocks from the site's [living universe solver](../src/js/physics/life-model.js). The second uses the [Origins clock response](../src/js/genesis/world/field.js) on a periodic surface. The step from a molecular field to an organised sheet is an analogy. There is no simulated chemical origin of life, selection pressure, learned motor policy, target or test of intelligence.

## A seam of cells

**PRELIMINARY / EXPLORATORY.** In `tissue`, each of 364 fixed sites has one phase. Its neighbours occupy a triangular lattice with 1,023 undirected links. Identical signals reach two caps for 180 ticks in the live sheet and fixed control. The caps on opposite sides have opposing signs. The signal and the local two-angle preference use the same equations in both arms. Every link starts at one. Live bonds follow the scalar coherence learning rule with rate 0.39 and release coefficient equal to the circular response at one. The local solver evaluates a short Bessel series. Both sheets use simultaneous Euler steps of 0.1 in a common rotating frame.

**Turn left patch** rotates the hands by 153° in a circle centred four spacings left of the centre. **Turn centre** uses the same radius at the origin. Tap either sheet to choose the nearest site instead. Every turn starts two new references, one from each sheet immediately before this disturbance. Those references retain every earlier intervention and receive subsequent preference changes. They never steer either disturbed sheet.

- **Match** counts touched hands less than 22.5° from their own untouched counterpart at the same tick. The count and denominator appear under each dish.
- **Past** counts touched hands less than 22.5° from the angle each held immediately before the intervention.
- **Outside** counts untouched cells at least 22.5° from their own counterpart. **Last turn** shows the size of each angle discrepancy in coral. Pale rings show the current reference positions.
- **Live contrast** is half the absolute difference between the two regions' mean horizontal projections. The split follows the signal axis. **Junctions** shows the strength of individual connections. The original seam is the set of links that cross the region split.

**PRELIMINARY / EXPLORATORY.** Both examples turn the left patch at tick 350 and observe it at tick 740, with the initial scatter set to zero and no transferred pulse. The reference continues to move. With axis 90° and radius 1.5, the live match count is 2/7 while the past count is 0/7. The fixed control gives 7/7 on both. With axis 0° and radius 2.7, both criteria give 25/25 live and 22/25 fixed. These are two different deterministic preparations. Repeating with a different seed at zero scatter adds no new sample.

The current table records the arm, site, centre, cue sign, axis projection, current and reference phases, the pre-turn phase and patch membership. It stores every edge once, from a site to its east, southeast or southwest neighbour. Empty reference fields mean the sheet has never been disturbed.

## A restless tide pool

**PRELIMINARY / EXPLORATORY.** In `tidepool`, the rectangular 64 × 40 clock field wraps across both seams. The positions and free speeds of twelve swimmers are seeded. Each swimmer has a central phase and one phase at either side. The solitary preset keeps the original gold swimmer and water exactly as prepared for the group.

1. At the beginning of each 0.04-unit step, project the water clocks onto unit vectors. Sum reciprocal sine pulls over four neighbours. Each water link follows the same scalar rule as Origins, with rate 0.65 and release coefficient 1/4. The Bessel ratio is interpolated from a table on the interval from zero to four.
2. The two feelers sit 1.65 body radii forward and 1.52 radii to either side. Each samples the **old** water vectors using bilinear interpolation. No normalisation follows averaging. Opposing hands can cancel. Sensing multiplies the sine torque on the corresponding side clock. Each arm connects to the centre with an adaptive link, initially 0.8. Reciprocal internal pulls have coefficient 0.2.
3. The signed heading change per model unit is the turning gain times the sine of right phase minus left phase. With propulsion enabled, forward speed is 3.5 plus 0.95 times the cosine of central phase. Use the old heading and phases for this Euler step. There is no collision force or access to other bodies' internal states.
4. Once per forward crossing of π the new body emits 1.15 radii behind its updated centre. The phase addition within 3.8 spacings is wake strength times the square of one minus the squared fractional radius. All emissions land on the new water slice. A swimmer can first read the effect on the next step.
5. A manual stir applies the same kick in both pools at a common world coordinate. Its radius is four and its central addition is 2.7 radians. The button uses the live marked swimmer's left feeler. A tap uses the chosen site in continuous coordinates. **Tap to follow** changes only the selected observer until a further intervention.

**At the feelers** turns with the swimmer and keeps its head pointing up. The blue vectors show interpolated water. The shorter gold hands show the side phases. The lens hides other bodies while retaining their effects on the field. **Split paths** retains the last 156 positions, lifted across seams by shortest displacement. The live arrows are mint. Dashed gold lines lead to twin rings. Pink in the background shows the absolute phase difference between the two pools. The dotted segment joins the selected pair. **Local links** shows the clock lattice and internal links. The full map scales to the viewport, rotating on tall screens. Touches use the inverse projection, including in the moving close-up.

**Match twins** and, while the original swimmers are present, any change of twin experiment take a complete, independent copy of the live pool. The currently selected swimmer becomes the focus for this comparison. Selecting another swimmer later leaves that focus in place until the next match. The twin can suppress every wake, allow only the focus to emit, remove sensing, hold just its body links fixed or keep every rule identical. Its water links always change. The fixed body control freezes the actual values at the split.

**PRELIMINARY / EXPLORATORY.** At seed 89, tick 230, the solitary No wakes trial gives a current paired distance of about 0.865 site spacings. In the group No neighbour wakes trial the original gold swimmer is about 7.722 spacings from its twin. These are descriptive examples of different interventions. The controls do not assign value to any route. With Sensing zero against No wakes, the root mean square water gap is about 0.699 radians while every position agrees. The identical twin check requires both gaps to stay exactly zero.

**PRELIMINARY / EXPLORATORY.** In a separate example at seed 89 and tick 600, a sensing gain of 0.8 gives mean internal coupling 2.700 and mean water coupling 2.746. At gain 2.8 the corresponding values are 0.303 and 2.696. An external pull can disrupt internal agreement even where the water remains strongly coupled. These two runs establish no general ranking of sensing strengths.

The current table includes both pools. Water rows give the natural rate and east and south links at each cell, including periodic edges. Swimmer rows give positions, free rate, centre and side phases, both links, heading, pulse count, turning rate, speed and radius. Rows use zero-based indices. Path gap averages current shortest distances across matched bodies. Water gap uses the root mean square of shortest angular differences. The scalar gaps feed no updates.

## After the swimmers

Start at `/genesis/?path=wake`. Each stop continues the same two pools. Choose **Explore freely** to change the time of an intervention. There is also a direct route through **Lift swimmers**, **Level clocks**, **Test one clock**, **Advance once** and **Send two readers**. To choose another site, tap the field after levelling. The centre is fixed in the guided run, independently of the result.

The [recipe](../src/js/genesis/life/after.js) switches off sensing at tick 100, steering at 136, propulsion at 172 and emissions at 210, in both arms. Each event is applied *after* the step of that number. The original control suppresses only the twin's wakes. The bodies, poses, internal links and trails are removed at 236. Both water arrays keep evolving. A blank position gap means no pair exists.

At 270 both phase arrays and both free-speed offset arrays are zeroed. This is a deliberate preparation, separate from the uninterrupted evolution of the links. All clocks continue at 1.23 radians per model unit. At 310, add a quarter turn to the central hand in each pool. Record the four old bond differences before the tick. Advance to 311 and compare each signed short arc against 0.04 times its own bond difference. Also check every site outside the five-site neighbourhood. After this step the prediction no longer applies.

**PROVEN (Lean 4), under stated premises.** [Wake.lean](../public/data/genesis/Wake.lean) extends the Euler rule in [Cone.lean](../public/data/genesis/Cone.lean). During a uniform wait any nonzero link gap retains at least 0.9935 times its magnitude per step in the exact circular response. `read_after_wait` combines the finite bound with the single-edge prediction on an arbitrary choice of angular representatives. A bound of 0.16 radians and the short-arc lemma justify comparing wrapped answers in the admissible band. Nothing here guarantees a difference on an arbitrary edge, a detectable change in floating point or a better route. The implementation uses a linear interpolation table. A separate test exercises a 6,000-tick wait.

**PRELIMINARY / EXPLORATORY.** Seed 89, no incoming pulse. At tick 309 the RMS angle gap is zero and the RMS link gap is about 0.12038. At tick 311 the largest absolute neighbour contrast is about 0.001181 radians. The largest error against the four predictions is below 10⁻¹⁴ radians. The outside contrast is zero. Two identical new swimmers enter at 312. Their left feelers start one spacing east of the test site. Their read-only interaction with the water gives the following comparisons.

| Condition | First neighbour peak in radians | Position gap at 658 in site spacings |
| --- | ---: | ---: |
| Old links, sensing on | 0.001181 | 0.002149 |
| Copy the links at 290 | 0 | 0 |
| Old links, readers cannot sense | 0.001181 | 0 |

**Wake in the links** displays signed contrasts on a fixed scale. **Four neighbours** keeps the first sample on screen. Values are milliradians. **Split paths** leaves positions at their true scale. The small graph plots the last 156 distances with a labelled vertical scale. After a probe, the pink background uses log(1 + gap in microradians) divided by log(1001), capped at one.

**Nothing but clocks** initializes uniform rates and unit links with random angles. **A perfectly quiet pool** starts every hand at zero. Neither creates any swimmers. **Phase windings** counts signed turns in the four shortest arcs around each elementary square, including the seams. Edges within 10⁻¹⁰ radians of a half turn make that square unresolved. Random angles can already contain windings at tick zero. This diagnostic concerns local phase, with no fluid velocity or biological agency assumed.

## Transfer and checks

A pulse carries 32 signed phase samples in half turns and a single overall order value. The receiving sheet or pool samples the profile into its central row and ignores the order for dynamics. A 20-site tissue row is resampled on exit. The pool exports the live water row. No links, positions, reference copies or steering rules travel on. The following garden interprets the pulse under its own rules. Sound maps sheet contrast or three body phases to oscillator gains and frequencies.

**PROVEN (Lean 4)** applies to the conditional statements offered by the shared proof desk. The scalar drift has a potential at fixed alignment. Matching deterministic updates and equal initial states preserve equality. These statements do not verify the browser arithmetic, the approximate responses, the proposed interpretation or the code that prepares a twin.

From the mother repository root, run the following checks. The isolated browser test serves only local source files through the existing QA Chrome session. The optional `--print` switch sends a JPEG data URL to stdout.

```sh
node --test site/scripts/test_genesis_life.mjs site/scripts/test_genesis_wake.mjs
node site/scripts/genesis_run.mjs walk wake 8
node site/scripts/genesis_run.mjs walk wake 9
node site/scripts/genesis_run.mjs run tidepool --preset 9 --tick 658
node site/scripts/genesis_run.mjs run tidepool --preset 10 --tick 658
node site/scripts/genesis_life_qa.mjs
node site/scripts/genesis_life_qa.mjs tidepool close 375 515 49 --preset=2
node site/scripts/genesis_run.mjs run tissue --preset 0 --tick 740
node site/scripts/genesis_run.mjs run tissue --preset 1 --tick 740
node site/scripts/genesis_run.mjs run tidepool --preset 1 --tick 230
node site/scripts/genesis_run.mjs run tidepool --set control=others --tick 230
node site/scripts/genesis_run.mjs run tidepool --set sense=0 --tick 230
node site/scripts/genesis_run.mjs run tidepool --set control=fixed --set sense=0.8 --tick 600
node site/scripts/genesis_run.mjs run tidepool --set control=fixed --set sense=2.8 --tick 600
```
