# Knife-Edge States: Lossy KV-Cache Compression Fails Silently on the Decisions That Matter

*A negative result with a mechanism.*

**Abstract.** Lossy KV-cache compression — token eviction, block summarization, heavy-hitter
retention — is evaluated almost universally by aggregate fidelity (perplexity, average KL, downstream
accuracy). We report a pre-registered falsification program on a single instruction-tuned 26B model
(Gemma4-26B-A4B-it, 16K context) showing that a small class of decode positions — we call them
**knife-edge states** — cannot be preserved by *any* lossy summary of their context at *any*
granularity, and, worse, that their failures are **undetectable from the compressed side**. Across
eleven pre-registered experiments — seven repair actuators culminating in gradient-oracle-optimal
exact rows and a granularity sweep flat over 2.5 orders of magnitude, and four gate detectors
culminating in a unit-verified differential two-point probe — every attempt to either repair or
detect the failures was refuted. The mechanism is one-dominant-attractor capture at a decision
separatrix: the compressed computation settles into a wrong basin that is locally as smooth and
confident as the right one, so the fragility that mattered lived in the discarded trajectory, not in
the reachable equilibrium. The design consequence is sharp and, we argue, correct for the field:
there is no cheap compressed-side fragility gate; the only valid damage detector is the contrast with
the exact computation itself (detection ≡ shadow decode), so honest deployment reduces to a
content-phase scoping policy plus a stochastic exact-shadow sampling rate as an explicit, priced
knob. We frame the result respectfully against H2O/SnapKV-style eviction — our claim is that their
silent-failure mode is *structural*, and we test it at the selection optimum — and note that scalar
quantization (KIVI) composes with, rather than competes against, the scoping. We are deliberately
severe about scope: one model, one closure, ≤26 samples, four clean knife-edge samples, zero
cross-model replication, and one classifier-resolution caveat that keeps a specific door open. The
impossibility is a **measured, scoped refutation motivated by a lattice theory**, not a theorem.

---

## 1. Setup: the compression landscape and its silent-failure blind spot

The KV cache dominates the memory footprint of long-context autoregressive decoding, and a large
literature reduces it losslessly-in-aggregate. The dominant families are:

- **Eviction / heavy-hitter retention** (H2O, SnapKV, Scissorhands, and relatives): keep the tokens
  whose accumulated attention mass is largest; drop the rest. The retained set is chosen to preserve
  attention *as observed so far*.
- **Summarization / merging**: replace a block of rows with a compact summary (a mean, a landmark, a
  low-rank sketch, a fitted log-mass). This is the family we study directly.
- **Scalar / low-bit quantization** (KIVI and relatives): keep every row but store it in fewer bits.

All three are almost always validated by a scalar that averages over positions — perplexity over a
corpus, mean KL to the uncompressed distribution, or task accuracy. This is the blind spot. **An
average is dominated by the bulk of positions, which are easy; the decisions that matter are a thin
tail.** If the tail fails while the bulk is preserved, the aggregate metric barely moves and the
method looks safe. Our program was built to look directly at that tail: score *per-position top-1
decision flips against the exact model*, gate on positions the uncompressed model actually decides,
and pre-register every actuator and detector before running it.

We adopt a single physical framing that we will use only as far as it earns its keep. For a decode
query $q$, one attention head's routing over cached keys $\{k_j\}$ is a Gibbs measure
$$ p_q(j) \;\propto\; \exp(q\cdot k_j), $$
and the head's output integrates a value field against it. The rows $\{(k_j,v_j)\}$ are *samples*;
the computationally load-bearing object is the map $q \mapsto p_q$ over the head's query cone. Two
caches inducing the same routing functional are computationally identical. This "compress the
operator, not the point cloud" reframing (the routing functional
$F(\tilde q) = \log\!\int e^{\tilde q\cdot c}\,d\mu$, the cumulant-generating function of the key
density $\mu$) is the one piece of the broader oscillator-lattice program we carry forward; it is
sufficient to organize every result below, and we make no grander claim here. It also predicts, ahead
of the data, that keeping $k$ rows *exactly* cannot preserve a density whose mass is distributed over
all of them — which is exactly what the oracle-optimal repair had to, and did, fail to do (§3).

The compressibility question is then not "what ratio?" but "in which regime?". We find, and this is
the strongest conceptual result, that **compressibility is a phase diagram, not a ratio**: ordered
(repeated/structured) content folds near-free at any granularity, while a thin critical tail breaks
under any lossy summary. The remainder of the paper characterizes that tail and proves — empirically,
within a scoped envelope — that it is both irreparable and undetectable cheaply.

> **Forward reference (the phase law was found twice).** The regime dependence reported here on the
> KV-row axis was independently pre-echoed in April 2026 on a different axis — MLP-channel pruning —
> where per-model channel-prune damage fit $\Delta_{\rm CE} = 0.692\,\exp(-0.0429\cdot\%\text{ordered})$
> across three models ($R^2=0.9997$, but $n=3$ with a two-parameter form, so this evidences monotone
> suppression, not the functional form). The two use *different* order-parameter observables
> (attention entropy vs. key-correlation decay exponent) at different resolutions (model-global vs.
> per-chart), so their agreement on the same three-phase "order suppresses damage" law is genuine
> cross-axis convergence rather than one measurement counted twice. We mention this only to place the
> present result; it is developed elsewhere.

---

## 2. The eleven pre-registered falsifications

All experiments below ran on **Gemma4-26B-A4B-it, 16K context**, policy family
`closure_l5kv0_free_energy_g1024`, at a matched per-governed-head compression of **≈2.49×**
(`validator_estimated_compression`). Repairs were scored on the six historically resistant
summarization samples (indices 10, 13, 19, 23, 30, 59); a label audit
(`docs/HARD_SET_AUDIT_2026-07-06.md`) shows the exact model itself mispredicts two of them — s23 puts
the labeled target at rank 8163 (baseline CE 12.84), s30's exact top-1 ` Division` $\neq$ target
` Infantry` — so the **clean knife-edge set is {10, 13, 19, 59}, four samples**. Gate detectors were
scored on the 26-sample superset (indices 0–23, 30, 59). Every headline number below was read from a
finalized per-sample run artifact under `out/cloud_runs/`, not from summary prose.

### 2.1 Seven repair actuators

| # | Actuator | What it tested | Result | Verdict |
|---|---|---|---|---|
| R1 | **Exact rows at the gradient-oracle optimum** (rank rows by first-order contrast contribution; keep the best $k$ exact) | "keeping the theoretically optimal $k$ exact rows recovers the decision" — the ceiling of *all* row selection | **0/6 flips at $k=32,64$**; plans verified applied | The strongest possible row-eviction/heavy-hitter test; refuted at its own optimum. *Contingent*: refutes exact rows, not every compressed representation (the kernel-aware-atom prediction is unrun). |
| R2 | **V-side contrast residual** (rank-1 correction along the true discriminant) | "correcting the transported value field along the discriminant helps" | CE$\Delta$ **8.246** vs. closure **8.103** — *worse than the dumb control*; 0/6 | Wrong sector: V is low-rank (rank-4 ≈ 95% of gradient energy). |
| R3 | **K-side discriminant fiber split** (2-atom quantization of $\mu$) | "a 2-atom split of the key density suffices" | 100%-vs-0% on a *planted* test; **0/6 on real data** | Right object (K density), wrong resolution. Reopenable at higher order. |
| R4 | **Phase-aware reallocation, matched** (critical charts at $g{=}32$, ordered at $g{=}4096$) | "spend the budget where the phase classifier says critical" | CE 8.26 @ 2.474×, 0/6 | *Contingent on the classifier* — see the caveat below. |
| R5 | **Phase-aware reallocation, upper bound** (critical charts kept **exact**) | as R4, strictly stronger | CE 8.29 @ 2.380×, 0/6 | as R4. |
| R6 | **Per-head attribution** (compress ONE head, five exact) | "damage is additive; isolate the culprit head" | each single head does CE$\Delta$ **7.27–8.03** vs. closure 8.10 — **saturating, not additive** | Each of six single-head perturbations independently inflicts nearly the full ≈8-nat damage. |
| R7 | **Granularity sweep** ($g\in\{4,16,64,256,1024\}$; $g{=}4$ = coherence-gated 2–4-token merges, achieving only 1.08×) | "finer merges preserve the decision" | CE$\Delta$ **8.16 → 8.03, flat over 2.5 orders of magnitude**; 0/6 at every $g$ | The damage is *scale-invariant*: 8 nats for 1.08× on one head. |

Two supporting measurements sharpen the repair verdicts. First, the contrast mass over rows is
**heavy-tailed with no exploitable knee**: cumulative fraction
$\mathrm{frac}@k = 0.038 / 0.325 / 0.487 / 0.579$ at $k = 1/64/256/512$
(`20260706_225636.../cloud_run.log`). The overall slope is $\approx 0.44$, but the *local* doubling
exponent declines monotonically ($0.64\!\to\!0.25$), so "scale-free" is a gloss — the defensible and
operationally load-bearing statement is *no knee → no sparse closure*: no small exact-row set carries
the decision. This is precisely why R1 had to fail. Second, the K-side carries far more decision
sensitivity than the V-side (direction unambiguous in `contrast_oracle_ranking.json`: per-row
$\text{key\_gxi} \approx 5\text{–}15\times\text{value\_gxi}$; per-layer summed grad-norm ratio
15.8–25.6×). *Caveat, stated once and plainly:* the widely-quoted per-layer "200–800×"
(L5≈794×, L17≈272×, L23≈209×) is **prose-only and not reproducible from the run artifacts at that
precision** — those integers occur in the cited run only as coincidental substrings; an independent
recomputation this arc yields ≈250–655× in the same ranking. The load-bearing claim is the *order of
magnitude and the direction* (K ≫ V), single-run, single-model — not the specific constants.

**The classifier caveat on R4/R5 (kept first-class).** These are the *weakest-tested* walls. The
phase classifier labels only **1.0–2.1% of charts CRITICAL on the carrier layers** even on the
resistant samples (reproduced: carrier L17 1.0%, carrier L23 2.1%; the transport/disordered layer
L5 is higher at 6.8% critical; run `20260707_024711`), so "protect the critical
charts" barely perturbs the cache. R4/R5 read at least as naturally as a **resolution failure of the
phase estimator** as a confirmation of the phase law. A fragility estimator that flags charts the
current classifier calls ORDERED is an un-run, live reopening.

### 2.2 Four gate detectors

Having failed to *repair* knife-edge states, we asked whether we could at least *detect* them from
the compressed side — the minimum a fidelity-guaranteed system needs. Four detectors, each
pre-registered:

| # | Detector | Hypothesis | Result | Verdict |
|---|---|---|---|---|
| G1 | **Top1–top2 margin / confidence** | "the compressed model signals errors via low confidence" | hard-six margin **2.00** vs. controls **2.09** (twice confirmed) | **Confidently wrong.** A one-point read cannot see a two-point contrast. |
| G2 | **Variant-vote disagreement** (8 variants, `log_topk=5`) | "compression variants disagree on captured states" | distinct-answer count hard **2.00** vs. controls **1.17**; deep basins emit the *identical* wrong token from every perturbation direction (run `20260707_160635`) | Catches marginal captures, misses deep basins: all tested variants share the same free-energy summary geometry and collapse to one attractor. |
| G3 | **Uniform ±β mass probe** (nudge merged log-mass by $\pm\beta$, re-decode) | "output motion under a merged-mass nudge flags fragility" | **AUC(maxKL) = 0.5875**; `summary_attention_mass = 1.0000 ∀26` (run `20260708_071129`) | **Instrument-degenerate.** At 16K/$g1024$, 100% of softmax mass lives in merged blocks, so a uniform offset is an additive constant softmax cancels. Unit-proven degeneracy. Kills *this instrument*, not magnitude probing. |
| G4 | **Differential ±βσ Rademacher probe** (perturb *within-summary competition*, where the mass lives) | pre-registered as the clean test of deep-capture insensitivity | **AUC(maxKL) = 0.6167**; Spearman(response, trueKL) = **0.036**; most-damaged sample s9 (trueKL 16.2 nats) gave the *lowest* response (0.0033) (run `20260708_151448`, `probe_mode=differential`, Jeffreys symmetric KL, β∈{0.125,0.25,0.5,1.0}, scope compressed-only) | **Refuted, and the load-bearing center.** A sound instrument (unit-verified non-degenerate) reads deep captures as quiet. |

The differential probe (G4) is the cleanest result in the program because its failure was
**pre-registered as a named risk before the run**: `SUSCEPTIBILITY_PROBE_PREREG` §Known-risks #1
registered "deep-capture insensitivity" as the live worry. It came true. The one grace note: the
single genuinely mass-balanced state (s5, trueKL 4.7, whose differential-probe response is the
loud outlier) *does* respond loudly (max sym-KL 9.3/6.4 across both
runs), so a cheap probe can **harvest** the rare mass-balanced class (≈1/26 here) — it simply cannot
**certify** the rest. The two decision rules (SUCCESS ≥0.90 + zero-miss at ≤20% FPR / PARTIAL
0.75–0.90 / REFUTED <0.75) were fixed before both probe runs; both landed REFUTED.

> **Figure 1 (TODO).** ROC curves for G1 (margin), G3 (uniform probe), G4 (differential probe)
> against `top1_agree=False`, with the pre-registered SUCCESS/PARTIAL/REFUTED bands shaded.
> *Data source:* per-sample `maxKL` and labels in
> `out/cloud_runs/20260708_151448_.../c2_flip/phase_alloc_flip.json` (G4),
> `20260708_071129_.../c2_flip/phase_alloc_flip.json` (G3), and the margin arrays in the qlandmark
> validation JSON `20260603_191338_.../work/16384/gemma4_26b_ce_validation.json` (G1).
> *Recipe:* per sample read (score, label) — for G4/G3
> `jq '.results[].samples[] | [.susceptibility_probe.max_sym_kl, (.top1_agree|not)]'` on the
> respective `phase_alloc_flip.json` (label = flip = `top1_agree` false); for G1 use the top1–top2
> margin from the qlandmark JSON — then `sklearn.metrics.roc_curve/auc(labels, scores)` and shade
> the AUC bands at 0.90 (SUCCESS) / 0.75–0.90 (PARTIAL) / <0.75 (REFUTED).

> **Figure 2 (TODO).** Scatter of differential-probe response (maxKL) vs. true decode damage
> KL(compressed‖exact) across all 26 samples; annotate s9 (16.2 nats, lowest response) and s5
> (mass-balanced, loudest). Spearman = 0.036. *Data source:* same G4 artifact.
> *Recipe:* `jq '.results[].samples[] | [.susceptibility_probe.max_sym_kl, .kl, .sample]'` on the
> G4 `20260708_151448_.../c2_flip/phase_alloc_flip.json` → scatter x=`kl` (trueKL) vs
> y=`max_sym_kl` (probe response); annotate the rows sample==9 and sample==5; report
> `scipy.stats.spearmanr(kl, max_sym_kl)`.

> **Figure 3 (TODO).** Granularity sweep: CE$\Delta$ vs. merge granularity $g\in\{4,16,64,256,1024\}$
> on one head, showing the flat ≈8-nat plateau against the 2.49× closure baseline and the
> ordered-content controls (CE 1.9–2.5 at every $g$). *Data source:* per-$g$ CE from the granularity
> run JSONs under `out/cloud_runs/20260707_042541` (R7 sweep).
> *Recipe:* for each granularity run `g`, `jq '[.results[].samples[].ce_delta] | add/length'` on its
> `c2_flip/phase_alloc_flip.json` → plot mean CE$\Delta$ vs `g` (x log-scaled); overlay the
> ordered-content control CE$\Delta$ from the matched repeated-content run and the 2.49×
> `validator_estimated_compression` baseline as a horizontal reference.

---

## 3. The mechanism: knife-edge states and deep-capture settledness

The eleven refutations share one mechanism. The resistant samples are **knife-edge states**:
trajectories running along a decision-basin boundary with a margin smaller than the perturbation of
*any* summary operation anywhere in the governed heads. Three facts pin this down.

**(a) One-dominant-attractor capture.** The wrong answers are always generic bulk tokens — ` in`,
` a`, ` own`, `.` — and every independent perturbation direction (variance split, second fiber,
partition offset, per-head, every granularity) tips the state into the *same* wrong token. Six
independent single-head perturbations each independently max out the damage (R6): the state is not
sensitive to *which* summary error occurs, only to *whether* any occurs. This is diverging
susceptibility — the textbook signature of a system at a separatrix — and it retro-explains the whole
ledger: fixing one perturbation source leaves five sufficient ones (R6); within-group corrections
cannot compose into a landscape repair (R1–R3); 8 nats of damage for 1.08× on one head is a *state
being critical*, not a method failing (R7).

**(b) Deep-capture settledness — fragility lives in the trajectory, not the endpoint.** The gate
program's collapse (G1–G4) is the deeper half. The compressed model is not merely wrong; it is
*confidently, smoothly* wrong. G1 shows the wrong basin has the same confidence margin as the right
one. G4 shows the wrong equilibrium is locally as smooth: a clean two-point probe on the compressed
cache moves the deepest captures the *least*. The captured state is **settled** — it carries no local
trace of the counterfactual right answer, because the information that would have distinguished them
was in the *trajectory* the compression discarded, not in the equilibrium the decode reaches. The
static exact-endpoint margin does not separate the hard set either (s13 flips despite an 11.56-logit
exact margin; `HARD_SET_AUDIT`), which is the same statement read on the exact side: the decision is
assembled late and distributed, not carried by any single reachable quantity.

**(c) Confidently wrong is generic, not incidental.** Because the wrong basin is a generic
high-occupancy attractor (bulk tokens), it is *more* stable than the correct knife-edge answer, not
less. This is why every cheap self-consistency signal (confidence, variant agreement, mass) reads the
compressed answer as healthy: on its own terms, it *is* healthy. The pathology is only visible
against the exact computation.

We frame this using the routing-functional / Gibbs picture of §1 because it organizes the mechanism
cleanly: the discriminating structure is holographic in the key density $\mu$ (distributed over all
samples, carried by the *shape* of the density), so there is no low-order truncation and no sparse
row set that preserves it at a critical chart — but the compressed *endpoint* is a valid free
configuration of the compressed system and therefore blind to the uncompressed $\mu$ it no longer
contains. We deliberately do **not** claim this as a theorem for transformers (see §5); it is a
useful and predictive frame that called the shape of every result before the data arrived, and the
lattice-side version of the free-configuration statement is separately certified on a *different*
(symmetric-coupling equilibrium-propagation) object.

---

## 4. The design consequence

The mechanism converts the deliverable from a *ratio* into a *policy*. Three components follow
directly from the refutations.

**4.1 Detection ≡ shadow decode.** Since no compressed-side observable — one-point (G1, G3) or clean
two-point (G4) — separates captured states, and since the captured equilibrium provably (empirically,
scoped) carries no trace of the counterfactual, the only valid damage detector is the difference
between the compressed answer and the exact one. Detecting the failure *is* performing the fallback.
There is no cheap gate. This is a negative result, and it is the honest one: any system that claims a
cheap compressed-side fragility certificate on this closure is, on our evidence, certifying silent
failures.

**4.2 Sampling policy as the priced knob.** With no per-step certificate, the fidelity guarantee
comes from **stochastic exact-shadow sampling**: at rate $\rho_s$, run one exact-tier attention read
on the compressed stream and compare. This bounds the *expected undetected-damage run length*, and
$\rho_s$ is the explicit, priced knob that any product-facing ratio must quote. Memory is demoted, not
destroyed; the per-step cost is $O(\#\text{charts}) + \rho\cdot(\text{exact read})$, where $\rho$ —
the knife-edge rate on real traffic — is the single most important **unmeasured** constant for
pricing. The honest product metric is the *traffic-weighted effective ratio with a fidelity
guarantee*: "N× on your mix, decisions exact everywhere, worst case falls back."

**4.3 Phase / content-regime scoping — where to run compression at all.** The phase law decides the
*where*: on this closure, diverse text at decision points loses ≈77% of decisions (20/26 probe
positions flip at 2.49×), so **do not run this compression there**; ordered/repeated content tolerates
every granularity (controls: CE 1.9–2.5 at every group size). A forward-pass-only **chart-phase
classifier** operationalizes this: on the **carrier layers** (L17/L23) it labels 92–94% of charts
ORDERED and only **1–2% CRITICAL** (carrier L17 94.3% ordered, 1.0% critical / carrier L23 92.2%
ordered, 2.1% critical; the transport layer L5 is instead 93.2% disordered, 6.8% critical; run
`20260707_024711`, 192 charts/layer), matching an independent observation that transport-layer
couplings sit near the noise floor. This is the regime-detector result: compression is safe to schedule where the atlas
reports ordered, gated where it reports critical, and the residual risk on "ordered" charts is
absorbed by §4.2. Scalar quantization (KIVI-style) composes on top: it keeps every row and so does not
create the summary-merge failure mode, and the K≫V sensitivity finding says spend bits K-heavy.

> **Figure 4 (TODO).** Chart-phase atlas heatmap: per-layer ORDERED/CRITICAL/DISORDERED fractions
> across all 30 layers, highlighting carrier layers L17/L23 (ordered) and transport L5 (disordered),
> with the ≈1–2% critical band on the carrier layers (L17/L23) called out. *Data source:*
> `out/cloud_runs/20260707_024711_.../chart_phase/chart_phase_map.json`.
> *Recipe:* per layer tally chart phases —
> `jq '[.samples[].layers[] | select(.layer==L) | .kv_heads[].charts[].phase]'` grouped/counted into
> ORDERED / CRITICAL / DISORDERED fractions, one row per layer 0–29 → heatmap; annotate the carrier
> rows L17/L23 and the transport row L5. (Same recipe on the finalized 60,480-chart atlas
> `20260708_161936` / `_161950` renders the two-regime version.)

**Coverage, stated against interest.** Gemma4-26B has 240 KV heads (30 layers × 8). The studied
closure governs 10 and compresses 6, so its honest *global* cache ratio is **1.015×** — the 2.49× is
per-governed-head. This cuts both ways. It makes the knife-edge result *stronger* (merging within
≈1.5% of the global cache inflicts the full 8-nat damage), and it means every product ratio must come
from an all-240-head campaign under the phase law whose **chart-phase atlas stage is finalized but
whose compression stage is not**. The atlas stage completed for both content regimes (runs
`20260708_161936` diverse and `_161950` repeated: FINALIZED, with `chart_phase_map.json` artifacts
covering all 30 layers × 8 KV heads across 18 samples — **60,480 charts total**, 40,320 diverse +
20,160 repeated; the third launch `_161939` never provisioned). What remains **UNRUN** is the
compression stage that would turn that atlas into a measured *global* cache ratio. The scenario
arithmetic (80% of heads at 4× → 2.5× global; 90% at 10× → 5.3× global) is therefore **genuinely
unmeasured**, and we quote it only as motivation for that campaign, not as a system number.

---

## 5. Honest limitations (first-class)

This section is not a disclaimer; it is where the paper earns trust. We state the envelope precisely
and refuse the labels the results do not carry.

1. **One model — with one cross-model result now landed.** Every result past the phase framing is
   **Gemma4-26B-A4B-it, one context (16K), one closure family**
   (`closure_l5kv0_free_energy_g1024`). Any general-sounding sentence ("decisions live in routing,"
   "K over V") is, on the evidence, a Gemma4-26B statement awaiting a second model. The first Qwen3
   measurement has now landed and it sharpens rather than generalizes the claim: under an analog
   compression policy on Qwen3-8B (same 16K prompt, same probe protocol), **all six Gemma hard
   samples — including the four clean knife-edge cases — decode undamaged (0/6 top1 flips; 0/16
   including ten easier samples), versus Gemma's 77% damage rate.** The knife-edge is therefore a
   property of the (model, policy, context) triple, not of the text: the same passages that sit on
   Gemma's basin margins are stable for Qwen3. One confound is unavoidable and stated: the dose
   cannot be matched — on the hybrid, compression covers the entire growing cache component (10/10
   growth heads); on all-full-attention Qwen3 the analog policy touches 6 of 288 heads — so this
   result rules out "universally fragile text," not "Qwen3 has no knife-edges." The ±β probe on
   Qwen3 again shows response-without-capture (max symmetric KL 1.4–11.4 with zero endpoint flips),
   consistent with the detection-impossibility conclusion. The clean reciprocal experiment
   (raise the Qwen3 dose until damage appears, then test those samples on Gemma) remains open.

2. **Small n; four clean samples.** Repairs were scored on six resistant samples, of which the label
   audit leaves **four clean knife-edge cases {10,13,19,59}**; gates on 26 samples. No AUC confidence
   interval is claimed at $n=26$; we report exact integer counts. The differential-probe positive
   class (`top1_agree=False`, 20/26) is dominated by *ordinary* diverse-text compression damage, not
   basin-margin fragility specifically, so the AUC is a conservative but heterogeneous test of the
   knife-edge subset.

3. **The classifier-resolution caveat on the phase-allocation nulls.** R4/R5 (the phase-aware repairs)
   are the weakest-tested walls precisely because the classifier finds only 1–2% CRITICAL, so
   protecting critical charts barely changes the cache. We cannot distinguish "the phase law is
   confirmed" from "the phase estimator under-resolves the critical set" on current evidence. A
   fragility estimator that relabels ORDERED charts is a live, un-run reopening.

4. **The impossibility is a measured refutation, not a theorem.** We separate three strengths, as the
   pre-registration doc does. *(i)* The uniform-probe degeneracy (G3) is a genuine mathematical
   identity — softmax shift-invariance when 100% of mass is merged — unit-tested; but it proves only
   that *one* instrument is blind. *(ii)* "The compressed equilibrium is a free configuration carrying
   zero counterfactual information" is an **interpretation by analogy** to a lattice-side,
   kernel-certified statement about the gradient of a cost on a *symmetric equilibrium-propagation*
   network (leak 0.0). A feed-forward transformer decode with a compressed cache is **not that
   object** — no symmetric coupling, no ±β-settled equilibrium — so no theorem forbids a
   compressed-side detector; it is a suggestive frame for an empirical null. *(iii)* The empirical
   result is AUC 0.6167 at $n=26$, one model, one closure, one probe locus. **"Detection ≡ shadow
   decode" is a scoped, pre-registered, reproduced empirical refutation motivated by a theory — not a
   proof.** This distinction is load-bearing: because it is a null about the compressed *endpoint*, a
   gate that reads the *exact prefill trajectory* (before compression is applied) is a live, un-refuted
   door, and worth running.

5. **Prose-only magnitude.** The per-layer K/V ratio "200–800×" is not artifact-reproducible at that
   precision (§2.1); only the direction and order of magnitude are backed.

6. **The replication wall.** The product ratios (2.5×/5.3× global) require the all-240-head campaign,
   whose chart-phase atlas stage is finalized (two regimes, 60,480 charts) but whose compression
   stage is unrun; today only 1.015× global is measured. And the continuous-fold
   / $O(\log T)$ story that motivates the sampling-policy framing rests on a monoid algebra that is
   *derived but never built* (no incremental-merge runtime).

We record these because the program's value is the falsification discipline, and a limitations section
that hides the scope would betray it. The result we stand behind fully: **on this model and closure,
knife-edge decisions cannot be repaired by any lossy summary at any granularity we tested, and their
failures cannot be detected from the compressed side by any cheap probe we pre-registered** — and both
halves reproduce from ground truth.

---

## 6. Related work

**Heavy-hitter eviction (H2O, Scissorhands) and attention-mass retention (SnapKV).** These methods
select tokens by accumulated attention mass and are validated by aggregate fidelity. Our result is not
that they are wrong on average — they are demonstrably strong on the bulk — but that their
silent-failure mode is **structural**, and we test it at the *selection optimum*: R1 keeps the
gradient-oracle-optimal exact rows (the ceiling any heavy-hitter heuristic could approach) and still
flips 0/6 clean knife-edge decisions, because the discriminating structure is holographic in the key
density and has no sparse row support (no-knee, §2.1). The confidently-wrong finding (G1) means these
methods' failures will not show up in confidence-based monitoring. We frame this respectfully: the
contribution is a *mechanism and a scoped test* for a failure mode the aggregate metrics of that
literature cannot see, not a claim that eviction is unsound in general.

**Quantization (KIVI and relatives).** Scalar/low-bit quantization is on a **different, composable
axis**: it retains every row and so does not induce the summary-merge capture we study. Our K≫V
sensitivity finding is consistent with the field observation that keys quantize worse than values and
supplies a candidate mechanism (key noise is exponentially weighted through $e^{q\cdot k}$, so
highest-logit tail keys dominate). Quantization composes *under* the phase-scoping policy rather than
competing with it.

**Deja Vu and contextual sparsity.** This predicts which heads/neurons are inactive per token — a
*different axis* (compute sparsity, not cache reduction) — and is orthogonal to the knife-edge result;
it neither induces nor detects the summary-merge failure mode.

**Convergent external evidence.** Three groups independently observed fragments of the underlying
geometry without the framing: SpectralQuant (key subspace effective-dimension ≈ 4/128 — the
single-head collapse), TriAttention (query/key concentration near an order-parameter unity), and
Turney (attention tensors tolerate aggressive quantization while write-back projections are critical;
keys harder than values). Our contribution relative to these is the *mechanism* (knife-edge
capture / deep-capture settledness) and the *pre-registered detection impossibility*, not the
observation that keys are the sensitive object.

---

## 7. Conclusion

Lossy KV summarization does not fail loudly and on average; it fails silently and on a thin critical
tail — the knife-edge decisions where the model's answer is manufactured by exactly the context a
summary destroys. We showed, under a severe pre-registration discipline and against interest, that
this tail is irreparable by any lossy summary at any granularity we tested (seven refuted repairs,
culminating in oracle-optimal rows and granularity flat to $g{=}4$) and undetectable from the
compressed side by any cheap probe (four refuted detectors, culminating in a unit-verified
differential probe whose deepest captures were its quietest). The mechanism is one-dominant-attractor
capture into a settled wrong basin; the fragility lived in the discarded trajectory. The design
consequence is a policy, not a ratio: scope compression by content phase, price a stochastic
exact-shadow sampling rate, and quote a traffic-weighted ratio with a fidelity guarantee. We are one
model and four clean samples deep — the impossibility is a measured, scoped, theory-motivated
refutation, and a Qwen3 replication is the next thing that would make it more than that. The value we
claim without qualification is the discipline: every wall was pre-registered, every number reproduces
from ground truth, and the program recorded its own impossibility result against interest.

---

## References

Standard KV-compression literature (author/venue from published records; arXiv IDs flagged where
not verified against the source in this environment):

- **[H2O]** Zhang, Z., Sheng, Y., Zhou, T., et al. "H2O: Heavy-Hitter Oracle for Efficient Generative
  Inference of Large Language Models." NeurIPS 2023. arXiv:2306.14048.
- **[SnapKV]** Li, Y., Huang, Y., Yang, B., et al. "SnapKV: LLM Knows What You Are Looking For Before
  Generation." NeurIPS 2024. arXiv:2404.14469.
- **[Scissorhands]** Liu, Z., Desai, A., Liao, F., et al. "Scissorhands: Exploiting the Persistence of
  Importance Hypothesis for LLM KV Cache Compression at Test Time." NeurIPS 2023. arXiv:2305.17118.
- **[KIVI]** Liu, Z., Yuan, J., Jin, H., et al. "KIVI: A Tuning-Free Asymmetric 2bit Quantization for
  KV Cache." ICML 2024. arXiv:2402.02750.
- **[Deja Vu]** Liu, Z., Wang, J., Dao, T., et al. "Deja Vu: Contextual Sparsity for Efficient LLMs at
  Inference Time." ICML 2023. arXiv:2310.17157 [CITATION TO VERIFY — arXiv ID unconfirmed].

Convergent external evidence (URLs and attributions from `clr_optimize/README.md` Acknowledgments):

- **[SpectralQuant]** Dynamis Labs, 2026. Spectral KV rotation and effective-dimension ($d_{\rm eff}$)
  analysis. https://github.com/Dynamis-Labs/spectralquant [CITATION TO VERIFY — repository attribution;
  no formal venue].
- **[TriAttention]** Mao, W., et al., 2025. Query/key concentration as a BKT order parameter.
  https://github.com/WeianMao/triattention [CITATION TO VERIFY — repository attribution; no formal
  venue].
- **[Turney]** Turney et al. Attention tensors tolerate aggressive quantization while write-back
  projections are critical; keys harder than values. [CITATION TO VERIFY — author/year/venue not
  located in this environment].

## Appendix: run artifact index

| Result | Run ID (`out/cloud_runs/`) | Artifact |
|---|---|---|
| K-vs-V direction; frac@k heavy tail | `20260706_225636_...c1oracle` | `cloud_run.log`, `contrast_oracle_ranking.json` |
| Phase tables / chart atlas | `20260707_024711_...c1oracle` | `chart_phase/chart_phase_map.json` |
| Variant-vote (G2) | `20260707_160635_...c1oracle` | `c2_flip/phase_alloc_flip.json` (`log_topk: 5`) |
| Granularity sweep (R7) | `20260707_042541` | per-$g$ CE in `c2_flip` artifacts |
| Uniform probe (G3) REFUTED | `20260708_071129_...c1oracle` | `c2_flip/phase_alloc_flip.json` (AUC 0.5875; `summary_attention_mass=1.0`) |
| Differential probe (G4) REFUTED | `20260708_151448_...c1oracle` | `c2_flip/phase_alloc_flip.json` (`probe_mode=differential`, AUC 0.6167) |
| Margin/confidence (G1) | `20260603_191338_...qlandmark` | `work/16384/gemma4_26b_ce_validation.json`, `signature_gate_score.json` |
| Coverage atlas (FINALIZED) | `20260708_161936` (diverse) / `_161950` (repeated) | `.../chart_phase/chart_phase_map.json` (60,480 charts total; `_161939` never provisioned) |
| Coverage compression stage (UNRUN) | — | the global-ratio stage on top of the atlas is unmeasured |

*Sources assembled from: `THE_GEOMETRY_OF_INTELLIGENCE_2026-07-07.md`,
`GEOMETRIC_STANDING_2026-07-08.md`, `docs/SUSCEPTIBILITY_PROBE_PREREG_2026-07-07.md`,
`docs/HARD_SET_AUDIT_2026-07-06.md`, `THE_FULL_STACK_2026-07-08.md` §4, and the cited run artifacts.*

---

## Errata and editorial qualification (added 2026-12-25)

This archived report is preserved for provenance, but it is now an **unresolved limited negative**, not a verified falsification. The following corrections supersede the claims above.

1. **Internal review rates the pipeline NOT USEFUL / probably defective.** The internal 2026-09-22 compression review (`foundation/docs/reviews/external_review_2026-09-22/compression/VALUE_INVENTORY.md:451-453`; `COMPRESSION_REVIEW.md:78`, claim C18) rates the knife-edge pipeline **NOT USEFUL** and "probably defective," notes that no `g = 1` identity control exists, and recommends shelving the knife-edge paper. `COMPRESSION_REVIEW.md` also records that the dose was the entire 16K context of one of 10 global KV heads (not a "7.5% of rows" framing) and that margin figures disagree between runs. It adjudicates the public generalization as `MEASURED-SINGLE-SETTING` with unsupported generalization. The review recommends running a `g = 1` identity arm before any citation.

2. **Statistical power and validation scope were overstated.** Validation is `n = 26` (20 positive / 6 negative). The differential probe reached AUC 0.6167 with a bootstrap CI of about `[0.32, 0.89]`; the design declares REFUTED with probability about 27% even if the true AUC is 0.80. Free max-softmax confidence scores AUC 0.742 and beats the probe. G3 is mathematically degenerate (uniform shift); R4/R5 are classifier-contingent. Repairs were scored on six resistant samples, of which only four are clean after the label audit. The abstract's "zero cross-model replication" conflicts with §5.1's Qwen3-8B attempt, which has an unmatched-dose confound and is not a clean replication. "11 Refuted" and "Detection ≡ shadow decode" are withdrawn as overreach; the defensible statement is a scoped, heterogeneous, single-model negative.

3. **Provenance and reproducibility are not public.** The public archive exposes only this `paper.md`; all `out/cloud_runs/` per-sample artifacts, pre-registration files, and the source repository are private and unavailable. Claims that every headline number reproduces from ground truth and that all walls were pre-registered cannot be independently checked from the public archive.

4. **Numerical and labeling corrections.** (a) The claimed `frac@k` local doubling exponent 0.64 is not derivable from the quoted four points (`0.038 / 0.325 / 0.487 / 0.579` at `k = 1/64/256/512`); recomputed successive slopes are about 0.516 / 0.292 / 0.250 with overall ≈ 0.437, so use the overall ≈ 0.44 and "no knee" formulation only. (b) The internal audit flags an `s9` versus `s14` mislabel in the G4 / Figure 2 most-damaged-sample annotation; verify against the private artifact before use. (c) The 77% damage rate is the full 26-sample probe-position flip rate (20/26), not the hard-six repair set (6/6) or the four clean knife-edge samples; §5.1's Qwen3 comparison mixes these denominators. (d) Citation flags in the References remain unresolved: Deja Vu arXiv ID, SpectralQuant and TriAttention repository attributions, and Turney author/year/venue.

5. **Extraction residue removed.** Trailing closing wrapper tags from the archive extraction (`content` / `invoke`) were removed. This and the appended Errata update `files[0].bytes` and `files[0].sha256` in `edition.json`.
