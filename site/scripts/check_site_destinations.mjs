#!/usr/bin/env node
// Run after npm run build. Local only unless --external is requested.
// node scripts/check_site_destinations.mjs [dist-directory] [--json] [--external]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverSite } from '../qa/lib/discover.mjs';
import { matchRedirect } from '../qa/lib/server.mjs';

const args = process.argv.slice(2);
const dir = args.find(arg => !arg.startsWith('--')) ?? fileURLToPath(new URL('../dist/', import.meta.url));
const site = discoverSite(dir);
if (!site.routes.length) throw Error('No built HTML found in ' + dir);
const read = route => fs.readFileSync(path.join(site.rootDir, route), 'utf8');
const data = new Map(site.dataFiles.map(f => [f.relPath, JSON.parse(read(f.relPath))]));
const registry = data.get('/data/lean_foundation.json');
const declarations = new Set(registry?.nodes.map(n => n.decl));
const modules = new Set([...(registry?.modules ?? []), ...(registry?.frontier_modules ?? [])].map(m => m.id));
const pages = new Map();
const links = [];
const external = new Set();
const errors = [];
const origin = new URL(process.env.SITE_URL || process.env.URL || 'https://coherence.greenloom.org').origin;
const counts = { pages: site.routes.length, anchors: 0, downloads: 0, controls: 0, local: 0, fragments: 0, generated: 0, declarations: 0, modules: 0, scriptLinks: 0, external: 0 };

// Only read the emitted markup. Script templates can otherwise create phantom
// anchors and links. Handle quoted attributes containing >, including inline SVG.
function decode(s) {
  return s.replace(/&(amp|quot|apos|lt|gt|#\d+|#x[0-9a-f]+);/gi, (_,key) => {
    if (key[0] === '#') return String.fromCodePoint(Number('0' + key.slice(1)));
    return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' }[key.toLowerCase()];
  });
}
function parseAttributes(source) {
  const attrs = new Map();
  for (const a of source.matchAll(/\s([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g)) {
    attrs.set(a[1].toLowerCase(), decode(a[2] ?? a[3] ?? a[4] ?? ''));
  }
  return attrs;
}
function collectIds(markup) {
  const ids = new Set();
  const tags = /<!--[\s\S]*?-->|<([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi;
  for (let m; (m = tags.exec(markup)); ) {
    if (!m[1]) continue;
    const tag = m[1].toLowerCase();
    const attrs = parseAttributes(m[2]);
    if (attrs.get('id')) ids.add(attrs.get('id'));
    if (tag === 'a' && attrs.get('name')) ids.add(attrs.get('name'));
  }
  return ids;
}
for (const {route} of site.routes) {
  const html = read(route);
  const ids = new Set();
  pages.set(route, {ids, html, generated:new Set()});
  const tags = /<!--[\s\S]*?-->|<([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi;
  for (let m; (m = tags.exec(html)); ) {
    if (!m[1]) continue;
    const tag = m[1].toLowerCase();
    const attrs = parseAttributes(m[2]);
    if (['script','style','textarea','template'].includes(tag)) {
      const end = html.indexOf('</'+tag+'>', tags.lastIndex);
      if (end >= 0) tags.lastIndex = end + tag.length + 3;
    }
    if (attrs.get('id')) ids.add(attrs.get('id'));
    if (tag === 'a' && attrs.get('name')) ids.add(attrs.get('name'));
    if (tag === 'a' || tag === 'area') {
      if (!attrs.get('href') || attrs.get('href') === '#') {
        if (attrs.get('role') === 'button' || attrs.has('onclick') || (attrs.has('name') && !attrs.has('href'))) {
          counts.controls++;
          continue;
        }
        errors.push({from:route, url:attrs.get('href') ?? '', reason:'anchor without a destination'});
        continue;
      }
      counts.anchors++;
      if (attrs.has('download')) counts.downloads++;
    }
    for (const name of ['href','src','poster','action','xlink:href']) {
      if (attrs.has(name)) links.push([route,attrs.get(name)]);
    }
  }
}

// Dynamic pages render their entries after fetching JSON. Execute the built
// inline module in a minimal DOM with the real data files and collect the
// identifiers it actually produces. A template substring alone cannot prove
// that a fragment target exists.
function stubElement() {
  return {
    id: '', _html: '', textContent: '', value: '', open: false, dataset: {}, style: {},
    classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } },
    addEventListener(){}, removeEventListener(){}, focus(){}, blur(){}, scrollIntoView(){},
    matches(){ return false; }, contains(){ return false; }, closest(){ return null; },
    querySelector(){ return stubElement(); },
    querySelectorAll(){ return []; },
    getBoundingClientRect(){ return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }; },
    get innerHTML(){ return this._html; },
    set innerHTML(value){ this._html = String(value); },
  };
}
function inlineModule(html) {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const script = scripts.find(([, attrs, body]) =>
    /\btype\s*=\s*["']module["']/i.test(attrs) && !/\bsrc\s*=/i.test(attrs) && body.trim());
  if (!script) throw Error('missing inline module script');
  const imports = [];
  const source = script[2].replace(/^\s*import\s+([\s\S]*?)\s+from\s+['"][^'"]+['"];?\s*$/gm, (_, names) => {
    for (const part of names.replace(/[{}]/g, '').split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop().trim();
      if (/^[A-Za-z_$][\w$]*$/.test(name)) imports.push(name);
    }
    return '';
  });
  if (/^\s*import\b/m.test(source)) throw Error('unsupported module import');
  return { source, imports };
}
async function renderDynamicPage(route, page, hash = '') {
  const { source, imports } = inlineModule(page.html);
  const moduleStub = new Proxy(function(){}, { get: () => moduleStub, apply: () => undefined });
  const stubSource = imports.map(name => `const ${name} = __moduleStub;`).join('\n');
  const elements = new Map();
  for (const id of page.ids) {
    const el = stubElement();
    el.id = id;
    elements.set(id, el);
  }
  const document = {
    getElementById: id => elements.get(id) ?? null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => stubElement(),
    addEventListener(){},
  };
  const location = { hash };
  const listeners = new Map();
  const window = {
    location,
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },
    removeEventListener(){},
    __COH_ROOT__: undefined,
  };
  const mockFetch = async input => {
    const url = new URL(input, 'http://site' + route);
    if (url.origin !== 'http://site') throw Error('unexpected external fetch ' + input);
    const body = data.get(decodeURIComponent(url.pathname));
    return {
      ok: body !== undefined,
      status: body === undefined ? 404 : 200,
      json: async () => {
        if (body === undefined) throw Error('missing data ' + url.pathname);
        return body;
      },
    };
  };
  const CSS = { escape: value => String(value).replace(/[^a-zA-Z0-9_-]/g, ch => '\\' + ch) };
  const navigator = { clipboard: { writeText: async () => {} } };
  const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
  const run = new AsyncFunction('window', 'document', 'location', 'fetch', 'CSS', 'navigator', '__moduleStub',
    stubSource + '\n' + source);
  await run(window, document, location, mockFetch, CSS, navigator, moduleStub);
  const ids = new Set();
  for (const element of elements.values()) for (const id of collectIds(element._html)) ids.add(id);
  return { ids, hashchange: listeners.has('hashchange') };
}
const terms = data.get('/data/glossary.json')?.terms ?? [];
const ecosystem = data.get('/data/ecosystem_sync.json');
const expectedGenerated = new Map([
  ['/glossary.html', terms.map(term => term.key)],
  ['/contribute/index.html', ecosystem?.open_problems?.map(item => item.id) ?? []],
  ['/ecosystem/index.html', ecosystem?.program_map?.map(item => item.id) ?? []],
]);
for (const route of ['/glossary.html', '/contribute/index.html', '/ecosystem/index.html']) {
  const page = pages.get(route);
  if (!page) continue;
  try {
    const generated = await renderDynamicPage(route, page);
    for (const id of generated.ids) page.generated.add(id);
    const missing = (expectedGenerated.get(route) ?? []).find(id => id && !page.generated.has(id));
    if (missing) errors.push({ from: route, url: '#' + missing, reason: 'dynamic page did not render expected destination' });
    if (!generated.hashchange) errors.push({ from: route, url: '', reason: 'dynamic page does not handle hashchange' });
    const malformed = await renderDynamicPage(route, page, '#%');
    if (generated.ids.size && [...generated.ids].some(id => !malformed.ids.has(id))) {
      errors.push({ from: route, url: '#%', reason: 'malformed fragment prevented rendered destinations' });
    }
  } catch (error) {
    errors.push({ from: route, url: '', reason: 'dynamic page failed to render: ' + error.message });
  }
}

// Search, study plans, lesson files, paper pages and agent feeds publish
// root-relative URLs, some of which have no static anchor in the HTML.
function visit(value, from) {
  if (Array.isArray(value)) value.forEach((v,i) => visit(v,from+'['+i+']'));
  else if (value && typeof value === 'object') {
    for (const [key,v] of Object.entries(value)) visit(v,from+'.'+key);
  } else if (typeof value==='string' && (value.startsWith('/') || /^https?:\/\/\S+$/.test(value))) {
    links.push([from,value]);
  }
}
for (const [name,doc] of data) visit(doc,name);
for (const name of ['/.well-known/agent.json','/routes.json']) {
  if (fs.existsSync(path.join(site.rootDir,name))) visit(JSON.parse(read(name)),name);
}
for (const t of terms) {
  for (const decl of t.lean_decls ?? []) links.push(['/glossary.html','/lean/explorer.html?node='+encodeURIComponent(decl)]);
}

// Match the static QA server's forced rules, files, directory indexes and
// ordinary redirects in that order. Keep an exact-case index even on macOS.
const files = new Set(fs.readdirSync(site.rootDir,{recursive:true,withFileTypes:true})
  .filter(f=>f.isFile()).map(f=>'/'+path.relative(site.rootDir,path.join(f.parentPath,f.name)).split(path.sep).join('/')));

// Include the plain-text agent feeds and legacy bookmarks. Exercise splats
// against actual files so the check also detects a missing target directory.
for (const name of ['/llms.txt','/llms-full.txt','/agents.txt']) {
  if (!files.has(name)) continue;
  for (const [,url] of read(name).matchAll(/(?:^|[\s`(])(\/[\w.?#%=&/-]+)/gm)) {
    if (url.slice(1).includes('/') || url.includes('.')) links.push([name,url.replace(/\.+$/,'')]);
  }
}
for (const {from,to} of site.redirects) {
  if (!from.includes('*')) {
    links.push(['/_redirects',from],['/_redirects',to]);
  } else {
    const [prefix] = to.split(':splat');
    const targets = [...files].filter(f=>f.startsWith(prefix)&&f.endsWith('.html'));
    if (!targets.length) errors.push({from,url:to,reason:'empty wildcard redirect target'});
    for (const f of targets) links.push(['/_redirects',from.replace('*',f.slice(prefix.length))]);
  }
}
for (const file of files) {
  if (!file.endsWith('.css')) continue;
  for (const [,url] of read(file).matchAll(/\burl\(\s*["']?([^"'()\s]+)["']?\s*\)/g))
    if (!url.startsWith('data:') && !url.startsWith('#')) links.push([file,url]);
}

// Literal destinations in tooltips, lab symbols, menus and theorem cards.
// Skip partial strings that are followed by concatenation or interpolated.
// Lab scripts are emitted under /labs/**/*.js and can fetch data relative to
// their own page; JS modules may also call root-relative data endpoints.
const destinations = /\b(?:link|href|url)\s*[:=]\s*(["'`])(\/[^"'`$\s]*)\1(?!\s*\+)/g;
const fetchTargets = /\bfetch\(\s*(["'`])([^"'`$\s]+)\1/g;
for (const file of files) {
  if (!file.endsWith('.js') || !(file.startsWith('/js/') || file.startsWith('/labs/'))) continue;
  const text = read(file);
  for (const [, ,url] of text.matchAll(destinations)) {
    links.push([file,decode(url)]);
    counts.scriptLinks++;
  }
  for (const [, ,url] of text.matchAll(fetchTargets)) {
    if (url.startsWith('/') || (file.startsWith('/labs/') && !/^[a-z][\w+.-]*:/i.test(url) && !url.startsWith('//'))) {
      links.push([file,decode(url)]);
      counts.scriptLinks++;
    }
  }
}
function check(from, raw) {
  const url = new URL(raw, new URL(from,origin));
  if (!raw.trim() || raw.trim()==='#' || url.protocol==='javascript:') return 'placeholder';
  if (url.protocol==='data:') return;
  if (url.origin!==origin) {
    counts.external++;
    if (url.protocol==='https:') external.add(url.href);
    return;
  }
  counts.local++;
  let pathname = decodeURIComponent(url.pathname);
  const seen = new Set();
  while (true) {
    if (seen.has(pathname)) return 'redirect cycle';
    seen.add(pathname);
    const file = files.has(pathname) ? pathname : pathname.replace(/\/?$/, '/index.html');
    const redirect = matchRedirect(site.redirects,pathname,{forcedOnly:true}) ??
      (!files.has(file) && matchRedirect(site.redirects,pathname));
    if (!redirect) {
      if (!files.has(file)) return 'missing file or directory index';
      pathname = file;
      break;
    }
    if (!redirect.location.startsWith('/')) return 'redirect outside local site';
    const redirected = new URL(redirect.location,origin);
    if (redirected.hash) url.hash = redirected.hash;
    if (redirected.search) url.search = redirected.search;
    pathname = decodeURIComponent(redirected.pathname);
  }
  const fragment = decodeURIComponent(url.hash.slice(1));
  if (from.startsWith('/data/search_index.json.lean_modules[')) {
    counts.modules++;
    const id = url.searchParams.get('q');
    if (pathname !== '/lean/explorer.html' || !modules.has(id)) return 'unknown Lean module destination';
  }
  const decl = url.searchParams.get('node') ?? (fragment.startsWith('node=') ? fragment.slice(5) : null);
  if (decl !== null && pathname.startsWith('/lean/')) {
    counts.declarations++;
    if (!declarations.has(decl)) return 'unknown Lean declaration';
    if (fragment.startsWith('node=')) return;
  }
  const target = pages.get(pathname);
  if (fragment && target) {
    counts.fragments++;
    if (target.ids.has(fragment) || fragment.toLowerCase()==='top') return;
    if (target.generated.has(fragment)) { counts.generated++; return; }
    return 'missing HTML fragment';
  }
}
for (const [from,raw] of links) {
  try {
    const reason = check(from,raw);
    if (reason) errors.push({from,url:raw,reason});
  } catch (e) {
    errors.push({from,url:raw,reason:e.message});
  }
}
if (args.includes('--external')) {
  const {checkExternal} = await import('./check_external_links.mjs');
  const result = await checkExternal(external);
  counts.network = result.counts;
  errors.push(...result.errors);
}
if (args.includes('--json')) console.log(JSON.stringify({counts,errors},null,2));
else {
  console.log('Site destination audit', counts);
  for (const e of errors) console.error(e.from, '→', e.url, '—', e.reason);
  console.log(errors.length+' unresolved destinations.'+(args.includes('--external') ? '' : ' External sites and runtime behaviour require separate checks.'));
}
if (errors.length) process.exitCode = 1;
