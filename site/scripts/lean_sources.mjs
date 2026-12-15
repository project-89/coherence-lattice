/** Read the selected revision directly from Git. A dirty checkout, a different
 * HEAD or a shallow clone must never silently supply a different proof. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const repository = 'project-89/Foundation';
const licenseFile = 'LICENSES/Apache-2.0.txt';

function pinnedBlobs(checkout, revision, files) {
  const blobs = new Map();
  if (!fs.existsSync(path.join(checkout, '.git'))) return blobs;
  let batch;
  try {
    batch = execFileSync('git', ['--no-replace-objects', 'cat-file', '--batch'], {
      cwd: checkout,
      env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
      input: files.map(file => `${revision}:${file}\n`).join(''),
      maxBuffer: 128 * 1024 * 1024,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch {
    return blobs; // Git is optional for a build from the registry snapshot.
  }
  // cat-file emits a header and then exactly <size> bytes and a newline.
  let cursor = 0;
  for (const file of files) {
    const end = batch.indexOf(10, cursor);
    const [, type, size] = batch.toString('ascii', cursor, end).split(' ');
    cursor = end + 1;
    if (type === 'missing') continue;
    if (type !== 'blob') throw new Error(`Unexpected Git object for ${file}`);
    blobs.set(file, batch.subarray(cursor, cursor + Number(size)));
    cursor += Number(size) + 1;
  }
  return blobs;
}

export function buildLeanSources({ repoRoot, distDir, registry }) {
  function emit(url, bytes) {
    const dest = path.join(distDir, url);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, bytes);
    return url;
  }

  const modules = Object.create(null);
  const declarations = Object.create(null);
  const licenses = {};
  const index = {
    version: 1, repository, registry: '/data/lean_foundation.json',
    usage: 'Look up declarations[fullName], then modules[entry.module]. Read local_url or raw_url starting at entry.line (1-based). Each file contains the whole module. A signature alone does not establish how a proof works.',
    declarations, modules, licenses,
  };
  const revisions = new Map();
  for (const n of registry.nodes) {
    const revision = n.frontier_only ? registry.meta.frontier_sha : registry.meta.sha;
    const { source_file: file, source_line: line, decl } = n;
    if (!/^[a-f0-9]{40}$/.test(revision) || !/^Foundation\/(?:[\w-]+\/)*[\w-]+\.lean$/.test(file)
        || !n.module || !decl || !Number.isInteger(line) || line < 1) continue;
    // A frontier module may extend one in the canonical registry.
    const module = n.frontier_only && revision !== registry.meta.sha ? `${n.module}@${revision}` : n.module;
    if (!modules[module]) {
      modules[module] = {
        revision, file, local_url: null,
        raw_url: `https://raw.githubusercontent.com/${repository}/${revision}/${file}`,
        github_url: `https://github.com/${repository}/blob/${revision}/${file}`,
      };
      if (!revisions.has(revision)) revisions.set(revision, []);
      revisions.get(revision).push(modules[module]);
    }
    if (modules[module].file !== file || declarations[decl]) throw new Error(`Ambiguous Lean source for ${decl}`);
    declarations[decl] = { module, line };
  }

  for (const [revision, entries] of revisions) {
    const base = `/lean/source/${revision}`;
    const blobs = pinnedBlobs(path.join(repoRoot, 'foundation'), revision,
      ['LICENSE', licenseFile, 'NOTICE', ...entries.map(m => m.file)]);
    const policy = blobs.get('LICENSE')?.toString('utf8') || '';
    const attribution = policy.match(/^Copyright .+$/m)?.[0];
    if (!attribution || !policy.includes(licenseFile) || !blobs.has(licenseFile)) continue;
    licenses[revision] = {
      spdx: 'Apache-2.0', attribution,
      url: emit(`${base}/${licenseFile}`, blobs.get(licenseFile)),
      policy_url: `https://github.com/${repository}/blob/${revision}/LICENSE`,
      notice_url: blobs.has('NOTICE') ? emit(`${base}/NOTICE.txt`, blobs.get('NOTICE')) : null,
    };
    for (const m of entries) {
      const bytes = blobs.get(m.file);
      if (!bytes) continue;
      const override = bytes.toString('utf8').match(/SPDX-License-Identifier:\s*([^\n]+)/)?.[1];
      if (override && override.trim() !== 'Apache-2.0') continue;
      m.local_url = emit(`${base}/${m.file}.txt`, bytes);
    }
  }
  emit('/data/lean_sources.json', JSON.stringify(index) + '\n');
  return index;
}
