# Coherence Lattice Program Map

Cross-repository index linking formal proofs, dynamical laws, empirical compression gates, and native geometric architectures.

## Unified Evidence Tier Vocabulary

All six repositories use one shared epistemic grading scale:
`PROVEN (Lean 4)` · `ALGEBRAIC IDENTITY` · `MEASURED (Opus-Audited)` · `PRELIMINARY / EXPLORATORY` · `HYPOTHESIS` · `FALSIFIED / RETIRED`.

## Theorem → Dynamical Law → Empirical Gate → Code Index

| Principle / Result | Evidence Tier | Canonical Source Repo | Key Artifact / Interface |
|---|---|---|---|
| Hypersphere retraction & directed Lohe field | `PROVEN (Lean 4)` | `Foundation` | `NormalizedResidualRetraction.lean`, `GeneralizedDirectedLoheField.lean` (`0 sorry`) |
| Procrustes Gram-preservation requires strictly isometric fiber transport | `PROVEN (Lean 4)` | `Foundation` | `PlatonicProcrustes.lean`, `OrthogonalHubFactorization.lean` (`0 sorry`) |
| InfoNCE 2nd-order cumulant = Nematic Lohe, zero-drift online insertion, $K!$ GW barrier & Grassmann cross-modal bounds | `PROVEN (Lean 4)` + `ALGEBRAIC IDENTITY` | `Foundation` + `platonic-manifolds` | `ZeroNNFrontierTheorems.lean` (`26` thms, 3-round Opus PASS; `2,218` total `Foundation` nodes), `zero_nn/` library (`\|err\| ≤ 2.2e-16`) |
| Constructive orthogonal rotation between text embedders (7 families, `99.3%` Gemini ↔ OpenAI) | `MEASURED` | `platonic-manifolds` | `papers/00_platonic_rotation/` |
| Zero-NN spectral-nematic causal steering of 5 live 7B–9B LLMs (`E6 v4`, `E7b`, Pareto collapse, causal prefix nematic) | `MEASURED (Opus-Audited)` | `platonic-manifolds` | `papers/01_zero_nn_platonic_manifold/` (`24.6%` vs `2.9%` `E6 v4`; `59.9%` Top-10; `0.02 ms` online; `90.8%` MQAR) |
| Pure 2D & $E(3)/SE(3)$-invariant 3D molecular fields (`E7c` + `R3D v1.1` + `v2` + `v3`) & Lean 4 molecular/Darboux geometry → live 5-LLM steering & ChEMBL single-protein bioisostere audit | `PROVEN (Lean 4)` + `MEASURED (Opus 5.5 + Fable 5.2 Audited)` | `Foundation` + `platonic-manifolds` | `MolecularFieldGeometry.lean` (`50` thms) + `DarbouxEnsembleGeometry.lean` (`41` thms, merged `Foundation/main @ 749cb4487`, **`2,218` nodes**); `papers/02_3d_molecular_resonance/` (`E7c` `34.7%` vs `2.0%`; `R3D v1.1` `4/10` Holm PASS; `R3D v2` `2/8` Holm PASS: `V2-H2` `+8.01 pp` / adverse `-4.85 pp` vs 2D, `V2-H8` calibrated 5-LLM steering `+0.9954` `5/5` LLMs donor-specific not 3D-specific; **`R3D v3`** `N=597` ChEMBL single-protein + `N=1,011` FDA: `2/7` Holm PASS — standalone 3D still trails 2D `-4.55/-11.19 pp` and `V3-H2..H6` FAIL, while proving (a) **PSD–Localization Trade-off**: local Darboux `max` beats inertial-only `+2.80 pp` and fixed-frame Haussler PSD sum `+10.32 pp` on single targets while hurting `-5.26 pp` under PSD sum, and (b) **regularized `diag=0` Diffusion Nyström (`D=192`) beats train-converged rank-saturated Nematic Lohe (`PR_train=28.8`) by `+7.08 to +7.99 pp`** (`V3-H7` `p_holm7 ≤ 0.0007`, replicated on 100% strictly PSD kernel `+7.13 to +7.93 pp`)) |
| Dyson threefold-way ($\mathbb{R}/\mathbb{C}/\mathbb{H}$) & $S^3$ Hopf-fibration obstructions | `PROVEN (Lean 4)` + `MEASURED (Opus-Audited)` | `Foundation` | `HopfBellObstruction.lean`, `DicyclicDihedralObstruction.lean`, `FrobeniusSchurObstruction.lean`; `d395`, `d400`, `d402`, `d404` |
| Liquid-crystal nematic repulsion = exact trap-free convex Gram-matrix solver | `ALGEBRAIC IDENTITY` | `Foundation` / `lohecore` | $F(Z) = -\frac{\gamma_n}{4N}\|ZZ^\top - \frac{N}{\gamma_n}K_{\text{centered}}\|_F^2 + \text{const}$ |
| Paired dynamical anatomy (`||w_h||/||x||` kick + mean-bias fold) | `MEASURED (Opus-Audited)` | `coherence-compression` | `Gates 2, 7` (`AUC = 0.75–0.90`, `2.3–18.5×` over zero-ablation) |
| `M7+M8` 100%-compressed streaming virtual memory + Semantic IVF + `64K` content-frame re-basing | `MEASURED (Opus-Audited)` | `coherence-compression` → `llama.cpp-fold` | `Gates 16A, 17A, 17D` (`KL = 8.8e-4`, `4.74×` fewer nodes, `12/12` @ `0.39%` 64K history) |
| Cross-model & cross-tokenizer Platonic portable memory (`Qwen3-8B ↔ Llama-3-8B`, DeepSeek MLA) | `MEASURED (Opus-Audited)` | `coherence-compression` | `Gate 18` (`198/200` `99.0%` Top-1 at `D=128`; `20/20` Base→Chat MLA transfer) |
| Video DiT Block-49 exact dead-write pruning (MiniMax-H3) | `MEASURED (Custody-Verified)` | `coherence-compression` | `modalities/video_dit/` (`72/72` byte-identical, `25%` local FFN & Q/O rows removed) |
| Knife-edge lossy-KV negative & static calibration-ranked pruning specialization | `FALSIFIED / RETIRED` | `coherence-compression` | `papers/knife_edge/` (`0/6` flips recovered), `Gates 16B, 17B` (OOD Code/ARC regression) |
| `Pythia-410M` early transport saturation ($dK/dt = 0$) & consciousness measurement battery | `MEASURED (Opus-Audited)` / `HYPOTHESIS` | `geometry-of-consciousness` | `2026-11-ladder-armB-pythia410m`, `preregistrations/CURVE-SHAPE-2026-10-05.md` |
| Native $S^{D/2-1} \times SU(2)^K$ `LoheCore` architecture | `IN EVALUATION (Gate 19D)` | `lohecore` *(staging)* | Pre-registered `Gate 19D` closure (`Test 2` $A_5 \hookrightarrow SO(3)$ `8/8 = 1.0000`; `Test 1` `49.15M` WikiText active) |
