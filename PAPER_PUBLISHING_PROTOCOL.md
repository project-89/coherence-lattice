# Coherence Lattice — Unified Paper Registry & Publishing Protocol

**Scope:** Ecosystem-wide paper registry, standardized `paper.json` metadata contract, open peer-review & contributor credit workflow, GitHub PR/branch ingestion pipeline design, and domain-agent contribution lanes for `site/`.

---

## 1. High-Level Ecosystem Paper Registry (Live Tally — 2026-12-13)

*Live build-time discovery is automatically synced into `site/src/data/papers_discovered.json` and merged with curated pages in `site/content/papers/*.json` by `make site-all`. This table tracks all active manuscripts across every repository — including manuscripts staged for next week's sync.*

| Paper ID / Slug | Repository & Path | Track / Domain | Status | Evidence Tier(s) | Launch / Portal Priority |
|---|---|---|---|---|---|
| `the-platonic-manifold` | `platonic-manifolds/papers/the_platonic_manifold/` | Platonic Manifolds (Flagship) | Audited (`Sec 6.6` ARH refutation + 50M scramble audit) | `PROVEN (Lean 4)` + `ALGEBRAIC IDENTITY` + `MEASURED (Audited)` | **NEXT WEEK FLAGSHIP LAUNCH** (`/papers/the-platonic-manifold/`, interactive essay, short visual demos) |
| `00-platonic-rotation` | `platonic-manifolds/papers/00_platonic_rotation/` | Platonic Manifolds | Published / Curated | `PROVEN (Lean 4)` + `MEASURED (Audited)` | Live on `site/` |
| `01-zero-nn-platonic-manifold` | `platonic-manifolds/papers/01_zero_nn_platonic_manifold/` | Zero-NN / `E6–E7` | Published / Curated | `PROVEN (Lean 4)` + `ALGEBRAIC IDENTITY` + `MEASURED (Audited)` | Live on `site/` |
| `02-3d-molecular-resonance` | `platonic-manifolds/papers/02_3d_molecular_resonance/` | Chemistry (`R3D v3.2`) | Published / Curated | `PRELIMINARY / EXPLORATORY` | Live on `site/` |
| `03-living-platonic-dynamics` | `platonic-manifolds/papers/03_living_platonic_dynamics/` | Causal Burg / Active Anchors | Audited (`v1.0.2`, Fable R3 PASS) | `PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` | Live on `site/` |
| `04-coherence-capital-gauge-atlas` | `platonic-manifolds/papers/04_coherence_capital_gauge_atlas/` | Gauge Atlas & Fiber LM | Audited (`v1.0.1`, Opus R2 PASS) | `PROVEN (Lean 4)` + `MEASURED (Audited)` | Live on `site/` |
| `05-geometric-extraction-gauge-capital` | `platonic-manifolds/papers/05_geometric_extraction_gauge_capital/` | Black-Box Geometric Harvesting | Audited (`v1.0.0`, Neon R2 PASS) | `PROVEN (Lean 4)` + `MEASURED (Audited)` | Live on `site/` |
| `06-cross-company-stage-s3-transplant` | `platonic-manifolds/papers/06_cross_company_stage_s3_transplant/` | Cross-Company Organ Transplant | Audited (`v1.2.0`, Opus R3 PASS) | `PROVEN (Lean 4)` + `MEASURED (Audited)` | Live on `site/` |
| `07-pure-physics-low-ppl-text-geometry` | `platonic-manifolds/papers/07_pure_physics_low_ppl_text_geometry/` | Pure-Physics Generative LM | Auto-discovered | `MEASURED (Audited)` | Needs curated override check |
| `08-zero-nn-neural-language-manifold` | `platonic-manifolds/papers/08_zero_nn_neural_language_manifold/` | Zero-NN BCI & Chiral EEG | Audited (`29` Cold Audits, `reproduce.py` PASS) | `PROVEN (Lean 4)` + `MEASURED (Audited)` | Live on `site/` |
| `09-zero-nn-closed-loop-eeg-language-diffusion` | `platonic-manifolds/papers/09_zero_nn_closed_loop_eeg_language_diffusion/` | Closed-Loop EEG ↔ Language Diffusion | Working Draft (`c86761d`, `paper.json` present, `12/12` SHA-256 receipts verified, pending cold audit + live multi-sitting Sec 7) | `PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` | Held outside the public catalog pending owner review |
| `07-coherence-lattice-physics-cosmology` | `foundation/papers/07_coherence_lattice_physics_cosmology/` | Fundamental Physics (Archive) | Complete `175 pp.` Archive + 35-item Falsification Ledger | `PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` + `FALSIFIED / RETIRED` | Live on `site/` (sync to `b107e4a45`) |
| `07a-living-5d-gauge-flavor-slabs` | `foundation/papers/07a_living_5d_gauge_flavor_slabs/` | Fundamental Physics (5D `SU(5)`) | **arXiv-ready** (`28 pp.`, Fable R3 `ACCEPT`) | `PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` | Live on `site/` (sync to `b107e4a45`) |
| `07b-living-4d-simplicial-gravity` | `foundation/papers/07b_living_4d_simplicial_gravity/` | Fundamental Physics (4D Gravity) | **arXiv-ready** (`26 pp.`, Fable R6 `ACCEPT`) | `PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` | Layout commands stripped. Owner to supply v1 metadata. |
| `07c-living-vacuum-cosmology-axion-leptogenesis` | `foundation/papers/07c_living_vacuum_cosmology_axion_leptogenesis/` | Fundamental Physics (Cosmology) | **arXiv-ready** (`41 pp.`, Fable R4 `ACCEPT`) | `PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` | Included at `b107e4a45`. Owner to supply v1 metadata. |
| `07d-living-gauge-unification-closure` | `foundation/papers/07d_living_coupling_5d_hmc_anisotropy_unification/` | Fundamental Physics (Gauge Closure) | **arXiv-ready** (`44 pp.`, Fable R6 `ACCEPT`) | `PROVEN (Lean 4)` + `PRELIMINARY / EXPLORATORY` | Stable portal slug at `b107e4a45`. Owner to supply v1 metadata. |
| `knife-edge` | `coherence-compression/papers/knife_edge/` | LLM KV Compression Refutation | Audited (`v0.2.0`) | `MEASURED (Audited)` + `FALSIFIED / RETIRED` | Live on `site/` |
| `geometry-of-consciousness` | `geometry-of-consciousness/` | Consciousness & Perturbational GoC | Active (`protocols-v0.9` LLM scale ladder) | `PROVEN (Lean 4)` + `MEASURED (Audited)` + `HYPOTHESIS` | Live on `site/` (sync to `0ccae2b`) |

---

## 2. Standard Paper Directory & `paper.json` v1 Contract

Every paper directory under `<repo>/papers/<slug>/` **must** include a `paper.json` manifest (backwards-compatible with `site/scripts/ingest_data.mjs`) alongside its manuscript (`MANUSCRIPT.md` and/or `main.tex` + `main.pdf`), reproducer script, and raw receipts:

```json
{
  "schema_version": 1,
  "slug": "example-paper-slug",
  "title": "Clean Human-Readable Title (Zero Raw LaTeX Macros)",
  "version": "1.0.0",
  "date": "2026-12-13",
  "status": "preprint",
  "evidence_tiers": ["PROVEN (Lean 4)", "MEASURED (Audited)"],
  "repo": "project-89/platonic-manifolds",
  "subpath": "papers/example_paper",
  "license": "CC-BY-4.0",
  "plain_hook": "One-sentence plain-English hook for non-specialists and the /papers/ index.",
  "abstract": "Concise technical abstract (<= 1,920 chars for arXiv compatibility).",
  "authors": [
    { "name": "Michael Sharpe", "github": "project-89", "orcid": "", "roles": ["author"] }
  ],
  "contributors": [
    { "name": "Contributor Name", "github": "handle", "roles": ["peer_reviewer", "verifier"] }
  ],
  "lean_theorems": [
    "Foundation.Rung0.CoherenceCapitalLohe.coherenceCapital_PR_nystrom_selfTuning_fixedPoint"
  ],
  "reproducer": "papers/example_paper/reproduce.py",
  "receipts": [
    { "path": "results/example_receipt.json", "sha256": "..." }
  ],
  "audits": [
    { "round": "R1", "reviewer": "Independent Cold Referee", "verdict": "ACCEPT", "path": "audits/r1.md" }
  ],
  "pdf": "main.pdf",
  "interactive_lab": "/labs/the-platonic-manifold/",
  "honest_negatives": [
    "Explicitly summarize null or falsified hypotheses preserved in this paper."
  ]
}
```

### Validation and publication

New submissions require a v1 manifest. Only the named legacy directories in [the validator](site/scripts/paper_manifest.mjs) retain automatic scraping. A malformed file in a legacy directory fails validation too. Use a stable lowercase kebab-case slug, ISO date and status `preprint`, `accepted` or `published` after owner review. A status field records the owner's decision. It cannot substitute for review. The designated closed-loop EEG draft stays outside the portal until the hold is explicitly lifted.

Resolve `pdf` and `audits[].path` inside the paper directory. Resolve `reproducer` and `receipts[].path` from the leaf root. Replace the example hash with the full lowercase SHA-256 digest of the committed bytes. Symlinks and traversal are rejected. Give at least one receipt, one author, roles for each credited person, a review for measured claims and exact **declaration** identifiers for proven claims. Use empty arrays for other inapplicable lists and omit optional PDF or lab fields when absent.

Run `make site-all` in a fully initialized release checkout. Commit the changed gitlinks and generated snapshots together. Run `node site/scripts/verify_paper_sources.mjs` against the resulting commit to compare the manifests and receipt bytes with the pinned sources. PR checks fetch changed pins and every leaf supplying v1 manifests. Manual workflow runs check all four. Unavailable pins fail verification. The validator never executes submitted reproducers.

**Why `paper.json` is mandatory going forward:**
- Eliminates LaTeX title-scraping bugs (such as raw `\vspace{-1.4em}` leaking into `site/src/data/papers_discovered.json`).
- Gives external contributors, co-authors, peer reviewers, and verifiers **structured, machine-readable credit** rendered automatically on `/papers/<slug>/`.
- Enables automated verification of SHA-256 receipts, Lean theorem cross-links, and zero local path leaks in CI.

---

## 3. Collaborative Peer Review & GitHub Branch/PR Ingestion Pipeline

Send a paper change, replication or review directly to the repository that owns the paper. Submit site changes to `coherence-lattice/site/`. The research maintainers review the evidence. You can contribute with or without an agent or a Green Loom mission.

If you want a question to work on, browse the [Green Loom mission board](https://github.com/orgs/project-89/projects/6). A short source check can stay in one issue comment. If it leads to a public PR, link the two in both directions. Keep the evidence and formal contributor roles with the paper. Use [Green Loom’s review guide](https://github.com/project-89/green-loom/blob/main/CONTRIBUTING.md) to record the outcome, agreed credit and next question on the mission issue. Never link private material from a public issue.

### Contribution Types Supported
1. **Open Peer Review / Audit PR:** Add a verbatim review file under `papers/<slug>/audits/`, append an entry to `audits[]` and `contributors[]` (`role: "peer_reviewer"`) in `paper.json`, and open a PR.
2. **Independent Replication / Counterexample PR:** Add a clean reproduction script + JSON receipt (with SHA-256) and update `receipts[]` + `contributors[]` (`role: "verifier"`). Reproducible falsifications receive equal prominence and credit.
3. **New Paper Submission PR:** Create `papers/<slug>/` with `paper.json`, `MANUSCRIPT.md` / `main.tex`, runnable `reproduce.py`, raw receipts, and honest-negative section following [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md).
4. **Explorable Explanation / Visual / Curriculum PR (`coherence-lattice/site/`):** Add a Tier-2 curated page (`site/content/papers/<slug>.json`), interactive visual component, or `/learn/` module without modifying core scientific manuscripts.

### Target Automated Ingestion Pipeline (CI)
1. **Leaf-Repo PR Gate:** Validates `paper.json` against the v1 schema, checks `0` absolute workstation/home-directory path leaks, verifies declared `receipts[].sha256` checksums, and checks LaTeX/Markdown hygiene.
2. **Mother-Repo Submodule Bump + Site Sync:** On leaf merge (or scheduled/dispatched GitHub Action in `project-89/coherence-lattice`), CI bumps the submodule ref, runs `make site-all && npm --prefix site run check:sync -- --strict && make site-qa`, and opens an automated preview PR on Netlify showing the updated `/papers/` archive, `/learn/` links, and agent discovery feeds (`/llms.txt`, `/llms-full.txt`, `/data/papers_catalog.json`).

---

## 4. How Domain Agents Contribute Safely to `site/`

To keep the main portal continuously reflective of all active research without merge conflicts across domain agents:

| Contribution Surface | Where Domain Agents Write | Sync Mechanism |
|---|---|---|
| **Individual Paper Card & Page (Tier 1 — Zero-Config)** | `<leaf-repo>/papers/<slug>/paper.json` + manuscript | Auto-discovered by `site/scripts/ingest_data.mjs` on `make site-all` |
| **Rich Interactive Paper Page (Tier 2 — Curated Override)** | `site/content/papers/<slug>.json` + optional visual module | Overrides Tier-1 entry by slug; must use `{{LEAN_*}}` dynamic tokens and color-coded interactive KaTeX symbols (`site/src/js/equations.js`) |
| **Learning Curriculum (`/learn/`) & Explorable Labs (`/labs/`)** | Scoped PRs into `site/src/` / `site/src/labs/` | Zero external CDNs; verified by `make site-test` + `make site-qa` (Tier 1 + Tier 4 epistemic framing linter) |
| **Program Status & Open Problems** | `RESEARCH_BOARD.md` + `foundation/OPEN_PROBLEMS.md` | Ingested dynamically into `site/src/data/ecosystem_sync.json` |
