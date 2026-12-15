import { setupHiDPICanvas, wireEquation, runWhenVisible, palette, phaseColor, getTheme } from '../common.js';

wireEquation('eq-capital', {
  C: {
    name: '$C$ — coherence capital',
    pronounce: '"see"',
    description: 'Dimensionless product $C = I_\\phi \\cdot \\rho$. Large $C$ means the lattice holds local phase agreement and global phase diversity simultaneously.',
  },
  Iphase: {
    name: '$I_\\phi$ — phase alignment',
    pronounce: '"eye phi"',
    description: 'Average $\\cos(\\Delta\\theta)$ across neighboring bonds, clamped at $0$. Measures local synchrony; alone it would reward trivial unison.',
    link: '/foundations/sections/01-oscillators.html',
    linkLabel: 'Built in Core Law §01 →',
  },
  rho: {
    name: '$\\rho$ — circular diversity (structural richness proxy)',
    pronounce: '"rho"',
    description: 'Defined as $\\rho = 1 - |\\frac{1}{N}\\sum_j e^{i\\theta_j}| \\in [0, 1]$. Vanishes in global unison where every arrow points together.',
    link: '/curriculum/sections/free-energy-entropy.html',
    linkLabel: 'Compare Free Energy & Entropy →',
  },
});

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

function drawPhaseGrid(ctx, thetas, L, x0, y0, cell, isLight) {
  const arrowStroke = isLight ? 'rgba(246, 244, 239, 0.90)' : 'rgba(13, 16, 20, 0.86)';
  const len = cell * 0.34;
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const th = thetas[y * L + x];
      const rx = x0 + x * cell;
      const ry = y0 + y * cell;
      ctx.fillStyle = phaseColor(th, isLight, 0.92);
      ctx.fillRect(rx, ry, cell + 0.4, cell + 0.4);

      const cx = rx + cell * 0.5;
      const cy = ry + cell * 0.5;
      const dx = Math.cos(th) * len;
      const dy = Math.sin(th) * len;
      ctx.strokeStyle = arrowStroke;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(cx - dx * 0.65, cy - dy * 0.65);
      ctx.lineTo(cx + dx, cy + dy);
      ctx.stroke();

      // Tiny crisp arrowhead
      const head = Math.max(2.3, cell * 0.17);
      const a1 = th + 2.45;
      const a2 = th - 2.45;
      ctx.fillStyle = arrowStroke;
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy + dy);
      ctx.lineTo(cx + dx + Math.cos(a1) * head, cy + dy + Math.sin(a1) * head);
      ctx.lineTo(cx + dx + Math.cos(a2) * head, cy + dy + Math.sin(a2) * head);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// FIGURE A: Matched fixed couplings, from weak to strong
(() => {
  const canvas = document.getElementById('canvas-three');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);

  const L = 10, N = L * L;
  // Matched fixed-K comparison. Holding one field common isolates coupling.
  const panels = [0.02,0.64,3].map(K=>({
    K, label: 'K = ' + K.toFixed(2), thetas:new Float64Array(N),
    next:new Float64Array(N), omegas:new Float64Array(N)
  }));
  const pause = document.getElementById('three-pause');
  const scores = document.getElementById('three-scores');
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let steps = 0;
  function reset() {
    steps = 0;
    let state = 12345;
    const random = () => (state = (Math.imul(1664525,state)+1013904223)>>>0) / 4294967296;
    for(let i=0;i<N;i++) {
      const a = random()*2*Math.PI;
      const speed = .8 + .48*Math.cos((i%L)*2*Math.PI/L)
        + .4*Math.sin(Math.floor(i/L)*2*Math.PI/L) + .7*(random()-.5);
      for (const panel of panels) {
        panel.thetas[i] = a;
        panel.omegas[i] = speed;
      }
    }
  }
  function setPaused(value) {
    paused=value;
    pause.textContent = value ? 'Play' : 'Pause';
  }
  pause.addEventListener('click',()=>setPaused(!paused));
  document.getElementById('three-replay').addEventListener('click',()=>{
    reset();
    setPaused(false);
  });
  reset();
  setPaused(paused);

  function stepPanel(p) {
    const dt = 0.04;
    const th = p.thetas;
    const nt = p.next;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xm = (x - 1 + L) % L, xp = (x + 1) % L;
        const ym = (y - 1 + L) % L, yp = (y + 1) % L;
        const d = p.omegas[i] + p.K * (
          Math.sin(th[y * L + xm] - th[i]) +
          Math.sin(th[y * L + xp] - th[i]) +
          Math.sin(th[ym * L + x] - th[i]) +
          Math.sin(th[yp * L + x] - th[i])
        );
        nt[i] = th[i] + d * dt;
      }
    }
    p.thetas = nt;
    p.next = th;
  }

  function draw() {
    const isLight = getTheme() === 'light';
    ctx.clearRect(0, 0, 680, 380);
    const cell = 18, gridW = L * cell, padX = (680 - 3 * gridW) / 4, y0 = 32;

    const values = [];
    panels.forEach((p, idx) => {
      const x0 = padX + idx * (gridW + padX);
      drawPhaseGrid(ctx, p.thetas, L, x0, y0, cell, isLight);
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
      ctx.fillStyle = palette.seriesB;
      ctx.fillText(m.Ipos.toFixed(3), x0 + gridW, my);
      ctx.fillStyle = palette.burgundy;
      ctx.fillText(m.rho.toFixed(3), x0 + gridW, my + 28);
      ctx.fillStyle = palette.seriesA;
      ctx.fillText(m.C.toFixed(3), x0 + gridW, my + 56);

      const barW = gridW, barH = 5;
      [
        [m.Ipos, my + 5, palette.seriesB, 1],
        [m.rho, my + 33, palette.burgundy, 1],
        [m.C, my + 61, palette.seriesA, 1],
      ].forEach(([v, by, color, vmax]) => {
        ctx.fillStyle = palette.bgSoft;
        ctx.strokeStyle = palette.grid;
        ctx.lineWidth = 0.5;
        ctx.fillRect(x0, by, barW, barH);
        ctx.strokeRect(x0, by, barW, barH);
        ctx.fillStyle = color;
        ctx.fillRect(x0, by, Math.min(1, v / vmax) * barW, barH);
      });

      values.push(m.C.toFixed(2));
      if (!paused) stepPanel(p);
    });
    scores.textContent = 'Step ' + steps + ' · scores from left to right ' + values.join(' · ');
    if (!paused) steps++;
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
  let nextThetas = new Float32Array(N);
  const omegas = new Float32Array(N);
  let K = parseFloat(kSlider.value);
  kVal.textContent = K.toFixed(2);

  function newFreqs() {
    const phi = Math.random() * Math.PI * 2;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const dom = 0.45 * Math.cos((2 * Math.PI * x) / L + phi) + 0.35 * Math.sin((2 * Math.PI * y) / L - phi);
        omegas[i] = 0.8 + dom + (Math.random() - 0.5) * 0.9;
      }
    }
  }
  const history = [];
  function resetThetas() {
    history.length = 0;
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
        nextThetas[i] = thetas[i] + d * dt;
      }
    }
    const swap = thetas;
    thetas = nextThetas;
    nextThetas = swap;
  }

  function draw() {
    const isLight = getTheme() === 'light';
    ctx.clearRect(0, 0, 680, 440);

    const cell = 16, gridW = L * cell, x0 = 30, y0 = 30;
    drawPhaseGrid(ctx, thetas, L, x0, y0, cell, isLight);
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, gridW, gridW);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText('phase field', x0 + gridW / 2, y0 - 10);

    const m = computeMetrics(thetas, L);
    readout.textContent = `I_φ = ${m.Ipos.toFixed(3)} · ρ = ${m.rho.toFixed(3)} · C = ${m.C.toFixed(3)}`;

    const bx0 = 290, bw = 110, bh = 16;
    const barSet = [
      ['I_φ', m.Ipos, 1, palette.seriesB, y0 + 30],
      ['ρ', m.rho, 1, palette.burgundy, y0 + 80],
      ['C', m.C, 1, palette.seriesA, y0 + 130],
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
      ctx.globalAlpha = 0.28 + level * 0.7;
      ctx.strokeStyle = palette.seriesA;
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
    ctx.fillStyle = palette.seriesA;
    ctx.beginPath();
    ctx.arc(dx, dy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.bg;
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

    ctx.fillStyle = palette.seriesA;
    ctx.font = 'italic 10px serif';
    ctx.textAlign = 'center';
    ctx.fillText('contours of C', pX0 + pW / 2, pY0 - 10);

    step();

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'left';
    history.push(m.C);
    if (history.length > 300) history.shift();
    ctx.fillText('Coherence capital · last 300 steps', 30, 291);
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    for (const v of [0,.5,1]) {
      const y=404-96*v;
      ctx.fillText(String(v),30,y+4);
      ctx.beginPath(); ctx.moveTo(60,y); ctx.lineTo(650,y); ctx.stroke();
    }
    ctx.strokeStyle = palette.seriesA;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    history.forEach((value,i)=>ctx.lineTo(60+590*i/299,404-96*value));
    ctx.stroke();
  }

  runWhenVisible(canvas, draw);
})();
