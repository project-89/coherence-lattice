# Genesis Intelligence laboratory

## Story Emerging from the Data

**PRELIMINARY / EXPLORATORY.** In Core D8, keeping old evidence helped when a previous rule came back. The same evidence delayed the first switch away. Against the Markov filter, the memory gained 39.5 points on return and lost 49.25 on the first reversal. Across seven windows, the memory earned 8,985.5 points and the filter 9,003.5. The full claim failed. Four cached scores reproduced every decision.

The first four instruments are small teaching models. They share an oscillator ring and a pair of answer ports. The last instrument reads archived D8 counts. A garden cannot add evidence to the archive.

## A path through the lab

1. In **A living garden**, teach left with sun then rain. Wait in silence and probe. Reverse the weather, probe the unfamiliar order, then teach right. Inspect the contact strengths in **Links**. With **Freeze links** selected from a fresh start, opposite ports retain equal strengths.
2. In **Phase bells**, compare spacing 65 with 129 in **Slow pair**, then try simultaneous strikes. Each band takes three times as long to decay as the previous band. **Receiver** shows how an external field assembled from all six bands affects the ring.
3. In **Two histories**, compare identical twins with matched outcomes paired to reversed signals. Try the stored choice from **Probe map** after time has passed. Exchange gate contacts while leaving ring phases in place. Clear B and count the hold.
4. In **An ordered memory**, group four transforms into a single packet. Swap the first two transforms. Mirror the whole packet, then break the transformation by mirroring only the input. **Wake** compares the recovered copy with an uninterrupted reference. Transfer a taught garden to test erasing its gate memory.
5. In **When a rule returns**, choose the Markov filter. Compare the first reversal with the return, then inspect all windows. Change the comparator to the frozen filter to see why a single favorable window can mislead.

## The teaching model

**PRELIMINARY / EXPLORATORY.** The garden follows the question in Coherence Core’s `docs/CONTINUOUS_ORGANISM.md`. The browser implements a reduced ring, supplied sensor geometry and an explicit decision rule. The full Continuous Organism experiment remains a hypothesis. No end-to-end organism, independent agency or consciousness claim follows.

- The 32 sites have bearings `βᵢ = 2πi / 32`. Each free rate is `0.36 + 0.13 sin(3βᵢ)`. Reciprocal sine forces use the incoming strengths for both ends of each link. The ring coefficient is 0.34. Euler steps last 0.06 model units.
- The scalar coherence learning rule uses `η = 1.4`, `r = 8` and `I₁ / I₀` from a 16-level continued fraction. The browser adds a supercritical source `0.16 max(0, c − 0.5)` inside the drift and clips links into the interval from zero to four. The source allows weak links to recover. The formal gradient result covers the original scalar term for fixed alignment.
- A pair of signals starts two local traces at zero. The fast and slow fractions are 0.75 and 0.25. The signed area is half the oriented sine of their angle. Its value times π/2 is the internal phase offset after the pair. The average control maps both orders to the same middle direction. The sites and links keep their state across visits.
- Two six-step onsets drive the ring by opposite offsets from the bisector. The common test phase then holds the internal offset for 22 steps. A lesson adds 14 feedback steps. For a right outcome the right alignment is the cosine of the current phase and the left alignment its negative. A left outcome reverses those assignments. The answer contacts evolve only during feedback. The adjacent ring links keep changing during silence.
- A probe compares equally long driven and quiet copies. Its pull is the sum of right-minus-left contacts times the corresponding phase cosine, divided by total contact strength. A zero denominator gives zero pull. The motor releases only after an outside lesson and a strict margin crossing. The signed release feeds back through a decaying sine term with coefficient 0.6 and decay rate 0.85. The two probe copies are discarded. Probing never counts as a lesson. Silence clears the motor signal.
- A shell tick advances quiet dynamics by one step. Lessons and probes are atomic interventions with their own internal steps. The probe map samples 13 angles at 15° spacing. Each angle costs four 34-step simulations for two driven and two unforced readings. The budget counter includes each survey and subsequent test. The directed selector ranks saved contrasts, never hidden state. Uncertainty bands are adjustable hypothetical bounds.
- The bell bank solves the complex two-strike recurrence at integer onset ages. Its plotted projection is the first complex component plus i times the second. The distance uses both components. The field shows an analytic continuation to 243 onsets. The sum of projected signals divided by 12 drives the receiving ring. A new strike injects the age-zero field. Each later onset updates at the new age. There is no return path from the receiver to the analytic bank.

**ALGEBRAIC IDENTITY.** Each affine packet maps a vector to `Rx + b`. The second rotation acts on the earlier offset. Grouping changes how the final map is computed. The display retains the direct route for comparison. A reflected chart conjugates the rotation and reflects both input and offset. The optional incomplete mirror is a broken control. The garden stores phases on a radius-0.335 circle in the xz plane. The restored branch decodes each image with the direct inverse. Couplings are stored separately in full precision, uniformly quantized over 256 levels or with gate contacts erased. Only the restored branch travels onward.

**PROVEN (Lean 4)** applies to the cited conditional mathematical statements. The program does not build Lean or check browser-runtime equivalence. Metadata identifies the pinned Foundation declarations and the Core source at `aa1e6c9ffe469645c1b99bc2c5fccf555c99aa0b`. The equations, constants, numerical steps and controls are visible in `src/js/genesis/mind/`.

## Carry and replay

The optional audio is a mapping of measurements. It makes no acoustic frequency claim. The garden pans instantaneous pull and motor release to 196 and 294 Hz. The twins turn pull into pitch with a shared scale, so equal pulls sound in unison. The six phase bands use harmonics from 660 down to 110 Hz. Volume follows the two-channel complex norm. Panning follows projected phase. Tapping a band emphasizes its voice.

A pulse supplies 32 signed phases in half turns. The garden transfer adds the 32 ring links, 32 contacts for each port, outside lesson count and decaying flow. The receiver starts its own local clock. A transfer omits earlier probe results, visit logs, map readings and the other branch. A shell trial stores the seed, initial parameters, input transfer and events for exact replay within the same numerical implementation.

**PRELIMINARY / EXPLORATORY.** The D8 replay uses the living body from the archived experiment. Each of 64 seeds contributes seven aligned windows of 24 encounters. The first reversal is shared and counted once from the return branch. Each correct action earns one point and each mode switch costs one quarter. Delay is the first index of a run of three prescribed modes or 24 for a miss. These windows share histories. Their display order does not imply chronological succession. The other archived controls and failures are summarized in [mind.json](../public/data/genesis/mind.json).

Run these from the mother repository root.

```sh
node --test site/scripts/test_genesis_mind.mjs
node site/scripts/genesis_mind_qa.mjs
node site/scripts/genesis_mind_data.mjs
```

The optional rendering check uses the existing QA browser with in-memory modules. The final command needs the five companion Git object stores and reads pinned objects without checking out branches. It independently recounts all D8 window totals and mode changes from raw rows. It also checks source hashes for DO-17, Living Mind C1, ZeroNN v17 and the FoldCore reflected-wake study. Give it `--write` to regenerate only the aggregate and its SHA-256 sidecar. Ordinary runtime and the Node test suite use the shipped files.
