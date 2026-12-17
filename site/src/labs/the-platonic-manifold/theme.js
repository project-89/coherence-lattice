// The essay also ships as a self-contained reader, without the portal bundle.
(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'coh-theme';
  const valid = value => value === 'light' || value === 'dark';
  let preference;
  try { preference = localStorage.getItem(key); } catch {}

  // Resolve the essay CSS once per theme for canvas and SVG paint operations.
  const tokens = {
    '#fff':'bg', '#ffffff':'bg', '#f8fafc':'surface', '#f1f5f9':'soft',
    '#f3f4f6':'soft', '#e5e7eb':'stroke', '#e2e8f0':'stroke', '#cbd5e1':'stroke-strong',
    '#94a3b8':'ink-subtle', '#9ca3af':'ink-subtle', '#6b7280':'ink-muted',
    '#64748b':'ink-muted', '#55646a':'ink-muted', '#4b5563':'ink-muted',
    '#475569':'ink-muted', '#374151':'ink', '#1b1f23':'ink', '#111827':'ink',
    '#11292c':'ink', '#0f766e':'accent', '#c2410c':'danger',
  };
  let palette;
  window.ManifoldTheme = {
    color(value) {
      if (!palette) {
        const css = getComputedStyle(root);
        palette = Object.fromEntries(Object.entries(tokens).map(([hex, name]) =>
          [hex, css.getPropertyValue('--' + name).trim()]));
        if (root.dataset.theme === 'dark') {
          // These are data series, independent of the portal's UI accent.
          Object.assign(palette, {'#d97706':'#f6bc65', '#b45309':'#f6bc65', '#0284c7':'#68cafa'});
        }
      }
      return palette[value] || value;
    }
  };

  let button;
  function apply() {
    const theme = valid(preference) ? preference : 'dark';
    const changed = root.dataset.theme !== theme;
    if (changed) palette = null;
    root.dataset.theme = theme;
    if (button) {
      const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
      button.setAttribute('aria-label', label);
      button.title = label;
      button.textContent = theme === 'dark' ? '☼' : '☾';
    }
    if (changed) document.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
  }
  apply(); // Runs in the head, before the first paint.
  window.addEventListener('storage', event => {
    if (event.key !== key && event.key !== null) return;
    preference = event.newValue;
    apply();
  });
  document.addEventListener('DOMContentLoaded', () => {
    button = document.getElementById('theme-toggle');
    button.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, preference); } catch {}
      apply();
    });
    apply();
    button.hidden = false;
  });
})();
