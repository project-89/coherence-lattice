import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 10: How a Lattice Makes a Fermion (Dirac Cones & 4π Spinor)
   Powered by shared common.js & lattice3d.js.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible } from '../common.js';
import { makeCamera, attachCameraControls, renderScene, diamondLattice } from '../lattice3d.js';

function initDiracBands() {
  const c = document.getElementById('c-dirac');
  if (!c) return;
  let mGap = 0.0;
  const ro = document.getElementById('r-dirac');

  const mEl = document.getElementById('t-mgap');
  if (mEl) makeTunable(mEl, { min: 0.0, max: 1.5, step: 0.05, value: 0.0, format: (v) => v.toFixed(2), onChange: (v) => { mGap = v; draw(); } });

  const ctx = setupHiDPICanvas(c, 540, 260);

  function draw() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 540, 260);

    const cx = 270, cy = 132, w = 210, h = 95;
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx - w, cy); ctx.lineTo(cx + w, cy); ctx.moveTo(cx, cy - h - 10); ctx.lineTo(cx, cy + h + 10); ctx.stroke();

    [1, -1].forEach((sgn) => {
      ctx.strokeStyle = sgn > 0 ? P.accent : P.blue;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = -80; i <= 80; i++) {
        const k = i / 25;
        const E = sgn * Math.sqrt(k * k + mGap * mGap);
        const px = cx + (i / 80) * w;
        const py = cy - E * 26;
        if (i === -80) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Dirac dispersion E(k) = ±√(v²|k − K_D|² + m²)', 20, 24);
    ctx.fillStyle = P.textFaint;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(mGap < 0.05 ? 'm = 0: chiral Weyl/Dirac cone closes linearly' : `m = ${mGap.toFixed(2)}: sublattice asymmetry opens mass gap 2m`, 20, 244);

    if (ro) {
      ro.innerHTML = `<span>Sublattice gap <code>m</code> = <strong>${mGap.toFixed(2)}</strong></span><span>Band gap <code>2m</code> = <strong>${(2 * mGap).toFixed(2)}</strong></span>`;
    }
  }
  runWhenVisible(c, draw);
  document.addEventListener('themechange', draw);
}

function initSpinorWalker() {
  const c = document.getElementById('c-spinor');
  if (!c) return;
  let angle = 0;
  let playing = true;
  const ro = document.getElementById('r-spinor');

  const btnP = document.getElementById('btn-sp-play');
  const btnStep = document.getElementById('btn-sp-step');
  const btnReset = document.getElementById('btn-sp-reset');
  if (btnP) btnP.addEventListener('click', () => { playing = !playing; btnP.textContent = playing ? 'Pause' : 'Play'; });
  if (btnStep) btnStep.addEventListener('click', () => { playing = false; if (btnP) btnP.textContent = 'Play'; angle = (angle + Math.PI / 2) % (Math.PI * 4); });
  if (btnReset) btnReset.addEventListener('click', () => { angle = 0; });

  const ctx = setupHiDPICanvas(c, 560, 240);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (playing) angle = (angle + dt * 1.35) % (Math.PI * 4);

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 240);

    const drawDial = (cx, cy, r, ang, label, color, sub) => {
      ctx.strokeStyle = P.axis;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const px = cx + Math.cos(ang) * r, py = cy - Math.sin(ang) * r;
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = P.text;
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, cy + r + 24);
      ctx.fillStyle = P.textFaint;
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(sub, cx, cy + r + 42);
    };

    const spinorPhase = angle * 0.5;
    const signFactor = Math.cos(spinorPhase);
    drawDial(155, 108, 62, angle, 'Physical Frame Rotation φ', P.blue, `${(angle * 180 / Math.PI).toFixed(0)}° (mod 360°)`);
    drawDial(405, 108, 62, spinorPhase, 'SU(2) Spinor State e^{iφ/2}', signFactor >= 0 ? P.green : P.vortex, `e^{iφ/2} phase = ${(spinorPhase * 180 / Math.PI).toFixed(0)}°`);

    if (ro) {
      const turns = (angle / (Math.PI * 2)).toFixed(2);
      ro.innerHTML =
        `<span>Turns: <strong>${turns} × 2π</strong></span>` +
        `<span>Spinor sign <code>cos(φ/2)</code> = <strong>${signFactor >= 0 ? '+' : ''}${signFactor.toFixed(2)}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initDiamond3DCompare() {
  const c = document.getElementById('c-f3d');
  if (!c) return;
  const cam = makeCamera({ yaw: 0.7, pitch: 0.35, distance: 6.4, focalLength: 450 });
  attachCameraControls(c, cam);
  const lat = diamondLattice({ nCells: 2, a: 1 });
  let mode = 'fiedler';

  const bS = document.getElementById('btn-3d-shan');
  const bF = document.getElementById('btn-3d-fied');
  if (bS) bS.addEventListener('click', () => { mode = 'shannon'; bS.classList.add('active'); bF?.classList.remove('active'); });
  if (bF) bF.addEventListener('click', () => { mode = 'fiedler'; bF.classList.add('active'); bS?.classList.remove('active'); });

  const ctx = setupHiDPICanvas(c, 560, 290);

  function frame() {
    const now = performance.now();
    const t = now * 0.0012;
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 290);

    const atoms = lat.atoms.map((a) => {
      const [x, _y, z] = a.pos;
      const activeBridge = mode === 'fiedler' ? true : (Math.abs(x) > 0.25);
      const col = mode === 'fiedler'
        ? (Math.sin(t + z * 2) > 0 ? P.green : P.accent)
        : (x < 0 ? P.blue : P.orange);
      return { pos: a.pos, color: activeBridge ? col : P.grid, radius: 0.13 };
    });
    const bonds = lat.bonds.map((b) => ({ a: b.a, b: b.b, color: P.axis, width: 1.2 }));
    renderScene(ctx, 560, 290, { atoms, bonds }, cam);

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      mode === 'fiedler'
        ? 'Shannon + Fiedler: spans [111] chiral bridge cleanly (λ₂ > 0)'
        : 'Shannon-only: fragments across the x = 0 seam (λ₂ → 0)',
      16, 24
    );
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initDiracBands();
  initSpinorWalker();
  initDiamond3DCompare();
});
