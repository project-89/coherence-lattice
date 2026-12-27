import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import test from 'node:test';

const built = file => new URL('../dist/' + file, import.meta.url);
const source = file => new URL('../../docs/' + file, import.meta.url);
const anchors = JSON.parse(fs.readFileSync(new URL('../content/reading-anchors.json', import.meta.url), 'utf8'));

// The docs mirror rewrites repository links to their public GitHub sources
// (or portal routes) while keeping mirrored local documents relative. Keep the
// Conjecture content equal to the root source after that documented rewrite.
function expectedMirrorMarkdown(markdown) {
  return markdown.replace(/(!?\[[^\]]*\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g, (whole, prefix, target, tail) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(target)) return whole;
    if (target === 'foundation/') return prefix + 'https://github.com/project-89/Foundation/tree/main' + tail;
    if (target.startsWith('foundation/')) {
      return prefix + 'https://github.com/project-89/Foundation/blob/main/' + target.slice('foundation/'.length) + tail;
    }
    return whole;
  });
}

test('The Intelligence Conjecture has one statement across the program and agent feeds', () => {
  const read = file => fs.readFileSync(built(file), 'utf8');
  const root = file => fs.readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
  const guide = 'INTELLIGENCE_CONJECTURE.md';
  const quote = root(guide).match(/^> (.+)$/m)?.[1];
  assert.ok(quote && root('README.md').includes(quote));
  const expectedGuide = expectedMirrorMarkdown(root(guide));
  assert.equal(read(guide), expectedGuide);
  assert.ok(read(guide).includes('https://github.com/project-89/Foundation/tree/main'));
  assert.ok(read(guide).includes('https://github.com/project-89/Foundation/blob/main/Foundation/Rung0_Substrate/CLR.lean'));
  assert.doesNotMatch(read(guide), /\]\(foundation\//);
  assert.equal(read('docs/CoherenceAscent.lean'), root('docs/CoherenceAscent.lean'));
  for (const doc of ['MANIFESTO.md', 'VISION.md']) {
    assert.equal(read('docs/' + doc), root('docs/' + doc), doc + ' mirror must remain byte-identical');
  }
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
    const book = fs.readFileSync(built(pdf.slice(1)));
    const manuscript = fs.readFileSync(source(name + '.md'), 'utf8');
    assert.deepEqual(book, fs.readFileSync(source(name + '.pdf')));
    const digest = createHash('sha256').update(manuscript.replaceAll('\r\n', '\n')).digest('hex');
    assert.ok(book.includes('source-sha256-' + digest), 'Refresh the PDF with uv run scripts/reading_editions.py');
    const guide = JSON.parse(fs.readFileSync(built('.well-known/agent.json'), 'utf8'));
    assert.equal(guide.endpoints[slug + '_pdf'], pdf);
    const endpoint = guide.endpoints[slug + '_md'];
    assert.equal(endpoint, '/docs/' + name + '.md');
    assert.equal(fs.readFileSync(built(endpoint.slice(1)), 'utf8'), manuscript);
    const markdown = manuscript.trim().split(/\r?\n\r?\n/);
    const article = fs.readFileSync(built(slug + '/index.html'), 'utf8');
    const text = article.match(/<article\b[^>]*>([\s\S]+?)<\/article>/)[1]
      .replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').replaceAll('&amp;', '&').replaceAll('&#39;', "'");
    for (const block of markdown) {
      const words = block.replace(/^#+ /, '').replaceAll('*', '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
      assert.ok(text.includes(words), `Missing from ${page} — ${words}`);
    }
    const chapters = markdown.filter(x => x.startsWith(slug === 'vision' ? '### ' : '## '))
      .map(x => x.replace(/^#+ /, ''));
    assert.deepEqual(Object.keys(anchors[slug]).sort(), [...chapters].sort());
    assert.equal(new Set(Object.values(anchors[slug])).size, chapters.length);
    for (const heading of chapters) {
      const id = anchors[slug][heading];
      assert.match(id, /^[a-z][a-z0-9-]+$/);
      assert.ok(book.includes(page + '#' + id), 'Missing return link from print edition to ' + id);
      assert.ok(article.includes('href="#' + id + '">' + heading + '</a>') && article.includes('id="' + id + '"'));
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

test('The vision separates its imagined future from the experiments and links to the evidence', () => {
  const read = file => fs.readFileSync(built(file), 'utf8');
  const html = read('vision/index.html');
  const sources = html.split('id="evidence"');
  assert.equal(sources.length, 2);
  assert.match(sources[0], /class="evidence-tier"><strong>PROVEN \(Lean 4\)/);
  assert.match(sources[1], /class="evidence-tier"><strong>PRELIMINARY \/ EXPLORATORY/);
  assert.match(sources[1], /class="evidence-tier"><strong>HYPOTHESIS/);
  for (const page of ['mission/index.html', 'agents/index.html', 'llms.txt', 'llms-full.txt', 'agents.txt']) {
    assert.ok(read(page).includes('vision/#evidence'), page);
  }
});
