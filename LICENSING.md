# Licensing Map

This repository uses path-scoped licensing. The scope of a file is determined by
its location below, not by a single repository-wide license.

- `LICENSE` — Apache License 2.0: code, configuration, scripts, Lean proofs and
  other software in this repository.
- `LICENSE-CC-BY-4.0` — Creative Commons Attribution 4.0 International (canonical
  legal text): repo-owned papers, documentation, audits, and portal content.
- Third-party archived papers under `site/content/editions/` keep their own
  upstream license and notices. `site/content/editions/platonic-rotation/` is
  **PolyForm Noncommercial 1.0.0**, not CC-BY-4.0.

Canonical license URLs:

- Apache-2.0: https://www.apache.org/licenses/LICENSE-2.0
- CC-BY-4.0: https://creativecommons.org/licenses/by/4.0/
- PolyForm Noncommercial 1.0.0: https://polyformproject.org/licenses/noncommercial/1.0.0/

## Path-Scoped Map

| Path | License | Notes |
|---|---|---|
| `LICENSE-CC-BY-4.0` | CC-BY-4.0 | Canonical legal text for repo-owned prose, papers, docs, audits, and site content. |
| `LICENSE` | Apache-2.0 | Canonical legal text for code, configuration, scripts, and Lean proofs. |
| `site/content/editions/*/` (except `platonic-rotation/`) | CC-BY-4.0 | Repo-owned archived papers and editions; attribution required, no additional restrictions. |
| `site/content/editions/platonic-rotation/` | **PolyForm Noncommercial 1.0.0** | Third-party work. Noncommercial use only; preserves upstream `NOTICE` and patent-pending statement. Not relicensed by this repository. |
| `site/content/papers/`, `site/content/research/`, `site/docs/`, `site/qa/`, other `site/` prose and docs | CC-BY-4.0 | Repo-owned editorial, documentation, and audit content. |
| `*.lean`, Lean configuration (`lakefile.toml`, `AXIOM_ALLOWLIST.txt`), source code, scripts, build/tooling config, `CITATION.cff` | Apache-2.0 | Repo-owned software and formal proofs. `CITATION.cff` is a software citation record whose CFF `license` field is Apache-2.0; its prose message is CC-BY-4.0 alongside the rest of the repo-owned documentation. |
| `STEWARDSHIP.md`, `README.md`, `LICENSING.md`, `PROGRAM_MAP.md`, `RESEARCH_*`, `PAPER_PUBLISHING_PROTOCOL.md` | CC-BY-4.0 | Repo-owned metadata and program documentation. |

### Repo-Owned vs Third-Party Rules

1. **Repo-owned content** (authored and stewarded by Project 89 / Green Loom
   Association): use the map above. Code and Lean proofs are Apache-2.0; papers,
   documentation, audits, and portal prose are CC-BY-4.0. Copies must retain
   attribution and the applicable license notice; CC-BY-4.0 also prohibits
   additional legal or technological restrictions.
2. **Third-party archived editions**: each `site/content/editions/<slug>/` keeps
   the license declared by its pinned source and `edition.json`. The repository's
   Apache-2.0 and CC-BY-4.0 files do **not** override those terms. For
   `platonic-rotation` the governing terms are PolyForm Noncommercial 1.0.0, and
   any copy or redistribution must preserve:
   - `Required Notice: Copyright Imaginal Media Inc.`
   - the upstream `NOTICE` patent-pending statement (U.S. Provisional Application
     No. 64/031,983, filed April 7, 2026), and
   - credit to Michael Sharpe as author.
3. **Third-party dependencies and vendored assets**: retain their own licenses and
   notices; do not relicense them under Apache-2.0 or CC-BY-4.0.
4. **Mixed directories or files**: where repo-owned code and repo-owned prose sit
   together, the Apache-2.0 grant applies to the code/Lean files and the
   CC-BY-4.0 grant applies to the prose/docs/audits. Any third-party exception
   takes precedence for the paths named above.

Questions about commercial use of the `platonic-rotation` edition should be
directed to the rights holder identified in its `NOTICE`.
