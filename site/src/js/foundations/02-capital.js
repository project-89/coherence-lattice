import { setupHiDPICanvas, wireEquation, runWhenVisible, palette } from '../common.js';

wireEquation('eq-capital', {
  C: {
    name: 'C — coherence capital',
    pronounce: '"see"',
    description: 'Dimensionless product $C = I_\\phi \\cdot \\rho$. Large $C$ means the lattice holds local phase agreement and global phase diversity simultaneously.',
  },
  Iphase: {
    name: 'I_φ — phase alignment',
    pronounce: '"eye phi"',
    description: 'Average $\\cos(\\Delta\\theta)$ across neighboring bonds, clamped at $0$. Measures local synchrony; alone it would reward trivial unison.',
    link: '/foundations/sections/01-oscillators.html',
    linkLabel: 'Built in Core Law §01 →',
  },
  rho: {
    name: 'ρ — circular diversity (structural richness proxy)',
    pronounce: '"rho"',
    description: 'Defined as $\\rho = 1 - |\\frac{1}{N}\\sum_j e^{i\\theta_j}| \\in [0, 1]$. Vanishes in global unison where every arrow points together.',
    link: '/curriculum/sections/free-energy-entropy.html',
    linkLabel: 'Compare Free Energy & Entropy →',
  },
});

// Compute global I_phase and circular diversity rho = 1 - |mean resultant|
// matching coherenceMetrics() in js/common.js.
function computeMetrics(thetas, L, periodic = true) {
  let s = 0, n = 0;
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      const xr = periodic ? (x + 1) % L : (x + 1 < L ? x + 1 : -1);
      const yd = periodic ? (y + 1) % L : (y + 1 < L ? y + 1 : -1);
      if (xr >= 0) { s += Math.cos(thetas[y * L + xr] - thetas[i]); n++; }
      if (yd >= 0) { s += Math.cos(thetas[yd * L + x] - thetas[i]); n++; }
    }
  }
  const Iphase = n ? s / n : 0;
  let cs = 0, sn = 0;
  const nAll = L * L;
  for (let i = 0; i < nAll; i++) {
    cs += Math.cos(thetas[i]);
    sn += Math.sin(thetas[i]);
  }
  const rho = Math.max(0, 1 - Math.sqrt(cs * cs + sn * sn) / nAll);
  const Ipos = Math.max(0, Iphase);
  const C = Ipos * rho;
  return { Iphase, Ipos, rho, C };
}

// FIGURE A: Three-regime comparison
(() => {
  const canvas = document.getElementById('canvas-three');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);

  const L = 10, N = L * L;
  const panels = [
    { label: 'chaos (K = 0.02)',                  K: 0.02, thetas: new Float32Array(N), omegas: new Float32Array(N) },
    { label: 'coordinated complexity (K = 0.20)', K: 0.20, thetas: new Float32Array(N), omegas: new Float32Array(N) },
    { label: 'trivial unison (K = 3.00)',         K: 3.00, thetas: new Float32Array(N), omegas: new Float32Array(N), alignedInit: true },
  ];

  const initThetas = Array.from({ length: N }, () => Math.random() * Math.PI * 2);
  const initOmegas = Array.from({ length: N }, () => 0.8 + (Math.random() - 0.5) * 1.2);

  panels.forEach((p) => {
    for (let i = 0; i < N; i++) {
      p.thetas[i] = p.alignedInit ? 1.0 + (Math.random() - 0.5) * 0.2 : initThetas[i];
      p.omegas[i] = initOmegas[i];
    }
  });

  function stepPanel(p) {
    const dt = 0.04;
    const newT = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xm = (x - 1 + L) % L, xp = (x + 1) % L;
        const ym = (y - 1 + L) % L, yp = (y + 1) % L;
        const d = p.omegas[i] + p.K * (
          Math.sin(p.thetas[y * L + xm] - p.thetas[i]) +
          Math.sin(p.thetas[y * L + xp] - p.thetas[i]) +
          Math.sin(p.thetas[ym * L + x] - p.thetas[i]) +
          Math.sin(p.thetas[yp * L + x] - p.thetas[i])
        );
        newT[i] = p.thetas[i] + d * dt;
      }
    }
    p.thetas = newT;
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 380);
    const cell = 18, gridW = L * cell, padX = (680 - 3 * gridW) / 4, y0 = 32;

    panels.forEach((p, idx) => {
      const x0 = padX + idx * (gridW + padX);
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          const b = (Math.cos(p.thetas[y * L + x]) + 1) / 2;
          ctx.fillStyle = `rgb(${40 + b * 215}, ${40 + b * 170}, ${50 + b * 80})`;
          ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
        }
      }
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, y0, gridW, gridW);

      ctx.fillStyle = palette.textSoft;
      ctx.font = 'italic 12.5px serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, x0 + gridW / 2, y0 - 10);

      const m = computeMetrics(p.thetas, L);
      const my = y0 + gridW + 18;
      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 11px serif';
      ctx.textAlign = 'left';
      ctx.fillText('I_φ', x0, my);
      ctx.fillText('ρ', x0, my + 28);
      ctx.fillText('C', x0, my + 56);

      ctx.font = '11px "SF Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillStyle = palette.blue;
      ctx.fillText(m.Ipos.toFixed(3), x0 + gridW, my);
      ctx.fillStyle = palette.burgundy;
      ctx.fillText(m.rho.toFixed(3), x0 + gridW, my + 28);
      ctx.fillStyle = palette.orange;
      ctx.fillText(m.C.toFixed(3), x0 + gridW, my + 56);

      const barW = gridW, barH = 5;
      [
        [m.Ipos, my + 5, palette.blue, 1],
        [m.rho, my + 33, palette.burgundy, 1],
        [m.C, my + 61, palette.orange, 0.6],
      ].forEach(([v, by, color, vmax]) => {
        ctx.fillStyle = palette.bgSoft;
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 0.5;
        ctx.fillRect(x0, by, barW, barH);
        ctx.strokeRect(x0, by, barW, barH);
        ctx.fillStyle = color;
        ctx.fillRect(x0, by, Math.min(1, v / vmax) * barW, barH);
      });

      stepPanel(p);
    });
  }

  runWhenVisible(canvas, draw);
})();

// FIGURE B: Live (I_φ, ρ) phase portrait & K slider
(() => {
  const canvas = document.getElementById('canvas-capital');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const kSlider = document.getElementById('cap-k-slider');
  const kVal = document.getElementById('cap-k-val');
  const resetBtn = document.getElementById('cap-reset');
  const newFreqsBtn = document.getElementById('cap-new-freqs');
  const readout = document.getElementById('cap-readout');

  const L = 14, N = L * L;
  let thetas = new Float32Array(N);
  const omegas = new Float32Array(N);
  let K = parseFloat(kSlider.value);
  kVal.textContent = K.toFixed(2);

  function newFreqs() {
    for (let i = 0; i < N; i++) omegas[i] = 0.8 + (Math.random() - 0.5) * 1.2;
  }
  function resetThetas() {
    for (let i = 0; i < N; i++) thetas[i] = Math.random() * Math.PI * 2;
  }
  newFreqs();
  resetThetas();

  kSlider.addEventListener('input', () => {
    K = parseFloat(kSlider.value);
    kVal.textContent = K.toFixed(2);
  });
  resetBtn.addEventListener('click', resetThetas);
  newFreqsBtn.addEventListener('click', () => { newFreqs(); resetThetas(); });

  function step() {
    const dt = 0.04;
    const newT = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xm = (x - 1 + L) % L, xp = (x + 1) % L;
        const ym = (y - 1 + L) % L, yp = (y + 1) % L;
        const d = omegas[i] + K * (
          Math.sin(thetas[y * L + xm] - thetas[i]) +
          Math.sin(thetas[y * L + xp] - thetas[i]) +
          Math.sin(thetas[ym * L + x] - thetas[i]) +
          Math.sin(thetas[yp * L + x] - thetas[i])
        );
        newT[i] = thetas[i] + d * dt;
      }
    }
    thetas = newT;
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 440);

    const cell = 16, gridW = L * cell, x0 = 30, y0 = 30;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const b = (Math.cos(thetas[y * L + x]) + 1) / 2;
        ctx.fillStyle = `rgb(${40 + b * 215}, ${40 + b * 170}, ${50 + b * 80})`;
        ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
      }
    }
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, gridW, gridW);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText('the network (live)', x0 + gridW / 2, y0 - 10);

    const m = computeMetrics(thetas, L);
    readout.textContent = `I_φ = ${m.Ipos.toFixed(3)} · ρ = ${m.rho.toFixed(3)} · C = ${m.C.toFixed(3)}`;

    const bx0 = 290, bw = 110, bh = 16;
    const barSet = [
      ['I_φ', m.Ipos, 1, palette.blue, y0 + 30],
      ['ρ', m.rho, 1, palette.burgundy, y0 + 80],
      ['C', m.C, 0.6, palette.orange, y0 + 130],
    ];
    barSet.forEach(([label, val, vmax, color, by]) => {
      ctx.fillStyle = palette.bgSoft;
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1;
      ctx.fillRect(bx0, by, bw, bh);
      ctx.strokeRect(bx0, by, bw, bh);
      ctx.fillStyle = color;
      ctx.fillRect(bx0, by, Math.min(1, val / vmax) * bw, bh);
      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 12px serif';
      ctx.textAlign = 'right';
      ctx.fillText(label, bx0 - 6, by + bh / 2 + 4);
      ctx.fillStyle = color;
      ctx.font = '12px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(val.toFixed(3), bx0 + bw + 6, by + bh / 2 + 4);
    });

    const pX0 = 460, pY0 = 30, pW = 195, pH = 195;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(pX0, pY0, pW, pH);

    const contourLevels = [0.10, 0.20, 0.30, 0.40, 0.50];
    contourLevels.forEach((level) => {
      ctx.save();
      ctx.globalAlpha = 0.25 + level * 0.7;
      ctx.strokeStyle = palette.orange;
      ctx.lineWidth = 1;
      ctx.beginPath();
      let first = true;
      for (let i = 1; i <= 100; i++) {
        const iph = i / 100;
        const r = level / iph;
        if (r > 1) continue;
        const xp = pX0 + iph * pW;
        const yp = pY0 + pH - r * pH;
        if (first) { ctx.moveTo(xp, yp); first = false; }
        else ctx.lineTo(xp, yp);
      }
      ctx.stroke();
      ctx.restore();
    });

    const dx = pX0 + m.Ipos * pW;
    const dy = pY0 + pH - m.rho * pH;
    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(dx, dy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.bgSoft;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.textAlign = 'center';
    ctx.fillText('I_φ →', pX0 + pW / 2, pY0 + pH + 18);
    ctx.save();
    ctx.translate(pX0 - 18, pY0 + pH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('ρ →', 0, 0);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillText('0', pX0 - 4, pY0 + pH + 16);
    ctx.fillText('1', pX0 + pW - 4, pY0 + pH + 16);
    ctx.fillText('1', pX0 - 12, pY0 + 6);

    ctx.fillStyle = palette.orange;
    ctx.font = 'italic 10px serif';
    ctx.textAlign = 'center';
    ctx.fillText('contours of C', pX0 + pW / 2, pY0 - 10);

    step();

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'left';
    ctx.fillText('The dot is your state. The curves are lines of equal C = I_φ · ρ.', 30, y0 + gridW + 40);
    ctx.fillText('C peaks where the dot sits on the largest-C contour it can reach.', 30, y0 + gridW + 58);
  }

  runWhenVisible(canvas, draw);
})();
