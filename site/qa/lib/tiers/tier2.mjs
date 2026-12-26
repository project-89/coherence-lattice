import fs from 'node:fs';
import path from 'node:path';
import { attachCollectors, launchWebGLBrowser, scrollToBoot, sleep } from '../browser.mjs';
import { decodePng, distinctColors, nonBlankRatio } from '../png.mjs';

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844 },
];

function routeToSlug(urlPath) {
  let s = String(urlPath || '/').replace(/^\/+/, '').replace(/\.html?$/i, '');
  if (!s || s.endsWith('/')) s += 'index';
  return s.replace(/[^a-zA-Z0-9._-]+/g, '__');
}

async function openAllDetails(page) {
  await page.evaluate(async () => {
    const all = [...document.querySelectorAll('details')];
    for (const d of all) d.open = true;
    if (all.length) {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
  });
}

export async function runTier2({ site, server, page, options = {} }) {
  const checks = [];
  const addCheck = (route, name, passed, detail = '') => {
    checks.push({ tier: 2, route, name, passed, detail });
  };

  const collectors = attachCollectors(page, server.baseUrl);
  const screenshotsDir = options.screenshotsDir ? path.resolve(options.screenshotsDir) : '';
  const screenshotManifest = [];
  if (screenshotsDir) {
    for (const vp of VIEWPORTS) {
      fs.mkdirSync(path.join(screenshotsDir, vp.name), { recursive: true });
    }
  }

  // 1. Desktop (1280x800) & Mobile (390x844) layout, overflow, and interactive control checks
  for (const vp of VIEWPORTS) {
    await page.setViewport({ width: vp.width, height: vp.height });

    for (const r of site.routes) {
      collectors.reset();
      try {
        await page.goto(`${server.baseUrl}${r.urlPath}`, {
          waitUntil: 'networkidle0',
          timeout: 30000,
        });
      } catch (err) {
        addCheck(r.urlPath, `viewport-${vp.name}-load`, false, err.message);
        continue;
      }

      await openAllDetails(page);
      await scrollToBoot(page, { step: 600, delayMs: 60, settleMs: 200 });

      if (screenshotsDir) {
        await page.evaluate(() => window.scrollTo(0, 0));
        await sleep(100);
        const slug = routeToSlug(r.urlPath);
        const relFile = `${vp.name}/${slug}.png`;
        const absFile = path.join(screenshotsDir, relFile);
        await page.screenshot({ path: absFile, fullPage: true });
        screenshotManifest.push({
          route: r.urlPath,
          viewport: vp.name,
          width: vp.width,
          height: vp.height,
          file: relFile,
        });
      }

      const layoutAudit = await page.evaluate(() => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const sw = document.documentElement.scrollWidth;
        const hasOverflow = sw > vw + 1;

        const isDisplayed = (el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden') return false;
            cur = cur.parentElement;
          }
          return true;
        };

        const isScrollableX = (el) => {
          let cur = el.parentElement;
          while (cur && cur !== document.documentElement) {
            const cs = window.getComputedStyle(cur);
            if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') return true;
            cur = cur.parentElement;
          }
          return false;
        };

        const offenders = [];
        if (hasOverflow) {
          for (const el of document.querySelectorAll('body *')) {
            if (!isDisplayed(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.right > vw + 1 && !isScrollableX(el)) {
              offenders.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''} (right=${Math.round(r.right)} > ${vw})`);
              if (offenders.length >= 5) break;
            }
          }
        }

        const controlIssues = [];
        const controls = [...document.querySelectorAll('button, input, select, textarea, .eq-symbol, .eq-sym, [role="button"], [role="tab"]')];
        let checkedControls = 0;

        for (let i = 0; i < controls.length; i++) {
          const el = controls[i];
          if (el.tagName === 'INPUT' && el.type === 'hidden') continue;
          if (!isDisplayed(el)) continue;
          const r = el.getBoundingClientRect();
          checkedControls++;
          const label = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : ''}`;

          if (r.width < 8 || r.height < 8) {
            controlIssues.push(`${label} collapsed (${Math.round(r.width)}x${Math.round(r.height)})`);
            continue;
          }

          const inScrollX = isScrollableX(el);
          if (!inScrollX && (r.left < -1 || r.right > vw + 1)) {
            controlIssues.push(`${label} outside viewport (${Math.round(r.left)}..${Math.round(r.right)} vs 0..${vw})`);
            continue;
          }

          // Check overflow: hidden|clip ancestors (horizontal and vertical)
          let anc = el.parentElement;
          let clipped = false;
          while (anc && anc !== document.body && anc !== document.documentElement) {
            const acs = window.getComputedStyle(anc);
            if (acs.overflowX === 'hidden' || acs.overflowX === 'clip') {
              const ar = anc.getBoundingClientRect();
              if (r.left < ar.left - 1 || r.right > ar.right + 1) {
                controlIssues.push(`${label} clipped by ${anc.tagName.toLowerCase()} (${Math.round(r.right)} > ${Math.round(ar.right)})`);
                clipped = true;
                break;
              }
            }
            if (acs.overflowY === 'hidden' || acs.overflowY === 'clip') {
              const ar = anc.getBoundingClientRect();
              if (r.top < ar.top - 1 || r.bottom > ar.bottom + 1) {
                controlIssues.push(`${label} clipped vertically by ${anc.tagName.toLowerCase()} (${Math.round(r.top)}..${Math.round(r.bottom)} vs ${Math.round(ar.top)}..${Math.round(ar.bottom)})`);
                clipped = true;
                break;
              }
            }
            anc = anc.parentElement;
          }
          if (clipped) continue;

          // Center-point hit test
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          const r2 = el.getBoundingClientRect();
          const cx = r2.left + r2.width / 2;
          const cy = r2.top + r2.height / 2;
          if (cx >= 0 && cx <= vw && cy >= 0 && cy <= vh) {
            const hit = document.elementFromPoint(cx, cy);
            const labelMatch = el.labels ? [...el.labels].some((l) => l.contains(hit)) : false;
            if (hit && hit !== el && !el.contains(hit) && !hit.contains(el) && !labelMatch) {
              controlIssues.push(`${label} occluded at (${Math.round(cx)},${Math.round(cy)}) by ${hit.tagName.toLowerCase()}${hit.id ? '#' + hit.id : ''}`);
            }
          }
        }

        return {
          vw,
          sw,
          hasOverflow,
          offenders,
          checkedControls,
          controlIssues,
        };
      });

      addCheck(
        r.urlPath,
        `no-horizontal-overflow-${vp.name}`,
        !layoutAudit.hasOverflow,
        !layoutAudit.hasOverflow
          ? `scrollWidth ${layoutAudit.sw} <= ${layoutAudit.vw}`
          : `scrollWidth ${layoutAudit.sw} > ${layoutAudit.vw}: ${layoutAudit.offenders.join(', ')}`
      );

      addCheck(
        r.urlPath,
        `controls-unclipped-hit-test-${vp.name}`,
        layoutAudit.controlIssues.length === 0,
        layoutAudit.controlIssues.length === 0
          ? `${layoutAudit.checkedControls} controls OK`
          : layoutAudit.controlIssues.slice(0, 4).join(' | ')
      );

      // Desktop table word-wrap & .table-scroll overflow invariants (non-smoke)
      if (!options.smoke && vp.name === 'desktop') {
        const deskTableAudit = await page.evaluate(() => {
          const isVisibleEl = (el) => {
            if (!el) return false;
            let cur = el;
            while (cur && cur.nodeType === 1) {
              const st = window.getComputedStyle(cur);
              if (st.display === 'none' || st.visibility === 'hidden') return false;
              cur = cur.parentElement;
            }
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          };

          const issues = [];
          let checkedTables = 0;
          let checkedWords = 0;
          let checkedWrappers = 0;

          for (const wrap of document.querySelectorAll('.table-scroll')) {
            if (!isVisibleEl(wrap)) continue;
            const tbl = wrap.querySelector('.evidence-table, table');
            if (!tbl || !isVisibleEl(tbl)) continue;
            checkedWrappers++;
            if (wrap.clientWidth < tbl.scrollWidth - 1) {
              issues.push(
                `.table-scroll overflow (${tbl.id || tbl.className || 'table'}): clientW=${wrap.clientWidth} < scrollW=${tbl.scrollWidth}`
              );
            }
          }

          for (const tbl of document.querySelectorAll('.evidence-table')) {
            if (!isVisibleEl(tbl)) continue;
            checkedTables++;
            const cells = tbl.querySelectorAll('th, td:first-child');
            for (const cell of cells) {
              if (!isVisibleEl(cell)) continue;
              const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
              let node;
              while ((node = walker.nextNode())) {
                const parent = node.parentElement;
                if (!parent || parent.closest('code, .katex, .katex-mathml, math, svg')) continue;
                const text = node.nodeValue || '';
                const wordRe = /[A-Za-z]{7,}/g;
                let m;
                while ((m = wordRe.exec(text)) !== null) {
                  const range = document.createRange();
                  range.setStart(node, m.index);
                  range.setEnd(node, m.index + m[0].length);
                  const rects = [...range.getClientRects()].filter((rc) => rc.width > 0.5 && rc.height > 0.5);
                  checkedWords++;
                  if (rects.length !== 1) {
                    const cellW = Math.round(cell.getBoundingClientRect().width);
                    issues.push(`split "${m[0]}" (${rects.length} rects, cellW=${cellW}px)`);
                    if (issues.length >= 6) break;
                  }
                }
                if (issues.length >= 6) break;
              }
              if (issues.length >= 6) break;
            }
          }

          return { checkedTables, checkedWrappers, checkedWords, issues };
        });

        if (deskTableAudit.checkedTables > 0 || deskTableAudit.checkedWrappers > 0) {
          addCheck(
            r.urlPath,
            'desktop-evidence-table-no-midword-wrap',
            deskTableAudit.issues.length === 0,
            deskTableAudit.issues.length === 0
              ? `${deskTableAudit.checkedTables} tables, ${deskTableAudit.checkedWrappers} wrappers, ${deskTableAudit.checkedWords} words intact`
              : deskTableAudit.issues.slice(0, 4).join(' | ')
          );
        }
      }

      // Mobile table & Lean SVG legibility invariants (non-smoke)
      if (!options.smoke && vp.name === 'mobile') {
        const mobExtras = await page.evaluate(() => {
          const vw = window.innerWidth;
          const tblIssues = [];
          let tblCount = 0;
          for (const tbl of document.querySelectorAll('.evidence-table')) {
            const st = window.getComputedStyle(tbl);
            if (st.display === 'none' || tbl.closest('[hidden]')) continue;
            const r = tbl.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) continue;
            tblCount++;
            if (tbl.scrollWidth > tbl.clientWidth + 2 || r.right > vw + 2) {
              tblIssues.push(`${tbl.id || tbl.className}: scrollW=${tbl.scrollWidth} clientW=${tbl.clientWidth} right=${Math.round(r.right)}/${vw}`);
            }
          }
          let leanSvgIssue = null;
          const dagSvg = document.getElementById('lean-dag-svg');
          if (dagSvg) {
            const dr = dagSvg.getBoundingClientRect();
            const vb = dagSvg.getAttribute('viewBox') || '';
            const vbW = Number(vb.split(/\s+/)[2] || 1120);
            const scale = dr.width / vbW;
            const txt = dagSvg.querySelector('g[data-svg-node] text');
            const fsAttr = txt ? Number(txt.getAttribute('font-size') || 10.2) : 10.2;
            const effPx = fsAttr * scale;
            if (effPx < 9.5) {
              leanSvgIssue = `effective text=${effPx.toFixed(2)}px (< 9.5px, svgWidth=${Math.round(dr.width)}px)`;
            }
          }
          return { tblCount, tblIssues, leanSvgIssue };
        });

        if (mobExtras.tblCount > 0) {
          addCheck(
            r.urlPath,
            'mobile-evidence-table-unclipped',
            mobExtras.tblIssues.length === 0,
            mobExtras.tblIssues.length === 0 ? `${mobExtras.tblCount} visible .evidence-table fit 390px` : mobExtras.tblIssues.slice(0, 2).join(' | ')
          );
        }
        if (mobExtras.leanSvgIssue !== null) {
          addCheck(r.urlPath, 'mobile-lean-svg-readable', false, mobExtras.leanSvgIssue);
        } else if (r.urlPath.includes('/lean/02-explorer') || r.urlPath.includes('/lean/sections/02-registry-explorer')) {
          addCheck(r.urlPath, 'mobile-lean-svg-readable', true, '#lean-dag-svg effective text >= 9.5px on 390px');
        }
      }
    }
  }

  if (screenshotsDir) {
    const manifestPath = path.join(screenshotsDir, 'manifest.json');
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(
        {
          timestamp: new Date().toISOString(),
          target: site.rootDir,
          count: screenshotManifest.length,
          screenshots: screenshotManifest,
        },
        null,
        2
      )
    );
    const expectedCount = site.routes.length * VIEWPORTS.length;
    const allExist = screenshotManifest.every((m) => fs.existsSync(path.join(screenshotsDir, m.file)));
    addCheck(
      '/',
      'screenshots-captured',
      screenshotManifest.length === expectedCount && allExist && fs.existsSync(manifestPath),
      `${screenshotManifest.length}/${expectedCount} PNGs + manifest.json written to ${screenshotsDir}`
    );
  }

  // 2. Theme toggle round-trip & extreme parameter BVA on desktop (1280x800)
  await page.setViewport({ width: 1280, height: 800 });

  for (const r of site.routes) {
    collectors.reset();
    try {
      await page.goto(`${server.baseUrl}${r.urlPath}`, {
        waitUntil: 'networkidle0',
        timeout: 30000,
      });
    } catch (err) {
      addCheck(r.urlPath, 'tier2-theme-bva-load', false, err.message);
      continue;
    }
    await openAllDetails(page);
    await scrollToBoot(page, { step: 600, delayMs: 50, settleMs: 180 });

    // Theme toggle check
    const themeToggleSel = '.theme-toggle, [data-theme-toggle], button[aria-label*="theme" i], button[aria-label*="dark" i], button[aria-label*="light" i]';
    const hasToggle = await page.$(themeToggleSel);
    if (hasToggle) {
      const readThemeState = () =>
        page.evaluate(() => ({
          attr: document.documentElement.getAttribute('data-theme') || '',
          bg: window.getComputedStyle(document.body).backgroundColor,
          fg: window.getComputedStyle(document.body).color,
        }));

      const before = await readThemeState();
      await hasToggle.click();
      await sleep(200);
      const toggled = await readThemeState();

      // Check ALL visible canvases remain non-blank after theme toggle
      let canvasOkAfterToggle = true;
      let canvasErr = '';
      const canvases = await page.$$('canvas');
      for (const ch of canvases) {
        const vis = await ch.evaluate((c) => {
          let cur = c;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden') return false;
            cur = cur.parentElement;
          }
          const br = c.getBoundingClientRect();
          return br.width >= 20 && br.height >= 20;
        });
        if (!vis) continue;
        const decoded = decodePng(await ch.screenshot());
        if (distinctColors(decoded) < 2 || nonBlankRatio(decoded) <= 0.0005) {
          canvasOkAfterToggle = false;
          canvasErr = 'canvas went blank after theme toggle';
          break;
        }
      }

      // Click again to verify round-trip
      await hasToggle.click();
      await sleep(200);
      const after = await readThemeState();

      const changed = toggled.bg !== before.bg || toggled.fg !== before.fg;
      const contrastOk = toggled.bg !== toggled.fg && after.bg !== after.fg;
      const roundTripOk = after.attr === before.attr && after.bg === before.bg && after.fg === before.fg;
      const noErrors = collectors.state.consoleErrors.length === 0 && collectors.state.pageErrors.length === 0;

      addCheck(
        r.urlPath,
        'theme-toggle-roundtrip',
        changed && contrastOk && roundTripOk && canvasOkAfterToggle && noErrors,
        changed && contrastOk && roundTripOk && canvasOkAfterToggle && noErrors
          ? `${before.attr || before.bg} <-> ${toggled.attr || toggled.bg}`
          : `changed=${changed}, contrast=${contrastOk}, roundTrip=${roundTripOk}, canvas=${canvasOkAfterToggle} ${canvasErr}, errors=${collectors.state.consoleErrors.length + collectors.state.pageErrors.length}`
      );
    }

    // Extreme Parameter BVA (sliders, numeric inputs, search inputs, selects)
    const bvaInfo = await page.evaluate(() => {
      const isVisible = (el) => {
        if (!el) return false;
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const st = window.getComputedStyle(cur);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
          cur = cur.parentElement;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const sliders = [...document.querySelectorAll('input[type="range"]')].filter(isVisible);
      const numbers = [...document.querySelectorAll('input[type="number"]')].filter(isVisible);
      const searches = [...document.querySelectorAll('input[type="search"], input[type="text"][placeholder*="search" i], input[type="text"][id*="search" i], input[data-lean-search]')].filter(isVisible);
      const selects = [...document.querySelectorAll('select')].filter(isVisible);
      return {
        sliders: sliders.length,
        numbers: numbers.length,
        searches: searches.length,
        selects: selects.length,
      };
    });

    if (bvaInfo.sliders + bvaInfo.numbers + bvaInfo.searches + bvaInfo.selects > 0) {
      collectors.reset();
      const bvaFailures = [];

      const findBadBvaOutput = () =>
        page.evaluate(() => {
          const readouts = document.querySelectorAll('.readout, [id*="readout"], [id*="counter"], .val, output, [aria-live]');
          for (const ro of readouts) {
            const txt = ro.textContent || '';
            if (/\b(?:NaN|Infinity|undefined)\b/.test(txt)) {
              return `Readout invalid text: "${txt.slice(0, 60)}"`;
            }
          }
          for (const svg of document.querySelectorAll('svg')) {
            for (const node of [svg, ...svg.querySelectorAll('*')]) {
              for (const attr of ['d', 'points', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height']) {
                const val = node.getAttribute(attr);
                if (val && /\b(?:NaN|Infinity|undefined)\b/.test(val)) {
                  return `SVG attr ${attr} invalid: "${val.slice(0, 40)}"`;
                }
              }
            }
          }
          return null;
        });

      // Test sliders and number inputs at min, 0, max
      const inputCount = bvaInfo.sliders + bvaInfo.numbers;
      for (let i = 0; i < inputCount; i++) {
        const meta = await page.evaluate((idx) => {
          const isVisible = (el) => {
            if (!el) return false;
            let cur = el;
            while (cur && cur.nodeType === 1) {
              const st = window.getComputedStyle(cur);
              if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
              cur = cur.parentElement;
            }
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          };
          const all = [
            ...[...document.querySelectorAll('input[type="range"]')].filter(isVisible),
            ...[...document.querySelectorAll('input[type="number"]')].filter(isVisible),
          ];
          const el = all[idx];
          if (!el) return null;
          el.setAttribute('data-qa-bva-input', String(idx));
          return {
            id: el.id || el.name || `input-${idx}`,
            min: el.min !== '' ? Number(el.min) : 0,
            max: el.max !== '' ? Number(el.max) : 100,
            orig: el.value,
          };
        }, i);
        if (!meta) continue;

        const testVals = [meta.min, meta.max];
        if (meta.min <= 0 && meta.max >= 0 && !testVals.includes(0)) testVals.push(0);

        for (const v of testVals) {
          await page.evaluate(
            ({ idx, val }) => {
              const el = document.querySelector(`[data-qa-bva-input="${idx}"]`);
              if (!el) return;
              const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              setter.call(el, String(val));
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            },
            { idx: i, val: v }
          );
          await sleep(160);
          const badOutput = await findBadBvaOutput();
          if (badOutput) {
            bvaFailures.push(`${meta.id}=${v}: ${badOutput}`);
          }
        }

        // Restore original value
        await page.evaluate(
          ({ idx, val }) => {
            const el = document.querySelector(`[data-qa-bva-input="${idx}"]`);
            if (!el) return;
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
            setter.call(el, String(val));
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          },
          { idx: i, val: meta.orig }
        );
      }

      // Test search inputs with "" and "___invalid_query_zzz___"
      for (let i = 0; i < bvaInfo.searches; i++) {
        for (const q of ['', '___invalid_query_zzz___', '']) {
          await page.evaluate(
            ({ idx, query }) => {
              const isVisible = (el) => {
                if (!el) return false;
                let cur = el;
                while (cur && cur.nodeType === 1) {
                  const st = window.getComputedStyle(cur);
                  if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
                  cur = cur.parentElement;
                }
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
              };
              const all = [...document.querySelectorAll('input[type="search"], input[type="text"][placeholder*="search" i], input[type="text"][id*="search" i], input[data-lean-search]')].filter(isVisible);
              const el = all[idx];
              if (!el) return;
              const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              setter.call(el, query);
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            },
            { idx: i, query: q }
          );
          await sleep(120);
          const badOutput = await findBadBvaOutput();
          if (badOutput) {
            bvaFailures.push(`search[${i}]="${q}": ${badOutput}`);
          }
        }
      }

      // Test selects with first & last options
      for (let i = 0; i < bvaInfo.selects; i++) {
        const selMeta = await page.evaluate((idx) => {
          const isVisible = (el) => {
            if (!el) return false;
            let cur = el;
            while (cur && cur.nodeType === 1) {
              const st = window.getComputedStyle(cur);
              if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
              cur = cur.parentElement;
            }
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          };
          const all = [...document.querySelectorAll('select')].filter(isVisible);
          const sel = all[idx];
          if (!sel || sel.options.length === 0) return null;
          sel.setAttribute('data-qa-bva-sel', String(idx));
          return {
            id: sel.id || sel.name || `select-${idx}`,
            count: sel.options.length,
            orig: sel.value,
          };
        }, i);
        if (!selMeta) continue;

        for (const optIdx of [selMeta.count - 1, 0]) {
          await page.evaluate(
            ({ idx, optIdx }) => {
              const sel = document.querySelector(`[data-qa-bva-sel="${idx}"]`);
              if (!sel) return;
              sel.selectedIndex = optIdx;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            },
            { idx: i, optIdx }
          );
          await sleep(100);
          const badOutput = await findBadBvaOutput();
          if (badOutput) {
            bvaFailures.push(`${selMeta.id}[${optIdx}]: ${badOutput}`);
          }
        }

        await page.evaluate(
          ({ idx, orig }) => {
            const sel = document.querySelector(`[data-qa-bva-sel="${idx}"]`);
            if (!sel) return;
            sel.value = orig;
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          },
          { idx: i, orig: selMeta.orig }
        );
        await sleep(80);
      }

      if (collectors.state.consoleErrors.length > 0 || collectors.state.pageErrors.length > 0) {
        bvaFailures.push(
          `runtime errors: ${[...collectors.state.consoleErrors, ...collectors.state.pageErrors].slice(0, 2).join('; ')}`
        );
      }

      addCheck(
        r.urlPath,
        'bva-extreme-inputs',
        bvaFailures.length === 0,
        bvaFailures.length === 0
          ? `Tested ${bvaInfo.sliders} sliders, ${bvaInfo.numbers} numbers, ${bvaInfo.searches} searches, ${bvaInfo.selects} selects`
          : bvaFailures.slice(0, 3).join(' | ')
      );
    }
  }

  // 3. Netlify _redirects verification
  if (site.redirects.length > 0) {
    for (const rule of site.redirects) {
      let testFrom = rule.from;
      let expectedTo = rule.to;

      if (rule.from.includes('*')) {
        const splatIdx = rule.to.indexOf(':splat');
        const destPrefix = splatIdx >= 0 ? rule.to.slice(0, splatIdx) : rule.to;
        const matchRoute = site.routes.find((rt) => rt.urlPath.startsWith(destPrefix));
        const sampleSplat = matchRoute
          ? matchRoute.urlPath.slice(destPrefix.length).replace(/^\//, '')
          : '01-test.html';
        testFrom = rule.from.replace('*', sampleSplat);
        expectedTo = rule.to.replace(':splat', sampleSplat);
      }

      try {
        const manualRes = await fetch(`${server.baseUrl}${testFrom}`, { redirect: 'manual' });
        if (rule.status === 200) {
          addCheck(
            rule.from,
            'redirect-rule',
            manualRes.status === 200,
            `Expected 200 rewrite, got ${manualRes.status}`
          );
          continue;
        }
        const loc = manualRes.headers.get('location') || '';
        const statusOk = manualRes.status === rule.status;
        const locOk = loc === expectedTo;
        if (!statusOk || !locOk) {
          addCheck(
            rule.from,
            'redirect-rule',
            false,
            `Expected ${rule.status} -> ${expectedTo}, got ${manualRes.status} -> ${loc}`
          );
          continue;
        }

        // Follow redirect chain (only verify 200 if exact rule or if destination route actually exists for splat)
        const followRes = await fetch(`${server.baseUrl}${testFrom}`, { redirect: 'follow' });
        const destExists = !rule.from.includes('*') || site.routes.some((rt) => rt.urlPath === expectedTo);
        if (destExists) {
          const ct = followRes.headers.get('content-type') || '';
          const ok = followRes.status === 200 && ct.includes('text/html');
          addCheck(
            rule.from,
            'redirect-rule',
            ok,
            ok ? `${rule.status} -> ${loc} -> 200` : `Follow failed: HTTP ${followRes.status} (${ct})`
          );
        } else {
          addCheck(rule.from, 'redirect-rule', true, `${rule.status} -> ${loc} (splat rewrite verified)`);
        }
      } catch (err) {
        addCheck(rule.from, 'redirect-rule', false, err.message);
      }
    }
  }

  // 4. Adversarial Tier 2 checks on non-smoke target: WebGL hero, off-screen themechange, Gate 19E canvas clip
  if (!options.smoke) {
    // 4a. WebGL-enabled check on /
    let glBrowser = null;
    try {
      const launched = await launchWebGLBrowser({ browserPath: options.browserPath });
      glBrowser = launched.browser;
      const glPage = await glBrowser.newPage();
      const glCol = attachCollectors(glPage, server.baseUrl);
      await glPage.setViewport({ width: 1280, height: 800 });
      await glPage.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle0', timeout: 30000 });
      await openAllDetails(glPage);
      await sleep(300);
      const glInfo = await glPage.evaluate(() => {
        const c = document.getElementById('canvas-home-lattice');
        if (!c) return { found: false };
        let ctxGl = null;
        try { ctxGl = c.getContext('webgl') || c.getContext('experimental-webgl'); } catch {}
        return {
          found: true,
          hasWebGL: Boolean(ctxGl),
          renderer: ctxGl ? ctxGl.getParameter(ctxGl.RENDERER) : null,
          width: c.width,
          height: c.height,
        };
      });
      const glCanvas = await glPage.$('#canvas-home-lattice');
      const glDecoded = glCanvas ? decodePng(await glCanvas.screenshot()) : null;
      const glNonBlank = glDecoded ? (distinctColors(glDecoded) >= 2 && nonBlankRatio(glDecoded) > 0.01) : false;
      const glErrs = [...glCol.state.consoleErrors, ...glCol.state.pageErrors].filter((e) => !/favicon/i.test(e));
      const glOk = glInfo.found && glInfo.hasWebGL && glNonBlank && glErrs.length === 0;
      addCheck(
        '/',
        'webgl-home-hero-shader',
        glOk,
        glOk
          ? `WebGL active (${glInfo.renderer || 'WebGL'}), ${glInfo.width}x${glInfo.height}, 0 shader/runtime errors`
          : `info=${JSON.stringify(glInfo)}, nonBlank=${glNonBlank}, errors=${JSON.stringify(glErrs.slice(0, 2))}`
      );
    } catch (err) {
      addCheck('/', 'webgl-home-hero-shader', false, err.message);
    } finally {
      if (glBrowser) await glBrowser.close();
    }

    // 4b. Off-screen themechange redraw across multi-canvas pages
    await page.setViewport({ width: 1280, height: 800 });
    const offscreenRoutes = [
      '/mind/sections/02-holonomy-strange-loop.html',
      '/mind/sections/04-living-mind-arch.html',
      '/physics/alpha/sections/08-diamond.html',
    ];
    for (const rt of offscreenRoutes) {
      if (!site.routes.some((r) => r.urlPath === rt)) continue;
      collectors.reset();
      await page.goto(`${server.baseUrl}${rt}`, { waitUntil: 'networkidle0', timeout: 30000 });
      await openAllDetails(page);
      await scrollToBoot(page, { step: 600, delayMs: 50, settleMs: 180 });
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await sleep(200);

      const beforePx = await page.evaluate(() => {
        const out = {};
        for (const c of document.querySelectorAll('canvas')) {
          if (!c.id) continue;
          const r = c.getBoundingClientRect();
          const ctx = c.getContext('2d');
          if (!ctx) continue;
          out[c.id] = {
            offscreen: r.bottom < 0 || r.top > window.innerHeight,
            px: Array.from(ctx.getImageData(2, 2, 1, 1).data),
          };
        }
        return out;
      });

      await page.click('.theme-toggle');
      await sleep(220);

      const afterPx = await page.evaluate(() => {
        const out = {};
        for (const c of document.querySelectorAll('canvas')) {
          if (!c.id) continue;
          const ctx = c.getContext('2d');
          if (!ctx) continue;
          out[c.id] = Array.from(ctx.getImageData(2, 2, 1, 1).data);
        }
        return out;
      });

      // Restore theme
      await page.click('.theme-toggle');
      await sleep(120);

      const stale = [];
      let checkedOff = 0;
      for (const [id, info] of Object.entries(beforePx)) {
        if (!info.offscreen || !afterPx[id]) continue;
        checkedOff++;
        if (JSON.stringify(info.px) === JSON.stringify(afterPx[id])) {
          stale.push(id);
        }
      }
      addCheck(
        rt,
        'offscreen-themechange-redraw',
        checkedOff > 0 && stale.length === 0,
        checkedOff > 0 && stale.length === 0
          ? `${checkedOff} off-screen canvas(es) updated immediately on themechange`
          : `checkedOff=${checkedOff}, stale=${JSON.stringify(stale)}`
      );
    }

    // 4c. Desktop Gate 19E canvas text clip invariant (live draw geometry)
    if (site.routes.some((r) => r.urlPath === '/lohecore/05-lohecore-architecture.html')) {
      await page.goto(`${server.baseUrl}/lohecore/05-lohecore-architecture.html`, { waitUntil: 'networkidle0', timeout: 30000 });
      await openAllDetails(page);
      const g19Check = await page.evaluate(async () => {
        const canvas = document.getElementById('canvas-gate19-ledger');
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return { ok: false, detail: 'missing canvas' };
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        if (!(canvasWidth > 0 && canvasHeight > 0)) {
          return { ok: false, detail: `invalid canvas size ${canvasWidth}x${canvasHeight}` };
        }
        const select = document.getElementById('g19-gate-select');
        const views = select ? [...select.options].map((o) => o.value) : ['default'];
        const originalValue = select ? select.value : null;
        const drawn = [];
        let currentView = views[0];
        const originalFillText = ctx.fillText;
        const toDevice = (x, y, m) => ({
          x: m.a * x + m.c * y + m.e,
          y: m.b * x + m.d * y + m.f,
        });
        ctx.fillText = function (text, x, y, maxWidth) {
          const str = String(text ?? '');
          if (str.length > 0) {
            const metrics = this.measureText(str);
            const scaleX =
              maxWidth !== undefined && maxWidth > 0 && metrics.width > maxWidth ? maxWidth / metrics.width : 1;
            const left = x - metrics.actualBoundingBoxLeft * scaleX;
            const right = x + metrics.actualBoundingBoxRight * scaleX;
            const top = y - metrics.actualBoundingBoxAscent;
            const bottom = y + metrics.actualBoundingBoxDescent;
            const m = this.getTransform();
            const corners = [
              toDevice(left, top, m),
              toDevice(right, top, m),
              toDevice(left, bottom, m),
              toDevice(right, bottom, m),
            ];
            const xs = corners.map((p) => p.x);
            const ys = corners.map((p) => p.y);
            drawn.push({
              view: currentView,
              text: str,
              font: this.font,
              align: this.textAlign,
              left: Math.min(...xs),
              right: Math.max(...xs),
              top: Math.min(...ys),
              bottom: Math.max(...ys),
              canvasWidth: this.canvas.width,
              canvasHeight: this.canvas.height,
            });
          }
          return originalFillText.apply(this, arguments);
        };
        try {
          for (const view of views) {
            currentView = view;
            if (select) {
              select.value = view;
              select.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
              document.dispatchEvent(new CustomEvent('themechange'));
            }
            await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          }
        } finally {
          ctx.fillText = originalFillText;
          if (select && originalValue !== null) select.value = originalValue;
        }
        if (drawn.length === 0) {
          return { ok: false, detail: `no labels drawn on ${canvasWidth}x${canvasHeight} canvas` };
        }
        const clipped = [];
        for (const d of drawn) {
          const finite = [d.left, d.right, d.top, d.bottom].every((n) => typeof n === 'number' && Number.isFinite(n));
          if (!finite) {
            clipped.push(`${d.view}:"${d.text.slice(0, 40)}" non-finite text bounds`);
            continue;
          }
          if (
            d.left < -0.5 ||
            d.top < -0.5 ||
            d.right > d.canvasWidth + 0.5 ||
            d.bottom > d.canvasHeight + 0.5
          ) {
            clipped.push(
              `${d.view}:"${d.text.slice(0, 48)}" [${d.left.toFixed(1)}..${d.right.toFixed(1)} x ${d.top.toFixed(1)}..${d.bottom.toFixed(1)}] outside ${d.canvasWidth}x${d.canvasHeight}`
            );
          }
        }
        const missingViews = views.filter((view) => !drawn.some((d) => d.view === view));
        const ok = clipped.length === 0 && missingViews.length === 0;
        return {
          ok,
          detail: ok
            ? `${drawn.length} label(s) across ${views.length} view(s) within ${canvasWidth}x${canvasHeight} live canvas`
            : [
                clipped.slice(0, 3).join(' | '),
                missingViews.length ? `no labels drawn for view(s): ${missingViews.join(', ')}` : '',
              ]
                .filter(Boolean)
                .join(' | '),
        };
      });
      addCheck(
        '/lohecore/05-lohecore-architecture.html',
        'gate19-canvas-label-unclipped',
        g19Check.ok,
        g19Check.detail
      );
    }
  }

  return { checks };
}
