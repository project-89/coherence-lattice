/**
 * mission_visual.js — Coevolution Visual for /mission/ (#canvas-mission-coevolution)
 * Two graceful orbiting phase-constellation wings (Human Intuition in warm brass,
 * Synthetic Exploration in geodesic verdigris) feeding symmetric harmonic bridges
 * into a luminous rotating central geodesic icosahedron (Shared Natural Geometry).
 * Pure analytical geometry. Zero external CDNs. Pauses offscreen via runWhenVisible().
 */

import {
  palette,
  getTheme,
  runWhenVisible,
  redrawOnTheme,
} from './common.js';

function wellBg(isLight) {
  return isLight ? '#FAF8F3' : '#090C10';
}

function rot3(v, yaw, pitch) {
  const [x, y, z] = v;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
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
  return [cx + r[0] * s, cy - r[1] * s, z];
}

// Exact golden-ratio regular icosahedron vertices & edges (natural Platonic symmetry!)
function buildIcosahedron() {
  const phi = (1 + Math.sqrt(5)) * 0.5;
  const raw = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const verts = raw.map((v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  });
  const edges = [];
  for (let i = 0; i < verts.length; i++) {
    for (let j = i + 1; j < verts.length; j++) {
      const d = Math.hypot(
        verts[i][0] - verts[j][0],
        verts[i][1] - verts[j][1],
        verts[i][2] - verts[j][2]
      );
      if (d < 1.15) edges.push([i, j]);
    }
  }
  return { verts, edges };
}

function initMissionVisual() {
  const canvas = document.getElementById('canvas-mission-coevolution');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let cssW = 960;
  let cssH = 250;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let sizeDirty = true;

  function syncSize() {
    if (!sizeDirty && canvas.width > 0 && canvas.height > 0) return { w: cssW, h: cssH };
    sizeDirty = false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    cssW = Math.max(240, rect.width >= 40 ? Math.round(rect.width) : (canvas.clientWidth || 960));
    cssH = cssW < 560 ? 196 : Math.round(Math.max(210, Math.min(250, cssW * (250 / 960))));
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
      const nextW = entries[0] ? Math.round(entries[0].contentRect.width) : 0;
      if (Math.abs(nextW - cssW) > 1) sizeDirty = true;
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', () => { sizeDirty = true; });
  }

  const ico = buildIcosahedron();

  // Symmetric orbiting stars for Left Wing (Human Intuition) & Right Wing (Synthetic Exploration)
  const N_WING = 16;
  const leftWing = Array.from({ length: N_WING }, (_, i) => ({
    angle: (i / N_WING) * Math.PI * 2,
    ring: 0.45 + (i % 3) * 0.25,
    speed: 0.26 + (i % 4) * 0.07,
    targetVert: i % ico.verts.length,
    phaseOff: i * 0.61,
  }));
  const rightWing = Array.from({ length: N_WING }, (_, i) => ({
    angle: (i / N_WING) * Math.PI * 2 + Math.PI * 0.2,
    ring: 0.45 + (i % 3) * 0.25,
    speed: -(0.26 + (i % 4) * 0.07),
    targetVert: (i + 5) % ico.verts.length,
    phaseOff: i * 0.61 + 0.5,
  }));

  const pointer = { active: false, nx: 0.5, ny: 0.5, glow: 0 };
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointer.nx = (e.clientX - rect.left) / rect.width;
    pointer.ny = (e.clientY - rect.top) / rect.height;
    pointer.active = true;
    pointer.glow = 1;
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  let simT = 0;

  function draw(advance) {
    if (advance) {
      simT += 0.016;
      if (!pointer.active) pointer.glow *= 0.93;
    }

    const { w, h } = syncSize();
    const isLight = getTheme() === 'light';
    const compact = w < 560;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = wellBg(isLight);
    ctx.fillRect(0, 0, w, h);

    const cx = w * 0.5;
    const cy = h * 0.52;
    const leftCx = w * 0.20;
    const rightCx = w * 0.80;
    const wingRx = Math.min(w * 0.145, 132);
    const wingRy = Math.min(h * 0.34, 82);
    const manifoldR = Math.min(w * 0.12, h * 0.34);

    // Subtle astrolabe horizontal axis & framing concentric rings around central manifold
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(24, cy);
    ctx.lineTo(w - 24, cy);
    ctx.stroke();

    for (const mult of [1.18, 1.46]) {
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = mult < 1.3 ? 1.0 : 0.75;
      ctx.beginPath();
      ctx.arc(cx, cy, manifoldR * mult, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Subtle orbital ellipses for each wing
    for (const [wx, col] of [[leftCx, palette.brass], [rightCx, palette.accent]]) {
      ctx.strokeStyle = col;
      ctx.globalAlpha = isLight ? 0.18 : 0.16;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(wx, cy, wingRx, wingRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(wx, cy, wingRx * 0.62, wingRy * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Project rotating central icosahedron (Shared Natural Geometry)
    const yaw = simT * 0.42 + (pointer.active ? (pointer.nx - 0.5) * 0.75 : 0);
    const pitch = 0.32 + (pointer.active ? (pointer.ny - 0.5) * 0.45 : 0);
    const projVerts = ico.verts.map((v) => proj3(v, yaw, pitch, 3.6, manifoldR * 3.35, cx, cy));

    // Compute wing star positions
    const leftPts = leftWing.map((s) => {
      const a = s.angle + simT * s.speed;
      return {
        x: leftCx + Math.cos(a) * wingRx * s.ring,
        y: cy + Math.sin(a) * wingRy * s.ring,
        star: s,
      };
    });
    const rightPts = rightWing.map((s) => {
      const a = s.angle + simT * s.speed;
      return {
        x: rightCx + Math.cos(a) * wingRx * s.ring,
        y: cy + Math.sin(a) * wingRy * s.ring,
        star: s,
      };
    });

    // Draw harmonic resonance bridges from both wings into central manifold vertices
    const drawWingBridges = (pts, col, ctrlBiasX, dirSign) => {
      // Intra-wing constellation filaments
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < wingRx * 1.15) {
          ctx.globalAlpha = (isLight ? 0.22 : 0.20) * (1 - d / (wingRx * 1.25));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // Symmetric curved harmonic arcs into central icosahedron vertices (every 2nd star)
      for (let i = 0; i < pts.length; i += 2) {
        const p = pts[i];
        const tv = projVerts[p.star.targetVert];
        const midX = (p.x + tv[0]) * 0.5 + ctrlBiasX;
        const midY = (p.y + tv[1]) * 0.5 + Math.sin(simT * 0.9 + p.star.phaseOff) * 18;

        // Subtle pointer boost when hovering near the bridge
        let boost = 0;
        if (pointer.glow > 0.05) {
          const px = pointer.nx * w;
          const py = pointer.ny * h;
          const dist = Math.hypot(midX - px, midY - py);
          boost = Math.max(0, 1 - dist / 180) * 0.45 * pointer.glow;
        }

        ctx.strokeStyle = col;
        ctx.globalAlpha = (isLight ? 0.22 : 0.20) + boost;
        ctx.lineWidth = 0.9 + boost * 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(midX, midY, tv[0], tv[1]);
        ctx.stroke();

        // Traveling harmonic pulse packet along the Bezier bridge (bi-directional coevolution!)
        const rawU = (simT * 0.34 + p.star.phaseOff * 0.23) % 1;
        const u = dirSign > 0 ? rawU : 1 - rawU;
        const inv = 1 - u;
        const bx = inv * inv * p.x + 2 * inv * u * midX + u * u * tv[0];
        const by = inv * inv * p.y + 2 * inv * u * midY + u * u * tv[1];
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by, 2.2 + boost * 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Constellation star orbs
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!isLight) {
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 6.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    drawWingBridges(leftPts, palette.brass, -12, 1);
    drawWingBridges(rightPts, palette.accent, 12, -1);

    // Draw Central Rotating Geodesic Manifold (icosahedron wireframe + luminous vertices)
    const sortedEdges = ico.edges.map(([a, b]) => ({
      a,
      b,
      depth: (projVerts[a][2] + projVerts[b][2]) * 0.5,
    }));
    sortedEdges.sort((u, v) => v.depth - u.depth);

    for (const ed of sortedEdges) {
      const pa = projVerts[ed.a];
      const pb = projVerts[ed.b];
      const front = Math.max(0.22, Math.min(1, (4.4 - ed.depth) / 1.8));
      // Blend warm brass and geodesic teal across the shared geometry
      ctx.strokeStyle = ed.a % 2 === 0 ? palette.accent : palette.brass;
      ctx.globalAlpha = (isLight ? 0.30 : 0.26) + 0.62 * front;
      ctx.lineWidth = 0.9 + 1.3 * front;
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Central manifold vertices
    const sortedVerts = projVerts.map((p, i) => ({ p, i }));
    sortedVerts.sort((u, v) => v.p[2] - u.p[2]);
    for (const vt of sortedVerts) {
      const front = Math.max(0.25, Math.min(1, (4.4 - vt.p[2]) / 1.8));
      const col = vt.i % 2 === 0 ? palette.accent : palette.brass;
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.45 + 0.55 * front;
      ctx.beginPath();
      ctx.arc(vt.p[0], vt.p[1], 2.4 + 1.6 * front, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Clean museum corner & center labels (zero overlap, WCAG AA legible in Dark & Light)
    const font = compact
      ? '600 9px "SF Mono", "IBM Plex Mono", monospace'
      : '600 10.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.font = font;

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.brass;
    ctx.fillText(compact ? 'HUMAN INTUITION' : 'HUMAN INTUITION', 16, 22);

    ctx.textAlign = 'center';
    ctx.fillStyle = palette.textSoft;
    ctx.fillText(compact ? 'SHARED GEOMETRY' : 'SHARED NATURAL GEOMETRY', cx, 22);

    ctx.textAlign = 'right';
    ctx.fillStyle = palette.accent;
    ctx.fillText(compact ? 'SYNTHETIC' : 'SYNTHETIC EXPLORATION', w - 16, 22);

    ctx.restore();
  }

  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMissionVisual, { once: true });
  } else {
    initMissionVisual();
  }
}
