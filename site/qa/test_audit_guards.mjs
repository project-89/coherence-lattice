import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  validateDataBundles,
  findStaleClaimHits,
  auditClosureState,
  archiveAuditIssues,
} from './lib/tiers/tier4.mjs';
import {
  checkExternal,
  isReviewedExternalHost,
  REVIEWED_EXTERNAL_HOSTS,
} from '../scripts/check_external_links.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const smokeData = path.join(here, 'fixtures', 'smoke_dist', 'data');
const defectData = path.join(here, 'fixtures', 'defect_dist', 'data');

test('stale-jhep exempts honest historical correction but catches a live claim', () => {
  const notice = "Earlier public text described '4 independent PRD/JHEP panels'. They were four internal claude-fable-5-2 AI panel runs on the 172-page version; the published PDF is 175 pages and no panel transcripts or receipts are included in the public archive. They are not journal peer review or journal acceptance.";
  assert.deepEqual(findStaleClaimHits(notice, 'catalog'), []);
  assert.deepEqual(findStaleClaimHits('The paper claims 4 independent PRD/JHEP panels reviewed it.', 'catalog'), ['catalog:stale-jhep']);
});

test('smoke data bundles exercise every data schema check and pass', () => {
  const results = validateDataBundles(smokeData, { isSmoke: true });
  assert.equal(results.length, 6);
  assert.deepEqual(results.filter((r) => !r.passed), []);
  assert(results.some((r) => r.name === 'schema-papers_catalog.json' && /Valid \(8 papers\)/.test(r.detail)));
});

test('defect data fixtures trigger archive chronology, closure, blocker, and Gate 19C schema failures', () => {
  const results = validateDataBundles(defectData, { isSmoke: true });
  const catalog = results.find((r) => r.name === 'schema-papers_catalog.json');
  assert(catalog && !catalog.passed);
  for (const fragment of ['archive-out-of-order', 'archive-closure-open', 'archive-unresolved-blocker']) {
    assert(catalog.detail.includes(fragment), fragment);
  }
  const lohe = results.find((r) => r.name === 'schema-lohecore_compression.json');
  assert(lohe && !lohe.passed);
  assert.match(lohe.detail, /p_holm label does not match/);
});

test('Gate 19C schema asserts that a p_holm label key exists', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-gate19c-'));
  try {
    fs.cpSync(smokeData, temp, { recursive: true });
    const file = path.join(temp, 'lohecore_compression.json');
    const lohe = JSON.parse(fs.readFileSync(file, 'utf8'));
    delete lohe.mechanisms.opus_pass4_gate19c_audited.prereg_narrow_passes_m11_p_holm_0p011;
    fs.writeFileSync(file, JSON.stringify(lohe));
    const result = validateDataBundles(temp, { isSmoke: true })
      .find((r) => r.name === 'schema-lohecore_compression.json');
    assert(result && !result.passed);
    assert.match(result.detail, /missing p_holm label key/);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});

test('archive audit closure values are validated explicitly and chronology uses all records', () => {
  assert.deepEqual(auditClosureState({ closure: 'open' }), { present: true, valid: false, closed: false });
  assert.deepEqual(auditClosureState({ closure: 'remediated' }), { present: true, valid: true, closed: true });
  const outOfOrder = archiveAuditIssues({
    slug: 'fixture',
    evidence_tiers: ['PRELIMINARY / EXPLORATORY'],
    archiveAudits: [
      { date: '2026-12-09', verdict: 'NO-GO — blockers', status: 'blocking', hash_status: 'not-recorded' },
      { date: '2026-11-27', verdict: 'PASS', status: 'cleared', hash_status: 'not-recorded' },
    ],
  });
  assert(outOfOrder.some((e) => e.includes('unresolved blocking audit after chronological ordering')));
  const closureOpen = archiveAuditIssues({
    slug: 'closure-open',
    evidence_tiers: ['PRELIMINARY / EXPLORATORY'],
    archiveAudits: [
      { date: '2026-12-01', verdict: 'FAIL — remediation required', status: 'blocking', closure: 'open', hash_status: 'not-recorded' },
    ],
  });
  assert(closureOpen.some((e) => e.includes('closure "open" is not a recognized closed value')));
  assert(closureOpen.some((e) => e.includes('unresolved blocking audit')));
});

test('archive audit conditional caveats block measured claims but valid closure clears history', () => {
  const conditional = archiveAuditIssues({
    slug: 'conditional-measured',
    evidence_tiers: ['MEASURED (Audited)'],
    archiveAudits: [
      { date: '2026-12-01', verdict: 'CONDITIONAL PASS (P1 items required before citation)', hash_status: 'not-recorded' },
    ],
  });
  assert(conditional.some((e) => e.includes('archive audit history remains conditional without closure')));
  const closed = archiveAuditIssues({
    slug: 'closed-history',
    evidence_tiers: ['PRELIMINARY / EXPLORATORY'],
    archiveAudits: [
      { date: '2026-12-09', verdict: 'FAIL — remediation required', status: 'blocking', hash_status: 'not-recorded' },
      { date: '2026-12-10', verdict: 'PASS after remediation', closure: 'remediated', hash_status: 'not-recorded' },
    ],
  });
  assert.deepEqual(closed, []);
});

test('archive audit hash binding rejects a mismatched clearance and unbound measured support', () => {
  const current = 'a'.repeat(64);
  const issues = archiveAuditIssues({
    slug: 'hash-bound',
    evidence_tiers: ['MEASURED (Audited)'],
    reading: { source_sha256: current },
    archiveAudits: [
      { date: '2026-12-01', verdict: 'NO-GO', status: 'blocking', hash_status: 'not-recorded' },
      { date: '2026-12-02', verdict: 'PASS', reviewed_manuscript_sha256: 'b'.repeat(64), hash_status: 'recorded' },
    ],
  });
  assert(issues.some((e) => e.includes('reviewed hash does not match current reading source_sha256')));
  assert(issues.some((e) => e.includes('unresolved blocking audit')));
  assert(issues.some((e) => e.includes('claims MEASURED/Audited')));
});

test('external-link allowlist accepts reviewed NASA/ESA/arXiv hosts and rejects others', async () => {
  for (const host of ['lambda.gsfc.nasa.gov', 'arxiv.org', 'science.nasa.gov', 'www.esa.int']) {
    assert(REVIEWED_EXTERNAL_HOSTS.has(host), host);
    assert(isReviewedExternalHost(host), host);
  }
  assert.equal(isReviewedExternalHost('example.org'), false);
  const requested = [];
  const fakeFetch = async (url) => {
    requested.push(url);
    return { ok: true, url, body: { cancel: async () => {} } };
  };
  const links = new Set([
    'https://lambda.gsfc.nasa.gov/product/cobe/',
    'https://arxiv.org/abs/2401.00001',
    'https://science.nasa.gov/universe/black-holes/',
    'https://www.esa.int/Science_Exploration/Space_Science',
  ]);
  const result = await checkExternal(links, { fetchImpl: fakeFetch });
  assert.deepEqual(result.errors, []);
  assert.equal(result.counts.passed, links.size);
  assert.equal(requested.length, links.size);

  const bad = await checkExternal(new Set(['https://example.org/unreviewed']), { fetchImpl: fakeFetch });
  assert.equal(bad.errors.length, 1);
  assert.equal(bad.errors[0].reason, 'unreviewed external host');
});
