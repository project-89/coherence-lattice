/**
 * 02_frames_and_frame_sector.js — Lesson 02: Frames & The Frame Sector
 *   Toy A (#canvas-learn-frame-order): Non-commuting 3D frames (Pitch->Yaw vs Yaw->Pitch)
 *   Toy B (#canvas-learn-spinor):      Interactive Dirac Belt / SU(2) 720-degree double cover
 *   Toy C (#canvas-learn-sector):      Phase Sector U(1) vortex vs Frame Sector SU(2) Hopf Skyrmion
 *                                      wired via EquationBridge to #eq-learn-mother-frame.
 */

import {
  runWhenVisible,
  redrawOnTheme,
  wireEquationBridge,
  phaseColor,
  palette,
  getTheme,
} from '../common.js';

function parseCanvasFont(fontStr) {
  const m = String(fontStr || '11px monospace').match(/^(.*?)(\d+(?:\.\d+)?)px(.*)$/);
  if (!m) return { prefix: '', size: 11, suffix: ' monospace' };
  return { prefix: m[1], size: parseFloat(m[2]), suffix: m[3] };
}

function drawSub(ctx, base, sub, x, y, opts = {}) {
  const baseFont = ctx.font;
  const { prefix, size, suffix } = parseCanvasFont(baseFont);
  const subSize = Math.max(7.2, +(size * (opts.subScale || 0.72)).toFixed(2));
  const subFont = `${prefix}${subSize}px${suffix}`;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let curX = x;
  if (base) {
    ctx.fillText(base, curX, y);
    curX += ctx.measureText(base).width;
  }
  if (sub) {
    ctx.font = subFont;
    curX += 0.3;
    ctx.fillText(sub, curX, y + size * (opts.dyEm || 0.28));
    curX += ctx.measureText(sub).width + 0.4;
    ctx.font = baseFont;
  }
  ctx.textAlign = prevAlign;
  return curX;
}

function measureMathRuns(ctx, runs) {
  const baseFont = ctx.font;
  const { prefix, size, suffix } = parseCanvasFont(baseFont);
  const subFont = `${prefix}${Math.max(7.2, +(size * 0.72).toFixed(2))}px${suffix}`;
  let w = 0;
  for (const r of runs) {
    if (typeof r === 'string') {
      w += ctx.measureText(r).width;
    } else {
      if (r.base) w += ctx.measureText(r.base).width;
      if (r.sub) {
        ctx.font = subFont;
        w += ctx.measureText(r.sub).width + 0.7;
        ctx.font = baseFont;
      }
    }
  }
  return w;
}

function drawMathRuns(ctx, runs, x, y, align = 'left') {
  const prevAlign = ctx.textAlign;
  const totalW = align === 'left' ? 0 : measureMathRuns(ctx, runs);
  let curX = align === 'center' ? x - totalW * 0.5 : align === 'right' ? x - totalW : x;
  ctx.textAlign = 'left';
  for (const r of runs) {
    if (typeof r === 'string') {
      ctx.fillText(r, curX, y);
      curX += ctx.measureText(r).width;
    } else {
      curX = drawSub(ctx, r.base || '', r.sub || '', curX, y);
    }
  }
  ctx.textAlign = prevAlign;
  return curX;
}

function createResponsiveCanvas(canvas, desktopW, desktopH, mobileHeightFn, onResize) {
  const ctx = canvas.getContext('2d');
  let curW = desktopW;
  let curH = desktopH;
  let curDpr = Math.min(window.devicePixelRatio || 1, 2);
  let dirty = true;

  function sync() {
    if (!dirty && canvas.width > 0 && canvas.height > 0) {
      return { w: curW, h: curH, compact: curW < 580 };
    }
    dirty = false;
    curDpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const measuredW = rect.width >= 40 ? Math.round(rect.width) : (canvas.clientWidth || desktopW);
    const compact = measuredW < 580;
    const w = compact ? Math.max(280, measuredW) : desktopW;
    const h = compact ? Math.max(250, Math.round(mobileHeightFn(w))) : desktopH;
    curW = w;
    curH = h;
    const tw = Math.round(w * curDpr);
    const th = Math.round(h * curDpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    canvas.style.maxWidth = compact ? '100%' : `${desktopW}px`;
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.aspectRatio = `${w} / ${h}`;
    return { w: curW, h: curH, compact };
  }

  if (typeof ResizeObserver !== 'undefined') {
    let lastObsW = 0;
    const ro = new ResizeObserver((entries) => {
      const nw = Math.round(entries[0]?.contentRect?.width || 0);
      if (Math.abs(nw - lastObsW) > 2) {
        lastObsW = nw;
        dirty = true;
        if (onResize) onResize();
      }
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', () => {
      dirty = true;
      if (onResize) onResize();
    });
  }

  return {
    ctx,
    begin() {
      const dims = sync();
      ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
      return dims;
    },
  };
}

// --- Shared 3D Rotation & Quaternion Math ---

function matMul3(A, B) {
  const C = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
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

function rotX(a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
}

function rotY(a) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    [c, 0, s],
    [0, 1, 0],
    [-s, 0, c],
  ];
}

function quatToMat3(q) {
  const [w, x, y, z] = q;
  return [
    [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
    [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
    [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
  ];
}

function normalizeQuat(q) {
  const n = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
  return [q[0] / n, q[1] / n, q[2] / n, q[3] / n];
}

function projectIso(v, camYaw, camPitch, dist, focal, cx, cy) {
  const cyaw = Math.cos(camYaw);
  const syaw = Math.sin(camYaw);
  const cp = Math.cos(camPitch);
  const sp = Math.sin(camPitch);
  const x1 = cyaw * v[0] + syaw * v[2];
  const z1 = -syaw * v[0] + cyaw * v[2];
  const y2 = cp * v[1] - sp * z1;
  const z2 = sp * v[1] + cp * z1;
  const z = z2 + dist;
  const s = focal / Math.max(0.3, z);
  return [cx + x1 * s, cy - y2 * s, z];
}

function easeInOutCubic(t) {
  const u = Math.max(0, Math.min(1, t));
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

function draw3DArrow(ctx, p0, p1, color, width = 2.2) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.lineTo(p1[0], p1[1]);
  ctx.stroke();

  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  if (len < 4) return;
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(8, len * 0.45);
  ctx.beginPath();
  ctx.moveTo(p1[0], p1[1]);
  ctx.lineTo(p1[0] - ux * head - uy * head * 0.48, p1[1] - uy * head + ux * head * 0.48);
  ctx.lineTo(p1[0] - ux * head + uy * head * 0.48, p1[1] - uy * head - ux * head * 0.48);
  ctx.closePath();
  ctx.fill();
}

// =========================================================================
// Toy A: Non-Commuting 3D Frames (Pitch -> Yaw vs Yaw -> Pitch)
// =========================================================================

(() => {
  const canvas = document.getElementById('canvas-learn-frame-order');
  if (!canvas) return;

  const surface = createResponsiveCanvas(canvas, 740, 315, () => 480);
  const ctx = surface.ctx;
  if (!ctx) return;

  const btnXY = document.getElementById('frame-order-xy');
  const btnYX = document.getElementById('frame-order-yx');
  const btnReset = document.getElementById('frame-order-reset');
  const statusEl = document.getElementById('frame-order-status');

  const HALF_PI = Math.PI / 2;

  const state = {
    left: { prog: 0, target: 0 },   // Pitch (X) first, then Yaw (Y)
    right: { prog: 0, target: 0 },  // Yaw (Y) first, then Pitch (X)
  };

  function getFrameMatrix(order, prog) {
    // prog in [0, 2]: [0, 1] first 90-deg turn, [1, 2] second 90-deg turn
    const a1 = easeInOutCubic(Math.min(1, prog)) * HALF_PI;
    const a2 = easeInOutCubic(Math.max(0, prog - 1)) * HALF_PI;
    if (order === 'xy') {
      return matMul3(rotY(a2), rotX(a1));
    }
    return matMul3(rotX(a2), rotY(a1));
  }

  function geodesicAngleDeg(M1, M2) {
    let tr = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        tr += M1[i][j] * M2[i][j];
      }
    }
    const c = Math.max(-1, Math.min(1, (tr - 1) / 2));
    return (Math.acos(c) * 180) / Math.PI;
  }

  function updateStatus() {
    if (!statusEl) return;
    const M1 = getFrameMatrix('xy', state.left.prog);
    const M2 = getFrameMatrix('yx', state.right.prog);
    const gap = geodesicAngleDeg(M1, M2);
    const lDone = state.left.prog > 1.95;
    const rDone = state.right.prog > 1.95;

    if (lDone && rDone) {
      statusEl.textContent =
        `Same two 90\u00b0 turns, opposite order \u2192 frames disagree by ${gap.toFixed(0)}\u00b0 (Pitch\u2192Yaw \u2260 Yaw\u2192Pitch).`;
    } else if (state.left.prog > 0.05 && state.right.prog <= 0.05) {
      statusEl.textContent =
        `Frame 1 applied Pitch 90\u00b0 \u2192 Yaw 90\u00b0. Now click "Yaw \u2192 Pitch" on Frame 2 to compare!`;
    } else if (state.right.prog > 0.05 && state.left.prog <= 0.05) {
      statusEl.textContent =
        `Frame 2 applied Yaw 90\u00b0 \u2192 Pitch 90\u00b0. Now click "Pitch \u2192 Yaw" on Frame 1 to compare!`;
    } else if (gap > 1) {
      statusEl.textContent = `Rotating frames... current angular separation = ${gap.toFixed(1)}\u00b0.`;
    } else {
      statusEl.textContent =
        `Both frames start aligned (0\u00b0 separation). Run "Pitch \u2192 Yaw" and "Yaw \u2192 Pitch" to watch order change geometry.`;
    }
  }

  function drawFrameCube(cx, cy, M, title, stepLabel, isLight, titleY, labelY, focal) {
    const camYaw = 0.56;
    const camPitch = 0.36;
    const dist = 4.6;
    const P = (v) => projectIso(v, camYaw, camPitch, dist, focal, cx, cy);

    // Subtle reference floor ring
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      const pt = P([Math.cos(a) * 1.18, -0.92, Math.sin(a) * 1.18]);
      if (k === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    }
    ctx.stroke();

    // Unit cube geometry
    const s = 0.54;
    const verts = [
      [-s, -s, -s], [s, -s, -s], [s, s, -s], [-s, s, -s],
      [-s, -s, s],  [s, -s, s],  [s, s, s],  [-s, s, s],
    ].map((v) => matVec3(M, v));
    const proj = verts.map(P);

    const faces = [
      { idx: [3, 2, 6, 7], top: true },  // +Y top face (carries directional arrow!)
      { idx: [0, 1, 5, 4], top: false }, // -Y
      { idx: [4, 5, 6, 7], top: false }, // +Z front
      { idx: [0, 3, 2, 1], top: false }, // -Z
      { idx: [1, 2, 6, 5], top: false }, // +X
      { idx: [0, 4, 7, 3], top: false }, // -X
    ].map((f) => {
      const depth = f.idx.reduce((acc, k) => acc + proj[k][2], 0) / 4;
      return { ...f, depth };
    });
    faces.sort((a, b) => b.depth - a.depth);

    for (const f of faces) {
      ctx.beginPath();
      f.idx.forEach((k, idx) => {
        if (idx === 0) ctx.moveTo(proj[k][0], proj[k][1]);
        else ctx.lineTo(proj[k][0], proj[k][1]);
      });
      ctx.closePath();
      if (f.top) {
        ctx.fillStyle = isLight ? 'rgba(13, 97, 104, 0.24)' : 'rgba(100, 184, 190, 0.26)';
      } else {
        ctx.fillStyle = isLight ? 'rgba(23, 27, 32, 0.05)' : 'rgba(234, 236, 239, 0.05)';
      }
      ctx.fill();
      ctx.strokeStyle = f.top ? palette.accent : palette.axis;
      ctx.lineWidth = f.top ? 1.5 : 1.0;
      ctx.stroke();
    }

    // Bold arrow painted directly onto the +Y top face pointing toward +Z
    const arrStart = P(matVec3(M, [0, s + 0.02, -0.30]));
    const arrEnd = P(matVec3(M, [0, s + 0.02, 0.34]));
    draw3DArrow(ctx, arrStart, arrEnd, palette.orange, 2.8);

    // Local orientation triad axes (x, y, z)
    const origin = P([0, 0, 0]);
    const axes = [
      { v: [1.02, 0, 0], label: 'x\u0302', col: palette.burgundy },
      { v: [0, 1.02, 0], label: 'y\u0302', col: palette.green },
      { v: [0, 0, 1.02], label: 'z\u0302', col: palette.blue },
    ].map((ax) => {
      const end3 = matVec3(M, ax.v);
      const tip = P(end3);
      return { ...ax, tip };
    });
    axes.sort((a, b) => b.tip[2] - a.tip[2]);

    for (const ax of axes) {
      draw3DArrow(ctx, origin, ax.tip, ax.col, 2.2);
      ctx.fillStyle = ax.col;
      ctx.font = '600 12px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(ax.label, ax.tip[0] + (ax.tip[0] - origin[0]) * 0.16, ax.tip[1] + (ax.tip[1] - origin[1]) * 0.16 + 4);
    }

    // Titles
    ctx.fillStyle = palette.text;
    ctx.font = '600 13px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, titleY);

    ctx.fillStyle = palette.textFaint;
    ctx.font = '11.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText(stepLabel, cx, labelY);
  }

  function draw() {
    const stepSpeed = 0.045;
    for (const side of [state.left, state.right]) {
      const diff = side.target - side.prog;
      if (Math.abs(diff) > 0.004) {
        side.prog += Math.sign(diff) * Math.min(Math.abs(diff), stepSpeed);
      } else {
        side.prog = side.target;
      }
    }

    const { w: W, h: H, compact } = surface.begin();
    const isLight = getTheme() === 'light';
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Comparison hairline
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (compact) {
      ctx.moveTo(16, H * 0.5);
      ctx.lineTo(W - 16, H * 0.5);
    } else {
      ctx.moveTo(W * 0.5, 22);
      ctx.lineTo(W * 0.5, H - 22);
    }
    ctx.stroke();

    const M1 = getFrameMatrix('xy', state.left.prog);
    const M2 = getFrameMatrix('yx', state.right.prog);
    const gap = geodesicAngleDeg(M1, M2);

    const lbl1 =
      state.left.prog < 0.05
        ? 'Identity frame I'
        : state.left.prog < 1.0
        ? 'Step 1: Pitch +90\u00b0 (around x\u0302)'
        : state.left.prog < 1.98
        ? 'Step 2: Yaw +90\u00b0 (around y\u0302)'
        : 'Result: R(Yaw) \u00b7 R(Pitch)';

    const lbl2 =
      state.right.prog < 0.05
        ? 'Identity frame I'
        : state.right.prog < 1.0
        ? 'Step 1: Yaw +90\u00b0 (around y\u0302)'
        : state.right.prog < 1.98
        ? 'Step 2: Pitch +90\u00b0 (around x\u0302)'
        : 'Result: R(Pitch) \u00b7 R(Yaw)';

    if (compact) {
      const fMob = Math.min(245, W * 0.72);
      drawFrameCube(W * 0.5, 124, M1, 'Frame 1: Pitch \u2192 Yaw', lbl1, isLight, 22, 220, fMob);
      drawFrameCube(W * 0.5, 366, M2, 'Frame 2: Yaw \u2192 Pitch', lbl2, isLight, 268, 464, fMob);
    } else {
      drawFrameCube(W * 0.25, H * 0.54, M1, 'Frame 1: Pitch \u2192 Yaw', lbl1, isLight, 26, H - 18, 295);
      drawFrameCube(W * 0.75, H * 0.54, M2, 'Frame 2: Yaw \u2192 Pitch', lbl2, isLight, 26, H - 18, 295);
    }

    // Center badge showing live angular gap
    const badgeW = 98;
    const badgeH = 26;
    ctx.fillStyle = gap > 20 ? palette.surfaceWell : palette.surface;
    ctx.strokeStyle = gap > 20 ? palette.orange : palette.ruleStrong;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(W * 0.5 - badgeW / 2, H * 0.5 - badgeH / 2, badgeW, badgeH, 13);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = gap > 20 ? palette.orange : palette.textSoft;
    ctx.font = '600 11.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(gap > 1 ? `\u0394 = ${gap.toFixed(0)}\u00b0` : '\u0394 = 0\u00b0', W * 0.5, H * 0.5 + 4);

    updateStatus();
  }

  btnXY?.addEventListener('click', () => {
    state.left.prog = 0;
    state.left.target = 2;
    btnXY.classList.add('primary');
  });
  btnYX?.addEventListener('click', () => {
    state.right.prog = 0;
    state.right.target = 2;
    btnYX.classList.add('primary');
  });
  btnReset?.addEventListener('click', () => {
    state.left.target = 0;
    state.right.target = 0;
    btnXY?.classList.remove('primary');
    btnYX?.classList.remove('primary');
  });

  redrawOnTheme(draw);
  runWhenVisible(canvas, draw);
})();

// =========================================================================
// Toy B: Interactive Dirac Belt / SU(2) 720-degree Double Cover
// =========================================================================

(() => {
  const canvas = document.getElementById('canvas-learn-spinor');
  if (!canvas) return;

  let drawFn = () => {};
  const surface = createResponsiveCanvas(canvas, 740, 315, () => 472, () => drawFn());
  const ctx = surface.ctx;
  if (!ctx) return;

  const slider = document.getElementById('spinor-angle-slider');
  const valEl = document.getElementById('spinor-angle-val');
  const statusEl = document.getElementById('spinor-sign-status');

  let angleDeg = slider ? parseFloat(slider.value) : 0;
  if (!Number.isFinite(angleDeg)) angleDeg = 0;

  function ribbonQuaternion(s, deg) {
    const rad = (deg * Math.PI) / 180;
    if (deg <= 360) {
      // 0 -> 360 deg: smooth twist along x-axis from +I at s=0 to U(rad) at s=1
      const half = 0.5 * rad * s;
      return [Math.cos(half), Math.sin(half), 0, 0];
    }
    // 360 -> 720 deg: exact smooth SU(2) path homotopy contracting 4pi twist to flat ribbon!
    const u = (deg - 360) / 360;
    const psi = Math.PI * (1 + u); // pi -> 2pi
    const bump = Math.sin(Math.PI * s);
    const w = (1 - s) + s * Math.cos(psi);
    const x = s * Math.sin(psi) + (1 - u) * bump * 0.92;
    const y = bump * Math.sin(Math.PI * u) * 0.95;
    return normalizeQuat([w, x, y, 0]);
  }

  function updateStatus() {
    if (valEl) valEl.textContent = `${Math.round(angleDeg)}\u00b0`;
    if (!statusEl) return;
    const halfRad = (angleDeg * Math.PI) / 360;
    const signVal = Math.cos(halfRad);
    if (Math.abs(angleDeg - 360) <= 12) {
      statusEl.textContent =
        `360\u00b0: Cube looks identical, yet ribbon carries a full 2\u03c0 twist and spinor flips sign (U = \u2212I)!`;
    } else if (angleDeg >= 708) {
      statusEl.textContent =
        `720\u00b0: Ribbon untwists completely and the spinor returns cleanly to U = +I (SU(2) double cover).`;
    } else if (angleDeg <= 12) {
      statusEl.textContent =
        `0\u00b0: Untwisted ribbon at identity U = +I. Drag to 360\u00b0, then keep going to 720\u00b0!`;
    } else if (angleDeg < 360) {
      statusEl.textContent =
        `${Math.round(angleDeg)}\u00b0: Ribbon winding up \u2014 cos(\u03b8/2) = ${signVal.toFixed(2)} heading toward \u2212I.`;
    } else {
      statusEl.textContent =
        `${Math.round(angleDeg)}\u00b0: Belt loops over the cube to unwind \u2014 cos(\u03b8/2) = ${signVal.toFixed(2)} returning to +I.`;
    }
  }

  function draw() {
    const { w: W, h: H, compact } = surface.begin();
    const isLight = getTheme() === 'light';
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Split line between 3D Dirac Belt and SU(2) Double-Cover Circle
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (compact) {
      ctx.moveTo(16, 232);
      ctx.lineTo(W - 16, 232);
    } else {
      ctx.moveTo(454, 22);
      ctx.lineTo(454, H - 22);
    }
    ctx.stroke();

    // --- PANEL 1: 3D Dirac Ribbon + Tethered Cube ---
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      compact ? 'Dirac Belt: Tethered 3D Frame' : 'Dirac Belt: 3D Frame Tethered by a Ribbon',
      compact ? 14 : 20,
      compact ? 22 : 26
    );

    const cx = compact ? W * 0.52 : 225;
    const cy = compact ? 132 : 172;
    const camYaw = 0.28;
    const camPitch = 0.28;
    const dist = 5.4;
    const focal = compact ? Math.min(255, W * 0.72) : 335;
    const P = (v) => projectIso(v, camYaw, camPitch, dist, focal, cx, cy);

    // Fixed anchor wall post on the left (x = -1.65)
    const wallPts = [
      [-1.65, -0.68, -0.35],
      [-1.65, 0.68, -0.35],
      [-1.65, 0.68, 0.35],
      [-1.65, -0.68, 0.35],
    ].map(P);
    ctx.fillStyle = palette.surfaceWell;
    ctx.strokeStyle = palette.axisBold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    wallPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    const wallLbl = P([-1.65, -0.95, 0]);
    ctx.fillText('Anchor (+I)', Math.max(46, wallLbl[0]), wallLbl[1]);

    // Build ribbon quads with depth sorting for clean 3D occlusion
    const SEGS = 44;
    const halfW = 0.24;
    const uUnwind = angleDeg > 360 ? (angleDeg - 360) / 360 : 0;
    const archH = Math.sin(Math.PI * uUnwind) * 0.72;
    const archZ = Math.sin(Math.PI * uUnwind) * 0.42;

    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= SEGS; i++) {
      const s = i / SEGS;
      const xBase = -1.65 + s * 2.48;
      const archEnv = Math.sin(Math.PI * s);
      const center = [
        xBase,
        archH * archEnv,
        archZ * archEnv,
      ];
      const q = ribbonQuaternion(s, angleDeg);
      const M = quatToMat3(q);
      const widthVec = matVec3(M, [0, halfW, 0]);
      topPts.push([center[0] + widthVec[0], center[1] + widthVec[1], center[2] + widthVec[2]]);
      botPts.push([center[0] - widthVec[0], center[1] - widthVec[1], center[2] - widthVec[2]]);
    }

    const quads = [];
    for (let i = 0; i < SEGS; i++) {
      const p0 = P(topPts[i]);
      const p1 = P(topPts[i + 1]);
      const p2 = P(botPts[i + 1]);
      const p3 = P(botPts[i]);
      const depth = (p0[2] + p1[2] + p2[2] + p3[2]) * 0.25;
      // 2D cross product reveals which side of the ribbon faces the viewer!
      const cross = (p1[0] - p0[0]) * (p3[1] - p0[1]) - (p1[1] - p0[1]) * (p3[0] - p0[0]);
      quads.push({ pts: [p0, p1, p2, p3], depth, frontFace: cross >= 0 });
    }
    quads.sort((a, b) => b.depth - a.depth);

    for (const qd of quads) {
      ctx.beginPath();
      qd.pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1])));
      ctx.closePath();
      ctx.fillStyle = qd.frontFace
        ? isLight
          ? 'rgba(13, 97, 104, 0.80)'
          : 'rgba(100, 184, 190, 0.82)'
        : isLight
        ? 'rgba(180, 83, 9, 0.78)'
        : 'rgba(216, 166, 87, 0.84)';
      ctx.fill();
      ctx.strokeStyle = isLight ? 'rgba(23, 27, 32, 0.24)' : 'rgba(13, 16, 20, 0.45)';
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    // Tethered 3D rotating cube at x = +1.18
    const cubeRad = (angleDeg * Math.PI) / 180;
    const cubeM = rotX(cubeRad);
    const cubeCenter = [1.18, 0, 0];
    const cs = 0.35;
    const cVerts = [
      [-cs, -cs, -cs], [cs, -cs, -cs], [cs, cs, -cs], [-cs, cs, -cs],
      [-cs, -cs, cs],  [cs, -cs, cs],  [cs, cs, cs],  [-cs, cs, cs],
    ].map((v) => {
      const r = matVec3(cubeM, v);
      return [r[0] + cubeCenter[0], r[1] + cubeCenter[1], r[2] + cubeCenter[2]];
    });
    const cProj = cVerts.map(P);
    const cFaces = [
      { idx: [3, 2, 6, 7], highlight: true },  // +Y marker face
      { idx: [0, 1, 5, 4], highlight: false },
      { idx: [4, 5, 6, 7], highlight: false },
      { idx: [0, 3, 2, 1], highlight: false },
      { idx: [1, 2, 6, 5], highlight: false },
      { idx: [0, 4, 7, 3], highlight: false },
    ].map((f) => ({ ...f, depth: f.idx.reduce((a, k) => a + cProj[k][2], 0) / 4 }));
    cFaces.sort((a, b) => b.depth - a.depth);

    for (const f of cFaces) {
      ctx.beginPath();
      f.idx.forEach((k, idx) => (idx === 0 ? ctx.moveTo(cProj[k][0], cProj[k][1]) : ctx.lineTo(cProj[k][0], cProj[k][1])));
      ctx.closePath();
      ctx.fillStyle = f.highlight
        ? isLight
          ? 'rgba(180, 83, 9, 0.38)'
          : 'rgba(216, 166, 87, 0.42)'
        : isLight
        ? 'rgba(23, 27, 32, 0.08)'
        : 'rgba(234, 236, 239, 0.10)';
      ctx.fill();
      ctx.strokeStyle = f.highlight ? palette.orange : palette.axisBold;
      ctx.lineWidth = f.highlight ? 1.6 : 1.1;
      ctx.stroke();
    }

    const upStart = P(cubeCenter);
    const upEndLocal = matVec3(cubeM, [0, 0.68, 0]);
    draw3DArrow(
      ctx,
      upStart,
      P([cubeCenter[0] + upEndLocal[0], cubeCenter[1] + upEndLocal[1], cubeCenter[2] + upEndLocal[2]]),
      palette.orange,
      2.4
    );

    // --- PANEL 2: SU(2) Double-Cover Hemisphere Loop ---
    const sx = compact ? W * 0.5 : 598;
    const sy = compact ? 364 : 156;
    const sr = compact ? 66 : 84;

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SU(2) Double-Cover Loop', sx, compact ? 256 : 26);

    // Base S^3 great circle
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.stroke();

    // Swept arc from 0 to angleDeg/2 (remember: 360 deg = pi on SU(2), 720 deg = 2pi!)
    const halfSweep = (angleDeg * Math.PI) / 360;
    const isNeg = Math.cos(halfSweep) < 0;
    ctx.strokeStyle = isNeg ? palette.burgundy : palette.accent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, -Math.PI / 2, -Math.PI / 2 + halfSweep, false);
    ctx.stroke();

    // +I pole (top) and -I pole (bottom)
    const poleTop = [sx, sy - sr];
    const poleBot = [sx, sy + sr];
    ctx.fillStyle = palette.green;
    ctx.beginPath();
    ctx.arc(poleTop[0], poleTop[1], 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.burgundy;
    ctx.beginPath();
    ctx.arc(poleBot[0], poleBot[1], 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '600 11.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillStyle = palette.green;
    ctx.fillText('+I (0\u00b0, 720\u00b0)', sx, sy - sr - 12);
    ctx.fillStyle = palette.burgundy;
    ctx.fillText('\u2212I (360\u00b0)', sx, sy + sr + 18);

    // Active quaternion dot U(theta)
    const qx = sx + Math.sin(halfSweep) * sr;
    const qy = sy - Math.cos(halfSweep) * sr;

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(qx, qy);
    ctx.stroke();

    ctx.fillStyle = isNeg ? palette.burgundy : palette.accent;
    ctx.beginPath();
    ctx.arc(qx, qy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.bg;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Center readout inside SU(2) ring
    const signVal = Math.cos(halfSweep);
    ctx.fillStyle = palette.text;
    ctx.font = '600 13px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText(`${Math.round(angleDeg)}\u00b0`, sx, sy - 2);
    ctx.fillStyle = isNeg ? palette.burgundy : palette.green;
    ctx.font = '11.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText(`Re(U) = ${signVal >= 0 ? '+' : ''}${signVal.toFixed(2)}`, sx, sy + 16);

    updateStatus();
  }

  drawFn = draw;

  slider?.addEventListener('input', () => {
    angleDeg = parseFloat(slider.value) || 0;
    draw();
  });

  redrawOnTheme(draw);
  draw();
})();

// =========================================================================
// Toy C: Phase Sector U(1) vs Frame Sector SU(2) + EquationBridge
// =========================================================================

(() => {
  const canvas = document.getElementById('canvas-learn-sector');
  if (!canvas) return;

  const surface = createResponsiveCanvas(canvas, 740, 365, () => 592);
  const ctx = surface.ctx;
  if (!ctx) return;

  const btnPhase = document.getElementById('sector-phase');
  const btnFrame = document.getElementById('sector-frame');

  let mode = 'frame'; // 'phase' | 'frame'
  let simTime = 0;
  let focusedSym = null;

  // 9x9 lattice centered at (4,4)
  const L = 9;
  const mid = (L - 1) / 2;
  const sites = [];
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const dx = (x - mid) / mid;
      const dy = (y - mid) / mid;
      const r = Math.hypot(dx, dy);
      const phi = Math.atan2(dy, dx);
      sites.push({ x, y, dx, dy, r, phi });
    }
  }

  // Featured neighbor pair (i, j) near core for EquationBridge inspection
  const featI = 4 * L + 4; // center (4,4)
  const featJ = 4 * L + 5; // right neighbor (5,4)

  const liveStats = {
    HG: 0,
    Kij: 1.0,
    pairOverlap: 0.72,
    coreHopf: [0, 0, 1],
    pairAngleDeg: 28,
  };

  function normalizeSym(sym) {
    if (!sym) return null;
    if (sym === 'H_mother') return 'H_mother';
    if (sym === 'Kij' || sym === 'K_ij') return 'Kij';
    if (sym === 'ReTr') return 'ReTr';
    if (sym === 'U_i') return 'U_i';
    if (sym === 'U_j') return 'U_j';
    if (sym === 'R_ij') return 'R_ij';
    if (sym === 'n_hopf') return 'n_hopf';
    return null;
  }

  // Genuine SU(2) baby-Skyrmion field U(r, phi) -> Hopf map n(U) = U sigma_3 U^dagger in S^2
  function siteFrame(site, t) {
    const twist = 0.25 * Math.sin(t * 0.9);
    const phi = site.phi + twist;
    // Polar tilt alpha(r): 0 at core (North pole +z) -> pi at boundary (South pole -z)
    const alpha = Math.PI * Math.min(1, site.r * 0.88);
    // Unit quaternion U = cos(alpha/2) + sin(alpha/2)*( -sin(phi) i + cos(phi) j )
    const ca = Math.cos(alpha * 0.5);
    const sa = Math.sin(alpha * 0.5);
    const q = [ca, -sa * Math.sin(phi), sa * Math.cos(phi), 0];
    // Hopf vector n = U sigma_3 U^dagger = (sin(alpha)cos(phi), sin(alpha)sin(phi), cos(alpha))
    const n = [Math.sin(alpha) * Math.cos(phi), Math.sin(alpha) * Math.sin(phi), Math.cos(alpha)];
    // Planar U(1) phase vortex angle
    const theta = site.phi + t * 0.65;
    return { q, n, theta, alpha };
  }

  function syncButtons() {
    btnPhase?.classList.toggle('primary', mode === 'phase');
    btnFrame?.classList.toggle('primary', mode === 'frame');
  }
  btnPhase?.addEventListener('click', () => {
    mode = 'phase';
    syncButtons();
    draw(false);
  });
  btnFrame?.addEventListener('click', () => {
    mode = 'frame';
    syncButtons();
    draw(false);
  });
  syncButtons();

  function draw(advance = true) {
    if (advance) simTime += 0.025;
    const { w: W, h: H, compact } = surface.begin();
    const isLight = getTheme() === 'light';

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    const states = sites.map((s) => siteFrame(s, simTime));

    // Compute exact Mother Primitive energy H_G = -sum K_ij ReTr(U_i^dagger R_ij U_j)
    let energySum = 0;
    let linkCount = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const nbs = [];
        if (x + 1 < L) nbs.push(y * L + (x + 1));
        if (y + 1 < L) nbs.push((y + 1) * L + x);
        for (const j of nbs) {
          let overlap;
          if (mode === 'phase') {
            overlap = Math.cos(states[j].theta - states[i].theta);
          } else {
            const qi = states[i].q;
            const qj = states[j].q;
            // For SU(2) normalized: (1/2) ReTr(U_i^dagger U_j) = q_i . q_j
            overlap = 2 * (qi[0] * qj[0] + qi[1] * qj[1] + qi[2] * qj[2] + qi[3] * qj[3]);
          }
          energySum -= liveStats.Kij * overlap;
          linkCount++;
        }
      }
    }
    liveStats.HG = energySum / Math.max(1, linkCount);

    // Pair stats for (featI, featJ)
    if (mode === 'phase') {
      const d = states[featJ].theta - states[featI].theta;
      liveStats.pairOverlap = Math.cos(d);
      liveStats.pairAngleDeg = (Math.abs(((d + Math.PI) % (2 * Math.PI)) - Math.PI) * 180) / Math.PI;
    } else {
      const qi = states[featI].q;
      const qj = states[featJ].q;
      const dot = Math.max(-1, Math.min(1, qi[0] * qj[0] + qi[1] * qj[1] + qi[2] * qj[2] + qi[3] * qj[3]));
      liveStats.pairOverlap = 2 * dot;
      liveStats.pairAngleDeg = (2 * Math.acos(Math.abs(dot)) * 180) / Math.PI;
    }
    liveStats.coreHopf = states[featI].n;

    // Divider
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (compact) {
      ctx.moveTo(14, 314);
      ctx.lineTo(W - 14, 314);
    } else {
      ctx.moveTo(426, 20);
      ctx.lineTo(426, H - 20);
    }
    ctx.stroke();

    // --- PANEL 1: 9x9 Lattice Field ---
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      mode === 'phase'
        ? (compact ? 'Phase Sector U(1): Planar +1 Vortex' : 'Phase Sector U(1): Planar +1 Vortex (1D Angles)')
        : (compact ? 'Frame Sector SU(2): 3D Skyrmion' : 'Frame Sector SU(2): 3D Skyrmion Texture'),
      compact ? 14 : 20,
      compact ? 22 : 26
    );

    const cell = compact ? Math.min(31, Math.floor((W - 52) / (L - 1))) : 35;
    const gridX0 = compact ? (W - (L - 1) * cell) * 0.5 : 48;
    const gridY0 = compact ? 48 : 56;
    const posOf = (idx) => {
      const s = sites[idx];
      return [gridX0 + s.x * cell, gridY0 + s.y * cell];
    };

    // Lattice coupling bonds (highlight on Kij or R_ij)
    const hlLinks = focusedSym === 'Kij' || focusedSym === 'R_ij' || focusedSym === 'H_mother';
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const p0 = posOf(i);
        const nbs = [];
        if (x + 1 < L) nbs.push(y * L + (x + 1));
        if (y + 1 < L) nbs.push((y + 1) * L + x);
        for (const j of nbs) {
          const p1 = posOf(j);
          const isFeatLink = (i === featI && j === featJ) || (i === featJ && j === featI);
          ctx.strokeStyle = isFeatLink && (focusedSym === 'R_ij' || focusedSym === 'ReTr')
            ? palette.orange
            : hlLinks
            ? palette.accent
            : palette.grid;
          ctx.lineWidth = isFeatLink && (focusedSym === 'R_ij' || focusedSym === 'ReTr') ? 3.0 : hlLinks ? 1.3 : 0.9;
          ctx.beginPath();
          ctx.moveTo(p0[0], p0[1]);
          ctx.lineTo(p1[0], p1[1]);
          ctx.stroke();
        }
      }
    }

    // Draw site arrows / Hopf vectors
    for (let i = 0; i < sites.length; i++) {
      const [px, py] = posOf(i);
      const st = states[i];

      if (mode === 'phase') {
        const isCore = i === featI;
        if (isCore) {
          ctx.fillStyle = isLight ? 'rgba(87, 69, 163, 0.18)' : 'rgba(169, 156, 224, 0.24)';
          ctx.beginPath();
          ctx.arc(px, py, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = palette.vortex;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = palette.vortex;
          ctx.font = '600 11px "SF Mono", "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('+1', px, py + 4);
        } else {
          const col = phaseColor(st.theta, isLight, 1);
          const len = 11.5;
          draw3DArrow(
            ctx,
            [px - Math.cos(st.theta) * 4, py - Math.sin(st.theta) * 4],
            [px + Math.cos(st.theta) * len, py + Math.sin(st.theta) * len],
            col,
            2.0
          );
        }
      } else {
        // Frame Sector SU(2): visualize Hopf vector n = (nx, ny, nz) in S^2
        // Color smoothly maps nz: +1 (North pole core) -> geodesic teal; 0 (equator) -> brass; -1 (South pole) -> violet/rose
        const [nx, ny, nz] = st.n;
        const col = nz > 0.35
          ? palette.blue
          : nz > -0.35
          ? palette.orange
          : palette.purple;

        // Subtle circular pad showing out-of-plane nz component
        const padR = 5.5 + 5.0 * Math.abs(nz);
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.20 + 0.25 * Math.abs(nz);
        ctx.beginPath();
        ctx.arc(px, py, padR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        const inPlane = Math.hypot(nx, ny);
        if (inPlane > 0.14) {
          const len = 12.5 * inPlane;
          draw3DArrow(
            ctx,
            [px - nx * 3.5, py - ny * 3.5],
            [px + (nx / inPlane) * len, py + (ny / inPlane) * len],
            col,
            2.0
          );
        } else if (nz >= 0) {
          // Pointing out of page (+z): dot in circle
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(px, py, 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Pointing into page (-z): crisp cross in circle
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(px, py, 5.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(px - 3, py - 3);
          ctx.lineTo(px + 3, py + 3);
          ctx.moveTo(px + 3, py - 3);
          ctx.lineTo(px - 3, py + 3);
          ctx.stroke();
        }
      }
    }

    // EquationBridge highlights directly on lattice sites U_i, U_j, R_ij, n(U_0) with real typographic subscripts
    const pI = posOf(featI);
    const pJ = posOf(featJ);
    if (focusedSym === 'U_i' || focusedSym === 'ReTr' || focusedSym === 'n_hopf') {
      ctx.strokeStyle = focusedSym === 'n_hopf' ? palette.blue : palette.orange;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pI[0], pI[1], 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = focusedSym === 'n_hopf' ? palette.blue : palette.orange;
      ctx.font = '600 11px "SF Mono", "IBM Plex Mono", monospace';
      drawMathRuns(
        ctx,
        focusedSym === 'n_hopf' ? ['n(', { base: 'U', sub: '0' }, ')'] : [{ base: 'U', sub: 'i' }],
        pI[0],
        pI[1] - 20,
        'center'
      );
    }
    if (focusedSym === 'U_j' || focusedSym === 'ReTr') {
      ctx.strokeStyle = palette.green;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(pJ[0], pJ[1], 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = palette.green;
      ctx.font = '600 11px "SF Mono", "IBM Plex Mono", monospace';
      drawMathRuns(ctx, [{ base: 'U', sub: 'j' }], pJ[0], pJ[1] - 20, 'center');
    }

    // --- PANEL 2: Target Manifold (S^1 circle vs S^2 sphere) + Live HG ---
    const rx = compact ? W * 0.5 : 584;
    const ry = compact ? 422 : 148;
    const rad = compact ? 58 : 82;

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      mode === 'phase' ? 'Target Space: Circle S\u00b9 (U(1))' : '3D Direction Sphere S\u00b2 (SU(2))',
      rx,
      compact ? 336 : 26
    );

    if (mode === 'phase') {
      ctx.strokeStyle = palette.axisBold;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < sites.length; i += 2) {
        const th = states[i].theta;
        const bx = rx + Math.cos(th) * rad;
        const by = ry + Math.sin(th) * rad;
        ctx.fillStyle = phaseColor(th, isLight, 0.85);
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = palette.textFaint;
      ctx.font = '11.5px "SF Mono", "IBM Plex Mono", monospace';
      drawMathRuns(ctx, ['Winding ', { base: '\u03c0', sub: '1' }, '(S\u00b9) = \u2124'], rx, ry + 4, 'center');
    } else {
      // 3D Hopf Sphere S^2 showing coverage from North Pole to South Pole
      const hlHopf = focusedSym === 'n_hopf';
      ctx.strokeStyle = hlHopf ? palette.blue : palette.axisBold;
      ctx.lineWidth = hlHopf ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.stroke();

      // Equator ellipse
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rad, rad * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Plot projected Hopf vectors n(Ui) covering the whole sphere!
      const sYaw = simTime * 0.35;
      const sPitch = 0.38;
      for (let i = 0; i < sites.length; i++) {
        const [nx, ny, nz] = states[i].n;
        // Map (nx, nz, ny) so +nz is North Pole (up)
        const p = projectIso([nx, nz, ny], sYaw, sPitch, 4.2, rad * 3.85, rx, ry);
        const col = nz > 0.35 ? palette.blue : nz > -0.35 ? palette.orange : palette.purple;
        const front = p[2] < 4.35;
        ctx.fillStyle = col;
        ctx.globalAlpha = front ? 0.92 : 0.32;
        ctx.beginPath();
        ctx.arc(p[0], p[1], front ? 3.5 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = palette.blue;
      ctx.font = '600 11px "SF Mono", "IBM Plex Mono", monospace';
      ctx.fillText('North (+z core)', rx, ry - rad - 10);
      ctx.fillStyle = palette.purple;
      ctx.fillText('South (\u2212z edge)', rx, ry + rad + 16);
    }

    // Compact live Mother Primitive Energy readout box
    const boxX = compact ? 14 : 448;
    const boxY = compact ? 506 : 266;
    const boxW = compact ? W - 28 : 272;
    const boxH = compact ? 72 : 76;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = focusedSym === 'H_mother' ? palette.orange : palette.rule;
    ctx.lineWidth = focusedSym === 'H_mother' ? 1.8 : 1;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 11.5px "SF Mono", "IBM Plex Mono", monospace';
    drawMathRuns(
      ctx,
      ['Mother Energy ', { base: 'H', sub: 'G' }, ` / bond = ${liveStats.HG.toFixed(3)}`],
      boxX + 12,
      boxY + 23,
      'left'
    );
    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", "IBM Plex Mono", monospace';
    ctx.fillText(
      mode === 'phase'
        ? 'Dimension d = 1 \u00b7 Commuting U(1)'
        : 'Dimension d = 2 \u00b7 Non-commuting SU(2)',
      boxX + 12,
      boxY + 44
    );
    ctx.fillStyle = palette.accent;
    ctx.fillText(
      `Pair overlap ReTr = ${liveStats.pairOverlap.toFixed(3)} (\u0394 = ${liveStats.pairAngleDeg.toFixed(0)}\u00b0)`,
      boxX + 12,
      boxY + 63
    );
  }

  wireEquationBridge('eq-learn-mother-frame', {
    onFocus(sym) {
      focusedSym = normalizeSym(sym);
      draw(false);
    },
    getLiveValue(sym) {
      const k = normalizeSym(sym);
      if (k === 'H_mother') return `Live: Energy / bond = ${liveStats.HG.toFixed(3)}`;
      if (k === 'Kij') return `Live: Coupling = ${liveStats.Kij.toFixed(2)} (uniform lattice)`;
      if (k === 'ReTr') return `Live: Pair overlap = ${liveStats.pairOverlap.toFixed(3)}`;
      if (k === 'U_i') return mode === 'phase' ? 'Live: Core site \u2208 U(1)' : 'Live: Core frame \u2208 SU(2)';
      if (k === 'U_j') return mode === 'phase' ? 'Live: Neighbor site \u2208 U(1)' : 'Live: Neighbor frame \u2208 SU(2)';
      if (k === 'R_ij') return `Live: Link angle \u0394 = ${liveStats.pairAngleDeg.toFixed(1)}\u00b0`;
      if (k === 'n_hopf') {
        const [nx, ny, nz] = liveStats.coreHopf;
        return `Live: Core direction n = (${nx.toFixed(2)}, ${ny.toFixed(2)}, ${nz.toFixed(2)})`;
      }
      return null;
    },
  });

  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
})();
