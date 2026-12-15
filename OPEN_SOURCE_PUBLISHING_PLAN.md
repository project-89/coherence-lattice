---
# PROJECT 89 DOCUMENT METADATA
doc_id: coherence-lattice-open-source-publishing-plan-001
version: 0.9.2
last_updated: 2026-12-15
status: approved-multi-agent-publishing-plan
author: Michael Sharpe, Antigravity (Compression & LoheCore Track)
contributors:
  - Antigravity (Compression / Anatomy / LoheCore / FoldCore)
  - Antigravity (Foundation / Lean 4 / Living Mind)
  - Antigravity (Geometry of Consciousness — local repo state & Arm B audit sync)
  - Antigravity (Platonic Manifolds / Zero-NN / R3D Chemistry Track — v0.4.0 sync)
  - Antigravity (Legacy-Monorepo Retirement Audit & Physical-Domains Roadmap — v0.9.1 sync)
  - Antigravity (v0.9.2 Cutover Execution — GoC migration, coherence-compression v0.2.0, root-doc migration & site hygiene)
parent_docs:
  - doc_id: root-index-001
    relationship: complements
child_docs: []
related_docs:
  - doc_id: lohe-compression-source-of-truth-001
    relationship: coordinates
  - doc_id: gate19c-preregistration-001
    relationship: coordinates
  - doc_id: gate19f-preregistration-001
    relationship: coordinates
  - doc_id: paper-zero-nn-platonic-manifold-001
    relationship: coordinates
domain: operations
sub_domain: open-source-publishing
keywords: open-source, publishing-plan, submodules, foundation, platonic-manifolds, geometry-of-consciousness, coherence-anatomy, coherence-compression, llama-cpp-fold, foldcore, lohecore, living-mind, legacy-monorepo-retirement, sanitization, stewardship, agpl, dual-license
last_sync: 2026-12-03
sync_notes: |-
  v0.9.2 — Executed §2.7 Steps 1 & 4 + coherence-compression v0.2.0 release: migrated and sanitized `OPEN_SOURCE_PUBLISHING_PLAN.md` and `CONVERGENCE_LEDGER.md` into `coherence-lattice/` root; migrated `geometry-of-consciousness/` into `coherence-lattice/geometry-of-consciousness/` with 100% self-contained Arm B provenance (`raw/goc_armB_g4.tar.gz`, `exec_armB.py`, `raw/g4_ref/`), portable `recompute_armB_audited.py` (`0` numerical diffs), `0` local path leaks, `test_repo_integrity.py`, and CI; exported Protocol 5 `FoldCoreArchive v0.2.2` + `Exp 33`/`33B` benchmarks, frozen JSONs & 19 Dual-Family audits into `coherence-compression/` (`v0.2.0`, `7360afc`, `0` leaks, pure-NumPy wheel verified); updated `Foundation` (`becf36012`, Wave 25, `2,645` Lean nodes) and `platonic-manifolds` (`c25fc98`, `zero_nn v0.16.0`, `112/112` tests) status.
---

# Coherence Lattice Program — Open-Source Publishing & Multi-Repo Plan

## Current launch

**The Platonic Manifold · 14 December 2026.** The public can already review an earlier experiment. The planned joint release includes the flagship paper, its exact source revision and the accompanying Foundation proofs. The main research repositories remain private while the Green Loom hub is open to everyone.

Use this checklist to coordinate the launch. Keep detailed evidence in the [research board, §5](RESEARCH_BOARD.md), the [paper review protocol, §3](PAPER_PUBLISHING_PROTOCOL.md) and the [site release instructions](site/README.md). The site instructions link to the general research launch guide and the release plan for *The Platonic Manifold*. The dated architecture and four waves below preserve earlier planning decisions.

### Two ways to contribute

| Starting point | Where the work goes | Who follows through |
|---|---|---|
| I found a bug, proof, replication, counterexample or paper correction. | Open an issue or pull request in the repository that owns the material, once accessible. No Green Loom account, mission or duplicate report is required. | Research maintainers evaluate the evidence, decide what merges and record paper credit where applicable. |
| I want a question, collaborators or a way to help across projects. | Pick a [Green Loom mission](https://github.com/orgs/project-89/projects/6) or [propose one](https://github.com/project-89/green-loom/issues/new/choose). A source check can be a single comment. | A steward finds a reviewer and records the outcome, reasons, agreed credit and next question on the issue. |

When the routes meet, link the public mission and the research PR in both directions. Keep code, receipts and scientific review in the owning repository. A decision on a mission does not certify a result or confer authorship. If the research is private, a maintainer can relay the question and return only an approved public summary. Keep private links, submissions, sensitive locations and funding conversations off the board.

### Before the announcement

**Fold runtime hold.** Exclude extended-context and token-rollback demos on `llama.cpp-fold@df1494949`. Keep local reproduction separate from deployment claims. See the [runtime findings and release checks](docs/FOLD_RUNTIME.md).

- [x] **Public starting point.** The [Project 89 profile](https://github.com/project-89) leads to the [hub](https://github.com/project-89/green-loom), [first review](https://github.com/project-89/green-loom/issues/1) and [agent instructions](https://github.com/project-89/green-loom/blob/main/AGENTS.md). That review concerns the historical rotation prototype. It cannot verify the flagship result.
- [ ] **Research maintainers.** Complete the source, licensing, history and reproducibility checks in the research board. Obtain Michael’s release approval before changing visibility. Verify the exact paper revision, evidence, Foundation proofs and issue route signed out before announcing them.
- [ ] **Hosting.** Complete the [domain move](#domain-move) before changing the links in announcements. Keep the alpha site available until its replacement passes the public checks.
- [ ] **Repository maintainers.** Agree on shared labels such as `replication`, `peer review` and `open problem` in participating repositories. Test discovery across repositories. Use a public `funding opportunity` label on Green Loom for approved needs and [private contact](https://greenloom.org/join#ways=fund) for offers. Direct PRs remain welcome without labels.
- [ ] **Coherence Lattice site.** Lead with the science. On paper and research pages, link to the source, reproduction steps and owning repository. On `/contribute/`, show “Submit a change” and “Find a Green Loom mission” together. State that Project 89 is incubating Green Loom, which coordinates participation and support for Coherence Lattice. No registration is needed to contribute directly. Explain the relationship briefly on `/mission/`. Give `/agents/`, `/llms.txt` and `/.well-known/agent.json` both routes and the [public mission index](https://github.com/project-89/green-loom/blob/main/coordination.json). Hide or clearly mark unavailable sources.
- [ ] **Green Loom site.** Build the release with `LOOM_PUBLIC_HUB=1`. Verify that people and agents can reach the board, return to the relevant Lattice evidence and offer support privately. Keep the public issue path independent of the introduction form.
- [ ] **Launch rehearsal.** From a signed-out session and a fresh agent session, find the evidence, identify where to send a direct PR, and draft one mission response. Verify that reading needs no account and that posting prompts for GitHub sign-in. Verify consent before sharing. Identify who will check incoming work. Run the flagship release checks and obtain author approval before publishing the announcement.

### Domain move

The proposed destination is `coherence.greenloom.org` on a **new Netlify project**. Keep `greenloom.org` on its own site. The existing project serves `lattice.project89.org` from `coherence-lattice-alpha` and will ultimately serve redirects only. Keep the alpha repository and its history intact.

1. **Prepare the destination.** At launch, connect the new project to the reviewed `project-89/coherence-lattice` revision. Use the root [Netlify configuration](netlify.toml) with base `site`, publish directory `dist` and `SITE_URL=https://coherence.greenloom.org`. Confirm the deployed revision includes the redesigned site. Attaching a Git repository can trigger a public build.
2. **Add the subdomain.** Assign `coherence.greenloom.org` to the new Netlify project. In [Namecheap Advanced DNS](https://www.namecheap.com/support/knowledgebase/article.aspx/9646/2237/how-to-create-a-cname-record-for-your-domain/), add the single CNAME host `coherence` pointing to the [new project's Netlify hostname](https://docs.netlify.com/manage/domains/configure-domains/configure-external-dns/). Leave the nameservers, apex, www, email and old Lattice DNS alone.
3. **Check the new site first.** Verify HTTPS, canonical URLs, sitemap, the essay, PDF, agent feeds and deep links signed out. Update the public release checker, offline link defaults, launch copy, Project 89 profile and Green Loom links to the new origin. Confirm the checker actually requests the new host. Keep historical citations intact.
4. **Rehearse the old host.** Save the last working alpha deploy and its build settings. Prevent automatic alpha builds from overwriting the redirect deploy. Build the [redirect package](site/scripts/build_alpha_redirects.mjs) below and deploy **only the generated directory to the old project** after the new site is live. The default is temporary HTTP 302. Keep the old domain and TLS active.

```sh
cd site
SITE_URL=https://coherence.greenloom.org npm run build
mkdir -p qa/artifacts
node scripts/build_alpha_redirects.mjs --out qa/artifacts/alpha-302
```

5. **Verify and promote.** Check the old sitemap paths, early `/sections/` aliases, `/primers/#advanced`, `/lean/02-explorer.html?node=example` and `/the-platonic-manifold` on the live hosts. Verify the final content, preserved queries and course selection, with no loop or blanket homepage redirect. If a check fails, restore the prior alpha deploy. Only after the temporary rules pass, regenerate with `--permanent --out qa/artifacts/alpha-301` and deploy that directory to the old project. Clients may cache permanent redirects.

### First contributions and follow-up

- [ ] At 24 and 72 hours, check the [public queue](https://github.com/project-89/green-loom/issues), direct research issues and PRs. Link related work without copying it. Record outstanding review needs alongside the response to the paper.
- [ ] Follow one independent contribution through human review, credit in the form the contributor requested and a next question. Link the public decision here. A careful negative result counts. Check that a direct contributor could finish without joining Green Loom.
- [ ] After a manual cycle, give a steward agent a read-only view across participating public repositories. Test discovery of an unlinked PR, duplicate detection, stalled reviews and a handoff to a fresh session. Start with draft replies. Keep scientific decisions, public commitments and spending with authorized people. Automation can follow the launch.

---

## Publishing architecture and history

> **Historical snapshot (2026-12-05).** This section preserves the `v0.9.2` multi-repo publishing architecture plan. For context on the pins recorded then (`foundation @ 9106e0eb4` — **3,022** unified Lean 4 nodes across 532 files, `geometry-of-consciousness @ 1947016`, `coherence-compression @ 7360afc`, `living-mind/` active `v0.5.7-dev`), see [`README.md`](README.md), [`AGENTS.md`](AGENTS.md), and [`site/src/data/ecosystem_sync.json`](site/src/data/ecosystem_sync.json).

> **Purpose:** Single coordination plan for open-sourcing the Coherence Lattice program cleanly across physics, Lean 4 formalization, consciousness measurement, LLM/Video-DiT anatomy & compression, C++/Metal runtime, and next-generation native geometric architectures (`LoheCore` + `Living Mind`).
>
> **Core Program Philosophy:** *No hype, all physics/math/geometry.* Publish falsified paths and verbatim adversarial audits alongside verified wins. Keep every raw experiment permanently preserved in private lab archives (`legacy-monorepo`), while exposing clean, self-contained, audience-native public repositories under `project-89/`.

---

## Multi-Agent Contribution Protocol

Other agents working on `Foundation` / `Living Mind`, `geometry-of-consciousness`, `llama.cpp-fold`, or sanitization should update this file directly:

1. **Edit your own Track section (§2.1–§2.6)** — replace `[AGENT FILL-IN]` markers with exact file paths, current commit SHAs, test counts, blocking items, license/citation details, and ready-to-publish checklists.
2. **Add cross-repo dependencies in §3 (Cross-Repo Seam & Dependency Table)** — specifically list Lean theorem IDs, verified dynamical laws (`d391–d394+`), or shared interfaces your repo provides or consumes.
3. **Log every update in §7 (Agent Sync Log)** with date, track name, and concise summary of what changed.
4. **Do NOT delete existing items or raw-data references** — mark items `[x]` when complete or annotate scope changes inline.

---

## 1. Target Public Repository Architecture (7 Leaf Repos + 1 Clean Entry-Point Meta-Repo — Updated `v0.9.0`, 2026-12-01)

```text
project-89/coherence-lattice/        [CLEAN ENTRY-POINT META-REPO — SCAFFOLDED]
├── README.md                        Master map across all 7 repos + audience quick-starts
├── PROGRAM_MAP.md                   Theorem -> Dynamical Law -> Empirical Gate -> Code index
├── CONVERGENCE_LEDGER.md            Lightweight cross-track convergence log (`CONV-001+`) & next-wave queue [LIVE HERE]
├── OPEN_SOURCE_PUBLISHING_PLAN.md   Canonical multi-repo publishing & retirement plan [LIVE HERE]
├── Makefile                         Selective init (`make init-theory`, `make init-platonic`, `make init-compression`, `make init-all`) + `site-*` targets
├── .gitmodules                      Pinned release pointers to the active leaf repos:
│
├── foundation/                      --> project-89/Foundation                  [LIVE — 2,645 Lean nodes (Wave 25) + Living Mind]
├── platonic-manifolds/              --> project-89/platonic-manifolds          [LIVE — zero_nn v0.16.0, 112/112 pytest, EXP-NEXT-21]
├── geometry-of-consciousness/       --> project-89/geometry-of-consciousness   [LIVE HERE — cleaned, 0 leaks, self-contained Arm B]
├── coherence-compression/           --> project-89/coherence-compression       [LIVE v0.2.0 — Gates 1–18 + Protocol 5 FoldCoreArchive v0.2.2, 0 leaks]
├── coherence-anatomy/               --> project-89/coherence-anatomy           [PLANNED v0.9.0 — STANDALONE DIAGNOSTICS LIB]
├── llama.cpp-fold/                  --> project-89/llama.cpp-fold              [EXISTS IN ARCHIVE — NEEDS M8 PORT]
└── foldcore/                        --> project-89/foldcore                    [PLANNED — EVOLVES lohecore SLOT]

RETIRED / FROZEN PRIVATE LAB ARCHIVE (NEVER DELETE RAW SCRIPTS / JSONS):
legacy-monorepo/06_intelligence/coherence_lattice/  [RETIRING ENTIRE legacy-monorepo WORKSPACE -> FROZEN READ-ONLY ARCHIVE ONCE §2.7 CUTOVER COMPLETES]

DEFERRED SEPARATE PRIVATE/PUBLIC HISTORICAL ARCHIVE:
project-89/coherence-lattice-archive [OPTIONAL DEDICATED FILTERED LAB ARCHIVE — READ-ONLY; SANITIZE PER §2.7 BEFORE ANY PUBLIC PUSH]
```

### Why This Exact Split (Least Effort, Cleanest Boundaries)
- **One clean front door (`project-89/coherence-lattice`):** Almost empty (docs + `.gitmodules` + selective `Makefile` + interactive `site/`). Gives Michael and coding agents one full-stack workspace via `git clone --recursive`, while external contributors only clone the 1 leaf repo relevant to their field. Submodule pointers are bumped only at tagged releases (`v0.1`, `v0.2`), not on daily commits. Private `legacy-monorepo/06_intelligence/coherence_lattice/` (including `coherence-lattice-compression/`) stays **permanently preserved locally untouched** as the full historical research archive—never deleting raw scripts or data—while all *new* active work happens inside the clean submodules under `coherence-lattice/`.
- **Dedicated `platonic-manifolds` program repo:** Houses the reusable `zero_nn` analytical representation library (`nematic_lohe`, `nystrom`, `online_insert`, `causal_nematic`, `procrustes`, plus `v0.9.0` pure-physics Space $\oplus$ Gauge Coherence Capital & zero-backprop unsupervised operator discovery from `Exp 24A/C` & `Exp 25`), the **Platonic Rotation** paper, the **Zero-NN Platonic Manifolds (`E6`/`E7`)** program, and plug-in physical domain encoders (`domains/world_graph`, `domains/chemistry_2d`, `domains/chemistry_3d_r3d`, future biology/EEG/vision). Keeps `RDKit`/`PySCF`/`ChEMBL`/`Wikidata` cleanly decoupled from LLM KV compression (`coherence-compression`) and Lean 4 (`Foundation`), while providing an installable `zero_nn` utility package consumed by `foldcore`, `coherence-compression`, and external researchers.
- **Clean One-Way Split Between `coherence-anatomy` → `coherence-compression` (`v0.9.0` Upgrade):** Calling the entire transformer-physics and FoldCore program "compression" became misleading once the physics outgrew inference optimization. Splitting into a strict one-way DAG fixes both audiences:
  - **`project-89/coherence-anatomy`** exposes pure, deterministic Transformer & Video-DiT diagnostic primitives (kick/fold dynamics, spectral `PR`/IPR, `wilson_delta`, knife-edge & layer/head profiling, `Gates 2 & 7`, `FULL_MODEL_ANATOMY.md`) as a lightweight installable Python library (`coherence_anatomy`) with zero runtime/Rust bloat.
  - **`project-89/coherence-compression`** stays laser-focused as the **production inference & compression optimization stack** (`clr_optimize`, `clr_runtime`, `clr_runtime_rs`, `M7+M8` reversible unfold, `64K` re-basing, `Gate 18` portable memory, Video DiT dead-write pruning), declaring `coherence-anatomy` as a standard one-way dependency in `clr_optimize/pyproject.toml` so deterministic compression decisions import directly from `coherence_anatomy` with zero circularity.
- **Separate `llama.cpp-fold`:** Fork of upstream `ggml-org/llama.cpp`; keeping it separate preserves clean C++ builds and upstream rebases.
- **Separate `Foundation` vs. `geometry-of-consciousness` vs. `foldcore` (evolving `lohecore`):**
  - `Foundation` stays the timeless formal math & dynamical-law bedrock (Lean 4 `0 sorry` + `Living Mind` physics wind tunnel). General geometric laws learned from `Living Mind`, `Zero-NN`, or `FoldCore` get formalized in Lean 4 here.
  - `geometry-of-consciousness` stays its own clean, measurement-first preprint + falsifiable EEG/transformer protocol + static `site/`.
  - `foldcore` (evolving the `ON HOLD` `lohecore` slot while keeping all honest `Gate 19C–20B` negative closures intact) houses native/hybrid PyTorch/Triton sequence-folding & gauge-fold architecture experiments (`Gates 19–23B v2`, `Exp 24B`, Audits `Passes 4–12`) cleanly separated from `coherence-compression`, while 100% zero-NN pure-physics Space $\oplus$ Gauge solvers live in `platonic-manifolds` (`zero_nn`).

---

## 2. Per-Repository Publishing Specifications & Checklists

### 2.0 Entry-Point Meta-Repo: `project-89/coherence-lattice`
- **Role:** Thin workspace superproject + canonical ecosystem front door (+ matching `project-89/.github/profile/README.md`).
- **Status on 2026-12-14.** The entry repository exists privately. The public profile and Green Loom hub are live. See the [current launch](#current-launch) for release checks.
- **Contents (strictly minimal):**
  - `README.md`: Plain-language 4-layer map with tailored entry points for (a) mathematicians/physicists, (b) consciousness/neuroscience researchers, (c) LLM inference/compression engineers, and (d) next-gen architecture builders.
  - `PROGRAM_MAP.md`: Cross-repo lookup table mapping Lean theorem IDs ↔ Living Mind laws ↔ GoC protocols ↔ Compression Gates 1–18 ↔ LoheCore Gates 19C/19D+.
  - `.gitmodules` + `Makefile` (`init-theory`, `init-compression`, `init-lohecore`, `init-all`).
  - `CITATION.cff` (program-level citation pointing to individual repo citations).
- **Checklist:**
  - [x] Create empty repo `project-89/coherence-lattice` on GitHub.
  - [ ] Add `.gitmodules` as each leaf repo reaches public release tag `v0.1.0`.
  - [x] Mirror top-level map into `project-89/.github/profile/README.md`.

---

### 2.1 Track 1: `project-89/Foundation` *(Lean 4 Formal Core + Living Mind Wind Tunnel)*
- **Local Path:** Active canonical worktrees are `<workspace>/foundation-lean-integrate2` (`W2`) and `<workspace>/foundation-organism` (`O`), plus isolated Lean Wave 4 worktree `<workspace>/foundation-lean-wave4`. *(Note: `coherence_lattice/foundation/` inside `legacy-monorepo` is a historical decoy checkout and must NOT be treated as canonical `main`!)*
- **GitHub Remote:** `git@github.com:project-89/Foundation.git` *(currently private; `origin/main` live at `7f5b28658`)*
- **Audience:** Mathematicians, physicists, formal-methods researchers, dynamical-systems & continual-learning theorists.
- **License (already committed in `LICENSE` & `LICENSES/`):** Three-part split — **`Apache-2.0`** (Lean 4 proofs, `lakefile.toml`, `AXIOM_ALLOWLIST.txt`), **`CC-BY-4.0`** (prose, `DESIGN.md`, schemas, `generated/` views), **`AGPL-3.0-only`** (executable organism Python/Rust code, keeping networked derivatives transparent per `STEWARDSHIP.md`). `CITATION.cff` present.
- **Scope — IN:**
  - Lean 4 verified theorem library (`Foundation.lean`, `Foundation/`, `AXIOM_ALLOWLIST.txt`, `0 sorry`, strictly `⊆ [propext, Classical.choice, Quot.sound]`, `Tools/GenViews.lean`, CI certificates `certs/`).
  - Transformer/Lohe & organism bridge theorems: `NormalizedResidualRetraction.lean`, `GeneralizedDirectedLoheField.lean`, `MotherPrimitive.lean`, `MotherSpine.lean`, `SpineOrganismBridge.lean`, `MotherSpineSU2SL.lean`, **`HopfBellObstruction.lean`** (`31` thms, `7` nodes — on `origin/main`), plus Opus-5.5-`PASS` Wave 4 modules staged in `foundation-lean-wave4` (`01aa34408`): **`DicyclicDihedralObstruction.lean`** (`45` thms, `7` nodes) and **`FrobeniusSchurObstruction.lean`** (`72` thms, `14` nodes).
  - `Living Mind` core coupled-oscillator organisms & Opus-5.5-audited preregistered studies (`experiments/lm_core/organism/`, `DESIGN 11.1–11.371`):
    - **Live on `origin/main` (`7f5b28658`):** `d394` (`W_seq` v2.1), `d395` (`Q_8` vs. `D_4` rank-matched control), `d396` (`SU(2)` shared twin v2.4), `d397` (Mute-Home Part A dev archive), `d398` (`v1` mouth arbitration), `d399` (`W_seq` v2.2 falsifiers), `d400` (`Dic_3/D_6` & `Q_16/D_8` geometry falsifier), `d401` (uncapped `S9` 2×2 ablation & exposure/maturity failure boundaries).
    - **Local lock `12e1fb544` + Opus-5.5-cleared Wave 4 queue (pending `d402` lock window):** `d402_mute_home_partB` (`bank_target="unit0_phasor"` code `APPROVE-TO-COMMIT`, Stage 2 Fresh Gate `2601–2616` **`GATE_PASS_PROCEED_TO_COHORT1`** `16/16`, `p_ni = 1/65536`; `R13(b)` full-scale dev `1303` running, Cohort 1 `165 CPU-h` held), `d404_extraspecial32_fs` (order-32 extraspecial `2^{1+4}_+` vs. `2^{1+4}_-`, `4/4` Holm `p = 2.44e-4`, Dyson $\mathbb{R}/\mathbb{C}/\mathbb{H}$ commutant-field ordering, Opus 5.5 Round-2 `PASS-WITH-REPAIRS`, all fixes closed), `d405_wseq_autonomous_clock` (`r√N` clock-noise law + stimulus-gated FHN global homeostat, `0/20` `D→A`, Opus 5.5 Round-2 `PASS-WITH-REPAIRS`, all fixes closed), and `d403_v1_pair_consistency` (pair-level consistency + decoupled multi-readout, currently running fresh `271–285`).
- **Scope — OUT:** Heavy GPU LLM pretraining (`lohecore`), 8B–30B model compression tooling (`coherence-compression`), standalone GoC preprint/EEG site (`geometry-of-consciousness`).
- **Python Package Boundary for `project-89/lohecore`:** Expose `experiments/lm_core/organism/` core modules (`substrate.py`, `dynamics.py`, `organism.py`, `gate.py`, `bank_target`, plus future continuous-clock homeostat `refrac_mode=5`) as a minimal, zero-study-dependency installable package (`lm-core-organism` via `pyproject.toml`, pinned by release tag) so `lohecore` can import the live continuous-time $dK/dt \neq 0$ substrate cleanly without copying code or pulling Lean 4.
- **Blocking Checklist *(Foundation / Living Mind Agent — synced 2026-11-26)*:**
  - [x] Confirm canonical `origin/main` SHA (`7f5b28658`), exact Lean node count (`1,904` on `origin/main` → **`2,388` `GenViews` / `foundationctl check` nodes** on unified local `coherence-lattice/foundation main @ 11d395545` & `foundation-lean-unified @ 11d395545`, pinned in `coherence-lattice @ 2125ac3`, `0 sorry`, `PROGRAM CHECK PASS: 31 claims, 21 packets, 2542 events, 18 organs, 2388 Lean nodes`, adding Opus/Fable-audited Modules 12–16, `SpectralLoheNystromDuality`, `CausalBurgShermanMorrison`, and five failure-driven Fable 5.2 `0 P0 / 0 P1` overnight Modules 17–21: `ScaleInvariantActiveProbingLaws`, `OutOfSampleSpectralTransferLaws`, `ExchangeableSlotCollapseLaws`, `RingBufferRoPEKVShareLaws`, and `IsotropySNRTradeoffLaws`), and all 6 Foundation anti-drift gates green.
  - [x] Confirm promotion status of Wave 2 (`d394–d398`) + Wave 3 (`HopfBellObstruction`, `d399–d401`, live at `7f5b28658`) + Wave 4 Opus-5.5-cleared queue (`d402` Stage 2 Gate PASS at local `12e1fb544`, `d404`, `d405`, Track 4E Lean 4; `d403` and `R13(b)` dev `1303` in flight).
  - [ ] Integrate Wave 4 Opus-5.5-cleared queue (`foundation-lean-wave4` `01aa34408` + `d404` + `d405` + `d403` once audited) onto `W2` after `d402` Cohort-1 lock window closes, and audit/prune stale legacy worktrees (`wt-*`).
  - [ ] Refresh top-level `Foundation/README.md` from `1,884` nodes / `DESIGN 11.360` to `1,925` nodes / Wave 4 (`HopfBellObstruction`, `d394–d405`), add Ecosystem Footer (§4), and add clean `pyproject.toml` boundary for `lm_core.organism`.
  - [ ] Confirm public hygiene decision on `523` historical study/scratch files under `experiments/lm_core/organism/studies/` (+ `scale/thresholds.py`) that reference `<local-home>/` local archive paths (`Foundation/` Lean files and `README.md` have `0` hits), verify `project-89/.github/profile/README.md` claim-hygiene alignment (retire stale "Navier-Stokes proved" / "α derivation complete" claims!), then flip `project-89/Foundation` public at tag `v0.1.0`.

---

### 2.2 Track 2: `project-89/geometry-of-consciousness` *(Falsifiable Consciousness & Intelligence Framework)*
- **Local Path:** `coherence_lattice/papers/standalone/geometry-of-consciousness/` *(independent git repo; clean `master` at `e8cc505`)*.
- **GitHub Remote:** `[PENDING: git@github.com:project-89/geometry-of-consciousness.git — no remote configured yet]`.
- **Audience:** Consciousness researchers, cognitive neuroscientists (EEG), interpretability & AI-science researchers, philosophers of mind.
- **License (already committed in `LICENSE.md` & `LICENSES/`):** Dual-licensed **`CC-BY-4.0`** (preprint, essay, `site/`, protocols, preregistrations, audits, data) + **`AGPL-3.0-only`** (executable code & analysis scripts), harmonized with `project-89/Foundation` (`beb4b7f`). `CITATION.cff` present.
- **Scope — IN:**
  - `ESSAY.md` (*What Shape Is a Mind?*), `GEOMETRY_OF_CONSCIOUSNESS.md` (preprint `v3.1`), `CITATION.cff`, `LICENSE.md` / `LICENSES/`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`.
  - `preregistrations/`, `protocols/`, `audits/`, `experiments/` (including `2026-08/10` GPT-2 batteries, portable ladder template, and **`2026-11-ladder-armB-pythia410m/`** — Opus-5.5-audited Arm B `Pythia-410M × 10` checkpoints + GPT-2 CPU↔CUDA replication committed at `e8cc505`), and interactive web edition `site/` (`2fb9dd8`).
  - Explicit links to `Foundation` Lean theorems (`beb4b7f`, synced to `ea49c9566`) and implications for next-gen closed-loop architectures (`LoheCore` + `Living Mind`).
- **Scope — OUT:** Lean toolchain source (`Foundation`), LLM compression code (`coherence-compression`), `LoheCore` training code (`lohecore`).
- **Blocking Checklist *(GoC Sync — verified 2026-11-26)*:**
  - [x] Confirm current preprint version (`v3.1`), interactive `site/` (`2fb9dd8`), harmonized licensing (`beb4b7f`), and Opus-5.5-audited Arm B (`Pythia-410M × 10` + GPT-2 CPU↔CUDA replication at `e8cc505`). *(Honest open gaps preserved in `README.md`: curvature instrument failed its validation ruler so not run; model ladder paused with 2 rungs done; human EEG positive control not yet run.)*
  - [x] **Moved into `coherence-lattice/geometry-of-consciousness/` (`2026-12-03`):** Bundled `raw/goc_armB_g4.tar.gz`, `exec_armB.py`, and `raw/g4_ref/` so `recompute_armB_audited.py` executes 100% self-contained with `0` numerical diffs vs `e8cc505`; scrubbed all local path strings (`0` leaks verified by new `experiments/tests/test_repo_integrity.py`); added `.github/workflows/ci.yml`, `repository-code` in `CITATION.cff`, and Ecosystem Footer in `README.md`; registered in `coherence-lattice/.gitmodules`.
  - [ ] Create `project-89/geometry-of-consciousness` on GitHub, add remote, push clean `master` (`v0.1.0`), and optionally enable GitHub Pages for `site/`.

---

### 2.3 Track 3: `project-89/coherence-compression` *(Standalone Transformer & Video-DiT Compression Stack — Consumes `coherence-anatomy`)*
- **Local Standalone Path:** `<workspace>/coherence-lattice/coherence-compression/` *(currently materialized at clean `v0.1.0` `7cbd6f3`, zero FoldCore mixed in, NOT pushed yet; source raw archive permanently preserved in `legacy-monorepo/.../coherence-lattice-compression/` & `video-coherence-compression/`)*.
- **GitHub Remote:** `[NEW: git@github.com:project-89/coherence-compression.git]`.
- **Audience:** LLM & Video-DiT inference/systems engineers optimizing existing models with deterministic physics.
- **Dependency Boundary (`v0.9.0`):** `clr_optimize/pyproject.toml` declares `coherence-anatomy` as a clean one-way dependency (`from coherence_anatomy import ...`) so compression rules consume deterministic diagnostic primitives without duplicating anatomy code or bloating `coherence-anatomy` with runtime/Rust crates.
- **Scope — IN:**
  - **Canonical Compression Docs & Audits:** `LOHE_COMPRESSION_SOURCE_OF_TRUTH.md` (`v2.6.1`, updated for open-source — removing provisional patent hold banner!), `LOHE_COMPRESSION_REGISTRY.yaml` (`v2.6.1`), `PUBLIC_COLLABORATION_BRIEF.md` (`v1.4.1`), and ALL verbatim Claude Opus adversarial audit reports (`docs/analysis/OPUS_*.md`).
  - **Empirical Compression Gates (1–18 optimization & portability suite):** Curated scripts (`gates/gate*.py` through Gate 18) + raw JSON artifacts (`results/gate*.json`), including:
    - True streaming `M7+M8` reversible unfold (`Gate 16A`, `Qwen3-8B` 16K `20/20`), Sub-linear RG Semantic IVF (`4.74×` fewer nodes, `p=0.0020`).
    - Cross-family IR radar robustness across 5 families (`Qwen3-8B`, `Gemma 4 26B`, `DeepSeek-V2-Lite` MLA `Gate 17A`, `Qwen3-30B-A3B` `Gate 16B`).
    - `64K` Window-Anchored Content-Frame Position Re-Basing (`Gate 17D`, `12/12` at `0.39%` attended history).
    - Platonic Portable Memory (`Gate 18`: Base→Chat MLA `20/20` including 3-bit KIVI; cross-tokenizer `Qwen3 ↔ Llama-3` `198/200 = 99.0%` Top-1 on hidden states & native `M8` IR-Key centroids).
    - Honest falsifications & scoped controls (`Gate 16B/17B` MoE/dense specialization trade-offs, retired Anderson-IPR, withheld `Gate 17C` spectroscopy, `diag(γ)` OV demotion).
  - **Compression Packages:** `clr_optimize/`, `clr_runtime/`, `clr_runtime_rs/` (importing diagnostic probes from `coherence-anatomy` once §2.3A is extracted).
  - **Cross-Modality Module (`modalities/video_dit/`):** Clean export of `video-coherence-compression/` (MiniMax-H3 Block-49 exact dead-write pruning, `72/72` byte-identical).
- **Scope — OUT:** Standalone diagnostic/anatomy library & `knife_edge` paper (extracted cleanly to Track 3A `coherence-anatomy`), `Gate 19–23B` & `Exp 24B` (`FoldCore` goes to Track 5 `foldcore`!), pure-physics zero-NN Space $\oplus$ Gauge solvers `Exp 24A/C` & `Exp 25` (`platonic-manifolds` / `zero_nn`), raw `out/`/`artifacts/` multi-GB checkpoints, old exploratory `HANDOFF_*.md` / patent drafts (all preserved untouched in `legacy-monorepo`).
- **Current Standing & Checklist *(Owner: Compression / Anatomy / FoldCore Agent)*:**
  - [x] Gates `15, 16A, 16B, 17A/B/D, 18A/B` completed, downloaded, and verified on disk.
  - [x] Opus Passes `1A/1B/1C/2/3B/3C` completed and saved verbatim.
  - [x] Ship `SoT v2.6.1`, `Registry v2.6.1`, and `Public Brief v1.4.1` incorporating all Opus Pass `3B + 3C + 4` findings (including Pass 3C P0-1 Gemma checkpoint provenance note & P0-2 Qwen router double-softmax label directly verified from HuggingFace `Qwen3MoeTopKRouter.forward`, Gate 17C withholding, Gate 19C Pass 4 audit, and removing internal patent-hold headers per open-source decision). Local milestone tagged `coherence-compression-milestone-v2.6.1`.
  - [x] Scrub local paths (`<local-home>/`), private GCP/Argos infra (`<private-gcp-project>` / service accounts), internal hold notices, and pre-audit April 2026 drafts (`0.96/√d`); write Opus-aligned sub-package READMEs + `LICENSE` (`Apache-2.0`) + `CITATION.cff` + root `README.md` with Ecosystem Footer (§4) + `.github/workflows/ci.yml` + `tests/test_public_repo_integrity.py`.
  - [x] Export clean standalone git repo into `<workspace>/coherence-lattice/coherence-compression` (nested submodule inside mother repo `coherence-lattice/`, `v0.1.0` `7cbd6f3`, `0` leaks, `0` stale doc claims, Python + Rust test suites verified; NOT pushed yet, keeping all raw history untouched in private `legacy-monorepo`).
  - [ ] **`v0.2.0` Decoupling Pass (after §2.3A `coherence-anatomy` materializes):** Verify `coherence-compression` stays 100% standalone & clean of FoldCore/R&D clutter, wire `clr_optimize/pyproject.toml` to import shared diagnostic primitives from `coherence-anatomy`, and confirm all Python + Rust tests pass.

---

### 2.3A Track 3A (NEW `v0.9.0`): `project-89/coherence-anatomy` *(Deterministic Transformer & Video-DiT Physics Diagnostics)*
- **Target Standalone Path:** `<workspace>/coherence-lattice/coherence-anatomy/` *(new submodule inside `coherence-lattice/`; curated from preserved archival sources in `legacy-monorepo/.../coherence-lattice-compression/`)*.
- **GitHub Remote:** `[NEW: git@github.com:project-89/coherence-anatomy.git]`.
- **Audience:** Mechanistic interpretability researchers, ML physicists, and engineers building deterministic model-analysis or optimization pipelines.
- **License (Layer 1 Open Science):** **`Apache-2.0`** (Python diagnostic package & scripts) + **`CC-BY-4.0`** (papers, anatomy docs, audits). `CITATION.cff` included.
- **Reusable Python Package Boundary (`coherence_anatomy` via `pyproject.toml`):**
  - Lightweight install (`numpy`, `torch` optional for live hooks) exposing deterministic anatomy probes: paired kick magnitude ($\|w_h\|/\|x\|$) & mean-bias fold diagnostics, spectral Participation Ratio (`PR`) / IPR & Wilson-delta sensitivity (`wilson_delta`), UV/IR RoPE frequency cutoff splits, dead-write / knife-edge regime detectors, and cross-model Platonic basin metrics.
  - Consumed directly one-way by `project-89/coherence-compression` (`clr_optimize`) and referenced by `foldcore`, `geometry-of-consciousness`, and `platonic-manifolds`.
- **Scope — IN:**
  - `coherence_anatomy/` installable Python diagnostic library + `pytest` suite.
  - Core anatomy documentation & papers: `FULL_MODEL_ANATOMY.md`, `MLP_PARADIGM_VIEW.md`, `GEOMETRIC_STANDING_2026-07-08.md`, `papers/knife_edge/` (honest knife-edge falsification), and paired anatomy gate receipts (`Gates 2, 7`, `wilson_delta` scripts/JSONs, relevant Opus audit excerpts).
- **Scope — OUT:** Inference compression runtimes (`clr_runtime`, `clr_runtime_rs`, `llama.cpp-fold`), KV-cache/pruning engines (`coherence-compression`), native FoldCore architectures (`foldcore`), Lean 4 source (`Foundation`).
- **Checklist:**
  - [ ] Scaffold `<workspace>/coherence-lattice/coherence-anatomy/` with `pyproject.toml`, `coherence_anatomy/` diagnostic package, `pytest` suite, `LICENSE` (`Apache-2.0`/`CC-BY-4.0`), `CITATION.cff`, and Ecosystem Footer (§4).
  - [ ] Curate clean exports of `Gates 2, 7`, `wilson_delta`, `FULL_MODEL_ANATOMY.md`, and `papers/knife_edge/` from `legacy-monorepo/.../coherence-lattice-compression/` (leaving all originals untouched in `legacy-monorepo`).
  - [ ] Register `coherence-anatomy` in `coherence-lattice/.gitmodules`, `README.md`, `PROGRAM_MAP.md`, and wire `coherence-compression/clr_optimize` to depend cleanly on `coherence-anatomy`.

---

### 2.4 Track 4 · `project-89/llama.cpp-fold` (experimental GGUF runtime)
- **HOLD** extended context and token rollback on [llama.cpp-fold](llama.cpp-fold/) at `df1494949`. Use `make init-fold` for [local reproduction](docs/FOLD_RUNTIME.md#local-reproduction-only).
- The submodule uses `project-89/llama.cpp-fold` as its origin. The original Wayfaring checkout uses `fold` for this fork and keeps pushes to upstream disabled.
- **Audience:** Local LLM users, Apple Silicon / Metal / CUDA runtime engineers, `llama.cpp` community.
- **Scope — IN:**
  - `M5` (CLR mixed-bit KV + RR) + `M7` ($O(\log T)$ Monoid Fold-KV + reversible index-triggered unfold) + **upgrade port of Nov 2026 certified mechanisms** (`M8` clean post-quant IR / latent centroid radar + sub-linear Semantic IVF, 100%-compressed streaming prefill from `Gate 16A`, 64K window-anchored content-frame re-basing from `Gate 17D`, and DeepSeek MLA latent centroid radar from `Gate 18`).
  - `FOLD_RUNTIME_README.md` benchmarks (Gemma 4 26B flat `44.5–46 t/s`, `13.2 GB` RSS `2K → 524K`, $T \le W$ byte-identical).
  - Reproducible build & benchmark commands (`llama-bench` / needle verification scripts).
- **Scope — OUT:** Python research scripts (`coherence-compression`), `LoheCore` PyTorch training (`lohecore`).
- **Checklist:**
  - [x] **PRELIMINARY / EXPLORATORY** · Audit `8b26466f` reproduced three CPU defects. The separate four-arm study failed its preregistered superiority test against linear RoPE alone.
  - [ ] On a corrected pin, verify key rotation, suffix replacement and per-layer capture or explicit rejection. Preserve the [original witnesses and null result](docs/FOLD_RUNTIME.md#release-checks-and-receipts).
  - [ ] Require fresh, preregistered evidence on the intended model and backend before claiming better recall, longer context or a speedup.
  - [x] Verified current branch `fold-kv` (`df1494949`, `+7,337` lines across 57 files over `ggml-org/llama.cpp` b8668 `5d3a4a7da`) — currently implements July 2026 `M5 + M7` Fold-KV & raw-cosine unfold prototype.
  - [ ] Port Nov 2026 certified mechanisms (`M8` post-quant IR radar + Semantic IVF, 100%-compressed streaming prefill, `Gate 17D` 64K content-frame re-basing, optional MLA latent radar) into `llama.cpp-fold` and verify `llama-fold-bench` on Metal + CUDA.
  - [ ] Confirm provisional/open-source clearance, remove the internal publication-hold notice from `FOLD_RUNTIME_README.md`, link cleanly to `project-89/coherence-compression` (methodology/audits) + Ecosystem Footer (§4), and confirm MIT license compatibility with upstream `llama.cpp`.

---

### 2.5 Track 5: `project-89/foldcore` *(Evolves `lohecore` Slot — Native & Hybrid Non-Abelian FoldCore Architectures + Honest Negative-Closure Ledger)*
- **Target Standalone Path (`v0.9.0`):** `<workspace>/coherence-lattice/foldcore/` *(curated from preserved archival staging in `legacy-monorepo/.../coherence-lattice-compression/scripts/analysis/{colab_gates/gate19*,gate20*,gate22*,gate23*,exp24b*}`, `results/`, and `docs/analysis/OPUS_*` / `FABLE52_*`)*.
- **GitHub Remote:** `[NEW: git@github.com:project-89/foldcore.git — evolves ON HOLD project-89/lohecore slot; preserves all Gate 19C–20B honest negative closures with NO unverified efficiency claims]`.
- **Audience:** Frontier ML architecture researchers, PyTorch/Triton engineers, local-AI builders.
- **Scope — IN (`v0.9.0`):**
  - Clean `foldcore/` Python + Triton research package consolidating native/hybrid sequence-folding & gauge-fold architecture work (`Gate 22C` Anatomy-Native KV-share, `Gate 23A/23B v2` FoldCore + Cold-Index Coherence Capital + Non-Abelian $SO(d)$ Gauge Fold, `Exp 24B` 4-arm Lean-guided MPS ablation showing monotonic OOD lifts and honest unsupervised SGD boundary vs pure physics).
  - Full archival negative-result transparency for legacy `LoheCore` (`Gates 19C–20B`, all receipts, evaluators, and Opus/Fable Pass 4–12 closure audits — explicitly preserving killed wall-clock labels on `LoheV4`/`LoheV5` and zero unsupported efficiency claims).
  - **Hybrid Coupling Layer (`foldcore/living_mind_bridge.py`):** Clean interface coupling FoldCore's $I_{\mathrm{base}} \oplus Q_{\mathrm{fiber}}$ state chart to `Foundation`'s continuous $dK/dt \neq 0$ `Living Mind` loop and `platonic-manifolds` (`zero_nn` analytical Space $\oplus$ Gauge operators).
- **Scope — OUT:** Legacy pretrained transformer compression (`coherence-compression`), standalone model diagnostics (`coherence-anatomy`), 100% zero-NN pure-physics Space $\oplus$ Gauge analytical solvers (`Exp 24A`, `Exp 24C`, `Exp 25` → live natively in `platonic-manifolds` / `zero_nn`), Lean 4 compiler proofs (`Foundation`), EEG/GoC website (`geometry-of-consciousness`).
- **Current Standing & Checklist *(Owner: Compression & LoheCore Agent — Opus Pass 4 Complete 2026-11-26)*:**
  - [x] `Gate 19C` pre-run audited by Opus (all 3 P0 + 10 P1 fixed, 9/9 CPU unit tests passed, Amendment `v1.0.1` approved with 5 conditions).
  - [x] `Gate 19C` Stages `0 + 1A + 1B + 2A + 2B` ALL COMPLETED, downloaded (`gate19c_stage_1_all_20261125.json`, `gate19c_stage_2_all_20261125.json`), and evaluated in one deterministic Holm pass (`eval_gate19c_holm.py` → `gate19c_holm_summary_20261126.json`).
  - [x] **Opus Pass 4 Post-Run Audit (`OPUS_PASS4_GATE19C_AUDIT_2026-11-26.md`):** Verdict = **`FAIL` on pre-registered program** (`3/11` narrow passes `E4a/E5a/E5c`, `8/11` fails `E2/E3a/E3b/E4b/E4c/E5b/E6/E7`, `1` untestable `E8`). Non-Abelian `SU(2)` attribution unsupported (`T²` averaged higher on $A_5$: `8.06` vs `6.95`); Pillar 4 `sep`/`dth` triggers retired (`35/36` Pareto-dominated); most robust positive is **Pillar 2 (`split_fiber_llama_4L`)**; CPU causality/batch audit (`Opus P0-2`) closed cleanly (`0.000e+00` across all 10 arms). **Spin-out of `project-89/lohecore` explicitly HELD per Opus Pass 4 until `Gate 19D` clears P0 controls.**
  - [x] **Gate 19D (`LoheCore-v3` Closure, `script_sha=eda7280f4ba89bf5`) Completed & Opus Pass 5 Audited (`OPUS_PASS5_GATE19D_AUDIT_2026-11-27.md`):** Audit verdict = **`CONDITIONAL PASS` (zero P0; all P1/P2 clearance items closed in `GATE19D_DEVIATIONS_AND_PROVENANCE_2026-11-27.md`)**. Gate outcome: `D1 ✗, D2 ✗, D3 ✗, D4 ✗, D5' ✓` (`8/8` `100%` on homomorphic $A_5$ `OOD128`, exact sign `p = 0.0039`, `7/8` faithful $A_5 \hookrightarrow SO(3)$ copy defect `< 0.05`), `D6' ✗` (ties surjective $SO(4)^{16}$ `homo_orth_rnn` `0.9939`). **`project-89/lohecore` spin-out HOLD MAINTAINED (`D1 ∧ D4` failed).**
  - [x] **Gate 19E (`LoheCore-v4` Unified Platonic Core, `script_sha=93b67b0f047321eb`) Completed & Opus Pass 6 Audited (`OPUS_PASS6_GATE19E_AUDIT_2026-11-27.md`):** Audit verdict = **`CONDITIONAL PASS` (zero P0; P2 closures in `GATE19E_DEVIATIONS_AND_PROVENANCE_2026-11-27.md`)**. Gate outcome (`m = 5`): **`3/5` PASS** (`E1 p_holm=0.0080`, `E4 p_holm=0.0013`, `E5 p_holm=0.0349` — bundled `12L` recipe `45.62` vs Gaussian `split_fiber_llama_12L` `46.29` at `1.29–1.34×` step time), `E2/E3` FAIL (**step-gauge $R_s$ dropped**). **`project-89/lohecore` spin-out HOLD MAINTAINED** until `Gate 19F` (`2×2` + `Z_perm` + wall-clock parity) isolates architecture (`F1`) vs. portable `Z_math` init (`F3`) vs. low-rank/temperature dynamics (`F4`).
  - [x] **Gate 19F (`v1.0.2-zipf-geometric`, `script_sha=9d52527cb86837cc`, `eval_sha=d7ac4eb94615be8d`, `n = 8` seeds `[711..718]`) Completed & Opus Pass 7 Audited (`OPUS_PASS7_GATE19F_AUDIT_2026-11-27.md`; `P0-1`, `P0-2`, `P1-1..P1-7` closed in `GATE19F_DEVIATIONS_AND_PROVENANCE_2026-11-27.md`):**
    - **Architecture Axis (`NO_LOHECORE_ARCHITECTURE_CLAIM`):** `LoheV4NonRecurrent12L` showed no per-step or wall-clock advantage (`F1 = +0.00406` `p_holm=1.0` `3/8`; `F2 = +0.08079` `0/8`; `F5 = +0.05593` at valid wall-clock ratio `1.0389` `0/8`, `+32.7%` loop time, widening context gap). Gate 19E's bundled `12L` win replicated (`-0.01605`, `8/8`) and is attributable to `Z_math` initialization (`≈125%` init). **`project-89/lohecore` spin-out remains ON HOLD with no performance claims.**
    - **Initializer Axis (`SEMANTIC_Z_MATH_INIT_ELIGIBLE_FOR_SPINOUT` — strictly scoped):** `Z_math` (`F3 = -0.02011` `p_holm=1.16e-4`, `F4 = -0.05374` `p_holm≈3.2e-7`, `8/8`) may proceed as a **co-occurrence-derived initializer** (e.g., via `project-89/platonic-manifolds` / `zero_nn`), shipped transparently alongside the `Gate 19F` harness and the plain negative architecture result, explicitly documenting its unit-norm Gaussian `N(0,1/D)` baseline, `52.8s` build cost, calibration-only 5% `Zperm` parity scope, and GloVe/PMI-SVD prior art.
  - [x] **Gate 20B (`v1.1.1`, `script_sha=fb9b987d4315a3d0`, `eval_sha=1f2708b436c988d4`, `lr_file_sha=eb70d5689cd2ea45`, `git_commit=b742756a2b97`, `n = 8` seeds `[801..808]`) Completed & Opus 5.5 Pass 8 FULL `PASS` (`OPUS_PASS8_GATE20B_AUDIT_2026-11-28.md` & `GATE20B_PASS8_CLOSURE_2026-11-28.md`, commit `b0f4740a7`; C1 raw recompute & C2 git ancestry CLOSED):**
    - Killed both **`LoheV5` middle-looped** (`+0.0691` nats, `8/8`, `p = 5.6×10⁻⁹` → `KILL_LOHEV5_LOOPED_LM_AT_THIS_SCALE_AND_GATE_RANGE`) and **`LoheV4` front-nematic** (`+0.0353` nats, `8/8`, `p = 1.4×10⁻⁷` → `KILL_LOHEV4_FRONT_NEM_INFERIOR_AT_WALL_CLOCK_AND_THIS_SCALE`) at matched wall-clock (`779.2 s/run`; throughput results from `14–25%` fewer steps; per-step untested; `A4` waist PR wider than prelude).
    - **Publishing rule (Opus 5.5 §3.6):** Publish the negative result openly with the preregistration, all four JSON receipts (`gate20b_{verify_gpu,lr_frozen,main,holm_eval}_20261127.json`), evaluator, and closure script (`pass8_gate20b_c1_closure.py`). `LoheV4`/`LoheV5` code may ship only as research code explicitly labelled **"killed at wall-clock at ~9.5M"**; **both are removed from every efficiency release list** and `project-89/lohecore` remains **ON HOLD**.
  - [x] **Gate 20A (`v1.1.2`, `script_sha=661055f72c3dd3c4`, `git_commit=f66fbe5ee7ef`) — INCOMPLETE (`40/56` confirmatory runs; Colab 24h expiry), Rescued & Audited by Claude Fable 5.2 (`FABLE52_PASS8_GATE20A_PARTIAL_AUDIT_2026-11-28.md`, `0 P0`; `P1-1..P1-4` closed in `rescue_gate20a_partial_4of6.py`, commit `27b4e1c09`):**
    - `A1 PASS` (`-0.0235`, `8/8`, `44.79` vs `45.85` PPL), `A2 FAIL` (`+0.0137`, `0/8` → `BEATS_STANDARD_GPT2_UNIT_SCALE_ONLY_SCALE_CONFOUNDED`), `A3 FAIL` (`+0.0505` vs Levy, Goldberg & Dagan 2015 `pmi_svd_unit` `42.58` PPL, `0/8` → excludes `Z_MATH_BEATS_ALL_3_DEFAULT_PRIOR_ART_BASELINES`; `A4` DirSVD and `A5` GloVe unrun so prior-art axis undetermined), `A6/A7 FAIL` (`NO_NON_AMORTIZED_TOTAL_WALL_CLOCK_WIN`; `z_math_unit` vs `gpt2_wall` `-0.0022`, `p = 0.195`). Exploratory `pmi_svd_unit` beat `gpt2_std002` by `0.0739` nats (`8/8`) with `141.6 s` non-amortized overhead (`50.6 s` build + `90.9 s` SVD, `1.093×` `gpt2_wall`; no wall-matched comparison run).
    - **Publishing rule:** Withdraw any standalone LM-initializer spin-out efficiency/prior-art advantage claim for `Z_math`; publish the `40/56` rescued receipts honestly labelled `INCOMPLETE` alongside `Gate 19F`/`20B`.
  - [x] Evaluate exploratory **`Gate 22` (`Anatomy-Native LoheCore`, `EXP-NEXT-09`)** CPU pilot + Fable 5.2 audit (`Gate 22B`/`22C` closed in Pass 10–11; evolved into `Gate 23A/23B v2` FoldCore + `Exp 24B` 4-arm MPS ablation).
  - [ ] Scaffold `<workspace>/coherence-lattice/foldcore/` (`v0.1.0`) curating `Gates 19–23B v2`, `Exp 24B`, and Audits `Passes 4–12` from the preserved `legacy-monorepo/.../coherence-lattice-compression/` archive, register in `coherence-lattice/.gitmodules`, and freeze `legacy-monorepo/.../coherence-lattice-compression/` as read-only archival R&D (zero deletions).

---

### 2.6 Track 6: `project-89/platonic-manifolds` *(Zero-NN Representation Geometry, Platonic Rotation & Cross-Modal Physical Domains)*
- **Local Standalone Path:** `<workspace>/coherence-lattice/platonic-manifolds/` *(nested submodule inside mother repo `coherence-lattice/`, `v0.1.0`, NOT pushed yet; source staging & full raw lab archives remain preserved in `legacy-monorepo/06_intelligence/coherence_lattice/experiments/{zero_nn_platonic_plm,zero_nn_e7_frontier,r3d_zero_nn_electron_density}` and `papers/publication/{platonic_rotation,zero_nn_platonic_manifold,zero_nn_3d_molecular_resonance}`)*.
- **GitHub Remote:** `[NEW: git@github.com:project-89/platonic-manifolds.git]`.
- **Audience:** Representation-learning theorists, spectral geometers, computational chemists, multimodal / AI-for-science researchers.
- **License (Layer 1 Open Science):** **`Apache-2.0`** (reusable `zero_nn` library, domain encoders, benchmarks, tests) + **`CC-BY-4.0`** (papers, pre-registrations, verbatim Opus audits, JSON result summaries). `CITATION.cff` included.
- **Reusable Python Utility Boundary (`zero_nn` via `pyproject.toml`):**
  - Core install requires **only `numpy` + `scipy`** (`pip install -e .`); optional extras `[chem]` (`rdkit`), `[dft]` (`pyscf`), `[llm]` (`torch`, `transformers`).
  - Exposes `zero_nn.nematic_lohe`, `zero_nn.nystrom`, `zero_nn.causal_nematic`, and `zero_nn.procrustes` so `lohecore` (`Gate 19E/19F` `Z_math` & causal prefix nematic), `coherence-compression` (`Gate 18` portable charts), `Foundation`, and external users can initialize and align Zero-NN manifolds cleanly with zero neural weights.
- **Scope — IN:**
  - **Core Library (`zero_nn/`):** Exact InfoNCE ↔ Nematic Lohe / Higham NCM solver, Fenichel Nyström spectral solver, `<1 ms` zero-drift online insertion (Nyström & Frozen-Bath Lohe), strictly causal prefix nematic anti-collapse (`0.0e+00` leakage), rigid $O(d)$ Procrustes / CSLS-ICP, and cluster-bootstrap + Holm statistical testing.
  - **Plug-in Physical Domains (`domains/`):** `world_graph` (`E6 v4` / `E7a` / `E7b`), `chemistry_2d` (`E7c` ChEMBL FDA drugs), `chemistry_3d_r3d` (`R3D v0–v3.2` exact Waasmaier–Kirfel Debye electron density + pH 7.4 electrostatics + $O_h$-aligned 302-pt Lebedev surface ESP + PySCF `B3LYP/def2-SVP` DFT validation), extensible to **Space $\oplus$ Gauge physical domains** (`domains/reactions_gauge/` for chemical reactions as non-Abelian gauge operators; `domains/biology_cells/` for cellular perturbation manifolds such as `google/cellgemma-e4b`, $R^\top$ inverse drug design, and `CellGemma → Gemma 4 E4B-it` cross-model steering, plus EEG/vision/audio). **Graduation Rule (`v0.9.1`):** Keep lightweight analytical domain encoders and zero-NN benchmarks inside `platonic-manifolds/domains/` while the focus is universal Space $\oplus$ Gauge geometry; spin out a dedicated leaf repo (e.g., `project-89/coherence-bio` or `project-89/coherence-science`, consuming `platonic-manifolds` via `pip`) **only if/when** applied biology/chemistry requires heavy domain stacks (`scanpy`/`anndata`, `OpenMM` MD, co-folding/docking, multi-GB single-cell atlases like Tahoe-100M/L1000, or standalone virtual-screening pipelines).
  - **Focused Papers (`papers/`):**
    - `00_platonic_rotation/` — *The Platonic Rotation* (7-encoder `99.3%` Gemini ↔ OpenAI orthogonal alignment & PCS).
    - `01_zero_nn_platonic_manifold/` — **Paper A**: *The Analytical Shape of Shared Representations* (pure math + Lean 4 + 5-LLM `E6 v4` & `E7b`, zero chemistry, 1-command CPU `reproduce.py`).
    - `02_3d_molecular_resonance/` — **Paper B**: *From 3D Electron Clouds to Human Language* (`E7c` 2D steering + `R3D v0` 7/7 gates + PySCF DFT + 16-arm novel-scaffold benchmark; scaling to `R3D v1` + `1,000+` drugs).
  - **Verbatim Audits & Frozen Results (`audits/`, `results/`):** All Opus pre-run/post-run audits (`E6 v4`, `E7 v1.1.1`, legacy Resonance Atlas audit) and compact JSON benchmarks.
  - **Links to `Foundation` Lean 4:** Pins exact Lean 4 theorem IDs from Modules 1–11 (`2,092` `GenViews`-verified nodes, `0 sorry`, including `PlatonicProcrustes.lean`, `CouplingLaplacianPlatonic.lean`, and `ZeroNNFrontierTheorems.lean` on `feat/manifold-unification-e7-theorems @ 5bb63c875`).
- **Scope — OUT:** Lean 4 toolchain source (`Foundation`), LLM KV/Video-DiT compression (`coherence-compression`), `LoheCore` PyTorch/Triton training (`lohecore`), quarantined legacy Nov 2025 `cubes.py`/`model_torch.py` scripts (archived read-only in `legacy-monorepo`).
- **Checklist *(Platonic Manifolds Track — synced 2026-11-27)*:**
  - [x] `E6 v4` & `E7 v1.1.1` 5-LLM confirmatory runs complete and Opus-audited (`0 P0`, all P1s closed).
  - [x] Lean 4 Module 11 (`ZeroNNFrontierTheorems.lean`, `26` theorems, `2,092` total nodes) passed 3-round Unconditional Opus audit (`feat/manifold-unification-e7-theorems @ 5bb63c875`).
  - [x] Legacy Nov 2025 Resonance Atlas adversarially audited & quarantined; clean-room `R3D v0` verified (`7/7` CI gates, PySCF DFT `r = 0.9788`, 16-arm novel-scaffold benchmark PASS on `C1`/`C2`/`C3`).
  - [x] Split `MANUSCRIPT.md` into focused Paper A (`01_zero_nn_platonic_manifold`, zero chemistry) + Paper B (`02_3d_molecular_resonance`), package reusable `zero_nn` library, and materialize spotless standalone `<workspace>/platonic-manifolds/` (`v0.1.0`, CI green, `0` leaks).
  - [ ] Run independent Claude Opus adversarial audit on `R3D v0`, then scale to `R3D v1` (`1,000+` drugs, $SO(3)$ 3-point bispectrum + chirality `D5` + pH 7.4 vs. pH 1.0 vs. vacuum test) and live 5-LLM `E7c-3D` steering.
  - [ ] Merge `feat/manifold-unification-e7-theorems` (`5bb63c875`) into `project-89/Foundation` `main` once the Wave-4 `d402` lock window closes.
  - [ ] **Legacy-Monorepo Cutover (`v0.9.1`):** Relocate active experiment harnesses, findings, JSON receipts, and Neon/Opus audits currently still writing into `legacy-monorepo/.../experiments/{geometric_intelligence_transfer,zero_nn_e7_frontier,r3d_*}` (excluding multi-hundred-MB local caches) into `platonic-manifolds/` (or a private `coherence-lattice-lab` companion archive) so zero active Platonic work runs inside `legacy-monorepo`.

---

### 2.7 Track 7: Full `legacy-monorepo` Retirement, Active-Write Cutover Map & Historical Archive Sanitization *(Expanded `v0.9.1`, 2026-12-01)*
- **Current Path:** `legacy-monorepo/06_intelligence/coherence_lattice/` (`36 GB` total on disk; retiring as an active workspace — **never delete raw scripts/JSONs**, freeze read-only once cutover completes).
- **Target:** (1) Immediate cutover of all active writers into `project-89/coherence-lattice/` leaf repos so `legacy-monorepo` goes 100% cold; (2) Optional dedicated filtered private/public read-only `project-89/coherence-lattice-archive` **ONLY AFTER** the hygiene & sanitization checklist below passes 100%.

#### Live Write-Audit Across All 4 Tracks *(Audited 2026-12-01 @ 11:31)*
*Confirmed `0` references to `legacy-monorepo` inside `coherence-lattice/{platonic-manifolds,coherence-compression,AGENTS.md,PROGRAM_MAP.md}` and `0` hardcoded `legacy-monorepo` paths inside active `EXP-NEXT-12..14`, `living_mind_zmath_bridge`, `r3d_*`, or `coherence-lattice-compression/` scripts.*

| Track | Current State in `coherence-lattice/` | Still Actively Writing Into `legacy-monorepo` (as of 2026-12-01) | Exact Cutover Destination |
|---|---|---|---|
| **Living Mind / Foundation** | **99% migrated** (`foundation/` already receives all live Lean 4, `d432`, `generated/`, and darkfield UI writes; `legacy-monorepo/.../foundation/` `11 GB` has `0` writes in 14d) | Minor spillover only: `experiments/living_mind_zmath_bridge/` (`0.8 MB`, Nov 29), `experiments/living_mind_zmath_closed_loop/` (`0.2 MB`, Nov 28), `docs/*REVIEW_MODULE23/24*.md` (`0.1 MB`, Nov 30) | Archive scripts/JSONs/reviews into `foundation/` or `platonic-manifolds/` (or filtered `coherence-lattice-archive`); leave legacy `11 GB` `legacy-monorepo/.../foundation/` behind |
| **Platonic Manifolds (`zero_nn` / E7 / R3D / Gauge Transfer)** | **Half-migrated** (`zero_nn/` library, tests, and `papers/00..04` write directly to `platonic-manifolds/`) | **LIVE TODAY (Dec 1 @ 11:29):** `experiments/geometric_intelligence_transfer/` (`5.5 MB`, `EXP-NEXT-12..14` collectors, benchmarks, JSONs, Neon audits); **Nov 30 @ 17:58:** `experiments/zero_nn_e7_frontier/` (`1.75 GB` incl. caches, Wave 14 continuous fiber); **Nov 27–28:** `experiments/r3d_{v3_kabsch_bioisostere,v2_pharmacophore_field,v1_molecular_resonance,zero_nn_electron_density}/` (`~558 MB` incl. ChEMBL caches) + `papers/publication/zero_nn_3d_molecular_resonance/` | Promote active harnesses, findings, audits, and compact JSONs into `platonic-manifolds/` (or private lab companion); exclude multi-hundred-MB local caches from Git |
| **Model Compression & FoldCore** | **Frozen at Nov 25 (Gate 18)** in `coherence-compression/` | **100% LIVE TODAY (Dec 1 @ 10:17):** `coherence-lattice-compression/scripts/analysis/` (`2.9 MB`: `exp24a/b/c`, `exp25`, Gates 19–23), `results/` (`622 MB` over 14d), `docs/analysis/` (`1.0 MB`, Gate 23B v2 Opus/Gemini R1–R5), and root `LOHE_COMPRESSION_SOURCE_OF_TRUTH.md`, `LOHE_COMPRESSION_REGISTRY.yaml`, `PUBLIC_COLLABORATION_BRIEF.md` (Nov 30) | Route cleanly per `v0.9.0` 7-repo split: diagnostics → `coherence-anatomy/`; Gates 1–18 + SoT/Registry updates → `coherence-compression/`; Gates 19–23B v2 + `Exp 24B` + Audits Passes 4–12 → `foldcore/`; pure-physics `Exp 24A/C` & `Exp 25` → `platonic-manifolds/` |
| **Program-Wide Coordination & Theory ("Magnets")** | `AGENTS.md`, `PROGRAM_MAP.md`, `site/` live here | **LIVE TODAY (Dec 1 @ 11:31):** root `CONVERGENCE_LEDGER.md` (`100 KB`), `OPEN_SOURCE_PUBLISHING_PLAN.md` (`66 KB`, Dec 1 @ 10:58), and `papers/current/lattice_theory/causal-minkowski-space-gauge-coherence-unification.md` (`42 KB`, Dec 1 @ 09:42) | Move `CONVERGENCE_LEDGER.md` + `OPEN_SOURCE_PUBLISHING_PLAN.md` directly to `coherence-lattice/` root first to stop pulling active agents back into `legacy-monorepo`; route theory paper to `foundation/` or `platonic-manifolds/` |
| **Geometry of Consciousness (Standalone Git Repo)** | Submodule slot reserved at `coherence-lattice/geometry-of-consciousness/` | Parked inside `legacy-monorepo/.../papers/standalone/geometry-of-consciousness/` (`master @ e8cc505`, last touched Nov 25) | Clone/move standalone `.git` repo directly into `coherence-lattice/geometry-of-consciousness/` and wire remote |

#### 36 GB Footprint & Archive-Migration Exclusion Rules *(Do NOT `git add` Blindly)*
- **Exclude `~12.5 GB` of duplicate nested `.git` checkouts/worktrees (`13` nested `.git` dirs):** legacy `foundation/` (`11 GB`), `llama.cpp/` (`976 MB`), `wt-fluid-ci-count-repair/`, `wt-fluid-bilinear-packet/`, `wt-fable-intake/`, `foundation-alpha-readout/`, `autoresearch/`, `autoresearch-macos/`, `standalone/*`, `papers/standalone/*` — each already lives in or maps to its own standalone repo.
- **Exclude root credentials & local environments:** `.env`, `.gcloud/`, `.gcloud_live/`, `.codex_gcloud_config/`, `.claude/`, `.gemini/`, `.venv/`, `.venv_exp103_compare/`, `.pytest_cache/`, `__pycache__/`, `temp/` (`460 MB`).
- **Keep bulky `>50 MB` binary datasets/media/activation caches out of Git:** e.g., `experiments/ai_text_detection` (`3.5 GB`), `video_deepfake` (`2.8 GB`), `coherence_head` (`2.2 GB`), `zero_nn_e7_frontier` caches (`1.7 GB`), `data/` (`1.2 GB`), `lattice_engine/` (`1.6 GB`) — preserve 100% of scripts, docs, audits, and compact JSON receipts in Git while keeping multi-hundred-MB raw media/weights/arrays in cold local/cloud storage with a `MANIFEST.sha256` inside the archive repo.

#### Immediate `legacy-monorepo` Retirement Cutover Checklist
- [x] **Step 1 — Stop the bleed (`2026-12-03`):** Migrated and sanitized `CONVERGENCE_LEDGER.md` and `OPEN_SOURCE_PUBLISHING_PLAN.md` (`v0.9.2`) directly into `coherence-lattice/` root (originals preserved untouched in archival monorepo).
- [x] **Step 2A — Protocol 5 `FoldCoreArchive` & `coherence-compression v0.2.0` (`2026-12-02`):** Exported pure-physics Protocol 5 `FoldCoreArchive v0.2.2` (`clr_runtime/foldcore_archive/`), `Exp 33`/`33B` benchmarks, frozen 20-seed JSONs, Organ 12 handoff guide, and all `19` Dual-Family audits into `coherence-compression/` (`v0.2.0` `7360afc`, `0` leaks, `68/68` tests, pure-NumPy wheel verified). *(Remaining optional splits `coherence-anatomy/` and `foldcore/` tracked in §2.3A / §2.5.)*
- [x] **Step 3 — Platonic Manifolds standalone migration (`2026-12-02`):** All `16` experiment suites (`zero_nn v0.16.0`, `112/112` `pytest`, `EXP-NEXT-12..21`, `7` papers, `LIVING_MIND_V01_INTEGRATION_CONTRACT v0.1.0-rc2`) live natively in `coherence-lattice/platonic-manifolds/`.
- [x] **Step 4 — Move standalone `geometry-of-consciousness/` repo (`2026-12-03`):** Cloned cleanly into `coherence-lattice/geometry-of-consciousness/`, bundled self-contained Arm B raw provenance, scrubbed all local paths (`0` leaks), verified `recompute_armB_audited.py` (`0` diffs), added integrity tests & CI, and registered in `.gitmodules`.
- [ ] **Step 5 — Snapshot cold lab history (optional private `coherence-lattice-archive`):** Run a filtered copy keeping 100% of remaining historical scripts/docs/JSONs (applying the exclusion rules above), then freeze `legacy-monorepo` untouched as a read-only local backup (zero deletions).

#### Mandatory Pre-Public Sanitization Checklist (DO NOT FLIP ARCHIVE PUBLIC BEFORE 100% GREEN):
  - [ ] Run automated secret & credential scan (`gitleaks` / `trufflehog`) across ALL git history, not just `HEAD`.
  - [ ] Strip and rotate/verify zero exposure for `.env`, `.gcloud/`, `.gcloud_live/`, `.codex_gcloud_config/`, service-account JSONs, API tokens, or Colab auth tokens.
  - [ ] Remove private/non-public business & legal folders (`investor_package/`, `papers/patents/`, private correspondence, personal filenames/paths).
  - [ ] Scrub hard-coded local paths (`<local-home>/...`) and large binary/symlink artifacts (`mlxfast-*`, `out/`, `.venv*`, `*.pdf` drafts if unwanted).
  - [ ] Use `git filter-repo` into a fresh detached archive repo, verify `gitleaks` returns `0` findings across the rewritten history, mark GitHub repo **Archived (Read-Only)**, and point its README directly to the clean active `project-89/coherence-lattice` entry-point repo.

---

## 3. Cross-Repo Seam & Dependency Matrix

| Principle / Artifact | Canonical Source Repo | Consumed By | Exact Interface / Reference |
|---|---|---|---|
| Hypersphere Retraction & Directed Lohe Field | `Foundation` | `coherence-compression`, `lohecore`, `geometry-of-consciousness` | `NormalizedResidualRetraction.lean`, `GeneralizedDirectedLoheField.lean` (`0 sorry`) |
| RoPE as $U(1)^{d_h/2}$ Connection & UV/IR Split | `Foundation` (formal) / `coherence-compression` (empirical) | `llama.cpp-fold`, `lohecore` | Analytical cutoff $\theta_m B \ge \pi/2$; `SplitGeometricFiberAttention` |
| Excess Symmetry & Dyson Threefold-Way Representation Geometry (`SU(2)` / `Sp(2)` vs. `SO(4)` / `SO(5)` / `SU(4)`) | `Foundation` (`d395`, `d400`, `d404` + Lean 4 Track 4E `01aa34408`) | `lohecore`, `Foundation` (`Living Mind`) | `DicyclicDihedralObstruction.lean` (`su2_unique_involution`, `dihedral_hom_su2_comm`, `dicyclicToSU2_injective`, `dic3_no_odd_kPlex`), `FrobeniusSchurObstruction.lean` (`no_nonabelian_su2_of_d4_center`, `extraspecial32Plus_no_nonabelian_sp2`, `extraspecial32Minus_no_nonabelian_real_lt_eight`, `rhoMinusSO8_injective`); empirical `d395`/`d400`/`d404` Dyson $\mathbb{R}/\mathbb{C}/\mathbb{H}$ inductive bias driving $S^{D/2-1} \times SU(2)^{D/8}$ fiber choice |
| Hopf-Fibration Bell Obstruction on $S^3$ & Live `unit0_phasor` Rescue | `Foundation` (`HopfBellObstruction.lean` + `d397` + `d402`) | `Foundation` (`Living Mind`), `lohecore` | `HopfBellObstruction.lean` (`31` thms, `7` nodes: continuous $U(1)$-equivariant $S^3 \to \mathbb{C}$ readout must vanish + discontinuous witness); `bank_target="unit0_phasor"` (`12e1fb544`, Stage 2 Gate `GATE_PASS_PROCEED_TO_COHORT1` `16/16`) |
| Continuous-Time Clock Noise Law & Intrinsic FHN Homeostasis | `Foundation` (`d394`, `d399`, `d405`) | `Foundation` (`Living Mind`), `lohecore` | Angular threshold sets latency & pacemaker noise $\propto 1/(r\sqrt{N})$; stimulus-gated 2-ODE FHN homeostat (`refrac_mode=5`, `0/20` `D→A`, `0` external `-8` ITI/free-roll clamps); exact pre-cue lateral-inhibition boundary (`A4c`) |
| Student-vs-Shouting Arbitration (`d393`/`d398`/`d401`), Local Radii $\theta_m$ (`d391`) & Pair-Consistency (`d403`) | `Foundation` (`Living Mind`) | `lohecore` (`M7+M8` archive + `Living Mind` bridge) | Precision-weighted `eta_drive` coupling, `min_partner_count` router threshold + `g_v1` familiarity gating (`d401`), plus explicit `64`-rep exposure / per-slot identifiability / shared-readout boundaries (`d401` → `d403`) |
| `Pythia-410M` Early Transport Saturation (`dK/dt = 0`) | `geometry-of-consciousness` (`e8cc505`, `2026-11-ladder-armB-pythia410m`) | `lohecore`, `Foundation` | Opus-5.5-audited `Pythia-410M × 10` checkpoints + GPT-2 CPU↔CUDA replication; empirical motivation for frozen/slow `LoheCore` + continuous $dK/dt \neq 0$ `Living Mind` split |
| Closed / Curved / Poised / Self-Modeling Criteria | `geometry-of-consciousness` (`v3.1`, `preregistrations/CURVE-SHAPE-2026-10-05.md`) | `Foundation`, `lohecore` | Falsifiable measurement battery applied identically to EEG (pending positive control), transformers, and `LoheCore`; synced to `Foundation` Lean refs (`beb4b7f`) |
| Deterministic Transformer & Video-DiT Anatomy Diagnostics (Kick/Fold, `PR`/IPR, `wilson_delta`, Knife-Edge) | `coherence-anatomy` *(new `v0.9.0` standalone package)* | `coherence-compression` (one-way dep in `clr_optimize/pyproject.toml`), `foldcore`, `geometry-of-consciousness` | Installable `coherence_anatomy` package (`Gates 2, 7`, `wilson_delta`, `FULL_MODEL_ANATOMY.md`, `papers/knife_edge/`) |
| `M7+M8` Reversible Unfold + RG Semantic IVF + Gate 18 Platonic Chart | `coherence-compression` *(consumes `coherence-anatomy`)* | `llama.cpp-fold`, `foldcore` | 3-bit KIVI + pre-RoPE IR centroids + `D=128` whitened cross-model basin chart |
| Zero-NN Spectral-Nematic Manifolds, Space $\oplus$ Gauge Coherence Capital, Unsupervised Quartic Operator Discovery & `R3D` Molecular Spectra | `platonic-manifolds` *(backed by `Foundation` Lean 4 Modules 1–27)* | `foldcore` (`Z_math`, causal nematic & analytical gauge operators), `coherence-compression` (`Gate 18`), external researchers | Installable `zero_nn` (`v0.9.0`, `nematic_lohe`, `nystrom`, `burg_logdet`, `resolvent`, `procrustes`, `gauge_coherence_capital`), `Foundation` (`2,604` nodes on `main @ ba83b3b50` incl. Dual-Family PASS Module 25; Modules 26–27 staged), `Exp 24A/C` & `Exp 25` pure-physics Space $\oplus$ Gauge crystallization & quartic discovery |

*(Note on licensing in §4/§6: `Foundation` already ships a 3-part license `Apache-2.0` [Lean] / `CC-BY-4.0` [prose/views] / `AGPL-3.0-only` [executable organism code], and `geometry-of-consciousness` already ships harmonized `CC-BY-4.0` + `AGPL-3.0-only`; verify whether `coherence-compression` and `lohecore` should match `Apache-2.0` or `AGPL-3.0-only` for executable code.)*

---

## 4. Shared Public Standards, Licensing & Value-Accrual Architecture *(APPROVED 2026-11-27)*

1. **Unified Evidence Tier Vocabulary:** Every claim across all 5 repos uses the exact same labels:
   `PROVEN (Lean 4)` · `ALGEBRAIC IDENTITY` · `MEASURED (Opus-Audited)` · `PRELIMINARY / EXPLORATORY` · `HYPOTHESIS` · `FALSIFIED / RETIRED`.
2. **Pre-Run + Post-Run Adversarial Audit Standard:** Major empirical runs include pre-registered endpoints, verbatim independent referee audits (`OPUS_*.md`), and explicit negative/retracted results.
3. **Audience-Native Top, Unified Ecosystem Footer:** Each repo opens in its own discipline's native language and closes with one identical 5-row "Coherence Lattice Ecosystem" table linking to `project-89/coherence-lattice` and the 4 sibling repos.
4. **Two-Layer Open-First Licensing & Anti-Enclosure Policy (Harmonized with `Foundation/STEWARDSHIP.md`):**
   - **Layer 1 — Open Science, Proofs & Universal Standards (Permissive: maximize adoption & establish worldwide prior art):**
     - `project-89/coherence-lattice` (meta-repo, maps, stewardship): **`Apache-2.0`** (scripts/templates) + **`CC-BY-4.0`** (prose).
     - `project-89/Foundation` Lean 4 proofs (`0 sorry`): **`Apache-2.0`**; prose/views: **`CC-BY-4.0`**.
     - `project-89/geometry-of-consciousness` papers/protocols/site: **`CC-BY-4.0`**.
     - `project-89/coherence-anatomy` deterministic Transformer/Video-DiT diagnostic library (`coherence_anatomy`), anatomy gates & `knife_edge` paper: **`Apache-2.0`** (code) + **`CC-BY-4.0`** (prose/audits/papers).
     - `project-89/coherence-compression` compression gates, audits, optimization/runtime packages (`clr_optimize`, `clr_runtime`, `clr_runtime_rs`, `video_dit`) & **Platonic portable-memory spec**: **`Apache-2.0`** (code) + **`CC-BY-4.0`** (prose/audits/papers).
     - `project-89/llama.cpp-fold` C++/Metal fork: **`MIT`** (matching upstream `ggml-org/llama.cpp`).
   - **Layer 2 — Anti-Enclosure Production Engines & Next-Gen Core (`AGPL-3.0-only` + Commercial Dual-License Option):**
     - `project-89/Foundation` executable `Living Mind` organism: **`AGPL-3.0-only`** *(already live)*.
     - `project-89/geometry-of-consciousness` executable measurement suite: **`AGPL-3.0-only`** *(already live)*.
     - `project-89/foldcore` *(evolving `lohecore`)* native FoldCore training/kernel/serving stack: **`AGPL-3.0-only` + Commercial Dual License** (prose/audits **`CC-BY-4.0`**).
     - Future production multi-tenant **Virtual-Memory / Portable-Vault Server** & dedicated hardware/accelerator runtimes: **`AGPL-3.0-only` + Commercial Dual License**.
   - **Stewardship + Operating Split:** **Green Loom Association** stewards the open science, formal proofs, audits, and portable-memory commons; a mission-aligned operating entity holds commercial dual-licensing rights on Layer-2 `AGPL-3.0-only` production engines for closed-wall enterprise/cloud deployments (free forever for open-source/academic/transparent networked deployments under AGPL-3.0 §13).
5. **Publication Channels & 3 Focused Preprints (+ Zenodo DOIs):**
   - *Paper 1 (ML Systems):* Reversible Virtual-Memory KV Compression, Post-Quant IR Radar & 64K Content-Frame Re-Basing (including Knife-Edge & Static-Pruning falsifications).
   - *Paper 2 (Geometry & Formal Isometry):* Cross-Model Platonic Memory Portability, Split-Fiber Anatomy, Lean 4 Procrustes/Isometry Proofs & Convex Nematic Gram Solver.
   - *Paper 3 (Exploratory Architecture / Attribution & Init Study — Conditional):* Full open reporting of `Gates 19C–19F` (including the plain negative `LoheV4` LM architecture result, `D5'` homomorphic $A_5$, and the scoped co-occurrence-derived `Z_math` initializer after prior-art & total-wall-clock benchmarks), plus exploratory `Gate 20` if executed.

---

## 5. Approved 4-Wave Phased Release Sequence

For the upcoming paper, proofs and participation checks, start with the [current launch](#current-launch).

1. **Wave 1 — Concrete Engineering Credibility (`project-89/coherence-compression` `v0.1.0` + Paper 1 + Zenodo DOI):**
   - Spotless local repo materialized at `<workspace>/coherence-compression` (`5860520`, `298` files, `6.20 MiB`, `0` leaks, `356/356` Python + Rust CPU/Metal green, `.github/workflows/ci.yml`).
   - Establishes immediate scientific credibility via verified wins on `Qwen3`, `Gemma 4`, `DeepSeek-V2`, `Llama-3` + explicit retractions + verbatim `audits/OPUS_*.md`.
2. **Wave 2 — Mathematical & Consciousness Bedrock (`project-89/Foundation` `v0.1.0` + `project-89/geometry-of-consciousness` `v0.1.0` + Paper 2):**
   - Complete Wave 4 integration (`1,925` Lean 4 nodes `0 sorry`) and hygiene pass (`523` study-file paths in `Foundation`, `200` Arm-B paths in `GoC`), then publish with Zenodo DOIs.
3. **Wave 3 — Drop-In Local Laptop Proof (`project-89/llama.cpp-fold` `v0.1.0`):**
   - Port Nov 2026 certified mechanisms (`M8` post-quant IR radar + Semantic IVF, 100%-compressed streaming prefill, `Gate 17D` 64K content-frame re-basing, optional MLA latent radar) on top of `fold-kv` (`df1494949`), verify `llama-fold-bench` on Metal + CUDA, remove old internal hold banner upon clearance, and ship MIT-licensed binary/source release.
4. **Wave 4 — Ecosystem Front Door & Honest Negative-Result Archive (`project-89/coherence-lattice`; `project-89/lohecore` ON HOLD):**
   - **`project-89/lohecore` remains ON HOLD with no performance claims** (`Gate 20B` killed both `LoheV5` looped LM and `LoheV4` front-nematic at wall-clock and ~9.5M; both are removed from any efficiency release list and may ship only as labelled research code alongside all four receipts, evaluator, and closure script).
   - Publish `Gate 19F` + `Gate 20A` (`INCOMPLETE 40/56`, Fable 5.2 audited) transparently without any LM-initializer prior-art or wall-clock efficiency claim for `Z_math` (while `zero_nn` continues cleanly in `project-89/platonic-manifolds` for cross-modal representation geometry & Nyström/Procrustes steering).
   - Publish thin front-door meta-repo **`project-89/coherence-lattice`** (`.gitmodules` + `PROGRAM_MAP.md` + `STEWARDSHIP.md` + `project-89/.github/profile/README.md`) tying all active repos into one navigable map.
5. **Optional Later Archive:** Read-only historical `project-89/coherence-lattice-archive` ONLY after full §2.6 `gitleaks` + `git filter-repo` history sanitization.

---

## 6. Decisions Resolved by Michael (2026-11-27; Updated 2026-12-01)
- [x] **Repo names (updated `v0.9.0`, 2026-12-01):** Confirmed 7-leaf-repo + 1 meta-repo split (`coherence-lattice`, `Foundation`, `platonic-manifolds`, `geometry-of-consciousness`, **`coherence-anatomy`**, `coherence-compression`, `llama.cpp-fold`, and **`foldcore`** evolving `lohecore`), with `coherence-compression` consuming `coherence-anatomy` via a clean one-way Python package dependency, and `legacy-monorepo/.../coherence-lattice-compression/` frozen intact (zero deletions) as the private archival R&D logbook once curated submodules are split out.
- [x] **Full `legacy-monorepo` retirement & `platonic-manifolds/domains/` physical-domain policy (confirmed `v0.9.1`, 2026-12-01):** Confirmed full retirement of the `legacy-monorepo` repo and nested `legacy-monorepo/06_intelligence/coherence_lattice/` folder as active workspaces — all active work migrates into `project-89/coherence-lattice/` per the §2.7 cutover map (leaving `legacy-monorepo` frozen read-only with zero deletions). Lightweight chemistry/reaction/biology Space $\oplus$ Gauge encoders (including future `CellGemma` cellular perturbation work) stay inside `platonic-manifolds/domains/` unless heavy applied bioinformatics/MD/atlas stacks trigger a dedicated `coherence-bio`/`coherence-science` leaf repo.
- [x] **Two-layer licensing & value-accrual model:** Confirmed (**Layer 1:** `Apache-2.0` / `CC-BY-4.0` / `MIT` for open science, proofs, audits, reference packages & `llama.cpp-fold`; **Layer 2:** `AGPL-3.0-only` + Commercial Dual License for production engines, `Living Mind`, `LoheCore`, and future multi-tenant memory servers).
- [x] **Co-author / citation metadata:** Canonical `Michael Sharpe` / `Project 89 / Green Loom Association` in `CITATION.cff` across all repos.
- [ ] **Final `git push` green light (IP/prior-art timing):** Confirm whether to push Wave 1 (`coherence-compression`) immediately open-first (creating worldwide prior art) or hold public push until any defensive provisional filings are submitted.

---

## 7. Agent Sync Log
- **2026-11-26 — Antigravity (Compression / Anatomy / LoheCore Track):** Created `v0.1.0` master publishing plan with full pre-populated specs for Tracks 0, 3, 4, 5, 6 and fill-in templates for Track 1 (`Foundation` / `Living Mind`) and Track 2 (`geometry-of-consciousness`). Confirmed `geometry-of-consciousness` is already a standalone local git repo (`papers/standalone/geometry-of-consciousness/`), `Foundation` and `llama.cpp-fold` already have `project-89/*` remotes, and `Gate 19C` Stage 1B is currently executing `S_3` → `A_5` on `lohe-19c`.
- **2026-11-26 — Antigravity (Foundation / Lean 4 / Living Mind & GoC Sync):** Populated §2.1 (`Foundation`: `origin/main` `7f5b28658`, `1,904` Lean nodes rising to `1,925` via Opus-5.5-`PASS` `foundation-lean-wave4` `01aa34408`; Waves 2–3 live `d394–d401` + `HopfBellObstruction.lean`; Wave 4 `d402` Stage 2 Fresh Gate `GATE_PASS_PROCEED_TO_COHORT1` at local `12e1fb544`, Opus-5.5-cleared `d404` & `d405`, `d403` & `R13(b)` running; documented existing 3-part license `Apache-2.0`/`CC-BY-4.0`/`AGPL-3.0-only`, decoy-checkout warning, `lm_core.organism` package boundary, `523` study-file local-path hits, and `.github/profile/README.md` claim-hygiene update), §2.2 (`geometry-of-consciousness`: clean local `master` `e8cc505` with Opus-5.5-audited Arm B `Pythia-410M × 10` + GPT-2 replication, harmonized `CC-BY-4.0`+`AGPL-3.0-only` license, `200` Arm-B local-path hits + `__pycache__` cleanup), and §3 (added exact Lean 4 theorem IDs for `HopfBellObstruction`, `DicyclicDihedralObstruction`, `FrobeniusSchurObstruction`, plus `d395`–`d405` dynamical laws and `GoC` Arm B / protocol IDs).
- **2026-11-26 — Antigravity (Compression / Anatomy / LoheCore Track — `v0.2.1` Milestone Lock):** Completed `Gate 19C` Stages `0–2B`, single deterministic Holm evaluation (`eval_gate19c_holm.py`), and verbatim `claude-opus-5-5` Pass 4 post-run audit (`OPUS_PASS4_GATE19C_AUDIT_2026-11-26.md`: `FAIL` on pre-registered program, `3/11` narrow passes `E4a/E5a/E5c`, `8/11` fails, `1` untestable `E8`; closed Opus P0-2 causality/batch audit at `0.000e+00` across all 10 arms). Locked `SoT v2.6.1`, `Registry v2.6.1`, `Public Brief v1.4.1`, and local milestone tag `coherence-compression-milestone-v2.6.1` (`project-89/coherence-compression` ready for clean export; `project-89/lohecore` explicitly held pending `Gate 19D` P0 controls).
- **2026-11-27 — Antigravity (Compression / Anatomy / LoheCore Track — `v0.3.0` Approved Opening Strategy & Wave-1 Export Verified):** Hardened `export_public_repo.py` (stripped 485 private GCP/Argos leaks, internal hold notices, and stale April 2026 pre-audit drafts), fixed missing `#[cfg(feature = "metal")]` in `clr_runtime_rs`, and verified spotless standalone `project-89/coherence-compression` (`v0.1.0`: `356/356` Python + Rust CPU/Metal green, `0` leaks). Codified Michael's approved Two-Layer Open-First Stewardship & Licensing Strategy (Layer 1 permissive `Apache-2.0`/`CC-BY-4.0`/`MIT`; Layer 2 `AGPL-3.0-only` + Commercial Dual-License for production engines, `Living Mind`, and `LoheCore`), 4-Wave rollout, and 3-preprint + Zenodo DOI plan. Materialized local front-door scaffold `<workspace>/coherence-lattice` (`NOT pushed`).
- **2026-11-27 — Antigravity (Platonic Manifolds / Zero-NN / R3D Chemistry Track — `v0.4.0`):** Registered **`project-89/platonic-manifolds`** as the 6th dedicated research-program leaf repo (`Apache-2.0` code + `CC-BY-4.0` papers/audits), housing the reusable `zero_nn` Python utility library, the folded **Platonic Rotation** paper, split **Paper A** (*Zero-NN Platonic Manifolds*, zero chemistry) and **Paper B** (*2D/3D Electron Clouds → Language*, `E7c` + `R3D v0`), and plug-in physical domain encoders linked directly to `Foundation`'s 11-module Lean 4 spine (`2,092` nodes). Updated `coherence-lattice` front-door `README.md` / `PROGRAM_MAP.md` and materialized clean standalone `<workspace>/platonic-manifolds` (`NOT pushed`).
- **2026-11-27 — Antigravity (Compression / LoheCore / Lean Track — `v0.5.0` Gate 19F Pass 7 Closure & Unified Lean Tree):** Closed `Gate 19F` (`v1.0.2-zipf-geometric`, `script_sha=9d52527cb86837cc`, `n = 8` seeds `[711..718]`) with verbatim Claude Opus Pass 7 audit (`OPUS_PASS7_GATE19F_AUDIT_2026-11-27.md`) and full `P0-1`, `P0-2`, `P1-1..P1-7` closure ledger (`GATE19F_DEVIATIONS_AND_PROVENANCE_2026-11-27.md`). Maintained `project-89/lohecore` spin-out **HOLD (no performance claims)** per `NO_LOHECORE_ARCHITECTURE_CLAIM`, removed void `F1 ∧ F5` release wording, scoped `Z_math` as a co-occurrence-derived initializer eligible to ship alongside the `19F` harness and negative architecture result pending prior-art & total-wall-clock benchmarks, re-premised `Gate 20` (`v1.2.0`) as an exploratory wall-clock-primary test with explicit kill criterion, and recorded the unified local Lean 4 tree (`feat/foundation-unified-hourglass` @ `6772119dd`: `435/435` modules, `2,182` `GenViews` nodes, `0` orphans, `0 sorry`, adding Opus-PASS Modules 12 & 13).
- **2026-11-28 — Antigravity (Compression / LoheCore / Lean Track — `v0.6.0` Gate 20B Opus 5.5 FULL PASS, Gate 20A Fable 5.2 Partial Audit, & Lean Module 15 `2,208` Nodes):** Closed `Gate 20B v1.1.1` with Claude Opus 5.5 Pass 8 FULL `PASS` (C1/C2 closed in `b0f4740a7`; killed both `LoheV5` looped LM and `LoheV4` front-nematic at wall-clock and ~9.5M — removed from efficiency release lists, published openly as labelled research code with all receipts). Recorded `Gate 20A v1.1.2` as `INCOMPLETE (40/56 runs; Colab 24h expiry)` with Claude Fable 5.2 Pass 8 Partial Audit (`0 P0`, `P1-1..P1-4` closed in `27b4e1c09`; `A1 PASS`, `A2/A3/A6/A7 FAIL`, prior-art axis undetermined until `A4/A5`; withdrew standalone `Z_math` LM-initializer prior-art/wall-clock advantage claims). Updated unified Lean 4 tree (`feat/foundation-unified-hourglass` @ `ee2750c4a`: `2,208` `GenViews` nodes, `0 sorry`, adding Opus 5.5 `UNCONDITIONAL PASS` Module 15 `LivingMindZMathBridgeLaws.lean`) and logged `Gate 22` (`EXP-NEXT-09` Anatomy-Native LoheCore CPU pilot + Fable 5.2 audit).
- **2026-11-29 — Antigravity (Unified Lean 4 / Bridge / Gate 22B / Gate 22C / Gate 20A-v2 Overnight Sync — `v0.8.0`):** Unified `Foundation` Lean 4 into a single clean local branch (`coherence-lattice/foundation main @ 11d395545`, `foundation-lean-unified @ 11d395545`, `coherence-lattice @ 2125ac3`: **`2,388` `GenViews` / `foundationctl check` nodes, `0 sorry`, `PROGRAM CHECK PASS`**) adding five failure-driven Fable 5.2 `0 P0 / 0 P1` Rung-0 modules (`Modules 17–21`: active-probing scale collapse, out-of-sample diagonal-filter PR ceiling, exchangeable-slot collapse, ring-buffer RoPE & hybrid KV slot accounting, and isotropy–SNR whitening tradeoff). Closed `Bridge v2.2c` (`304546e5e`, 4-round Fable 5.2 audit, explicit rank-ceiling retraction + anti-hype non-diagonal whitening proof), `Gate 22B` (`858117b2e`, Fable 5.2 Pass 10 `NO-GO` GPU / `GO` local `Gate 22C`; `L5` killed), and **`Gate 22C`** (`2f8a765dc`, Fable 5.2 Pass 11 **`ACCEPTED / PASS BAR MET / GO ONE SMALL LONG-CONTEXT (T >= 1024) GPU RUN ON C2_L4_ROPE_KVSHARE`** with mandatory `C1b` LM arm; standing `NO-GO` on Burg/Tikhonov external vault `P0-V` and standalone geometric init; `IR-NoPE` dropped; `project-89/lohecore` hold maintained pending long-context GPU confirmation). Froze `Gate 20A-v2 v1.2.0` (`e2f323136`/`3eaaff771`/`35e1163e7`, Fable R3 `APPROVE_TO_LAUNCH`), disclosed Attempt #1 L4 WebSocket abort during `lr_cal` (`0/64` main runs touched, auto-stopped to `0.00/hr`), and held cleanly for a detached `G4`/`A100` run once Colab `503` clears.
- **2026-11-30 — Antigravity (Ecosystem Web Portal & Mother-Repo Integration):** Migrated the unified interactive explorable directly into `coherence-lattice/site/` (preserving the `legacy-monorepo/06_intelligence/coherence_lattice/explorable/` lab copy untouched), repointed `site/scripts/ingest_data.mjs` directly to pinned sibling submodules (`foundation @ e84238aae`: **`2,579` unified Lean 4 nodes, `2,578` proven, `1` assumed `K_BKT`, `0 sorry`, `468` files, `1,142` edges**, plus `ecosystem_sync.json` from `PROGRAM_MAP.md` & `foundation/OPEN_PROBLEMS.md`), added manifest-driven `/papers/` + 7 dedicated shareable paper pages (`site/content/papers/*.json`), `/ecosystem/`, `/demos/`, and `/contribute/`, and configured root `netlify.toml`, `Makefile` (`site-sync`/`site-build`/`site-test`/`site-qa`/`site-dev`), and `.github/workflows/site.yml` (staged locally, NOT pushed).
- **2026-12-01 — Antigravity (Compression / Anatomy / FoldCore Architecture Split — `v0.9.0`):** Approved clean 7-leaf-repo architecture in `coherence-lattice/` so repository names accurately match their scientific and engineering roles: (1) added **`project-89/coherence-anatomy`** (§2.3A, `Apache-2.0`/`CC-BY-4.0`) as a standalone installable Python diagnostic library (`coherence_anatomy`: kick/fold, spectral `PR`/IPR, `wilson_delta`, `Gates 2 & 7`, `FULL_MODEL_ANATOMY.md`, `papers/knife_edge/`); (2) kept **`project-89/coherence-compression`** (§2.3, already clean at `v0.1.0` `7cbd6f3`, zero FoldCore mixed in) strictly as the inference & compression optimization stack with a one-way dependency on `coherence-anatomy` in `clr_optimize/pyproject.toml`; (3) evolved the `ON HOLD` `lohecore` slot into **`project-89/foldcore`** (§2.5, `AGPL-3.0-only` + Dual License) for native/hybrid FoldCore architectures (`Gates 19–23B v2`, `Exp 24B`, Audits `Passes 4–12`, preserving all `Gate 19C–20B` negative closures), while routing 100% zero-NN pure-physics Space $\oplus$ Gauge solvers (`Exp 24A/C`, `Exp 25`) natively into **`project-89/platonic-manifolds`** (`zero_nn v0.9.0`, backed by `Foundation` Module 25 landed at `ba83b3b50` → `2,604` nodes + Modules 26–27 staged); and (4) explicitly designated `legacy-monorepo/.../coherence-lattice-compression/` as a permanently preserved read-only archival R&D logbook (zero deletions) once the curated submodules are materialized.
- **2026-12-01 — Antigravity (Legacy-Monorepo Full-Retirement Audit & Physical-Domains Roadmap — `v0.9.1`):** Audited the `36 GB` `legacy-monorepo/06_intelligence/coherence_lattice/` tree through `2026-12-01 11:31` and added the full 4-track active-write cutover map, `0`-hardcoded-path verification, 13-nested-`.git` / credential / `>50 MB`-blob exclusion rules, and 5-step cutover checklist in §2.7 so the entire `legacy-monorepo` workspace can be retired cleanly into `project-89/coherence-lattice/` (preserving `legacy-monorepo` untouched as a read-only archive with zero deletions). Confirmed Living Mind / `Foundation` is already 99% migrated (`0` writes to `legacy-monorepo/.../foundation/` in 14d), Platonic Manifolds is half-migrated (`zero_nn/` live in `platonic-manifolds/`, raw `EXP-NEXT-12..14` & Wave 14 / R3D harnesses still in `legacy-monorepo`), Compression / FoldCore is the largest remaining active writer (`coherence-compression/` frozen at Nov 25 Gate 18 while Gates 19–25 live in `legacy-monorepo`), and root `CONVERGENCE_LEDGER.md` + `OPEN_SOURCE_PUBLISHING_PLAN.md` are the main magnets pulling active agents back into `legacy-monorepo`. Also documented in §2.6 the `platonic-manifolds/domains/` Space $\oplus$ Gauge physical-domain progression (molecules → reactions → cells/`CellGemma`) and graduation boundary for a future dedicated `coherence-bio`/`coherence-science` leaf repo.
- **2026-12-03 — Antigravity (Cutover Execution, `geometry-of-consciousness` Cleanup, `coherence-compression v0.2.0` & Portal Polish — `v0.9.2`):** Completed §2.7 Steps 1, 2A, 3, and 4 cleanly inside `coherence-lattice/`: (1) migrated and sanitized `OPEN_SOURCE_PUBLISHING_PLAN.md` (`v0.9.2`) and `CONVERGENCE_LEDGER.md` into `coherence-lattice/` root (`0` local path leaks); (2) cloned and cleaned `geometry-of-consciousness/` into `coherence-lattice/geometry-of-consciousness/`, bundled missing tiny Arm B raw provenance (`raw/goc_armB_g4.tar.gz`, `exec_armB.py`, `raw/g4_ref/`), refactored `recompute_armB_audited.py` to run 100% self-contained (`0` numerical diffs vs `e8cc505`), eliminated all `182` local path leaks, added `experiments/tests/test_repo_integrity.py` + `.github/workflows/ci.yml`, and registered it in `.gitmodules`; (3) exported audited Protocol 5 `FoldCoreArchive v0.2.2` + `Exp 33`/`33B` benchmarks, frozen JSONs & `19` Dual-Family audits into `coherence-compression/` (`v0.2.0` `7360afc`, `0` leaks, `68/68` tests, pure-NumPy wheel verified); and (4) scrubbed local paths in `coherence-lattice/` root & `site/`, bumped submodule pins (`foundation @ becf36012` Wave 25 `2,645` nodes, `coherence-compression @ 7360afc` `v0.2.0`, `platonic-manifolds @ c25fc98`, `geometry-of-consciousness`), refreshed `site/`, and verified all portal & integrity tests green.
- **2026-12-14 — Public participation.** Added the [current launch checklist](#current-launch) for the joint paper and proof release. Linked direct research contributions, optional Green Loom missions, review and credit, site checks and a later steward-agent trial. The historical release sequence is preserved.
- **2026-12-14 — Hosting.** Added the [domain move](#domain-move), separate destination project and staged redirects from the alpha site. DNS changes and public deployment remain launch steps.
