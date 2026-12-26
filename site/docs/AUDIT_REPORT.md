# Coherence Lattice Explorable — Step 0 Audit Report & Rebuild Architecture

**Date:** 2026-11-27  
**Audited Source:** `<legacy-archive>/papers/standalone/coherence_lattice_alpha/explorable/` (byte-for-byte mirror of `papers/publication/coherence_lattice_alpha/explorable/`) and companion essay `geometry-of-consciousness/site/what-shape-is-a-mind.html`  
**Clean-Room Rebuild Target:** `coherence-lattice/site/` (initially staged in `<legacy-archive>/explorable/`)  
**Standing Principle:** *"No AI, No Neural Networks, All Physics/Math/Geometry."*

> **Historical document notice (written 2026-11-27).** All counts, node IDs, evidence labels and findings below describe the pre-rebuild legacy snapshot and are retained for archival record only; they are not current portal facts. Current live values are in `site/src/data/lean_foundation.json` and the portal: Foundation registry `3,919` nodes / `626` `.lean` module files (555 node-bearing, 5 Rung-3 nodes) at `ed27b49b3` (3,918 proven, 1 assumed `K_BKT`, 0 `sorry`; frontier overlay now `0`, not `+57`), and the old `2,092` nodes / `927` edges figures are superseded. `d411` v3 `FALSIFIED` is historical; `d411_v4` reports a study-defined `TEMPORAL-1/2/3: CONFIRMED` on seeds 641–660 through Δ=16/32 while the canonical Foundation ledger (`LM-TEMPORAL-CREDIT`) remains `frontier` / `open-negative-prior` and requires Δ=64. Paper 00's reported `99.3%` is unresolved/unaudited (`PRELIMINARY / EXPLORATORY`), not `MEASURED (Audited)`. Gate 18's `198/200` is Test 1 only; Test 2 is a confirmed negative. GoC `F3-passive-static` is unresolved and not a closed negative; only the ANPHY-Sleep N=12 curvature rescission is clean, and GoC evidence tiers are `PROVEN (Lean 4)` / `PRELIMINARY / EXPLORATORY` / `HYPOTHESIS` (no public portal audit record).

---

## 1. Executive Summary & Upgrade-vs-Rebuild Decision

### Decision: Unified Architectural Rebuild (with Selective Asset Porting)
Rather than patching 85 hand-maintained HTML pages in-place inside `papers/standalone/coherence_lattice_alpha/explorable/`, we execute a **clean-room unified architectural rebuild** rooted at `coherence_lattice/explorable/` (`dist/` for static serving/deployment), while selectively porting the existing site's proven simulation, numerical, audio, and 3D lattice engines (`common.js`, `fiedler.js`, `lattice3d.js`, `primers/`, `foundations/`, `alpha/07–16`, and the holonomy globe from `what-shape-is-a-mind.html`).

**Why Rebuild Beats In-Place Patching:**
1. **Center of Gravity:** The existing site grew out of `coherence-lattice-alpha`, treats `α = 1/137` as its primary historical spine, and mixes two rival codas (`alpha/17-coda.html` and `paradigm/sections/17-coda.html`) alongside numbering collisions (`foundations/05` vs `paradigm/05`).
2. **85× Duplicated Chrome & No Math Renderer:** Every single HTML file repeats `<head>`, PostHog analytics, CSS links, breadcrumbs, and `.nav-links`. `css/style.css:504-505` declares `.katex` / `.katex-display` rules, yet KaTeX JS/CSS/fonts are never loaded anywhere.
3. **Mocked Curves & Framing Leaks:** Several key interactives render synthetic curves (`paradigm/sections/06-the-edge.html:185-200`, `transformers/sections/03-manifold.html:113-117`) or static tables (`paradigm/sections/11-criteria.html`, `13-scale-ladder.html`), while multiple pages violate the standing principle by framing geometric discovery as *"training neural networks / gradient descent"* (`transformers/01:110-112`, `transformers/03:48`, `paradigm/15:46-50`, `alpha/06:170`).
4. **Missing Core Paradigm Pillars (R3):** Three major verified workstreams are absent or stubbed:
   - **Platonic Rotation & Zero-NN Analytical Manifold (`E1–E7`, `R3D v0`):** Only `paradigm/15-rotation.html` exists; Three-Way Nematic Lohe equivalence, `E1–E5` causal steering, `E6 v4` online retraction, `E7b`/`E7c`, and `R3D v0` electron density are completely absent.
   - **Model Compression & `LoheCore` (`M1–M12`, `Gate 18`, `Gate 19C/D/E`):** `transformers/` stops at `05-fiber-bundle.html` and omits `Fold-KV`, analytical `IR-Radar`, `Gate 18` cross-tokenizer transfer (`198/200 = 99.0%`), and `LoheCore` `S^{D/2-1} × SU(2)^{D/8}`.
   - **Foundation Lean 4 Formalization (`2,092` nodes):** Zero interactive Lean 4 module DAG, Keystone Subgraph, or searchable node/axiom registry exists on the live site.
5. **Preservation (R4):** Staging the rebuild at `coherence_lattice/explorable/` leaves `papers/standalone/coherence_lattice_alpha/explorable/` (current live `lattice.project89.org`) and `papers/publication/coherence_lattice_alpha/explorable/` completely untouched while providing full legacy URL compatibility via `dist/_redirects`.

---

## 2. Inventory of Existing 85-Page Site

Inspected `papers/standalone/coherence_lattice_alpha/explorable/`:
- **Root (`1`):** `index.html` (`256` lines, library lander).
- **Curriculum / Primers (`43`):** `primers/index.html`, `sections/{00-phase-and-sound,01-rotations,06-von-mises,07-rotation-groups}.html`, plus 9 multi-section module folders (`sound-workshop/` 5, `topology-manifolds/` 4, `inside-a-transformer/` 5, `gauge-holonomy/` 4, `graphs-spectra/` 4, `lohe-hypersphere/` 4, `living-k/` 4, `bkt-transition/` 4, `coarse-graining/` 4).
- **Foundations (`6`):** `foundations/index.html` + `sections/{01-oscillators,02-capital,03-clr,04-coherence-theorem,05-memory-basins}.html`.
- **Alpha (`15`):** `alpha/index.html` + `sections/{01-prelude,05..17}.html` (chapters `02–04` were previously moved to `foundations/` and redirected via `_redirects:8-10`).
- **Paradigm (`14`):** `paradigm/index.html` + `sections/{05..17}.html` + `paradigm/data/rotation-real.json` (`497` lines).
- **Transformers (`6`):** `transformers/index.html` + `sections/{01..05}.html`.
- **Shared JS/CSS/Tooling:** `css/style.css` (`694` lines), `js/common.js` (`600` lines), `js/fiedler.js` (`320` lines), `js/fiedler.test.mjs` (`267` lines, 17 passing checks), `js/lattice3d.js` (`608` lines), `_redirects` (`17` lines), `tools/qa/{qa_pass.js,qa_interact.js}`.
- **Companion Essay:** `papers/standalone/geometry-of-consciousness/what-shape-is-a-mind.html` (`369` lines, interactive `#holonomy` globe vs flat-floor Levi-Civita transport, `.ledger` 4-cell status grid, `.findings`, `.kill` falsification criteria).

---

## 3. Wording, Framing & Accuracy Audit

### 3.1 Standing Principle Violations ("No AI, No Neural Networks, All Physics/Math/Geometry")
The existing site repeatedly frames representation geometry as *"trained neural networks"* and *"gradient descent"* instead of discovering pre-existing natural geometry via coupled-oscillator and coherence physics:
- `transformers/sections/01-coupled-oscillators.html:110-112`: *"In a transformer, that epoch is training: gradient descent sculpting the coupling field... Training was its life. Inference is its afterlife."*
- `transformers/sections/03-manifold.html:48`: *"think of it as training proceeding, heads learning to cohere."*
- `transformers/sections/03-manifold.html:70`: *"...in trained transformers it is tiny."*
- `index.html:235`: *"...one rotation between any two trained models."*
- `paradigm/sections/15-rotation.html:46,48,50`: *"Two minds trained in isolation...", "Take two text embedders trained independently...", "two independently trained embedders..."*
- `alpha/sections/06-plm-npd.html:170`: *"A Hopfield network, made of oscillators, trained by a dynamics principle... a function of training order..."*
- `what-shape-is-a-mind.html`: Attributes co-authorship to AI and frames models around *"trained weights"* rather than frozen coupling fields (`dK/dt = 0`) sampling pre-existing geometric manifolds.

### 3.2 Structural Framing & Stale Prose Bugs
- **α-Centric Identity:** `index.html` treats `alpha/` as `"shipped · 17 chapters"` (`index.html:213`) while `paradigm/` and `transformers/` are `"in progress"` (`index.html:222,231`), leaving `α = 1/137` as the center of gravity rather than one physics application of the Core Law.
- **Numbering Collision:** `foundations/` runs `01–05`, while `paradigm/` begins at `05-the-wall.html` and `alpha/` jumps from `01-prelude.html` to `05-binary-field.html`.
- **Self-Contradictory Chapter Reference:** `foundations/sections/03-clr.html:45` opens with `"Chapter 3 ended with a provocation..."` inside Chapter 3 itself.
- **Unclosed Markup:** `paradigm/sections/06-the-edge.html:93-95` opens `<div class="flag-callout">` with no `<p>` tag before the closing `</p>` at line 94.
- **External Dependencies:** Every HTML page injects PostHog (`https://us.i.posthog.com/static/array.js`), and `what-shape-is-a-mind.html` loads external Google Fonts (`Young Serif`, `Source Serif 4`, `IBM Plex Mono`). Both break offline/zero-CDN guarantees.

---

## 4. Pedagogy & Curriculum Audit (R2)

### 4.1 Verified Strengths to Preserve
- `alpha/sections/01-prelude.html` and `foundations/01–05` build intuition sequentially from a single phase angle to coupled rings.
- `common.js` (`makeTunable`, `wireEquation`, `makeSoundToggle`, `makeVoices`) implements Bret Victor-style inline draggables, color-coded clickable symbol explainers (`.state`, `.param`, `.struct`, `.op`), and literal WebAudio sonification where pitch tracks instantaneous oscillator frequency.
- Purple `.flag-callout` boxes honestly separate cartoons from ground-truth measurements.

### 4.2 Pedagogical Gaps (`CURRICULUM_REVIEW_2026-08-13.md` & New R3 Bridges)
`CURRICULUM_REVIEW_2026-08-13.md:25-40` documented 10 load-bearing terms assumed before they were built (*Manifold*, *Attention head / residual stream / LayerNorm*, *Topology*, *PAS*, *Fiedler eigenvector / Laplacian*, *Winding / π₁ / H₁*, *Coarse-graining*, *Free energy*, *Singular values / `d_eff`*, *Legality's 4 conditions*). While Tier 1–3 `primers/` closed several gaps, the review's extended backlog (`CURRICULUM_REVIEW_2026-08-13.md:165-181`) left critical bridges unwritten:
1. **Singular Values, SVD & Orthogonal Procrustes** (needed for `d_eff`, Platonic Rotation, and ASVD compression).
2. **Free Energy & Entropy (`F = E − TS`)** (needed for BKT vortex unbinding, Boltzmann vs. Nematic Lohe, and `C = I_φ · ρ`).
3. **Formal Proof, Axioms & Lean 4 Dependency Graphs** (needed so zero-prerequisite readers can navigate the `2,092`-node `wt-manifold-unification-lean` registry without prior type-theory background).
4. **Glossary / In-Place Prerequisite Popovers:** No interactive glossary or `"First built in →"` cross-link system exists in `common.js` or as a dedicated `/glossary.html` index.

---

## 5. Visualizations, Engineering & Mobile Audit

### 5.1 Mocked / Broken Interactives vs. Genuine Computation
| File & Line | Defect Observed | Rebuild Action |
|---|---|---|
| `paradigm/sections/06-the-edge.html:146-162` | `richness()` computes spatial standard deviation of 3×3 patches, collapsing in chaos and differing from `common.js:312-327` `coherenceMetrics()` circular diversity `ρ = 1 - |mean resultant|` | Standardize on `coherenceMetrics()` |
| `paradigm/sections/06-the-edge.html:185-200` | `SWEEP` draws three hand-tuned synthetic Gaussians (`g(Iphi, 0.74, 0.135) * taper`) instead of real Kuramoto/CLR susceptibility | Replace with real numerical Kuramoto/CLR edge sweep & susceptibility measurement |
| `transformers/sections/03-manifold.html:113-117` | `spectrum(s)` generates a synthetic 2-mode step curve instead of measured singular-value spectra | Replace with verified `qk_bilinear_gpt2_asvd.json` & `coupling_manifold_gpt2.json` spectra |
| `paradigm/sections/11-criteria.html`, `13-scale-ladder.html` | Static lookup cards with zero computational model | Upgrade `11-criteria` with GPT-2/Pythia-410M `VERDICT.md` + `armB_audited_summary.json` honest negatives; wire `13-scale-ladder` into `LM-ARCH-V3` 18-organ + `d404–d411` data |

### 5.2 Shared CSS/JS & Mobile (`390×844`) Hazards
1. **`js/common.js:335-406` (`drawMetricsStrip`):** Hardcodes light-theme hexes (`#fdfaf3`, `#c8c0ad`, `#888`, `#d8d4c8`, `#2a5f8f`, `#7d2d4f`, `#d97236`), breaking dark-mode canvas contrast. Fix: route through `palette.*`.
2. **`js/common.js:125-129` (`installThemeToggle`):** Appends a `position: fixed; top: 18px; right: 18px` circle directly to `document.body`, risking overlap with topbars on narrow viewports. Fix: mount inside `.topbar-actions` when `.topbar` exists.
3. **`js/common.js:483-516` (`wireEquation`):** Lacks keyboard (`Tab`/`Enter`/`Space`) accessibility, prerequisite links, and KaTeX `\htmlData`/`\htmlClass` support.
4. **`js/lattice3d.js:65-130, 544-550`:** Missing `canvas.style.touchAction = 'none'` on mobile drag/pinch and uses hardcoded light-mode fallback hexes in `buildLatticeScene()`.
5. **`css/style.css:248-255, 655` (`figure` negative margins):** `:root[data-theme="light"] figure { margin: 2em -32px; }` overflows if `.page` padding shrinks or inside nested grid shells.
6. **Narrow-Viewport Overflow Selectors:** `transformers/01:56` (`white-space: nowrap`), `paradigm/11:39` (`.crit-name { white-space: nowrap; }`), `paradigm/13:39` (`.detail { min-width: 280px; }` next to `240px` `.ladder`), and unguarded `.katex-display` equations overflow `390px` viewports. Fix: enforce `overflow-x: clip`, `min-width: 0`, `.table-scroll`, and `.katex-display { overflow-x: auto; max-width: 100%; }`.
7. **`tools/qa/` Blind Spots:** Legacy QA scripts check only 54 of 85 pages, script interactions on 10 pages, never test `390×844` mobile layout, and perform zero framing or data-integrity checks.

---

## 6. Topic Coverage Matrix (R3 Pillars 1–6)

| Pillar | Existing Coverage | Required Rebuild Coverage |
|---|---|---|
| **0. Mathematical Toolkit** | `primers/` (sound, rotations, topology, transformer, gauge, spectra, von Mises, `SO(D)`, Lohe, living-K, BKT, RG) | Port all + add **SVD & Procrustes**, **Free Energy & Entropy**, **Formal Proof & Lean 4 Graphs** |
| **1. The Core Law** | `foundations/01–05` (with `03` stale ref & unpacked legality) | Clean `01–05`, unpacked 4-condition legality, Fiedler link, non-training memory basins |
| **2. Platonic Rotation & `E1–E7`, `R3D v0`** | Only `paradigm/15-rotation.html` | 5 chapters: Platonic Rotation (`99.3%`, `D*=109/134`), Three-Way Nematic Lohe (`|err| ≤ 2.22e-16`, `CKA=0.9991`), `E1–E5` Causal (`6.9%→90.8%`, `H7` retired), `E6 v4` + `E7` Frontier (`1,626.6×`, `E7b` `K!` barrier), `E7c` (`34.68%`) + `R3D v0` (`T1–T7` gates) |
| **3. Transformer Anatomy & `LoheCore`** | `transformers/01–05` (training framing + mock spectra) | 5 chapters: Pre-LN Sphere (`M1`, RoPE `U(1)`), Real Coupling Manifold (`gpt2_qk_bilinear_asvd`, `smollm2_360m`), Directed Fiber Transport (`XFER` boundary), `Fold-KV` + `IR-Radar` + `Gate 18` (`198/200=99.0%`), `LoheCore` `S^{D/2-1}×SU(2)^{D/8}` (`Gate 19C/D/E` wins + honest fails) |
| **4. Living Mind & GoC** | `paradigm/05–17` + `what-shape-is-a-mind.html` | 4 chapters: Real Kuramoto/CLR Edge Sweep, Torus + Holonomy Globe, `C1–C4` + GPT-2/Pythia-410M Honest Negatives, `LM-ARCH-V3` (`d404–d410` + historical `d411` v3 `FALSIFIED`, superseded by study-defined `d411_v4` `CONFIRMED`; canonical ledger open at Δ=64) |
| **5. Physics: `α = 1/137` & `g`-Factor** | `alpha/01,05–17` (treated as primary site identity) | Ported into `/physics/alpha/` as one precision application of the Core Law with explicit 4-tier epistemic honesty (`137.032`, `137.035999`, `11.4` `g`-factor digits, `R0²` open-derivation flag) |
| **6. Foundation Lean 4** | None | Intro primer + 3-view interactive explorer over `2,092` canonical nodes, `927` module edges, `program_graph.json` (`18` organs / `31` claims), Keystone Subgraph, `+57` frontier overlay, `HARD BOUNDARY` disclosures (historical 2026-11-27 target counts; current live registry is `3,919` nodes / `626` files with `0` frontier overlay) |

---

## 7. Target Directory Layout & Preservation Guarantees (R4)

- **Clean-room source & build root:** `coherence-lattice/site/`
  - `src/partials/` (`head.html`, `topbar.html`, `sidebar.html`, `pedagogy-box.html`, `footer.html`)
  - `src/styles/main.css`
  - `src/data/` (`lean_foundation.json`, `e1_e7_manifold.json`, `lohecore_compression.json`, `living_mind_alpha.json`)
  - `src/js/` (`common.js`, `fiedler.js`, `fiedler.test.mjs`, `lattice3d.js`, plus pillar modules under `curriculum/`, `foundations/`, `manifold/`, `lohecore/`, `mind/`, `physics/`, `lean/`)
  - `src/pages/` (`index.html`, `glossary.html`, `curriculum/`, `foundations/`, `manifold/`, `lohecore/`, `mind/`, `physics/alpha/`, `lean/`)
  - `dist/` (self-contained static bundle with locally vendored KaTeX `0.19.1`, `dist/_redirects`, zero external CDN URLs)
- **Strict Preservation:** `papers/standalone/coherence_lattice_alpha/`, `papers/publication/coherence_lattice_alpha/`, `papers/standalone/geometry-of-consciousness/`, `wt-manifold-unification-lean/`, `foundation-frontier/`, `coherence-compression/`, `coherence-lattice-compression/`, and every existing experimental script and raw data file remain completely untouched.
