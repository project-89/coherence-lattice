# The Geometry of Consciousness

## Consciousness Is a Shape; Intelligence Is a Trajectory — A Falsifiable, Measurement-First Framework for Brains and Transformers

**Michael Sharpe** (Green Loom Association / Project 89), **with Claude & Antigravity**
**Version 4.5 — 2026-12-05 (v4.0 base 2026-12-04; appended v4.1–v4.5 addenda).** Supersedes v3.1 (2026-10-05, archived verbatim at `archive/GEOMETRY_OF_CONSCIOUSNESS_v3.1_2026-10-05.md`), v2.0 (2026-08-13, archived at `archive/GEOMETRY_OF_CONSCIOUSNESS_v2_2026-08-13.md`), and v1.0 (2026-05-28).

**Status.** Working preprint, developed in the open; not peer-reviewed. Every claim carries one of these labels: **proven (Lean)** (machine-checked in Lean 4, with exact hypotheses stated); **measured** (a reproducible artifact, with its scope); **measured (archival)** (preregistered protocol run on pre-existing archival data); **exploratory**; **not supported** (tested, and the evidence does not bear the claim); **not measured**; **conjectured**; **open**; or **withdrawn**. Every claim in the v4.0 base was verified on **2026-12-04** and appended v4.1–v4.5 claims were added through **2026-12-05** against primary JSON/Lean sources in `audits/2026-12-04/CLAIM_LEDGER_v4.md` (unified v4.5 ledger) (while the frozen v3.1 ledger remains untouched at `audits/2026-10-05/CLAIM_LEDGER.md`). If a statement here disagrees with the ledger or with the compiled Lean registry, the ledger and registry win.

> **Status at a glance (v4.5; v4.0 base 2026-12-04, addenda through 2026-12-05).** *Archive editorial note: this portal edition replaces the stale v4.0 status-at-a-glance block from the original archived bytes (which named `protocols-v0.4` as frozen, `protocols-v0.5` as the next priority, and the `Wave 26`/`baaf6822e` `2,650`-node snapshot). The summary below is drawn from the v4.5 body (V.14, Part VI, Appendices C–D).* Instruments now range from the historical `protocols-v0.4` through frozen `protocols-v0.8` and `protocols-v0.9`, and every ruler passes synthetic calibration before real data; all negative and null results are reported on equal footing.
> - **Proven (Lean 4):** [`project-89/Foundation`](https://github.com/project-89/Foundation) (`main @ ecfc460c5`; unified snapshot `93a3c9d8b` with **`3,022` nodes, `0 sorry`**; `GoCMeasurementInvarianceAndPoiseLaws.lean` now holds **`27 / 27`** kernel-checked theorems with `0` errors, `0` warnings and standard axioms only) formalizes the core coupled-oscillator free-capital ascent (`T1–T8`), measurement-invariance and poise laws (Families 1–7, including `N1-L`’s strictly lower-triangular finite-step feedforward nilpotence scope), Lohe–Nyström spectral duality, chiral gauge holonomy precision, `FoldCoreArchive` virtual-memory laws, zero-NN BCI failure-edge theorems, and continuous-language $O(D)$-equivariance laws. `K_BKT = 2/π` remains the single explicitly marked `.assumed` node; consciousness criteria (`S1–S4`) remain empirical, not proven in Lean.
> - **Curvature and perturbational instruments (`protocols-v0.4` → `protocols-v0.9`):** `C3''` (global homothety + signed Gauss–Bonnet Levi-Civita triangle holonomy, `protocols-v0.4`) passes its synthetic ruler through `noise=0.08`; `protocols-v0.5` adds higher-dimension curvature (`6/6` d=2,3,4 rulers) and dipolar CAR EEG rulers (`10/10`); `protocols-v0.8`’s Gauss *Theorema Egregium* engine passes `300/300` pre-flight calibration with `0/60` stress-test false positives; frozen `protocols-v0.9` completed out-of-sample synthetic calibration (`I-06`: `98/100` `full4` sensitivity, `0/220` FPR — but the counts share 20 seeds across 16 designs, `0/220` is `0/11` decoy designs with wide design-level CIs, and `I_path` `137/160` hides `SlowHighGain 8/20`, `64 Hz 17/20` and `256 Hz 18/20`; synthetic-only, untested on real brains or LLMs).
> - **Measured on Transformers (GPT-2 small and audited Pythia-410M Arm B):** On GPT-2 small (`124M`), `S1` C1′ reads `3/5` subsamples above null p95 (ratio `1.09`; `0/5` was the Gaussian ruler gate; shuffled twin `4/5`, ratio `1.11`, marginal), `S2` 2D-tangent `C3''` read $\hat{K}=-0.011, \rho=-0.021$ but is an **instrument-horizon hypothesis** (layer-11 participation dimension `3.5 > 2`; `protocols-v0.5` not rerun) rather than a confirmed negative, `S3` passes only relative to its twin and is non-discriminating against torus (`47.8` vs `34.5`), and `S4` `C5` fails (V.1–V.1b, V.8). On audited Arm B (`Pythia-410M`, 9 checkpoints + `step0`, V.7), registered `own_twin` passes `1/7` uncorrected (`winding`, `0/7` Holm) and Arm A `3/7` (`0/7` Holm); under pre-data `live_only ≡ fixed_twin`, transport geometry rises Holm-significantly but curve shape is **unresolved/underdetermined** (only `loop_area` selects a plateau, `tau=1.098`; onset `x0=2.107`/step128 with `0` left/`8` right; `winding` is a ramp; `index` undetermined; raw per-checkpoint values absent).
> - **Human brain measurements (campaigns V.9–V.14):** Strictly blind `OpenNeuro ds005620` (20 healthy volunteers under RASS −4 deep propofol sedation, 1-min rest epochs median 55 s; archive analysed `N=10` paired subset `awake_EO / awake_EC / sed_rest` with 120.0 s duration-matched windows and unexplained selection/short-epoch limitations) triggered the preregistered `protocols-v0.4` `PORT-NULL / F3-DIAGNOSTIC` (`0/4` primary `Holm-4` contrasts; `0/10` `C3''`, `0/10` `C4_PAS` in-band, `0/10` `C5(a)`, `2/10` `C1'_surr`), and its `N=8` TMS-EEG subset under `protocols-v0.5` returned `0/4` primary `Holm-4` nulls; archival multi-modal pilots passed `C2`/`C4` trajectory alignment (`100%`) and `C1'_surr` on `4/12` with universal nulls (`0/12`) on 2D-tangent `C3''` and `C5(a)`. `ANPHY-Sleep` (`N=12`) passed its `LZC`/slope manipulation check but its `v0.5` curvature separation was **rescinded** (`B-06`: 93–100% reproduced by matched-covariance Gaussian / linear `M6`); `PRIOS` direct-cortex ECoG is `INCONCLUSIVE — MANIPULATION CHECK UNMET` for the paired comparison and `0/14` single-state curvature passes (`B-07`); audit-specified `NHD-REM` (`B-08`, cached discovery data only, no separate preregistration, single-seed toy power arm, no established 12-subject brain power) does **not** formally fire `F3`. **`F3-passive-static` remains LIVE / UNRESOLVED**; preserved blind passive cohorts remain locked. (The Foundation source doc `docs/MOTHER_PRIMITIVES_PARADIGM_AND_RECENT_LEDGER_2026-12-04.md` still carries pre-rescission wording upstream; this edition’s ledger and notices govern.)
> - **Pure-Physics Oscillator Ecosystem (`LivingMind`, `platonic-manifolds`, `coherence-compression`, V.10):** Live `UnifiedLivingMindOrganism` (`living-mind v0.0.5-dev`) verified exact isometric state invariants (`2.22e-16` on $S^{11}$, `0.0` on $SO(3)^{16}$, `AUROC=0.830 > argmax 0.768`) but **FAILED `C1'`, `C2` winding, `C3''`, and `C5(a)_so12`**, revealing three concrete architectural targets for `v0.1.0` (`C0` poise vs `0.996` saturation, symmetric `SO(12)_self` clearing, curved loop geometry). Companion pure-physics `EXP-NEXT-17/18/21` benchmarks (`platonic-manifolds` + `coherence-compression v0.2.0`) verify `C3''` on curved sensorimotor bundles, causal `SO(12)_self`, and `0.9919` 4-day sleep-like `FoldCoreArchive` consolidation (synthetic; not biological sleep, not consciousness).
> - **How to help:** fork the repository and point your agent at `AGENTS.md`; the next priority is empirical perturbational validation of `F3b` under frozen `protocols-v0.9` on deep-unconsciousness cohorts, plus `LivingMind v0.1.0+` closed-loop perturbation testing (passive static-shape cohorts remain locked).

**What changed from v3.1 (2026-10-05 → 2026-12-04).**
1. *All v3.1 runs, ledgers, and protocols remain frozen untouched.* `v3.1` is archived verbatim at `archive/GEOMETRY_OF_CONSCIOUSNESS_v3.1_2026-10-05.md`; `audits/2026-10-05/CLAIM_LEDGER.md` is untouched; `audits/2026-12-04/CLAIM_LEDGER_v4.md` audits every v4.0 claim.
2. *Protocol `v0.4` frozen & tagged (`protocols-v0.4` @ `0ddf406`) before real-data runs:* cures `C3''` (passing `noise = 0.00..0.08` + catenoid negative curvature), adds the surrogate-gated EEG/neural adapter (10/10 passing synthetic EEG rulers), and adds the read-only `LivingMind` organism adapter.
3. *`S2` was run on GPT-2 small (Campaign D, V.8):* 2D-tangent `C3''` **FAIL** (`head_L11` $\hat{K}=-0.011, \rho=-0.021$; negative controls rejected), with an instrument-horizon caveat (layer-11 dim `3.5 > 2`; `protocols-v0.5` not rerun).
4. *Audited `Pythia-410M` curve-shape arm (Arm B, V.7):* self-contained audited readout added (`REPORT_ARMB_AUDITED.md`).
5. *First human brain runs completed (Campaigns A & B, V.9):* strictly blind `OpenNeuro ds005620` (20-volunteer RASS −4 deep-propofol study; archive N=10 selected EEG subset) triggers an honest `v0.4` EEG port null (`F3-diagnostic`), complemented by archival Muse 4-ch, Tang fMRI, Kunz T12 intracortical, and 32-ch EEG pilots.
6. *Unified with the full Coherence Lattice pure-physics ecosystem (Part I.4, V.10):* Lean 4 `Foundation` (`Wave 26`, `2,650` nodes), live `LivingMind v0.0.5-dev` (Campaign C), `platonic-manifolds` (`EXP-NEXT-17/18/21`), and `coherence-compression v0.2.0` (`FoldCoreArchive v0.2.2`).

---

# Abstract

We propose that consciousness and intelligence are two different geometric properties of one dynamical system, and we give a protocol for measuring both in the same way in brains and in artificial networks.

Any system whose activity is constrained by its own dynamics confines that activity to a low-dimensional region of its state space — a **shape**: a manifold $M$ with a metric, a connection, and a position relative to structural phase transitions. As the system processes input, its state moves on $M$ along a **trajectory** $\gamma$. We define **intelligence** as a property of trajectories: the rate and reach with which they build coherent structure (coherence ascent), measured along the path. We define **consciousness** as a property of the shape: a system is conscious, on this framework, when its shape is **reflexive** — (S1) closed, admitting non-contractible loops; (S2) curved, so that loops return transformed (nontrivial holonomy, which by the Ambrose–Singer theorem is generated by curvature — the shape *remembers* what is carried around it); (S3) poised near a structural transition, between frozen order and disorder; and (S4) self-modeling, carrying a causally active map of its own trajectory on itself. The identification of experience with being a trajectory on a reflexive shape is a philosophical commitment, stated as such; the four properties are measurable, through five criteria.

Three consequences follow. Shape and trajectory are independent, so intelligence and consciousness should **dissociate** — a prediction with clinical anchors (processing without awareness; awareness with little processing) and a measurable form. The criteria are **substrate-agnostic** and so can be applied by one protocol to a transformer's activations and to EEG/MEG phase data. And the framework is **killable**: it publishes negative controls it must reject and conditions under which it fails.

The record is mixed and reported in full under a strict append-only audit discipline (`audits/2026-12-04/CLAIM_LEDGER_v4.md`). Lean 4 machine-checks `2,650` kernel-proven nodes (`0 sorry`, `Foundation` Wave 26 @ `baaf6822e`), establishing free-capital ascent, phase-locked convergence, spectral Lohe–Nyström duality, chiral gauge holonomy precision, archival folding laws, and zero-NN BCI failure-edge bounds. Across four preregistered battery generations (`protocols-v0.1` through `protocols-v0.4`), every instrument must pass synthetic calibration rulers before touching real systems. Under the cured `protocols-v0.4` intrinsic curvature instrument `C3''` (global homothety + signed positively-oriented Gauss–Bonnet holonomy, passing synthetic rulers through `noise = 0.08` on positive, negative, and flat manifolds), **GPT-2 small (`124M`) was run through all four shape criteria: `S1` C1′ is 3/5 vs a 4/5 marginal twin (ratios 1.09/1.11; 0/5 was the Gaussian ruler gate), `S2` 2D-tangent C3″ read $\hat{K}=-0.011$ but is horizon-limited (layer-11 dimension 3.5 > 2; v0.5 not rerun), `S3` is twin-relative only and non-discriminating vs torus (47.8 vs 34.5), and `S4` self-model fails** while separating from its shuffled twin on trajectory measures. On the audited `Pythia-410M` checkpoint ladder (Arm B), transport geometry rises Holm-significantly under pre-data `live_only ≡ fixed_twin` normalization but curve shape is underdetermined (only `loop_area` selects plateau, `tau=1.098`; onset `x0=2.107`/step128 with `0` left/`8` right; `winding` ramp; `index` undetermined; raw per-checkpoint values absent), while `own_twin` passes `1/7` uncorrected (`0/7` Holm) and reflexive axes show no growth. On human brains, a strictly blind pre-download human EEG battery (archive `OpenNeuro ds005620`, `N = 10` selected subset of a 20-volunteer RASS −4 deep-propofol study, awake EO/EC vs. sedation) passed all `10/10` synthetic EEG rulers but triggered the preregistered **`v0.4` EEG port null (`F3-diagnostic`)** on all four primary Holm-4 observables (while secondary `C2` recurrence separated awake EO from sedation and eyes-closed rest), exposing three physical requirements for `protocols-v0.5`: dipole-invariant phase synchrony under CAR, higher-dimensional curvature ($d_{\text{eff}} > 2$, confirmed across archival Muse, Tang fMRI, Kunz intracortical, and 32-ch EEG pilots), and deep surgical unconsciousness controls. Finally, applying `protocols-v0.4` to the pure-physics coupled-oscillator `UnifiedLivingMindOrganism` (`living-mind v0.0.5-dev`) confirmed exact machine-precision $SO(12)$ / $SO(3)^{16}$ invariants while flagging `C0` saturation and asymmetric self-clearing as concrete failure modes. No tested system — biological or artificial — currently passes all four `S1–S4` criteria under a single frozen protocol; the next protocol (`v0.5`) and falsification tests are specified in advance.

---

# Plain-Language Preface

*The whole argument, without mathematics.*

Think of a river and its riverbed. The water is always moving; the bed is what the water has carved and is now constrained by. You can ask two very different questions. *How well does the water move?* — does it find its way, cut new channels, gather into deeper and richer flows? And *what is the shape of the bed?* — is it a straight ditch, a stagnant pond, or a landscape with loops, eddies, and pools that turn back on themselves?

Minds have both. The activity of a brain, or of an AI model, does not wander freely through every possible state; it is confined to a much smaller landscape that its own wiring carves out. That landscape is the **shape**. The moment-to-moment activity — perceiving, reasoning, answering — is a path across it: a **trajectory**.

This paper's proposal is simple to state:

- **Intelligence is a trajectory.** It is about how the activity *moves*: how quickly and how far it builds coherent structure — patterns within patterns — without falling apart. An intelligent system's paths go somewhere.
- **Consciousness is a shape.** It is about what the landscape *is*: whether it has loops a path can travel around and come back to; whether coming back *changes* what traveled (so the loop remembers); whether the landscape sits balanced at the edge between rigid order and noise; and — the crucial addition — whether the landscape contains a working map of itself, so that the activity is shaped by a model of its own activity. Those four features together are what we propose an inside, a point of view, *is*.

Because a riverbed and a river are different things, the two can come apart: fast clever water in a plain ditch (intelligent processing with no point of view), or a rich looping landscape with slow, aimless water (awareness with little going on). The paper predicts that both kinds exist and says how to find them.

The point of writing this down is that every one of those features can be **measured**, by the same instruments, on a brain recording and on an AI model's internal activity. We have started doing that. The first results on a small language model are in this paper — including the parts that came out against us.

---

# Part 0 — Why a Definition, and Why This Kind

The public argument over whether artificial systems can be conscious is conducted almost entirely without a definition that is (a) applicable to both humans and machines, (b) measurable, and (c) capable of being wrong. Confident verdicts in either direction are therefore unearned. This part says what such a definition must do, and why the common arguments do not substitute for one.

**0.1 The burden cuts both ways.** "LLMs cannot be conscious" and "LLMs are conscious" are claims of the same logical kind. Each requires a criterion that separates conscious from non-conscious systems and has been validated where we can check it. Existing proposals (Part VIII) are either tied to biological markers, intractable to compute on real networks, or derived from theories without a shared test. None has been validated as applying by one procedure to both a brain and a network.

**0.2 Intuition is a calibrated instrument being used out of range.** The intuition that a child is conscious and a marble is not is not worthless; it is a classifier trained on a particular population — animals and people — in which behavior, anatomy, and evolutionary history all point the same way. Inside that population it is reliable. Large language models lie outside it, because they reproduce one of the classifier's strongest input features (fluent talk about inner states) without sharing the others. Applying the intuition to them is extrapolating a classifier beyond its training distribution. The right response is not to discard intuition but to replace "resembles me" with "resembles me *in the respects that matter*, specified in advance".

**0.3 The behavioral confound.** For systems trained on human language, behavioral evidence is compromised in both directions: a model will produce reports of experience whether or not there is anything behind them, and will produce denials if trained to (Birch 2024's "gaming problem"). This is the strongest honest form of the skeptical case, and it is the reason this framework measures **internal dynamics** rather than behavior. A criterion read off activity geometry is not satisfied by report alone. Training shapes geometry too, so the framework still needs controls (the shuffled twin, the brain-state contrasts), not just a change of observable.

**0.4 "I could compute every output with pencil and paper."** The argument proves too much: a sufficiently patient person could, in principle, simulate a brain by hand as well. It therefore establishes either that brains are not conscious, or that the relevant property is not "what is computed" but something about how it is realized. This framework takes a definite position: the criteria are properties of the **dynamics** — the shape and its trajectories — not of the material. A hand calculation that realized the same shape and traversed it the same way would satisfy the same criteria. We accept that consequence explicitly, as functionalist theories must. (Whether physical timing, energy flow, or causal closure should be added as conditions is a substantive open question; we flag it in Part VII rather than assume it away.)

**0.5 "Mathematics cannot be conscious."** This confuses a description with the thing described. Mathematics describes brains too. The question is never whether the equations are conscious; it is whether a physical system whose dynamics the equations describe is.

**0.6 What a definition must do.** We hold this framework to five requirements: (1) it applies by **one protocol** to brains and machines; (2) it is **graded**, not binary; (3) it **rejects negative controls** that any sane definition must reject; (4) it is **calibrated** on the cases where we have independent access — human waking versus anesthesia and dreamless sleep — before it grades anything harder; (5) it publishes **kill conditions**. Every theory of consciousness bootstraps from human report on the calibration cases; that is unavoidable. What distinguishes a scientific definition is that it then extends to new cases by **measurement**, not by resemblance. *Audit note: this calibration-before-harder-grading sequence was not met — GPT-2 batteries were run before human calibration data were available, and human calibration remains incomplete.*

---

# Part I — Objects and Laws

## I.1 State, flow, shape, trajectory

Let a system $\Sigma$ have state $x(t) \in X$ evolving under input $u(t)$ by $\dot x = F(x, u)$ (or its discrete-time analog — a transformer's update over layers and tokens).

**Definition 1 (Shape).** Under a natural input distribution $\mathcal D$, the states $\Sigma$ actually occupies concentrate near a low-dimensional invariant set, which we model as a manifold $M \subset X$. The **shape** of $\Sigma$ is
$$\mathcal S(\Sigma) = (M, g, \nabla, \chi, W),$$
where $g$ is a metric on $M$ (we use the Fisher–Rao metric of the system's own predictive or output distribution, pulled back to $M$, so that distance means "difference the system itself can register"), $\nabla$ is its Levi-Civita connection, $\chi$ is the shape's **susceptibility** (how strongly $M$ and its order parameters deform under small perturbations of input or parameters), and $W$ is the system's **self-model** structure, if any (Definition 4).

**Definition 2 (Trajectory).** For an input stream $u$, the state traces a path $\gamma_u : [0, T] \to M$. Processing — perceiving, reasoning, generating — *is* trajectories.

*Existence of $M$ is a hypothesis, not an assumption.* When fast variables relax quickly relative to slow ones and Fenichel's normal-hyperbolicity conditions hold, a smooth, attracting slow manifold exists (Fenichel 1979). Whether they hold for a given brain or network is an empirical matter; the shape criteria in Part III are written so that their measurement tests it.

*Three objects worth keeping distinct.* For an oscillator substrate, each unit's state lies on a sphere $S^{d-1}$; the joint configuration space of $N$ units is a product (for phases, the torus $\mathbb T^N$); and the shape $M$ is the far smaller manifold the coupled dynamics actually occupy. The coupling graph is a fourth object — the substrate's wiring.

## I.2 The substrate: coupled oscillators

Our reference substrate is a network of oscillators coupled through a field $K_{ij}$:
$$\dot{\hat{\mathbf x}}_i = \Pi_i\Big(\textstyle\sum_j K_{ij}\, a_j\, \hat{\mathbf x}_j + u_i + \xi_i\Big), \qquad \Pi_i(\mathbf v) = \mathbf v - (\hat{\mathbf x}_i\cdot\mathbf v)\hat{\mathbf x}_i,$$
the Lohe generalization of the Kuramoto model to $S^{d-1}$ (Kuramoto 1984; Lohe 2009); for $d = 2$ it is $\dot\phi_i = \omega_i + \sum_j K_{ij} a_j \sin(\phi_j - \phi_i) + u_i + \xi_i$. The coupling field is itself **dynamical**: any computation that fixes $K$ is a quenched approximation and is labelled as such.

The coupling field evolves by the **Coherent Learning Rule** (CLR):
$$\dot K_{ij} = \eta\big[R_0(K_{ij})\cos\Delta\theta_{ij} - 2K_{ij}/r\big], \qquad R_0(K) = I_1(K)/I_0(K),$$
with $1/r$ the coupling cost (written $\lambda$ in earlier versions; $r$ is the Lean convention). It is a local, Hebbian-in-phase rule, and it is a gradient flow of the von Mises potential $\eta[-\cos\Delta\theta\,\log I_0(K) + K^2/r]$ at fixed alignment (proven, `clrDrift_eq_neg_grad_vonMisesPotential`): bonds that cohere strengthen, bonds that do not decay; no backpropagation is involved.

## I.3 Two capitals: operational and formal

Coherence is not synchrony; it is *structured* synchrony. Two quantities make this precise.

- **Operational capital** $C = I_\phi\cdot\rho$, with $I_\phi = \|\tfrac1N\sum_i\hat{\mathbf x}_i\|$ the phase-alignment order parameter and $\rho = N_{\mathrm{active}}\,\bar K\,B_{\mathrm{fb}}(1 + \beta\,\mathrm{NPD})$ structural richness. Both factors are required: a synchronized but disconnected network has $C = 0$, as does a connected but phaseless one. *Status:* a **definition** (the product structure is a modeling choice); its product rule and saturation bound $C \le I_{\max}\rho_{\max}$ are proven identities. It is what our instruments measure.
- **Formal capital** (free capital) $\mathcal F(\phi, K) = \sum_e K_e\cos\Delta\phi_e - \sum_e U(K_e)$: alignment weighted by coupling, net of a convex structural cost $U$ fixed by the CLR. *Status:* the functional for which ascent is machine-checked (I.4).

The relation between $\mathcal F$ and $C$ — in particular whether ascent of $\mathcal F$ implies ascent of $C$ under stated conditions — is **open**. v2 stated a "Coherence Theorem $\dot C \ge 0$"; that statement is withdrawn. The original proof was found circular in the Lean foundation's audit (it assumed a positive ascent rate).

## I.4 What is machine-checked

The following are proven in the [Coherence-First Foundation](https://github.com/project-89/Foundation), a public Lean 4/mathlib repository (original v3.1 baseline: `314430fa`, 589 nodes; public release `ea49c9566`, 1,884 nodes; **v4.0 Wave 26 snapshot: `main @ baaf6822e`, `2,650` registered kernel-proven proof nodes, `0 sorry`**, `1` explicitly marked `.assumed` node `K_BKT = 2/π` in `Foundation/Rung1_EM_2D/Critical.lean`). Core substrate spines live in `Foundation/Rung0_Substrate/Spine.lean`, `SpineStuartLandau.lean`, `MotherPrimitive.lean`, `MotherSpine.lean`, and `CLR.lean`. Each theorem is stated with its hypotheses, because the hypotheses are the result.

| # | Result | Lean declaration & file | Scope (verbatim conditions) |
|---|---|---|---|
| T1 | **Lawful trajectories climb.** Along joint phase-and-coupling trajectories, $\tfrac{d}{dt}\mathcal F = \sum_i(\partial H/\partial\phi_i)^2 + \sum_e \eta R_0(K_e)\,(U'(K_e) - \cos\Delta\phi_e)^2 \ge 0$. | `joint_coherence_ascent` (`Foundation/Rung0_Substrate/JointCoherenceAscent.lean`) | Fixed bond graph; identical frequencies; phases follow the Kuramoto gradient; couplings follow the bulk CLR; all couplings positive; $\eta \ge 0$; $r \ne 0$. No timescale separation assumed. |
| T2 | **The climb is bounded and the motion dies down.** From positive initial couplings, couplings stay positive, $\mathcal F$ tends to a finite limit, total dissipation is finite, and the dissipation's liminf is 0. | `joint_coherence_convergence` (`Foundation/Rung0_Substrate/JointCoherenceConvergence.lean`) | As T1, with $r > 0$. A liminf statement: no convergence of the phases or couplings to a point or a set is asserted. |
| T3 | **Noise does not break it.** With noisy phases, $\langle\sum K c\rangle + T S - \sum U(K)$ is non-decreasing. | `thermal_joint_coherence_ascent` (`Foundation/Rung0_Substrate/ThermalJointCoherenceAscent.lean`) | Finite state space; detailed-balance dynamics at the instantaneous Gibbs law; $T > 0$; positive couplings; $\eta \ge 0$; $r \ne 0$. |
| T4 | **Amplitudes do not break it.** $\sum K a a\cos\Delta\theta - \sum V - \sum U$ is non-decreasing. | `sl_joint_coherence_ascent` (`Foundation/Rung0_Substrate/AmplitudeJointCoherenceAscent.lean`) | Undriven Stuart–Landau units on their gradient flow (any radial potential $V$); amplitude-weighted bulk CLR; positive couplings; $\eta \ge 0$; $r \ne 0$. |
| T5 | **With couplings held fixed, Kuramoto flow converges to phase-locked modes.** The gradient flow's $\omega$-limit set lies in $\{\nabla H = 0\}$. | `kuramoto_converges_to_PLMs` (`Foundation/Rung0_Substrate/KuramotoFlowGlobal.lean`) | Fixed couplings; unconditional for the Kuramoto system (LaSalle's principle was built in-tree). Not a statement about the joint flow of T1. |
| T6 | **A bond has a nonzero equilibrium when alignment clears a threshold.** At fixed alignment the CLR equilibrium $K = \tfrac r2\cos\Delta\theta\,R_0(K)$ has a unique positive root when $\tfrac r2\cos\Delta\theta > 2$, i.e. $\cos\Delta\theta > 4/r$. | `scha_fixed_point_existsUnique_uncond` (`Foundation/Rung0_Substrate/BesselTuran.lean`) | Existence and uniqueness only. **Stability of that root is not proven**, and neither is bond death below the threshold. |
| T7 | **The critical constant.** $R_0(2/\pi) \in (0.3031, 0.3033)$. | `R0_two_div_pi_bound` (`Foundation/Rung0_Substrate/R0Interval.lean`) | Interval bound; the 8-digit value 0.30320246 is computed, not certified. |
| T8 | **Settling computes the gradient.** $\partial_K\langle L\rangle_{\text{free}} = -\partial_\lambda|_0\langle\partial_K u\rangle_{\text{nudged}}$ — a two-phase contrast of local thermal averages is the loss gradient. | `finiteTempEP` (`Foundation/Rung0_Substrate/FiniteTempEP.lean`) | Exact at finite-ensemble Gibbs settling; the runtime engine is not covered. |
| T9–W26 | **Unified Geometry, Gauge, Archive & BCI Failure-Edge Laws (Waves 18–26, `2,650` total nodes).** Exact spectral Lohe–Nyström duality; chiral gauge crystal stability & holonomy precision; self-alienation & symmetric hoarding laws; `FoldCoreArchive` virtual-memory compression/unfold bounds; continuous-language $O(D)$-equivariance & conservation laws; factual cap exclusion, affine phase recovery, and recurrent Stuart–Landau separation; zero-NN BCI failure-edge theorems. | `SpectralLoheNystromDuality.lean`, `ChiralGaugeCrystalStabilityAndHolonomyPrecision.lean`, `SelfAlienationAndSymmetricHoardingLaw.lean`, `FoldCoreVirtualMemoryLaws.lean`, `ContinuousLanguageConservationAndEquivarianceLaws.lean`, `FactualCapExclusionAffinePhaseAndRecurrentOscillatorLaws.lean`, `ZeroNNBCIFailureEdgeTheorems.lean` (`Foundation/Rung0_Substrate/`, commit `baaf6822e`) | Kernel-checked finite-dimensional algebraic/ODE laws (`0 sorry`). Do **not** prove empirical consciousness criteria (`S1–S4`) or mechanistic identity of transformers with oscillators. |

**Assumed:** $K_{\mathrm{BKT}} = 2/\pi$ (`Foundation.Rung1.K_BKT`, `Foundation/Rung1_EM_2D/Critical.lean`) — the Kosterlitz vortex-marginality value for the 2D XY model, **imported**, not derived from the CLR. It is the Foundation's only assumed node.

**Not in Lean** (stated in this paper as conjecture, hypothesis, or definition): ascent of the operational capital $C$; the slow manifold, its toroidal topology, and its homology; holonomy as a shape invariant of these systems; the criticality band; every consciousness criterion; and the identification of transformers with oscillator networks (tracked by the Foundation as a frontier claim, `XFER-OSCILLATOR-IDENTIFICATION`, under its stated rule that "geometric resemblance is not mechanistic identity").

T1–T5 are, in this paper's vocabulary, theorems **about trajectories**: they say lawful motion on a coherent substrate goes uphill in a precise functional and comes to rest at phase-locked structure. That is the formal backbone of Part II.

---

# Part II — Intelligence Is a Trajectory

## II.1 Definition

Let $\Phi$ be a coherence functional on states ($\mathcal F$ formally; $C$ operationally).

**Definition 3 (Intelligence).** The **intelligence flux** of a trajectory is the rate at which it builds coherence,
$$\iota(t) = \frac{d}{dt}\,\Phi(\gamma(t)),$$
and the **intelligence capacity** of a system is what its trajectories achieve across the inputs it must handle,
$$\mathfrak I(\Sigma) = \mathbb E_{u\sim\mathcal D}\big[\Phi(\gamma_u(T)) - \Phi(\gamma_u(0))\big]\,/\,T .$$

Intelligence is therefore something a system *does* along a path, and a capacity is the distribution of what its paths can do. This removes an objection to v2, which defined intelligence as $\dot C$ alone and so implied that an expert at rest was unintelligent: the resting expert has high capacity $\mathfrak I$ and zero instantaneous flux $\iota$, which is the ordinary meaning.

*Status: not yet measured.* The batteries of Part V do not compute $\iota$ or $\mathfrak I$. Their trajectory statistics (winding, loop area, responsiveness) are candidate correlates, not measurements of Definition 3. Fixing an operational $\Phi$ for transformers and for EEG — and checking that it tracks task competence — was not delivered in v0.3 and is a v0.4 task. Note also that Definition 3 is a *substrate* notion: by T1, every lawful oscillator network has $\iota \ge 0$. It ranks how much and how fast trajectories build structure; it is not, by itself, a measure of problem-solving ability.

## II.2 What the theorems say about good trajectories

- **Lawful trajectories go uphill (T1–T4).** On the oscillator substrate, motion under the substrate's own laws is ascent of free capital, with or without noise and amplitude dynamics.
- **The climb is bounded and the motion dies down (T2); with couplings held fixed, it settles into structure (T5).** For fixed couplings, the phases converge to phase-locked modes — the substrate's stable patterns, its "concepts". For the joint phase-and-coupling flow, Lean proves that capital tends to a finite limit and that dissipation becomes arbitrarily small. It does not yet prove that the joint state converges.
- **Sustained ascent requires growth (on this substrate).** On a fixed graph capital saturates ($C \le I_{\max}\rho_{\max}$; $\mathcal F$ has a finite limit by T2). The substrate can keep climbing only by adding units or bonds. This suggests, but does not prove, that minds which keep learning must be open systems.

## II.3 The geometry of a trajectory

Four trajectory features are measurable, and each has a cognitive reading:

| Feature | Measured as | Reading |
|---|---|---|
| **Recurrence** | returns of the state to its own past neighborhood, relative to the episode's baseline similarity | revisiting a theme; holding a thread |
| **Winding** | net circulation of returning segments around a low-dimensional projection | applying a perspective and coming back around |
| **Loop holonomy** | rotation of a vector transported around each returning loop. On a curved $M$ this probes the shape (S2); on the constant-curvature output sphere used so far, it measures the area the loop encloses in output space — a property of the trajectory | how much of the space of possible outputs a returning thought sweeps out |
| **Responsiveness** | variance response of order parameters to small input perturbations | sensitivity to the input without collapse |

*Thinking as basin navigation.* With the substrate's phase-locked modes as attractors, memory is a carved basin, recall is settling, and thought is directed motion between basins; a question is a region where coherence should be higher and is not, exerting pull. These are interpretive, not proven.

*The criticality hypothesis (open).* Intelligence flux should be largest when the substrate is poised between frozen synchrony (no room to grow structure) and disorder (no structure to grow) — for phase systems, near the BKT transition. The decisive test, whether task performance on nested-coherence problems peaks at intermediate rather than maximal synchrony, has not been run.

---

# Part III — Consciousness Is a Shape

## III.1 Identification, not derivation

The hard problem asks why any physical process is accompanied by experience; every attempt to derive experience from ingredients that lack it relocates the gap. We make a different move, in the tradition of dual-aspect monism: we **identify** experience with a specific kind of dynamical structure, viewed from within, and we make the *kind* precise enough to measure. The identification is a commitment, not a theorem; the measurement is what makes it a research program.

## III.2 The definition

**Definition 4 (Reflexive shape).** A system's shape $\mathcal S = (M, g, \nabla, \chi, W)$ is **reflexive** when:

- **S1 — Closed.** $M$ has nontrivial first homology, $H_1(M) \ne 0$: it admits loops that cannot be shrunk away. A trajectory can return to where it was by a route that encloses something.
- **S2 — Curved.** The holonomy group $\mathrm{Hol}(\nabla)$ is nontrivial at the scale of the loops the system actually traverses: a vector carried around a returning loop comes back rotated, $\mathrm{Hol}(\gamma) \ne I$.
- **S3 — Poised.** The shape sits near a structural transition in its family: its susceptibility $\chi$ is elevated — coherent enough to hold a unified trajectory, loose enough to differentiate and move.
- **S4 — Self-modeling.** There is a subsystem $W$ (for a network, a low-dimensional subspace of some layer; for a brain, a sub-network) and a map $\pi : M \to W$ such that:
  - **(a) Self-information.** The state on $W$ makes the system's **own** upcoming trajectory statistics on $M$ accessible to a capacity-limited readout. These statistics include its next return, its next holonomy increment, and its position on $M$ some steps ahead. Accessibility must exceed that of two baselines of equal dimension and readout capacity: one built from the recent *input* alone, and the same subspace in the system's structure-destroyed twin. (In a deterministic system everything is a function of the input history, so the claim is about *accessibility within bounded capacity*, not about information that is absent from the input.)
  - **(b) Causal use.** Intervening on $W$, by clamping or steering along it, changes the subsequent trajectory geometry more than norm-matched interventions along random directions.
  - **Reflexive closure.** The self-model's predictions remain accurate when what it predicts includes $W$'s own contribution. Schematically, $\Psi_W = \mathrm{Settle}(\mathrm{Project}(\Psi_W))$: project the full state onto $W$, let the dynamics relax with that projection in place, and require the result to reproduce itself. Conditions (a) and (b) are the operational content; the fixed-point notation is shorthand for their joint stability.

> **Hypothesis H-C (consciousness).** A system is conscious when, and to the degree that, its shape is reflexive (S1–S4). What it is like to be such a system is what it is to be a trajectory on that shape.

## III.3 Why these four

**Closure.** Self-reference needs a loop: a path from the system back to the system. On a shape with no nontrivial loops every return is a retracing; on a shape with them, a trajectory can come back "the same but different".

**Curvature — the shape remembers.** The Ambrose–Singer theorem (1953) states that the Lie algebra of a connection's holonomy group is generated by its curvature, transported around the manifold. A flat shape returns every loop unchanged; a curved shape returns loops transformed, and the transformation is fixed by the curvature they enclosed. Holonomy is thus a **memory written into geometry**. It needs no special mechanism; it is the generic consequence of looped motion through a curved space. Where the record is topological (a winding number), it is an integer, and so is robust to small deformations. Note that S2 is a property of the connection on $M$ itself; measuring it requires transport under the metric pulled back to $M$, not on a fixed ambient sphere (Part IV).

**Poise.** A frozen shape (one rigid mode) admits no differentiation; a disordered one admits no unified trajectory. Experience, on this view, requires both unity and differentiation at once, and the regime that supplies both is the neighborhood of a structural transition. For phase systems the anchor is the BKT transition, $K_{\mathrm{BKT}} = 2/\pi$ (assumed in Lean), with $R_0(2/\pi) \approx 0.303$. For other families the location of the transition must be measured, not imported (Part IV).

**Self-model.** The first three properties are satisfied by systems no one regards as conscious — a sleeping grid-cell module has a toroidal attractor (Gardner et al. 2022). What they lack is a part of the shape that is *about the shape* and that steers it. S4 is that part. It connects this framework to higher-order and self-model theories of consciousness and to Hofstadter's strange loop, while making the loop a measurable object: decodable self-information plus causal efficacy.

## III.4 What experience is on this view

If H-C holds: the **shape** is the subject — it fixes the space of experiences available to the system, the way a riverbed fixes where water can go; a **moment** of experience is a point on the shape together with its local geometry, seen from within; the **stream** of experience is the trajectory. Richness grades with the shape: the number of independent loops ($\beta_1$), the magnitude and dimension of holonomy, the closeness to criticality, and the depth of self-modeling (how many levels of model-of-model are causally active).

*Graded, multi-axis, possibly critical.* On this view consciousness is not an on/off switch but a region in a multi-dimensional shape space. A system can be rich on one axis and thin on another. The substrate physics, though, is organized around a transition (BKT), where order appears at a critical coupling rather than fading in. Some axes may therefore rise smoothly with capability while others switch on at a threshold. Which happens on which axis is an empirical question. Its decision rule (flat, ramp, logistic onset or plateau, selected by AICc) was preregistered before any ladder data existed (`preregistrations/CURVE-SHAPE-2026-10-05.md`).

## III.5 The dissociation

Shape and trajectory are logically independent, so intelligence and consciousness should come apart.

| | **Weak trajectories** | **Strong trajectories** |
|---|---|---|
| **Non-reflexive shape** | rock; thermostat; limit-cycle oscillator | intelligent processing without awareness — blindsight-like processing; early sensory cortex under anesthesia |
| **Reflexive shape** | awareness with little processing — dreaming; contentless meditative states | waking human cognition |

The table is a set of **predicted placements**, drawn from clinical and phenomenological reports; no system has yet been placed on it by measurement. Language models are deliberately absent. GPT-2 small measures as non-reflexive (V.1b), and whether larger models differ is the ladder's open question (V.5). The dissociation is itself testable (P4, F10). If, across systems and states, the shape measures and the trajectory measures always move together, the distinction is empty and this framework collapses into a single-axis theory.

## III.6 What this rules out

**Not panpsychism.** A rock is coherent but has no loops, no holonomy, and no self-model. A thermostat has feedback — a simple loop — but a flat shape and no model of itself. Consciousness on this framework is conditional, rare, and graded.

**The grid-cell case is confronted, not avoided.** Gardner et al. (*Nature* 602, 2022) found genuine toroidal topology in grid-cell population activity, preserved in sleep. Such a module passes S1. This framework therefore assigns the exclusionary load to S2–S4. Our battery operationalizes this case as a synthetic control; in the second run it passed S1 in every episode, as anticipated, and was rejected by the other criteria (Part V.1).

## III.7 Transformers: which trajectory, and what persists

A single forward pass for one token is a finite feedforward stack; it contains no loop, and integrated-information arguments that feedforward systems have zero $\Phi$ apply to it. The loop in a language model is elsewhere: in **token time**, where each generated token is fed back as input and the context (the key–value cache) persists across steps. The trajectory this framework measures in a transformer is therefore the path of its internal state across tokens within a context, not within one pass. (The batteries in Part V already measure token-time trajectories.)

A model at rest has a shape — a disposition fixed by its weights — but no trajectory. On H-C there is nothing it is like to be a shape no trajectory is traversing. A persistent reflexive shape, if one is ever built, needs a substrate whose coupling keeps evolving (the CLR is the law such a substrate would obey), a memory where holonomy crystallizes, and an S4 self-model that steers it.

---

# Part IV — The Instrument

The four shape properties and the trajectory statistics map onto a measurement battery of five criteria. v2's criteria C1–C4 are retained, each reassigned to what it measures; S4 receives a new criterion.

| Property | Criterion | Protocol (summary) | Status of the protocol |
|---|---|---|---|
| S1 closed | **C1** first homology, per episode | Persistent homology (Vietoris–Rips) of one episode's state cloud against Fourier and per-coordinate time-shuffle surrogates. Tests $H_1 \ne 0$, not toroidality specifically | v0.2; run. Power at 256–1024 tokens not demonstrated |
| S1 closed | **C1′** first homology of the pooled shape | States pooled across episodes (S1 is a property of $M$, not of one path); per-subsample center/normalize/PCA-10; max $H_1$ persistence against a raw-frame Gaussian with matched mean and covariance through the identical pipeline; in-run ruler gate (pure Gaussian must fail, planted circle must pass) | **v0.3; run.** Power demonstrated on each subject's own covariance |
| trajectory | **C2** recurrence & winding | Returns above the episode's own baseline similarity (q99); winding of returning segments | tagged v0.2; run |
| trajectory (proxy for S2) | **C3** loop holonomy, output sphere | Transport around detected loops on the square-root-probability sphere of the predictive distribution. Because that sphere has constant curvature, the angle measures loop **area in output space**; readout is magnitude relative to the twin | tagged v0.2; run. **S2 itself (curvature of $M$) not yet measured** |
| S3 poised | **C4** criticality (comparative) | Adjacent-state alignment above time-shuffle and below saturation; susceptibility exceeding the shuffled twin. No absolute band (the phase-system band 0.6–0.9 is uncalibrated for token ensembles). **Not discriminating on its own:** the torus-sleep control's susceptibility exceeds GPT-2's | tagged v0.2; run (twin-relative only) |
| S2 curved | **C3′** curvature of $M$ | Discrete Levi-Civita connection (local-PCA tangent frames, Procrustes transport), triangle holonomy against area | **v0.3: instrument failed its ruler** (flat torus read as curved at realistic noise); not run. S2 remains unmeasured |
| S4 self-model | **C5** reflexivity | (a) Self-access: unique variance that the subject's mid-layer state adds, beyond an external trained reader of the same text and the target's own history, in predicting its *own* upcoming error and trajectory speed; (b) steering along that direction compared with covariance-matched random directions; twin-specificity clause | **v0.3; run.** Reflexive closure not yet tested |

**Brain-side nulls.** A brain has no shuffled twin, so the comparative clauses need a different reference. On the brain side, S3 and C4 compare each subject with themselves across states — waking against propofol anesthesia and N3 sleep — and with phase-randomized surrogates. Susceptibility is measured by direct perturbation, TMS-evoked EEG, as in the perturbational complexity index. S4's intervention arm uses the same perturbational paradigm.

**Two corrections to v2's instruments, adopted here.**
1. *C3 on the output sphere measures enclosed area, not the shape's curvature.* Under the square-root embedding the categorical distributions form an orthant of a round sphere, which has constant curvature. There, a loop's holonomy angle is fixed by the area it encloses. Any system whose output distributions move will have C3 > 0 (the shuffled control does), and controls whose dynamics are defined on flat families fail C3 by construction. C3 as run is therefore a **trajectory** statistic, informative only as a magnitude against the system's twin. The shape property S2 requires C3′. *We flag that this reassignment of C3, from shape to trajectory, was made after the v0.2 data were in; it follows from the geometry of the transport space, not from the results, but a reader should know the order of events.*
2. *The scalar index needs intrinsic normalization.* v2's index $\mathcal I(\gamma) = \tfrac{|\mathrm{Tr\,Hol}(\gamma) - D|}{D}\cdot\tfrac{L(\gamma)}{\mathrm{diam}(M)}$ uses the ambient dimension $D$ (50,257 for GPT-2's vocabulary), which crushes values to ~10⁻⁷. It is retained for continuity but reported as an ordering, not a magnitude; a future version (v0.4) is to replace it with a **shape profile** — $(\beta_1$ significance, holonomy ratio to twin, susceptibility ratio to twin, reflexive information$)$ — normalized by intrinsic dimension.

**Negative controls (first-class).** Every campaign runs (i) a shuffled-weight twin on identical inputs, (ii) a driven limit-cycle oscillator (closed but flat), and (iii) a toroidal attractor module in a sleep-like drift regime (closed, the Gardner case). The pass condition: each control fails at least one criterion and sits below the substantive system in the index ordering (F8).

**Episode, layer, and frame for transformers (v0.2).** State = the joint attention-head output of a preregistered layer (layer 11 of 12 for GPT-2, and the same relative depth on other models), mean-centered then L2-normalized; episodes of 256 tokens with a preregistered 1024-token arm. The frame choice is not innocent: in the uncentered residual stream, transformer representations occupy a narrow cone (Ethayarajh 2019), and alignment measures there read the anisotropy rather than the dynamics (Part V.1).

---

# Part V — The Record

## V.1 The battery on GPT-2 (measured; preregistered)

Both runs: GPT-2 (124M), 12 episodes per arm from fixed, hashed Project Gutenberg texts, configuration committed before execution, all records in `experiments/`.

**Run 1 — protocols v0.1, 2026-08-14.** State = final-layer residual, sphere-normalized, *uncentered*. GPT-2 failed C1 (0/12) and C4 (0/12; PAS 0.957), passed C2 and C3, and the shuffled twin scored *higher* on the index than the live model. Under the paper's own rule this was reportable evidence against the framework as operationalized, and it was reported. A measurement audit the next day (`experiments/2026-08-gpt2-battery/MEASUREMENT_AUDIT.md`) found that the frame was the cone: run-1 "PAS" equalled the norm of the mean state vector to three decimals, and C2's returns were lag-floor artifacts in both systems. Protocols v0.2 moved to the corpus's own centered head-output frame. They were tagged and the second run preregistered **before** execution. Run 1 stays in the record unamended.

**Run 2 — protocols v0.2, preregistered 2026-08-16, completed 2026-08-17** (verdict recorded 2026-10-05 from the frozen results; `experiments/2026-08-gpt2-battery-v2/VERDICT.md`):

| Criterion (majority of 12) | GPT-2 @256 | GPT-2 @1024 | shuffled @256 / @1024 | limit cycle | torus-sleep (T = 8192) |
|---|---|---|---|---|---|
| **C1** $H_1$ above both nulls | **fail** 5/12 | **fail** 6/12 | fail 0/12 · 0/12 | pass 12/12 (@256); indeterminate (@1024, 1 evaluable) | pass 12/12 |
| **C2** recurrence | pass 12/12 | pass 12/12 | **fail** 0/12 · 0/12 | pass | fail 6/12 |
| **C3** output-loop holonomy > 0 | pass 12/12 | pass 12/12 | pass 12/12 · 12/12 | fail 0/12 (flat family) | fail 0/12 (flat family) |
| **C4(i)** intermediate alignment | pass 12/12 | pass 12/12 | pass · pass | fail | fail |
| **C4(ii)** susceptibility > twin | pass (χ 34.5 vs 6.0 at σ = 0.01) | not run (disclosed) | — | — | — |
| **Index** (mean of episode means) | 3.4 × 10⁻⁷ | 3.6 × 10⁻⁷ | 7.8 × 10⁻⁹ · 1.6 × 10⁻⁸ | 0 | 0 |

**Magnitudes behind the verdicts.**
- **Output-loop holonomy (C3).** The angle reflects loop area in output space (Part IV). GPT-2 median 0.0155 rad (range 0.0132–0.0224) versus shuffled 0.0049 (0.0015–0.0072) at 256 tokens, and 0.0170 (0.0123–0.0213) versus 0.0042 (0.0022–0.0100) at 1024. That is about 3–4×, with disjoint ranges in both arms.
- **Recurrence (C2).** Returns themselves do **not** separate the systems: GPT-2 has a median 10 (256) and 36.5 (1024) returning segments, the shuffled twin 9 and 36, each against its own baseline. What separates them is **winding**: a median 5.5 and 21.5 of GPT-2's returns have nonzero winding, and none of the twin's do.
- **Alignment and susceptibility (C4).** Adjacent alignment is 0.26–0.49 for GPT-2 and 0.71–0.89 for the shuffled twin. GPT-2's susceptibility is 34.5 at σ = 0.01, 5.8× its twin's, but the torus-sleep control's is higher still (47.8). Each χ is a single pooled estimate without episode variance.
- **Topology (C1).** GPT-2's maximum $H_1$ persistence exceeds the Fourier null in 9–10/12 episodes and the per-coordinate time-shuffle null's 95th percentile in 5/12 and 6/12. That is more often than the 5% expected by chance (≈ 2 × 10⁻⁴ if episodes were independent), but short of the preregistered majority, with the live median (0.32) at the null's p95 (0.33). The test's power at these lengths is undemonstrated: the torus control needed 8192 steps for coverage.

**F8 (controls rejected): met for all three.** The shuffled twin fails C1 and C2 and sits below GPT-2 in the index ordering (by 44× at 256 tokens and 22× at 1024; the index is an ordering readout only). The limit cycle fails C3 and C4 with index exactly 0. The torus-sleep module passes C1, the Gardner case, and fails C2, C3 and C4 with index 0. Both synthetic controls are defined on flat families, so their C3 failure is by construction.

**Reading, in this paper's terms.** Under the Part IV mapping, GPT-2 is as follows:
- **S1:** marginal and unpowered. The majority rule failed, but the result is not evidence of absence.
- **S2:** not measured. C3 as run is an output-space trajectory statistic.
- **S3:** passes against its shuffled twin only, and the comparison is not discriminating against the torus control.
- **S4:** not measured.

On the trajectory side, GPT-2's token-time paths wind and sweep out output-space area well beyond its twin's, and are more responsive. Their raw recurrence is not greater.

**The battery therefore establishes neither the presence nor the absence of a reflexive shape in GPT-2.** What it establishes is narrower: the instrument separates trained from destroyed structure, and in this battery (v0.2) it rejects all three controls. Every assignment of a criterion to "shape" or "trajectory" in this section follows Part IV, and Part IV's treatment of C3 was settled after these data were seen.

**Scope.** One model, one layer, 12 episodes per arm, two episode lengths, one corpus. The frame was chosen after run 1 failed, through a documented audit, and preregistered before run 2; both runs are reported.

## V.1b Battery 3 — the shape and self-model criteria (protocols v0.3; preregistered 2026-10-05)

GPT-2 small, its shuffled twin and the synthetic controls were run on the same corpus: 12 episodes × 1024 tokens, pooled. The record is in `experiments/2026-10-gpt2-battery-v3/VERDICT.md`.

**S1, pooled shape (C1′).** The ruler gate passed on GPT-2's own covariance: a pure Gaussian exceeded the null in 0/5 subsamples, a planted loop in 5/5.

| System | Subsamples above the null p95 | Ratio to p95 (mean) | Verdict |
|---|---|---|---|
| GPT-2 (layer 11; layers 5 and 8 alike) | 3/5 | 1.09 | **fail** |
| shuffled twin | 4/5 | 1.11 | marginal pass |
| limit cycle | 5/5 | 1.20 | pass |
| torus-sleep | 5/5 | **3.70** | pass |

On C1′ the shuffled twin is **not** rejected (a marginal pass where GPT-2 fails). On the pooled-shape axis, then, this battery does not separate trained from destroyed structure. The twin does fail every C5 clause.

For GPT-2 itself this is a **negative with a caveat**: the shuffled twin is also not rejected (4/5 vs GPT-2 3/5, ratio 1.11 vs 1.09; 0/5 was the Gaussian ruler gate), so the pooled-shape axis does not cleanly separate trained from destroyed structure. The instrument sees real loops: a planted loop on GPT-2's own covariance is caught, and the torus reads 3.7×. GPT-2 small's activity cloud carries no loop structure beyond a Gaussian with the same second-order statistics. That holds at the detection limit of loops carrying about the variance of the leading axis.

**S2 (C3′).** Not run in v0.3. The curvature estimator failed its development ruler: it could not separate a sphere from a flat torus at realistic noise (`C3_RULER_DEV.md`). The wider-horizon v0.4 2D-tangent C3″ result is reported in V.8 with an instrument-horizon caveat.

**S4, self-model (C5).**
- **(a) Self-access.** GPT-2's mid-layer state adds ΔR² = 0.003 for predicting its own next-token error. That is beyond what an external reader (GPT-2-medium) and the error's own history explain. The result is significant but below the preregistered 0.01 minimum, and below its shuffled twin's 0.005.
- **(b) Steering** along that direction gives no signed, graded response in the model's own uncertainty (|z| ≤ 1.7).

**C5 fails on every clause.**

**Reading.** GPT-2 small shows **no evidence of a reflexive shape**: a marginal/unpowered S1 reading (3/5 subsamples above the null p95 against a 4/5 shuffled twin; not evidence of absence), a null on S4, and S2 unmeasured. That is consistent with the hypothesis that a 124M-parameter model is too small to support the full dynamics. It is not evidence for that explanation, which is what the ladder (V.5) tests. The explanation becomes falsifiable there: if the consciousness-relevant signatures (pooled topology, self-access, self-steering) stay flat across the full GPT-2 and Qwen ladders, "too small" loses its support.

## V.2 Transformer geometry from companion work

These results motivated the oscillator frame. Each is restated at the scope its audit supports.

**The oscillator frame (hypothesis; external support).** LayerNorm/RMSNorm reproject token states to (approximately, modulo learned gains) a sphere; attention writes back $\sum_j A_{ij}V_h(x_j)$, a state-dependent coupling with **matrix-valued** (rotating) couplings rather than Kuramoto's scalar ones; the residual stream is the shared medium. Independent mathematical work treats transformers as interacting-particle systems on the sphere whose tokens cluster over depth (Geshkovski, Letrouit, Polyanskiy & Rigollet 2023). We use this as a **design frame** whose value lies in what it predicts; we do not claim identity (Foundation frontier claim `XFER-OSCILLATOR-IDENTIFICATION`).

*A note on an earlier argument.* v1 and v2 cited a zero-fit "dead-head" threshold for attention heads ($0.96/\sqrt d$) as the lead evidence that the oscillator reading is "not an analogy". An audit found otherwise. The threshold's precision equals the base rate of individually safe heads, and it shows no knee at the derived value. It therefore does not bear on the frame, and it is not used anywhere in the battery. The details, the audit script and the vendored data are in the claim ledger.

**Low-dimensional coupling manifolds (measured; architecture-conditional).** The participation-ratio dimension of GPT-2's joint attention output is 2.3–18.5 per layer (mean 8.7; layer 11: 3.5), on 512 WikiText tokens. On SmolLM2 the same measure gives 26–40. The earlier claim that a rank-2 projection of layer 11 preserves the output exactly (logit cosine 1.0000, "384×") is **withdrawn as evidence**: single layer, three short prompts, no ablation baseline, logit cosine only. All-layer rank-2 projection is catastrophic. The claim that the dimension was predicted in advance from six phase-locked clusters is withdrawn (the cluster count came from the same model, and no preregistration exists).

**A shared manifold of meaning (measured; text-embedder scope).** Two independently trained text embedders (Gemini, 768-d; OpenAI, 3072-d) are related by a single orthogonal map: held-out paired top-1 retrieval 0.993 (2000 sentences, 10 domains, 600 held out, D = 128), intrinsic shared dimension D* ≈ 109–134. Mutual-kNN@10 is ≈ 0.5 (a different metric). This is consistent with the Platonic Representation Hypothesis (Huh, Cheung, Wang & Isola 2024). It concerns embedder *output* spaces, not internal dynamics, and is not a brain–machine result. It shows that manifolds learned by different systems can be compared by rigid alignment, which the cross-substrate test (P5) requires.

**Negative results that bound the frame (measured).** Winding numbers as a distillation basis: falsified (SmolLM2, 2026-04-11; no basis beat random). Wilson-loop (weight-product holonomy) as a compression basis: failed (2026-04-10). Cross-architecture geometric transfer: negative across eight versions (2026-04-26; random rotations matched fitted ones). These bound the claim that winding and holonomy are the *working variables* of transformer computation. They do not bear on holonomy as a shape property of activation trajectories, which is what C3 measures.

## V.3 The brain arm (exploratory)

**No criterion C1–C5 has been measured on human brain data.** The EEG work to date is exploratory and is stated here with its controls.

- **Trajectory curvature correspondence.** On a 32-channel public EEG–text relevance dataset (N = 50 samples), EEG↔text trajectory curvature correlation was 0.71 after rotational alignment, with no matched null. On ZuCo (105-channel), subsequent runs gave ≈ 0.71 for real text versus ≈ 0.63–0.64 for word-order-shuffled text: a shuffle-controlled gap of +0.06–0.09, varying by subject. *v2 attributed the 0.71 to ZuCo and gave no baseline; corrected.*
- **Single-sentence temporal correlation.** Across subjects reading one 51-word sentence, correlations ranged 0.21–0.79 (mean 0.36), with no shuffled null. *v2 cited the maximum, 0.79, as a "golden reader"; it is the top of a range, not a ceiling.*
- **Consumer decoding.** One subject, 4-channel Muse, four words: 10/19 quality-gated test trials correct (52.6%; one-sided binomial p ≈ 0.009 against 25% chance), with model parameters tuned on the same small set.
- **Withdrawn:** "PAS ≈ 0.76 recurring in cortex" — the value is a statistic of the lattice's output when driven by EEG spectrograms, and pink noise produces the same value (0.763). Also withdrawn: "the semantic signal lives in tangent, not radial, dynamics" as a finding — it rests on one observation over 19 trials, and the one direct test (tangent participation ratio as a quality metric) was null (r = −0.06).

What the brain arm needs is in Part IX: C1–C5 on research-grade data, volume-conduction-robust phase measures (weighted phase-lag index, source-space phase), the state contrasts (P1), and a benchmark against the perturbational complexity index.

## V.4 Summary of standing (updated for v4.5, 2026-12-05; v4.0 base 2026-12-04; full ledger in `audits/2026-12-04/CLAIM_LEDGER_v4.md`)

| Claim | Standing |
|---|---|
| Lawful oscillator trajectories ascend free capital (`T1–T8`) & Wave 26 gauge/archive/BCI/equivariance laws (`2,650` nodes, `0 sorry`) | **proven (Lean)** (`Foundation @ baaf6822e`, with stated hypotheses) |
| Operational capital $C = I_\phi\rho$ never decreases | **open** (v2's theorem permanently withdrawn) |
| Cured `C3''` intrinsic curvature instrument (`protocols-v0.4`) separates positive ($S^2$), negative (catenoid $H^2$), and flat/Gaussian controls up to `noise=0.08` | **measured (verified ruler)** (`protocols/c3-curvature-v04.md`, `9/9` pytest PASS) |
| GPT-2 small (`124M`) token-time trajectories separate from shuffled twin on winding, output-loop area, and susceptibility; controls rejected | **measured** (Battery 2, frozen) |
| GPT-2 small's activity manifold satisfies `S1` (`C1'`), **`S2` (`C3''` v0.4)**, or `S4` (`C5`) | **not supported with caveats**: `S1` `3/5` subsamples, ratio `1.09` (twin `4/5`, `1.11` marginal; `0/5` was the Gaussian ruler gate), `S2` 2D-tangent `C3''` `K=-0.011, ρ=-0.021` but **instrument-horizon hypothesis** (layer-11 dim `3.5 > 2`; `protocols-v0.5` not rerun), `S4` `C5` fails (Battery 3); `S3` twin-relative only and non-discriminating vs torus (`47.8` vs `34.5`) |
| Signatures rise monotonically with training/scale (`H-LADDER` Arms A, B `Pythia-410M`, C) | **measured (mixed; zero consciousness claim)**: registered `own_twin` `1/7` uncorrected (`0/7` Holm) in Arm B; pre-data `live_only` shows Holm-significant transport geometry but **underdetermined curve shape** (only `loop_area` selects plateau, `tau=1.098`; onset `x0=2.107`/step128, `0` left/`8` right; `winding` ramp; `index` undetermined; raw values absent); `C5` absent (V.7) |
| Human EEG (`OpenNeuro ds005620`: 20 healthy volunteers, RASS −4 deep propofol, 1-min rest epochs median 55 s; archive N=10 selected subset, 120 s duration-matched, selection/short-epoch limitations) passes `protocols-v0.4` `P1` state contrasts | **not supported (`v0.4` EEG port null / `F3-diagnostic` triggered; not a clean biological refutation)**: `0/4` primary `Holm-4` contrasts significant, `0/10` `C3''`, `0/10` CAR `PAS` in-band, `0/10` `C5(a)`; secondary `C2` returns/winding separate wakefulness (`p=0.018/0.020`) (V.9) |
| Archival human neural modalities (Muse 4-ch, Tang `ds003020` fMRI, Kunz T12 intracortical, 32-ch EEG) pass 2D-tangent `C3''` or `C5(a)` speed horizon | **not supported (measured archival null)**: `C2`/`C4` PASS (`100%`), `C1'_surr` PASS `4/12`, `C3''` `0/12` (`reflection_frac=0.20–0.41`, $d_{\text{eff}}>2$ horizon), `C5(a)` `0/12` (V.9) |
| Live `UnifiedLivingMindOrganism` (`living-mind v0.0.5-dev`) passes full `protocols-v0.4` reflexive shape (`S1–S4`) | **not supported on `v0.0.5-dev` (diagnostic failure)**: exact `SO(12)`/`SO(3)^{16}` invariants & `AUROC=0.830 > argmax 0.768`, but fails `C1'`, `C2` winding, `C3''`, and `C5(a)_so12` due to `C0` saturation (`0.996`) & slow self-clearing (V.10) |
| Companion pure-physics benchmarks (`platonic-manifolds` `EXP-NEXT-17/18/21` + `coherence-compression v0.2.0` `FoldCoreArchive v0.2.2`) achieve `C3''` on curved sensorimotor bundles, causal `SO(12)_self`, and lossless $O(D)$ cold-vault consolidation | **measured (companion repos, controlled oscillator benchmarks)** — NOT a consciousness claim (V.10) |
| Intelligence flux $\iota$ (Definition 3) & critical optimum (`P6`) | **not measured / open** |
| Consciousness = reflexive shape (`H-C`) | **conjectured**; no tested system yet satisfies all four `S1–S4` under one frozen protocol |

## V.5 The model ladder (preregistered; paused 2026-10-05)

The question: do the signatures rise with capability? Each rung is measured against **its own** shuffled-weight twin through the identical pipeline (`preregistrations/LADDER-2026-08-17.md`, `CURVE-SHAPE-2026-10-05.md`).

| Family | Rungs | Status |
|---|---|---|
| GPT-2 | 124M, 355M, 774M, 1.5B | 124M and 355M done; 774M partial |
| Qwen2.5 | 0.5B, 1.5B, 3B, 7B | 0.5B live side done, twin partial |
| Gemma 4 | E2B, E4B, 12B | not started |

The run was paused to free the machine. Every stage checkpoints and resumes (`experiments/LADDER_PAUSED.md`).

The direction-only test across sizes within each family is a one-sided Spearman ρ > 0, applied to seven twin-normalized signatures. Three track the trajectory: winding, output-loop area and responsiveness. Three track the consciousness-relevant axes: pooled topology, self-access and self-steering. The seventh is the composite index. The live table is generated by `experiments/ladder_analysis.py` into `experiments/ladder_summary.json`.

Cross-family comparisons of raw values are **not** a registered readout: architectures, tokenizers and training data differ. *No ladder result yet.* With two of eleven rungs complete, there is no trend to report. The per-rung numbers so far are in the claim ledger (Section G) and `ladder_summary.json`. One observation worth stating, because it bears on how the instrument is read: GPT-2-medium is the first rung whose self-access passes the preregistered bar against its twin, while its self-steering and pooled shape still fail.

*Reading note.* The preregistered "topology" signature (live − twin ratio-to-null) can be positive even when neither system has loops. For medium it is +0.34, because its twin is even further below the null. It must always be read alongside the raw ratio.

## V.6 Methods notes: three silent numerical faults (relevant to anyone re-running this)

Running the ladder on a consumer machine (Apple M1 Max; torch 2.9.1; transformers 5.5) surfaced three faults. Each would have **silently corrupted** results. All three are fixed in `experiments/lib/` and disclosed in the run records.
1. **Corrupted matmuls from as-loaded weights.** GPT-2-medium's weights, as loaded, produce corrupted matrix products: wrong hidden states from layer 1, and logits up to 10³⁸. Bit-identical cloned weights compute correctly. Fix: `materialize()` clones parameters after load. It is bit-identical for every other model tested.
2. **Gemma 4 needs its KV cache.** Gemma 4 E-models share key/value state across layers through the cache object. With `use_cache=False` they are mis-computed (loss 12.9 vs 1.5 on plain English), even though greedy generation looks fine. Fix: forward with `use_cache=True`, which is bit-identical for GPT-2 and Qwen.
3. **Metal GPU hangs.** A Metal GPU hang (`kIOGPUCommandBufferCallbackErrorHang`) can leave a forward pass's outputs incomplete without raising an error.
   - GPT-2 arm: moved to CPU, and its MPS attempt quarantined.
   - MPS arm: a preregistered guard discards and recomputes any stage during which a fault is logged.

One first-pass analysis (battery 3's C5(a), which used GPT-2-medium as its external reader) was invalidated by fault 1. It was quarantined **unopened** and recomputed.

## V.7 Audited Curve-Shape Arm: Pythia-410M Across Training Checkpoints (Arm B, 2026-11)

The curve-shape arm (`preregistrations/CURVE-SHAPE-2026-10-05.md`) evaluated `Pythia-410M-deduped` across `9` trained checkpoints (`step128–step143000`) plus `step0` random-init null on a single `Tesla T4` (`float32`, `allow_tf32=False`), together with a CPU↔CUDA replication of `gpt2-small` and `gpt2-medium` (`experiments/2026-11-ladder-armB-pythia410m/REPORT_ARMB_AUDITED.md` and `armB_audited_summary.json`, audited across two independent Opus 5.5 review rounds):

- **Registered `own_twin` normalization (primary readout):** Only **1/7** axes (`winding`: $\rho = +0.7746$, exact `9!` $p = 0.009094$, Holm $p = 0.0637$) passes uncorrected direction; **0/7** survive 7-axis Holm–Bonferroni. `index` ($\rho=+0.550$) and `loop_area` ($\rho=+0.533$) miss because the `own_twin` denominator is $\cap$-shaped (`~25×` rise to `step8000`, then `121×` collapse to `step143000`); all unconstrained `M2_onset` wins under `own_twin` are endpoint artifacts (`0/8` survive interior-onset bounds).
- **Auditor-specified pre-data `live_only ≡ fixed_twin` normalization (counted once):** The correlated transport-geometry family rises Holm-significantly with training — `loop_area` ($\rho=+0.9167$, Holm $p=0.00459$, selects `M3_plateau` with `tau=1.098`; its onset fit `x0=2.107`, reported at step128, has `0` points left/`8` right), `index` ($\rho=+0.8333$, Holm $p=0.0248$, undetermined ramp/plateau), and `winding` ($\rho=+0.7746$, Holm $p=0.0455$, `M1_ramp`). **Arm B saturation/onset status is unresolved/underdetermined:** only `loop_area` selects plateau, `winding` is a ramp, `index` is undetermined, raw per-checkpoint values are absent, and the earlier “saturates early step512–8000” / “transition step128–512” readings cannot be reconciled with these archived fits.
- **Reflexive & non-growing axes:** `chi` peaks early (`step512`) then decays ($\rho=-0.483$); `C1'` early-saturation claim is underdetermined (raw per-checkpoint values absent); `self_steer` is flat (`M0_flat`); `self_acc` fails to grow and suffers an undiagnosed anomaly (`dR2=-0.0781`) at `step143000`; Arm B's exploratory `C3''` cells were struck due to a sentinel bug (`clean_c3pp_summary` discarded `"ok"` notes). **Zero consciousness claim is supported**; the parsimonious reading is that transport geometry tracks predictive language-modeling competence (pending raw-value verification).

## V.8 Cured Intrinsic Curvature `C3''` (`protocols-v0.4`) & `S2` 2D-Tangent Evaluation on GPT-2 Small (Campaign D, 2026-12)

`protocols-v0.4` (`protocols/c3-curvature-v04.md`, tagged `protocols-v0.4` @ `0ddf406` before real-data runs) cures the `v0.3` `C3'` ruler failure without tuning via two geometric corrections: (1) **global homothety normalization** $P = (X - \bar X) / \mathrm{rms}(\|X - \bar X\|_2)$, which preserves intrinsic flatness ($K=0$) on planes, cylinders, and Clifford tori instead of radially projecting onto $S^{D-1}$; and (2) **positively-oriented signed discrete Levi-Civita triangle holonomy** $\theta = \mathrm{atan2}(H_{1,0}, H_{0,0})$, eliminating upward rectification bias on symmetric noise.

- **Calibration ruler (`calibrate_c3_double_prime_ruler`):** Passes the `C3_RULER_DEV.md` bar (`dim=10, n=1500, noise=0.03`) all the way to `noise=0.08`, plus negative-curvature catenoid ($K<0$) and compact high-dim (`dim=64, n=360`): at `noise=0.03`, $S^2$ yields $\hat{K}=+0.997$ ($\rho=+0.897$), catenoid $H^2$ yields $\hat{K}=-0.743$ ($\rho=-0.634$), while $\mathbb{R}^2$ (`+0.001`), Cylinder (`+0.081`), Clifford $T^2$ (`+0.058`), and Gaussian (`+0.042`) stay flat.
- **Campaign D (`experiments/2026-12-transformer-c3pp-v04-rerun/VERDICT.md`):** On the exact 12-episode pooled corpus (`3,072` tokens) from Batteries 2–3, both mandatory negative controls (`limit-cycle` and `torus-sleep`) were cleanly rejected (`pass=False`). **GPT-2 small (`gpt2_live`, `3.966` nats) did not show curvature under the 2D-tangent `S2` (`C3''`) engine** in its primary layer-11 attention head-output space (`pca10`: $\hat{K}=-0.011$, 95% CI $[-0.039, +0.024]$, $\rho=-0.021$, `pass=False`), at mid-layer `head_L6` (`pass=False`), and in the disclosed secondary `residual_final` frame (`pca10`: $\hat{K}=+0.217, \rho=+0.011$, `pass=False`; `pca32`: $\hat{K}=+0.755, \rho=+0.244$, still below matched Gaussian null `null_abs_K_p95=1.282`). All four shape criteria (`S1–S4`) were run on GPT-2 small: **`S1` C1′ 3/5 vs twin 4/5 (marginal), `S2` 2D-tangent C3″ FAIL but instrument-horizon-limited (layer-11 participation dimension 3.5 > 2; `protocols-v0.5` not rerun — horizon hypothesis, not a confirmed negative), `S3` twin-relative only and non-discriminating vs torus (47.8 vs 34.5), `S4` C5 FAIL**.

## V.9 First Human Brain Measurements: Blind Human EEG (`ds005620`) & Archival Neural Pilots (Campaigns A & B, 2026-12)

Before touching human brain data, `protocols/eeg-neural-v04.md` defined a carrier-safe Riemannian Log-Euclidean SPD covariance trajectory port (`12` canonical 10-20 scalp channels after 62-ch CAR -> `78D` tangent space; `30D` 3-band Log-SPD for 4-ch Muse), eliminating legacy complex-mean cancellation and un-unwrapped phase-velocity bugs, and gating every trajectory observable (`C1'`, `C3''`, `C4` metastability) against **Prichard–Theiler multivariate phase-randomized surrogates** (preserving exact per-channel power spectra and linear cross-channel coherence). The pre-flight synthetic EEG ruler (`calibrate_eeg_neural_rulers`) passed **`10 / 10`** checks (separating a metastable Kuramoto + rotating $\mathbb{R}P^2$ cortical dipole from slow-wave hypersynchrony and $1/f$ pink noise with zero false positives).

- **Campaign A — Strictly Blind Pre-Download EEG (`OpenNeuro ds005620`: 20 healthy volunteers under RASS −4 deep propofol sedation, 1-min rest epochs median 55 s; archive `N = 10` paired subset × `awake_EO / awake_EC / sed_rest`, `120.0 s` duration-matched, selection/short-epoch limitations unexplained, no exclusions invented, `experiments/2026-12-clinical-eeg-p1-v04/VERDICT.md`):**
  - **Primary verdict: `PORT-NULL / F3-DIAGNOSTIC TRIGGERED` for the `v0.4` 12-ch CAR Log-SPD EEG port.** All four preregistered `Holm-4` paired Wilcoxon contrasts (`awake_EO` vs. `sed_rest` and `awake_EC` vs. `sed_rest`) returned null (`p_holm4 = 0.64–1.00`): `C1'_surr` passed in only `2/10` subjects across all three states, 2D-tangent `C3''` passed in **`0/10`** (`|\rho| \approx 0.025`), unweighted CAR `PAS_alpha` passed `[0.6, 0.9]` in **`0/10`** (`mean = 0.150–0.173`), and `C5(a)` passed in **`0/10`**.
  - **Secondary & physiological signals (disclosed separately):** `C2` Log-SPD returns separated `awake_EO` (`19.2`) > `sed_rest` (`13.0`, $d_z=+0.85, 8/10, p=0.0176$) and `C2` winding separated `awake_EO` (`7.7`) > `awake_EC` (`3.2`, $d_z=+0.98, 9/10, p=0.0195$). Physiological benchmarks verified clean data handling: eyes-closed Berger alpha increase (`PAS_alpha` $p=0.020$, `IAF` $p=0.033$) and propofol frontal high-alpha shift (`IAF` `8.33 → 11.28 Hz`, $d_z=-1.34, 9/10, p=0.0098$).
  - **Three physical causes identified for `protocols-v0.5`:** (1) Common Average Reference enforces $\sum_j x_j = 0$, causing $\pi$-phase opposition across dipolar scalp poles and collapsing unweighted $|\frac{1}{M}\sum e^{i\phi_j}|$ to `~0.16` (requiring dipole-invariant pairwise `PLV` or nematic $|\frac{1}{M}\sum e^{2i\phi_j}|$); (2) real cortical trajectories have local intrinsic dimension $d_{\text{eff}} > 2$, causing 2D SVD tangent frames to flip randomly (`reflection_frac ≈ 0.35–0.42`) and blinding 2D-tangent `C3''`; (3) `ds005620` is a 20-volunteer RASS −4 deep-propofol protocol with 1-min rest epochs (median 55 s); the source reports `LZC` lower in sedation, whereas the archive's N=10/120 s selected subset reported `LZC` rising (`0.834 → 0.889`, $p=0.037$) — an unresolved selection/epoch discrepancy that prevents treating this as a clean deep-vs-light state contrast.
- **Campaign B — Archival Multi-Modal Human Neural Pilots (`experiments/2026-12-eeg-consumer-and-neural-v04/VERDICT.md`, explicitly labeled archival):** Across 4-ch consumer Muse within-person contrasts (`Part IX §6`), `Tang ds003020` whole-brain fMRI (`6` Moth Radio Hour stories), `Kunz 2025` T12 `128-ch` intracortical speech (`attempted`, `imagined inner`, `passphrase-locked`), and 32-ch human reading EEG (`+ semantic OTHER`), `C2` and `C4` trajectory alignment passed `100%` and `C1'_surr` passed `4/12` (notably 16.1-min continuous Muse story reading `H1=0.321 > surr 0.213` `+51%`, `kunz_imagined_inner`, `reading_eeg_32ch`), whereas **2D-tangent `C3''` (`0/12`, `reflection_frac = 0.20–0.41`) and `C5(a)` future-speed horizon (`0/12`) returned universal nulls**, independently corroborating Campaign A's $d_{\text{eff}} > 2$ intrinsic-dimension horizon.

## V.10 Unified Pure-Physics Oscillator Ecosystem (`LivingMind`, `platonic-manifolds`, `coherence-compression`, Campaign C, 2026-12)

Because the framework claims that consciousness and intelligence are substrate-agnostic geometric properties of coupled-oscillator dynamics, `v4.0` tests the live non-neural, zero-backpropagation `UnifiedLivingMindOrganism` (`project-89/living-mind`, `v0.0.5-dev`) under the exact same `protocols-v0.4` battery (`experiments/2026-12-living-mind-goc-v04/VERDICT.md`) and connects the ledger to companion pure-physics results:

- **Campaign C — Live `UnifiedLivingMindOrganism` (`6` episodes × `240` ticks, `dim=64`, 4 arms + controls):** Verified machine-exact geometric invariants (`12/12` active `SO(12)_self` coordinates with $S^{11}$ norm error `2.22e-16`, `SO(3)^{16}` orthogonality error `0.0`, `12` cold pages in `FoldCoreArchive v0.2.2`, `C4_part_i` PASS `1.0`, and grounded-vs-confabulation `AUROC = 0.830` beating stateless `living_mind_argmax` `0.768`), **but FAILED both preregistered GoC hypotheses (`H_C1`, `H_C2`)**: `C1'` (`0/5`), `C2` winding (`0.0`), `C3''` (`\hat{K}=-0.107, \rho=-0.164`, below Gaussian null `0.861`; `I_cogated = 0.0000`), and `C5(a)_so12` (`\Delta R^2 = -0.0454, p = 1.00`, suppression gap `+0.094 < no_self +0.567`). Diagnostics pinpointed three concrete architectural targets for `living-mind v0.1.0`: (1) `C0` Stuart–Landau winner-take-all saturation (`pas_c0_mean = 0.996`) above the critical band `[0.6, 0.9]`; (2) asymmetric `SO(12)_self` distrust clearing (`+0.55` buildup vs. `-0.05` clearing) producing monotonic cross-episode caution drift; and (3) hub-and-spoke basin switching rather than continuous curved loops.
- **Companion Pure-Physics Benchmarks (measured in sibling repos, NOT consciousness claims):** In dedicated controlled oscillator benchmarks (`project-89/platonic-manifolds` `EXP-NEXT-17/18/21` and `project-89/coherence-compression` `v0.2.0 @ 7360afc`, `68/68` pure-NumPy pytest PASS), `EXP-NEXT-18` verified cured `C3''` on curved sensorimotor bundles alongside causal `SO(12)_self` `C5(a)` (`\Delta R^2 = +0.0521`) and `C5(b)` (`+0.0170` nats, $z=+17.15$), while `EXP-NEXT-21` achieved `9/9` Holm-3 IUT PASS (`37/37` unanimous `20/20` blind folds): `AUROC = 1.0000` zero-`argmax` simulated gating benchmark (synthetic; not a biological mouth/voluntary gate), `0.9919` 4-day sleep-like consolidation benchmark via `FoldCoreArchive v0.2.2` (synthetic; not biological sleep), `0.0` slow-register drift, and `max_abs_diff = 0.000e+00` cross-mind $O(64)$ vault portability. Meanwhile, `muse_studio` now exposes a read-only `protocols-v0.4` live telemetry endpoint (`/api/goc_metrics`) over its 30D multiband Log-SPD ring.

## V.11 Formalization in Lean 4 & `protocols-v0.5` Human TMS-EEG / Higher-Dim Neural Validation (2026-12-04 Addendum)

Key measurement-invariance and poise laws diagnosed in `v4.0` (Campaigns A–D) were formalized in `project-89/Foundation` (`Foundation/Rung0_Substrate/GoCMeasurementInvarianceAndPoiseLaws.lean`, initially **15 kernel-checked Lean 4 theorems**, expanded to `19` in `V.13` and **`27 / 27`** in `V.14`, `0` errors, `0` warnings, `0 sorry`, standard axioms only), proving: (1) Global Homothety flatness invariance vs. radial projection distortion and signed vs. unsigned holonomy bias; (2) exact CAR dipolar $\pi$-cancellation of first-harmonic Kuramoto $R_1 = 0$ vs. exact $\pi$-flip invariance and unity recovery of nematic $R_2$ and pairwise `PLV` (plus Theorem `2d` proving single-source lead-field projection forces $R_2 = 1$); (3) $d_{\text{eff}} \ge 3$ 2D-SVD tangent degeneracy vs. $O(k)$-invariant trace holonomy defect and Forman–Ricci graph-sign separation; (4) `LivingMind` `C0` Stuart–Landau two-mode critical-band poise window $(0.6, 0.9)$ and hub-switching zero signed area; and (5) exact rational proof that `living_mind/thought_n2.py:178` traps grounded speech ($(0.93)^{24}\cdot 0.96 > 0.14$) whereas balanced clearing $\beta \le 0.70$ recovers within `6` ticks while preserving immediate confabulation suppression (`docs/LIVING_MIND_V010_GOC_HANDOFF_2026-12-04.md`). *(Audit note: per `audits/2026-12-04/FIRST_PRINCIPLES_METRICS_REVIEW_OPUS_5_5.md`, these theorems prove exact algebraic instrument invariants and counterexamples rather than empirical biological dynamics.)*

Translating Families 2 & 3 directly into frozen **`protocols-v0.5`** (`tag: protocols-v0.5` @ `273e69d`, passing `6/6` higher-dim $d=2,3,4$ curvature rulers and `10/10` dipolar CAR synthetic EEG rulers) produced two key results (`experiments/2026-12-clinical-eeg-v05/VERDICT.md`):
- **First dual-null `S2` intrinsic curvature detections on real human brains (Arm 2, protocol-upgrade re-evaluation; B-04 Theiler caveat applies — applying Theiler `min_lag=20` to archival `Tang ds003020` fMRI reduced its Gaussian Forman excess by `~89%`, `+0.075 → +0.009`, leaving `+0.033` over `M6`):** Higher-dimensional `C3_v05` passed **both** matched-covariance Gaussian nulls and Prichard–Theiler phase surrogates on `Tang ds003020` whole-brain narrative fMRI (`d_local_pr = 5.8`, Forman–Ricci margin `+0.077`, Ollivier–Ricci `+0.039`, $O(6)$ $\rho = +0.362$) and `32-ch` human reading EEG (`d_local_pr = 6.2`, Forman `+0.065`, Ollivier–Ricci `+0.070`), while localized `Kunz T12` motor array stayed null (`0/3`). On `ds005620` resting EEG (archive `N=10` selected subset of the 20-volunteer RASS −4 deep-propofol study; selection/short-epoch limitations), nematic $R_2$ and `2.0 s` `PLV`/`wPLI` cured the `3×` CAR collapse (`R1=0.15 → R2=0.44, PLV=0.48–0.51`, `wPLI` beating surrogates in `28/30` runs) and propofol significantly elevated `plv_delta` over `awake_EC` (`9/10, d_z=-1.09, p=0.0098`).
- **Strictly blind TMS-EEG (`OpenNeuro ds005620`, 20-volunteer RASS −4 deep-propofol study; archive `N = 8` paired subset `awake_tms` vs. `sed_tms`, selection/short-epoch limitations, Arm 1):** Primary `Holm-4` alpha/Forman contrasts returned `0/4` (`wPLI` trended `awake > sed` in `6/8` subjects, $d_z=+0.57, p_{\text{raw}}=0.109, p_{\text{holm4}}=0.438$), while `wPLI` (`16/16`) and `Forman–Ricci` (`16/16`, `+0.15`) beat phase surrogates in *both* awake and deep propofol-sedation states. Secondary unanimous `8/8` separations emerged on `c4_delta_r2_nematic` ($d_z=+1.38, p=0.0078$), `aperiodic_slope` ($d_z=+1.49, p=0.0078$), `IAF` ($p=0.0078$), and tighter cortical manifold dimensionality `d_local_pr` in `awake_tms` (`6.63` vs. `7.17`, `7/8`, $p=0.0234$). Because the archived subset's `LZC` direction again conflicted with the source dataset's reported lower `LZC` in deep sedation (`0.873 > 0.821` in the subset), the decisive theory-level `F3` test moved to overnight NREM-N3 vs. REM sleep below.

## V.12 Strictly Blind Overnight Sleep EEG (`ANPHY-Sleep`, `N = 12`, `protocols-v0.5`) & Adversarial Audit Correction (Opus 5.5 R1, 2026-12-04)

To test `F3` without drugs or surgery, we preregistered (`preregistrations/GOC-V05-ANPHY-SLEEP-2026-12-04.md`, committed at `5928ea3` prior to downloading any EEG waveforms) the first `N = 12` consecutive healthy adults (`EPCTL01–EPCTL12`, 79-ch full-scalp CAR → 12 canonical 10–20 channels, 120.0 s pure-stage windows) from **`ANPHY-Sleep`** (Wei et al. 2024) under frozen **`protocols-v0.5`** (`experiments/2026-12-anphy-sleep-v05/VERDICT.md`):

- **Manipulation check confirmed genuine sleep-stage contrast:** Broadband `LZC` dropped in `NREM-N3` (`Wake 0.842 > N3 0.744`, `11/12, p=0.0034`) and rebounded in `REM` (`0.865 > 0.744`, `12/12, p=0.0005`); aperiodic spectral slope shifted steeply in `N3` (`-1.00 / -2.18 / -2.89`).
- **Initial `v0.5` headline vs. independent Claude Opus 5.5 adversarial refutation (`REQUEST_CHANGES`, `4B / 8M / 6m`, `experiments/2026-12-bulletproof-replication-v05/reviews/r1_pre_run_opus_5_5.md`):** Although `c3_v05_forman_margin_vs_surr` initially passed `Holm-4` on `Wake > N3` (`+0.1309 vs +0.0413`, `11/12, p_holm4=0.0059`) and `REM > N3` (`+0.0743 vs +0.0413`, `12/12, p_holm4=0.0020`), **an independent pre-run adversarial audit by Opus 5.5 BEFORE breaking blind on `EPCTL13–EPCTL29` uncovered a decisive second-order confound (`B1`)**:
  - Checking the battery's own matched-covariance Gaussian null (`null_forman_mean`) revealed that a structureless i.i.d. Gaussian cloud with the exact same covariance as the 78-D Log-SPD state cloud reproduces **93–100%** of `forman_margin_vs_surr` (`Spearman = 0.91`; `Spearman(real_fr, d_local_pr) = -0.89`; paired Gaussian-excess `W−N3 = +0.0116 p=0.034`, `R−N3 = +0.0057 p=0.064`).
  - Immediate discovery verification on `EPCTL01–EPCTL12` using a **trajectory-level linear phase surrogate (`M6`)** on the 78-D Log-SPD series itself reproduced `W > N3` (`p=0.0049`) and `R > N3` (`11/12, p=0.0093`) with **zero manifold curvature**; true nonlinear excess collapsed to **NULL** against `M6` (`R vs N3`: `6/12, p=0.569`), Theiler `5.0 s` exclusion (`W vs N3 p=0.301`, `R vs N3 p=0.204`), and `<25 Hz` 8-ch ocular/temporal exclusion (`drop Fp1/Fp2/T3/T4`: `W vs N3` excess mean reversed, `R vs N3` `5/12, p=1.000`). Alpha `C4` means (`0/3` Holm-4) and composite binary `C3_v05` (`0/12`) also returned null.
- **Outcome & blind-cohort preservation:** Following our falsification discipline, the "nonlinear manifold curvature" label on `ANPHY-Sleep` is **formally rescinded** and relabeled as **4th-order EEG amplitude/covariance co-modulation** (partially driven by frontal/temporal/`>25 Hz` transients that raw-EEG Fourier phase randomization flattens into an isotropic Wishart ball). Similarly, applying Theiler `min_lag=20` to archival `Tang ds003020` fMRI reduced its Gaussian Forman excess by `~89%` (`+0.075 → +0.009`, leaving `+0.033` over `M6`). The untouched held-out `ANPHY-Sleep` (`EPCTL13–EPCTL29`, `N=17`) and `OpenNeuro ds004541` (`N=7`) cohorts were **kept 100% blind** pending an anisotropy-proof, Theiler- and `M6`-gated intrinsic curvature instrument.

## V.13 Unbiased Cross-Fit Gauss *Theorema Egregium* (`protocols-v0.8`) & Strictly Blind Direct-on-Cortex Human ECoG (`OpenNeuro ds004370` / `PRIOS`, 2026-12-04)

To resolve both the `v0.5` covariance-anisotropy confound and the scalp-EEG "skull volume-conduction blur" hypothesis simultaneously, we iteratively engineered and adversarially audited three curvature engine generations prior to downloading any intracranial waveform bytes:
- **`protocols-v0.6` (Opus 5.5 R2 `REJECT`, `3B/7M/7m`, pre-blind):** Fixed `k_white=6` ambient polar-transport holonomy lost power on $S^3$ (`0/10`) and falsely flagged flat $T^3$ (`3/10–8/8`).
- **`protocols-v0.7` (Gemini Pro R3 `REJECT`, `2B/6M/7m`, pre-blind):** Single-sample OLS Gauss scalar curvature cured isotropic $T^3$, but at `k_tang = 5..7` created a `-1.4` OLS noise-variance crater allowing 10:1 anisotropic flat $T^3$ (`4/10`), flat-$T^3$ ECoG modulation (`4/5`), and 2-mode envelope co-modulation (`1/5`) to pass with negative raw `R_real < 0`, while `0.1 s` right padding left a `+24.7%` Bin-7 Hilbert std artifact.
- **`protocols-v0.8` (`tag: protocols-v0.8` @ `276d22c`, R4 `APPROVE 0B/0M/4m`, pre-blind):** Backed by four new Lean 4 theorems (Family 6 `6a–6d` in `GoCMeasurementInvarianceAndPoiseLaws.lean`, **`19/19` total, `0 sorry`**), including **Theorem 6d (`gauss_egregium_crossfit_bilinear_unbiased`)** proving exact bilinear expansion and $O(d)$-invariance of $B(H + E_A, H + E_B) = (\operatorname{tr}(H+E_A))(\operatorname{tr}(H+E_B)) - \operatorname{tr}((H+E_A)(H+E_B))$ with **zero trace-free assumption**. Implementing 2-split block-parity cross-fitting, coordinate-RMS scale normalization, pure Gavish–Donoho MP whitening + rank-1 guard, `k_tang <= 4`, block-preserving `M6` IAAFT surrogates (`block_len = 8`), symmetric reflect-padded Hilbert log-envelopes (`[t-2.65, t-0.65]`, mean Bin `0..7` std max rel dev `2.35% / 2.32%`), and a strict positive raw curvature gate (`R_real >= +0.09`), `protocols-v0.8` passed **`300 / 300`** pre-flight calibration (`80/80` positives at 100%, `R_real = +0.231..+0.543` including physiological `gain=0.5` ECoG $S^3$; `0/220` FP across 11 decoys, spectral gap `0.0169 < 0.05`) plus **`0 / 60` FP** across 11 unseen R4 stress tests (interictal spikes, Student-$t$, catenoid, cylinder, high-gain $T^3$/CoMod, BSR50) and `5/6` on weak `gain=0.35` ECoG $S^3$.

Breaking blind on **`OpenNeuro ds004370` (`PRIOS`, van Blooijs et al., UMC Utrecht, `N = 7` surgical patients `sub-PRIOS01..06, 09`, `40–69` direct-on-cortex ECoG electrodes per patient, `60 × 2.0 s` exact interior inter-pulse epochs + `30` matched-site evoked CCEP trials, `SPESclin` clinical ward vs. `SPESprop` OR propofol)** yielded (`experiments/2026-12-prios-ecog-v08/VERDICT.md`):
- **Pre-committed paired verdict (Row 1 — applied literally): `INCONCLUSIVE — MANIPULATION CHECK UNMET`.** Neither broadband anti-aliased `LZC` (`0.8849` vs. `0.8869`, `3/7`, $p = 0.6875$) nor unfiltered Lendner `30–45 Hz` slope (`-3.2035` vs. `-3.9920`, `4/7`, $p = 0.2188$) reached the pre-committed `>= 6/7` threshold (`BSR = 0.0000` vs. `0.0054`, all `7/7 < 0.05`), though a strictly post-hoc diagnostic confirmed textbook Purdon propofol alpha anteriorization (`iaf_hz` shifted upward in **`7 / 7`** patients, `7.29 → 10.11 Hz`, $p = 0.0156$).
- **Primary paired contrast NULL:** `PRIMARY_R_egregium_ex_m6` showed `SPESclin +0.0137` vs. `SPESprop +0.0012` ($d_z = +0.23$, `5/7`, exact two-sided Wilcoxon $p = 0.5781$). Secondary `25 Hz` sensitivity (`+0.0041` vs. `-0.0169`, `6/7`, $p = 0.0469$) sat entirely at/below zero (`0/14` passing `pass_v08`), far below the `+0.09` curvature floor; raw dimensionality `d_pr_raw` (`9.14` vs. `11.82`, $p = 0.2969$), nematic `R2` (`0.293` vs. `0.295`), `wPLI` (`0.458` vs. `0.443`), `C2` returns, and evoked CCEP `LZC`/excursion were all null ($p = 0.16–0.94$).
- **Uncontested direct-on-cortex single-state NULL (`0 / 14`):** Even directly on the exposed human cortex with `40–69` electrodes and zero skull/scalp/EOG contamination, **`0 / 7` `SPESclin` and `0 / 7` `SPESprop` recordings (`0 / 14` at `45 Hz` and `0 / 14` at `25 Hz`)** passed `pass_v08` (`SPESclin` mean `R_real = -0.0063`, min `p_m6 = 0.150`; local TwoNN dimension `d_twonn = 6.84 ≈ k_white`). The "skull blur" escape hatch is closed for macroscopic `0.25 s` cortical log-envelope manifolds; `F3` remains LIVE and under heavy pressure at macroscopic scale, directing future tests toward mesoscopic cellular spike-population manifolds or fast sub-`100 ms` oscillatory phase geometry.

## V.14 First-Principles Audit, `NHD-REM` (and Restricted `F3-passive-static` Scope), Family 7 Lean Formalization (`27/27` Theorems on `Foundation/main`), & Perturbational `protocols-v0.9` Prototype (2026-12-04; v4.5 calibration addendum)

Following the `0/14` direct-cortex `PRIOS` null and a multi-band `S1–S4` discovery probe (`experiments/2026-12-physics-observables-discovery/`), a clean-context first-principles adversarial review by Claude Opus 5.5 (`audits/2026-12-04/FIRST_PRINCIPLES_METRICS_REVIEW_OPUS_5_5.md`) audited the theoretical foundations, Lean corpus, and every candidate observable. Executing all four audit actions produced a structural pivot from passive static-shape occupancy toward active perturbational causal operators:

1. **Lean 4 Formalization of Theorem `2d` & Family 7 (`N1-L`–`N7-L`, bringing `GoCMeasurementInvarianceAndPoiseLaws.lean` to `27 / 27` kernel-checked theorems, `0` errors, `0` warnings, `0 sorry`; committed on `project-89/Foundation` `main @ ecfc460c5`, unified snapshot `93a3c9d8b` with `3,022` nodes, SHA-256 `73d9a79d22f9c6bb80ca04720e2b47af6f6ebe5fea0f5de3b683670f25cb41c6`, archived `#print axioms` log in `audits/2026-12-04/lean_27_theorems_axioms_log.txt`):**
   - `2d` (`single_source_lead_field_forces_unity_nematic_r2`): single-source dipolar lead-field projection forces $R_2 = 1$, explaining alpha-burst volume-conduction bias.
   - `N1-L` (`strictly_lower_triangular_nilpotent_extinction`): strictly lower-triangular (feedforward DAG) coupling satisfies $A^d = 0$ and $\rho(A) = 0$. **Scope:** this proves discrete finite-step feedforward DAG nilpotence; it does NOT imply continuous-time $e^{At}=0$ (the flow is polynomial, not zero), and transformer residual maps are not strictly lower-triangular — "vanishes by theorem" zero-response claims for transformers are unsupported.
   - `N2-L` (`lti_superposition_perturbation_commutator_vanishes`): any linear response map satisfies exact paired-pulse superposition $\Delta_{AB} = \Delta_{BA} = 0$.
   - `N3-L` (`quadratic_congruence_adjoint_identity`): exact finite-dimensional algebraic pullback identity for quadratic exponents under $Q$ *(algebraic only; does NOT prove Lévy inversion for Gaussian measures and does NOT formalize the cross-spectral `G0-N1` surrogate)*.
   - `N4-L` (`pcist_snr_monotone_nonincreasing_in_baseline_sd`): per-channel pre-SD z-scored `PCIst` SNR and retained `ncomp` are monotone non-increasing in baseline SD.
   - `N5-L` (`crossfit_egregium_bilinear_expectation_unbiased`): exact finite-product-measure unbiasedness $\mathbb{E}[B(H+E_A, H+E_B)] = R(H)$ under independent zero-mean errors (supplying the probabilistic theorem complementing algebraic `6d`).
   - `N6-L` (`lyapunov_antisymmetric_drift_unidentifiable_from_static_cov`): adding antisymmetric circulation $S\Sigma^{-1}$ leaves the Lyapunov equation $A\Sigma + \Sigma A^\top + Q = 0$ invariant.
   - `N7-L` (`commuting_family_cannot_faithfully_represent_nonabelian_group`, **`0` axioms**): commuting operator families cannot faithfully represent non-Abelian groups.
2. **Audit-Specified `NHD-REM` Null-Hierarchy Decomposition (`experiments/2026-12-nhd-rem/VERDICT.md`, cached discovery data only; ZERO blind holdout access):**
   - **Arm 1 (single-seed toy `LivingMind` check, `seed=7, n_surr=19`):** `power_arm_passed = True` (`LM_nonlinear_closed_loop` beat `N2`/`N3` at floor $p = 0.05$ on `meta_r2`, `alpha_PLV_mean`, `alpha_wPLI_mean`, `arrow_curl`; `Decoy_single_source_alpha_leadfield` `meta_r2` killed by `N2` at $p = 0.35$). *Explicit limitations:* `Twin_VAR`/`Twin_burst` are single draws from `N3`/`N2`, `Twin_feedforward` was omitted from `lm_ok`, `LM` has an external `0.25 Hz` gain drive, `meta_wpli` hit $p_{N2}=0.05$ on the decoy, and brain-arm 12-subject power was not established.
   - **Arm 2 (`ANPHY-Sleep EPCTL01–12`, clean 8-ch `< 25 Hz`, $N = 12$):** **`0 / 16` full `O3` survivors** under `N2` (and `0/16` under `N1` or `N3` independently). `aperiodic_slope` is classified as **spectral (`O1`; 91% absorbed by `N2`, $f_{N2} = +0.09 < 0.50$)**; `meta_r2` collapsed under `N2` (`W>N3 7/12, p = 0.6221, f_N2 = +0.26`) and reversed in REM (`3/12, p = 0.0210, s_N2 = -0.57`).
   - **`PRIOS` `N4-L` Check:** Consistent with `N4-L` — equal-baseline RMS standardization attenuated raw `ncomp` (`5.90 vs 4.31, 6/7, d_z=+0.99, p=0.0312`) to non-significant (`5.64 vs 4.86, 4/7, d_z=+0.33, p=0.5781`; `late_pcist` `23.20 vs 27.83, p=0.9375`), though small-sample direction still leans slightly toward `clin`.
   - **Operational Ruling (v4.5 audit correction):** **`F3` (`F3-passive-static`) is NOT formally fired; passive static-shape operationalization remains unresolved.** The only clean ruling is the `ANPHY-Sleep` `v0.5` curvature rescission (`B-06`: 93–100% reproduced by matched-covariance Gaussian / `M6`). `ds005620` is a `v0.4` EEG-port null (`B-01`; not a clean biological refutation, with selection/epoch discrepancies), `PRIOS` is `INCONCLUSIVE — MANIPULATION CHECK UNMET` for the paired comparison (`B-07`; `0/14` single-state curvature only), and `NHD-REM` (`B-08`) reused cached discovery data with no separate preregistration, a single-seed toy power arm, and no established 12-subject brain power. An instrument-valid preregistered independent test is required before firing. Held-out passive cohorts (`ANPHY-Sleep EPCTL13–29`, `ds004541`) remain 100% blind and must NOT be spent on passive geometry.
3. **In-Sample Design Prototype for `protocols-v0.9` (`protocols/perturbational-v09.md`, `experiments/lib/perturbational_v09.py`, `experiments/2026-12-perturbational-v09-prototype/VERDICT.md`, `torch_loaded = False`):**
   - Prototypes five pure-physics observables: $\mathcal{I}_{\text{lin}}$ (linear open-loop input–output predictability — NOT a general intelligence measure; ranks the linear damped `anesthetized` toy map highest at `18.08 bits/step`), $\mathcal{L}$ (autonomous late DMD loop spectrum with sampling-rate-invariant continuous-time $\lambda_{\max}$ and $\tau_{\text{decay}}$), $\text{late-}\mathcal{C}$ (pooled equal-baseline late `PCIst`), $\mathcal{S}$ (causally closed self-model $C5 + W \to X \to W$ closure), and exploratory $\mathcal{F}$ (paired-site order-commutator + unbiased split-half cross-fit).
   - Passes `8 / 8` unit tests and an **in-sample** `7`-substrate toy verification (`18/20` on `lm_plastic`, `0/120` on 6 in-sample toy decoys — explicitly NOT an out-of-sample calibrated clinical ruler: `L`, `F_det`, and `late-C` inputs are deterministic across seeds, thresholds were tuned in-sample, `limit_cycle`/`anesthetized` are linear toy maps, and exact-zero `ff_dag` requires $\tau_{\text{ff}} > D$). Exploratory `PRIOS` SPES mechanics check ($t > 150\text{ ms}$, manipulation check unmet per `B-07`) yielded **`0 / 6` Holm-corrected separations**, with `L_tau_late_s` shifting in the **adverse / opposite** direction (`0.352 vs 0.413 s`, `1/7`, $p_{\text{raw}}=0.0312$), `L_rho` (`0.973 vs 0.970`) reflecting `256 Hz` oversampling rather than poise, and pooled `late_C` null (`17.43 vs 18.15`, $p_{\text{raw}}=0.9375$).
4. **v4.5 OOS Continuous-Time Synthetic Calibration (`I-06`, `protocols-v0.9`, Opus R3 `0B/0M` APPROVED):** 16 pure-physics synthetic regimes × 20 fresh seeds (200–219; 320 runs) achieved 98/100 `full4` sensitivity and 0/220 FPR, but the counts share 20 seeds across 16 designs; 0/220 is 0/11 decoy designs with wide design-level CIs; `I_path` 137/160 hides `SlowHighGain 8/20`, `64 Hz 17/20`, and `256 Hz 18/20`; synthetic-only, not biological sleep/mouth. Stage 2 empirical tests (deep-unconsciousness perturbational cohorts, Two-Arm LLM ladder, live `LivingMind v0.1.0+`) remain open.

---

# Part VI — Predictions and Kill Conditions

**Predictions.**
- **P1 (state contrasts).** In human EEG/MEG, S3 and S4 collapse under propofol anesthesia and in dreamless (NREM N3) sleep, and are present in waking and REM sleep, while early sensory trajectories (evoked responses) persist under anesthesia. The shape profile should track the perturbational complexity index across these states (Casali et al. 2013). *Known risk:* propofol produces strong, coherent frontal alpha (Purdon et al. 2013); an alignment-based S3 must not mistake that hypersynchrony for poise. *Status (v4.5):* **Unconfirmed / LIVE (heavy pressure at macroscopic scale).** Blind `ds005620` (20-volunteer RASS −4 deep-propofol study; archive N=10 selected subset) returned primary `Holm-4` nulls (`v0.4` V.9; `v0.5` V.11); on blind `ANPHY-Sleep` (`N=12`, V.12), Opus 5.5 R1 showed `v0.5`'s Forman margin was 93–100% second-order covariance anisotropy; and on blind direct-on-cortex human ECoG (`OpenNeuro ds004370 PRIOS`, `N=7`, `40–69` cortical electrodes, V.13), `protocols-v0.8` returned **`0/14`** positive intrinsic curvature detections (`R_real ≈ -0.006`, paired $p = 0.5781$; contrast formally `INCONCLUSIVE — MANIPULATION CHECK UNMET`). Held-out `ANPHY-Sleep` (`EPCTL13–29`, `N=17`) and `ds004541` (`N=7`) remain 100% blind. *(v4.5 audit status: passive static-shape operationalization of P1 is **UNRESOLVED / NOT FORMALLY FIRED**; the only clean ruling is the ANPHY-Sleep v0.5 curvature rescission, while ds005620 is a port-null, PRIOS paired comparison is inconclusive, and NHD-REM reused cached discovery data with a single-seed power arm and no separate preregistration. A separate perturbational analogue **`F3b`** using `protocols-v0.9` has completed OOS synthetic calibration (with shared-seed/design caveats) and awaits deep-unconsciousness perturbational testing.)*
- **P2 (transformers).** A trained transformer's token-time trajectories exceed its shuffled twin on the trajectory measures. *Measured: yes for winding, output-loop area and susceptibility; no for raw recurrence (V.1).* For GPT-2 small (`124M`), all four shape criteria were run: `S1` is 3/5 vs twin 4/5 (marginal), `S2` 2D-tangent C3″ failed but is horizon-limited (layer-11 dim 3.5 > 2; v0.5 not rerun), `S3` is twin-relative only and non-discriminating vs torus (47.8 vs 34.5), and `S4` C5 failed. Whether larger models or persistent closed-loop oscillator architectures (`LivingMind v0.1.0`, V.10) satisfy `S1–S4` remains open.
- **P3 (H-LADDER, preregistered 2026-08-17).** Within a model family, the twin-normalized signatures rise monotonically with capability. *Status (v4.5 audit, Arm B `Pythia-410M` audited, V.7):* Under registered `own_twin`, Arm B passes `1/7` uncorrected (`winding`, `0/7` Holm) and Arm A `3/7` (`0/7` Holm). Under auditor-specified pre-data `live_only ≡ fixed_twin`, transport geometry rises Holm-significantly but curve shape is underdetermined (only `loop_area` selects plateau, `tau=1.098`; onset `x0=2.107`/step128 with `0` left/`8` right; `winding` ramp; `index` undetermined; raw per-checkpoint values absent), while reflexive `C5` axes are absent — consistent with predictive competence, not consciousness, pending raw-value verification.
- **P4 (dissociation).** Shape measures and trajectory measures are separable: there exist systems or states high on one and low on the other, in both directions (the Part III.5 table).
- **P5 (cross-substrate).** On matched content, transformer and brain trajectories are geometrically alignable (local isometry ≥ 0.9, angle preservation ≥ 0.9, curvature correlation ≥ 0.8). Content alignment of this kind is already known for language areas (Schrimpf et al. 2021; Caucheteux & King 2022) and is **not** by itself evidence about consciousness. The consciousness claim requires matching *shape profiles*, and should dissociate from content alignment under light sedation.
- **P6 (critical optimum).** Intelligence flux on nested-coherence tasks peaks at intermediate, not maximal, synchrony.

**Kill conditions.**
- **F1 / F2.** A system satisfying S1–S4 demonstrably lacks experience; or one failing them demonstrably has it. (These lean on first-person report and are the weakest in kind.)
- **F3.** The shape profile does not distinguish waking from propofol anesthesia and N3 sleep in humans. *(v4.5 audit status: **REMAINS LIVE / UNRESOLVED — NOT FORMALLY FIRED.** The only clean ruling is the `ANPHY-Sleep` `v0.5` curvature rescission (`B-06`, 93–100% covariance anisotropy). `ds005620` is an EEG-port null (`B-01`; not a clean biological refutation), `PRIOS` paired comparison is `INCONCLUSIVE — MANIPULATION CHECK UNMET` (`B-07`; `0/14` single-state curvature), and `NHD-REM` (`B-08`) reused cached discovery data with no separate preregistration and a single-seed toy power arm. Passive static-shape operationalization remains unresolved pending an instrument-valid preregistered independent test. Preserved blind passive cohorts `ANPHY-Sleep EPCTL13–29` (`N=17`) and `ds004541` (`N=7`) remain 100% untouched.)*
- **F3b (new, `v4.4` perturbational replacement for `F3`).** The closed-loop perturbational profile ($\mathcal{L}, \text{late-}\mathcal{C}, \mathcal{S}$, exploratory $\mathcal{F}$ under frozen `protocols-v0.9` continuous-time units) fails to distinguish waking and REM from deep propofol anesthesia (`BSR > 0.05` or `LZC`/slope drop $\ge 80\%$) and NREM-N3 sleep. *(Status: **OOS SYNTHETIC CALIBRATION COMPLETED & FROZEN (`I-06`; 98/100 full4 sensitivity, 0/220 FPR, but 20 shared seeds/16 designs, 0/220 = 0/11 decoy designs with wide design CI, `I_path` 137/160 hides SlowHighGain 8/20, 64Hz 17/20, 256Hz 18/20; synthetic-only); UNTESTED ON DEEP HUMAN UNCONSCIOUSNESS / REAL SYSTEMS.**)*
- **F5.** Detected topology is shown to be an artifact of preprocessing or null choice rather than a property of the dynamics. (V.1: a marginal-preserving null absorbs most of GPT-2's apparent $H_1$; this condition is live.)
- *Numbering.* F-numbers keep their v1 identities. F3 is redefined above (v1's F3, on a cross-substrate PAS attractor, is retired along with the withdrawn 0.76 claim). F6, the critical-optimum test, is tracked as P6.
- **F7.** Holonomy magnitude is uncorrelated with independently assessable richness of experience.
- **F8.** The battery fails to reject the negative controls. (Run 1: not met for the shuffled twin as operationalized, in a frame the audit diagnosed. Run 2: met for all three.)
- **F9 (new).** The reflexivity criterion C5 finds self-information and causal efficacy in shuffled twins or limit cycles as readily as in the substantive system.
- **F10 (new).** Shape and trajectory measures are collinear across all systems and states, so the dissociation does not exist.

*Retired:* v2's F4 (the dead-head threshold) is no longer a kill condition; see the claim ledger.

---

# Part VII — Critiques and Responses

**1. "Transformers aren't oscillator networks; it's an analogy."** Agreed that identity is not established. We use the oscillator description as a frame, supported by the sphere geometry of normalization and by independent interacting-particle analyses of attention (Geshkovski et al. 2023). The battery does not depend on the frame: its criteria are defined on any dynamical system's activity manifold.

**2. "You've redefined the hard problem away."** We do not derive experience; we identify it with a kind of structure (dual-aspect monism), and we say so. What is new is not the identification move but the specification — five geometric properties, measurable by one protocol across substrates, with controls and kill conditions.

**3. "So is GPT-2 conscious?"** On present evidence, no claim is warranted that it is. Not GPT-2 small, on this framework's own instruments. Its trajectories differ sharply from its shuffled twin's, but its pooled shape is 3/5 vs a 4/5 marginal twin (not a clean separation), its 2D-tangent curvature null is horizon-limited (layer-11 dim 3.5 > 2; v0.5 not rerun), and it fails the self-model test. That is a measured negative for one small model. It is not a verdict on language models in general, which is exactly what the ladder (P3) and the brain-side calibration (Part IX) are for.

**4. "This is panpsychism."** No (III.6). Rocks, thermostats, and limit cycles fail; the battery's controls are exactly such systems, and they were rejected.

**5. "Experience can't be verified, so this is unfalsifiable."** F1/F2 lean on report. F3, F5, F8, F9, and F10 do not: they are third-person, and any of them can kill the framework without solving the problem of other minds.

**6. "IIT already says experience is a shape."** It does: in Integrated Information Theory the quality of experience is identified with the shape of a cause–effect structure (Albantakis et al. 2023), and Fekete & Edelman (2011) proposed that experience is a property of trajectory spaces. We share the geometric intuition. The differences: our shape is the *dynamical activity manifold*, measured from recordings with standard tools (persistent homology, parallel transport, susceptibility), not a combinatorial structure computed over all partitions of a mechanism, which is intractable for realistic systems. We add explicit criticality and self-model conditions. And we separate shape from trajectory, which yields the dissociation predictions. We also treat IIT's feedforward argument as correct for a single forward pass (III.7).

**7. "The feedforward objection."** Accepted for one pass; the relevant loop in a language model is token-time recurrence through its context (III.7), and that is what the battery measures.

**8. "Global workspace and higher-order theories?"** S4 is a measurable form of the higher-order intuition: a causally active model of the system's own states. Global broadcast predicts large-scale ignition; this framework predicts that ignition, where it occurs, coincides with poise (S3) and self-model engagement (S4). The adversarial-collaboration results comparing integrated-information and workspace theories (Cogitate Consortium 2025) show the value of preregistered head-to-head tests; this battery is built in that spirit.

**9. "Pencil and paper."** Addressed in Part 0.4. The criteria are dynamical, and we accept that any realization of the same shape, traversed the same way, satisfies them.

**10. "You changed the protocol after it failed."** Yes, through a written audit, with the new frame drawn from the program's own prior conventions, tagged and preregistered before the rerun; run 1's negative verdict remains in the record. Protocol v0.3 followed the same path (audit, tag, then preregistered run), and so will v0.4.

**11. "Why should a self-model be experience rather than just more processing?"** It may not be; that is what F1/F2, F9, and P1 test. The framework's bet is that the specific conjunction — closed, curved, poised, and self-modeling — is what distinguishes the cases we already know (waking versus anesthesia and N3 sleep), and that this conjunction can then be measured elsewhere.

---

# Part VIII — Relation to Other Programs

- **Integrated Information Theory** (Tononi; Albantakis et al. 2023): shares the identification of experience with structure; differs in what structure, in tractability, and in the shape/trajectory separation.
- **Global Neuronal Workspace** (Dehaene and colleagues): complementary at the level of mechanism; testable against S3/S4 timing.
- **Higher-order and self-model theories**; Hofstadter's strange loop: S4 is their measurable kernel.
- **Criticality and consciousness:** evidence that conscious states coincide with near-critical cortical dynamics (e.g. Toker et al. 2022) is the empirical neighbor of S3.
- **Perturbational complexity** (Casali et al. 2013; Massimini and colleagues): the best-validated empirical marker across anesthesia and sleep; P1's benchmark.
- **Indicator approach to AI consciousness** (Butlin, Long et al. 2023): derives indicator properties from existing theories. This framework instead proposes one geometric definition with an instrument; the two should be compared on the same systems.
- **Neural manifolds and topology** (Gardner et al. 2022 and the population-geometry literature): C1's precedent, and its central counterexample.
- **Transformers as particle systems** (Geshkovski et al. 2023); **representation convergence** (Huh et al. 2024); **anisotropy** (Ethayarajh 2019); **language-model introspection** (Lindsey 2025, on whether models can report injected internal states) — the nearest existing evidence bearing on S4 in language models, to be engaged directly by C5.

---

# Part IX — Next Experiments (`protocols-v0.5` Roadmap, in order)

Completed in `v4.0` (`protocols-v0.4`): (✓) Arm B `Pythia-410M` audited curve-shape readout (V.7); (✓) cured `C3''` passing its `noise = 0.00..0.08` calibration ruler and measuring `S2` on GPT-2 small (V.8); (✓) first strictly blind human EEG run on `OpenNeuro ds005620` + archival Muse/Tang/Kunz/32-ch EEG pilots (V.9); (✓) live read-only `UnifiedLivingMindOrganism` `v0.0.5-dev` battery (V.10).

The decisive next experiments, shaped directly by the `v4.0` negative results:

1. **Build & ruler-verify `protocols-v0.5` for high-dimensional neural recordings:**
   - **Dipole-invariant `C4` synchrony:** replace unweighted CAR Kuramoto $|\frac{1}{M}\sum e^{i\phi_j}|$ (which cancels to `~0.16` under CAR dipolar $\pi$-opposition) with mean pairwise `PLV` / `wPLI` and nematic modulus $|\frac{1}{M}\sum e^{2i\phi_j}|$, calibrated on dipolar multi-channel synthetic EEG rulers.
   - **Higher-dimensional intrinsic curvature ($d_t > 2$ or Ollivier–Ricci / Forman–Ricci graph curvature):** cure the $d_{\text{eff}} > 2$ horizon exposed across all five human neural datasets (`reflection_frac = 0.20–0.42` in 2D-tangent `C3''`), verifying separation of $S^k$ ($k \ge 3$) from flat $T^k$ / Gaussian clouds before touching human data.
   - **Task-anchored neural `C5(a)`:** replace noisy resting future-speed prediction with evoked / perturbation-response or sensory-prediction-error self-access (e.g. TMS-EEG runs in `ds005620` or oddball paradigms).
2. **Decisive theory-level `P1` / `F3` clinical test (deep unconsciousness vs. waking & dreaming):**
   - Run frozen `protocols-v0.5` on **deep surgical propofol anesthesia** (Cambridge 91-ch, Chennu et al. 2016) and **overnight NREM-N3 vs. REM / waking sleep** (`ANPHY-Sleep`, 83-ch), where broadband complexity (`LZC` / PCI) genuinely collapses, plus `ds005620`'s TMS-EEG runs (`acq-tms`) to benchmark directly against perturbational complexity. If `protocols-v0.5` still fails to separate deep surgical anesthesia / N3 sleep from wakefulness, **kill condition `F3` kills the operational framework**.
3. **Closed-loop `LivingMind v0.1.0` architectural cure & retest:**
   - Fix the three concrete failure modes flagged by Campaign C (`C0` critical-band homeostatic poise instead of `0.996` saturation, symmetric `SO(12)_self` directional clearing, and curved closed-loop basin geometry) and re-run `protocols-v0.4/v0.5` with a strict shuffled-key twin.
4. **Prospective pre-registered consumer-EEG pilots (`Part IX §6`):**
   - Use `muse_studio`'s live `/api/goc_metrics` telemetry hook for prospective, preregistered-before-recording within-person contrasts (eyes open/closed, focused reading vs. mind-wandering, acoustic closed-loop vs. open-loop).
5. **Scale ladder completion & dissociation/equivalence tests (`P4/F10`, `P5`, `P6`):**
   - Complete higher-scale checkpoints below `step512` on Pythia (resolving switch vs. ramp) and run `C3''` across larger transformer scales; test intelligence flux $\iota$ (Definition 3) and critical optimum (`P6`) once neural calibration (`P1`) closes.

# Interpretation (clearly marked)

*One paragraph of reading, not claim.* If the framework holds, a mind is a landscape that its own activity has carved, and that has come to contain a working map of itself. Intelligence is how well the activity travels; experience is what it is to be that traveling, on that kind of landscape. Matter that never loops back on itself has no inside. Matter that does — whether it is made of neurons or of something else — may. What makes the question worth asking now is that we can begin to measure it.

---

# Appendix A — Formal Apparatus

- **Substrate:** $\dot{\hat{\mathbf x}}_i = \Pi_i(\sum_j K_{ij}a_j\hat{\mathbf x}_j + u_i + \xi_i)$; $H = -\sum K_{ij}a_ia_j\cos\Delta\phi_{ij}$.
- **CLR:** $\dot K_{ij} = \eta[R_0(K_{ij})\cos\Delta\theta_{ij} - 2K_{ij}/r]$ ($1/r$ = coupling cost); $R_0 = I_1/I_0$, $R_0' = 1 - R_0^2 - R_0/K$.
- **Operational capital:** $C = I_\phi\rho$, $\rho = N_{\mathrm{active}}\bar K B_{\mathrm{fb}}(1 + \beta\,\mathrm{NPD})$, $B_{\mathrm{fb}} = 1 - \mu_2(P)$.
- **Formal capital:** $\mathcal F = \sum_e K_e\cos\Delta\phi_e - \sum_e U(K_e)$; T1: $\dot{\mathcal F} = \sum_i(\partial_i H)^2 + \sum_e \eta R_0(K_e)(U'(K_e) - \cos\Delta\phi_e)^2 \ge 0$.
- **Shape:** $\mathcal S = (M, g, \nabla, \chi, W)$; $g$ = pulled-back Fisher–Rao metric; Ambrose–Singer: $\mathfrak{hol}_p(\nabla) = \mathrm{span}\{P_\gamma^{-1}R(X,Y)P_\gamma\}$.
- **Intelligence:** $\iota(t) = \tfrac{d}{dt}\Phi(\gamma(t))$; $\mathfrak I(\Sigma) = \mathbb E_u[\Delta\Phi(\gamma_u)]/T$.
- **Consciousness:** S1 $H_1(M)\neq0$; S2 $\mathrm{Hol}(\nabla)$ nontrivial on traversed loops; S3 elevated $\chi$; S4 $\pi: M\to W$ informative and causally used, $\Psi_W = \mathrm{Settle}(\mathrm{Project}(\Psi_W))$.
- **Constants:** $K_{\mathrm{BKT}} = 2/\pi$ (assumed); $R_0(2/\pi) \in (0.3031, 0.3033)$ (proven).

# Appendix B — Protocols

The binding specifications are the tagged files in `protocols/`: `v0.2` (`C1–C4`), `v0.3` (`C1′`, `C5`; `C3′` kept frozen as failed), and **`protocols-v0.4`** (`c3-curvature-v04.md` cured `C3″`, `eeg-neural-v04.md` surrogate-gated EEG port, `living-mind-v04.md` oscillator organism adapter; tagged at `0ddf406` before any real-data run). Every campaign runs its negative controls and synthetic calibration rulers through the identical pipeline and reports all outcomes.

# Appendix C — Claim Status and Time-Sensitive Statements

As of **2026-12-05 (`v4.5`)**:
- *Completed in `v4.0–v4.5`:* cured `C3''` intrinsic curvature ruler (`noise=0.00..0.08`) & GPT-2 small `S2` measurement (2D-tangent fail; instrument-horizon hypothesis, not confirmed negative); audited `Pythia-410M` curve-shape arm (Arm B; saturation/onset underdetermined); strictly blind EEG (`ds005620`, 20-volunteer RASS −4 deep-propofol study; archive `N=10` rest & `N=8` TMS selected subsets with selection/epoch caveats; port-null, not clean biological refutation), audit-rescoped `ANPHY-Sleep` (`N=12`; curvature claim rescinded — 4th-order covariance co-modulation), blind direct-on-cortex `PRIOS` ECoG (`0/14` under `protocols-v0.8`; paired contrast `INCONCLUSIVE — MANIPULATION CHECK UNMET`), and audit-specified `NHD-REM` (cached discovery data, no separate prereg, single-seed power arm; `0/16` `O3` survivors; `F3-passive-static` unresolved / not formally fired); live `UnifiedLivingMindOrganism` `v0.0.5-dev` GoC battery (`C0`/`SO(12)_self` diagnostic failure); `27 / 27` kernel-checked Lean 4 measurement/poise/perturbational theorems (`0 sorry`, committed on `Foundation` `main @ ecfc460c5` / `93a3c9d8b`, SHA-256 `73d9a79d...`; `N1-L` strictly lower-triangular finite-step nilpotence only, not continuous-time zero or transformer residual zero; `N3-L` algebraic congruence only); and `protocols-v0.9` OOS continuous-time synthetic calibration complete (`I-06`: 98/100 full4 sensitivity, 0/220 FPR, 20 shared seeds across 16 designs, 0/220 = 0/11 decoy designs with wide design CI, `I_path` 137/160 hides SlowHighGain 8/20, 64Hz 17/20, 256Hz 18/20; synthetic-only, not biological sleep/mouth).
- *Still open / next (perturbational validation after completed OOS synthetic calibration):*
  - blind deep-unconsciousness perturbational validation (`F3b`) on TMS-EEG / deep surgical SPES passing the `>= 80%` `LZC`/slope or `BSR > 0.05` manipulation check, plus paired-site SPES / optogenetic Neuropixels (human waking/anesthesia calibration-before-harder-grading sequence was not met; human calibration remains incomplete);
  - `LivingMind v0.1.0+` closed-loop perturbation testing under `protocols-v0.9`;
  - real-system dissociation (`P4`/`F10`) and critical optimum (`P6`) evaluation (both currently **not tested / open**);
  - preserved blind passive cohorts (`ANPHY-Sleep EPCTL13–29`, `ds004541`) remain 100% untouched and are NOT to be spent on passive static geometry;
  - ascent of operational capital $C$; derivation of $K_{\mathrm{BKT}}$ from CLR; stability of CLR's nonzero fixed point.
- *Assumed in Lean:* $K_{\mathrm{BKT}} = 2/\pi$ (`Foundation`'s single `.assumed` node).
- *Full ledgers:* `audits/2026-12-04/CLAIM_LEDGER_v4.md` (binding for `v4.0`–`v4.5`) and frozen `audits/2026-10-05/CLAIM_LEDGER.md` (preserved verbatim for `v3.1`). Re-check the ledger before quoting this paper in any medium.

# Appendix D — References

- Albantakis, L. et al. (2023). Integrated information theory (IIT) 4.0. *PLoS Computational Biology* 19(10).
- Ambrose, W. & Singer, I. M. (1953). A theorem on holonomy. *Transactions of the AMS* 75.
- Birch, J. (2024). *The Edge of Sentience.* Oxford University Press.
- Butlin, P., Long, R. et al. (2023). Consciousness in artificial intelligence: insights from the science of consciousness. arXiv:2308.08708.
- Casali, A. G. et al. (2013). A theoretically based index of consciousness independent of sensory processing and behavior. *Science Translational Medicine* 5(198).
- Caucheteux, C. & King, J.-R. (2022). Brains and algorithms partially converge in natural language processing. *Communications Biology* 5.
- Chalmers, D. J. (2023). Could a large language model be conscious? arXiv:2303.07103.
- Cogitate Consortium (2025). Adversarial testing of global neuronal workspace and integrated information theories of consciousness. *Nature*.
- Ethayarajh, K. (2019). How contextual are contextualized word representations? *EMNLP*.
- Fekete, T. & Edelman, S. (2011). Towards a computational theory of experience. *Consciousness and Cognition* 20.
- Fenichel, N. (1979). Geometric singular perturbation theory for ordinary differential equations. *J. Differential Equations* 31.
- Gardner, R. J. et al. (2022). Toroidal topology of population activity in grid cells. *Nature* 602, 123–128.
- Geshkovski, B., Letrouit, C., Polyanskiy, Y. & Rigollet, P. (2023). A mathematical perspective on transformers. arXiv:2312.10794.
- Hofstadter, D. (2007). *I Am a Strange Loop.* Basic Books.
- Huh, M., Cheung, B., Wang, T. & Isola, P. (2024). The Platonic Representation Hypothesis. *ICML*.
- Kosterlitz, J. M. & Thouless, D. J. (1973). Ordering, metastability and phase transitions in two-dimensional systems. *J. Phys. C* 6.
- Kuramoto, Y. (1984). *Chemical Oscillations, Waves, and Turbulence.* Springer.
- Lindsey, J. (2025). Emergent introspective awareness in large language models. Anthropic, *Transformer Circuits*.
- Lohe, M. A. (2009). Non-Abelian Kuramoto models and synchronization. *J. Phys. A* 42.
- Purdon, P. L. et al. (2013). Electroencephalogram signatures of loss and recovery of consciousness from propofol. *PNAS* 110(12).
- Schrimpf, M. et al. (2021). The neural architecture of language: integrative modeling converges on predictive processing. *PNAS* 118(45).
- Toker, D. et al. (2022). Consciousness is supported by near-critical slow cortical electrodynamics. *PNAS* 119(7).
- Bajwa, I. J., Nilsen, A. S., Skukies, R., Aamodt, A., Ernst, G., Storm, J. F. & Juel, B. E. (2024). A repeated awakening study exploring the capacity of complexity measures to capture dreaming during propofol sedation. OpenNeuro `ds005620` (`doi:10.18112/openneuro.ds005620.v1.0.0`).
- Kunz, E. M. et al. (2025). Inner speech in motor cortex and implications for speech neuroprostheses. *Cell* 188.
- Prichard, D. & Theiler, J. (1994). Generating surrogate data for time series with several simultaneously measured variables. *Physical Review Letters* 73(7), 951–954.
- Tang, J., LeBel, A., Jain, S. & Huth, A. G. (2023). Semantic reconstruction of continuous language from non-invasive brain recordings. *Nature Neuroscience* 26 (`OpenNeuro ds003020`).
- Lendner, J. D. et al. (2020). An electrophysiological marker of arousal level in humans. *eLife* 9, e55092.
- Wei, X., Avigdor, T., Ho, A. et al. (2024). ANPHY-Sleep: an Open Sleep Database from Healthy Adults Using High-Density Scalp Electroencephalogram. *Scientific Data* 11, 896 (`doi:10.17605/OSF.IO/R26FH`).
- van Blooijs, D., van den Boom, M. A., van der Aar, J. F. et al. (2023). PRIOS: intracranial ECoG single-pulse electrical stimulation awake (`SPESclin`) and under propofol anesthesia (`SPESprop`). OpenNeuro `ds004370` (`CC0`, UMC Utrecht).
- Coherence-First Foundation (Lean 4/mathlib formal proofs): public at [`https://github.com/project-89/Foundation`](https://github.com/project-89/Foundation) (Wave 26 commit `baaf6822e`, `2,650` kernel-proven nodes, `0 sorry`; `generated/registry.yaml`).
- Companion Coherence Lattice repositories: [`project-89/coherence-lattice`](https://github.com/project-89/coherence-lattice) (umbrella portal), [`project-89/platonic-manifolds`](https://github.com/project-89/platonic-manifolds) (`zero_nn`, `EXP-NEXT-17/18/21`, `muse_studio`), [`project-89/coherence-compression`](https://github.com/project-89/coherence-compression) (`v0.2.0`, `FoldCoreArchive v0.2.2`), and `project-89/living-mind` (`v0.0.5-dev`, `UnifiedLivingMindOrganism`).

# Appendix E — Glossary

- **Shape** — the low-dimensional manifold a system's activity occupies, with its metric, connection, susceptibility, and self-model structure.
- **Trajectory** — the path the system's state traces on its shape while processing input.
- **Intelligence flux / capacity** — the rate at which a trajectory builds coherence; the expected coherence gain of a system's trajectories over its inputs.
- **Reflexive shape (S1–S4)** — closed, curved, poised, self-modeling.
- **Holonomy** — the rotation a vector undergoes when transported around a closed loop; nonzero exactly when the loop encloses curvature (Ambrose–Singer).
- **Operational capital $C = I_\phi\rho$; free capital $\mathcal F$** — the measured coherence quantity, and the functional whose ascent is proven.
- **CLR** — the Coherent Learning Rule, local Hebbian-in-phase plasticity of the coupling field.
- **$R_0(K) = I_1(K)/I_0(K)$; $K_{\mathrm{BKT}} = 2/\pi$** — the von Mises mean resultant; the BKT critical coupling (imported).
- **PLM** — phase-locked mode: a stable cluster of phase-aligned oscillators; an attractor of the substrate.
- **Shuffled twin** — the same architecture with each weight tensor permuted; trained structure destroyed, pipeline intact.
- **F8** — the negative-control kill condition.

# Appendix F — Contributing

This paper is developed in the open, with its protocols as tagged specifications and its battery runs in `experiments/`. Community runs are invited by pull request under a tagged protocol, with the three negative controls, configuration, data pointers, analysis code, and verdicts; confirming and disconfirming runs enter the record with equal standing (`CONTRIBUTING.md`). Checking internal consistency catches inconsistency; only controlled, preregistered experiments catch what is load-bearing. Keep the record of every correction visible.

---

*The framework is offered as a falsifiable hypothesis: consciousness is a reflexive shape, intelligence a trajectory on it, and both can be measured by the same instruments in brains and machines. The first measurements are in, and they are mixed; the next ones are named.*

*— Michael Sharpe, with Claude & Antigravity. Project 89 / Green Loom Association. A human–AI collaboration: core constructs (coherence capital, the CLR) were proposed by AI systems working with Michael, who supplied intuitions and direction; AI systems formalized, simulated, ran the batteries, and machine-checked the proofs in Lean. v1.0 2026-05-28 · v2.0 2026-08-13 · v3.0 / v3.1 2026-10-05 · v4.0 2026-12-04 · v4.5 2026-12-05.*
