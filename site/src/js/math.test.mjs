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

  // 4b. Scan all 91 HTML pages: every display $$...$$ must parse cleanly in KaTeX and carry >=2 color-coded interactive symbols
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
    'Zero unannotated static display equations remain across all 91 pages',
    staticDisplayEqs.length === 0,
    staticDisplayEqs.join(', ')
  );
  check(
    '100% of page equation data-symbol keys resolve in lexicon or wireEquation',
    unresolvedPageSyms.length === 0,
    unresolvedPageSyms.join(', ')
  );

  // 4c. Validate all 21 Glossary TERMS formulas
  const glossSrc = fs.readFileSync(path.join(EXPLORABLE, 'src/pages/glossary.html'), 'utf8');
  const mTerms = glossSrc.match(/const h = [\s\S]*?const TERMS = (\[[\s\S]*?\n\]);/);
  const TERMS = mTerms ? new Function(mTerms[0] + '\nreturn TERMS;')() : [];
  const glossErrors = [];
  for (const t of TERMS) {
    const tex = t.formal.replace(/^\$\$|\$\$$/g, '');
    try {
      const rendered = katex.renderToString(tex, katexOpts);
      const syms = [...rendered.matchAll(/data-symbol="([^"]+)"/g)].map((x) => x[1]);
      if (syms.length < 2) glossErrors.push(`${t.term}: <2 symbols`);
      for (const s of syms) {
        if (!SYMBOL_LEXICON[s]) glossErrors.push(`${t.term}: unknown ${s}`);
      }
    } catch (err) {
      glossErrors.push(`${t.term}: ${err.message}`);
    }
  }
  check(
    `All ${TERMS.length} Glossary equations parse cleanly & carry resolved color-coded symbols`,
    TERMS.length >= 21 && glossErrors.length === 0,
    glossErrors.join(' | ')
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
    paperFiles.length >= 7 && paperErrors.length === 0,
    paperErrors.join(' | ')
  );

  // 4f. Validate ecosystem_sync.json & zero local-path leaks across site/
  const ecoPath = path.join(EXPLORABLE, 'src/data/ecosystem_sync.json');
  const eco = fs.existsSync(ecoPath) ? JSON.parse(fs.readFileSync(ecoPath, 'utf8')) : null;
  check(
    'ecosystem_sync.json synced cleanly with lean_foundation.json, PROGRAM_MAP & OPEN_PROBLEMS',
    Boolean(
      eco &&
        eco.lean_summary?.node_count === leanDataForPapers.meta.node_count &&
        eco.lean_summary?.sorry === 0 &&
        (eco.repos || []).length >= 6 &&
        (eco.program_map || []).length >= 15 &&
        (eco.open_problems || []).length >= 10
    ),
    eco ? `lean=${eco.lean_summary?.node_count} vs ${leanDataForPapers.meta.node_count}` : 'missing ecosystem_sync.json'
  );

  const leakRe = /\/Users\/[A-Za-z0-9_.-]+\/|\/home\/[A-Za-z0-9_.-]+\//;
  const leakFiles = [];
  for (const dir of ['src/pages', 'src/js', 'src/partials', 'src/data', 'content', 'scripts', 'docs']) {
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

  // 4g. Validate agent-first discovery feeds in dist/ & root AGENTS.md
  const distDir = path.join(EXPLORABLE, 'dist');
  const feedPaths = [
    'llms.txt',
    'llms-full.txt',
    'agents.txt',
    '.well-known/agent.json',
    'agents/index.html',
    'data/papers_catalog.json',
  ];
  const missingFeeds = feedPaths.filter((p) => !fs.existsSync(path.join(distDir, p)));
  check(
    'All agent-first feeds (llms.txt, llms-full.txt, agents.txt, .well-known/agent.json) & /agents/ built into dist/',
    missingFeeds.length === 0,
    missingFeeds.length ? `missing: ${missingFeeds.join(', ')}` : 'ok'
  );

  if (missingFeeds.length === 0) {
    const llmsTxt = fs.readFileSync(path.join(distDir, 'llms.txt'), 'utf8');
    const llmsFull = fs.readFileSync(path.join(distDir, 'llms-full.txt'), 'utf8');
    const agentsTxt = fs.readFileSync(path.join(distDir, 'agents.txt'), 'utf8');
    const agentJsonRaw = fs.readFileSync(path.join(distDir, '.well-known/agent.json'), 'utf8');
    const agentJson = JSON.parse(agentJsonRaw);
    const expectedNodesStr = String(leanDataForPapers.meta.node_count);
    const expectedNodesFmt = leanDataForPapers.meta.node_count.toLocaleString('en-US');

    const feedErrs = [];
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
    if (agentJson.endpoints?.llms_txt !== '/llms.txt' || agentJson.endpoints?.agent_onboarding_page !== '/agents/') {
      feedErrs.push('agent.json endpoints incomplete');
    }
    check(
      'Agent feeds carry live Lean ledger, full coherence-ascent core thesis, valid JSON manifest & 0 leaks',
      feedErrs.length === 0,
      feedErrs.join(' | ')
    );
  }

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

console.log('');
if (failed === 0) {
  console.log(`\x1b[32m✓  All ${passed} math/invariant checks passed.\x1b[0m`);
  process.exit(0);
} else {
  console.log(`\x1b[31m✗  ${failed} of ${passed + failed} checks FAILED.\x1b[0m`);
  process.exit(1);
}
