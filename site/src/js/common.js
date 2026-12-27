/* Shared utilities for the Coherence Lattice Unified Explorable. */

import { resolveSymbolMap, inferPronunciation, EQUATION_CATALOG } from './equations.js';

// --- Theme system ------------------------------------------------------

const _cssVars = {
  bg: '--canvas-bg',
  bgSoft: '--canvas-bg-soft',
  surface: '--surface',
  surfaceWell: '--surface-well',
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
  brass: '--brass',
  alive: '--alive',
  vortex: '--vortex',
  gold: '--gold',
  violet: '--violet',
  seriesA: '--series-a',
  seriesB: '--series-b',
  rule: '--rule',
  ruleStrong: '--rule-strong',
  statusProven: '--status-proven',
  statusIdentity: '--status-identity',
  statusMeasured: '--status-measured',
  statusPreliminary: '--status-preliminary',
  statusFalsified: '--status-falsified',
};

const _fallbackDark = {
  bg: '#0D1014', bgSoft: '#141920', surface: '#141920', surfaceWell: '#1B222C',
  bgGlass: 'rgba(20, 25, 32, 0.88)',
  text: '#EAECEF', textSoft: '#A6B0BD', textFaint: '#8591A0',
  grid: 'rgba(166, 176, 189, 0.14)', axis: 'rgba(166, 176, 189, 0.34)', axisBold: 'rgba(234, 236, 239, 0.50)',
  blue: '#64B8BE', green: '#72B986', orange: '#E09F4B',
  burgundy: '#DF7C75', purple: '#A99CE0',
  accent: '#64B8BE', brass: '#D8A657', alive: '#D8A657', vortex: '#A99CE0',
  gold: '#D8A657', violet: '#A99CE0',
  seriesA: '#E09F4B', seriesB: '#64B8BE',
  rule: '#27303C', ruleStrong: '#3B4859',
  statusProven: '#72B986', statusIdentity: '#64B8BE', statusMeasured: '#DF9B5A',
  statusPreliminary: '#A99CE0', statusFalsified: '#DF7C75',
  bondDefault: 'rgba(166, 176, 189, 0.44)',
  bondFaint: 'rgba(133, 145, 160, 0.26)',
};

const _fallbackLight = {
  bg: '#F6F4EF', bgSoft: '#EDEAE2', surface: '#EDEAE2', surfaceWell: '#E4E0D5',
  bgGlass: 'rgba(246, 244, 239, 0.92)',
  text: '#171B20', textSoft: '#4A525D', textFaint: '#5C646E',
  grid: 'rgba(23, 27, 32, 0.11)', axis: 'rgba(23, 27, 32, 0.30)', axisBold: 'rgba(23, 27, 32, 0.52)',
  blue: '#0D6168', green: '#1F6B43', orange: '#B45309',
  burgundy: '#A6332A', purple: '#5745A3',
  accent: '#0D6168', brass: '#8B5B0B', alive: '#8B5B0B', vortex: '#5745A3',
  gold: '#8B5B0B', violet: '#5745A3',
  seriesA: '#B45309', seriesB: '#0D6168',
  rule: '#D0CBC0', ruleStrong: '#A8A193',
  statusProven: '#1F6B43', statusIdentity: '#0D6168', statusMeasured: '#8B5B0B',
  statusPreliminary: '#5745A3', statusFalsified: '#A6332A',
  bondDefault: 'rgba(23, 27, 32, 0.38)',
  bondFaint: 'rgba(23, 27, 32, 0.20)',
};

const _paletteCache = { ..._fallbackDark };

export function getTheme() {
  if (typeof document === 'undefined') return 'dark';
  const explicit = document.documentElement.getAttribute('data-theme');
  return explicit || 'dark';
}

export function refreshPaletteCache() {
  const isLight = getTheme() === 'light';
  const fb = isLight ? _fallbackLight : _fallbackDark;
  if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') {
    Object.assign(_paletteCache, fb);
    return _paletteCache;
  }
  const cs = getComputedStyle(document.documentElement);
  for (const [key, cssName] of Object.entries(_cssVars)) {
    const raw = cs.getPropertyValue(cssName);
    _paletteCache[key] = (raw && raw.trim()) || fb[key] || '#888';
  }
  _paletteCache.bondDefault = fb.bondDefault;
  _paletteCache.bondFaint = fb.bondFaint;
  return _paletteCache;
}

export const palette = new Proxy(_paletteCache, {
  get(target, key) {
    if (typeof key === 'symbol') return target[key];
    if (key in target) return target[key];
    const fb = getTheme() === 'light' ? _fallbackLight : _fallbackDark;
    return fb[key] || '#888';
  },
  has(target, key) {
    return key in target || key in _cssVars || key in _fallbackDark;
  },
});

export function setTheme(theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', theme);
  try { localStorage.setItem('coh-theme', theme); } catch (_) {}
  refreshPaletteCache();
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
  refreshPaletteCache();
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
  document.addEventListener('themechange', () => {
    refreshPaletteCache();
    refreshIcon();
  });

  function mount() {
    if (btn.isConnected) return;
    const mountSlot = document.querySelector('[data-theme-mount]');
    const actions = document.querySelector('.topbar-actions');
    if (mountSlot) {
      mountSlot.appendChild(btn);
    } else if (actions) {
      actions.appendChild(btn);
    } else if (document.body) {
      btn.classList.add('theme-toggle-floating');
      document.body.appendChild(btn);
    }
    refreshPaletteCache();
    refreshIcon();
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
    const raw = history[i];
    if (raw == null) continue;
    const val = typeof raw === 'number' ? raw : raw.C;
    if (val == null || Number.isNaN(val)) continue;
    const sx = spX + (i / Math.max(1, history.length - 1)) * spW;
    const sy = zeroY - Math.min(1, val / Cmax) * (zeroY - topY);
    if (!started) { ctx.moveTo(sx, sy); started = true; }
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  ctx.fillStyle = palette.textFaint;
  ctx.font = 'italic 10px serif';
  ctx.textAlign = 'left';
  ctx.fillText('C(t)', spX + 4, spY + 12);
}

export function redrawOnTheme(draw) {
  if (typeof document === 'undefined' || typeof draw !== 'function') return () => {};
  const handler = () => {
    refreshPaletteCache();
    try { draw(); } catch (err) { console.error('[redrawOnTheme] draw failed:', err); }
  };
  document.addEventListener('themechange', handler);
  return () => document.removeEventListener('themechange', handler);
}

export function runWhenVisible(canvas, fn) {
  let visible = true;
  let stopped = false;
  let dirtyTheme = false;
  let rafId = null;
  let obs = null;

  const safeDraw = () => {
    try { fn(); } catch (err) { console.error('[runWhenVisible] frame failed:', err); }
  };

  const isActive = () =>
    !stopped && visible && (typeof document === 'undefined' || !document.hidden);

  function pause() {
    if (rafId != null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function loop() {
    rafId = null;
    if (!isActive()) return;
    safeDraw();
    if (isActive()) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function schedule() {
    if (rafId == null && isActive()) {
      rafId = requestAnimationFrame(loop);
    }
  }

  if (typeof IntersectionObserver !== 'undefined') {
    obs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const wasVisible = visible;
        visible = e.isIntersecting;
        if (isActive()) {
          if (!wasVisible || dirtyTheme) {
            dirtyTheme = false;
            safeDraw();
          }
          schedule();
        } else {
          pause();
        }
      }
    }, { threshold: 0, rootMargin: '120px' });
    obs.observe(canvas);
  }

  const onVisibilityChange = () => {
    if (isActive()) {
      if (dirtyTheme) {
        dirtyTheme = false;
        safeDraw();
      }
      schedule();
    } else {
      pause();
    }
  };

  const onThemeChange = () => {
    refreshPaletteCache();
    if (isActive()) {
      safeDraw();
    } else {
      dirtyTheme = true;
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('themechange', onThemeChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  safeDraw();
  schedule();

  return {
    stop() {
      stopped = true;
      pause();
      if (obs) obs.disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('themechange', onThemeChange);
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    },
  };
}

export function phaseRgb(angle, isLight = getTheme() === 'light') {
  const twoPi = Math.PI * 2;
  const t = (((angle % twoPi) + twoPi) % twoPi) / twoPi;
  const stops = isLight
    ? [
        [13, 108, 116],  // 0: geodesic verdigris teal
        [180, 92, 16],   // pi/2: warm instrument ochre
        [168, 48, 66],   // pi: deep mineral crimson
        [78, 62, 168],   // 3pi/2: archival indigo
      ]
    : [
        [82, 196, 204],  // 0: geodesic teal
        [224, 159, 75],  // pi/2: warm instrument amber
        [222, 110, 126], // pi: mineral rose
        [140, 126, 232], // 3pi/2: harmonic violet
      ];
  const scaled = t * stops.length;
  const idx = Math.floor(scaled) % stops.length;
  const next = (idx + 1) % stops.length;
  const f = scaled - Math.floor(scaled);
  return [
    Math.round(stops[idx][0] + (stops[next][0] - stops[idx][0]) * f),
    Math.round(stops[idx][1] + (stops[next][1] - stops[idx][1]) * f),
    Math.round(stops[idx][2] + (stops[next][2] - stops[idx][2]) * f),
  ];
}

export function phaseColor(angle, isLight = getTheme() === 'light', alpha = 1) {
  const [r, g, b] = phaseRgb(angle, isLight);
  return alpha >= 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Theme variables use hexadecimal colours. KColor also supplies rgb() strings.
function rgbChannels(colour) {
  if (!colour.startsWith('#')) return colour.match(/[\d.]+/g).map(Number);
  const hex = colour.slice(1);
  const rgb = hex.length <= 4 ? [...hex].map(c=>c+c).join('') : hex;
  return [0,2,4].map(i=>parseInt(rgb.slice(i,i+2),16));
}

export function lerpColor(a, b, t) {
  const pa = rgbChannels(a);
  const pb = rgbChannels(b);
  return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * t)},` +
         `${Math.round(pa[1] + (pb[1] - pa[1]) * t)},` +
         `${Math.round(pa[2] + (pb[2] - pa[2]) * t)})`;
}

export function KColor(K, Kmax = K_BULK) {
  const t = Math.min(1, Math.max(0, K / Kmax));
  const dead = getTheme() === 'dark' ? 'rgb(59, 66, 84)' : 'rgb(168, 161, 147)';
  const alive = getTheme() === 'dark' ? 'rgb(216, 166, 87)' : 'rgb(139, 91, 11)';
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
    ignoredClasses: ['reading-source'], // Pre-rendered from the archived document with trust disabled.
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false },
    ],
    throwOnError: false,
    trust: (ctx) => ctx.command === '\\htmlClass' || ctx.command === '\\htmlData',
  });
}

// KaTeX hides the visual equation from screen readers in favour of MathML.
// Keep the notation intact. One real button per distinct term gives people
// a larger touch target and a keyboard route outside the hidden spans.
function readingKeys(legend, prompt, detail, symbols, definitions) {
  legend.removeAttribute('aria-hidden');
  legend.setAttribute('role','group');
  legend.setAttribute('aria-label','Symbols in this equation');
  legend.replaceChildren();
  detail.setAttribute('aria-live','polite');
  detail.setAttribute('aria-atomic','true');
  prompt.textContent = 'Choose a symbol for its pronunciation and meaning.';
  const seen = new Map();
  for (const s of symbols) {
    const id=s.dataset.symbol;
    const info=definitions[id];
    if (!info) continue;
    if (!seen.has(id)) {
      const key=document.createElement('button');
      const role=['state','param','struct','op'].find(c=>s.classList.contains(c));
      key.type='button';
      key.className='reading-key eq-symbol '+role;
      key.dataset.symbol=id;
      key.textContent=s.textContent;
      key.title=info.name;
      key.setAttribute('aria-label',info.pronounce+' · '+info.name);
      seen.set(id,key);
      legend.append(key);
    }
    const key=seen.get(id);
    s.addEventListener('click',() => key.click());
  }
  // A wide equation may extend off the edge of a phone. Reveal the first
  // matching glyph without scrolling the page away from the explanation.
  legend.closest('.reading-equation').addEventListener('coh:symbol-focus', e => {
    if (!e.detail.active) return;
    const glyphs=symbols.filter(s=>s.dataset.symbol===e.detail.symbol);
    const display=glyphs[0]?.closest('.katex-display');
    if (!display || display.scrollWidth<=display.clientWidth) return;
    const view=display.getBoundingClientRect();
    const rects=glyphs.map(el=>el.getBoundingClientRect());
    if (!rects.some(r=>r.left>=view.left && r.right<=view.right)) {
      display.scrollLeft+=rects[0].left-view.left+(rects[0].width-view.width)/2;
    }
  });
  return [...seen.values()];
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

    // Ensure .eq-prompt, permanent .eq-legend (4-color key), and .eq-detail exist inside the container
    const insertBeforeEl = container.querySelector('.eq-howitworks, .eq-provenance');
    let prompt = container.querySelector('.eq-prompt');
    if (!prompt) {
      prompt = document.createElement('p');
      prompt.className = 'eq-prompt';
      prompt.textContent = 'Click any colored symbol (or use ←/→ keys) to inspect its meaning and pronunciation.';
      if (insertBeforeEl) container.insertBefore(prompt, insertBeforeEl);
      else container.appendChild(prompt);
    }

    // Keep .eq-legend permanently visible as a sibling outside .eq-prompt (never hidden on click)
    let legend = container.querySelector('.eq-legend');
    if (!legend) {
      legend = document.createElement('div');
      legend.className = 'eq-legend';
      legend.setAttribute('aria-hidden', 'true');
      legend.innerHTML =
        '<span class="eq-legend-dot state">state</span>' +
        '<span class="eq-legend-dot param">parameter</span>' +
        '<span class="eq-legend-dot struct">structure</span>' +
        '<span class="eq-legend-dot op">operator</span>';
      prompt.insertAdjacentElement('afterend', legend);
    } else if (prompt.contains(legend)) {
      prompt.insertAdjacentElement('afterend', legend);
    }

    let detail = container.querySelector('.eq-detail');
    if (!detail) {
      detail = document.createElement('div');
      detail.className = 'eq-detail';
      legend.insertAdjacentElement('afterend', detail);
    }

    // Store latest symbol map on container so re-calls update definitions without duplicating listeners
    container._eqSymbolMap = { ...(container._eqSymbolMap || {}), ...resolvedMap };

    const reading = container.classList.contains('reading-equation');
    if (container.dataset.eqWired === 'true') {
      if (reading) return true;
      // Still bind any newly rendered .eq-symbol nodes if KaTeX ran after an earlier call
      symbols.forEach((s) => attachSym(s));
      return true;
    }
    container.dataset.eqWired = 'true';
    const controls = reading ? readingKeys(legend,prompt,detail,symbols,resolvedMap) : symbols;

    let activeEl = null;

    function closeDrawer() {
      const allSyms = container.querySelectorAll('.eq-symbol[data-symbol]');
      allSyms.forEach((x) => {
        x.classList.remove('active');
        x.setAttribute('aria-pressed', 'false');
      });
      activeEl = null;
      container._eqActiveSymbol = null;
      container.classList.remove('eq-has-focus');
      detail.classList.remove('visible', 'role-state', 'role-param', 'role-struct', 'role-op');
      detail.innerHTML = '';
      if (prompt) prompt.style.display = '';
      container.dispatchEvent(new CustomEvent('coh:symbol-focus', {
        bubbles: true,
        detail: { eqId, symbol: null, role: null, active: false },
      }));
    }

    function activate(s, { keepOpen = false } = {}) {
      const key = s.dataset.symbol;
      const map = container._eqSymbolMap || resolvedMap;
      const info = map[key];
      if (!info) return;

      // Only clicking the exact same element toggles the drawer shut;
      // clicking a second occurrence of the same symbol keeps the drawer open & focused!
      if (!keepOpen && activeEl === s && detail.classList.contains('visible')) {
        closeDrawer();
        return;
      }

      const allSyms = container.querySelectorAll('.eq-symbol[data-symbol]');
      allSyms.forEach((x) => {
        const match = x.dataset.symbol === key;
        x.classList.toggle('active', match);
        x.setAttribute('aria-pressed', match ? 'true' : 'false');
      });

      activeEl = s;
      container._eqActiveSymbol = key;
      container.classList.add('eq-has-focus');
      detail.classList.remove('role-state', 'role-param', 'role-struct', 'role-op');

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
        <div class="eq-detail-head" style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
          <div class="name">${info.name}</div>
          <span class="eq-step-hint" style="font-family:var(--font-mono);font-size:0.72em;color:var(--text-faint);white-space:nowrap;">←/→ step · Esc</span>
        </div>
        <div class="pronounce">pronounced <em>${pronounce}</em></div>
        <div class="description">${info.description}</div>
        ${linkHtml}
      `;
      detail.classList.add('visible');
      if (prompt && !reading) prompt.style.display = 'none';
      if (legend) legend.style.display = '';
      renderMath(detail);
      container.dispatchEvent(new CustomEvent('coh:symbol-focus', {
        bubbles: true,
        detail: { eqId, symbol: key, role, active: true },
      }));
    }

    function stepSymbol(currentEl, delta) {
      const list = reading ? controls : [...container.querySelectorAll('.eq-symbol[data-symbol]')];
      if (list.length === 0) return;
      const idx = list.indexOf(currentEl);
      const nextIdx = ((idx < 0 ? 0 : idx) + delta + list.length) % list.length;
      const target = list[nextIdx];
      target.focus();
      activate(target, { keepOpen: true });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activeEl && detail.classList.contains('visible')) {
        const returnFocus = activeEl;
        closeDrawer();
        if (container.contains(document.activeElement) || document.activeElement === document.body) {
          returnFocus?.focus?.();
        }
      }
    });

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
      s.addEventListener('mouseenter', () => {
        container.dispatchEvent(new CustomEvent('coh:symbol-hover', {
          bubbles: true,
          detail: { eqId, symbol: s.dataset.symbol, hover: true },
        }));
      });
      s.addEventListener('mouseleave', () => {
        container.dispatchEvent(new CustomEvent('coh:symbol-hover', {
          bubbles: true,
          detail: { eqId, symbol: s.dataset.symbol, hover: false },
        }));
      });
      s.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate(s);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepSymbol(s, 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepSymbol(s, -1);
        } else if (e.key === 'Escape' && detail.classList.contains('visible')) {
          e.preventDefault();
          closeDrawer();
        }
      });
    }

    controls.forEach((s) => attachSym(s));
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

// --- EquationBridge: live coupling between interactive equations and simulations ---

export function wireEquationBridge(eqElOrId, bridge = {}) {
  const noop = { destroy() {}, refresh() {} };
  if (typeof document === 'undefined' || !eqElOrId) return noop;
  const container = typeof eqElOrId === 'string'
    ? document.getElementById(eqElOrId)
    : eqElOrId;
  if (!container) return noop;

  if (typeof container._eqBridgeCleanup === 'function') {
    container._eqBridgeCleanup();
  }

  const markBridged = () => {
    container.classList.add('eq-bridged', 'is-bridged');
    container.querySelectorAll('.eq-symbol').forEach((el) => {
      el.classList.add('is-bridged');
    });
  };
  markBridged();

  let focusedSymbol = container._eqActiveSymbol || null;
  let hoveredSymbol = null;
  let lastReported = null;
  let timer = null;
  let destroyed = false;

  const hasLiveGetter = typeof bridge.getLiveValue === 'function';
  const intervalMs = Math.max(50, Math.round(1000 / (bridge.hz || 8)));

  function stopTimer() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function renderLiveValue() {
    if (destroyed || !hasLiveGetter) return;
    const detail = container.querySelector('.eq-detail');
    if (!focusedSymbol || !detail || !detail.classList.contains('visible')) {
      stopTimer();
      return;
    }
    let raw;
    try {
      raw = bridge.getLiveValue(focusedSymbol);
    } catch (_) {
      raw = null;
    }
    let chip = detail.querySelector('.eq-live-val');
    if (raw === null || raw === undefined || raw === '') {
      if (chip) chip.remove();
      return;
    }
    const formatted = typeof raw === 'number'
      ? (Number.isFinite(raw) ? raw.toFixed(3) : String(raw))
      : String(raw);
    if (!chip) {
      chip = document.createElement('div');
      chip.className = 'eq-live-val';
      chip.setAttribute('role', 'status');
      chip.setAttribute('aria-live', 'polite');
      const anchor = detail.querySelector('.pronounce') || detail.querySelector('.eq-detail-head');
      if (anchor) anchor.insertAdjacentElement('afterend', chip);
      else detail.prepend(chip);
    }
    if (chip.textContent !== formatted) {
      chip.textContent = formatted;
    }
  }

  function startTimer() {
    if (destroyed || !hasLiveGetter || !focusedSymbol || timer !== null) return;
    timer = setInterval(() => {
      if (destroyed) {
        stopTimer();
        return;
      }
      if (typeof document !== 'undefined' && document.hidden) return;
      renderLiveValue();
    }, intervalMs);
  }

  function notifyFocus(source) {
    if (destroyed) return;
    const active = hoveredSymbol || focusedSymbol || null;
    if (active === lastReported) return;
    lastReported = active;
    if (typeof bridge.onFocus === 'function') {
      try {
        bridge.onFocus(active, { focused: focusedSymbol, hovered: hoveredSymbol, source });
      } catch (err) {
        console.error('[wireEquationBridge] onFocus failed:', err);
      }
    }
  }

  const onFocusEvent = (e) => {
    const d = e.detail || {};
    focusedSymbol = d.active && d.symbol ? d.symbol : null;
    notifyFocus('focus');
    if (focusedSymbol) {
      renderLiveValue();
      startTimer();
    } else {
      stopTimer();
    }
  };

  const onHoverEvent = (e) => {
    const d = e.detail || {};
    hoveredSymbol = d.hover && d.symbol ? d.symbol : null;
    notifyFocus('hover');
  };

  const onPointerOver = (e) => {
    const sym = e.target?.closest?.('.eq-symbol[data-symbol]');
    if (!sym || !container.contains(sym)) return;
    const key = sym.dataset.symbol;
    if (key && hoveredSymbol !== key) {
      hoveredSymbol = key;
      notifyFocus('pointer');
    }
  };

  const onPointerOut = (e) => {
    const sym = e.target?.closest?.('.eq-symbol[data-symbol]');
    if (!sym || !container.contains(sym)) return;
    const rel = e.relatedTarget?.closest?.('.eq-symbol[data-symbol]');
    if (rel === sym) return;
    hoveredSymbol = rel && container.contains(rel) ? rel.dataset.symbol || null : null;
    notifyFocus('pointer');
  };

  const onWindowLoad = () => {
    if (!destroyed) markBridged();
  };

  container.addEventListener('coh:symbol-focus', onFocusEvent);
  container.addEventListener('coh:symbol-hover', onHoverEvent);
  container.addEventListener('pointerover', onPointerOver);
  container.addEventListener('pointerout', onPointerOut);
  if (typeof window !== 'undefined') {
    window.addEventListener('load', onWindowLoad, { once: true });
  }

  if (focusedSymbol) {
    notifyFocus('init');
    renderLiveValue();
    startTimer();
  }

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    stopTimer();
    container.removeEventListener('coh:symbol-focus', onFocusEvent);
    container.removeEventListener('coh:symbol-hover', onHoverEvent);
    container.removeEventListener('pointerover', onPointerOver);
    container.removeEventListener('pointerout', onPointerOut);
    if (container._eqBridgeCleanup === destroy) {
      container._eqBridgeCleanup = null;
    }
  };

  container._eqBridgeCleanup = destroy;
  return { destroy, refresh: renderLiveValue };
}

// --- Guided Journey Active Recall & Local Progress ---

const LEARN_PROGRESS_KEY = 'coh-learn-progress';
const CORE_JOURNEY_IDS = ['learn-01', 'learn-02', 'learn-03', 'learn-04', 'learn-05'];

function _readLearnProgress() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LEARN_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function _writeLearnProgress(progress) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LEARN_PROGRESS_KEY, JSON.stringify(progress));
  } catch (_) {}
}

export function hydrateJourneyProgress(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  const progress = _readLearnProgress();
  const cards = [...root.querySelectorAll('[data-journey-lesson]')];
  const seenIds = [];

  for (const card of cards) {
    const id = card.dataset.journeyLesson;
    if (!id) continue;
    if (!seenIds.includes(id)) seenIds.push(id);
    const done = Boolean(progress[id]);
    card.classList.toggle('is-completed', done);

    let badge = card.querySelector('.journey-badge[data-progress-badge], .journey-badge');
    if (done) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'journey-badge';
        badge.dataset.progressBadge = 'true';
        const header = card.querySelector('.journey-card-head, .journey-meta');
        if (header) header.appendChild(badge);
        else card.appendChild(badge);
      } else if (!badge.dataset.origLabel) {
        badge.dataset.origLabel = badge.textContent;
      }
      badge.textContent = '\u2713 Explored';
      badge.classList.add('is-completed');
    } else if (badge && badge.dataset.progressBadge === 'true') {
      badge.remove();
    } else if (badge && badge.dataset.origLabel) {
      badge.textContent = badge.dataset.origLabel;
      badge.classList.remove('is-completed');
    }
  }

  const summaryEl = root.getElementById
    ? root.getElementById('journey-progress-summary')
    : document.getElementById('journey-progress-summary');
  if (summaryEl) {
    const ids = seenIds.length > 0 ? seenIds : CORE_JOURNEY_IDS;
    const total = ids.length;
    const doneCount = ids.filter((id) => Boolean(progress[id])).length;
    if (doneCount === 0) {
      if (!summaryEl.textContent || !summaryEl.textContent.trim()) {
        summaryEl.textContent = `0 of ${total} lessons explored`;
      }
    } else if (doneCount >= total) {
      summaryEl.textContent = `\u2713 All ${total} Core Journey lessons explored \u00b7 choose your next journey`;
    } else {
      summaryEl.textContent = `${doneCount} of ${total} lessons explored \u00b7 progress saved in this browser`;
    }
    summaryEl.classList.toggle('is-completed', doneCount >= total && total > 0);
  }
}

export function wireRecallCheck(root = typeof document !== 'undefined' ? document : null) {
  if (!root) return;
  hydrateJourneyProgress(root);

  const blocks = root.querySelectorAll('.recall-check[data-recall-id]');
  if (blocks.length === 0) return;

  const initialProgress = _readLearnProgress();

  blocks.forEach((block) => {
    if (block.dataset.recallWired === 'true') return;
    block.dataset.recallWired = 'true';

    const recallId = block.dataset.recallId;
    const answer = block.dataset.answer;
    const options = [...block.querySelectorAll('.recall-option[data-choice], .recall-option')];
    let feedbackEl = block.querySelector('.recall-feedback');
    if (!feedbackEl) {
      feedbackEl = document.createElement('div');
      feedbackEl.className = 'recall-feedback';
      feedbackEl.hidden = true;
      block.appendChild(feedbackEl);
    }

    if (recallId && initialProgress[recallId]) {
      block.classList.add('is-completed');
    }

    options.forEach((btn) => {
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', () => {
        const choice = btn.dataset.choice ?? '';
        const isCorrect =
          (answer !== undefined && answer !== '' && choice === answer) ||
          btn.dataset.correct === 'true' ||
          btn.hasAttribute('data-correct');

        options.forEach((other) => {
          other.classList.remove('is-correct', 'is-hint');
          other.setAttribute('aria-pressed', 'false');
        });
        btn.setAttribute('aria-pressed', 'true');
        btn.classList.add(isCorrect ? 'is-correct' : 'is-hint');

        const msg =
          btn.dataset.feedback ||
          (isCorrect
            ? block.dataset.feedbackCorrect ||
              block.dataset.feedback ||
              'Exactly right — you caught the geometric mechanism.'
            : block.dataset.feedbackHint ||
              block.dataset.feedback ||
              'Close — try adjusting the simulation above and watch how the geometry shifts.');

        feedbackEl.textContent = msg;
        feedbackEl.hidden = false;
        feedbackEl.classList.add('visible', 'is-visible');
        feedbackEl.classList.toggle('is-correct', isCorrect);
        feedbackEl.classList.toggle('is-hint', !isCorrect);
        renderMath(feedbackEl);

        if (recallId) {
          const next = _readLearnProgress();
          next[recallId] = true;
          _writeLearnProgress(next);
          block.classList.add('is-completed');
          hydrateJourneyProgress(document);
        }

        block.dispatchEvent(new CustomEvent('coh:recall-answered', {
          bubbles: true,
          detail: { recallId, choice, isCorrect },
        }));
      });
    });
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
    term: 'Fine-Structure Scalar-BKT Study (α ≈ 1/137.036 — Retired Tier D)',
    definition: 'Historical April 2026 exploratory study pairing tetrahedral diamond factor $R_0(2/\\pi)^4$ with a scalar-BKT dressing ($137.03204$ bare; $137.035999$ within-scheme LCE). Formally retired to Tier D in EXP-LP-033/034/035 and preserved intact for transparent history.',
    href: '/physics/alpha/index.html',
    linkLabel: 'Tier-D Historical Archive →',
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
    term: 'Coherent Learning Rule (CLR)',
    definition: 'Canonical local bond law $\\dot{K}_{ij} = \\eta[R_0(K_{ij})\\cos(\\Delta\\theta_{ij}) - 2K_{ij}/r] + \\eta I_\\phi S_{ij}$ combining Shannon gradient flow down $V(K) = K^2/r - c\\ln I_0(K)$ with topological Fiedler bridge protection ($r\\cdot c > 4$).',
    href: '/foundations/sections/03-clr.html',
    linkLabel: 'Core Law §03 (CLR) →',
  },
  bipartite: {
    term: 'Bipartite Lattice (A/B Sublattices)',
    definition: 'Graph whose vertices partition into two disjoint sets A and B such that every edge connects A to B, eliminating odd frustration loops.',
    href: '/physics/alpha/sections/08-diamond.html',
  },
  legality: {
    term: 'Legality Conditions (L1–L4)',
    definition: 'The four explicit dynamical conditions where coherence ascent holds: (L1) coherence floor $I_\\phi \\ge \\varepsilon_I > 0$, (L2) bounded frequency drift $\\|\\dot{\\phi} - \\Omega\\mathbf{1}\\| \\le \\delta_\\phi$, (L3) reciprocal capacity-bounded couplings ($K_{ij} = K_{ji}$, budget $r$) giving $dH/dt \\le 0$, and (L4) bounded noise $\\|\\xi\\| \\le \\sigma_{\\max}$ with $\\lambda_2 > 0$.',
    href: '/foundations/sections/03-clr.html#legality-conditions',
    linkLabel: 'Core Law §03 (Legality L1–L4) →',
  },
  platonic_centroid: {
    term: 'Platonic Centroid (C*)',
    definition: 'L<sub>2</sub>-normalized Fr&eacute;chet average of K independently aligned representations inside a shared orthogonal hub chart, suppressing model-private noise.',
    href: '/curriculum/sections/svd-procrustes.html',
  },
  higham_ncm: {
    term: 'Higham Nearest Correlation Matrix (NCM)',
    definition: 'Alternating-projection cone projection onto symmetric positive semidefinite matrices with unit diagonal (reported empirical CKA = 0.9991 vs Nematic Lohe — a measured comparison, not an algebraic identity; external receipt not in the public archive).',
    href: '/curriculum/sections/svd-procrustes.html',
  },
  causal_prefix: {
    term: 'Causal Prefix Second Moment (C<sub>&lt;t</sub>)',
    definition: 'Running rank-2 or low-rank sum &Sigma;<sub>s&lt;t</sub> w<sub>s</sub> z<sub>s</sub> z<sub>s</sub><sup>&top;</sup> maintaining strict causality (0.0e+00 future leak) while preventing rank-1 collapse.',
    href: '/curriculum/lohe-hypersphere/',
  },
  pas: {
    term: 'Phase Alignment Score (PAS) & Liquid-Crystal Poise',
    definition: 'Global phase coherence magnitude $|\\frac{1}{N}\\sum_{j=1}^N e^{i\\theta_j}| \\in [0, 1]$. The proposed liquid-crystal corridor $\\mathrm{PAS} \\in (0.60, 0.90)$ is an uncalibrated modeling choice (the paper states no absolute band and calls it uncalibrated for token ensembles), regulated by smooth $C^1$ differential poise. A Lean 4 theorem proves a restricted two-mode Stuart–Landau coexistence window for weights [1/5,4/5], not a universal PAS band.',
    href: '/mind/sections/01-the-edge.html',
    linkLabel: 'Living Mind §01 (The Edge) →',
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
    definition: 'Geodesic angular step induced by an attention head write vector w on a residual state of norm ||x||. Achieves 0.850&ndash;0.853 on GPT-2, 0.900 top-10% / 0.905 top-1% on SmolLM2-135M (zero-ablation, 270 heads), and 0.755&ndash;0.757 on Qwen3-8B (WikiText zero-ablation top-10%: &Delta;&theta; 0.7546, relative write norm 0.7565; 29 unsafe heads; subset/corpus scope unstated; M1 is PRELIMINARY); the registry&rsquo;s 0.9187 is a 6-of-90 unsafe-head subset, not a top-1% metric. Tangential energy share is mostly high but not &gt;96% across depth (Qwen3 min 0.689, SmolLM2 min 0.550). Replaces the demoted &tau; = 0.96/&radic;d rule.',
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
    term: 'Analytical U(1) IR-Radar (M7+M8; corrected claims)',
    definition: 'Block-averaging RoPE keys over B tokens attenuates UV frequencies (&theta;<sub>m</sub> B &ge; &pi;/2) via the Dirichlet sinc kernel while preserving slow IR modes (&theta;<sub>m</sub> B &lt; &pi;/2) as an illustrative reference-layout compass (&asymp;54 B/block estimate, excluding stored history; not a measured system number) pointing to 3-bit cold blocks. M7: current v12 stock and unfold both score 9/9 (old 6/9 was a pre-refactor mislabel); speed/RSS carry n=1/cell and contention caveats. M8: Gemma 4 26B 16K k=8 folded/probe is 65% SDEC vs 90% exact_full_kv baseline; Qwen3-30B-A3B k=16 is missing/unverified; 43.3x hot-VRAM and Quest/IR-box 0% have no committed receipt. LoheCore Gates 19F/20B/23A/23B await public receipts &mdash; pending evidence, not a verified hold.',
    href: '/lohecore/03-fold-kv-and-ir-radar.html',
    linkLabel: 'Track 3 §03 (Fold-KV & IR-Radar) →',
  },
  semantic_ivf: {
    term: 'RG Semantic IVF (4.74&times; Scan Reduction)',
    definition: 'Clustering fine B=32 IR centroids semantically avoids the needle dilution of contiguous B=256 trees, reaching 20/20 strict recall at 214.3 scanned nodes (4.74&times; reduction vs flat 1016).',
    href: '/lohecore/03-fold-kv-and-ir-radar.html',
  },
  sqrt_whitening: {
    term: 'Square-Root Whitening &amp; Orthogonal Procrustes (Gate 18)',
    definition: 'Rescaling anisotropic covariance eigenvalues by &Sigma;<sup>&minus;1/2</sup> before solving Q* = UV<sup>&top;</sup> &isin; O(D) aligns independent models (Qwen3-8B 151,643 vocab &harr; DeepSeek-R1-Distill-Llama-8B 128,000 vocab) to 198/200 = 99.0% Top-1 at pre-specified D=128 in Gate 18 Test 1 only. Gate 18 Test 2 (16K lazy-JIT Q&rarr;chunk) is a confirmed negative: exact 30/30 vs all 7 retrieval arms 0&ndash;5/30 (Model B native radar 0/30). Post-hoc 100% appears only in mid_hidden with whitening (whitened_sqrt at D=109/256; whitened_full at D=256), not in m8_ir_key or unwhitened arms; LoheCore Gates 19F/20B/23A/23B await public receipts and are not a verified hold.',
    href: '/lohecore/04-gate18-portable-memory.html',
    linkLabel: 'Track 3 §04 (Gate 18) →',
  },
  lohecore_su2: {
    term: 'LoheCore Product Manifold (S<sup>D/2&minus;1</sup> &times; SU(2)<sup>D/8</sup>; pending gate receipts)',
    definition: 'Separates a static semantic atlas on S<sup>D/2&minus;1</sup> from isometric spinor routing fibers in SU(2)<sup>D/8</sup>, tested with causal prefix repulsion C<sub>&le;t</sub> across Gates 19C/D/E. Gate 19C failed its program (3/11 narrow passes: E4a/E5a dof-confounded 96 vs 32, E5c S3-LR confound); Gate 19D D5&prime; is 8/8 seeds at &ge;0.90 with 7/8 seeds holding a faithful A5&rarr;SO(3) copy defect &lt;0.05; Gate 19E is 3/5 Holm parameter-matched only (step-time ratio not committed). Gates 19F/20B/23A/23B have no public receipts — status is pending/unresolved, not a verified hold.',
    href: '/lohecore/05-lohecore-architecture.html',
    linkLabel: 'Track 3 §05 (Pending Receipts Archive) →',
  },
  knife_edge: {
    term: 'Knife-Edge KV-Cache Negative (Unresolved Limited Negative)',
    definition: 'Archived scoped negative on Gemma4-26B-A4B-it (16K); the internal 2026-09-22 review rates the pipeline NOT USEFUL/probably defective with no g=1 control. Validation n=26 (20 positive / 6 negative), differential-probe AUC 0.6167 CI &asymp;[0.32,0.89], free-confidence AUC 0.742, degenerate G3, classifier-contingent R4/R5, four clean resistant samples, incomplete cross-model replication. "11 Refuted" and "Detection &equiv; Shadow Decode" are withdrawn; private receipts unavailable.',
    href: '/papers/knife-edge/',
    linkLabel: 'Knife-Edge Report (with errata) →',
  },
};

export function registerGlossary(entries) {
  Object.assign(GLOSSARY, entries);
}

let _glossaryHydrated = false;
let _glossaryHydratePromise = null;

function _hydrateGlossaryJson() {
  if (_glossaryHydrated || typeof fetch !== 'function') return _glossaryHydratePromise || Promise.resolve();
  if (!_glossaryHydratePromise) {
    const url = _resolveSiteUrl('/data/glossary.json');
    _glossaryHydratePromise = fetch(url)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.terms)
          ? data.terms
          : Array.isArray(data.entries)
          ? data.entries
          : Object.entries(data).map(([k, v]) => ({ key: k, ...v }));
        for (const item of list) {
          if (!item || !item.key) continue;
          const prev = GLOSSARY[item.key];
          GLOSSARY[item.key] = {
            term: item.term || prev?.term || item.key,
            definition: item.intuition || item.definition || prev?.definition || '',
            href: item.link || item.href || prev?.href || '/glossary.html',
            linkLabel: item.link_label || item.linkLabel || prev?.linkLabel || 'First built in →',
          };
        }
        _glossaryHydrated = true;
      })
      .catch(() => {});
  }
  return _glossaryHydratePromise;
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

  async function showFor(el) {
    const key = el.dataset.term;
    if (!GLOSSARY[key] || !_glossaryHydrated) {
      await _hydrateGlossaryJson();
    }
    const entry = GLOSSARY[key];
    if (!entry) return;
    closePopover();

    popover = document.createElement('div');
    popover.className = 'glossary-popover';
    popover.setAttribute('role', 'dialog');
    const rawLbl = entry.linkLabel || 'First built in →';
    const linkLbl = rawLbl.includes('→') ? rawLbl : `${rawLbl} →`;
    popover.innerHTML = `
      <div class="glossary-popover-title">${entry.term}</div>
      <div>${entry.definition}</div>
      <a class="glossary-popover-link" href="${_resolveSiteUrl(entry.href)}">${linkLbl}</a>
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
  if (terms.length > 0) {
    terms.forEach((el) => {
      el.setAttribute('tabindex', '0');
      el.addEventListener('mouseenter', () => { _hydrateGlossaryJson(); }, { once: true });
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
  }

  document.addEventListener('click', (e) => {
    if (popover && !popover.contains(e.target)) closePopover();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePopover();
  });
  window.addEventListener('scroll', closePopover, { passive: true });
}

// --- Responsive Sidebar Shell & Global Search Trigger ---

let _searchModulePromise = null;

export function openGlobalSearch() {
  if (typeof document === 'undefined') return Promise.resolve();
  if (!_searchModulePromise) {
    _searchModulePromise = import('./search.js').catch((err) => {
      _searchModulePromise = null;
      console.error('[search] failed to load search.js:', err);
      return null;
    });
  }
  return _searchModulePromise.then((mod) => {
    if (!mod) return;
    if (typeof mod.openSearch === 'function') mod.openSearch();
    else if (typeof mod.openSearchModal === 'function') mod.openSearchModal();
    else if (typeof mod.open === 'function') mod.open();
    else if (typeof mod.default === 'function') mod.default();
  });
}

export function installSearchTrigger() {
  if (typeof document === 'undefined') return;
  if (document.documentElement.dataset.searchTriggerBound === 'true') return;
  document.documentElement.dataset.searchTriggerBound = 'true';

  document.addEventListener('click', (e) => {
    const trigger = e.target?.closest?.('#open-search-btn, [data-open-search]');
    if (!trigger) return;
    e.preventDefault();
    openGlobalSearch();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openGlobalSearch();
      return;
    }
    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const ae = document.activeElement;
      const tag = ae?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ae?.isContentEditable) {
        return;
      }
      e.preventDefault();
      openGlobalSearch();
    }
  });
}

// Only scroll the menu. On a phone the drawer itself scrolls, while a
// pinned desktop sidebar has a separate scroll pane between its title and footer.
function revealStudyChapter(sidebar) {
  const selected = sidebar.querySelector('.sidebar-tree [aria-current="page"]');
  if (!selected || !selected.offsetHeight) return;
  const body = sidebar.querySelector('.sidebar-body');
  const pane = getComputedStyle(body).overflowY === 'visible' ? sidebar : body;
  const buttonHeight = sidebar.querySelector('.study-map-switch')?.offsetHeight || 0;
  const y = selected.getBoundingClientRect().top - pane.getBoundingClientRect().top;
  if (y < buttonHeight || y + selected.offsetHeight > pane.clientHeight) {
    pane.scrollTop += y - (pane.clientHeight + buttonHeight - selected.offsetHeight) / 2;
  }
}

// The map is part of the link, independent of storage, browser history and
// referrer policy. A direct visit to a research paper or proof keeps its menu.
function installStudyMap(sidebar) {
  const map = sidebar.querySelector('.learn-index');
  if (!map) return;
  const entries = [...map.querySelectorAll('[data-course-page]')];
  const chapters = new Set(entries.map(a => a.pathname));
  const controls = sidebar.querySelector('.study-map-switch');
  const panels = [...sidebar.querySelectorAll('.study-map-panel')];
  const buttons = [...sidebar.querySelectorAll('.study-map-switch button')];
  const primary = [...document.querySelectorAll('.topbar-nav, .sidebar-primary-links')].map(nav=>({
    home: nav.querySelector('[aria-current]'), learning: nav.querySelector('a[href$="/learn/"]')
  }));
  const setMode = learn => {
    if (controls) for (const {home,learning} of primary) {
      for (const item of [home,learning]) {
        if (!item) continue;
        const current = item===(learn ? learning : home);
        item.classList.toggle('active',current);
        if (current) item.setAttribute('aria-current','page');
        else item.removeAttribute('aria-current');
      }
    }
    panels.forEach((panel,i) => {
      const active = (i === 0) === learn;
      panel.hidden = !active;
      buttons[i].setAttribute('aria-pressed',String(active));
      const current = panel.querySelector('.nav-item.active');
      if (active) current?.setAttribute('aria-current','page');
      else current?.removeAttribute('aria-current');
    });
    // Keep specialist links with a specific proof query intact.
    for (const a of document.querySelectorAll('#main-content a[href]')) {
      if (a.origin !== location.origin || !chapters.has(a.pathname)) continue;
      if (a.search && a.search !== '?guide=learn') continue;
      if (a.hash && a.pathname===location.pathname) continue;
      a.search = learn ? '?guide=learn' : '';
    }
  };
  if (!controls) return setMode(true);
  controls.hidden = false;
  setMode(new URLSearchParams(location.search).get('guide')==='learn');
  buttons.forEach((button,i) => button.addEventListener('click', () => {
    const url = new URL(location.href);
    if (i===0) url.searchParams.set('guide','learn');
    else url.searchParams.delete('guide');
    if (location.protocol!=='file:') history.replaceState(history.state,'',url);
    setMode(i===0);
    revealStudyChapter(sidebar);
  }));
}

export function installNavShell() {
  if (typeof document === 'undefined') return;
  const toggle = document.querySelector('.sidebar-toggle');
  const sidebar = document.getElementById('site-sidebar');
  const backdrop = document.querySelector('.sidebar-backdrop');
  if (!toggle || !sidebar) return;
  installStudyMap(sidebar);

  const narrow = window.matchMedia('(max-width: 1023px)');
  const isDrawer = () => narrow.matches || Boolean(sidebar.closest('.no-sidebar'));
  const body = document.body;
  const main = document.querySelector('.main-wrap');
  let collapsed = false;
  try { collapsed = localStorage.getItem('coh-sidebar-collapsed') === 'true'; } catch (_) {}

  // Pinned desktop state survives navigation. Overlay state belongs only to
  // this visit and must not leave an invisible backdrop across a breakpoint.
  function render(open = false) {
    const drawer = isDrawer();
    const covering = drawer && open;
    const expanded = drawer ? open : !collapsed;
    body.dataset.navOpen = String(covering);
    body.dataset.sidebarCollapsed = String(collapsed);
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Close site navigation' : 'Open site navigation');
    if (backdrop) backdrop.hidden = !covering;
    if (main) main.inert = covering;
    if (covering) {
      const first = sidebar.querySelector('.sidebar-tree [aria-current="page"]') ||
        sidebar.querySelector('.sidebar-tree .nav-item.active');
      (first || sidebar.querySelector('a'))?.focus({ preventScroll: true });
      first?.scrollIntoView({ block: 'nearest' });
    } else if (expanded && !drawer) {
      if (sidebar.querySelector('.learn-index')) revealStudyChapter(sidebar);
    } else if (!expanded && sidebar.contains(document.activeElement)) {
      toggle.focus({ preventScroll: true });
    }
  }
  render();
  narrow.addEventListener('change', () => render());
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { collapsed = localStorage.getItem('coh-sidebar-collapsed') === 'true'; } catch (_) {}
    render();
  });

  toggle.addEventListener('click', () => {
    if (isDrawer()) return render(body.dataset.navOpen !== 'true');
    collapsed = !collapsed;
    try { localStorage.setItem('coh-sidebar-collapsed', String(collapsed)); } catch (_) {}
    render();
  });
  backdrop?.addEventListener('click', () => render());
  sidebar.addEventListener('click', e => {
    const summary = e.target.closest('details.sidebar-group > summary');
    if (summary && e.detail > 0) requestAnimationFrame(() => summary.blur());
    if (e.target.closest('a[href]') && isDrawer()) render();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && body.dataset.navOpen === 'true') {
      render();
      toggle.focus({ preventScroll: true });
    }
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

const _SVG_SPEAKER_OFF =
  '<svg class="sound-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M2.5 6v4h3l3.5 3V3L5.5 6h-3z"/>' +
  '<path d="M11.5 6l3 4M14.5 6l-3 4"/>' +
  '</svg>';

const _SVG_SPEAKER_ON =
  '<svg class="sound-icon" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M2.5 6v4h3l3.5 3V3L5.5 6h-3z"/>' +
  '<path d="M11.4 5.6a3.4 3.4 0 0 1 0 4.8"/>' +
  '<path d="M13.3 3.7a6 6 0 0 1 0 8.6"/>' +
  '</svg>';

export function makeSoundToggle(container, { label = 'sound', id } = {}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  if (id) btn.id = id;
  btn.className = 'sound-toggle';
  btn.style.display = 'inline-flex';
  btn.style.alignItems = 'center';
  btn.style.gap = '6px';
  const renderLabel = (on) => {
    btn.innerHTML = `${on ? _SVG_SPEAKER_ON : _SVG_SPEAKER_OFF}<span class="sound-toggle-label">${label}</span>`;
    btn.classList.toggle('is-on', on);
  };
  renderLabel(false);
  btn.setAttribute('aria-pressed', 'false');
  const state = { on: false, gain: null, _subs: [] };
  btn.addEventListener('click', () => {
    state.on = !state.on;
    renderLabel(state.on);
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

// --- Global Regime State (Chaos · Living Edge · Crystal) ---

const REGIME_STORAGE_KEY = 'coh-regime';
export const REGIME_K_MAP = {
  chaos: 0.08,
  edge: 0.64,
  crystal: 2.60,
};

export function getGlobalRegime() {
  if (typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(REGIME_STORAGE_KEY);
      if (saved === 'chaos' || saved === 'edge' || saved === 'crystal') {
        return saved;
      }
    } catch (_) {}
  }
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-regime');
    if (attr === 'chaos' || attr === 'edge' || attr === 'crystal') return attr;
  }
  return 'edge';
}

export function setGlobalRegime(mode, { source = 'api', K } = {}) {
  const regime = mode === 'chaos' || mode === 'crystal' || mode === 'edge' ? mode : 'edge';
  const kVal = typeof K === 'number' && Number.isFinite(K) ? K : REGIME_K_MAP[regime];
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-regime', regime);
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(REGIME_STORAGE_KEY, regime);
    } catch (_) {}
  }
  if (typeof document !== 'undefined') {
    document.dispatchEvent(new CustomEvent('coh:regime-change', {
      bubbles: true,
      detail: { regime, K: kVal, source },
    }));
  }
  return regime;
}

// --- Auto-initialization on browser load ---

installThemeToggle();
if (typeof document !== 'undefined') {
  const initShell = () => {
    refreshPaletteCache();
    document.documentElement.setAttribute('data-regime', getGlobalRegime());
    installNavShell();
    installSearchTrigger();
    installGlossaryTooltips(document);
    renderMath(document.body);
    wireAllPageEquations(document);
    wireRecallCheck(document);

    // The old /primers/ links carry these fragments across the domain redirect.
    // Only the browser sees them. Use the same anchor as a direct course link.
    if (document.getElementById('tier-beginner')) {
      const restoreCourseLink = () => {
        const { hash } = window.location;
        if (!/^#(beginner|intermediate|advanced)$/.test(hash)) return;
        const tier = document.getElementById('tier-' + hash.slice(1));
        if (tier) window.location.replace('#' + tier.id);
      };
      window.addEventListener('hashchange', restoreCourseLink);
      restoreCourseLink();
    }

    // Auto-boot living ambient background lattice everywhere except /labs/ or opted-out pages
    const path = (typeof window !== 'undefined' && window.location?.pathname) || '';
    const skipAmbient =
      path.includes('/labs/') ||
      document.body?.dataset?.noAmbient === '1';
    if (!skipAmbient) {
      import('./ambient_lattice.js')
        .then((mod) => mod?.initAmbientLattice?.())
        .catch(() => {});
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
  window.addEventListener('load', () => {
    refreshPaletteCache();
    renderMath(document.body);
    wireAllPageEquations(document);
  }, { once: true });
}
