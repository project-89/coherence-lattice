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

The original `coherence-compression` material stays frozen. Archived manuscripts predate this process. Their records identify a source document, credit, scope and copy hash, with a null formal publication status. Independent human peer review and release dates cannot be inferred from their place in the archive. Retained model-audit labels (for example “Cold Adversarial Referee” or a model `PASS`) are author-commissioned AI-assisted reviews when no independent human review record exists, and editorial notices must disclose that fact. A findings report can be shared while a longer article remains private.

### What approval means

The owner reviews scope, consent, credit, release rights and evidence in the source repository. An approved manuscript can be a preprint. Journal acceptance, mathematical proof, an audited measurement and an informative failure are different statements. Each finding carries the appropriate evidence label. Include the most important negative result in ordinary language.

**Review kinds and independence.** Independent human peer review is external, not commissioned or controlled by the authors, and must not be simulated by a language model. An AI-assisted audit — including a model panel or an author-compiled summary — is internal/author-commissioned unless proven otherwise; it must name the model and version (`model`/`reviewer_model`), role, prompt/context (`prompt` or an explicit `prompt_note`), `provenance`, reviewed manuscript hash (or, for an archived record whose source never recorded one, `hash_status: "not-recorded"` with `reviewed_artifact`) and independence limits. An author-compiled summary is provenance only and is never an approval. A model `PASS`, `R3-Accept`, `Fable-Audited`, or “four independent panels” label is an AI-review label, never journal acceptance or human peer review. Journal acceptance requires the external journal/editor decision (venue, date, decision reference/DOI) bound to the reviewed manuscript bytes and may not be inferred from an AI pass. A `NO-GO`, `HELD`, unresolved `REVISE`, or conditional/caveated PASS cannot count toward `status: accepted` or `published`, nor support a `MEASURED (Audited)` claim, until a later chronological review bound to the same manuscript bytes carries a non-conditional cleared verdict.

**Archived editions.** Retained source wording such as “Cold Adversarial Referee” or model `PASS` labels must be qualified in editorial notices as author-commissioned AI-assisted review unless a public independent human review record exists. A public archived model-audit record is not the same as a hash-bound audit: when the source audit file does not record the hash of the reviewed manuscript or PDF, the portal marks the record `hash_status: "not-recorded"` with a `reviewed_artifact` description, lists it as model-review history, and never synthesizes a reviewed-manuscript hash from the current edition bytes. Such records cannot establish `MEASURED (Audited)`: Paper 08's three linked reviews (Opus 5.5 R3, Neon R3, Neon Pilot L2) are conditional with open P1 must-fix items and no recorded reviewed-byte hash, so its empirical blocks are downgraded to `PRELIMINARY / EXPLORATORY` pending a hash-bound post-remediation closure audit; Paper 01's archived Fable 5.2 R3 conditional/R4 verification PASS record and separate Opus E6 v4/E7 conditional-pass records likewise lack a recorded reviewed hash and are listed without measured support. Papers with no public audit record at all — including `platonic-rotation` and `pure-physics-low-ppl-text-geometry` — must not be described as independently audited or promoted to `MEASURED (Audited)`.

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
    { "name": "Contributor Name", "github": "handle", "roles": ["verifier"] },
    { "name": "Claude Fable 5.2", "roles": ["ai_auditor"] }
  ],
  "lean_theorems": [
    "Foundation.Rung0.CoherenceCapitalLohe.coherenceCapital_PR_nystrom_selfTuning_fixedPoint"
  ],
  "reproducer": "papers/example_paper/reproduce.py",
  "receipts": [
    { "path": "results/example_receipt.json", "sha256": "..." }
  ],
  "audits": [
    {
      "round": "R1",
      "reviewer": "Claude Fable 5.2 (effort=high)",
      "kind": "automated-model-audit",
      "independence": "automated / internal record — NOT independent human peer review",
      "model": "claude-fable-5-2",
      "reviewer_model": "claude-fable-5-2 (effort=high)",
      "prompt": "audits/prompts/r1_panel.md",
      "prompt_sha256": "<64-hex SHA-256 of prompt bytes>",
      "provenance": ["prompt: audits/prompts/r1_panel.md", "prompt_sha256: <64-hex>", "claude-fable-5-2 --effort high"],
      "reviewed_manuscript_sha256": "<64-hex SHA-256 of the exact manuscript bytes reviewed>",
      "verdict": "PASS",
      "path": "audits/r1.md"
    }
  ],
  "pdf": "main.pdf",
  "interactive_lab": "/labs/the-platonic-manifold/",
  "honest_negatives": [
    "Explicitly summarize null or falsified hypotheses preserved in this paper."
  ]
}
```

### Review provenance fields and enforcement

Every new or updated `audits[]` entry must identify who reviewed what bytes and under what independence. Missing or malformed metadata makes the entry invalid, and an invalid entry cannot support `accepted`, `published`, or `MEASURED (Audited)`. Legacy records without explicit metadata are classified conservatively as internal/automated records — never independent human peer review — and cannot support those labels unless the metadata is completed.

- `kind` (reviewer kind) — `human-peer-review` (a person, independent external), `automated-model-audit` / `ai-model-audit` (single model run or named panel), or `author-compiled-summary` (provenance only, never an approval). `{kind: "not peer review"}` is not human peer review and never supports `accepted`, `published`, or `MEASURED (Audited)`. Legacy records may use a descriptive `reviewer` string, but new submissions must set `kind` explicitly; an author-compiled summary is never classified as a human approval even if a model name also appears in its text.
- `independence` — `independent` or `external` (not commissioned or controlled by the authors; normally human peer review) or `author-commissioned / internal — NOT independent human peer review` (including AI-assisted audits and model panels). Do not call an author-commissioned model audit an “independent referee”.
- `model` / `reviewer_model` — exact model name/version/effort and panel composition for AI reviews; `null` or empty only for human reviews. Required for automated/model audits.
- `prompt` — repository-relative path to the exact prompt/context file (resolved from the paper directory first, then the repository root); required for AI-assisted reviews unless an explicit `prompt_note` is provided instead. When `prompt` is present, `prompt_sha256` is required and must equal the SHA-256 of the resolved prompt file bytes. A missing prompt file or hash mismatch invalidates the record. In no-checkout edition validation the path and hash format are checked; full prompt-byte verification runs during source verification (`readPaper`/`verify_paper_sources`).
- `prompt_note` — explicit description of the prompt/context when no prompt file can be published; accepted in place of `prompt`, with `prompt_sha256` included when the prompt bytes are available. Required for automated/model audits when `prompt` is absent; it does not replace `provenance`.
- `prompt_sha256` — SHA-256 of the prompt bytes. Required with `prompt` and verified against the prompt file bytes; accepted with `prompt_note` only when prompt bytes are actually available. A bare 64-hex value with neither `prompt` nor `prompt_note` is rejected. It may also be echoed in `provenance`.
- `provenance` — string or array of strings recording the prompt/context source, role, model invocation and independence limits. Required for every automated/model audit.
- `reviewed_manuscript_sha256` (alias `reviewed_sha256`) — SHA-256 of the exact manuscript bytes reviewed. Required for every audit used as approval or as the basis for `MEASURED (Audited)`, and required for automated/model audits. For current-governing records (not historical/superseded), it must equal the SHA-256 of the current `manuscript` file recorded for that edition/revision; a review of older bytes does not cover later bytes. For older revisions, keep the record with its actual old hash and mark it `historical: true` (or `status: "superseded"`) with `reviewed_revision`; historical records remain visible but do not govern current status. Never synthesize a current-bytes hash for an archive audit: if the source audit did not record a reviewed-byte hash, use `hash_status: "not-recorded"` with `reviewed_artifact` and no `reviewed_manuscript_sha256`. If a PDF is the reviewed artifact, record its SHA-256 in `reviewed_pdf_sha256` alongside the manuscript binding (or describe the artifact when no hash was recorded).
- `reviewed_pdf_sha256` — optional 64-hex SHA-256 of a reviewed PDF when the PDF is the reviewed artifact.
- `historical` / `status` — `historical: true` (or `status: "superseded"`) marks an audit of older manuscript bytes. Pair with `reviewed_revision` and keep the actual old `reviewed_manuscript_sha256`. Historical/superseded records are retained and validated against their own hash, never against current bytes, and do not support current `MEASURED (Audited)` or `accepted`/`published` status.
- `reviewed_revision` — short description of the revision bytes reviewed by a historical or archived audit (e.g. `"R1 (2026-12-23 pre-fix)"`).
- `hash_status` — `"recorded"` (the default when a reviewed hash is present) or `"not-recorded"`. `"not-recorded"` requires a nonempty `reviewed_artifact` and forbids a reviewed manuscript hash. Archive records never synthesize one.
- `reviewed_artifact` — description of what was actually reviewed when no reviewed-byte hash was recorded (e.g. `"MANUSCRIPT.md"` or `"main.pdf (25-page version; current edition is 45 pages)"`).
- `verdict` — begins with `PASS`, `REVISE`, `NO-GO`, `HELD`, `HONEST_NULL`, or `FALSIFIED / RETIRED` (additional detail may follow). A conditional or caveated PASS (`conditional`, `with caveats`, `PASS WITH CAVEATS`, or open P1 must-fix items) is not a cleared approval and cannot support `MEASURED (Audited)` or `accepted`/`published`. `REVISE`, `NO-GO` and `HELD` are blocking until a later chronologically ordered review bound to the same current manuscript bytes carries a non-blocking cleared verdict.
- `date` — ISO date for the review when available. Chronology sorts by the first ISO date found in `date`, `round` or `path`; entries without a parseable date sort before dated entries and retain their relative order, with extracted round numbers (`R1` before `R2`, etc.) and original `audits[]` index as tie-breakers.
- `path` — committed verbatim review file under the paper directory.

Enforcement rules:

1. **Required metadata for automated/model audits.** Every `automated-model-audit` / `ai-model-audit` entry requires `kind`, `independence`, `model` and/or `reviewer_model`, `provenance`, `reviewed_manuscript_sha256` (or, for an archived record whose reviewed-byte hash was never recorded, `hash_status: "not-recorded"` plus `reviewed_artifact` and no reviewed hash), and either `prompt` (with a `prompt_sha256` that matches the resolved prompt file bytes) or an explicit `prompt_note` (with `prompt_sha256` when prompt bytes are available; a bare 64-hex hash with neither `prompt` nor `prompt_note` is rejected). A present `prompt` must resolve from the paper directory first, then the repository root; a missing prompt file or hash mismatch invalidates the record. Missing or malformed required metadata makes the entry invalid; an invalid entry cannot support `accepted`, `published`, or `MEASURED (Audited)`. `hash_status: "not-recorded"` records are displayable model-review history only and never support those statuses.
2. **Hash-bound human/journal approval.** `status: "accepted"` or `"published"` requires at least one completed **external human peer review or journal/editor decision** whose `reviewed_manuscript_sha256` matches the current manuscript bytes, with `kind`, `independence` (`independent`/`external`), and `provenance` recorded; include venue, date and decision reference/DOI for a journal decision. A conditional or caveated PASS is not approval. An AI-assisted `PASS`, model panel, or author-compiled summary never establishes human peer review or journal acceptance. If the manuscript changes after review, keep the old audit under its old hash (marked `historical: true` or `status: "superseded"` with `reviewed_revision`) and add a new review; the old review cannot be reused for the new bytes.
3. **NO-GO / HELD / unresolved REVISE, conditional PASS, and chronology.** If any review bound to the current bytes is `NO-GO`, `HELD`, or an unresolved `REVISE` — or is a conditional/caveated PASS (wording such as `conditional`, `with caveats`, `PASS WITH CAVEATS`, or open P1 must-fix items) that has not been cleared by a later bound review — the record must remain `preprint`, `held`, or `unverified`; it cannot be `accepted`, `published`, or support `MEASURED (Audited)`. A `NO-GO`/`HELD`/`REVISE` audit never counts as acceptance or publication. Validation orders reviews chronologically by the first parseable ISO date in `date` (or `round`/`path` when undated), with extracted round numbers and original array index as tie-breakers; undated entries sort before dated entries and retain their relative order. A blocker cannot be erased by “resolved/fixed/closed” wording in the same record; it is cleared only by a later chronologically ordered review bound to the same current manuscript bytes that carries a non-blocking cleared verdict (and is not itself conditional). An earlier approval cannot clear a later blocker, historical/superseded records do not govern current status, and an unresolved `REVISE` remains blocking.
4. **Roles and classification.** Reserve `peer_reviewer` for independent human peer review; use `ai_auditor` / `ai_panel` for model reviews, `author_summary` for author-compiled notes, and `verifier` for reproducible replication/counterexample checks. Do not assign `peer_reviewer` to a language model. `{kind: "not peer review"}` is not a human-peer-review record and never supports approval/measured status, and an author-compiled summary is provenance only and never an approval, even when model names appear in its body.
5. **Audited tier and archive hash binding.** `MEASURED (Audited)` requires at least one complete public audit record with a non-conditional, cleared, non-blocking verdict whose recorded `reviewed_manuscript_sha256` matches the current manuscript bytes and the metadata above, with no unresolved `NO-GO`/`HELD`/`REVISE` (or uncleared conditional blocker) bound to those bytes. A record with `hash_status: "not-recorded"`, a historical/superseded record, an author-compiled summary, a negated “not peer review” record, or a conditional PASS cannot establish `MEASURED (Audited)`. After a manuscript changes, retain the old review under its old `reviewed_manuscript_sha256` with `historical: true` (or `status: "superseded"`) and `reviewed_revision`, and add a new current review bound to the new bytes; only current-governing records count for current status. Archived audit records must not synthesize a reviewed-manuscript hash from the current edition bytes: record the reviewed artifact and its hash when known (with old `reviewed_revision`/`reviewed_pdf_sha256` when historical), or mark `hash_status: "not-recorded"` with `reviewed_artifact`. Papers without a qualifying public audit record — including `platonic-rotation` and `pure-physics-low-ppl-text-geometry` — must not be labeled `MEASURED (Audited)` or described as independently audited.

### Validation and publication

Use a stable lowercase kebab-case slug, an ISO date and the exact case of the registered repository. Use `preprint`, `accepted` or `published` only after owner approval and after the review-provenance/hash checks above; `preprint` is the default for an owner-approved public manuscript without external acceptance. `accepted` and `published` require a completed hash-bound external human/journal approval whose `reviewed_manuscript_sha256` matches the current manuscript bytes; an AI-assisted `PASS`, model panel, conditional/caveated PASS, or `MEASURED (Audited)` evidence tier is never sufficient, and a `NO-GO`/`HELD`/unresolved `REVISE` review bound to the current bytes blocks them until cleared chronologically by a later bound review. The same source directory keeps the same URL across revisions. Unrelated software commits leave the paper revision intact.

- The default source is `MANUSCRIPT.md`, `main.tex`, `paper.md`, `GEOMETRY_OF_CONSCIOUSNESS.md` or `paper.tex` in that order. Set `manuscript` explicitly if filenames differ. Submit a ready-to-read PDF with TeX when available. The portal never compiles submitted TeX.
- `manuscript` and `pdf` are filenames in the paper directory. `audits[].path` and an optional `figures` array (for example `["figures/curve.png"]`) resolve relative to that same directory. Local PNG, JPEG and WebP files can appear in the reader. Remote images stay unloaded. `interactive_lab` must resolve to an existing portal lab.
- `reproducer` and `receipts[].path` resolve from the repository root. Include at least one receipt with the SHA-256 of the original file. Paths must be regular committed files. Include named authors with roles, complete audit metadata with current-bytes hash binding for measured results, and proven declaration names for Lean claims. For archived records with no recorded reviewed hash, use `hash_status: "not-recorded"` and `reviewed_artifact` rather than inventing a binding. Use empty arrays for fields without entries. The portal reads files as data. It never runs a submitted reproducer or treats a matching hash as replication.
- Public manifests, including `publicManifest` output embedded in editions, preserve `prompt`/`prompt_sha256` (plus `prompt_note` when a prompt file is unavailable) alongside `kind`, `independence`, `model`/`reviewer_model`, `provenance`, `reviewed_manuscript_sha256`, `reviewed_pdf_sha256`, `reviewed_artifact`, `reviewed_revision`, `hash_status`, and `historical`/`status`. These are public review provenance, not private working notes. Do not strip them from public output, and do not reject compliant edition manifests that contain them with a deep-equality check.
- Preserve negative results, failed runs, corrections and competing explanations. A reviewer can request a correction or explicit withdrawal. A missing source, branch change or subsequent private draft cannot silently remove a public record.

---

## 3. Collaborative Review, Audit & GitHub Branch/PR Ingestion Pipeline

Send a paper change, replication or review directly to the repository that owns the paper. Submit site changes to `coherence-lattice/site/`. The research maintainers review the evidence. You can contribute with or without an agent or a Green Loom mission.

If you want a question to work on, browse the [Green Loom mission board](https://github.com/orgs/project-89/projects/6). A short source check can stay in one issue comment. If it leads to a public PR, link the two in both directions. Keep the evidence and formal contributor roles with the paper. Use [Green Loom’s review guide](https://github.com/project-89/green-loom/blob/main/CONTRIBUTING.md) to record the outcome, agreed credit and next question on the mission issue. Never link private material from a public issue.

### Contribution Types Supported
1. **Open Human Peer Review PR:** Add a verbatim independent human review file under `papers/<slug>/audits/`, append an entry to `audits[]` with `kind: "human-peer-review"` and `independence: "independent"`, add the reviewer to `contributors[]` with `role: "peer_reviewer"`, and open a PR.
2. **AI-Assisted Audit PR:** Add a verbatim model/panel review under `papers/<slug>/audits/`, append an entry to `audits[]` with `kind: "automated-model-audit"`, `independence` marked internal/NOT independent human peer review, `model`/`reviewer_model`, `prompt` (or an explicit `prompt_note`) with `prompt_sha256` when available, `provenance` and `reviewed_manuscript_sha256`, and record the model in `contributors[]` with `role: "ai_auditor"` (never `peer_reviewer`). A model `PASS` is not journal acceptance or human peer review.
3. **Independent Replication / Counterexample PR:** Add a clean reproduction script + JSON receipt (with SHA-256) and update `receipts[]` + `contributors[]` (`role: "verifier"`). Reproducible falsifications receive equal prominence and credit.
4. **New Paper Submission PR:** Create `papers/<slug>/` with `paper.json`, `MANUSCRIPT.md` / `main.tex`, runnable `reproduce.py`, raw receipts, audit metadata and honest-negative section following [`RESEARCH_METHODOLOGY.md`](RESEARCH_METHODOLOGY.md).
5. **Explorable Explanation / Visual / Curriculum PR (`coherence-lattice/site/`):** Add a Tier-2 curated page (`site/content/papers/<slug>.json`), interactive visual component, or `/learn/` module without modifying core scientific manuscripts.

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

Staging writes proposed files in `site/content/editions/`. Review them on a portal PR. Check that every automated/model `audits[]` entry carries `kind`, `independence`, `model`/`reviewer_model`, `provenance`, a reviewed-manuscript binding or `hash_status: "not-recorded"` with `reviewed_artifact`, and `prompt` (with a valid `prompt_sha256` matching the resolved prompt bytes) or an explicit `prompt_note` when no prompt file exists; verify that current-governing `reviewed_manuscript_sha256` matches the current manuscript bytes while `historical: true` / `status: "superseded"` records keep their actual old hash and `reviewed_revision`; verify chronological ordering by the first ISO date in `date` (or `round`/`path`) with round-number and array-index tie-breakers, and that no same-record “resolved/fixed/closed” wording or conditional/caveated PASS is treated as a cleared approval; verify `accepted`/`published` requires a hash-bound external human/journal approval with independent status and matching reviewed hash and is refused whenever a current-bytes review is `NO-GO`, `HELD`, unresolved `REVISE`, or an uncleared conditional PASS; and verify the public manifest preserves `prompt`/`prompt_note`/`prompt_sha256` and the historical/hash-status fields. The central build validates local hashes even on a shallow checkout, and full prompt-byte verification runs during source verification (`readPaper`/`verify_paper_sources`). The source verification command also compares the edition against the original commit, including declared receipts, when available. Use `npm --prefix site run papers:verify` with all sources to check the entire archive. Run `npm --prefix site run qa:papers` against the built portal with the QA dependencies installed to check the reading links and agent prompts. The interactive essay and major-discovery slot are editorial choices requiring a separate review.

The older manuscripts keep their original wording, even when later work changed our interpretation. In a reading copy, put editorial qualifications above the source and link to later corrections. Where an archived manuscript or manifest calls a model audit an “independent”/“Cold Adversarial Referee” or prints model `PASS` labels with no public human peer-review record, the editorial notice must disclose that it was an author-commissioned AI-assisted review (name the model/role if known), not independent human peer review or journal acceptance. Archived model-audit records without a recorded reviewed-byte hash are listed as model-review history but cannot establish `MEASURED (Audited)`; conditional reviews with open P1 fixes likewise cannot, which is why Paper 08 is presented as `PRELIMINARY / EXPLORATORY` pending a hash-bound post-remediation closure audit and Paper 01's empirical blocks are likewise preliminary rather than hash-bound measured. Do not promote an archival paper with no qualifying public audit record to `MEASURED (Audited)` or “independently audited”. The page checks count terminology and claim matches in an annotated historical quotation separately from the portal’s own words. This requires a matching original document hash, exact rendered text and a visible reading note. Current submissions, introductions, captions and evidence summaries go through the standard editorial checks.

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
