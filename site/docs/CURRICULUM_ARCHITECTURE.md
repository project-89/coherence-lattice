# Teaching the geometry of intelligence

Start with a reader who has never heard the word *phasor*. They can hear two notes beat and watch a point draw a wave. After a little geometry they can predict how the wave changes. After a little more they can ask when an interaction leaves a trace, how to measure it, and how to tell whether the trace helped.

That last question connects the curriculum to the research programme. We are investigating whether physical systems can build useful organisation through experience. A beautiful pattern earns a closer look. It takes a controlled comparison to establish what that pattern does.

## Ways in

The [curriculum development plan](NEXT_COURSES.md) links the proposed sequences, the visual and mathematical design principles, and tests for deciding when a lesson is ready. The new [equation workshop](/curriculum/workshop/) is a supplementary activity. The [future course map](/curriculum/map/) is intentionally separate from learner progress.

- [First visit](/learn/) opens on the firefly meadow. A visitor can try the five short encounters in any session.
- [Three journeys](/learn/#journeys) connects the mathematics and mind courses with [From oscillators to the universe](/physics/journey/). The [founding vision](THREE_JOURNEYS.md) and [teaching notes](PHYSICS_JOURNEY.md) describe the experience and its evidence boundaries.
- [Full syllabus](/curriculum/#courses) gives the long route, a searchable index and direct links to individual chapters. It works as a list of links without JavaScript.
- [Study plan](/study/) offers one lesson, a shorter path or a course arranged around a question. Prerequisites expand on the long route. Completion belongs to a personal plan and stays on the device.
- [Proof explorer](/lean/) begins with an arrow, three compasses and a condition a visitor can remove. The [registry](/lean/explorer.html) is also available directly.
- [Teaching guide](/data/curriculum.json) supplies the ordered courses, paths, individual prompts, prerequisites and resource links. An agent should fetch one lesson at a time, ask for a prediction, wait for the observation, then try a competing explanation. The guide does not know what a reader saw.

## Coverage review

A course is a chapter in the full sequence. An interest is a route across chapters. These two sequences have different purposes.

| Chapter | What the learner should leave able to do | Next question |
| --- | --- | --- |
| [First encounters](/curriculum/#first-light) | Recognise a rhythm, a frame, a change of context, a deflected wave and a trace of history. | How could we measure one of those changes? |
| [Mathematics](/curriculum/#maths) | Use signs and ratios, read slope, draw a vector, turn it with a complex number, average phasors, transform a grid, evaluate a chance result and test a gradient step. | Can a turn become a sound? |
| [Waves and sound](/curriculum/#tier-beginner) | Predict beating, synchronisation, resonance and the position of a node. | Which features survive a change of coordinates? |
| [Rotations and spaces](/curriculum/#tier-intermediate) | Compare a rigid turn, reflection and stretch. Fit a map, count independent directions and wind around a hole. | Can following a path change the frame itself? |
| [Transport and curvature](/curriculum/#frames) | Separate turning an arrow from relabelling a compass. Compare a transported arrow with a signed area. | How can local links organise collective motion? |
| [Networks](/curriculum/#networks) | Locate a weak connection in a slow mode and connect the Laplacian to waves and diffusion. | What is lost when every node agrees? |
| [The physics of intelligence](/curriculum/#coherence) | Separate local agreement from diversity. State the assumptions of coherence ascent and recognise attraction basins. | What changes if an edge can remember? |
| [Adaptive networks](/curriculum/#tier-advanced) | Compare live coupling with matched fixed controls. Distinguish spontaneous recovery from assistance. | Which changes survive coarser observation? |
| [Order, noise and scale](/curriculum/#scales) | Compare polar and nematic order, count vortices, examine finite size and measure a blocking rule. | Can a token also move in a space of directions? |
| [Inside a transformer](/curriculum/#language-path) | Follow the token through attention, addition and normalisation. Compare an angular update to the actual operation. | Do independently constructed maps agree? |
| [The geometry of language](/curriculum/#meaning) | Separate fit from transfer and alignment from intervention. Distinguish a second-order identity from a general equivalence claim. | Can structure travel with a memory? |
| [Transformer anatomy and memory](/curriculum/#anatomy) | Examine positional rotations, transport, compression, retrieval, provenance and causal cutoffs. | Exactly what follows from the mathematics? |
| [Mathematical proof](/curriculum/#proof-path) | Remove a premise, trace a rewrite, inspect a file dependency and read a theorem in its pinned source. | What needs an experiment? |
| [Memory and living systems](/curriculum/#mind) | Compare matched disturbances and test transfer on a fresh state against fixed controls. | Could a related mechanism operate at another scale? |
| [A proposed physics of space](/curriculum/#tier-cosmos) | Separate a familiar illustration from the new physical hypothesis it motivates. | What observation would distinguish two explanations? |
| [Testing the physics](/curriculum/#evidence) | Check comparisons and fitted inputs. Identify an alternative, a failure criterion and a retired path. | Which small check can a new contributor repeat? |

## Lesson reviews and limits

Each review row gives a repeatable intervention and identifies a limit on the interpretation.

- [Opening journey and proof reading](curriculum/journey.md)
- [Mathematics and the transfer experiment](curriculum/mathematics.md)
- [Sound, geometry and statistical mechanics](curriculum/geometry.md)
- [Graphs and spectra](curriculum/networks.md)
- [Coherence, adaptation and mind](curriculum/coherence.md)
- [Language, manifolds and transformer anatomy](curriculum/language.md)
- [Scale, cosmos and falsification](curriculum/physics.md)

**Where the introductions stop.** The mathematics prepares a reader for the instruments in this programme. It covers a derivative along a line, a small family of matrices and an exact independent-trial example. A full multivariable optimisation course, proof of the spectral theorem, manifold calculus and inference for dependent samples would require further lessons. The transformer path explains selected operations on small examples. The Lean path teaches reading and auditing. Writing a substantial Lean development needs toolchain and tactic instruction beyond this course.

## What a lesson should do

1. Open with a physical question and a prediction a beginner can make. Give a direct path to the object before introducing specialist vocabulary.
2. Offer a comparison with one changed variable. Name what stays fixed. The display should report a quantity computed from the displayed state or identify the source of a recorded result. Label a deliberately scripted example.
3. Reveal notation when it helps. Explain symbols in ordinary words, connect them to observations and make the worked calculation optional. Preserve both pointer and keyboard access. For old wide canvases, check the fitted view and the enlarged view on a phone.
4. Ask what else could have produced the result. A conjecture needs a possible failure. An identity needs its domain. A theorem needs its premises. A sampled result needs the conditions that produced it.

Use the six evidence tiers in the [research methodology](../../RESEARCH_METHODOLOGY.md). Keep PROVEN (Lean 4), ALGEBRAIC IDENTITY, MEASURED (Audited), PRELIMINARY / EXPLORATORY, HYPOTHESIS and FALSIFIED / RETIRED distinct. A simulating program is not certified by a nearby theorem. Frozen couplings isolate a mechanism in a control. A changing coupling is necessary for the proposed living substrate and insufficient to demonstrate useful learning. Keep the historical scalar BKT fine-structure derivation in the retired record.

## How to extend and check the course

1. Author the HTML and interactive model under `src/pages/` and `src/js/`. Keep meaningful prose, ordinary links and a visible target for the activity. Add prerequisites to page metadata. Give any new equation symbols an entry in the appropriate lexicon.
2. Add the learner question, objective, prediction, intervention, misconception, correction, follow-up and activity ID to [curriculum records](../src/data/teaching_curriculum.json) or [research records](../src/data/teaching_research.json).
3. Register the lesson in the [syllabus](../scripts/course_map.mjs) and the [site directory](../src/data/nav_tree.json). Check the [study routes](../scripts/study_paths.mjs). A stable lesson URL can remain in its historical directory. The generated syllabus controls the main sequence, chapter menus and machine-readable list.
4. Add a row to the appropriate review. Cover the scientific or mathematical behaviour in a test. Verify both a positive example and a case in which the attractive interpretation fails.
5. From `site/`, run `npm run build` and `npm test`. With QA dependencies installed, run `npm run qa:academy`, `npm run qa:academy -- --desktop`, `node qa/study.mjs` and `node qa/journey.mjs`. The browser smoke tests check wrapped figures and static controls. They cannot judge every possible pointer trajectory, individual learning outcome, accessibility need or device.
6. Run `make site-qa` in the mother repository. Follow the full ingestion procedure when updating a source pin. Registry and manuscript counts come from the manifests.
