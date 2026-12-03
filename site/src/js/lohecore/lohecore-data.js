import { palette, registerGlossary } from '../common.js';

let _cachedDataPromise = null;

export function loadLoheCoreData() {
  if (!_cachedDataPromise) {
    const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '.';
    _cachedDataPromise = fetch(`${root}/data/lohecore_compression.json`).then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status} loading lohecore_compression.json`);
      return res.json();
    });
  }
  return _cachedDataPromise;
}

export function registerTrack3Glossary() {
  // Canonical glossary terms live in src/js/common.js GLOSSARY; keep xfer_boundary only.
  registerGlossary({
    xfer_boundary: {
      term: 'XFER-OSCILLATOR-IDENTIFICATION Boundary',
      definition: 'While tangential attention equals generalizedDirectedLoheField, attention is non-reciprocal (Q &ne; K), causally masked, and state-dependent&mdash;so symmetric Kuramoto/EP theorems do not transfer automatically (0 Lean nodes).',
      href: '/lohecore/01-transformer-anatomy.html',
    },
  });
}

export function onThemeRedraw(fn) {
  document.addEventListener('themechange', () => {
    try { fn(); } catch (err) { console.error('[themechange redraw]', err); }
  });
}

// --- Float64 Linear Algebra & Geometry Helpers ---

export function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function norm2(a) {
  return Math.sqrt(dot(a, a));
}

export function normalize(a) {
  const n = norm2(a) || 1e-12;
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] / n;
  return out;
}

/**
 * Symmetric Jacobi eigendecomposition for real symmetric n×n matrix A (row-major flat Float64Array).
 * Returns { values: Float64Array, vectors: Float64Array (column-major: col k is eigenvector k) }.
 */
export function jacobiSymEig(Ain, n, maxSweeps = 40) {
  const A = new Float64Array(Ain);
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;

  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q];
        if (Math.abs(apq) > maxOff) maxOff = Math.abs(apq);
      }
    }
    if (maxOff < 1e-12) break;

    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q];
        if (Math.abs(apq) < 1e-13) continue;
        const app = A[p * n + p];
        const aqq = A[q * n + q];
        const tau = (aqq - app) / (2 * apq);
        const t = tau >= 0
          ? 1 / (tau + Math.sqrt(1 + tau * tau))
          : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        A[p * n + p] = app - t * apq;
        A[q * n + q] = aqq + t * apq;
        A[p * n + q] = 0;
        A[q * n + p] = 0;

        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const arp = A[r * n + p];
          const arq = A[r * n + q];
          A[r * n + p] = A[p * n + r] = c * arp - s * arq;
          A[r * n + q] = A[q * n + r] = s * arp + c * arq;
        }
        for (let r = 0; r < n; r++) {
          const vrp = V[r * n + p];
          const vrq = V[r * n + q];
          V[r * n + p] = c * vrp - s * vrq;
          V[r * n + q] = s * vrp + c * vrq;
        }
      }
    }
  }

  const idx = Array.from({ length: n }, (_, i) => i).sort((i, j) => A[j * n + j] - A[i * n + i]);
  const values = new Float64Array(n);
  const vectors = new Float64Array(n * n);
  for (let col = 0; col < n; col++) {
    const src = idx[col];
    values[col] = A[src * n + src];
    for (let r = 0; r < n; r++) vectors[r * n + col] = V[r * n + src];
  }
  return { values, vectors };
}

/**
 * Exact 2×2 Orthogonal Procrustes: solves min_{Q in O(2)} ||A Q - B||_F
 * where A, B are N×2 arrays of [x, y] points.
 * Returns { Q: [[q00, q01],[q10, q11]], det, angleDeg }.
 */
export function procrustes2D(A, B) {
  // M = A^T B (2x2); find R = (M^T M)^{-1/2} M^T or SVD of M^T = B^T A
  let m00 = 0, m01 = 0, m10 = 0, m11 = 0;
  for (let i = 0; i < A.length; i++) {
    m00 += A[i][0] * B[i][0];
    m01 += A[i][0] * B[i][1];
    m10 += A[i][1] * B[i][0];
    m11 += A[i][1] * B[i][1];
  }
  // Polar decomposition of 2x2 matrix M via closed-form 2D SVD:
  // Any 2x2 M can be decomposed into R(phi) * symm using atan2 of cross/trace.
  // For det > 0 (SO(2)): angle minimizes ||A R(theta) - B||_F
  const numSO = m01 - m10;
  const denSO = m00 + m11;
  const thetaSO = Math.atan2(numSO, denSO);
  const c1 = Math.cos(thetaSO), s1 = Math.sin(thetaSO);
  // Check reflection branch (det = -1)
  const numRef = m01 + m10;
  const denRef = m00 - m11;
  const thetaRef = Math.atan2(numRef, denRef);
  const c2 = Math.cos(thetaRef), s2 = Math.sin(thetaRef);

  const traceSO = m00 * c1 + m01 * s1 - m10 * s1 + m11 * c1;
  const traceRef = m00 * c2 + m01 * s2 + m10 * s2 - m11 * c2;

  if (traceSO >= traceRef) {
    return {
      Q: [[c1, s1], [-s1, c1]],
      det: 1,
      angleDeg: (thetaSO * 180) / Math.PI,
    };
  }
  return {
    Q: [[c2, s2], [s2, -c2]],
    det: -1,
    angleDeg: (thetaRef * 180) / Math.PI,
  };
}

export function applyMat2(Q, p) {
  return [
    p[0] * Q[0][0] + p[1] * Q[1][0],
    p[0] * Q[0][1] + p[1] * Q[1][1],
  ];
}

// --- SU(2) Quaternion Helpers (q = [w, x, y, z], unit sphere S^3) ---

export function quatFromAxisAngle(axis, angleRad) {
  const n = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const half = angleRad * 0.5;
  const s = Math.sin(half) / n;
  return [Math.cos(half), axis[0] * s, axis[1] * s, axis[2] * s];
}

export function quatMul(a, b) {
  return [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ];
}

export function quatRotateVec(q, v) {
  const qv = [0, v[0], v[1], v[2]];
  const qi = [q[0], -q[1], -q[2], -q[3]];
  const r = quatMul(quatMul(q, qv), qi);
  return [r[1], r[2], r[3]];
}

// --- Canvas Chart Drawing Utilities ---

export function drawPlotBox(ctx, x, y, w, h, title, xLabel, yLabel) {
  ctx.fillStyle = palette.bg;
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 1;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x, y, w, h);

  if (title) {
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 6, y - 8);
  }
  if (xLabel) {
    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(xLabel, x + w / 2, y + h + 22);
  }
  if (yLabel) {
    ctx.save();
    ctx.translate(x - 32, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
  }
}
