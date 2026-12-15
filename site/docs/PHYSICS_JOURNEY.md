# Teaching the architecture of reality

[The founding vision](THREE_JOURNEYS.md) asks how far we can follow a single turning arrow. [The physics journey](/physics/journey/) is an invitation to try. It has fifteen chapters and an observational interlude. Each stop has an instrument, six guided experiments and a boundary between established knowledge, the programme’s proposals and the available evidence.

The [maths studio](/curriculum/studio/) pairs each planned topic with a working example. [Teaching notes](MATHS_STUDIO.md) connect the notebooks, full-page experiments and agent guides.

## An evening with a first-time learner

1. Select **Begin the story**. Watch one point of light acquire a neighbour. Stop at **Connect**. Ask the learner to predict what would happen if one hand suddenly jumped ahead.
2. Choose **256**, pause, select a point and press **Pulse**. A copy of the same field continues without the kick. Step once. The rose rings identify phases that changed by at least 0.002 radians relative to that copy. How far has the influence travelled? Repeating the kick starts a fresh comparison.
3. Let the learner move to a question of their own. A person who likes maps might [carry an arrow around a globe](/physics/geometry/#lesson-4). Someone interested in the sky might [read the oldest light](/physics/cosmic-dawn/#lesson-5). Someone drawn to matter might [build hydrogen, helium and lithium](/physics/periodic-table/#lesson-1).
4. Ask what we supplied, what changed and how we would know if we were wrong. Open the mathematics once there is a concrete question for it. A coloured term gives its pronunciation, meaning and role. Keyboard users can focus the terms and move between them with the arrow keys.
5. End on a prediction the learner could check tomorrow. In [the memory experiment](/physics/intelligence/), what would a system with no prior exposure recover from the same eight points?

## The transitions matter

The chapters share a visual vocabulary. Each model has its own premises. A wave drawn by a clock, a parallel-transport calculation on a prescribed sphere and an observed microwave spectrum answer different questions. There is no experiment here in which one program evolves an early universe into a mind.

| Experience | What to vary | What to keep distinct |
| --- | --- | --- |
| [Living vacuum](/physics/vacuum/) | Pulse, initial grid, fixed links, winding | Grid size and initial texture are supplied. A larger grid is a fresh trial. Height and colour render phase. |
| [Cosmic dawn](/physics/cosmic-dawn/) | Expansion factor, blackbody temperature, channel | The timeline illustrates the thermal history. [COBE/FIRAS](https://lambda.gsfc.nasa.gov/product/cobe/firas_monopole_spect.html) supplies the spectral table and its residuals. Matching its published reference is a teaching comparison. |
| [Particles](/physics/particles/) | Loop, disturbance, creation, collision | Planar winding and the separate three-dimensional persistence tests have different domains. |
| [Black holes](/physics/black-holes/) | Aim, emission time, collapse, echo amplitude | The orbit and [spherical dust solution](https://arxiv.org/abs/1008.0470) use idealised general relativity. The search found no significant echo at the specified delay. |
| [Nuclei](/physics/nuclei/) | Winding, box size, boundary | The reference figures are mathematical maps. The numerical binding shift depends on the boundary. |
| [Elements](/physics/periodic-table/) | Charge, electronic assumptions, dielectric response | Replays use stored calculations. Charge and physical modelling assumptions are inputs. The adaptive and fixed screened models tie on mean absolute error to the reported precision. Missing densities stay missing. |
| [Life](/physics/life/) and [memory](/physics/intelligence/) | Feedback, orientation, exposure and cues | Recovery of a supplied pattern is a test of a mechanism. Autonomous thought and the origin of life remain open questions. |

## Continue with an agent

Open [the index](/data/journeys.json), choose the learner’s question and fetch the chapter’s `guide`. Each activity has a URL ending in `#lesson-1` through `#lesson-6`. Use `idea` to set the scene. Ask for a prediction, then offer `try`. Wait for an observation before discussing `notice`. Each learner can copy a prompt from **Explore with my agent**. The site sends no conversation to a model. A local preview link requires an agent that can reach the same local server.

The chapter guide includes `known`, `proposal`, `evidence`, links and the local equation glossary. A reader’s last explicitly selected experiment can be resumed on the same browser. This bookmark is separate from completion in personal study plans. The [course proposals](/curriculum/map/) remain a longer-term programme.

## Maintenance and verification

Run from `site/` using the project’s Node and Chrome dependencies.

```sh
npm run build
npm test
npm run qa:physics
npm run qa:physics -- --desktop
```

- `scripts/journeys.mjs` generates the pages, navigation, alternate JSON guides and per-page glossaries. The existing courses come from the built syllabus. Chapter I–VI teaching scripts are in `src/physics/first-light.mjs`. The other chapters use `src/physics/<slug>/`. The interactive engines live under `src/js/physics/`.
- The numerical tests check mathematical identities, control behaviour, selected source data, lesson anchors, glossary coverage and linked proof names. The two browser passes exercise lesson changes, reduced motion, fixed controls, the sound source with output disconnected, equation drawers, the element sequence and the resume link.
- `public/data/physics/` contains the compact datasets. Building the site never downloads data or runs a research experiment. The extraction scripts identify their source files and revisions. For the nuclear and atomic records, run `node scripts/extract_nuclei.mjs --check` and `node scripts/extract_periodic_table.mjs --check` against a Foundation clone containing the recorded Git objects. Both accept a path before `--check`.
- The black hole, spacetime and forces tests compare the extracted fields to the source archives when present. The cosmic spectrum importer takes the [original NASA text table](https://lambda.gsfc.nasa.gov/data/cobe/firas/monopole_spec/firas_monopole_spec_v1.txt) on standard input. Retain the published residuals and uncertainties separately from the rounded spectrum.
