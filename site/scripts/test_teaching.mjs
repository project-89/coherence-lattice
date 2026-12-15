import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { makePaths } from './study_paths.mjs';
import { buildCurriculum } from './teaching.mjs';

const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const built = url => read('dist' + url.replace(/\/$/, '/index.html'));
const json = url => JSON.parse(built(url));
const chapter = url => read('src/pages' + url.replace(/\/$/, '/index.html'));
const body = source => source.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const catalogue = '/data/curriculum.json';
const guide = json(catalogue);
const fields = ['title', 'question', 'objective', 'predict', 'try', 'misconception', 'correction', 'challenge'];
const authored = ['curriculum', 'research'].flatMap(name =>
  Object.entries(JSON.parse(read('src/data/teaching_' + name + '.json'))));

// Derive the inventory from the public chapters, independently of both JSON feeds.
const pages = new URL('../src/pages/', import.meta.url);
const urls = fs.readdirSync(pages, { recursive: true }).map(file => file.split(path.sep).join('/')).filter(file =>
  /^(curriculum|foundations|learn|lohecore|manifold|mind)\/(?!.*index\.html$).*\.html$/.test(file) ||
  /^physics\/(gravity|standard-model|cosmology|falsification)\/index\.html$/.test(file) ||
  /^lean\/(index|primer|explorer)\.html$/.test(file)
).map(file => '/' + file.replace(/index\.html$/, '')).sort();

function checkAlternate(html, url, target) {
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag)
    .filter(tag => tag.includes('rel="alternate"') && tag.includes('type="application/json"'));
  const origin = 'https://site.test';
  const hrefs = links.map(tag => new URL(tag.match(/href="([^"]+)"/)[1], origin + url).href);
  for (const route of [target, '/.well-known/agent.json']) {
    assert.equal(hrefs.filter(href => href === origin + route).length, 1, url + ' → ' + route);
  }
}

test('the planner, chapter inventory and JSON files list the same lessons once each', () => {
  assert.equal(guide.version, 1);
  const order = guide.courses.flatMap(c=>c.lessons.map(l=>l.url));
  assert.deepEqual([...order].sort(), urls);
  assert.equal(new Set(guide.courses.map(c=>c.id)).size, guide.courses.length);
  for (const [position,url] of order.entries()) {
    for (const {href} of guide.lessons[url].prerequisites){
      if (order.includes(href)) assert.ok(order.indexOf(href)<position, url + ' needs ' + href);
    }
  }
  const overview = built('/curriculum/');
  for (const url of urls) assert.ok(overview.includes('href="..'+url+'"'), url);
  assert.deepEqual(authored.map(([url]) => url).sort(), urls);
  assert.deepEqual(Object.keys(guide.lessons).sort(), urls);
  const files = Object.values(guide.lessons).map(l => l.file);
  assert.equal(new Set(files).size, urls.length);
  assert.deepEqual(files.sort(), fs.readdirSync(new URL('../dist/data/', import.meta.url))
    .filter(name => /^lesson-.*\.json$/.test(name)).map(name => '/data/' + name).sort());
  const planner = built('/study/');
  checkAlternate(planner, '/study/', catalogue);
  assert.deepEqual(JSON.parse(planner.match(/<script id="study-data"[^>]*>([\s\S]*?)<\/script>/)[1]), guide);
  const shelf = planner.match(/<details class="study-shelf">([\s\S]*?)<\/details>/)[1];
  assert.deepEqual([...shelf.matchAll(/href="([^"]+)"/g)].map(([, href]) =>
    new URL(href, 'https://site.test/study/').pathname).sort(), urls);
});

test('lesson JSON preserves authored activities, page prerequisites, instruments and equations', () => {
  for (const [url, story] of authored) {
    const { file, prerequisites } = guide.lessons[url];
    const lesson = json(file);
    const source = chapter(url);
    const meta = JSON.parse(source.match(/@meta([\s\S]*?)@endmeta/)[1]);
    const expected = (meta.prerequisites ?? []).map(({label, href}) =>
      ({label, href: href.replace(/\/index\.html$/, '/')}));
    assert.deepEqual(prerequisites, expected, url);
    assert.deepEqual(lesson.prerequisites, expected, url);
    assert.equal(lesson.url, url);
    assert.equal(lesson.version, 1);
    assert.equal(lesson.curriculum, catalogue);
    for (const key of fields) {
      assert.ok(story[key]?.trim(), url + ' ' + key);
      assert.equal(lesson[key], story[key], url + ' ' + key);
    }
    for (const key of ['url', 'title', 'question', 'objective']) {
      assert.equal(guide.lessons[url][key], lesson[key], url + ' ' + key);
    }
    const html = built(url);
    checkAlternate(html, url, file);
    assert.ok(html.includes('data-study-url="' + url + '"') && html.includes('data-file="' + file + '"'), url);
    const visible = html.replaceAll('&amp;', '&').replaceAll('&quot;', '"');
    assert.equal(lesson.activity, story.activity);
    assert.ok(story.activity && body(source).includes('id="' + lesson.activity + '"'), url + ' activity target missing');
    if (!/^\/(learn|lean)\//.test(url)) {
      assert.ok(html.includes('href="#' + lesson.activity + '"'), url + ' activity link missing');
    }
    const prompts = ['misconception', 'correction', 'challenge'];
    if (!/^\/(learn|lean)\//.test(url)) prompts.push('question', 'predict', 'try');
    for (const key of prompts) assert.ok(visible.includes(story[key]), url + ' missing ' + key);
    const content = body(source);
    const controls = [...content.matchAll(/<(button|select|input|canvas)\b[^>]*\sid="([^"]+)"/g)];
    assert.deepEqual(lesson.instruments.map(i => [i.element, i.id]), controls.map(m => m.slice(1)), url);
    assert.equal(lesson.equations.length, [...content.matchAll(/\$\$[\s\S]*?\$\$/g)].length, url);
    for (const { anchor, tex, symbols } of lesson.equations) {
      assert.ok(tex.trim() && html.includes('id="' + anchor + '"'), url);
      assert.doesNotMatch(tex, /\\html(?:Class|Data)/);
      for (const def of Object.values(symbols)) {
        assert.ok(def.name && def.pronunciation && def.meaning, url + ' missing agent symbol definition');
      }
    }
  }
});

test('only references from this chapter enter its Lean list, with their exact source pins', () => {
  const nodes = new Map(json('/data/lean_foundation.json').nodes.map(n => [n.decl, n]));
  const index = json('/data/lean_sources.json');
  for (const { url, file } of Object.values(guide.lessons)) {
    const { lean, unindexed, scope } = json(file);
    assert.match(scope, /unindexed.*verification/i);
    const source = body(chapter(url));
    const names = new Set([...source.matchAll(/href="[^"]*[?&]node=([^"&#]+)/g)]
      .map(([, name]) => decodeURIComponent(name)));
    assert.deepEqual([...lean.map(n => n.decl), ...unindexed].sort(), [...names].sort(), url);
    for (const name of unindexed) assert.ok(!nodes.has(name) || !index.declarations[name], name);
    for (const ref of lean) {
      const node = nodes.get(ref.decl);
      const { module, line } = index.declarations[ref.decl];
      const mod = index.modules[module];
      assert.deepEqual(ref, {
        decl: node.decl, kind: node.kind, frontier_only: !!node.frontier_only,
        line, module, revision: mod.revision, source: mod.local_url || mod.raw_url,
        explorer: '/lean/explorer.html?node=' + encodeURIComponent(node.decl),
      }, url);
    }
  }
});

test('unindexed links stay separate and script or comment examples stay out of the evidence', t => {
  const distDir = fs.mkdtempSync(path.join(os.tmpdir(), 'study-fixture-'));
  t.after(() => fs.rmSync(distDir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(distDir, 'data'));
  const sample = '<a href="?node=Unknown">a</a><a href="?node=Unknown">b</a>' +
    '<!-- <a href="?node=Comment">c</a> --><script>const url = "?node=Script"</script>';
  buildCurriculum({
    pages: urls.map(url => ({
      relPath: url.slice(1).replace(/\/$/, '/index.html'), meta: {}, body: url === '/lean/' ? sample : '',
    })),
    srcDir: fileURLToPath(new URL('../src/', import.meta.url)), distDir,
    registry: { nodes: [] }, sources: { declarations: {} }, expand: value => value,
  });
  const lesson = JSON.parse(fs.readFileSync(path.join(distDir, 'data/lesson-lean.json'), 'utf8'));
  assert.deepEqual(lesson.unindexed, ['Unknown']);
  assert.deepEqual(lesson.lean, []);
});

test('every interest and level offers a single visit, four lessons and a complete course', () => {
  assert.deepEqual(Object.keys(guide.levels).sort(), ['familiar', 'new', 'research']);
  assert.deepEqual(Object.keys(guide.lengths).sort(), ['course', 'one', 'short']);
  assert.deepEqual(Object.keys(guide.paths).sort(), ['coherence', 'geometry', 'language', 'life', 'maths', 'memory', 'proof', 'sound', 'space']);
  assert.deepEqual(guide.paths, makePaths(guide.lessons));
  const covered = new Set();
  for (const [interest, { routes }] of Object.entries(guide.paths)) {
    assert.deepEqual(Object.keys(routes).sort(), ['familiar', 'new', 'research']);
    for (const [level, route] of Object.entries(routes)) {
      const id = interest + '/' + level;
      assert.deepEqual(Object.keys(route).sort(), ['course', 'one', 'short']);
      const { one, short, course } = route;
      assert.equal(one.length, 1, id);
      assert.equal(short.length, 4, id);
      assert.equal(one[0], short[0], id);
      assert.ok(course.length > short.length, id);
      for (const sequence of [one, short, course]) {
        assert.equal(new Set(sequence).size, sequence.length, id);
        for (const url of sequence) assert.ok(guide.lessons[url], id + ' unknown ' + url);
      }
      const seen = new Set();
      for (const url of course) {
        for (const { href } of guide.lessons[url].prerequisites) {
          // Physics chapters link back to their own hub. Other workshop links
          // require all their sections, while a single chapter requires only itself.
          if (href === '/physics/') continue;
          const required = guide.lessons[href] ? [href] : urls.filter(page => page.startsWith(href));
          assert.ok(required.length, 'Unknown prerequisite ' + href);
          for (const prior of required) assert.ok(seen.has(prior), id + ' needs ' + prior + ' before ' + url);
        }
        seen.add(url);
        covered.add(url);
      }
      for (const page of short) assert.ok(seen.has(page), id + ' omits ' + page);
    }
  }
  assert.deepEqual([...covered].sort(), urls);
});

test('a cycle or ambiguous chapter name cannot produce a study plan', () => {
  const url = '/curriculum/sections/00-phase-and-sound.html';
  assert.throws(() => makePaths({ ...guide.lessons, [url]: { prerequisites: [{ href: url }] } }),
    /Circular prerequisite/);
  assert.throws(() => makePaths({ ...guide.lessons, '/duplicate/primer.html': {} }), /Ambiguous study step/);
});

test('all discovery feeds connect a learner to the planner, pinned Lean sources and Green Loom', () => {
  const { endpoints, green_loom, study_guide } = json('/.well-known/agent.json');
  const discovery = {
    study_planner: '/study/', curriculum_json: catalogue, first_proof: '/lean/',
    proof_primer: '/lean/primer.html', lean_explorer: '/lean/explorer.html',
    lean_foundation_json: '/data/lean_foundation.json', lean_sources_json: '/data/lean_sources.json',
  };
  for (const [key, url] of Object.entries(discovery)) assert.equal(endpoints[key], url, key);
  assert.equal(guide.planner, discovery.study_planner);
  assert.equal(guide.resources.registry, discovery.lean_foundation_json);
  assert.equal(guide.resources.proof_sources, discovery.lean_sources_json);
  assert.equal(guide.resources.participation, green_loom.agent_guide);
  assert.ok(study_guide.includes(catalogue) && study_guide.includes(discovery.lean_sources_json));
  const loom = {
    agent_guide: '/for-agents.md', missions: '/missions.json', participation: '/#home-help',
    research: '/join#ways=volunteer&guild=researchers', founding_support: '/join#ways=fund',
    funding_conversation: '/join#ways=fund',
  };
  for (const [key, path] of Object.entries(loom)) assert.equal(green_loom[key], 'https://greenloom.org' + path);
  for (const url of ['/llms.txt', '/llms-full.txt', '/agents.txt']) {
    const feed = built(url);
    for (const ref of [guide.planner, catalogue, guide.resources.registry, guide.resources.proof_sources,
      discovery.lean_explorer, green_loom.agent_guide, green_loom.missions]) {
      assert.ok(feed.includes(ref), url + ' missing ' + ref);
    }
  }
});

test('every chapter has exactly one lesson review', () => {
  const directory=new URL('../docs/curriculum/',import.meta.url);
  const reviewed=fs.readdirSync(directory).filter(file=>file.endsWith('.md')).flatMap(file=>{
    const text=fs.readFileSync(new URL(file,directory),'utf8');
    return Array.from(text.matchAll(/^\| \[[^\]]+\]\(([^)]+)\)/gm),m=>m[1]);
  });
  assert.deepEqual(reviewed.sort(),urls);
});

test('future course outlines point to present lessons without entering study progress',()=>{
  const plan = json(guide.resources.proposed_courses);
  assert.equal(plan.status,'planned');
  const page = built(plan.url), seen = new Set();
  checkAlternate(page,plan.url,guide.resources.proposed_courses);
  for(const stage of plan.stages)for(const course of stage.courses){
    assert.ok(page.includes('id="'+course.id+'"'));
    assert.ok(!seen.has(course.id));
    assert.ok(course.requires.every(id=>seen.has(id)),course.title);
    seen.add(course.id);
    assert.ok(course.lessons.length && course.project && course.question);
    for(const lesson of course.lessons){
      assert.ok(lesson.title && lesson.explore && lesson.check);
      assert.equal(lesson.url,undefined);
    }
    for(const {url} of [course.start,...course.preparation]){
      assert.ok(guide.lessons[url] && page.includes('href="../..'+url+'"'));
    }
  }
  for(const focus of ['oscillators','capital','clr','ascent','lie','clifford','primitive','organism'])assert.ok(seen.has(focus));
  assert.ok(!guide.lessons[plan.url]);
  assert.equal(json('/.well-known/agent.json').endpoints.course_plans,guide.resources.proposed_courses);
});

test('the clock guide carries every equation plus the names and pronunciations of its symbols',()=>{
  const lesson=json(guide.resources.equation_workshop);
  const html=built(lesson.url);
  checkAlternate(html,lesson.url,guide.resources.equation_workshop);
  assert.equal(lesson.moves.length,5);
  for(const {anchor,prompt,symbols,tex} of lesson.moves){
    assert.ok(prompt&&tex&&html.includes('id="'+anchor+'"'));
    assert.ok(Object.keys(symbols).length>=2);
    for(const term of Object.values(symbols))assert.ok(term.name&&term.pronunciation&&term.meaning);
  }
});
