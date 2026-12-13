# Coherence Lattice — Ecosystem Portal & Explorable Explanation (`site/`)

**No AI · No Neural Networks · All Physics, Math & Geometry.**

Static, offline-ready, zero-CDN web portal living directly inside `project-89/coherence-lattice/site/`. Builds directly to Netlify via root [`../netlify.toml`](../netlify.toml).

## What Lives Here
- **Interactive 4-Layer Curriculum & 6 Paradigm Tracks:** Mathematical Toolkit, Core Law, Zero-NN Manifold (`E1–E7`, `R3D`), Transformer & LoheCore, Living Mind & Holonomy, candidate lattice physics (the scalar-BKT derivation is retired), and Foundation Lean 4 Explorer.
- **100% Color-Coded Interactive Equations:** Every display equation across all pages, the Glossary, Papers Hub, and the Lean 4 Theorem Inspector highlights on click and explains what each symbol is, how to pronounce it, and what it means.
- **Live Submodule Sync (`scripts/ingest_data.mjs`):** Pulls directly from pinned sibling submodules (`../foundation/generated/registry.yaml`, `../foundation/OPEN_PROBLEMS.md`, `../PROGRAM_MAP.md`, `../platonic-manifolds/`, `../coherence-compression/`) into `src/data/lean_foundation.json` and `src/data/ecosystem_sync.json`.
- **Papers and peer review.** Add a [v1 paper manifest](../PAPER_PUBLISHING_PROTOCOL.md) beside the leaf manuscript. Update the leaf pin and commit the three generated snapshots together. Optional `content/papers/<slug>.json` files supply curated visuals and equations. The archive preserves author and reviewer credits, receipt hashes, evidence tiers and limitations.
- **Lessons and labs.** Use `src/pages/learn/` for a lesson with prerequisites and `src/labs/` for self-contained interactive assets. Add navigation in `src/data/nav_tree.json` and exercise the resulting route in browser QA.
- **Ecosystem Map (`/ecosystem/`), Interactive Demos (`/demos/`), Contribute Frontier (`/contribute/`), and Agent-First Onboarding (`/agents/`):** Includes auto-generated `/llms.txt`, `/llms-full.txt`, `/agents.txt`, and `/.well-known/agent.json` feeds (with permissive CORS in `netlify.toml`), role-based orientation prompts, and per-paper `"Copy Agent Audit Prompt"` buttons.

## Commands from the mother repository root
```bash
npm ci --prefix site
npm ci --prefix site/qa
make site-sync     # Refresh Lean, ecosystem and discovery data with all four pinned sources
make site-build    # Build static HTML + vendored KaTeX into site/dist/
make site-test     # Run Fiedler, Bessel, Lean integrity, paper manifest, equation & leak tests
make site-qa       # Run Tier 1 + Tier 4 in Chrome with Poppler pdfinfo for PDF links
make site-dev      # Serve no-cache local preview at http://127.0.0.1:8140/
```

## Deploying to Netlify
Connect `project-89/coherence-lattice` in Netlify — root [`../netlify.toml`](../netlify.toml) automatically sets:
- Base directory: `site`
- Build command: `npm ci && npm run sync:auto && npm run build && npm test`
- Publish directory: `dist`
