import { setupHiDPICanvas, palette, wireEquation } from '../common.js';

wireEquation('eq-svd-proc', {
  svd: {
    name: 'A = U Σ Vᵀ — Singular Value Decomposition',
    pronounce: '"A equals U Sigma V-transpose"',
    description: 'Every real matrix factors into orthonormal input axes $V$, nonnegative stretches $\\sigma_1 \\ge \\sigma_2 \\ge \\dots \\ge 0$ in $\\Sigma$, and orthonormal output axes $U$.',
  },
  deff: {
    name: 'd_eff — Participation Ratio (Effective Rank)',
    pronounce: '"d effective"',
    description: 'Equals $1$ when one singular mode dominates ($\\sigma_1 > 0, \\sigma_{i>1}=0$) and $D$ when all singular values are equal. Explains low-rank coupling compression in Track 3.',
    link: '/lohecore/02-spectral-collapse-and-bundle.html',
    linkLabel: 'Applied in Track 3 Coupling Manifold →',
  },
  proc: {
    name: 'Q* = U Vᵀ — Closed-Form Orthogonal Procrustes',
    pronounce: '"Q-star equals U V-transpose"',
    description: 'Given $M = B^\\top A = U \\Sigma V^\\top$, $Q^\\star = U V^\\top$ is the exact global minimizer over $O(D)$—zero gradient loops required.',
    link: '/manifold/01-platonic-rotation.html',
    linkLabel: 'Applied in Track 2 Platonic Rotation →',
  },
});

// Exact closed-form 2x2 SVD of [[a,b],[c,d]]
function svd2x2(a, b, c, d) {
  const m11 = a * a + c * c;
  const m12 = a * b + c * d;
  const m22 = b * b + d * d;
  const tr = m11 + m22;
  const diff = m11 - m22;
  const disc = Math.sqrt(diff * diff + 4 * m12 * m12);
  const lam1 = Math.max(0, 0.5 * (tr + disc));
  const lam2 = Math.max(0, 0.5 * (tr - disc));
  const s1 = Math.sqrt(lam1);
  const s2 = Math.sqrt(lam2);

  const thV = 0.5 * Math.atan2(2 * m12, m11 - m22);
  const v1 = [Math.cos(thV), Math.sin(thV)];
  const v2 = [-Math.sin(thV), Math.cos(thV)];

  let u1, u2;
  if (s1 > 1e-8) {
    u1 = [(a * v1[0] + b * v1[1]) / s1, (c * v1[0] + d * v1[1]) / s1];
  } else {
    u1 = [1, 0];
  }
  if (s2 > 1e-8) {
    u2 = [(a * v2[0] + b * v2[1]) / s2, (c * v2[0] + d * v2[1]) / s2];
  } else {
    u2 = [-u1[1], u1[0]];
  }
  return { s1, s2, v1, v2, u1, u2 };
}

// Generic D×D Jacobi symmetric eigensolver + SVD for small D (2 or 3)
function jacobiSymEigen(S) {
  const D = S.length;
  const A = S.map((row) => row.slice());
  const V = Array.from({ length: D }, (_, i) => Array.from({ length: D }, (__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 40; sweep++) {
    let maxOff = 0, p = 0, q = 1;
    for (let i = 0; i < D; i++) {
      for (let j = i + 1; j < D; j++) {
        if (Math.abs(A[i][j]) > maxOff) {
          maxOff = Math.abs(A[i][j]);
          p = i; q = j;
        }
      }
    }
    if (maxOff < 1e-12) break;
    const app = A[p][p], aqq = A[q][q], apq = A[p][q];
    const tau = (aqq - app) / (2 * apq);
    const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
    const c = 1 / Math.sqrt(1 + t * t);
    const s = t * c;
    A[p][p] = app - t * apq;
    A[q][q] = aqq + t * apq;
    A[p][q] = A[q][p] = 0;
    for (let r = 0; r < D; r++) {
      if (r !== p && r !== q) {
        const arp = A[r][p], arq = A[r][q];
        A[r][p] = A[p][r] = c * arp - s * arq;
        A[r][q] = A[q][r] = s * arp + c * arq;
      }
      const vrp = V[r][p], vrq = V[r][q];
      V[r][p] = c * vrp - s * vrq;
      V[r][q] = s * vrp + c * vrq;
    }
  }
  const order = Array.from({ length: D }, (_, i) => i).sort((i, j) => A[j][j] - A[i][i]);
  return {
    values: order.map((k) => Math.max(0, A[k][k])),
    vectors: order.map((k) => V.map((row) => row[k])), // columns as arrays
  };
}

function detD(M) {
  if (M.length === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  return (
    M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
    M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
    M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  );
}

function svdSmall(M) {
  const D = M.length;
  const MtM = Array.from({ length: D }, (_, i) =>
    Array.from({ length: D }, (__, j) => {
      let sum = 0;
      for (let k = 0; k < D; k++) sum += M[k][i] * M[k][j];
      return sum;
    })
  );
  const { values, vectors: Vcols } = jacobiSymEigen(MtM);
  const sigmas = values.map(Math.sqrt);
  const Ucols = [];
  for (let i = 0; i < D; i++) {
    const s = sigmas[i];
    if (s > 1e-8) {
      const col = Array.from({ length: D }, (_, r) => {
        let sum = 0;
        for (let c = 0; c < D; c++) sum += M[r][c] * Vcols[i][c];
        return sum / s;
      });
      Ucols.push(col);
    } else {
      // Gram-Schmidt orthogonal completion
      let cand = [1, 0, 0].slice(0, D);
      for (let trial = 0; trial < D; trial++) {
        cand = Array.from({ length: D }, (_, k) => (k === trial ? 1 : 0));
        for (const prev of Ucols) {
          const dot = cand.reduce((acc, x, idx) => acc + x * prev[idx], 0);
          cand = cand.map((x, idx) => x - dot * prev[idx]);
        }
        const nrm = Math.hypot(...cand);
        if (nrm > 1e-4) { cand = cand.map((x) => x / nrm); break; }
      }
      Ucols.push(cand);
    }
  }
  return { Ucols, sigmas, Vcols };
}

function solveProcrustes(Apts, Bpts, enforceSO) {
  const D = Apts[0].length;
  const M = Array.from({ length: D }, () => new Array(D).fill(0));
  for (let m = 0; m < Apts.length; m++) {
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < D; j++) {
        M[i][j] += Bpts[m][i] * Apts[m][j];
      }
    }
  }
  const { Ucols, sigmas, Vcols } = svdSmall(M);
  // Build U * V^T = sum_k Ucols[k] * Vcols[k]^T
  const buildQ = (flipLast) =>
    Array.from({ length: D }, (_, i) =>
      Array.from({ length: D }, (__, j) => {
        let s = 0;
        for (let k = 0; k < D; k++) {
          const sgn = flipLast && k === D - 1 ? -1 : 1;
          s += sgn * Ucols[k][i] * Vcols[k][j];
        }
        return s;
      })
    );
  let Q = buildQ(false);
  let det = detD(Q);
  if (enforceSO && det < 0) {
    Q = buildQ(true);
    det = detD(Q);
  }
  return { Q, sigmas, det };
}

// ============================================================
// PANEL 1: Closed-form 2x2 Analytic SVD
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-svd');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 330);
  const ids = ['a', 'b', 'c', 'd'];
  const sliders = Object.fromEntries(ids.map((k) => [k, document.getElementById(`svd-${k}`)]));
  const vals = Object.fromEntries(ids.map((k) => [k, document.getElementById(`svd-${k}-val`)]));
  const readout = document.getElementById('svd-readout');

  function setMatrix(a, b, c, d) {
    const entries = { a, b, c, d };
    for (const k of ids) {
      sliders[k].value = entries[k].toFixed(2);
      vals[k].textContent = entries[k].toFixed(2);
    }
    draw();
  }

  ids.forEach((k) => {
    sliders[k].addEventListener('input', () => {
      vals[k].textContent = parseFloat(sliders[k].value).toFixed(2);
      draw();
    });
  });

  document.getElementById('svd-preset-rot')?.addEventListener('click', () => {
    const th = 0.65;
    setMatrix(Math.cos(th), -Math.sin(th), Math.sin(th), Math.cos(th));
  });
  document.getElementById('svd-preset-stretch')?.addEventListener('click', () => setMatrix(1.30, 0.60, -0.30, 0.90));
  document.getElementById('svd-preset-shear')?.addEventListener('click', () => setMatrix(1.20, 1.15, 0.00, 0.85));
  document.getElementById('svd-preset-rank1')?.addEventListener('click', () => setMatrix(1.20, 0.60, 0.80, 0.40));

  function drawArrow(cx, cy, vx, vy, scale, color, label) {
    const ex = cx + vx * scale, ey = cy - vy * scale;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ex, ey, 4, 0, Math.PI * 2);
    ctx.fill();
    if (label) {
      ctx.font = 'italic 12px serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, ex + 6, ey - 4);
    }
  }

  function draw() {
    const a = parseFloat(sliders.a.value);
    const b = parseFloat(sliders.b.value);
    const c = parseFloat(sliders.c.value);
    const d = parseFloat(sliders.d.value);
    const { s1, s2, v1, v2, u1, u2 } = svd2x2(a, b, c, d);

    const s1Sq = s1 * s1, s2Sq = s2 * s2;
    const sum2 = s1Sq + s2Sq;
    const sum4 = s1Sq * s1Sq + s2Sq * s2Sq;
    const deff = sum4 > 1e-12 ? (sum2 * sum2) / sum4 : 1;

    ctx.clearRect(0, 0, 680, 330);

    // Left: Unit circle S^1 + right singular vectors v1, v2
    const c1x = 118, cy = 165, sc = 46;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c1x - 82, cy); ctx.lineTo(c1x + 82, cy);
    ctx.moveTo(c1x, cy - 82); ctx.lineTo(c1x, cy + 82);
    ctx.stroke();

    ctx.strokeStyle = palette.axisBold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(c1x, cy, sc, 0, Math.PI * 2);
    ctx.stroke();

    drawArrow(c1x, cy, v1[0], v1[1], sc, palette.blue, 'v₁');
    drawArrow(c1x, cy, v2[0], v2[1], sc, palette.burgundy, 'v₂');

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 12.5px serif';
    ctx.textAlign = 'center';
    ctx.fillText('Input S¹ (V axes)', c1x, 295);

    // Middle: Mapped ellipse A(S^1) + semi-axes s1 u1, s2 u2
    const c2x = 345;
    const scOut = Math.min(sc, 112 / Math.max(1, s1));
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c2x - 115, cy); ctx.lineTo(c2x + 115, cy);
    ctx.moveTo(c2x, cy - 115); ctx.lineTo(c2x, cy + 115);
    ctx.stroke();

    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const th = (i / 96) * Math.PI * 2;
      const x = Math.cos(th), y = Math.sin(th);
      const tx = a * x + b * y, ty = c * x + d * y;
      const px = c2x + tx * scOut, py = cy - ty * scOut;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();

    drawArrow(c2x, cy, u1[0] * s1, u1[1] * s1, scOut, palette.blue, 'σ₁u₁');
    drawArrow(c2x, cy, u2[0] * s2, u2[1] * s2, scOut, palette.burgundy, 'σ₂u₂');

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 12.5px serif';
    ctx.textAlign = 'center';
    ctx.fillText('Output A(S¹) (UΣ axes)', c2x, 295);

    // Right: Singular values & d_eff bars
    const bx0 = 545, bw = 110;
    ctx.fillStyle = palette.textSoft;
    ctx.font = '12px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`σ₁ = ${s1.toFixed(2)}`, bx0, 95);
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.fillRect(bx0, 104, bw, 12);
    ctx.strokeRect(bx0, 104, bw, 12);
    ctx.fillStyle = palette.blue;
    ctx.fillRect(bx0, 104, Math.min(1, s1 / 3) * bw, 12);

    ctx.fillStyle = palette.textSoft;
    ctx.fillText(`σ₂ = ${s2.toFixed(2)}`, bx0, 148);
    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(bx0, 157, bw, 12);
    ctx.strokeRect(bx0, 157, bw, 12);
    ctx.fillStyle = palette.burgundy;
    ctx.fillRect(bx0, 157, Math.min(1, s2 / 3) * bw, 12);

    ctx.fillStyle = palette.orange;
    ctx.font = '600 13px "SF Mono", monospace';
    ctx.fillText(`d_eff = ${deff.toFixed(3)}`, bx0, 212);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.fillText(deff < 1.15 ? 'near rank-1 collapse' : deff > 1.9 ? 'near isotropic' : 'anisotropic stretch', bx0, 232);

    readout.textContent = `σ₁ = ${s1.toFixed(3)} · σ₂ = ${s2.toFixed(3)} · d_eff = ${deff.toFixed(3)} · det(A) = ${(a * d - b * c).toFixed(2)}`;
  }

  document.addEventListener('themechange', draw);
  draw();
})();

// ============================================================
// PANEL 2: Interactive 2D/3D Jacobi-SVD Orthogonal Procrustes
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-procrustes');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 350);

  const solveBtn = document.getElementById('proc-solve');
  const scrambleBtn = document.getElementById('proc-scramble');
  const dimBtn = document.getElementById('proc-dim');
  const kabschBtn = document.getElementById('proc-kabsch');
  const reflectBtn = document.getElementById('proc-reflect');
  const noiseSlider = document.getElementById('proc-noise');
  const noiseVal = document.getElementById('proc-noise-val');
  const readout = document.getElementById('proc-readout');

  const LABELS = ['c₀', 'c₁', 'c₂', 'c₃', 'c₄', 'c₅', 'c₆'];
  let is3D = false;
  let enforceSO = false;
  let reflected = false;
  let noise = parseFloat(noiseSlider.value);
  let A = [];
  let B = [];
  let Qsolved = null;
  let dragIdx = null;
  let dragCloud = null;

  function randomOrthogonal(D, reflect) {
    if (D === 2) {
      const th = (Math.random() * 1.4 + 0.4) * (Math.random() < 0.5 ? 1 : -1);
      const sgn = reflect ? -1 : 1;
      return [[Math.cos(th), -Math.sin(th) * sgn], [Math.sin(th), Math.cos(th) * sgn]];
    }
    // 3D random orthogonal via Gram-Schmidt
    let M = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => Math.random() - 0.5));
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < i; j++) {
        const dot = M[i].reduce((acc, v, k) => acc + v * M[j][k], 0);
        M[i] = M[i].map((v, k) => v - dot * M[j][k]);
      }
      const nrm = Math.hypot(...M[i]) || 1;
      M[i] = M[i].map((v) => v / nrm);
    }
    if ((detD(M) < 0) !== reflect) {
      M[2] = M[2].map((v) => -v);
    }
    return M;
  }

  function matVec(Q, v) {
    return Q.map((row) => row.reduce((acc, q, k) => acc + q * v[k], 0));
  }

  function generateClouds() {
    const D = is3D ? 3 : 2;
    A = LABELS.map((_, idx) => {
      const th = (idx / LABELS.length) * Math.PI * 2;
      const rad = 0.55 + 0.35 * Math.sin(idx * 2.1);
      if (D === 2) return [rad * Math.cos(th), rad * Math.sin(th)];
      return [rad * Math.cos(th), rad * Math.sin(th), 0.55 * Math.cos(idx * 1.7)];
    });
    const Qtrue = randomOrthogonal(D, reflected);
    B = A.map((p) => {
      const q = matVec(Qtrue, p);
      return q.map((v) => v + (Math.random() - 0.5) * 2 * noise);
    });
    Qsolved = null;
    draw();
  }

  function applySolve() {
    const res = solveProcrustes(A, B, enforceSO);
    Qsolved = res.Q;
    draw();
  }

  solveBtn?.addEventListener('click', applySolve);
  scrambleBtn?.addEventListener('click', generateClouds);
  dimBtn?.addEventListener('click', () => {
    is3D = !is3D;
    dimBtn.textContent = is3D ? 'Mode: 3D (Jacobi)' : 'Toggle 2D / 3D';
    generateClouds();
  });
  kabschBtn?.addEventListener('click', () => {
    enforceSO = !enforceSO;
    kabschBtn.textContent = `Kabsch SO(D): ${enforceSO ? 'ON' : 'OFF'}`;
    if (Qsolved) applySolve();
  });
  reflectBtn?.addEventListener('click', () => {
    reflected = !reflected;
    reflectBtn.textContent = reflected ? 'Reflection: ON' : 'Inject Reflection';
    generateClouds();
  });
  noiseSlider?.addEventListener('input', () => {
    noise = parseFloat(noiseSlider.value);
    noiseVal.textContent = noise.toFixed(2);
    generateClouds();
  });

  // 2D dragging
  function project(p) {
    if (!is3D) return [p[0], p[1]];
    // Isometric 3D -> 2D projection
    return [0.85 * p[0] - 0.5 * p[2], 0.85 * p[1] + 0.32 * p[2]];
  }

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: ((cx - rect.left) * 680) / rect.width, y: ((cy - rect.top) * 350) / rect.height };
  }

  const cx = 240, cy = 175, sc = 115;

  canvas.addEventListener('mousedown', (e) => {
    if (is3D) return;
    const { x, y } = getPos(e);
    const Acur = Qsolved ? A.map((p) => matVec(Qsolved, p)) : A;
    for (let i = 0; i < A.length; i++) {
      if (Math.hypot(x - (cx + B[i][0] * sc), y - (cy - B[i][1] * sc)) < 16) {
        dragIdx = i; dragCloud = 'B'; return;
      }
      if (!Qsolved && Math.hypot(x - (cx + Acur[i][0] * sc), y - (cy - Acur[i][1] * sc)) < 16) {
        dragIdx = i; dragCloud = 'A'; return;
      }
    }
  });

  window.addEventListener('mousemove', (e) => {
    if (dragIdx === null || is3D) return;
    const { x, y } = getPos(e);
    const nx = Math.max(-1.4, Math.min(1.4, (x - cx) / sc));
    const ny = Math.max(-1.2, Math.min(1.2, (cy - y) / sc));
    if (dragCloud === 'A') A[dragIdx] = [nx, ny];
    else B[dragIdx] = [nx, ny];
    Qsolved = null;
    draw();
  });

  window.addEventListener('mouseup', () => { dragIdx = null; dragCloud = null; });

  function draw() {
    ctx.clearRect(0, 0, 680, 350);

    const Ashow = Qsolved ? A.map((p) => matVec(Qsolved, p)) : A;
    let frobSq = 0, cosSum = 0;
    for (let i = 0; i < Ashow.length; i++) {
      let d2 = 0, dot = 0, na = 0, nb = 0;
      for (let k = 0; k < Ashow[i].length; k++) {
        const diff = Ashow[i][k] - B[i][k];
        d2 += diff * diff;
        dot += Ashow[i][k] * B[i][k];
        na += Ashow[i][k] * Ashow[i][k];
        nb += B[i][k] * B[i][k];
      }
      frobSq += d2;
      cosSum += dot / (Math.sqrt(na * nb) + 1e-9);
    }
    const frob = Math.sqrt(frobSq);
    const meanCos = cosSum / Ashow.length;
    const det = Qsolved ? detD(Qsolved) : 1;

    // Crosshairs
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 160, cy); ctx.lineTo(cx + 160, cy);
    ctx.moveTo(cx, cy - 140); ctx.lineTo(cx, cy + 140);
    ctx.stroke();

    // Connecting residual chords
    for (let i = 0; i < Ashow.length; i++) {
      const pa = project(Ashow[i]), pb = project(B[i]);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + pa[0] * sc, cy - pa[1] * sc);
      ctx.lineTo(cx + pb[0] * sc, cy - pb[1] * sc);
      ctx.stroke();
    }

    // Draw B (orange) and A/AQ*^T (blue)
    for (let i = 0; i < Ashow.length; i++) {
      const pa = project(Ashow[i]), pb = project(B[i]);
      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(cx + pb[0] * sc, cy - pb[1] * sc, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.blue;
      ctx.beginPath();
      ctx.arc(cx + pa[0] * sc, cy - pa[1] * sc, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 11px serif';
      ctx.textAlign = 'center';
      ctx.fillText(LABELS[i], cx + pb[0] * sc, cy - pb[1] * sc - 10);
    }

    // Right summary card on canvas
    const rx = 445, ry = 65;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.fillRect(rx, ry, 210, 200);
    ctx.strokeRect(rx, ry, 210, 200);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 13px "SF Mono", monospace';
    ctx.fillText(Qsolved ? 'Solved: A(Q*)ᵀ → B' : 'Unsolved: raw A vs B', rx + 14, ry + 28);

    ctx.font = '12.5px "SF Mono", monospace';
    ctx.fillStyle = palette.blue;
    ctx.fillText(`‖AQᵀ−B‖_F = ${frob.toFixed(4)}`, rx + 14, ry + 64);
    ctx.fillStyle = palette.green;
    ctx.fillText(`mean cos  = ${meanCos.toFixed(4)}`, rx + 14, ry + 92);
    ctx.fillStyle = det > 0 ? palette.orange : palette.burgundy;
    ctx.fillText(`det(Q*)   = ${det > 0 ? '+1 (SO)' : '−1 (refl)'}`, rx + 14, ry + 120);

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11.5px serif';
    ctx.fillText(is3D ? '3×3 Jacobi SVD on BᵀA' : 'Drag dots in 2D, then solve', rx + 14, ry + 162);
    ctx.fillText(enforceSO ? 'Kabsch SO(D) projection active' : 'Full O(D) orthogonal map', rx + 14, ry + 180);

    readout.textContent = `Frobenius residual = ${frob.toFixed(4)} · mean cos = ${meanCos.toFixed(4)} · det(Q*) = ${det > 0 ? '+1' : '-1'}`;
  }

  document.addEventListener('themechange', draw);
  generateClouds();
})();

// ============================================================
// PANEL 3: N-mode Participation Ratio Explorer
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-spectrum');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 270);
  const decaySlider = document.getElementById('spec-decay');
  const decayVal = document.getElementById('spec-decay-val');
  const modeBtn = document.getElementById('spec-mode');
  const readout = document.getElementById('spec-readout');

  let powerLaw = false;
  const N = 24;

  decaySlider?.addEventListener('input', () => {
    decayVal.textContent = parseFloat(decaySlider.value).toFixed(2);
    draw();
  });
  modeBtn?.addEventListener('click', () => {
    powerLaw = !powerLaw;
    modeBtn.textContent = powerLaw ? 'Profile: Power-law (σᵢ = (i+1)⁻ᵅ)' : 'Profile: Exponential (σᵢ = e⁻ᵅⁱ)';
    draw();
  });

  function draw() {
    const alpha = parseFloat(decaySlider.value);
    const sigmas = Array.from({ length: N }, (_, i) =>
      powerLaw ? Math.pow(i + 1, -alpha) : Math.exp(-alpha * i)
    );
    const sum2 = sigmas.reduce((acc, s) => acc + s * s, 0);
    const sum4 = sigmas.reduce((acc, s) => acc + s * s * s * s, 0);
    const deff = (sum2 * sum2) / (sum4 + 1e-12);

    ctx.clearRect(0, 0, 680, 270);
    const x0 = 56, y0 = 26, w = 590, h = 185;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, h);

    const bw = w / N;
    for (let i = 0; i < N; i++) {
      const frac = sigmas[i];
      const bh = frac * (h - 14);
      ctx.fillStyle = i < Math.round(deff) ? palette.orange : palette.blue;
      ctx.fillRect(x0 + i * bw + 3, y0 + h - bh, bw - 6, bh);
    }

    // Vertical marker at d_eff
    const mx = x0 + (deff / N) * w;
    ctx.strokeStyle = palette.green;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(mx, y0); ctx.lineTo(mx, y0 + h);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = palette.green;
    ctx.font = '600 12px "SF Mono", monospace';
    ctx.textAlign = deff > 18 ? 'right' : 'left';
    ctx.fillText(`d_eff = ${deff.toFixed(2)}`, mx + (deff > 18 ? -6 : 6), y0 + 18);

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11.5px serif';
    ctx.textAlign = 'center';
    ctx.fillText('singular mode index i = 1 … 24 →', x0 + w / 2, y0 + h + 24);

    readout.textContent = `d_eff = ${deff.toFixed(2)} / ${N} · σ₁ = ${sigmas[0].toFixed(3)} · σ₂₄ = ${sigmas[N - 1].toFixed(4)}`;
  }

  document.addEventListener('themechange', draw);
  draw();
})();
