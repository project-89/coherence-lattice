/**
 * 03_transformers_and_meaning.js — Lesson 03: Transformers & Meaning
 *   Toy A (#canvas-learn-procrustes): 14 semantic landmarks in two rotated 3D frames
 *                                     interpolating along exact SO(3) geodesic Q*(t).
 *   Toy B (#canvas-learn-wordorder):  Base + Fiber word-order machine comparing commuting
 *                                     U(1) phases vs non-commuting SO(3) frame rotations.
 *   Wired via EquationBridge to #eq-learn-procrustes-fiber.
 */

import {
  setupHiDPICanvas,
  runWhenVisible,
  redrawOnTheme,
  wireEquationBridge,
  palette,
  getTheme,
} from '../common.js';

// --- Shared SO(3) Geodesic & Procrustes Math ---

function matMul3(A, B) {
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return C;
}

function matVec3(M, v) {
  return [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
  ];
}

function det3(M) {
  return (
    M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
    M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
    M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  );
}

function invTranspose3(M) {
  const a = M[0][0], b = M[0][1], c = M[0][2];
  const d = M[1][0], e = M[1][1], f = M[1][2];
  const g = M[2][0], h = M[2][1], i = M[2][2];
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const D = -(b * i - c * h);
  const E = a * i - c * g;
  const F = -(a * h - b * g);
  const G = b * f - c * e;
  const H = -(a * f - c * d);
  const I = a * e - b * d;
  const det = a * A + b * B + c * C;
  const s = Math.abs(det) > 1e-12 ? 1 / det : 1;
  return [
    [A * s, B * s, C * s],
    [D * s, E * s, F * s],
    [G * s, H * s, I * s],
  ];
}

function axisAngleMat(axis, angle) {
  const len = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const x = axis[0] / len;
  const y = axis[1] / len;
  const z = axis[2] / len;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}

function matToAxisAngle(R) {
  const tr = R[0][0] + R[1][1] + R[2][2];
  const cosA = Math.max(-1, Math.min(1, (tr - 1) * 0.5));
  const angle = Math.acos(cosA);
  if (angle < 1e-5) {
    return { axis: [0, 1, 0], angle: 0 };
  }
  if (Math.PI - angle < 1e-3) {
    // Near 180 degrees: extract eigenvector from symmetric (R + I)/2
    const xx = Math.max(0, (R[0][0] + 1) * 0.5);
    const yy = Math.max(0, (R[1][1] + 1) * 0.5);
    const zz = Math.max(0, (R[2][2] + 1) * 0.5);
    let ax;
    if (xx >= yy && xx >= zz) {
      const rx = Math.sqrt(xx) || 1;
      ax = [rx, (R[0][1] + R[1][0]) / (4 * rx), (R[0][2] + R[2][0]) / (4 * rx)];
    } else if (yy >= zz) {
      const ry = Math.sqrt(yy) || 1;
      ax = [(R[0][1] + R[1][0]) / (4 * ry), ry, (R[1][2] + R[2][1]) / (4 * ry)];
    } else {
      const rz = Math.sqrt(zz) || 1;
      ax = [(R[0][2] + R[2][0]) / (4 * rz), (R[1][2] + R[2][1]) / (4 * rz), rz];
    }
    const n = Math.hypot(...ax) || 1;
    return { axis: [ax[0] / n, ax[1] / n, ax[2] / n], angle };
  }
  const denom = 2 * Math.sin(angle);
  return {
    axis: [
      (R[2][1] - R[1][2]) / denom,
      (R[0][2] - R[2][0]) / denom,
      (R[1][0] - R[0][1]) / denom,
    ],
    angle,
  };
}

function solveProcrustesO3(ptsA, ptsB, forceProper = false) {
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let k = 0; k < ptsA.length; k++) {
    const a = ptsA[k];
    const b = ptsB[k];
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        C[i][j] += a[i] * b[j];
      }
    }
  }
  let norm = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) norm += C[i][j] * C[i][j];
  }
  const scale = Math.sqrt(norm) || 1;
  let Q = C.map((row) => row.map((v) => v / scale));
  for (let iter = 0; iter < 16; iter++) {
    const Qit = invTranspose3(Q);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        Q[i][j] = 0.5 * (Q[i][j] + Qit[i][j]);
      }
    }
  }
  if (forceProper && det3(Q) < 0) {
    Q[2][0] = -Q[2][0];
    Q[2][1] = -Q[2][1];
    Q[2][2] = -Q[2][2];
  }
  return Q;
}

function decomposeO3(Q) {
  const d = det3(Q);
  if (d >= 0) {
    const aa = matToAxisAngle(Q);
    return { isReflection: false, det: 1, axis: aa.axis, angle: aa.angle, Q };
  }
  // Improper orthogonal matrix Q in O(3)\SO(3): M+ = -Q is in SO(3).
  // M+ rotation axis n satisfies Q n = -n, and Q = H_n * R_n(phi + pi).
  const negQ = Q.map((row) => row.map((v) => -v));
  const aa = matToAxisAngle(negQ);
  let theta = aa.angle + Math.PI;
  while (theta > Math.PI) theta -= 2 * Math.PI;
  while (theta < -Math.PI) theta += 2 * Math.PI;
  return { isReflection: true, det: -1, axis: aa.axis, angle: theta, Q };
}

function evalO3Path(decomp, t) {
  if (t <= 0.0005) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  if (t >= 0.9995) return decomp.Q;
  const R = axisAngleMat(decomp.axis, decomp.angle * t);
  if (!decomp.isReflection) return R;
  // Smooth reflection along mirror normal n: S(t) = I - (1 - cos(pi*t)) n n^T
  const k = 1 - Math.cos(Math.PI * t);
  const [nx, ny, nz] = decomp.axis;
  const S = [
    [1 - k * nx * nx, -k * nx * ny, -k * nx * nz],
    [-k * ny * nx, 1 - k * ny * ny, -k * ny * nz],
    [-k * nz * nx, -k * nz * ny, 1 - k * nz * nz],
  ];
  return matMul3(S, R);
}

function computePR3(pts) {
  if (!pts.length) return 3.0;
  const M2 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of pts) {
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        M2[i][j] += (v[i] * v[j]) / pts.length;
      }
    }
  }
  const tr = M2[0][0] + M2[1][1] + M2[2][2];
  let frob2 = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) frob2 += M2[i][j] * M2[i][j];
  }
  return frob2 > 1e-9 ? (tr * tr) / frob2 : 3.0;
}

function randomDramaticSO3() {
  const u1 = Math.random() * 2 - 1;
  const phi = Math.random() * Math.PI * 2;
  const r = Math.sqrt(Math.max(0, 1 - u1 * u1));
  const axis = [r * Math.cos(phi), u1, r * Math.sin(phi)];
  const angle = (70 + Math.random() * 85) * (Math.PI / 180);
  return axisAngleMat(axis, angle);
}

function project3D(v, yaw, pitch, dist, focal, cx, cy) {
  const cyaw = Math.cos(yaw);
  const syaw = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x1 = cyaw * v[0] + syaw * v[2];
  const z1 = -syaw * v[0] + cyaw * v[2];
  const y2 = cp * v[1] - sp * z1;
  const z2 = sp * v[1] + cp * z1;
  const z = z2 + dist;
  const s = focal / Math.max(0.3, z);
  return [cx + x1 * s, cy - y2 * s, z];
}

// Shared bridge state across Toy A (Procrustes) and Toy B (Word Order)
const bridgeState = {
  focusedSym: null,
  alignPct: 0,
  meanCos: 0,
  remAngleDeg: 105,
  PR: 2.94,
  Cp: 0,
  orderMode: 'frame',
  orderGapDeg: 0,
  redrawA: null,
  redrawB: null,
};

function normalizeSym(sym) {
  if (!sym) return null;
  if (sym === 'Q_star') return 'Q_star';
  if (sym === 'Cp_scale') return 'Cp_scale';
  if (sym === 'Iphi' || sym === 'I_phi') return 'Iphi';
  if (sym === 'PR_rank' || sym === 'PR') return 'PR_rank';
  if (sym === 'base_fiber') return 'base_fiber';
  if (sym === 'R_A') return 'R_A';
  if (sym === 'R_B') return 'R_B';
  return null;
}

// =========================================================================
// Toy A: 3D Orthogonal Procrustes Frame Alignment (#canvas-learn-procrustes)
// =========================================================================

(() => {
  const canvas = document.getElementById('canvas-learn-procrustes');
  if (!canvas) return;

  const W = 740;
  const H = 355;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const slider = document.getElementById('procrustes-t-slider');
  const valEl = document.getElementById('procrustes-t-val');
  const snapBtn = document.getElementById('procrustes-snap');
  const scrambleBtn = document.getElementById('procrustes-scramble');
  const statusEl = document.getElementById('procrustes-status');
  const btnModeToy = document.getElementById('procrustes-mode-toy');
  const btnModeReal = document.getElementById('procrustes-mode-real');
  const dataNoteEl = document.getElementById('procrustes-data-note');

  // 14 semantic landmarks forming 4 distinct relational constellations on S^2
  const TOY_LANDMARKS = [
    // Constellation 0: Royalty / Architecture
    { label: 'king',   v: [0.76, 0.52, 0.39], group: 0 },
    { label: 'queen',  v: [0.64, 0.64, 0.42], group: 0 },
    { label: 'crown',  v: [0.85, 0.32, 0.41], group: 0 },
    { label: 'castle', v: [0.58, 0.40, 0.71], group: 0 },
    // Constellation 1: Cosmos / Light
    { label: 'sun',    v: [-0.68, 0.61, 0.41], group: 1 },
    { label: 'moon',   v: [-0.79, 0.50, 0.35], group: 1 },
    { label: 'star',   v: [-0.52, 0.78, 0.35], group: 1 },
    // Constellation 2: Water / Nature
    { label: 'river',  v: [-0.46, -0.68, 0.57], group: 2 },
    { label: 'ocean',  v: [-0.62, -0.58, 0.53], group: 2 },
    { label: 'rain',   v: [-0.28, -0.78, 0.56], group: 2 },
    { label: 'tide',   v: [-0.55, -0.74, 0.38], group: 2 },
    // Constellation 3: Sound / Rhythm
    { label: 'music',  v: [0.46, -0.56, -0.69], group: 3 },
    { label: 'echo',   v: [0.64, -0.42, -0.64], group: 3 },
    { label: 'pulse',  v: [0.34, -0.70, -0.63], group: 3 },
  ].map((item) => {
    const len = Math.hypot(...item.v) || 1;
    return { ...item, v: [item.v[0] / len, item.v[1] / len, item.v[2] / len] };
  });

  const DOMAIN_LABELS = {
    astronomy: 'Astronomy',
    molecular_biology: 'Molecular Biology',
    cryptography: 'Cryptography',
  };

  let dataMode = 'toy'; // 'toy' | 'real'
  let realDataset = null; // cached { itemsA, rawPtsB, provenance, domains, alignedCos }
  let realLoading = false;

  let activeItems = TOY_LANDMARKS;
  let ptsB = [];
  let qDecomp = decomposeO3([[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
  let tCur = slider ? (parseFloat(slider.value) || 0) / 100 : 0;
  let tTarget = tCur;
  let animatingSnap = false;
  const cam = { yaw: 0.36, pitch: 0.24, autoSpin: true };

  function syncModeButtons() {
    btnModeToy?.classList.toggle('active', dataMode === 'toy');
    btnModeToy?.classList.toggle('is-active', dataMode === 'toy');
    btnModeToy?.classList.toggle('primary', dataMode === 'toy');
    btnModeToy?.setAttribute('aria-pressed', String(dataMode === 'toy'));
    btnModeReal?.classList.toggle('active', dataMode === 'real');
    btnModeReal?.classList.toggle('is-active', dataMode === 'real');
    btnModeReal?.classList.toggle('primary', dataMode === 'real');
    btnModeReal?.setAttribute('aria-pressed', String(dataMode === 'real'));
  }

  function applyDataset(itemsA, sourcePtsB, forceProper) {
    activeItems = itemsA;
    ptsB = sourcePtsB;
    bridgeState.PR = computePR3(itemsA.map((l) => l.v));
    const Qstar = solveProcrustesO3(
      itemsA.map((l) => l.v),
      ptsB,
      forceProper
    );
    qDecomp = decomposeO3(Qstar);
    tCur = 0;
    tTarget = 0;
    animatingSnap = false;
    if (slider) slider.value = '0';
    if (valEl) valEl.textContent = '0%';
  }

  function scramble(initial = false) {
    if (dataMode === 'real' && realDataset) {
      const R0 = randomDramaticSO3();
      const scrambledB = realDataset.rawPtsB.map((b) => matVec3(R0, b));
      applyDataset(realDataset.itemsA, scrambledB, false);
      return;
    }
    const R0 = initial
      ? axisAngleMat([0.45, 0.78, -0.43], 1.92)
      : randomDramaticSO3();
    const toyB = TOY_LANDMARKS.map((lm, idx) => {
      const r = matVec3(R0, lm.v);
      const jx = Math.sin(idx * 17.3) * 0.022;
      const jy = Math.cos(idx * 23.1) * 0.022;
      const jz = Math.sin(idx * 31.7) * 0.022;
      const v = [r[0] + jx, r[1] + jy, r[2] + jz];
      const len = Math.hypot(...v) || 1;
      return [v[0] / len, v[1] / len, v[2] / len];
    });
    applyDataset(TOY_LANDMARKS, toyB, true);
  }
  scramble(true);
  syncModeButtons();

  async function activateRealMode() {
    if (realLoading) return;
    dataMode = 'real';
    syncModeButtons();
    if (!realDataset) {
      realLoading = true;
      if (statusEl) statusEl.textContent = 'Loading real 3D embeddings (Gemini vs OpenAI)...';
      try {
        const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '..';
        const res = await fetch(`${root}/data/e1_e7_manifold.json`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const rr = json.rotation_real;
        if (!rr || !Array.isArray(rr.A3d) || !Array.isArray(rr.B3d)) {
          throw new Error('rotation_real missing A3d/B3d');
        }
        const domains = rr.domains || ['astronomy', 'molecular_biology', 'cryptography'];
        const norm3 = (v) => {
          const l = Math.hypot(v[0], v[1], v[2]) || 1;
          return [v[0] / l, v[1] / l, v[2] / l];
        };
        const itemsA = rr.A3d.map((vec, i) => {
          const meta = rr.items?.[i] || {};
          const gIdx = Math.max(0, domains.indexOf(meta.domain));
          return {
            label: DOMAIN_LABELS[meta.domain] || meta.domain || `Text ${i + 1}`,
            v: norm3(vec),
            group: gIdx,
          };
        });
        const rawPtsB = rr.B3d.map(norm3);
        const Qtest = solveProcrustesO3(itemsA.map((x) => x.v), rawPtsB, false);
        let cSum = 0;
        for (let i = 0; i < itemsA.length; i++) {
          const qb = matVec3(Qtest, rawPtsB[i]);
          cSum += itemsA[i].v[0] * qb[0] + itemsA[i].v[1] * qb[1] + itemsA[i].v[2] * qb[2];
        }
        realDataset = {
          itemsA,
          rawPtsB,
          domains,
          provenance: rr.provenance || {},
          alignedCos: cSum / Math.max(1, itemsA.length),
          det: det3(Qtest) < 0 ? -1 : 1,
        };
      } catch (err) {
        console.warn('[procrustes] could not load real embeddings:', err);
        dataMode = 'toy';
        syncModeButtons();
        if (statusEl) statusEl.textContent = 'Real embedding bundle unavailable offline; showing 14-concept sphere.';
        realLoading = false;
        return;
      }
      realLoading = false;
    }

    if (dataMode !== 'real' || !realDataset) return;
    applyDataset(realDataset.itemsA, realDataset.rawPtsB, false);
    if (dataNoteEl) {
      const evA = realDataset.provenance.explained_variance_top3?.A;
      const evB = realDataset.provenance.explained_variance_top3?.B;
      const evTxt =
        evA && evB
          ? `Top-3 PCA captures ${(evA * 100).toFixed(1)}% / ${(evB * 100).toFixed(1)}% variance.`
          : '';
      dataNoteEl.textContent =
        `Empirical bundle (e1_e7_manifold.json): 36 real texts across Astronomy, Molecular Biology & Cryptography from gemini-embedding-001 (768d) vs openai-text-embedding-3-large (3072d). ${evTxt} 3D O(3) Procrustes reaches mean cos = ${realDataset.alignedCos.toFixed(3)} (det Q* = ${realDataset.det}); full-D (D=128) reaches 99.3% held-out Top-1 across 600 texts.`;
      dataNoteEl.hidden = false;
    }
    draw(false);
  }

  function activateToyMode() {
    dataMode = 'toy';
    syncModeButtons();
    if (dataNoteEl) {
      dataNoteEl.hidden = true;
      dataNoteEl.textContent = '';
    }
    scramble(true);
    draw(false);
  }

  // Subtle touch-safe horizontal orbit
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  canvas.style.cursor = 'grab';
  canvas.addEventListener('mousedown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    cam.autoSpin = false;
    canvas.style.cursor = 'grabbing';
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    cam.yaw += (e.clientX - lastX) * 0.007;
    cam.pitch = Math.max(-1.1, Math.min(1.1, cam.pitch + (e.clientY - lastY) * 0.007));
    lastX = e.clientX;
    lastY = e.clientY;
  });
  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    cam.autoSpin = true;
    canvas.style.cursor = 'grab';
  });

  function updateStatus(meanCos, remDeg) {
    const pct = Math.round(tCur * 100);
    if (valEl) valEl.textContent = `${pct}%`;
    if (slider && animatingSnap) slider.value = String(pct);
    if (!statusEl) return;
    const grp = qDecomp.isReflection ? 'O(3) (det = \u22121)' : 'SO(3)';
    if (dataMode === 'real') {
      if (pct >= 98) {
        statusEl.textContent =
          `Real Gemini vs OpenAI (36 texts): one rigid map Q* \u2208 ${grp} snaps mean 3D cosine to ${meanCos.toFixed(3)}!`;
      } else if (pct <= 2) {
        statusEl.textContent =
          `Real Gemini vs OpenAI (36 texts): unaligned raw 3D cosine = ${meanCos.toFixed(3)}. Click "Snap Frames Q*" to solve Q* \u2208 ${grp}!`;
      } else {
        statusEl.textContent =
          `Aligning OpenAI \u2192 Gemini along Q*(${pct}%): mean 3D cosine = ${meanCos.toFixed(3)}.`;
      }
      return;
    }
    if (pct >= 98) {
      statusEl.textContent =
        `Aligned by one rigid rotation Q* \u2208 SO(3): mean cosine = ${meanCos.toFixed(3)} \u00b7 zero distortion of angles or distances!`;
    } else if (pct <= 2) {
      statusEl.textContent =
        `Two independent frames rotated by ${remDeg.toFixed(0)}\u00b0: raw cosine = ${meanCos.toFixed(3)}. Drag slider or click "Snap Frames Q*"!`;
    } else {
      statusEl.textContent =
        `Rotating Model B along geodesic Q*(${pct}%): mean cosine = ${meanCos.toFixed(3)} \u00b7 remaining angle = ${remDeg.toFixed(0)}\u00b0.`;
    }
  }

  function draw(advance = true) {
    if (advance) {
      if (cam.autoSpin) cam.yaw += 0.0034;
      if (animatingSnap) {
        const diff = tTarget - tCur;
        if (Math.abs(diff) < 0.008) {
          tCur = tTarget;
          animatingSnap = false;
        } else {
          tCur += diff * 0.14;
        }
      }
    }

    const Qt = evalO3Path(qDecomp, tCur);
    const remDeg = ((1 - tCur) * Math.abs(qDecomp.angle) * 180) / Math.PI;

    const isLight = getTheme() === 'light';
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    const cx = 250;
    const cy = 186;
    const dist = 3.6;
    const focal = 365;
    const P = (v) => project3D(v, cam.yaw, cam.pitch, dist, focal, cx, cy);

    // Title
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      dataMode === 'real'
        ? 'Real Models (36 Texts): Gemini (Orbs) vs OpenAI (Rings)'
        : 'Shared Semantic Sphere: Model A (Orbs) vs Model B (Rings)',
      20,
      26
    );

    // Subtle latitude/longitude wire rings of S^2
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.9;
    const ringFns = [
      (a) => [Math.cos(a), 0, Math.sin(a)],
      (a) => [Math.cos(a), Math.sin(a), 0],
      (a) => [0, Math.cos(a), Math.sin(a)],
    ];
    for (const fn of ringFns) {
      ctx.beginPath();
      for (let k = 0; k <= 48; k++) {
        const pt = P(fn((k / 48) * Math.PI * 2));
        if (k === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();
    }

    // Highlight 3 principal axes when PR_rank is focused via EquationBridge
    if (bridgeState.focusedSym === 'PR_rank') {
      const o = P([0, 0, 0]);
      for (const [ax, col] of [
        [[1.08, 0, 0], palette.burgundy],
        [[0, 1.08, 0], palette.green],
        [[0, 0, 1.08], palette.blue],
      ]) {
        const tip = P(ax);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(o[0], o[1]);
        ctx.lineTo(tip[0], tip[1]);
        ctx.stroke();
      }
    }

    // Project pairs and compute live cosine alignment
    const groupCols =
      dataMode === 'real'
        ? [palette.blue, palette.green, palette.orange]
        : [palette.blue, palette.orange, palette.green, palette.purple];
    let cosSum = 0;
    const items = [];
    for (let i = 0; i < activeItems.length; i++) {
      const a = activeItems[i].v;
      const bRot = matVec3(Qt, ptsB[i]);
      const dot = a[0] * bRot[0] + a[1] * bRot[1] + a[2] * bRot[2];
      cosSum += dot;
      const pa = P(a);
      const pb = P(bRot);
      items.push({
        label: activeItems[i].label,
        col: groupCols[activeItems[i].group % groupCols.length],
        pa,
        pb,
        dot,
        depth: (pa[2] + pb[2]) * 0.5,
      });
    }
    const meanCos = cosSum / Math.max(1, activeItems.length);
    bridgeState.alignPct = Math.round(tCur * 100);
    bridgeState.meanCos = meanCos;
    bridgeState.remAngleDeg = remDeg;
    bridgeState.Cp = Math.max(0, meanCos) * Math.sqrt(bridgeState.PR);

    items.sort((u, v) => v.depth - u.depth);

    const isReal = dataMode === 'real';
    const orbR = isReal ? 3.8 : 4.8;
    const ringR = isReal ? 4.5 : 5.6;
    const hlQ = bridgeState.focusedSym === 'Q_star' || bridgeState.focusedSym === 'Iphi';
    for (const it of items) {
      const front = Math.max(0.24, Math.min(1, (4.4 - it.depth) / 1.8));

      // Glowing Procrustes connector chord between paired landmarks
      ctx.strokeStyle = tCur > 0.75 || hlQ ? palette.orange : palette.axis;
      ctx.lineWidth = hlQ ? 1.8 : isReal ? 1.0 : 1.2;
      ctx.globalAlpha = (hlQ ? 0.66 : isReal ? 0.34 : 0.38) * front;
      ctx.beginPath();
      ctx.moveTo(it.pa[0], it.pa[1]);
      ctx.lineTo(it.pb[0], it.pb[1]);
      ctx.stroke();

      // Model A orb
      if (!isLight) {
        ctx.globalAlpha = 0.22 * front;
        ctx.fillStyle = it.col;
        ctx.beginPath();
        ctx.arc(it.pa[0], it.pa[1], orbR * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.45 + 0.55 * front;
      ctx.fillStyle = it.col;
      ctx.beginPath();
      ctx.arc(it.pa[0], it.pa[1], orbR, 0, Math.PI * 2);
      ctx.fill();

      // Model B crisp ring
      ctx.strokeStyle = palette.text;
      ctx.lineWidth = isReal ? 1.4 : 1.7;
      ctx.beginPath();
      ctx.arc(it.pb[0], it.pb[1], ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Clean non-cluttered landmark label on front hemisphere (Toy mode only)
      if (!isReal && front > 0.52) {
        ctx.globalAlpha = Math.min(0.95, (front - 0.45) * 1.8);
        ctx.fillStyle = palette.text;
        ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(it.label, it.pa[0] + 8, it.pa[1] + 3.5);
      }
      ctx.globalAlpha = 1;
    }

    // Crisp domain legend strip along bottom-left in Real Mode (zero text overlap!)
    if (isReal) {
      const legend = [
        { name: 'Astronomy (12)', col: palette.blue },
        { name: 'Molecular Biology (12)', col: palette.green },
        { name: 'Cryptography (12)', col: palette.orange },
      ];
      let lx = 20;
      const ly = H - 14;
      ctx.font = '10.5px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      for (const item of legend) {
        ctx.fillStyle = item.col;
        ctx.beginPath();
        ctx.arc(lx + 4, ly - 3.5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.textSoft;
        ctx.fillText(item.name, lx + 12, ly);
        lx += ctx.measureText(item.name).width + 24;
      }
    }

    // --- RIGHT PANEL: Live Geometric Invariance Telemetry ---
    const px = 490;
    const py = 54;
    const pw = 228;
    const ph = 268;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.text;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(isReal ? 'Real O(3) Procrustes Q*(t)' : 'Rigid Frame Alignment Q*(t)', px + 14, py + 26);

    const rows = [
      { label: 'Geodesic progress', val: `${Math.round(tCur * 100)}%`, col: palette.orange, frac: tCur },
      { label: 'Pairwise cosine I_\u03c6', val: meanCos.toFixed(3), col: palette.blue, frac: Math.max(0, (meanCos + 1) / 2) },
      { label: 'Effective dim PR', val: bridgeState.PR.toFixed(2), col: palette.green, frac: bridgeState.PR / 3.0 },
      { label: 'Capital C_p = I_\u03c6\u221aPR', val: bridgeState.Cp.toFixed(2), col: palette.purple, frac: Math.min(1, bridgeState.Cp / 1.8) },
    ];

    rows.forEach((r, idx) => {
      const y = py + 56 + idx * 44;
      ctx.fillStyle = palette.textSoft;
      ctx.font = '11px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(r.label, px + 14, y);
      ctx.fillStyle = r.col;
      ctx.textAlign = 'right';
      ctx.fillText(r.val, px + pw - 14, y);

      ctx.fillStyle = palette.surfaceWell;
      ctx.fillRect(px + 14, y + 7, pw - 28, 8);
      ctx.fillStyle = r.col;
      ctx.fillRect(px + 14, y + 7, Math.max(0, Math.min(1, r.frac)) * (pw - 28), 8);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textFaint;
    ctx.font = '10.5px "SF Mono", "IBM Plex Mono", monospace';
    const footerTxt = qDecomp.isReflection
      ? `O(3) det = \u22121 · turn: ${remDeg.toFixed(1)}\u00b0`
      : `Remaining turn: ${remDeg.toFixed(1)}\u00b0`;
    ctx.fillText(footerTxt, px + 14, py + ph - 22);

    updateStatus(meanCos, remDeg);
  }

  slider?.addEventListener('input', () => {
    animatingSnap = false;
    tCur = Math.max(0, Math.min(1, (parseFloat(slider.value) || 0) / 100));
    tTarget = tCur;
    draw(false);
  });

  snapBtn?.addEventListener('click', () => {
    tTarget = 1;
    animatingSnap = true;
    snapBtn.classList.add('primary');
  });

  scrambleBtn?.addEventListener('click', () => {
    scramble(false);
    draw(false);
  });

  btnModeToy?.addEventListener('click', () => activateToyMode());
  btnModeReal?.addEventListener('click', () => activateRealMode());

  bridgeState.redrawA = () => draw(false);
  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
})();

// =========================================================================
// Toy B: Base + Fiber Word-Order Machine (#canvas-learn-wordorder)
// =========================================================================

(() => {
  const canvas = document.getElementById('canvas-learn-wordorder');
  if (!canvas) return;

  const W = 740;
  const H = 335;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const btnDogMan = document.getElementById('order-dog-man');
  const btnManDog = document.getElementById('order-man-dog');
  const btnModePhase = document.getElementById('order-mode-phase');
  const btnModeFrame = document.getElementById('order-mode-frame');
  const statusEl = document.getElementById('order-status');

  // Word operators: 1D phase shift (commutes!) vs 3D axis-angle rotation (does NOT commute!)
  const WORDS = {
    dog:   { label: 'Dog',   dTheta: (72 * Math.PI) / 180, axis: [1, 0.15, 0],  angle: (78 * Math.PI) / 180 },
    bites: { label: 'bites', dTheta: (54 * Math.PI) / 180, axis: [0, 0.2, 1],   angle: (68 * Math.PI) / 180 },
    man:   { label: 'man',   dTheta: (92 * Math.PI) / 180, axis: [0.15, 1, 0],  angle: (84 * Math.PI) / 180 },
  };

  const SEQ_A = ['dog', 'bites', 'man']; // "Dog bites man"
  const SEQ_B = ['man', 'bites', 'dog']; // "Man bites dog"

  let activeSeq = 'A';   // 'A' | 'B'
  let mode = 'frame';    // 'phase' | 'frame'
  let animStep = 3.0;    // smoothly sweeps 0 -> 3 when sentence/mode switches
  let spinYaw = 0.55;

  const START_VEC = [0, 0, 1];

  function traceFramePath(seq, progress) {
    // Returns list of 3D unit vectors sampled along exact geodesic arcs for steps 0..progress
    const pts = [START_VEC];
    const waypoints = [{ label: 'Start', v: START_VEC }];
    let curM = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const fullSteps = Math.min(3, progress);
    for (let s = 0; s < 3; s++) {
      const segFrac = Math.max(0, Math.min(1, fullSteps - s));
      if (segFrac <= 0) break;
      const w = WORDS[seq[s]];
      const subSegs = 14;
      for (let k = 1; k <= subSegs; k++) {
        const f = (k / subSegs) * segFrac;
        const R = axisAngleMat(w.axis, w.angle * f);
        pts.push(matVec3(R, matVec3(curM, START_VEC)));
      }
      curM = matMul3(axisAngleMat(w.axis, w.angle * segFrac), curM);
      waypoints.push({ label: w.label, v: matVec3(curM, START_VEC) });
    }
    return { pts, waypoints, endVec: pts[pts.length - 1], endMat: curM };
  }

  function tracePhasePath(seq, progress) {
    let ang = -Math.PI / 2;
    const waypoints = [{ label: 'Start', ang }];
    const fullSteps = Math.min(3, progress);
    for (let s = 0; s < 3; s++) {
      const segFrac = Math.max(0, Math.min(1, fullSteps - s));
      if (segFrac <= 0) break;
      const w = WORDS[seq[s]];
      ang += w.dTheta * segFrac;
      waypoints.push({ label: w.label, ang });
    }
    return { waypoints, endAng: ang };
  }

  // Exact full-sentence endpoint geodesic separation in Frame mode
  const fullA = traceFramePath(SEQ_A, 3);
  const fullB = traceFramePath(SEQ_B, 3);
  const frameDot = Math.max(
    -1,
    Math.min(
      1,
      fullA.endVec[0] * fullB.endVec[0] +
        fullA.endVec[1] * fullB.endVec[1] +
        fullA.endVec[2] * fullB.endVec[2]
    )
  );
  const FRAME_GAP_DEG = (Math.acos(frameDot) * 180) / Math.PI;

  function syncButtons() {
    btnDogMan?.classList.toggle('primary', activeSeq === 'A');
    btnManDog?.classList.toggle('primary', activeSeq === 'B');
    btnModePhase?.classList.toggle('primary', mode === 'phase');
    btnModeFrame?.classList.toggle('primary', mode === 'frame');
  }

  function updateStatus() {
    bridgeState.orderMode = mode;
    bridgeState.orderGapDeg = mode === 'phase' ? 0 : FRAME_GAP_DEG;
    if (!statusEl) return;
    const sent = activeSeq === 'A' ? '"Dog bites man"' : '"Man bites dog"';
    if (mode === 'phase') {
      statusEl.textContent =
        `Commuting Phases: ${sent} sums to the EXACT same angle (218\u00b0) \u2014 gap = 0.0\u00b0 (who bit whom is erased!).`;
    } else {
      statusEl.textContent =
        `Non-Commuting Frames: ${sent} traces a distinct path on the sphere \u2014 endpoints separate by ${FRAME_GAP_DEG.toFixed(0)}\u00b0!`;
    }
  }

  function triggerSentence(which) {
    activeSeq = which;
    animStep = 0;
    syncButtons();
    updateStatus();
  }

  function setMode(m) {
    mode = m;
    animStep = 0;
    syncButtons();
    updateStatus();
  }

  btnDogMan?.addEventListener('click', () => triggerSentence('A'));
  btnManDog?.addEventListener('click', () => triggerSentence('B'));
  btnModePhase?.addEventListener('click', () => setMode('phase'));
  btnModeFrame?.addEventListener('click', () => setMode('frame'));
  syncButtons();
  updateStatus();

  function draw(advance = true) {
    if (advance) {
      if (animStep < 3) animStep = Math.min(3, animStep + 0.065);
      spinYaw += 0.0024;
    }

    const isLight = getTheme() === 'light';
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Divider
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(446, 22);
    ctx.lineTo(446, H - 22);
    ctx.stroke();

    const cx = 224;
    const cy = 178;

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      mode === 'phase'
        ? 'Commuting Phase Sum (U(1)): Order Collapses'
        : 'Non-Commuting Frame Path (SO(3)): Order Preserved',
      20,
      26
    );

    const hlFiber =
      bridgeState.focusedSym === 'base_fiber' ||
      bridgeState.focusedSym === 'R_A' ||
      bridgeState.focusedSym === 'R_B';

    if (mode === 'phase') {
      const rOuter = 104;
      const rInner = 82;

      // Base phase circle S^1
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.stroke();

      const pA = tracePhasePath(SEQ_A, activeSeq === 'A' ? animStep : 3);
      const pB = tracePhasePath(SEQ_B, activeSeq === 'B' ? animStep : 3);

      // Draw both cumulative phase arcs on concentric tracks so you see the different step sizes land at the SAME angle!
      const drawArcTrack = (path, radius, col, isActive) => {
        const wps = path.waypoints;
        ctx.strokeStyle = col;
        ctx.lineWidth = isActive ? 4.2 : 2.2;
        ctx.globalAlpha = isActive ? 0.95 : 0.42;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, wps[0].ang, path.endAng, false);
        ctx.stroke();

        for (let i = 1; i < wps.length; i++) {
          const a = wps[i].ang;
          const x = cx + Math.cos(a) * radius;
          const y = cy + Math.sin(a) * radius;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, y, isActive ? 4.5 : 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      };

      drawArcTrack(pA, rOuter, palette.blue, activeSeq === 'A');
      drawArcTrack(pB, rInner, palette.orange, activeSeq === 'B');

      // Radial coincidence ray showing BOTH endpoints land on the identical final angle!
      const endA = pA.endAng;
      const rayX = cx + Math.cos(endA) * (rOuter + 14);
      const rayY = cy + Math.sin(endA) * (rOuter + 14);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = palette.burgundy;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(rayX, rayY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = palette.burgundy;
      ctx.font = '600 11px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SAME ANGLE (218\u00b0)', cx, cy + 4);
      ctx.fillStyle = palette.textFaint;
      ctx.font = '10.5px "SF Mono", "IBM Plex Mono", monospace';
      ctx.fillText('\u03b8_dog + \u03b8_bites + \u03b8_man = \u03b8_man + \u03b8_bites + \u03b8_dog', cx, H - 16);
    } else {
      // Non-commuting SO(3) sphere with two genuinely separated geodesic trajectories
      const dist = 3.5;
      const focal = 335;
      const P = (v) => project3D(v, spinYaw, 0.34, dist, focal, cx, cy);

      // Sphere silhouette + rings
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 0.9;
      for (const fn of [
        (a) => [Math.cos(a), 0, Math.sin(a)],
        (a) => [Math.cos(a), Math.sin(a), 0],
        (a) => [0, Math.cos(a), Math.sin(a)],
      ]) {
        ctx.beginPath();
        for (let k = 0; k <= 44; k++) {
          const pt = P(fn((k / 44) * Math.PI * 2));
          if (k === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        }
        ctx.stroke();
      }

      const pathA = traceFramePath(SEQ_A, activeSeq === 'A' ? animStep : 3);
      const pathB = traceFramePath(SEQ_B, activeSeq === 'B' ? animStep : 3);

      const drawSphericalPath = (path, col, isActive, endLabel) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = isActive ? (hlFiber ? 3.8 : 3.0) : 1.8;
        ctx.globalAlpha = isActive ? 0.95 : 0.45;
        ctx.beginPath();
        path.pts.forEach((v, idx) => {
          const pt = P(v);
          if (idx === 0) ctx.moveTo(pt[0], pt[1]);
          else ctx.lineTo(pt[0], pt[1]);
        });
        ctx.stroke();

        // Waypoint beads
        for (let i = 1; i < path.waypoints.length; i++) {
          const pt = P(path.waypoints[i].v);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], i === path.waypoints.length - 1 ? 6 : 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        const endPt = P(path.endVec);
        ctx.strokeStyle = palette.bg;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(endPt[0], endPt[1], 6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = isActive ? 1 : 0.72;
        ctx.fillStyle = col;
        ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(endLabel, endPt[0] + 9, endPt[1] + 4);
        ctx.globalAlpha = 1;
      };

      // Start marker
      const pStart = P(START_VEC);
      ctx.fillStyle = palette.textSoft;
      ctx.beginPath();
      ctx.arc(pStart[0], pStart[1], 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '10.5px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Start', pStart[0], pStart[1] - 9);

      drawSphericalPath(pathA, palette.blue, activeSeq === 'A', 'Dog bites man');
      drawSphericalPath(pathB, palette.orange, activeSeq === 'B', 'Man bites dog');

      // Dashed separation chord between the two distinct endpoints
      if (animStep > 2.6) {
        const eA = P(pathA.endVec);
        const eB = P(pathB.endVec);
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = palette.green;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(eA[0], eA[1]);
        ctx.lineTo(eB[0], eB[1]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // --- RIGHT PANEL: Base + Fiber Readout Card ---
    const rx = 468;
    const ry = 44;
    const rw = 250;
    const rh = 264;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = hlFiber ? palette.orange : palette.rule;
    ctx.lineWidth = hlFiber ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.text;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Base \u2295 Fiber Decomposition', rx + 14, ry + 26);

    // Base box
    ctx.fillStyle = palette.surfaceWell;
    ctx.beginPath();
    ctx.roundRect(rx + 14, ry + 42, rw - 28, 56, 6);
    ctx.fill();
    ctx.fillStyle = palette.textFaint;
    ctx.font = '600 10px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText('BASE (INVARIANT CONTENT)', rx + 24, ry + 60);
    ctx.fillStyle = palette.text;
    ctx.font = '12px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText('{ dog, bites, man }', rx + 24, ry + 82);

    // Fiber box
    ctx.fillStyle = palette.surfaceWell;
    ctx.beginPath();
    ctx.roundRect(rx + 14, ry + 110, rw - 28, 86, 6);
    ctx.fill();
    ctx.fillStyle = mode === 'phase' ? palette.burgundy : palette.green;
    ctx.font = '600 10px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText(
      mode === 'phase' ? 'FIBER: U(1) COMMUTING' : 'FIBER: SO(3) NON-COMMUTING',
      rx + 24,
      ry + 128
    );

    const activeSeqArr = activeSeq === 'A' ? SEQ_A : SEQ_B;
    const opChain = activeSeqArr.map((k) => WORDS[k].label).join(' \u2192 ');
    ctx.fillStyle = palette.text;
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Active: ${opChain}`, rx + 24, ry + 152);

    ctx.fillStyle = mode === 'phase' ? palette.burgundy : palette.green;
    ctx.font = '600 12.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText(
      mode === 'phase'
        ? 'Endpoint gap: 0.0\u00b0 (ambiguous)'
        : `Endpoint gap: ${FRAME_GAP_DEG.toFixed(0)}\u00b0 (distinct!)`,
      rx + 24,
      ry + 180
    );

    // Legend swatches
    ctx.fillStyle = palette.blue;
    ctx.beginPath();
    ctx.arc(rx + 22, ry + 220, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.textSoft;
    ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.fillText('"Dog bites man"', rx + 34, ry + 224);

    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(rx + 22, ry + 242, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.textSoft;
    ctx.fillText('"Man bites dog"', rx + 34, ry + 246);
  }

  bridgeState.redrawB = () => draw(false);
  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
})();

// --- EquationBridge connecting #eq-learn-procrustes-fiber to both toys ---

wireEquationBridge('eq-learn-procrustes-fiber', {
  onFocus(sym) {
    bridgeState.focusedSym = normalizeSym(sym);
    bridgeState.redrawA?.();
    bridgeState.redrawB?.();
  },
  getLiveValue(sym) {
    const k = normalizeSym(sym);
    if (k === 'Q_star') {
      return `Live: Q*(${bridgeState.alignPct}%) · remaining turn ${bridgeState.remAngleDeg.toFixed(1)}\u00b0`;
    }
    if (k === 'Iphi') return `Live: I_\u03c6 = ${bridgeState.meanCos.toFixed(3)}`;
    if (k === 'PR_rank') return `Live: PR = ${bridgeState.PR.toFixed(2)} (3D sphere)`;
    if (k === 'Cp_scale') return `Live: C_p = ${bridgeState.Cp.toFixed(3)}`;
    if (k === 'base_fiber' || k === 'R_A' || k === 'R_B') {
      return bridgeState.orderMode === 'phase'
        ? 'Live: U(1) commuting gap = 0.0\u00b0'
        : `Live: SO(3) fiber gap = ${bridgeState.orderGapDeg.toFixed(0)}\u00b0`;
    }
    return null;
  },
});
