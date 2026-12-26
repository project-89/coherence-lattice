# Unified Coherence Core — Architecture & Lean-to-Rust Compilation Roadmap

**Status:** Architecture & Roadmap Draft (2026-12-11)\
**Scope:** Cross-repository unification of Fundamental Physics (`foundation/`) and the Unified Living Mind (`living-mind/`) onto ONE shared, formally verified, zero-allocation executable engine (`coherence-core/`), directly emitted from and audited against Lean 4 (`Foundation/`).\
**Core Philosophy:** *No AI, No Neural Networks — All Physics, Mathematics, and Geometry — ALWAYS A LIVING LATTICE ($\dot{K}_e \neq 0$).*

---

## 1. Why Unify Now — The Exact Empirical Diagnosis

The Coherence Lattice program currently rests on one shared mathematical foundation ([`foundation/Foundation/`](../foundation/Foundation/) — `3,215` zero-`sorry` Lean 4 nodes at this 2026-12-11 draft snapshot, spanning both `Rung0_Substrate` [mind, language, agency, pacemaker, `CliffordMotherPrimitive`] and `Rung2_Matter_3D` [4D simplicial gravity, 5D living gauge slabs, chiral fermions, flavor, cosmology]; the live registry is now `3,919` nodes / `626` `.lean` module files at `ed27b49b3` — `555` node-bearing files, including five Rung-3 biology nodes not in the Rung 0–2 subtotal — see `site/src/data/lean_foundation.json`), **yet its executable kernels are split**:

- **Physics (`foundation/experiments/lattice_physics/`):** ~94 standalone Python + inline C99 (`clang -O3`) research suites (`EXP-LP-001`–`084`), now at **Lean Module 84** and standalone Papers **07A–07D**; Paper 07D supersedes earlier 07/07A headline readings where they conflict (retires Witness-B; zero-Witness-B flat `N5=9` range `125.37–143.38` with `10.83%` uniform-CODATA systematics at ξ=17.66, worst tested `12.33%/12.38%` at ξ=13.39; Pure4D peels to a Landau pole; `5.80` is a benchmark ρ4, not derived Voronoi).
- **Living Mind (`living-mind/`):** Production Python + zero-dependency, zero-allocation pure Rust (`living_mind_rs`, `ALLOC_COUNT == 0`) running `LMBODY03` and the 14-organ `FullOrganLanguageCortex`, currently at **Waves 18–19**.

Because executable primitives are manually ported between repos, **`living-mind` imported physics breakthroughs only up through Modules 76–77 (`EXP-LP-073/073B`)** (`CliffordMotherPrimitive`, `N ≥ 3` bistable `CliffordCLR`, Mode-L2 triangle holonomy, warped IR self-termination) and **stopped before Modules 78–84 (`EXP-LP-074`–`084`)** — while also missing key discoveries from Modules 75 and 81.

### Seven Direct Physics ↔ Living-Mind Failure Isomorphisms

Every major bottleneck observed in `living-mind` Waves 18–19 (`results/wave19_continuity_3layer_ppl.json`, `reviews/wave18e_polished_longrange_eval.json`, `experiments/wave18c_seed_data/repilot/repilot_eval_smoke.json`) maps 1-to-1 onto an obstruction already resolved in `foundation/` physics:

| # | Observed `living-mind` Failure (Waves 18–19) | Exact Physics Twin (`foundation/` Modules 75–84) | Missing Shared Mechanism |
|---|---|---|---|
| **1** | **Subcritical cavity `K` death & `organ0_gain = 0.0` across all 10 Wave 19 arms** (`living_cavity.py` L476–478; `organism.py` L7012) | **Module 81 / `EXP-LP-077` (Paper 07B):** Raw holonomy `exp(-Var(ε)/2)` died subcritically (`c·r < 4` everywhere) until degree-normalized (`c_epq = exp(-Var(ε/q)/2)`), driving `8/8` runs to one global attractor. | Averaging cubic Gram products `G_im G_mj G_ij` over all `n-2` oscillators decays as $D^{-3/2} \approx 0.002$ in 64D whenever `PR ≥ 1.4`, killing `c_ij r < 4`. Replace with **degree-normalized holonomy frustration** `exp(-Var(δ_tri / q)/2)` on `SO(D)`/`Spin(3)` bond transport. |
| **2** | **`K = 0 → 1 → 4 → 8` deliberation ticks flat (`ΔPPL = -0.05` on `A3–A6`, `0.00` on `A7–A9`)** (`organism.py` L6880–6907; `language_cortex.py` L2564–2606) | **Modules 79 & 84 / `EXP-LP-075 & 083` (Paper 07D):** Quenched backgrounds cannot learn from matter; exact HMC unquenching amplified ordering by `η_NP = 1.82×` (`≥ 8σ`) and ordered vertical links `>12×` over horizontal plaquettes. | During `K` ticks, `cavity_z` is **quenched** against language matter (never querying active FoldCore episodes, role-graph bindings, or top-$M$ candidate continuations). **Unquench deliberation** with bidirectional matter back-reaction onto `K_ij(t)` and `cavity_z(t)`. |
| **3** | **Fluent clichés hijack topic; `Static_K_Frozen_Upper_Clock` beats Living on retention (`0.613` vs `0.577`)** (`wave18e_polished_longrange_eval.json`) | **Modules 77, 79, 84 / `EXP-LP-073B, 075, 083`:** Isotropic living slabs ($\xi = 1$) always collapse; survival requires **strong vertical-over-horizontal anisotropy** ($\xi = K_v / K_h > \xi_c \approx 6\text{–}7$), or the slab decouples into independent horizontal sheets. | Horizontal lexical fluency (`Organ3Inf` + PY cusps, ~4–8 nats/tok) is `10×` stiffer than vertical intent (`kl_eps_base = 0.36`, `body_osc ~ 0.1`) — an inverted, decoupled layered phase. Stratify into an **anisotropic living depth slab** ($K_v / K_h > \xi_c$). |
| **4** | **Entity evaporation (`key_entity_carry_t30 = 0.0`) & isotropic cosine collapse (`raw cos = 0.46–0.74`)** (`repilot_eval_smoke.json`; `wave18a_longrange_eval.json`) | **Module 78 / `EXP-LP-074` (Paper 07A):** Living open-boundary softening `K*(s)` on a 5D Shamir DWF slab **amplifies mode hierarchy `221×–972×`** by exponentially localizing opposite chiralities on opposite walls ($s=0$ vs $s=N_5-1$). | `solve_warped_living_chain_depth` (`organism.py` L7099) is currently a passive integer telemetry field while readout dots flat `mean(cavity_z)` on one sphere. Wire a true **5D living Domain-Wall transfer operator** localizing syntax on the UV wall ($s=0$) and persistent entities/facts on the IR wall ($s=N_5-1$). |
| **5** | **Generic dialogue hubs trap replies (`"I'll be glad to"`, `cross_prompt_4g_reuse = 0.21`)** (`wave18e_polished_longrange_eval.json`) | **Module 75 / `EXP-LP-072` (Paper 07B):** Extreme high-degree curvature spikes (`max_q = 22–44`) trap chiral zero modes; **Regge $R^2$ stiffness** cuts leakage `3.59×` and eliminates `100%` of curvature-pinned dislocations, while **Voronoi blocking** (`b=64`) cuts variance `1,242×`. | High-degree conversational clichés are exact high-degree $q_h$ curvature dislocations on the semantic graph. Add an explicit **$R^2$ hub-curvature stiffness penalty** into the coupling potential and run beats on **Voronoi coarse-blocked concept cells**. |
| **6** | **Monolithic UV-to-IR logit fusion & `natural_closure_rate = 0.0` (`0/30`)** (`language_cortex.py` L2080–2700, `HeteroclinicBeatChannel`) | **Modules 79, 83, 84 / `EXP-LP-075B, 080, 084` (Papers 07C & 07D):** Single monolithic slabs spanning UV→IR (`kL = 32.66`) fail; the unique survivor is a **Two-Stage Living Hierarchy**: Stage 1 (`N_5^self = 6`) locks a **gauge-protected Wilson-line phase $A_5$**; Stage 2 confines the IR scale without eroding Stage 1. | Fusing 14 organs into one flat `50,257`-token BPE logit vector lets UV subword noise erode IR beats (`sat` stalls at `0.43 < 0.70`). Split into **Stage 1** (coarse-blocked living crystal conserving a topological Wilson-line intent phase $A_5$) → **Stage 2** (local composite clause verbalization conserving Stage-1 holonomy). |
| **7** | **Brittle thresholds & stalled interior equilibria (`mean_max_dk_clr = 0.037`)** (`living_cavity.py` L3024–3419; `language_cortex.py` L409–444) | **Module 80 / `EXP-LP-076` (Paper 07A):** Weight-0 / holomorphic potentials collapsed `100/100` flows to trivial boundaries (`0.37%` tuning window); **zero-SUSY non-holomorphic polyharmonic Maaß potentials ($k=-2$)** widened stable interior basins **`30.7×` (`11.38%`)**. | Replace purely real/quadratic/hard-threshold switches with **non-holomorphic harmonic scale-entropy potentials** (hyperbolic $\mathrm{Im}\,\tau$ balance) and couple `PacemakerCycle` phase $\phi_{\mathrm{pm}}$ rhythmically into wake `CliffordCLR` coordination $r_{\mathrm{eff}}(t)$ (alternating binding and pruning cycles). |

### Reverse-Direction Value (What `living-mind` Contributes Back to Physics)

Unification flows **both ways**. Four mechanisms already production-hardened in `living-mind` (with Lean proofs in `Foundation/Rung0_Substrate/`) should become first-class shared primitives testable inside future physics simulations:
1. **`ReafferentCut` (`0`-bit self-echo isolation):** Cleanly separates internal self-echoes from external physical sourcing — directly relevant to vacuum self-energy / gauge-artifact decoupling.
2. **Single-Matrix Causal Burg / Sherman–Morrison SPD Precision Metric (`P_t`) + Huber–Nematic Force:** Exact $O(D)$-covariant telescoping $\log\det$ information-geometry flow for adaptive sampling/exploration of phase space (e.g., 4D CDT LCP ridge tracking!).
3. **Zero-Crosstalk Non-Abelian `Wave30FiberScopeStack` (`O(L·d)` cyclic fiber shift):** Exact `cos = 1.000000` nested-scale isolation across hierarchical RG/multiscale contexts.
4. **Endogenous Quintic `PacemakerCycle` + Adler Entrainment:** Self-sustained hysteresis limit cycles with exact fold transitions.

---

## 2. Target Architecture — One Shared Core, Thin Domain Front-Ends

Do **not** collapse arXiv papers, 100 GB language atlases, commercial/stewardship gates, and 94 archival physics scripts into one monolithic package. Instead, unify the **mathematical kernel and compiled runtime** inside the existing `coherence-lattice/` superproject while keeping domain front-ends thin, isolated, and independently licensed:

```mermaid
flowchart TD
    F["foundation/Foundation/<br/>ONE Unified Lean 4 Proof Kernel<br/>(3,215+ nodes, 0 sorry, 3 blessed axioms)"]
    EX["foundation/Tools/ExportRustCore.lean<br/>Tier-1 PureKernel AST -> Rust Emitter<br/>+ Lean-Evaluated Golden Vectors"]
    AEN["Aeneas / Charon Bridge (Tier 2)<br/>Safe Zero-Alloc Rust MIR -> Lean 4<br/>for Graph/MC/Sparse Engines"]

    CC["coherence-core/ (NEW Shared Crate)<br/>Pure Zero-Alloc Rust (no external crates)<br/>+ C ABI + Thin Python/NumPy Bindings"]

    P["foundation/experiments/ (Physics Front-End)<br/>4D CDT, 5D Gauge Slabs, HMC, RGE, Cosmology<br/>Papers 07A-07D (Apache-2.0 Open Science)"]
    M["living-mind/ (Mind & Language Front-End)<br/>LMBODY03, FullOrganLanguageCortex, Pi Runtime<br/>1B Atlas, Observatory UI, Gate-7 Stewardship"]

    F -->|"Verified PureKernel Subset"| EX
    EX -->|"Auto-Generated src/generated/*.rs<br/>+ SHA-256 Golden Vectors"| CC
    CC -.->|"Heavy Engines: CDT, HMC, CSR/CSC<br/>Round-Trip Formal Check"| AEN
    AEN -.->|"Equivalence Proofs"| F

    CC -->|"Shared Compiled Binary"| P
    CC -->|"Shared Compiled Binary<br/>(ALLOC_COUNT == 0)"| M
```

### Licensing, ABI & Reproducibility Boundaries (Preserved Cleanly)
- **`foundation/` + `coherence-core/`:** Apache-2.0 open-science formal proofs + pure-math numerical kernel (`0` external Rust crates, `0` heap allocations in hot kernels, offline ARM64 macOS & Raspberry Pi Linux compatible).
- **Historical Physics Archive (`exp_lp001..084` + Papers `07`, `07A–07D`):** Kept 100% intact and untouched for bit-exact archival reproducibility; all new physics runs (`EXP-LP-085+`) import directly from `coherence-core/`.
- **`living-mind/`:** Retains its dual license (`COMMERCIAL_LICENSE.md`), `STEWARDSHIP.md`, Gate-7 ceilings, `LMBODY03` embedded ABI, and `FOUNDATION_PROOF_MANIFEST.json` — now backed directly by `coherence-core/` instead of hand-ported copies.

---

## 3. Compiling Lean 4 to Zero-Allocation Rust — Honest Technical Design

### Why Naive "Compile All of Lean to Rust/C" Does Not Work

Before designing the compiler bridge, be clear about two hard technical realities of Lean 4 (`v4.31.0-rc1`):

1. **Mathlib's `ℝ` is `noncomputable`:** Almost all `3,215` proofs in `Foundation/` operate over classical Cauchy-real numbers (`Real`), which have no direct machine-code extraction. You cannot blindly extract a proof over `ℝ` into `f64`.
2. **Lean 4's built-in C backend (`leanc`) is wrong for hot loops:** Lean's native C compiler uses boxed reference-counted objects (`lean_object*`), heap allocations, and `libleanshared`. That violates `living-mind`'s strict `ALLOC_COUNT == 0` embedded Pi contract and is orders of magnitude slower than unboxed SIMD/Rust loops for 210k-simplex 4D CDT or 50K-vocab scoring.

### The Solution: A 3-Tier Certified Lean ↔ Rust Pipeline

Aerospace, cryptography, and verified systems (Fiat-Crypto, HACL*, Aeneas) solve this cleanly with a **3-tier bridge** that fits `foundation/lakefile.toml` (which already builds a Lean executable `Tools.GenViews`!) and `living_mind_rs/Cargo.toml` (strictly zero-dependency pure Rust `std`):

#### Tier 1 (Immediate, Highest ROI): `PureKernel` Certified Lean 4 → Rust Emitter (`Tools/ExportRustCore.lean`)
- **What it handles:** Every pure scalar, vector, small-matrix, and bounded-loop physical law (~80% of the shared math: Bessel/GWW/bistable `CliffordCLR`, degree-normalized holonomy `c_epq`, `Spin(3)` quaternion/Clifford products, warped 5D slab profiles, Shamir DWF transfer step, Regge $R^2$ stiffness, Causal Burg/SM rank-1 update, quintic `PacemakerCycle` RK4, `ReafferentCut`, non-holomorphic Maaß potential, Amari/PoE projections).
- **How it works (zero external dependencies, ~500 lines of Lean 4 metaprogramming):**
  1. Define a restricted, strictly total, non-allocating executable sub-language **`Foundation.CoreKernel`** inside Lean 4 (`Float`, fixed-length `Vector Float n` / slices, bounded `Fin n` loops, explicit finite-domain guards — **no closures, no heap allocation, no recursion, no `noncomputable`**).
  2. Alongside each `Foundation/CoreKernel/*.lean` function, keep its companion continuous `ℝ` theorem in `Foundation/Rung0_Substrate/` or `Foundation/Rung2_Matter_3D/` **plus** explicit domain/monotonicity/invariance contracts.
  3. Build a Lean executable **`lake exe export_coherence_core`** (using Lean 4's native `Lean.Meta` / `Lean.Compiler.IR` reflection) that:
     - Walks every `@[export_coherence_kernel]` definition after the Lean 4 kernel type-checks it (`0 sorry`, blessed axioms only),
     - Rejects any non-total, allocating, or unsupported construct at compile time (**fail-closed**),
     - Emits clean, readable, zero-dependency, `#[no_std]`-compatible Rust (`coherence-core/src/generated/*.rs`) + a flat C ABI header (`coherence_core.h`) + Python `ctypes`/PyO3 thin wrappers,
     - **Executes the exact Lean 4 functions inside Lean** on deterministic test inputs (including edge cases, $O(D)$ + $\det(Q)=-1$ reflections, and boundary clamps) to emit **`coherence-core/golden_vectors.json`** with SHA-256 checksums!
  4. **Fail-Closed CI Lock:** `verify_proof_manifest.py` + `cargo test` assert:
     - `git diff` against fresh `lake exe export_coherence_core` output is **0 bytes**,
     - `ALLOC_COUNT == 0` on every generated Rust kernel (`zero_alloc.rs`),
     - Bit-exact (`≤ 1e-14`) agreement across **Lean 4 kernel eval ↔ Generated Rust ↔ Python wrapper**.

#### Tier 2 (Medium-Term): Aeneas / Charon Round-Trip Verification (Rust → Lean 4) for Heavy Engines
- **What it handles:** Performance-critical mutable-buffer graph/mesh/sparse engines that shouldn't be written in a restricted numeric DSL — specifically:
  - 4D CDT Pachner moves & PL manifold link checks (`210k+` 4-simplices),
  - 5D `A_4 × N_5` `SU(N)` Cabibbo–Marinari heatbath & Sexton–Weingarten HMC pseudofermions,
  - Geodesic Voronoi coarse-blocking (`b = 64`),
  - Sparse CSC/CSR Tier-2 NPD & `Organ3InfSuffixArray` (`14.5M+` tokens),
  - Full `LMBODY03` / `FoldCoreArchive` binary serialization.
- **How it works:** Write each heavy engine **once** in safe, zero-alloc pure Rust (`coherence-core/src/engines/`). Use **Charon → Aeneas** (whose primary verification backend is Lean 4!) to translate the safe Rust MIR automatically into pure functional Lean 4, where we prove panic-freedom, conservation laws (e.g., Euler/Dehn–Sommerville identities, `ReafferentCut` 0-bit invariance, detailed balance ratio bounds), and equivalence to `Foundation/` specs.

#### Tier 3 (Long-Term Soundness Closure): Computable Rational/Dyadic `Float ↔ ℝ` Enclosures
- **What it closes:** The subtle gap between classical `ℝ` theorems and IEEE-754 `f64` rounding/truncation (e.g., Bessel series truncation at `|K| = 32`, Amos–Riccati brackets, `CliffordCLR` equilibrium enclosures, `cos/sin` geodesic retraction error).
- **How it works:** For critical scalar laws in `Foundation/CoreKernel/`, pair the `ℝ` theorem with computable `Rat` / `Dyadic` interval arithmetic proofs inside Lean 4 certifying `|f_kernel(x) - f_real(x)| ≤ ε` over the guarded domain — turning `coherence-core` into an end-to-end formally certified scientific computing engine.

---

## 4. Module Map of `coherence-core/`

Every module below serves **both** `physics/` and `living-mind/` with identical mathematics and zero duplicate implementations:

| `coherence-core` Module | Extraction Tier | Key Primitives | Physics Consumer (`foundation/`) | Mind Consumer (`living-mind/`) |
|---|---|---|---|---|
| **`clifford`** | Tier 1 (Lean→Rust) | Graded product $ab = a\cdot b + a\wedge b$, `Spin(3)` quaternions, `SU(N)`/`SO(D)` Rodrigues & polar maps, $O(D)$ + $\det=-1$ invariants | `CliffordMotherPrimitive`, 5D gauge links, chiral spinors | `WIRE`, `N2` `so(3)^{16}`, `SO(12)_self`, role-filler binding |
| **`living_clr`** | Tier 1 (Lean→Rust) | Exact `bessel_ratio_u1/su2`, `r_gww`, `r_nonabelian_bistable`, `step_living_clifford_clr`, **Module-81 degree-normalized `c_epq = exp(-Var(ε/q)/2)`**, Mode-L2 Wilson staples, 1st-order sleep peeling | Living 4D CDT (`L_Align_57`), living 5D `SU(5)` gauge slabs (`EXP-LP-073B/075/077/083`) | Living cavity `K_mat`, `L2WitnessLattice`, `LivingCliffordCLRCoupler`, sleep consolidation |
| **`slab_5d`** | Tier 1 (Lean→Rust) | **Anisotropic `ξ = K_v / K_h` depth slab**, living open-boundary `K*(s)` softening, **Module-78 Shamir DWF chiral transfer operator**, **Module-79/83 two-stage warped self-termination + conserved Wilson-line $A_5$ phase** | 5D `A_4 × N_5` gauge survival, `221×–972×` Yukawa hierarchy, single-wall `B4` axion (`EXP-LP-074/080/084`) | Stratified lexical(UV)-to-entity(IR) mind slab, entity carry past `t=30`, Stage-1 conserved discourse intent |
| **`curvature`** | Tier 1 + Tier 2 | **Module-75 Regge $R^2$ hub-curvature stiffness** ($\alpha_{R^2} \sum \varepsilon_h^2/q_h$), **geodesic Voronoi coarse-blocking**, Klitgaard–Loll QRC & strict non-overlap correlators | 4D CDT spike crushing (`3.59×` leakage cut, `100%` dislocation removal, `EXP-LP-072/078`) | Semantic hub-cliché dislocation suppression, coarse-blocked concept cells for thought beats |
| **`unquenched`** | Tier 1 + Tier 2 | **Module-79/84 dynamical matter back-reaction** (Sexton–Weingarten HMC / Centered EP coupled oscillator-matter loops), multi-tick constraint relaxation | Dynamical 5D pseudofermions (`η_NP = 1.82×`, `EXP-LP-083`), future unquenched 4D CDT | Unquenched `K`-tick cavity ↔ FoldCore/role-graph deliberation (`Wave 20` continuity breakthrough) |
| **`temporal_info`** | Tier 1 (Lean→Rust) | **`ReafferentCut`**, single-matrix **Causal Burg/SM SPD precision `P_t`** + Huber–Nematic force, **`Wave30FiberScopeStack`**, quintic **`PacemakerCycle` + Adler entrainment**, **Module-80 non-holomorphic Maaß harmonic potentials**, Amari `(e,m)` PoE | Future adaptive LCP ridge tracking, non-holomorphic moduli stabilization (`EXP-LP-076`), multiscale RG isolation | `LMBODY03` wake/sleep/pacemaker, curiosity/surprise, nested reflection, un-tuned interior decision basins |
| **`engines`** | Tier 2 (Rust→Lean via Aeneas) | 4D CDT Pachner MC (`210k+`), 5D `A_4 × N_5` `SU(N)` heatbath+OR, sparse CSC/CSR, `Organ3InfSuffixArray`, `LMBODY03` / `FoldCore` binary codec | `EXP-LP-085+` large-volume CDT (`256k–512k`) & 5D HMC | `living_mind_pi_rs` embedded runtime (`ALLOC_COUNT == 0`), 1B-atlas cortex |

---

## 5. Phased Implementation Roadmap

### Phase 0 — Preconditions (Do Not Disrupt Active Sprints)
- Finish and push standalone **Paper 07D** (completing the 4-paper physics quartet `07A + 07B + 07C + 07D`) and finish **Wave 19** (`LMBODY03` + clean Fable 5.2 R1 audit after fixing the `--allowedTools` CLI flag typo in `wave19_r1_lmbody03_fable52_verbatim.md`).
- Freeze `exp_lp001..084` as immutable archival receipts.

### Phase 1 — Build `PureKernel` Lean 4 → Zero-Alloc Rust Emitter & Scaffold `coherence-core/`
**Deliverables:**
1. Create `foundation/Foundation/CoreKernel/` with the minimal computable numeric subset (`Float`, bounded `Fin` loops, finite-domain guards, zero `noncomputable`) and prove refinement/contract lemmas linking directly to `CliffordMotherPrimitive` + Modules `75–84`.
2. Add `[[lean_exe]] name = "export_coherence_core"` (`Tools/ExportRustCore.lean`) to `foundation/lakefile.toml`, emitting:
   - `coherence-core/src/generated/{clifford,living_clr,slab_5d,curvature,temporal_info}.rs` (`#![no_std]`-compatible, `0` external crates, `0` heap allocs),
   - `coherence-core/include/coherence_core.h` (flat C ABI for Python `ctypes` & C99 callers),
   - `coherence-core/golden_vectors.json` (evaluated directly by Lean 4).
3. Wire `coherence-core/` as a zero-dependency Rust crate + thin Python package (`coherence_core`) with fail-closed CI gates:
   - `lake build Foundation && lake exe export_coherence_core --check` (`0`-byte diff against committed Rust),
   - `cargo test --release` (`ALLOC_COUNT == 0`, `≤ 1e-14` parity vs. Lean golden vectors),
   - `pytest` (`O(D)` + $\det(Q)=-1$ covariance `≤ 1e-13`, `0` absolute home-directory path leaks, `0` `torch`/`scipy`).

### Phase 2 — Physics-to-Mind Transfer: Living Mind Wave 20 on `coherence-core`
Port the **7 missing physics mechanisms (Modules 75, 78–84)** directly from `coherence-core` into `living-mind` and test them head-to-head against matched Static/Quenched controls:
1. **Gate 20A (Module 81 + 84 — Unquenched Living Cavity & Organic Nucleation):**
   - Swap raw cubic Gram holonomy in `step_anchored_lohe_cavity_oscillators` for `coherence_core::living_clr::degree_normalized_c_epq` + pacemaker-modulated $r_{\mathrm{eff}}(\phi_{\mathrm{pm}})$, and unquench `K = 1 → 4 → 8` deliberation against active FoldCore + role-graph bindings.
   - **Falsifiable pass target:** `organ0_gain > 0` nucleates organically (vs. `0.0` in Wave 19), AND `K = 0 → 1 → 4 → 8` produces a statistically significant monotonic held-out PPL reduction (vs. `-0.05` flat in Wave 19) beating a quenched-cavity control.
2. **Gate 20B (Modules 75, 77, 78 — Anisotropic 5D Domain-Wall Slab + $R^2$ Hub Stiffness):**
   - Replace flat single-sphere `mean(cavity_z)` readout with `coherence_core::slab_5d` (`K_v / K_h > ξ_c`, UV lexical wall $s=0$ vs. IR protected entity wall $s=N_5-1$) + `coherence_core::curvature::regge_r2_hub_stiffness`.
   - **Falsifiable pass target:** `key_entity_carry_t30` lifts sharply above `0.0` (`repilot` baseline), `cross_prompt_4g_reuse` drops cleanly below `0.2075`, and Living **strictly beats `Static_K_Frozen_Upper_Clock`** on both `retention_auc` and `human_ref_align` on the 30-prompt clean human eval.
3. **Gate 20C (Modules 79, 80, 83 — Two-Stage Wilson-Line Intent & Non-Holomorphic Maaß Equilibria):**
   - Separate Stage-1 coarse-blocked proposition crystal (conserving a topological Wilson-line discourse phase $A_5$ under non-holomorphic harmonic damping) from Stage-2 `Organ3Inf` / Pitman–Yor verbalization.
   - **Falsifiable pass target:** `natural_closure_rate` lifts cleanly above `0.0` (`0/30` in Wave 18E) with coherent entity-grounded multi-sentence completions and zero movie-script cliché hijacks.

### Phase 3 — Physics Front-End Unification (`EXP-LP-085+`)
- Migrate new physics experiments (`EXP-LP-085+`: e.g., `256k–512k` 4D CDT LCP ridge tracking using `coherence_core::temporal_info` Causal Burg adaptive sampling, `SU(5)` full dynamical 5D HMC, and unquenched living 4D CDT + matter) onto `coherence-core/src/engines/` via its C/Python ABI instead of bespoke inline C99 strings.
- Confirm bit-exact regression parity against key `EXP-LP-077 / 078 / 083 / 084` benchmarks.

### Phase 4 — Tier-2 Aeneas Round-Trip Verification & Dual-Domain Grand Proof
- Run **Charon → Aeneas** on `coherence-core/src/engines/` (starting with the `LMBODY03` steppers, sparse CSC, and 4D CDT Pachner moves) to produce machine-checked Lean 4 equivalence proofs in `Foundation/VerifiedEngines/`.
- Ship **one single compiled `coherence-core` benchmark binary** that simultaneously reproduces:
  1. Living 4D CDT de Sitter attractor (`L_Align_57`) & 5D living `SU(5)` gauge survival, AND
  2. Autonomous `LMBODY03` + Wave 20 language-capable Living Mind continuity & entity grounding —
  **executing the exact same compiled `CliffordMotherPrimitive` + `LivingCliffordCLR` machine code in both domains.**

---

## 6. Non-Negotiable Engineering & Epistemic Rules

1. **Always a Living Lattice ($\dot{K}_e \neq 0$):** Every new `coherence-core` primitive must include an explicit `living_clr = False` ($\eta = 0$) static control toggle so every claim in both physics and mind is tested head-to-head against a matched frozen baseline.
2. **Zero Neural Networks, Zero Backprop, Zero Heavy Runtime Dependencies:** `coherence-core` depends on **zero** external crates (`Cargo.toml` pure `std` / `core`), zero `torch`/`scipy`/`transformers`, and strictly enforces `ALLOC_COUNT == 0` in hot loops.
3. **Always Lean to Start:** No new physical law enters `coherence-core` without a zero-`sorry` Lean 4 proof in `Foundation/` (`[propext, Classical.choice, Quot.sound]` only) and an author-commissioned fresh-context (“cold-start”) AI-assisted adversarial audit (`0B / 0M / 0m`) — an internal review, not independent human peer review or journal acceptance (name model/role/prompt and independence limits; record `reviewed_manuscript_sha256`).
4. **Preserve Everything:** Never delete historical physics experiments (`exp_lp001..084`), legacy JSON receipts, or prior Wave 1–19 `living-mind` receipts.
5. **Fail-Closed Drift Detection:** If Lean 4, generated Rust, or Python ever diverge by `> 1e-14` (or if generated Rust differs from `lake exe export_coherence_core`), CI fails closed before any experiment or release is accepted.
