// Read-only validation of the leaf sources behind committed paper snapshots
// and every public paper edition. CI can initialize changed pins in its own
// checkout. Never run contributor reproducers.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPaper, restricted, validateDisplayableAudit } from './paper_manifest.mjs';
import { openSource, publicManifest, readEditions, sourceKey, verifyEditionSource } from './paper_editions.mjs';
import { paperLocation, paperSources, privateFolder, paperSource } from './paper_sources.mjs';
import { archiveAudits } from '../content/research/archive.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const data = name => JSON.parse(fs.readFileSync(path.join(root, 'site/src/data', name), 'utf8'));
const { papers } = data('papers_discovered.json');
const ecosystem = data('ecosystem_sync.json');
const proven = new Set(data('lean_foundation.json').nodes.filter(n => n.kind === 'proven').map(n => n.decl));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const base = process.env.BASE_COMMIT;
const ciCheckout = process.argv.includes('--checkout');
const changed = base && /^[a-f0-9]{40}$/.test(base) && !/^0+$/.test(base)
  ? new Set(git('diff', '--name-only', base, 'HEAD').split('\n').filter(Boolean)) : null;
const fullSha = /^[a-f0-9]{40}$/;
const shaPrefix = /^[a-f0-9]{7,40}$/i;

function shaMatches(a, b) {
  const sa = String(a || '').trim().toLowerCase();
  const sb = String(b || '').trim().toLowerCase();
  if (!/^[a-f0-9]+$/.test(sa) || !/^[a-f0-9]+$/.test(sb)) return false;
  if (sa.length === 40 && sb.length === 40) return sa === sb;
  const n = Math.min(sa.length, sb.length);
  return n >= 7 && sa.slice(0, n) === sb.slice(0, n);
}

const pins = new Map();
for (const line of git('ls-tree', 'HEAD').split('\n')) {
  const match = /^160000\s+commit\s+([0-9a-f]{40})\t(.+)$/.exec(line);
  if (match) pins.set(match[2].trim(), match[1].trim());
}
const ecoRepos = new Map((ecosystem.repos || []).map(repo => [repo.id, repo]));

function expectedSourceRevision(paper) {
  if (pins.has(paper.repo_id)) return pins.get(paper.repo_id);
  const repo = ecoRepos.get(paper.repo_id);
  if (repo && fullSha.test(String(repo.full_sha || ''))) return repo.full_sha;
  return fullSha.test(String(paper.revision || '')) ? paper.revision : null;
}

// Validate every local edition record, manifest and file hash first. This is
// the provenance that remains verifiable when a private source is unavailable.
const editions = readEditions(proven);
console.log(`Validated ${editions.size} local edition record(s) and their file hashes.`);

const discoveredKeys = new Set(papers.map(paper => sourceKey({ repo: paper.repo, subpath: paper.subpath })));
for (const key of editions.keys()) {
  assert(discoveredKeys.has(key), `Edition without discovered paper: ${key}`);
}
for (const paper of papers) {
  for (const audit of archiveAudits(paper.slug)) validateDisplayableAudit(audit);
}

function assertRevisionSchema(paper, edition) {
  assert(fullSha.test(String(paper.revision || '')), `Invalid revision for ${paper.slug}`);
  const expectedSource = expectedSourceRevision(paper);
  if (expectedSource) {
    assert.equal(paper.revision, expectedSource,
      `Stale source revision for ${paper.slug}: ${paper.revision} != expected ${expectedSource}`);
  }
  const urlRevision = /\/tree\/([0-9a-f]{40})(?:\/|$)/.exec(String(paper.github_url || ''))?.[1];
  if (urlRevision) assert.equal(urlRevision, paper.revision, `Stale github_url revision for ${paper.slug}`);
  if (paper.source_revision !== undefined) {
    assert(fullSha.test(String(paper.source_revision || '')), `Invalid source_revision for ${paper.slug}`);
    assert.equal(paper.source_revision, expectedSource || paper.revision,
      `Stale source_revision for ${paper.slug}`);
  }
  assert(fullSha.test(String(edition.revision || '')), `Invalid edition revision for ${paper.slug}`);
  if (paper.edition_revision !== undefined) {
    assert(fullSha.test(String(paper.edition_revision || '')), `Invalid edition_revision for ${paper.slug}`);
    assert.equal(paper.edition_revision, edition.revision,
      `Stale edition revision for ${paper.slug}: ${paper.edition_revision} != ${edition.revision}`);
  }
  if (edition.edition_revision !== undefined) {
    assert.equal(edition.edition_revision, edition.revision, `Conflicting edition revision fields for ${paper.slug}`);
  }
  if (edition.source_revision !== undefined) {
    assert(fullSha.test(String(edition.source_revision || '')), `Invalid edition.source_revision for ${paper.slug}`);
    assert.equal(edition.source_revision, expectedSource || paper.revision,
      `Stale source revision for ${paper.slug}`);
  }
  if (edition.archive_revision !== undefined) {
    assert(fullSha.test(String(edition.archive_revision || '')), `Invalid archive_revision for ${paper.slug}`);
  }
  const archiveVersion = edition.archive?.version;
  if (typeof archiveVersion === 'string' && shaPrefix.test(archiveVersion.trim())) {
    assert(shaMatches(archiveVersion.trim(), edition.revision),
      `Stale archive.version ${archiveVersion} for ${paper.slug}: does not match edition revision ${edition.revision.slice(0, 10)}`);
  }
  if (pins.has(paper.repo_id)) {
    const pin = pins.get(paper.repo_id);
    assert.equal(edition.revision, pin,
      `Edition revision mismatch for ${paper.slug}: ${edition.revision} != pinned source ${pin}`);
  }
}

const editionsBySource = new Map();
for (const paper of papers) {
  const key = sourceKey({ repo: paper.repo, subpath: paper.subpath });
  const found = editions.get(key);
  assert(found, `Missing edition record for discovered paper ${paper.slug} (${key})`);
  assertRevisionSchema(paper, found.record);
  editionsBySource.set(key, found.record);
}

function editionSourceStatus(edition, dir, revision) {
  if (!dir || !fs.existsSync(path.join(dir, '.git'))) {
    return { verified: false, reason: 'source checkout unavailable' };
  }
  try {
    execFileSync('git', ['-C', dir, 'cat-file', '-e', `${revision}^{commit}`], { stdio: ['ignore', 'ignore', 'ignore'] });
  } catch {
    return { verified: false, reason: `unreachable revision ${revision}` };
  }
  try {
    verifyEditionSource(edition, openSource(dir, revision), proven);
    return { verified: true };
  } catch (err) {
    return { verified: false, reason: `source mismatch at ${revision}: ${err.message}` };
  }
}

function requireEditionSourceVerified(edition, dir, label) {
  const status = editionSourceStatus(edition, dir, edition.revision);
  assert(status.verified, `Unable to verify edition source for ${label}: ${status.reason}`);
}

const editionSlugRepo = new Map();
for (const { record } of editions.values()) editionSlugRepo.set(record.slug, record.repo);
const changedEditionRepos = new Set();
if (changed) {
  for (const changedPath of changed) {
    const match = /^site\/content\/editions\/([^/]+)(?:\/|$)/.exec(changedPath);
    if (!match) continue;
    const repo = editionSlugRepo.get(match[1]);
    changedEditionRepos.add(repo || '*');
  }
}
const globalPaperChange = changed
  ? changed.has('site/content/research/archive.mjs')
    || changed.has('site/src/data/papers_discovered.json')
    || changed.has('site/src/data/lean_foundation.json')
    || [...changed].some(file => /^site\/scripts\/(?:verify_paper_sources|paper_manifest|paper_editions|paper_sources)\.mjs$/.test(file))
  : false;

const registered = new Map(paperSources.map(source => [source.id, source]));
const repoIds = [...new Set([
  ...papers.map(paper => paper.repo_id),
  ...[...pins.keys()].filter(repoId => registered.has(repoId)),
])].sort((a, b) => (a === 'foundation' ? -1 : b === 'foundation' ? 1 : a.localeCompare(b)));

for (const repoId of repoIds) {
  const source = paperSource(repoId);
  const { repo } = source;
  const records = papers.filter(paper => paper.repo_id === repoId);
  for (const paper of records) assert.equal(paper.repo, repo, `Repo mismatch for ${paper.slug}`);

  if (!pins.has(repoId)) {
    assert(records.length, `Missing papers from ${repoId}`);
    const dir = path.join(root, repoId);
    const sourceAvailable = fs.existsSync(path.join(dir, '.git'));
    const verified = [];
    if (sourceAvailable) {
      const realDir = fs.realpathSync(dir);
      for (const paper of records) {
        for (const audit of archiveAudits(paper.slug)) {
          assert(fs.existsSync(path.join(realDir, audit.path)),
            `Missing archive audit file ${audit.path} for ${paper.slug}`);
        }
      }
    }
    for (const paper of records) {
      const edition = editionsBySource.get(sourceKey({ repo: paper.repo, subpath: paper.subpath }));
      assert(edition, `Missing edition record for ${paper.slug}`);
      assert.equal(edition.repo, paper.repo);
      assert.equal(edition.subpath, paper.subpath);
      if (sourceAvailable) {
        requireEditionSourceVerified(edition, dir, paper.slug);
        verified.push(`${paper.slug} (source-verified)`);
      } else {
        verified.push(`${paper.slug} (local edition hashes checked; source checkout unavailable)`);
      }
    }
    console.log(`Verified ${records.length} paper(s) in unpinned/private source ${repoId}: ${verified.join(', ')}${sourceAvailable ? '' : ' (remote source revision not verified)'}`);
    continue;
  }

  const pin = pins.get(repoId);
  assert(records.length, `Missing papers from ${repoId}`);
  for (const paper of records) {
    assert.equal(paper.revision, pin, `Stale revision for ${paper.slug}`);
  }
  const repoChanged = Boolean(changed) && (
    changed.has(repoId) || changedEditionRepos.has(repo) || changedEditionRepos.has(repoId) || changedEditionRepos.has('*')
  );
  if (ciCheckout && changed && !globalPaperChange && !repoChanged && !records.some(paper => paper.optional_manifest)) {
    console.log(`Skipping unchanged pinned source checkout for ${repoId} at ${pin.slice(0, 9)} (local editions validated)`);
    continue;
  }
  if (ciCheckout) {
    git('submodule', 'update', '--init', '--depth', '1', '--', repoId);
  }
  const dir = path.join(root, repoId);
  assert(fs.existsSync(path.join(dir, '.git')), `Initialize ${repoId} to verify paper sources`);
  assert.equal(git('-C', dir, 'rev-parse', 'HEAD'), pin, `Incorrect checkout for ${repoId}`);
  const manifests = new Set();
  for (const record of records) {
    for (const audit of archiveAudits(record.slug)) {
      validateDisplayableAudit(audit);
      assert(fs.existsSync(path.join(fs.realpathSync(dir), audit.path)),
        `Missing archive audit file ${audit.path} for ${record.slug}`);
    }
  }
  for (const file of git('-C', dir, 'ls-files', '--', 'paper.json', 'papers/*/paper.json').split('\n')) {
    if (!paperLocation(source, file)) continue;
    const full = path.join(fs.realpathSync(dir), file);
    assert.equal(fs.realpathSync(full), full, 'Linked paper manifest');
    if (!restricted(JSON.parse(fs.readFileSync(full, 'utf8')))) manifests.add(file);
  }
  let sourceVerifiedEditions = 0;
  for (const record of records) {
    const { subpath, folder_name: folderName } = record;
    assert.equal(subpath, source.rootPaper && folderName === repoId ? '' : `papers/${folderName}`);
    assert(/^[\w-][\w.-]*$/.test(folderName) && !privateFolder(folderName), 'Invalid or held manuscript');
    const entries = new Set(fs.readdirSync(path.join(dir, subpath)));
    const manifest = readPaper({ repoId, repo, subpath, folderName, root: dir, entries, proven });
    assert.notEqual(manifest, undefined, 'Private manuscript indexed');
    assert.deepEqual(record.optional_manifest, manifest ? publicManifest(manifest) : null, `Stale manifest for ${record.slug}`);
    if (manifest) {
      assert(manifests.delete(path.posix.join(subpath, 'paper.json')), 'Untracked manifest');
      assert.equal(record.slug, manifest.slug);
    }
    const edition = editionsBySource.get(sourceKey({ repo: record.repo, subpath: record.subpath }));
    assert(edition, `Missing edition record for ${record.slug}`);
    requireEditionSourceVerified(edition, dir, record.slug);
    sourceVerifiedEditions++;
  }
  assert.equal(manifests.size, 0, `Unregistered manifest(s) in ${repoId}: ${[...manifests]}`);
  console.log(`Verified ${records.length} paper sources in ${repoId} at ${pin.slice(0, 9)}; editions ${sourceVerifiedEditions} source-verified`);
}
