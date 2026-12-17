/**
 * paper_visuals.js — Paper visualizations for the archive and individual papers
 *
 * Hydrates every `canvas[data-paper-visual="<slug>"]` (`data-variant="card"` or `"hero"`)
 * across `/papers/` and all individual `/papers/<slug>/` pages.
 * Pure analytical math & coupled-oscillator geometry. Zero external CDNs.
 * Crisp DPR-scaled rendering in Dark Observatory (#090C10) & Light Archival Paper (#FAF8F3).
 * Strictly pauses offscreen via runWhenVisible(); subtle pointer orbit/interaction in hero mode.
 */

import { loadSentences } from './sentence-field.js';
import {
  palette,
  getTheme,
  runWhenVisible,
  redrawOnTheme,
  phaseColor,
} from './common.js';

function wellBg(isLight) {
  return isLight ? '#FAF8F3' : '#090C10';
}

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function rot3(v, yaw, pitch) {
  const [x, y, z] = v;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = cy * x + sy * z;
  const z1 = -sy * x + cy * z;
  const y2 = cp * y - sp * z1;
  const z2 = sp * y + cp * z1;
  return [x1, y2, z2];
}

function proj3(v, yaw, pitch, dist, focal, cx, cy) {
  const r = rot3(v, yaw, pitch);
  const z = r[2] + dist;
  const s = focal / Math.max(0.35, z);
  return [cx + r[0] * s, cy - r[1] * s, z, s];
}

function axisAngleMat(axis, angle) {
  const len = Math.hypot(axis[0], axis[1], axis[2]) || 1;
  const x = axis[0] / len, y = axis[1] / len, z = axis[2] / len;
  const c = Math.cos(angle), s = Math.sin(angle), t = 1 - c;
  return [
    [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
  ];
}

function matVec3(M, v) {
  return [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
  ];
}

function drawSphereWire(ctx, P) {
  ctx.strokeStyle = palette.grid;
  ctx.lineWidth = 0.85;
  for (const fn of [
    (a) => [Math.cos(a), 0, Math.sin(a)],
    (a) => [Math.cos(a), Math.sin(a), 0],
    (a) => [0, Math.cos(a), Math.sin(a)],
  ]) {
    ctx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const pt = P(fn((k / 40) * Math.PI * 2));
      if (k === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    }
    ctx.stroke();
  }
}

function drawArrow(ctx, x0, y0, x1, y1, color, width = 1.9, head = 6.5) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();

  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 3) return;
  const ux = dx / len;
  const uy = dy / len;
  const h = Math.min(head, len * 0.45);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * h - uy * h * 0.48, y1 - uy * h + ux * h * 0.48);
  ctx.lineTo(x1 - ux * h + uy * h * 0.48, y1 - uy * h - ux * h * 0.48);
  ctx.closePath();
  ctx.fill();
}

function drawHeroTag(ctx, w, h, leftText, rightText) {
  ctx.font = '600 10px "SF Mono", "IBM Plex Mono", monospace';
  if (leftText) {
    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textFaint;
    ctx.fillText(leftText, 16, 20);
  }
  if (rightText) {
    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accent;
    ctx.fillText(rightText, w - 16, h - 12);
  }
}

function mountPaperCanvas(canvas, factory, playback) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isHero = canvas.dataset.variant === 'hero';
  const fallbackW = isHero ? 880 : 380;
  const fallbackH = isHero ? 280 : 156;
  let cssW = fallbackW;
  let cssH = fallbackH;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let sizeDirty = true;
  let animation;
  function resize() {
    sizeDirty = true;
    if (!animation && !canvas.closest('[hidden]')) frame(false);
  }

  const pointer = { active: false, nx: 0.5, ny: 0.5, smoothX: 0, smoothY: 0 };
  if (isHero) {
    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.nx = (e.clientX - rect.left) / rect.width;
      pointer.ny = (e.clientY - rect.top) / rect.height;
      pointer.active = true;
    });
    canvas.addEventListener('pointerleave', () => {
      pointer.active = false;
    });
  }

  function syncSize() {
    if (!sizeDirty && canvas.width > 0 && canvas.height > 0) return { w: cssW, h: cssH };
    sizeDirty = false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = rect.width >= 40 ? Math.round(rect.width) : (canvas.clientWidth || fallbackW);
    const h = isHero
      ? (w < 560 ? 210 : Math.round(Math.max(220, Math.min(280, rect.height >= 80 ? rect.height : 280))))
      : (rect.height >= 40 ? Math.round(rect.height) : (canvas.clientHeight || fallbackH));
    cssW = Math.max(40, w);
    cssH = Math.max(40, h);
    const tw = Math.round(cssW * dpr);
    const th = Math.round(cssH * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    return { w: cssW, h: cssH };
  }

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver((entries) => {
      const e = entries[0];
      const nextW = e ? Math.round(e.contentRect.width) : 0;
      const nextH = e ? Math.round(e.contentRect.height) : 0;
      if (Math.abs(nextW - cssW) > 1 || (!isHero && Math.abs(nextH - cssH) > 1)) resize();
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }

  const renderFn = factory(isHero, pointer);

  function frame(advance) {
    if (advance) {
      const tx = pointer.active ? (pointer.nx - 0.5) * 1.1 : 0;
      const ty = pointer.active ? (pointer.ny - 0.5) * 0.7 : 0;
      pointer.smoothX += (tx - pointer.smoothX) * 0.08;
      pointer.smoothY += (ty - pointer.smoothY) * 0.08;
    }
    const { w, h } = syncSize();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderFn(ctx, w, h, advance);
    ctx.restore();
  }

  // A paused thumbnail needs one still at the new size or in the new
  // palette. Don't keep a frame loop alive merely to show a static image.
  redrawOnTheme(() => { if (!animation) frame(false); });
  playback(paused => {
    if (paused) {
      animation?.stop();
      animation = null;
      frame(false);
    } else if (!animation) {
      animation = runWhenVisible(canvas, () => frame(true));
    }
  });
}

// =========================================================================
// 1. Paper 00: platonic-rotation — Two 3D Constellations Snapping via Q*
// =========================================================================

function makePlatonicRotation(isHero, pointer) {
  const rng = makeRng(1001);
  const centers = [[0.78, 0.48, 0.40], [-0.74, 0.54, 0.40], [0.08, -0.82, 0.56]];
  const ptsA = [];
  const groups = [];
  const perGroup = isHero ? 8 : 5;
  for (let g = 0; g < 3; g++) {
    for (let k = 0; k < perGroup; k++) {
      const v = [
        centers[g][0] + (rng() - 0.5) * 0.52,
        centers[g][1] + (rng() - 0.5) * 0.52,
        centers[g][2] + (rng() - 0.5) * 0.52,
      ];
      const l = Math.hypot(...v) || 1;
      ptsA.push([v[0] / l, v[1] / l, v[2] / l]);
      groups.push(g);
    }
  }
  const axis = [0.46, 0.80, -0.38];
  const maxAng = 1.75;
  let t = 0;

  return (ctx, w, h, advance) => {
    if (advance) t += 0.017;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const wave = 0.5 - 0.5 * Math.cos(t);
    const snap = Math.max(0, Math.min(1, (wave - 0.14) / 0.72));
    const s = snap * snap * (3 - 2 * snap);
    const R = axisAngleMat(axis, maxAng * (1 - s));

    const cx = w * 0.5;
    const cy = h * 0.52;
    const rad = Math.min(w * 0.34, h * 0.41);
    const yaw = t * 0.34 + pointer.smoothX;
    const pitch = 0.28 + pointer.smoothY * 0.7;
    const P = (v) => proj3(v, yaw, pitch, 3.6, rad * 3.4, cx, cy);

    drawSphereWire(ctx, P);

    const cols = [palette.blue, palette.orange, palette.green];
    const items = ptsA.map((a, i) => {
      const b = matVec3(R, a);
      const pa = P(a);
      const pb = P(b);
      return { pa, pb, col: cols[groups[i]], depth: (pa[2] + pb[2]) * 0.5 };
    });
    items.sort((u, v) => v.depth - u.depth);

    for (const it of items) {
      const front = Math.max(0.24, Math.min(1, (4.4 - it.depth) / 1.8));
      ctx.strokeStyle = s > 0.65 ? palette.orange : palette.axis;
      ctx.globalAlpha = (0.28 + 0.50 * s) * front;
      ctx.lineWidth = isHero ? 1.35 : 1.05;
      ctx.beginPath();
      ctx.moveTo(it.pa[0], it.pa[1]);
      ctx.lineTo(it.pb[0], it.pb[1]);
      ctx.stroke();

      ctx.globalAlpha = 0.45 + 0.55 * front;
      ctx.fillStyle = it.col;
      ctx.beginPath();
      ctx.arc(it.pa[0], it.pa[1], isHero ? 4.4 : 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = palette.text;
      ctx.lineWidth = isHero ? 1.5 : 1.25;
      ctx.beginPath();
      ctx.arc(it.pb[0], it.pb[1], isHero ? 5.4 : 4.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (isHero) {
      drawHeroTag(ctx, w, h, 'ORTHOGONAL PROCRUSTES · Q* \u2208 O(D)', `Geodesic snap: ${Math.round(s * 100)}%`);
    }
  };
}

// =========================================================================
// 2. Paper 01: zero-nn-platonic-manifold — Convex Nematic Lohe Flow on S^2
// =========================================================================

function makeZeroNNManifold(isHero, pointer) {
  const rng = makeRng(1002);
  const N = isHero ? 42 : 28;
  // Seed random directions on S^2 + their antipodal equilibrium targets on an invariant 3-frame
  const vecs = Array.from({ length: N }, (_, i) => {
    const z = rng() * 2 - 1;
    const phi = rng() * Math.PI * 2;
    const r = Math.sqrt(Math.max(0, 1 - z * z));
    return [r * Math.cos(phi), z, r * Math.sin(phi)];
  });
  // Exact 3-cluster balanced nematic equilibrium on the equator/octahedron
  const poles = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
  ];
  let t = 0;

  return (ctx, w, h, advance) => {
    if (advance) t += 0.018;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    // Smooth periodic relaxation onto the invariant nematic frame & gentle re-scattering
    const relax = 0.5 - 0.5 * Math.cos(t * 0.9);
    const e = relax * relax * (3 - 2 * relax);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const rad = Math.min(w * 0.34, h * 0.41);
    const yaw = t * 0.32 + pointer.smoothX;
    const pitch = 0.32 + pointer.smoothY * 0.7;
    const P = (v) => proj3(v, yaw, pitch, 3.6, rad * 3.4, cx, cy);

    drawSphereWire(ctx, P);

    // Draw antipodal nematic equilibrium axes softly
    const o = P([0, 0, 0]);
    for (let k = 0; k < 3; k++) {
      const a = P(poles[k * 2]);
      const b = P(poles[k * 2 + 1]);
      ctx.strokeStyle = k === 0 ? palette.accent : k === 1 ? palette.brass : palette.purple;
      ctx.globalAlpha = 0.25 + 0.35 * e;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Interpolate each unit vector along the spherical geodesic toward its nearest nematic axis
    const pts = [];
    for (let i = 0; i < N; i++) {
      const v0 = vecs[i];
      const target = poles[i % 6];
      const cur = [
        v0[0] * (1 - e * 0.78) + target[0] * (e * 0.78),
        v0[1] * (1 - e * 0.78) + target[1] * (e * 0.78),
        v0[2] * (1 - e * 0.78) + target[2] * (e * 0.78),
      ];
      const l = Math.hypot(...cur) || 1;
      const u = [cur[0] / l, cur[1] / l, cur[2] / l];
      const p0 = P(v0);
      const pu = P(u);
      pts.push({ p0, pu, group: Math.floor((i % 6) / 2), depth: pu[2] });
    }
    pts.sort((a, b) => b.depth - a.depth);

    const cols = [palette.accent, palette.brass, palette.purple];
    for (const pt of pts) {
      const front = Math.max(0.24, Math.min(1, (4.4 - pt.depth) / 1.8));
      const col = cols[pt.group];
      // Flow trace from initial scattered position onto nematic cluster
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.25 * front;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(pt.p0[0], pt.p0[1]);
      ctx.lineTo(pt.pu[0], pt.pu[1]);
      ctx.stroke();

      ctx.globalAlpha = 0.42 + 0.58 * front;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pt.pu[0], pt.pu[1], isHero ? 3.8 : 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (isHero) {
      drawHeroTag(ctx, w, h, 'NEMATIC LOHE FLOW ON S^(D-1)', `Anti-collapse equilibrium: ${Math.round(e * 100)}%`);
    }
  };
}

// =========================================================================
// 3. Paper 02: 3d-molecular-resonance — 3D Molecular Graph + Debye Shells
// =========================================================================

function makeMolecularResonance(isHero, pointer) {
  // Fused bicyclic aromatic-like 3D molecular scaffold (14 atoms + covalent bonds)
  const atoms = [
    [-0.70,  0.00,  0.08, 0], [-0.35,  0.58, -0.06, 0], [ 0.35,  0.58,  0.08, 0],
    [ 0.70,  0.00, -0.06, 0], [ 0.35, -0.58,  0.06, 0], [-0.35, -0.58, -0.08, 0],
    [ 1.32,  0.34,  0.18, 1], [ 1.32, -0.34, -0.18, 1],
    [-1.28,  0.22,  0.32, 2], [-0.55,  1.06, -0.26, 2], [ 0.55,  1.06,  0.28, 1],
    [-0.55, -1.06, -0.28, 2], [ 0.55, -1.06,  0.26, 2], [ 1.82,  0.00,  0.00, 1],
  ];
  const bonds = [
    [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0],
    [3, 6], [3, 7], [6, 13], [7, 13],
    [0, 8], [1, 9], [2, 10], [5, 11], [4, 12],
  ];
  let t = 0;

  return (ctx, w, h, advance) => {
    if (advance) t += 0.015;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const maxR = Math.min(w * 0.44, h * 0.46);

    // Concentric harmonic Debye scattering shells P_rho(k) rippling gently outward
    const shells = isHero ? 7 : 5;
    for (let k = 0; k < shells; k++) {
      const frac = ((k / shells) + (t * 0.08)) % 1;
      const r = 18 + frac * (maxR * 1.15);
      const fade = Math.sin(frac * Math.PI);
      ctx.strokeStyle = k % 2 === 0 ? palette.accent : palette.brass;
      ctx.globalAlpha = fade * (isLight ? 0.30 : 0.34);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const focal = Math.min(w * 0.65, h * 1.55);
    const yaw = t * 0.55 + pointer.smoothX;
    const pitch = 0.34 + pointer.smoothY * 0.7;
    const proj = atoms.map((a) => proj3([a[0], a[1], a[2]], yaw, pitch, 4.2, focal, cx, cy));

    // Depth-sorted covalent bonds
    const sortedBonds = bonds.map(([a, b]) => ({ a, b, depth: (proj[a][2] + proj[b][2]) * 0.5 }));
    sortedBonds.sort((u, v) => v.depth - u.depth);
    for (const bd of sortedBonds) {
      const pa = proj[bd.a];
      const pb = proj[bd.b];
      const front = Math.max(0.28, Math.min(1, (5.2 - bd.depth) / 2.0));
      ctx.strokeStyle = palette.textSoft;
      ctx.globalAlpha = 0.35 + 0.60 * front;
      ctx.lineWidth = (isHero ? 2.2 : 1.7) * front + 0.5;
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Depth-sorted atomic resonance nodes
    const atomCols = [palette.accent, palette.orange, palette.purple];
    const order = atoms.map((a, i) => ({ type: a[3], p: proj[i] }));
    order.sort((u, v) => v.p[2] - u.p[2]);
    for (const at of order) {
      const front = Math.max(0.30, Math.min(1, (5.2 - at.p[2]) / 2.0));
      const col = atomCols[at.type];
      const rad = (at.type === 0 ? 5.2 : at.type === 1 ? 4.4 : 3.2) * (isHero ? 1.12 : 0.88);
      if (!isLight) {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.24 * front;
        ctx.beginPath();
        ctx.arc(at.p[0], at.p[1], rad * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.45 + 0.55 * front;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(at.p[0], at.p[1], rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (isHero) {
      drawHeroTag(ctx, w, h, 'E(3)-INVARIANT DEBYE SHELLS · R3D', 'Zero-NN Molecular Resonance');
    }
  };
}

// =========================================================================
// 4. Paper 03: living-platonic-dynamics — D-Optimal Anchor Expansion on S^2
// =========================================================================

function makeLivingPlatonicDynamics(isHero, pointer) {
  // 18 Fibonacci-optimal anchor nodes expanding from a cramped patch to maximal sphere coverage
  const N = isHero ? 24 : 16;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const optimal = [];
  const cramped = [];
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = golden * i;
    optimal.push([Math.cos(phi) * r, y, Math.sin(phi) * r]);
    // Cramped initial cluster near (+0.6, +0.5, +0.6)
    const cx = 0.65 + Math.cos(phi) * r * 0.26;
    const cy = 0.50 + y * 0.26;
    const cz = 0.55 + Math.sin(phi) * r * 0.26;
    const cl = Math.hypot(cx, cy, cz) || 1;
    cramped.push([cx / cl, cy / cl, cz / cl]);
  }
  let t = 0;

  return (ctx, w, h, advance) => {
    if (advance) t += 0.016;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    // Smooth expansion cycle: cramped -> D-optimal full-sphere anchor design
    const wave = 0.5 - 0.5 * Math.cos(t * 0.85);
    const exp = Math.min(1, Math.max(0, (wave - 0.08) / 0.78));
    const s = exp * exp * (3 - 2 * exp);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const rad = Math.min(w * 0.34, h * 0.41);
    const yaw = t * 0.36 + pointer.smoothX;
    const pitch = 0.26 + pointer.smoothY * 0.7;
    const P = (v) => proj3(v, yaw, pitch, 3.6, rad * 3.4, cx, cy);

    drawSphereWire(ctx, P);

    const curPts = [];
    for (let i = 0; i < N; i++) {
      // First 4 anchors stay locked as zero-drift reference anchors!
      const isRef = i < 4;
      const u = isRef ? 1.0 : s;
      const v = [
        cramped[i][0] * (1 - u) + optimal[i][0] * u,
        cramped[i][1] * (1 - u) + optimal[i][1] * u,
        cramped[i][2] * (1 - u) + optimal[i][2] * u,
      ];
      const l = Math.hypot(...v) || 1;
      const unit = [v[0] / l, v[1] / l, v[2] / l];
      curPts.push({ unit, p: P(unit), isRef });
    }

    // Subtle geodesic neighbor links forming a clean D-optimal triangulation as points expand
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dot =
          curPts[i].unit[0] * curPts[j].unit[0] +
          curPts[i].unit[1] * curPts[j].unit[1] +
          curPts[i].unit[2] * curPts[j].unit[2];
        if (dot > 0.52) {
          const front = Math.max(0.22, Math.min(1, (4.4 - (curPts[i].p[2] + curPts[j].p[2]) * 0.5) / 1.8));
          ctx.strokeStyle = palette.accent;
          ctx.globalAlpha = ((dot - 0.52) / 0.48) * 0.42 * front;
          ctx.lineWidth = 1.0;
          ctx.beginPath();
          ctx.moveTo(curPts[i].p[0], curPts[i].p[1]);
          ctx.lineTo(curPts[j].p[0], curPts[j].p[1]);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    curPts.sort((a, b) => b.p[2] - a.p[2]);
    for (const pt of curPts) {
      const front = Math.max(0.26, Math.min(1, (4.4 - pt.p[2]) / 1.8));
      const col = pt.isRef ? palette.orange : palette.accent;
      ctx.globalAlpha = 0.42 + 0.58 * front;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pt.p[0], pt.p[1], pt.isRef ? (isHero ? 5.0 : 3.8) : (isHero ? 3.5 : 2.8), 0, Math.PI * 2);
      ctx.fill();
      if (pt.isRef) {
        ctx.strokeStyle = palette.orange;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(pt.p[0], pt.p[1], isHero ? 8.5 : 6.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    if (isHero) {
      drawHeroTag(ctx, w, h, 'D-OPTIMAL ACTIVE ANCHORS · ZERO DRIFT', `Sphere dispersion: ${Math.round(s * 100)}%`);
    }
  };
}

// =========================================================================
// 5. Paper 04: coherence-capital-gauge-atlas — Base + Fiber Dual-Layer Sphere
// =========================================================================

function makeCoherenceGaugeAtlas(isHero, pointer) {
  let t = 0;
  return (ctx, w, h, advance) => {
    if (advance) t += 0.020;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const rad = Math.min(w * 0.33, h * 0.40);
    const yaw = t * 0.35 + pointer.smoothX;
    const pitch = 0.30 + pointer.smoothY * 0.7;
    const P = (v) => proj3(v, yaw, pitch, 3.6, rad * 3.4, cx, cy);

    // Base semantic sphere S^2
    drawSphereWire(ctx, P);

    // Outer golden scale-invariant C_p(Z) horizon ring
    ctx.strokeStyle = palette.brass;
    ctx.globalAlpha = isLight ? 0.55 : 0.48;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    for (let k = 0; k <= 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      const pt = P([Math.cos(a) * 1.24, Math.sin(a) * 0.24, Math.sin(a) * 1.24]);
      if (k === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Two non-commuting fiber loops on the sphere (R_A R_B in teal vs R_B R_A in warm orange)
    const R_A = axisAngleMat([1, 0.2, 0], 1.15);
    const R_B = axisAngleMat([0, 0.2, 1], 1.15);
    const start = [0, 1, 0];

    const traceLoop = (ax1, ax2, col) => {
      const pts = [];
      for (let k = 0; k <= 18; k++) {
        pts.push(matVec3(axisAngleMat(ax1, (k / 18) * 1.15), start));
      }
      const mid = pts[pts.length - 1];
      for (let k = 1; k <= 18; k++) {
        pts.push(matVec3(axisAngleMat(ax2, (k / 18) * 1.15), mid));
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = isHero ? 2.6 : 2.0;
      ctx.beginPath();
      pts.forEach((v, idx) => {
        const pt = P(v);
        if (idx === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      });
      ctx.stroke();
      const endPt = P(pts[pts.length - 1]);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(endPt[0], endPt[1], isHero ? 5.2 : 4.0, 0, Math.PI * 2);
      ctx.fill();
      return endPt;
    };

    const end1 = traceLoop([1, 0.2, 0], [0, 0.2, 1], palette.accent);
    const end2 = traceLoop([0, 0.2, 1], [1, 0.2, 0], palette.orange);

    // Holonomy separation chord between the two non-commuting endpoints
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = palette.purple;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(end1[0], end1[1]);
    ctx.lineTo(end2[0], end2[1]);
    ctx.stroke();
    ctx.restore();

    // Animated fiber spark gliding around the C_p horizon ring
    const spA = t * 1.1;
    const sp = P([Math.cos(spA) * 1.24, Math.sin(spA) * 0.24, Math.sin(spA) * 1.24]);
    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(sp[0], sp[1], 3.8, 0, Math.PI * 2);
    ctx.fill();

    if (isHero) {
      drawHeroTag(ctx, w, h, 'BASE \u2295 FIBER GAUGE ATLAS · C_p(Z)', 'R_A R_B \u2260 R_B R_A');
    }
  };
}

// =========================================================================
// 6. Paper 05: geometric-extraction-gauge-capital — 3 Donor Frames Pooling Into Core
// =========================================================================

function makeGeometricExtraction(isHero, pointer) {
  let t = 0;
  return (ctx, w, h, advance) => {
    if (advance) t += 0.024;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const orbitRx = Math.min(w * 0.34, isHero ? 260 : 122);
    const orbitRy = Math.min(h * 0.32, isHero ? 84 : 46);
    const cols = [palette.brass, palette.accent, palette.purple];

    // Three colored donor coordinate frames orbiting symmetrically
    const donors = [0, 1, 2].map((k) => {
      const a = (k / 3) * Math.PI * 2 + t * 0.25 + pointer.smoothX * 0.6;
      return {
        x: cx + Math.cos(a) * orbitRx,
        y: cy + Math.sin(a) * orbitRy,
        col: cols[k],
        ang: a,
      };
    });

    // Outer subtle ellipse track
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, orbitRx, orbitRy, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Constructive phase streams pooling from all 3 donor frames into ONE invariant core
    for (let k = 0; k < 3; k++) {
      const d = donors[k];
      for (let s = -1; s <= 1; s++) {
        const ctrlX = (d.x + cx) * 0.5 + Math.cos(d.ang + Math.PI * 0.5) * s * (isHero ? 36 : 18);
        const ctrlY = (d.y + cy) * 0.5 + Math.sin(d.ang + Math.PI * 0.5) * s * (isHero ? 22 : 12);
        ctx.strokeStyle = d.col;
        ctx.globalAlpha = s === 0 ? 0.58 : 0.26;
        ctx.lineWidth = s === 0 ? 1.8 : 1.0;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.quadraticCurveTo(ctrlX, ctrlY, cx, cy);
        ctx.stroke();

        // Flowing aligned phase bead moving inward toward invariant core
        const u = (t * 0.42 + k * 0.33 + (s + 1) * 0.17) % 1;
        const inv = 1 - u;
        const px = inv * inv * d.x + 2 * inv * u * ctrlX + u * u * cx;
        const py = inv * inv * d.y + 2 * inv * u * ctrlY + u * u * cy;
        ctx.globalAlpha = 0.92 * Math.sin(u * Math.PI);
        ctx.fillStyle = d.col;
        ctx.beginPath();
        ctx.arc(px, py, isHero ? 3.2 : 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Donor frame ring + miniature orthogonal triad
      const fr = isHero ? 20 : 13;
      ctx.fillStyle = palette.surface;
      ctx.strokeStyle = d.col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(d.x, d.y, fr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const rot = d.ang + t * 0.6;
      ctx.strokeStyle = d.col;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + Math.cos(rot) * fr * 0.72, d.y + Math.sin(rot) * fr * 0.72);
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - Math.sin(rot) * fr * 0.72, d.y + Math.cos(rot) * fr * 0.72);
      ctx.stroke();
    }

    // Centered radiant invariant core
    const coreR = (isHero ? 22 : 15) + Math.sin(t * 2.4) * 2.5;
    if (!isLight) {
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = isLight ? 'rgba(13, 97, 104, 0.16)' : 'rgba(100, 184, 190, 0.24)';
    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();

    if (isHero) {
      drawHeroTag(ctx, w, h, 'CROSS-COMPANY GAUGE HARVESTING', '3 Donor Frames \u2192 1 Invariant Core');
    }
  };
}

// =========================================================================
// 7. Paper 06: cross-company-stage-s3-transplant — Harmonic Organ Docking
// =========================================================================

function makeStageS3Transplant(isHero, pointer) {
  let t = 0;
  return (ctx, w, h, advance) => {
    if (advance) t += 0.022;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    // Periodic smooth docking cycle: specialized donor organ glides in & locks into the 3-lobe Living Mind ring
    const cyc = 0.5 - 0.5 * Math.cos(t * 0.75);
    const dock = Math.max(0, Math.min(1, (cyc - 0.12) / 0.68));
    const s = dock * dock * (3 - 2 * dock);

    const hostCx = w * (isHero ? 0.44 : 0.43);
    const hostCy = h * 0.52;
    const ringR = Math.min(w * 0.20, h * 0.34);
    const lobeR = Math.min(w * 0.08, h * 0.14);

    // 3 host Living Mind lobes
    const hostAngles = [Math.PI * 0.72, Math.PI * 1.28, -Math.PI * 0.04];
    const hostCols = [palette.blue, palette.purple, palette.green];
    const hostCenters = hostAngles.map((a) => [
      hostCx + Math.cos(a) * ringR,
      hostCy + Math.sin(a) * ringR,
    ]);

    // Host ring circle
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.arc(hostCx, hostCy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Draw host lobes & internal harmonic chords
    for (let o = 0; o < 2; o++) {
      const [ox, oy] = hostCenters[o];
      ctx.strokeStyle = hostCols[o];
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 7; k++) {
        const a0 = (k / 7) * Math.PI * 2 + t * 0.6;
        const a1 = ((k + 2) / 7) * Math.PI * 2 + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(ox + Math.cos(a0) * lobeR, oy + Math.sin(a0) * lobeR);
        ctx.lineTo(ox + Math.cos(a1) * lobeR, oy + Math.sin(a1) * lobeR);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (let k = 0; k < 7; k++) {
        const a0 = (k / 7) * Math.PI * 2 + t * 0.6;
        ctx.fillStyle = hostCols[o];
        ctx.beginPath();
        ctx.arc(ox + Math.cos(a0) * lobeR, oy + Math.sin(a0) * lobeR, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Specialized brass donor organ approaching from the right and docking smoothly at slot 2!
    const startX = w * 0.84;
    const startY = hostCy + pointer.smoothY * 26;
    const dockX = hostCenters[2][0];
    const dockY = hostCenters[2][1];
    const orgX = startX * (1 - s) + dockX * s;
    const orgY = startY * (1 - s) + dockY * s;

    // Luminous docking coherence bridges lighting up as donor organ engages
    if (s > 0.25) {
      const bAlpha = (s - 0.25) / 0.75;
      for (let o = 0; o < 2; o++) {
        ctx.strokeStyle = palette.orange;
        ctx.globalAlpha = 0.75 * bAlpha;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(hostCenters[o][0], hostCenters[o][1]);
        ctx.quadraticCurveTo(hostCx, hostCy, orgX, orgY);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Target socket halo on host ring
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = palette.orange;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(dockX, dockY, lobeR * 1.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Donor organ nodes (warm brass)
    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * Math.PI * 2 - t * 0.75;
      const a1 = ((k + 3) / 8) * Math.PI * 2 - t * 0.75;
      ctx.beginPath();
      ctx.moveTo(orgX + Math.cos(a0) * lobeR, orgY + Math.sin(a0) * lobeR);
      ctx.lineTo(orgX + Math.cos(a1) * lobeR, orgY + Math.sin(a1) * lobeR);
      ctx.stroke();
    }
    for (let k = 0; k < 8; k++) {
      const a0 = (k / 8) * Math.PI * 2 - t * 0.75;
      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(orgX + Math.cos(a0) * lobeR, orgY + Math.sin(a0) * lobeR, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isHero) {
      drawHeroTag(ctx, w, h, 'STAGE S3 LIVING MIND ORGAN TRANSPLANT', s > 0.85 ? 'Organ Coupled (Physical WTA)' : 'Docking Specialist Organ...');
    }
  };
}

// =========================================================================
// 8. Paper: knife-edge — Luminous Phase-Transition Cliff Curve
// =========================================================================

function makeKnifeEdge(isHero, pointer) {
  let t = 0;
  return (ctx, w, h, advance) => {
    if (advance) t += 0.022;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const padX = isHero ? 48 : 22;
    const padT = isHero ? 36 : 20;
    const padB = isHero ? 34 : 20;
    const gw = w - padX * 2;
    const gh = h - padT - padB;

    // Smooth reversible-fold plateau -> razor-sharp critical cliff drop
    const cliffX = 0.62;
    function curveY(u) {
      const drop = 1 / (1 + Math.exp((u - cliffX) * 24));
      return 0.08 + 0.80 * drop;
    }

    // Subtle grid & shaded reversible corridor vs collapse abyss
    const cliffPx = padX + cliffX * gw;
    ctx.fillStyle = isLight ? 'rgba(13, 97, 104, 0.08)' : 'rgba(100, 184, 190, 0.08)';
    ctx.fillRect(padX, padT, cliffPx - padX, gh);

    ctx.fillStyle = isLight ? 'rgba(166, 51, 42, 0.07)' : 'rgba(223, 124, 117, 0.08)';
    ctx.fillRect(cliffPx, padT, padX + gw - cliffPx, gh);

    // Critical knife-edge vertical dashed hairline
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = palette.brass;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cliffPx, padT);
    ctx.lineTo(cliffPx, padT + gh);
    ctx.stroke();
    ctx.restore();

    // Plot reversible plateau (teal) and critical collapse drop (mineral crimson)
    const STEPS = 90;
    for (let k = 0; k < STEPS; k++) {
      const u0 = k / STEPS;
      const u1 = (k + 1) / STEPS;
      const x0 = padX + u0 * gw;
      const y0 = padT + (1 - curveY(u0)) * gh;
      const x1 = padX + u1 * gw;
      const y1 = padT + (1 - curveY(u1)) * gh;
      ctx.strokeStyle = u0 < cliffX - 0.03 ? palette.accent : u0 < cliffX + 0.04 ? palette.orange : palette.burgundy;
      ctx.lineWidth = isHero ? 2.8 : 2.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }

    // Poised luminous marble gently hovering right on the safe reversible side of the knife-edge
    const poiseU = Math.max(0.10, Math.min(0.90, cliffX - 0.07 + 0.045 * Math.sin(t * 1.1) + pointer.smoothX * 0.22));
    const mx = padX + poiseU * gw;
    const my = padT + (1 - curveY(poiseU)) * gh;
    const safe = poiseU < cliffX;
    const mCol = safe ? palette.orange : palette.burgundy;

    ctx.strokeStyle = mCol;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mx, my, 10 + 2.5 * Math.sin(t * 2.5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.fillStyle = mCol;
    ctx.beginPath();
    ctx.arc(mx, my, isHero ? 5.2 : 4.2, 0, Math.PI * 2);
    ctx.fill();

    if (isHero) {
      drawHeroTag(
        ctx,
        w,
        h,
        'REVERSIBLE FOLD PLATEAU  |  CRITICAL COLLAPSE CLIFF',
        safe ? 'Reversible Poise (0.0 drift)' : 'Past Critical Cliff'
      );
    }
  };
}

// =========================================================================
// 9. Paper: geometry-of-consciousness — 3D Torus with Parallel-Transported Holonomy Arrow
// =========================================================================

function makeGeometryOfConsciousness(isHero, pointer) {
  const R = 1.02;
  const r = 0.42;
  const torusPt = (u, v) => [
    (R + r * Math.cos(v)) * Math.cos(u),
    r * Math.sin(v),
    (R + r * Math.cos(v)) * Math.sin(u),
  ];
  const torusFrame = (u, v) => {
    // Orthonormal tangent basis (e_u, e_v) on T^2
    const eu = [-Math.sin(u), 0, Math.cos(u)];
    const ev = [-Math.sin(v) * Math.cos(u), Math.cos(v), -Math.sin(v) * Math.sin(u)];
    return { eu, ev };
  };

  // On a latitude v the angle in the moving orthonormal frame satisfies
  // dφ/du = -sin(v). Choosing sin(v)=1/4 gives a 90° turn at home.
  const loop = Math.asin(.25);
  const tau = Math.PI * 2;
  let elapsed = 0, last = 0;
  return (ctx, w, h, advance) => {
    if (advance) {
      const now = performance.now();
      if (last) elapsed += Math.min(.07, (now-last)/1000);
      last = now;
    } else last = 0;
    const step = elapsed % 10;
    // Hold both arrows together at the end. A reduced-motion still shows
    // the answer too. Pausing mid-journey preserves the current position.
    const progress = !advance && !elapsed ? 1 : Math.max(0,Math.min(1,(step-.55)/7.35));
    const compare = isHero && w >= 580;
    const cx = w * (compare ? .344 : .5);
    const cy = h * .5;
    const yaw = 1.08 + pointer.smoothX * .52;
    const pitch = .46 + pointer.smoothY * .23;
    const scale = Math.min(w*(compare ? .214 : .295), h*(isHero ? .455 : .505));
    const P = pt => {
      const [x,y]=rot3(pt,yaw,pitch);
      return [cx+scale*x,cy-scale*y];
    };
    ctx.fillStyle = wellBg(getTheme()==='light');
    ctx.fillRect(0,0,w,h);

    // Wireframe torus T^2
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.8;
    for (let m = 0; m < 20; m++) {
      const u = (m / 20) * Math.PI * 2;
      ctx.beginPath();
      for (let k = 0; k <= 20; k++) {
        const v = (k / 20) * Math.PI * 2;
        const pt = P(torusPt(u, v));
        if (k === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();
    }
    for (let p = 0; p < 8; p++) {
      const v = (p / 8) * Math.PI * 2;
      ctx.beginPath();
      for (let k = 0; k <= 40; k++) {
        const u = (k / 40) * Math.PI * 2;
        const pt = P(torusPt(u, v));
        if (k === 0) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();
    }

    const uCur = progress * tau;
    const holAng = -uCur * Math.sin(loop);
    const trace = (angle,color,weight) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.beginPath();
      for (let i=0; i<=96; i++) {
        const [x,y]=P(torusPt(angle*i/96,loop));
        if(i) ctx.lineTo(x,y);
        else ctx.moveTo(x,y);
      }
      ctx.stroke();
    };
    trace(tau,palette.textFaint,1.2);
    trace(uCur,palette.accent,isHero?2.6:1.9);
    const hand = (lon,angle,color,reference) => {
      const from=torusPt(lon,loop);
      const {eu,ev}=torusFrame(lon,loop);
      const tip=from.map((x,i)=>x+.39*(Math.cos(angle)*eu[i]+Math.sin(angle)*ev[i]));
      const [x,y]=P(from), [a,b]=P(tip);
      drawArrow(ctx,x,y,a,b,color,reference?1.9:2.9,isHero?8:6);
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.arc(x,y,isHero?4.3:3.1,0,tau);
      ctx.fill();
    };
    hand(0,0,palette.textSoft,true);
    hand(uCur,holAng,palette.orange,false);
    if (compare) {
      const x=w*.796, y=cy, radius=Math.min(w*.088,h*.224);
      ctx.lineWidth=1.2;
      ctx.strokeStyle=palette.grid;
      ctx.beginPath();
      ctx.arc(x,y,radius,0,tau);
      ctx.stroke();
      const drawHand=(a,color)=>drawArrow(ctx,x,y,x+radius*.81*Math.cos(a),y-radius*.81*Math.sin(a),color,2.4,9);
      drawHand(0,palette.textSoft);
      drawHand(holAng,palette.orange);
      ctx.textAlign='center';
      ctx.font='500 13px Inter, sans-serif';
      ctx.fillStyle=palette.textSoft;
      ctx.fillText(progress===1?'At home':'In the local frame',x,y-radius-19);
      ctx.font='500 21px Inter, sans-serif';
      ctx.fillStyle=palette.text;
      ctx.fillText(Math.round(progress*90)+'° clockwise',x,y+radius+36);
    } else if (isHero) {
      drawHeroTag(ctx,w,h,'PARALLEL TRANSPORT',progress===1?'Back home · 90° turn':'In the local frame · '+Math.round(progress*90)+'°');
    }
  };
}

// =========================================================================
// 10. Paper 07: coherence-lattice-physics-cosmology — 4D Liquid-Crystal & Cosmic Horizon
// =========================================================================

function makePhysicsCosmology(isHero, pointer) {
  // Regular 4-simplex vertices projected dynamically from R^4 into R^3 + expanding cosmic crystallization shells
  const s5 = Math.sqrt(5);
  const verts4 = [
    [1, 1, 1, -1 / s5],
    [1, -1, -1, -1 / s5],
    [-1, 1, -1, -1 / s5],
    [-1, -1, 1, -1 / s5],
    [0, 0, 0, 4 / s5],
  ].map((v) => {
    const l = Math.hypot(v[0], v[1], v[2], v[3]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l, v[3] / l];
  });
  const edges4 = [];
  for (let i = 0; i < 5; i++) {
    for (let j = i + 1; j < 5; j++) edges4.push([i, j]);
  }
  let t = 0;

  return (ctx, w, h, advance) => {
    if (advance) t += 0.018;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const rad = Math.min(w * 0.34, h * 0.41);
    const yaw = t * 0.32 + pointer.smoothX;
    const pitch = 0.28 + pointer.smoothY * 0.65;
    const P = (v) => proj3(v, yaw, pitch, 3.6, rad * 3.4, cx, cy);

    // Expanding cosmic crystallization / Hawking-Page GW wavefronts
    const shells = isHero ? 6 : 4;
    const maxR = Math.min(w * 0.46, h * 0.46);
    for (let k = 0; k < shells; k++) {
      const frac = ((k / shells) + t * 0.065) % 1;
      const r = 20 + frac * maxR * 1.05;
      const fade = Math.sin(frac * Math.PI);
      ctx.strokeStyle = k % 2 === 0 ? palette.accent : palette.brass;
      ctx.globalAlpha = fade * (isLight ? 0.26 : 0.30);
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.18, r * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Outer warped AdS5 throat horizon wire
    drawSphereWire(ctx, P);

    // 4D SO(4) liquid-crystal rotation in (x, w) and (y, z) planes
    const ca = Math.cos(t * 0.55), sa = Math.sin(t * 0.55);
    const cb = Math.cos(t * 0.37), sb = Math.sin(t * 0.37);
    const projV = verts4.map((v) => {
      const x1 = ca * v[0] - sa * v[3];
      const w1 = sa * v[0] + ca * v[3];
      const y1 = cb * v[1] - sb * v[2];
      const z1 = sb * v[1] + cb * v[2];
      const persp4 = 1.55 / (2.35 - w1);
      return P([x1 * persp4, y1 * persp4, z1 * persp4]);
    });

    // Draw 10 4-simplex bonds (r = 4/5 simplex-projector edges)
    for (let idx = 0; idx < edges4.length; idx++) {
      const [a, b] = edges4[idx];
      const pa = projV[a];
      const pb = projV[b];
      const depth = (pa[2] + pb[2]) * 0.5;
      const front = Math.max(0.30, Math.min(1, (4.4 - depth) / 1.8));
      ctx.strokeStyle = idx % 3 === 0 ? palette.orange : palette.accent;
      ctx.globalAlpha = 0.40 + 0.55 * front;
      ctx.lineWidth = isHero ? 2.1 : 1.5;
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Draw 5 vertices (4-Diamond z = 5 simplex nodes)
    const vCols = [palette.accent, palette.orange, palette.brass, palette.purple, palette.green];
    projV.forEach((pt, i) => {
      const front = Math.max(0.34, Math.min(1, (4.4 - pt[2]) / 1.8));
      const rDot = isHero ? 5.2 : 3.8;
      if (!isLight) {
        ctx.fillStyle = vCols[i];
        ctx.globalAlpha = 0.25 * front;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], rDot * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 0.45 + 0.55 * front;
      ctx.fillStyle = vCols[i];
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], rDot, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    if (isHero) {
      drawHeroTag(ctx, w, h, '4D LIQUID-CRYSTAL SIMPLEX · WITNESS B (3,7,5,1)', 't = 0 \u2192 13.8 Gyr');
    }
  };
}

// =========================================================================
// Default Graceful Fallback for Any Future Paper Slug
// =========================================================================

function makeDefaultPaperVisual(isHero, pointer) {
  let t = 0;
  return (ctx, w, h, advance) => {
    if (advance) t += 0.018;
    const isLight = getTheme() === 'light';
    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const rad = Math.min(w * 0.34, h * 0.40);
    const P = (v) => proj3(v, t * 0.4 + pointer.smoothX, 0.3 + pointer.smoothY * 0.6, 3.6, rad * 3.4, cx, cy);
    drawSphereWire(ctx, P);

    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2 + t * 0.4;
      const pt = P([Math.cos(a), Math.sin(a * 2) * 0.45, Math.sin(a)]);
      ctx.fillStyle = phaseColor(a, isLight, 0.9);
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };
}

// Replay the essay's saved snapshots. Interpolate positions only. Retrieval
// scores always belong to a recorded step, never a synthetic intermediate.
function makePlatonicManifold(isHero, pointer, { meta, hero, points_meta }) {
  const { frames, edges } = hero;
  const { dom_ids } = points_meta;
  let elapsed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 9000 : 0;
  let last = performance.now();
  return (ctx, w, h, advance) => {
    const now = performance.now();
    if (advance) elapsed += Math.min(now - last, 80);
    last = now;
    const phase = Math.min(1, (elapsed % 12000) / 9000);
    const t = phase * (frames.length - 1);
    const a = frames[Math.floor(t)], b = frames[Math.ceil(t)];
    const mix = t - Math.floor(t);
    const light = getTheme() === 'light';
    ctx.fillStyle = wellBg(light);
    ctx.fillRect(0, 0, w, h);
    const yaw = elapsed * 0.00017 + pointer.smoothX;
    const project = v => proj3(v, yaw, pointer.smoothY, 4, Math.min(w, h) * 1.68, w / 2, h / 2);
    drawSphereWire(ctx, project);
    const points = a.pts.map((v, i) => project(v.map((x, j) => x + mix * (b.pts[i][j] - x))));
    const colors = meta.topics.map((_, i) => phaseColor(2 * Math.PI * i / meta.topics.length, light));
    ctx.beginPath();
    for (const [i, j] of edges) {
      ctx.moveTo(points[i][0], points[i][1]);
      ctx.lineTo(points[j][0], points[j][1]);
    }
    ctx.strokeStyle = palette.grid;
    ctx.stroke();
    points.forEach(([x, y, depth], i) => {
      ctx.fillStyle = colors[dom_ids[i]];
      ctx.beginPath();
      ctx.arc(x, y, (isHero ? 9 : 6) / depth, 0, 2 * Math.PI);
      ctx.fill();
    });
    if (isHero) drawHeroTag(ctx, w, h, `${points.length} SENTENCES · STEP ${a.step}`, `OpenAI top 10 · ${a.openai_t10}%`);
  };
}

const PAPER_FACTORIES = {
  'the-platonic-manifold': makePlatonicManifold,
  'platonic-rotation': makePlatonicRotation,
  'zero-nn-platonic-manifold': makeZeroNNManifold,
  '3d-molecular-resonance': makeMolecularResonance,
  'living-platonic-dynamics': makeLivingPlatonicDynamics,
  'coherence-capital-gauge-atlas': makeCoherenceGaugeAtlas,
  'geometric-extraction-gauge-capital': makeGeometricExtraction,
  'cross-company-stage-s3-transplant': makeStageS3Transplant,
  'knife-edge': makeKnifeEdge,
  'geometry-of-consciousness': makeGeometryOfConsciousness,
  'coherence-lattice-physics-cosmology': makePhysicsCosmology,
  'living-5d-gauge-flavor-slabs': makePhysicsCosmology,
};

function bootPaperVisuals() {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('[data-illustrations]');
  const listeners = [];
  let paused = preference.matches;
  function playback(fn) {
    listeners.push(fn);
    fn(paused);
  }
  function update(next) {
    paused = next;
    if (toggle) toggle.textContent = paused ? 'Play illustrations' : 'Pause illustrations';
    for (const fn of listeners) fn(paused);
  }
  preference.addEventListener('change', () => update(preference.matches));
  if (toggle) {
    toggle.addEventListener('click', () => update(!paused));
    update(paused);
    toggle.hidden = false;
  }
  document.querySelectorAll('canvas[data-paper-visual]').forEach(async (canvas) => {
    const slug = canvas.dataset.paperVisual || '';
    const factory = PAPER_FACTORIES[slug] || makeDefaultPaperVisual;
    if (factory !== makePlatonicManifold) return mountPaperCanvas(canvas, factory, playback);
    try {
      const data = await loadSentences();
      const count = data.meta.n_points;
      canvas.dataset.sentenceCount = count;
      canvas.setAttribute('aria-label', `${count} sentences grouped by topic over ${data.hero.frames.length} recorded snapshots`);
      mountPaperCanvas(canvas, (isHero, pointer) => factory(isHero, pointer, data), playback);
    } catch {
      canvas.replaceWith('Sentence replay unavailable. See the paper for the recorded results.');
    }
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootPaperVisuals, { once: true });
  } else {
    bootPaperVisuals();
  }
}
