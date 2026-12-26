/**
 * Interactive Foundation Lean 4 Three-View Explorer
 * Hydrates directly from ${window.__COH_ROOT__ || '.'}/data/lean_foundation.json
 *   - Story-First Proof Spine ("From 3 Standard Axioms to a Living Mind")
 *   - View A (dag): Architectural Blueprint Module Constellation (hiding 0-node/infra Meta plumbing by default)
 *   - View B (keystone): Dynamic Keystone Paradigm Spine Subgraph
 *   - View C (registry): Searchable & filterable Unified Registry (all verified nodes across all .lean files)
 * Supports deep-linking via ?node=<decl> or #node=<decl>.
 */

import { palette, renderMath, wireEquation, getTheme, refreshPaletteCache } from '../common.js';
import {
  STORY_STAGES,
  getTheoremEnrichment,
  escapeHtml,
  cleanDocProse,
  highlightLeanCode,
} from './theorems_meta.js';

const resolveUrl = (href) => {
  const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '.';
  if (!href || href === '/') return `${root}/index.html`;
  return href.startsWith('/') ? `${root}${href}` : href;
};

function breakLeanIdent(str) {
  return escapeHtml(str).replaceAll('.', '.<wbr>');
}

function leanObsPalette() {
  refreshPaletteCache();
  const dark = getTheme() !== 'light';
  const P = palette;
  return {
    dark,
    bg: P.bg,
    surface: P.surface || P.bgSoft,
    pillBg: P.surface || P.bgSoft,
    pillSelBg: P.surfaceWell || P.bgSoft,
    rule: P.rule,
    ruleStrong: P.ruleStrong || P.axis,
    gold: P.brass || P.gold,
    goldBright: P.seriesA || P.brass || P.gold,
    cyan: P.seriesB || P.accent,
    violet: P.purple,
    emerald: P.green,
    amber: P.seriesA || P.orange,
    text: P.text,
    textSoft: P.textSoft,
    textFaint: P.textFaint,
    grid: dark ? 'rgba(133, 145, 160, 0.14)' : 'rgba(23, 27, 32, 0.08)',
    edgeBase: dark ? 'rgba(133, 145, 160, 0.30)' : 'rgba(23, 27, 32, 0.24)',
  };
}

function appendBlueprintSvgDefs(svg, width, height, prefix, obs) {
  const defs = svgEl('defs');

  // Subtle architectural monograph drafting grid (zero fake sci-fi stars, zero neon blur filters!)
  const pat = svgEl('pattern', {
    id: `${prefix}-grid`,
    width: 32,
    height: 32,
    patternUnits: 'userSpaceOnUse',
  });
  pat.appendChild(
    svgEl('path', {
      d: 'M 32 0 L 0 0 0 32',
      fill: 'none',
      stroke: obs.grid,
      'stroke-width': 0.75,
    })
  );
  defs.appendChild(pat);

  const spineGrad = svgEl('linearGradient', {
    id: `${prefix}-spine-grad`,
    x1: '0%',
    y1: '0%',
    x2: '100%',
    y2: '100%',
  });
  spineGrad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': obs.gold }));
  spineGrad.appendChild(svgEl('stop', { offset: '55%', 'stop-color': obs.cyan }));
  spineGrad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': obs.emerald }));
  defs.appendChild(spineGrad);

  svg.appendChild(defs);

  // Clean theme-native architectural blueprint plate
  svg.appendChild(
    svgEl('rect', {
      x: 0,
      y: 0,
      width,
      height,
      fill: obs.bg,
      rx: 4,
    })
  );
  svg.appendChild(
    svgEl('rect', {
      x: 0,
      y: 0,
      width,
      height,
      fill: `url(#${prefix}-grid)`,
      rx: 4,
      'pointer-events': 'none',
    })
  );
}

function smartShortName(name, maxLen = 32) {
  const s = String(name ?? '');
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen - 1) + '…';
}

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v != null) el.setAttribute(k, String(v));
  }
  if (text != null) el.textContent = text;
  return el;
}

function getRequestedDecl() {
  if (typeof window === 'undefined') return '';
  const search = window.location?.search || '';
  if (search) {
    const p = new URLSearchParams(search).get('node');
    if (p && p.trim()) return p.trim();
  }
  const hash = window.location?.hash || '';
  if (hash.startsWith('#node=')) {
    try {
      return decodeURIComponent(hash.slice(6)).trim();
    } catch {
      return hash.slice(6).trim();
    }
  }
  return '';
}

function injectScopedStyles() {
  if (typeof document === 'undefined' || document.getElementById('lean-explorer-dynamic-css')) return;
  const st = document.createElement('style');
  st.id = 'lean-explorer-dynamic-css';
  st.textContent = `
    .axiom-banner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px 20px;
      padding: 16px 20px;
      margin: 1.2em 0 1.6em;
      background: var(--surface, var(--bg-soft));
      border: 1px solid var(--rule);
      border-left: 3px solid var(--status-proven);
      border-radius: 4px;
    }
    .axiom-banner-main {
      flex: 1 1 360px;
      min-width: 0;
    }
    .axiom-banner-title {
      font-size: 1.02em;
      font-weight: 600;
      color: var(--text);
      margin-bottom: 4px;
    }
    .axiom-banner-sub {
      font-size: 0.88em;
      color: var(--text-soft);
      line-height: 1.48;
    }
    .axiom-banner-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 12px;
      align-items: center;
    }
    .story-spine {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 15.5rem), 1fr));
      gap: 1px;
      background: var(--rule);
      border: 1px solid var(--rule);
      border-radius: 3px;
      margin: 1.1em 0 1.6em;
      overflow: hidden;
    }
    .story-stage-card {
      text-align: left;
      display: flex;
      flex-direction: column;
      gap: 5px;
      padding: 13px 15px;
      background: var(--surface, var(--bg-soft));
      border: none;
      border-radius: 0;
      cursor: pointer;
      transition: background 0.14s ease, box-shadow 0.14s ease;
      color: var(--text);
    }
    .story-stage-card:hover {
      background: var(--surface-well, var(--bg));
    }
    .story-stage-card.active {
      box-shadow: inset 3px 0 0 var(--brass, var(--accent));
      background: var(--bg);
    }
    .story-stage-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      width: 100%;
    }
    .story-stage-step {
      font-family: var(--font-mono);
      font-size: 0.7em;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--brass, var(--accent));
    }
    .story-stage-stat {
      font-family: var(--font-mono);
      font-size: 0.7em;
      color: var(--text-faint);
    }
    .story-stage-title {
      font-weight: 600;
      font-size: 0.94em;
      line-height: 1.28;
    }
    .story-stage-desc {
      font-size: 0.8em;
      color: var(--text-soft);
      line-height: 1.42;
    }
    .lean-dag-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px 16px;
      padding: 12px 14px;
      background: var(--surface, var(--bg-soft));
      border: 1px solid var(--rule);
      border-radius: 4px;
      margin: 12px 0 10px;
      font-size: 0.88em;
    }
    .lean-dag-stage {
      position: relative;
      background: var(--bg);
      border: 1px solid var(--rule);
      border-radius: 4px;
      overflow: hidden;
      margin: 10px 0 14px;
      touch-action: none;
      cursor: grab;
    }
    .lean-dag-stage:active { cursor: grabbing; }
    .lean-dag-stage svg {
      width: 100%;
      height: auto;
      display: block;
      user-select: none;
    }
    @media (max-width: 680px) {
      .lean-dag-stage {
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        touch-action: pan-x pan-y;
      }
      .lean-dag-stage svg {
        min-width: 1040px;
        width: 1040px;
      }
    }
    .lean-stage-hint {
      display: block;
      text-align: right;
      font-family: var(--font-mono);
      font-size: 0.72em;
      color: var(--text-faint);
      background: var(--surface, var(--bg-soft));
      border-top: 1px solid var(--rule);
      padding: 5px 12px;
      pointer-events: none;
    }
    .lean-inspector-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 12px;
      margin-top: 10px;
    }
    .lean-inspector-section {
      padding: 11px 14px;
      background: var(--bg);
      border: 1px solid var(--rule);
      border-radius: 4px;
    }
    .lean-inspector-label {
      font-family: var(--font-mono);
      font-size: 0.7em;
      text-transform: uppercase;
      letter-spacing: 0.09em;
      color: var(--text-faint);
      margin-bottom: 5px;
    }
    .lean-code {
      margin: 0;
      padding: 10px 12px;
      background: var(--surface-well, var(--bg-soft));
      border: 1px solid var(--rule);
      border-radius: 4px;
      font-family: var(--font-mono);
      font-size: 0.82em;
      line-height: 1.48;
      overflow-x: auto;
      white-space: pre-wrap;
      word-break: break-word;
      color: var(--text);
    }
    .lean-code code {
      background: transparent;
      padding: 0;
      font-size: 1em;
    }
    .lean-kw { color: var(--lean-kw, var(--c-purple)); font-weight: 600; }
    .lean-ty { color: var(--lean-ty, var(--accent)); }
    .lean-cm { color: var(--lean-cm, var(--text-faint)); font-style: italic; }
    .lean-sym { color: var(--lean-sym, var(--brass, var(--c-orange))); }
    .lean-axiom-badge {
      display: inline-flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      font-family: var(--font-mono);
      font-size: 0.76em;
      padding: 4px 10px;
      border-radius: 3px;
      background: var(--surface-well, var(--bg-soft));
      border: 1px solid var(--rule-strong, var(--rule));
      color: var(--status-proven);
    }
    .lean-axiom-badge.assumed {
      color: var(--status-preliminary);
    }
    .lean-exhibit-links {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    .lean-exhibit-link {
      font-family: var(--font-mono);
      font-size: 0.78em;
      padding: 4px 10px;
      border-radius: 3px;
      background: var(--surface, var(--bg-soft));
      border: 1px solid var(--rule);
      color: var(--accent);
      text-decoration: none;
    }
    .lean-exhibit-link:hover {
      border-color: var(--accent);
      background: var(--surface-well, var(--highlight));
    }
    #lean-registry-table {
      width: 100%;
      table-layout: fixed;
      min-width: 720px;
      border-collapse: collapse;
    }
    #lean-registry-table th,
    #lean-registry-table td {
      padding: 10px 10px;
      vertical-align: top;
      overflow-wrap: break-word;
      word-break: normal;
    }
    #lean-registry-table th:nth-child(1),
    #lean-registry-table td:nth-child(1) { width: 33%; }
    #lean-registry-table td:nth-child(1) code { overflow-wrap: anywhere; }
    #lean-registry-table th:nth-child(2),
    #lean-registry-table td:nth-child(2) { width: 8%; white-space: nowrap; }
    #lean-registry-table th:nth-child(3),
    #lean-registry-table td:nth-child(3) { width: 9%; white-space: nowrap; }
    #lean-registry-table th:nth-child(4),
    #lean-registry-table td:nth-child(4) { width: 11%; }
    #lean-registry-table th:nth-child(5),
    #lean-registry-table td:nth-child(5) { width: 18%; }
    #lean-registry-table th:nth-child(6),
    #lean-registry-table td:nth-child(6) { width: 21%; }
    #lean-registry-table td:nth-child(6) code { overflow-wrap: anywhere; }
    tr.lean-row-selected {
      background: var(--surface-well, var(--highlight));
      box-shadow: inset 3px 0 0 var(--brass, var(--accent));
    }
    .lean-dep-list {
      margin-top: 8px;
      font-size: 0.84em;
      color: var(--text-soft);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .lean-insp-actions {
      margin-top: 10px;
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
    }
    /* Zero-flicker SVG class transitions */
    .lean-svg-node { cursor: pointer; transition: opacity 0.14s ease; }
    .lean-svg-node.is-dim { opacity: 0.28; }
    .lean-svg-edge { transition: opacity 0.14s ease, stroke-width 0.14s ease; pointer-events: none; }
    .lean-svg-edge.is-dim { opacity: 0.08 !important; }
    .lean-svg-edge.is-hi { opacity: 0.92 !important; stroke-width: 2.2 !important; }
    .lean-spine-arc { transition: opacity 0.14s ease; pointer-events: none; }
    .lean-spine-arc.is-dim { opacity: 0.32 !important; }
  `;
  document.head?.appendChild(st);
}

function sourceUrl(n, meta) {
  const sha = n?.frontier_only ? meta.frontier_sha : meta.sha;
  if (!n?.source_file || !/^[a-f0-9]{40}$/.test(sha)) return '';
  return `https://github.com/project-89/Foundation/blob/${sha}/${n.source_file}${n.source_line ? '#L' + n.source_line : ''}`;
}

let sourceIndex;

function wireSourceReader(reader, n, meta) {
  if (!reader) return;
  const revision = n.frontier_only ? meta.frontier_sha : meta.sha;
  const raw = `https://raw.githubusercontent.com/project-89/Foundation/${revision}/${n.source_file}`;
  const textLink = reader.querySelector('[data-module-text]');
  const status = reader.querySelector('[data-source-status]');
  const copyStatus = reader.querySelector('[data-brief-status]');
  const brief = reader.querySelector('textarea');
  const line = n.source_line;
  const proof = n.kind === 'proven' && n.decl_kind === 'theorem';
  textLink.href = raw;

  reader.querySelector('[data-copy-brief]').addEventListener('click', async () => {
    brief.value = [
      `Help me read ${n.decl} in Foundation. The registry lists it as ${n.kind} (${n.decl_kind}).`,
      `Open ${textLink.href} at line ${line}. ${textLink.href !== raw ? 'Alternate text at ' + raw + '. ' : ''}Cite ${sourceUrl(n, meta)}.`,
      `First check the name and read the surrounding definitions. ${proof
        ? 'Explain the hypotheses, conclusion and key proof step with a concrete example.'
        : 'Explain the definition, where it enters as a premise and what still needs justification.'}`,
      'Cite the lines you use. Separate module imports from dependencies of the declaration. Say what would require an experiment or a separate check of the implementation. If you cannot access the source, say so.',
    ].join('\n');
    window.posthog?.capture('agent_brief_copied', { source: 'lean_explorer', declaration_kind: n.kind });
    try {
      await navigator.clipboard.writeText(brief.value);
      copyStatus.textContent = 'Brief copied';
    } catch {
      brief.hidden = false;
      brief.select();
      copyStatus.textContent = 'Select and copy the brief below.';
    }
  });

  // Wait for an explicit request. A registry-only build keeps the two pinned
  // links and never initiates a cross-origin request on the reader's behalf.
  reader.addEventListener('toggle', async () => {
    if (!reader.open || reader.dataset.loaded) return;
    reader.dataset.loaded = 'true';
    try {
      sourceIndex ??= fetch(resolveUrl('/data/lean_sources.json')).then(r => r.json())
        .catch(error => { sourceIndex = null; throw error; });
      const index = await sourceIndex;
      const entry = index.declarations[n.decl];
      const m = index.modules[entry?.module];
      if (!m?.local_url || m.revision !== revision || m.file !== n.source_file || entry.line !== line) {
        status.textContent = 'This edition links directly to Foundation. Open the pinned file below to read the source.';
        return;
      }
      const url = resolveUrl(m.local_url);
      const response = await fetch(url);
      if (!response.ok) throw new Error('Source unavailable');
      const lines = (await response.text()).split(/\r?\n/);
      const start = line - 1;
      if (!lines[start]?.includes(n.decl.split('.').at(-1))) throw new Error('Source line mismatch');
      const license = index.licenses[revision];
      const credit = reader.querySelector('[data-source-credit]');
      credit.textContent = license.attribution + ' ';
      const link = document.createElement('a');
      link.href = resolveUrl(license.url);
      link.textContent = license.spdx;
      credit.append(link);
      textLink.href = url;

      // A window into the actual file, without guessing where a proof ends.
      const pre = reader.querySelector('pre');
      const more = reader.querySelector('[data-more-lines]');
      const nextParagraph = lines.slice(start + 1, start + 32).findIndex(s => !s.trim());
      let end = nextParagraph < 0 ? Math.min(start + 32, lines.length) : line + nextParagraph;
      const hint = reader.querySelector('[data-reading-hint]');
      hint.hidden = !proof || !lines.slice(start, end).join('\n').includes(':= by');
      const show = () => {
        status.textContent = `Lines ${line}–${end} of the module. Nearby declarations may appear here.`;
        pre.querySelector('code').innerHTML = highlightLeanCode(lines.slice(start, end).join('\n'));
        pre.hidden = false;
        more.hidden = end >= lines.length;
      };
      more.addEventListener('click', () => {
        end = Math.min(end + 48, lines.length);
        show();
        pre.focus({ preventScroll: true });
      });
      show();
    } catch {
      status.textContent = 'The local source could not be loaded. Follow the pinned links below or reopen to retry.';
      delete reader.dataset.loaded;
    }
  });
}

function renderRichInspector(container, n, { meta, outEdges, inEdges, onOpenRegistry, onCopyLink, onClear }) {
  if (!container || !n) return;
  const isAssumed = n.kind === 'assumed';
  const enrich = getTheoremEnrichment(n);
  const outs = outEdges.get(n.module) || [];
  const ins = inEdges.get(n.module) || [];
  const proseHtml = enrich.plainHtml
    ? `${escapeHtml(enrich.plainHtml)}${n.doc_comment ? `<details class="math-expander" style="margin-top:8px;"><summary>Author docstring from Lean source</summary><div style="margin-top:6px;color:var(--text-soft);">${cleanDocProse(n.doc_comment, n.title)}</div></details>` : ''}`
    : cleanDocProse(n.doc_comment, n.title);

  const axioms = (n.axiom_basis || []).length
    ? (n.axiom_basis || []).map(escapeHtml).join(' &middot; ')
    : 'none (pure definitional / kernel)';
  const sourceLoc = n.source_file
    ? `${escapeHtml(n.source_file)}${n.source_line ? `:${n.source_line}` : ''}`
    : escapeHtml(n.module || '');

  const source = sourceUrl(n, meta);
  const formatModList = (modIds) => {
    if (!modIds || modIds.length === 0) return '<em>none</em>';
    const preview = modIds.slice(0, 8).map((id) => `<code>${escapeHtml(id)}</code>`).join(', ');
    return modIds.length > 8 ? `${preview}, <em>+${modIds.length - 8} more</em>` : preview;
  };

  container.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
      <div>
        <strong><code>${escapeHtml(n.decl)}</code></strong>
        <span class="status-pill ${isAssumed ? 'preliminary' : 'proven'}">${escapeHtml(n.kind)}</span>
        <span class="status-pill identity">Rung ${n.rung}</span>
        <span class="status-pill identity">${escapeHtml(n.decl_kind || 'theorem')}</span>
        ${n.frontier_only ? '<span class="status-pill measured">frontier</span>' : '<span class="status-pill identity">canonical spine</span>'}
      </div>
      <div class="lean-axiom-badge ${isAssumed ? 'assumed' : ''}">
        ${isAssumed
          ? `ASSUMED PREMISE &middot; sorry: ${String(n.sorry)}`
          : `${axioms} &middot; 0 sorry &middot; 0 custom axioms`}
      </div>
    </div>

    <div class="lean-inspector-grid">
      <div class="lean-inspector-section">
        <div class="lean-inspector-label">In words</div>
        <div>${proseHtml || escapeHtml(n.title)}</div>
      </div>

      ${enrich.katexFormula ? `
      <div class="lean-inspector-section">
        <div class="lean-inspector-label">In symbols</div>
        <div class="lean-katex-box" style="overflow-x:auto;padding:4px 0;">$$${enrich.katexFormula}$$</div>
      </div>` : ''}

      <div class="lean-inspector-section">
        <div class="lean-inspector-label">Lean 4 statement &nbsp;&middot;&nbsp; ${source ? `<a href="${escapeHtml(source)}"><code>${sourceLoc}</code> ↗</a>` : `<code>${sourceLoc}</code>`}</div>
        ${source && n.source_line ? `
        <details class="lean-source-reader">
          <summary>Read the ${!isAssumed && n.decl_kind === 'theorem' ? 'proof' : 'definition'} in context</summary>
          <div data-reading-hint hidden>Look for <code>:= by</code>. What comes before it is the claim. What follows gives Lean the steps to check it.</div>
          <div data-source-status role="status">Opening the pinned source…</div>
          <pre class="lean-code" tabindex="0" aria-label="Lean source excerpt" hidden><code></code></pre>
          <div class="lean-insp-actions">
            <button type="button" data-more-lines hidden>Show more lines</button>
            <a data-module-text>Full module as text</a>
            <a href="${escapeHtml(source)}">Line ${n.source_line} on GitHub ↗</a>
          </div>
          <small data-source-credit></small>
          <div class="lean-insp-actions">
            <button type="button" data-copy-brief>Copy brief for my agent</button>
            <span role="status" data-brief-status></span>
          </div>
          <textarea rows="6" aria-label="Brief for your agent" readonly hidden></textarea>
        </details>` : ''}
        <pre class="lean-code"><code>${highlightLeanCode(n.signature)}</code></pre>
      </div>

      <div class="lean-inspector-section">
        <div class="lean-inspector-label">Axioms and module imports</div>
        <div style="font-size:0.86em;color:var(--text-soft);">
          Module: <code>${escapeHtml(n.module)}</code> &middot;
          Root role: <code>${escapeHtml(n.root)}</code> &middot;
          Axioms: <code>[${(n.axiom_basis || []).map(escapeHtml).join(', ')}]</code> &middot;
          <code>sorry: ${String(n.sorry)}</code>
        </div>
        <div class="lean-dep-list">
          <div>These links show which files import one another. An individual proof may use only a few of their results.</div>
          <div><strong>Module imports (${outs.length}):</strong> ${formatModList(outs)}</div>
          <div><strong>Imported by (${ins.length}):</strong> ${formatModList(ins)}</div>
        </div>
      </div>

      <div class="lean-inspector-section">
        <div class="lean-inspector-label">Explore the idea</div>
        <div class="lean-exhibit-links">
          ${enrich.exhibits
            .map((ex) => `<a class="lean-exhibit-link" href="${resolveUrl(ex.href)}">${escapeHtml(ex.label)} &rarr;</a>`)
            .join('')}
        </div>
      </div>
    </div>

    <div class="lean-insp-actions">
      ${onOpenRegistry ? '<button type="button" data-insp-registry>Open in Full Registry &rarr;</button>' : ''}
      ${onCopyLink ? '<button type="button" data-insp-copy>Copy deep link</button>' : ''}
      ${onClear ? '<button type="button" data-insp-clear>Clear selection</button>' : ''}
      <span class="readout" data-insp-status></span>
    </div>
  `;

  renderMath(container);
  wireSourceReader(container.querySelector('.lean-source-reader'), n, meta);
  const katexBox = container.querySelector('.lean-katex-box');
  if (katexBox) wireEquation(katexBox, {});

  container.querySelector('[data-insp-registry]')?.addEventListener('click', (ev) => {
    ev.preventDefault();
    onOpenRegistry?.(n);
  });
  container.querySelector('[data-insp-copy]')?.addEventListener('click', async () => {
    const status = container.querySelector('[data-insp-status]');
    const ok = await onCopyLink?.(n);
    if (status) status.textContent = ok ? 'Copied ?node= link' : `?node=${n.decl}`;
  });
  container.querySelector('[data-insp-clear]')?.addEventListener('click', () => {
    onClear?.();
  });
}

/**
 * Attach smooth pointer-drag pan + wheel zoom to an SVG viewport.
 */
function attachSvgPanZoom(svg, { baseW, getBaseH, getState, setState, onApply }) {
  let dragging = false;
  let startClientX = 0;
  let startClientY = 0;
  let startPanX = 0;
  let startPanY = 0;

  svg.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-svg-node]')) return;
    if (e.pointerType === 'touch' && typeof window !== 'undefined' && window.innerWidth <= 680 && getState().zoom <= 1.05) {
      return;
    }
    dragging = true;
    startClientX = e.clientX;
    startClientY = e.clientY;
    const st = getState();
    startPanX = st.panX;
    startPanY = st.panY;
    svg.setPointerCapture?.(e.pointerId);
  });

  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const st = getState();
    const baseH = getBaseH();
    const w = baseW();
    const viewW = w / st.zoom;
    const viewH = baseH / st.zoom;
    const dx = ((e.clientX - startClientX) / rect.width) * viewW;
    const dy = ((e.clientY - startClientY) / rect.height) * viewH;
    setState({
      zoom: st.zoom,
      panX: Math.max(-w * 0.45, Math.min(w * 0.45, startPanX - dx)),
      panY: Math.max(-baseH * 0.45, Math.min(baseH * 0.45, startPanY - dy)),
    });
    onApply();
  });

  const stopDrag = () => {
    dragging = false;
  };
  svg.addEventListener('pointerup', stopDrag);
  svg.addEventListener('pointercancel', stopDrag);

  svg.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) return;
      e.preventDefault();
      const st = getState();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const nextZoom = Math.max(0.7, Math.min(2.8, st.zoom * factor));
      setState({ zoom: nextZoom, panX: st.panX, panY: st.panY });
      onApply();
    },
    { passive: false }
  );
}

export async function mountLeanExplorer(rootEl) {
  if (!rootEl) return;
  injectScopedStyles();

  rootEl.innerHTML = `
    <div class="lean-shell" data-lean-explorer>
      <details class="proof-notes"><summary>What has Lean checked?</summary>
      <div class="axiom-banner" aria-label="Verified Axiom Certificate">
        <div class="axiom-banner-main">
          <div class="axiom-banner-title" id="lean-banner-title">
            Loading verified <code>project-89/Foundation</code> Lean 4 certificate…
          </div>
          <div class="axiom-banner-sub" id="lean-banner-sub">
            100% standard Lean 4 / Mathlib axioms (<code>propext</code>, <code>Classical.choice</code>, <code>Quot.sound</code>) &middot; synced directly from pinned <code>foundation/</code> submodule.
          </div>
        </div>
        <div class="axiom-banner-pills">
          <span class="status-pill proven">propext &middot; choice &middot; Quot.sound</span>
          <span id="lean-assumptions" class="status-pill preliminary"></span>
        </div>
      </div>

      </details>
      <details class="proof-notes"><summary>Choose a starting point by subject</summary>
      <div class="story-spine" id="lean-story-spine" role="region" aria-label="6-Stage Proof Story Spine">
        ${STORY_STAGES.map(
          (st) => `
          <button type="button" class="story-stage-card" data-story-stage="${escapeHtml(st.id)}">
            <div class="story-stage-head">
              <span class="story-stage-step">${escapeHtml(st.step)}</span>
              <span class="story-stage-stat">${escapeHtml(st.stat)}</span>
            </div>
            <div class="story-stage-title">${escapeHtml(st.title)}</div>
            <div class="story-stage-desc">${escapeHtml(st.summary)}</div>
          </button>
        `
        ).join('')}
      </div>

      </details>
      <div class="lean-tabs" role="tablist" aria-label="Lean 4 Explorer Views">
        <button type="button" class="filter-chip active" role="tab" aria-selected="true" data-lean-view="dag" id="lean-tab-dag">File map</button>
        <button type="button" class="filter-chip" role="tab" aria-selected="false" data-lean-view="keystone" id="lean-tab-keystone">Key theorems</button>
        <button type="button" class="filter-chip" role="tab" aria-selected="false" data-lean-view="registry" id="lean-tab-registry">Search the registry</button>
      </div>
      <div class="lean-status-bar" id="lean-status-bar">Loading verified Foundation Lean 4 registry…</div>

      <section class="lean-panel" data-lean-panel="dag">
        <div class="lean-dag-toolbar">
          <div class="control" style="flex:1 1 310px;max-width:360px;">
            <label for="dag-group-filter"><span>Which files?</span></label>
            <select id="dag-group-filter">
              <option value="all">Full Mathematical Spine (Spine → Rung 3)</option>
              <option value="SpinePrimitives" selected>First principles</option>
              <option value="Rung0_Substrate">Rung 0 · Substrate, Manifold, Acoustic &amp; GoC Modules</option>
              <option value="Rung1_EM_2D">Rung 1 · 2D EM / K_BKT Wall</option>
              <option value="Rung2_Matter_3D">Rung 2 · 3D/4D Matter &amp; Emergent Gravity</option>
              <option value="Rung3_Biology">Rung 3 · Biology</option>
              <option value="Frontier">Frontier Overlay Modules</option>
            </select>
          </div>
          <label class="lean-check">
            <input type="checkbox" id="dag-show-infra">
            <span>Show supporting files</span>
          </label>
          <div class="lean-zoom-group">
            <button type="button" id="dag-zoom-in" aria-label="Zoom in DAG">+</button>
            <button type="button" id="dag-zoom-out" aria-label="Zoom out DAG">&minus;</button>
            <button type="button" id="dag-zoom-reset">Reset View</button>
            <span class="readout" id="dag-zoom-readout">100%</span>
          </div>
        </div>
        <div style="font-size:0.84em;color:var(--text-soft);margin-bottom:6px;">
          Select a file to see what it depends on and what it proves.
          <a href="${resolveUrl('/mind/sections/04-living-mind-arch.html')}">See the organs of Living Mind &rarr;</a>
        </div>
        <div class="lean-dag-stage" id="dag-stage">
          <svg id="lean-dag-svg" viewBox="0 0 1120 620" role="group" aria-label="Interactive Foundation Lean 4 Module Dependency Constellation"></svg>
          <div class="lean-stage-hint">Lines show imports. Drag to pan and use + or − to zoom.</div>
        </div>
        <div class="lean-inspector" id="dag-inspector">
          Try SpineGauge. It contains the theorem about the three compasses.
        </div>
      </section>

      <section class="lean-panel" data-lean-panel="keystone" hidden>
        <div class="lean-dag-toolbar">
          <div class="control" style="max-width:300px;">
            <label for="ks-pillar-filter"><span>Choose a subject</span></label>
            <select id="ks-pillar-filter">
              <option value="all">All Keystone Theorems</option>
              <option value="bessel">Rung 1–2 · Bessel, BKT &amp; Diamond z=4</option>
              <option value="manifold">Rung 0 · Platonic Rotation &amp; Zero-NN</option>
              <option value="lohe">Rung 0 · Lohe, Kuramoto &amp; Runtime</option>
              <option value="mind">Frontier · Living Mind &amp; Physics Claims</option>
            </select>
          </div>
          <span class="readout" id="ks-badge">Keystones</span>
          <div class="lean-zoom-group">
            <button type="button" id="ks-zoom-in" aria-label="Zoom in Keystone">+</button>
            <button type="button" id="ks-zoom-out" aria-label="Zoom out Keystone">&minus;</button>
            <button type="button" id="ks-zoom-reset">Reset View</button>
          </div>
        </div>
        <div class="lean-dag-stage" id="ks-stage">
          <svg id="lean-keystone-svg" viewBox="0 0 1120 680" role="group" aria-label="Keystone Paradigm Spine Subgraph"></svg>
          <div class="lean-stage-hint">Drag to pan &middot; Click any keystone star for math + Lean 4 code</div>
        </div>
        <div class="lean-inspector" id="keystone-inspector">
          Choose a star to read its theorem in plain English and in Lean.
        </div>
      </section>

      <section class="lean-panel" data-lean-panel="registry" hidden>
        <div class="search-bar">
          <label for="lean-search-input" class="sr-only" style="position:absolute;left:-9999px;">Search Lean declarations</label>
          <input id="lean-search-input" data-lean-search class="search-input" type="search" placeholder="Search by name, idea or file…" autocomplete="off">
          <span class="readout" id="lean-reg-count" data-lean-count>0 matching</span>
          <button type="button" id="lean-reset-filters">Reset Filters</button>
        </div>
        <div class="controls lean-reg-controls">
          <div class="control">
            <label for="lean-filter-rung"><span>Rung</span></label>
            <select id="lean-filter-rung" data-lean-filter="rung">
              <option value="all">All Rungs (0, 1, 2, 3)</option>
              <option value="0">Rung 0 · Substrate</option>
              <option value="1">Rung 1 · EM / BKT</option>
              <option value="2">Rung 2 · Matter / 3D</option>
              <option value="3">Rung 3 · Biology</option>
            </select>
          </div>
          <div class="control">
            <label for="lean-filter-kind"><span>Verification Kind</span></label>
            <select id="lean-filter-kind" data-lean-filter="kind">
              <option value="all">All Kinds (proven + assumed)</option>
              <option value="proven">proven</option>
              <option value="assumed">assumed</option>
            </select>
          </div>
          <div class="control">
            <label for="lean-filter-root"><span>Root Category</span></label>
            <select id="lean-filter-root" data-lean-filter="root">
              <option value="all">All Roots</option>
              <option value="spine">spine</option>
              <option value="rooted">rooted</option>
              <option value="mathematics">mathematics</option>
              <option value="unrooted">unrooted</option>
              <option value="controller">controller</option>
              <option value="scaffold">scaffold</option>
            </select>
          </div>
          <label class="lean-check">
            <input type="checkbox" id="lean-filter-frontier" data-frontier-toggle checked>
            <span>Include <code>foundation-frontier</code> overlay</span>
          </label>
        </div>

        <div class="lean-inspector" id="registry-inspector" hidden></div>

        <div class="table-scroll">
          <table class="evidence-table" id="lean-registry-table">
            <thead>
              <tr>
                <th>Declaration</th>
                <th>Rung</th>
                <th>Kind</th>
                <th>Root</th>
                <th>Axiom Basis / <code>sorry</code></th>
                <th>Module</th>
              </tr>
            </thead>
            <tbody id="lean-registry-tbody"></tbody>
          </table>
        </div>

        <div class="controls lean-pagination" id="lean-pagination">
          <button type="button" id="lean-prev-page">&larr; Prev 50</button>
          <span class="readout" id="lean-page-info">Page 1</span>
          <button type="button" id="lean-next-page">Next 50 &rarr;</button>
        </div>
      </section>
    </div>
  `;

  const dataUrl = `${resolveUrl('/data/lean_foundation.json')}`;
  let data;
  try {
    const res = await fetch(dataUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (err) {
    const bar = rootEl.querySelector('#lean-status-bar');
    if (bar) bar.textContent = `Could not load ${dataUrl}: ${err.message}`;
    return;
  }

  const meta = data.meta || {};
  const modules = data.modules || [];
  const frontierModules = data.frontier_modules || [];
  const edges = data.edges || [];
  const frontierEdges = data.frontier_edges || [];
  const keystoneIds = data.keystone_ids || [];
  const nodes = data.nodes || [];

  const allModules = [...modules, ...frontierModules];
  const allEdges = [...edges, ...frontierEdges];

  const nodeByDecl = new Map(nodes.map((n) => [n.decl, n]));
  const signature = document.getElementById('compass-signature');
  if (signature) {
    const theorem = nodeByDecl.get('Foundation.Rung0.SpineGauge.gauge_invariance');
    const record = document.getElementById('compass-record');
    const names = (meta.assumed_decls || []).map(name => name.split('.').pop());
    record.textContent = `Rung 0 contains ${meta.rung0_count.toLocaleString()} declarations, including the compass theorem. `
      + (names.length ? `The registry labels ${names.join(', ')} as assumed. ` : '');
    if (theorem?.signature) signature.textContent = theorem.signature;
    const url = sourceUrl(theorem, meta);
    if (url) document.getElementById('compass-source').href = url;
  }
  const nodesByModule = new Map();
  for (const n of nodes) {
    if (!nodesByModule.has(n.module)) nodesByModule.set(n.module, []);
    nodesByModule.get(n.module).push(n);
  }

  const inDeg = new Map();
  const outDeg = new Map();
  const outEdges = new Map();
  const inEdges = new Map();
  for (const e of allEdges) {
    outDeg.set(e.from, (outDeg.get(e.from) || 0) + 1);
    inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
    if (!outEdges.has(e.from)) outEdges.set(e.from, []);
    outEdges.get(e.from).push(e.to);
    if (!inEdges.has(e.to)) inEdges.set(e.to, []);
    inEdges.get(e.to).push(e.from);
  }

  const totalNodes = meta.total_combined_nodes ?? nodes.length;
  const totalProven = meta.total_combined_proven ?? meta.proven ?? nodes.filter((n) => n.kind === 'proven').length;
  const totalAssumed = meta.total_combined_assumed ?? meta.assumed ?? nodes.filter((n) => n.kind !== 'proven').length;
  const fileCount = meta.file_count ?? modules.length;
  const edgeCount = meta.edge_count ?? edges.length;
  const frontierCount = meta.frontier_overlay_count ?? 0;
  const shaShort = meta.sha ? meta.sha.slice(0, 9) : '';

  const bannerTitle = rootEl.querySelector('#lean-banner-title');
  if (bannerTitle) {
    bannerTitle.innerHTML = `${totalProven.toLocaleString()} proven declarations, ${totalAssumed} assumed, <code>${meta.sorry ?? 0} sorry</code>, 0 custom Lean axioms`;
  }
  const bannerSub = rootEl.querySelector('#lean-banner-sub');
  if (bannerSub) {
    const branchBadge = `<code>project-89/Foundation</code> <code>${escapeHtml(meta.branch || 'main')}${shaShort ? ' @ ' + escapeHtml(shaShort) : ''}</code>`;
    const nodeBearingCount = modules.filter((m) => Number(m.node_count || 0) > 0).length;
    const rungCounts = new Map();
    for (const n of nodes) rungCounts.set(Number(n.rung), (rungCounts.get(Number(n.rung)) || 0) + 1);
    const rung3NodeCount = rungCounts.get(3) || 0;
    bannerSub.innerHTML = frontierCount > 0
      ? `100% standard Lean 4 / Mathlib axioms (<code>propext</code>, <code>Classical.choice</code>, <code>Quot.sound</code>) &middot; <strong>${(meta.node_count ?? nodes.length).toLocaleString()}</strong> canonical nodes (<code>${fileCount}</code> files, ${nodeBearingCount} node-bearing, ${rung3NodeCount} Rung-3 nodes; <code>${edgeCount.toLocaleString()}</code> import edges) + <strong>${frontierCount}</strong> frontier overlay nodes.`
      : `100% standard Lean 4 / Mathlib axioms (<code>propext</code>, <code>Classical.choice</code>, <code>Quot.sound</code>) &middot; <strong>${totalNodes.toLocaleString()}</strong> unified registry nodes across <code>${fileCount}</code> <code>.lean</code> files (${nodeBearingCount} node-bearing, ${rung3NodeCount} Rung-3 nodes) &amp; <code>${edgeCount.toLocaleString()}</code> import edges synced from ${branchBadge}. Registry-node count, not total public theorem/lemma declarations; rung counts: 0=${rungCounts.get(0) || 0}, 1=${rungCounts.get(1) || 0}, 2=${rungCounts.get(2) || 0}, 3=${rung3NodeCount}.`;
  }

  const assumptions = rootEl.querySelector('#lean-assumptions');
  if (totalAssumed) assumptions.textContent = (meta.assumed_decls || []).join(', ') || `${totalAssumed} assumed`;
  else assumptions.remove();

  // Dynamically hydrate Keystone filter, DAG group counts, Story Spine stats & Registry counts
  const ksAllOpt = rootEl.querySelector('#ks-pillar-filter option[value="all"]');
  if (ksAllOpt) ksAllOpt.textContent = `All ${keystoneIds.length} Keystone Theorems`;
  const ksBadgeEl = rootEl.querySelector('#ks-badge');
  if (ksBadgeEl) ksBadgeEl.textContent = `${keystoneIds.length} keystones`;

  const rung0ModCount = allModules.filter((m) => m.rung_group === 'Rung0_Substrate' && !m.is_infra && !m.is_zero_node).length;
  const rung2ModCount = allModules.filter((m) => m.rung_group === 'Rung2_Matter_3D' && !m.is_infra && !m.is_zero_node).length;
  const rung3ModCount = allModules.filter((m) => m.rung_group === 'Rung3_Biology').length;
  const infraTotalCount = allModules.filter((m) => m.is_infra || m.is_zero_node).length;
  const dagRung0Opt = rootEl.querySelector('#dag-group-filter option[value="Rung0_Substrate"]');
  if (dagRung0Opt) dagRung0Opt.textContent = `Rung 0 · Substrate, Manifold, Acoustic & GoC (${rung0ModCount} active modules)`;
  const dagRung2Opt = rootEl.querySelector('#dag-group-filter option[value="Rung2_Matter_3D"]');
  if (dagRung2Opt) dagRung2Opt.textContent = `Rung 2 · 3D/4D Matter & Emergent Gravity (${rung2ModCount} active modules)`;
  const dagRung3Opt = rootEl.querySelector('#dag-group-filter option[value="Rung3_Biology"]');
  if (dagRung3Opt) dagRung3Opt.textContent = `Rung 3 · Biology (${rung3ModCount} module${rung3ModCount === 1 ? '' : 's'}, ${rung3NodeCount} nodes)`;

  const kindProvenOpt = rootEl.querySelector('#lean-filter-kind option[value="proven"]');
  if (kindProvenOpt) kindProvenOpt.textContent = `proven (${totalProven.toLocaleString()})`;
  const kindAssumedOpt = rootEl.querySelector('#lean-filter-kind option[value="assumed"]');
  if (kindAssumedOpt) kindAssumedOpt.textContent = `assumed (${totalAssumed})`;
  const rootCounts = new Map();
  for (const n of nodes) rootCounts.set(n.root, (rootCounts.get(n.root) || 0) + 1);
  rootEl.querySelectorAll('#lean-filter-root option').forEach((opt) => {
    if (opt.value !== 'all') {
      const c = rootCounts.get(opt.value) || 0;
      opt.textContent = `${opt.value} (${c.toLocaleString()})`;
    }
  });

  // Sync Story Spine stat badges with live lean_foundation.json totals
  const stageStats = {
    spine: `${(rootCounts.get('spine') || 0).toLocaleString()} spine nodes`,
    oscillators: `${(rootCounts.get('rooted') || 0).toLocaleString()} rooted declarations`,
    manifold: `${rung0ModCount} Rung-0 modules`,
    living_mind: `${totalNodes.toLocaleString()} unified nodes`,
    bkt_wall: `${totalAssumed} assumed premise`,
    matter_3d: `${rung2ModCount} Rung-2 modules`,
  };
  for (const [id, txt] of Object.entries(stageStats)) {
    const statEl = rootEl.querySelector(`[data-story-stage="${id}"] .story-stage-stat`);
    if (statEl) statEl.textContent = txt;
  }

  if (frontierCount === 0) {
    const fChk = rootEl.querySelector('#lean-filter-frontier')?.closest('label');
    if (fChk) fChk.style.display = 'none';
    const fOpt = rootEl.querySelector('#dag-group-filter option[value="Frontier"]');
    if (fOpt) fOpt.remove();
  }

  const bar = rootEl.querySelector('#lean-status-bar');
  if (bar) bar.textContent = '';

  const tabs = rootEl.querySelectorAll('[data-lean-view]');
  const panels = rootEl.querySelectorAll('[data-lean-panel]');
  let activeView = 'dag';

  function setView(view) {
    activeView = view;
    tabs.forEach((t) => {
      const on = t.dataset.leanView === view;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => {
      p.hidden = p.dataset.leanPanel !== view;
    });
    if (view === 'dag') renderDag();
    else if (view === 'keystone') renderKeystone();
    else if (view === 'registry') renderRegistry();
  }

  tabs.forEach((tab, i) => {
    const panel = panels[i];
    panel.id = tab.id + '-panel';
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.setAttribute('aria-controls', panel.id);
    tab.addEventListener('click', () => setView(tab.dataset.leanView));
    tab.addEventListener('keydown', event => {
      const dest = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (dest == null) return;
      event.preventDefault();
      const next = tabs[(dest + tabs.length) % tabs.length];
      setView(next.dataset.leanView);
      next.focus();
    });
  });

  const copyNodeLink = async (n) => {
    const deepUrl = `${window.location.origin}${window.location.pathname}?node=${encodeURIComponent(n.decl)}`;
    try {
      await navigator.clipboard.writeText(deepUrl);
      return true;
    } catch {
      return false;
    }
  };

  function wireGraphButton(g, label) {
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', label);
    g.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        g.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    });
  }

  // =========================================================================
  // VIEW A: Architectural Blueprint Module Constellation (Zero-Flicker Class Highlight)
  // =========================================================================
  let DAG_W = 1120;
  let dagContentH = 620;
  const dagSvg = rootEl.querySelector('#lean-dag-svg');
  const dagGroupSel = rootEl.querySelector('#dag-group-filter');
  const dagInfraChk = rootEl.querySelector('#dag-show-infra');
  const dagZoomReadout = rootEl.querySelector('#dag-zoom-readout');
  const dagInsp = rootEl.querySelector('#dag-inspector');
  let dagView = { zoom: 1, panX: 0, panY: 0 };
  let selectedDagMod = null;
  let hoveredDagMod = null;
  let dagNodeRefs = new Map();
  let dagEdgeRefs = [];
  let dagSpineEl = null;
  let dagObsCache = leanObsPalette();

  const isSpineMod = (m) =>
    /\.SpineGauge$|\.MotherPrimitive$|\.MotherSpine$|\.MotherSpineSU2SL$|\.Spine$|\.Kuramoto$|\.Bessel$|\.BesselFamily$|\.R0Monotone$|\.R0Interval$|\.CLR$/.test(
      m.id
    );

  const isManifoldMod = (m) =>
    /PlatonicProcrustes|ZeroNNFrontier|AnswerBalance|OrthogonalHub|UnifiedManifold|SpectralResolutionScaling|CoherenceCapitalPlatonicLohe|SpectralLoheNystromDuality|CausalBurgShermanMorrison/.test(m.id);

  function updateDagHighlight() {
    const obs = dagObsCache;
    const activeMod = hoveredDagMod || selectedDagMod;
    const neighborSet = new Set();
    if (activeMod) {
      neighborSet.add(activeMod);
      const outs = outEdges.get(activeMod) || [];
      const ins = inEdges.get(activeMod) || [];
      for (const id of outs) neighborSet.add(id);
      for (const id of ins) neighborSet.add(id);
    }

    for (const item of dagEdgeRefs) {
      const isHi = Boolean(activeMod && (item.from === activeMod || item.to === activeMod));
      item.el.classList.toggle('is-hi', isHi);
      item.el.classList.toggle('is-dim', Boolean(activeMod && !isHi));
      item.el.setAttribute('stroke', isHi ? (item.from === activeMod ? obs.goldBright : obs.cyan) : obs.edgeBase);
    }

    if (dagSpineEl) {
      dagSpineEl.classList.toggle('is-dim', Boolean(activeMod));
    }

    for (const [id, ref] of dagNodeRefs) {
      const isSelected = selectedDagMod === id;
      const isHovered = hoveredDagMod === id;
      const isDim = Boolean(activeMod && !neighborSet.has(id));
      ref.g.classList.toggle('is-dim', isDim);
      ref.rect.setAttribute('fill', isSelected ? obs.pillSelBg : obs.pillBg);
      ref.rect.setAttribute('stroke', isSelected || isHovered ? obs.goldBright : ref.baseStroke);
      ref.rect.setAttribute('stroke-width', String(isSelected ? 2.4 : isHovered ? 2.1 : ref.baseWidth));
      ref.text.setAttribute('fill', isSelected ? obs.goldBright : obs.text);
      ref.text.setAttribute('font-weight', isSelected || ref.isSpineNode ? '700' : '500');
    }
  }

  function applyDagViewBox() {
    const w = DAG_W / dagView.zoom;
    const h = dagContentH / dagView.zoom;
    const x = (DAG_W - w) / 2 + dagView.panX;
    const y = (dagContentH - h) / 2 + dagView.panY;
    dagSvg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    if (dagZoomReadout) dagZoomReadout.textContent = `${Math.round(dagView.zoom * 100)}%`;
  }

  attachSvgPanZoom(dagSvg, {
    baseW: () => DAG_W,
    getBaseH: () => dagContentH,
    getState: () => dagView,
    setState: (s) => {
      dagView = s;
    },
    onApply: applyDagViewBox,
  });

  rootEl.querySelector('#dag-zoom-in')?.addEventListener('click', () => {
    dagView.zoom = Math.min(2.8, dagView.zoom * 1.25);
    applyDagViewBox();
  });
  rootEl.querySelector('#dag-zoom-out')?.addEventListener('click', () => {
    dagView.zoom = Math.max(0.7, dagView.zoom / 1.25);
    applyDagViewBox();
  });
  rootEl.querySelector('#dag-zoom-reset')?.addEventListener('click', () => {
    dagView = { zoom: 1, panX: 0, panY: 0 };
    applyDagViewBox();
  });

  function inspectDagModule(m) {
    const modNodes = [...(nodesByModule.get(m.id) || [])];
    // Surface the introductory example even if a module has many entries.
    const example = modNodes.findIndex(n => n.decl.endsWith('.SpineGauge.gauge_invariance'));
    if (example > 0) modNodes.unshift(...modNodes.splice(example, 1));
    const ins = inEdges.get(m.id) || [];
    const outs = outEdges.get(m.id) || [];
    const isInfra = Boolean(m.is_infra || m.is_zero_node);
    dagInsp.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong>Module:</strong> <code>${escapeHtml(m.id)}</code>
          <span class="status-pill ${m.frontier_only ? 'measured' : isInfra ? 'preliminary' : 'proven'}">${escapeHtml(m.frontier_only ? 'frontier' : m.rung_group)}</span>
        </div>
        <div style="font-family:var(--font-mono);font-size:0.78em;color:var(--text-faint);">
          <code>${escapeHtml(m.path)}</code>
        </div>
      </div>
      <div style="margin-top:6px;font-size:0.88em;color:var(--text-soft)">
        Declarations: <strong>${modNodes.length}</strong> &middot;
        Imports: <strong>${outs.length}</strong> &middot;
        Imported by: <strong>${ins.length}</strong>
        ${isInfra ? ' &middot; <em>Lean internal metadata/infrastructure module</em>' : ''}
      </div>
      ${
        modNodes.length
          ? `<div style="margin-top:8px;font-size:0.85em;">
              Inspect declarations (${Math.min(8, modNodes.length)} of ${modNodes.length}):
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:5px;">
                ${modNodes
                  .slice(0, 8)
                  .map(
                    (n) =>
                      `<button type="button" class="filter-chip" data-focus-decl="${escapeHtml(n.decl)}">${escapeHtml(
                        n.decl.split('.').slice(-1)[0]
                      )}</button>`
                  )
                  .join('')}
              </div>
            </div>`
          : '<div style="margin-top:6px;font-size:0.84em;color:var(--text-faint);">0 theorem declarations (Lean infrastructure/helper definitions).</div>'
      }
      <div id="dag-inline-decl"></div>
    `;
    dagInsp.querySelectorAll('[data-focus-decl]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        const n = nodeByDecl.get(btn.dataset.focusDecl);
        const slot = dagInsp.querySelector('#dag-inline-decl');
        if (n && slot) {
          slot.style.marginTop = '10px';
          renderRichInspector(slot, n, { meta,
            outEdges,
            inEdges,
            onOpenRegistry: (node) => focusNodeByDecl(node.decl),
            onCopyLink: copyNodeLink,
          });
          slot.scrollIntoView({ block: 'start' });
        }
      });
    });
  }

  // Positions for the introductory map only. The links always come from
  // the pinned import graph. Fold to two columns on narrower screens.
  const firstMap = {
    Bessel: [209, 204, 170, 117],
    BesselFamily: [173, 65, 82, 40],
    R0Interval: [96, 338, 254, 196],
    R0Monotone: [312, 349, 254, 40],
    CLR: [416, 207, 82, 196],
    Spine: [626, 207, 82, 278],
    SpineGauge: [610, 352, 82, 360],
    Kuramoto: [568, 65, 254, 278],
    MotherPrimitive: [858, 65, 254, 360],
    MotherSpine: [868, 207, 82, 448],
    MotherSpineSU2SL: [979, 352, 254, 448],
  };
  const narrowMap = matchMedia('(max-width: 870px)');

  function renderDag() {
    while (dagSvg.firstChild) dagSvg.removeChild(dagSvg.firstChild);
    const obs = leanObsPalette();
    const groupFilter = dagGroupSel?.value || 'all';
    const showInfra = Boolean(dagInfraChk?.checked);
    const first = groupFilter === 'SpinePrimitives';
    const compact = first && narrowMap.matches;
    DAG_W = compact ? 336 : 1120;
    dagSvg.classList.toggle('first-map', first);

    const pool = groupFilter === 'Frontier' ? frontierModules : allModules;
    const filteredMods = pool
      .filter((m) => {
        if (!showInfra && (m.is_infra || m.is_zero_node)) return false;
        if (groupFilter === 'all') return !m.frontier_only;
        if (groupFilter === 'Frontier') return Boolean(m.frontier_only);
        if (groupFilter === 'SpinePrimitives') return isSpineMod(m);
        return m.rung_group === groupFilter;
      })
      .map((m) => {
        const deg = (inDeg.get(m.id) || 0) + (outDeg.get(m.id) || 0);
        const spineBoost = isSpineMod(m) ? 140 : 0;
        const manifoldBoost = isManifoldMod(m) ? 90 : 0;
        return {
          ...m,
          deg,
          score: m.node_count * 2 + (inDeg.get(m.id) || 0) * 3 + (outDeg.get(m.id) || 0) + spineBoost + manifoldBoost,
        };
      })
      // Keep the requested file visible even when a tier only shows its top hubs.
      .sort((a, b) => Number(b.id === selectedDagMod) - Number(a.id === selectedDagMod) || b.score - a.score);

    const tiers = [];
    if (showInfra && (groupFilter === 'all' || groupFilter === 'Rung0_Substrate')) {
      tiers.push({
        key: 'Infra',
        label: 'Lean Tooling & 0-Node Infrastructure (Meta, FrozenRootFlags)',
        color: obs.textFaint,
        mods: filteredMods.filter((m) => m.is_infra || m.is_zero_node).slice(0, 4),
      });
    }

    if (groupFilter === 'all') {
      const spineMods = filteredMods.filter((m) => !m.is_infra && !m.is_zero_node && isSpineMod(m)).slice(0, 8);
      const spineSet = new Set(spineMods.map((m) => m.id));
      const rung0Mods = filteredMods
        .filter((m) => !m.is_infra && !m.is_zero_node && m.rung_group === 'Rung0_Substrate' && !spineSet.has(m.id))
        .slice(0, 8);
      const rung1Mods = filteredMods.filter((m) => m.rung_group === 'Rung1_EM_2D').slice(0, 4);
      const rung2Mods = filteredMods.filter((m) => m.rung_group === 'Rung2_Matter_3D').slice(0, 8);
      const rung3Mods = filteredMods.filter((m) => m.rung_group === 'Rung3_Biology').slice(0, 8);

      tiers.push(
        { key: 'Spine', label: 'Tier 1 · Mother Spine Primitives (MotherPrimitive, Spine, Kuramoto, Bessel, CLR)', color: obs.gold, mods: spineMods },
        { key: 'Rung0', label: 'Tier 2 · Rung 0 · Manifold, Lohe & Living Mind Hubs', color: obs.cyan, mods: rung0Mods },
        { key: 'Rung1', label: 'Tier 3 · Rung 1 · 2D EM / K_BKT Wall', color: obs.amber, mods: rung1Mods },
        { key: 'Rung2', label: 'Tier 4 · Rung 2 · 3D Diamond & Matter (z = 4)', color: obs.emerald, mods: rung2Mods },
        ...(rung3Mods.length ? [{ key: 'Rung3', label: 'Tier 5 · Rung 3 · Biology (5 nodes)', color: obs.violet, mods: rung3Mods }] : [])
      );
    } else {
      const tierCol =
        groupFilter === 'Rung1_EM_2D'
          ? obs.amber
          : groupFilter === 'Rung2_Matter_3D'
            ? obs.emerald
            : groupFilter === 'Rung3_Biology'
              ? obs.violet
              : groupFilter === 'Frontier'
                ? obs.violet
                : groupFilter === 'SpinePrimitives'
                  ? obs.gold
                  : obs.cyan;
      tiers.push({
        key: groupFilter,
        label: `Filtered Constellation · ${groupFilter} (${filteredMods.length} modules)`,
        color: tierCol,
        mods: filteredMods.slice(0, 20),
      });
    }

    const pos = new Map();
    const picked = [];
    const tierTopPad = 56;
    const rowStep = 56;

    let curY = tierTopPad;
    const tierLayoutMeta = [];
    for (const tier of tiers) {
      if (tier.mods.length === 0) continue;
      tierLayoutMeta.push({ tier, headerY: curY });
      const perRow = 4;
      const rows = Math.ceil(tier.mods.length / perRow);
      tier.mods.forEach((m, idx) => {
        const row = Math.floor(idx / perRow);
        const col = idx % perRow;
        const rowItems = Math.min(perRow, tier.mods.length - row * perRow);
        const slotW = (DAG_W - 64) / Math.max(1, rowItems);
        const x = 32 + (col + 0.5) * slotW;
        const y = curY + 28 + row * rowStep;
        const maxChars = Math.max(24, Math.floor((slotW - 44) / 6.4));
        const short = smartShortName(m.id.split('.').slice(-1)[0], maxChars);
        const label = `${short} · ${m.node_count}`;
        const pillW = Math.min(slotW - 18, Math.max(138, label.length * 6.5 + 30));
        pos.set(m.id, { x, y, w: pillW, h: 32, tier, label, mod: m });
        picked.push(m);
      });
      curY += 36 + rows * rowStep + 22;
    }

    if (first) {
      for (const [id, point] of pos) {
        const name = id.split('.').pop();
        const [x, y, mx, my] = firstMap[name];
        point.x = compact ? mx : x;
        point.y = compact ? my : y;
        point.w = compact ? 150 : Math.max(112, name.length * 9.6 + 38);
        point.h = compact ? 42 : 48;
        point.label = name;
      }
    }
    dagContentH = first ? (compact ? 494 : 414) : Math.max(240, curY + 28);
    dagObsCache = obs;
    dagNodeRefs = new Map();
    dagEdgeRefs = [];
    dagSpineEl = null;
    appendBlueprintSvgDefs(dagSvg, DAG_W, dagContentH, 'dag', obs);

    for (const { tier, headerY } of first ? [] : tierLayoutMeta) {
      dagSvg.appendChild(
        svgEl(
          'text',
          {
            x: 28,
            y: headerY - 12,
            fill: tier.color,
            'font-family': 'IBM Plex Mono, SF Mono, Menlo, monospace',
            'font-size': 11,
            'font-weight': 600,
          },
          tier.label
        )
      );
      dagSvg.appendChild(
        svgEl('line', {
          x1: 28,
          y1: headerY - 4,
          x2: DAG_W - 28,
          y2: headerY - 4,
          stroke: obs.rule,
          'stroke-width': 1,
        })
      );
    }

    const edgeLayer = svgEl('g');
    let drawnEdges = 0;
    for (const e of allEdges) {
      const p1 = pos.get(e.from);
      const p2 = pos.get(e.to);
      if (!p1 || !p2) continue;
      const dy = p2.y - p1.y;
      const ctrlOffset = Math.max(26, Math.abs(dy) * 0.45);
      const c1y = p1.y + (dy >= 0 ? ctrlOffset : -ctrlOffset);
      const c2y = p2.y - (dy >= 0 ? ctrlOffset : -ctrlOffset);
      // Bow the two long links just outside intervening labels.
      const bend = compact ? 'Q -73 358' : 'Q 1120 178';
      const bypass = compact ? (p1.x === 82 && p2.x === 82)
        : p1.label === 'MotherSpineSU2SL' && p2.label === 'MotherPrimitive';
      const pathEl = svgEl('path', {
        class: 'lean-svg-edge',
        d: first
          ? `M ${p1.x} ${p1.y} ${bypass && Math.abs(dy) > 145 ? bend : 'L'} ${p2.x} ${p2.y}`
          : `M ${p1.x} ${p1.y} C ${p1.x} ${c1y}, ${p2.x} ${c2y}, ${p2.x} ${p2.y}`,
        fill: 'none',
        stroke: obs.edgeBase,
        'stroke-width': 1.15,
        opacity: 0.34,
      });
      edgeLayer.appendChild(pathEl);
      dagEdgeRefs.push({ el: pathEl, from: e.from, to: e.to });
      drawnEdges++;
    }
    dagSvg.appendChild(edgeLayer);

    // Highlight Mother Spine Arc: MotherPrimitive -> Spine -> Bessel/CLR -> Manifold
    const spineWaypoints = [
      (m) => /\.MotherPrimitive$/.test(m.id),
      (m) => /\.Spine$|\.MotherSpine$/.test(m.id),
      (m) => /\.CLR$|\.Bessel$/.test(m.id),
      (m) => /PlatonicProcrustes|ZeroNNFrontier|UnifiedManifold|SpectralResolutionScaling/.test(m.id),
    ]
      .map((pred) => picked.find((m) => pred(m) && pos.has(m.id)))
      .filter(Boolean)
      .map((m) => pos.get(m.id));

    if (!first && spineWaypoints.length >= 2) {
      const spineGroup = svgEl('g', { 'pointer-events': 'none' });
      let dPath = `M ${spineWaypoints[0].x} ${spineWaypoints[0].y}`;
      for (let i = 0; i < spineWaypoints.length - 1; i++) {
        const a = spineWaypoints[i];
        const b = spineWaypoints[i + 1];
        const midY = (a.y + b.y) * 0.5;
        dPath += ` C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;
      }
      dagSpineEl = svgEl('path', {
        class: 'lean-spine-arc',
        d: dPath,
        fill: 'none',
        stroke: 'url(#dag-spine-grad)',
        'stroke-width': 2.6,
        opacity: 0.85,
      });
      spineGroup.appendChild(dagSpineEl);
      dagSvg.appendChild(spineGroup);
    }

    const nodeLayer = svgEl('g');
    for (const m of picked) {
      const p = pos.get(m.id);
      if (!p) continue;
      const isSpineNode = isSpineMod(m);
      const isObstruction = /Obstruction|DelayedCredit|Binding|Homeostat/.test(m.id) || m.frontier_only;
      const isAssumedMod = /Critical$|Rung1_EM_2D/.test(m.id) || m.rung_group === 'Rung1_EM_2D';

      const baseStroke = isObstruction
        ? obs.violet
        : isAssumedMod
          ? obs.amber
          : isSpineNode
            ? obs.gold
            : p.tier.color;
      const baseWidth = first ? 1.3 : isSpineNode ? 1.8 : 1.25;

      const g = svgEl('g', {
        class: 'lean-svg-node',
        'data-svg-node': m.id,
      });
      g.appendChild(svgEl('title', {}, `${m.id} (${m.node_count} declarations)`));
      const rect = svgEl('rect', {
        x: p.x - p.w / 2,
        y: p.y - p.h / 2,
        width: p.w,
        height: p.h,
        rx: first ? p.h / 2 : 4,
        fill: obs.pillBg,
        stroke: baseStroke,
        'stroke-width': baseWidth,
        'stroke-dasharray': isAssumedMod ? '4 2' : null,
      });
      const text = svgEl(
        'text',
        {
          x: p.x,
          y: p.y + 4,
          'text-anchor': 'middle',
          fill: obs.text,
          'font-family': 'IBM Plex Mono, SF Mono, Menlo, monospace',
          'font-size': first ? (compact ? 12.4 : 16.5) : 10.2,
          'font-weight': isSpineNode ? 700 : 500,
        },
        p.label
      );
      g.appendChild(rect);
      g.appendChild(text);

      wireGraphButton(g, m.id);
      dagNodeRefs.set(m.id, { g, rect, text, baseStroke, baseWidth, isSpineNode });

      g.addEventListener('mouseenter', () => {
        if (hoveredDagMod !== m.id) {
          hoveredDagMod = m.id;
          updateDagHighlight();
        }
      });
      g.addEventListener('mouseleave', () => {
        if (hoveredDagMod === m.id) {
          hoveredDagMod = null;
          updateDagHighlight();
        }
      });
      g.addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectedDagMod = m.id;
        updateDagHighlight();
        inspectDagModule(m);
        dagInsp.scrollIntoView({block: 'nearest'});
      });
      nodeLayer.appendChild(g);
    }
    dagSvg.appendChild(nodeLayer);

    if (!first) dagSvg.appendChild(
      svgEl(
        'text',
        {
          x: 28,
          y: dagContentH - 12,
          fill: obs.textFaint,
          'font-family': 'IBM Plex Mono, SF Mono, Menlo, monospace',
          'font-size': 10.2,
        },
        `Constellation: ${picked.length} highlighted modules of ${fileCount} files (${drawnEdges} direct edges of ${edgeCount.toLocaleString()} total; ${showInfra ? 'including' : 'hiding'} ${infraTotalCount} tooling/0-node files)`
      )
    );
    updateDagHighlight();
    applyDagViewBox();
  }

  narrowMap.addEventListener('change', () => {
    if (dagGroupSel.value === 'SpinePrimitives') renderDag();
  });
  dagGroupSel?.addEventListener('change', () => {
    if (!['Rung0_Substrate', 'all'].includes(dagGroupSel.value)) dagInfraChk.checked = false;
    selectedDagMod = null;
    hoveredDagMod = null;
    dagView = { zoom: 1, panX: 0, panY: 0 };
    dagInsp.textContent = 'Choose a file above to read its declarations.';
    renderDag();
  });
  dagInfraChk?.addEventListener('change', () => {
    if (dagInfraChk.checked && !['Rung0_Substrate', 'all'].includes(dagGroupSel.value)) {
      dagGroupSel.value = 'all';
      dagGroupSel.dispatchEvent(new Event('change'));
      return;
    }
    hoveredDagMod = null;
    renderDag();
  });

  // =========================================================================
  // VIEW B: Architectural Blueprint Keystone Subgraph (Zero-Flicker Class Highlight)
  // =========================================================================
  const KS_W = 1120;
  let ksContentH = 680;
  const ksSvg = rootEl.querySelector('#lean-keystone-svg');
  const ksFilter = rootEl.querySelector('#ks-pillar-filter');
  const ksCount = rootEl.querySelector('#ks-badge');
  const ksInsp = rootEl.querySelector('#keystone-inspector');
  let ksView = { zoom: 1, panX: 0, panY: 0 };
  let selectedKsDecl = null;
  let hoveredKsDecl = null;
  let ksNodeRefs = new Map();
  let ksEdgeRefs = [];
  let ksSpineEl = null;
  let ksObsCache = leanObsPalette();

  function updateKsHighlight() {
    const obs = ksObsCache;
    const activeDecl = hoveredKsDecl || selectedKsDecl;
    const activeMod = activeDecl ? nodeByDecl.get(activeDecl)?.module : null;

    for (const item of ksEdgeRefs) {
      const isHi = Boolean(activeMod && (item.from === activeMod || item.to === activeMod));
      item.el.classList.toggle('is-hi', isHi);
      item.el.classList.toggle('is-dim', Boolean(activeMod && !isHi));
      item.el.setAttribute('stroke', isHi ? obs.goldBright : obs.edgeBase);
    }

    if (ksSpineEl) {
      ksSpineEl.classList.toggle('is-dim', Boolean(activeMod));
    }

    for (const [decl, ref] of ksNodeRefs) {
      const isSelected = selectedKsDecl === decl;
      const isHovered = hoveredKsDecl === decl;
      ref.rect.setAttribute('fill', isSelected ? obs.pillSelBg : obs.pillBg);
      ref.rect.setAttribute('stroke', isSelected || isHovered ? obs.goldBright : ref.baseStroke);
      ref.rect.setAttribute('stroke-width', String(isSelected ? 2.4 : isHovered ? 2.1 : ref.baseWidth));
      ref.text.setAttribute('fill', isSelected ? obs.goldBright : obs.text);
      ref.text.setAttribute('font-weight', isSelected || ref.isSpineKey ? '700' : '500');
    }
  }

  function applyKsViewBox() {
    const w = KS_W / ksView.zoom;
    const h = ksContentH / ksView.zoom;
    const x = (KS_W - w) / 2 + ksView.panX;
    const y = (ksContentH - h) / 2 + ksView.panY;
    ksSvg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  }

  attachSvgPanZoom(ksSvg, {
    baseW: () => KS_W,
    getBaseH: () => ksContentH,
    getState: () => ksView,
    setState: (s) => {
      ksView = s;
    },
    onApply: applyKsViewBox,
  });

  rootEl.querySelector('#ks-zoom-in')?.addEventListener('click', () => {
    ksView.zoom = Math.min(2.8, ksView.zoom * 1.25);
    applyKsViewBox();
  });
  rootEl.querySelector('#ks-zoom-out')?.addEventListener('click', () => {
    ksView.zoom = Math.max(0.7, ksView.zoom / 1.25);
    applyKsViewBox();
  });
  rootEl.querySelector('#ks-zoom-reset')?.addEventListener('click', () => {
    ksView = { zoom: 1, panX: 0, panY: 0 };
    applyKsViewBox();
  });

  function classifyKeystone(decl) {
    if (/Bessel|Rung1|Rung2|diamond|bravais|CoherenceSelection|K_BKT|alpha/i.test(decl)) return 'bessel';
    if (/PlatonicProcrustes|ZeroNNFrontier|AnswerBalance|UnifiedManifold|SpectralResolutionScaling|CoherenceCapital|SpectralLoheNystrom|CausalBurg/i.test(decl)) return 'manifold';
    if (/kuramoto|binding|qlro|fluid|FlatFold|OrthogonalHub|fixedpoints|clamps|differentiation|MotherPrimitive|Spine/i.test(decl)) return 'lohe';
    return 'mind';
  }

  function inspectKeystoneNode(n) {
    renderRichInspector(ksInsp, n, { meta,
      outEdges,
      inEdges,
      onOpenRegistry: (node) => focusNodeByDecl(node.decl),
      onCopyLink: copyNodeLink,
    });
  }

  function renderKeystone() {
    while (ksSvg.firstChild) ksSvg.removeChild(ksSvg.firstChild);
    const obs = leanObsPalette();
    const f = ksFilter?.value || 'all';
    const ksNodes = keystoneIds
      .map((id) => nodeByDecl.get(id))
      .filter(Boolean)
      .filter((n) => f === 'all' || classifyKeystone(n.decl) === f);

    if (ksCount) ksCount.textContent = `${ksNodes.length} keystones shown`;

    const lanes = [
      { key: 'bessel', title: 'Bessel, BKT (K_BKT assumed) & Diamond z = 4', color: obs.amber },
      { key: 'manifold', title: 'Platonic Procrustes, Zero-NN & Answer Balance', color: obs.cyan },
      { key: 'lohe', title: 'Kuramoto Gradient, Binding & Substrate Spine', color: obs.gold },
      { key: 'mind', title: 'Living Mind Obstructions, Equilibrium Propagation & Continuum Claims', color: obs.violet },
    ].filter((l) => f === 'all' || l.key === f);

    const laneBuckets = { bessel: [], manifold: [], lohe: [], mind: [] };
    for (const n of ksNodes) laneBuckets[classifyKeystone(n.decl)].push(n);

    const perRow = 3;
    const rowPitch = 46;

    const kPos = new Map();
    const laneLayoutMeta = [];
    let curY = 44;
    for (const lane of lanes) {
      const arr = laneBuckets[lane.key];
      laneLayoutMeta.push({ lane, arr, headerY: curY });
      const rows = Math.max(1, Math.ceil(arr.length / perRow));
      arr.forEach((n, idx) => {
        const row = Math.floor(idx / perRow);
        const col = idx % perRow;
        const rowItems = Math.min(perRow, arr.length - row * perRow);
        const slotW = (KS_W - 56) / Math.max(1, rowItems);
        const x = 28 + (col + 0.5) * slotW;
        const y = curY + 22 + row * rowPitch;
        const rawShort = n.decl.split('.').slice(-1)[0];
        const maxChars = Math.max(42, Math.floor((slotW - 28) / 6.1));
        const short = smartShortName(rawShort, maxChars);
        const boxW = Math.min(slotW - 16, Math.max(152, short.length * 6.2 + 28));
        kPos.set(n.decl, { x, y, w: boxW, h: 28, color: lane.color, short });
      });
      curY += 28 + rows * rowPitch + 20;
    }

    ksContentH = Math.max(220, curY + 24);
    ksObsCache = obs;
    ksNodeRefs = new Map();
    ksEdgeRefs = [];
    ksSpineEl = null;
    appendBlueprintSvgDefs(ksSvg, KS_W, ksContentH, 'ks', obs);

    for (const { lane, arr, headerY } of laneLayoutMeta) {
      ksSvg.appendChild(
        svgEl(
          'text',
          {
            x: 28,
            y: headerY - 12,
            fill: lane.color,
            'font-family': 'IBM Plex Mono, SF Mono, Menlo, monospace',
            'font-size': 11,
            'font-weight': 600,
          },
          `${lane.title} (${arr.length})`
        )
      );
      ksSvg.appendChild(
        svgEl('line', {
          x1: 28,
          y1: headerY - 4,
          x2: KS_W - 28,
          y2: headerY - 4,
          stroke: obs.rule,
          'stroke-width': 1,
        })
      );
    }

    const modToKeystones = new Map();
    for (const n of ksNodes) {
      if (!modToKeystones.has(n.module)) modToKeystones.set(n.module, []);
      modToKeystones.get(n.module).push(n.decl);
    }
    for (const e of allEdges) {
      const fromList = modToKeystones.get(e.from);
      const toList = modToKeystones.get(e.to);
      if (!fromList || !toList) continue;
      const p1 = kPos.get(fromList[0]);
      const p2 = kPos.get(toList[0]);
      if (!p1 || !p2) continue;
      const cy = (p1.y + p2.y) / 2;
      const pathEl = svgEl('path', {
        class: 'lean-svg-edge',
        d: `M ${p1.x} ${p1.y} C ${p1.x} ${cy}, ${p2.x} ${cy}, ${p2.x} ${p2.y}`,
        fill: 'none',
        stroke: obs.edgeBase,
        'stroke-width': 1.1,
        opacity: 0.30,
      });
      ksSvg.appendChild(pathEl);
      ksEdgeRefs.push({ el: pathEl, from: e.from, to: e.to });
    }

    // Mother Spine Arc across keystones if visible
    const spineKeyDecls = [
      'Foundation.Rung0.motherEnergy_u1_eq_kuramoto',
      'Foundation.Rung0.Spine.clr_eq_clrDrift',
      'Foundation.Bessel.R0_two_div_pi_bound',
      'Foundation.Rung0.PlatonicProcrustes.orthogonal_procrustes_optimal',
      'Foundation.Rung2.CoherenceSelection.coherent_spanning_corridor_forces_z4',
    ].filter((id) => kPos.has(id));
    if (spineKeyDecls.length >= 2) {
      let spPath = `M ${kPos.get(spineKeyDecls[0]).x} ${kPos.get(spineKeyDecls[0]).y}`;
      for (let i = 0; i < spineKeyDecls.length - 1; i++) {
        const a = kPos.get(spineKeyDecls[i]);
        const b = kPos.get(spineKeyDecls[i + 1]);
        const midY = (a.y + b.y) * 0.5;
        spPath += ` C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;
      }
      ksSpineEl = svgEl('path', {
        class: 'lean-spine-arc',
        d: spPath,
        fill: 'none',
        stroke: 'url(#ks-spine-grad)',
        'stroke-width': 2.5,
        opacity: 0.80,
      });
      ksSvg.appendChild(ksSpineEl);
    }

    for (const n of ksNodes) {
      const p = kPos.get(n.decl);
      if (!p) continue;
      const isAssumed = n.kind === 'assumed';
      const isSpineKey = spineKeyDecls.includes(n.decl);
      const baseStroke = isAssumed ? obs.amber : p.color;
      const baseWidth = isAssumed ? 2.0 : isSpineKey ? 1.8 : 1.25;

      const g = svgEl('g', { class: 'lean-svg-node', 'data-svg-node': n.decl });
      const tipMeta = getTheoremEnrichment(n);
      const tipText = tipMeta.plainHtml
        ? `${n.decl} — ${tipMeta.plainHtml}`
        : `${n.decl} (Rung ${n.rung} · ${n.kind} · ${n.module})`;
      g.appendChild(svgEl('title', {}, tipText));
      const rect = svgEl('rect', {
        x: p.x - p.w / 2,
        y: p.y - p.h / 2,
        width: p.w,
        height: p.h,
        rx: 4,
        fill: obs.pillBg,
        stroke: baseStroke,
        'stroke-width': baseWidth,
        'stroke-dasharray': isAssumed ? '4 2' : null,
      });
      const text = svgEl(
        'text',
        {
          x: p.x,
          y: p.y + 3.5,
          'text-anchor': 'middle',
          fill: obs.text,
          'font-family': 'IBM Plex Mono, SF Mono, Menlo, monospace',
          'font-size': 9.4,
          'font-weight': isSpineKey ? 700 : 500,
        },
        p.short
      );
      g.appendChild(rect);
      g.appendChild(text);

      wireGraphButton(g, n.decl);
      ksNodeRefs.set(n.decl, { g, rect, text, baseStroke, baseWidth, isSpineKey });

      g.addEventListener('mouseenter', () => {
        if (hoveredKsDecl !== n.decl) {
          hoveredKsDecl = n.decl;
          updateKsHighlight();
        }
      });
      g.addEventListener('mouseleave', () => {
        if (hoveredKsDecl === n.decl) {
          hoveredKsDecl = null;
          updateKsHighlight();
        }
      });
      g.addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectedKsDecl = n.decl;
        updateKsHighlight();
        inspectKeystoneNode(n);
        ksInsp.scrollIntoView({block: 'start'});
      });
      ksSvg.appendChild(g);
    }
    updateKsHighlight();
    applyKsViewBox();
  }

  ksFilter?.addEventListener('change', () => {
    hoveredKsDecl = null;
    renderKeystone();
  });

  // =========================================================================
  // VIEW C: Searchable registry
  // =========================================================================
  const searchIn = rootEl.querySelector('#lean-search-input');
  const rungSel = rootEl.querySelector('#lean-filter-rung');
  const kindSel = rootEl.querySelector('#lean-filter-kind');
  const rootSel = rootEl.querySelector('#lean-filter-root');
  const frontierChk = rootEl.querySelector('#lean-filter-frontier');
  const resetFiltersBtn = rootEl.querySelector('#lean-reset-filters');
  const countEl = rootEl.querySelector('#lean-reg-count');
  const tbody = rootEl.querySelector('#lean-registry-tbody');
  const pageInfo = rootEl.querySelector('#lean-page-info');
  const prevBtn = rootEl.querySelector('#lean-prev-page');
  const nextBtn = rootEl.querySelector('#lean-next-page');
  const regInsp = rootEl.querySelector('#registry-inspector');

  const indexedNodes = nodes.map((n) => ({
    ...n,
    _hay: `${n.decl} ${n.title} ${n.doc_comment || ''} ${n.signature || ''} ${n.module} ${n.root}`.toLowerCase(),
  }));

  let page = 0;
  const PAGE_SIZE = 50;
  let lastFiltered = indexedNodes;
  let selectedDecl = null;

  function openRegistryInspector(n) {
    if (!regInsp || !n) return;
    regInsp.hidden = false;
    renderRichInspector(regInsp, n, { meta,
      outEdges,
      inEdges,
      onCopyLink: copyNodeLink,
      onClear: () => {
        selectedDecl = null;
        regInsp.hidden = true;
        renderRegistry();
      },
    });
  }

  function renderRegistry() {
    const q = (searchIn?.value || '').trim().toLowerCase();
    const rVal = rungSel?.value || 'all';
    const kVal = kindSel?.value || 'all';
    const rtVal = rootSel?.value || 'all';
    const incFrontier = frontierChk?.checked !== false;

    const filtered = indexedNodes.filter((n) => {
      if (!incFrontier && n.frontier_only) return false;
      if (rVal !== 'all' && String(n.rung) !== rVal) return false;
      if (kVal !== 'all' && n.kind !== kVal) return false;
      if (rtVal !== 'all' && n.root !== rtVal) return false;
      if (q && !n._hay.includes(q)) return false;
      return true;
    });

    lastFiltered = filtered;
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (page >= totalPages) page = totalPages - 1;
    if (page < 0) page = 0;

    const start = page * PAGE_SIZE;
    const slice = filtered.slice(start, start + PAGE_SIZE);

    if (countEl) {
      const fCount = filtered.filter((n) => n.frontier_only).length;
      countEl.textContent = frontierCount > 0
        ? `${filtered.length.toLocaleString()} nodes (${fCount} frontier)`
        : `${filtered.length.toLocaleString()} declarations`;
    }
    if (pageInfo) {
      const rangeStart = filtered.length ? start + 1 : 0;
      const rangeEnd = start + slice.length;
      pageInfo.textContent = `Page ${page + 1} / ${totalPages} (${rangeStart}–${rangeEnd} of ${filtered.length.toLocaleString()})`;
    }
    if (prevBtn) prevBtn.disabled = page === 0;
    if (nextBtn) nextBtn.disabled = page + 1 >= totalPages || filtered.length === 0;

    tbody.innerHTML = slice
      .map((n, idx) => {
        const kindCls = n.kind === 'assumed' ? 'preliminary' : 'proven';
        const frontierBadge = n.frontier_only
          ? ' <span class="status-pill measured" title="frontier overlay">frontier</span>'
          : '';
        const rowCls = selectedDecl === n.decl ? ' class="lean-row-selected"' : '';
        const shortMod = String(n.module || '').replace(/^Foundation\./, '');
        return `
          <tr data-reg-idx="${start + idx}" data-decl="${escapeHtml(n.decl)}"${rowCls} style="cursor:pointer;">
            <td><button type="button" class="lean-select-result"><code>${breakLeanIdent(n.decl)}</code></button>${frontierBadge}<div style="font-size:0.83em;color:var(--text-soft);margin-top:2px;">${escapeHtml(n.title)}</div></td>
            <td>Rung ${n.rung}</td>
            <td><span class="status-pill ${kindCls}">${escapeHtml(n.kind)}</span></td>
            <td><code>${escapeHtml(n.root)}</code></td>
            <td><code>${escapeHtml((n.axiom_basis || []).join(', '))}</code> &middot; <code>sorry: ${String(n.sorry)}</code></td>
            <td title="${escapeHtml(n.module)}"><code>${breakLeanIdent(shortMod)}</code></td>
          </tr>
        `;
      })
      .join('');
  }

  function focusNodeByDecl(rawDecl) {
    const target = String(rawDecl || '').trim();
    if (!target) return;

    let n = nodeByDecl.get(target);
    if (!n) {
      const low = target.toLowerCase();
      const exactCI = nodes.find((cand) => cand.decl.toLowerCase() === low);
      const suffixHits = exactCI ? [exactCI] : nodes.filter((cand) => cand.decl.toLowerCase().endsWith('.' + low));
      if (suffixHits.length === 1) n = suffixHits[0];
    }

    if (!n) {
      selectedDecl = null;
      if (frontierChk) frontierChk.checked = true;
      if (rungSel) rungSel.value = 'all';
      if (kindSel) kindSel.value = 'all';
      if (rootSel) rootSel.value = 'all';
      if (searchIn) searchIn.value = target;
      page = 0;
      setView('registry');
      if (regInsp) {
        regInsp.hidden = false;
        regInsp.innerHTML = `
          <div><strong>Declaration not found:</strong> <code>${escapeHtml(target)}</code></div>
          <p style="margin:6px 0 0;color:var(--text-soft);">Showing registry search results for <code>${escapeHtml(target)}</code> across all ${totalNodes.toLocaleString()} verified nodes (${fileCount} files).</p>
        `;
      }
      return;
    }

    if (n.frontier_only && frontierChk) frontierChk.checked = true;
    if (rungSel) rungSel.value = 'all';
    if (kindSel) kindSel.value = 'all';
    if (rootSel) rootSel.value = 'all';
    if (searchIn) searchIn.value = '';
    selectedDecl = n.decl;

    const incFrontier = frontierChk?.checked !== false;
    const baseList = indexedNodes.filter((cand) => incFrontier || !cand.frontier_only);
    const idx = baseList.findIndex((cand) => cand.decl === n.decl);
    page = idx >= 0 ? Math.floor(idx / PAGE_SIZE) : 0;

    setView('registry');
    openRegistryInspector(n);
    regInsp?.scrollIntoView?.({ block: 'start' });
  }

  // Wire Story Spine cards
  const storyCards = rootEl.querySelectorAll('[data-story-stage]');
  storyCards.forEach((card) => {
    card.addEventListener('click', () => {
      const stageId = card.dataset.storyStage;
      const st = STORY_STAGES.find((x) => x.id === stageId);
      if (!st) return;
      storyCards.forEach((c) => c.classList.toggle('active', c.dataset.storyStage === stageId));

      const focusNode = nodeByDecl.get(st.focusDecl);
      if (st.view === 'dag') {
        if (dagGroupSel) dagGroupSel.value = st.group || 'all';
        selectedDagMod = st.moduleHint || null;
        setView('dag');
        const modObj = allModules.find((m) => m.id === st.moduleHint);
        if (modObj) inspectDagModule(modObj);
        dagSvg.scrollIntoView?.({ block: 'nearest' });
      } else {
        if (ksFilter) ksFilter.value = st.keystoneFilter || 'all';
        selectedKsDecl = focusNode ? focusNode.decl : null;
        setView('keystone');
        if (focusNode) inspectKeystoneNode(focusNode);
        ksSvg.scrollIntoView?.({ block: 'nearest' });
      }
    });
  });

  tbody?.addEventListener('click', (e) => {
    const tr = e.target.closest('tr[data-reg-idx]');
    if (!tr || !regInsp) return;
    const n = lastFiltered[Number(tr.dataset.regIdx)];
    if (!n) return;
    selectedDecl = n.decl;
    renderRegistry();
    openRegistryInspector(n);
    regInsp.tabIndex = -1;
    regInsp.focus({preventScroll: true});
    regInsp.scrollIntoView({block: 'start'});
  });

  [searchIn, rungSel, kindSel, rootSel, frontierChk].forEach((el) => {
    // Listening for change on the search field replaces the pressed row
    // on blur, between pointerdown and click, swallowing the first click.
    el?.addEventListener(el === searchIn ? 'input' : 'change', () => {
      selectedDecl = null;
      regInsp.hidden = true;
      page = 0;
      renderRegistry();
    });
  });

  resetFiltersBtn?.addEventListener('click', () => {
    if (searchIn) searchIn.value = '';
    if (rungSel) rungSel.value = 'all';
    if (kindSel) kindSel.value = 'all';
    if (rootSel) rootSel.value = 'all';
    if (frontierChk) frontierChk.checked = true;
    selectedDecl = null;
    if (regInsp) regInsp.hidden = true;
    page = 0;
    renderRegistry();
  });

  prevBtn?.addEventListener('click', () => {
    page = Math.max(0, page - 1);
    renderRegistry();
  });
  nextBtn?.addEventListener('click', () => {
    page += 1;
    renderRegistry();
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('themechange', () => {
      renderDag();
      renderKeystone();
    });
  }

  // Search links address files with ?q=, including files with no declarations.
  const reqDecl = getRequestedDecl();
  const query = !reqDecl && typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('q')?.trim()
    : '';
  const requestedModule = query && allModules.find(m => m.id === query);
  if (requestedModule) {
    selectedDagMod = requestedModule.id;
    dagInfraChk.checked = Boolean(requestedModule.is_infra || requestedModule.is_zero_node);
    const group = requestedModule.frontier_only ? 'Frontier' : requestedModule.rung_group;
    dagGroupSel.value = !dagInfraChk.checked && [...dagGroupSel.options].some(o => o.value === group)
      ? group : 'all';
  } else if (query) {
    searchIn.value = query;
    frontierChk.checked = true;
  }
  setView('dag');
  renderKeystone();
  renderRegistry();
  renderMath(rootEl);

  if (reqDecl) {
    focusNodeByDecl(reqDecl);
  } else if (requestedModule) {
    inspectDagModule(requestedModule);
    dagInsp.scrollIntoView({ block: 'center' });
  } else if (query) {
    setView('registry');
    searchIn.scrollIntoView({ block: 'center' });
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('hashchange', () => {
      const nextDecl = getRequestedDecl();
      if (nextDecl) focusNodeByDecl(nextDecl);
    });
  }
}

const autoRoot = typeof document !== 'undefined' && document.getElementById('lean-explorer-root');
if (autoRoot) {
  mountLeanExplorer(autoRoot);
}
