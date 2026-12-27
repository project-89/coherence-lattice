// Adversarial & invariant tests for math, Bessel R0(K), Lean 4 declarations, and R3D consistency.
// Run with: npm test

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import { bessel_I0_scaled, bessel_I1_scaled, R0, K_BKT } from './common.js';
import { SYMBOL_LEXICON, EQUATION_CATALOG, resolveSymbolMap } from './equations.js';
import { STORY_STAGES, THEOREM_META } from './lean/theorems_meta.js';
import { parseSearchQuery, buildHighlightRegex, flattenIndex, rankSearchItems } from './search.js';
import {
  lintFramingText as lintFraming,
  lintEpistemicClaims as lintEpistemic,
  FRAMING_LINT_UNIT_CASES,
  EPISTEMIC_CLAIM_UNIT_CASES,
} from '../../qa/lib/tiers/tier4.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const EXPLORABLE = path.resolve(__dirname, '../..');

let passed = 0;
let failed = 0;

function check(name, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  \x1b[32m✓\x1b[0m  ${name}`);
  } else {
    failed++;
    console.log(`  \x1b[31m✗\x1b[0m  ${name}   ${detail}`);
  }
}

console.log('\n\x1b[1m[math test 1] Bessel R0(K) & scaled I0/I1 overflow/monotonicity\x1b[0m');
{
  const ks = [0, 1e-12, K_BKT, 50, 710, 800, 1e6];
  const vals = ks.map((k) => R0(k));
  for (let i = 0; i < ks.length; i++) {
    const k = ks[i];
    const v = vals[i];
    check(
      `R0(${k}) finite and in [0, 1]`,
      Number.isFinite(v) && v >= 0 && v <= 1,
      `got ${v}`
    );
  }
  for (let i = 1; i < vals.length; i++) {
    check(
      `R0(${ks[i]}) > R0(${ks[i - 1]}) strictly monotonic`,
      vals[i] > vals[i - 1],
      `${vals[i]} vs ${vals[i - 1]}`
    );
  }
  check('R0(2/pi) ≈ 0.30320246', Math.abs(R0(K_BKT) - 0.30320246) < 1e-7, `got ${R0(K_BKT)}`);
  check('R0(800) ≈ 1 - 1/1600', Math.abs(R0(800) - (1 - 1 / 1600)) < 1e-5, `got ${R0(800)}`);
  check('R0(-800) === -R0(800)', Math.abs(R0(-800) + R0(800)) < 1e-15, `got ${R0(-800)}`);
  check(
    'scaled Bessel finite at K=800',
    Number.isFinite(bessel_I0_scaled(800)) && Number.isFinite(bessel_I1_scaled(800))
  );
}

console.log('\n\x1b[1m[math test 2] Lean 4 declarations & keystones integrity\x1b[0m');
{
  const leanData = JSON.parse(fs.readFileSync(path.join(EXPLORABLE, 'src/data/lean_foundation.json'), 'utf8'));
  const declSet = new Set(leanData.nodes.map((n) => n.decl));

  const missingMeta = Object.keys(THEOREM_META).filter((k) => !declSet.has(k));
  check(
    `100% of THEOREM_META keys (${Object.keys(THEOREM_META).length}) exist in lean_foundation.json`,
    missingMeta.length === 0,
    `missing: ${missingMeta.join(', ')}`
  );

  const missingStages = STORY_STAGES.filter((s) => !declSet.has(s.focusDecl)).map((s) => `${s.id}:${s.focusDecl}`);
  check(
    `100% of STORY_STAGES[].focusDecl (${STORY_STAGES.length}) exist in lean_foundation.json`,
    missingStages.length === 0,
    `missing: ${missingStages.join(', ')}`
  );

  const explorerSrc = fs.readFileSync(path.join(EXPLORABLE, 'src/js/lean/explorer.js'), 'utf8');
  const spineMatch = explorerSrc.match(/const spineKeyDecls = \[([\s\S]*?)\]/);
  const spineDecls = spineMatch ? [...spineMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
  const missingSpine = spineDecls.filter((d) => !declSet.has(d));
  check(
    `100% of explorer.js spineKeyDecls (${spineDecls.length}) exist in lean_foundation.json`,
    spineDecls.length >= 5 && missingSpine.length === 0,
    `missing: ${missingSpine.join(', ')}`
  );

  const ingestSrc = fs.readFileSync(path.join(EXPLORABLE, 'scripts/ingest_data.mjs'), 'utf8');
  const candMatch = ingestSrc.match(/const candidateKeystones = \[([\s\S]*?)\];/);
  const cands = candMatch ? [...candMatch[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
  const missingCands = cands.filter((d) => !declSet.has(d));
  check(
    `100% of ingest_data.mjs candidateKeystones (${cands.length}) exist in lean_foundation.json`,
    cands.length >= 25 && missingCands.length === 0,
    `missing: ${missingCands.join(', ')}`
  );

  const missingKeystones = (leanData.keystone_ids || []).filter((id) => !declSet.has(id));
  check(
    `100% of lean_foundation.json keystone_ids (${(leanData.keystone_ids || []).length}) exist in nodes[]`,
    (leanData.keystone_ids || []).length >= 20 && missingKeystones.length === 0,
    `missing: ${missingKeystones.join(', ')}`
  );
}

console.log('\n\x1b[1m[math test 3] R3D benchmark schema & static prose consistency\x1b[0m');
{
  const man = JSON.parse(fs.readFileSync(path.join(EXPLORABLE, 'src/data/e1_e7_manifold.json'), 'utf8'));
  const status = man.r3d_t1_t7?.e7c_benchmark?.status;
  check('r3d_t1_t7.e7c_benchmark.status is available', status === 'available', `got ${status}`);
  if (status === 'available') {
    const idxHtml = fs.readFileSync(path.join(EXPLORABLE, 'src/pages/index.html'), 'utf8');
    const r3dHtml = fs.readFileSync(path.join(EXPLORABLE, 'src/pages/manifold/05-molecular-electron-density-r3d.html'), 'utf8');
    check(
      'index.html has no stale "benchmark in-flight" prose when available',
      !/benchmark in-flight/i.test(idxHtml)
    );
    check(
      '05-molecular-electron-density-r3d.html has no stale "remains pending" prose when available',
      !/remains pending/i.test(r3dHtml)
    );
  }
}

console.log('\n\x1b[1m[math test 4] Interactive color-coded equations & pronunciation lexicon integrity\x1b[0m');
{
  const katexPath = path.join(EXPLORABLE, 'dist/vendor/katex/katex.min.js');
  const katexSandbox = { module: { exports: {} }, exports: {}, self: {} };
  vm.runInNewContext(fs.readFileSync(katexPath, 'utf8'), katexSandbox);
  const katex = katexSandbox.module.exports;
  const katexOpts = {
    displayMode: true,
    throwOnError: true,
    strict: false,
    trust: (ctx) => ctx.command === '\\htmlClass' || ctx.command === '\\htmlData',
  };

  function walkFiles(dir, ext) {
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) out.push(...walkFiles(p, ext));
      else if (ent.name.endsWith(ext)) out.push(p);
    }
    return out;
  }

  // 4a. Every SYMBOL_LEXICON entry has non-empty name, pronounce, description
  const incompleteLex = Object.entries(SYMBOL_LEXICON).filter(
    ([, v]) => !v?.name || !v?.pronounce || !v?.description
  );
  check(
    `100% of SYMBOL_LEXICON entries (${Object.keys(SYMBOL_LEXICON).length}) have name, pronounce, and description`,
    incompleteLex.length === 0,
    `incomplete: ${incompleteLex.map(([k]) => k).join(', ')}`
  );

  // Collect all custom keys declared in wireEquation() calls across src/js/ and inline scripts in src/pages/
  const scriptSources = [
    ...walkFiles(path.join(EXPLORABLE, 'src/js'), '.js'),
    ...walkFiles(path.join(EXPLORABLE, 'src/pages'), '.html'),
  ];
  const wiredEqMaps = new Map();
  const missingJsPronounce = [];
  for (const f of scriptSources) {
    if (f.endsWith('common.js') || f.endsWith('equations.js') || f.endsWith('math.test.mjs')) continue;
    const src = fs.readFileSync(f, 'utf8');
    const reCall = /wireEquation\(\s*['"]([^'"]+)['"]\s*,\s*\{([\s\S]*?)\n[ \t]*\}\s*\);/g;
    let m;
    while ((m = reCall.exec(src)) !== null) {
      const eqId = m[1];
      const body = m[2];
      const keys = wiredEqMaps.get(eqId) || new Set();
      const entryRe = /^[ \t]*([A-Za-z0-9_]+)\s*:\s*\{([\s\S]*?)\n[ \t]*\},?/gm;
      let em;
      while ((em = entryRe.exec(body)) !== null) {
        const key = em[1];
        const entryBody = em[2];
        keys.add(key);
        if (!/pronounce\s*:/.test(entryBody)) {
          missingJsPronounce.push(`${path.relative(EXPLORABLE, f)}:${eqId}.${key}`);
        }
      }
      wiredEqMaps.set(eqId, keys);
    }
  }
  check(
    '100% of custom wireEquation() entries in src/ specify pronounce',
    missingJsPronounce.length === 0,
    `missing pronounce: ${missingJsPronounce.join(', ')}`
  );

  // 4b. Scan all HTML pages: every display $$...$$ must parse cleanly in KaTeX and carry >=2 color-coded interactive symbols
  const htmlFiles = walkFiles(path.join(EXPLORABLE, 'src/pages'), '.html');
  const katexErrors = [];
  const staticDisplayEqs = [];
  const unresolvedPageSyms = [];
  let pageDisplayCount = 0;

  for (const f of htmlFiles) {
    if (f.endsWith('glossary.html')) continue;
    const html = fs.readFileSync(f, 'utf8');
    const rel = path.relative(path.join(EXPLORABLE, 'src/pages'), f);
    // Strip script blocks so we only test rendered HTML equations
    const stripped = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');

    // Check every $$...$$ display block
    const ddRe = /\$\$([\s\S]*?)\$\$/g;
    let dm;
    while ((dm = ddRe.exec(stripped)) !== null) {
      pageDisplayCount++;
      const tex = dm[1];
      if (/<[a-zA-Z!/?]/.test(tex)) {
        katexErrors.push(`${rel}: unescaped HTML-like "<" inside $$...$$ (use \\lt or &lt;)`);
      }
      try {
        const rendered = katex.renderToString(tex, katexOpts);
        const syms = [...rendered.matchAll(/data-symbol="([^"]+)"/g)].map((x) => x[1]);
        if (syms.length < 2) {
          staticDisplayEqs.push(`${rel} (${syms.length} symbols)`);
        }
        // Locate enclosing container id if present
        const before = stripped.slice(Math.max(0, dm.index - 1600), dm.index);
        const idMatches = [...before.matchAll(/class="[^"]*(?:math-block|equation-block)[^"]*"[^>]*id="([^"]+)"|id="([^"]+)"[^>]*class="[^"]*(?:math-block|equation-block)[^"]*"/g)];
        const eqId = idMatches.length ? (idMatches[idMatches.length - 1][1] || idMatches[idMatches.length - 1][2]) : '';
        const merged = resolveSymbolMap(eqId, {});
        const customKeys = wiredEqMaps.get(eqId) || new Set();
        for (const s of syms) {
          if (!merged[s] && !customKeys.has(s)) {
            unresolvedPageSyms.push(`${rel}#${eqId || '?'}:${s}`);
          }
        }
      } catch (err) {
        katexErrors.push(`${rel}: ${err.message}`);
      }
    }
  }
  check(
    `All ${pageDisplayCount} page display equations compile cleanly in vendored KaTeX`,
    pageDisplayCount >= 45 && katexErrors.length === 0,
    katexErrors.join(' | ')
  );
  check(
    `Zero unannotated static display equations remain across all ${htmlFiles.length} pages`,
    staticDisplayEqs.length === 0,
    staticDisplayEqs.join(', ')
  );
  check(
    '100% of page equation data-symbol keys resolve in lexicon or wireEquation',
    unresolvedPageSyms.length === 0,
    unresolvedPageSyms.join(', ')
  );

  // 4c. Validate unified src/data/glossary.json (>= 60 entries, KaTeX formulas & 0 unresolved symbols)
  const glossJsonPath = path.join(EXPLORABLE, 'src/data/glossary.json');
  const glossErrors = [];
  let glossList = [];
  let glossFormulaCount = 0;
  let glossInteractiveCount = 0;
  if (!fs.existsSync(glossJsonPath)) {
    glossErrors.push('missing src/data/glossary.json');
  } else {
    try {
      const rawGloss = JSON.parse(fs.readFileSync(glossJsonPath, 'utf8'));
      glossList = Array.isArray(rawGloss) ? rawGloss : rawGloss.terms || rawGloss.entries || [];
      for (const entry of glossList) {
        const key = entry.key || entry.id || entry.slug;
        if (!key || !entry.term || !entry.intuition) {
          glossErrors.push(`entry missing key/term/intuition: ${JSON.stringify(key || entry.term)}`);
          continue;
        }
        const rawTex = String(entry.formal_tex || entry.formal || '').trim();
        if (!rawTex) continue;
        const tex = rawTex.replace(/^\$\$|\$\$$/g, '').replace(/^\$|\$$/g, '').trim();
        if (!tex) continue;
        glossFormulaCount++;
        try {
          const rendered = katex.renderToString(tex, katexOpts);
          const syms = [...rendered.matchAll(/data-symbol="([^"]+)"/g)].map((x) => x[1]);
          if (syms.length >= 2) glossInteractiveCount++;
          for (const s of syms) {
            if (!SYMBOL_LEXICON[s]) glossErrors.push(`${entry.term}: unknown symbol ${s}`);
          }
        } catch (err) {
          glossErrors.push(`${entry.term}: KaTeX error ${err.message}`);
        }
      }
    } catch (err) {
      glossErrors.push(`JSON parse failed: ${err.message}`);
    }
  }
  check(
    `Unified src/data/glossary.json loads cleanly with >= 60 entries (${glossList.length} terms, ${glossFormulaCount} formulas, ${glossInteractiveCount} interactive, 0 unresolved symbols)`,
    glossList.length >= 60 && glossErrors.length === 0,
    glossErrors.slice(0, 6).join(' | ')
  );

  // 4d. Validate all 38 Lean THEOREM_META formulas
  const leanEqErrors = [];
  for (const [decl, meta] of Object.entries(THEOREM_META)) {
    try {
      const rendered = katex.renderToString(meta.katex, katexOpts);
      const syms = [...rendered.matchAll(/data-symbol="([^"]+)"/g)].map((x) => x[1]);
      if (syms.length < 2) leanEqErrors.push(`${decl}: <2 symbols`);
      for (const s of syms) {
        if (!SYMBOL_LEXICON[s]) leanEqErrors.push(`${decl}: unknown ${s}`);
      }
    } catch (err) {
      leanEqErrors.push(`${decl}: ${err.message}`);
    }
  }
  check(
    `All ${Object.keys(THEOREM_META).length} Lean 4 THEOREM_META equations parse cleanly & carry resolved symbols`,
    Object.keys(THEOREM_META).length >= 38 && leanEqErrors.length === 0,
    leanEqErrors.join(' | ')
  );

  // 4e. Validate all site/content/papers/*.json manifests (KaTeX, symbols, Lean decls)
  const papersDir = path.join(EXPLORABLE, 'content/papers');
  const leanDataForPapers = JSON.parse(fs.readFileSync(path.join(EXPLORABLE, 'src/data/lean_foundation.json'), 'utf8'));
  const leanDeclSetForPapers = new Set(leanDataForPapers.nodes.map((n) => n.decl));
  const paperFiles = fs.existsSync(papersDir)
    ? fs.readdirSync(papersDir).filter((f) => f.endsWith('.json')).sort()
    : [];
  const paperErrors = [];
  for (const pf of paperFiles) {
    const p = JSON.parse(fs.readFileSync(path.join(papersDir, pf), 'utf8'));
    if (!p.slug || !p.title || !p.core_equation_tex) {
      paperErrors.push(`${pf}: missing required fields`);
      continue;
    }
    if (/<[a-zA-Z!/?]/.test(p.core_equation_tex)) {
      paperErrors.push(`${pf}: raw HTML-like "<" in core_equation_tex`);
    }
    try {
      const rendered = katex.renderToString(p.core_equation_tex, katexOpts);
      const syms = [...rendered.matchAll(/data-symbol="([^"]+)"/g)].map((x) => x[1]);
      if (syms.length < 2) paperErrors.push(`${pf}: <2 interactive symbols`);
      for (const s of syms) {
        if (!SYMBOL_LEXICON[s]) paperErrors.push(`${pf}: unknown symbol ${s}`);
      }
    } catch (err) {
      paperErrors.push(`${pf}: KaTeX error: ${err.message}`);
    }
    for (const d of p.lean_decls || []) {
      if (!leanDeclSetForPapers.has(d)) paperErrors.push(`${pf}: missing lean_decl ${d}`);
    }
  }
  check(
    `All ${paperFiles.length} paper manifests parse cleanly in KaTeX with valid symbols & Lean decls`,
    paperFiles.length >= 9 && paperErrors.length === 0,
    paperErrors.join(' | ')
  );

  // 4f. Validate ecosystem_sync.json, pipe-safe program_map rows, & zero local-path / legal-tag leaks
  const ecoPath = path.join(EXPLORABLE, 'src/data/ecosystem_sync.json');
  const eco = fs.existsSync(ecoPath) ? JSON.parse(fs.readFileSync(ecoPath, 'utf8')) : null;
  check(
    'ecosystem_sync.json synced cleanly with lean_foundation.json, 10 repos, PROGRAM_MAP & OPEN_PROBLEMS',
    Boolean(
      eco &&
        eco.lean_summary?.node_count === leanDataForPapers.meta.node_count &&
        eco.lean_summary?.sorry === 0 &&
        (eco.repos || []).length >= 7 &&
        (eco.program_map || []).length >= 30 &&
        (eco.open_problems || []).length >= 10
    ),
    eco
      ? `lean=${eco.lean_summary?.node_count} vs ${leanDataForPapers.meta.node_count}, repos=${(eco.repos || []).length}, pm=${(eco.program_map || []).length}`
      : 'missing ecosystem_sync.json'
  );

  const badPmRows = [];
  if (eco && Array.isArray(eco.program_map)) {
    eco.program_map.forEach((row, idx) => {
      const title = String(row.title || '').trim();
      const tier = String(row.evidence_tier || '').trim();
      const repo = String(row.source_repo || '').trim();
      const artifact = String(row.artifact || '').trim();
      if (!title || !tier || !repo || !artifact) {
        badPmRows.push(`row ${idx + 1}: empty field (title=${Boolean(title)}, tier=${Boolean(tier)}, repo=${Boolean(repo)}, artifact=${Boolean(artifact)})`);
      } else if (/\(\s*`\s*$/.test(String(row.principle || '').trim()) || /\(\s*`\s*$/.test(title)) {
        badPmRows.push(`row ${idx + 1}: truncated pipe-split title "${title}"`);
      }
    });
  } else {
    badPmRows.push('ecosystem_sync.json missing program_map array');
  }
  check(
    `0 corrupted pipe-split rows in ecosystem_sync.json (${(eco?.program_map || []).length} rows validated)`,
    (eco?.program_map || []).length >= 30 && badPmRows.length === 0,
    badPmRows.slice(0, 5).join(' | ')
  );

  const legalLeakRe = /CHECK_COUNSEL|CHECK_PATENT_PACKAGE|INTERNAL_HOLD_PROVISIONAL|HOLD_PENDING_COUNSEL|INTERNAL_HOLD_UNTIL_CONTROLS/i;
  const legalLeakFiles = [];
  for (const dataDirRel of ['src/data', 'dist/data']) {
    const absDataDir = path.join(EXPLORABLE, dataDirRel);
    if (!fs.existsSync(absDataDir)) continue;
    for (const fp of walkFiles(absDataDir, '.json')) {
      const txt = fs.readFileSync(fp, 'utf8');
      if (legalLeakRe.test(txt)) {
        legalLeakFiles.push(path.relative(EXPLORABLE, fp));
      }
    }
  }
  check(
    '0 internal legal/counsel tags (CHECK_COUNSEL, CHECK_PATENT_PACKAGE, INTERNAL_HOLD_PROVISIONAL) in src/data/ and dist/data/',
    legalLeakFiles.length === 0,
    `leaks: ${legalLeakFiles.join(', ')}`
  );

  const leakRe = /\/Users\/[A-Za-z0-9_.-]+\/|\/home\/[A-Za-z0-9_.-]+\//;
  const leakFiles = [];
  for (const dir of ['src/pages', 'src/js', 'src/partials', 'src/data', 'src/labs', 'content', 'scripts', 'docs']) {
    const absDir = path.join(EXPLORABLE, dir);
    if (!fs.existsSync(absDir)) continue;
    for (const fp of walkFiles(absDir, '')) {
      if (fp.endsWith('math.test.mjs')) continue;
      if (!/\.(?:html|js|mjs|json|css|md)$/.test(fp)) continue;
      const txt = fs.readFileSync(fp, 'utf8');
      if (leakRe.test(txt)) {
        leakFiles.push(path.relative(EXPLORABLE, fp));
      }
    }
  }
  check(
    'Zero local home-path leaks in site source, data, content, docs, or scripts',
    leakFiles.length === 0,
    `leaks: ${leakFiles.join(', ')}`
  );

  // 4g. Validate agent-first discovery feeds, AGENTS.md, search_index.json, vendored fonts, <title> dedup & pagination symmetry in dist/
  const distDir = path.join(EXPLORABLE, 'dist');
  const feedPaths = [
    'AGENTS.md',
    'llms.txt',
    'llms-full.txt',
    'agents.txt',
    '.well-known/agent.json',
    'agents/index.html',
    'data/papers_catalog.json',
    'data/search_index.json',
  ];
  const missingFeeds = feedPaths.filter((p) => !fs.existsSync(path.join(distDir, p)));
  check(
    'All agent-first feeds (AGENTS.md, llms.txt, llms-full.txt, agents.txt, .well-known/agent.json), search_index.json & /agents/ built into dist/',
    missingFeeds.length === 0,
    missingFeeds.length ? `missing: ${missingFeeds.join(', ')}` : 'ok'
  );

  const requiredFonts = [
    'newsreader-latin-opsz-normal.woff2',
    'newsreader-latin-opsz-italic.woff2',
    'source-serif-4-latin-opsz-normal.woff2',
    'source-serif-4-latin-opsz-italic.woff2',
    'source-serif-4-greek-opsz-normal.woff2',
    'inter-latin-wght-normal.woff2',
    'inter-greek-wght-normal.woff2',
    'ibm-plex-mono-latin-400-normal.woff2',
    'ibm-plex-mono-latin-500-normal.woff2',
  ];
  const missingFonts = requiredFonts.filter(
    (f) => !fs.existsSync(path.join(distDir, 'vendor', 'fonts', f))
  );
  check(
    `All ${requiredFonts.length} self-hosted .woff2 typography fonts vendored into dist/vendor/fonts/`,
    missingFonts.length === 0,
    missingFonts.length ? `missing: ${missingFonts.join(', ')}` : 'ok'
  );

  if (missingFeeds.length === 0) {
    const llmsTxt = fs.readFileSync(path.join(distDir, 'llms.txt'), 'utf8');
    const llmsFull = fs.readFileSync(path.join(distDir, 'llms-full.txt'), 'utf8');
    const agentsTxt = fs.readFileSync(path.join(distDir, 'agents.txt'), 'utf8');
    const agentJsonRaw = fs.readFileSync(path.join(distDir, '.well-known/agent.json'), 'utf8');
    const agentJson = JSON.parse(agentJsonRaw);
    const searchIdxRaw = fs.readFileSync(path.join(distDir, 'data/search_index.json'), 'utf8');
    const searchIdx = JSON.parse(searchIdxRaw);
    const expectedNodesStr = String(leanDataForPapers.meta.node_count);
    const expectedNodesFmt = leanDataForPapers.meta.node_count.toLocaleString('en-US');

    const feedErrs = [];
    const undefErrs = [];
    for (const [label, txt] of [
      ['llms.txt', llmsTxt],
      ['llms-full.txt', llmsFull],
      ['agents.txt', agentsTxt],
      ['agent.json', agentJsonRaw],
    ]) {
      if (!/scale-invariant/i.test(txt) || !/substrate-agnostic/i.test(txt) || !/coherence ascent/i.test(txt)) {
        feedErrs.push(`${label}: missing core thesis keywords`);
      }
      if (!txt.includes(expectedNodesStr) && !txt.includes(expectedNodesFmt)) {
        feedErrs.push(`${label}: missing synced lean node_count ${expectedNodesFmt}`);
      }
      if (leakRe.test(txt)) {
        feedErrs.push(`${label}: contains local home-path leak`);
      }
      if (/\bundefined\b/.test(txt)) {
        undefErrs.push(`${label}: contains literal "undefined"`);
      }
    }
    if (Buffer.byteLength(llmsFull, 'utf8') > 40 * 1024) {
      feedErrs.push(`llms-full.txt exceeds 40 KB (${Buffer.byteLength(llmsFull, 'utf8')} bytes)`);
    }
    if (agentJson.verification_snapshot?.lean_nodes !== leanDataForPapers.meta.node_count) {
      feedErrs.push(`agent.json lean_nodes=${agentJson.verification_snapshot?.lean_nodes}`);
    }
    if (agentJson.verification_snapshot?.lean_sorry !== 0) {
      feedErrs.push(`agent.json lean_sorry=${agentJson.verification_snapshot?.lean_sorry}`);
    }
    if (!Array.isArray(agentJson.epistemic_tiers) || agentJson.epistemic_tiers.length !== 6) {
      feedErrs.push('agent.json epistemic_tiers length !== 6');
    }
    if (
      agentJson.endpoints?.llms_txt !== '/llms.txt' ||
      agentJson.endpoints?.agents_md !== '/AGENTS.md' ||
      agentJson.endpoints?.search_index_json !== '/data/search_index.json' ||
      agentJson.endpoints?.agent_onboarding_page !== '/agents/' ||
      agentJson.endpoints?.lean_explorer !== '/lean/explorer.html'
    ) {
      feedErrs.push(`agent.json endpoints incomplete (${JSON.stringify(agentJson.endpoints)})`);
    }
    check(
      '0 "undefined" strings across dist/llms.txt, llms-full.txt, agents.txt, and .well-known/agent.json',
      undefErrs.length === 0,
      undefErrs.join(' | ')
    );
    check(
      'Agent feeds carry live Lean ledger, full coherence-ascent core thesis, valid JSON manifest & 0 leaks',
      feedErrs.length === 0,
      feedErrs.join(' | ')
    );

    const searchBytes = Buffer.byteLength(searchIdxRaw, 'utf8');
    const hasRawTexInSearch = /\$|\\(?:frac|mathrm|text|lambda|sigma|theta|phi|mathcal)\b/.test(searchIdxRaw);
    const searchPageUrls = new Set((searchIdx.pages || []).map((p) => p.u));
    const expectedLearnSearchUrls = [
      '/learn/',
      '/learn/01-coherence-theorem.html',
      '/learn/02-frames-and-frame-sector.html',
      '/learn/03-transformers-and-meaning.html',
      '/learn/04-native-in-the-universe.html',
      '/learn/05-native-in-the-living-mind.html',
    ];
    const missingLearnInSearch = expectedLearnSearchUrls.filter((u) => !searchPageUrls.has(u));
    check(
      `dist/data/search_index.json valid, lightweight & 0 raw TeX delimiters (${(searchBytes / 1024).toFixed(1)} KB <= 350 KB, ${(searchIdx.pages || []).length} pages, ${(searchIdx.papers || []).length} papers, ${(searchIdx.labs || []).length} labs, ${(searchIdx.glossary || []).length} glossary)`,
      searchBytes <= 350 * 1024 &&
        !hasRawTexInSearch &&
        missingLearnInSearch.length === 0 &&
        (searchIdx.pages || []).length >= 96 &&
        (searchIdx.papers || []).length >= 9 &&
        (searchIdx.labs || []).length >= 4 &&
        (searchIdx.glossary || []).length >= 75 &&
        (searchIdx.program_map || []).length >= 30 &&
        (searchIdx.lean_keystones || []).length >= 20 &&
        (searchIdx.lean_modules || []).length >= 400,
      `bytes=${searchBytes}, rawTex=${hasRawTexInSearch}, missingLearn=${missingLearnInSearch.join(',')}, pages=${(searchIdx.pages || []).length}, papers=${(searchIdx.papers || []).length}, labs=${(searchIdx.labs || []).length}, glossary=${(searchIdx.glossary || []).length}`
    );
  }

  // 4h. Verify 0 doubled <title> tags, 0 self-linking .up buttons, and 100% symmetric prev/next across dist/**/*.html
  const distHtmlFiles = walkFiles(distDir, '.html');
  const doubledTitles = [];
  const selfUpLinks = [];
  const navEdges = new Map();

  function normalizeBuiltTarget(fromRel, rawHref) {
    if (!rawHref || /^(?:https?:|mailto:|#)/.test(rawHref)) return null;
    const clean = rawHref.split('#')[0].split('?')[0];
    const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), clean));
    if (resolved === '.' || resolved === '') return 'index.html';
    if (resolved.endsWith('/')) return resolved + 'index.html';
    return resolved.replace(/^\//, '');
  }

  for (const fp of distHtmlFiles) {
    const rel = path.relative(distDir, fp).split(path.sep).join('/');
    const html = fs.readFileSync(fp, 'utf8');
    const tm = html.match(/<title>([\s\S]*?)<\/title>/i);
    if (!tm) {
      doubledTitles.push(`${rel}: missing <title>`);
    } else if ((tm[1].match(/Coherence Lattice/gi) || []).length > 1) {
      doubledTitles.push(`${rel}: "${tm[1]}"`);
    }

    const navMatch = html.match(/<nav class="nav-links"[^>]*>([\s\S]*?)<\/nav>/i);
    if (navMatch) {
      const inner = navMatch[1];
      const prevM = inner.match(/<a class="prev" href="([^"]+)"/);
      const upM = inner.match(/<a class="up" href="([^"]+)"/);
      const nextM = inner.match(/<a class="next" href="([^"]+)"/);
      const prevTarget = prevM ? normalizeBuiltTarget(rel, prevM[1]) : null;
      const upTarget = upM ? normalizeBuiltTarget(rel, upM[1]) : null;
      const nextTarget = nextM ? normalizeBuiltTarget(rel, nextM[1]) : null;
      if (upTarget && upTarget === rel) {
        selfUpLinks.push(rel);
      }
      navEdges.set(rel, { prev: prevTarget, up: upTarget, next: nextTarget });
    }
  }

  const asymEdges = [];
  for (const [rel, edge] of navEdges.entries()) {
    if (edge.next) {
      const target = navEdges.get(edge.next);
      if (!target || target.prev !== rel) {
        asymEdges.push(`${rel}.next -> ${edge.next} (target.prev=${target?.prev || 'none'})`);
      }
    }
    if (edge.prev) {
      const target = navEdges.get(edge.prev);
      if (!target || target.next !== rel) {
        asymEdges.push(`${rel}.prev -> ${edge.prev} (target.next=${target?.next || 'none'})`);
      }
    }
  }

  check(
    `0 doubled "Coherence Lattice" <title> tags across all ${distHtmlFiles.length} built HTML pages`,
    distHtmlFiles.length >= 100 && doubledTitles.length === 0,
    doubledTitles.slice(0, 5).join(' | ')
  );
  check(
    `0 self-linking .up buttons & 100% symmetric prev/next across ${navEdges.size} paginated routes`,
    selfUpLinks.length === 0 && asymEdges.length === 0,
    [...selfUpLinks.map((u) => `self-up:${u}`), ...asymEdges].slice(0, 5).join(' | ')
  );

  const rootAgentsMd = path.resolve(EXPLORABLE, '..', 'AGENTS.md');
  const agentsMdOk =
    fs.existsSync(rootAgentsMd) &&
    (() => {
      const txt = fs.readFileSync(rootAgentsMd, 'utf8');
      return (
        /scale-invariant/i.test(txt) &&
        /coherence ascent/i.test(txt) &&
        txt.includes('0 sorry') &&
        !leakRe.test(txt)
      );
    })();
  check('Root AGENTS.md handbook exists with core thesis, 0 sorry ledger & 0 leaks', agentsMdOk);
}

console.log('\n\x1b[1m[math test 4b] Canonical Stage-A/B framing triggers, allowlists & epistemic unit cases\x1b[0m');
{
  const missedFraming = [];
  const stageBRuleIds = new Set();
  FRAMING_LINT_UNIT_CASES.mustFail.forEach((txt, i) => {
    const violations = lintFraming(txt, `framing-fail-${i + 1}`);
    if (violations.length === 0) missedFraming.push(`mustFail-${i + 1}`);
    for (const v of violations) {
      if (v.stage === 'B') {
        for (const id of String(v.ruleId).split('+')) stageBRuleIds.add(id);
      }
    }
  });
  check(
    `All ${FRAMING_LINT_UNIT_CASES.mustFail.length} framing mustFail cases caught, including Stage-B triggers [${[...stageBRuleIds].sort().join(', ')}]`,
    missedFraming.length === 0 && ['T1', 'T2', 'T3', 'T4'].every((id) => stageBRuleIds.has(id)),
    missedFraming.length ? `missed: ${missedFraming.join(', ')}` : `Stage-B ruleIds=${[...stageBRuleIds].sort().join(', ')}`
  );

  const falsePositiveFraming = [];
  FRAMING_LINT_UNIT_CASES.mustPass.forEach((txt, i) => {
    const violations = lintFraming(txt, `framing-pass-${i + 1}`);
    if (violations.length > 0) falsePositiveFraming.push(`mustPass-${i + 1}:${violations[0].ruleId}`);
  });
  check(
    `All ${FRAMING_LINT_UNIT_CASES.mustPass.length} framing allowlist/context cases pass cleanly`,
    falsePositiveFraming.length === 0,
    falsePositiveFraming.join(', ')
  );

  const missedEpistemic = EPISTEMIC_CLAIM_UNIT_CASES.mustFail
    .map((txt, i) => ({ i, violations: lintEpistemic(txt, `epistemic-fail-${i + 1}`) }))
    .filter((x) => x.violations.length === 0)
    .map((x) => `mustFail-${x.i + 1}`);
  const falsePositiveEpistemic = EPISTEMIC_CLAIM_UNIT_CASES.mustPass
    .map((txt, i) => ({ i, violations: lintEpistemic(txt, `epistemic-pass-${i + 1}`) }))
    .filter((x) => x.violations.length > 0)
    .map((x) => `mustPass-${x.i + 1}:${x.violations[0].match}`);
  check(
    `Canonical epistemic unit cases: ${EPISTEMIC_CLAIM_UNIT_CASES.mustFail.length} mustFail caught & ${EPISTEMIC_CLAIM_UNIT_CASES.mustPass.length} mustPass exempt`,
    missedEpistemic.length === 0 && falsePositiveEpistemic.length === 0,
    [...missedEpistemic, ...falsePositiveEpistemic].join(', ')
  );
}

console.log('\n\x1b[1m[math test 5] Core Journey, /labs/ Zero-CDN Bundles, 12 Papers, Smart Search & Design Review Invariants\x1b[0m');
{
  const distDir = path.join(EXPLORABLE, 'dist');
  const katexPath = path.join(EXPLORABLE, 'dist/vendor/katex/katex.min.js');
  const katexSandbox = { module: { exports: {} }, exports: {}, self: {} };
  vm.runInNewContext(fs.readFileSync(katexPath, 'utf8'), katexSandbox);
  const katex = katexSandbox.module.exports;
  const katexOpts = {
    displayMode: true,
    throwOnError: true,
    strict: false,
    trust: (ctx) => ctx.command === '\\htmlClass' || ctx.command === '\\htmlData',
  };

  function stripToProse(html) {
    return String(html || '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // 5a. All 6 /learn/*.html built pages exist, have valid equations, & zero framing/epistemic violations
  const learnRoutes = [
    'learn/index.html',
    'learn/01-coherence-theorem.html',
    'learn/02-frames-and-frame-sector.html',
    'learn/03-transformers-and-meaning.html',
    'learn/04-native-in-the-universe.html',
    'learn/05-native-in-the-living-mind.html',
  ];
  const missingLearn = [];
  const learnEqErrs = [];
  const learnLintErrs = [];
  let learnDisplayEqCount = 0;

  for (const rel of learnRoutes) {
    const fp = path.join(distDir, rel);
    if (!fs.existsSync(fp)) {
      missingLearn.push(rel);
      continue;
    }
    const html = fs.readFileSync(fp, 'utf8');
    const prose = stripToProse(html);
    for (const v of lintFraming(prose, rel)) {
      learnLintErrs.push(`framing:${rel}:${v.match}`);
    }
    for (const v of lintEpistemic(prose, rel)) {
      learnLintErrs.push(`epistemic:${rel}:${v.match}`);
    }
    if (rel === 'learn/index.html') {
      if (/<nav class="nav-links"/i.test(html)) {
        learnEqErrs.push('learn/index.html should suppress .nav-links');
      }
    } else {
      const stripped = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
      const ddRe = /\$\$([\s\S]*?)\$\$/g;
      let localEqs = 0;
      let dm;
      while ((dm = ddRe.exec(stripped)) !== null) {
        localEqs++;
        learnDisplayEqCount++;
        try {
          const rendered = katex.renderToString(dm[1], katexOpts);
          const syms = [...rendered.matchAll(/data-symbol="([^"]+)"/g)].map((x) => x[1]);
          if (syms.length < 2) learnEqErrs.push(`${rel}: display eq has <2 interactive symbols`);
        } catch (err) {
          learnEqErrs.push(`${rel}: KaTeX error ${err.message}`);
        }
      }
      if (localEqs < 1) learnEqErrs.push(`${rel}: missing display equation`);
    }
  }
  check(
    `All 6 /learn/*.html built pages exist with ${learnDisplayEqCount} valid KaTeX equations & 0 framing/epistemic violations`,
    missingLearn.length === 0 && learnEqErrs.length === 0 && learnLintErrs.length === 0 && learnDisplayEqCount >= 5,
    [...missingLearn.map((r) => `missing:${r}`), ...learnEqErrs, ...learnLintErrs].slice(0, 6).join(' | ')
  );

  // 5b. All 4 /labs/ bundles exist in dist/labs/ and contain ZERO external CDN URLs & 0 framing violations
  const requiredLabFiles = [
    'labs/webgpu-cosmos/index.html',
    'labs/webgpu-cosmos/main.js',
    'labs/webgpu-cosmos/shaders.js',
    'labs/webgpu-cosmos/webgl2_backend.js',
    'labs/webgpu-universe/index.html',
    'labs/webgpu-universe/main.js',
    'labs/webgpu-universe/shaders.js',
    'labs/metamaterial-viewer/index.html',
    'labs/what-shape-is-a-mind.html',
  ];
  const missingLabs = requiredLabFiles.filter((rel) => !fs.existsSync(path.join(distDir, rel)));
  const cdnRe = /fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs\.cloudflare|posthog\.com/i;
  const labCdnHits = [];
  const labLintHits = [];
  const distLabsDir = path.join(distDir, 'labs');
  if (fs.existsSync(distLabsDir)) {
    const walkLabs = (d) => {
      const out = [];
      for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, ent.name);
        if (ent.isDirectory()) out.push(...walkLabs(p));
        else out.push(p);
      }
      return out;
    };
    for (const fp of walkLabs(distLabsDir)) {
      if (!/\.(?:html|js|mjs|css)$/i.test(fp)) continue;
      const rel = path.relative(distDir, fp).split(path.sep).join('/');
      const raw = fs.readFileSync(fp, 'utf8');
      const m = raw.match(cdnRe);
      if (m) labCdnHits.push(`${rel}:${m[0]}`);
      if (fp.endsWith('.html')) {
        const prose = stripToProse(raw);
        for (const v of lintFraming(prose, rel)) labLintHits.push(`framing:${rel}:${v.match}`);
        for (const v of lintEpistemic(prose, rel)) labLintHits.push(`epistemic:${rel}:${v.match}`);
      }
    }
  }
  check(
    'All 4 /labs/ bundles exist in dist/labs/ with ZERO external CDN URLs & 0 framing/epistemic violations',
    missingLabs.length === 0 && labCdnHits.length === 0 && labLintHits.length === 0,
    [...missingLabs.map((r) => `missing:${r}`), ...labCdnHits.map((c) => `cdn:${c}`), ...labLintHits].slice(0, 6).join(' | ')
  );

  // 5c. All curated + auto-discovered papers exist in dist/papers/ & sidebar unifies Manuscripts (N) with 0 split
  const expectedPaperSlugs = [
    'the-platonic-manifold',
    'platonic-rotation',
    'zero-nn-platonic-manifold',
    '3d-molecular-resonance',
    'living-platonic-dynamics',
    'coherence-capital-gauge-atlas',
    'geometric-extraction-gauge-capital',
    'cross-company-stage-s3-transplant',
    'knife-edge',
    'geometry-of-consciousness',
    'coherence-lattice-physics-cosmology',
    'zero-nn-neural-language-manifold',
  ];
  const papersCatalogPath = path.join(distDir, 'data/papers_catalog.json');
  const papersCatalog = fs.existsSync(papersCatalogPath)
    ? JSON.parse(fs.readFileSync(papersCatalogPath, 'utf8'))
    : { count: 0, papers: [] };
  const catalogSlugs = (papersCatalog.papers || []).map((p) => p.slug);
  const allExpectedSlugs = [...new Set([...expectedPaperSlugs, ...catalogSlugs])];
  const missingBuiltPapers = allExpectedSlugs.filter(
    (slug) => !fs.existsSync(path.join(distDir, 'papers', slug, 'index.html'))
  );
  const discoveredJsonPath = path.join(EXPLORABLE, 'src/data/papers_discovered.json');
  const discoveredRaw = fs.existsSync(discoveredJsonPath)
    ? JSON.parse(fs.readFileSync(discoveredJsonPath, 'utf8'))
    : null;
  const discoveredList = Array.isArray(discoveredRaw) ? discoveredRaw : discoveredRaw?.papers || [];
  const hasPurePhysicsDiscovered =
    discoveredList.some((d) => /07_pure_physics_low_ppl_text_geometry|pure-physics-low-ppl-text-geometry/i.test(`${d.folder_name || ''} ${d.slug || ''} ${d.subpath || ''}`)) &&
    (papersCatalog.papers || []).some((p) => /pure-physics-low-ppl-text-geometry/i.test(`${p.slug || ''} ${p.repo_path || ''}`));
  const papersHubRawForSidebar = fs.existsSync(path.join(distDir, 'papers/index.html'))
    ? fs.readFileSync(path.join(distDir, 'papers/index.html'), 'utf8')
    : '';
  const expectedSidebarLabel = `Manuscripts (${papersCatalog.count})`;
  const hasUnifiedManuscripts =
    papersCatalog.count >= 13 &&
    papersHubRawForSidebar.includes(expectedSidebarLabel) &&
    !papersHubRawForSidebar.includes('Additional Manuscripts');
  check(
    `All ${papersCatalog.count} curated + auto-discovered papers built into dist/papers/ with unified "${expectedSidebarLabel}" sidebar (0 split, 07_pure_physics auto-synced)`,
    missingBuiltPapers.length === 0 && hasUnifiedManuscripts && hasPurePhysicsDiscovered,
    missingBuiltPapers.length
      ? `missing: ${missingBuiltPapers.join(', ')}`
      : (!hasPurePhysicsDiscovered
          ? '07_pure_physics_low_ppl_text_geometry not discovered/merged'
          : (hasUnifiedManuscripts ? 'ok' : `sidebar missing "${expectedSidebarLabel}" or split into Additional Manuscripts`))
  );

  // 5c-bis. Ambient lattice + paper visuals bundles + calm Plato's-Key paper manifests & built pages
  const visualBundleFiles = ['js/ambient_lattice.js', 'js/paper_visuals.js'];
  const visualBundleErrs = [];
  for (const rel of visualBundleFiles) {
    const fp = path.join(distDir, rel);
    if (!fs.existsSync(fp)) {
      visualBundleErrs.push(`missing dist/${rel}`);
      continue;
    }
    const raw = fs.readFileSync(fp, 'utf8');
    if (cdnRe.test(raw)) visualBundleErrs.push(`cdn in dist/${rel}`);
    for (const v of lintFraming(raw, rel)) visualBundleErrs.push(`framing:${rel}:${v.match}`);
    for (const v of lintEpistemic(raw, rel)) visualBundleErrs.push(`epistemic:${rel}:${v.match}`);
  }
  check(
    'dist/js/ambient_lattice.js and dist/js/paper_visuals.js exist with 0 CDN URLs & 0 framing/epistemic violations',
    visualBundleErrs.length === 0,
    visualBundleErrs.slice(0, 6).join(' | ')
  );

  const papersContentDir = path.join(EXPLORABLE, 'content/papers');
  const paperEditorialErrs = [];
  const manifestFiles = fs.existsSync(papersContentDir)
    ? fs.readdirSync(papersContentDir).filter((f) => f.endsWith('.json')).sort()
    : [];
  for (const pf of manifestFiles) {
    const p = JSON.parse(fs.readFileSync(path.join(papersContentDir, pf), 'utf8'));
    if (!p.plain_hook || typeof p.plain_hook !== 'string' || p.plain_hook.trim().length < 15) {
      paperEditorialErrs.push(`${pf}: missing plain_hook`);
    }
    if (
      !Array.isArray(p.plain_concepts) ||
      p.plain_concepts.length !== 3 ||
      p.plain_concepts.some((c) => !c?.heading || !c?.body)
    ) {
      paperEditorialErrs.push(`${pf}: plain_concepts must have 3 {heading, body} items`);
    }
    if (!p.visual_caption || typeof p.visual_caption !== 'string') {
      paperEditorialErrs.push(`${pf}: missing visual_caption`);
    }
    const proseBlob = [
      p.title,
      p.subtitle,
      p.plain_hook,
      p.visual_caption,
      ...(Array.isArray(p.plain_concepts) ? p.plain_concepts.flatMap((c) => [c?.heading, c?.body]) : []),
    ]
      .filter(Boolean)
      .join(' ');
    for (const v of lintFraming(proseBlob, pf)) paperEditorialErrs.push(`framing:${pf}:${v.match}`);
    for (const v of lintEpistemic(proseBlob, pf)) paperEditorialErrs.push(`epistemic:${pf}:${v.match}`);

    const builtPaperPath = path.join(distDir, 'papers', p.slug, 'index.html');
    if (fs.existsSync(builtPaperPath)) {
      const builtHtml = fs.readFileSync(builtPaperPath, 'utf8');
      if (!builtHtml.includes(`data-paper-visual="${p.slug}"`)) {
        paperEditorialErrs.push(`dist/papers/${p.slug}/index.html: missing data-paper-visual`);
      }
      if (!builtHtml.includes('paper_visuals.js')) {
        paperEditorialErrs.push(`dist/papers/${p.slug}/index.html: missing paper_visuals.js`);
      }
      const builtProse = stripToProse(builtHtml);
      for (const v of lintFraming(builtProse, `papers/${p.slug}`)) {
        paperEditorialErrs.push(`framing:papers/${p.slug}:${v.match}`);
      }
      for (const v of lintEpistemic(builtProse, `papers/${p.slug}`)) {
        paperEditorialErrs.push(`epistemic:papers/${p.slug}:${v.match}`);
      }
    }
  }
  // Also lint all auto-discovered built paper pages in papers_catalog.json
  for (const p of (papersCatalog.papers || []).filter((x) => x.auto_discovered)) {
    const builtPaperPath = path.join(distDir, 'papers', p.slug, 'index.html');
    if (!fs.existsSync(builtPaperPath)) {
      paperEditorialErrs.push(`missing built auto-discovered paper dist/papers/${p.slug}/index.html`);
      continue;
    }
    const builtHtml = fs.readFileSync(builtPaperPath, 'utf8');
    if (!builtHtml.includes(`data-paper-visual="${p.slug}"`)) {
      paperEditorialErrs.push(`dist/papers/${p.slug}/index.html: missing data-paper-visual`);
    }
    const builtProse = stripToProse(builtHtml);
    for (const v of lintFraming(builtProse, `papers/${p.slug}`)) {
      paperEditorialErrs.push(`framing:papers/${p.slug}:${v.match}`);
    }
    for (const v of lintEpistemic(builtProse, `papers/${p.slug}`)) {
      paperEditorialErrs.push(`epistemic:papers/${p.slug}:${v.match}`);
    }
  }
  const builtPapersHub = path.join(distDir, 'papers/index.html');
  if (fs.existsSync(builtPapersHub)) {
    const hubHtml = fs.readFileSync(builtPapersHub, 'utf8');
    if (!hubHtml.includes('paper_visuals.js') || !hubHtml.includes('papers-gallery')) {
      paperEditorialErrs.push('dist/papers/index.html: missing calm papers-gallery or paper_visuals.js');
    }
    const hubProse = stripToProse(hubHtml);
    for (const v of lintFraming(hubProse, 'papers/index.html')) {
      paperEditorialErrs.push(`framing:papers/index.html:${v.match}`);
    }
    for (const v of lintEpistemic(hubProse, 'papers/index.html')) {
      paperEditorialErrs.push(`epistemic:papers/index.html:${v.match}`);
    }
  } else {
    paperEditorialErrs.push('missing dist/papers/index.html');
  }
  check(
    `All ${manifestFiles.length} paper manifests & built /papers/ pages carry plain_hook, 3 plain_concepts, visual_caption, live visuals & 0 framing/epistemic violations`,
    manifestFiles.length >= 9 && paperEditorialErrs.length === 0,
    paperEditorialErrs.slice(0, 6).join(' | ')
  );

  // 5d. glossary.json has >= 75 terms including Frame & Frame Sector key terms
  const glossRaw = JSON.parse(fs.readFileSync(path.join(EXPLORABLE, 'src/data/glossary.json'), 'utf8'));
  const glossTerms = Array.isArray(glossRaw) ? glossRaw : glossRaw.terms || glossRaw.entries || [];
  const glossKeySet = new Set(glossTerms.map((t) => t.key || t.id || t.slug));
  const requiredFrameTerms = ['frame', 'frame_sector', 'double_cover_su2', 'frame_gauge_negative'];
  const missingFrameTerms = requiredFrameTerms.filter((k) => !glossKeySet.has(k));
  check(
    `glossary.json has >= 75 terms (${glossTerms.length}) including frame, frame_sector, double_cover_su2, frame_gauge_negative`,
    glossTerms.length >= 75 && missingFrameTerms.length === 0,
    missingFrameTerms.length ? `missing: ${missingFrameTerms.join(', ')}` : `count=${glossTerms.length}`
  );

  // 5e. Mission & Values page exists, suppresses .nav-links, & passes framing/epistemic lint
  const missionRel = 'mission/index.html';
  const missionPath = path.join(distDir, missionRel);
  const missionErrs = [];
  if (!fs.existsSync(missionPath)) {
    missionErrs.push('missing dist/mission/index.html');
  } else {
    const mHtml = fs.readFileSync(missionPath, 'utf8');
    if (/<nav class="nav-links"/i.test(mHtml)) {
      missionErrs.push('mission/index.html should suppress .nav-links');
    }
    const mProse = stripToProse(mHtml);
    for (const v of lintFraming(mProse, missionRel)) missionErrs.push(`framing:${v.match}`);
    for (const v of lintEpistemic(mProse, missionRel)) missionErrs.push(`epistemic:${v.match}`);
  }
  const searchIdxCheck = fs.existsSync(path.join(distDir, 'data/search_index.json'))
    ? JSON.parse(fs.readFileSync(path.join(distDir, 'data/search_index.json'), 'utf8'))
    : { pages: [] };
  if (!(searchIdxCheck.pages || []).some((p) => p.u === '/mission/')) {
    missionErrs.push('search_index.json missing /mission/');
  }
  check(
    'dist/mission/index.html exists, suppresses .nav-links, indexed in search & passes framing/epistemic lint (0 violations)',
    missionErrs.length === 0,
    missionErrs.slice(0, 6).join(' | ')
  );

  // 5f. Agent feeds advertise /mission/, /learn/, Frame Sector lesson, all 9 papers & all 4 /labs/
  const llmsTxt = fs.existsSync(path.join(distDir, 'llms.txt')) ? fs.readFileSync(path.join(distDir, 'llms.txt'), 'utf8') : '';
  const llmsFullTxt = fs.existsSync(path.join(distDir, 'llms-full.txt')) ? fs.readFileSync(path.join(distDir, 'llms-full.txt'), 'utf8') : '';
  const agentsTxt = fs.existsSync(path.join(distDir, 'agents.txt')) ? fs.readFileSync(path.join(distDir, 'agents.txt'), 'utf8') : '';
  const agentJson = fs.existsSync(path.join(distDir, '.well-known/agent.json'))
    ? JSON.parse(fs.readFileSync(path.join(distDir, '.well-known/agent.json'), 'utf8'))
    : {};
  const feedWaveErrs = [];
  if (!llmsTxt.includes('/mission/')) feedWaveErrs.push('llms.txt missing /mission/');
  if (!llmsFullTxt.includes('/mission/')) feedWaveErrs.push('llms-full.txt missing /mission/');
  if (!agentsTxt.includes('/mission/')) feedWaveErrs.push('agents.txt missing /mission/');
  if (agentJson.endpoints?.mission_and_values !== '/mission/') feedWaveErrs.push('agent.json missing mission_and_values');
  if (!llmsTxt.includes('/learn/02-frames-and-frame-sector.html')) feedWaveErrs.push('llms.txt missing Frame Sector lesson');
  for (const labUrl of ['/labs/webgpu-cosmos/', '/labs/webgpu-universe/', '/labs/metamaterial-viewer/', '/labs/what-shape-is-a-mind.html']) {
    if (!llmsTxt.includes(labUrl)) feedWaveErrs.push(`llms.txt missing ${labUrl}`);
  }
  if (agentJson.verification_snapshot?.papers_count < 12) feedWaveErrs.push(`agent.json papers_count=${agentJson.verification_snapshot?.papers_count}`);
  if (agentJson.endpoints?.guided_core_journey !== '/learn/') feedWaveErrs.push('agent.json missing guided_core_journey');
  if (!Array.isArray(agentJson.endpoints?.interactive_labs) || agentJson.endpoints.interactive_labs.length < 4) {
    feedWaveErrs.push('agent.json missing interactive_labs');
  }
  check(
    'Agent feeds (llms.txt, llms-full.txt, agents.txt & .well-known/agent.json) expose /mission/, /learn/, Frame Sector lesson, paper catalog & /labs/',
    feedWaveErrs.length === 0,
    feedWaveErrs.join(' | ')
  );

  // 5g. Design review P0/P1 invariants: 0 hardcoded "Papers 00–06", neutral /mission/ topbar, Lean Explorer pedagogy suppressed, WSM source version + later research ledger + toggle, & smart search.js ranking
  const staleCountTargets = [
    'index.html',
    'ecosystem/index.html',
    'agents/index.html',
    'contribute/index.html',
    'learn/05-native-in-the-living-mind.html',
    'llms.txt',
    'llms-full.txt',
    'agents.txt',
    '.well-known/agent.json',
  ];
  const stalePaperCountHits = [];
  for (const rel of staleCountTargets) {
    const fp = path.join(distDir, rel);
    if (!fs.existsSync(fp)) continue;
    const raw = fs.readFileSync(fp, 'utf8');
    if (/Papers\s+00[–-]06\b/i.test(raw)) {
      stalePaperCountHits.push(rel);
    }
  }
  check(
    '0 hardcoded "Papers 00–06" stale counts across pages & agent feeds',
    stalePaperCountHits.length === 0,
    stalePaperCountHits.length ? `stale in: ${stalePaperCountHits.join(', ')}` : 'ok'
  );

  const iaPolishErrs = [];
  if (fs.existsSync(missionPath)) {
    const mHtml = fs.readFileSync(missionPath, 'utf8');
    if (/class="topbar-nav-link active"/i.test(mHtml)) {
      iaPolishErrs.push('mission/index.html highlights a topbar pillar link (expected neutral)');
    }
    if (!mHtml.includes('<div class="sidebar-pillar-title">Mission &amp; Values</div>')) {
      iaPolishErrs.push('mission/index.html sidebar title should be "Mission & Values"');
    }
  }
  const leanExpPath = path.join(distDir, 'lean/explorer.html');
  if (fs.existsSync(leanExpPath)) {
    const leHtml = fs.readFileSync(leanExpPath, 'utf8');
    if (/class="meta-read-time"/i.test(leHtml)) {
      iaPolishErrs.push('lean/explorer.html should suppress pedagogy reading-time badge');
    }
  }
  const wsmPath = path.join(distDir, 'labs/what-shape-is-a-mind.html');
  if (fs.existsSync(wsmPath)) {
    const wsmHtml = fs.readFileSync(wsmPath, 'utf8');
    if (/Paper\s+06\b/i.test(wsmHtml)) {
      iaPolishErrs.push('labs/what-shape-is-a-mind.html still labels GoC as "Paper 06"');
    }
    if (!wsmHtml.includes('Preprint v4.5') || !wsmHtml.includes('ledger through v4.5')) {
      iaPolishErrs.push('labs/what-shape-is-a-mind.html missing the unified preprint/ledger v4.5 labels');
    }
    if (!wsmHtml.includes('id="wsm-theme-toggle"') || !wsmHtml.includes('Switch to light') || !wsmHtml.includes('Switch to dark')) {
      iaPolishErrs.push('labs/what-shape-is-a-mind.html missing unambiguous Switch to light/dark theme toggle');
    }
  }
  // Verify 0 stale 3,154/3,155 Lean counts across pages, papers, feeds & JSON catalogs
  const staleLeanCheckFiles = [
    'index.html',
    'papers/index.html',
    'papers/coherence-lattice-physics-cosmology/index.html',
    'lean/index.html',
    'lean/explorer.html',
    'ecosystem/index.html',
    'agents/index.html',
    'llms.txt',
    'llms-full.txt',
    'agents.txt',
    '.well-known/agent.json',
    'data/papers_catalog.json',
    'data/search_index.json',
  ];
  for (const rel of staleLeanCheckFiles) {
    const fp = path.join(distDir, rel);
    if (!fs.existsSync(fp)) continue;
    const raw = fs.readFileSync(fp, 'utf8');
    if (/\b3,?15[45]\b/.test(raw)) {
      iaPolishErrs.push(`stale 3,154/3,155 Lean count in dist/${rel}`);
    }
    if (/\{\{(?:LEAN|PAPERS|REPOS|SYNC|ROOT|OPEN_PROBLEMS|PROGRAM_MAP)[A-Z_]*\}\}/.test(raw)) {
      iaPolishErrs.push(`unexpanded {{...}} token in dist/${rel}`);
    }
  }
  check(
    'IA, R1, R5 & WSM invariants: 0 stale 3,154/3,155 counts, neutral /mission/ topbar + Mission & Values sidebar, Lean Explorer clean, WSM Switch to light/dark',
    iaPolishErrs.length === 0,
    iaPolishErrs.join(' | ')
  );

  const searchRankErrs = [];
  const parsedQ = parseSearchQuery('what is coherence');
  if (parsedQ.tokens.join(',') !== 'coherence' || !parsedQ.isNaturalQuestion) {
    searchRankErrs.push(`parseSearchQuery("what is coherence") got ${JSON.stringify(parsedQ)}`);
  }
  const hlRe = buildHighlightRegex(['is']);
  if (!hlRe || hlRe.test('noise') || hlRe.test('unison') || hlRe.test('Mission') || !hlRe.test('this is live')) {
    searchRankErrs.push('buildHighlightRegex(["is"]) failed word-boundary check');
  }
  const searchIndexPath = path.join(distDir, 'data/search_index.json');
  if (fs.existsSync(searchIndexPath)) {
    const rawIdxText = fs.readFileSync(searchIndexPath, 'utf8');
    const rawEnts = rawIdxText.match(/&[a-zA-Z0-9#]+;/g) || [];
    if (rawEnts.length > 0) {
      searchRankErrs.push(`raw HTML entities in search_index.json: ${[...new Set(rawEnts)].slice(0, 5).join(', ')}`);
    }
    if (/\bLEAN_(?:PROVEN|ASSUMED|NODES|FILES|EDGES)\b/.test(rawIdxText)) {
      searchRankErrs.push('unexpanded LEAN_* build token leaked into search_index.json');
    }
    const rawIdx = JSON.parse(rawIdxText);
    const snippetTexHits = [];
    for (const grp of [rawIdx.pages || [], rawIdx.papers || [], rawIdx.glossary || [], rawIdx.demos || []]) {
      for (const it of grp) {
        const blob = `${it.t || ''} ${it.s || ''} ${it.i || ''} ${it.d || ''} ${it.m || ''}`;
        const m = blob.match(/(?<![A-Za-z0-9_])(?:I_φ|P_ρ|m_ν|PR\(Z\)\^p|PR\^p|10\^6|K_BKT|C_p)(?![A-Za-z0-9_])/);
        if (m) snippetTexHits.push(m[0]);
      }
    }
    if (snippetTexHits.length > 0) {
      searchRankErrs.push(`raw math TeX tokens in search snippets: ${[...new Set(snippetTexHits)].join(', ')}`);
    }
    const pool = flattenIndex(rawIdx);
    const ranked = rankSearchItems(pool, 'what is coherence', 'all', 10);
    if (!ranked.length) {
      searchRankErrs.push('rankSearchItems("what is coherence") returned 0 results');
    } else {
      const top = ranked[0];
      if (!top.url.startsWith('/learn/') && top.kind !== 'glossary') {
        searchRankErrs.push(`top result for "what is coherence" was ${top.url} (${top.title}) instead of /learn/ or Glossary`);
      }
      const archiveInTop5 = ranked.slice(0, 5).filter((r) => String(r.url || '').includes('/physics/alpha/'));
      if (archiveInTop5.length > 0) {
        searchRankErrs.push(`Tier-D archive ranked in top 5: ${archiveInTop5.map((r) => r.url).join(', ')}`);
      }
    }
  } else {
    searchRankErrs.push('missing dist/data/search_index.json');
  }
  check(
    'Smart search.js & clean Unicode snippets: stopword stripping, \\b-only highlights, Core Journey/Glossary boost, Tier-D down-weight, 0 entities/raw math TeX',
    searchRankErrs.length === 0,
    searchRankErrs.join(' | ')
  );

  // 5h. Dynamic Lean metadata, Netlify sync:auto + check_sync plumbing, AGENTS.md sync protocol, zero unexpanded tokens & clean BKT-free Home/L01 equations
  const dynErrs = [];
  const syncAutoScript = path.join(EXPLORABLE, 'scripts/sync_if_submodules.mjs');
  if (!fs.existsSync(syncAutoScript)) dynErrs.push('missing site/scripts/sync_if_submodules.mjs');
  const checkSyncScript = path.join(EXPLORABLE, 'scripts/check_sync.mjs');
  if (!fs.existsSync(checkSyncScript)) dynErrs.push('missing site/scripts/check_sync.mjs');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(EXPLORABLE, 'package.json'), 'utf8'));
  if (!pkgJson.scripts?.['sync:auto']) dynErrs.push('site/package.json missing sync:auto script');
  if (!pkgJson.scripts?.['check:sync']) dynErrs.push('site/package.json missing check:sync script');
  const netlifyTomlPath = path.resolve(EXPLORABLE, '..', 'netlify.toml');
  if (fs.existsSync(netlifyTomlPath)) {
    const netlifyToml = fs.readFileSync(netlifyTomlPath, 'utf8');
    if (!netlifyToml.includes('sync:auto')) dynErrs.push('netlify.toml build command missing sync:auto');
  }
  const distAgentsMdPath = path.join(distDir, 'AGENTS.md');
  if (fs.existsSync(distAgentsMdPath)) {
    const distAgentsMd = fs.readFileSync(distAgentsMdPath, 'utf8');
    for (const reqDoc of ['make site-all', 'papers_discovered.json', 'sync:auto']) {
      if (!distAgentsMd.includes(reqDoc)) {
        dynErrs.push(`dist/AGENTS.md missing required documentation for "${reqDoc}"`);
      }
    }
  } else {
    dynErrs.push('missing dist/AGENTS.md');
  }
  const leanDataNow = JSON.parse(fs.readFileSync(path.join(EXPLORABLE, 'src/data/lean_foundation.json'), 'utf8'));
  if (!Array.isArray(leanDataNow.meta?.assumed_decls)) {
    dynErrs.push('lean_foundation.json meta.assumed_decls must be an array');
  } else if (
    JSON.stringify(agentJson.verification_snapshot?.lean_assumed_decls || []) !==
    JSON.stringify(leanDataNow.meta.assumed_decls)
  ) {
    dynErrs.push('agent.json lean_assumed_decls does not match live lean_foundation.json');
  }
  if (!(Number(agentJson.verification_snapshot?.lean_rung2_modules) > 0)) {
    dynErrs.push('agent.json missing positive lean_rung2_modules');
  }
  const homeBuilt = fs.existsSync(path.join(distDir, 'index.html'))
    ? fs.readFileSync(path.join(distDir, 'index.html'), 'utf8')
    : '';
  const l01Built = fs.existsSync(path.join(distDir, 'learn/01-coherence-theorem.html'))
    ? fs.readFileSync(path.join(distDir, 'learn/01-coherence-theorem.html'), 'utf8')
    : '';
  if (/K[_\s]*BKT\s+ASSUMED\s+IN\s+LEAN/i.test(homeBuilt)) {
    dynErrs.push('dist/index.html still displays legacy K_BKT ASSUMED IN LEAN badge');
  }
  if (/CRITICAL\s+POINT\s+TAKEN\s+AS\s+INPUT/i.test(l01Built)) {
    dynErrs.push('dist/learn/01-coherence-theorem.html still displays CRITICAL POINT TAKEN AS INPUT badge');
  }
  // Scan ALL built HTML files for any unexpanded {{...}} build token
  const unexpandedHtml = [];
  const walkAllHtml = (d) => {
    const out = [];
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, ent.name);
      if (ent.isDirectory()) out.push(...walkAllHtml(p));
      else if (ent.name.endsWith('.html')) out.push(p);
    }
    return out;
  };
  for (const fp of walkAllHtml(distDir)) {
    const txt = fs.readFileSync(fp, 'utf8');
    if (/\{\{(?:LEAN|PAPERS|REPOS|SYNC|ROOT|OPEN_PROBLEMS|PROGRAM_MAP)[A-Z_]*\}\}/.test(txt)) {
      unexpandedHtml.push(path.relative(distDir, fp));
    }
  }
  if (unexpandedHtml.length > 0) {
    dynErrs.push(`unexpanded build tokens in: ${unexpandedHtml.slice(0, 5).join(', ')}`);
  }
  check(
    'Dynamic sync:auto plumbing, live assumed_decls & rung2_modules, 0 unexpanded {{...}} tokens & BKT-free Home/L01 equations',
    dynErrs.length === 0,
    dynErrs.join(' | ')
  );

  // 5i. Uniform 2-column sidebar rail alignment, hub markers, tree guide wrapper & compact Papers badges
  const sidebarErrs = [];
  const loheBuiltPath = path.join(distDir, 'lohecore/index.html');
  if (fs.existsSync(loheBuiltPath)) {
    const lh = fs.readFileSync(loheBuiltPath, 'utf8');
    if (!lh.includes('<div class="sidebar-group-items">')) {
      sidebarErrs.push('lohecore/index.html missing .sidebar-group-items wrapper');
    }
    if (!lh.includes('class="nav-item is-hub active"') || !lh.includes('class="nav-num nav-num-hub"')) {
      sidebarErrs.push('lohecore/index.html overview row missing is-hub / nav-num-hub marker');
    }
    if (lh.includes('<span class="nav-title">01 · ')) {
      sidebarErrs.push('lohecore/index.html still has unsplit "01 · " prefix inside .nav-title');
    }
    if (!lh.includes('<span class="nav-num">01</span><span class="nav-title">Transformer Sphere Anatomy</span>')) {
      sidebarErrs.push('lohecore/index.html missing cleanly split 2-column 01 item');
    }
  }
  const learnBuiltPath = path.join(distDir, 'learn/index.html');
  if (fs.existsSync(learnBuiltPath)) {
    const lrh = fs.readFileSync(learnBuiltPath, 'utf8');
    if (!lrh.includes('<span class="nav-num nav-num-dot" aria-hidden="true">&middot;</span><span class="nav-title">Sound Workshop</span>')) {
      sidebarErrs.push('learn/index.html unnumbered Sound Workshop missing nav-num-dot rail spacer');
    }
    if (!lrh.includes('<span class="nav-num">02</span><span class="nav-title">The Harmonograph</span>')) {
      sidebarErrs.push('learn/index.html Harmonograph should be lesson 02, after Phase, beats and frequency locking');
    }
  }
  if (papersHubRawForSidebar) {
    if (!papersHubRawForSidebar.includes('<span class="nav-num">★</span>') ||
        !papersHubRawForSidebar.includes('<span class="nav-num">00</span>') ||
        !papersHubRawForSidebar.includes('<span class="nav-num">·</span>') ||
        !papersHubRawForSidebar.includes('<span class="nav-num">v4.5</span>') ||
        !['07B', '07C', '07D'].every(n => papersHubRawForSidebar.includes(`<span class="nav-num">${n}</span>`))) {
      sidebarErrs.push('papers/index.html missing compact paper rail badges (★, 00, · unresolved, v4.5, 07B–07D)');
    }
    if (papersHubRawForSidebar.includes('<span class="nav-title">Paper 00 · ')) {
      sidebarErrs.push('papers/index.html still has redundant "Paper 00 · " inside .nav-title');
    }
  }
  check(
    'Uniform 2-column sidebar tree: .sidebar-group-items guide wrapper, hub markers, split 01..16 / subitem rails & compact Papers badges',
    sidebarErrs.length === 0,
    sidebarErrs.join(' | ')
  );

  // 5j. Launch hygiene: OG/Twitter social cards, og-card.png, robots.txt, sitemap.xml, 404.html, LF _redirects, 0 .DS_Store in dist/
  const launchErrs = [];
  for (const reqFile of ['og-card.png', 'robots.txt', 'sitemap.xml', '404.html', '_redirects']) {
    if (!fs.existsSync(path.join(distDir, reqFile))) launchErrs.push(`missing dist/${reqFile}`);
  }
  const distIndexHtml = fs.existsSync(path.join(distDir, 'index.html'))
    ? fs.readFileSync(path.join(distDir, 'index.html'), 'utf8')
    : '';
  for (const metaTok of ['rel="canonical"', 'property="og:image"', 'og-card.png', 'name="twitter:card"', 'summary_large_image']) {
    if (!distIndexHtml.includes(metaTok)) launchErrs.push(`dist/index.html missing ${metaTok}`);
  }
  const dist404Html = fs.existsSync(path.join(distDir, '404.html'))
    ? fs.readFileSync(path.join(distDir, '404.html'), 'utf8')
    : '';
  if (!dist404Html.includes('content="noindex"')) launchErrs.push('dist/404.html missing robots noindex');
  const distSitemap = fs.existsSync(path.join(distDir, 'sitemap.xml'))
    ? fs.readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8')
    : '';
  if (!distSitemap.includes('<urlset') || distSitemap.includes('/404.html')) {
    launchErrs.push('dist/sitemap.xml invalid or includes 404.html');
  }
  const distRedirects = fs.existsSync(path.join(distDir, '_redirects'))
    ? fs.readFileSync(path.join(distDir, '_redirects'), 'utf8')
    : '';
  if (distRedirects.includes('\r')) launchErrs.push('dist/_redirects contains stray CR (CRLF)');
  const walkAllDist = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
      const full = path.join(d, e.name);
      return e.isDirectory() ? walkAllDist(full) : [e.name];
    });
  if (walkAllDist(distDir).some((n) => n === '.DS_Store' || n === 'Thumbs.db')) {
    launchErrs.push('dist/ contains .DS_Store or Thumbs.db');
  }
  // Verify 0 broken local href/src links across every built HTML file
  const walkDistPaths = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
      const full = path.join(d, e.name);
      return e.isDirectory() ? walkDistPaths(full) : [full];
    });
  for (const fp of walkDistPaths(distDir).filter((f) => f.endsWith('.html'))) {
    const raw = fs.readFileSync(fp, 'utf8');
    for (const m of raw.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const u = m[1].split('#')[0].split('?')[0];
      if (!u || /^(https?:|mailto:|data:|javascript:|\$)/i.test(u) || u.includes('${')) continue;
      const res = u.startsWith('/') ? path.join(distDir, u) : path.resolve(path.dirname(fp), u);
      if (!fs.existsSync(res) && !fs.existsSync(path.join(res, 'index.html'))) {
        launchErrs.push(`broken local link in ${path.relative(distDir, fp)} -> ${m[1]}`);
      }
    }
  }
  check(
    'Launch hygiene: OG/Twitter social cards, og-card.png, robots.txt, sitemap.xml, branded 404.html, LF _redirects, 0 .DS_Store & 0 broken local links in dist/',
    launchErrs.length === 0,
    launchErrs.slice(0, 6).join(' | ')
  );
}

console.log('');
if (failed === 0) {
  console.log(`\x1b[32m✓  All ${passed} math/invariant checks passed.\x1b[0m`);
  process.exit(0);
} else {
  console.log(`\x1b[31m✗  ${failed} of ${passed + failed} checks FAILED.\x1b[0m`);
  process.exit(1);
}
