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
const proven = new Set(data('lean_foundation.json').nodes.filter(n => n.kind === 'proven').map(n => n.decl));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const base = process.env.BASE_COMMIT;
const ciCheckout = process.argv.includes('--checkout');
const changed = base && /^[a-f0-9]{40}$/.test(base) && !/^0+$/.test(base)
  ? new Set(git('diff', '--name-only', base, 'HEAD').split('\n')) : null;
const fullSha = /^[a-f0-9]{40}$/;

const pins = new Map();
for (const line of git('ls-tree', 'HEAD').split('\n')) {
  const match = /^160000\s+commit\s+([0-9a-f]{40})\t(.+)$/.exec(line);
  if (match) pins.set(match[2].trim(), match[1].trim());
}

// Validate every local edition record, manifest and file hash first. This is
// the provenance that remains verifiable when a private source is unavailable.
const editions = readEditions(proven);
console.log(`Validated ${editions.size} local edition record(s) and their file hashes.`);

function assertRevisionSchema(paper, edition) {
  assert(fullSha.test(String(paper.revision || '')), `Invalid revision for ${paper.slug}`);
  const urlRevision = /\/tree\/([0-9a-f]{40})(?:\/|$)/.exec(String(paper.github_url || ''))?.[1];
  if (urlRevision) assert.equal(urlRevision, paper.revision, `Stale github_url revision for ${paper.slug}`);
  if (paper.source_revision !== undefined) {
    assert(fullSha.test(String(paper.source_revision || '')), `Invalid source_revision for ${paper.slug}`);
    assert.equal(paper.source_revision, paper.revision, `Source revision mismatch for ${paper.slug}`);
  }
  if (paper.edition_revision !== undefined) {
    assert(fullSha.test(String(paper.edition_revision || '')), `Invalid edition_revision for ${paper.slug}`);
    assert.equal(paper.edition_revision, edition.revision,
      `Stale edition revision for ${paper.slug}: ${paper.edition_revision} != ${edition.revision}`);
  }
  if (edition.edition_revision !== undefined) {
    assert.equal(edition.edition_revision, edition.revision, `Conflicting edition revision fields for ${paper.slug}`);
  }
  if (edition.source_revision !== undefined) {
    assert.equal(edition.source_revision, paper.revision, `Stale source revision for ${paper.slug}`);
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

function verifyEditionAgainstSource(edition, dir, revision) {
  if (!dir || !fs.existsSync(path.join(dir, '.git'))) return false;
  try {
    execFileSync('git', ['-C', dir, 'cat-file', '-e', `${revision}^{commit}`], { stdio: ['ignore', 'ignore', 'ignore'] });
  } catch {
    return false;
  }
  verifyEditionSource(edition, openSource(dir, revision), proven);
  return true;
}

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
    const verified = [];
    for (const paper of records) {
      const edition = editionsBySource.get(sourceKey({ repo: paper.repo, subpath: paper.subpath }));
      assert(edition, `Missing edition record for ${paper.slug}`);
      assert.equal(edition.repo, paper.repo);
      assert.equal(edition.subpath, paper.subpath);
      verifyEditionAgainstSource(edition, path.join(root, repoId), edition.revision);
      verified.push(paper.slug);
    }
    console.log(`Verified local edition provenance for ${records.length} paper(s) in unpinned/private source ${repoId}: ${verified.join(', ')} (local edition hashes checked; remote source revision not verified)`);
    continue;
  }

  const pin = pins.get(repoId);
  assert(records.length, `Missing papers from ${repoId}`);
  for (const paper of records) {
    assert.equal(paper.revision, pin, `Stale revision for ${paper.slug}`);
  }
  if (ciCheckout && changed && !changed.has(repoId) && !records.some(paper => paper.optional_manifest)) {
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
    if (!restricted(JSON.parse(fs.readFileSync(full,'utf8')))) manifests.add(file);
  }
  let sourceVerifiedEditions = 0;
  let localOnlyEditions = 0;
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
    if (verifyEditionAgainstSource(edition, dir, edition.revision)) {
      sourceVerifiedEditions++;
    } else {
      assert.notEqual(edition.revision, pin, `Unable to verify edition source for ${record.slug} at pinned revision`);
      localOnlyEditions++;
    }
  }
  assert.equal(manifests.size, 0, `Unregistered manifest(s) in ${repoId}: ${[...manifests]}`);
  const editionNote = sourceVerifiedEditions || localOnlyEditions
    ? `; editions ${sourceVerifiedEditions} source-verified, ${localOnlyEditions} local-only`
    : '';
  console.log(`Verified ${records.length} paper sources in ${repoId} at ${pin.slice(0, 9)}${editionNote}`);
}
