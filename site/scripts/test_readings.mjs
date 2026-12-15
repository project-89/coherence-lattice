import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const built = file => new URL('../dist/' + file, import.meta.url);
const source = file => new URL('../../docs/' + file, import.meta.url);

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
