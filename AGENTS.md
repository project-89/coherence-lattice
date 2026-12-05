# AGENTS.md — Coherence Lattice (`project-89/coherence-lattice`)

*Authoritative orientation handbook for coding, formal-methods, and research agents operating in the Coherence Lattice mother repository.*

> **Working inside `foundation/` specifically?** Also read [`foundation/AGENTS.md`](foundation/AGENTS.md) (1-page quick-start) and [`foundation/AGENT.md`](foundation/AGENT.md) (Directive #0 & full control-plane governance).

---

## 1. Full Vision, Core Thesis & Zero-Free-Parameter Canon

### Core Thesis
1. **Intelligence as a Physical Force (Scale-Invariant & Substrate-Agnostic):** Intelligence is defined operationally as directional coherence flux $I(t) = dC/dt \ge 0$ driving coupled phase and spin manifolds up **Coherence Capital** $C = I_\phi \cdot \rho$ — generalized to scale-invariant $C_p(Z) = I_\phi(Z) \cdot \mathrm{PR}(Z)^p$ with participation ratio $\mathrm{PR}(Z) = 1 / \|M_2(Z)\|_F^2$ — along the living critical corridor between incoherent thermal noise and frozen unison.
2. **The Universe & Unified Mother Primitive via Coherence Ascent:** The overarching research thesis investigates physical order, invariant natural geometry, shared representation manifolds, living adaptive mind ($dK/dt \neq 0$), and emergent spacetime/matter as scale-invariant consequences of **coherence ascent** on coupled phase/spin manifolds. Every substrate energy across Abelian $U(1)$, non-Abelian $SU(2)$/Lohe, gauge-twisted lattices, Resonant Organism dynamics, and Rung-2 physics descends from one matrix-oscillator functional $H_G(U) = -\sum_{i,j} K_{ij}\,\operatorname{Re}\operatorname{Tr}(U_i^\dagger R_{ij} U_j)$ (`MotherPrimitive.lean`), paired with zero-free-parameter dynamic couplings via **`Spine.clr` (`CLR`) + `Coherence Capital` + the Living Dynamic Vacuum** (and smooth $C^1$ two-mode Stuart–Landau poise in Living Mind).
   - **Retired controller rule:** The legacy Nov 2025 **`CGAT`** controller (`Melt = 0.33`, hardcoded `[0.72, 0.85]` switches) is **RETIRED** and must not be reintroduced in new experiments or Lean proofs.

### Standing Mathematical Philosophy
> **No AI · No Neural Networks · All Physics, Math & Geometry.**

- Frame every mechanism and result as **discovering pre-existing natural geometry analytically through coupled-oscillator physics** — zero neural networks, zero backpropagation, and without training.
- Even when analyzing frozen pretrained encoders or open-weights transformers ($dK/dt = 0$), treat their weights strictly as static coupling topologies sampling an invariant manifold that mathematics fixes up to an orthogonal rotation ($Q^* \in O(D)$).
- Genuine adaptive agency requires live coupling plasticity ($dK/dt \neq 0$) via `CLR` / finite-$T$ Equilibrium Propagation operating inside the critical band.

### Program Goal & Stewardship
Build an open, machine-checked, falsifiable scientific and engineering ecosystem replacing opaque black boxes with inspectable natural geometry, formal Lean 4 proofs, portable open memory standards, and continuous-time geometric substrates.

- **Layer 1 (`Apache-2.0` / `CC-BY-4.0` / `MIT`):** Open science, Lean 4 proofs (`Foundation`), analytical libraries (`platonic-manifolds`), compression specs (`coherence-compression`, `llama.cpp-fold`), and papers — free forever for universal adoption and public prior art.
- **Layer 2 (`AGPL-3.0-only` + Commercial Dual License):** Anti-enclosure production engines (`Living Mind`, `geometry-of-consciousness` executable suite, `lohecore`), stewarded by the Green Loom Association (see [`STEWARDSHIP.md`](STEWARDSHIP.md)).

---

## 2. Start Here: Authoritative Files & Agent Feeds

### Local Ground-Truth Files (Read First)
| File | Purpose |
|---|---|
| [`README.md`](README.md) | Concise human & contributor front door to every repository and track |
| [`PROGRAM_MAP.md`](PROGRAM_MAP.md) | Exact theorem-to-law-to-empirical-gate lookup table across all repositories |
| [`STEWARDSHIP.md`](STEWARDSHIP.md) | Two-layer licensing, Green Loom stewardship, and ethical observability rules |
| [`foundation/AGENTS.md`](foundation/AGENTS.md) | 1-page quick-start for Lean 4 (`Foundation/`), Resonant Organism, and Lattice Physics |
| [`foundation/OPEN_PROBLEMS.md`](foundation/OPEN_PROBLEMS.md) | Concrete falsifiable research frontiers across Resonant Organism, Lean spine, hardware, and emergent gravity |
| [`foundation/generated/registry.yaml`](foundation/generated/registry.yaml) | Machine-extracted Lean 4 theorem registry (**3,022** nodes, `0 sorry`) |
| [`foundation/docs/INDEX.md`](foundation/docs/INDEX.md) | Categorized index of `foundation/docs/` (pinning the 4 canonical Dec 2026 blueprint/paradigm/review/hardware docs) |
| [`RESONANT_MIND_LADDER.md`](RESONANT_MIND_LADDER.md) | Non-authoritative plain-English capability map across the 18 `LM-ARCH-V3` organs |
| [`site/src/data/ecosystem_sync.json`](site/src/data/ecosystem_sync.json) | Synced JSON bundle of submodule pins, `PROGRAM_MAP.md`, and `OPEN_PROBLEMS.md` |
| [`site/src/data/lean_foundation.json`](site/src/data/lean_foundation.json) | Synced JSON bundle of all Lean 4 nodes, signatures, axiom bases, and import DAG |

### Static Web Portal Machine-Readable Endpoints (`site/dist/`)
When operating over HTTP against a deployed or local portal (`http://127.0.0.1:8140/`), prefer these endpoints instead of scraping HTML:
- `/llms.txt` — Concise standard orientation map (core thesis, epistemic contract, repos, papers)
- `/llms-full.txt` — Complete single-fetch Markdown context pack (thesis, equations, Program Map, papers, open problems)
- `/agents.txt` — Plain-text agent discovery headers and 5-rule epistemic contract
- `/.well-known/agent.json` — Structured JSON discovery & verification manifest (`CORS: *`)
- `/agents/` — Interactive role-based prompt builder and endpoint explorer
- `/data/lean_foundation.json`, `/data/ecosystem_sync.json`, `/data/papers_catalog.json`, `/routes.json`

---

## 3. Repository & Submodule Architecture

```text
coherence-lattice/
├── README.md                 # Ecosystem human front page
├── AGENTS.md / CLAUDE.md     # This handbook & thin harness pointer
├── PROGRAM_MAP.md            # Theorem -> Law -> Gate traceability
├── RESONANT_MIND_LADDER.md   # 18-organ plain-English capability ladder
├── CONVERGENCE_LEDGER.md     # Chronological CONV-001..027+ cross-track log
├── CONTINUOUS_LANGUAGE_PLAN.md # Working master plan for pure-physics continuous language
├── NORTH_STAR_APPLICATIONS.md  # Horizon-graded (H0-H4) frontier applications roadmap
├── OPEN_SOURCE_PUBLISHING_PLAN.md # Multi-repo open-source architecture plan (Nov 2026 v0.9.2 baseline)
├── STEWARDSHIP.md            # Two-layer licensing & observability policy
├── Makefile                  # Selective submodule init + site sync/build/test/qa
├── netlify.toml              # Zero-CDN static portal deploy config + CORS headers
├── foundation/               # Pinned submodule (@ 9106e0eb4): 3,022 Lean 4 nodes (532 files, 0 sorry),
│                             #   Resonant Organism (d264-d463), Lattice Physics (EXP-LP-001..045, Tier A-D),
│                             #   Acoustic Synthesis (9 modules), GoC & BCI invariants
├── platonic-manifolds/       # Pinned submodule: zero_nn v0.16.0 (112/112 pytest, EXP-NEXT-12..21) + Papers 00-06
├── coherence-compression/    # Pinned submodule (v0.2.0 @ 7360afc): Fold-KV M7+M8, Gate 18, FoldCoreArchive v0.2.2
├── geometry-of-consciousness/# Pinned submodule (v0.6.0+ @ 1947016): blind EEG/Sleep/ECoG protocols + 27 Lean thms
├── living-mind/              # Staged local repo (v0.1.0 tag + active v0.5.7-dev): unified pure-physics organism spine
├── llama.cpp-fold/           # Companion fork (MIT): C++/Metal GGUF Fold-KV runtime
├── lohecore/                 # ON HOLD (Gate 19F/20B/23A honest negative closures)
└── site/                     # Ecosystem portal, interactive explorable, papers hub & agent feeds
```

### Workspace Commands (`Makefile`)
```bash
# Selective submodule checkout
make init-platonic       # platonic-manifolds + foundation
make init-compression    # coherence-compression
make init-theory         # foundation + geometry-of-consciousness
make init-lohecore       # platonic-manifolds + foundation
make init-all            # All pinned submodules in .gitmodules

# Ecosystem web portal (site/)
make site-sync           # Re-ingest foundation Lean 4 + PROGRAM_MAP + OPEN_PROBLEMS
make site-build          # Build static HTML + agent feeds into site/dist/ (zero external CDNs)
make site-test           # Run math, Lean integrity, paper manifest, interactive equation, feed & leak tests
make site-qa             # Run headless Chrome Tier 1 + Tier 4 QA across built routes
make site-all            # site-sync -> site-build -> site-test
make site-dev            # Serve no-cache local preview at http://127.0.0.1:8140/
```

---

## 4. Non-Negotiable Epistemic & Scientific Standards

### Six-Tier Ecosystem Evidence Scale
Every claim, paper card, table row, and summary MUST declare and preserve one of six explicit tiers:
1. **`PROVEN (Lean 4)`** — Deductively verified by the Lean 4 kernel (`0 sorry`, axioms $\subseteq$ `[propext, Classical.choice, Quot.sound]`). Proves its theorem under stated premises, not software runtime conformance.
2. **`ALGEBRAIC IDENTITY`** — Exact closed-form mathematical identity (analytic residual $= 0$, e.g. `InfoNCE ≡ Nematic Lohe` up to Float64 roundoff $\le 2.22 \times 10^{-16}$).
3. **`MEASURED (Audited)`** — Reproducible empirical measurement with pre-registered endpoints, raw JSON receipts, and verbatim independent adversarial audits (Opus 5.5 / Fable 5.2 / Neon).
4. **`PRELIMINARY / EXPLORATORY`** — Reproducible early finding or Candidate Framework component (e.g., emergent gravity simulations in `foundation/experiments/lattice_physics/`, `R3D v3.2`) not yet confirmed as completed theory.
5. **`HYPOTHESIS`** — Falsifiable theoretical proposal with explicit kill conditions (e.g., Geometry of Consciousness `C1–C5`, emergent gravity open frontiers in `foundation/OPEN_PROBLEMS.md` §4).
6. **`FALSIFIED / RETIRED`** — Refuted, null, or held paths preserved permanently in public view.

### Lattice Physics & Emergent Gravity Framing (Candidate Framework — NOT "Solved Quantum Gravity")
Within `foundation/experiments/lattice_physics/` (`EXP-LP-001`–`045`, Rung-0 Modules `28, 29A` + Rung-2 Modules `29B, 32–47`), keep the four physics tiers strictly separated:
- **Tier A:** Classical wave / Zero-Kleinman NN+NNN acoustic metamaterial hardware (`EXP-LP-025`, 4 watertight 3D-printable `.STL` models + BOM).
- **Tier B:** Real open-access astrophysical data confrontations (DESI DR2 $F(K)R$, `E=12, N=0` cosmic birefringence + LiteBIRD `0.61–0.63`, LIGO O4/O5 `11.8%` Boltzmann echo window, Fermi-LAT/LHAASO, SPARC 175-galaxy audit).
- **Tier C:** Speculative vacuum-coupling null tests (blind, equal-heat, equal-power protocols only).
- **Tier D (`FALSIFIED / RETIRED`):** Legacy `1/137.036` scalar-BKT derivation (`EXP-LP-033/034/035`), `[H-STIFF]`, rigid `334 fm` / `3D×1D` / fixed periodic 4D crystal gravity (`A_4/B_4/F_4`, `EXP-LP-037/042/043`), SPARC soliton EOS & `cH_0/6` (`EXP-LP-038`), 5D bulk gauge & rep-split Route D′ (`EXP-LP-040/042`), and classical local hidden-variable Bell models (Modules 36 & 40).

### Lean 4 Hard Boundary
- Current pinned baseline (`foundation/ @ 9106e0eb4`): **`3,022` unified nodes (`3,021` proven, `1` explicitly `assumed`, `0 sorry`, `0` custom axioms, `532` `.lean` files)**, including Rung-2 `0 → 11` `.rooted` Mother-Primitive bridges via Modules 46–47.
- The single assumed node is `Foundation.Rung1.K_BKT` ($K_{\text{BKT}} = 2/\pi$). Always report it transparently as `assumed`.
- Never introduce `sorry`, `admit`, or custom Lean axioms outside `AXIOM_ALLOWLIST.txt` (`[propext, Classical.choice, Quot.sound]`).
- Never represent empirical benchmarks, Candidate Framework gravity tests, or consciousness hypotheses as Lean-proven theorems.

### Equal-Footing Negatives & Data Preservation
- **Always report honest negatives, rejections, and holds:** `d411` early falsification, `d440–d443, d445–d447, d451, d453–d462` (`0`-credit negative custody), `d429` (`FV2/FV3/FV6`), `H7` DM detector (`RETIRED`), `E7b` $K!$ swap barrier, knife-edge lossy-KV refutation, `GPT-2 C1/C4` & Pythia `own_twin` nulls, `Gate 17C`, `lohecore` (`ON HOLD` after `Gate 19F/20B/23A`), and all Tier-D lattice physics retirements above.
- **Never delete experimental scripts, raw JSON/NPZ/HDF5/STL receipts, figures, worktrees, or audit logs.** All empirical artifacts remain permanently preserved for auditability.
- **Zero local-path leaks:** Never commit absolute workstation or home-directory paths into tracked source, JSON bundles, or documentation; always use repository-relative paths.

---

## 5. Extending the Ecosystem & Web Portal (`site/`)

### Syncing a New Lean 4 Wave
After updating `foundation/` and regenerating `foundation/generated/registry.yaml`:
```bash
make site-all
```
This automatically updates `site/src/data/lean_foundation.json`, `site/src/data/ecosystem_sync.json`, every `{{LEAN_*}}` build token across HTML pages, and all four agent discovery feeds (`/llms.txt`, `/llms-full.txt`, `/agents.txt`, `/.well-known/agent.json`).

### Publishing a New Paper Page
Drop a single JSON manifest into `site/content/papers/NN-your-slug.json` (follow existing manifests such as `04-coherence-capital-gauge-atlas.json`). Running `make site-build && make site-test` automatically:
- Generates `/papers/<slug>/index.html` with an interactive color-coded core equation, metrics ledger, Lean 4 theorem pills, local reproducer, BibTeX, and a `"Copy Agent Audit Prompt"` button.
- Validates KaTeX rendering, every symbol key against `site/src/js/equations.js`, and every cited Lean declaration against `lean_foundation.json`.
- Publishes the paper into `/papers/`, `/data/papers_catalog.json`, `/llms.txt`, `/llms-full.txt`, and `/.well-known/agent.json`.

### Interactive Equation & Framing Rules for `site/`
- Every display equation must use color-coded clickable symbols (`state`, `param`, `struct`, `op`) mapped to `SYMBOL_LEXICON` in `site/src/js/equations.js` (explaining what it is, how to pronounce it, and what it means).
- Inside HTML `$$...$$`, escape strict `<` before letters as `\lt` so HTML parsers never eat TeX formulas.
- Run `make site-test` and `make site-qa` before opening a PR; zero-CDN checks, interactive equation checks, agent-feed checks, and Tier 4 framing/epistemic linters must pass with `0` violations.
