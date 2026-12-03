/* Data loader for Track 2 (/manifold/). */

import { installGlossaryTooltips } from '../common.js';

if (typeof document !== 'undefined') {
  const onReady = () => {
    installGlossaryTooltips(document);
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }
}

let _cachePromise = null;

export function loadManifoldData() {
  if (_cachePromise) return _cachePromise;
  const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '..';
  const url = `${root}/data/e1_e7_manifold.json`;
  _cachePromise = fetch(url).then((res) => {
    if (!res.ok) {
      throw new Error(`Failed to load ${url}: HTTP ${res.status}`);
    }
    return res.json();
  });
  return _cachePromise;
}
