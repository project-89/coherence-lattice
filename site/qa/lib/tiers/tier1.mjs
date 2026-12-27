import { execFileSync } from 'node:child_process';
import { attachCollectors, scrollToBoot, sleep } from '../browser.mjs';
import { inspectPageDom } from '../discover.mjs';
import { decodePng, distinctColors, nonBlankRatio } from '../png.mjs';

async function openAllDetails(page) {
  await page.evaluate(async () => {
    const all = [...document.querySelectorAll('details')];
    for (const d of all) d.open = true;
    if (all.length) {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
  });
}

function checkFiniteJson(val, path = '$') {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return `Non-finite number at ${path}: ${val}`;
    return null;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      const err = checkFiniteJson(val[i], `${path}[${i}]`);
      if (err) return err;
    }
    return null;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) {
      const err = checkFiniteJson(v, `${path}.${k}`);
      if (err) return err;
    }
  }
  return null;
}

export async function runTier1({ site, server, page, options }) {
  const checks = [];
  const addCheck = (route, name, passed, detail = '') => {
    checks.push({ tier: 1, route, name, passed, detail });
  };

  // 1. Validate data/*.json bundles (unless --skip-data)
  if (!options.skipData) {
    if (site.dataFiles.length === 0 && !options.smoke) {
      addCheck('/data/', 'data-json-discovery', false, 'No data/*.json files found (pass --skip-data for legacy targets)');
    }
    for (const df of site.dataFiles) {
      try {
        const res = await fetch(`${server.baseUrl}${df.relPath}`);
        const raw = await res.text();
        if (res.status !== 200) {
          addCheck(df.relPath, 'data-json-http-200', false, `Expected 200, got ${res.status}`);
          continue;
        }
        if (/\b(?:NaN|Infinity|-Infinity)\b/.test(raw.replace(/"(?:[^"\\]|\\.)*"/g, '""'))) {
          addCheck(df.relPath, 'data-json-valid', false, 'Unquoted NaN/Infinity literal found in JSON');
          continue;
        }
        const parsed = JSON.parse(raw);
        const isNonEmpty = Array.isArray(parsed) ? parsed.length > 0 : parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0;
        if (!isNonEmpty) {
          addCheck(df.relPath, 'data-json-valid', false, 'Parsed JSON is empty');
          continue;
        }
        const finiteErr = checkFiniteJson(parsed);
        if (finiteErr) {
          addCheck(df.relPath, 'data-json-valid', false, finiteErr);
          continue;
        }
        addCheck(df.relPath, 'data-json-valid', true, 'HTTP 200, valid non-empty finite JSON');
      } catch (err) {
        addCheck(df.relPath, 'data-json-valid', false, err.message);
      }
    }
  }

  const collectors = attachCollectors(page, server.baseUrl);
  const internalLinkPool = new Map(); // pathname -> { pathname, hashes: Set, sources: Set }
  const routeCapabilities = new Map();

  await page.setViewport({ width: 1280, height: 800 });

  for (const r of site.routes) {
    collectors.reset();
    let navStatus = 0;
    try {
      const response = await page.goto(`${server.baseUrl}${r.urlPath}`, {
        waitUntil: 'networkidle0',
        timeout: 30000,
      });
      navStatus = response ? response.status() : 0;
    } catch (err) {
      addCheck(r.urlPath, 'route-http-200', false, `Navigation error: ${err.message}`);
      continue;
    }

    addCheck(
      r.urlPath,
      'route-http-200',
      navStatus === 200,
      navStatus === 200 ? 'HTTP 200' : `Expected HTTP 200, got ${navStatus}`
    );

    await openAllDetails(page);
    await scrollToBoot(page);

    // Runtime & asset errors
    const st = collectors.state;
    const runtimeErrors = [
      ...st.consoleErrors.map((e) => `console.error: ${e}`),
      ...st.pageErrors.map((e) => `pageerror: ${e}`),
      ...st.requestFailed.map((e) => `requestfailed: ${e.url} (${e.errorText})`),
      ...st.httpErrors.map((e) => `http-${e.status}: ${e.url}`),
    ];
    addCheck(
      r.urlPath,
      'zero-runtime-asset-errors',
      runtimeErrors.length === 0,
      runtimeErrors.length === 0 ? '0 errors' : runtimeErrors.slice(0, 3).join(' | ')
    );

    if (!options.allowExternal) {
      addCheck(
        r.urlPath,
        'zero-external-requests',
        st.externalRequests.length === 0,
        st.externalRequests.length === 0
          ? '0 external origins'
          : `External requests: ${st.externalRequests.map((x) => x.url).slice(0, 3).join(', ')}`
      );
    }

    // KaTeX & raw $$ / TeX check (currency & code safe)
    const mathCheck = await page.evaluate(() => {
      const SKIP_TAGS = new Set([
        'SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'KBD', 'SAMP', 'TEXTAREA', 'SVG',
      ]);
      const inClosedDetails = (node) => {
        let cur = node.parentElement;
        while (cur) {
          if (cur.tagName === 'DETAILS' && !cur.open) return true;
          cur = cur.parentElement;
        }
        return false;
      };
      const isSkipped = (node) => {
        const allowCollapsed = inClosedDetails(node);
        let cur = node.parentElement;
        while (cur) {
          if (SKIP_TAGS.has(cur.tagName)) return true;
          if (
            cur.classList &&
            (cur.classList.contains('katex') ||
              cur.classList.contains('katex-mathml') ||
              cur.classList.contains('katex-html'))
          ) {
            return true;
          }
          if (cur.tagName.toLowerCase() === 'annotation') return true;
          const cs = window.getComputedStyle(cur);
          if (!allowCollapsed && (cs.display === 'none' || cs.visibility === 'hidden')) return true;
          cur = cur.parentElement;
        }
        return false;
      };

      const violations = [];
      const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const text = n.nodeValue || '';
        if (!text.trim()) continue;
        if (isSkipped(n)) continue;

        if (/\$\$/.test(text)) {
          violations.push(`Raw $$ delimiter: "${text.trim().slice(0, 80)}"`);
          continue;
        }
        if (/\\\[[\s\S]{1,400}?\\\]/.test(text) || /\\\([\s\S]{1,250}?\\\)/.test(text)) {
          violations.push(`Raw \\[...\\] or \\(...\\) TeX: "${text.trim().slice(0, 80)}"`);
          continue;
        }
        if (/\\(?:frac|sum|int|prod|partial|nabla|alpha|beta|gamma|delta|theta|lambda|rho|phi|psi|omega|cdot|times|leq|geq|neq|approx|equiv|mathbb|mathcal|text|sqrt)\b/.test(text)) {
          violations.push(`Raw TeX command: "${text.trim().slice(0, 80)}"`);
          continue;
        }
        const inlineDollarRe = /\$([^\s$][^$\n]{0,120}?[^\s$])\$/g;
        let m;
        while ((m = inlineDollarRe.exec(text)) !== null) {
          const inner = m[1];
          const isCurrency = /^\d[\d,.]*(?:[kKmMbB])?$/.test(inner);
          const hasMathMarkers = /[\\^_{}=]|\\[a-zA-Z]+/.test(inner);
          if (!isCurrency && hasMathMarkers) {
            violations.push(`Raw inline $...$: "$${inner}$"`);
            break;
          }
        }
      }

      const katexErrors = document.querySelectorAll('.katex-error').length;
      const katexNodes = document.querySelectorAll('.katex');
      let katexCssLoaded = true;
      let katexCssDetail = 'no .katex nodes';
      if (katexNodes.length > 0) {
        const mathml = document.querySelector('.katex .katex-mathml');
        if (mathml) {
          const mr = mathml.getBoundingClientRect();
          const ms = window.getComputedStyle(mathml);
          const hidden =
            mr.width <= 2 ||
            mr.height <= 2 ||
            ms.display === 'none' ||
            (ms.overflow === 'hidden' && (mr.width <= 2 || mr.height <= 2));
          if (!hidden) {
            katexCssLoaded = false;
            katexCssDetail = `.katex-mathml not hidden (w=${mr.width}, h=${mr.height}, overflow=${ms.overflow})`;
          } else {
            katexCssDetail = `${katexNodes.length} .katex nodes rendered with hidden mathml`;
          }
        } else {
          katexCssDetail = `${katexNodes.length} .katex nodes`;
        }
      }

      return { violations, katexErrors, katexCssLoaded, katexCssDetail, katexCount: katexNodes.length };
    });

    const mathOk =
      mathCheck.violations.length === 0 &&
      mathCheck.katexErrors === 0 &&
      mathCheck.katexCssLoaded;
    addCheck(
      r.urlPath,
      'katex-and-no-raw-tex',
      mathOk,
      mathOk
        ? mathCheck.katexCssDetail
        : [
            ...mathCheck.violations.slice(0, 2),
            mathCheck.katexErrors > 0 ? `.katex-error=${mathCheck.katexErrors}` : '',
            !mathCheck.katexCssLoaded ? mathCheck.katexCssDetail : '',
          ]
            .filter(Boolean)
            .join(' | ')
    );

    // Canvas non-blank check (supports both 2D & WebGL via elementHandle.screenshot + zlib PNG)
    const canvasMeta = await page.evaluate(async () => {
      // All <details> disclosures were opened before measurement; Chromium can
      // report layout boxes for closed disclosure contents, but captures and
      // interactions require them to be open.
      const isDisplayed = (el) => {
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const st = window.getComputedStyle(cur);
          if (st.display === 'none' || st.visibility === 'hidden') return false;
          cur = cur.parentElement;
        }
        return true;
      };
      const list = [];
      document.querySelectorAll('canvas').forEach((c, idx) => {
        if (!isDisplayed(c)) return;
        c.setAttribute('data-qa-canvas', String(idx));
        const r = c.getBoundingClientRect();
        list.push({
          idx,
          id: c.id || `canvas-${idx}`,
          attrW: c.width,
          attrH: c.height,
          rectW: Math.round(r.width),
          rectH: Math.round(r.height),
        });
      });
      return list;
    });

    if (/^\/papers\/(?:the-platonic-manifold\/)?(?:index\.html)?$/.test(r.urlPath)) {
      const selector = 'canvas[data-paper-visual="the-platonic-manifold"]';
      const sentences = await page.evaluate(sel => document.querySelector(sel)?.dataset.sentenceCount, selector);
      addCheck(r.urlPath, 'flagship-real-sentences', sentences === '400',
        `Flagship dataset contains ${sentences || 'no'} loaded sentences`);
    }

    if (canvasMeta.length > 0) {
      const canvasFailures = [];
      for (const cm of canvasMeta) {
        if (cm.attrW <= 0 || cm.attrH <= 0 || cm.rectW < 20 || cm.rectH < 20) {
          canvasFailures.push(`${cm.id} collapsed (${cm.attrW}x${cm.attrH}, css ${cm.rectW}x${cm.rectH})`);
          continue;
        }
        const handle = await page.$(`[data-qa-canvas="${cm.idx}"]`);
        if (!handle) {
          canvasFailures.push(`${cm.id} handle disappeared`);
          continue;
        }
        await page.evaluate(
          (idx) => document.querySelector(`[data-qa-canvas="${idx}"]`)?.scrollIntoView({ block: 'center' }),
          cm.idx
        );
        await sleep(120);
        const pngBuf = await handle.screenshot();
        const decoded = decodePng(pngBuf);
        const colors = distinctColors(decoded);
        const ratio = nonBlankRatio(decoded);
        if (colors < 2 || ratio <= 0.0005) {
          canvasFailures.push(`${cm.id} blank (distinctColors=${colors}, nonBlank=${ratio.toFixed(4)})`);
        }
      }
      addCheck(
        r.urlPath,
        'canvases-non-blank',
        canvasFailures.length === 0,
        canvasFailures.length === 0
          ? `${canvasMeta.length} visible canvas(es) non-blank`
          : canvasFailures.join(' | ')
      );
    } else {
      addCheck(r.urlPath, 'canvases-non-blank', true, '0 visible canvases');
    }

    // SVG health check
    const svgCheck = await page.evaluate(() => {
      const isDisplayed = (el) => {
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const cs = window.getComputedStyle(cur);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
          cur = cur.parentElement;
        }
        return true;
      };
      const svgs = [...document.querySelectorAll('svg')].filter(isDisplayed);
      const failures = [];
      const ATTRS = ['d', 'points', 'x', 'y', 'cx', 'cy', 'r', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'transform'];
      svgs.forEach((svg, idx) => {
        const id = svg.id || `svg-${idx}`;
        const r = svg.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) {
          failures.push(`${id} zero bounding box`);
          return;
        }
        const geomCount = svg.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse, text').length;
        if (geomCount === 0) {
          failures.push(`${id} has 0 geometry elements`);
          return;
        }
        try {
          const bbox = svg.getBBox();
          if (bbox.width <= 0 && bbox.height <= 0) {
            failures.push(`${id} empty getBBox`);
            return;
          }
        } catch (err) {
          failures.push(`${id} getBBox threw: ${err.message}`);
          return;
        }
        const allEls = [svg, ...svg.querySelectorAll('*')];
        for (const el of allEls) {
          for (const attr of ATTRS) {
            const val = el.getAttribute(attr);
            if (val && /\b(?:NaN|Infinity|undefined)\b/.test(val)) {
              failures.push(`${id} bad attr ${attr}="${val.slice(0, 40)}"`);
              return;
            }
          }
        }
      });
      return { count: svgs.length, failures };
    });

    addCheck(
      r.urlPath,
      'svgs-healthy',
      svgCheck.failures.length === 0,
      svgCheck.failures.length === 0
        ? `${svgCheck.count} visible SVG(s) healthy`
        : svgCheck.failures.join(' | ')
    );

    // Inspect capabilities and gather internal links
    const caps = await inspectPageDom(page, server.baseUrl);
    routeCapabilities.set(r.urlPath, caps);
    for (const lnk of caps.internalLinks) {
      if (lnk.invalid) {
        addCheck(r.urlPath, 'internal-links-valid', false, `Invalid href: ${lnk.rawHref}`);
        continue;
      }
      const key = lnk.pathname;
      if (!internalLinkPool.has(key)) {
        internalLinkPool.set(key, { pathname: key, hashes: new Set(), sources: new Set() });
      }
      const entry = internalLinkPool.get(key);
      entry.sources.add(r.urlPath);
      if (lnk.hash && lnk.hash.length > 1) {
        entry.hashes.add(lnk.hash.slice(1));
      }
    }
  }

  // Verify every discovered internal link resolves (200 or redirect->200) and anchors exist
  const brokenLinks = [];
  for (const [, info] of internalLinkPool) {
    try {
      const res = await fetch(`${server.baseUrl}${info.pathname}`, { redirect: 'follow' });
      if (res.status !== 200) {
        brokenLinks.push(`${info.pathname} -> HTTP ${res.status} (from ${[...info.sources][0]})`);
        continue;
      }
      if (info.hashes.size > 0 && info.pathname.endsWith('.pdf')) {
        // PDF open parameters refer to physical pages, not HTML IDs.
        const metadata = execFileSync('pdfinfo', ['-'], {
          input: Buffer.from(await res.arrayBuffer()), encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' },
        });
        const pages = Number(/^Pages:\s*(\d+)/m.exec(metadata)?.[1]);
        for (const h of info.hashes) {
          const pageNumber = Number(/^page=([1-9]\d*)$/.exec(h)?.[1]);
          if (!(pageNumber <= pages)) brokenLinks.push(`${info.pathname}#${h} invalid PDF page (${pages} pages)`);
        }
        continue;
      }
      if (info.hashes.size > 0) {
        const html = await res.text();
        for (const h of info.hashes) {
          const escaped = h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const idRe = new RegExp(`(?:id|name)\\s*=\\s*["']${escaped}["']`);
          if (!idRe.test(html)) {
            // A client-rendered index can create anchors after fetching its data.
            await page.goto(`${server.baseUrl}${info.pathname}#${h}`, { waitUntil: 'networkidle0' });
            if (!await page.evaluate(id => !!document.getElementById(id), decodeURIComponent(h))) {
              brokenLinks.push(`${info.pathname}#${h} anchor missing (from ${[...info.sources][0]})`);
            }
          }
        }
      }
    } catch (err) {
      brokenLinks.push(`${info.pathname} -> fetch failed: ${err.message}`);
    }
  }

  addCheck(
    '/',
    'internal-links-and-anchors',
    brokenLinks.length === 0,
    brokenLinks.length === 0
      ? `${internalLinkPool.size} unique internal targets verified`
      : brokenLinks.slice(0, 8).join(' | ')
  );

  return { checks, routeCapabilities };
}
