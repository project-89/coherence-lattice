import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { TIERS } from './paper_manifest.mjs';
import { archiveNote } from '../content/research/archive.mjs';
import { letters, tables, compatible } from '../src/js/manifold-tables.js';
import { project } from '../src/js/sentence-field.js';

const dist = new URL('../dist/', import.meta.url);
const read = pathname => fs.readFileSync(new URL('.' + pathname.replace(/\/$/, '/index.html'), dist), 'utf8');
const json = pathname => JSON.parse(read(pathname));
const { endpoints } = json('/.well-known/agent.json');
const guide = json(endpoints.platonic_manifold_research_json);
const paper = json(endpoints.platonic_manifold_json);
const body = read(guide.url);
const archive = read('/papers/');
const { papers } = json(guide.links.catalogue);
const study = id => guide.investigations.find(item => item.id === id);

test('the essay, paper and wider programme have distinct, discoverable routes', () => {
  assert.equal(guide.url, endpoints.platonic_manifold_research);
  assert.equal(paper.links.research_guide, endpoints.platonic_manifold_research_json);
  assert.equal(paper.links.research_programme, guide.url);
  assert.equal(guide.links.essay, paper.links.essay);
  assert.equal(guide.links.pdf, paper.links.pdf);
  assert.equal(guide.links.paper, paper.links.paper);
  assert.notEqual(guide.url, guide.links.essay);
  assert.match(body, /rel="alternate" type="application\/json"[^>]*platonic-manifold-research\.json/);
  for (const url of ['/llms.txt','/llms-full.txt','/agents.txt','/agents/']) {
    assert.ok(read(url).includes(paper.links.research_guide), url);
  }
  for (const url of ['/', '/research/', '/papers/', '/manifold/', '/agents/', guide.links.essay, guide.links.paper]) {
    assert.ok(read(url).includes('research/platonic-manifold/'), url);
  }
  const index = json('/data/search_index.json').pages.find(entry => entry.u === guide.url);
  assert.equal(index.t, guide.title);
  assert.ok(index.k.includes('EEG') && index.k.includes('ZeroNN'));
});

test('the library follows the approved repository, including cross-topic papers', () => {
  assert.equal(papers[0].slug, 'the-platonic-manifold');
  const catalogue = papers.filter(p => p.repo === guide.repository);
  assert.deepEqual(guide.library.map(p => p.slug).sort(), catalogue.map(p => p.slug).sort());
  assert.equal(guide.library[0].slug, 'the-platonic-manifold');
  const numbered = guide.library.filter(p => /^Paper \d+$/.test(p.number)).map(p => Number(p.number.split(' ')[1]));
  assert.deepEqual(numbered, [...numbered].sort((a, b) => a - b));
  for (const path of ['/ecosystem/', '/contribute/']) assert.ok(read(path).includes(guide.url.slice(1)), path);
  assert.ok(archive.indexOf('class="feature-paper"') < archive.indexOf('id="archive"'));
  assert.equal(archive.match(/class="paper-showcase-card"/g).length, papers.length);
  for (const entry of guide.library) {
    assert.ok(body.split('id="library"')[1].includes(entry.url.slice(1)), entry.slug);
  }
  for (const p of papers) {
    const { kind, question, publication_status, evidence } = p.archive;
    assert.ok(kind && question && evidence.length, p.slug);
    assert.equal(publication_status, p.status ?? null, p.slug);
    for (const row of evidence) assert.ok(row.scope && TIERS.has(row.tier), p.slug);
  }
  const record = {slug:'another-paper', title:'Future paper', number:'Paper Z', status:'preprint', evidence_tiers:['HYPOTHESIS']};
  assert.equal(archiveNote(record).kind, record.status);
  assert.equal(archiveNote(record).evidence[0].tier, record.evidence_tiers[0]);
});

test('every investigation is readable without scripts and separates local notes from public evidence', () => {
  const ids = new Set();
  for (const item of guide.investigations) {
    assert.ok(!ids.has(item.id) && item.url === guide.url + '#' + item.id);
    ids.add(item.id);
    assert.ok(body.includes('href="#' + item.id + '"'));
    assert.ok(body.includes('data-investigation id="' + item.id + '"'));
    assert.ok(item.result && item.limit && item.next && item.method && TIERS.has(item.tier));
    if (item.related) assert.ok(TIERS.has(item.related.tier));
    for (const reading of item.papers) assert.ok(guide.library.some(p => p.slug === reading.slug));
    for (const view of item.views || []) assert.ok(body.includes(view.value), view.value);
    for (const ref of [...item.sources, item.related?.source].filter(Boolean)) {
      if (ref.access === 'on site') {
        assert.match(ref.url, /^\/[^/]/);
        const [pathname, fragment] = ref.url.split('#');
        const doc = read(pathname);
        assert.ok(doc.length && (!fragment || doc.includes('id="' + fragment + '"')), ref.url);
      } else {
        assert.equal(ref.access, 'research checkout');
        assert.match(ref.revision, /^[a-f0-9]{40}$/);
        assert.match(ref.path, /^(?:experiments|results)\//);
        assert.ok(!ref.url && body.includes(ref.path), ref.label);
      }
    }
  }
  assert.doesNotMatch(body, /(?:NaN|undefined|Infinity)/);
  assert.equal(body.match(/data-research-brief/g).length, ids.size);
});

test('each language control uses its own recorded comparison and claim boundary', () => {
  const shuffle = json('/data/platonic-manifold-shuffle.json');
  const language = study('language');
  assert.equal(language.tier, 'PRELIMINARY / EXPLORATORY');
  assert.equal(paper.geometry.tier, language.tier);
  assert.equal(paper.insertion.tier, 'PRELIMINARY / EXPLORATORY');
  assert.equal(language.related.tier, paper.mathematics.tier);
  const keys = ['intact','within_doc_scramble','global_scramble'];
  assert.deepEqual(language.views.map(v => v.key), keys);
  for (const view of language.views) {
    const reading = shuffle.arms[view.key].spectral['768'].gpt2_wte;
    assert.equal(view.total, reading.n_test);
    assert.ok(Math.abs(100 * view.hits / view.total - reading.top1) < 1e-8);
  }
  const transfer = study('transfer');
  assert.equal(transfer.tier, paper.steering.tier);
  const { mean_acc, mean_null_b } = json(paper.evidence.data).pooled[paper.steering.first_comparison.key];
  assert.deepEqual(transfer.views.map(row => row.rate), [mean_acc, mean_null_b]);
  const clock = study('clocks');
  assert.equal(clock.tier, 'PRELIMINARY / EXPLORATORY');
  assert.equal(clock.related.tier, 'PROVEN (Lean 4)');
  assert.deepEqual(clock.views.map(({turns,error}) => turns.every(y => Math.abs(y) <= error)), [false,false,true]);
});

test('cover replays the recorded sentences, including its static last frame', () => {
  const data = json(guide.links.essay + 'data/manifold_demo_data.json');
  const { hero, meta, points_meta } = data;
  const poster = archive.split('data-sky-poster>')[1].split('</g>')[0];
  assert.equal(poster.match(/<circle /g).length, meta.n_points);
  assert.equal(points_meta.dom_ids.length, meta.n_points);
  for (const frame of hero.frames) {
    assert.equal(frame.pts.length, meta.n_points);
    for (const point of frame.pts) {
      const [x,y,z] = project(point);
      assert.ok(x >= 0 && x <= 480 && y >= 0 && y <= 480 && z >= 0 && z <= 1);
    }
  }
  for (const key of [0,1,7]) assert.ok(points_meta.dom_ids.includes(key));
  assert.deepEqual([0,1,7].map(key => meta.topic_labels[key]), ['Astronomy','Cell Biology','Compilers']);
});

test('every hidden table is recovered by three distinct squares, even with absent replies', () => {
  assert.equal(study('number').tier, 'PROVEN (Lean 4)');
  assert.equal(new Set(tables.map(key => JSON.stringify(key))).size, 13);
  for (const key of tables) {
    for (const skip of letters) {
      const ask = letters.filter(letter => letter !== skip);
      const replies = Object.fromEntries(ask.map(x => [x, key[x]]));
      assert.deepEqual(compatible(tables, replies), [key]);
      // Against two absences at least one other table remains.
      assert.ok(compatible(tables, { [ask[0]]:undefined, [ask[1]]:undefined }).length > 1);
    }
  }
});

test('compact agent feeds preserve Paper 11 NO-GO and reviewed-hash caveats', () => {
  for (const url of ['/llms.txt', '/llms-full.txt', '/agents.txt', '/.well-known/agent.json']) {
    const text = read(url);
    assert.ok(text.includes('11-past-future-hankel-living-hippocampus'), url);
    assert.match(text, /NO-GO/, url);
    assert.match(text, /no R3|R3 closure|closure audit/i, url);
    assert.match(text, /reviewed-manuscript hash/i, url);
  }
});

test('public glossary and ecosystem metadata carry no stale MEASURED badges', () => {
  const glossary = json('/data/glossary.json');
  const terms = Array.isArray(glossary) ? glossary : (glossary.terms || glossary.entries || []);
  for (const term of terms) {
    assert.notEqual(term.status_class, 'measured', term.key);
    assert.doesNotMatch(String(term.status_label || ''), /\bMEASURED\b|AI-AUDITED/i, term.key);
  }
  const eco = json('/data/ecosystem_sync.json');
  for (const id of ['pm-2', 'pm-24', 'pm-25', 'pm-29', 'pm-30']) {
    const row = (eco.program_map || []).find(r => r.id === id);
    if (row) assert.ok(!(row.tier_tags || []).includes('MEASURED'), id);
  }
  const lohe = (eco.repos || []).find(r => r.id === 'lohecore');
  if (lohe) assert.notEqual(lohe.status, 'on-hold');
});
