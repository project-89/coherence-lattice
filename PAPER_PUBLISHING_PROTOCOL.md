# Coherence Lattice — Unified Paper Registry & Publishing Protocol

An observation becomes more useful when someone else can understand it, try to reproduce it and tell us where it breaks. The authoring team owns the result. The portal keeps an exact reading copy, a clearly scoped summary and a way to challenge it.

## 1. Find a paper

On the portal, open `/papers/`. An agent can start at `/data/papers_catalog.json`. The catalogue and `/data/papers_discovered.json` describe the same public editions. For a single paper, read `/papers/<slug>/edition.json`. It identifies the repository, source commit, document hashes, public files, evidence, limitations and tasks. Fetch `reading.source` for the original bytes and `reading.read` for the reading view. Follow local URLs on the same origin. The compact context pack at `/llms-full.txt` has a size limit. Use `/llms.txt` or the catalogue for the complete paper index.

The current registry is the directory `site/content/editions/` in the portal repository. The checked-in `site/src/data/papers_discovered.json` is a separate input describing the pinned submodules. An edition can move ahead of its software pin. Always cite the revision on the paper.

### Where work belongs

| Owner | Publication branch | Manuscript directory |
|---|---|---|
| `project-89/platonic-manifolds` | `main` | `papers/<name>/` |
| `project-89/Foundation` | `main` | `papers/<name>/` |
| `project-89/geometry-of-consciousness` | `master` | `papers/<name>/` and the original root preprint |
| `project-89/coherence-core` | `main` | `papers/<name>/` |
| `project-89/living-mind` | `main` | `papers/<name>/` |
| `project-89/developmental-organism` | `main` | `papers/<name>/` |
| `project-89/coherence-llm` | `main` | `papers/<name>/` including new FoldCore work |
| `project-89/llama.cpp-fold` | `fold-kv` | `papers/<name>/` |

The original `coherence-compression` material stays frozen. Archived manuscripts predate this process. Their records identify a source document, credit, scope and copy hash, with a null formal publication status. Peer review and release dates cannot be inferred from their place in the archive. A findings report can be shared while a longer article remains private.

### What approval means

The owner reviews scope, consent, credit, release rights and evidence in the source repository. An approved manuscript can be a preprint. Journal acceptance, mathematical proof, an audited measurement and an informative failure are different statements. Each finding carries the appropriate evidence label. Include the most important negative result in ordinary language.

Only put **public material** in an eligible record. Files outside its declared document, PDF and figures stay with the owner. File paths, names, review summaries, reference hashes and the public text of the manifest are visible. Use `status: "draft"`, `"held"`, `"embargoed"`, `"private"`, `"unverified"` or `publish: false` for work awaiting release. The scanner skips held directories and rejects files marked as drafts in an approved reading copy. Keep sensitive drafts outside public repositories too. A private portal preview cannot undo an upstream disclosure.

## 2. Standard Paper Directory & `paper.json` v1 Contract

For a new submission, commit the manuscript, `paper.json`, the reproduction instructions or script and the promised evidence in the source repository. Replace all sample values below.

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

Use a stable lowercase kebab-case slug, an ISO date and the exact case of the registered repository. Use `preprint`, `accepted` or `published` only after owner approval. The same source directory keeps the same URL across revisions. Unrelated software commits leave the paper revision intact.

- The default source is `MANUSCRIPT.md`, `main.tex`, `paper.md`, `GEOMETRY_OF_CONSCIOUSNESS.md` or `paper.tex` in that order. Set `manuscript` explicitly if filenames differ. Submit a ready-to-read PDF with TeX when available. The portal never compiles submitted TeX.
- `manuscript` and `pdf` are filenames in the paper directory. `audits[].path` and an optional `figures` array (for example `["figures/curve.png"]`) resolve relative to that same directory. Local PNG, JPEG and WebP files can appear in the reader. Remote images stay unloaded. `interactive_lab` must resolve to an existing portal lab.
- `reproducer` and `receipts[].path` resolve from the repository root. Include at least one receipt with the SHA-256 of the original file. Paths must be regular committed files. Include named authors with roles, review details for measured results and proven declaration names for Lean claims. Use empty arrays for fields without entries. The portal reads files as data. It never runs a submitted reproducer or treats a matching hash as replication.
- Preserve negative results, failed runs, corrections and competing explanations. A reviewer can request a correction or explicit withdrawal. A missing source, branch change or subsequent private draft cannot silently remove a public record.

---

## 3. Collaborative Peer Review & GitHub Branch/PR Ingestion Pipeline

Send a paper change, replication or review directly to the repository that owns the paper. Submit site changes to `coherence-lattice/site/`. The research maintainers review the evidence. You can contribute with or without an agent or a Green Loom mission.

If you want a question to work on, browse the [Green Loom mission board](https://github.com/orgs/project-89/projects/6). A short source check can stay in one issue comment. If it leads to a public PR, link the two in both directions. Keep the evidence and formal contributor roles with the paper. Use [Green Loom’s review guide](https://github.com/project-89/green-loom/blob/main/CONTRIBUTING.md) to record the outcome, agreed credit and next question on the mission issue. Never link private material from a public issue.

### Contribution Types Supported
1. **Open Peer Review / Audit PR:** Add a verbatim review file under `papers/<slug>/audits/`, append an entry to `audits[]` and `contributors[]` (`role: "peer_reviewer"`) in `paper.json`, and open a PR.
2. **Independent Replication / Counterexample PR:** Add a clean reproduction script + JSON receipt (with SHA-256) and update `receipts[]` + `contributors[]` (`role: "verifier"`). Reproducible falsifications receive equal prominence and credit.
3. **New Paper Submission PR:** Create `papers/<slug>/` with `paper.json`, `MANUSCRIPT.md` / `main.tex`, runnable `reproduce.py`, raw receipts, and honest-negative section following [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md).
4. **Explorable Explanation / Visual / Curriculum PR (`coherence-lattice/site/`):** Add a Tier-2 curated page (`site/content/papers/<slug>.json`), interactive visual component, or `/learn/` module without modifying core scientific manuscripts.

### From an approved commit to a review copy

Run these commands in the mother repository. Node and the portal dependencies are required. The default scan reads committed Git objects across the available registered checkouts. It ignores working-tree changes and skips the frozen source.

```sh
npm --prefix site ci
npm --prefix site run papers:preview
npm --prefix site run papers:preview -- --repo coherence-llm --revision "$PAPER_SHA"
```

Use `--source` for a different checkout. A change produces `site/qa/artifacts/paper-preview/report.json`, proposed edition directories and a complete separate `dist/`. An empty report means no eligible changes. Every preview replaces the previous preview. It leaves the served portal and participating repositories alone.

For an automatic handoff, the owner can install the template in `site/docs/paper-handoff.yml` as a workflow on its protected publication branch. Match **both** branch checks to the table above. Configure the owner's `PAPER_DISPATCH` with access to send a repository event to the portal. The event `paper-approved-v1` carries only `source` (registered repository) and `revision` (full SHA). The mother workflow `.github/workflows/paper-preview.yml` also accepts those fields by manual dispatch. Public repos require no additional read credential. For a restricted repository use a narrowly scoped `PAPER_SOURCE_READ` in the portal. Only opt in when approved files can be shared with everyone able to read the preview artifact.

The portal reads the registered branch head, checks that its SHA matches, validates the declared record and builds a review artifact with a binary patch. No process merges or deploys that artifact. If the branch has moved, submit its new approved tip.

### Release review

Inspect the reading copy, credits, licence and caveats alongside the owner's review. To stage just one source, use the approved SHA from the preview.

```sh
npm --prefix site run papers:stage -- --repo coherence-llm --revision "$PAPER_SHA"
npm --prefix site run papers:verify -- --repo coherence-llm --revision "$PAPER_SHA"
npm --prefix site run build
npm --prefix site test
```

Staging writes proposed files in `site/content/editions/`. Review them on a portal PR. The central build validates local hashes even on a shallow checkout. The source verification command also compares the edition against the original commit, including declared receipts, when available. Use `npm --prefix site run papers:verify` with all sources to check the entire archive. Run `npm --prefix site run qa:papers` against the built portal with the QA dependencies installed to check the reading links and agent prompts. The interactive essay and major-discovery slot are editorial choices requiring a separate review.

The older manuscripts keep their original wording, even when later work changed our interpretation. In a reading copy, put editorial qualifications above the source and link to later corrections. The page checks count terminology and claim matches in an annotated historical quotation separately from the portal’s own words. This requires a matching original document hash, exact rendered text and a visible reading note. Current submissions, introductions, captions and evidence summaries go through the standard editorial checks.

Keep software pin changes separate when possible. For a gitlink update use `make site-all` with the exact pinned checkouts, `make site-check`, `node site/scripts/verify_paper_sources.mjs` and `make site-qa`. Preserve the new gitlinks and generated bundles together.

---

## 4. How Domain Agents Contribute Safely to `site/`

To keep the main portal continuously reflective of all active research without merge conflicts across domain agents:

| Contribution Surface | Where Domain Agents Write | Sync Mechanism |
|---|---|---|
| **Individual paper and reading copy** | `<leaf-repo>/papers/<slug>/paper.json` + manuscript | Review with `npm --prefix site run papers:preview` and stage the approved revision |
| **Rich Interactive Paper Page (Tier 2 — Curated Override)** | `site/content/papers/<slug>.json` + optional visual module | Matches by repository, path and slug. Preserve owner credit and use `{{LEAN_*}}` dynamic tokens and color-coded interactive KaTeX symbols (`site/src/js/equations.js`) |
| **Learning Curriculum (`/learn/`) & Explorable Labs (`/labs/`)** | Scoped PRs into `site/src/` / `site/src/labs/` | Zero external CDNs; verified by `make site-test` + `make site-qa` (Tier 1 + Tier 4 epistemic framing linter) |
| **Program Status & Open Problems** | `RESEARCH_BOARD.md` + `foundation/OPEN_PROBLEMS.md` | Ingested dynamically into `site/src/data/ecosystem_sync.json` |
