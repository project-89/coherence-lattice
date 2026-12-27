import { attachCollectors, scrollToBoot, sleep } from '../browser.mjs';
import { decodePng, pixelDiffRatio } from '../png.mjs';

const READOUT_SEL = '.readout, [id*="readout"], [id*="counter"], .val, output, [aria-live]';
const CONTAINER_SEL = 'figure, .figure, .fig, .interactive-panel, .demo, .sim, .lab, .interactive, .panel-wrap, .viz';

async function openAllDetails(page) {
  await page.evaluate(async () => {
    const all = [...document.querySelectorAll('details')];
    for (const d of all) d.open = true;
    if (all.length) {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
  });
}

function isSkipButton(meta) {
  const txt = (meta.text || '').toLowerCase();
  const cls = (meta.className || '').toLowerCase();
  const aria = (meta.ariaLabel || '').toLowerCase();
  if (
    cls.includes('theme-toggle') ||
    cls.includes('sound-toggle') ||
    aria.includes('theme') ||
    aria.includes('dark') ||
    aria.includes('light') ||
    aria.includes('sound') ||
    aria.includes('audio') ||
    aria.includes('mute') ||
    aria.includes('menu') ||
    meta.hasThemeAttr ||
    meta.inNav
  ) {
    return true;
  }
  if (/^(?:menu|nav|theme|dark|light|mute|unmute|sound)$/.test(txt.trim())) {
    return true;
  }
  return false;
}

export async function runTier3({ site, server, page, options = {} }) {
  const checks = [];
  const addCheck = (route, name, passed, detail = '') => {
    checks.push({ tier: 3, route, name, passed, detail });
  };

  const collectors = attachCollectors(page, server.baseUrl);
  await page.setViewport({ width: 1280, height: 800 });

  // 1. Cross-track glossary & prerequisite link resolution
  const glossaryRoute = site.routes.find((r) => /glossary/i.test(r.urlPath));
  if (!glossaryRoute) {
    if (!options.smoke) {
      addCheck('/glossary.html', 'cross-track-glossary-links', false, 'Missing glossary route in non-smoke build');
    }
  } else {
    collectors.reset();
    await page.goto(`${server.baseUrl}${glossaryRoute.urlPath}`, {
      waitUntil: 'networkidle0',
      timeout: 30000,
    });
    await openAllDetails(page);
    const glossaryAudit = await page.evaluate((origin) => {
      const links = [...document.querySelectorAll('main a[href], article a[href], .glossary a[href], body a[href]')];
      const internal = [];
      const trackRoots = new Set();
      for (const a of links) {
        const href = a.getAttribute('href') || '';
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('javascript:')) continue;
        try {
          const u = new URL(href, window.location.href);
          if (u.origin !== origin) continue;
          internal.push({ pathname: u.pathname, hash: u.hash });
          const seg = u.pathname.split('/').filter(Boolean)[0];
          if (seg && !seg.endsWith('.html')) trackRoots.add(seg);
        } catch {
          // ignore
        }
      }
      return { internal, trackRoots: [...trackRoots] };
    }, server.baseUrl);

    const broken = [];
    for (const lnk of glossaryAudit.internal) {
      const res = await fetch(`${server.baseUrl}${lnk.pathname}`, { redirect: 'follow' });
      if (res.status !== 200) {
        broken.push(`${lnk.pathname} -> ${res.status}`);
      } else if (lnk.hash && lnk.hash.length > 1) {
        const html = await res.text();
        const esc = lnk.hash.slice(1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (!new RegExp(`(?:id|name)\\s*=\\s*["']${esc}["']`).test(html)) {
          broken.push(`${lnk.pathname}${lnk.hash} missing anchor`);
        }
      }
    }
    const multiTrackOk = options.smoke ? glossaryAudit.trackRoots.length >= 1 : glossaryAudit.trackRoots.length >= 2;
    const ok = glossaryAudit.internal.length > 0 && broken.length === 0 && multiTrackOk;
    addCheck(
      glossaryRoute.urlPath,
      'cross-track-glossary-links',
      ok,
      ok
        ? `${glossaryAudit.internal.length} cross-track links verified across tracks [${glossaryAudit.trackRoots.join(', ')}]`
        : broken.slice(0, 4).join(' | ') ||
          (!multiTrackOk
            ? `Insufficient cross-track links: trackRoots=[${glossaryAudit.trackRoots.join(', ')}] (expected >= 2)`
            : 'No cross-track links found on glossary page')
    );
  }

  // Check prerequisite links across all pages
  let prereqCount = 0;
  const brokenPrereqs = [];

  for (const r of site.routes) {
    collectors.reset();
    try {
      await page.goto(`${server.baseUrl}${r.urlPath}`, {
        waitUntil: 'networkidle0',
        timeout: 30000,
      });
    } catch (err) {
      addCheck(r.urlPath, 'tier3-page-load', false, err.message);
      continue;
    }

    await openAllDetails(page);
    await scrollToBoot(page, { step: 600, delayMs: 60, settleMs: 220 });

    // Prerequisite links check
    const prereqLinks = await page.evaluate((origin) => {
      const els = document.querySelectorAll('.prerequisites a[href], .prerequisite a[href], [data-prerequisites] a[href], .prereq-list a[href], .prereq-chips a[href], .prereq-chip[href]');
      const out = [];
      for (const a of els) {
        const href = a.getAttribute('href') || '';
        if (!href) continue;
        try {
          const u = new URL(href, window.location.href);
          if (u.origin === origin) out.push({ pathname: u.pathname, hash: u.hash });
        } catch {
          // ignore
        }
      }
      return out;
    }, server.baseUrl);

    for (const pl of prereqLinks) {
      prereqCount++;
      const res = await fetch(`${server.baseUrl}${pl.pathname}`, { redirect: 'follow' });
      if (res.status !== 200) {
        brokenPrereqs.push(`${r.urlPath} -> ${pl.pathname} (${res.status})`);
      }
    }

    // 2. .eq-symbol -> .eq-detail interactive equation inspector
    const eqCount = await page.evaluate(() => {
      const isVisible = (el) => {
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const st = window.getComputedStyle(cur);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
          cur = cur.parentElement;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      return [...document.querySelectorAll('.eq-symbol, .eq-sym')].filter(isVisible).length;
    });
    if (eqCount > 0) {
      collectors.reset();
      const eqResult = await page.evaluate(() => {
        const isVisible = (el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const syms = [...document.querySelectorAll('.eq-symbol, .eq-sym')].filter(isVisible);
        const details = [];
        for (const sym of syms.slice(0, 3)) {
          sym.click();
          const container =
            sym.closest('.equation-block, .math-block, .eq-block, .pedagogy-card, section, article, figure') ||
            sym.parentElement ||
            document.body;
          const detailEl = container.querySelector('.eq-detail');
          const visible = detailEl
            ? window.getComputedStyle(detailEl).display !== 'none' &&
              window.getComputedStyle(detailEl).visibility !== 'hidden' &&
              (detailEl.textContent || '').trim().length > 0
            : false;
          details.push({
            sym: (sym.textContent || '').trim(),
            visible,
            text: (detailEl?.textContent || '').trim().slice(0, 80),
          });
        }
        return details;
      });
      const allVisible = eqResult.length > 0 && eqResult.every((d) => d.visible);
      const noErr = collectors.state.consoleErrors.length === 0 && collectors.state.pageErrors.length === 0;
      addCheck(
        r.urlPath,
        'equation-symbol-inspector',
        allVisible && noErr,
        allVisible && noErr
          ? `${eqResult.length} symbol(s) revealed .eq-detail`
          : `Failed .eq-detail reveal: ${JSON.stringify(eqResult)}`
      );
    }

    // 3. Interactive containers: drive sliders/buttons/selects and verify .readout AND canvas pixel delta / SVG change
    const containers = await page.evaluate(
      ({ containerSel, readoutSel }) => {
        const isVisible = (el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const found = [...document.querySelectorAll(containerSel)].filter((c) => {
          if (!isVisible(c)) return false;
          return Boolean(c.querySelector('input[type="range"], select, button'));
        });

        return found.map((c, idx) => {
          c.setAttribute('data-qa-ic', String(idx));
          const sliders = [...c.querySelectorAll('input[type="range"]')]
            .filter(isVisible)
            .map((el, sIdx) => {
              el.setAttribute('data-qa-ic-slider', `${idx}-${sIdx}`);
              return {
                id: el.id || el.name || `slider-${sIdx}`,
                attr: `[data-qa-ic-slider="${idx}-${sIdx}"]`,
                min: el.min !== '' ? Number(el.min) : 0,
                max: el.max !== '' ? Number(el.max) : 100,
                val: Number(el.value),
              };
            });

          const buttons = [...c.querySelectorAll('button')]
            .filter(isVisible)
            .map((el, bIdx) => {
              el.setAttribute('data-qa-ic-btn', `${idx}-${bIdx}`);
              return {
                attr: `[data-qa-ic-btn="${idx}-${bIdx}"]`,
                text: (el.textContent || '').trim(),
                className: typeof el.className === 'string' ? el.className : '',
                ariaLabel: el.getAttribute('aria-label') || '',
                hasThemeAttr: el.hasAttribute('data-theme-toggle'),
                inNav: Boolean(el.closest('nav')),
              };
            });

          const selects = [...c.querySelectorAll('select')]
            .filter(isVisible)
            .map((el, selIdx) => {
              el.setAttribute('data-qa-ic-sel', `${idx}-${selIdx}`);
              return {
                id: el.id || el.name || `select-${selIdx}`,
                attr: `[data-qa-ic-sel="${idx}-${selIdx}"]`,
                optionCount: el.options.length,
                selectedIndex: el.selectedIndex,
              };
            });

          const isDisplayed = (el) => {
            let cur = el;
            while (cur && cur.nodeType === 1) {
              const cs = window.getComputedStyle(cur);
              if (cs.display === 'none' || cs.visibility === 'hidden') return false;
              cur = cur.parentElement;
            }
            return true;
          };
          const hasCanvas = [...c.querySelectorAll('canvas')].some((cv) => {
            const br = cv.getBoundingClientRect();
            return isDisplayed(cv) && br.width >= 20 && br.height >= 20;
          });
          const hasSvg = [...c.querySelectorAll('svg')].some((sv) => {
            const br = sv.getBoundingClientRect();
            return isDisplayed(sv) && br.width > 0 && br.height > 0;
          });
          const readoutCount = [...c.querySelectorAll(readoutSel)].filter(isVisible).length;

          return {
            idx,
            id: c.id || `container-${idx}`,
            sliders,
            buttons,
            selects,
            hasCanvas,
            hasSvg,
            readoutCount,
          };
        });
      },
      { containerSel: CONTAINER_SEL, readoutSel: READOUT_SEL }
    );

    for (const ic of containers) {
      const usableButtons = ic.buttons.filter((b) => !isSkipButton(b));
      if (ic.sliders.length === 0 && usableButtons.length === 0 && ic.selects.length === 0) {
        continue;
      }

      collectors.reset();

      const snapContainer = async () => {
        const domSnap = await page.evaluate(
          ({ idx, rSel }) => {
            const c = document.querySelector(`[data-qa-ic="${idx}"]`);
            if (!c) return { readouts: [], svgSig: '', containerText: '', badText: null };
            const isDisplayed = (el) => {
              let cur = el;
              while (cur && cur.nodeType === 1) {
                const cs = window.getComputedStyle(cur);
                if (cs.display === 'none' || cs.visibility === 'hidden') return false;
                cur = cur.parentElement;
              }
              return true;
            };
            const isVis = (el) => {
              if (!isDisplayed(el)) return false;
              const r = el.getBoundingClientRect();
              return r.width > 0 && r.height > 0;
            };
            const readouts = [...c.querySelectorAll(rSel)].filter(isVis).map((el) => (el.textContent || '').trim());
            const containerText = (c.innerText || '').trim();
            const svgs = [...c.querySelectorAll('svg')].filter(isDisplayed);
            const svgSig = svgs.map((s) => s.innerHTML).join('|');
            let badText = null;
            for (const t of readouts) {
              if (/\b(?:NaN|Infinity|undefined)\b/.test(t)) {
                badText = t.slice(0, 80);
                break;
              }
            }
            if (!badText) {
              for (const s of svgs) {
                for (const node of [s, ...s.querySelectorAll('*')]) {
                  for (const attr of ['d', 'points', 'cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'transform']) {
                    const val = node.getAttribute(attr);
                    if (val && /\b(?:NaN|Infinity|undefined)\b/.test(val)) {
                      badText = `SVG ${attr}="${val.slice(0, 40)}"`;
                      break;
                    }
                  }
                  if (badText) break;
                }
                if (badText) break;
              }
            }
            return { readouts, svgSig, containerText, badText };
          },
          { idx: ic.idx, rSel: READOUT_SEL }
        );

        let canvasPng = null;
        if (ic.hasCanvas) {
          const canvasHandle = await page.$(`[data-qa-ic="${ic.idx}"] canvas`);
          if (canvasHandle) {
            await page.evaluate(
              (idx) => document.querySelector(`[data-qa-ic="${idx}"] canvas`)?.scrollIntoView({ block: 'center' }),
              ic.idx
            );
            await sleep(80);
            canvasPng = decodePng(await canvasHandle.screenshot());
          }
        }
        return { ...domSnap, canvasPng };
      };

      const initialSnap = await snapContainer();
      let readoutChanged = false;
      let canvasChanged = false;
      let svgChanged = false;
      let maxPixelDelta = 0;
      let badObserved = initialSnap.badText;
      const deadControls = [];

      const recordDelta = (baseline, after) => {
        if (after.badText && !badObserved) badObserved = after.badText;
        const rDiff = ic.readoutCount > 0 && JSON.stringify(after.readouts) !== JSON.stringify(baseline.readouts);
        if (rDiff) readoutChanged = true;
        let cDiff = false;
        if (baseline.canvasPng && after.canvasPng) {
          const delta = pixelDiffRatio(baseline.canvasPng, after.canvasPng);
          if (delta > maxPixelDelta) maxPixelDelta = delta;
          if (delta > 0.001) {
            canvasChanged = true;
            cDiff = true;
          }
        }
        const sDiff = ic.hasSvg && after.svgSig !== baseline.svgSig;
        if (sDiff) svgChanged = true;
        const tDiff = after.containerText !== baseline.containerText;
        return rDiff || cDiff || sDiff || tDiff;
      };

      // Drive sliders (track per-slider delta against slider's own baseline, then restore)
      for (const s of ic.sliders.slice(0, 3)) {
        const ctrlBefore = await snapContainer();
        let ctrlMutated = false;
        if (s.min !== s.max) {
          const targets = Math.abs(s.val - s.max) >= Math.abs(s.val - s.min) ? [s.max, s.min] : [s.min, s.max];
          for (const v of targets) {
            await page.evaluate(
              ({ sel, val }) => {
                const el = document.querySelector(sel);
                if (!el) return;
                const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
                setter.call(el, String(val));
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
              },
              { sel: s.attr, val: v }
            );
            await sleep(280);
            const after = await snapContainer();
            if (recordDelta(ctrlBefore, after)) ctrlMutated = true;
          }
          // Restore slider to its initial value before testing subsequent controls
          await page.evaluate(
            ({ sel, val }) => {
              const el = document.querySelector(sel);
              if (!el) return;
              const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
              setter.call(el, String(val));
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            },
            { sel: s.attr, val: s.val }
          );
          await sleep(120);
        }
        if (!ctrlMutated) {
          deadControls.push(s.id);
        }
      }

      // Change selects (track per-select delta before buttons can switch tabs, then restore original selection)
      for (const sel of ic.selects.slice(0, 2)) {
        if (sel.optionCount < 2) continue;
        const ctrlBefore = await snapContainer();
        const nextIdx = (sel.selectedIndex + 1) % sel.optionCount;
        await page.evaluate(
          ({ attr, idx }) => {
            const el = document.querySelector(attr);
            if (!el) return;
            el.selectedIndex = idx;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          },
          { attr: sel.attr, idx: nextIdx }
        );
        await sleep(240);
        const after = await snapContainer();
        const ctrlMutated = recordDelta(ctrlBefore, after);
        if (!ctrlMutated) {
          deadControls.push(sel.id);
        }
        await page.evaluate(
          ({ attr, idx }) => {
            const el = document.querySelector(attr);
            if (!el) return;
            el.selectedIndex = idx;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          },
          { attr: sel.attr, idx: sel.selectedIndex }
        );
        await sleep(100);
      }

      // Click buttons (prioritize non-active buttons so tab-like groups always test state changes)
      const orderedBtns = [
        ...usableButtons.filter((b) => !/\bactive\b/.test(b.className || '')),
        ...usableButtons.filter((b) => /\bactive\b/.test(b.className || '')),
      ];
      let anyButtonMutated = false;
      for (const b of orderedBtns.slice(0, 4)) {
        const btnHandle = await page.$(b.attr);
        if (!btnHandle) continue;
        const canClick = await btnHandle.evaluate((el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) return false;
          el.scrollIntoView({ block: 'center', inline: 'nearest' });
          return true;
        });
        if (!canClick) continue;
        const ctrlBefore = await snapContainer();
        await btnHandle.click();
        await sleep(280);
        const after = await snapContainer();
        if (recordDelta(ctrlBefore, after)) anyButtonMutated = true;
      }

      const isButtonOnlyPanel = ic.sliders.length === 0 && ic.selects.length === 0 && usableButtons.length > 0;
      if (isButtonOnlyPanel && !anyButtonMutated) {
        deadControls.push('buttons-no-mutation');
      }

      const runtimeErrCount = collectors.state.consoleErrors.length + collectors.state.pageErrors.length;
      const readoutOk = ic.readoutCount === 0 || readoutChanged;
      const visualOk = ic.hasCanvas ? canvasChanged : ic.hasSvg ? svgChanged : true;
      const overallOk = runtimeErrCount === 0 && !badObserved && deadControls.length === 0 && readoutOk && visualOk;

      addCheck(
        r.urlPath,
        `interactive-${ic.id}`,
        overallOk,
        overallOk
          ? `readout=${readoutChanged} canvasDelta=${maxPixelDelta.toFixed(4)} svg=${svgChanged}`
          : `errors=${runtimeErrCount}, badText=${badObserved}, deadControls=[${deadControls.join(', ')}], readoutChanged=${readoutChanged} (count=${ic.readoutCount}), canvasChanged=${canvasChanged} (maxDelta=${maxPixelDelta.toFixed(4)}), svgChanged=${svgChanged} (hasSvg=${ic.hasSvg})`
      );
    }

    // 4. Lean 4 Multi-Facet Filter + Frontier Overlay + Keystone Subgraph + Module DAG
    const isLeanPage = await page.evaluate(() => {
      const isVisible = (el) => {
        let cur = el;
        while (cur && cur.nodeType === 1) {
          const st = window.getComputedStyle(cur);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
          cur = cur.parentElement;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const selects = [...document.querySelectorAll('select')].filter(isVisible);
      const search = document.querySelector('input[type="search"], input[type="text"][placeholder*="search" i], input[type="text"][id*="search" i], input[data-lean-search]');
      const explicit = document.querySelector('[data-lean-explorer], #lean-registry, .lean-explorer');
      return Boolean(explicit) || (Boolean(search) && selects.length >= 2);
    });

    if (isLeanPage) {
      collectors.reset();
      // Reload Lean page cleanly so earlier container interaction doesn't pollute initial filter/tab state
      await page.goto(`${server.baseUrl}${r.urlPath}`, { waitUntil: 'networkidle0', timeout: 30000 });
      await openAllDetails(page);
      const regTab = await page.$('[data-lean-view="registry"], button[data-view="registry"]');
      if (regTab) {
        await page.evaluate((el) => el.scrollIntoView({ block: 'center' }), regTab);
        await regTab.click();
        await sleep(120);
      }

      const leanInitial = await page.evaluate(() => {
        const isVisible = (el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const selects = [...document.querySelectorAll('select')].filter(isVisible);
        selects.forEach((s, i) => s.setAttribute('data-qa-lean-sel', String(i)));
        const countEl = document.querySelector('[data-lean-count], #lean-count, .lean-count, [id*="count"]');
        const rows = document.querySelectorAll('tbody tr, .lean-node-row, [data-lean-node]');
        return {
          selectCount: selects.length,
          countText: countEl ? (countEl.textContent || '').trim() : '',
          rowCount: rows.length,
        };
      });

      // Drive pairwise selects (e.g. rung x kind)
      const selectResults = await page.evaluate(() => {
        const selects = [...document.querySelectorAll('[data-qa-lean-sel]')];
        const origIndices = selects.map((s) => s.selectedIndex);
        const applied = [];
        for (let i = 0; i < Math.min(selects.length, 3); i++) {
          const s = selects[i];
          if (s.options.length > 1) {
            s.selectedIndex = 1;
            s.dispatchEvent(new Event('change', { bubbles: true }));
            applied.push(`${s.id || 'sel' + i}=${s.value}`);
          }
        }
        const countEl = document.querySelector('[data-lean-count], #lean-count, .lean-count, [id*="count"]');
        const filteredRows = document.querySelectorAll('tbody tr, .lean-node-row, [data-lean-node]').length;
        const filteredText = countEl ? (countEl.textContent || '').trim() : '';

        // Reset selects
        selects.forEach((s, i) => {
          s.selectedIndex = origIndices[i];
          s.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const resetRows = document.querySelectorAll('tbody tr, .lean-node-row, [data-lean-node]').length;
        const resetText = countEl ? (countEl.textContent || '').trim() : '';
        return { applied, filteredRows, filteredText, resetRows, resetText };
      });

      const filterWorked =
        selectResults.applied.length >= 2 &&
        (selectResults.filteredRows < leanInitial.rowCount ||
          selectResults.filteredText !== leanInitial.countText);
      const resetWorked =
        selectResults.resetRows === leanInitial.rowCount &&
        selectResults.resetText === leanInitial.countText;

      // Test frontier +57 overlay toggle if present
      const frontierToggle = await page.$('[data-frontier-toggle], input[type="checkbox"][id*="frontier" i], button[data-frontier], label:has(input[id*="frontier" i])');
      let frontierInfo = 'none';
      let frontierOk = true;
      if (frontierToggle) {
        const ftVisible = await frontierToggle.evaluate((el) => {
          let cur = el;
          while (cur && cur.nodeType === 1) {
            const st = window.getComputedStyle(cur);
            if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) === 0) return false;
            cur = cur.parentElement;
          }
          const r = el.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) return false;
          el.scrollIntoView({ block: 'center' });
          return true;
        });
        if (ftVisible) {
          await frontierToggle.click();
          await sleep(180);
          const afterFrontier = await page.evaluate(() => {
            const countEl = document.querySelector('[data-lean-count], #lean-count, .lean-count, [id*="count"]');
            return {
              countText: countEl ? (countEl.textContent || '').trim() : '',
              rowCount: document.querySelectorAll('tbody tr, .lean-node-row, [data-lean-node]').length,
            };
          });
          frontierOk =
            afterFrontier.countText !== leanInitial.countText ||
            afterFrontier.rowCount > leanInitial.rowCount;
          frontierInfo = `${leanInitial.countText || leanInitial.rowCount} -> ${afterFrontier.countText || afterFrontier.rowCount}`;
          await frontierToggle.click();
          await sleep(120);
        }
      }

      // Test View tabs (DAG / Keystone / Registry)
      const viewTabs = await page.$$('[data-lean-view], [role="tab"], .view-tab, button[data-view]');
      let viewsVisited = 0;
      let viewError = '';
      for (const tab of viewTabs) {
        const label = await tab.evaluate((el) => (el.textContent || '').trim());
        await tab.click();
        await sleep(200);
        viewsVisited++;
        const viewCheck = await page.evaluate(() => {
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
          for (const s of svgs) {
            const b = s.getBBox();
            if (b.width <= 0 && b.height <= 0) return 'empty SVG in Lean view';
          }
          return null;
        });
        if (viewCheck) {
          viewError = `${label}: ${viewCheck}`;
          break;
        }
      }

      const leanNoErr = collectors.state.consoleErrors.length === 0 && collectors.state.pageErrors.length === 0;
      const leanOk = filterWorked && resetWorked && frontierOk && !viewError && leanNoErr;
      addCheck(
        r.urlPath,
        'lean-multi-facet-and-views',
        leanOk,
        leanOk
          ? `filters=[${selectResults.applied.join(', ')}], frontier=${frontierInfo}, views=${viewsVisited}`
          : `filterWorked=${filterWorked}, resetWorked=${resetWorked}, frontierOk=${frontierOk} (${frontierInfo}), viewError="${viewError}", errors=${collectors.state.consoleErrors.length + collectors.state.pageErrors.length}`
      );
    }
  }

  if (prereqCount > 0 || !options.smoke) {
    addCheck(
      '/',
      'prerequisite-links-valid',
      prereqCount > 0 && brokenPrereqs.length === 0,
      prereqCount === 0
        ? 'No prerequisite links matched selector on non-smoke target'
        : brokenPrereqs.length === 0
          ? `${prereqCount} prerequisite link(s) verified`
          : brokenPrereqs.slice(0, 5).join(' | ')
    );
  }

  // Adversarial Tier 3 checks on non-smoke target
  if (!options.smoke) {
    // WebAudio NotAllowedError graceful handling
    collectors.reset();
    await page.goto(`${server.baseUrl}/`, { waitUntil: 'networkidle0', timeout: 30000 });
    await openAllDetails(page);
    await page.evaluate(() => {
      window.AudioContext = function () {
        throw new DOMException('Audio blocked', 'NotAllowedError');
      };
      window.webkitAudioContext = window.AudioContext;
      document.querySelectorAll('.sound-toggle').forEach((b) => b.click());
    });
    await sleep(150);
    const audioErrs = collectors.state.pageErrors.length + collectors.state.consoleErrors.length;
    addCheck(
      '/',
      'webaudio-blocked-graceful-noop',
      audioErrs === 0,
      audioErrs === 0
        ? 'Blocked AudioContext handled with 0 page/console errors'
        : `Errors on blocked WebAudio: ${[...collectors.state.pageErrors, ...collectors.state.consoleErrors].join('; ')}`
    );

    // Zero per-frame canvas.width reset during steady-state rAF in physics routes
    const rafCheckRoutes = [
      '/physics/alpha/sections/08-diamond.html',
      '/physics/alpha/sections/13-alpha-formula.html',
    ];
    for (const rt of rafCheckRoutes) {
      if (!site.routes.some((r) => r.urlPath === rt)) continue;
      await page.goto(`${server.baseUrl}${rt}`, { waitUntil: 'networkidle0', timeout: 30000 });
      await openAllDetails(page);
      await scrollToBoot(page, { step: 600, delayMs: 40, settleMs: 150 });
      const widthSetCount = await page.evaluate(() => {
        return new Promise((resolve) => {
          const desc = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width');
          let count = 0;
          Object.defineProperty(HTMLCanvasElement.prototype, 'width', {
            configurable: true,
            get: desc.get,
            set(v) {
              count++;
              return desc.set.call(this, v);
            },
          });
          let ticks = 0;
          function step() {
            ticks++;
            if (ticks >= 10) {
              Object.defineProperty(HTMLCanvasElement.prototype, 'width', desc);
              resolve(count);
            } else {
              requestAnimationFrame(step);
            }
          }
          requestAnimationFrame(step);
        });
      });
      addCheck(
        rt,
        'no-per-frame-canvas-width-reset',
        widthSetCount === 0,
        widthSetCount === 0 ? '0 canvas.width mutations across 10 rAF ticks' : `canvas.width set ${widthSetCount} times during rAF`
      );
    }
  }

  return { checks };
}
