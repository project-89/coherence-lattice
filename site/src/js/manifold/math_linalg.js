/* Pure Float64 linear algebra & Canvas 2D charting helpers for Track 2 (/manifold/). */

import { palette, getTheme } from '../common.js';

export function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

export function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function norm(a) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s);
}

export function normalizeVec(a) {
  const n = norm(a);
  if (n < 1e-15) {
    const out = a.slice();
    if (out.length > 0) out[0] = 1;
    return out;
  }
  return a.map((v) => v / n);
}

export function sincRad(x) {
  const ax = Math.abs(x);
  if (ax < 1e-7) return 1 - (x * x) / 6 + (x * x * x * x) / 120;
  return Math.sin(x) / x;
}

export function rot2D(p, theta) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
}

/**
 * Exact 2D Orthogonal Procrustes between point clouds A and B (N x 2):
 * Finds optimal SO(2) angle theta* aligning rot2D(B[i], theta*) -> A[i],
 * plus exact 2x2 SVD of M = B^T A = U Sigma V^T and Q* = U V^T.
 */
export function orthogonalProcrustes2D(A, B) {
  let m00 = 0, m01 = 0, m10 = 0, m11 = 0;
  for (let i = 0; i < A.length; i++) {
    const bx = B[i][0], by = B[i][1];
    const ax = A[i][0], ay = A[i][1];
    m00 += bx * ax;
    m01 += bx * ay;
    m10 += by * ax;
    m11 += by * ay;
  }

  // Optimal SO(2) rotation angle aligning B onto A
  const cosNum = m00 + m11;
  const sinNum = m01 - m10;
  const thetaSO2 = Math.atan2(sinNum, cosNum);

  // Exact 2x2 SVD via symmetric eigendecomposition of M^T M
  const g00 = m00 * m00 + m10 * m10;
  const g11 = m01 * m01 + m11 * m11;
  const g01 = m00 * m01 + m10 * m11;

  const trace = g00 + g11;
  const diff = g00 - g11;
  const disc = Math.sqrt(diff * diff + 4 * g01 * g01);
  const l1 = Math.max(0, 0.5 * (trace + disc));
  const l2 = Math.max(0, 0.5 * (trace - disc));
  const sv1 = Math.sqrt(l1);
  const sv2 = Math.sqrt(l2);

  // Principal right singular vector of M
  let vx, vy;
  if (Math.abs(g01) > 1e-14 || Math.abs(diff) > 1e-14) {
    const phi = 0.5 * Math.atan2(2 * g01, diff);
    vx = Math.cos(phi);
    vy = Math.sin(phi);
  } else {
    vx = 1;
    vy = 0;
  }
  const V = [
    [vx, -vy],
    [vy, vx],
  ];

  // U = M V Sigma^{-1}
  const u0x = m00 * vx + m01 * vy;
  const u1x = m10 * vx + m11 * vy;
  const nu1 = Math.hypot(u0x, u1x);
  let u00, u10;
  if (nu1 > 1e-14) {
    u00 = u0x / nu1;
    u10 = u1x / nu1;
  } else {
    u00 = 1;
    u10 = 0;
  }
  const detM = m00 * m11 - m01 * m10;
  const signDet = detM >= 0 ? 1 : -1;
  const u01 = -signDet * u10;
  const u11 = signDet * u00;

  // Q = U V^T in O(2)
  const q00 = u00 * V[0][0] + u01 * V[0][1];
  const q01 = u00 * V[1][0] + u01 * V[1][1];
  const q10 = u10 * V[0][0] + u11 * V[0][1];
  const q11 = u10 * V[1][0] + u11 * V[1][1];

  return {
    thetaSO2,
    sv: [sv1, sv2],
    detSign: signDet,
    Q: [
      [q00, q01],
      [q10, q11],
    ],
  };
}

/**
 * Exact small-D symmetric Jacobi eigensolver (returns descending eigenvalues & eigenvectors).
 */
export function jacobiSymEig(mat, maxIter = 80) {
  const n = mat.length;
  const A = mat.map((row) => row.slice());
  const V = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
  );

  for (let iter = 0; iter < maxIter; iter++) {
    let p = 0, q = 1, maxVal = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const av = Math.abs(A[i][j]);
        if (av > maxVal) {
          maxVal = av;
          p = i;
          q = j;
        }
      }
    }
    if (maxVal < 1e-13) break;

    const app = A[p][p];
    const aqq = A[q][q];
    const apq = A[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t = tau >= 0
      ? 1 / (tau + Math.sqrt(1 + tau * tau))
      : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;

    A[p][p] = app - t * apq;
    A[q][q] = aqq + t * apq;
    A[p][q] = 0;
    A[q][p] = 0;

    for (let r = 0; r < n; r++) {
      if (r === p || r === q) continue;
      const arp = A[r][p];
      const arq = A[r][q];
      A[r][p] = c * arp - s * arq;
      A[p][r] = A[r][p];
      A[r][q] = s * arp + c * arq;
      A[q][r] = A[r][q];
    }

    for (let r = 0; r < n; r++) {
      const vrp = V[r][p];
      const vrq = V[r][q];
      V[r][p] = c * vrp - s * vrq;
      V[r][q] = s * vrp + c * vrq;
    }
  }

  const pairs = Array.from({ length: n }, (_, i) => ({
    val: A[i][i],
    vec: V.map((row) => row[i]),
  })).sort((a, b) => b.val - a.val);

  return {
    values: pairs.map((p) => p.val),
    vectors: pairs.map((p) => p.vec),
  };
}

/**
 * Participation Ratio PR(Z) = (tr C)^2 / tr(C^2), where C = (1/N) Z^T Z.
 */
export function participationRatio(Z) {
  const N = Z.length;
  if (N === 0) return 0;
  const D = Z[0].length;
  const C = Array.from({ length: D }, () => new Float64Array(D));
  for (let n = 0; n < N; n++) {
    const z = Z[n];
    for (let a = 0; a < D; a++) {
      for (let b = a; b < D; b++) {
        C[a][b] += z[a] * z[b];
      }
    }
  }
  let tr1 = 0;
  let tr2 = 0;
  for (let a = 0; a < D; a++) {
    const diag = C[a][a] / N;
    tr1 += diag;
    tr2 += diag * diag;
    for (let b = a + 1; b < D; b++) {
      const v = C[a][b] / N;
      tr2 += 2 * v * v;
    }
  }
  return tr2 > 1e-15 ? (tr1 * tr1) / tr2 : 0;
}

/**
 * Draw standard axes & gridlines inside box { x, y, w, h }.
 */
export function drawChartFrame(ctx, box, {
  xTicks = [],
  yTicks = [],
  xMin = 0,
  xMax = 1,
  yMin = 0,
  yMax = 1,
  xLabel = '',
  yLabel = '',
  title = '',
  xFmt = (v) => String(v),
  yFmt = (v) => String(v),
} = {}) {
  const { x, y, w, h } = box;
  const dark = getTheme() !== 'light';
  const frameBg = dark ? 'rgba(10, 14, 28, 0.78)' : palette.bgSoft;
  const gridCol = dark ? 'rgba(128, 152, 206, 0.18)' : palette.grid;
  const borderCol = dark ? 'rgba(148, 176, 232, 0.28)' : palette.axis;
  const titleCol = dark ? '#f3f5f9' : palette.text;
  const softCol = dark ? '#9aa4b8' : palette.textSoft;
  const faintCol = dark ? '#7e8aa3' : palette.textFaint;

  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, 8);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = frameBg;
  ctx.fill();

  const mapX = (vx) => x + ((vx - xMin) / Math.max(1e-12, xMax - xMin)) * w;
  const mapY = (vy) => y + h - ((vy - yMin) / Math.max(1e-12, yMax - yMin)) * h;

  ctx.strokeStyle = gridCol;
  ctx.lineWidth = 1;
  ctx.font = '10px "SF Mono", monospace';
  ctx.fillStyle = faintCol;

  for (const yt of yTicks) {
    const py = mapY(yt);
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(yFmt(yt), x - 6, py);
  }

  for (const xt of xTicks) {
    const px = mapX(xt);
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(xFmt(xt), px, y + h + 5);
  }

  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, 8);
  else ctx.rect(x, y, w, h);
  ctx.stroke();

  if (title) {
    ctx.fillStyle = titleCol;
    ctx.font = '600 12px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(title, x, y - 6);
  }
  if (xLabel) {
    ctx.fillStyle = softCol;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(xLabel, x + w / 2, y + h + 20);
  }
  if (yLabel) {
    ctx.save();
    ctx.translate(x - 38, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = softCol;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(yLabel, 0, 0);
    ctx.restore();
  }
  ctx.restore();

  return { mapX, mapY };
}

export function redrawOnTheme(fn) {
  if (typeof document !== 'undefined') {
    document.addEventListener('themechange', fn);
  }
}
