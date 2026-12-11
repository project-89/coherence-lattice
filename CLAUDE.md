# CLAUDE.md — Coherence Lattice Harness Entry Point

Read [`AGENTS.md`](AGENTS.md) first for the full Coherence Lattice ecosystem handbook (*"No Neural Networks in the Substrate · All Physics, Math & Geometry"*), submodule map, 6-tier epistemic standard, dynamic build token contract, and `site/` portal rules.

If working inside [`foundation/`](foundation/), also read [`foundation/AGENTS.md`](foundation/AGENTS.md) (1-page quick-start) and [`foundation/AGENT.md`](foundation/AGENT.md) (Directive #0 & control-plane rules).

## Quick Commands

```bash
make site-all            # Re-ingest live Lean 4 + submodule papers + PROGRAM_MAP + OPEN_PROBLEMS, build site/dist/, run tests
make site-check          # Check submodule HEADs & gitlink pins against site/src/data/*.json (add --strict to fail on drift)
make site-dev            # Preview static zero-CDN portal at http://127.0.0.1:8140/
```

## Hard Guardrails

- **Core geometric canon (no neural networks in physical substrates):** anchor new work in `MotherPrimitive` / `CliffordMotherPrimitive` + `Spine.clr` + `Coherence Capital` + Living Dynamic Vacuum (and smooth $C^1$ Stuart–Landau poise in Living Mind). Active 4D/5D physics (`CliffordMotherPrimitive`, Modules `73–75`, `EXP-LP-071`–`071E`) bypassed 2D scalar-BKT completely; the Nov 2025 `CGAT` controller is **RETIRED**.
- **Submodule-bump portal sync:** whenever bumping **any** submodule pin (`foundation`, `platonic-manifolds`, `geometry-of-consciousness`, `coherence-compression`) in `coherence-lattice/`, always run **`make site-all`** (and `make site-check`) and commit the refreshed `site/src/data/*.json` (`lean_foundation.json`, `ecosystem_sync.json`, `papers_discovered.json`) alongside the pin update. Never hardcode Lean or paper counts in `site/` — always use live `{{LEAN_*}}` and `{{PAPERS_COUNT}}` build tokens.
- **Strict epistemic separation:** emergent gravity (`foundation/experiments/lattice_physics/`) is a **Candidate Framework**, not "Solved Quantum Gravity" — keep Tier A (metamaterials), Tier B (real astrophysical data), Tier C (speculative nulls), and Tier D (retired ledger, incl. legacy `1/137.036` scalar-BKT & rigid periodic 4D crystals) strictly separated.
- **Never delete** experimental scripts, raw JSON/NPZ/HDF5/STL receipts, figures, worktrees, or negative-custody logs.
- **Zero local-path leaks:** never commit absolute workstation or home-directory paths into tracked docs, code, or JSON bundles; use repository-relative paths.
- **Submodule hygiene:** never stage child git repos as raw file blobs; update submodule pins deliberately after committing cleanly inside the child repo.
