# What can you learn by moving it?

One way to enter the [maths studio](/curriculum/studio/) is to draw a line across a quarter of a million clocks. Another is to push a strip of paper under a book. In both cases, the first good question is one you can ask before you know the symbols. What did my hand change? What stayed the same?

## Five depths, at the learner’s pace

1. **Experience.** Make one change and watch what follows. Pause, point and repeat. Sound is optional.
2. **Intuition.** Put the change into words. Predict the next movement. Draw a place where you expect the rule to break.
3. **Mathematics.** Pair the picture with a graph of the same calculation. Touch a coloured term to name it and read its pronunciation. Predict the output at the gold mark. Explain a second case in words.
4. **Derivation.** Choose a move and ask what makes it legal. Undo it. Try a tempting alternative. Say where the argument stops.
5. **Investigation.** Change an assumption. Make a prediction before collecting evidence. Compare with a control and look for the smallest counterexample. When following a Lean link, identify the theorem’s actual premises before relating it to the drawing.

A learner can move between these depths in either direction. The worked examples cover the topics in the [longer course plans](/curriculum/map/). Each isolates a calculation, often with one adjustable input. Projects remain independent investigations. The plans also describe lectures, practical work and assessment beyond the examples.

## Three ways through the studio

**How far can a nudge travel?** In [An ocean of clocks](/physics/ocean/), choose “Turn one clock” and advance a single step. Compare the changed hands with the original neighbours. Change the initial conditions. Give both copies the same touch, hold the links in one copy fixed and inspect the difference. Work backwards to [the pull of one pair](/curriculum/workshop/), [the learning threshold](/curriculum/studio/clr/#derive) and [the assumptions behind ascent](/curriculum/studio/ascent/#derive). The display uses supplied starting waves, open square-grid boundaries and a finite numerical step. Frame rate depends on the device.

**What does a turn remember?** In [Clifford algebra](/physics/clifford/), start with two arrows at a right angle. Change the order. Which part changes sign? Try the same idea on paper with [the square of a plane](/curriculum/studio/clifford/#derive). Continue to [one complex channel of the Mother Primitive](/curriculum/studio/primitive/#derive), then [the order of two memory pages](/curriculum/studio/foldcore/#derive). The same mathematical operation can have different physical interpretations.

**How well did we predict the pattern?** In [The elements](/physics/elements/), compare argon and potassium. Ask which electron should be easier to remove before checking the reference. Look for a discrepancy, a missing reference and a flagged calculation. Separate three things in your notes. What did the model receive? What did it compute? What did the reference supply? The familiar layout is provided. The energies and saved density histories come from archived calculations. Use [the experiment notebook](/curriculum/studio/experiment/) to design a better comparison.

## Working with an agent

Start with [the notebook index](/data/studio.json) or the immersive guides in [the journeys index](/data/journeys.json). Fetch one guide. Let the learner choose the topic. Ask for a prediction at the target input before revealing the key. Wait for an observation before explaining the discrepancy. A solver checkpoint is a record of a calculation. A correct quiz answer is evidence about that question alone.

The browser stores completion and the last visited notebook section only if the learner enables “Remember on this device”. Clearing studio progress leaves the separate syllabus alone. No answers are sent to a tutor automatically.

## Maintaining the instruments

- The ordered topics live in `src/data/course-plans/`. The matching input ranges, numerical functions, checks, teaching text and illustrations are paired in `src/js/studio/`. The picture and the graph share one value. The stepper stops when its canvas leaves view.
- `scripts/studio.mjs` renders the catalogue, notebooks and study files. `scripts/derivations.mjs` contains each short derivation, its alternative moves and its boundary. `scripts/immersive.mjs` registers the three full-page experiments and exports their agent guides.
- From `site/`, run `npm run build`, `npm test` and `npm run qa:studio` with the QA dependencies installed. For changes to shared physics pages also run both browser checks in [the physics teaching notes](PHYSICS_JOURNEY.md).
- The tests cover numeric predictions, slider ranges, diagram changes, symbol explanations, project handoffs and navigation. They do not measure whether a human understood a lesson. Ask a first-time learner to predict an unfamiliar case and explain it without the original picture.
