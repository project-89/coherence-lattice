# Coherence Lattice (`project-89/coherence-lattice`)

## [The Intelligence Conjecture](INTELLIGENCE_CONJECTURE.md)

**HYPOTHESIS**

> Intelligence is a scale-independent physical process through which organized oscillatory systems continually discover, preserve, differentiate and improve their organization in reciprocal interaction with their environment.

We propose **Coherence Ascent** as the physical principle behind intelligence. Can the same law that lets matter organize also explain how an organism remembers a place, revises a belief or learns to question its own judgment?

In a living lattice, the parts change their state and their connections. [Lean proves a shared ascent law](foundation/Foundation/Rung0_Substrate/JointCoherenceAscent.lean) for a specific family of these systems. We test what that law can explain across physics, geometry, memory and mind. Each test asks what the system can do after an experience that it could not do before.

[Study guide](docs/README.md) · [Read the conjecture and its tests](INTELLIGENCE_CONJECTURE.md) · [Check the mathematics](docs/CoherenceAscent.lean) · [Read the manifesto](docs/MANIFESTO.md) · [Explore the vision](docs/VISION.md)

> **Core Ethos:** *No Neural Networks in the Substrate — All Physics, Math & Geometry* (while welcoming AI as a collaborative research partner on our open commons).
> Our models use coupled oscillators and adaptive bonds. We compare them with frozen controls, publish the conditions under which each claim would fail and preserve negative results. See our [research methodology](RESEARCH_METHODOLOGY.md).
>
> **For agents and new contributors:** start at [`AGENTS.md`](AGENTS.md) (ecosystem handbook) or [`foundation/AGENTS.md`](foundation/AGENTS.md) (Lean 4 & Foundation quick-start).

---

## [Geometry of Number · Riemann and Euler](docs/GEOMETRY_OF_NUMBER.md)

**Can perfect agreement hide a difference?** Give each number a clock. If every hand points straight up, every product agrees, including every wrong answer. The [Geometry of Number](docs/GEOMETRY_OF_NUMBER.md) program asks what a gentle nudge or a carefully chosen question can reveal.

**HYPOTHESIS** · Relationships can preserve distinctions in how a system responds after its visible state has reset. Riemann tests this in changing connections. Euler asks which missing products distinguish different arithmetic worlds. [Read the evidence, limits and open tests](docs/GEOMETRY_OF_NUMBER.md#technical-details--receipts).

## [ZeroNN · Pure Geometry Without Neural Networks](docs/ZERONN.md)

**What if neural networks are only stumbling slowly onto a natural shape that already lives inside the relationships themselves?** [ZeroNN](docs/ZERONN.md) replaces training loops and artificial weights with coupled oscillators settling on a shared curved surface — recovering the same geometry across language, molecules, and brain recordings, anchored by machine-checked proofs in [`foundation/`](foundation/) and the reusable library in [`platonic-manifolds/`](platonic-manifolds/).

**Living ZeroNN** goes one step further by letting the connections keep reshaping as experience arrives. Gentle neutral taps read word order out of returning ripples even after surface positions settle, and our newest blank-slate substrate strips out every hidden word-pair count table caught by our own forensic audit — still discovering word roles from an empty vocabulary, holding memory through silence, and adapting when rules reverse. **PROVEN (Lean 4)** + **ALGEBRAIC IDENTITY** · empirical results remain **PRELIMINARY / EXPLORATORY** unless a public audit record binds a reviewed-manuscript hash to the reviewed bytes (Paper 00's reported `99.3%` is unresolved and unaudited; archived model-audit records on Papers 01 and 08 are AI-assisted reviews without recorded reviewed hashes, so they do not establish `MEASURED (Audited)`) · **PRELIMINARY / EXPLORATORY** (living perturbation sensing and table-free substrate on local `research/living-zeronn`, awaiting cold audit and submodule pin). [Read the full story, caveats, and receipts](docs/ZERONN.md#technical-details--receipts).

## Start with The Platonic Manifold

[Read the paper](site/public/papers/the-platonic-manifold.pdf) · [Explore the 400-sentence essay](https://coherence.greenloom.org/labs/the-platonic-manifold/) · [Inspect the formal registry](site/src/data/lean_foundation.json)

Can a map built from word counts help steer a frozen language model? The [flagship paper](https://coherence.greenloom.org/papers/the-platonic-manifold/) reports the measurement alongside controls that weaken the effect. The accompanying [Foundation](foundation/) release lets readers check exactly which mathematical steps have Lean proofs. The paper's 15 modules list 300 theorems and 209 registered nodes. Experimental performance is measured separately.

## Explore coherence folding

**Deployment hold on `df1494949`.** The [Fold-KV audit](docs/FOLD_RUNTIME.md) found three runtime defects affecting position scaling, rollback and model support. Keep extended context and rollback-sensitive workloads off this pin. In a separate exploratory test, adding Fold to linear RoPE saved cache space but failed to improve prediction loss over RoPE alone.

For local reproduction, read the [CPU instructions and limitations](docs/FOLD_RUNTIME.md#local-reproduction-only) (the private `llama.cpp-fold` fork is a standalone checkout unlisted from `.gitmodules`, pending public release).

## Contribute to the research

If you know what to change, open an issue or pull request in the repository that owns the work. See [how to submit a review, replication or correction](PAPER_PUBLISHING_PROTOCOL.md). To find a question or a collaborator, try a [Green Loom mission](https://github.com/orgs/project-89/projects/6). **`Foundation`** and **`platonic-manifolds`** are public now; the remaining leaf repositories are currently private (pending cleanup and individual public rollout). You can also take part in the [first public code review](https://github.com/project-89/green-loom/issues/1). No Green Loom registration is required.

## Choose Your Entry Point

| Audience | Repository / Track | Current Verified Scope (exact live counts in `site/src/data/*.json`) | License Layer |
|---|---|---|---|
| **Formal methods and physics** | **[Foundation](foundation/)** *(public)* | At `ed27b49b3` the [registry](site/src/data/lean_foundation.json) contains **3,919 registry nodes** across **626 `.lean` module files** (**555** carry registered nodes; **71** are zero-node modules): 3,918 proven `theorem` nodes and 1 assumed `Foundation.Rung1.K_BKT` `def` (0 `sorry`, 0 custom axioms). Five proven Rung-3 biology nodes (`LivingPeptideCliffordRotorsAndKineticAnnealing`) are in the registry but not included in the legacy Rung 0–2 subtotal (`3,545 + 2 + 367 = 3,914`). The 3,918 proven figure is a **registered-node count**, not total public Lean theorem/lemma declarations: it includes **907 nodes with nonempty `imports` metadata**; within those, **628** carry explicit metadata tags under the current case-insensitive matcher (**359** in `IMPORTED` ∪ `modelling-` ∪ `HYPOTHESIS`, **411** `SCOPE`, and **268** `MODEL`; exact case-sensitive matching gives **627** any-tag and **267** `MODEL` because one lowercase `model:` annotation matches case-insensitively; `SCOPE` and the conditional union are unchanged; tag groups overlap). Four registered Rung-2 nodes (three in Module 42, one `.rooted` bridge in Module 46) import `K_BKT` under the external `[H-STIFF]` hypothesis, so active 4D/5D physics does not completely bypass BKT. The historical `3,022` nodes / `532` files count (`9106e0eb4`) is archive-only. Papers [07A](foundation/papers/07a_living_5d_gauge_flavor_slabs/), [07B](foundation/papers/07b_living_4d_simplicial_gravity/), [07C](foundation/papers/07c_living_vacuum_cosmology_axion_leptogenesis/) and [07D](foundation/papers/07d_living_coupling_5d_hmc_anisotropy_unification/) exist as public candidate-physics editions with explicit limitations; Paper 07D supersedes earlier headline readings where they conflict (retires Witness-B; zero-Witness-B flat `N5=9` range `125.37–143.38` with `10.83%` uniform-CODATA systematics at ξ=17.66 (worst tested `12.33%/12.38%` at ξ=13.39); Pure4D peels to a Landau pole; `5.80` is a benchmark ρ4, not a derived Voronoi value); older 07/07A public values (`130.9–147.1`, Witness-B, Pure4D/Voronoi) are retained only as superseded historical readings. | Layer 1 |
| **Living Mind runtime** | `living-mind v0.34.0-dev` *(private · coming soon)* | Continuous-time organism with plastic coupling. Wave 34C found no improvement in returning-document perplexity. [Study status](RESEARCH_BOARD.md) | Layer 2 |
| **Runtime verification** | [coherence-core](https://github.com/project-89/coherence-core) *(private · coming soon)* | Partially verified shared runtime. The [integration track](RESEARCH_BOARD.md) records the Foundation dependency and CI gate. | Shared runtime |
| **Transformer tooling** | `coherence-llm v0.3.0` *(private · coming soon)* | Standalone Lohe Anatomy, Fold-KV, MonoidFoldCache and PortableVault toolkit. [Toolkit status](RESEARCH_BOARD.md) | Layer 1 |
| **Developmental dynamics** | [developmental-organism](https://github.com/project-89/developmental-organism) *(private · coming soon)* | Standalone research repository. DO-12 missed its registered primary endpoint. [Results and controls](RESEARCH_BOARD.md) | Layer 1 |
| **ZeroNN, Representation Geometry, Chemistry & BCI Physicists** | **[`platonic-manifolds/`](platonic-manifolds/)** *(public · `project-89/platonic-manifolds`)* · [ZeroNN overview](docs/ZERONN.md) | Reusable **`zero_nn v0.17.0`** library (`InfoNCE ≡ Nematic Lohe`, `50K` Coherence Capital & Procrustes gauge transport, historical count-hybrid gauge LM `73.81` sealed WT-103 PPL, `EXP-NEXT-12`–`21`), **Papers `00`–`08`, Paper 11 (preprint; R1/R2 NO-GO open), and `the_platonic_manifold`** (Paper 09 held), newer **Living ZeroNN** perturbation sensing & table-free blank-slate research (`PRELIMINARY / EXPLORATORY` on local `research/living-zeronn`), and the **Zero-NN Brain ↔ Language Manifold & 4D Chiral Gauge EEG suite** ([`experiments/zero_nn_eeg_manifold/README.md`](platonic-manifolds/experiments/zero_nn_eeg_manifold/README.md), [`papers/08_zero_nn_neural_language_manifold/`](platonic-manifolds/papers/08_zero_nn_neural_language_manifold/MANUSCRIPT.md): `Pilots A–L2`, `69` Lean theorems; source README archive scope `52` scripts / `45` JSON receipts, while the current experiments tree has `60` `.py` / `55` `.json` including later K6–K10/Paper 09 files and `44` audit Markdown files vs the source's `29` Cold Audits claim). The portal publishes three archived automated-model audit records for Paper 08 (Opus 5.5 R3, Neon R3, Neon Pilot L2 — conditional reviews with open P1s and no recorded reviewed-manuscript hash), so Paper 08's empirical blocks are `PRELIMINARY / EXPLORATORY` pending a hash-bound post-remediation closure audit, not `MEASURED (Audited)`; the source "AUDITED" wording is an AI-assisted model-review label, not independent human peer review. Paper 01's archived model-audit record is likewise an author-commissioned model review (Fable 5.2 R3 conditional + R4 PASS, plus Opus E6/E7 audits; no recorded reviewed-manuscript hash), not hash-bound `MEASURED (Audited)`; its empirical blocks are also `PRELIMINARY / EXPLORATORY`. `platonic-rotation` (Paper 00) and `pure-physics-low-ppl-text-geometry` have no public audit or preregistration record; Paper 00's reported `99.3%` is unresolved/unaudited (`PRELIMINARY / EXPLORATORY`), not `MEASURED (Audited)`. | `Apache-2.0` (code) · `CC-BY-4.0` (papers/audits) |
| **LLM Inference, Compression & `FoldCoreArchive` Engineers** | **`coherence-compression`** (`v0.2.0` · *private standalone, coming soon*) | Paired Transformer & Video-DiT dynamical anatomy; corrected `M7+M8` Fold-KV streaming virtual memory (the old “stock 6/9” was a pre-refactor unfold run mislabeled as stock; measured v12 stock and current v12 unfold both `9/9`, base26b `5/9`; M6 v12 checkpoint is INVALID; speed/RSS figures carry n=1/cell and contention caveats; M8 Gemma 90% SDEC is the `exact_full_kv` baseline, folded/probe arm 65%, archival 43.3× hot-VRAM / 100% S1N figures have no committed receipt, and Qwen3-30B-A3B k16 arm is missing); `64K` re-basing; `Gate 18` cross-tokenizer portable memory (`Qwen/Qwen3-8B` ↔ `deepseek-ai/DeepSeek-R1-Distill-Llama-8B`; `198/200` = `99.0%` Top-1 at `D=128`, **Test 1 held-out chunk-ID only** — Test 2 is a confirmed negative: exact full 16K 30/30 vs all 7 retrieval arms 0–5/30, native radar 0/30; post-hoc 100% appears only in `mid_hidden` whitened arms — `whitened_sqrt` at D=109/256 and `whitened_full` at D=256 — not in `m8_ir_key` or unwhitened arms; `20/20` Base→Chat `DeepSeek-V2-Lite` MLA transfer); `knife_edge` is an **unresolved 26-sample limited negative** (internal review rates the pipeline NOT USEFUL / probably defective, no g=1 control; not `FALSIFIED / RETIRED`); and **Pure-Physics Protocol 5 `FoldCoreArchive v0.2.2`** (`Exp 33`/`33B` locked 20-seed Dual-Family PASS). | `Apache-2.0` (code) · `CC-BY-4.0` (papers/audits) |
| **Neuroscience & Consciousness Researchers** | **`geometry-of-consciousness`** (`v0.6.0+` · *private standalone, coming soon*) | Falsifiable closed/curved/poised/self-modeling framework (`C1–C5`), active perturbational **`protocols-v0.9`** (synthetic calibration), blind `ds005620` EEG/TMS-EEG (port-null / F3-diagnostic), blind `ANPHY-Sleep` (N=12 curvature rescission only — clean result, not a positive F3 detection), blind `PRIOS` direct-cortex ECoG (`protocols-v0.8`), **`F3-passive-static` unresolved — not established as fired; not a closed negative** (B-01 port-null, B-07 inconclusive, B-08 cached single-seed; passive cohorts unresolved/locked), author-commissioned Opus 5.5 AI audit of `Pythia-410M` Arm B (not independent human peer review); no public portal audit record exists for GoC, so evidence tiers are `PROVEN (Lean 4)` / `PRELIMINARY / EXPLORATORY` / `HYPOTHESIS`; **27 Lean 4 theorems** (`GoCMeasurementInvarianceAndPoiseLaws.lean`). | `CC-BY-4.0` (papers/site/protocols) · `AGPL-3.0-only` (code) |
| **Local-Inference & Frontier Hardware Builders** | **[llama.cpp-fold](docs/FOLD_RUNTIME.md)** *(private standalone, coming soon)* · **`project-89/lohecore`** *(pending public receipts · private standalone)* | `llama.cpp-fold`: experimental GGUF runtime. Deployment hold on `df1494949` (extended context and token rollback; see [`docs/FOLD_RUNTIME.md`](docs/FOLD_RUNTIME.md), where 44-comparison/parity receipts are private/unverified). `lohecore`: status **unresolved / on-hold-pending-receipts** pending public gate receipts — only Gates 19C–19E have documented receipts; 19F/20B/23A/23B are pending/unverified (not verified holds); reported lessons were carried into `Gate 23B v2` FoldCore. | `MIT` (`llama.cpp-fold`) · `AGPL-3.0-only` + Dual License (`lohecore`) |

> **Honest epistemic boundaries:** Emergent gravity in `foundation/experiments/lattice_physics/` is a **Candidate Framework** — NOT "Solved Quantum Gravity" — keeping **Tier A** (classical acoustic/wave metamaterials), **Tier B** (real astrophysical data), **Tier C** (speculative vacuum nulls), and **Tier D** (retired ledger, including legacy `1/137.036` scalar-BKT and rigid periodic 4D crystals) strictly separated. See [`foundation/OPEN_PROBLEMS.md`](foundation/OPEN_PROBLEMS.md) for all open theoretical and empirical frontiers.
>
> **Review provenance:** `MEASURED (Audited)` is reserved for a reproducible measurement whose public audit record records a reviewed-manuscript hash matching the reviewed bytes and carries no unresolved blocker or conditional caveat. Historical model-qualified labels (Opus 5.5, Fable 5.2, Neon, “Cold Audits”) refer to internal/author-commissioned AI-assisted audits, not independent human peer review or journal acceptance. Paper 07's four “PRD/JHEP panels” were four internal `claude-fable-5-2` AI panel runs on the 172-pp version (published PDF 175 pp); `R3-Accept`/`Fable-Audited` labels are AI-review labels, not journal acceptance. Paper 00 (`platonic-rotation`) has no public audit or preregistration record; its reported `99.3%` is unresolved/unaudited (`PRELIMINARY / EXPLORATORY`), not `MEASURED (Audited)`. The portal publishes archived automated-model audit records for Paper 08 (Opus 5.5 R3, Neon R3, Neon Pilot L2 — conditional reviews with open P1 must-fix items and no recorded reviewed-manuscript hash) and Paper 01 (Fable 5.2 R3 conditional + R4 PASS, plus separate Opus E6 v4 and E7 conditional-pass records — no recorded reviewed-manuscript hash). These records document model-review history; they are not independent human peer review and cannot establish `MEASURED (Audited)` without a reviewed-manuscript hash bound to the reviewed bytes. Paper 08 is therefore presented as `PROVEN (Lean 4) · AI-ASSISTED MODEL AUDITS (NOT HUMAN PEER REVIEW; REVIEWED HASH NOT RECORDED) · PRELIMINARY / EXPLORATORY` (empirical blocks `PRELIMINARY / EXPLORATORY` pending a hash-bound post-remediation closure audit), and Paper 01 likewise keeps `PROVEN (Lean 4)` while its empirical blocks remain `PRELIMINARY / EXPLORATORY` rather than hash-bound measured. Papers 03–06 and the flagship likewise retain archived AI-assisted audit records whose reviewed hashes were not recorded in the source audit files and are shown without synthesized hash bindings. Independent human peer review requires a separate external record. See [`PAPER_PUBLISHING_PROTOCOL.md`](PAPER_PUBLISHING_PROTOCOL.md).

---

## Program Map, Portal & Governance

The [study guide](docs/README.md) groups the material by question. Use the directory below to look up a specific document.

| Document / Directory | Role |
|---|---|
| [`AGENTS.md`](AGENTS.md) & [`CLAUDE.md`](CLAUDE.md) | Ecosystem-wide agent handbook (core thesis, geometric canon, 6-tier epistemic standard, dynamic build token contract, submodule sync protocol) and thin harness pointer. |
| [`RUNGS_ARCHITECTURE.md`](RUNGS_ARCHITECTURE.md) | How the mathematical, physical and organism layers fit together. |
| [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md) | How to register a falsifiable question, preserve evidence and report negative findings. |
| [`RESEARCH_BOARD.md`](RESEARCH_BOARD.md) | Active projects, repository status, owners and open problems. |
| [`PAPER_PUBLISHING_PROTOCOL.md`](PAPER_PUBLISHING_PROTOCOL.md) | Paper metadata, reviewer-kind/audit provenance, interactive lessons and lab submissions. |
| [`PROGRAM_MAP.md`](PROGRAM_MAP.md) | Curated theorem → dynamical law → empirical gate → code lookup map; rows retain historical commit pins and live registry counts come from `site/src/data/lean_foundation.json`. |
| [`RESONANT_MIND_LADDER.md`](RESONANT_MIND_LADDER.md) | Plain-English, non-authoritative capability ladder mapping all 18 `LM-ARCH-V3` Living Mind organs across tracks (formal credit lives in `foundation/generated/program_status.md`). |
| [`site/`](site/) | Static, zero-CDN Netlify-ready **Coherence Lattice Explorable & Ecosystem Portal** (`netlify.toml`): **5-Act Guided Core Journey** (`/learn/`), **Mission & Values** (`/mission/`), **5 embedded zero-CDN flagship interactive labs** (`/labs/`), live synced **Lean 4 Explorer** (`/lean/explorer.html`), dynamically merged & auto-discovered **`/papers/` archive** (`18` manuscripts), Ecosystem Map (`/ecosystem/`), Demos (`/demos/`), Open Problems (`/contribute/`), and Agent Hub (`/agents/`, `/llms.txt`, `/llms-full.txt`, `/agents.txt`, `/.well-known/agent.json`). |
| [`CONVERGENCE_LEDGER.md`](CONVERGENCE_LEDGER.md) | Chronological cross-track convergence log (`CONV-001`–`CONV-027+`) tracking verified bridges across repositories. |
| [`CONTINUOUS_LANGUAGE_PLAN.md`](CONTINUOUS_LANGUAGE_PLAN.md) | Working master plan and phase log for pure-physics continuous language (`d453`–`d463` `LANGUAGE-3: PASS` → Phase 6 `LANGUAGE-4`). |
| [`NORTH_STAR_APPLICATIONS.md`](NORTH_STAR_APPLICATIONS.md) | Non-authoritative horizon-graded (`H0`–`H4`) frontier applications roadmap grounded in verified building blocks. |
| [Current launch checklist](OPEN_SOURCE_PUBLISHING_PLAN.md#current-launch) | Paper and proof release, site checks, direct contributions and Green Loom coordination. The publishing architecture and licensing plan follow the checklist. |
| [`STEWARDSHIP.md`](STEWARDSHIP.md) & [`CITATION.cff`](CITATION.cff) | Two-layer open-first licensing & Green Loom anti-enclosure stewardship policy, plus academic citation metadata. |

---

## Ecosystem Portal & Selective Workspace Checkout

Build, sync, check drift, or preview the static web portal from the public submodule checkouts and committed source snapshots (deploys on Netlify via [`site/netlify.toml`](site/netlify.toml), mirrored by root [`netlify.toml`](netlify.toml), and CI via [`.github/workflows/site.yml`](.github/workflows/site.yml), both running `npm run sync:auto`):

```bash
make install-hooks      # Enable staged path and credential checks in this clone
make hygiene-test       # Exercise the release checks in isolated repositories
npm ci --prefix site
npm ci --prefix site/qa
make init-platonic      # Public repos available now (platonic-manifolds + foundation). Snapshot builds can skip full init.
make site-sync          # Refresh available public checkouts; keep committed site/src/data/*.json snapshots for absent sources
make site-sync-live     # Maintainer-only: full live re-ingest (requires all four source checkouts)
make site-build         # Compile static portal + agent feeds into site/dist/ (zero external CDNs)
make site-test          # Run math, Lean integrity, paper-manifest, interactive-equation & leak tests
make site-check         # Warning-only check of submodule pins, live HEADs, and paper metadata
make site-check-strict  # Fail on snapshot drift (same strict check used by CI)
make site-all           # site-sync -> site-build -> site-test
make site-qa            # Run all QA tiers in Chrome with self-tests (incl. Poppler pdfinfo PDF checks)
make site-dev           # Serve no-cache local preview at http://127.0.0.1:8140/
```

> **Submodule-bump rule:** Whenever bumping a `foundation` or `platonic-manifolds` pin in this repository, run `make site-all` (and verify with `make site-check-strict`) and commit the refreshed `site/src/data/*.json` snapshots alongside the pin bump. For private standalone sources, update their staged edition records under `site/content/editions/`; `make site-check-strict` also checks the recorded paper revisions against `ecosystem_sync.json`. `npm run sync:auto` preserves committed snapshots whenever a source checkout is absent.

Use the `Makefile` targets to fetch the public submodules cleanly (`git clone --recurse-submodules` also works out of the box now — private leaf repositories are unlisted from `.gitmodules` while pending individual public release):

```bash
make init-all           # All public pinned submodules (foundation + platonic-manifolds)
make init-platonic      # platonic-manifolds + foundation
make init-theory        # foundation only
make init-fold          # prints the private llama.cpp-fold notice (no public gitlink)
make init-compression   # prints the private coherence-compression + llama.cpp-fold notice (no public gitlink)
make init-lohecore      # prints the pending-receipts private lohecore notice (no public gitlink)
```
