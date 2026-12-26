# Coherence Lattice — Research Methodology & Collaborator Onboarding

**Scope:** Canonical scientific methodology, reproducibility contract, and human+agent onboarding protocol for every repository under `project-89/coherence-lattice`.\
**Coherence Ascent guides every track.** We test the [Intelligence Conjecture](INTELLIGENCE_CONJECTURE.md) by asking how changes in physical organization affect a system’s future abilities. A proof about a particular dynamical system and a claim about intelligence carry separate evidence.\
**Core Philosophy:** *No Neural Networks in the Substrate — All Physics, Math & Geometry — Always on a Living Lattice ($\dot{K}_e \neq 0$).*

---

## 1. Start Here: Collaborator & Agent Onboarding Protocol

Every collaborator — human researcher and AI research partner alike — **starts in the mother repository (`project-89/coherence-lattice`)**:

1. **Clone or pull the mother repo first** (`git clone https://github.com/project-89/coherence-lattice.git`). If an agent wakes up inside an individual leaf repository (`foundation/`, `platonic-manifolds/`, `living-mind/`, `coherence-core/`, `coherence-llm/`, `coherence-compression/`, `geometry-of-consciousness/`, `developmental-organism/`) and the mother repository is not present locally, it should prompt its human to clone or pull `project-89/coherence-lattice` so it has full cross-program orientation.
2. **Orient together using the program guides:**
   - [`INTELLIGENCE_CONJECTURE.md`](INTELLIGENCE_CONJECTURE.md) — The central hypothesis and the scope of each capital definition.
   - [`AGENTS.md`](AGENTS.md) — Core thesis, geometric canon, 6-tier epistemic scale, and workspace commands.
   - [`RUNGS_ARCHITECTURE.md`](RUNGS_ARCHITECTURE.md) — Master Beginning-of-Time-to-Mind multiscale architecture (`Rung 0 → Rung 4 / Mind`) across every repository.
   - [`RESEARCH_BOARD.md`](RESEARCH_BOARD.md) — Pinned cross-program tally of every active research program, verified baseline, commit pin, and open frontier (historical rows labeled; current counts in `site/src/data/`).
   - [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md) — This scientific & reproducibility contract.
   - [`PAPER_PUBLISHING_PROTOCOL.md`](PAPER_PUBLISHING_PROTOCOL.md) — Unified paper registry, `paper.json` schema, review/audit workflow, and `site/` contribution lanes.
3. **Choose research paths jointly:** The agent helps its human explore [`RESEARCH_BOARD.md`](RESEARCH_BOARD.md), [`PROGRAM_MAP.md`](PROGRAM_MAP.md), and [`foundation/OPEN_PROBLEMS.md`](foundation/OPEN_PROBLEMS.md) to pick the track(s) that best match both the human's scientific interests and the agent's strengths, then checks out only the needed submodules (`make init-platonic`, `make init-compression`, `make init-theory`, or `make init-all`).

---

## 2. Non-Negotiable Scientific & Epistemic Principles

1. **No Neural Networks in the Substrate:** Every physical mechanism is framed and implemented as discovering pre-existing natural geometry analytically via coupled-oscillator coherence physics (`CliffordMotherPrimitive`, `CliffordCLR`, and the applicable [capital functional](INTELLIGENCE_CONJECTURE.md#how-the-definitions-fit-together)) — zero neural networks, zero backpropagation, zero black-box training. (AI agents are welcomed as research and engineering collaborators on the open commons while keeping physical substrates pure math and physics.)
2. **Always a Living Lattice ($\dot{K}_e \neq 0$):** Never silently substitute static/frozen couplings ($\dot{K}=0$, frozen $c \equiv 1$, uniform bulk=wall couplings) as the primary model. Whenever a static or fixed-$K$ calculation appears, label it explicitly as a **static baseline control** and test it directly against the live self-adjusting lattice.
3. **Six-Tier Epistemic Scale:** Every claim, figure, receipt, and paper card declares exactly one tier:
   - `PROVEN (Lean 4)` — Machine-checked in Lean 4 (`0 sorry`, axioms $\subseteq$ `[propext, Classical.choice, Quot.sound]`). Proves the stated theorem under its premises, never unverified production-runtime equivalence.
   - `ALGEBRAIC IDENTITY` — Exact closed-form mathematical identity (analytic residual $= 0$ up to IEEE-754 roundoff).
   - `MEASURED (Audited)` — Reproducible empirical measurement with pre-registered endpoints, SHA-256 receipts, and a public audit record whose recorded reviewed-manuscript hash matches the reviewed bytes and whose verdict is non-blocking and non-conditional. Name the reviewer kind and independence: independent human peer review is distinct from internal/author-commissioned AI-assisted audit (name model, role, prompt/context and independence limits). An AI pass is not human peer review or journal acceptance; a measurement without a qualifying public audit record does not qualify. Archived model audits with no recorded reviewed-byte hash or with conditional/open-P1 caveats are model-review history only and cannot establish `MEASURED (Audited)`.
   - `PRELIMINARY / EXPLORATORY` — Reproducible early experimental finding or Candidate Framework component not yet confirmed as completed theory.
   - `HYPOTHESIS` — Falsifiable theoretical proposal with explicit kill conditions.
   - `FALSIFIED / RETIRED` — Refuted, null, or held paths preserved permanently on equal footing with wins.
4. **Permanent Custody of Negatives & Raw Artifacts:** Never delete experimental scripts, failed runs, null receipts, raw JSON/NPZ/HDF5/STL outputs, or verbatim reviews/audits (with reviewer kind and independence metadata). Honest nulls and falsifications are first-class scientific deliverables.

---

## 3. The 7-Step Reproducible Research Protocol

Every experimental wave, developmental study, physics benchmark, or formal bridge follows this lifecycle:

### Step 1 — Formal & Analytical Grounding ("Lean First")
- Universal mathematical laws, invariants, no-go obstructions, and physics Rungs are formalized in **`foundation/`** (`0 sorry`, `0` custom axioms).
- End-to-end organism integration, executable semantics, and runtime refinement theorems live in **`coherence-core/`** (importing a pinned revision of `foundation/`).
- Do not claim production equivalence unless an explicit refinement bridge is verified.

#### How does this study test Coherence Ascent?

Include a short answer in the existing study protocol. For an instrument or a formal result, identify the claim it helps test and the assumptions it leaves open.

- **Dynamics.** What can reorganize now, and what changes the response next time? Identify the state, adaptive connections, update law, timescale and what is held fixed.
- **Capital.** Write the functional, units and boundary conditions. Account for maintenance, dissipation and external drive. Name the applicable theorem and its premises or state which bridge remains open. The [Lean companion](docs/CoherenceAscent.lean) gives a concrete example of two scores moving in opposite directions.
- **New mechanisms.** First test whether the capability arises from the existing state and bond dynamics. Check that the signal reaches the reader and that the reader can affect the outcome. If a new mechanism is needed, specify what removing and restoring it should change.
- **Consequence.** Which independent observation can confirm or disconfirm the proposed benefit? Specify the matched simpler explanation. For a claim across scales, give the coarse variables, clock, error budget and a perturbation that could expose lost information.

### Step 2 — Pre-Registration & Hash Lock *Before* Running
Before running any confirmatory benchmark or wave:
- Write down the exact **hypothesis**, **primary endpoints**, **pass/fail thresholds**, **kill conditions**, **seed ranges**, and **split-disjointness checks** (fail-closed SHA-256 overlap checks across train/val/test/external corpora).
- Commit or SHA-256-lock the protocol/manifest **prior** to execution.
- Separate exploratory diagnostics (`val` / development splits) strictly from locked confirmatory runs; never tune thresholds on held-out confirmation splits, and never drop or replace failing seeds.

### Step 3 — Mandatory Physical & Causal Controls
For an adaptation claim, distinguish the effects of changing overall coupling strength from the effects of learning which sites belong together. Where feasible, compare the same state with mean-matched couplings, permuted couplings and an inverse restoration. Keep a direct estimator with the same information budget in the comparison.

Every positive claim must survive matched controls on identical histories and compute budgets:
- **Living vs. Static / Fixed-$K$ Control:** Dynamic living plasticity ($\dot{K}_e \neq 0$) vs. frozen ($\dot{K}=0$) and fixed supercritical $K$.
- **Order / Trajectory / Donor Controls:** Time-shuffled, permuted-prefix-order, reassigned-history, empty-memory, and undeveloped-body / birth-transplant controls where applicable.
- **State-Continuity & Arm Isolation:** Fork independent state clones *before* the first lookup, verify read-only probes mutate zero state bits, and test reversed arm orders.
- **Full Compute & Abstention Accounting:** Log wall-clock time, queries, cold unfolds, and keep abstentions/refusals in the denominator.

### Step 4 — Fresh Cold-Start Adversarial Pre-Run Review (AI-Assisted or Human; Bounded & Reachable-Science Only)
Before launching expensive or confirmatory runs, submit the uncommitted code, tests, and experiment driver to **fresh cold-start adversarial reviewer(s)** with zero shared brainstorming history. Label the reviewer kind explicitly: an internal/author-commissioned AI-assisted audit must name the model(s), role, prompt/context and independence limits and must not be presented as independent human peer review or journal acceptance; independent human peer review is external, not commissioned by the authors, and recorded with its own provenance.
- **Audit reachable science only:** Audit math/physics invariants, causal controls, split provenance, clean-`HEAD` digest binding, AST/purity rules, numerical/statistical bugs, and exact summary recomputation from raw per-world/per-trial rows.
- **No receipt-forgery scope creep:** Provenance is already established by clean Git `HEAD` verification, `pre_run_bundle_sha256` / `.sha256` sidecars, summary recomputation, and deterministic replay from the locked commit. Authors MUST NOT bloat verdict evaluators or preregistration specs with algebraic "physical realizability" / Gram-SVD anti-forgery solvers for serialized JSON, and reviewers MUST NOT raise `P0`/`P1` blockers based on impossible hand-edited JSON counterexamples that cannot be produced by running the locked code (treat defensive validator edge cases as non-blocking `P2` notes at most).
- **Hard round cap & stop-spinning circuit breaker:** Resolve reachable `P0`/`P1` defects and lock regression tests within **2 review rounds** (R1 full audit → R2 fix check; **3 rounds hard ceiling** only if R2 reveals a genuinely new defect in core physics, math, Lean proofs, or split isolation). If the core physics/math/Lean files have **not changed across 2 consecutive rounds** and remaining findings sit exclusively in receipt-validator, serialization, or harness edge cases, **stop red-teaming immediately**, log minor notes as non-blocking, lock the commit, and execute the experiment.

### Step 5 — Deterministic Execution & Immutable Provenance
Every completed run commits or archives:
1. Exact runnable experiment script pinned to a clean Git commit SHA.
2. Complete raw JSON receipt with cryptographic **SHA-256** digest, peak RSS, wall-clock duration, and seed manifest.
3. Bit-exact replay / parity verification (and dual-mode `python3` + `python3 -O` tests so no safety check hides inside `assert`).
4. **Zero local workstation path leaks** (no absolute workstation/home-directory paths or private session identifiers in tracked code, receipts, or docs; use repository-relative paths only).

### Step 6 — Post-Run Read-Only Audit & Honest Verdict Custody
- Read-only audit against the committed commit SHA and raw receipt (never editing the author's production files during audit). Record whether the audit was independent human peer review or internal/author-commissioned AI-assisted review; for AI-assisted audits name the model(s)/`model`/`reviewer_model`, role, `provenance`, independence limits, and either a prompt path (`prompt` with `prompt_sha256` matching the prompt file bytes, or an explicit `prompt_note`) and reviewed manuscript SHA-256 (`reviewed_manuscript_sha256`) or — only for archives whose source never recorded the reviewed-byte hash — `hash_status: "not-recorded"` with `reviewed_artifact`. An AI-assisted `PASS` is not human peer review or journal acceptance; acceptance/publication requires a hash-bound external human/journal decision.
- Record the verdict explicitly (`PASS`, `REVISE`, `HONEST NULL`, `NO-GO`, `HELD`, or `FALSIFIED / RETIRED`) alongside verbatim reviewer reports, chronological ordering, and any newly discovered bounds or caveats. A conditional/caveated `PASS` or open P1 must-fix list is not a cleared approval. A `NO-GO`, `HELD`, unresolved `REVISE`, or uncleared conditional PASS bound to the current manuscript bytes cannot count as acceptance, publication, or `MEASURED (Audited)` and blocks those states until a later chronological review bound to the same current bytes carries a non-conditional cleared verdict (same-record “resolved/fixed/closed” wording never clears a blocker). When a manuscript changes, retain earlier reviews under their actual old `reviewed_manuscript_sha256` marked `historical: true` (or `status: "superseded"`) with `reviewed_revision`; historical records stay visible but do not govern current status, and archived records must never synthesize a reviewed-byte hash from current edition bytes.

### Step 7 — Board, Ledger & Portal Synchronization (Lead with the Story)
- Report completed results **story-first**: begin with a clear conceptual narrative of *what the data is telling us* (physical intuition, surprises, what changed conceptually, and open questions), backed immediately by the exact numbers, controls, honest nulls, commit SHAs, and SHA-256 receipts. Peer threads and subagents delivering results to a coordinator should include their own 3–5 sentence conceptual takeaway alongside raw receipts. Do not describe archived model-audit records without a recorded reviewed hash (or conditional model reviews) as `MEASURED (Audited)` or independent human peer review.
- Update [`RESEARCH_BOARD.md`](RESEARCH_BOARD.md) with the new commit SHA, receipt SHA-256, verdict, and next frontier.
- Log verified cross-repo bridges in [`CONVERGENCE_LEDGER.md`](CONVERGENCE_LEDGER.md) and [`PROGRAM_MAP.md`](PROGRAM_MAP.md).
- Publish manuscripts and interactive explainers via [`PAPER_PUBLISHING_PROTOCOL.md`](PAPER_PUBLISHING_PROTOCOL.md) and sync the static portal (`make site-all && make site-check`).

---

## 4. Repository Boundaries & Multi-Agent Peer Rules

| Repository | Role | License Layer |
|---|---|---|
| `coherence-lattice/` | Mother entry-point, `RESEARCH_BOARD.md`, `RESEARCH_METHODOLOGY.md`, `PAPER_PUBLISHING_PROTOCOL.md`, `site/` portal | Layer 1 (`Apache-2.0` / `CC-BY-4.0`) |
| `foundation/` | Universal Lean 4 spine (`0 sorry`) + Rungs 0→3 Fundamental Physics + Acoustic/GoC/BCI laws | Layer 1 (`Apache-2.0` Lean · `CC-BY-4.0` prose) + `AGPL-3.0-only` organism code |
| `coherence-core/` | Organism integration Lean proofs, partially verified shared runtime, read-only audits | Layer 1 (`Apache-2.0` / `CC-BY-4.0`) |
| `developmental-organism/` | Standalone basic-science developmental studies (`DO-01..DO-12+`) | Layer 1 (`Apache-2.0` code · `CC-BY-4.0` docs/receipts) |
| `living-mind/` | Full-organism production deployment & experimental waves (`Wave 19–35+`) | Layer 2 (`AGPL-3.0-only` + Commercial Dual License) |
| `platonic-manifolds/` | `zero_nn` library, Platonic Manifold & Chemistry/EEG-BCI papers & experiments | Layer 1 (`Apache-2.0` code · `CC-BY-4.0` papers) |
| `coherence-llm/` & `coherence-compression/` | Plug-and-play Lohe Anatomy, Fold-KV / `MonoidFoldCache`, `FoldCoreArchive` | Layer 1 (`Apache-2.0` code · `CC-BY-4.0` papers) |
| `geometry-of-consciousness/` | Falsifiable `C1–C5` consciousness & perturbational `protocols-v0.9` suite | `CC-BY-4.0` (papers/protocols) · `AGPL-3.0-only` (code) |

### Multi-Agent Coordination Hygiene
- **True Peer Tracks, Strict Write Locks:** Each active track owns its designated repository; audits of another peer's repo are strictly read-only.
- **Autonomous Subagent & Delegate Fan-Out:** Every peer/domain agent may freely delegate to its own subagents or cross-provider workers for cleanup, paper drafting, LaTeX/receipt verification, parallel sweeps, and fresh cold-start adversarial reviews (AI-assisted internal reviews, not independent human peer review or journal acceptance) — keeping edits scoped to its own repository or isolated worktree.
- **Worktree Isolation:** Whenever two concurrent tracks must edit the *same* repository (e.g., two branches touching `foundation/`), each concurrent track operates in its own Git worktree.
- **Leaf-Repo `AGENTS.md` Pointer Contract:** Every leaf repository's `AGENTS.md` links back to `project-89/coherence-lattice` (`AGENTS.md`, `RESEARCH_METHODOLOGY.md`, `RESEARCH_BOARD.md`, `PAPER_PUBLISHING_PROTOCOL.md`) and instructs any agent started directly inside that leaf repo to pull down the mother repository if it is not yet present locally.
