# Coherence Lattice — Ecosystem Portal & Explorable Explanation (`site/`)

**Is there a law of intelligence?** We study how physical systems might learn from experience. Our models use coupled oscillators and geometry without neural networks.

Static, offline-ready, zero-CDN web portal living directly inside `project-89/coherence-lattice/site/`. Builds directly to Netlify via [`netlify.toml`](netlify.toml) (the effective config; root [`../netlify.toml`](../netlify.toml) mirrors it and adds `base = "site"`).

## Mission and essays
The homepage sky and the unfolded field at `/research/` share a deterministic numerical model in [sky-physics.js](src/js/sky-physics.js). A pulse branches the field into two copies with matching phases and adaptive connections. Blue light marks divergence from the unpulsed copy. The sky projects the field onto decorative orbits over a static landscape. The research page starts a fresh trial with a timeline for replay. The comparison illustrates propagation. A test of memory would also need a later task. The spherical coupling demonstration farther down the homepage has separate controls.

Start at `/learn/` for the firefly meadow and guided lessons, `/curriculum/` for the courses, or `/lean/` for an interactive first proof. The homepage can turn a sequence of pulses into a reproducible prompt for the visitor’s agent. The browser only copies the prompt on request.

The [mission](src/pages/mission/index.html) states what we are testing, the [manifesto](../docs/MANIFESTO.md) sets out the public commitments and the [vision](../docs/VISION.md) explores one possible future. The [editorial and scientific review](docs/MISSION_REVIEW.md) records the two readings and the limits on the research claims.

The web and print editions share the Markdown sources. In the manifesto each second-level heading opens a chapter. The longer vision uses second-level headings for parts and third-level headings for chapters. Keep a blank line between paragraphs. Each chapter fits on one printed page. The renderer uses the local fonts installed by `npm ci` and checks space above the illustration. The static build copies [the manifesto PDF](../docs/MANIFESTO.pdf) and [the vision PDF](../docs/VISION.pdf) unchanged. Agents can fetch the same text through `endpoints.manifesto_md` and `endpoints.vision_md` in `/.well-known/agent.json`.

Both editions use [permanent chapter links](content/reading-anchors.json). Keep the ID when renaming a heading and give new chapters a descriptive ID. Earlier PDFs link to the original numbered sections. The [founding conversation](../docs/FOUNDING_CONVERSATION.md) preserves the original reflections separately in the repository.

After editing, run these commands from `site/` with the site and QA dependencies installed. Only editors regenerating the books need `uv`. Stage the PDFs alongside their sources. The site tests check the source digest, return links and downloads.

```sh
uv run scripts/reading_editions.py
uv run scripts/reading_editions.py --check
npm run build && npm test
node qa/readings.mjs
npm run qa:navigation
```

## Genesis

[Genesis](docs/GENESIS.md) is the full-screen laboratory at `/genesis/`. Enter through the [vision](public/data/genesis/vision.md), the film at `/genesis/film/` or the continuous first experiment at `/genesis/?path=first`. The [offline kit](docs/GENESIS_KIT.md) includes the visual experiments, the film, the illustrated essay and the same numerical models for human or agent use. Run `npm run build`, `npm test` and `npm run qa:genesis` from here. The [instrument guide](docs/GENESIS_INSTRUMENTS.md) explains how to add a verified example.

## Research launches and The Platonic Manifold

Start with the [research launch guide](docs/RESEARCH_LAUNCH_GUIDE.md). The [first release plan](docs/PLATONIC_MANIFOLD_LAUNCH.md) includes the seven draft posts, follow-ups, media, credit, paper audit and release checks. Share the interactive essay at `/labs/the-platonic-manifold/`. The PDF, source references and citation are available via `/papers/the-platonic-manifold/`. For a web agent, `/.well-known/agent.json` points to `/data/platonic-manifold.json`. The guide links the essay, the paper, the matched controls, the limitations and a reproducible check.

The [programme](scripts/manifold_research.mjs) at `/research/platonic-manifold/` follows the work beyond the first paper. Its reading list selects the approved entries belonging to the Platonic Manifolds repository, across all archive themes. New papers enter through the [publishing protocol](../PAPER_PUBLISHING_PROTOCOL.md). Give an existing paper a question and scope each finding in [archive.mjs](content/research/archive.mjs). A document’s publication status comes from its owner.

To add an investigation, edit [manifold.mjs](content/research/manifold.mjs) and its [illustration](scripts/manifold_figures.mjs). Give the comparison, the strongest limitation, a proposed next test and a source. The same entries supply the HTML and `/data/platonic-manifold-research.json`. Use an exact revision and relative file path for a research note ahead of the public edition. With those revisions available, run `node scripts/check_manifold_notes.mjs ../platonic-manifolds` from here. Additional clones can be given as arguments. This optional check reads the cited files from Git without changing any checkout.

Run the following from this directory after installing the site and QA dependencies. The browser test uses a local Chrome installation. The optional review pack uses the system `zip` utility and needs the pinned Foundation revision available in the local Git history at build time. The public site can still build from the registry snapshot alone.

```sh
npm run build && npm test
npm run qa:links
npm run qa:navigation
npm run qa:research
node scripts/check_flagship_release.mjs
node qa/flagship.mjs
node scripts/package_manifold.mjs
node qa/manifold_pack.mjs
```

The [packaging script](scripts/package_manifold.mjs) produces `qa/artifacts/The-Platonic-Manifold.zip` outside the public build. Extract the whole folder and open `index.html` in a current browser. The essay, its directly linked lessons, cited Lean source, programme comparisons, agent briefs and catalogue pages work offline. The rest of the portal and external references require network access. Keep this editorial copy private until release.

The [link checker](scripts/check_site_destinations.mjs) runs with `npm test`. It checks local files, redirects, fragments, agent feeds and search destinations. Run `npm run qa:navigation` to follow the project guide across essays, the full-screen laboratory, its film and phone layouts. The browser test `npm run qa:links` follows filtered results and opens Lean modules and the paper's proof. Run `node scripts/check_site_destinations.mjs --external` for anonymous public checks. It reports inaccessible repositories before requesting any of their individual files. After deployment, run `node scripts/check_flagship_release.mjs --public` against the intended host using `SITE_URL`. None of these commands publishes anything.

The films and social card are local assets under [public/press](public/press/platonic-manifold/). To regenerate them after a build, run `node scripts/render_manifold_media.mjs` with Chrome and FFmpeg installed, then rebuild and test. Use `--stills --out=qa/artifacts/stills` to export individual frames. The [evidence guide](scripts/flagship_guide.mjs) pins the steering and shuffle data to their exact source revision. Check all affected text and visuals together before changing a receipt.

## A study plan for a person or an agent

The [curriculum guide](docs/CURRICULUM_ARCHITECTURE.md) maps the chapters, learning goals and limits. Each activity has a review note with a comparison to try. Start at `/curriculum/#courses` to search the syllabus, or use `/curriculum/#maths` for the foundations. A tutor can follow `courses[].lessons` in the same order using `/data/curriculum.json`.

Open `/study/` and choose an interest, a starting point and a length. For example, `/study/?interest=sound&level=new&length=short` opens four lessons about sound. Starting or saving a plan stores the choices, route and manually completed lessons in the browser. Changing a choice previews another plan. The share link only encodes the choices. An optional personal question appears in the brief the visitor can copy or download. The site never submits a brief to an agent.

An agent can begin at `/.well-known/agent.json`. Follow `endpoints.curriculum_json`, choose `paths[interest].routes[level][length]` and fetch `lessons[url].file` for one lesson at a time. Ask for a prediction before showing the explanation. The lesson points to the controls, the equations with their symbols, and the exact registry entries linked by its author. A lesson with no Lean links has an empty list. The index never infers support from similar words.

The [source reader](scripts/lean_sources.mjs) resolves a full declaration name through `/data/lean_sources.json`. It copies eligible modules and licence information from the pinned Git objects available at build time. A shallow build may link to the corresponding GitHub revision instead. Source line numbers are one-based. Rebuilding the portal does not rerun the Lean kernel.

To add a lesson, update [curriculum lessons](src/data/teaching_curriculum.json) or [research lessons](src/data/teaching_research.json) along with the [ordered syllabus](scripts/course_map.mjs) and [study paths](scripts/study_paths.mjs). Give every chapter an existing visible activity ID. Full courses expand the prerequisite links in chapter metadata. Run `npm run build && npm test` in this directory, then `npm run qa:academy`, `npm run qa:academy -- --desktop`, `node qa/study.mjs` and `node qa/journey.mjs` with the QA dependencies installed.

## Green Loom and coordinated publication

[Green Loom](https://greenloom.org/) connects research volunteers, ecological restoration and founding support. The site points to its public missions and directly to the introduction form for research or funding conversations. The agent guide is a read-only starting point. The links use `/#home-help` (also recognised by the redesigned Green Loom site) and `/join#ways=fund` until the new homepage launches. Check these and the reciprocal links at release time. The research mandate and gift terms are in preparation.

## What Lives Here
- **Interactive curriculum.** Mathematical Toolkit, Core Law, Zero-NN Manifold (`E1–E7`, `R3D`), Transformer & LoheCore, Living Mind & Holonomy, candidate lattice physics (the scalar-BKT derivation is retired), and Foundation Lean 4 Explorer.
- **100% Color-Coded Interactive Equations:** Every display equation across all pages, the Glossary, Papers Hub, and the Lean 4 Theorem Inspector highlights on click and explains what each symbol is, how to pronounce it, and what it means.
- **Live Source Sync (`scripts/ingest_data.mjs`):** Pulls from checked-out source repos (`foundation/generated/registry.yaml`, `foundation/OPEN_PROBLEMS.md`, `PROGRAM_MAP.md`, `platonic-manifolds/`, plus the standalone private `coherence-compression/` and `geometry-of-consciousness/` checkouts when present) into `src/data/lean_foundation.json`, `ecosystem_sync.json`, and `papers_discovered.json`. `npm run sync:auto` refreshes available public checkouts and keeps committed snapshots for absent sources; full live re-ingest (`make site-sync-live`) requires all four source checkouts.
- **Papers and peer review.** Follow the [publication protocol](../PAPER_PUBLISHING_PROTOCOL.md). Each owner approves a `paper.json` alongside its manuscript. Preview the changes in `site/qa/artifacts/paper-preview/`, then review the proposed reading copies for release. Paper revisions are independent of software pins. Use `content/papers/<slug>.json` for a curated guide with original visuals. [What Shape Is a Mind?](docs/WHAT_SHAPE_IS_A_MIND_REVIEW.md) shows how to pair a paper with an interactive challenge and its underlying records.
- **Lessons and labs.** Use `src/pages/learn/` for a lesson with prerequisites and `src/labs/` for self-contained interactive assets. Add navigation in `src/data/nav_tree.json` and exercise the resulting route in browser QA.
- **Ecosystem Map (`/ecosystem/`), Interactive Demos (`/demos/`), Contribute Frontier (`/contribute/`), and Agent-First Onboarding (`/agents/`):** Includes auto-generated `/llms.txt`, `/llms-full.txt`, `/agents.txt`, and `/.well-known/agent.json` feeds (with permissive CORS in `netlify.toml`), role-based orientation prompts, and prompts to understand, reproduce, challenge or extend a paper.

## Commands from the mother repository root
```bash
npm ci --prefix site
npm ci --prefix site/qa
make site-sync     # Refresh available public checkouts; keep committed snapshots for absent sources
make site-sync-live # Full live refresh (requires all four source checkouts)
npm --prefix site run papers:preview  # Check new approvals in committed source, in a separate preview
npm --prefix site run papers:verify   # Compare each edition to its exact source commit
make site-build    # Build static HTML + vendored KaTeX into site/dist/
make site-test     # Run Fiedler, Bessel, Lean integrity, paper manifest, equation & leak tests
make site-qa       # Run all QA tiers in Chrome with self-tests and Poppler pdfinfo for PDF links
npm --prefix site run qa:papers       # Check phone layout, reading links and copyable agent prompts
npm --prefix site run qa:mind         # Check the geometry demos, controls and recounts
node site/qa/journey.mjs  # Try the learning path and replay controls at phone and desktop sizes
make site-dev      # Serve no-cache local preview at http://127.0.0.1:8140/
```

## Deploying to Netlify
Connect `project-89/coherence-lattice` in Netlify with base directory `site` — the effective [`netlify.toml`](netlify.toml) (mirrored by root [`../netlify.toml`](../netlify.toml), which adds `base = "site"`) automatically sets:
- Base directory: `site` (root config)
- Build command: `npm ci && npm run sync:auto && npm run build && npm test`
- Publish directory: `dist`
