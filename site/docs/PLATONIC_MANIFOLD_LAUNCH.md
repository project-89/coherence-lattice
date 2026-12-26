# What does Plato’s Key open? The Platonic Manifold.

Michael Sharpe · Project 89 · v1.1.0 · 14 December 2026

**Launch draft.** Hold the announcement until the public links work for a reader who is signed out.

## The story emerging from the data

If two cartographers draw similar maps, perhaps they went to the same school. Or perhaps they were looking at the same coastline.

[Plato’s Key](https://hazyresearch.stanford.edu/blog/2026-11-25-platos-key) showed that a simple transformation can carry a representation from one language model to another. Our question is where the resemblance comes from. How much of the map can we recover if we take a completely different route?

We counted which words occur near one another in English. We let simulated oscillators respond to those relationships on a CPU. Their directions settled into a map. Only then did we bring the maps into a common frame and ask how closely the new one agreed with a model trained by backpropagation.

**PRELIMINARY / EXPLORATORY.** Section 6 reports a follow-up study. The archived results let readers check its numbers. The researchers did not preregister this study. On a test of 2,000 frequent tokens withheld from alignment, the closest point in GPT-2’s input map was the corresponding token **1,791 times**. That agreement is striking because the oscillator map was built without training a neural network. It took examples to align the two maps.

**HYPOTHESIS.** A transformer may discover structure that the relationships in language already constrain. The practical possibility is just as interesting. Can we build useful parts of intelligence by letting a physical system settle into that structure? Whether this geometry also exists outside language is a question for another experiment.

Share the [interactive essay](https://coherence.greenloom.org/labs/the-platonic-manifold/) first. Keep the [paper hub](https://coherence.greenloom.org/papers/the-platonic-manifold/) for citations and formal results. The [PDF](https://coherence.greenloom.org/papers/the-platonic-manifold.pdf) belongs in the thread. Let people see the map emerge before showing them what it can do.

## The first thread

Each block fits within 280 characters including its literal URLs. These are drafts. Attach media directly and check all public destinations before posting.

### 1 · The question and the discovery

Attach [The manifold · 15 seconds](../public/press/platonic-manifold/the-manifold.mp4). The two maps answer the question visually. The film uses the 400-sentence demonstration. The GPT-2 result in post 3 comes from a separate experiment.

```text
What does Plato’s Key open?
The Platonic Manifold.

Language models learn a map of words through backpropagation. We recovered part of that geometry with coupled oscillators on a CPU, without training a neural network.

https://coherence.greenloom.org/labs/the-platonic-manifold/
```

### 2 · Why oscillators?

Invite readers to [try two sentences](https://coherence.greenloom.org/labs/the-platonic-manifold/#why-oscillators). Each clock draws a sine wave. Switch sound on to hear their phases align. Try both sentences together, then [compare the same clocks with diversity rewarded](https://coherence.greenloom.org/labs/the-platonic-manifold/#oscillator-math). The optional pitch mode makes the remaining angular gaps audible as harmony. These are teaching examples. The recorded runs follow separately.

```text
Imagine a compass needle for each word.

Words that often appear together pull their needles into alignment. A second force resists crowding.

Coherence Capital rewards both agreement and variety. As it rises, neighbourhoods take shape.
```

### 3 · Put the maps to the test

Attach the [scaling chart](../public/press/platonic-manifold/growth.png). Readers can [explore both curves](https://coherence.greenloom.org/labs/the-platonic-manifold/#scaling) and switch to the sentence comparison.

```text
We lined up our oscillator map with GPT-2 using 8,000 landmarks. Then we tested 2,000 other tokens.

How many matched first?

At 256 dimensions, reading 1M tokens gave us 584 matches. Reading 300M gave us 1,736.

Same text, twice the dimensions. 1,791.
```

### 4 · Why the mathematics matters

```text
There’s a clue in the maths.

Take the exponential in spherical InfoNCE, before the log. Expand it to second order and average over pairs. The quadratic term measures exactly the crowding that limits Coherence Capital.

Two routes to the same geometric quantity.
```

### 5 · The later surprise

Attach [The swap · 15 seconds](../public/press/platonic-manifold/the-swap.mp4). This film illustrates a distinct word-map experiment and ends with its recorded result.

```text
Could we change which fact a model recalls?

In a separate exploratory test we replaced one internal signal with a cue from a spectral word map. Five models knew both facts.

The target answer replaced the original in 26.6% of swaps. With a wrong name, 1.9%.
```

### 6 · The origin of the map

```text
If two cartographers draw similar maps, did they learn the same technique? Or were they looking at the same coastline?

Our results suggest some of the shape is already in the relationships between words.

How much of intelligence could we build this way?
```

### 7 · An open door

```text
Here’s the paper and code. What would make the two maps disagree?

https://coherence.greenloom.org/papers/the-platonic-manifold.pdf
https://github.com/project-89/platonic-manifolds

Ask your agent to check the result.
https://coherence.greenloom.org/data/platonic-manifold.json
```

**Credit.** Link [Vivien Cheng, Jerry Liu, Morris Yau and Chris Ré’s essay](https://hazyresearch.stanford.edu/blog/2026-11-25-platos-key) prominently in the standalone story and credit their [original announcement](https://x.com/viviencheng__/status/2125631050319831474) in the discussion. Their contribution was transfer between trained models. Our question is how far a map built using oscillator physics can go. Avoid implying endorsement.

## Give the second day its own discovery

Use [Keep every word · 12 seconds](../public/press/platonic-manifold/every-word.mp4) or [the still](../public/press/platonic-manifold/scramble.png). This graphic shows the spectral comparison from the smaller shuffle experiment. The follow-up reports the corresponding oscillator run.

```text
What happens if you keep every word and scramble its neighbours?

In a separate experiment we rebuilt a spectral map from 50 million tokens of text.

First-choice matches to GPT-2 out of 2,000

Original text → 1,832
Shuffle inside documents → 577
Shuffle across documents → 5
```

```text
We tried the same shuffle with coupled oscillators.

First-choice matches fell from 1,619 to 436 to just 3.

Every word occurred exactly as often. What changed was the company it kept.

https://coherence.greenloom.org/labs/the-platonic-manifold/
```

**At 72 hours** return to Michael’s original abstract with its version and author intact. Underline the sentence about speed and explain the timing boundary.

```text
Can the map make room for a new idea without moving all the old ones?

In one CPU test, 600 new sentences settled into a map of 1,400 earlier ones. The old points stayed fixed.

The insertion step averaged 0.171 ms per sentence across the batch.
```

**The first week.** Use [Two sentences · 11 seconds](../public/press/platonic-manifold/two-sentences.mp4) for the reader who wants to know how the first animation was made. Ask what the two descriptions share. Then show the vocabulary control. Share an independent attempt to reproduce the result with permission, including a failed attempt. If no replication has arrived, identify one unresolved question someone could test on a CPU.

### Alternative openings for a private rehearsal

- **For a reader new to the field.** “Does language have a shape of its own? We counted which words appear together, let a field of oscillators settle and compared the result with a map GPT-2 learned during training.”
- **For a technical reader.** “Can oscillator physics recover a transformer’s embedding geometry? After alignment on 8,000 pairs, our map identified 1,791 of 2,000 held-out GPT-2 tokens on the first try.”

Ask which version makes a reader want to see the map and which helps them explain what the experiment showed. Preserve the question about Plato’s Key as the title.

## Accessible descriptions and source notes

| Asset | Text equivalent |
|---|---|
| [Link card](../public/press/platonic-manifold/cover.png) | What does Plato’s Key open? The Platonic Manifold. A comparison between a map from coupled oscillators and one learned by a neural model. |
| [Scaling chart](../public/press/platonic-manifold/growth.png) | First-choice matches among 2,000 GPT-2 tokens. With 256 dimensions, going from 1M to 300M tokens of text raised accuracy from 29.2% to 86.8%. At 300M tokens, moving from 64 to 512 dimensions took it from 57.65% to 89.55%. Both curves rise fastest at the start. |
| [The manifold](../public/press/platonic-manifold/the-manifold.mp4) | Two globes represent the same 400 sentences. The oscillator points settle, then the views turn into alignment. In the 128-dimensional comparison, 117 of 120 queries found their partner among the ten nearest candidates. |
| [The swap](../public/press/platonic-manifold/the-swap.mp4) | In an illustration the Kyoto question stays fixed. A cue for Venice travels into a model. Japan becomes Italy. A chart gives the separate comparison, 26.6% with the intended name and 1.9% with a wrong name. |
| [Two sentences](../public/press/platonic-manifold/two-sentences.mp4) | Two gold points begin far apart among 400 science sentences. The points for “dips in starlight” and “dips in brightness” come together as the map settles. |
| [Shuffle film](../public/press/platonic-manifold/every-word.mp4) and [chart](../public/press/platonic-manifold/scramble.png) | First-choice spectral matches to GPT-2 fall from 1,832 to 577 to 5 of 2,000 tokens. The moving phrase illustrates a shuffle. Dots show sorted totals. |

Credit Michael Sharpe, *The Platonic Manifold*, Project 89. Use the [evidence guide](https://coherence.greenloom.org/data/platonic-manifold.json) to trace each visual to its source. The replay interpolates saved steps. The final display turn is staged. It does not measure the alignment. The sentence close-up follows two deliberately chosen points, 0 and 36. Kyoto and Venice illustrate the intervention. No individual completion is claimed.

## Why the story changed

Our first cut answered a familiar question. It showed that a representation swap can change an answer, a discovery that readers of Plato’s Key already recognise. A viewer could remember the trick and miss the new science entirely.

The harder and more interesting thing to show is **where the second map came from**. Give the oscillator map time to form. Let readers recognise the pattern before the alignment turns it into view. Then ask which points actually match in the full test. Keep the white field still, give each system its own visual identity and let motion carry the argument.

Use the [portal essay](../src/labs/the-platonic-manifold/index.html) as the sole launch destination. Keep the earlier [leaf exhibit](../../platonic-manifolds/site/index.html) available as history. Test whether somebody who has never heard of Plato’s Key can explain what each map represents after one muted viewing.

## Answers to likely questions

**Did we recreate an entire transformer?** We recovered enough shared structure for many exact token matches after calibration. The score counts retrievals. It does not measure a fraction of a model’s mind, all its layers or a universal manifold. The map used GPT-2’s token vocabulary. The corpus included OpenWebText, which overlaps GPT-2’s training distribution, and text curated upstream with a neural quality filter. The oscillator solver itself used no neural network or backpropagation.

**Why should the physics work?** An oscillator has a direction that can respond to neighbouring directions. Agreement can accumulate, and concentration can become costly. With positive alignment, Coherence Ascent increases Coherence Capital, the product of alignment and a power of the effective number of directions in use. Here the power is one half. Coherence alone would reward a crowd pointing one way.

**What does the algebra establish?** The all-pairs mean of squared dot products equals the squared Frobenius norm of the second-moment matrix. This crowding measure appears in the second-order expansion of the spherical InfoNCE exponential kernel, before taking the logarithm. Its reciprocal is the participation ratio in Coherence Capital for unit directions. The logarithm introduces a mean-dependent correction that vanishes for centred directions. Coherence Capital adapts the weight of crowding. The full InfoNCE loss and GPT-2’s next-token training remain distinct.

| Evidence | What to check |
|---|---|
| **ALGEBRAIC IDENTITY / PROVEN (Lean 4)** · [paper p. 10](https://coherence.greenloom.org/papers/the-platonic-manifold.pdf#page=10) and [pp. 13–14](https://coherence.greenloom.org/papers/the-platonic-manifold.pdf#page=13) | Look up `infonce_second_order_eq_mean_plus_nematic`. The constant, mean-direction term and quadratic crowding term give the exact second-order average. The positive-coherence ascent rule then shows where the self-adjusting force comes from. |
| **PRELIMINARY / EXPLORATORY** · [§6.2, Table 5](https://coherence.greenloom.org/papers/the-platonic-manifold.pdf#page=23), [oscillator data](../public/data/platonic-manifold-oscillators.json) | Use `by_scale["300M"].cc_dirjw_zero_svd["512"]`. The map used 300 million English tokens, 512 dimensions and no SVD in the oscillator solve. Comparison used centering, normalisation, projection to 256 dimensions and a fitted orthogonal transformation. Calibration used 8,000 pairs. The 2,000 other frequent tokens were withheld from alignment only. In `gpt2_wte`, 89.55% ranked first and 98.25% ranked in the top ten. Table 5 rounds the latter to 98.3%. |
| **PRELIMINARY / EXPLORATORY** · Same row, separate targets | In `openai_3_large`, 554 of 600 sentence partners ranked first, all 600 in the top ten after calibration on 1,400 pairs. Shared vocabulary makes sentence matching easier. For hidden representations in five models, pooled top-ten retrieval across 388 entities reached 78.5% using profiles and 66.39% with profiles redacted. |
| **PRELIMINARY / EXPLORATORY** · [400-sentence replay](../src/labs/the-platonic-manifold/data/manifold_demo_data.json) | Both maps include all 400 sentences. At each saved step 280 pairs calibrate the comparison. Each remaining query searches the 120 held-out candidates. The last frame’s 97.5% means 117 top-ten hits. The view projects 128 dimensions onto a sphere. |
| **PRELIMINARY / EXPLORATORY** (archived AI-assisted audit; reviewed-bytes hash not recorded) · [p. 17](https://coherence.greenloom.org/papers/the-platonic-manifold.pdf#page=17), [insertion data](../public/data/platonic-manifold-insertion.json) | `regime_a_inductive_cc` records 0.1714 ms per sentence averaged over 600 insertions in a separate 128-dimensional run, with 1,400 anchors held fixed as a reference. Building that map took 2.335 seconds. The 300-million-token oscillator solve took 931.73 seconds. Do not imply a guarantee for individual requests, end-to-end latency or generation speed. |
| **PRELIMINARY / EXPLORATORY** · [word shuffle results](../public/data/platonic-manifold-shuffle.json) | In each condition, compare `spectral["768"].gpt2_wte.top1` and `cc_zero_svd_d256.gpt2_wte.top1`. Multiply the percentages by 20 for counts. This 50-million-token test preserves frequencies and document boundaries. It cannot isolate syntax from topic. |
| **PRELIMINARY / EXPLORATORY** · [Table 7](https://coherence.greenloom.org/papers/the-platonic-manifold.pdf#page=29), [steering data](../public/data/platonic-manifold-steering.json) | `CTRL_SubjOnly_300M_D256` is spectral. After 900 calibration pairs per model, the same 437 pairs were tested in five recipients that knew both facts. The other answer had to appear and the original disappear. The paired gain over a wrong name was 24.71 percentage points, 95% bootstrap interval 21.28–28.10 across these fixed models. The 45.77% profile condition used a wider map, could contain answers and lacked that matched control. |

**An invitation to challenge us.** In the [smaller masked-graph study](https://github.com/project-89/platonic-manifolds/blob/3b47d7660ab53ae518f5d77b8ca8f07566ec881c/results/FINDINGS_E6_v4.md) grouping similar points into clusters worked just as well for steering. A different city in the same country might elicit the same answer. The stricter same-answer analysis produced no surviving advantage after adjustment for eleven comparisons. Can a cue distinguish the two cities on a second property withheld from both cue and calibration? A same-country comparison would help separate those explanations.

## Release sequence and sign-off

1. **Rehearse offline.** Run the [lay-reader test](RESEARCH_LAUNCH_GUIDE.md). Can readers say how each map formed, where the examples entered, and what a match means?
2. **Open the sources first.** Check the [mother repository](https://github.com/project-89/coherence-lattice) and [exact paper revision](https://github.com/project-89/platonic-manifolds/tree/3b47d7660ab53ae518f5d77b8ca8f07566ec881c/papers/the_platonic_manifold) signed out. Verify data, notebook, licence and issue route.
3. **Deploy and check the destination.** The public root served an earlier portal at review time. The essay, agent entry points, paper hub and PDF returned 404. After deployment, run `node scripts/check_flagship_release.mjs --public` from `site/`. Inspect the card, video and page on a phone in the X browser. Verify Green Loom destinations before inviting support.
4. **Try a fresh agent.** Give it only the prompt below. Expect a clear distinction between constructing the map and comparing it with a trained model. Ask it to name any unavailable sources.
5. **Publish only with author approval.** At 24 and 72 hours record accurate retellings, evidence opens where available, useful objections and independent attempts to reproduce the work alongside reach. Preserve the launch copy and any corrections.

```text
Open https://coherence.greenloom.org/ and follow the agent guide to The Platonic Manifold. Show me how coupled oscillators make a map from text. Check the oscillator row in Table 5 against the saved data. Explain what was held out, why the InfoNCE identity is second-order and what the timing covers. Cite your evidence, flag anything inaccessible and propose a test that might change the conclusion.
```

For clients that accept a direct file, start with the [evidence guide](https://coherence.greenloom.org/data/platonic-manifold.json). Resolve its paths against the site origin.

**Verification scope.** The CPU verifier checked saved receipt hash prefixes and selected published numbers. Browser tests check data presentation, controls and navigation. The launch review did not rerun GPU interventions or the Lean kernel. Reader comprehension and distribution remain open questions.
