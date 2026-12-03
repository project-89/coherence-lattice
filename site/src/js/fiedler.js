/*
 * fiedler.js — Fiedler vector computation for weighted graph Laplacians.
 *
 * Given a weighted graph with Laplacian matrix L (with constants in the
 * null space), compute:
 *     λ_2  — the smallest non-zero eigenvalue (algebraic connectivity)
 *     v_2  — the corresponding eigenvector (Fiedler vector)
 *
 * Algorithm: Lanczos tridiagonalization with full reorthogonalization
 * and explicit deflation of the constant null space, followed by
 * Jacobi eigendecomposition on the resulting small tridiagonal matrix.
 */

function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function deflateConst(v) {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i];
  const mean = s / v.length;
  for (let i = 0; i < v.length; i++) v[i] -= mean;
}

function norm(v) {
  return Math.sqrt(dot(v, v));
}

function normalize(v) {
  const n = norm(v);
  if (n < 1e-15) return 0;
  for (let i = 0; i < v.length; i++) v[i] /= n;
  return n;
}

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function jacobiEig(A) {
  const m = A.length;
  const V = Array.from({ length: m }, (_, i) => {
    const row = new Float64Array(m);
    row[i] = 1;
    return row;
  });

  const MAX_SWEEPS = 60;
  for (let sweep = 0; sweep < MAX_SWEEPS; sweep++) {
    let offSq = 0;
    for (let i = 0; i < m; i++) {
      for (let j = i + 1; j < m; j++) offSq += A[i][j] * A[i][j];
    }
    if (offSq < 1e-24) break;

    for (let p = 0; p < m - 1; p++) {
      for (let q = p + 1; q < m; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-14) continue;

        const diff = A[q][q] - A[p][p];
        let t;
        if (Math.abs(apq) < 1e-20 * Math.abs(diff)) {
          t = apq / diff;
        } else {
          const theta = diff / (2 * apq);
          const sign = theta >= 0 ? 1 : -1;
          t = sign / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        }
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;

        A[p][p] -= t * apq;
        A[q][q] += t * apq;
        A[p][q] = 0;
        A[q][p] = 0;

        for (let r = 0; r < m; r++) {
          if (r !== p && r !== q) {
            const arp = A[r][p], arq = A[r][q];
            A[r][p] = c * arp - s * arq;
            A[p][r] = A[r][p];
            A[r][q] = s * arp + c * arq;
            A[q][r] = A[r][q];
          }
        }
        for (let r = 0; r < m; r++) {
          const vrp = V[r][p], vrq = V[r][q];
          V[r][p] = c * vrp - s * vrq;
          V[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }

  const evals = new Float64Array(m);
  for (let i = 0; i < m; i++) evals[i] = A[i][i];
  const order = Array.from({ length: m }, (_, i) => i)
                     .sort((a, b) => evals[a] - evals[b]);
  const sortedEvals = new Float64Array(m);
  const sortedEvecs = [];
  for (let k = 0; k < m; k++) {
    sortedEvals[k] = evals[order[k]];
    const col = new Float64Array(m);
    for (let i = 0; i < m; i++) col[i] = V[i][order[k]];
    sortedEvecs.push(col);
  }
  return { evals: sortedEvals, evecs: sortedEvecs };
}

function smallestEigTridiag(alpha, beta) {
  const m = alpha.length;
  if (m === 1) return { eigenvalue: alpha[0], eigenvector: new Float64Array([1]) };
  const T = Array.from({ length: m }, () => new Float64Array(m));
  for (let i = 0; i < m; i++) {
    T[i][i] = alpha[i];
    if (i > 0) T[i][i - 1] = beta[i - 1];
    if (i < m - 1) T[i][i + 1] = beta[i];
  }
  const { evals, evecs } = jacobiEig(T);
  return { eigenvalue: evals[0], eigenvector: evecs[0] };
}

export function computeFiedler(arg1) {
  // Support both { applyL, N, m, seed } and a square matrix L[][] for boundary/API safety
  let applyL, N, m = 24, seed = 1;
  if (Array.isArray(arg1)) {
    const mat = arg1;
    N = mat.length;
    applyL = (v, out) => {
      for (let i = 0; i < N; i++) {
        let s = 0;
        const row = mat[i] || [];
        for (let j = 0; j < N; j++) s += (row[j] || 0) * v[j];
        out[i] = s;
      }
    };
  } else {
    ({ applyL, N, m = 24, seed = 1 } = arg1 || {});
  }
  if (!N || N <= 1) {
    return { lambda_2: 0, v_2: new Float64Array(Math.max(0, N || 0)) };
  }
  m = Math.min(m, N - 1);
  if (m < 1) {
    return { lambda_2: 0, v_2: new Float64Array(N) };
  }
  const rng = mulberry32(seed);

  const V = [];
  const alpha = new Float64Array(m);
  const beta  = new Float64Array(Math.max(1, m));

  const v0 = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    v0[i] = (i - (N - 1) / 2) + (rng() - 0.5) * 0.1;
  }
  deflateConst(v0);
  if (normalize(v0) < 1e-15) {
    return { lambda_2: 0, v_2: new Float64Array(N) };
  }
  V.push(v0);

  let actualM = 0;
  for (let j = 0; j < m; j++) {
    const w = new Float64Array(N);
    applyL(V[j], w);
    alpha[j] = dot(V[j], w);

    for (let i = 0; i < N; i++) w[i] -= alpha[j] * V[j][i];
    if (j > 0) {
      const bj = beta[j];
      for (let i = 0; i < N; i++) w[i] -= bj * V[j - 1][i];
    }

    for (let k = 0; k <= j; k++) {
      const d = dot(w, V[k]);
      if (d !== 0) for (let i = 0; i < N; i++) w[i] -= d * V[k][i];
    }
    deflateConst(w);

    const bNext = norm(w);
    beta[j + 1 < beta.length ? j + 1 : beta.length - 1] = bNext;
    actualM = j + 1;

    if (bNext < 1e-12) break;
    if (j < m - 1) {
      for (let i = 0; i < N; i++) w[i] /= bNext;
      V.push(w);
    }
  }

  const aSlice = alpha.slice(0, actualM);
  const bSlice = beta.slice(1, actualM);
  const small = smallestEigTridiag(aSlice, bSlice);
  const lambda_2 = small.eigenvalue;
  const c = small.eigenvector;

  const v_2 = new Float64Array(N);
  for (let j = 0; j < actualM; j++) {
    const cj = c[j];
    const Vj = V[j];
    for (let i = 0; i < N; i++) v_2[i] += cj * Vj[i];
  }
  deflateConst(v_2);
  normalize(v_2);

  return { lambda_2, v_2 };
}

export function gridLaplacian({ L, Kh, Kv }) {
  const N = L * L;
  const idx = (x, y) => y * L + x;
  return {
    N,
    applyL(v, out) {
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          const i = idx(x, y);
          const xp = (x + 1) % L, xm = (x - 1 + L) % L;
          const yp = (y + 1) % L, ym = (y - 1 + L) % L;
          const kE = Kh[idx(x, y)];
          const kW = Kh[idx(xm, y)];
          const kN = Kv[idx(x, ym)];
          const kS = Kv[idx(x, y)];
          out[i] = (kE + kW + kN + kS) * v[i]
                 - kE * v[idx(xp, y)]
                 - kW * v[idx(xm, y)]
                 - kN * v[idx(x, ym)]
                 - kS * v[idx(x, yp)];
        }
      }
    },
  };
}

export function gridFiedlerSensitivity({ L, v }) {
  const N = L * L;
  const idx = (x, y) => y * L + x;
  const Sh = new Float64Array(N);
  const Sv = new Float64Array(N);
  let sum = 0;
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = idx(x, y);
      const dxE = v[i] - v[idx((x + 1) % L, y)];
      const dxS = v[i] - v[idx(x, (y + 1) % L)];
      Sh[i] = dxE * dxE;
      Sv[i] = dxS * dxS;
      sum += Sh[i] + Sv[i];
    }
  }
  const mean = sum / (2 * N);
  for (let i = 0; i < N; i++) { Sh[i] -= mean; Sv[i] -= mean; }
  return { Sh, Sv, mean };
}
