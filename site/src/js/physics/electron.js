import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 09: What Is an Electron (Spin-1/2 Vortex Loop)
   Powered by shared lattice3d.js & common.js.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible } from '../common.js';
import { makeCamera, attachCameraControls, renderScene, diamondLattice } from '../lattice3d.js';

function initAssemblySvg() {
  const host = document.getElementById('assembly-svg');
  if (!host) return;
  host.innerHTML = `
    <svg viewBox="0 0 640 160" style="width:100%;height:auto;display:block" aria-label="Electron assembly overview">
      <g font-family="system-ui, sans-serif" font-size="12" text-anchor="middle">
        <rect x="16" y="22" width="136" height="110" rx="10" fill="none" stroke="currentColor" stroke-opacity="0.3"/>
        <text x="84" y="52" font-weight="700" fill="currentColor">1. Spin-Wave</text>
        <text x="84" y="72" fill="currentColor" opacity="0.75">massless photon</text>
        <text x="84" y="92" fill="currentColor" opacity="0.75">no closed core</text>
        <text x="84" y="114" font-family="monospace" fill="var(--accent)">q = 0</text>

        <path d="M160 77 L194 77" stroke="currentColor" stroke-width="2"/>

        <rect x="202" y="22" width="144" height="110" rx="10" fill="none" stroke="currentColor" stroke-opacity="0.3"/>
        <text x="274" y="52" font-weight="700" fill="currentColor">2. Vortex Line</text>
        <text x="274" y="72" fill="currentColor" opacity="0.75">2π phase circulation</text>
        <text x="274" y="92" fill="currentColor" opacity="0.75">closed loop on diamond</text>
        <text x="274" y="114" font-family="monospace" fill="var(--c-blue)">π₁(T²)</text>

        <path d="M354 77 L388 77" stroke="currentColor" stroke-width="2"/>

        <rect x="396" y="22" width="224" height="110" rx="10" fill="none" stroke="var(--accent)" stroke-width="1.6"/>
        <text x="508" y="52" font-weight="700" fill="currentColor">3. Electron Mode (Dirac)</text>
        <text x="508" y="72" fill="currentColor" opacity="0.75">sublattice A/B spinor + twist</text>
        <text x="508" y="92" fill="currentColor" opacity="0.75">bare coupling V = R₀⁴</text>
        <text x="508" y="114" font-family="monospace" fill="var(--c-green)">4π double-cover spin-1/2</text>
      </g>
    </svg>
  `;
}

function initHeroElectron() {
  const c = document.getElementById('c-el-hero');
  if (!c) return;
  const cam = makeCamera({ yaw: 0.65, pitch: 0.35, distance: 6.2, focalLength: 450 });
  attachCameraControls(c, cam);
  const lat = diamondLattice({ nCells: 2, a: 1 });
  let twist = 1.0;

  const tEl = document.getElementById('t-el-twist');
  if (tEl) makeTunable(tEl, { min: 0.0, max: 2.0, step: 0.1, value: 1.0, format: (v) => v.toFixed(1), onChange: (v) => { twist = v; } });

  const ctx = setupHiDPICanvas(c, 560, 320);

  function frame() {
    const now = performance.now();
    const t = now * 0.0018;
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 320);

    const atoms = lat.atoms.map((a) => {
      const [x, y, z] = a.pos;
      const rRing = Math.hypot(x, y);
      const phi = Math.atan2(y, x);
      const theta = phi + twist * z * 1.4 - t;
      const hue = (((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 360;
      const nearRing = Math.abs(rRing - 0.55) < 0.35 && Math.abs(z) < 0.5;
      return {
        pos: a.pos,
        color: `hsl(${hue}, 70%, ${nearRing ? 52 : 65}%)`,
        radius: nearRing ? 0.16 : 0.09
      };
    });
    const bonds = lat.bonds.map((b) => ({ a: b.a, b: b.b, color: P.axis, width: 1.1 }));
    renderScene(ctx, 560, 320, { atoms, bonds }, cam);

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Chiral vortex ring mode on diamond (drag to rotate)', 16, 24);
  }
  runWhenVisible(c, frame);
}

function initWaveVsVortex() {
  const c = document.getElementById('c-el-compare');
  if (!c) return;
  let running = true;
  const btn = document.getElementById('btn-el-comp');
  if (btn) btn.addEventListener('click', () => { running = !running; btn.textContent = running ? 'Pause' : 'Play'; });

  const ctx = setupHiDPICanvas(c, 580, 230);
  let phase = 0;
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) phase += dt * 2.2;

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 230);

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Spin wave (photon): dissipates, Q = 0', 22, 24);
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 10; x++) {
        const px = 34 + x * 23, py = 52 + y * 23;
        const th = 0.5 * Math.sin(x * 0.65 - phase);
        ctx.strokeStyle = P.seriesB;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(th) * 9, py - Math.sin(th) * 9); ctx.stroke();
      }
    }

    ctx.fillStyle = P.text;
    ctx.fillText('Vortex defect (electron): topological core, Q = +1', 306, 24);
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 10; x++) {
        const px = 318 + x * 23, py = 52 + y * 23;
        const th = Math.atan2(y - 3, x - 4.5) + phase * 0.4;
        ctx.strokeStyle = Math.hypot(x - 4.5, y - 3) < 1.2 ? P.vortex : P.seriesA;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(th) * 9, py - Math.sin(th) * 9); ctx.stroke();
      }
    }
  }
  runWhenVisible(c, frame);
}

function initChirality() {
  const c = document.getElementById('c-chiral');
  if (!c) return;
  let handed = 1;
  const bL = document.getElementById('btn-chiral-l');
  const bR = document.getElementById('btn-chiral-r');
  if (bL) bL.addEventListener('click', () => { handed = -1; bL.classList.add('active'); bR?.classList.remove('active'); });
  if (bR) bR.addEventListener('click', () => { handed = 1; bR.classList.add('active'); bL?.classList.remove('active'); });

  const ctx = setupHiDPICanvas(c, 540, 220);

  function frame() {
    const now = performance.now();
    const t = now * 0.002;
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 540, 220);

    const cx = 270, cy = 115;
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(60, cy); ctx.lineTo(480, cy); ctx.stroke();

    ctx.strokeStyle = handed > 0 ? P.seriesA : P.seriesB;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
      const s = i / 180;
      const x = 80 + s * 380;
      const ang = s * Math.PI * 8 * handed - t;
      const y = cy + Math.sin(ang) * 48;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(handed > 0 ? 'Right-handed helicity (χ = +1, spin aligned with p)' : 'Left-handed helicity (χ = −1, spin anti-aligned with p)', 24, 28);
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initAssemblySvg();
  initHeroElectron();
  initWaveVsVortex();
  initChirality();
});
