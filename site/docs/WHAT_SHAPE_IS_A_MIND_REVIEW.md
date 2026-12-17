# What Shape Is a Mind?

## Editorial verdict

Lead with the nudge. A reader can see two identical resting pictures, make a prediction, and watch the mistake a still picture allows. That is the narrow thing we know how to demonstrate. Whether the ways activity can change tell us anything about experience is the larger question. The old essay opened with a vocabulary lesson and let the geometric analogy carry too much weight.

Keep this as an invitation to challenge an instrument. A claim to have detected consciousness would outrun every result here. The simplest memorable fact is that a random signal reproduced nearly all of a difference we had hoped would tell us about minds.

## What the reader can do

- **Give the same nudge twice.** Move the push, scrub time and make the two turning rules agree. The dots depict a translated distribution. The line tracks its centre. There is no inference from recorded brain activity.
- **Take two arrows home.** Walk a triangle on a sphere and a sheet. Change the angle between the two meridians, reverse the walk, or stop at a corner. The dial compares the beginning and end in the same tangent plane. The globe teaches transport. The later order test concerns two timed inputs to a dynamical system.
- **Read the definition in the paper.** The essay leads to the first formula. Each symbol has a pronunciation, an explanation and, where useful, a path back to an experiment. The connection symbol leads back to the globe. The coupling rule and the definition of capacity use different meanings of the letter I. Each gets its own explanation. The notes apply only to the original edition.
- **Try to fool the instrument.** Recount the original simulated trials under a different choice of checks. The paper page gives people and agents the same four ways in, including a challenge to invent a simpler imitation.

The [essay](../src/labs/what-shape-is-a-mind.html), [curated paper page](../content/papers/06-geometry-of-consciousness.json) and [evidence edition](../content/editions/geometry-of-consciousness/edition.json) have different jobs. The essay teaches, the page states the limits and the edition preserves the source bytes. Start at `/labs/what-shape-is-a-mind.html`. Link to `#passive` for the sleep table or `#recount` for the switches.

## Evidence boundaries

The source is [The Geometry of Consciousness](../content/editions/geometry-of-consciousness/GEOMETRY_OF_CONSCIOUSNESS.md), working preprint v4.0 dated 2026-12-04. The [claim ledger](../content/editions/geometry-of-consciousness/CLAIM_LEDGER_v4.md) records later changes through v4.5. Cite the applicable record. The edition includes exact paths and hashes at the source revision. It contains aggregate sleep results and synthetic rows.

| Scope | What the evidence supports | Limit |
| --- | --- | --- |
| PROVEN (Lean 4) | `lyapunov_antisymmetric_drift_unidentifiable_from_static_cov` preserves the Lyapunov equation when the drift gains a skew matrix times the symmetric inverse covariance. The clouds use identity covariance and equal diffusion. | This is an identity under hypotheses. The animation implements an analytic example. Time-resolved observations can contain other evidence. |
| FALSIFIED / RETIRED | The tested passive approach fell short. On ANPHY-Sleep a covariance-matched comparison recovered 93–100% of the apparent separation. The nonlinear interpretation was withdrawn. | A result about these measures cannot rule out every future use of passive recordings. |
| PRELIMINARY / EXPLORATORY | PRIOS yielded no qualifying curvature detection in either condition in seven people. The check on the state change failed. | The paired comparison was inconclusive. Fourteen condition records are seven pairs. |
| FALSIFIED / RETIRED | [NHD-REM](../content/editions/geometry-of-consciousness/nhd_rem_summary.json) tested 16 candidate measures on 12 previously examined participants. None passed the full O3 rule. | The slope passed the narrower wake-only check. Only 9.3% of the difference remained under the burst control. The reserved recordings were left alone. |
| PRELIMINARY / EXPLORATORY | [Synthetic calibration](../content/editions/geometry-of-consciousness/v09_oos_calibration_v2_summary.json) of the [response protocol](../content/editions/geometry-of-consciousness/perturbational-v09.md) tests known designs. | The runs share designs and seeds. The separate path-competence score does not enter the four-way rule. |
| HYPOTHESIS | Whether experience requires particular kinds of organization is an open scientific question. | There is no demonstrated diagnostic or test for subjective experience here. |

### Recount of the synthetic runs

The switches reuse the same per-seed decisions. Only the first row is the complete original rule. The other rows are descriptive, exploratory omissions.

| Checks used | Intended cases passing | Controls passing |
| --- | ---: | ---: |
| Original four | 98 / 100 | 0 / 220 |
| Omit feedback | 98 / 100 | 19 / 220 |
| Omit late variety | 98 / 100 | 0 / 220 |
| Omit the self-model check | 99 / 100 | 41 / 220 |
| Omit the order check | 99 / 100 | 20 / 220 |

All the additional controls in the last row are linear feedback loops. Removing late variety changes no individual decision. A useful next experiment would test a system expected to pass every check except late variety, with the prediction recorded before running it.

## Reproduction and release

From `site/` run `npm run build` and `npm test`. With the QA dependencies and Chrome, run `npm run qa:mind` and `npm run qa:papers`. The second check compares symbol positions with the unannotated typesetting and opens the controls and links at phone width. To render the share image from the actual nudge instrument, run `npm run qa:mind -- --cover` and rebuild. With the source repository present, compare the distributed bytes to Git using `npm run papers:verify -- --repo geometry-of-consciousness`.

The [mathematical and evidence tests](../scripts/test_mind_shape.mjs) cover the differential equation, constant spread, tangent transport, return angle, every choice of checks, recorded aggregate and published hashes. [Browser tests](../qa/mind_shape.mjs) cover small screens, touch, keyboard, light and dark themes, reduced motion, direct links, clipboard refusal and access without scripts. These checks do not rerun the original research.

For a public announcement, show two matching still pictures, give them the same push, then follow their centres. Keep the caption “Mathematical illustration” on screen. A useful closing question is “Can you build something simple enough to understand completely, yet rich enough to fool every one of our checks?” Link the paper and the corrections together.
