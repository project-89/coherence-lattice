import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { buildLeanSources } from './lean_sources.mjs';

function fixture(t) {
  const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lean-reader-'));
  t.after(() => fs.rmSync(repoRoot, { recursive: true, force: true }));
  const registry = {
    meta: { sha: 'a'.repeat(40), frontier_sha: 'b'.repeat(40) },
    nodes: ['first', 'second'].map((name, i) => ({
      decl: `Demo.${name}`, module: 'Foundation.Demo',
      source_file: 'Foundation/Demo.lean', source_line: 2, frontier_only: Boolean(i),
    })),
  };
  return { repoRoot, distDir: path.join(repoRoot, 'dist'), registry };
}

test('a registry-only build offers pinned URLs without issuing local source links', t => {
  const options = fixture(t);
  const index = buildLeanSources(options);
  for (const node of options.registry.nodes) {
    const revision = node.frontier_only ? options.registry.meta.frontier_sha : options.registry.meta.sha;
    const m = index.modules[index.declarations[node.decl].module];
    assert.equal(m.local_url, null);
    assert.equal(m.raw_url, `https://raw.githubusercontent.com/project-89/Foundation/${revision}/Foundation/Demo.lean`);
    assert.equal(m.github_url, `https://github.com/project-89/Foundation/blob/${revision}/Foundation/Demo.lean`);
  }
});

test('two pins of one module preserve distinct exact Git bytes, including a dirty checkout', t => {
  const options = fixture(t);
  const checkout = path.join(options.repoRoot, 'foundation');
  const git = (...args) => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' }).trim();
  const write = (file, text) => fs.writeFileSync(path.join(checkout, file), text);
  fs.mkdirSync(path.join(checkout, 'Foundation'), { recursive: true });
  fs.mkdirSync(path.join(checkout, 'LICENSES'));
  write('LICENSE', 'Copyright (c) test\nLICENSES/Apache-2.0.txt');
  write('LICENSES/Apache-2.0.txt', 'license fixture');
  git('init', '-q', '--object-format=sha1');
  const expected = [];
  for (const node of options.registry.nodes) {
    const text = `-- α\ntheorem ${node.decl} : True := by\n  trivial\n`;
    expected.push(text);
    write(node.source_file, text);
    git('add', '.');
    git('-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid',
      '-c', 'commit.gpgSign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-qm', node.decl);
    options.registry.meta[node.frontier_only ? 'frontier_sha' : 'sha'] = git('rev-parse', 'HEAD');
  }
  write('Foundation/Demo.lean', 'uncommitted changes');
  const index = buildLeanSources(options);
  const read = url => fs.readFileSync(path.join(options.distDir, url), 'utf8');
  options.registry.nodes.forEach((n, i) => {
    const m = index.modules[index.declarations[n.decl].module];
    assert.equal(read(m.local_url), expected[i]);
    assert.equal(read(index.licenses[m.revision].url), 'license fixture');
  });
});

test('every published registry name resolves to a pinned module and exact source line', () => {
  const read = url => fs.readFileSync(new URL('../dist' + url, import.meta.url), 'utf8');
  const registry = JSON.parse(read('/data/lean_foundation.json'));
  const index = JSON.parse(read('/data/lean_sources.json'));
  const cache = new Map();
  assert.equal(Object.keys(index.declarations).length, registry.nodes.length);
  for (const n of registry.nodes) {
    const entry = index.declarations[n.decl];
    assert.equal(entry.line, n.source_line);
    const m = index.modules[entry.module];
    assert.equal(m.file, n.source_file);
    assert.equal(m.revision, n.frontier_only ? registry.meta.frontier_sha : registry.meta.sha);
    assert.match(m.revision, /^[a-f0-9]{40}$/);
    if (!m.local_url) continue;
    assert.equal(m.local_url, `/lean/source/${m.revision}/${m.file}.txt`);
    if (!cache.has(m.local_url)) {
      assert.ok(read(index.licenses[m.revision].url).length);
      cache.set(m.local_url, read(m.local_url).split('\n'));
    }
    const line = cache.get(m.local_url)[entry.line - 1];
    assert.ok(line?.includes(n.decl.split('.').at(-1)), `Wrong source line for ${n.decl}`);
  }
});
