import { setupHiDPICanvas, runWhenVisible, palette, R0 } from '../../common.js';
import '../glossary-terms.js';

(() => {
  const W = 680, H = 430;
  const canvas = document.getElementById('canvas-twins');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const etaSlider = document.getElementById('tw-eta-slider');
  const etaVal = document.getElementById('tw-eta-val');
  const readout = document.getElementById('tw-readout');

  const L = 8, N = 64, r = 5.9, dt = 0.05;
  let eta = parseFloat(etaSlider.value);
  const freeze = document.getElementById('tw-freeze');
  const pause = document.getElementById('tw-pause');
  let liveFrozen = false, paused = false, steps = 0, crossing = null;

  let seed = 12345;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

  const bonds = [];
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x;
    bonds.push([i, y * L + (x + 1) % L]);
    bonds.push([i, ((y + 1) % L) * L + x]);
  }

  let om, thF, thL, KF, KL, K0, hist;
  function reset() {
    seed = 12345;
    steps = 0; crossing = null; paused = false;
    pause.textContent = 'Pause';
    freeze.disabled = false;
    etaSlider.disabled = false;
    om = Array.from({ length: N }, () => 0.8 + (rnd() - 0.5) * 1.2);
    const th0 = Array.from({ length: N }, () => rnd() * Math.PI * 2);
    thF = th0.slice(); thL = th0.slice();
    KF = bonds.map(() => 0.5); KL = bonds.map(() => 0.5); K0 = 0.5;
    hist = []; liveFrozen = false;
  }
  reset();

  etaSlider.addEventListener('input', () => { eta = parseFloat(etaSlider.value); etaVal.textContent = eta.toFixed(2); });
  document.getElementById('tw-reset').addEventListener('click', reset);
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Resume' : 'Pause';
  });
  freeze.addEventListener('click', () => {
    liveFrozen = true;
    etaSlider.disabled = true;
    freeze.disabled = true;
  });

  function stepOne(th, Ks, learn) {
    const acc = new Float64Array(N);
    for (let b = 0; b < bonds.length; b++) {
      const i = bonds[b][0], j = bonds[b][1];
      const s = Math.sin(th[j] - th[i]);
      acc[i] += Ks[b] * s; acc[j] -= Ks[b] * s;
      if (learn) {
        const c = Math.cos(th[j] - th[i]);
        Ks[b] = Math.max(0, Ks[b] + eta * (R0(Math.max(0, Ks[b])) * c - 2 * Ks[b] / r) * dt);
      }
    }
    for (let i = 0; i < N; i++) th[i] += (om[i] + acc[i]) * dt;
  }

  function divergence() {
    let d = 0;
    for (let i = 0; i < N; i++) d += 1 - Math.cos(thL[i] - thF[i]);
    return d / N;
  }
  function wiringDrift() {
    let d = 0;
    for (let b = 0; b < bonds.length; b++) d += Math.abs(KL[b] - K0);
    return d / bonds.length;
  }

  function drawGrid(x0, y0, th, cell) {
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const b = (Math.cos(th[y * L + x]) + 1) / 2;
      ctx.fillStyle = `rgb(${40 + b * 215}, ${40 + b * 170}, ${50 + b * 80})`;
      ctx.fillRect(x0 + x * cell, y0 + y * cell, cell + 0.5, cell + 0.5);
    }
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, L * cell, L * cell);
  }

  function draw() {
    for (let s = 0; !paused && s < 3; s++) {
      stepOne(thF, KF, false);
      stepOne(thL, KL, !liveFrozen);
      steps++;
      if (crossing === null && divergence() >= 0.1) crossing = steps;
    }
    const d = divergence();
    if (!paused) hist.push(d); if (hist.length > 340) hist.shift();

    ctx.clearRect(0, 0, W, H);
    const cell = 21, gw = L * cell, top = 34;
    const lx = 90, rx = W - 90 - gw;

    ctx.fillStyle = palette.textSoft; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
    ctx.fillText('frozen (quenched)', lx + gw / 2, top - 10);
    ctx.fillText(liveFrozen ? 'frozen at its new strengths' : eta ? 'adaptive' : 'fixed at η = 0', rx + gw / 2, top - 10);
    drawGrid(lx, top, thF, cell);
    drawGrid(rx, top, thL, cell);

    const px0 = 90, pw = W - 180, py0 = top + gw + 26, ph = 120;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(px0, py0, pw, ph);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('divergence between the twins (0 = identical, 2 = opposite)', px0, py0 - 6);
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < hist.length; i++) {
      const x = px0 + (i / 339) * pw;
      const y = py0 + ph - Math.min(1, hist[i] / 2) * ph;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();

    readout.textContent = `Step ${steps} · D = ${d.toFixed(3)} · wiring drift = ${wiringDrift().toFixed(3)} · first D ≥ 0.1 at step ${crossing ?? "—"}`;
  }

  runWhenVisible(canvas, draw);
})();
