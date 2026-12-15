# Genesis wave microscope

## Story Emerging from the Data

**PRELIMINARY / EXPLORATORY.** The hands inside a nearly flat patch agree almost perfectly. Treating that patch as a solid piece still makes a gentle wave disappear far too quickly. Letting every link between two block centres take its share of the bend recovers most of the measured lifetime. A shorter, stronger wave can reverse the ranking, and an entire wave can hide inside each apparently motionless block.

## At the instrument

- Open [the gentle wave at tick 299](/genesis/?scene=microscope&tick=299). The surface shows fine phase on one physical layer of a periodic 32³ cube. Height and colour encode the angle, with the display range fixed between interventions. The highlighted row feeds the profile below. Pale blue dots are the actual fine hands, orange squares are rigid representatives and mint rings are Kirchhoff representatives. The connecting lines guide the eye. Percentages compare each projected amplitude to its own launch value.
- [Compare 4³ and 8³ blocks](/genesis/?scene=microscope&pair=1&tick=299). In **Decay & loss**, the vertical axis gives the wave fraction and the labels compare each fitted decay rate to the fitted fine rate. Diamonds locate the archived D2 endpoint reconstructed from its rates. The continuous traces come from the live models.
- Tap a slope and zoom twice, or choose **Inside a block**. Drag to orbit. The cube shows all sites in the block, with the selected layer brighter. Its links use the current local stiffness. The fan magnifies the angles on a labelled scale. The three endpoint marks identify the live fine mean direction and the two representatives. A wrapped angle can jump between opposite ends of this scale. The gap metrics use the shortest angular difference.
- Press **Turn block**. All three calculations get the same rotation on the same cube at the same tick. Move **Fine layer** through its boundary. The chart now shows how much an individual hand differs from its assigned representative. **Refold** explicitly copies the current fine block means and link averages into the two reduced fields. This is an intervention with access to the reference. It can erase the directional gap while leaving the internal dispersion intact.
- When comparing block sizes, select **Both** and use **Turn 8³ patch** in Controls. With the same selected site, layer and angle, each branch rotates exactly the same 512 fine hands. The patch covers 64 representatives at width two, eight at width four and one at width eight. **Turn block** instead changes the physical size of the disturbance with the fold.
- Try [four waves inside four blocks](/genesis/?scene=microscope&block=8&mode=4&amplitude=0.9&tick=0). Each block contains a full period. At launch the average points in the same direction in every block. The two folds agree while discarding substantial detail. An undefined mean receives a fallback hand at angle zero during folding. Phase gaps are withheld if any current fine mean has length at most 10⁻¹⁵.

## Replaying the numbers

**PRELIMINARY / EXPLORATORY.** For the U(1) test with one wave at 0.12 radians, the fitted rates below divide by the fine rate at tick 299. The frozen control holds all links fixed in all three fields. Its similar ratios show why this smooth-wave check alone cannot establish an advantage of adaptive links.

| Per side | Links | Rigid rate ÷ fine | Kirchhoff rate ÷ fine |
| ---: | --- | ---: | ---: |
| 2 | Living | 1.980303 | 0.990255 |
| 4 | Living | 3.807675 | 0.951986 |
| 8 | Living | 6.490659 | 0.810631 |
| 4 | Frozen control | 3.809951 | 0.952122 |

**PRELIMINARY / EXPLORATORY.** The ranking also depends on the observable. Compare [the weak launch](/genesis/?scene=microscope&mode=3&amplitude=0.12&tick=80) and [the strong launch](/genesis/?scene=microscope&mode=3&amplitude=1.5&tick=80). At tick 80 the RMS phase gaps for rigid and Kirchhoff representatives are 0.01744 and 0.01128 radians for the first launch, then 0.19472 and 0.26554 radians for the second. This specific reversal was found by exploring the controls. It gives no general guarantee about which method wins.

Run the checks from `site/`.

```sh
node --test scripts/test_genesis_microscope.mjs
node scripts/genesis_run.mjs pair microscope --tick 299
node scripts/genesis_run.mjs run microscope --tick 333 --set group=SU2 --set block=8
node scripts/genesis_run.mjs run microscope --tick 299 --set frozen=true
node scripts/genesis_run.mjs run microscope --tick 80 --set mode=3 --set amplitude=1.5
```

## What is held fixed

**PRELIMINARY / EXPLORATORY.** The [solver](../src/js/genesis/microscope/model.js) follows EXP-LP-092 D2. It initializes the aligned positive equilibrium by bisection, sets the adaptation rate to 0.5 and uses six neighbours. Each tick is a projected midpoint step of 0.02 with normalized half and final stages. Both group choices stay on the same invariant great circle. The SU(2) option changes the Bessel response. It cannot probe general noncommuting motion.

Plane waves use an exact symmetry reduction along the transverse axes, retaining both transverse link strengths. A local turn expands each field into a full three-dimensional periodic cube before changing the angles. Each fold evolves independently of the reference between explicit refolds. The rigid fold uses only the face stiffness. The series fold uses the path conductance and evolves interior stiffness using the stored order squared. It approximates the face agreement with the stored orders and the estimated face drop. This is the fixed-block D2 closure, with user interventions added. There is no automatic local error guarantee.

The incoming pulse replaces the initial cosine with a line repeated across the other two axes. An outgoing pulse carries 32 fine angles divided by π and the order of that line. No bond travels. The launch is deterministic and independent of the seed. Mode fits are withheld for transferred, turned or refolded states and for wavelengths with two or fewer blocks per period. A fitted rate also requires a positive remaining fraction above 10⁻¹². Exporting the current table gives one row per physical block, even when symmetric rows share storage.

## Mathematical and numerical checks

**PROVEN (Lean 4).** Module 92’s `kirchhoff_series_conductance_variational_and_dispersion_law` assumes a path of at least one link and positive stiffnesses. It gives the unique quadratic-energy minimum. In the homogeneous linearized comparison with nonzero half-angle sine, the rigid-to-fine and series-to-fine rate ratios are respectively b times the squared discrete sine ratio and the squared sine ratio alone. `block_dispersion_identities` assumes a nonempty finite set of unit vectors. For a positive mean length R, the mean squared distance to the normalized mean is 2(1 − R).

**ALGEBRAIC IDENTITY.** Expanding the squared distance from each fine vector to its proposed unit hand and averaging within a block gives 2(1 − R) plus R times the squared distance between the normalized mean and the proposal. At zero mean, the latter contribution vanishes. The chart averages over blocks before taking the square root.

**PRELIMINARY / EXPLORATORY.** The [tests](../scripts/test_genesis_microscope.mjs) recompute all six archived D2 rows with a 10⁻¹² comparison tolerance. Additional checks include an independent angular implementation of the periodic six-neighbour step after a local turn, explicit full-cube versus symmetry-reduced evolution, direct cellwise reconstruction loss, replay, transfer, zero means and a frozen control. They do not prove runtime correctness or physical continuity between scales.

The [shared scale extract](../public/data/genesis/scale.json) records Foundation revision `8991bf39354599224e3a1d93f606bccffdbddafa` and the source hashes. The original LP-092 receipt has SHA-256 `1b192b153f28b3f154da4ddccf4b4fa5225c54bdc5af1f67b6d23856919e0536`. The [extractor](../scripts/genesis_scale.mjs) reads pinned Git objects and preserves the original D2 fields.
