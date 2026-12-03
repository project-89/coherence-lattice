# Coherence Lattice — Unified Layered Curriculum Architecture

**Standing Principle:** *"No AI, No Neural Networks, All Physics/Math/Geometry."*  
Every mathematical term, physical law, empirical measurement, and Lean 4 theorem is introduced through **4 progressive pedagogical layers**, with every advanced symbol linked back to an intuitive, zero-prerequisite entry point.

---

## 1. The 4-Layer Pedagogical Structure

Every chapter and module across Tracks 0–6 follows a uniform 4-layer progression:

1. **Layer 1 — Intuition & Physical Analogy (`.layer-badge.intuition` + `.pedagogy-card`):**
   - Zero assumed mathematics. Uses physical analogies (metronomes, Chladni sand, rotating arrows, walking around a globe with a spear, squinting at a tapestry), audio/visual hooks, and plain-English recaps.
2. **Layer 2 — Interactive Exploration (`.layer-badge.interactive` + `.interactive-panel`):**
   - Live Canvas 2D / SVG / WebAudio physics simulations (`runWhenVisible`, `makeSlider`, `makeTunable`, `makeVoices`) or interactive explorers backed directly by verified repository JSON bundles (`data/*.json`). No mocked curves.
3. **Layer 3 — Interactive Equations (`.layer-badge.formalism` + `.math-block` / `.equation-block`):**
   - Rendered offline with locally vendored KaTeX (`0.19.1`), paired with `wireEquation()` color-coded clickable symbols (`.state`, `.param`, `.struct`, `.op`) and `<dfn data-term="...">` glossary popovers linking directly to prerequisite primers.
4. **Layer 4 — Deep Formalism, Verified Ledger & Honest Boundaries (`.layer-badge.evidence` / `.boundary` + `.evidence-table` + `.status-pill` + `.flag-callout`):**
   - Explicit 4-tier epistemic labels:
     - `PROVEN (Lean 4)` (`.status-pill.proven`) — machine-checked `0`-`sorry` theorem in `wt-manifold-unification-lean`.
     - `ALGEBRAIC IDENTITY` (`.status-pill.identity`) — exact derivation verified to machine precision (`≤ 2.22e-16`).
     - `MEASURED (Opus-Audited)` (`.status-pill.measured`) — audited empirical measurement or physical comparison.
     - `HYPOTHESIS / PRELIMINARY` (`.status-pill.preliminary`) — open boundary or pending benchmark (`R3D v0` `E7c`, `Gate 19F`).
     - `FALSIFIED / RETIRED / HARD BOUNDARY` (`.status-pill.falsified`) — explicitly retired hypotheses (`H7`, `d411`, `E7a` raw causal failure, GPT-2 `C1/C4` negatives, `XFER` structural boundaries, `Gate 17 Part C` `WITHHELD_OPUS_P0_2`).

---

## 2. Track & Module Map (Home + Tracks 0–6 + Glossary)

### Entry & Reference
- **`/` (`index.html`) — Unified Paradigm Home:** Why the paradigm matters, what it is (`I = dC/dt ≥ 0`, Nematic Lohe geometry), why it is beautiful, what it aims to achieve, live coupled-oscillator coherence preview (`C = I_φ · ρ`), dynamic Verified Results Ledger, and 3 entry paths.
- **`/glossary.html` — Cross-Track Glossary & Prerequisite Index:** Searchable/filterable reference covering all 10 `CURRICULUM_REVIEW` terms plus all new R3 terms, each with Layer-1 intuition, KaTeX formalism, `"First built in →"` link, and `"Used in →"` backlinks.

### Track 0 — Mathematical Toolkit (`/curriculum/`)
*Three tiers, one idea per module (~10 minutes), literal sonification where physics permits:*
- **Tier 1 (Beginner — "Hear it first"):**
  - `00-phase-and-sound.html` — Circle → wave → pitch, two-tone beats, critical slowing at lock.
  - `sound-workshop/{01-harmonograph,02-chladni,03-why-the-pattern,04-chladni-lab}.html` — Two-phase locking and standing-wave FDTD nodal lines.
  - `01-rotations.html` — Rigid rotations, dot product as shadow, finding a hidden rotation between two point clouds.
- **Tier 2 (Intermediate — "The language of structure"):**
  - `topology-manifolds/{01..03}.html` — Stretching without tearing, locally flat surfaces, winding number / $\pi_1$ / $H_1$.
  - `inside-a-transformer/{01..04}.html` — Tokens as unit vectors, attention as coupling topology, residual stream as shared field, LayerNorm sphere concentration.
  - `gauge-holonomy/{01..03}.html` — Parallel transport, local gauge convention, closed-loop holonomy on curved surfaces.
  - `graphs-spectra/{01..03}.html` — Graph modes, weighted Laplacian $L = D - K$, Fiedler vector $v_2$ & $\lambda_2$ bottleneck detector.
  - `06-von-mises.html` — Angular thermal equilibrium on $S^1$ and birth of $R_0(K) = I_1(K)/I_0(K) \approx 0.30320246$.
  - `07-rotation-groups.html` — $SO(2)$ vs $SO(3)$ non-commutativity vs $SO(D)$ independent 2D planes.
  - **NEW `svd-procrustes.html`** — *"Every linear map is rotate–stretch–rotate"*: singular values $\sigma_i$, participation ratio $d_{\text{eff}} = (\sum \sigma_i^2)^2 / \sum \sigma_i^4$, and orthogonal Procrustes $\min_{Q \in O(D)} \|AQ - B\|_F$.
  - **NEW `free-energy-entropy.html`** — From ink in water to $F = E - TS$, Boltzmann vs. Nematic Lohe free energy, and why $C = I_\phi \cdot \rho$ penalizes both chaos and frozen unison.
- **Tier 3 (Advanced — "The frontier's mathematics"):**
  - `lohe-hypersphere/{01..03}.html` — Higher-dimensional Kuramoto/Lohe flows on $S^{D-1}$, effective coupling, tokens as paths.
  - `living-k/{01..03}.html` — Quenched vs. living $K_{ij}(t)$, potential $V(K)$, bottleneck repair.
  - `bkt-transition/{01..03}.html` — Vortex–antivortex pairs, unbinding entropy argument, why $K_{\text{BKT}} = 2/\pi$.
  - `coarse-graining/{01..03}.html` — Renormalization squint, RG fixed points, isometric slow manifolds across scales.
  - **NEW `formal-proof-lean.html`** — Plain-language guide to machine-checked mathematics: declarations as nodes, imports as directed edges, `axiom_basis`, and why `sorry: 0` guarantees zero unproven gaps.

### Track 1 — The Core Law (`/foundations/`)
- `01-oscillators.html` — Coupled phase oscillators on a graph, sync threshold, 8-voice WebAudio chorus.
- `02-capital.html` — Coherence capital $C = I_\phi \cdot \rho$ (with circular-diversity $\rho = 1 - |\langle e^{i\theta}\rangle|$).
- `03-clr.html` — Coherent Learning Rule ($\dot K_{ij}$), Shannon vs. Fiedler channels, potential $V(K)$, and **unpacked 4 conditions of legality** + Fiedler primer link.
- `04-coherence-theorem.html` — The arrow $I(t) = dC/dt \ge 0$ under legal coupling dynamics.
- `05-memory-basins.html` — Frozen $K_{ij}$ attractor basins as non-training associative memory.

### Track 2 — Platonic Rotation & Zero-NN Analytical Manifold (`/manifold/`)
- `01-platonic-rotation.html` — Real `rotation_real.json` (Gemini 768d $\leftrightarrow$ OpenAI 3072d), 7-encoder zoo (`99.3%` top-1, `D* = 109 / 134` tight), negative noise control.
- `02-nematic-lohe-equivalence.html` — Three-way equivalence (`analytic identity = 0`; Float64 roundoff `≤ 2.22 × 10⁻¹⁶` InfoNCE second-order identity, `CKA = 0.9991` Higham NCM, Boltzmann vs. Nematic Pareto collapse).
- `03-causal-steering-e1-e5.html` — `E1–E5` causal steering (`H1–H8`, `H7` explicitly `FALSIFIED / RETIRED`) & causal prefix $C_{<t}$ anti-collapse (`6.9% -> 90.8%`).
- `04-zero-nn-frontier-e6-e7.html` — `E6 v4` answer-class geometry (`24.61%` vs null), online retraction (`0.02–0.60 ms`, `1,626.6×` speedup), `E7a` raw causal fail, `E7b` `K!` swap symmetry barrier.
- `05-molecular-electron-density-r3d.html` — `E7c` cross-modal SMILES–text (`34.68%` vs `2.03%`) & `R3D v0` 70D `E(3)`-invariant electron-density descriptor (`T1–T7` verified gates, `results_r3d_v0_benchmark` in-flight status, legacy 2025 quarantine notice).

### Track 3 — Transformer Anatomy & LoheCore Compression (`/lohecore/`)
- `01-transformer-anatomy.html` — Transformer = non-training Lohe oscillator network with frozen weights ($dK/dt = 0$), Pre-LN sphere shell, relative write norm (`M1`), RoPE $U(1)$ gauge connection, and explicit `XFER` non-reciprocal boundary.
- `02-spectral-collapse-and-bundle.html` — Real singular-value spectra (`gpt2_qk_bilinear_asvd`, `smollm2_360m_asvd_phase3`, `gpt2_coupling_manifold`, `gate13_uv_knee`), fiber-bundle $GL(d_h, \mathbb{R})$ gauge invariance, and 12-step transport compounding (replacing all legacy synthetic spectra).
- `03-fold-kv-and-ir-radar.html` — UV/IR cutoff ($\theta_m B \ge \pi/2$), `M7+M8` Fold-KV & analytical IR-Radar, RG Semantic IVF (`4.74×`), `64K` `0.39%` history, `Gate 16a/16b/17` (`Part C` `WITHHELD_OPUS_P0_2`), Anderson-IPR falsification.
- `04-gate18-portable-memory.html` — Square-root whitening + orthogonal Procrustes (`Gate 18` cross-tokenizer `198/200 = 99.0%`, `Base→Chat` `20/20`, confirmed 16K Test-2 negative).
- `05-lohecore-architecture.html` — `LoheCore` $S^{D/2-1} \times SU(2)^{D/8}$ architecture, causal $C_{\le t}$, `Gate 19C/D/E` Holm-corrected wins and honest failures (`spinout_status: HELD_PENDING_GATE19F`).

### Track 4 — Living Mind & Geometry of Consciousness (`/mind/`)
- `01-the-edge.html` — Genuine Kuramoto/CLR edge sweep (`C`, `ρ`, `χ` computed directly, replacing legacy Gaussians) + `dK/dt \ne 0` living adaptation.
- `02-holonomy-strange-loop.html` — Toroidal winding + ported interactive Levi-Civita holonomy globe (`what-shape-is-a-mind.html` reframed under zero-NN geometry).
- `03-criteria-c1-c4.html` — Interactive `C1–C4` diagnostic & self-observation index $\mathcal{I}(\gamma)$, alongside GPT-2 Battery v3 & Pythia-410M `armB` (`0/7` `own_twin` Holm, `3/7` `live_only`) honest negatives.
- `04-living-mind-arch.html` — `LM-ARCH-V3` 18-organ architecture + `d404` (`Extraspecial32`), `d405` (`WSeq` clock), `d409` (`Multi-hop`), `d410` (`Working Context` `87.08%`), and `d411` (`Delayed Temporal Credit` `FALSIFIED`).

### Track 5 — Exploratory Physics Application: $\alpha = 1/137$ & Electron $g$-Factor (`/physics/alpha/`)
- Framed explicitly as **the most contestable, exploratory physics application of the Core Law** on the bipartite diamond lattice ($z = 4$).
- Ported chapters `01-prelude` + `05..17`, annotated with the 4-tier rigor ledger:
  - Tier 1 Skeleton (`R0 = 0.30320246`, `V = 0.00845144`, `1/V = 118.323`, hexagon `R0^6` retiring dumbbell `R0^2`).
  - Tier 2 Living Endpoint (`K_BKT = 2/π` assumed in Lean; unformalized QED bridge `n = e^{-1/2} → 137.03205` [−28.8 ppm; `137.03204` in poly Bessel] vs static `143.134` [+4.4% error]).
  - Tier 3 Conventions (`l = 1` non-derivable matching convention, Schwinger $\alpha/2\pi$).
  - Tier 4 LCE (`c = 2.9858`, within-scheme `1/α = 137.035999` [1.5 ppb], `g = 2.002319304355` [11.4 digits]).

### Track 6 — Foundation Lean 4 Formalization (`/lean/`)
- `01-formal-spine.html` & `sections/01-lean-primer.html` — Accessible walkthrough of how `wt-manifold-unification-lean` encodes mathematical claims without `sorry`.
- `02-explorer.html` & `sections/02-registry-explorer.html` — 3-view interactive explorer grounded in `lean_foundation.json`:
  - **View A (Macro Module DAG):** `427` modules, `927` `Foundation.*` edges, `18` `LM-ARCH-V3` organs / `31` claims.
  - **View B (Keystone Subgraph):** `36+` curated keystone theorems from `Bessel` & `Rung0` through `Rung2`.
  - **View C (Searchable Registry Table):** All `2,092` canonical nodes (`2,091` proven, `1` assumed, `0` `sorry`) + toggleable `+57` `foundation-frontier` overlay + `HARD BOUNDARY` disclosures.

---

## 3. Prerequisite Dependency DAG & Term-to-Primer Table

```
[00 Phase & Sound] ──▶ [Foundations 01 Oscillators] ──▶ [Foundations 02 Capital C=I·ρ]
       │                                                         │
       ▼                                                         ▼
[01 Rotations] ──▶ [SVD & Procrustes] ──▶ [Manifold 01-02]   [Foundations 03 CLR] ◀── [Graphs & Spectra / Fiedler]
       │                                         │               │
       ▼                                         ▼               ▼
[Topology & Manifolds] ──▶ [Gauge & Holonomy] ──▶ [Mind 02-03]  [Foundations 04-05]
       │                                                         │
       ├─────────────────────────────────────────────────────────┼──────────▶ [Physics: α = 1/137]
       ▼                                                         ▼
[Inside a Transformer] ──▶ [Lohe Hypersphere] ──▶ [LoheCore 01-05]   [Formal Proof & Lean 4] ──▶ [Lean Explorer]
```

| Advanced Mathematical Term | Plain-Language Role | First Built In (Prerequisite) | Used In (Pillars) |
|---|---|---|---|
| **Manifold** | Smooth, locally flat surface inside high-dimensional space | `/curriculum/topology-manifolds/` | Track 2 (`E1–E7`), Track 3 (`LoheCore`), Track 4 (`Mind`) |
| **Phase & Order Parameter ($R_0$, PAS)** | How tightly rotating arrows point together | `/curriculum/sections/00-phase-and-sound.html` & `06-von-mises.html` | Track 1, Track 4, Track 5 (`α=1/137`) |
| **Coherence Capital ($C = I_\phi \cdot \rho$)** | Alignment times diversity — vanishes in noise and frozen unison | `/foundations/sections/02-capital.html` | Track 1, Track 4 (`01-the-edge`) |
| **Fiedler Vector ($v_2$, $\lambda_2$)** | Slowest graph wobble that detects structural bottlenecks | `/curriculum/graphs-spectra/` | Track 1 (`03-clr`), Track 2 (`E6`), Track 4 |
| **Legality's 4 Conditions** | Local constraints ensuring $I = dC/dt \ge 0$ without global cheating | `/foundations/sections/03-clr.html` | Track 1 (`03–04`), Track 4 |
| **Singular Values ($\sigma_i$, $d_{\text{eff}}$)** | Independent stretch magnitudes and active dimension count | `/curriculum/sections/svd-procrustes.html` | Track 2 (`D*`), Track 3 (`ASVD`, `Coupling Manifold`) |
| **Orthogonal Procrustes ($Q \in O(D)$)** | Best rigid rotation aligning two point clouds without distortion | `/curriculum/sections/01-rotations.html` & `svd-procrustes.html` | Track 2 (`Platonic Rotation`, `E7`) |
| **Free Energy ($F = E - TS$) & Entropy** | Competition between alignment energy and thermal disorder | `/curriculum/sections/free-energy-entropy.html` | Track 1 (`V(K)`), Track 2 (`Nematic Lohe`), Track 5 (`BKT`) |
| **Nematic Lohe Dynamics ($S^{D-1}$)** | Axis-symmetric (sign-invariant) oscillator coupling on a hypersphere | `/curriculum/lohe-hypersphere/` | Track 2 (`02-nematic-lohe-equivalence`, `E7`), Track 3 |
| **Higham NCM** | Nearest correlation matrix projection onto positive semidefinite cone | `/curriculum/sections/svd-procrustes.html` | Track 2 (`02-nematic-lohe-equivalence`, `CKA=0.9991`) |
| **Causal Prefix ($C_{<t}$ / $C_{\le t}$)** | Running low-rank causal summary preserving sequence order | `/curriculum/lohe-hypersphere/` | Track 2 (`03-causal-steering-e1-e5`), Track 3 (`05-lohecore-architecture`) |
| **$E(3)$-Invariant Electron Density** | 3D Euclidean rotation/translation-invariant molecular charge descriptors | `/curriculum/sections/07-rotation-groups.html` | Track 2 (`05-molecular-electron-density-r3d`) |
| **RoPE $U(1)$ & $SU(2)$ Fiber (`LoheCore`)** | Position-dependent planar/spinor phase transport along sequences | `/curriculum/gauge-holonomy/` | Track 3 (`01`, `02`, `05-lohecore-architecture`) |
| **RG / Coarse-Graining & IVF** | Squinting across scales to keep invariant slow modes (`4.74×` Fold-KV) | `/curriculum/coarse-graining/` | Track 3 (`03-fold-kv-and-ir-radar`), Track 4 (`04`), Track 5 |
| **Holonomy & Winding ($\pi_1, H_1, \mathcal{I}(\gamma)$)** | Net arrow rotation accumulated around a closed loop on curved geometry | `/curriculum/gauge-holonomy/` & `topology-manifolds/` | Track 4 (`02`, `03`), Track 5 (`07-vortices`) |
| **BKT Transition ($K_{\text{BKT}} = 2/\pi$)** | Topological vortex–antivortex unbinding wall separating order and chaos | `/curriculum/bkt-transition/` | Track 4 (`01-the-edge`), Track 5 (`11-bkt-wall`) |
| **Lean 4 Node, `axiom_basis`, `sorry: 0`** | Machine-verified mathematical statement with explicit foundations and zero gaps | `/curriculum/sections/formal-proof-lean.html` | Track 6 (`/lean/`), Cross-Track Evidence Ledgers |
