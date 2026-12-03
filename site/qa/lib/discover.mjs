import fs from 'node:fs';
import path from 'node:path';
import { parseRedirects } from './server.mjs';

const SKIP_DIRS = new Set(['node_modules', '.git', '.DS_Store', 'qa']);

function walkFiles(dir, rootDir, out) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, rootDir, out);
    } else if (entry.isFile()) {
      const relPosix = '/' + path.relative(rootDir, fullPath).split(path.sep).join('/');
      out.push({ relPath: relPosix, fullPath });
    }
  }
}

export function discoverSite(targetDir) {
  if (!fs.existsSync(targetDir)) {
    throw new Error(`Target directory does not exist: ${targetDir}`);
  }
  const realRoot = fs.realpathSync(targetDir);
  const allFiles = [];
  walkFiles(realRoot, realRoot, allFiles);

  const routes = allFiles
    .filter((f) => f.relPath.endsWith('.html') || f.relPath.endsWith('.htm'))
    .map((f) => ({
      route: f.relPath,
      urlPath: f.relPath === '/index.html' ? '/' : f.relPath,
      filePath: f.fullPath,
    }))
    .sort((a, b) => {
      if (a.urlPath === '/') return -1;
      if (b.urlPath === '/') return 1;
      return a.route.localeCompare(b.route);
    });

  const dataFiles = allFiles
    .filter((f) => f.relPath.startsWith('/data/') && f.relPath.endsWith('.json'))
    .sort((a, b) => a.relPath.localeCompare(b.relPath));

  const redirectsPath = path.join(realRoot, '_redirects');
  const redirects = parseRedirects(redirectsPath);

  return {
    rootDir: realRoot,
    routes,
    dataFiles,
    redirects,
    hasRedirectsFile: fs.existsSync(redirectsPath),
  };
}

export async function inspectPageDom(page, baseOrigin) {
  return page.evaluate((origin) => {
    const isVisible = (el) => {
      if (!el) return false;
      let cur = el;
      while (cur && cur.nodeType === 1) {
        const st = window.getComputedStyle(cur);
        if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) {
          return false;
        }
        cur = cur.parentElement;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const canvases = [...document.querySelectorAll('canvas')].filter(isVisible);
    const svgs = [...document.querySelectorAll('svg')].filter(isVisible);
    const katexNodes = [...document.querySelectorAll('.katex')];
    const sliders = [...document.querySelectorAll('input[type="range"]')].filter(isVisible);
    const numberInputs = [...document.querySelectorAll('input[type="number"]')].filter(isVisible);
    const buttons = [...document.querySelectorAll('button')].filter(isVisible);
    const selects = [...document.querySelectorAll('select')].filter(isVisible);
    const eqSymbols = [...document.querySelectorAll('.eq-symbol, .eq-sym')].filter(isVisible);
    const themeToggle = document.querySelector(
      '.theme-toggle, [data-theme-toggle], button[aria-label*="theme" i], button[aria-label*="dark" i], button[aria-label*="light" i]'
    );

    const searchInputs = [...document.querySelectorAll('input[type="search"], input[type="text"][placeholder*="search" i], input[type="text"][id*="search" i], input[data-lean-search]')].filter(isVisible);
    const bodyText = document.body?.innerText || '';
    const hasLeanFilter =
      (searchInputs.length > 0 && selects.length >= 2) ||
      Boolean(document.querySelector('[data-lean-explorer], #lean-registry, .lean-explorer'));

    const interactiveContainers = [...document.querySelectorAll('figure, .figure, .fig, .interactive-panel, .demo, .sim, .lab, .interactive, .panel-wrap, .viz')]
      .filter((c) => c.querySelector('input[type="range"], input[type="number"], select, button'));

    const internalLinks = [];
    for (const a of document.querySelectorAll('a[href]')) {
      const rawHref = a.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) {
        continue;
      }
      try {
        const resolved = new URL(rawHref, window.location.href);
        if (resolved.origin !== origin) continue;
        internalLinks.push({
          rawHref,
          pathname: resolved.pathname,
          hash: resolved.hash,
          text: (a.textContent || '').trim().slice(0, 80),
        });
      } catch {
        internalLinks.push({
          rawHref,
          invalid: true,
          text: (a.textContent || '').trim().slice(0, 80),
        });
      }
    }

    return {
      title: document.title || '',
      hasCanvas: canvases.length,
      hasSvg: svgs.length,
      hasKatex: katexNodes.length,
      hasSliders: sliders.length,
      hasNumberInputs: numberInputs.length,
      hasButtons: buttons.length,
      hasSelects: selects.length,
      hasEqSymbols: eqSymbols.length,
      hasThemeToggle: Boolean(themeToggle),
      hasLeanFilter,
      interactiveContainerCount: interactiveContainers.length,
      internalLinks,
      textLength: bodyText.length,
    };
  }, baseOrigin);
}
