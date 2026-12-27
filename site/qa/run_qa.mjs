#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

import { startServer } from './lib/server.mjs';
import { launchBrowser } from './lib/browser.mjs';
import { discoverSite } from './lib/discover.mjs';
import { decodePng, distinctColors, nonBlankRatio, pixelDiffRatio } from './lib/png.mjs';
import { runTier1 } from './lib/tiers/tier1.mjs';
import { runTier2 } from './lib/tiers/tier2.mjs';
import { runTier3 } from './lib/tiers/tier3.mjs';
import {
  runTier4,
  lintFramingText,
  FRAMING_LINT_UNIT_CASES,
  lintEpistemicClaims,
  EPISTEMIC_CLAIM_UNIT_CASES,
  GROUND_TRUTH_METRICS,
  HONEST_DISCLOSURES,
  findStaleClaimHits,
  auditClosureState,
  archiveAuditIssues,
} from './lib/tiers/tier4.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const QA_DIR = __dirname;
const WORKSPACE_ROOT = path.resolve(QA_DIR, '../..');

function parseArgs(argv) {
  const opts = {
    tiers: [1, 2, 3, 4],
    target: null,
    smoke: false,
    selfTest: false,
    allowExternal: false,
    skipFraming: false,
    skipData: false,
    skipGit: false,
    browserPath: '',
    jsonPath: '',
    screenshotsDir: '',
    quiet: false,
  };

  for (const arg of argv) {
    if (arg === '--smoke') opts.smoke = true;
    else if (arg === '--self-test') opts.selfTest = true;
    else if (arg === '--allow-external') opts.allowExternal = true;
    else if (arg === '--skip-framing') opts.skipFraming = true;
    else if (arg === '--skip-data') opts.skipData = true;
    else if (arg === '--skip-git') opts.skipGit = true;
    else if (arg === '--quiet') opts.quiet = true;
    else if (arg.startsWith('--tier=')) {
      const val = arg.slice('--tier='.length).trim().toLowerCase();
      if (val === 'all') {
        opts.tiers = [1, 2, 3, 4];
      } else {
        const parts = val.split(',').filter(Boolean);
        if (parts.length === 0 || parts.some((p) => !/^[1-4]$/.test(p))) {
          throw new Error(`Invalid --tier value: "${val}". Expected 1|2|3|4|all`);
        }
        opts.tiers = [...new Set(parts.map(Number))];
      }
    } else if (arg.startsWith('--target=')) {
      const rawTarget = arg.slice('--target='.length).trim();
      if (!rawTarget) {
        throw new Error('Empty --target= value. Provide a valid directory path.');
      }
      opts.target = path.resolve(process.cwd(), rawTarget);
    } else if (arg.startsWith('--browser-path=')) {
      opts.browserPath = arg.slice('--browser-path='.length).trim();
    } else if (arg.startsWith('--json=')) {
      const rawJson = arg.slice('--json='.length).trim();
      if (!rawJson) {
        throw new Error('Empty --json= value. Provide a valid output file path.');
      }
      opts.jsonPath = path.resolve(process.cwd(), rawJson);
    } else if (arg.startsWith('--screenshots=')) {
      const rawDir = arg.slice('--screenshots='.length).trim();
      if (!rawDir) {
        throw new Error('Empty --screenshots= value. Provide a valid directory path.');
      }
      opts.screenshotsDir = path.resolve(process.cwd(), rawDir);
    } else if (arg === '--help' || arg === '-h') {
      console.log(`Usage: node run_qa.mjs [options]
  --tier=1|2|3|4|all      Select QA tiers (default: all)
  --target=<dist_dir>     Static site root to audit (default: ../dist)
  --smoke                 Target qa/fixtures/smoke_dist
  --self-test             Run smoke_dist + defect_dist + framing lint + PNG unit checks
  --allow-external        Allow external network requests
  --skip-framing          Skip Tier 4 Standing Principle framing lint
  --skip-data             Skip data/*.json checks
  --skip-git              Skip Tier 4 multi-repo git preservation checks
  --browser-path=<path>   Override Chrome/browser binary
  --json=<report_path>    Write JSON report
  --screenshots=<dir>     Capture desktop & mobile PNGs in Tier 2
  --quiet                 Minimal stdout`);
      process.exit(0);
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  if (opts.smoke && !opts.target) {
    opts.target = path.join(QA_DIR, 'fixtures', 'smoke_dist');
  } else if (!opts.target) {
    opts.target = path.resolve(QA_DIR, '..', 'dist');
  }

  return opts;
}

// ============================================================================
// Pure-Node PNG Builder for Self-Test Unit Check
// ============================================================================

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makeSyntheticRgbaPng(width, height, fillFn) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bitDepth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = fillFn(x, y);
      const px = rowStart + 1 + x * 4;
      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = a;
    }
  }
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function runPngUnitChecks() {
  const checks = [];
  const blankPng = decodePng(makeSyntheticRgbaPng(16, 16, () => [255, 255, 255, 255]));
  const drawnPng = decodePng(makeSyntheticRgbaPng(16, 16, (x, y) => (x >= 4 && x < 12 && y >= 4 && y < 12 ? [20, 120, 220, 255] : [255, 255, 255, 255])));
  const shiftedPng = decodePng(makeSyntheticRgbaPng(16, 16, (x, y) => (x >= 6 && x < 14 && y >= 6 && y < 14 ? [220, 60, 40, 255] : [255, 255, 255, 255])));

  checks.push({
    name: 'png-unit-blank-detection',
    passed: distinctColors(blankPng) === 1 && nonBlankRatio(blankPng) === 0,
    detail: `distinctColors=${distinctColors(blankPng)}, nonBlankRatio=${nonBlankRatio(blankPng)}`,
  });
  checks.push({
    name: 'png-unit-drawn-detection',
    passed: distinctColors(drawnPng) === 2 && Math.abs(nonBlankRatio(drawnPng) - 0.25) < 0.01,
    detail: `distinctColors=${distinctColors(drawnPng)}, nonBlankRatio=${nonBlankRatio(drawnPng)}`,
  });
  const diff = pixelDiffRatio(drawnPng, shiftedPng);
  checks.push({
    name: 'png-unit-diff-ratio',
    passed: diff > 0.2 && pixelDiffRatio(drawnPng, drawnPng) === 0,
    detail: `diffRatio=${diff.toFixed(4)}`,
  });
  return checks;
}

function runFramingUnitChecks() {
  const checks = [];
  FRAMING_LINT_UNIT_CASES.mustFail.forEach((txt, i) => {
    const v = lintFramingText(txt, `unit-fail-${i + 1}`);
    checks.push({
      name: `framing-unit-mustFail-${i + 1}`,
      passed: v.length > 0,
      detail: v.length > 0 ? `Caught [${v[0].stage}:${v[0].ruleId}]` : `Missed violation in "${txt}"`,
    });
  });
  FRAMING_LINT_UNIT_CASES.mustPass.forEach((txt, i) => {
    const v = lintFramingText(txt, `unit-pass-${i + 1}`);
    checks.push({
      name: `framing-unit-mustPass-${i + 1}`,
      passed: v.length === 0,
      detail: v.length === 0 ? 'Exempted cleanly' : `False positive [${v[0].stage}:${v[0].ruleId}] "${v[0].match}"`,
    });
  });

  // Ground-truth & disclosure regex hardening unit checks
  const m07 = GROUND_TRUTH_METRICS.find((m) => m.id === 'M07_LEAN_AXIOMS');
  const hasLeanDisclosures = (text) => m07?.patterns.every((pattern) => pattern.test(text));
  const basis = '[propext, Classical.choice, Quot.sound]';
  const assumption = 'Foundation.Rung1.K_BKT';
  checks.push({
    name: 'regex-unit-M07-axiom-basis-and-named-assumption',
    passed: Boolean(
      hasLeanDisclosures(`${basis} · assumed ${assumption}`) &&
      hasLeanDisclosures(`${basis} · assumed KBKT`) &&
      !hasLeanDisclosures(basis) &&
      !hasLeanDisclosures(assumption) &&
      !hasLeanDisclosures(`${basis} · BKT transition`)
    ),
    detail: `M07 patterns=${m07?.patterns}`,
  });

  const m10 = GROUND_TRUTH_METRICS.find((m) => m.id === 'M10_CRT_ROTATION');
  const m10Pat = m10?.patterns?.[1];
  checks.push({
    name: 'regex-unit-M10-109-boundary',
    passed: Boolean(m10Pat && m10Pat.test('D* = 109/134') && !m10Pat.test('0.109') && !m10Pat.test('2109')),
    detail: `M10 pattern=${m10Pat}`,
  });

  const d06 = HONEST_DISCLOSURES.find((d) => d.id === 'D06_E6_scope');
  checks.push({
    name: 'regex-unit-D06-disjoint-anchor-status',
    passed: Boolean(
      d06 &&
        d06.anchorRe.test('answer-class') &&
        !d06.statusRe.test('answer-class') &&
        d06.statusRe.test('scoped to Null (c) 24.84%')
    ),
    detail: `D06 anchor=${d06?.anchorRe} status=${d06?.statusRe}`,
  });

  EPISTEMIC_CLAIM_UNIT_CASES.mustFail.forEach((txt, i) => {
    const v = lintEpistemicClaims(txt, `epistemic-fail-${i + 1}`);
    checks.push({
      name: `epistemic-unit-mustFail-${i + 1}`,
      passed: v.length > 0,
      detail: v.length > 0 ? `Caught "${v[0].match}"` : `Missed epistemic claim in "${txt}"`,
    });
  });
  EPISTEMIC_CLAIM_UNIT_CASES.mustPass.forEach((txt, i) => {
    const v = lintEpistemicClaims(txt, `epistemic-pass-${i + 1}`);
    checks.push({
      name: `epistemic-unit-mustPass-${i + 1}`,
      passed: v.length === 0,
      detail: v.length === 0 ? 'Exempted cleanly' : `False positive "${v[0].match}" in "${v[0].snippet}"`,
    });
  });

  // Stale-claim and archive-closure regression units. The first string is the
  // exact Paper 07 historical-correction notice; the second is a live claim.
  const jhepNotice = "Earlier public text described '4 independent PRD/JHEP panels'. They were four internal claude-fable-5-2 AI panel runs on the 172-page version; the published PDF is 175 pages and no panel transcripts or receipts are included in the public archive. They are not journal peer review or journal acceptance.";
  const liveJhep = 'The manuscript claims 4 independent PRD/JHEP panels reviewed the result.';
  checks.push({
    name: 'stale-claim-jhep-honest-correction-exemption',
    passed: findStaleClaimHits(jhepNotice, 'notice').length === 0
      && findStaleClaimHits(liveJhep, 'live').includes('live:stale-jhep'),
    detail: `honest=${JSON.stringify(findStaleClaimHits(jhepNotice, 'notice'))}, live=${JSON.stringify(findStaleClaimHits(liveJhep, 'live'))}`,
  });

  const closureOpen = auditClosureState({ closure: 'open' });
  const closureRemediated = auditClosureState({ closure: 'remediated' });
  checks.push({
    name: 'archive-closure-explicit-value-validation',
    passed: closureOpen.present && !closureOpen.valid && !closureOpen.closed
      && closureRemediated.present && closureRemediated.valid && closureRemediated.closed,
    detail: `open=${JSON.stringify(closureOpen)}, remediated=${JSON.stringify(closureRemediated)}`,
  });

  const outOfOrder = archiveAuditIssues({
    slug: 'unit-out-of-order',
    evidence_tiers: ['PRELIMINARY / EXPLORATORY'],
    archiveAudits: [
      { date: '2026-12-09', verdict: 'NO-GO — blockers', status: 'blocking', kind: 'automated-model-audit', independence: 'internal', model: 'fixture', provenance: 'fixture', prompt_note: 'fixture', hash_status: 'not-recorded' },
      { date: '2026-11-27', verdict: 'PASS', status: 'cleared', kind: 'automated-model-audit', independence: 'internal', model: 'fixture', provenance: 'fixture', prompt_note: 'fixture', hash_status: 'not-recorded' },
    ],
  });
  checks.push({
    name: 'archive-audit-chronological-out-of-order-blocker',
    passed: outOfOrder.some((e) => e.includes('unresolved blocking audit after chronological ordering')),
    detail: JSON.stringify(outOfOrder),
  });

  return checks;
}

async function runSuiteAgainstTarget(targetDir, options, browser) {
  if (!fs.existsSync(targetDir)) {
    throw new Error(`Target directory does not exist: ${targetDir}`);
  }
  const site = discoverSite(targetDir);
  if (site.routes.length === 0) {
    throw new Error(`No HTML routes discovered in target directory: ${targetDir}`);
  }

  const server = await startServer(targetDir);
  const page = await browser.newPage();
  const allChecks = [];

  try {
    const ctx = {
      site,
      server,
      page,
      options: { ...options, workspaceRoot: WORKSPACE_ROOT },
    };

    if (options.tiers.includes(1)) {
      const r1 = await runTier1(ctx);
      allChecks.push(...r1.checks);
    }
    if (options.tiers.includes(2)) {
      const r2 = await runTier2(ctx);
      allChecks.push(...r2.checks);
    }
    if (options.tiers.includes(3)) {
      const r3 = await runTier3(ctx);
      allChecks.push(...r3.checks);
    }
    if (options.tiers.includes(4)) {
      const r4 = await runTier4(ctx);
      allChecks.push(...r4.checks);
    }
  } finally {
    await page.close();
    await server.close();
  }

  return { site, checks: allChecks };
}

async function main() {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[qa] Argument error: ${err.message}`);
    process.exit(1);
  }

  if (!fs.existsSync(options.target)) {
    console.error(`[qa] Error: --target directory does not exist: ${options.target}`);
    process.exit(1);
  }

  let browser;
  let executablePath;
  try {
    const launched = await launchBrowser({ browserPath: options.browserPath });
    browser = launched.browser;
    executablePath = launched.executablePath;
  } catch (err) {
    console.error(`[qa] Browser launch failed: ${err.message}`);
    process.exit(1);
  }

  const report = {
    timestamp: new Date().toISOString(),
    target: options.target,
    smoke: options.smoke,
    selfTest: options.selfTest,
    tiers: options.tiers,
    browser: executablePath,
    summary: {},
    checks: [],
    selfTestChecks: [],
  };

  let allPassed = true;

  try {
    if (!options.quiet) {
      console.log(`[qa] Target: ${options.target}`);
      console.log(`[qa] Tiers: [${options.tiers.join(', ')}] | Browser: ${executablePath}`);
    }

    const { site, checks } = await runSuiteAgainstTarget(options.target, options, browser);
    report.routesDiscovered = site.routes.length;
    report.checks = checks;

    const passedCount = checks.filter((c) => c.passed).length;
    const failedChecks = checks.filter((c) => !c.passed);

    if (!options.quiet) {
      console.log(`[qa] Routes discovered: ${site.routes.length} | Checks: ${passedCount}/${checks.length} passed`);
      for (const fc of failedChecks) {
        console.error(`  FAIL [Tier ${fc.tier}] ${fc.route} :: ${fc.name} — ${fc.detail}`);
      }
    }

    if (failedChecks.length > 0) allPassed = false;

    // Self-test mode: also verify defect_dist triggers expected failures + unit checks
    if (options.selfTest) {
      if (!options.quiet) console.log('\n[qa:self-test] Running framing lint & PNG unit checks...');
      const unitChecks = [...runFramingUnitChecks(), ...runPngUnitChecks()];
      report.selfTestChecks.push(...unitChecks);
      for (const uc of unitChecks) {
        if (!uc.passed) {
          allPassed = false;
          console.error(`  FAIL [unit] ${uc.name} — ${uc.detail}`);
        }
      }

      const defectDir = path.join(QA_DIR, 'fixtures', 'defect_dist');
      if (!options.quiet) console.log(`[qa:self-test] Running negative-control defect_dist (${defectDir})...`);
      const defectRes = await runSuiteAgainstTarget(
        defectDir,
        {
          ...options,
          tiers: [1, 2, 3, 4],
          smoke: true,
          skipData: false,
          skipGit: true,
          allowExternal: false,
          skipFraming: false,
          screenshotsDir: '',
        },
        browser
      );

      const defectFailed = defectRes.checks.filter((c) => !c.passed);
      const expectedDefects = [
        { tier: 1, name: 'katex-and-no-raw-tex', desc: 'raw $$x^2$$ caught' },
        { tier: 1, name: 'canvases-non-blank', desc: 'blank <canvas> caught' },
        { tier: 1, name: 'internal-links-and-anchors', desc: 'broken internal link caught' },
        { tier: 2, name: 'no-horizontal-overflow-mobile', desc: '390x844 mobile horizontal overflow caught' },
        { tier: 3, name: 'prerequisite-links-valid', desc: 'broken .prereq-chips link caught' },
        { tier: 3, name: 'interactive-broken-lab', desc: 'non-responsive static .readout caught' },
        { tier: 3, name: 'interactive-dead-btn-panel', desc: 'dead button-only interactive panel caught' },
        { tier: 4, name: 'standing-principle-framing-lint', desc: 'Stage A/B framing leak caught' },
        { tier: 4, name: 'strict-epistemic-claim-lint', desc: 'unqualified "zero free parameters" caught' },
        {
          tier: 4,
          name: 'ground-truth-M01_R0_BKT',
          detailIncludes: 'erratum detected',
          desc: 'R0 = 0.2975 erratum detected directly',
        },
        {
          tier: 4,
          name: 'schema-papers_catalog.json',
          detailIncludes: 'archive-out-of-order',
          desc: 'out-of-order archive dates caught with chronological latest blocker',
        },
        {
          tier: 4,
          name: 'schema-papers_catalog.json',
          detailIncludes: 'archive-closure-open',
          desc: 'archive audit closure:"open" rejected',
        },
        {
          tier: 4,
          name: 'schema-papers_catalog.json',
          detailIncludes: 'archive-unresolved-blocker',
          desc: 'unresolved blocking archive audit caught',
        },
        {
          tier: 4,
          name: 'schema-lohecore_compression.json',
          detailIncludes: 'p_holm label does not match',
          desc: 'Gate 19C mismatched p_holm label caught',
        },
      ];

      for (const exp of expectedDefects) {
        const hit = defectFailed.find(
          (f) =>
            f.tier === exp.tier &&
            (exp.name ? f.name === exp.name : f.name.startsWith(exp.matchPrefix)) &&
            (!exp.detailIncludes || (f.detail || '').includes(exp.detailIncludes))
        );
        const ok = Boolean(hit);
        report.selfTestChecks.push({
          name: `defect-control-${exp.name || exp.matchPrefix}`,
          passed: ok,
          detail: ok ? `${exp.desc}: ${hit.detail}` : `Expected failure NOT triggered (${exp.desc})`,
        });
        if (!ok) {
          allPassed = false;
          console.error(`  FAIL [self-test] Negative control missed: ${exp.desc}`);
        } else if (!options.quiet) {
          console.log(`  PASS [self-test] Caught expected defect (${exp.desc})`);
        }
      }
    }

    report.summary = {
      passed: allPassed,
      totalChecks: checks.length,
      passedChecks: passedCount,
      failedChecks: failedChecks.length,
      selfTestTotal: report.selfTestChecks.length,
      selfTestPassed: report.selfTestChecks.filter((c) => c.passed).length,
    };

    if (options.jsonPath) {
      fs.mkdirSync(path.dirname(options.jsonPath), { recursive: true });
      fs.writeFileSync(options.jsonPath, JSON.stringify(report, null, 2));
    }

    if (!options.quiet) {
      console.log(`\n[qa] Final result: ${allPassed ? 'PASS (exit 0)' : 'FAIL (exit 1)'}`);
    }
  } finally {
    await browser.close();
  }

  process.exit(allPassed ? 0 : 1);
}

main().catch((err) => {
  console.error(`[qa] Fatal error: ${err.stack || err.message}`);
  process.exit(1);
});
