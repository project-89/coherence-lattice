import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { applyPaperMetadata, auditClassification, flagshipTotals, hasBlockingAudit, isHeld,
  isHumanJournalApproval, paperCredits, publicSafeManifest, readPaper, supportsMeasuredAudit, texTitle,
  validateDisplayableAudit, validatePaper } from './paper_manifest.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-v1-'));
const repo = 'project-89/platonic-manifolds';
const subpath = 'papers/example';
const dir = path.join(root, subpath);
const receipt = '{"null":true}\n';
const manifest = {
  schema_version: 1, slug: 'example', title: 'A reproducible null', version: '1.0.0',
  date: '2026-12-13', status: 'preprint', repo, subpath, license: 'CC-BY-4.0',
  plain_hook: 'A negative control.', abstract: 'The pre-registered endpoint failed.',
  evidence_tiers: ['PROVEN (Lean 4)', 'MEASURED (Audited)', 'FALSIFIED / RETIRED'],
  authors: [{ name: 'A. Author', roles: ['author'] }],
  contributors: [{ name: 'R. Reader', roles: ['verifier'] }],
  lean_theorems: ['Foundation.Example'], reproducer: 'papers/example/reproduce.py',
  receipts: [{ path: 'results.json', sha256: createHash('sha256').update(receipt).digest('hex') }],
  audits: [{ round: 'R1', reviewer: 'Referee', verdict: 'ACCEPT', path: 'review.md',
    kind: 'human-peer-review', independence: 'independent', provenance: 'fixture review',
    reviewed_manuscript_sha256: 'f16d05ec6b29248d2c61adb1e9263f78e4f7bace1b955014a2d17872cfe4064d' }],
  pdf: 'main.pdf', interactive_lab: '/labs/the-platonic-manifold/', honest_negatives: ['No lift.'],
};
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(root, 'results.json'), receipt);
for (const name of ['review.md', 'main.pdf', 'MANUSCRIPT.md', 'reproduce.py']) {
  fs.writeFileSync(path.join(dir, name), 'fixture');
}
const file = path.join(dir, 'paper.json');
fs.writeFileSync(file, JSON.stringify(manifest));
const ctx = { repo, subpath, root, repoId: 'platonic-manifolds', folderName: 'example',
  entries: new Set(fs.readdirSync(dir)), proven: new Set(['Foundation.Example']) };

test('v1 verifies bytes, preserves review credit, links and negative findings', () => {
  const m = readPaper(ctx);
  const page = { repo, revision: 'a'.repeat(40) };
  applyPaperMetadata(page, m, page.revision);
  const html = paperCredits(page, String);
  for (const term of ['A. Author', 'R. Reader', 'verifier', 'R1', 'Referee', 'ACCEPT', 'No lift.',
    ...m.evidence_tiers, m.receipts[0].sha256, '/papers/example/review.md']) assert.ok(html.includes(term), term);
  assert.deepEqual(page.lean_decls, m.lean_theorems);
  assert.equal(page.interactive_exhibit.href, m.interactive_lab);
  assert.equal(page.pdf_url, `https://github.com/${repo}/blob/${page.revision}/papers/example/main.pdf`);
  assert.match(page.bibtex, /A\. Author/);
});

test('a present malformed manifest cannot fall back to manuscript scraping', () => {
  fs.writeFileSync(file, '{"schema_version":NaN}');
  try { assert.throws(() => readPaper(ctx), SyntaxError); }
  finally { fs.writeFileSync(file, JSON.stringify(manifest)); }
  assert.throws(() => readPaper({ ...ctx, entries: new Set(['README.md']) }), /requires paper.json/);
});

test('invalid inputs fail before rendering or executing contributor code', () => {
  const bad = [
    { schema_version: '1' }, { title: '\\vspace{-1.4em}Title' }, { status: 'draft' },
    { status: 'unverified' }, { authors: [] }, { contributors: [{ name: 'Missing roles' }] },
    { audits: [] }, { evidence_tiers: ['Verified'] }, { lean_theorems: ['Assumed'] },
    { interactive_lab: '//invalid.test/' }, { pdf: '../results.json' }, { repo: 'other/leaf' },
    { receipts: [] }, { receipts: [{ path: 'results.json', sha256: 'abc' }] },
    { receipts: [{ path: 'results.json', sha256: '0'.repeat(64) }] },
  ];
  for (const change of bad) assert.throws(() => validatePaper({ ...manifest, ...change }, ctx), JSON.stringify(change));
  fs.symlinkSync(path.join(root, 'results.json'), path.join(dir, 'linked.pdf'));
  assert.throws(() => validatePaper({ ...manifest, pdf: 'linked.pdf' }, ctx), /symlink/);
});

test('07B strips layout macros and respects nested braces and line breaks', () => {
  assert.equal(texTitle(String.raw`\title{\vspace{-1.4em}\textbf{The Living {Spacetime} Lattice}}`),
    String.raw`\textbf{The Living {Spacetime} Lattice}`);
  assert.equal(texTitle(String.raw`\title[Short]{First\\[2em]Second}`), 'First Second');
  assert.equal(texTitle('\\title{unfinished'), '');
  assert.throws(() => flagshipTotals('incomplete'), /missing or inconsistent/);
});

test('published catalog keeps 07B–D stable, scopes the physics and excludes the held draft', () => {
  const load = name => fs.readFileSync(new URL('../dist/' + name, import.meta.url), 'utf8');
  const { papers } = JSON.parse(load('data/papers_catalog.json'));
  const eco = JSON.parse(load('data/ecosystem_sync.json'));
  assert(isHeld('09_zero_nn_closed_loop_eeg_language_diffusion'));
  assert(!papers.some(p => isHeld(p.slug)));
  for (const slug of ['07b-living-4d-simplicial-gravity', '07c-living-vacuum-cosmology-axion-leptogenesis',
    '07d-living-gauge-unification-closure']) {
    const p = papers.find(item => item.slug === slug);
    assert.ok(p && !p.title.includes('-1.4em'));
    assert.equal(p.status_class, 'preliminary');
    assert.deepEqual(p.evidence_tiers, ['PROVEN (Lean 4)', 'PRELIMINARY / EXPLORATORY']);
    assert.deepEqual(p.archive.evidence.map(f => f.tier), p.evidence_tiers);
    const page = load('papers/' + slug + '/index.html');
    assert.match(page, /Candidate framework/);
    assert.doesNotMatch(page, /id="paper-eq-heading"|Auto-Synced Manuscript/);
  }
  for (const id of ['coherence-core', 'coherence-llm', 'developmental-organism', 'living-mind']) {
    const repo = eco.repos.find(r => r.id === id);
    assert.equal(repo.status, 'standalone', id);
    assert.equal(repo.github, 'https://github.com/project-89/' + id);
  }
  const runtime = eco.repos.find(r => r.id === 'llama-cpp-fold');
  assert.ok(['pinned', 'standalone'].includes(runtime.status), runtime.status);
  if (runtime.status === 'pinned') {
    assert.equal(runtime.submodule_path, 'llama.cpp-fold');
    assert.equal(runtime.make_target, 'make init-fold');
  }
  assert.match(runtime.sha, /^[0-9a-f]{9}$/);
  if (runtime.sha === 'df1494949') {
    assert.match(runtime.summary, /HOLD.*extended context.*rollback/i);
  }
  const flagship = load('papers/the-platonic-manifold/index.html');
  assert.ok(flagship.includes(String(eco.flagship.nodes)) && flagship.includes(String(eco.flagship.theorems)));
  assert.match(flagship, /the_platonic_manifold_quickstart\.ipynb/);
  for (const html of [flagship, load('labs/the-platonic-manifold/index.html')]) {
    assert.match(html, /twitter:card/);
    assert.match(html, /og:image/);
    assert.doesNotMatch(html, /\{\{(?:FLAGSHIP_|SITE_ORIGIN)/);
  }
  for (const route of ['index.html', 'agents/index.html', 'learn/03-transformers-and-meaning.html']) {
    for (const lane of ['labs', 'papers']) assert(load(route).includes(lane + '/the-platonic-manifold/'), route);
  }
});

const currentSha = createHash('sha256').update('fixture').digest('hex');
const promptText = 'Audit prompt fixture\n';
const promptSha = createHash('sha256').update(promptText).digest('hex');
fs.mkdirSync(path.join(dir, 'audits'), { recursive: true });
fs.writeFileSync(path.join(dir, 'audits', 'prompt.md'), promptText);
const humanAudit = (overrides = {}) => ({
  round: 'R1', date: '2026-12-01', reviewer: 'Referee', verdict: 'ACCEPT', path: 'review.md',
  kind: 'human-peer-review', independence: 'independent', provenance: 'fixture review',
  reviewed_manuscript_sha256: currentSha, ...overrides,
});
const automatedAudit = (overrides = {}) => ({
  round: 'R1', date: '2026-12-01', reviewer: 'Claude Opus 5.5', verdict: 'PASS', path: 'review.md',
  kind: 'automated-model-audit',
  independence: 'author-commissioned / internal — NOT independent human peer review',
  model: 'claude-opus-5.5', provenance: ['fixture automated audit'],
  prompt: 'audits/prompt.md', prompt_sha256: promptSha,
  reviewed_manuscript_sha256: currentSha, ...overrides,
});
const preliminary = { evidence_tiers: ['PRELIMINARY / EXPLORATORY'] };

test('measured rejects author-compiled and negated review approvals', () => {
  for (const kind of ['author-compiled summary', 'not-peer-review', 'not peer review']) {
    assert.throws(() => validatePaper({
      ...manifest,
      audits: [automatedAudit({ kind, reviewer: 'Claude Opus 5.5' })],
    }, ctx), /MEASURED \(Audited\) requires/);
  }
});

test('automated audits require complete metadata and verified prompt bytes', () => {
  const base = { ...manifest, ...preliminary };
  // Valid prompt bytes pass.
  assert.doesNotThrow(() => validatePaper({ ...base, audits: [automatedAudit()] }, ctx));
  // Missing reviewed hash or prompt metadata is rejected even for preprints.
  assert.throws(() => validatePaper({ ...base, audits: [automatedAudit({ reviewed_manuscript_sha256: undefined })] }, ctx));
  assert.throws(() => validatePaper({ ...base, audits: [automatedAudit({ prompt: undefined, prompt_note: undefined })] }, ctx));
  // Arbitrary 64-hex, nonexistent prompt path, and mismatched prompt bytes fail.
  assert.throws(() => validatePaper({ ...base, audits: [automatedAudit({ prompt: undefined, prompt_note: undefined, prompt_sha256: '0'.repeat(64) })] }, ctx));
  assert.throws(() => validatePaper({ ...base, audits: [automatedAudit({ prompt: 'audits/missing.md' })] }, ctx), /prompt file not found/);
  assert.throws(() => validatePaper({ ...base, audits: [automatedAudit({ prompt_sha256: '0'.repeat(64) })] }, ctx), /does not match prompt bytes/);
  // prompt_note is an accepted explicit substitute for a committed prompt file.
  assert.doesNotThrow(() => validatePaper({
    ...base,
    audits: [automatedAudit({ prompt: undefined, prompt_sha256: undefined, prompt_note: 'Prompt not retained; see audit record.' })],
  }, ctx));
});

test('latest chronological blocker blocks measured regardless of same-string negation', () => {
  assert.throws(() => validatePaper({
    ...manifest,
    audits: [
      humanAudit({ date: '2026-12-01' }),
      humanAudit({ round: 'R2', date: '2026-12-02', verdict: 'NO-GO — findings not resolved' }),
    ],
  }, ctx), /unresolved NO-GO\/HELD\/REVISE/);
  assert.throws(() => validatePaper({
    ...manifest,
    audits: [
      humanAudit({ date: '2026-12-01' }),
      humanAudit({ round: 'R2', date: '2026-12-02', verdict: 'NO-GO — findings resolved in prose' }),
    ],
  }, ctx), /unresolved NO-GO\/HELD\/REVISE/);
  // A later clean audit does clear the earlier blocker.
  assert.doesNotThrow(() => validatePaper({
    ...manifest,
    audits: [
      humanAudit({ date: '2026-12-01', verdict: 'NO-GO' }),
      humanAudit({ round: 'R2', date: '2026-12-02', verdict: 'PASS after remediation' }),
    ],
  }, ctx));
});

test('historical audits with old hashes coexist with current-hash audits', () => {
  assert.doesNotThrow(() => validatePaper({
    ...manifest,
    audits: [
      humanAudit({
        round: 'R1', date: '2026-12-01', verdict: 'NO-GO',
        reviewed_manuscript_sha256: 'a'.repeat(64), historical: true,
        reviewed_revision: 'R1 (pre-remediation)',
      }),
      humanAudit({ round: 'R2', date: '2026-12-02', verdict: 'ACCEPT' }),
    ],
  }, ctx));
  // Without historical metadata a stale hash still rejects.
  assert.throws(() => validatePaper({
    ...manifest,
    audits: [humanAudit({ reviewed_manuscript_sha256: 'a'.repeat(64) })],
  }, ctx), /does not match manuscript bytes/);
  // A historical clearance does not clear a blocker against current bytes.
  assert.throws(() => validatePaper({
    ...manifest,
    audits: [
      humanAudit({ round: 'R1', date: '2026-12-01', verdict: 'NO-GO' }),
      humanAudit({
        round: 'R2', date: '2026-12-02', verdict: 'PASS',
        reviewed_manuscript_sha256: 'a'.repeat(64), historical: true,
      }),
    ],
  }, ctx), /unresolved NO-GO\/HELD\/REVISE/);
});

test('automated model audit roles normalize away from peer-review titles', () => {
  const safe = publicSafeManifest({
    contributors: [{
      name: 'Codex GPT-6.3 Astra',
      roles: ['automated_model_audit', 'model_verifier'],
    }],
  });
  assert.deepEqual(safe.contributors[0].roles, [
    'internal AI review assistance (NOT independent peer review)',
    'internal AI verification assistance (NOT independent peer review)',
  ]);
});

test('accepted and published require a hash-bound human or journal approval', () => {
  const base = { ...manifest, ...preliminary, status: 'accepted' };
  assert.throws(() => validatePaper({ ...base, audits: [automatedAudit()] }, ctx),
    /requires a human\/journal approval/);
  assert.doesNotThrow(() => validatePaper({ ...base, audits: [humanAudit({ verdict: 'ACCEPT' })] }, ctx));
  // An older-hash human approval cannot approve current bytes.
  assert.throws(() => validatePaper({
    ...base,
    audits: [humanAudit({
      reviewed_manuscript_sha256: 'a'.repeat(64), historical: true, reviewed_revision: 'old',
    })],
  }, ctx), /requires an independent human\/journal approval/);
  // A later blocker prevents acceptance even with an earlier human approval.
  assert.throws(() => validatePaper({
    ...base,
    audits: [
      humanAudit({ date: '2026-12-01' }),
      humanAudit({ round: 'R2', date: '2026-12-02', reviewer: 'Editor', verdict: 'REVISE' }),
    ],
  }, ctx), /blocks accepted status/);
});

test('invalid dates are rejected and undated or malformed records cannot clear dated blockers', () => {
  for (const date of ['2026-12-99', '2026-13-01', '2026-02-30', '2026-2-3', 'not-a-date']) {
    assert.throws(() => validatePaper({
      ...manifest, ...preliminary, audits: [humanAudit({ date })],
    }, ctx), /invalid audit date/, date);
  }
  assert.doesNotThrow(() => validatePaper({
    ...manifest, ...preliminary, audits: [humanAudit({ date: '2026-12' })],
  }, ctx));
  const accept = humanAudit({ round: 'R1', date: '2026-12-01', verdict: 'ACCEPT' });
  const undatedNoGo = { ...humanAudit({ round: 'R2', verdict: 'NO-GO — unresolved blocker' }), date: undefined };
  assert.equal(hasBlockingAudit([accept, undatedNoGo], { manuscriptSha256: currentSha }), true);
  const datedNoGo = humanAudit({ round: 'R1', date: '2026-12-01', verdict: 'NO-GO' });
  const undatedPass = { ...humanAudit({ round: 'R2', date: '2026-12-02', verdict: 'ACCEPT' }), date: undefined };
  assert.equal(hasBlockingAudit([datedNoGo, undatedPass], { manuscriptSha256: currentSha }), true);
  const malformedPass = humanAudit({ round: 'R2', date: '2026-12-99', verdict: 'ACCEPT' });
  assert.equal(hasBlockingAudit([datedNoGo, malformedPass], { manuscriptSha256: currentSha }), true);
  assert.equal(hasBlockingAudit([
    datedNoGo,
    humanAudit({ round: 'R2', date: '2026-12-02', verdict: 'ACCEPT' }),
  ], { manuscriptSha256: currentSha }), false);
});

test('blocking, conditional and negated verdicts never clear or approve', () => {
  for (const verdict of [
    'NEEDS REVISION (1 P0 / 6 P1)',
    'REVISION REQUIRED',
    'BLOCKED — open blockers',
    'HOLD — awaiting fix',
    'REQUEST CHANGES',
    'NOT APPROVED',
    'NO PASS — open items',
    'NOT CLOSED — issues remain',
  ]) {
    assert.equal(hasBlockingAudit([humanAudit({ verdict })], { manuscriptSha256: currentSha }), true, verdict);
    assert.equal(isHumanJournalApproval(humanAudit({ verdict }), null, { manuscriptSha256: currentSha }), false, verdict);
    assert.equal(supportsMeasuredAudit(automatedAudit({ verdict }), null, { manuscriptSha256: currentSha }), false, verdict);
  }
  for (const verdict of [
    'PASS — 3 P1 fixes required before external citation',
    'PASS — open P1 items remain',
    'PASS — must fix before release',
    'PASS — required before external citation',
  ]) {
    assert.equal(supportsMeasuredAudit(automatedAudit({ verdict }), null, { manuscriptSha256: currentSha }), false, verdict);
    assert.throws(() => validatePaper({
      ...manifest, audits: [automatedAudit({ verdict })],
    }, ctx), /unresolved|MEASURED/, verdict);
  }
});

test('negated review kinds and independence never count as human approval or measured support', () => {
  for (const kind of [
    'not a human peer review',
    'no human review',
    'without human peer review',
    'human peer review (NOT INDEPENDENTLY PEER REVIEWED)',
  ]) {
    const audit = humanAudit({ kind, independence: 'independent' });
    assert.equal(auditClassification(audit).negatedReview, true, kind);
    assert.equal(isHumanJournalApproval(audit, null, { manuscriptSha256: currentSha }), false, kind);
    assert.equal(supportsMeasuredAudit(audit, null, { manuscriptSha256: currentSha }), false, kind);
    assert.throws(() => validatePaper({
      ...manifest, ...preliminary, status: 'published', audits: [audit],
    }, ctx), /human\/journal approval/, kind);
  }
  const negatedIndependence = humanAudit({ independence: 'NOT INDEPENDENTLY PEER REVIEWED' });
  assert.throws(() => validatePaper({
    ...manifest, ...preliminary, status: 'published', audits: [negatedIndependence],
  }, ctx), /human\/journal approval/);
});

test('every automated audit requires metadata even at preliminary status', () => {
  assert.throws(() => validatePaper({
    ...manifest,
    ...preliminary,
    audits: [{ round: 'R1', reviewer: 'Claude Opus 5.5', verdict: 'PASS', path: 'review.md' }],
  }, ctx), /kind is required/);
});

test('displayable audits require explicit hash_status and reviewed_artifact', () => {
  const recorded = { ...automatedAudit(), hash_status: 'recorded', reviewed_artifact: 'MANUSCRIPT.md' };
  assert.doesNotThrow(() => validateDisplayableAudit(recorded));
  assert.throws(() => validateDisplayableAudit({ ...recorded, reviewed_artifact: undefined }), /reviewed_artifact/);
  const omitted = { ...recorded };
  delete omitted.hash_status;
  assert.throws(() => validateDisplayableAudit(omitted), /hash_status/);
  const notRecorded = {
    ...automatedAudit({ reviewed_manuscript_sha256: undefined }),
    hash_status: 'not-recorded',
    reviewed_artifact: 'MANUSCRIPT.md',
  };
  assert.doesNotThrow(() => validateDisplayableAudit(notRecorded));
  assert.throws(() => validateDisplayableAudit({ ...notRecorded, reviewed_artifact: undefined }), /reviewed_artifact/);
  assert.throws(() => validateDisplayableAudit({
    ...recorded, reviewed_manuscript_sha256: undefined,
  }), /reviewed_manuscript_sha256/);
});

test('Paper 11 editorial AI role aliases normalize to internal assistance labels', () => {
  const safe = publicSafeManifest({
    contributors: [{
      name: 'Codex GPT-6.3 Astra',
      roles: [
        'automated_review_assistance (NOT independent peer review)',
        'internal_verification (NOT independent peer review)',
      ],
    }],
  });
  assert.deepEqual(safe.contributors[0].roles, [
    'internal AI review assistance (NOT independent peer review)',
    'internal AI verification assistance (NOT independent peer review)',
  ]);
});
