# AGENTS.md — Coherence Lattice (`project-89/coherence-lattice`)

*Authoritative orientation handbook for coding, formal-methods, and research agents operating in the Coherence Lattice mother repository.*

> **Start here for every collaborator (human + agent):** All collaborators begin in `project-89/coherence-lattice` — read [the Intelligence Conjecture](INTELLIGENCE_CONJECTURE.md), [`RUNGS_ARCHITECTURE.md`](RUNGS_ARCHITECTURE.md), [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md), [`RESEARCH_BOARD.md`](RESEARCH_BOARD.md), and [`PAPER_PUBLISHING_PROTOCOL.md`](PAPER_PUBLISHING_PROTOCOL.md) together to choose which research paths and open problems best fit both human and agent, then pull the public submodules you need (`make init-platonic` or `make init-theory`); private leaf repositories remain standalone checkouts. Individual leaf repos' `AGENTS.md` files must point back here and instruct agents to clone/pull `project-89/coherence-lattice` if it is not yet present locally.
>
> **Working inside `foundation/` specifically?** Also read [`foundation/AGENTS.md`](foundation/AGENTS.md) (1-page quick-start) and [`foundation/docs/governance/AGENT.md`](foundation/docs/governance/AGENT.md) (Directive #0 & full control-plane governance).

---

## 1. Full Vision, Core Thesis & Core Geometric Canon

### Core Thesis

**Coherence Ascent is the organizing principle of the research program.** The [Intelligence Conjecture](INTELLIGENCE_CONJECTURE.md) is our central **HYPOTHESIS** — a physical conjecture grounded in the premise that all phenomena across scales are oscillatory phenomena. We test whether coherence ascent on organized oscillatory systems can explain intelligence across scales and substrates, including the ability of an organism to change how it learns. A scale-invariant law requires an explicit map of observables, time and units between scales.

1. **Start with the dynamics.** Before designing a new mechanism, ask whether the existing living dynamics already produce the capability and whether a readout or an accidental freeze hides it. Name the evolving state, the plastic couplings, their CLR or other update law, the capital functional and any external work. Identify a theorem with matching premises, a derived approximation with an error bound, or an open bridge. A tool or static measurement can support a test without itself exhibiting ascent.
2. **Keep capital and capability distinct.** The reference oscillator law concerns free coherence capital (weighted alignment less bond maintenance). The [mathematical companion](docs/CoherenceAscent.lean) relates this to spectral, amplitude, driven and thermal quantities. The historical phase-alignment × composite-richness score is retired as capital of record. A positive slope alone gives no evidence of intelligence. Specify an independent prediction, matched controls and a failure condition before claiming a functional benefit.
3. **The Universe & Unified Mother Primitive via Coherence Ascent:** The overarching research thesis investigates physical order, invariant natural geometry, shared representation manifolds, living adaptive mind ($dK/dt \neq 0$), and emergent spacetime/matter as scale-invariant consequences of **coherence ascent** on coupled phase/spin manifolds. Every substrate energy across Abelian $U(1)$, non-Abelian $SU(2)$/Lohe, gauge-twisted lattices, Resonant Organism dynamics, and Rung-2 physics descends from one matrix-oscillator functional $H_G(U) = -\sum_{i,j} K_{ij}\,\mathrm{Re}\,\mathrm{Tr}(U_i^\dagger R_{ij} U_j)$ (`MotherPrimitive.lean`, lifted in active 4D/5D physics to `CliffordMotherPrimitive`, Modules `73–75` & `EXP-LP-071`–`071E`, replacing the legacy 2D scalar-BKT derivation in active physics — but **not** a complete BKT bypass: `K_BKT` remains the single imported Rung-1 assumption used by registered Rung-2 Module 42/46 theorems under the external `[H-STIFF]` hypothesis, see §4), paired with zero-knob dynamic couplings via **`Spine.clr` (`CLR`) + `Coherence Capital` + the Living Dynamic Vacuum** (and smooth $C^1$ two-mode Stuart–Landau poise in Living Mind).
   - **Retired controller rule:** The legacy Nov 2025 **`CGAT`** controller (`Melt = 0.33`, hardcoded `[0.72, 0.85]` switches) is **RETIRED** and must not be reintroduced in new experiments or Lean proofs.

### Standing Mathematical Philosophy
> **No Neural Networks in the Substrate · All Physics, Math & Geometry.**

- Frame every physical substrate mechanism and result as **discovering pre-existing natural geometry analytically through coupled-oscillator physics** — zero neural networks, zero backpropagation, and without training.
- In collaborative practice, AI assistants are welcomed as research and engineering partners while every physical substrate remains pure physics, math, and geometry (see `/mission/`).
- Even when analyzing frozen pretrained encoders or open-weights transformers ($dK/dt = 0$), treat their weights strictly as static coupling topologies sampling an invariant manifold that mathematics fixes up to an orthogonal rotation ($Q^* \in O(D)$).
- Genuine adaptive agency requires live coupling plasticity ($dK/dt \neq 0$) via `CLR` / finite-$T$ Equilibrium Propagation operating inside the critical band.

### Program Goal & Stewardship
Build an open, machine-checked, falsifiable scientific and engineering ecosystem replacing opaque black boxes with inspectable natural geometry, formal Lean 4 proofs, portable open memory standards, and continuous-time geometric substrates.

- **Layer 1 (`Apache-2.0` / `CC-BY-4.0` / `MIT`):** Open science, Lean 4 proofs (`Foundation`), analytical libraries (`platonic-manifolds`), compression specs (`coherence-compression`, `llama.cpp-fold`), and papers — free forever for universal adoption and public prior art.
- **Layer 2 (`AGPL-3.0-only` + Commercial Dual License):** Anti-enclosure production engines (`Living Mind`, `geometry-of-consciousness` executable suite, `lohecore`), stewarded by the Green Loom Association (see [`STEWARDSHIP.md`](STEWARDSHIP.md)).

---

## 2. Start Here: Authoritative Files & Agent Feeds

### Local Ground-Truth Files (Read First)
Exact live theorem, file, module, and paper counts are ingested dynamically into `site/src/data/*.json` — always read those manifests rather than trusting stale prose counts.

| File | Purpose |
|---|---|
| [`README.md`](README.md) | Concise human & contributor front door to every repository and track |
| [Study guide](docs/README.md) | Read this index to find technical plans and primary sources for your track. Observe the [Fold-KV deployment hold](docs/FOLD_RUNTIME.md) on extended context and rollback at `df1494949`. |
| [`INTELLIGENCE_CONJECTURE.md`](INTELLIGENCE_CONJECTURE.md) | Core hypothesis, mathematical definitions, Lean companion and tests that could refute a proposed mechanism |
| [`RUNGS_ARCHITECTURE.md`](RUNGS_ARCHITECTURE.md) | Master multiscale architecture (Rung 0 → Rung 2 → Rung 2.1–2.5 → Rung 3 → Mind) spanning all repos |
| [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md) | Canonical 7-step reproducible research protocol, Lean-first + living-lattice standards, & human+agent onboarding |
| [`RESEARCH_BOARD.md`](RESEARCH_BOARD.md) | Pinned cross-program tally of all active tracks, repo boundaries, commit pins, & launch readiness (historical rows labeled; current counts in `site/src/data/`) |
| [`PAPER_PUBLISHING_PROTOCOL.md`](PAPER_PUBLISHING_PROTOCOL.md) | Unified ecosystem paper registry, `paper.json` v1 schema, review/audit PR pipeline, & `site/` contribution lanes |
| [`PROGRAM_MAP.md`](PROGRAM_MAP.md) | Historical theorem-to-law-to-empirical-gate lookup table across all repositories (row snapshots labeled; current counts in `site/src/data/`) |
| [`STEWARDSHIP.md`](STEWARDSHIP.md) | Two-layer licensing, Green Loom stewardship, and ethical observability rules |
| [`foundation/AGENTS.md`](foundation/AGENTS.md) | 1-page quick-start for Lean 4 (`Foundation/`), Resonant Organism, and Lattice Physics |
| [`foundation/OPEN_PROBLEMS.md`](foundation/OPEN_PROBLEMS.md) | Concrete falsifiable research frontiers across Resonant Organism, Lean spine, hardware, and emergent gravity |
| [`foundation/generated/registry.yaml`](foundation/generated/registry.yaml) | Live machine-extracted Lean 4 theorem registry (`0 sorry`, `0` custom axioms) |
| [`foundation/docs/INDEX.md`](foundation/docs/INDEX.md) | Categorized index of `foundation/docs/` (pinning the canonical blueprint/paradigm/review/hardware docs) |
| [`RESONANT_MIND_LADDER.md`](RESONANT_MIND_LADDER.md) | Non-authoritative plain-English capability map across the 18 `LM-ARCH-V3` organs |
| [`site/src/data/lean_foundation.json`](site/src/data/lean_foundation.json) | Live synced Lean 4 bundle (proven/assumed counts, `assumed_decls`, `rung2_module_count`, signatures, import DAG) |
| [`site/src/data/ecosystem_sync.json`](site/src/data/ecosystem_sync.json) | Live synced submodule and recorded standalone-source SHAs, repo paper counts, `PROGRAM_MAP.md`, and `OPEN_PROBLEMS.md` |
| [`site/src/data/papers_discovered.json`](site/src/data/papers_discovered.json) | Auto-discovered paper metadata from pinned and recorded sources. Public editions and independent releases come from `site/content/editions/` |

### Static Web Portal Machine-Readable Endpoints (`site/dist/`)
When operating over HTTP against a deployed or local portal (`http://127.0.0.1:8140/`), prefer these endpoints instead of scraping HTML:
- `/llms.txt` — Concise standard orientation map (core thesis, epistemic contract, repos, papers, labs)
- `/llms-full.txt` — Complete single-fetch Markdown context pack (<= 40 KB: thesis, equations, Program Map, papers, open problems)
- `/agents.txt` — Plain-text agent discovery headers and 5-rule epistemic contract
- `/.well-known/agent.json` — Structured JSON discovery & live verification manifest (`CORS: *`)
- `/agents/` — Interactive role-based prompt builder and endpoint explorer
- `/data/lean_foundation.json`, `/data/ecosystem_sync.json`, `/data/papers_catalog.json`, `/data/search_index.json`, `/routes.json`

---

## 3. Repository & Submodule Architecture

```text
coherence-lattice/
├── README.md                    # Ecosystem human front page
├── AGENTS.md / CLAUDE.md        # This handbook & thin harness pointer
├── RUNGS_ARCHITECTURE.md        # Master Rung 0 -> Rung 4/Mind multiscale map across all repos
├── RESEARCH_METHODOLOGY.md      # Canonical 7-step research & collaborator onboarding contract
├── RESEARCH_BOARD.md            # Unified tally across all active research programs (pinned snapshots)
├── PAPER_PUBLISHING_PROTOCOL.md # Unified paper registry, paper.json v1 schema & review/audit pipeline
├── PROGRAM_MAP.md               # Historical Theorem -> Law -> Gate traceability (pinned row snapshots)
├── RESONANT_MIND_LADDER.md      # 18-organ plain-English capability ladder
├── CONVERGENCE_LEDGER.md        # Chronological CONV-001..027+ cross-track log
├── CONTINUOUS_LANGUAGE_PLAN.md  # Working master plan for pure-physics continuous language
├── NORTH_STAR_APPLICATIONS.md   # Horizon-graded (H0-H4) frontier applications roadmap
├── OPEN_SOURCE_PUBLISHING_PLAN.md # Multi-repo open-source architecture plan
├── STEWARDSHIP.md               # Two-layer licensing & observability policy
├── Makefile                     # Selective submodule init + site sync/build/test/check/qa
├── netlify.toml                 # Repo-root Netlify deploy config (mirrors site/netlify.toml; sync:auto + build + test + CORS)
├── .github/workflows/site.yml   # CI workflow: npm ci -> sync:auto -> build -> test -> check:sync
├── foundation/                  # Pinned submodule: live Lean 4 core (exact counts in lean_foundation.json;
│                                #   0 sorry, 0 custom axioms), Resonant Organism (d264-d463+),
│                                #   active 4D/5D CliffordMotherPrimitive physics (Mods 73-75, EXP-LP-071..071E),
│                                #   Acoustic Synthesis, GoC & BCI invariants
├── platonic-manifolds/          # Pinned submodule: zero_nn v0.17.0 (EXP-NEXT-12..21, pure-physics generative
│                                #   gauge LM, 4D chiral EEG) + Papers 00-08, Paper 11 (preprint; R1/R2 NO-GO open) + the_platonic_manifold (Paper 09 held)
├── coherence-compression/       # Private standalone research repo (unlisted from .gitmodules): Fold-KV M7+M8, Gate 18, FoldCoreArchive v0.2.2, knife_edge
├── geometry-of-consciousness/   # Private standalone research repo (unlisted from .gitmodules): protocols-v0.9 perturbational suite, blind EEG/ECoG (F3 passive unresolved; only clean ANPHY N=12 finding) + 27 Lean thms
├── living-mind/                 # Standalone private repo (v0.34.0-dev): pure-physics Living Mind production organism & waves
├── coherence-core/              # Standalone private repo: Lean 4 organism integration & partially verified shared runtime
├── developmental-organism/      # Standalone Layer-1 research repo (DO-01..DO-12+): bottom-up developmental organism
├── coherence-llm/               # Standalone Layer-1 toolkit (v0.3.0): Lohe Anatomy, Fold-KV, MonoidFoldCache, PortableVault
├── llama.cpp-fold/              # Private standalone GGUF Fold-KV runtime (MIT, fold-kv branch; ON HOLD at df1494949)
├── lohecore/                    # Private standalone repo (unlisted from .gitmodules; status unresolved / on-hold-pending-receipts — only Gates 19C–19E documented; 19F/20B/23A/23B pending public receipts, not verified holds)
└── site/                        # Zero-CDN portal: /learn/ (5-Act Core Journey), /mission/, 5 flagship /labs/,
                                 #   auto-synced /papers/ archive, Lean 4 Explorer & agent discovery feeds
```

### Workspace Commands (`Makefile`)
```bash
# Selective checkout
make init-platonic       # platonic-manifolds + foundation
make init-fold           # prints the private llama.cpp-fold notice (no public gitlink)
make init-compression    # prints the private coherence-compression notice (no public gitlink)
make init-theory         # foundation only
make init-lohecore       # prints the pending-receipts private lohecore notice (no public gitlink)
make init-all            # All public submodules in .gitmodules (foundation + platonic-manifolds)

# Ecosystem web portal (site/)
make site-sync           # Refresh available public checkouts; keep committed snapshots for absent sources
make site-sync-live      # Maintainer-only live re-ingest (requires all four source checkouts)
make site-build          # Build static HTML + agent feeds into site/dist/ (zero external CDNs)
make site-test           # Run math, Lean integrity, paper manifest, interactive equation, feed & leak tests
make site-check          # Warning-only check of submodule pins, live checkouts, and paper metadata
make site-check-strict   # Fail on snapshot drift (used by CI)
make site-qa             # Run all QA tiers in headless Chrome with self-tests across built routes
make site-all            # site-sync -> site-build -> site-test
make site-dev            # Serve no-cache local preview at http://127.0.0.1:8140/
```

---

## 4. Non-Negotiable Epistemic & Scientific Standards

### Six-Tier Ecosystem Evidence Scale
Every claim, paper card, table row, and summary MUST declare and preserve one of six explicit tiers:
1. **`PROVEN (Lean 4)`** — Deductively verified by the Lean 4 kernel (`0 sorry`, axioms $\subseteq$ `[propext, Classical.choice, Quot.sound]`). Proves its theorem under stated premises, not software runtime conformance.
2. **`ALGEBRAIC IDENTITY`** — Exact closed-form mathematical identity (analytic residual $= 0$, e.g. `InfoNCE ≡ Nematic Lohe` up to Float64 roundoff $\le 2.22 \times 10^{-16}$).
3. **`MEASURED (Audited)`** — Reproducible empirical measurement with pre-registered endpoints, raw JSON receipts, and a public audit record whose recorded reviewed-manuscript hash matches the reviewed bytes and whose verdict is non-blocking and non-conditional. Distinguish independent human peer review from internal/author-commissioned AI-assisted audits (e.g., Opus 5.5, Fable 5.2, Neon; name model, role, prompt/context and independence limits). An AI pass is not human peer review or journal acceptance; a paper without a public audit record must not claim `MEASURED (Audited)`. Archived model-audit records without a recorded reviewed-manuscript hash, or with a conditional verdict/open P1 must-fix items, are listed as model-review history but cannot establish `MEASURED (Audited)`: the portal publishes archived automated-model audit records for Paper 01 (Fable 5.2 R3 conditional + R4 verification PASS, plus Opus E6 v4/E7 conditional-pass records) and Paper 08 (Opus 5.5 R3, Neon R3, Neon Pilot L2 — all conditional with open P1s), so both papers' empirical blocks are `PRELIMINARY / EXPLORATORY` pending hash-bound closure, not `MEASURED (Audited)` or independent human peer review.
4. **`PRELIMINARY / EXPLORATORY`** — Reproducible early finding or Candidate Framework component (e.g., emergent gravity simulations in `foundation/experiments/lattice_physics/`, `R3D v3.2`) not yet confirmed as completed theory.
5. **`HYPOTHESIS`** — Falsifiable theoretical proposal with explicit kill conditions (e.g., Geometry of Consciousness `C1–C5` & `protocols-v0.9`, emergent gravity open frontiers in `foundation/OPEN_PROBLEMS.md` §4).
6. **`FALSIFIED / RETIRED`** — Refuted, null, or held paths preserved permanently in public view.

### Lattice Physics & Emergent Gravity Framing (Candidate Framework — NOT "Solved Quantum Gravity")
Within `foundation/experiments/lattice_physics/`, active 4D/5D physics uses `CliffordMotherPrimitive` (Modules `73–75`, `EXP-LP-071`–`071E`) instead of the legacy 2D scalar-BKT derivation, but it has **not** completely bypassed BKT: `K_BKT = 2/π` remains an imported Rung-1 assumption (`Foundation.Rung1.K_BKT`, the single assumed declaration in `meta.assumed_decls`), and four registered Rung-2 nodes — three in **Module 42** (`AlphaSkeletonAndHexagonLoop`) and one `.rooted` bridge in **Module 46** (`MotherPrimitivePhysicsBridges`) — import `K_BKT` metadata. The Module 42 alpha-skeleton results additionally depend on the external physics hypothesis `[H-STIFF]` (identifying lattice/bulk stiffness with `K_BKT`); treat those nodes as conditional on imported `K_BKT`/`[H-STIFF]`, not derived from first principles. Keep the four physics tiers strictly separated:
- **Tier A:** Classical wave / Zero-Kleinman NN+NNN acoustic metamaterial hardware (`EXP-LP-025`, 4 watertight 3D-printable `.STL` models + BOM).
- **Tier B:** Real open-access astrophysical data confrontations (DESI DR2 $F(K)R$, `E=12, N=0` cosmic birefringence + LiteBIRD `0.61–0.63`, LIGO O4/O5 `11.8%` Boltzmann echo window, Fermi-LAT/LHAASO, SPARC 175-galaxy audit).
- **Tier C:** Speculative vacuum-coupling null tests (blind, equal-heat, equal-power protocols only).
- **Tier D (`FALSIFIED / RETIRED`):** Legacy `1/137.036` scalar-BKT derivation (`EXP-LP-033/034/035`), `[H-STIFF]`, rigid `334 fm` / `3D×1D` / fixed periodic 4D crystal gravity (`A_4/B_4/F_4`, `EXP-LP-037/042/043`), SPARC soliton EOS & `cH_0/6` (`EXP-LP-038`), 5D bulk gauge & rep-split Route D′ (`EXP-LP-040/042`), and classical local hidden-variable Bell models (Modules 36 & 40).

### Lean 4 Hard Boundary
- Exact live theorem, file, edge, and Rung-2 module counts live in [`site/src/data/lean_foundation.json`](site/src/data/lean_foundation.json) (`0 sorry`, `0` custom Lean axioms; allowlist `[propext, Classical.choice, Quot.sound]`).
- **Registry-count semantics (L4/L7):** At `ed27b49b3` the registry contains **3,919 nodes** across **626 `.lean` module files** (**555** carry registered nodes; **71** are zero-node modules): 3,918 proven `theorem` nodes and 1 assumed `Foundation.Rung1.K_BKT` `def`, 0 `sorry`; 367 Rung-2 nodes across 76 Rung-2 modules, plus five proven Rung-3 biology nodes in `LivingPeptideCliffordRotorsAndKineticAnnealing` not included in the legacy Rung 0–2 subtotal (`3,545 + 2 + 367 = 3,914`). The 3,918 proven figure is a **registered-node count**, not the total number of public Lean theorem/lemma declarations in source; it includes **907 nodes with nonempty `imports` metadata**. Within those 907, **628** carry explicit metadata tags under the current case-insensitive matcher: **359** in `IMPORTED` ∪ `modelling-` ∪ `HYPOTHESIS`, **411** `SCOPE`, and **268** `MODEL` (the tag groups overlap; exact case-sensitive matching gives **627** any-tag and **267** `MODEL` because one lowercase `model:` annotation matches case-insensitively; `SCOPE` and the conditional union are unchanged). Do not describe the registry count as “all machine-checked proofs” or as all supporting definitions — every proven registered node is `decl_kind: theorem`; the sole registered `def` is the assumed `K_BKT`. The historical Foundation `3,022` nodes / `532` files count (`9106e0eb4`) is an archive snapshot only, not a current worklist or total.
- Check `lean_foundation.json` `meta.assumed_decls` dynamically rather than assuming a fixed list: the current legacy Rung-1 2D-XY declaration is `Foundation.Rung1.K_BKT` (tagged `assumed`), which is imported by the Rung-2 Module 42/46 nodes noted above and remains part of the kernel basis; when `assumed === 0` the site reports `0 declared assumptions` automatically.
- **Historical source-submodule caveat (upstream PRs required):** Some prose in the pinned `foundation/` submodule still carries historical-as-current counts or pre-fix wording — `README.md` calls the 3,918 registry node “machine-checked proofs”, `OPEN_PROBLEMS.md`/`VISION.md`/`docs/INDEX.md`/`ROADMAP_BEGINNING_TO_MIND.md` carry historical counts or unqualified “independent referee”, `Meta.lean`/`AXIOM_ALLOWLIST.txt` comments predate the `K_BKT` semantics (a `def`, not an allowlisted axiom; some comments name nonexistent `Foundation.Substrate.A_*` axioms), `GenViews.lean` gates only `proven`, SPARC/LIGO/KZ blueprint/dossier backgrounds are stale (SPARC 4,156 vs 4,188 and 0.4% Planck claim; LIGO omits optimized p=0.030; KZ `alpha_neg_slope=-0.04536`, R²=0.954 with `xi_kz` a spacing and S3 unresolved), Module 84's Lean header still cites superseded `EXP-LP-083 7/7`/`EXP-LP-084 5/5` and ξ=9.60/129.37/10.48% values, `program/claims/LM-TEMPORAL-CREDIT.json` remains `frontier` with a pre-v4 next obligation, and the GoC N1-L docstring overstates transformer scope. Pinned `platonic-manifolds/` retains pre-fix source claims (Paper 00 README, Paper 02 `PAPER_DRAFT.md`/`opus_and_fable_audited_v3_1_1_zero_p0`, root README `MEASURED ... v3.2`; Paper 08 `MANUSCRIPT.md` `MEASURED (Audited)`/29 audits and a 16-hex “Verified 13/13” reproducer without expected digests; Paper 11 embedded Astra PASS/GO, “independently verified”, wrong flagship title and raw `peer_reviewer`/`verifier`; Paper 08 source README scopes its archive to `Pilots A–L2` with 52 scripts/45 JSON receipts while the current tree has 60 `.py`/55 `.json` including later K6–K10/Paper 09 files and 44 audit Markdown files vs “29 cold audits”; Paper 07 source omits the 9.53 TeV alt-S4 branch and has no traceable current source for a 10^9 N4 target; LIGO QNM share and Paper 00 held-out/anchor wording remain source-only issues). Treat this parent repository, the live `site/src/data/*.json` manifests, and the source code/registry as canonical until upstream submodule PRs correct those files; do not silently edit submodule prose from the parent repo or present its stale numbers as current.
- Never introduce `sorry`, `admit`, or custom Lean axioms outside `AXIOM_ALLOWLIST.txt`.
- Never represent empirical benchmarks, Candidate Framework gravity tests, or consciousness hypotheses as Lean-proven theorems.

### Equal-Footing Negatives & Data Preservation
- **Always report honest negatives, rejections, and holds:** `d411` v3 `FALSIFIED` is preserved as history (the verdict came from TEMPORAL-1 exactness-gate failures — seed 627 at initialization and trained seeds 622 & 626 — not from the secondary non-significant Δ=32 probe); `d411_v4` reports `TEMPORAL-1/2/3: CONFIRMED` on fresh seeds 641–660 with an Opus R2 sign-off file (`reviews/opus55_r2_signoff.md`; cite the record/hash rather than only the model label), but that `CONFIRMED` is **study-defined and tested through Δ=16/32 only** — it does not supersede the canonical Foundation ledger, where `LM-TEMPORAL-CREDIT` remains `frontier` with organ state `open-negative-prior` and the TEMPORAL-2 gate requires Δ ∈ {1, 4, 16, 64}. Cite both scopes; do not claim canonical closure or a Δ=64 result from v4. `d440–d443, d445–d447, d451, d453–d462` (`0`-credit negative custody), `d429` (`FV2/FV3/FV6`), `H7` DM detector (`RETIRED`), `E7b` $K!$ swap barrier, knife-edge is an unresolved 26-sample limited negative (NOT a verified falsification or `FALSIFIED / RETIRED`; internal review alleges a defective pipeline), GoC `GPT-2 C1′/C4` caveats & Pythia `own_twin` null, **`GoC F3-passive-static` is unresolved — not established as fired and not a closed negative**; only the ANPHY-Sleep N=12 curvature rescission (B-06) is a clean result (the N=12 finding is not a positive F3 detection), while B-01 is `PORT-NULL / F3-DIAGNOSTIC`, B-07 is inconclusive, B-08 is cached single-seed discovery, and remaining passive cohorts stay unresolved/locked — `Gate 17C`, `lohecore` (status unresolved / on-hold-pending-receipts pending public gate receipts; only Gates 19C–19E have documented receipts, while 19F/20B/23A/23B remain pending/unverified, not verified holds), and all Tier-D lattice physics retirements above.
- **Never delete experimental scripts, raw JSON/NPZ/HDF5/STL receipts, figures, worktrees, or audit logs.** All empirical artifacts remain permanently preserved for auditability.
- **Zero local-path leaks:** Never commit absolute workstation or home-directory paths into tracked source, JSON bundles, or documentation; always use repository-relative paths.
- **Mother-repo root hygiene:** Keep the `coherence-lattice/` root strictly for ecosystem entry-point docs, submodules, and `site/`. Never place `git worktree` checkouts (`wt-*`) inside `coherence-lattice/` (creating `../wt-*` from inside a nested leaf repo lands it inside the mother repo root — put manual worktrees in a sibling directory *outside* `coherence-lattice/`, e.g. `../coherence-worktrees/<name>`, or use isolated harness worktrees). Never drop backup `.zip` archives, launch media folders (`film*`), or ad-hoc experiment directories (`research/`) into the mother repo root — place experiments inside their owning leaf repository and local backups outside the repo.

### Reporting Research Results: Lead with the Story & Delegate Freely
- **Narrative before raw tables:** Whenever reporting experimental, formal, or audit results to a human collaborator, lead with a concise plain-English **"Story Emerging from the Data"** — what the physics/geometry is actually telling us, why a mechanism worked or failed, what surprised us, and how it updates our conceptual picture — *then* follow with the exact metrics, controls, commit SHAs, SHA-256 receipts, and epistemic tiers underneath.
- **Peer & subagent handoffs:** When a specialist peer thread or subagent delivers finished research work back to a coordinator/desk, include a 3–5 sentence high-level conceptual takeaway alongside the raw receipts so rich domain intuition is never lost during cross-program synthesis.
- **Autonomous subagent & delegate fan-out:** Every peer/domain agent is encouraged to spin up its own native subagents and/or cross-provider delegates (`delegate_task`) whenever helpful for cleanup, paper drafting, LaTeX/PDF audits, parallel ablations, or fresh cold-start adversarial reviews (author-commissioned AI-assisted internal reviews, not independent human peer review or journal acceptance) — while strictly respecting repository and Git worktree write boundaries.

### Bounded Scientific Red-Teaming & Anti-Scope-Creep (Authors & AI-Assisted Reviewers)
- **Review provenance:** Pre-run and post-run checks in this section are author-commissioned AI-assisted reviews unless explicitly documented as independent human peer review. Name the model/role/prompt and independence limits; an AI pass is not human peer review or journal acceptance.
- **Threat model = real physics/math bugs, broken causal controls, split leakage, Lean proof gaps, and statistical errors — NOT anti-forgery against hand-edited JSON receipts.** Provenance is already enforced by clean Git `HEAD` verification, `pre_run_bundle_sha256` / `.sha256` sidecars, recomputing primary summaries and multiple-testing $p$-values from raw per-world/per-trial rows, and bit-exact deterministic replay from the locked commit.
- **Authors — keep validators minimal:** Never bloat verdict evaluators or preregistration specs with algebraic "physical realizability" solvers or Gram/SVD anti-forgery validators for serialized JSON. Validate schema, finiteness, split disjointness, SHA-256 digests, and exact summary recomputation — then stop.
- **AI-assisted reviewers — audit reachable science only:** Do NOT raise `P0`/`P1` blockers from impossible hand-edited JSON counterexamples (`1e-200` synthetic underflow, hand-forged asymmetric Grams, impossible inner products) that cannot be produced by running the locked code. Every `P0`/`P1` blocker must be reachable from actual execution of the physics/math/Lean proof, causal controls, split seals, or summary math; defensive receipt-validator edge cases are non-blocking `P2` notes at most.
- **Hard round cap & stop-spinning circuit breaker:** Cap pre-run AI-assisted adversarial reviews at **2 rounds** (R1 audit → R2 fix verification; **3 rounds hard ceiling** only if R2 reveals a genuinely new defect in core physics/math/Lean/leakage). If core physics/math/Lean code has **not changed across 2 consecutive rounds** and remaining findings live solely in receipt-validator/serialization/harness code, **STOP red-teaming immediately**, record minor notes, lock the commit, and run the experiment (or escalate to the human).

---

## 5. Extending the Ecosystem & Web Portal (`site/`)

The zero-CDN static portal (`site/`) provides the **5-Act Guided Core Journey** (`/learn/`), **Mission & Values** (`/mission/`), **5 embedded zero-CDN flagship interactive labs** (`/labs/the-platonic-manifold/`, `/labs/webgpu-cosmos/`, `/labs/webgpu-universe/`, `/labs/metamaterial-viewer/`, `/labs/what-shape-is-a-mind.html`), the dynamically merged **`/papers/` archive**, live Lean 4 Explorer (`/lean/explorer.html`), and machine-readable agent feeds.

### Mandatory Source-Update & Portal Sync Protocol
Whenever **any** session bumps a tracked submodule pin (`foundation`, `platonic-manifolds`) or a recorded standalone source revision in `site/src/data/ecosystem_sync.json` (`geometry-of-consciousness`, `coherence-compression`, `llama-cpp-fold`) in `coherence-lattice/`:
1. Run **`make site-all`** to refresh available source data, rebuild `site/dist/`, and run the verification suite. It uses `sync:auto`, which refreshes available public checkouts and preserves committed snapshots for absent sources; use `make site-sync-live` only when all four source checkouts are present.
2. Run **`make site-check-strict`** (`site/scripts/check_sync.mjs --strict`) to inspect per-submodule SHA alignment across gitlink pins, live checkouts, and `site/src/data/*.json`, plus `papers_discovered.json` revisions and counts against `ecosystem_sync.json`.
3. Commit the refreshed **`site/src/data/*.json`** (`lean_foundation.json`, `ecosystem_sync.json`, `papers_discovered.json`, etc.) **together in the same commit/PR as any source update** so Netlify and shallow CI clones always stay in sync.

### Dynamic Build Token Contract (Never Hardcode Counts in `site/`)
`site/scripts/ingest_data.mjs` and `site/scripts/build.mjs` expand these live tokens across all HTML pages, paper manifests, `papers_catalog.json`, `search_index.json`, and agent feeds (`llms.txt`, `llms-full.txt`, `agents.txt`, `.well-known/agent.json`). Never hardcode Lean or paper counts anywhere in `site/`:

| Token | Source / Behavior |
|---|---|
| `{{LEAN_PROVEN}}` | Live proven registered-node count from `lean_foundation.json` (3,918 `theorem` nodes; a registry count, not total source declarations) |
| `{{LEAN_NODES}}` | Live total registered-node count (`proven + assumed` = 3,919) |
| `{{LEAN_FILES}}` | Live `.lean` module file count (626; 555 carry registered nodes, 71 are zero-node; static prose should state 555 node-bearing files when describing the 3,919 nodes) |
| `{{LEAN_EDGES}}` | Live module import DAG edge count |
| `{{LEAN_SORRY}}` | Live `sorry` count (must remain `0`) |
| `{{LEAN_ASSUMED}}` | Live count of `assumed` declarations (`meta.assumed_decls.length`) |
| `{{LEAN_RUNG2_MODULES}}` | Live count of active non-infra `Foundation.Rung2_*` physics modules |
| `{{LEAN_ASSUMPTION_SHORT}}` | `0 custom axioms` when `assumed === 0`, else `0 custom axioms · N legacy 2D-XY def` |
| `{{LEAN_ASSUMPTION_DETAIL}}` | Full dynamic provenance line (when `assumed > 0`, notes that `K_BKT` remains imported by four registered Rung-2 Module 42/46 nodes under `[H-STIFF]` and active 4D/5D physics does not completely bypass BKT) |
| `{{PAPERS_COUNT}}` | Live count of merged curated + auto-discovered submodule papers |
| `{{REPOS_COUNT}}` | Live count of tracked repositories in `ecosystem_sync.json` |

### Publishing a New Paper Page (Two-Tier System)
1. **Tier 1 — Validated discovery.** Consult the [publishing protocol](PAPER_PUBLISHING_PROTOCOL.md) and [registered sources](site/scripts/paper_sources.mjs). Approved manuscripts live in `papers/<name>/` with `paper.json` v1. The original Geometry of Consciousness entry may use its root. The compression archive is frozen. Route new FoldCore papers to Coherence LLM. Run `npm --prefix site run papers:preview` for an isolated preview at the source commit. A reviewed edition may be staged independently of software pins. Original archival sources are retained byte-for-byte under `site/content/editions/` or `site/public/papers/`. The public catalogue, reader, sidebar and agent feeds require a reviewed edition. Keep drafts and held rows private.
2. **Tier 2 — Rich Curated Override:** Adding `site/content/papers/<slug>.json` (following existing manifests such as `04-coherence-capital-gauge-atlas.json`) automatically supersedes the auto-discovered entry (matched by canonical source, preserving validated credit and evidence) to add bespoke interactive visuals (`paper_visuals.js`), custom clickable KaTeX equations, plain-English concepts, and verified Lean 4 theorem pills.

### Automated Sync, Drift Guard & CI Plumbing
- **`npm run sync:auto`** (`site/scripts/sync_if_submodules.mjs`): Refreshes available public source data when its public submodule checkouts are present and exits `0` cleanly using committed `site/src/data/*.json` snapshots for absent sources on shallow Netlify/CI clones. Full live re-ingest via `make site-sync-live` requires all four source checkouts.
- **`make site-check`** / **`make site-check-strict`** (`site/scripts/check_sync.mjs`): Compares `lean_foundation.json` & `ecosystem_sync.json` SHAs against both live submodule HEADs and mother-repo gitlink pins (`IN SYNC`, `SUBMODULE AHEAD`, `DATA AHEAD OF PIN`), and checks `papers_discovered.json` revisions/counts against `ecosystem_sync.json`. Warning-only by default; `site-check-strict` exits `1` on drift (same command as CI).
- **`site/netlify.toml`** (mirrored by root `netlify.toml`): Runs `npm ci && npm run sync:auto && npm run build && npm test` inside `site/` and publishes `site/dist`; Node 22 matches CI.
- **`.github/workflows/site.yml`:** Runs `npm ci`, `npm run sync:auto`, `npm run build`, `npm test`, and strict `npm run check:sync -- --strict` with a separate pinned-source verification job on every push/PR to `main`.

### Interactive Equation & Framing Rules for `site/`
- Every display equation must use color-coded clickable symbols (`state`, `param`, `struct`, `op`) mapped to `SYMBOL_LEXICON` in `site/src/js/equations.js` (explaining what it is, how to pronounce it, and what it means).
- Inside HTML `$$...$$`, escape strict `<` before letters as `\lt` so HTML parsers never eat TeX formulas, and use `\mathrm{...}` for multi-letter operators in Markdown math.
- Run `make site-all` and `make site-qa` before opening a PR; zero-CDN checks, interactive equation checks, agent-feed checks, dynamic token checks, and Tier 4 framing/epistemic linters must pass with `0` violations.
