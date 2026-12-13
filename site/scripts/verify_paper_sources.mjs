// Read-only validation of the leaf sources behind committed paper snapshots.
// CI can initialize changed pins in its own checkout. Never run contributor reproducers.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isHeld, readPaper } from './paper_manifest.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const data = name => JSON.parse(fs.readFileSync(path.join(root, 'site/src/data', name), 'utf8'));
const { papers } = data('papers_discovered.json');
const proven = new Set(data('lean_foundation.json').nodes.filter(n => n.kind === 'proven').map(n => n.decl));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const base = process.env.BASE_COMMIT;
const ciCheckout = process.argv.includes('--checkout');
const changed = base && /^[a-f0-9]{40}$/.test(base) && !/^0+$/.test(base)
  ? new Set(git('diff', '--name-only', base, 'HEAD').split('\n')) : null;

for (const repoId of ['foundation', 'platonic-manifolds', 'coherence-compression', 'geometry-of-consciousness']) {
  const pin = git('rev-parse', 'HEAD:' + repoId);
  const repo = 'project-89/' + (repoId === 'foundation' ? 'Foundation' : repoId);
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
  const manifests = new Set(git('-C', dir, 'ls-files', '--', 'paper.json', 'papers/*/paper.json')
    .split('\n').filter(f => f && /^(papers\/[^/]+\/)?paper\.json$/.test(f)));
  for (const record of records) {
    const { subpath, folder_name: folderName } = record;
    assert.equal(subpath, repoId === 'geometry-of-consciousness' ? '' : `papers/${folderName}`);
    assert(/^[\w-]+$/.test(folderName) && !isHeld(folderName), 'Invalid or held manuscript');
    const entries = new Set(fs.readdirSync(path.join(dir, subpath)));
    const manifest = readPaper({ repoId, repo, subpath, folderName, root: dir, entries, proven });
    assert.deepEqual(record.optional_manifest, manifest, `Stale manifest for ${record.slug}`);
    if (manifest) {
      assert(manifests.delete(path.posix.join(subpath, 'paper.json')), 'Untracked manifest');
      assert.equal(record.slug, manifest.slug);
    }
  }
  assert.equal(manifests.size, 0, `Unregistered manifest(s) in ${repoId}: ${[...manifests]}`);
  console.log(`Verified ${records.length} paper sources in ${repoId} at ${pin.slice(0, 9)}`);
}
