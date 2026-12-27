# CLAUDE.md — Coherence Lattice Harness Entry Point

Read [`AGENTS.md`](AGENTS.md) first for the full Coherence Lattice ecosystem handbook (*"No Neural Networks in the Substrate · All Physics, Math & Geometry"*), submodule map, 6-tier epistemic standard, dynamic build token contract, and `site/` portal rules.

If working inside [`foundation/`](foundation/), also read [`foundation/AGENTS.md`](foundation/AGENTS.md) (1-page quick-start) and [`foundation/AGENT.md`](foundation/AGENT.md) (Directive #0 & control-plane rules).

## Quick Commands

```bash
make site-all            # Refresh available source data, build site/dist/, run tests (snapshots kept if sources absent)
make site-check-strict   # Fail on snapshot drift (same strict check used by CI)
make site-dev            # Preview static zero-CDN portal at http://127.0.0.1:8140/
```

## Hard Guardrails

- **Core geometric canon (no neural networks in physical substrates):** anchor new work in `MotherPrimitive` / `CliffordMotherPrimitive` + `Spine.clr` + `Coherence Capital` + Living Dynamic Vacuum (and smooth $C^1$ Stuart–Landau poise in Living Mind). Active 4D/5D physics (`CliffordMotherPrimitive`, Modules `73–75`, `EXP-LP-071`–`071E`) replaces the legacy 2D scalar-BKT derivation but does **not** completely bypass BKT: `Foundation.Rung1.K_BKT` remains the single assumed declaration, and four registered Rung-2 nodes (three in Module 42, one `.rooted` bridge in Module 46) import it under the external `[H-STIFF]` hypothesis. The Nov 2025 `CGAT` controller is **RETIRED**.
- **Submodule-bump portal sync:** whenever bumping a tracked submodule pin (`foundation`, `platonic-manifolds`) or a recorded standalone source revision in `ecosystem_sync.json` (`geometry-of-consciousness`, `coherence-compression`, `llama-cpp-fold`) in `coherence-lattice/`, always run **`make site-all`** (and **`make site-check-strict`**) and commit the refreshed `site/src/data/*.json` (`lean_foundation.json`, `ecosystem_sync.json`, `papers_discovered.json`) alongside the update. `site-all` uses `sync:auto`, which refreshes available public checkouts and preserves committed snapshots for absent sources; full live re-ingest (`make site-sync-live`) requires all four source checkouts. For private sources, update staged edition records under `site/content/editions/`. Never hardcode Lean or paper counts in `site/` — always use live `{{LEAN_*}}` and `{{PAPERS_COUNT}}` build tokens.
- **Strict epistemic separation:** emergent gravity (`foundation/experiments/lattice_physics/`) is a **Candidate Framework**, not "Solved Quantum Gravity" — keep Tier A (metamaterials), Tier B (real astrophysical data), Tier C (speculative nulls), and Tier D (retired ledger, incl. legacy `1/137.036` scalar-BKT & rigid periodic 4D crystals) strictly separated.
- **Never delete** experimental scripts, raw JSON/NPZ/HDF5/STL receipts, figures, worktrees, or negative-custody logs.
- **Zero local-path leaks:** never commit absolute workstation or home-directory paths into tracked docs, code, or JSON bundles; use repository-relative paths.
- **Bounded scientific red-teaming (anti-scope-creep):** audit reachable physics/math/Lean proofs, causal controls, split seals, and summary recomputation from clean Git `HEAD` replay — NEVER build or red-team cryptographic/algebraic JSON anti-forgery validators against impossible hand-edited receipts. Cap pre-run reviews at **2 rounds** (3 max only for genuinely new core physics/math/leakage defects); if core science files haven't changed across 2 consecutive rounds, stop red-teaming, lock the commit, and run.
- **Submodule hygiene:** never stage child git repos as raw file blobs; update submodule pins deliberately after committing cleanly inside the child repo.
- **Mother-repo root hygiene:** keep `coherence-lattice/` root clean — never place `wt-*` worktrees (running `../wt-*` from a nested leaf repo drops them into mother root; use `../coherence-worktrees/<name>` outside `coherence-lattice/`), backup `.zip`s, media folders, or ad-hoc `research/` experiment trees in the mother repo root.
