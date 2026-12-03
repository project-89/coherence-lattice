# AGENTS.md — Coherence Lattice (`project-89/coherence-lattice`)

*Authoritative orientation handbook for coding, formal-methods, and research agents operating in the Coherence Lattice mother repository.*

---

## 1. Full Vision, Core Thesis & Program Goal

### Core Thesis
1. **Intelligence as a Physical Force (Scale-Invariant & Substrate-Agnostic):** Intelligence is defined operationally as directional coherence flux $I(t) = dC/dt \ge 0$ driving coupled phase and spin manifolds up **Coherence Capital** $C = I_\phi \cdot \rho$ — generalized to scale-invariant $C_p(Z) = I_\phi(Z) \cdot \mathrm{PR}(Z)^p$ with participation ratio $\mathrm{PR}(Z) = 1 / \|M_2(Z)\|_F^2$ — along the living critical corridor between incoherent thermal noise and frozen unison.
2. **The Universe as a Result of Coherence Ascent:** The overarching research thesis investigates physical order, invariant natural geometry, shared representation manifolds, living adaptive mind ($dK/dt \neq 0$), and candidate physical constants ($\alpha = 1/137$) as scale-invariant consequences of **coherence ascent** on coupled phase/spin manifolds.

### Standing Mathematical Philosophy
> **No AI · No Neural Networks · All Physics, Math & Geometry.**

- Frame every mechanism and result as **discovering pre-existing natural geometry analytically through coupled-oscillator physics** — zero neural networks, zero backpropagation, and without training.
- Even when analyzing frozen pretrained encoders or open-weights transformers ($dK/dt = 0$), treat their weights strictly as static coupling topologies sampling an invariant manifold that mathematics fixes up to an orthogonal rotation ($Q^* \in O(D)$).
- Genuine adaptive agency requires live coupling plasticity ($dK/dt \neq 0$) via Coherence-Locked Reinforcement (CLR) operating inside the critical band.

### Program Goal & Stewardship
Build an open, machine-checked, falsifiable scientific and engineering ecosystem replacing opaque, capital-locked black boxes with inspectable natural geometry, formal Lean 4 proofs, portable open memory standards, and continuous-time geometric substrates.

- **Layer 1 (`Apache-2.0` / `CC-BY-4.0` / `MIT`):** Open science, Lean 4 proofs (`Foundation`), analytical libraries (`platonic-manifolds`), compression specs (`coherence-compression`, `llama.cpp-fold`), and papers — free forever for universal adoption and public prior art.
- **Layer 2 (`AGPL-3.0-only` + Commercial Dual License):** Anti-enclosure production engines (`Living Mind`, `geometry-of-consciousness` executable suite, `lohecore`), stewarded by the Green Loom Association (see [`STEWARDSHIP.md`](STEWARDSHIP.md)).

---

## 2. Start Here: Authoritative Files & Agent Feeds

### Local Ground-Truth Files (Read First)
| File | Purpose |
|---|---|
| [`PROGRAM_MAP.md`](PROGRAM_MAP.md) | Exact theorem-to-law-to-empirical-gate lookup table across all 6 repos |
| [`STEWARDSHIP.md`](STEWARDSHIP.md) | Two-layer licensing, Green Loom stewardship, and ethical observability rules |
| [`foundation/OPEN_PROBLEMS.md`](foundation/OPEN_PROBLEMS.md) | Concrete falsifiable research frontiers across math, dynamical systems, Rust/GPU, and EEG |
| [`foundation/generated/registry.yaml`](foundation/generated/registry.yaml) | Machine-extracted Lean 4 theorem registry (`0 sorry`) |
| [`RESONANT_MIND_LADDER.md`](RESONANT_MIND_LADDER.md) | Non-authoritative plain-English capability map across the 18 `LM-ARCH-V3` organs |
| [`site/src/data/ecosystem_sync.json`](site/src/data/ecosystem_sync.json) | Synced JSON bundle of submodule pins, `PROGRAM_MAP.md`, and `OPEN_PROBLEMS.md` |
| [`site/src/data/lean_foundation.json`](site/src/data/lean_foundation.json) | Synced JSON bundle of all Lean 4 nodes, signatures, axiom bases, and import DAG |

### Static Web Portal Machine-Readable Endpoints (`site/dist/`)
When operating over HTTP against a deployed or local portal (`http://127.0.0.1:8140/`), prefer these endpoints instead of scraping HTML:
- `/llms.txt` — Concise standard orientation map (core thesis, epistemic contract, 6 repos, papers)
- `/llms-full.txt` — Complete single-fetch Markdown context pack (thesis, equations, Program Map, papers, open problems)
- `/agents.txt` — Plain-text agent discovery headers and 5-rule epistemic contract
- `/.well-known/agent.json` — Structured JSON discovery & verification manifest (`CORS: *`)
- `/agents/` — Interactive role-based prompt builder and endpoint explorer
- `/data/lean_foundation.json`, `/data/ecosystem_sync.json`, `/data/papers_catalog.json`, `/routes.json`

---

## 3. Repository & Submodule Architecture

```text
coherence-lattice/
├── AGENTS.md                 # This handbook
├── PROGRAM_MAP.md            # Theorem -> Law -> Gate traceability
├── STEWARDSHIP.md            # Two-layer licensing & observability policy
├── Makefile                  # Selective submodule init + site sync/build/test/qa
├── netlify.toml              # Zero-CDN static portal deploy config + CORS headers
├── foundation/               # Submodule: Lean 4 formal core (2,579 nodes, 0 sorry) + Living Mind
├── platonic-manifolds/       # Submodule: zero_nn v0.5.0 library + Papers 00-04
├── coherence-compression/    # Submodule: Fold-KV M7+M8, Gate 18 portable memory, FoldCore
├── geometry-of-consciousness/# Staged track: falsifiable C1-C4 EEG & transformer protocols
├── llama.cpp-fold/           # Staged track: C++/Metal GGUF runtime fork (MIT)
├── lohecore/                 # ON HOLD pending Gate 19F/20B/22C GPU confirmation
└── site/                     # Ecosystem portal, interactive explorable, papers hub & agent feeds
```

### Workspace Commands (`Makefile`)
```bash
# Selective submodule checkout
make init-platonic       # platonic-manifolds + foundation
make init-compression    # coherence-compression + llama.cpp-fold
make init-theory         # foundation + geometry-of-consciousness
make init-lohecore       # lohecore + platonic-manifolds + foundation
make init-all            # Full 6-repo checkout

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

### Six-Tier Evidence Grading Scale
Every claim, paper card, table row, and summary MUST declare and preserve one of six explicit tiers:
1. **`PROVEN (Lean 4)`** — Deductively verified by the Lean 4 kernel (`0 sorry`, axioms $\subseteq$ `[propext, Classical.choice, Quot.sound]`).
2. **`ALGEBRAIC IDENTITY`** — Exact closed-form mathematical identity (analytic residual $= 0$, e.g. `InfoNCE ≡ Nematic Lohe` up to Float64 roundoff $\le 2.22 \times 10^{-16}$).
3. **`MEASURED (Audited)`** — Reproducible empirical measurement with pre-registered endpoints, raw JSON receipts, and verbatim independent adversarial audits (Opus 5.5 / Fable 5.2 / Neon).
4. **`PRELIMINARY / EXPLORATORY`** — Reproducible early finding or exploratory physics bridge (e.g., $\alpha = 1/137$ diamond-lattice dressing, `R3D v3.2`) not yet confirmed at full scale. Never claim "zero free parameters" for $\alpha = 1/137$ (the $l = 1$ matching scale is an explicit convention).
5. **`HYPOTHESIS`** — Falsifiable theoretical proposal with explicit kill conditions (e.g., Geometry of Consciousness `C1–C4`, cosmological coherence ascent).
6. **`FALSIFIED / RETIRED`** — Refuted, null, or held paths preserved permanently in public view.

### Lean 4 Hard Boundary
- Current pinned baseline (`foundation/ @ e84238aae`): **`2,579` unified nodes (`2,578` proven, `1` explicitly `assumed`, `0 sorry`, `468` `.lean` files, `1,142` import edges)**.
- The single assumed node is `Foundation.Rung1.K_BKT` ($K_{\text{BKT}} = 2/\pi$). Always report it transparently as `assumed`.
- Never introduce `sorry`, `admit`, or custom Lean axioms outside `AXIOM_ALLOWLIST.txt` (`[propext, Classical.choice, Quot.sound]`).
- Never represent empirical benchmarks, exploratory physical bridges, or consciousness hypotheses as Lean-proven theorems.

### Equal-Footing Negatives & Data Preservation
- **Always report honest negatives and holds:** `d411` delayed temporal credit (`FALSIFIED`), `H7` DM detector (`RETIRED`), `E7b` $K!$ swap barrier (`3.84%` vs `4.11%`), `knife-edge` refutation, `GPT-2 C1/C4` & Pythia `own_twin` nulls, `Gate 17C` (`WITHHELD_OPUS_P0_2`), `lohecore` (`HELD_PENDING_GATE19F` / Gate 20B / 22C), and `d429` (`FV2/FV3/FV6` refutations).
- **Never delete experimental scripts, raw JSON receipts, or audit logs.** All empirical artifacts remain permanently preserved for auditability.
- **Zero local-path leaks:** Never commit absolute machine paths (`/Users/...`, `/home/...`) into tracked source, JSON bundles, or documentation.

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
- Run `make site-test` and `make site-qa` before opening a PR; both zero-CDN checks, interactive equation checks, agent-feed checks, and Tier 4 framing/epistemic linters must pass with `0` violations.
