/* Shared utilities for the Coherence Lattice Unified Explorable. */

import { resolveSymbolMap, inferPronunciation, EQUATION_CATALOG } from './equations.js';

// --- Theme system ------------------------------------------------------

const _cssVars = {
  bg: '--canvas-bg',
  bgSoft: '--canvas-bg-soft',
  bgGlass: '--bg-glass',
  text: '--canvas-text',
  textSoft: '--canvas-text-soft',
  textFaint: '--canvas-text-faint',
  grid: '--canvas-grid',
  axis: '--canvas-axis',
  axisBold: '--canvas-axis-bold',
  blue: '--c-blue',
  green: '--c-green',
  orange: '--c-orange',
  burgundy: '--c-burgundy',
  purple: '--c-purple',
  accent: '--accent',
  alive: '--alive',
  vortex: '--vortex',
  gold: '--gold',
  violet: '--violet',
  rule: '--rule',
};

function _derived(key) {
  if (key === 'bondDefault') {
    return getTheme() === 'dark'
      ? 'rgba(154, 164, 184, 0.44)'
      : 'rgba(16, 21, 34, 0.38)';
  }
  if (key === 'bondFaint') {
    return getTheme() === 'dark'
      ? 'rgba(108, 119, 142, 0.28)'
      : 'rgba(16, 21, 34, 0.22)';
  }
  return null;
}

const _fallback = {
  bg: '#05060b', bgSoft: '#080a12', bgGlass: 'rgba(10, 14, 26, 0.72)',
  text: '#f3f5f9', textSoft: '#9aa4b8', textFaint: '#6c778e',
  grid: 'rgba(154, 164, 184, 0.14)', axis: 'rgba(154, 164, 184, 0.34)', axisBold: 'rgba(243, 245, 249, 0.48)',
  blue: '#38d9ff', green: '#4ee6a8', orange: '#f0c060',
  burgundy: '#e06d94', purple: '#7c6cff',
  accent: '#38d9ff', alive: '#f0c060', vortex: '#7c6cff',
  gold: '#f0c060', violet: '#7c6cff', rule: 'rgba(255, 255, 255, 0.08)',
};

function _cssVar(name, fallback) {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name);
  return (v && v.trim()) || fallback;
}

export const palette = new Proxy({}, {
  get(_target, key) {
    const cssName = _cssVars[key];
    if (cssName) return _cssVar(cssName, _fallback[key] || '#888');
    const derived = _derived(key);
    if (derived !== null) return derived;
    return _fallback[key] || '#888';
  },
  has(_target, key) {
    return key in _cssVars || key in _fallback || _derived(key) !== null;
  },
});

export function getTheme() {
  if (typeof document === 'undefined') return 'dark';
  const explicit = document.documentElement.getAttribute('data-theme');
  return explicit || 'dark';
}

export function setTheme(theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('coh-theme', theme); } catch (_) {}
  document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

function _loadPersistedTheme() {
  if (typeof document === 'undefined') return;
  try {
    const saved = localStorage.getItem('coh-theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.setAttribute('data-theme', saved);
    }
  } catch (_) {}
}

export function installThemeToggle() {
  if (typeof document === 'undefined') return;
  _loadPersistedTheme();
  if (document.querySelector('.theme-toggle')) return;

  const btn = document.createElement('button');
  btn.className = 'theme-toggle';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Toggle dark/light theme');
  btn.title = 'Toggle dark/light theme';

  function refreshIcon() {
    btn.textContent = getTheme() === 'dark' ? '\u263C' : '\u263E';
  }
  refreshIcon();
  btn.addEventListener('click', () => {
    setTheme(getTheme() === 'dark' ? 'light' : 'dark');
    refreshIcon();
  });

  function mount() {
    const actions = document.querySelector('.topbar-actions');
    if (actions) {
      actions.appendChild(btn);
    } else if (document.body) {
      btn.classList.add('theme-toggle-floating');
      document.body.appendChild(btn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
}

// --- Modified Bessel functions I_0 and I_1 ---

export function bessel_I0_scaled(x) {
  const ax = Math.abs(x);
  if (ax < 3.75) {
    const t = (x / 3.75) ** 2;
    const raw = 1.0 + t * (3.5156229 + t * (3.0899424 + t * (1.2067492 +
                t * (0.2659732 + t * (0.0360768 + t * 0.0045813)))));
    return Math.exp(-ax) * raw;
  }
  const t = 3.75 / ax;
  const poly = 0.39894228 + t * (0.01328592 + t * (0.00225319 +
               t * (-0.00157565 + t * (0.00916281 + t * (-0.02057706 +
               t * (0.02635537 + t * (-0.01647633 + t * 0.00392377)))))));
  return poly / Math.sqrt(ax);
}

export function bessel_I1_scaled(x) {
  const ax = Math.abs(x);
  if (ax < 3.75) {
    const t = (x / 3.75) ** 2;
    const poly = 0.5 + t * (0.87890594 + t * (0.51498869 + t * (0.15084934 +
                 t * (0.02658733 + t * (0.00301532 + t * 0.00032411)))));
    return Math.exp(-ax) * x * poly;
  }
  const t = 3.75 / ax;
  const poly = 0.39894228 + t * (-0.03988024 + t * (-0.00362018 +
               t * (0.00163801 + t * (-0.01031555 + t * (0.02282967 +
               t * (-0.02895312 + t * (0.01787654 + t * (-0.00420059))))))));
  const val = poly / Math.sqrt(ax);
  return x < 0 ? -val : val;
}

export function bessel_I0(x) {
  return Math.exp(Math.abs(x)) * bessel_I0_scaled(x);
}

export function bessel_I1(x) {
  return Math.exp(Math.abs(x)) * bessel_I1_scaled(x);
}

export function R0(K) {
  if (!Number.isFinite(K)) {
    if (Number.isNaN(K)) return NaN;
    return K > 0 ? 1 : -1;
  }
  const ax = Math.abs(K);
  if (ax < 1e-10) return K / 2;
  if (ax >= 1e4) {
    const inv = 1 / ax;
    const val = 1 - 0.5 * inv - 0.125 * inv * inv - 0.125 * inv * inv * inv;
    return K < 0 ? -val : val;
  }
  return bessel_I1_scaled(K) / bessel_I0_scaled(K);
}

export const K_BKT = 2 / Math.PI;
export const K_BULK = 16 / (Math.PI * Math.PI);

export function alpha_BKT(z = 4, K = K_BKT) {
  const V = R0(K) ** z;
  const base = Math.PI / z;
  let a = V;
  for (let i = 0; i < 20; i++) {
    const n = 1 / Math.sqrt(Math.E) + a / (2 * Math.PI);
    a = V * Math.pow(base, n);
  }
  return a;
}

// --- Tunable inline values & sliders ---

export function makeTunable(el, { min, max, step, value, format, onChange }) {
  let v = value ?? parseFloat(el.textContent);
  const fmt = format ?? ((x) => x.toFixed(2));
  el.textContent = fmt(v);
  el.classList.add('tune');

  let dragging = false;
  let startX = 0;
  let startV = 0;
  const pixelsPerUnit = 200 / (max - min);

  function start(e) {
    dragging = true;
    el.classList.add('active');
    startX = e.touches ? e.touches[0].clientX : e.clientX;
    startV = v;
    e.preventDefault();
  }
  function move(e) {
    if (!dragging) return;
    const x = e.touches ? e.touches[0].clientX : e.clientX;
    const dx = x - startX;
    let nv = startV + dx / pixelsPerUnit;
    nv = Math.round(nv / step) * step;
    nv = Math.max(min, Math.min(max, nv));
    if (nv !== v) {
      v = nv;
      el.textContent = fmt(v);
      if (onChange) onChange(v);
    }
    e.preventDefault();
  }
  function end() {
    dragging = false;
    el.classList.remove('active');
  }

  el.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
  el.addEventListener('touchstart', start, { passive: false });
  window.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', end);

  return {
    get value() { return v; },
    set value(nv) {
      v = Math.max(min, Math.min(max, nv));
      el.textContent = fmt(v);
      if (onChange) onChange(v);
    },
  };
}

export function makeSlider(container, { label, min, max, step, value, format, onChange }) {
  const fmt = format ?? ((x) => x.toFixed(2));
  const ctrl = document.createElement('div');
  ctrl.className = 'control';
  ctrl.innerHTML = `
    <label><span>${label}</span> <span class="val">${fmt(value)}</span></label>
    <input type="range" min="${min}" max="${max}" step="${step}" value="${value}">
  `;
  container.appendChild(ctrl);
  const input = ctrl.querySelector('input');
  const val = ctrl.querySelector('.val');
  input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    val.textContent = fmt(v);
    if (onChange) onChange(v);
  });
  return {
    get value() { return parseFloat(input.value); },
    set value(v) {
      input.value = v;
      val.textContent = fmt(v);
    },
  };
}

// --- Canvas & coherence helpers ---

export function setupHiDPICanvas(canvas, w, h) {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  canvas.style.maxWidth = w + 'px';
  canvas.style.width = '100%';
  canvas.style.height = 'auto';
  canvas.style.aspectRatio = `${w} / ${h}`;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  return ctx;
}

export function coherenceMetrics(thetas, L) {
  let s = 0, nb = 0;
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (x + 1 < L) { s += Math.cos(thetas[y * L + (x + 1)] - thetas[i]); nb++; }
      if (y + 1 < L) { s += Math.cos(thetas[(y + 1) * L + x] - thetas[i]); nb++; }
    }
  }
  const Iphase = nb ? s / nb : 0;
  const Iphat = (1 + Iphase) / 2;

  let cs = 0, sn = 0;
  const n = L * L;
  for (let i = 0; i < n; i++) { cs += Math.cos(thetas[i]); sn += Math.sin(thetas[i]); }
  const rho = 1 - Math.sqrt(cs * cs + sn * sn) / n;

  const Ipos = Math.max(0, Iphase);
  const C = Ipos * rho;
  return { Iphase, Iphat, Ipos, rho, C };
}

export function drawMetricsStrip(ctx, x, y, w, h, metrics, history) {
  const { Ipos, rho, C } = metrics;

  ctx.fillStyle = palette.bgSoft;
  ctx.strokeStyle = palette.axis;
  ctx.lineWidth = 1;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  const barsW = 148;
  const barsX = x + 10;
  const barsY = y + 10;
  const barH = 10;
  const gap = 18;
  const entries = [
    ['I_φ', Ipos, 1, palette.blue],
    ['ρ',   rho,  1, palette.burgundy],
    ['C',   C,    0.5, palette.orange],
  ];
  entries.forEach(([label, val, vmax, color], i) => {
    const by = barsY + i * gap;
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.textAlign = 'right';
    ctx.fillText(label, barsX + 28, by + 8);
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.5;
    ctx.fillRect(barsX + 34, by, barsW - 82, barH);
    ctx.strokeRect(barsX + 34, by, barsW - 82, barH);
    ctx.fillStyle = color;
    ctx.fillRect(barsX + 34, by, Math.min(1, val / vmax) * (barsW - 82), barH);
    ctx.fillStyle = color;
    ctx.font = '11px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(val.toFixed(3), barsX + barsW - 42, by + 9);
  });

  const spX = x + barsW + 18;
  const spY = y + 10;
  const spW = w - (barsW + 34);
  const spH = h - 20;

  ctx.strokeStyle = palette.grid;
  ctx.strokeRect(spX, spY, spW, spH);

  const Cmax = 0.5;
  const zeroY = spY + spH;
  const topY = spY;

  ctx.strokeStyle = palette.orange;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < history.length; i++) {
    if (history[i] == null) continue;
    const sx = spX + (i / Math.max(1, history.length - 1)) * spW;
    const sy = zeroY - Math.min(1, history[i] / Cmax) * (zeroY - topY);
    if (!started) { ctx.moveTo(sx, sy); started = true; }
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  ctx.fillStyle = palette.textFaint;
  ctx.font = 'italic 10px serif';
  ctx.textAlign = 'left';
  ctx.fillText('C(t)', spX + 4, spY + 12);
}

export function runWhenVisible(canvas, fn) {
  let visible = true;
  let dirtyTheme = false;
  let rafId = null;
  let obs = null;

  const safeDraw = () => {
    try { fn(); } catch (err) { console.error('[runWhenVisible] frame failed:', err); }
  };

  if (typeof IntersectionObserver !== 'undefined') {
    obs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const wasVisible = visible;
        visible = e.isIntersecting;
        if (visible && (!wasVisible || dirtyTheme)) {
          dirtyTheme = false;
          safeDraw();
        }
      }
    }, { threshold: 0, rootMargin: '120px' });
    obs.observe(canvas);
  }

  const onThemeChange = () => {
    dirtyTheme = true;
    safeDraw();
    dirtyTheme = false;
  };
  if (typeof document !== 'undefined') {
    document.addEventListener('themechange', onThemeChange);
  }

  safeDraw();

  function loop() {
    if (visible) {
      safeDraw();
    }
    rafId = requestAnimationFrame(loop);
  }
  loop();

  return {
    stop() {
      if (rafId) cancelAnimationFrame(rafId);
      if (obs) obs.disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('themechange', onThemeChange);
      }
    },
  };
}

export function lerpColor(a, b, t) {
  const pa = a.match(/\d+/g).map(Number);
  const pb = b.match(/\d+/g).map(Number);
  return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * t)},` +
         `${Math.round(pa[1] + (pb[1] - pa[1]) * t)},` +
         `${Math.round(pa[2] + (pb[2] - pa[2]) * t)})`;
}

export function KColor(K, Kmax = K_BULK) {
  const t = Math.min(1, Math.max(0, K / Kmax));
  const dead = getTheme() === 'dark' ? 'rgb(59, 66, 84)' : 'rgb(160, 168, 184)';
  const alive = getTheme() === 'dark' ? 'rgb(240, 192, 96)' : 'rgb(184, 118, 20)';
  return lerpColor(dead, alive, t);
}

// --- KaTeX local auto-render & interactive equations ---

function _resolveSiteUrl(url) {
  if (!url) return '#';
  if (/^(?:https?:|#)/.test(url)) return url;
  const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '.';
  if (url === '/') return `${root}/index.html`;
  return url.startsWith('/') ? `${root}${url}` : url;
}

export function renderMath(root = typeof document !== 'undefined' ? document.body : null) {
  if (typeof window === 'undefined' || !root || typeof window.renderMathInElement !== 'function') {
    return;
  }
  window.renderMathInElement(root, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false },
    ],
    throwOnError: false,
    trust: (ctx) => ctx.command === '\\htmlClass' || ctx.command === '\\htmlData',
  });
}

export function wireEquation(blockIdOrEl, symbolData = {}) {
  if (typeof document === 'undefined') return;
  const container = typeof blockIdOrEl === 'string'
    ? document.getElementById(blockIdOrEl)
    : blockIdOrEl;
  if (!container) return;

  const eqId = typeof blockIdOrEl === 'string' ? blockIdOrEl : (container.id || container.dataset.eqId || '');
  const resolvedMap = resolveSymbolMap(eqId, symbolData);

  // Ensure KaTeX has rendered any $$...$$ containing \htmlData/\htmlClass before querying .eq-symbol
  renderMath(container);

  const bindNow = () => {
    // Sync data-symbol from KaTeX outer \htmlData wrapper onto the inner .eq-symbol element
    container.querySelectorAll('.eq-symbol').forEach((sym) => {
      if (!sym.dataset.symbol) {
        const host = sym.closest('[data-symbol]');
        if (host && host.dataset.symbol) {
          sym.dataset.symbol = host.dataset.symbol;
        }
      }
    });

    const symbols = [...container.querySelectorAll('.eq-symbol')].filter((el) => Boolean(el.dataset.symbol));
    if (symbols.length === 0) return false;

    // Ensure .eq-prompt (with 4-color role legend) and .eq-detail exist inside the container
    const insertBeforeEl = container.querySelector('.eq-howitworks, .eq-provenance');
    let prompt = container.querySelector('.eq-prompt');
    if (!prompt) {
      prompt = document.createElement('p');
      prompt.className = 'eq-prompt';
      prompt.innerHTML =
        'Click any colored part to see what it is, how to pronounce it, and what it means ' +
        '<span class="eq-legend" aria-hidden="true">' +
          '<span class="eq-legend-dot state">state</span>' +
          '<span class="eq-legend-dot param">parameter</span>' +
          '<span class="eq-legend-dot struct">structure</span>' +
          '<span class="eq-legend-dot op">operator</span>' +
        '</span>';
      if (insertBeforeEl) container.insertBefore(prompt, insertBeforeEl);
      else container.appendChild(prompt);
    } else if (!prompt.querySelector('.eq-legend')) {
      const leg = document.createElement('span');
      leg.className = 'eq-legend';
      leg.setAttribute('aria-hidden', 'true');
      leg.innerHTML =
        '<span class="eq-legend-dot state">state</span>' +
        '<span class="eq-legend-dot param">parameter</span>' +
        '<span class="eq-legend-dot struct">structure</span>' +
        '<span class="eq-legend-dot op">operator</span>';
      prompt.appendChild(document.createTextNode(' '));
      prompt.appendChild(leg);
    }

    let detail = container.querySelector('.eq-detail');
    if (!detail) {
      detail = document.createElement('div');
      detail.className = 'eq-detail';
      if (insertBeforeEl) container.insertBefore(detail, insertBeforeEl);
      else container.appendChild(detail);
    }

    // Store latest symbol map on container so re-calls update definitions without duplicating listeners
    container._eqSymbolMap = { ...(container._eqSymbolMap || {}), ...resolvedMap };

    if (container.dataset.eqWired === 'true') {
      // Still bind any newly rendered .eq-symbol nodes if KaTeX ran after an earlier call
      symbols.forEach((s) => attachSym(s));
      return true;
    }
    container.dataset.eqWired = 'true';

    function activate(s) {
      const key = s.dataset.symbol;
      const map = container._eqSymbolMap || resolvedMap;
      const info = map[key];
      if (!info) return;

      const allSyms = container.querySelectorAll('.eq-symbol[data-symbol]');
      const wasActive = s.classList.contains('active');
      allSyms.forEach((x) => {
        x.classList.remove('active');
        x.setAttribute('aria-pressed', 'false');
      });

      detail.classList.remove('role-state', 'role-param', 'role-struct', 'role-op');
      if (wasActive) {
        detail.classList.remove('visible');
        detail.innerHTML = '';
        if (prompt) prompt.style.display = '';
        return;
      }

      // Highlight every occurrence of the same symbol inside this equation
      allSyms.forEach((x) => {
        if (x.dataset.symbol === key) {
          x.classList.add('active');
          x.setAttribute('aria-pressed', 'true');
        }
      });

      const role = s.classList.contains('state')
        ? 'state'
        : s.classList.contains('param')
        ? 'param'
        : s.classList.contains('struct')
        ? 'struct'
        : s.classList.contains('op')
        ? 'op'
        : 'state';
      detail.classList.add(`role-${role}`);

      const pronounce = info.pronounce || inferPronunciation(key, info.name);
      const linkHtml = info.link
        ? `<div class="eq-prereq-link"><a href="${_resolveSiteUrl(info.link)}">${info.linkLabel || 'Prerequisite →'}</a></div>`
        : '';
      detail.innerHTML = `
        <div class="name">${info.name}</div>
        <div class="pronounce">pronounced <em>${pronounce}</em></div>
        <div class="description">${info.description}</div>
        ${linkHtml}
      `;
      detail.classList.add('visible');
      if (prompt) prompt.style.display = 'none';
      renderMath(detail);
    }

    function attachSym(s) {
      if (s.dataset.eqBound === 'true') return;
      s.dataset.eqBound = 'true';
      s.setAttribute('tabindex', '0');
      s.setAttribute('role', 'button');
      s.setAttribute('aria-pressed', 'false');
      s.addEventListener('click', (e) => {
        e.stopPropagation();
        activate(s);
      });
      s.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate(s);
        }
      });
    }

    symbols.forEach((s) => attachSym(s));
    return true;
  };

  if (!bindNow()) {
    // KaTeX auto-render script may still be deferred; retry once after window load
    window.addEventListener('load', () => {
      renderMath(container);
      bindNow();
    }, { once: true });
  }
}

export function wireAllPageEquations(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  for (const eqId of Object.keys(EQUATION_CATALOG)) {
    const el = document.getElementById(eqId);
    if (el) wireEquation(el, EQUATION_CATALOG[eqId]);
  }
  root.querySelectorAll('.math-block, .equation-block, .lean-katex-box').forEach((blk) => {
    if (blk.dataset.eqWired === 'true') return;
    if (blk.querySelector('.eq-symbol') || blk.querySelector('[data-symbol]')) {
      wireEquation(blk, {});
    }
  });
}

// --- Glossary & Prerequisite Popovers ---

export const GLOSSARY = {
  coherence_capital: {
    term: 'Coherence Capital (C = I<sub>&phi;</sub> &middot; &rho;)',
    definition: 'Alignment I<sub>&phi;</sub> multiplied by circular phase diversity &rho; = 1 &minus; |mean resultant|. Vanishes in both noise and trivial unison; peaks at structured synchrony.',
    href: '/foundations/sections/02-capital.html',
  },
  bkt: {
    term: 'BKT Transition (K<sub>BKT</sub> = 2/&pi;)',
    definition: 'The Berezinskii&ndash;Kosterlitz&ndash;Thouless critical coupling separating bound vortex&ndash;antivortex order from unbound thermal chaos.',
    href: '/curriculum/bkt-transition/',
  },
  'bkt-wall': {
    term: 'BKT Wall (K<sub>BKT</sub> = 2/&pi;)',
    definition: 'Exact topological phase-unbinding threshold where vortex energy &pi;K ln R balances entropy 2 ln R.',
    href: '/physics/alpha/sections/11-bkt-wall.html',
  },
  'quasi-long-range-order': {
    term: 'Quasi-Long-Range Order (QLRO)',
    definition: 'Order above K<sub>BKT</sub> = 2/&pi; where bound vortex&ndash;antivortex pairs cancel far-field distortion, so correlations decay algebraically (power-law) rather than exponentially.',
    href: '/curriculum/bkt-transition/sections/03-the-wall.html',
  },
  r0: {
    term: 'Von Mises Order Parameter R<sub>0</sub>(K)',
    definition: 'Ratio I<sub>1</sub>(K)/I<sub>0</sub>(K) of modified Bessel functions measuring average alignment along a bond of coupling K. At K<sub>BKT</sub> = 2/&pi;, R<sub>0</sub> &approx; 0.30320246.',
    href: '/curriculum/sections/06-von-mises.html',
  },
  fiedler: {
    term: 'Fiedler Vector (v<sub>2</sub>, &lambda;<sub>2</sub>)',
    definition: 'Second-smallest eigenvector of the weighted graph Laplacian L = D &minus; K; detects structural bottlenecks and protects bridges under the CLR.',
    href: '/curriculum/graphs-spectra/',
  },
  'fiedler-mode': {
    term: 'Fiedler Mode (&lambda;<sub>2</sub>, v<sub>2</sub>)',
    definition: 'The lowest nonzero eigenmode of the graph Laplacian L = D &minus; K. Its eigenvector v<sub>2</sub> separates the graph across its weakest structural bottleneck.',
    href: '/curriculum/graphs-spectra/sections/03-fiedler.html',
  },
  manifold: {
    term: 'Manifold',
    definition: 'A smooth space that looks flat up close even when globally curved (like Earth, a torus, or a unit hypersphere S<sup>D&minus;1</sup>).',
    href: '/curriculum/topology-manifolds/',
  },
  'tangent-space': {
    term: 'Tangent Space (T<sub>x</sub>S<sup>D&minus;1</sup>)',
    definition: 'The flat (D&minus;1)-dimensional hyperplane of velocities perpendicular to a unit vector x on S<sup>D&minus;1</sup>, obtained via the projector I &minus; x x<sup>&top;</sup>.',
    href: '/curriculum/lohe-hypersphere/sections/01-sphere-dynamics.html',
  },
  'parallel-transport': {
    term: 'Parallel Transport',
    definition: 'Sliding a tangent vector along a curve on a curved manifold without rotating it inside the local tangent plane. On curved surfaces, closed loops still rotate the vector.',
    href: '/curriculum/gauge-holonomy/sections/01-parallel-transport.html',
  },
  'coarse-graining': {
    term: 'Coarse-Graining (Block Renormalization)',
    definition: 'Grouping adjacent microscopic sites into super-sites and rescaling so irrelevant short-range jitter drops out and large-scale fixed points emerge.',
    href: '/curriculum/coarse-graining/sections/01-squinting.html',
  },
  'fixed-point': {
    term: 'Renormalization Fixed Point',
    definition: 'A coupling or probability rule unchanged under coarse-graining (R(H*) = H*). Trivial fixed points represent pure order or pure noise; unstable fixed points mark phase transitions.',
    href: '/curriculum/coarse-graining/sections/02-flows.html',
  },
  'dead-zone': {
    term: 'CLR Dead Zone (r&middot;c &le; 4)',
    definition: 'The alignment regime cos(&Delta;&theta;) &le; 4/r where the CLR potential V(K) has only one minimum at K* = 0, causing any living bond to decay away.',
    href: '/curriculum/living-k/sections/02-the-rule.html',
  },
  'lohe-model': {
    term: 'Lohe Model (Hypersphere Kuramoto)',
    definition: 'Max Lohe&rsquo;s 2009 generalization of Kuramoto oscillators from S<sup>1</sup> to arbitrary unit hyperspheres S<sup>D&minus;1</sup>, projecting neighbor pulls onto each vector&rsquo;s tangent plane.',
    href: '/curriculum/lohe-hypersphere/',
  },
  procrustes: {
    term: 'Orthogonal Procrustes',
    definition: 'Closed-form rigid rotation Q &isin; O(D) minimizing ||AQ &minus; B||<sub>F</sub> between two coordinate frames without changing distances or angles.',
    href: '/curriculum/sections/svd-procrustes.html',
  },
  nematic_lohe: {
    term: 'Nematic Lohe Dynamics',
    definition: 'Sign-invariant coupled-oscillator alignment on S<sup>D&minus;1</sup> minimizing the quadratic nematic potential, algebraically identical to second-order InfoNCE (analytic = 0; Float64 &le; 2.22e-16).',
    href: '/curriculum/lohe-hypersphere/',
  },
  causal_prefix_c: {
    term: 'Causal Prefix Nematic Tensor (C<sub>&le;t</sub>)',
    definition: 'Running rank-one sum C<sub>&le;t</sub> = (1/t) &Sigma;<sub>&tau;&le;t</sub> z<sub>&tau;</sub> z<sub>&tau;</sub><sup>&top;</sup> inducing nematic anti-collapse repulsion across depth without peeking at future tokens (0.0e+00 future leak).',
    href: '/lohecore/05-lohecore-architecture.html',
  },
  online_retraction: {
    term: 'Frozen-Bath Sphere Retraction',
    definition: 'Single-step tangent projection and normalization z<sup>(t+1)</sup> = normalize(z<sup>(t)</sup> + &eta; P<sub>T</sub>(g)) onto S<sup>D&minus;1</sup> with zero anchor drift and 0.60 ms latency.',
    href: '/curriculum/lohe-hypersphere/',
  },
  symmetry_barrier: {
    term: 'K! Permutation Symmetry Barrier (E7b)',
    definition: 'On an unlabeled K-domain graph with N = 0 anchors, all K! = 120 domain permutations have identical intrinsic geometry, bounding unsupervised GW retrieval to chance (3.84% vs 4.11%).',
    href: '/curriculum/sections/07-rotation-groups.html',
  },
  r3d: {
    term: 'R3D v0 (E(3)-Invariant Electron Density)',
    definition: 'Clean-room 70D analytical descriptor combining Debye X-ray scattering P<sub>&rho;</sub>(k), electrostatic S<sub>q</sub>(k), Lebedev GIPF surface ESP, and multipoles.',
    href: '/curriculum/sections/07-rotation-groups.html',
  },
  'diamond-lattice': {
    term: '3D Diamond Lattice (z = 4)',
    definition: 'Unique 3D crystal combining sp<sup>3</sup> tetrahedral coordination z = 4, bipartite A/B sublattices, and girth-6 hexagons.',
    href: '/physics/alpha/sections/08-diamond.html',
  },
  'fine-structure': {
    term: 'Fine-Structure Constant (&alpha; &approx; 1/137.036)',
    definition: 'Dimensionless QED coupling strength; exploratory bare CLR diamond evaluation gives 1/&alpha;<sub>BKT</sub> = 137.03205 (&minus;28.8 ppm), within-scheme LCE gives 137.035999 (1.5 ppb).',
    href: '/physics/alpha/sections/13-alpha-formula.html',
  },
  deff: {
    term: 'Participation Ratio (d<sub>eff</sub>)',
    definition: 'Effective active dimension (&Sigma;&sigma;<sub>i</sub><sup>2</sup>)<sup>2</sup> / &Sigma;&sigma;<sub>i</sub><sup>4</sup> measuring how many independent singular directions carry the computation.',
    href: '/curriculum/sections/svd-procrustes.html',
  },
  holonomy: {
    term: 'Holonomy',
    definition: 'Net rotation accumulated by a vector when parallel-transported around a closed loop in curved space.',
    href: '/curriculum/gauge-holonomy/',
  },
  lean_sorry: {
    term: 'Lean 4 Node &amp; sorry: 0',
    definition: 'A machine-checked theorem or definition in project-89/Foundation verified by Lean&rsquo;s kernel against explicit axioms with zero unproven gaps.',
    href: '/curriculum/sections/formal-proof-lean.html',
  },
  vortex: {
    term: 'Topological Vortex (Q &isin; &Zopf;)',
    definition: 'A point or loop defect in a phase field around which angles wind by a nonzero integer multiple 2&pi;Q (&plusmn;1, &plusmn;2, &hellip;). Local nudges can move its core, never erase its quantized winding integer.',
    href: '/curriculum/bkt-transition/sections/01-vortices.html',
  },
  universality: {
    term: 'Universality',
    definition: 'The phenomenon where systems with different microscopic rules flow to the same coarse-grained fixed point, sharing identical large-scale exponents determined only by symmetry and dimension.',
    href: '/curriculum/coarse-graining/sections/03-universality.html',
  },
  gauge: {
    term: 'Gauge Choice (Local Reference Frame)',
    definition: 'An arbitrary site-by-site choice of coordinate axes used to measure vectors or phases. Physical observables like holonomy and inner products are invariant under gauge relabeling.',
    href: '/curriculum/gauge-holonomy/sections/02-gauge.html',
  },
  connection: {
    term: 'Connection (A<sub>&mu;</sub>)',
    definition: 'The local rule translating a vector or phase from one site&rsquo;s reference frame to its neighbor&rsquo;s frame so directional derivatives are well-defined across a curved manifold.',
    href: '/curriculum/gauge-holonomy/sections/02-gauge.html',
  },
  laplacian: {
    term: 'Graph Laplacian (L = D &minus; K)',
    definition: 'The symmetric operator measuring how far each node&rsquo;s value sits from the weighted average of its neighbors. Its eigenvalues &lambda;<sub>k</sub> &ge; 0 set relaxation rates and vibrational stiffnesses.',
    href: '/curriculum/graphs-spectra/sections/02-laplacian.html',
  },
  eigenmode: {
    term: 'Eigenmode',
    definition: 'A natural collective pattern of a coupled system that oscillates or relaxes independently at its own characteristic rate without mixing energy into other modes.',
    href: '/curriculum/graphs-spectra/sections/01-modes.html',
  },
  eigenvector: {
    term: 'Eigenvector (v<sub>k</sub>)',
    definition: 'A spatial pattern across a graph or matrix whose shape stays unchanged under the operator L (L v<sub>k</sub> = &lambda;<sub>k</sub> v<sub>k</sub>), only scaling in amplitude.',
    href: '/curriculum/graphs-spectra/sections/01-modes.html',
  },
  eigenvalue: {
    term: 'Eigenvalue (&lambda;<sub>k</sub>)',
    definition: 'The scalar stiffness or decay factor multiplying an eigenvector under a linear operator (L v<sub>k</sub> = &lambda;<sub>k</sub> v<sub>k</sub>); for spring/oscillator networks, mode frequency scales as &radic;&lambda;<sub>k</sub>.',
    href: '/curriculum/graphs-spectra/sections/01-modes.html',
  },
  quenched: {
    term: 'Quenched Coupling (dK/dt = 0)',
    definition: 'Holding network couplings K<sub>ij</sub> fixed on the fast timescale of phase motion. Exact for a frozen inference pass, and valid whenever phase relaxation is much faster than bond adaptation.',
    href: '/curriculum/living-k/sections/01-quenched.html',
  },
  bistability: {
    term: 'Bistability',
    definition: 'Existence of two stable equilibria for the same frequency gap&mdash;one extinguished (K = 0) and one phase-locked (K* &gt; 0)&mdash;so history (cold vs. warm start) decides survival.',
    href: '/curriculum/living-k/sections/02-the-rule.html',
  },
  clr: {
    term: 'Coherence-Locked Reinforcement (CLR)',
    definition: 'Adaptive bond law dK<sub>ij</sub>/dt = g[cos(&theta;<sub>i</sub> &minus; &theta;<sub>j</sub>)]<sub>+</sub>(1 &minus; K<sub>ij</sub>) &minus; &ell; K<sub>ij</sub> coupled with Fiedler bridge stabilization.',
    href: '/foundations/sections/03-clr.html',
  },
  bipartite: {
    term: 'Bipartite Lattice (A/B Sublattices)',
    definition: 'Graph whose vertices partition into two disjoint sets A and B such that every edge connects A to B, eliminating odd frustration loops.',
    href: '/physics/alpha/sections/08-diamond.html',
  },
  legality: {
    term: 'Legality Conditions (L1&ndash;L4)',
    definition: 'The explicit dynamical corridor (positive phase order floor I<sub>&phi;</sub> &ge; &epsilon;<sub>I</sub>, bounded frequency drift, energy descent dH/dt &le; 0, and bounded noise) inside which the Coherence Theorem dC/dt &ge; 0 holds.',
    href: '/foundations/sections/03-clr.html#legality-conditions',
  },
  platonic_centroid: {
    term: 'Platonic Centroid (C*)',
    definition: 'L<sub>2</sub>-normalized Fr&eacute;chet average of K independently aligned representations inside a shared orthogonal hub chart, suppressing model-private noise.',
    href: '/curriculum/sections/svd-procrustes.html',
  },
  higham_ncm: {
    term: 'Higham Nearest Correlation Matrix (NCM)',
    definition: 'Alternating-projection cone projection onto symmetric positive semidefinite matrices with unit diagonal (CKA = 0.9991 vs Nematic Lohe).',
    href: '/curriculum/sections/svd-procrustes.html',
  },
  causal_prefix: {
    term: 'Causal Prefix Second Moment (C<sub>&lt;t</sub>)',
    definition: 'Running rank-2 or low-rank sum &Sigma;<sub>s&lt;t</sub> w<sub>s</sub> z<sub>s</sub> z<sub>s</sub><sup>&top;</sup> maintaining strict causality (0.0e+00 future leak) while preventing rank-1 collapse.',
    href: '/curriculum/lohe-hypersphere/',
  },
  pas: {
    term: 'Phase Alignment Score (PAS)',
    definition: 'Order metric tracking how strongly coupled modes reside in the 0.72&ndash;0.85 BKT liquid-crystal band without collapsing to rigid lock.',
    href: '/mind/sections/01-the-edge.html',
  },
  topology: {
    term: 'Fundamental Group &pi;<sub>1</sub>(M)',
    definition: 'Homotopy classes of closed loops on manifold M; non-zero on S<sup>1</sup> and T<sup>2</sup> (allowing strange loops), trivial on S<sup>2</sup>.',
    href: '/curriculum/topology-manifolds/',
  },
  pre_ln_shell: {
    term: 'Pre-LN Sphere Shell (x&#x0302;<sub>l</sub> = Norm(x<sub>l</sub>))',
    definition: 'In Pre-LayerNorm transformers, the residual stream radius ||x<sub>l</sub>|| grows 10&times;&ndash;100&times; with depth while RMSNorm/LayerNorm projects directions onto the unit shell S<sup>D&minus;1</sup> before each coupling block.',
    href: '/curriculum/inside-a-transformer/',
  },
  relative_write_norm: {
    term: 'Relative Write Norm (M1: &Delta;&theta; &approx; ||w|| / ||x||)',
    definition: 'Geodesic angular step induced by an attention head write vector w on a residual state of norm ||x||. Achieves 0.850&ndash;0.919 head-ablation AUC on GPT-2/SmolLM2, replacing the demoted &tau; = 0.96/&radic;d rule.',
    href: '/lohecore/01-transformer-anatomy.html',
  },
  rope_u1: {
    term: 'RoPE U(1)<sup>d<sub>h</sub>/2</sup> Gauge Connection',
    definition: 'Rotary Position Embedding acts as a position-dependent planar rotation across 2D frequency pairs (m = 0&hellip;d<sub>h</sub>/2&minus;1), turning sequence offset (n &minus; m) into parallel transport.',
    href: '/curriculum/gauge-holonomy/',
  },
  fiber_bundle_gauge: {
    term: 'Fiber Bundle &amp; GL(d<sub>h</sub>) Gauge Invariance',
    definition: 'Sequence positions form the base space; content vectors live in per-position fibers with local charts connected by RoPE. Value-output matrices satisfy W<sub>V</sub> W<sub>O</sub> = (W<sub>V</sub> G)(G<sup>&minus;1</sup> W<sub>O</sub>) for any invertible G &isin; GL(d<sub>h</sub>, &Ropf;).',
    href: '/curriculum/gauge-holonomy/',
  },
  ir_radar: {
    term: 'Analytical U(1) IR-Radar (M7+M8)',
    definition: 'Block-averaging RoPE keys over B tokens attenuates UV frequencies (&theta;<sub>m</sub> B &ge; &pi;/2) via the Dirichlet sinc kernel while preserving slow IR modes (&theta;<sub>m</sub> B &lt; &pi;/2) as a 54-byte compass pointing to exact 3-bit cold blocks.',
    href: '/curriculum/coarse-graining/',
  },
  semantic_ivf: {
    term: 'RG Semantic IVF (4.74&times; Scan Reduction)',
    definition: 'Clustering fine B=32 IR centroids semantically avoids the needle dilution of contiguous B=256 trees, reaching 20/20 strict recall at 214.3 scanned nodes (4.74&times; reduction vs flat 1016).',
    href: '/lohecore/03-fold-kv-and-ir-radar.html',
  },
  sqrt_whitening: {
    term: 'Square-Root Whitening &amp; Orthogonal Procrustes',
    definition: 'Rescaling anisotropic covariance eigenvalues by &Sigma;<sup>&minus;1/2</sup> before solving Q* = UV<sup>&top;</sup> &isin; O(D) aligns independent models (including different tokenizers) to 198/200 = 99.0% Top-1 at D=128.',
    href: '/curriculum/sections/svd-procrustes.html',
  },
  lohecore_su2: {
    term: 'LoheCore Product Manifold (S<sup>D/2&minus;1</sup> &times; SU(2)<sup>D/8</sup>)',
    definition: 'Separates a static semantic atlas on S<sup>D/2&minus;1</sup> from isometric spinor routing fibers in SU(2)<sup>D/8</sup>, tested with causal prefix repulsion C<sub>&le;t</sub> across Gate 19C/D/E.',
    href: '/curriculum/sections/07-rotation-groups.html',
  },
};

export function registerGlossary(entries) {
  Object.assign(GLOSSARY, entries);
}

export function installGlossaryTooltips(root = typeof document !== 'undefined' ? document : null) {
  if (typeof document === 'undefined' || !root) return;
  let popover = null;

  function closePopover() {
    if (popover) {
      popover.remove();
      popover = null;
    }
  }

  function showFor(el) {
    const key = el.dataset.term;
    const entry = GLOSSARY[key];
    if (!entry) return;
    closePopover();

    popover = document.createElement('div');
    popover.className = 'glossary-popover';
    popover.setAttribute('role', 'dialog');
    popover.innerHTML = `
      <div class="glossary-popover-title">${entry.term}</div>
      <div>${entry.definition}</div>
      <a class="glossary-popover-link" href="${_resolveSiteUrl(entry.href)}">First built in →</a>
    `;
    document.body.appendChild(popover);
    renderMath(popover);

    const rect = el.getBoundingClientRect();
    const popRect = popover.getBoundingClientRect();
    const left = Math.max(12, Math.min(window.innerWidth - popRect.width - 12, rect.left));
    const minTop = 62;
    const maxTop = Math.max(minTop, window.innerHeight - popRect.height - 12);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - minTop;
    let top;
    if (popRect.height + 8 <= spaceBelow || spaceBelow >= spaceAbove) {
      top = Math.min(maxTop, Math.max(minTop, rect.bottom + 8));
    } else {
      top = Math.max(minTop, Math.min(maxTop, rect.top - popRect.height - 8));
    }
    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  const terms = root.querySelectorAll('dfn[data-term], .glossary-term[data-term]');
  terms.forEach((el) => {
    el.setAttribute('tabindex', '0');
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      showFor(el);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        showFor(el);
      }
    });
  });

  document.addEventListener('click', (e) => {
    if (popover && !popover.contains(e.target)) closePopover();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePopover();
  });
  window.addEventListener('scroll', closePopover, { passive: true });
}

// --- Responsive Sidebar Shell ---

export function installNavShell() {
  if (typeof document === 'undefined') return;
  const toggle = document.querySelector('.sidebar-toggle');
  const sidebar = document.getElementById('site-sidebar');
  const backdrop = document.querySelector('.sidebar-backdrop');
  if (!toggle || !sidebar) return;

  const isMobile = () =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 960px)').matches;

  function setOpen(open) {
    document.body.setAttribute('data-nav-open', open ? 'true' : 'false');
    toggle.setAttribute('aria-expanded', String(open));
    if (backdrop) backdrop.hidden = !open;
  }

  function setCollapsed(collapsed) {
    document.body.setAttribute('data-sidebar-collapsed', collapsed ? 'true' : 'false');
    toggle.setAttribute('aria-expanded', String(!collapsed));
    try {
      localStorage.setItem('coh-sidebar-collapsed', collapsed ? 'true' : 'false');
    } catch (_) {}
  }

  try {
    if (!isMobile()) {
      const saved = localStorage.getItem('coh-sidebar-collapsed') === 'true';
      document.body.setAttribute('data-sidebar-collapsed', saved ? 'true' : 'false');
      toggle.setAttribute('aria-expanded', String(!saved));
    }
  } catch (_) {}

  toggle.addEventListener('click', () => {
    if (isMobile()) {
      const isOpen = document.body.getAttribute('data-nav-open') === 'true';
      setOpen(!isOpen);
    } else {
      const isCollapsed = document.body.getAttribute('data-sidebar-collapsed') === 'true';
      setCollapsed(!isCollapsed);
    }
  });

  if (backdrop) {
    backdrop.addEventListener('click', () => setOpen(false));
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isMobile()) setOpen(false);
  });
}

// --- WebAudio sonification ---

let _actx = null;
let _masterGain = null;

export function audioContext() {
  if (typeof window === 'undefined') return null;
  try {
    if (!_actx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      _actx = new Ctor();
      _masterGain = _actx.createGain();
      _masterGain.gain.value = 0.14;
      _masterGain.connect(_actx.destination);
    }
    if (_actx.state === 'suspended' && typeof _actx.resume === 'function') {
      Promise.resolve(_actx.resume()).catch(() => {});
    }
    return _actx;
  } catch (_) {
    _actx = null;
    _masterGain = null;
    return null;
  }
}

export function makeSoundToggle(container, { label = 'sound', id } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  if (id) btn.id = id;
  btn.className = 'sound-toggle';
  btn.textContent = '\u{1F507} ' + label;
  btn.setAttribute('aria-pressed', 'false');
  const state = { on: false, gain: null, _subs: [] };
  btn.addEventListener('click', () => {
    state.on = !state.on;
    btn.textContent = (state.on ? '\u{1F50A} ' : '\u{1F507} ') + label;
    btn.setAttribute('aria-pressed', String(state.on));
    const ctx = audioContext();
    if (ctx && _masterGain) {
      try {
        if (!state.gain) {
          state.gain = ctx.createGain();
          state.gain.gain.value = 0;
          state.gain.connect(_masterGain);
        }
        state.gain.gain.setTargetAtTime(state.on ? 1 : 0, ctx.currentTime, 0.06);
      } catch (_) {
        state.gain = null;
      }
    }
    state._subs.forEach((f) => {
      try { f(state.on); } catch (_) {}
    });
  });
  const target = container?.querySelector('.hud-actions, .control-actions') || container;
  if (target) target.appendChild(btn);
  state.onChange = (f) => state._subs.push(f);
  return state;
}

export function makeVoices(sound, n, { freq = 220 } = {}) {
  let voices = null;
  function build() {
    const ctx = audioContext();
    if (!ctx || !sound.gain) return;
    try {
      voices = Array.from({ length: n }, () => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        g.gain.value = 0;
        osc.connect(g);
        g.connect(sound.gain);
        osc.start();
        return { osc, g };
      });
    } catch (_) {
      voices = null;
    }
  }
  sound.onChange((on) => { if (on && !voices) build(); });
  return {
    set(i, f, a) {
      if (!voices || !sound.on || !_actx) return;
      try {
        const t = _actx.currentTime;
        if (f > 0) voices[i].osc.frequency.setTargetAtTime(f, t, 0.04);
        voices[i].g.gain.setTargetAtTime(Math.max(0, a) / n, t, 0.04);
      } catch (_) {}
    },
  };
}

// --- Auto-initialization on browser load ---

installThemeToggle();
if (typeof document !== 'undefined') {
  const initShell = () => {
    installNavShell();
    installGlossaryTooltips(document);
    renderMath(document.body);
    wireAllPageEquations(document);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
  window.addEventListener('load', () => {
    renderMath(document.body);
    wireAllPageEquations(document);
  }, { once: true });
}
