import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const built = file => new URL('../dist/' + file, import.meta.url);
const source = file => new URL('../../docs/' + file, import.meta.url);

test('The Intelligence Conjecture has one statement across the program and agent feeds', () => {
  const read = file => fs.readFileSync(built(file), 'utf8');
  const root = file => fs.readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
  const guide = 'INTELLIGENCE_CONJECTURE.md';
  const quote = root(guide).match(/^> (.+)$/m)?.[1];
  assert.ok(quote && root('README.md').includes(quote));
  assert.equal(read(guide), root(guide));
  assert.equal(read('docs/CoherenceAscent.lean'), root('docs/CoherenceAscent.lean'));
  assert.match(read('index.html'), /mission\/#intelligence-conjecture/);
  assert.ok(read('mission/index.html').includes('id="intelligence-conjecture"'));
  for (const file of ['mission/index.html', 'agents/index.html', 'llms.txt', 'llms-full.txt',
    'agents.txt', '.well-known/agent.json']) {
    const text = read(file).replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
    assert.ok(text.includes(quote), file);
    assert.match(text, /hypothesis/i, file);
    assert.match(text, /coherence ascent/i, file);
  }
  for (const file of ['AGENTS.md', 'RESEARCH_METHODOLOGY.md', 'RUNGS_ARCHITECTURE.md',
    'RESEARCH_BOARD.md', 'PROGRAM_MAP.md']) {
    assert.ok(root(file).includes(guide), file);
  }
});

for (const slug of ['manifesto', 'vision']) {
  test(`The ${slug} is readable online and downloadable from home and mission`, () => {
    const page = `/${slug}/`;
    const pdf = page + slug + '.pdf';
    const name = slug.toUpperCase();
    assert.deepEqual(fs.readFileSync(built(pdf.slice(1))), fs.readFileSync(source(name + '.pdf')));

    const markdown = fs.readFileSync(source(name + '.md'), 'utf8').trim().split(/\r?\n\r?\n/);
    const article = fs.readFileSync(built(slug + '/index.html'), 'utf8');
    const text = article.match(/<article\b[^>]*>([\s\S]+?)<\/article>/)[1]
      .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replaceAll('&amp;', '&').replaceAll('&#39;', "'");
    for (const block of markdown) {
      const words = block.replace(/^#+ /, '').replaceAll('*', '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      assert.ok(text.includes(words), `Missing from ${page} — ${words}`);
    }

    for (const route of ['/', '/mission/', page]) {
      const html = fs.readFileSync(built(route.slice(1) + 'index.html'), 'utf8');
      const links = [...html.matchAll(/<a\s[^>]*?\bhref="([^"]+)"[^>]*>/g)].map(([tag, href]) => ({
        path: new URL(href, 'https://site.test' + route).pathname.replace(/\/index\.html$/, '/'),
        download: /\sdownload[\s=>]/.test(tag),
      }));
      if (route !== page) assert.ok(links.some(link => link.path === page), `${route} lacks ${page}`);
      assert.ok(links.some(link => link.path === pdf && link.download), `${route} lacks download for ${pdf}`);
    }
  });
}
