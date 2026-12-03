# Coherence Lattice — Ecosystem Portal & Explorable Explanation (`site/`)

**No AI · No Neural Networks · All Physics, Math & Geometry.**

Static, offline-ready, zero-CDN web portal living directly inside `project-89/coherence-lattice/site/`. Builds directly to Netlify via root [`../netlify.toml`](../netlify.toml).

## What Lives Here
- **Interactive 4-Layer Curriculum & 6 Paradigm Tracks:** Mathematical Toolkit, Core Law, Zero-NN Manifold (`E1–E7`, `R3D`), Transformer & LoheCore, Living Mind & Holonomy, Physics (`α = 1/137`), and Foundation Lean 4 Explorer.
- **100% Color-Coded Interactive Equations:** Every display equation across all pages, the Glossary, Papers Hub, and the Lean 4 Theorem Inspector highlights on click and explains what each symbol is, how to pronounce it, and what it means.
- **Live Submodule Sync (`scripts/ingest_data.mjs`):** Pulls directly from pinned sibling submodules (`../foundation/generated/registry.yaml`, `../foundation/OPEN_PROBLEMS.md`, `../PROGRAM_MAP.md`, `../platonic-manifolds/`, `../coherence-compression/`) into `src/data/lean_foundation.json` and `src/data/ecosystem_sync.json`.
- **Dedicated Papers Hub (`content/papers/*.json` → `/papers/<slug>/`):** Drop a single JSON manifest into `site/content/papers/` to publish a new paper page with interactive equations, Lean 4 theorem pills, metrics ledger, reproducer command, and BibTeX.
- **Ecosystem Map (`/ecosystem/`), Interactive Demos (`/demos/`), Contribute Frontier (`/contribute/`), and Agent-First Onboarding (`/agents/`):** Includes auto-generated `/llms.txt`, `/llms-full.txt`, `/agents.txt`, and `/.well-known/agent.json` feeds (with permissive CORS in `netlify.toml`), role-based orientation prompts, and per-paper `"Copy Agent Audit Prompt"` buttons.

## Commands (Run from Mother Repo Root or `site/`)
```bash
make site-sync     # Refresh lean_foundation.json + ecosystem_sync.json from pinned submodules
make site-build    # Build static HTML + vendored KaTeX into site/dist/
make site-test     # Run Fiedler, Bessel, Lean integrity, paper manifest, equation & leak tests
make site-qa       # Run headless Chrome Tier 1 + Tier 4 QA across all built routes
make site-dev      # Serve no-cache local preview at http://127.0.0.1:8140/
```

## Deploying to Netlify
Connect `project-89/coherence-lattice` in Netlify — root [`../netlify.toml`](../netlify.toml) automatically sets:
- Base directory: `site`
- Build command: `npm ci && npm run build && npm test`
- Publish directory: `dist`
