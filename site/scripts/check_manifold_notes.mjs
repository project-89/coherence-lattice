// Optional editorial check from site/ with the Platonic Manifolds repository
// (and any other clones holding the cited revisions) passed as arguments.
// Only read pinned Git objects. The ordinary build needs no research checkout.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const roots = process.argv.slice(2);
assert.ok(roots.length, 'Supply a Platonic Manifolds checkout containing the cited revisions');
const guide = JSON.parse(readFileSync(new URL('../dist/data/platonic-manifold-research.json', import.meta.url)));
const refs = new Map();
const files = new Map();
const get = id => guide.investigations.find(study => study.id === id);
const mean = values => values.reduce((sum, n) => sum + n, 0) / values.length;

for (const note of guide.investigations) {
  for (const ref of [...note.sources, note.related?.source].filter(s => s?.access === 'research checkout')) {
    if (!refs.has(ref.revision)) {
      const root = roots.find(dir => spawnSync('git', ['-C', dir, 'cat-file', '-e', ref.revision + '^{commit}']).status === 0);
      assert.ok(root, 'No supplied repository contains ' + ref.revision);
      refs.set(ref.revision, root);
    }
    const spec = ref.revision + ':' + ref.path;
    const object = execFileSync('git', ['-C', refs.get(ref.revision), 'cat-file', 'blob', spec],
      {encoding:'utf8',maxBuffer:64 * 1024 * 1024});
    assert.ok(object.length, spec);
    if (ref.path.endsWith('.json')) files.set(note.id + '/' + ref.path.split('/').at(-1), JSON.parse(object));
  }
}
const data = (id, filename) => files.get(id + '/' + filename);
const values = id => get(id).views.map(view => view.value);

const assignment = data('molecules','decision.json');
const spelling = data('molecules','wording.json');
assert.deepEqual(values('molecules'), [
  ...[assignment.summary.prose_names.chemistry.assignment, assignment.summary.iupac_names.chemistry.assignment,
    spelling.results.targeted.chemistry.mean].map(rate => (100*rate).toFixed(2) + '% paired correctly'),
  Math.round(assignment.direct.live.mean * assignment.n) + ' of ' + assignment.n + ' pairs correct',
]);
assert.equal(Math.round(assignment.direct.fixed.mean * assignment.n),721);
const {original, wide} = data('motion','summary.json').large.libraries;
assert.deepEqual(values('motion'), [
  original.overall['response/live/split'], wide.overall['response/live/split'], wide.overall['response/direct/split'],
].map(row => row.rmse.toFixed(6) + ' error'));

const passages = data('reading','result.json').summary.arms.between;
assert.ok(get('reading').method.includes(passages.live.reader.filter(n => n > 0).length + ' of ' + passages.live.reader.length));
assert.ok(mean(passages.surface.reader) > mean(passages.live.reader));
const {family_c} = data('memory','sprint7_v18_confirmatory_receipt.json').raw_rows;
assert.deepEqual(values('memory'), ['nosleep','live','scaf_only'].map(key =>
  mean(family_c.map(row => row['h5_' + key + '_nll'])).toFixed(3) + ' prediction loss'));

const pair = data('clocks','report.json').rows.live.slice(112,114);
assert.deepEqual(pair.map(row => row.signs[0]), [1,-1]);
assert.equal(pair[0].z, pair[1].z);
for (const view of get('clocks').views) assert.deepEqual(view.turns,pair.map(row => row.y));

console.log('Source records found at ' + refs.size + ' revisions. Molecular comparisons, reading, quiet intervals and clock responses match the programme.');
console.log('This checks the reported comparisons. It does not rerun the experiments or the Lean kernel.');
