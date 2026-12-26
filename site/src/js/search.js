// Zero-CDN Global Cmd+K / Ctrl+K / "/" Search Modal for Coherence Lattice.
// Lazy-fetches `${ROOT}/data/search_index.json` on first open (0 bytes initial cost),
// with optional on-demand expansion to all Lean 4 declarations via `lean_foundation.json`.

const FACETS = [
  { id: 'all', label: 'All' },
  { id: 'pages', label: 'Pages' },
  { id: 'papers', label: 'Papers' },
  { id: 'lean', label: 'Lean 4' },
  { id: 'glossary', label: 'Glossary' },
  { id: 'problems', label: 'Open Problems' },
  { id: 'program', label: 'Program Map' },
];

const QUICK_STARTS = [
  { kind: 'pages', badge: 'Start Here', title: 'Core Journey (5 Guided Lessons)', sub: 'Plain-English visual walk from coupled oscillators to living minds — no prerequisites', url: '/learn/' },
  { kind: 'pages', badge: 'Mission', title: 'Mission, Values & Open Commons', sub: 'Human–AI coevolution, cosmic coherence alignment & Green Loom two-layer stewardship', url: '/mission/' },
  { kind: 'pages', badge: 'Track 0', title: 'Advanced Math Class (13 Modules)', sub: 'Interactive physics & geometry primers from harmonographs to Lean 4', url: '/curriculum/' },
  { kind: 'pages', badge: 'Track 1', title: 'The Core Law (Foundations)', sub: 'Oscillators, Coherence Capital, CLR, Arrow of Coherence & Memory Basins', url: '/foundations/' },
  { kind: 'pages', badge: 'Track 2', title: 'Zero-NN Analytical Manifold', sub: 'Platonic Rotation, Nematic Lohe, Causal Steering & R3D Chemistry', url: '/manifold/' },
  { kind: 'pages', badge: 'Track 3', title: 'Transformer Anatomy, FoldCore & LoheCore', sub: 'Sphere shell, M1 (Qwen top-10% scope; tangential share not >96% across depth; AUC trace), Fold-KV M5–M8 (corrected labels; Qwen k16 unverified), Gate 18 (Test 1 only; Test 2 negative; post-hoc 100% mid_hidden whitening: whitened_sqrt/whitened_full), Gate 19C narrow passes confounded & LoheCore pending receipts', url: '/lohecore/' },
  { kind: 'pages', badge: 'Track 4', title: 'Living Mind & Geometry of Consciousness', sub: 'Adaptive dK/dt dynamics, holonomy, C1–C5 criteria & 18-organ organism', url: '/mind/' },
  { kind: 'pages', badge: 'Track 5', title: 'Toward Gravity, Matter & Cosmology', sub: 'Candidate lattice physics framework (Tiers A–D), acoustic metamaterials & Tier-D archive', url: '/physics/' },
  { kind: 'lean', badge: 'Lean 4', title: 'Foundation Lean 4 Proof Explorer', sub: 'Interactive constellation, keystone spine & searchable kernel-checked registry', url: '/lean/explorer.html' },
  { kind: 'papers', badge: 'Papers', title: 'Papers & Preprint Archive', sub: 'Manuscripts, live figures, plain-English essays, interactive equations & BibTeX', url: '/papers/' },
  { kind: 'pages', badge: 'Hub', title: 'Ecosystem Map & 10 Repositories', sub: 'Live submodule SHAs, GitHub links, Program Map & Two-Layer Stewardship', url: '/ecosystem/' },
  { kind: 'glossary', badge: 'Glossary', title: 'Unified Mathematical Glossary', sub: 'Plain-language intuitions, formal equations & prerequisite map', url: '/glossary.html' },
  { kind: 'pages', badge: 'Agents', title: 'For Agents (llms.txt & Prompt Builder)', sub: 'Machine-readable feeds, AGENTS.md mirror & role-based audit prompts', url: '/agents/' },
];

export const SEARCH_STOPWORDS = new Set([
  'what', 'is', 'are', 'the', 'a', 'an', 'of', 'to', 'in', 'on', 'for',
  'how', 'why', 'does', 'do', 'about', 'and', 'or',
]);

export function parseSearchQuery(rawQuery) {
  const raw = String(rawQuery || '').trim();
  const norm = normalizeText(raw);
  const allTokens = norm ? norm.split(' ').filter(Boolean) : [];
  const isNaturalQuestion = /^(?:what|why|how|where|when|explain|define)\b/i.test(raw);
  const filtered = allTokens.filter((t) => !SEARCH_STOPWORDS.has(t));
  const tokens = filtered.length > 0 ? filtered : allTokens;
  const effectiveNorm = tokens.join(' ');
  return { raw, norm, allTokens, tokens, effectiveNorm, isNaturalQuestion };
}

export function buildHighlightRegex(tokens) {
  const cleanTokens = (tokens || [])
    .map((t) => String(t || '').trim())
    .filter((t) => t.length >= 2)
    .slice(0, 6);
  if (!cleanTokens.length) return null;
  // Match only at word starts (\b) so short tokens never highlight mid-word (e.g., "is" inside "noise" / "Mission").
  return new RegExp(`\\b(${cleanTokens.map(escapeRegExp).join('|')})`, 'gi');
}

let modalEl = null;
let inputEl = null;
let resultsEl = null;
let facetsEl = null;
let statusEl = null;
let leanJumpBtn = null;

let indexData = null;
let indexPromise = null;
let flatItems = [];
let fullLeanLoaded = false;
let fullLeanLoading = false;
let fullLeanItems = [];

let activeFacet = 'all';
let currentMatches = [];
let activeIdx = 0;
let lastFocusedEl = null;
let isOpen = false;

function trackSelection(item, method) {
  window.posthog?.capture('search_result_selected', {
    result_kind: item?.kind,
    facet: activeFacet,
    query_length: inputEl ? inputEl.value.trim().length : 0,
    input_method: method,
  });
}

function getRoot() {
  if (typeof window !== 'undefined' && typeof window.__COH_ROOT__ === 'string') {
    return window.__COH_ROOT__.replace(/\/$/, '');
  }
  return '.';
}

function resolveUrl(url) {
  if (!url) return '#';
  if (/^(?:https?:|mailto:|#)/.test(url)) return url;
  const root = getRoot();
  if (url === '/') return `${root}/index.html`;
  if (url.startsWith('/')) return `${root}${url}`;
  return `${root}/${url}`;
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeText(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[_\-–—/.,:;()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function flattenIndex(data) {
  const out = [];
  if (!data || typeof data !== 'object') return out;

  for (const p of data.pages || []) {
    const hText = Array.isArray(p.h) ? p.h.join(' · ') : '';
    const urlStr = String(p.u || '');
    const isArchive = urlStr.includes('/physics/alpha/');
    const isCoreJourney = urlStr.startsWith('/learn/');
    const isFoundations = urlStr.startsWith('/foundations/');
    out.push({
      kind: 'pages',
      badge: isArchive ? 'Archive · Tier D' : (p.tl || p.tr || 'Page'),
      title: p.t || p.u,
      sub: p.s || hText || '',
      meta: hText,
      url: p.u,
      isArchive,
      isCoreJourney,
      isFoundations,
      penalty: isArchive ? 24 : (isCoreJourney ? -8 : 0),
      hayTitle: normalizeText(p.t),
      hayKey: normalizeText(`${p.u} ${p.tr || ''} ${p.tl || ''}`),
      hayBody: normalizeText(`${p.s || ''} ${hText} ${p.k || ''}`),
      rawTitle: String(p.t || ''),
    });
  }

  for (const d of data.demos || []) {
    out.push({
      kind: 'pages',
      badge: 'Interactive Lab',
      title: d.t || '',
      sub: d.d || '',
      meta: d.c || '',
      url: d.u,
      penalty: -4,
      hayTitle: normalizeText(d.t),
      hayKey: normalizeText(`demo lab interactive ${d.c || ''} ${d.u || ''}`),
      hayBody: normalizeText(d.d),
      rawTitle: String(d.t || ''),
    });
  }

  for (const p of data.papers || []) {
    const ver = p.v ? ` (${p.v})` : '';
    out.push({
      kind: 'papers',
      badge: `${p.n || 'Paper'}${ver}`,
      title: p.t || p.sl,
      sub: p.s || '',
      meta: [p.st, p.r, p.m].filter(Boolean).join(' · '),
      url: p.u,
      penalty: -5,
      hayTitle: normalizeText(`${p.n || ''} ${p.t || ''}`),
      hayKey: normalizeText(`${p.sl || ''} ${p.r || ''} ${p.st || ''} ${p.tr || ''}`),
      hayBody: normalizeText(`${p.s || ''} ${p.m || ''}`),
      rawTitle: String(p.t || ''),
    });
  }

  for (const g of data.glossary || []) {
    out.push({
      kind: 'glossary',
      badge: g.st || 'Glossary',
      title: g.t || g.id,
      sub: g.i || '',
      meta: g.tr ? `Track: ${g.tr}` : 'Glossary',
      url: g.u || `/glossary.html#${encodeURIComponent(g.id || '')}`,
      penalty: -3,
      hayTitle: normalizeText(`${g.t || ''} ${g.id || ''}`),
      hayKey: normalizeText(`${g.id || ''} ${g.tr || ''} ${g.st || ''}`),
      hayBody: normalizeText(g.i || ''),
      rawTitle: String(g.t || ''),
    });
  }

  for (const op of data.open_problems || []) {
    out.push({
      kind: 'problems',
      badge: op.d || 'Open Problem',
      title: op.t || op.id,
      sub: op.s || '',
      meta: op.sec || 'Open Problems',
      url: op.u || `/contribute/#${encodeURIComponent(op.id || '')}`,
      penalty: 0,
      hayTitle: normalizeText(op.t),
      hayKey: normalizeText(`${op.id || ''} ${op.d || ''} ${op.sec || ''}`),
      hayBody: normalizeText(op.s || ''),
      rawTitle: String(op.t || ''),
    });
  }

  for (const pm of data.program_map || []) {
    out.push({
      kind: 'program',
      badge: pm.ti || 'Program Map',
      title: pm.t || pm.id,
      sub: pm.s || '',
      meta: pm.r || '',
      url: pm.u || `/ecosystem/#${encodeURIComponent(pm.id || '')}`,
      penalty: 0,
      hayTitle: normalizeText(pm.t),
      hayKey: normalizeText(`${pm.id || ''} ${pm.ti || ''} ${pm.r || ''}`),
      hayBody: normalizeText(pm.s || ''),
      rawTitle: String(pm.t || ''),
    });
  }

  for (const ks of data.lean_keystones || []) {
    const shortDecl = String(ks.d || '').split('.').slice(-2).join('.');
    out.push({
      kind: 'lean',
      badge: ks.k === 'assumed' ? 'Lean 4 · Assumed' : 'Lean 4 · Keystone',
      title: shortDecl || ks.d,
      sub: ks.t || ks.d,
      meta: ks.d,
      url: ks.u || `/lean/explorer.html?node=${encodeURIComponent(ks.d || '')}`,
      penalty: -4,
      hayTitle: normalizeText(`${shortDecl} ${ks.d || ''}`),
      hayKey: normalizeText(`${ks.d || ''} ${ks.m || ''} ${ks.k || ''} rung ${ks.r ?? ''}`),
      hayBody: normalizeText(ks.t || ''),
      rawTitle: String(ks.d || ''),
    });
  }

  for (const mod of data.lean_modules || []) {
    out.push({
      kind: 'lean',
      badge: `Lean Module · ${mod.n ?? 0} decls`,
      title: mod.id || '',
      sub: `${mod.g || 'Foundation'} (${mod.n ?? 0} kernel-checked declarations)`,
      meta: mod.id || '',
      url: mod.u || `/lean/explorer.html?q=${encodeURIComponent(mod.id || '')}`,
      penalty: 6,
      hayTitle: normalizeText(mod.id),
      hayKey: normalizeText(`${mod.id || ''} ${mod.g || ''}`),
      hayBody: '',
      rawTitle: String(mod.id || ''),
    });
  }

  return out;
}

async function ensureIndexLoaded() {
  if (indexData) return indexData;
  if (!indexPromise) {
    const url = resolveUrl('/data/search_index.json');
    indexPromise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        indexData = data;
        flatItems = flattenIndex(data);
        return data;
      })
      .catch((err) => {
        indexPromise = null;
        throw err;
      });
  }
  return indexPromise;
}

async function loadAllLeanDeclarations() {
  if (fullLeanLoaded || fullLeanLoading) return;
  fullLeanLoading = true;
  if (leanJumpBtn) {
    leanJumpBtn.disabled = true;
    leanJumpBtn.textContent = 'Loading all Lean 4 declarations…';
  }
  try {
    const res = await fetch(resolveUrl('/data/lean_foundation.json'));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const existingDecls = new Set(
      flatItems.filter((it) => it.kind === 'lean').map((it) => it.meta)
    );
    const nodes = data.nodes || [];
    const added = [];
    for (const n of nodes) {
      if (!n?.decl || existingDecls.has(n.decl)) continue;
      const shortDecl = n.decl.split('.').slice(-2).join('.');
      added.push({
        kind: 'lean',
        badge: n.kind === 'assumed' ? 'Lean 4 · Assumed' : `Lean 4 · Rung ${n.rung ?? 0}`,
        title: shortDecl,
        sub: n.title || n.decl,
        meta: n.decl,
        url: `/lean/explorer.html?node=${encodeURIComponent(n.decl)}`,
        penalty: 2,
        hayTitle: normalizeText(`${shortDecl} ${n.decl}`),
        hayKey: normalizeText(`${n.decl} ${n.module || ''} ${n.kind || ''}`),
        hayBody: normalizeText(n.title || ''),
        rawTitle: n.decl,
      });
    }
    fullLeanItems = added;
    fullLeanLoaded = true;
    if (leanJumpBtn) {
      leanJumpBtn.textContent = `All ${nodes.length.toLocaleString('en-US')} Lean 4 declarations loaded`;
    }
    renderResults();
  } catch (err) {
    if (leanJumpBtn) {
      leanJumpBtn.disabled = false;
      leanJumpBtn.textContent = 'Open Lean 4 Explorer →';
    }
    if (statusEl) {
      statusEl.textContent = `Could not load full Lean index (${err.message}).`;
    }
  } finally {
    fullLeanLoading = false;
  }
}

function fuzzySubseqScore(needle, haystack) {
  if (!needle || !haystack || needle.length < 3) return 0;
  let ni = 0;
  let spanStart = -1;
  let spanEnd = -1;
  for (let hi = 0; hi < haystack.length && ni < needle.length; hi++) {
    if (haystack[hi] === needle[ni]) {
      if (spanStart === -1) spanStart = hi;
      spanEnd = hi;
      ni++;
    }
  }
  if (ni !== needle.length) return 0;
  const compactness = needle.length / Math.max(1, spanEnd - spanStart + 1);
  return compactness >= 0.4 ? Math.round(10 * compactness) : 0;
}

function hasWordPrefix(hay, tok) {
  if (!hay || !tok) return false;
  return hay === tok || hay.startsWith(tok + ' ') || hay.includes(' ' + tok);
}

function hasExactWord(hay, tok) {
  if (!hay || !tok) return false;
  return hay === tok || hay.startsWith(tok + ' ') || hay.endsWith(' ' + tok) || hay.includes(' ' + tok + ' ');
}

export function scoreItem(item, rawQuery, normQuery, tokens, isNaturalQuestion = false) {
  const parsed =
    typeof rawQuery === 'object' && rawQuery !== null
      ? rawQuery
      : {
          raw: String(rawQuery || ''),
          effectiveNorm: String(normQuery || ''),
          tokens: Array.isArray(tokens) ? tokens : [],
          isNaturalQuestion: Boolean(isNaturalQuestion),
        };
  const effNorm = parsed.effectiveNorm || '';
  const toks = parsed.tokens || [];
  if (!effNorm || !toks.length) return 0;

  const rawTitleLower = String(item.rawTitle || item.title || '').toLowerCase();
  let score = 0;

  if (rawTitleLower === effNorm || item.hayTitle === effNorm) {
    score += 145;
  } else if (rawTitleLower.startsWith(effNorm) || item.hayTitle.startsWith(effNorm)) {
    score += 96;
  } else if (hasExactWord(item.hayTitle, effNorm)) {
    score += 78;
  } else if (item.hayTitle.includes(effNorm)) {
    score += 56;
  } else if (item.hayKey.includes(effNorm)) {
    score += 42;
  } else if (item.hayBody.includes(effNorm)) {
    score += 24;
  }

  let matchedTokens = 0;
  let titleHits = 0;
  for (const tok of toks) {
    let ts = 0;
    if (hasExactWord(item.hayTitle, tok)) {
      ts = 36;
      titleHits++;
    } else if (hasWordPrefix(item.hayTitle, tok)) {
      ts = 28;
      titleHits++;
    } else if (item.hayTitle.includes(tok)) {
      ts = 16;
      titleHits++;
    } else if (hasWordPrefix(item.hayKey, tok)) {
      ts = 18;
    } else if (item.hayKey.includes(tok)) {
      ts = 12;
    } else if (hasWordPrefix(item.hayBody, tok)) {
      ts = 11;
    } else if (item.hayBody.includes(tok)) {
      ts = 7;
    } else {
      ts = fuzzySubseqScore(tok, item.hayTitle);
    }
    if (ts > 0) {
      matchedTokens++;
      score += ts;
    }
  }

  if (toks.length > 1 && matchedTokens < toks.length) {
    if (matchedTokens === 0) return 0;
    score = Math.floor(score * (matchedTokens / toks.length) * 0.65);
  } else if (toks.length === 1 && matchedTokens === 0 && score === 0) {
    return 0;
  }

  if (score <= 0) return 0;

  // Natural-language questions ("what is...", "how does...", "why...") prioritize Core Journey lessons & Glossary definitions
  if (parsed.isNaturalQuestion) {
    if (item.isCoreJourney) {
      score += titleHits > 0 ? 54 : 30;
      if (item.url === '/learn/01-coherence-theorem.html' && toks.some((t) => t.startsWith('coher'))) {
        score += 26;
      }
    } else if (item.kind === 'glossary') {
      score += titleHits > 0 ? 44 : 20;
    } else if (item.isFoundations) {
      score += titleHits > 0 ? 18 : 8;
    }
  }

  score -= item.penalty || 0;
  const isArchive =
    Boolean(item.isArchive) ||
    /\barchive\b|\btier[- ]d\b/i.test(String(item.badge || '')) ||
    String(item.url || '').includes('/physics/alpha/');
  if (isArchive) {
    score = Math.round(score * 0.25);
  }

  return Math.max(1, score);
}

export function rankSearchItems(pool, rawQuery, facet = 'all', limit = 40) {
  const parsed = parseSearchQuery(rawQuery);
  if (!parsed.effectiveNorm) return [];
  const scored = [];
  for (const item of pool) {
    if (facet !== 'all' && item.kind !== facet) continue;
    const sc = scoreItem(item, parsed);
    if (sc > 0) scored.push({ item, sc });
  }
  scored.sort((a, b) => b.sc - a.sc || a.item.title.localeCompare(b.item.title));
  return scored.slice(0, limit).map((s) => s.item);
}

function appendHighlighted(el, text, tokens) {
  const str = String(text || '');
  const re = buildHighlightRegex(tokens);
  if (!re || !str) {
    el.textContent = str;
    return;
  }
  let last = 0;
  let m;
  while ((m = re.exec(str)) !== null) {
    if (m.index > last) {
      el.appendChild(document.createTextNode(str.slice(last, m.index)));
    }
    const mark = document.createElement('mark');
    mark.className = 'search-mark';
    mark.textContent = m[0];
    el.appendChild(mark);
    last = re.lastIndex;
    if (m[0].length === 0) re.lastIndex++;
  }
  if (last < str.length) {
    el.appendChild(document.createTextNode(str.slice(last)));
  }
}

function renderResults() {
  if (!resultsEl || !inputEl) return;
  const rawQuery = inputEl.value.trim();
  const parsed = parseSearchQuery(rawQuery);
  const highlightTokens = parsed.tokens;

  const pool = fullLeanLoaded ? flatItems.concat(fullLeanItems) : flatItems;
  let matches = [];

  if (!parsed.effectiveNorm) {
    if (activeFacet === 'all') {
      matches = QUICK_STARTS;
    } else {
      matches = pool.filter((it) => it.kind === activeFacet).slice(0, 24);
    }
  } else {
    matches = rankSearchItems(pool, rawQuery, activeFacet, 40);
  }

  currentMatches = matches;
  activeIdx = Math.min(activeIdx, Math.max(0, matches.length - 1));

  resultsEl.textContent = '';

  if (statusEl) {
    if (!indexData) {
      statusEl.textContent = 'Loading search index…';
    } else if (!parsed.effectiveNorm) {
      const leanTotal = indexData.meta?.lean_total || 3203;
      statusEl.textContent =
        activeFacet === 'all'
          ? `Quick jumps · ${flatItems.length.toLocaleString('en-US')} indexed items (+ ${leanTotal.toLocaleString('en-US')} Lean 4 declarations)`
          : `Showing ${matches.length} ${FACETS.find((f) => f.id === activeFacet)?.label || ''} entries`;
    } else {
      statusEl.textContent = `${matches.length} ${matches.length === 1 ? 'result' : 'results'} for “${rawQuery}”`;
    }
  }

  if (matches.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = parsed.effectiveNorm
      ? `No matches in ${activeFacet === 'all' ? 'the lightweight index' : activeFacet} for “${rawQuery}”.`
      : 'Type to search pages, papers, Lean 4 declarations, glossary terms, open problems, or program map entries.';
    resultsEl.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  matches.forEach((item, idx) => {
    const a = document.createElement('a');
    a.className = idx === activeIdx ? 'search-result active' : 'search-result';
    a.href = resolveUrl(item.url);
    a.setAttribute('role', 'option');
    a.setAttribute('aria-selected', idx === activeIdx ? 'true' : 'false');
    a.dataset.idx = String(idx);

    const head = document.createElement('div');
    head.className = 'search-result-head';

    const titleEl = document.createElement('span');
    titleEl.className = 'search-result-title';
    appendHighlighted(titleEl, item.title, highlightTokens);

    const metaEl = document.createElement('span');
    metaEl.className = 'search-result-meta';
    metaEl.textContent = item.badge || item.kind;

    head.appendChild(titleEl);
    head.appendChild(metaEl);
    a.appendChild(head);

    if (item.sub) {
      const subEl = document.createElement('div');
      subEl.className = 'search-result-snippet';
      appendHighlighted(subEl, item.sub, highlightTokens);
      a.appendChild(subEl);
    }

    if (item.meta && item.meta !== item.sub) {
      const extraEl = document.createElement('div');
      extraEl.className = 'search-result-meta';
      appendHighlighted(extraEl, item.meta, highlightTokens);
      a.appendChild(extraEl);
    }

    a.addEventListener('mouseenter', () => setActiveIndex(idx, false));
    a.addEventListener('click', () => {
      trackSelection(item, 'click');
      closeSearch();
    });
    frag.appendChild(a);
  });

  resultsEl.appendChild(frag);
}

function setActiveIndex(nextIdx, scroll = true) {
  if (!resultsEl || !currentMatches.length) return;
  const bounded = ((nextIdx % currentMatches.length) + currentMatches.length) % currentMatches.length;
  activeIdx = bounded;
  const nodes = resultsEl.querySelectorAll('.search-result');
  nodes.forEach((node, i) => {
    const active = i === activeIdx;
    node.classList.toggle('active', active);
    node.setAttribute('aria-selected', active ? 'true' : 'false');
    if (active && scroll) {
      node.scrollIntoView({ block: 'nearest' });
    }
  });
}

function buildModal() {
  if (modalEl) return modalEl;

  const root = document.createElement('div');
  root.className = 'search-modal';
  root.id = 'coh-search-modal';
  root.hidden = true;

  const backdrop = document.createElement('div');
  backdrop.className = 'search-backdrop';
  backdrop.addEventListener('click', closeSearch);

  const dialog = document.createElement('div');
  dialog.className = 'search-dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Search Coherence Lattice');

  const inputRow = document.createElement('div');
  inputRow.className = 'search-header';

  const icon = document.createElement('span');
  icon.className = 'search-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML =
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  inputEl = document.createElement('input');
  inputEl.type = 'search';
  inputEl.className = 'search-modal-input';
  inputEl.id = 'coh-search-input';
  inputEl.placeholder = 'Search pages, papers, Lean 4 declarations, glossary, FoldCore, Procrustes…';
  inputEl.autocomplete = 'off';
  inputEl.spellcheck = false;
  inputEl.setAttribute('aria-label', 'Search Coherence Lattice');

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'search-close';
  closeBtn.setAttribute('aria-label', 'Close search');
  closeBtn.textContent = 'Esc';
  closeBtn.addEventListener('click', closeSearch);

  inputRow.appendChild(icon);
  inputRow.appendChild(inputEl);
  inputRow.appendChild(closeBtn);

  facetsEl = document.createElement('div');
  facetsEl.className = 'search-facets';
  facetsEl.setAttribute('role', 'tablist');
  facetsEl.setAttribute('aria-label', 'Filter search by category');

  for (const f of FACETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = f.id === activeFacet ? 'search-facet active' : 'search-facet';
    btn.dataset.facet = f.id;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', f.id === activeFacet ? 'true' : 'false');
    btn.textContent = f.label;
    btn.addEventListener('click', () => {
      activeFacet = f.id;
      activeIdx = 0;
      facetsEl.querySelectorAll('.search-facet').forEach((b) => {
        const isAct = b.dataset.facet === activeFacet;
        b.classList.toggle('active', isAct);
        b.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
      renderResults();
      inputEl?.focus();
    });
    facetsEl.appendChild(btn);
  }

  statusEl = document.createElement('div');
  statusEl.className = 'search-status';
  statusEl.style.cssText = 'padding:6px 14px;font-family:var(--font-mono);font-size:0.7rem;color:var(--text-faint);background:var(--surface);border-bottom:1px solid var(--rule);';
  statusEl.setAttribute('aria-live', 'polite');

  resultsEl = document.createElement('div');
  resultsEl.className = 'search-results';
  resultsEl.setAttribute('role', 'listbox');
  resultsEl.setAttribute('aria-label', 'Search results');

  const footer = document.createElement('div');
  footer.className = 'search-footer';

  const hints = document.createElement('span');
  hints.className = 'search-hints';
  hints.textContent = '↑↓ navigate · Enter open · Esc close';

  const leanActions = document.createElement('div');
  leanActions.className = 'search-lean-actions';
  leanActions.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;';

  leanJumpBtn = document.createElement('button');
  leanJumpBtn.type = 'button';
  leanJumpBtn.className = 'search-facet';
  leanJumpBtn.textContent = 'Search all Lean 4 declarations';
  leanJumpBtn.addEventListener('click', () => {
    if (!fullLeanLoaded) {
      activeFacet = 'lean';
      facetsEl.querySelectorAll('.search-facet').forEach((b) => {
        const isAct = b.dataset.facet === 'lean';
        b.classList.toggle('active', isAct);
        b.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
      loadAllLeanDeclarations();
    } else {
      const q = inputEl?.value.trim();
      const target = q
        ? `/lean/explorer.html?q=${encodeURIComponent(q)}`
        : '/lean/explorer.html';
      closeSearch();
      window.location.href = resolveUrl(target);
    }
  });

  const explorerLink = document.createElement('a');
  explorerLink.className = 'search-explorer-link';
  explorerLink.href = resolveUrl('/lean/explorer.html');
  explorerLink.textContent = 'Lean 4 Explorer ↗';
  explorerLink.addEventListener('click', () => closeSearch());

  leanActions.appendChild(leanJumpBtn);
  leanActions.appendChild(explorerLink);

  footer.appendChild(hints);
  footer.appendChild(leanActions);

  dialog.appendChild(inputRow);
  dialog.appendChild(facetsEl);
  dialog.appendChild(statusEl);
  dialog.appendChild(resultsEl);
  dialog.appendChild(footer);
  root.appendChild(backdrop);
  root.appendChild(dialog);

  inputEl.addEventListener('input', () => {
    activeIdx = 0;
    renderResults();
  });

  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(activeIdx + 1, true);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(activeIdx - 1, true);
    } else if (e.key === 'Enter' && document.activeElement === inputEl) {
      const target = currentMatches[activeIdx];
      if (target) {
        e.preventDefault();
        trackSelection(target, 'enter');
        closeSearch();
        window.location.href = resolveUrl(target.url);
      }
    }
  });

  document.body.appendChild(root);
  modalEl = root;
  return modalEl;
}

export async function openSearch(initialQuery = '') {
  buildModal();
  if (!isOpen) {
    lastFocusedEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  isOpen = true;
  modalEl.hidden = false;
  modalEl.style.display = '';
  modalEl.classList.add('open');
  document.documentElement.classList.add('search-open');

  if (typeof initialQuery === 'string' && initialQuery.length > 0 && inputEl) {
    inputEl.value = initialQuery;
  }
  activeIdx = 0;
  renderResults();
  requestAnimationFrame(() => {
    inputEl?.focus();
    inputEl?.select();
  });

  if (!indexData) {
    try {
      await ensureIndexLoaded();
      if (leanJumpBtn && indexData?.meta?.lean_total) {
        leanJumpBtn.textContent = `Search all ${Number(indexData.meta.lean_total).toLocaleString('en-US')} Lean 4 declarations`;
      }
      renderResults();
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = `Search index unavailable (${err.message}).`;
      }
    }
  }
}

export function closeSearch() {
  if (!modalEl || !isOpen) return;
  isOpen = false;
  modalEl.hidden = true;
  modalEl.style.display = 'none';
  modalEl.classList.remove('open');
  document.documentElement.classList.remove('search-open');
  if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
    lastFocusedEl.focus();
  }
  lastFocusedEl = null;
}

export function toggleSearch() {
  if (isOpen) closeSearch();
  else openSearch();
}

export function initSearch() {
  if (typeof window === 'undefined' || window.__COH_SEARCH_BOUND__) return;
  window.__COH_SEARCH_BOUND__ = true;
  window.__cohOpenSearch = openSearch;

  const btn = document.getElementById('open-search-btn');
  if (btn) {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openSearch();
    });
  }

  document.addEventListener('keydown', (e) => {
    const key = e.key;
    if ((e.metaKey || e.ctrlKey) && key.toLowerCase() === 'k') {
      e.preventDefault();
      toggleSearch();
      return;
    }
    if (key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isOpen) {
      const active = document.activeElement;
      const tag = active?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || active?.isContentEditable) {
        return;
      }
      e.preventDefault();
      openSearch();
    }
  });
}

if (typeof window !== 'undefined') {
  window.__cohOpenSearch = openSearch;
}

export default openSearch;
