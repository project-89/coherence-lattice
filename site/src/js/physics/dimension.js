import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 14: Why Dimension d = 3
   Interactive d-dial + 3-atom Velocity-Verlet orbit stability sim.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible } from '../common.js';

function initDimensionDial() {
  const c = document.getElementById('c-dim-dial');
  if (!c) return;
  let d = 3;
  const ro = document.getElementById('r-dim-dial');

  const dEl = document.getElementById('t-dim-d');
  if (dEl) makeTunable(dEl, { min: 1, max: 6, step: 1, value: 3, format: (v) => `d = ${v}`, onChange: (v) => { d = v; draw(); } });

  const VERDICT = {
    1: 'd = 1: Point defects cannot sustain knotted loops; no vortex dipole pair.',
    2: 'd = 2: Bound BKT pairs exist, but logarithmic force never yields compact 3D closed vortex filaments.',
    3: 'd = 3: Unique spatial dimension combining inverse-square flux (1/r^{d-1} = 1/r²), knotted vortex loops (π₁ links), and stable Bertrand orbits!',
    4: 'd = 4: Gravity/Coulomb goes as 1/r³ — circular orbits become unstable under perturbation (no bound atoms).',
    5: 'd = 5: 1/r⁴ central potentials collapse or escape unconditionally.',
    6: 'd = 6: Rapid radial falloff destroys long-range phase-locked bound states.'
  };

  const ctx = setupHiDPICanvas(c, 560, 230);

  function draw() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 230);

    const x0 = 42, y0 = 36, pw = 250, ph = 155;
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(x0, y0 + ph); ctx.lineTo(x0 + pw, y0 + ph); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + ph); ctx.stroke();

    // Effective radial potential V_eff(r) = L^2 / (2 r^2) - 1 / r^{d-2}
    ctx.strokeStyle = d === 3 ? P.green : P.vortex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let started = false;
    for (let i = 1; i <= 100; i++) {
      const r = 0.45 + (i / 100) * 3.0;
      const cent = 0.55 / (r * r);
      const attr = d === 2 ? Math.log(r) : (d === 1 ? -r : -1.0 / Math.pow(r, Math.max(0.1, d - 2)));
      const v = cent + (d === 2 ? 0.5 * Math.log(r) : attr);
      const px = x0 + (i / 100) * pw;
      const py = y0 + ph * 0.58 - Math.max(-0.9, Math.min(0.9, v)) * (ph * 0.42);
      if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
    }
    ctx.stroke();

    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Effective Orbit Potential V_eff(r) in d = ${d}`, x0, 22);

    ctx.fillStyle = P.text;
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Spatial Dimension d = ${d}`, 320, 58);
    ctx.fillStyle = P.textSoft;
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    const words = (VERDICT[d] || '').split(' ');
    let line = '', yy = 86;
    for (const w of words) {
      if ((line + w).length > 32) { ctx.fillText(line, 320, yy); line = w + ' '; yy += 18; }
      else line += w + ' ';
    }
    if (line) ctx.fillText(line, 320, yy);

    if (ro) ro.innerHTML = `<span>Dimension <code>d = ${d}</code></span><span>Force law: <code>1/r^${d - 1}</code></span><span>Orbit stability: <strong>${d === 3 ? 'STABLE WELL' : (d < 3 ? 'CONFINED' : 'UNSTABLE')}</strong></span>`;
  }
  runWhenVisible(c, draw);
  document.addEventListener('themechange', draw);
}

function initAtomsVerlet() {
  const c = document.getElementById('c-atoms');
  if (!c) return;
  let running = true;
  const bP = document.getElementById('btn-at-play');
  const bR = document.getElementById('btn-at-reset');

  // 3 panels: d=2 (log), d=3 (1/r stable ellipse), d=4 (1/r^2 unstable)
  const states = [
    { d: 2, x: 1.0, y: 0, vx: 0, vy: 0.72, trail: [] },
    { d: 3, x: 1.0, y: 0, vx: 0, vy: 0.82, trail: [] },
    { d: 4, x: 1.0, y: 0, vx: 0, vy: 0.92, trail: [] }
  ];
  function reset() {
    states[0] = { d: 2, x: 1.0, y: 0, vx: 0, vy: 0.72, trail: [] };
    states[1] = { d: 3, x: 1.0, y: 0, vx: 0, vy: 0.82, trail: [] };
    states[2] = { d: 4, x: 1.0, y: 0, vx: 0, vy: 0.92, trail: [] };
  }
  if (bP) bP.addEventListener('click', () => { running = !running; bP.textContent = running ? 'Pause' : 'Play'; });
  if (bR) bR.addEventListener('click', reset);

  function accel(s) {
    const r2 = Math.max(0.06, s.x * s.x + s.y * s.y);
    const r = Math.sqrt(r2);
    const fMag = s.d === 2 ? (0.8 / r) : (s.d === 3 ? (0.9 / r2) : (0.85 / (r2 * r)));
    return [-fMag * (s.x / r), -fMag * (s.y / r)];
  }

  const ctx = setupHiDPICanvas(c, 580, 210);

  function frame() {
    if (running) {
      const dt = 0.028;
      for (const s of states) {
        const [ax1, ay1] = accel(s);
        s.x += s.vx * dt + 0.5 * ax1 * dt * dt;
        s.y += s.vy * dt + 0.5 * ay1 * dt * dt;
        const [ax2, ay2] = accel(s);
        s.vx += 0.5 * (ax1 + ax2) * dt;
        s.vy += 0.5 * (ay1 + ay2) * dt;
        if (Math.hypot(s.x, s.y) > 2.2) { s.x *= 0.45; s.y *= 0.45; }
        s.trail.push([s.x, s.y]);
        if (s.trail.length > 90) s.trail.shift();
      }
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 210);

    states.forEach((s, idx) => {
      const cx = 98 + idx * 190, cy = 112, sc = 56;
      ctx.fillStyle = P.text;
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.d === 3 ? 'd = 3 (closed stable ellipse)' : (s.d === 2 ? 'd = 2 (precessing log orbit)' : 'd = 4 (unstable spiral)'), cx, 24);

      ctx.fillStyle = P.accent;
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();

      if (s.trail.length > 1) {
        ctx.strokeStyle = s.d === 3 ? P.green : (s.d === 2 ? P.blue : P.vortex);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        s.trail.forEach(([tx, ty], i) => {
          if (i === 0) ctx.moveTo(cx + tx * sc, cy + ty * sc);
          else ctx.lineTo(cx + tx * sc, cy + ty * sc);
        });
        ctx.stroke();
      }
      ctx.fillStyle = s.d === 3 ? P.green : P.vortex;
      ctx.beginPath(); ctx.arc(cx + s.x * sc, cy + s.y * sc, 5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.textAlign = 'left';
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initDimensionDial();
  initAtomsVerlet();
});
