# From a first turn to an independent investigation

**The promise to a learner.** Start with something you can see, hear or move. If a symbol gets in the way, stop on that symbol. Read its name, say it out loud, find it in the picture and change it. Come back to the question when the picture makes sense.

The [maths studio](/curriculum/studio/) pairs each planned topic with a working example. [Teaching notes](MATHS_STUDIO.md) connect the notebooks, full-page experiments and agent guides.

The [current syllabus](/curriculum/#courses) is for study today. The [proposed programme](/curriculum/map/) is a working design for what we want to teach next. Start links lead to existing lessons. Planned exercises, assessment ideas and projects are proposals. The [workshop](/curriculum/workshop/) is a working example of the new format. It can be used by itself or during the introduction to coupled oscillators.

## A route for a first-time learner

Go at the pace of the question. These are stopping points, with no time limit or prior algebra assumed.

1. [Take a step](/curriculum/maths/01-number-line.html). Walk out and back. Tell someone why the distance and the final position give different answers.
2. [Draw a wave](/curriculum/maths/04-unit-circle.html). Hide the trace with your hand. Predict the height of the tip after another quarter turn, then uncover it.
3. [Multiply by a turn](/curriculum/maths/05-complex-numbers.html). Find one operation that reverses direction when applied twice. Try it on an arrow that starts off the axes.
4. [Hear two clocks](/curriculum/sections/00-phase-and-sound.html). Speed up one tone until you can follow the beats. Explain the same observation using the moving hands. The visual comparison works with audio off.
5. [Watch a rate](/curriculum/maths/02-functions.html). Estimate the rate of change of a gap from two readings, then shorten the time between readings.
6. [Derive the pair rule](/curriculum/workshop/). Take a wrong turn deliberately. Remove a bracket, reverse just one sign and set the bond to zero. Find a case where this error matters. Finish by comparing the balanced fixed control and the same start with adaptation.
7. [Meet the crowd](/curriculum/map/). Switch between the hand, the bonds and the mean. Sketch what the average would hide if two equal groups pointed opposite ways.
8. [Put a score at risk](/foundations/sections/02-capital.html). Predict the score for perfect unison before reading it. Ask which quantity a theorem about ascent actually concerns.

A study partner can help by waiting for a prediction, offering one hint, then asking for an example that could disprove the learner’s explanation. Let the learner describe their own observation.

## What to build first

The [ordering and prerequisite graph](../scripts/course_plans.mjs) gives the long reading order. The following is an editorial sequence. Each release should include a short path back to any tool a beginner needs. Readers with more experience should be able to try the final check immediately.

| Sequence | Build around one object | Evidence of understanding |
| --- | --- | --- |
| 1. Equations and oscillators | A pair of hands and a shared wave. Introduce signed quantities, units, brackets, inverse operations, radians, differentiation, locking, slips and phase response. | Predict motion in a previously unseen configuration, explain a sign error and identify why the pull vanishes at a half turn. |
| 2. Capital, CLR and ascent | Add neighbours to that pair. Draw local agreement and global spread as the sides of a rectangle. Let link widths change. Switch to the appropriate free capital when applying an ascent result. | Construct two arrangements with identical mean arrow and different neighbour agreement. Explain why a score can fall. Name the assumptions needed before asserting a threshold or monotonicity. |
| 3. Turns, Lie groups and Clifford algebra | Use the hand as a local compass. Transport it round a loop, turn a solid frame in two orders, compose two reflections and track a rotor acting on a vector. | Reconstruct the same turn in two representations, test a sign and a change of frame, and give an example of lost information in a projection. |
| 4. Dynamics, scale and computation | Move from a single arrow to a lattice. Compare numerical clocks, noise, boundaries, collective modes, temperature and grouping. | Find an apparent effect caused by step size. Specify what must be preserved before an adaptive region can be represented by fewer degrees of freedom. |
| 5. Language, memory and organisms | Follow one signal through a text count, a physical motion, an alignment, a page of memory and a return decision. Offer a language-off comparison. | Separate fit from transfer, action from speech, persistence from benefit and exact replay of a transformation from reconstruction of its inputs. |
| 6. Proof, experiment and public explanation | Pick a single claim. Write the weakest useful lemma, devise a competing explanation and arrange a test that could fail. | A second learner checks the proof, reproduces the comparison and can point to the first unverified inference. |

Introduce small proof and experimental habits from the first lesson. The final sequence combines them. A learner can pursue a geometry or language question without completing every other branch.

## Where the lesson specifications live

Each entry contains the question, first available lesson, ordered intervention and understanding check for each planned lesson, followed by an independent project. The public page and the machine-readable plan are generated from these same entries.

- [Mathematical tools and numerical methods](../src/data/course-plans/basics.json)
- [Oscillators, Coherence Capital, CLR and Coherence Ascent](../src/data/course-plans/dynamics.json)
- [Manifolds, Lie groups, Clifford algebra, the Mother Primitive and scale](../src/data/course-plans/geometry.json)
- [Information, transformers, ZeroNN, FoldCore and organism integration](../src/data/course-plans/intelligence.json)
- [Graphs, stability, thermal physics, probability, Lean and research practice](../src/data/course-plans/inquiry.json)

## How to teach a mathematical move

1. **See it.** Identify who is moving, which direction is positive and what remains fixed. Label a colour with a name or shape. Provide a still frame, a single step and a reset.
2. **Say it.** Read the whole expression in a sentence. Each symbol opens its pronunciation, role and meaning. Include units, a live value and an exact prerequisite link where useful.
3. **Do it.** Let the learner pick one operation. Show the old and new quantities together. When an operation has a condition, give a counterexample at the boundary. For instance, cancelling a common factor needs that factor to be nonzero.
4. **Test it.** Try a special case where two different rules happen to agree. Request a second test. A numerical match can reveal a mistake but cannot prove a universal identity.
5. **Carry it.** Give the learner a new example with the labels exchanged or the frame turned. Invite an explanation or a sketch before displaying the solution. Keep the route back to the picture open.

After the sign editor, prioritise a balance for reversible operations, a product-rule rectangle with the small corner retained, and a pair of rotors whose order can be exchanged. Use the same accessible equation component in all three. A bounded set of justified transformations is enough for each exercise. Arbitrary symbolic algebra is outside the present workshop.

## Scientific checks before authoring

- For the local circular rule consult Foundation modules `Capital`, `CLR` and `CoherenceLandscapeCurvature`. Separate a fixed alignment from moving phases. Show the zero-link solution as well as any positive one.
- When discussing ascent, compare `JointCoherenceAscent`, `AmplitudeJointCoherenceAscent` and `DrivenCoherenceAscent`. Name the actual functional, domain, mobility, drive and continuous or discrete setting. The product rule alone supplies no sign guarantee.
- For rotors consult `CliffordMotherPrimitive` and `UnifiedAlignmentCliffordCLRLivingSlabAndKirchhoffThresholds`. Declare signature, multiplication order and link convention. Distinguish gauge invariance of energy from an evolution law and from a proposal about physical space.
- Check the exact quadratic statement in `ZeroNNFrontierTheorems` before using an InfoNCE comparison. Carry the residual and domain into the display. Keep ZeroNN, the frozen transformer and alignment controls separate.
- For memory compare Core’s `PathArchive` and `ReceiptBridge` to the implementation actually under test. Preserve counterexamples to transfer and any ties with simpler controls. Every formal link requires a statement, revision and verified source location before publication.

## Release a lesson

Follow the [authoring checklist](CURRICULUM_ARCHITECTURE.md#how-to-extend-and-check-the-course). Move an outline into the published catalogue only when its page exists. Update the plan at the same time. Check the `/data/course-plans.json` and `/data/clock-workshop.json` endpoints as well as the current lesson guide. Run `npm run build`, `npm test`, `npm run qa:workshop` and the existing academy and site checks.

In a learner trial, ask a beginner to work without coaching for the first few minutes. Note the first unexplained word, the first action they cannot find, the first prediction they can make and whether they can transfer the idea to a fresh case. Invite a reviewer with subject knowledge to try to break the model. Record the two accounts separately. Automated browser tests cannot tell us whether a person understood.
