import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';

const dist = new URL('../dist/', import.meta.url);
const read = url => fs.readFileSync(new URL('.' + url, dist));
const text = url => read(url).toString('utf8');
const json = url => JSON.parse(text(url));
const digest = url => createHash('sha256').update(read(url)).digest('hex');
const manifest = json('/.well-known/agent.json');
const guidePath = manifest.endpoints.platonic_manifold_json;
const guide = json(guidePath);

test('a reader with only the homepage can find the flagship guide without running scripts', () => {
  const homepage = text('/index.html');
  const origin = 'https://example.test';
  const links = [...homepage.matchAll(/<link\b[^>]*href="([^"]+)"[^>]*>/g)]
    .map(([, url]) => new URL(url, origin).pathname);
  assert.ok(links.includes('/.well-known/agent.json') && links.includes(guidePath));
  for (const entry of ['/llms.txt', '/llms-full.txt', '/agents.txt', '/agents/index.html']) {
    assert.ok(text(entry).includes(guidePath), entry);
  }
  for (const route of Object.values(guide.links)) {
    const { pathname, hash } = new URL(route, origin);
    const file = pathname.replace(/\/$/, '/index.html');
    assert.ok(read(file).length, route);
    if (hash) assert.ok(text(file).includes(`id="${hash.slice(1)}"`), route);
  }
});

test('the agent guide names the catalogue paper and links to its exact local PDF and essay', () => {
  const paper = json(guide.links.catalogue).papers.find(p => p.slug === 'the-platonic-manifold');
  assert.equal(guide.title, paper.title);
  assert.equal(guide.version, paper.version);
  assert.equal(guide.links.essay, paper.interactive_exhibit.href);
  assert.equal(guide.links.pdf, paper.pdf_url);
  assert.equal(guide.evidence.pdf_sha256, digest(paper.pdf_url));
  assert.equal(guide.evidence.catalogue_source, paper.github_url);
});

test('steering arms, denominators and dimensions trace to the distributed benchmark', () => {
  const { steering, evidence } = guide;
  const { pooled, meta } = json(evidence.data);
  assert.equal(steering.tier, 'PRELIMINARY / EXPLORATORY');
  assert.equal(evidence.sha256, digest(evidence.data));
  assert.ok(evidence.original.includes('/' + evidence.revision + '/results/'));
  assert.deepEqual(steering.models, meta.recipients);
  assert.equal(steering.pairs_per_model, meta.n_fresh_pairs);
  assert.equal(steering.interventions_per_arm, meta.n_fresh_pairs * meta.recipients.length);
  for (const arm of steering.arms) {
    assert.equal(arm.projection_dimension, pooled[arm.key].d_proj);
    assert.equal(arm.hit_rate, pooled[arm.key].mean_acc);
    const sum = meta.recipients.reduce((total, model) => total + pooled[arm.key].per_model[model], 0);
    // The five individual rates and their mean are independently rounded to four places.
    assert.ok(Math.abs(sum / meta.recipients.length - arm.hit_rate) <= 0.0001, arm.key);
  }
});

test('share cards, illustration, replay and word controls travel with the paper', () => {
  const cover = '/press/platonic-manifold/cover.png';
  const image = read(cover);
  assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [1200, 630]);
  const essay = text(guide.links.essay + 'index.html');
  for (const page of [essay, text(guide.links.paper + 'index.html')]) {
    for (const tag of ['og:image', 'twitter:image']) {
      assert.ok(page.split('\n').some(line => line.includes('"' + tag + '"') && line.includes(cover)), tag);
    }
  }
  for (const {asset, data, sha256} of guide.visuals) {
    assert.ok(essay.includes(asset) && read(asset).length, asset);
    if (data) assert.ok(read(data).length, data);
    if (sha256) assert.equal(digest(data), sha256);
  }
  const {arms} = json('/data/platonic-manifold-shuffle.json');
  const firstChoices = ['intact', 'within_doc_scramble', 'global_scramble'].map(key => {
    const {top1, n_test} = arms[key].spectral['768'].gpt2_wte;
    assert.equal(n_test, 2000);
    return Math.round(top1 * n_test / 100);
  });
  assert.deepEqual(firstChoices, [1832, 577, 5]);
  const {first_comparison: comparison} = guide.steering;
  const actual = json(guide.evidence.data).pooled[comparison.key];
  assert.equal(comparison.target, actual.mean_acc);
  assert.equal(comparison.wrong_name, actual.mean_null_b);
  for (const fraction of [comparison.target, comparison.wrong_name]) {
    assert.ok(essay.includes('>' + (100 * fraction).toFixed(1) + '%<'));
  }
});

test('the opening distinguishes map formation from alignment, insertion and steering', () => {
  const {geometry, insertion, mathematics} = guide;
  const paper = json(guide.links.catalogue).papers.find(p=>p.title===guide.title);
  assert.ok(paper.lean_decls.includes(mathematics.lean));
  for (const record of [geometry,insertion]){
    assert.equal(digest(record.data),record.sha256);
    assert.ok(record.original.includes('/' + guide.evidence.revision + '/results/'));
  }
  const run=json(geometry.data).by_scale['300M'].cc_dirjw_zero_svd['512'];
  assert.equal(run.solve_s,geometry.map_solve_seconds);
  assert.deepEqual(geometry.internal_states.profiles,run.llm5_unred_mean);
  assert.deepEqual(geometry.internal_states.redacted_profiles,run.llm5_redacted_mean);
  for (const [name,counts] of [['gpt2_wte',[1791,1965]],['openai_3_large',[554,600]]]){
    for(const [i,rank] of ['top1','top10'].entries()){
      assert.equal(geometry[name][rank],run[name][rank]);
      assert.equal(Math.round(geometry[name].candidates*run[name][rank]/100),counts[i]);
    }
  }
  const timed=json(insertion.data).regime_a_inductive_cc;
  assert.equal(insertion.batch_mean_ms,timed.settle_ms_per_sentence);
  assert.equal(insertion.anchor_drift,timed.anchor_drift);
  const essay=text(guide.links.essay + 'index.html');
  const order=['heroCanvas','rank-grid','scaling','word-clocks','oscillator-math','liveCanvas','cue-scene'].map(id=>essay.indexOf('id="'+id+'"'));
  assert.ok(order.every((n,i)=>n>=0 && (!i || n>order[i-1])));
  assert.ok(essay.includes(insertion.batch_mean_ms.toFixed(3)+' milliseconds'));
  const demo=json(guide.visuals[0].data);
  assert.equal(Math.round(demo.hero.frames.at(-1).openai_t10*120/100),117);
  assert.equal(demo.hero.ghost_openai.length,400);
  assert.ok(demo.hero.frames.every(f=>f.pts.length===400));
});

test('the scaling story uses the recorded oscillator settings, holding one variable fixed', () => {
  const {geometry,links} = guide;
  const {by_scale} = json(geometry.data);
  const {text_at_256,widths_at_300M,targets} = geometry.scaling;
  const count = (size,width,target) =>
    Math.round(by_scale[size].cc_dirjw_zero_svd[width][target].top1 * geometry[target].candidates / 100);
  const curves = targets.map(target => [
    text_at_256.map(size=>count(size,256,target)),
    widths_at_300M.map(width=>count('300M',width,target))
  ]);
  assert.deepEqual(curves, [
    [[584,1121,1480,1602,1650,1736],[1153,1513,1736,1791]],
    [[365,422,466,496,502,518],[183,374,518,554]]
  ]);
  const essay = text(links.essay+'index.html');
  for (const route of [links.phase_lesson,links.sphere_lesson]) assert.ok(essay.includes('../..'+route));
  assert.ok(essay.includes('584 to 1,736'));
  const card = read('/press/platonic-manifold/growth.png');
  assert.deepEqual([card.readUInt32BE(16),card.readUInt32BE(20)],[1080,1080]);
});
