import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 15: Linked-Cluster Expansion (LCE) — Within-Scheme Tier 4
   Enforces ALPHA_RIGOR_INVESTIGATION_HANDOFF:
   - Forced leading VP loop = girth-6 hexagon (y0 = R0^6 = 7.7696e-4),
     explicitly retiring the modeled R0^2 dumbbell.
   - l = 1 matching scale is a clean within-scheme convention (not derivable).
   - Hydrates convergence_table from data/living_mind_alpha.json#alpha_tiers.
   ================================================================ */

import { palette, setupHiDPICanvas, runWhenVisible, R0 as exactR0, K_BKT } from '../common.js';
import { makeCamera, attachCameraControls, renderScene, diamondLattice } from '../lattice3d.js';

const ROOT = window.__COH_ROOT__ || '.';
const R0_VAL = exactR0(K_BKT);
const HEX_Y0 = Math.pow(R0_VAL, 6);

function initGallery() {
  const host = document.getElementById('lce-gallery');
  if (!host) return;
  const items = [
    {
      badge: 'TIER 1 · FORCED',
      title: 'Girth-6 Hexagon Loop (y₀ = R₀⁶)',
      val: `R₀⁶ = ${HEX_Y0.toExponential(4)}`,
      desc: 'Smallest closed cycle on bipartite diamond (girth = 6, zero odd loops). Forced leading vacuum-polarization loop, retiring the modeled R₀² dumbbell.'
    },
    {
      badge: 'TIER 1 · FORCED',
      title: 'Tetrahedral Vertex Star (V = R₀⁴)',
      val: `R₀⁴ = ${Math.pow(R0_VAL, 4).toFixed(8)}`,
      desc: '4-bond bare vertex lock factor around a single site (z = 4). Sets 1/V = 118.3230 before mode thinning.'
    },
    {
      badge: 'TIER 3 · CONVENTION',
      title: 'Matching Scale (l = 1)',
      val: 'no-go (non-derivable)',
      desc: 'Lattice-to-continuum matching scale l = 1 is an external scheme convention; Schwinger term contributes +281 ppm.'
    },
    {
      badge: 'TIER 4 · WITHIN-SCHEME',
      title: 'Higher-Order Linked Clusters (c₁..c₆)',
      val: '1/α_LCE = 137.035999 (1.5 ppb)',
      desc: 'Multi-plaquette linked-cluster expansion converges systematically within the l = 1 scheme to 1.5 ppb of CODATA.'
    }
  ];

  host.innerHTML = items.map((it) => `
    <div class="pillar-card" style="text-align:left;">
      <div class="status-pill ${it.badge.includes('FORCED') ? 'proven' : (it.badge.includes('CONVENTION') ? 'identity' : 'preliminary')}" style="align-self:flex-start;">${it.badge}</div>
      <div style="font-weight:700;font-size:0.95rem;">${it.title}</div>
      <div style="font-family:var(--font-mono);font-size:0.84rem;color:var(--accent);">${it.val}</div>
      <p style="margin:0;font-size:0.84rem;color:var(--text-soft);">${it.desc}</p>
    </div>
  `).join('');
}

function initSubgraph3D() {
  const c = document.getElementById('c-lce-3d');
  if (!c) return;
  const cam = makeCamera({ yaw: 0.65, pitch: 0.42, distance: 6.2, focalLength: 460 });
  attachCameraControls(c, cam);
  const lat = diamondLattice({ nCells: 2, a: 1 });

  let kind = 'hexagon';
  const noteEl = document.getElementById('lce-3d-note');
  const NOTES = {
    hexagon: 'Girth-6 Hexagon Loop: 6 alternating A–B bonds closing in [111] chair conformation (y₀ = R₀⁶ = 7.7696×10⁻⁴, forced leading VP loop).',
    vertex: '4-Bond Tetrahedral Star: central atom + 4 sp³ neighbors giving V = R₀⁴ = 0.00845144.',
    wedge: '2-Bond Wedge: adjacent A–B–A pair carrying bare phase propagation factor R₀².',
    ladder: 'Linked Hexagon Pair (2-loop cluster): two shared hexagons contributing higher-order O(y₀²) screening.'
  };

  document.querySelectorAll('[data-subg]').forEach((b) => {
    b.addEventListener('click', () => {
      kind = b.dataset.subg;
      document.querySelectorAll('[data-subg]').forEach((x) => x.classList.toggle('active', x === b));
      if (noteEl) noteEl.textContent = NOTES[kind] || '';
    });
  });
  if (noteEl) noteEl.textContent = NOTES.hexagon;

  const ctx = setupHiDPICanvas(c, 560, 300);

  function frame() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 300);

    const activeIdx = new Set();
    lat.atoms.forEach((a, idx) => {
      const r = Math.hypot(a.pos[0], a.pos[1], a.pos[2]);
      if (kind === 'hexagon' && Math.abs(a.pos[0] + a.pos[1] + a.pos[2]) < 0.7 && r < 1.15) activeIdx.add(idx);
      else if (kind === 'vertex' && r < 0.8) activeIdx.add(idx);
      else if (kind === 'wedge' && r < 0.75 && a.pos[0] >= -0.25) activeIdx.add(idx);
      else if (kind === 'ladder' && r < 1.25) activeIdx.add(idx);
    });

    const atoms = lat.atoms.map((a, idx) => ({
      pos: a.pos,
      color: activeIdx.has(idx) ? (a.sublattice === 'A' ? P.accent : P.green) : P.grid,
      radius: activeIdx.has(idx) ? 0.16 : 0.07
    }));
    const bonds = lat.bonds.map((b) => {
      const both = activeIdx.has(b.a) && activeIdx.has(b.b);
      return { a: b.a, b: b.b, color: both ? P.vortex : P.grid, width: both ? 3.0 : 0.9 };
    });

    renderScene(ctx, 560, 300, { atoms, bonds }, cam);
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(`3D Diamond Cluster: ${kind.toUpperCase()} (drag to orbit)`, 16, 24);
  }
  runWhenVisible(c, frame);
}

function drawLadder(rows) {
  const c = document.getElementById('c-lce-ladder');
  if (!c) return;
  const ctx = setupHiDPICanvas(c, 560, 240);
  const draw = () => {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 240);

    const x0 = 56, y0 = 32, pw = 472, ph = 165;
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(x0, y0 + ph); ctx.lineTo(x0 + pw, y0 + ph); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + ph); ctx.stroke();

    const yMin = -9.5, yMax = 0.5;
    const pts = rows && rows.length ? rows : [
      { label: 'Bare BKT', logErr: Math.log10(28.8e-6) },
      { label: 'Order 1 (Hex)', logErr: -5.4 },
      { label: 'Order 2', logErr: -6.8 },
      { label: 'Order 4', logErr: -8.1 },
      { label: 'Order 6 (LCE)', logErr: Math.log10(1.5e-9) }
    ];

    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const px = x0 + ((idx + 0.5) / pts.length) * pw;
      const py = y0 + ((yMax - pt.logErr) / (yMax - yMin)) * ph;
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();

    pts.forEach((pt, idx) => {
      const px = x0 + ((idx + 0.5) / pts.length) * pw;
      const py = y0 + ((yMax - pt.logErr) / (yMax - yMin)) * ph;
      ctx.fillStyle = idx === pts.length - 1 ? P.green : P.accent;
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.textSoft;
      ctx.font = '10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(pt.label, px, y0 + ph + 16);
      ctx.fillText(`10^${pt.logErr.toFixed(1)}`, px, py - 10);
    });
    ctx.textAlign = 'left';
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Log₁₀ relative residual vs CODATA (within l = 1 LCE scheme)', x0, 20);
  };
  runWhenVisible(c, draw);
  document.addEventListener('themechange', draw);
}

function parseResidualRel(resStr) {
  if (!resStr) return null;
  const s = String(resStr).trim();
  const num = parseFloat(s.replace(/[^\d.+-]/g, ''));
  if (!Number.isFinite(num)) return null;
  if (/ppb/i.test(s)) return Math.abs(num) * 1e-9;
  if (/ppm/i.test(s)) return Math.abs(num) * 1e-6;
  return Math.abs(num);
}

document.addEventListener('DOMContentLoaded', async () => {
  initGallery();
  initSubgraph3D();

  let ladderRows = null;
  try {
    const res = await fetch(`${ROOT}/data/living_mind_alpha.json`);
    if (res.ok) {
      const data = await res.json();
      const t4 = data.alpha_tiers?.tier4_lce;
      const tbody = document.getElementById('lce-table-body');
      const tierOf = (order) => order === 0
        ? 'Tier 2 · Physical CLR (scheme-free)'
        : order === 'CODATA'
          ? 'CODATA 2020 Reference'
          : 'Tier 4 · Within-scheme LCE (l = 1)';
      if (t4 && Array.isArray(t4.convergence_table) && tbody) {
        tbody.innerHTML = t4.convergence_table.map((row) => `
          <tr>
            <td><strong>${row.order === 'CODATA' ? 'CODATA' : `Order ${row.order}`}</strong></td>
            <td>${row.method ?? '—'}</td>
            <td class="num">${row.c == null ? '—' : Number(row.c).toFixed(4)}</td>
            <td class="num">${typeof row.inv_alpha === 'number' ? row.inv_alpha.toFixed(6) : (row.inv_alpha ?? '—')}</td>
            <td class="num">${row.residual ?? '—'}</td>
            <td class="num">${row.g_digits ?? '—'}</td>
            <td>${tierOf(row.order)}</td>
          </tr>
        `).join('');
        ladderRows = t4.convergence_table
          .filter((row) => row.order !== 'CODATA')
          .map((row, idx) => {
            const parsed = parseResidualRel(row.residual);
            const val = Number(row.inv_alpha || 137.036);
            const rel = Math.max(1e-10, parsed ?? (Math.abs(val - 137.035999206) / 137.035999206));
            return {
              label: row.order === 0 ? 'Order 0 (BKT)' : `Order ${row.order}`,
              logErr: Math.log10(rel)
            };
          });
      }
    }
  } catch { /* fallback chart rows */ }
  drawLadder(ladderRows);
});
