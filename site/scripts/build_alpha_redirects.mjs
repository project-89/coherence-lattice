// Build a separate, redirect-only Netlify deploy for the former alpha host.
// Run after building the new portal. Never put this output in the portal's dist/.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { matchRedirect, parseRedirects } from '../qa/lib/server.mjs';

const oldHost = 'https://lattice.project89.org';
const newHost = 'https://coherence.greenloom.org';
const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const revision = '20e50e08fda5b50181cb8c565a41a1e8d950a436';
const archive = 'https://raw.githubusercontent.com/project-89/coherence-lattice-alpha/' + revision + '/explorable';
const { values: { out, sitemap, permanent } } = parseArgs({ options: {
  out: { type: 'string' }, sitemap: { type: 'string' }, permanent: { type: 'boolean' },
} });
assert(out, 'Supply --out with a new directory for the old site');
assert(!resolve(out).startsWith(dist) && resolve(out) + sep !== dist, 'Use a separate deploy directory');
const status = permanent ? 301 : 302;
const portal = parseRedirects(resolve(dist, '_redirects'));
assert(portal.length, 'Build the portal first');
assert(readFileSync(resolve(dist, 'index.html'), 'utf8').includes('rel="canonical" href="' + newHost + '/"'),
  'Build the destination with SITE_URL=' + newHost);

async function readSitemap() {
  if (sitemap) return readFileSync(sitemap, 'utf8');
  const response = await fetch(archive + '/sitemap.xml', { signal: AbortSignal.timeout(15000) });
  assert(response.ok, 'Cannot read the pinned alpha sitemap. Supply --sitemap with a saved copy.');
  return response.text();
}

const pages = [...(await readSitemap()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => {
  const { origin, pathname } = new URL(url);
  assert.equal(origin, oldHost);
  return pathname;
});
assert.equal(new Set(pages).size, 85, 'Review any change to the 85 pages in the retired alpha release');

const exact = new Map();
const wildcards = [];
function add(from, to) {
  if (from.endsWith('*')) {
    wildcards.push([from, to]);
    return;
  }
  // Netlify treats both slash forms as equivalent. Keep the original spelling.
  const other = from.endsWith('/') ? from.slice(0, -1) : from + '/';
  const key = exact.has(other) ? other : from;
  if (exact.has(key)) assert.equal(exact.get(key), to, 'Inconsistent destination for ' + key);
  exact.set(key, to);
}

// Specific chapters take precedence over splats. Preserve previously shared
// pre-alpha links and the extensionless form of each chapter as well.
for (const rule of portal) {
  if (![301, 302, 307, 308].includes(rule.status) || !rule.to.startsWith('/')) continue;
  add(rule.from, rule.to);
}
for (const page of pages) {
  const to = matchRedirect(portal, page)?.location ?? page;
  add(page, to);
  if (page.endsWith('/')) add(page + 'index.html', to);
  if (page.startsWith('/alpha/sections/')) add(page.slice('/alpha'.length), to);
}
for (const [from, to] of [...exact]) {
  if (from.endsWith('.html')) add(from.slice(0, -5), to);
  const target = resolve(dist, '.' + to + (to.endsWith('/') ? 'index.html' : ''));
  assert(target.startsWith(dist) && statSync(target, { throwIfNoEntry: false })?.isFile(),
    'Missing destination for ' + from + ' -> ' + to);
}

// Keep the original data available at its pinned source. Other paths, including
// current links shared before cutover, keep their path and query on the new host.
const rules = [...exact, ...wildcards, ['/*', '/:splat']].map(([from, to]) =>
  ({ from: oldHost + from, to: newHost + to, status, force: true }));
const data = '/paradigm/data/rotation-real.json';
rules.unshift({ from: oldHost + data, to: archive + data, status, force: true });

// Test the ordered rules too. A wildcard in the wrong position can mask a
// valid chapter even if the destination file exists.
for (const page of pages) {
  const aliases = [page, page.endsWith('/') ? page + 'index.html' : page.replace(/\.html$/, '')];
  const expected = newHost + (matchRedirect(portal, page)?.location ?? page);
  for (const alias of aliases) {
    assert.equal(matchRedirect(rules, oldHost + alias, { forcedOnly: true })?.location, expected, alias);
  }
  assert.equal(matchRedirect(rules, expected, { forcedOnly: true }), null);
}
mkdirSync(out);
writeFileSync(resolve(out, '_redirects'), rules.map(r => r.from + ' ' + r.to + ' ' + status + '!\n').join(''));
writeFileSync(resolve(out, 'index.html'),
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex">' +
  '<title>Coherence Lattice has moved</title><p><a href="' + newHost + '/">Visit Coherence Lattice</a></p></html>\n');
console.log('Verified ' + pages.length + ' alpha pages. Wrote ' + rules.length + ' HTTP ' + status + ' rules for ' + oldHost + ' only.');
