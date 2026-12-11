import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 08: 3D Lattice Geometry — Why Diamond (z = 4)
   Powered by shared lattice3d.js & common.js.
   ================================================================ */

import { palette, setupHiDPICanvas, runWhenVisible, redrawOnTheme } from '../common.js';
import {
  makeCamera, attachCameraControls, renderScene,
  diamondAtoms, diamondBonds, buildLatticeScene,
  orientCameraAlongAxis, centralTetrahedron
} from '../lattice3d.js';

function initLatticeSelector() {
  const c = document.getElementById('c-lat3d');
  if (!c) return;

  const cam = makeCamera({ yaw: 0.65, pitch: 0.42, distance: 8.2, focalLength: 480 });

  const INFO = {
    square: { title: '2D Square (z = 4, d = 2)', note: 'z = 4, only 2D — no 3D chirality or Dirac fermion topology.' },
    honeycomb: { title: '2D Honeycomb (z = 3, d = 2)', note: 'z = 3, d = 2 — Dirac cones exist in graphene, but 1/V = 1/R₀³ ≈ 35.9 (missing 4× spatial lock).' },
    diamond: { title: '3D Diamond (z = 4, d = 3, bipartite)', note: 'Unique 3D lattice combining d = 3, z = 4 (V = R₀⁴), bipartite sublattices, and girth-6 hexagons.' },
    sc: { title: '3D Simple Cubic (z = 6)', note: 'z = 6 gives R₀⁶ ≈ 7.77×10⁻⁴ (1/V ≈ 1287) — far too small for 1/137.' },
    bcc: { title: '3D BCC (z = 8)', note: 'z = 8 gives R₀⁸ ≈ 7.1×10⁻⁵ — orders of magnitude away.' },
    fcc: { title: '3D FCC (z = 12, non-bipartite)', note: 'z = 12 and geometrically frustrated (odd triangular loops).' }
  };

  let curKey = 'diamond';
  let cur = buildLatticeScene(curKey);
  const noteEl = document.getElementById('lat-note');
  if (noteEl) noteEl.textContent = INFO.diamond.note;

  const ctx = setupHiDPICanvas(c, 580, 340);

  function frame() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 340);

    const atoms = cur.atoms.map((a) => ({
      ...a,
      color: a.sublattice === 'A' ? P.seriesA : (a.sublattice === 'B' ? P.seriesB : P.green),
      radius: 0.16
    }));
    const bonds = cur.bonds.map((b) => ({ a: b.a, b: b.b, color: P.axis, width: 1.5 }));
    renderScene(ctx, 580, 340, { atoms, bonds }, cam);

    ctx.fillStyle = P.text;
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(INFO[curKey].title, 18, 26);
    ctx.fillStyle = P.textFaint;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`atoms: ${atoms.length}   bonds: ${bonds.length}   drag to orbit`, 18, 326);
  }

  attachCameraControls(c, cam, { onChange: frame });
  document.querySelectorAll('[data-lat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      curKey = btn.dataset.lat;
      cur = buildLatticeScene(curKey);
      document.querySelectorAll('[data-lat]').forEach((b) => b.classList.toggle('active', b === btn));
      if (noteEl) noteEl.textContent = INFO[curKey].note;
      frame();
    });
  });
  redrawOnTheme(frame);
  frame();
}

function initDiamondTour() {
  const c = document.getElementById('c-dia-tour');
  if (!c) return;
  const cam = makeCamera({ yaw: 0.55, pitch: 0.38, distance: 6.2, focalLength: 460 });

  const rawAtoms = diamondAtoms({ nCells: 2, a: 1 });
  const rawBonds = diamondBonds(rawAtoms, { a: 1 });
  const tet = centralTetrahedron({ atoms: rawAtoms, bonds: rawBonds });
  let mode = 'sublattice';

  const ctx = setupHiDPICanvas(c, 560, 320);

  function frame() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 320);

    const atoms = rawAtoms.map((a, idx) => {
      let col = a.sublattice === 'A' ? P.seriesA : P.seriesB;
      let r = 0.13;
      if (mode === 'tet') {
        const inTet = tet && tet.neighbours.has(idx);
        col = idx === tet?.centerIdx ? P.vortex : (inTet ? P.green : P.grid);
        r = inTet ? 0.17 : 0.07;
      } else if (mode === '111') {
        const proj = a.pos[0] + a.pos[1] + a.pos[2];
        col = Math.round(proj * 2) % 2 === 0 ? P.seriesA : P.seriesB;
      }
      return { pos: a.pos, color: col, radius: r };
    });

    const bonds = rawBonds.map((b) => {
      const inTet = mode === 'tet' && tet && (b.a === tet.centerIdx || b.b === tet.centerIdx);
      return {
        a: b.a,
        b: b.b,
        color: inTet ? P.green : P.axis,
        width: inTet ? 2.6 : 1.2
      };
    });

    renderScene(ctx, 560, 320, { atoms, bonds }, cam);
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    const labels = {
      sublattice: 'Two interpenetrating FCC sublattices (A = amber, B = teal)',
      tet: 'sp³ tetrahedral local neighborhood (z = 4, 109.47°)',
      '111': 'Looking along [111] — staggered honeycomb layers & girth-6 hexagons'
    };
    ctx.fillText(labels[mode] || '', 16, 24);
  }

  attachCameraControls(c, cam, { onChange: frame });
  document.querySelectorAll('[data-tour]').forEach((b) => {
    b.addEventListener('click', () => {
      mode = b.dataset.tour;
      document.querySelectorAll('[data-tour]').forEach((x) => x.classList.toggle('active', x === b));
      if (mode === '111') orientCameraAlongAxis(cam, [1, 1, 1]);
      else { cam.yaw = 0.55; cam.pitch = 0.38; }
      frame();
    });
  });
  redrawOnTheme(frame);
  frame();
}

function initVortexLine() {
  const c = document.getElementById('c-vline');
  if (!c) return;
  const cam = makeCamera({ yaw: 0.75, pitch: 0.3, distance: 6.0, focalLength: 450 });
  attachCameraControls(c, cam);
  const rawAtoms = diamondAtoms({ nCells: 2, a: 1 });
  const rawBonds = diamondBonds(rawAtoms, { a: 1 });

  const ctx = setupHiDPICanvas(c, 540, 290);

  function frame() {
    const now = performance.now();
    const t = now * 0.0014;
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 540, 290);

    const atoms = rawAtoms.map((a) => {
      const phi = Math.atan2(a.pos[1], a.pos[0]) + t;
      const hue = (((phi % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 360;
      const dist = Math.hypot(a.pos[0], a.pos[1]);
      return {
        pos: a.pos,
        color: dist < 0.25 ? P.vortex : `hsl(${hue}, 65%, 52%)`,
        radius: dist < 0.25 ? 0.17 : 0.11
      };
    });
    const bonds = rawBonds.map((b) => ({ a: b.a, b: b.b, color: P.axis, width: 1.1 }));
    renderScene(ctx, 540, 290, { atoms, bonds }, cam);

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('3D topological vortex filament (phase winds 2π around the z-axis core)', 16, 24);
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initLatticeSelector();
  initDiamondTour();
  initVortexLine();
});
