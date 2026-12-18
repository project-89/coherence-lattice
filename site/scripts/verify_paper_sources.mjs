// Read-only validation of the leaf sources behind committed paper snapshots.
// CI can initialize changed pins in its own checkout. Never run contributor reproducers.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPaper, restricted } from './paper_manifest.mjs';
import { publicManifest } from './paper_editions.mjs';
import { paperLocation, privateFolder, paperSource } from './paper_sources.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const data = name => JSON.parse(fs.readFileSync(path.join(root, 'site/src/data', name), 'utf8'));
const { papers } = data('papers_discovered.json');
const proven = new Set(data('lean_foundation.json').nodes.filter(n => n.kind === 'proven').map(n => n.decl));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const base = process.env.BASE_COMMIT;
const ciCheckout = process.argv.includes('--checkout');
const changed = base && /^[a-f0-9]{40}$/.test(base) && !/^0+$/.test(base)
  ? new Set(git('diff', '--name-only', base, 'HEAD').split('\n')) : null;

const pinned = new Set(
  git('ls-tree', 'HEAD')
    .split('\n')
    .map(line => line.match(/^160000\s+commit\s+[0-9a-f]{40}\t(.+)$/)?.[1]?.trim())
    .filter(Boolean)
);

for (const repoId of ['foundation', 'platonic-manifolds', 'coherence-compression', 'geometry-of-consciousness']) {
  if (!pinned.has(repoId)) continue;
  const pin = git('rev-parse', 'HEAD:' + repoId);
  const source = paperSource(repoId);
  const { repo } = source;
  const records = papers.filter(p => p.repo_id === repoId);
  assert(records.length, `Missing papers from ${repoId}`);
  for (const p of records) {
    assert.equal(p.repo, repo);
    assert.equal(p.revision, pin, `Stale revision for ${p.slug}`);
  }
  if (ciCheckout && changed && !changed.has(repoId) && !records.some(p => p.optional_manifest)) continue;
  if (ciCheckout) {
    git('submodule', 'update', '--init', '--depth', '1', '--', repoId);
  }
  const dir = path.join(root, repoId);
  assert(fs.existsSync(path.join(dir, '.git')), `Initialize ${repoId} to verify paper sources`);
  assert.equal(git('-C', dir, 'rev-parse', 'HEAD'), pin, `Incorrect checkout for ${repoId}`);
  const manifests = new Set();
  for (const file of git('-C', dir, 'ls-files', '--', 'paper.json', 'papers/*/paper.json').split('\n')) {
    if (!paperLocation(source, file)) continue;
    const full = path.join(fs.realpathSync(dir), file);
    assert.equal(fs.realpathSync(full), full, 'Linked paper manifest');
    if (!restricted(JSON.parse(fs.readFileSync(full,'utf8')))) manifests.add(file);
  }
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
  }
  assert.equal(manifests.size, 0, `Unregistered manifest(s) in ${repoId}: ${[...manifests]}`);
  console.log(`Verified ${records.length} paper sources in ${repoId} at ${pin.slice(0, 9)}`);
}
