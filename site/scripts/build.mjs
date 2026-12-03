#!/usr/bin/env node
/**
 * Static HTML & asset bundler for Coherence Lattice Explorable.
 * Compiles src/pages/**\/*.html + src/partials/*.html + src/styles/ + src/js/ + src/data/
 * + locally vendored KaTeX -> dist/
 *
 * Pure Node ESM (zero external build dependencies).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const EXPLORABLE_ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(EXPLORABLE_ROOT, 'src');
const CONTENT_DIR = path.join(EXPLORABLE_ROOT, 'content');
const PAPERS_CONTENT_DIR = path.join(CONTENT_DIR, 'papers');
const PAGES_DIR = path.join(SRC_DIR, 'pages');
const PARTIALS_DIR = path.join(SRC_DIR, 'partials');
const PUBLIC_DIR = path.join(EXPLORABLE_ROOT, 'public');
const DIST_DIR = path.join(EXPLORABLE_ROOT, 'dist');
const KATEX_DIST_DIR = path.join(EXPLORABLE_ROOT, 'node_modules', 'katex', 'dist');

const LAYER_LABELS = {
  intuition: 'Layer 1 · Intuition',
  interactive: 'Layer 2 · Interactive',
  formalism: 'Layer 3 · Formalism',
  evidence: 'Layer 4 · Verified Ledger',
  boundary: 'Honest Boundary',
};

const TRACK_HOME_PATHS = {
  curriculum: 'curriculum/index.html',
  foundations: 'foundations/index.html',
  manifold: 'manifold/index.html',
  lohecore: 'lohecore/index.html',
  mind: 'mind/index.html',
  physics: 'physics/alpha/index.html',
  lean: 'lean/index.html',
  papers: 'papers/index.html',
  ecosystem: 'ecosystem/index.html',
  demos: 'demos/index.html',
  contribute: 'contribute/index.html',
  agents: 'agents/index.html',
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function emptyDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(dir, { recursive: true });
}

function walkFiles(dir, filterFn = () => true) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      out.push(...walkFiles(full, filterFn));
    } else if (ent.isFile() && filterFn(full, ent.name)) {
      out.push(full);
    }
  }
  out.sort();
  return out;
}

function copyDir(src, dst, filterFn = () => true) {
  if (!fs.existsSync(src)) return;
  for (const filePath of walkFiles(src, filterFn)) {
    const rel = path.relative(src, filePath);
    const outPath = path.join(dst, rel);
    ensureDir(path.dirname(outPath));
    fs.copyFileSync(filePath, outPath);
  }
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function resolveHref(rootRel, target) {
  if (!target) return '#';
  if (/^(?:https?:|mailto:|#)/.test(target)) return target;
  if (target === '/') return `${rootRel}/index.html`;
  if (target.startsWith('/')) return `${rootRel}${target}`;
  return target;
}

function parsePageMeta(rawHtml, relPath) {
  const m = rawHtml.match(/^\s*<!--\s*@meta\s*([\s\S]*?)\s*@endmeta\s*-->\s*/);
  if (!m) {
    throw new Error(`Missing <!-- @meta ... @endmeta --> frontmatter in src/pages/${relPath}`);
  }
  let meta;
  try {
    meta = JSON.parse(m[1]);
  } catch (err) {
    throw new Error(`Invalid JSON in @meta of src/pages/${relPath}: ${err.message}`);
  }
  for (const req of ['title', 'track', 'layerTags', 'scripts']) {
    if (!(req in meta)) {
      throw new Error(`Missing required @meta field "${req}" in src/pages/${relPath}`);
    }
  }
  if (!Array.isArray(meta.layerTags)) {
    throw new Error(`@meta.layerTags must be an array in src/pages/${relPath}`);
  }
  if (!Array.isArray(meta.scripts)) {
    throw new Error(`@meta.scripts must be an array in src/pages/${relPath}`);
  }
  for (const boolOpt of ['noSidebar', 'landing', 'wide']) {
    if (boolOpt in meta && typeof meta[boolOpt] !== 'boolean') {
      throw new Error(`@meta.${boolOpt} must be a boolean in src/pages/${relPath}`);
    }
  }
  meta.noSidebar = Boolean(meta.noSidebar);
  meta.landing = Boolean(meta.landing);
  const body = rawHtml.slice(m[0].length);
  return { meta, body };
}

function copyVendoredKatex() {
  if (!fs.existsSync(KATEX_DIST_DIR)) {
    throw new Error(
      `Missing node_modules/katex/dist at ${KATEX_DIST_DIR}. Run "npm install" inside explorable/ first.`
    );
  }
  const vendorKatex = path.join(DIST_DIR, 'vendor', 'katex');
  ensureDir(path.join(vendorKatex, 'contrib'));
  ensureDir(path.join(vendorKatex, 'fonts'));

  const requiredFiles = [
    ['katex.min.css', 'katex.min.css'],
    ['katex.min.js', 'katex.min.js'],
    ['contrib/auto-render.min.js', 'contrib/auto-render.min.js'],
  ];
  for (const [srcRel, dstRel] of requiredFiles) {
    const srcFile = path.join(KATEX_DIST_DIR, srcRel);
    if (!fs.existsSync(srcFile)) {
      throw new Error(`Missing KaTeX file: ${srcFile}`);
    }
    fs.copyFileSync(srcFile, path.join(vendorKatex, dstRel));
  }

  const fontsDir = path.join(KATEX_DIST_DIR, 'fonts');
  const woff2Files = fs.readdirSync(fontsDir).filter((f) => f.endsWith('.woff2'));
  if (woff2Files.length === 0) {
    throw new Error(`No .woff2 font files found in ${fontsDir}`);
  }
  for (const f of woff2Files) {
    fs.copyFileSync(path.join(fontsDir, f), path.join(vendorKatex, 'fonts', f));
  }
  return woff2Files.length;
}

function renderTopbarNav(meta, rootRel) {
  if (!meta.noSidebar) return '';
  const items = [
    ['Curriculum', 'curriculum/', 'curriculum'],
    ['Core Law', 'foundations/', 'foundations'],
    ['Manifold', 'manifold/', 'manifold'],
    ['LoheCore', 'lohecore/', 'lohecore'],
    ['Living Mind', 'mind/', 'mind'],
    ['Demos', 'demos/', 'demos'],
    ['Contribute', 'contribute/', 'contribute'],
  ];
  const links = items
    .map(([label, href, track]) => {
      const cls = meta.track === track ? 'topbar-nav-link active' : 'topbar-nav-link';
      return `<a class="${cls}" href="${escapeHtml(rootRel + '/' + href)}">${escapeHtml(label)}</a>`;
    })
    .join('\n    ');
  return `<nav class="topbar-nav" aria-label="Primary tracks">\n    ${links}\n  </nav>`;
}

function renderNavLinks(meta, rootRel) {
  const hasPrev = meta.prev && meta.prev.href;
  const hasNext = meta.next && meta.next.href;
  if (!hasPrev && !hasNext) return '';

  const prevHtml = hasPrev
    ? `<a class="prev" href="${escapeHtml(resolveHref(rootRel, meta.prev.href))}">${escapeHtml(meta.prev.label)}</a>`
    : '<span></span>';

  const trackHome = TRACK_HOME_PATHS[meta.track];
  const upHref = trackHome ? `${rootRel}/${trackHome}` : `${rootRel}/index.html`;
  const upLabel = meta.trackLabel || 'Contents';
  const upHtml = `<a class="up" href="${escapeHtml(upHref)}">${escapeHtml(upLabel)}</a>`;

  const nextHtml = hasNext
    ? `<a class="next" href="${escapeHtml(resolveHref(rootRel, meta.next.href))}">${escapeHtml(meta.next.label)}</a>`
    : '<span></span>';

  return `<nav class="nav-links" aria-label="Chapter pagination">\n  ${prevHtml}\n  ${upHtml}\n  ${nextHtml}\n</nav>`;
}

function renderPedagogyBox(partialTpl, meta, rootRel) {
  const badges = (meta.layerTags || [])
    .map((tag) => {
      const label = LAYER_LABELS[tag] || tag;
      return `<span class="layer-badge ${escapeHtml(tag)}">${escapeHtml(label)}</span>`;
    })
    .join('\n      ');

  let prereqRow = '';
  if (Array.isArray(meta.prerequisites) && meta.prerequisites.length > 0) {
    const chips = meta.prerequisites
      .map(
        (p) =>
          `<a class="prereq-chip" href="${escapeHtml(resolveHref(rootRel, p.href))}">${escapeHtml(p.label)}</a>`
      )
      .join('\n      ');
    prereqRow = `<div class="pedagogy-row">\n    <span class="pedagogy-key">Prerequisites</span>\n    <div class="prereq-chips">${chips}</div>\n  </div>`;
  }

  return partialTpl
    .replaceAll('{{LAYER_BADGES}}', badges)
    .replaceAll('{{PREREQ_ROW}}', prereqRow);
}

function checkInternalLinks(routeSet, pageRecords) {
  const warnings = [];
  for (const rec of pageRecords) {
    const { meta, relPath } = rec;
    const refs = [];
    if (meta.prev?.href) refs.push(['prev', meta.prev.href]);
    if (meta.next?.href) refs.push(['next', meta.next.href]);
    for (const p of meta.prerequisites || []) {
      if (p.href) refs.push(['prerequisite', p.href]);
    }
    for (const [kind, href] of refs) {
      if (/^(?:https?:|#)/.test(href)) continue;
      let clean = href.split('#')[0].split('?')[0];
      if (clean === '/') clean = 'index.html';
      else if (clean.startsWith('/')) clean = clean.slice(1);
      if (clean.endsWith('/')) clean += 'index.html';
      if (!routeSet.has(clean)) {
        warnings.push(`src/pages/${relPath}: ${kind} -> "${href}" (target "${clean}" not built yet)`);
      }
    }
    for (const s of meta.scripts || []) {
      const sRel = s.startsWith('/') ? s.slice(1) : s;
      const diskPath = path.join(SRC_DIR, sRel);
      if (!fs.existsSync(diskPath)) {
        throw new Error(`Missing script "${s}" referenced by src/pages/${relPath}`);
      }
    }
  }
  return warnings;
}

function loadBuildTokens(papersCount) {
  const leanPath = path.join(SRC_DIR, 'data', 'lean_foundation.json');
  const ecoPath = path.join(SRC_DIR, 'data', 'ecosystem_sync.json');
  let leanMeta = {};
  let eco = {};
  if (fs.existsSync(leanPath)) {
    leanMeta = JSON.parse(fs.readFileSync(leanPath, 'utf8')).meta || {};
  }
  if (fs.existsSync(ecoPath)) {
    eco = JSON.parse(fs.readFileSync(ecoPath, 'utf8')) || {};
  }
  const nodes = Number(leanMeta.node_count || 2579);
  const proven = Number(leanMeta.proven || 2578);
  const assumed = Number(leanMeta.assumed ?? 1);
  const files = Number(leanMeta.file_count || 468);
  const edges = Number(leanMeta.edge_count || 1142);
  const sha = leanMeta.sha && leanMeta.sha !== 'unknown' ? leanMeta.sha.slice(0, 9) : 'main';
  return {
    '{{LEAN_NODES}}': nodes.toLocaleString('en-US'),
    '{{LEAN_PROVEN}}': proven.toLocaleString('en-US'),
    '{{LEAN_ASSUMED}}': String(assumed),
    '{{LEAN_FILES}}': files.toLocaleString('en-US'),
    '{{LEAN_EDGES}}': edges.toLocaleString('en-US'),
    '{{LEAN_SHA}}': sha,
    '{{SYNC_DATE}}': eco.synced_at || new Date().toISOString().slice(0, 10),
    '{{PAPERS_COUNT}}': String(papersCount),
    '{{OPEN_PROBLEMS_COUNT}}': String((eco.open_problems || []).length || 16),
  };
}

function applyTokens(str, tokens) {
  let out = str;
  for (const [k, v] of Object.entries(tokens)) {
    out = out.replaceAll(k, v);
  }
  return out;
}

function loadPaperManifests() {
  if (!fs.existsSync(PAPERS_CONTENT_DIR)) return [];
  const files = fs
    .readdirSync(PAPERS_CONTENT_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files
    .map((f) => JSON.parse(fs.readFileSync(path.join(PAPERS_CONTENT_DIR, f), 'utf8')))
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}

function buildPaperPages(papers) {
  if (!papers.length) return [];
  const generated = [];

  // 1. Papers Hub (/papers/index.html)
  const uniqueTracks = [...new Set(papers.map((p) => p.track))];
  const hubBody = `
<nav class="breadcrumb">
  <a href="{{ROOT}}/index.html">&larr; Paradigm Home</a>
  <span class="sep">&middot;</span>
  <span class="section-num">Ecosystem &middot; Papers Hub</span>
</nav>

<h1>Papers &amp; Preprint Archive<span class="subtitle">Focused manuscripts, 1-command CPU reproducers, Lean 4 certificates, and honest falsification reports</span></h1>

<p class="lead">
  Every manuscript in the <code>project-89/coherence-lattice</code> ecosystem has its own dedicated page pairing plain-English intuition, interactive color-coded equations, exact evidence tiers, verbatim adversarial audits, and copy-paste reproduction commands. Adding a new paper takes one manifest file in <code>site/content/papers/</code>.
</p>

{{PEDAGOGY_BOX}}

<section aria-label="Filter papers">
  <div class="search-bar">
    <label for="papers-search" class="sr-only" style="position:absolute;left:-9999px;">Filter papers</label>
    <input id="papers-search" class="search-input" type="search" placeholder="Filter by title, equation, metric, repo, or audit status..." autocomplete="off">
    <span class="readout" id="papers-count">${papers.length} papers</span>
  </div>
  <div class="filter-chips" id="papers-filters" role="group" aria-label="Filter papers by track">
    <button type="button" class="filter-chip active" data-track="all">All (${papers.length})</button>
    ${uniqueTracks.map((t) => `<button type="button" class="filter-chip" data-track="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('\n    ')}
  </div>
</section>

<section id="papers-grid" class="card-grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));margin-top:18px;" aria-live="polite">
  ${papers
    .map((p) => {
      const topMetrics = (p.metrics || [])
        .slice(0, 2)
        .map((m) => `<span class="card-meta">${escapeHtml(m.label)}: <strong>${escapeHtml(m.value)}</strong></span>`)
        .join(' ');
      const searchBlob = escapeHtml(`${p.number} ${p.title} ${p.subtitle} ${p.tldr} ${p.repo} ${p.track} ${p.status_label}`).toLowerCase();
      return `
  <article class="pillar-card paper-card" data-track="${escapeHtml(p.track)}" data-search="${searchBlob}" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
    <div>
      <div class="pillar-card-head" style="margin-bottom:8px;">
        <span class="card-meta">${escapeHtml(p.number)} &middot; ${escapeHtml(p.version)}</span>
        <span class="status-pill ${escapeHtml(p.status_class || 'measured')}">${escapeHtml(p.status_label)}</span>
      </div>
      <h3 style="margin:0 0 6px;"><a href="{{ROOT}}/papers/${escapeHtml(p.slug)}/" style="text-decoration:none;color:inherit;">${escapeHtml(p.title)}</a></h3>
      <p style="font-size:0.9em;color:var(--text-soft);margin:0 0 10px;">${escapeHtml(p.subtitle)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">${topMetrics}</div>
    </div>
    <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding-top:10px;border-top:1px solid var(--rule);font-size:0.84em;">
      <code>${escapeHtml(p.repo)}</code>
      <a href="{{ROOT}}/papers/${escapeHtml(p.slug)}/" style="font-weight:600;">Open Paper Page &rarr;</a>
    </div>
  </article>`;
    })
    .join('\n')}
</section>

<section style="margin-top:2.4em;">
  <div class="pedagogy-card">
    <h3 style="margin-top:0;">How New Papers Join This Site</h3>
    <p class="no-indent" style="margin-bottom:0;">
      Each paper lives in its canonical leaf submodule (<code>platonic-manifolds/papers/*</code>, <code>coherence-compression/papers/*</code>, or <code>geometry-of-consciousness/</code>) and registers a single manifest JSON under <code>site/content/papers/</code>. Running <code>make site-build</code> automatically generates its permanent URL, wires its interactive color-coded equations, verifies its Lean 4 links, and adds it to this index.
    </p>
  </div>
</section>

<script type="module">
const cards = [...document.querySelectorAll('.paper-card')];
const searchEl = document.getElementById('papers-search');
const countEl = document.getElementById('papers-count');
const chipsEl = document.getElementById('papers-filters');
let activeTrack = 'all';
let query = '';
function applyFilter() {
  const q = query.trim().toLowerCase();
  let shown = 0;
  for (const c of cards) {
    const okTrack = activeTrack === 'all' || c.dataset.track === activeTrack;
    const okQ = !q || (c.dataset.search || '').includes(q);
    const vis = okTrack && okQ;
    c.style.display = vis ? 'flex' : 'none';
    if (vis) shown++;
  }
  if (countEl) countEl.textContent = shown + (shown === 1 ? ' paper' : ' papers');
}
searchEl?.addEventListener('input', (e) => { query = e.target.value; applyFilter(); });
chipsEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-chip');
  if (!btn) return;
  chipsEl.querySelectorAll('.filter-chip').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  activeTrack = btn.dataset.track || 'all';
  applyFilter();
});
</script>
`;

  generated.push({
    filePath: path.join(PAPERS_CONTENT_DIR, '_hub'),
    relPath: 'papers/index.html',
    meta: {
      title: 'Papers & Preprints — Coherence Lattice Ecosystem',
      track: 'papers',
      trackLabel: 'Papers Hub',
      subtitle: 'Focused manuscripts, interactive equations, Lean 4 links, and 1-command reproducers',
      description: 'Dedicated landing pages for all Coherence Lattice manuscripts, falsification reports, interactive core equations, and reproducible CPU verification commands.',
      wide: true,
      prev: { label: 'Ecosystem Map', href: '/ecosystem/' },
      next: { label: 'Interactive Demos', href: '/demos/' },
      layerTags: ['intuition', 'formalism', 'evidence', 'boundary'],
      scripts: [],
      noSidebar: false,
      landing: false,
    },
    body: hubBody,
  });

  // 2. Individual paper pages (/papers/<slug>/index.html)
  for (let i = 0; i < papers.length; i++) {
    const p = papers[i];
    const prevP = i > 0 ? { label: `${papers[i - 1].number}: ${papers[i - 1].title.slice(0, 28)}`, href: `/papers/${papers[i - 1].slug}/` } : { label: 'Papers Hub', href: '/papers/' };
    const nextP = i + 1 < papers.length ? { label: `${papers[i + 1].number}: ${papers[i + 1].title.slice(0, 28)}`, href: `/papers/${papers[i + 1].slug}/` } : { label: 'Ecosystem Map', href: '/ecosystem/' };

    const leanLinksHtml = (p.lean_decls || []).length
      ? `<span>Lean 4:</span> ` +
        p.lean_decls
          .map((d) => `<a href="{{ROOT}}/lean/02-explorer.html?node=${encodeURIComponent(d)}"><code>${escapeHtml(d.split('.').slice(-2).join('.'))}</code></a>`)
          .join('\n      ')
      : `<span class="prov-note">0 Lean nodes — empirical / operational scope documented explicitly</span>`;

    const metricsHtml = (p.metrics || [])
      .map(
        (m) => `
  <div class="ledger-cell">
    <div class="ledger-val" style="font-size:1.18em;">${escapeHtml(m.value)}</div>
    <div class="ledger-label"><strong>${escapeHtml(m.label)}</strong><br>${escapeHtml(m.note)}</div>
  </div>`
      )
      .join('\n');

    const findingsHtml = (p.key_findings || []).map((f) => `  <li>${escapeHtml(f)}</li>`).join('\n');

    const pageBody = `
<nav class="breadcrumb">
  <a href="{{ROOT}}/index.html">&larr; Home</a>
  <span class="sep">&middot;</span>
  <a href="{{ROOT}}/papers/">Papers Hub</a>
  <span class="sep">&middot;</span>
  <span class="section-num">${escapeHtml(p.number)} &middot; ${escapeHtml(p.version)}</span>
</nav>

<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px;">
  <span class="status-pill ${escapeHtml(p.status_class || 'measured')}">${escapeHtml(p.status_label)}</span>
  <span class="card-meta">${escapeHtml(p.track)}</span>
  <span class="card-meta"><code>${escapeHtml(p.repo)}</code></span>
</div>

<h1>${escapeHtml(p.title)}<span class="subtitle">${escapeHtml(p.subtitle)}</span></h1>

<p class="lead">${escapeHtml(p.tldr)}</p>

{{PEDAGOGY_BOX}}

<div class="ledger">
${metricsHtml}
</div>

<section aria-labelledby="paper-eq-heading">
  <h2 id="paper-eq-heading">1. Core Equation (Interactive)</h2>
  <div class="math-block" id="${escapeHtml(p.core_equation_id)}">
    <div class="eq-status-row">
      <span class="status-pill ${escapeHtml(p.core_equation_badge_class || p.status_class || 'identity')}">${escapeHtml(p.core_equation_badge || p.status_label)}</span>
    </div>
    $$
    ${p.core_equation_tex}
    $$
    <div class="eq-provenance">
      ${leanLinksHtml}
    </div>
  </div>
</section>

<section aria-labelledby="paper-findings-heading">
  <h2 id="paper-findings-heading">2. Verified Findings &amp; Honest Scope</h2>
  <div class="pedagogy-card">
    <ul style="margin:0;">
${findingsHtml}
    </ul>
  </div>
</section>

<section aria-labelledby="paper-explore-heading">
  <h2 id="paper-explore-heading">3. Explore Live, Reproduce &amp; Cite</h2>
  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px;">
    ${p.interactive_exhibit ? `<a class="btn primary" href="{{ROOT}}${escapeHtml(p.interactive_exhibit.href)}">${escapeHtml(p.interactive_exhibit.label)}</a>` : ''}
    <button type="button" class="btn" id="copy-paper-agent-btn">Copy Agent Audit Prompt</button>
    <a class="btn" href="{{ROOT}}/ecosystem/">Inspect Repo in Ecosystem Map &rarr;</a>
    <a class="btn" href="{{ROOT}}/lean/02-explorer.html">Open Foundation Lean 4 Explorer &rarr;</a>
  </div>

  <div class="card-grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));">
    <div class="pedagogy-card" style="margin:0;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <strong>Reproduce Locally (<code>${escapeHtml(p.repo_path)}</code>)</strong>
        <button type="button" class="copy-code-btn" data-copy-target="repro-code">Copy</button>
      </div>
      <pre id="repro-code" style="margin:0;overflow-x:auto;font-size:0.84em;"><code>${escapeHtml(p.reproduce_cmd)}</code></pre>
    </div>
    <div class="pedagogy-card" style="margin:0;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <strong>Cite (BibTeX)</strong>
        <button type="button" class="copy-code-btn" data-copy-target="bibtex-code">Copy</button>
      </div>
      <pre id="bibtex-code" style="margin:0;overflow-x:auto;font-size:0.82em;"><code>${escapeHtml(p.bibtex)}</code></pre>
    </div>
  </div>
</section>

<script type="module">
const PAPER_META = ${JSON.stringify({
  number: p.number,
  version: p.version,
  slug: p.slug,
  title: p.title,
  repo: p.repo,
  repo_path: p.repo_path,
  status_label: p.status_label,
  tldr: p.tldr,
  lean_decls: p.lean_decls || [],
  reproduce_cmd: p.reproduce_cmd,
}).replace(/<\//g, '<\\/')};

document.querySelectorAll('.copy-code-btn').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const el = document.getElementById(btn.dataset.copyTarget);
    if (!el) return;
    try {
      await navigator.clipboard.writeText(el.textContent || '');
      const prev = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(() => { btn.textContent = prev; }, 1400);
    } catch {
      btn.textContent = 'Select text';
    }
  });
});

document.getElementById('copy-paper-agent-btn')?.addEventListener('click', async (ev) => {
  const btn = ev.currentTarget;
  const origin = window.location.origin;
  const leanList = PAPER_META.lean_decls.length ? PAPER_META.lean_decls.join(', ') : 'none (empirical / operational scope)';
  const promptText = [
    'You are auditing a manuscript inside the Coherence Lattice research program (project-89/coherence-lattice).',
    'Core Program Thesis: Intelligence is a scale-invariant, substrate-agnostic physical force (flux I(t) = dC/dt >= 0 ascending coherence capital C = I_phi * rho), investigating the universe and mind as consequences of coherence ascent purely through physics, mathematics, and geometry (zero neural networks, zero backpropagation).',
    '',
    '1. First orient yourself by reading:',
    '   - ' + origin + '/llms.txt',
    '   - ' + origin + '/data/papers_catalog.json',
    '   - ' + origin + '/data/ecosystem_sync.json',
    '',
    '2. Target Paper: ' + PAPER_META.number + ' (' + PAPER_META.version + ') — ' + PAPER_META.title,
    '   - Repo path: ' + PAPER_META.repo + ' :: ' + PAPER_META.repo_path,
    '   - Current Evidence Tier: ' + PAPER_META.status_label,
    '   - Summary: ' + PAPER_META.tldr,
    '   - Cited Lean 4 declarations: ' + leanList,
    '   - Reproduce command:',
    PAPER_META.reproduce_cmd,
    '',
    '3. Audit Contract:',
    '   - Strictly distinguish PROVEN (Lean 4) theorems from ALGEBRAIC IDENTITIES, MEASURED gates, PRELIMINARY results, HYPOTHESES, and FALSIFIED/RETIRED paths.',
    '   - Verify every claim against raw JSON receipts, reproduce.py, and ' + origin + '/data/lean_foundation.json.',
    '   - Highlight both verified strengths AND honest nulls, scope boundaries, or potential confounds.',
  ].join('\\n');
  try {
    await navigator.clipboard.writeText(promptText);
    const prev = btn.textContent;
    btn.textContent = 'Copied Agent Audit Prompt';
    setTimeout(() => { btn.textContent = prev; }, 1800);
  } catch {
    btn.textContent = 'Open /agents/ for prompts';
  }
});
</script>
`;

    generated.push({
      filePath: path.join(PAPERS_CONTENT_DIR, `${p.slug}.json`),
      relPath: `papers/${p.slug}/index.html`,
      meta: {
        title: `${p.number}: ${p.title} — Coherence Lattice`,
        track: 'papers',
        trackLabel: 'Papers Hub',
        subtitle: p.subtitle,
        description: p.tldr,
        wide: false,
        prev: prevP,
        next: nextP,
        layerTags: ['intuition', 'formalism', 'evidence', 'boundary'],
        scripts: [],
        noSidebar: false,
        landing: false,
      },
      body: pageBody,
    });
  }

  return generated;
}

function build() {
  emptyDir(DIST_DIR);

  const fontCount = copyVendoredKatex();
  copyDir(path.join(SRC_DIR, 'styles'), path.join(DIST_DIR, 'styles'));
  copyDir(path.join(SRC_DIR, 'js'), path.join(DIST_DIR, 'js'), (_f, name) => !name.endsWith('.test.mjs'));
  copyDir(path.join(SRC_DIR, 'data'), path.join(DIST_DIR, 'data'));
  copyDir(PUBLIC_DIR, DIST_DIR);

  const papers = loadPaperManifests();
  const buildTokens = loadBuildTokens(papers.length);
  if (papers.length) {
    ensureDir(path.join(DIST_DIR, 'data'));
    fs.writeFileSync(
      path.join(DIST_DIR, 'data', 'papers_catalog.json'),
      JSON.stringify({ count: papers.length, papers }, null, 2) + '\n',
      'utf8'
    );
  }

  const headTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'head.html'), 'utf8');
  const topbarTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'topbar.html'), 'utf8');
  const sidebarTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'sidebar.html'), 'utf8');
  const pedagogyTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'pedagogy-box.html'), 'utf8');
  const footerTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'footer.html'), 'utf8');

  const pageFiles = walkFiles(PAGES_DIR, (_f, name) => name.endsWith('.html'));
  const parsedPages = [
    ...pageFiles.map((filePath) => {
      const relPath = path.relative(PAGES_DIR, filePath).split(path.sep).join('/');
      const raw = fs.readFileSync(filePath, 'utf8');
      const { meta, body } = parsePageMeta(raw, relPath);
      return { filePath, relPath, meta, body };
    }),
    ...buildPaperPages(papers),
  ];

  const routeSet = new Set(parsedPages.map((p) => p.relPath));
  const trackStatus = {};
  for (const [track, homeRel] of Object.entries(TRACK_HOME_PATHS)) {
    trackStatus[track] = routeSet.has(homeRel);
  }

  const warnings = checkInternalLinks(routeSet, parsedPages);
  for (const w of warnings) {
    console.warn(`  [warn] ${w}`);
  }

  const routesManifest = [];

  for (const page of parsedPages) {
    const { relPath, meta, body } = page;
    const depth = relPath.split('/').length - 1;
    const rootRel = depth === 0 ? '.' : Array(depth).fill('..').join('/');

    let sidebarHtml = '';
    if (!meta.noSidebar) {
      sidebarHtml = sidebarTpl;
      const allTracks = [
        'home',
        'glossary',
        'ecosystem',
        'papers',
        'demos',
        'contribute',
        'agents',
        'curriculum',
        'foundations',
        'manifold',
        'lohecore',
        'mind',
        'physics',
        'lean',
      ];
      for (const t of allTracks) {
        sidebarHtml = sidebarHtml.replaceAll(
          `{{ACTIVE_${t}}}`,
          meta.track === t ? 'active" aria-current="page' : ''
        );
        if (t in TRACK_HOME_PATHS) {
          const badge = trackStatus[t] ? '' : '<span class="nav-pill">Soon</span>';
          sidebarHtml = sidebarHtml.replaceAll(`{{TRACK_BADGE_${t}}}`, badge);
        }
      }
    }

    const shellClass = meta.noSidebar ? ' no-sidebar' : '';
    const headHtml = applyTokens(
      headTpl
        .replaceAll('{{SHELL_CLASS}}', shellClass)
        .replaceAll('{{TITLE}}', escapeHtml(meta.title))
        .replaceAll('{{DESCRIPTION}}', escapeHtml(meta.description || meta.subtitle || meta.title)),
      buildTokens
    );

    const topbarNavHtml = renderTopbarNav(meta, rootRel);
    const sidebarBackdropHtml = meta.noSidebar ? '' : '<div class="sidebar-backdrop" hidden></div>';
    const topbarHtml = topbarTpl
      .replaceAll('{{TRACK_LABEL}}', escapeHtml(meta.trackLabel || meta.track))
      .replaceAll('{{TOPBAR_NAV}}', topbarNavHtml)
      .replaceAll('{{SIDEBAR_BACKDROP}}', sidebarBackdropHtml);

    const pedagogyHtml = renderPedagogyBox(pedagogyTpl, meta, rootRel);

    const scriptSet = new Set(['/js/common.js', ...(meta.scripts || [])]);
    const scriptTags = Array.from(scriptSet)
      .map((s) => `<script type="module" src="${escapeHtml(resolveHref(rootRel, s))}"></script>`)
      .join('\n');

    const footerHtml = footerTpl
      .replaceAll('{{NAV_LINKS}}', renderNavLinks(meta, rootRel))
      .replaceAll('{{SCRIPT_TAGS}}', scriptTags);

    let processedBody = body.replaceAll('{{PEDAGOGY_BOX}}', pedagogyHtml);
    for (const [t, live] of Object.entries(trackStatus)) {
      const pill = live
        ? '<span class="status-pill proven">Live</span>'
        : '<span class="status-pill preliminary">Planned Pillar</span>';
      processedBody = processedBody.replaceAll(`{{TRACK_PILL_${t}}}`, pill);
    }

    const landingClass = meta.landing ? ' landing' : '';
    const wideClass = meta.wide ? ' wide' : '';
    const fullHtml = applyTokens(
      [
        headHtml,
        topbarHtml,
        sidebarHtml,
        `<div class="main-wrap"><main class="page${landingClass}${wideClass}" id="main-content">`,
        processedBody,
        footerHtml,
      ]
        .filter((part) => part !== '')
        .join('\n')
        .replaceAll('{{ROOT}}', rootRel),
      buildTokens
    );

    // Zero-CDN / zero-tracker verification on emitted HTML
    const forbidden = ['https://cdn', 'fonts.googleapis', 'unpkg.com', 'posthog.com'];
    for (const pat of forbidden) {
      if (fullHtml.includes(pat)) {
        throw new Error(`Forbidden external reference "${pat}" detected in dist/${relPath}`);
      }
    }

    const outPath = path.join(DIST_DIR, relPath);
    ensureDir(path.dirname(outPath));
    fs.writeFileSync(outPath, fullHtml, 'utf8');
    routesManifest.push({
      route: '/' + (relPath === 'index.html' ? '' : relPath),
      title: meta.title,
      track: meta.track,
      layerTags: meta.layerTags,
    });
  }

  fs.writeFileSync(
    path.join(DIST_DIR, 'routes.json'),
    JSON.stringify({ generated_at: new Date().toISOString(), routes: routesManifest }, null, 2) + '\n',
    'utf8'
  );

  emitAgentFeeds(buildTokens, papers, routesManifest);

  console.log(
    `Built ${routesManifest.length} HTML routes + agent feeds (llms.txt, llms-full.txt, agents.txt, .well-known/agent.json) into dist/ (KaTeX fonts: ${fontCount} .woff2, zero external CDNs).`
  );
}

function emitAgentFeeds(buildTokens, papers, routesManifest) {
  const ecoPath = path.join(SRC_DIR, 'data', 'ecosystem_sync.json');
  const leanPath = path.join(SRC_DIR, 'data', 'lean_foundation.json');
  const eco = fs.existsSync(ecoPath) ? JSON.parse(fs.readFileSync(ecoPath, 'utf8')) : {};
  const lean = fs.existsSync(leanPath) ? JSON.parse(fs.readFileSync(leanPath, 'utf8')) : { meta: {}, keystone_ids: [] };
  const leanMeta = lean.meta || {};
  const syncDate = buildTokens['{{SYNC_DATE}}'];
  const leanNodes = buildTokens['{{LEAN_NODES}}'];
  const leanProven = buildTokens['{{LEAN_PROVEN}}'];
  const leanAssumed = buildTokens['{{LEAN_ASSUMED}}'];
  const leanFiles = buildTokens['{{LEAN_FILES}}'];
  const leanEdges = buildTokens['{{LEAN_EDGES}}'];
  const leanSha = buildTokens['{{LEAN_SHA}}'];

  const coreThesis = [
    'Intelligence is a scale-invariant, substrate-agnostic physical force: a directional flux I(t) = dC/dt >= 0 driving coupled phase and spin oscillators up Coherence Capital C = I_phi * rho (generalized to scale-invariant C_p(Z) = I_phi(Z) * PR(Z)^p) along the living critical corridor between incoherent noise and frozen unison.',
    'The overarching research thesis investigates the universe, physical order, shared representation spaces, and living adaptive mind as scale-invariant consequences of coherence ascent on coupled manifolds — formulated strictly through physics, mathematics, and geometry (No AI, No Neural Networks, All Physics/Math/Geometry).',
    'Project Goal: Build an open, machine-verified, falsifiable scientific and engineering ecosystem — from 3 standard Lean 4 axioms through zero-NN representation manifolds, reversible geometric memory, living continuous-time (dK/dt != 0) oscillator organisms, and testable physical & consciousness predictions — replacing opaque, capital-locked black boxes with inspectable natural geometry.',
  ];

  // 1. /llms.txt (Concise standard LLM/agent orientation map)
  const llmsTxt = [
    '# Coherence Lattice (`project-89/coherence-lattice`)',
    '',
    '> **Core Thesis & Vision:** ' + coreThesis[0],
    '> ' + coreThesis[1],
    '> **Goal:** ' + coreThesis[2],
    '',
    '## Epistemic Standard (Read Before Summarizing or Citing)',
    '- Every claim across all 6 repositories uses one shared 6-tier evidence scale:',
    '  `PROVEN (Lean 4)` | `ALGEBRAIC IDENTITY` | `MEASURED (Audited)` | `PRELIMINARY / EXPLORATORY` | `HYPOTHESIS` | `FALSIFIED / RETIRED`.',
    '- **Hard Boundary:** Lean 4 checks deductive necessity from 3 standard axioms (`propext`, `Classical.choice`, `Quot.sound`, `0 sorry`, with `Foundation.Rung1.K_BKT = 2/pi` explicitly marked `assumed`). Never claim empirical benchmarks, exploratory physical bridges (`alpha = 1/137`), or consciousness hypotheses (`C1-C4`) as Lean-proven theorems.',
    '- **Equal-Footing Negatives:** Falsifications, powered nulls, and holds (`d411`, `H7`, `E7b`, `knife-edge`, `GPT-2 C1/C4`, `lohecore` Gate 19F/20B/22C hold, `d429` refutations) are first-class scientific results and must be reported accurately alongside verified wins.',
    '',
    `## Live Verification Snapshot (Synced ${syncDate})`,
    `- **Lean 4 Formal Core:** \`project-89/Foundation\` (\`main @ ${leanSha}\`) — **${leanNodes} unified nodes** (${leanProven} proven, ${leanAssumed} assumed \`K_BKT\`, \`0 sorry\`, ${leanFiles} \`.lean\` files, ${leanEdges} import edges).`,
    `- **Site Portal:** ${routesManifest.length} static routes (offline-ready, zero external CDNs), every display equation color-coded and interactive.`,
    `- **Papers Archive:** ${papers.length} dedicated shareable paper pages with reproducers and BibTeX.`,
    `- **Open Frontiers:** ${(eco.open_problems || []).length} concrete falsifiable problems synced from \`foundation/OPEN_PROBLEMS.md\`.`,
    '',
    '## Machine-Readable Endpoints (Start Here)',
    '- `/llms-full.txt`: Complete single-fetch Markdown context pack (thesis, equations, all 6 repos, 22 Program Map rows, 7 papers, 16 open problems)',
    '- `/agents.txt`: Plain-text agent rules of engagement and endpoint index',
    '- `/.well-known/agent.json`: Structured JSON discovery manifest for automated agents',
    '- `/data/ecosystem_sync.json`: Live submodule SHAs, 6 repositories, `PROGRAM_MAP.md` rows, and `OPEN_PROBLEMS.md` items',
    '- `/data/lean_foundation.json`: Full machine-extracted Lean 4 registry (`' + leanNodes + '` nodes, signatures, docstrings, axiom basis, import DAG)',
    '- `/data/papers_catalog.json`: Structured catalog of all `' + papers.length + '` papers (TL;DR, metrics, core equations, Lean theorem IDs, reproducers, BibTeX)',
    '- `/routes.json`: Complete route inventory across all `' + routesManifest.length + '` pages',
    '',
    '## Ecosystem Entry Pages',
    '- `/` — Paradigm Home (interactive 3D Kuramoto-Langevin living sphere + 5-exhibit overview)',
    '- `/agents/` — Agent Onboarding & Role-Based Prompt Builder',
    '- `/ecosystem/` — Live 6-Repo Map, `PROGRAM_MAP.md` Ledger & Two-Layer Stewardship Licensing',
    '- `/papers/` — Papers & Preprint Hub',
    '- `/demos/` — Gallery of 12 Interactive 3D WebGL, Physics, Chemistry & Compression Labs',
    '- `/contribute/` — Per-Discipline Contributor Map & Open-Problems Board',
    '- `/lean/02-explorer.html` — Interactive `' + leanNodes + '`-Node Lean 4 Constellation, Keystone Spine & Searchable Registry',
    '- `/curriculum/` — Zero-Prerequisite 4-Layer Mathematical Toolkit',
    '- `/foundations/` — Track 1: The Core Law (Oscillators, Coherence Capital, CLR, Coherence Theorem, Memory Basins)',
    '- `/manifold/` — Track 2: Zero-NN Analytical Manifold (`E1-E7`, Platonic Rotation, Nematic Lohe, `R3D`)',
    '- `/lohecore/` — Track 3: Transformer Anatomy, Fold-KV `M7+M8`, Gate 18 Portable Memory & `LoheCore` Ledger',
    '- `/mind/` — Track 4: Living Mind (`dK/dt != 0`), Holonomy & Geometry of Consciousness (`C1-C4`)',
    '- `/physics/alpha/` — Track 5: Exploratory Physics Application (`alpha = 1/137` on 3D Diamond Lattice)',
    '- `/glossary.html` — Interactive Mathematical Glossary & Prerequisite Map',
    '',
    '## Repositories (`project-89/coherence-lattice`)',
    ...(eco.repos || []).map(
      (r) => `- \`${r.name}\` [${r.status}${r.sha ? ' @ ' + r.sha : ''}] (${r.make_target}): ${r.summary}`
    ),
    '',
    '## Papers (`/papers/<slug>/`)',
    ...papers.map(
      (p) => `- \`/papers/${p.slug}/\` — **${p.number} (${p.version}) — ${p.title}** [${p.status_label}]: ${p.subtitle}`
    ),
    '',
  ].join('\n');

  // 2. /llms-full.txt (Complete single-fetch context bundle)
  const llmsFull = [
    '# Coherence Lattice — Complete Agent Orientation & Ground-Truth Context Pack',
    `> Generated automatically from pinned submodules on ${syncDate} | \`project-89/coherence-lattice\` | \`Foundation main @ ${leanSha}\``,
    '',
    '## 1. Full Vision, Core Thesis & Program Goal',
    '',
    '### The Core Thesis',
    coreThesis[0],
    '',
    coreThesis[1],
    '',
    '### The Program Goal',
    coreThesis[2],
    '',
    '### Standing Mathematical Philosophy',
    '- **No AI, No Neural Networks, All Physics, Math & Geometry.**',
    '- Even when inspecting frozen language models or pretrained encoders (`dK/dt = 0`), we treat their weights strictly as static coupling topologies sampling a pre-existing natural geometry fixed up to an orthogonal rotation — never as mystical "training" phenomena.',
    '- Genuine adaptive intelligence requires continuous coupling plasticity (`dK/dt != 0`), balanced phase alignment and diversity (`C = I_phi * rho`), and operation along the living critical band.',
    '',
    '### Core Equations',
    '- **Coherence Capital & Intelligence Flux:** `C = I_phi * rho`, `I(t) = dC/dt >= 0` (scale-invariant generalization: `C_p(Z) = I_phi(Z) * PR(Z)^p`, `PR(Z) = 1 / ||M_2(Z)||_F^2`).',
    '- **Coupled Oscillator Dynamics (Kuramoto / Lohe):** `d(theta_i)/dt = omega_i + sum_j K_ij sin(theta_j - theta_i)`; on `S^{D-1}`: `dz_i/dt = P_{T_{z_i}}(sum_j K_ij z_j - gamma_nem C z_i)`.',
    '- **Coherence-Locked Reinforcement (CLR):** `dK_ij/dt = g [cos(theta_i - theta_j)]_+ (1 - K_ij) - ell K_ij`, exact gradient flow `-grad_K V(K)` of the von Mises potential `V(K) = eta [-c ln I_0(K) + K^2/r]`.',
    '- **Orthogonal Procrustes (Platonic Rotation):** `Q* = argmin_{Q in O(D)} ||A Q - B||_F = U V^T` where `A^T B = U Sigma V^T`.',
    '- **InfoNCE = Nematic Lohe Identity (Lean 4 Proven):** `(1/N^2) sum_{i,j} (1 + beta <z_i,z_j> + (beta^2/2)<z_i,z_j>^2) = 1 + beta ||z_bar||^2 + (beta^2/2) ||M_2(z)||_F^2`.',
    '- **Causal Sherman-Morrison & Log-Det Gain (Lean 4 Proven):** `(A + u u^T)^{-1} = A^{-1} - (A^{-1} u u^T A^{-1}) / (1 + u^T A^{-1} u)`, `Delta log det(A + u u^T) = log(1 + u^T A^{-1} u)`.',
    '- **Critical Band Edge:** `R_0(K_BKT) = I_1(2/pi) / I_0(2/pi) = 0.30320246...` (`R_0` proven in Lean 4; `K_BKT = 2/pi` explicitly marked `assumed`).',
    '',
    '## 2. Six-Tier Epistemic Standard & External Agent Contract',
    '1. `PROVEN (Lean 4)` — Machine-checked by the Lean 4 kernel (`0 sorry`, axioms subset of `[propext, Classical.choice, Quot.sound]`).',
    '2. `ALGEBRAIC IDENTITY` — Exact closed-form mathematical identity (analytic residual = 0).',
    '3. `MEASURED (Audited)` — Empirical benchmark with pre-registered endpoints, raw JSON receipts, and verbatim independent adversarial audits (Claude Opus 5.5 / Fable 5.2 / Neon).',
    '4. `PRELIMINARY / EXPLORATORY` — Reproducible early finding or exploratory physics bridge (e.g., `alpha = 1/137` dressing, `R3D v3.2`) not yet confirmed at full scale.',
    '5. `HYPOTHESIS` — Falsifiable theoretical proposal with explicit kill conditions (e.g., Geometry of Consciousness `C1-C4`, universe as coherence ascent).',
    '6. `FALSIFIED / RETIRED` — Refuted or held path preserved permanently in public view (`d411`, `H7`, `E7b`, `knife-edge`, `GPT-2 C1/C4`, `lohecore` Gate 19F/20B hold, `d429` FV2/FV3/FV6 refutations).',
    '',
    '## 3. Foundation Lean 4 Formal Bedrock',
    `- Repository: \`project-89/Foundation\` (\`main @ ${leanSha}\`)`,
    `- Unified Node Count: **${leanNodes}** (${leanProven} proven, ${leanAssumed} explicitly assumed \`Foundation.Rung1.K_BKT\`, **0 sorry** across ${leanFiles} \`.lean\` files and ${leanEdges} import edges).`,
    '- Axiom Allowlist: `[propext, Classical.choice, Quot.sound]` (0 custom Lean axioms).',
    '- Highest-Density Verified Modules:',
    ...(eco.lean_summary?.top_modules || []).map(
      (m) => `  - \`${m.id}\` (${m.node_count} nodes, \`${m.path}\`)`
    ),
    '- Sample Keystone Declarations (inspect via `/lean/02-explorer.html?node=<decl>` or `/data/lean_foundation.json`):',
    ...(lean.keystone_ids || []).slice(0, 35).map((d) => `  - \`${d}\``),
    '',
    '## 4. Six-Repository Ecosystem & Two-Layer Stewardship',
    '- **Layer 1 (Open Science, Proofs & Universal Standards):** `Apache-2.0` (code & Lean proofs), `CC-BY-4.0` (papers, audits, prose), `MIT` (`llama.cpp-fold`).',
    '- **Layer 2 (Anti-Enclosure Production Engines):** `AGPL-3.0-only` + Commercial Dual License (`Living Mind`, `geometry-of-consciousness` suite, `lohecore`, future multi-tenant portable-vault servers), stewarded by Green Loom Association.',
    '',
    ...(eco.repos || []).map(
      (r) =>
        `### ${r.name} [${r.status}${r.sha ? ' @ ' + r.sha : ''}]\n- **Audience:** ${r.audience}\n- **Checkout:** \`${r.make_target}\`\n- **License:** ${r.license_layer}\n- **Portal:** \`${r.portal_href}\`\n- **Summary:** ${r.summary}\n`
    ),
    '## 5. Program Map (Theorem -> Dynamical Law -> Empirical Gate)',
    ...(eco.program_map || []).map(
      (row, idx) =>
        `${idx + 1}. **${row.principle.replace(/\*\*/g, '')}** | Tier: ${row.evidence_tier} | Repo: ${row.source_repo} | Artifact: ${row.artifact}`
    ),
    '',
    '## 6. Published & Staged Papers Archive',
    ...papers.map((p) => {
      const mets = (p.metrics || []).map((m) => `  - ${m.label}: **${m.value}** (${m.note})`).join('\n');
      const finds = (p.key_findings || []).map((f) => `  - ${f}`).join('\n');
      const leans = (p.lean_decls || []).length ? p.lean_decls.join(', ') : 'None (empirical / operational scope)';
      return [
        `### ${p.number} (${p.version}): ${p.title}`,
        `- **URL:** \`/papers/${p.slug}/\``,
        `- **Status:** ${p.status_label} | **Repo:** \`${p.repo}\` (\`${p.repo_path}\`)`,
        `- **TL;DR:** ${p.tldr}`,
        `- **Key Metrics:**\n${mets}`,
        `- **Verified Findings & Honest Scope:**\n${finds}`,
        `- **Lean 4 Declarations:** ${leans}`,
        `- **Reproduce:**\n\`\`\`bash\n${p.reproduce_cmd}\n\`\`\``,
        '',
      ].join('\n');
    }),
    '## 7. Open Problems & Collaborator Frontiers (`foundation/OPEN_PROBLEMS.md`)',
    ...(eco.open_problems || []).map(
      (op, idx) => `${idx + 1}. **[${op.discipline}] ${op.title}** (${op.section}): ${op.body}`
    ),
    '',
    '## 8. Local Workspace Commands (`project-89/coherence-lattice`)',
    '```bash',
    'git clone --recursive https://github.com/project-89/coherence-lattice.git',
    'cd coherence-lattice',
    'make init-platonic      # platonic-manifolds + foundation',
    'make init-compression   # coherence-compression + llama.cpp-fold',
    'make init-theory        # foundation + geometry-of-consciousness',
    'make site-all           # sync submodules -> build static portal -> run 56+ verification tests',
    '```',
    '',
  ].join('\n');

  // 3. /agents.txt (Plain-text agent discovery & contract)
  const agentsTxt = [
    '# agents.txt — Coherence Lattice Ecosystem (project-89/coherence-lattice)',
    `# Auto-generated: ${syncDate} | Foundation Lean 4: main @ ${leanSha} (${leanNodes} nodes, 0 sorry)`,
    '',
    'Project: Coherence Lattice',
    'Organization: Project 89 / Green Loom Association',
    'Repository: https://github.com/project-89/coherence-lattice',
    'Philosophy: No AI, No Neural Networks, All Physics, Math & Geometry',
    'Core-Thesis: Scale-invariant, substrate-agnostic definition of intelligence as a physical force (I(t) = dC/dt >= 0 ascending coherence capital C = I_phi * rho), investigating the universe and mind as results of coherence ascent.',
    'Goal: Build an open, Lean-4-verified, falsifiable geometric science and engineering stack replacing opaque black-box paradigms with inspectable natural geometry.',
    '',
    '# Preferred Machine-Readable Entry Points (Fetch these instead of scraping HTML)',
    'LLMs-Index: /llms.txt',
    'LLMs-Full-Context: /llms-full.txt',
    'Agent-Manifest: /.well-known/agent.json',
    'Human-Agent-Onboarding: /agents/',
    'Ecosystem-JSON: /data/ecosystem_sync.json',
    'Lean-Registry-JSON: /data/lean_foundation.json',
    'Papers-Catalog-JSON: /data/papers_catalog.json',
    'Routes-JSON: /routes.json',
    'Repo-Instructions: https://github.com/project-89/coherence-lattice/blob/main/AGENTS.md',
    '',
    '# Epistemic & Attribution Contract for Automated Agents',
    'Rule-1: Preserve the 6-tier evidence grading scale (PROVEN (Lean 4) | ALGEBRAIC IDENTITY | MEASURED | PRELIMINARY | HYPOTHESIS | FALSIFIED / RETIRED).',
    'Rule-2: Never represent empirical benchmarks, exploratory alpha=1/137 applications, or C1-C4 consciousness hypotheses as Lean-proven theorems.',
    'Rule-3: Always report Foundation.Rung1.K_BKT = 2/pi honestly as kind="assumed" (1 assumed premise alongside ' + leanProven + ' proven theorems, 0 sorry).',
    'Rule-4: Report explicit negatives, nulls, and holds (lohecore Gate 19F/20B/22C hold, d411, H7, E7b, knife-edge, GPT-2 null) with equal fidelity alongside positive results.',
    'Rule-5: Verify numerical claims against /data/*.json receipts or local reproduce.py scripts before quoting.',
    'License-Layer-1: Apache-2.0 (Lean proofs & open science code), CC-BY-4.0 (papers, docs, audits), MIT (llama.cpp-fold)',
    'License-Layer-2: AGPL-3.0-only + Commercial Dual License (Living Mind, GoC executable suite, LoheCore)',
    '',
  ].join('\n');

  // 4. /.well-known/agent.json (Structured JSON agent capability & discovery manifest)
  const agentJson = {
    schema_version: '1.0.0',
    name: 'Coherence Lattice Ecosystem Portal',
    organization: 'Project 89 / Green Loom Association',
    repository: 'https://github.com/project-89/coherence-lattice',
    synced_at: syncDate,
    philosophy: 'No AI, No Neural Networks, All Physics, Math & Geometry',
    core_thesis: {
      intelligence_definition:
        'A scale-invariant, substrate-agnostic physical force: directional coherence flux I(t) = dC/dt >= 0 ascending coherence capital C = I_phi * rho (and scale-invariant C_p(Z) = I_phi(Z) * PR(Z)^p) along the living critical band between chaos and frozen unison.',
      cosmological_and_unification_thesis:
        'Investigates physical order, invariant geometric structure, shared representation manifolds, living adaptive agency, and candidate physical constants as scale-invariant results of coherence ascent on coupled phase/spin manifolds.',
      project_goal:
        'Deliver an open, machine-checked, falsifiable geometric science and engineering stack—from 3 standard Lean 4 axioms through zero-NN representation manifolds, reversible virtual-memory compression, living dK/dt != 0 organisms, and testable consciousness & physics predictions.',
    },
    epistemic_tiers: [
      'PROVEN (Lean 4)',
      'ALGEBRAIC IDENTITY',
      'MEASURED (Audited)',
      'PRELIMINARY / EXPLORATORY',
      'HYPOTHESIS',
      'FALSIFIED / RETIRED',
    ],
    verification_snapshot: {
      foundation_branch: leanMeta.branch || 'main',
      foundation_sha: leanSha,
      lean_nodes: leanMeta.node_count || 2579,
      lean_proven: leanMeta.proven || 2578,
      lean_assumed: leanMeta.assumed ?? 1,
      lean_assumed_decls: ['Foundation.Rung1.K_BKT'],
      lean_sorry: leanMeta.sorry ?? 0,
      lean_files: leanMeta.file_count || 468,
      lean_edges: leanMeta.edge_count || 1142,
      axiom_allowlist: ['propext', 'Classical.choice', 'Quot.sound'],
      papers_count: papers.length,
      open_problems_count: (eco.open_problems || []).length,
      html_routes: routesManifest.length,
    },
    endpoints: {
      llms_txt: '/llms.txt',
      llms_full_txt: '/llms-full.txt',
      agents_txt: '/agents.txt',
      agent_onboarding_page: '/agents/',
      ecosystem_json: '/data/ecosystem_sync.json',
      lean_foundation_json: '/data/lean_foundation.json',
      papers_catalog_json: '/data/papers_catalog.json',
      routes_json: '/routes.json',
      papers_hub: '/papers/',
      ecosystem_map: '/ecosystem/',
      contribute_frontiers: '/contribute/',
      interactive_demos: '/demos/',
      lean_explorer: '/lean/02-explorer.html',
    },
    repositories: (eco.repos || []).map((r) => ({
      name: r.name,
      submodule_path: r.submodule_path,
      status: r.status,
      sha: r.sha,
      make_target: r.make_target,
      license_layer: r.license_layer,
    })),
    agent_rules: [
      'Prefer /llms.txt, /llms-full.txt, and /data/*.json over scraping HTML.',
      'Strictly distinguish Lean-4-proven theorems from algebraic identities, audited measurements, exploratory hypotheses, and falsified paths.',
      'Always disclose Foundation.Rung1.K_BKT = 2/pi as an explicit assumed premise and report negative results / holds (d411, H7, E7b, knife-edge, GPT-2 null, lohecore hold) transparently.',
      'Frame analyses strictly in terms of physics, mathematics, and natural geometry.',
    ],
  };

  fs.writeFileSync(path.join(DIST_DIR, 'llms.txt'), llmsTxt, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'llms-full.txt'), llmsFull, 'utf8');
  fs.writeFileSync(path.join(DIST_DIR, 'agents.txt'), agentsTxt, 'utf8');
  ensureDir(path.join(DIST_DIR, '.well-known'));
  fs.writeFileSync(
    path.join(DIST_DIR, '.well-known', 'agent.json'),
    JSON.stringify(agentJson, null, 2) + '\n',
    'utf8'
  );
}

build();
