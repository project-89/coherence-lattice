import { setupHiDPICanvas, wireEquation, runWhenVisible, palette } from '../common.js';

wireEquation('eq-plm', {
  tau: {
    name: 'τ — Phase-Locked Mode (PLM) threshold',
    pronounce: '"tau"',
    description: 'Minimum local alignment required for a cluster of oscillators to qualify as an engaged phase-locked mode.',
  },
  R0: {
    name: 'R₀(K) — von Mises order parameter I₁(K)/I₀(K)',
    pronounce: '"R naught"',
    description: 'Thermal equilibrium alignment at coupling strength $K$.',
    link: '/curriculum/sections/06-von-mises.html',
    linkLabel: 'Built in Von Mises Primer →',
  },
  Kbkt: {
    name: 'K_BKT = 2/π — Kosterlitz–Thouless critical coupling',
    pronounce: '"K B-K-T"',
    description: 'Universal 2D vortex-unbinding wall $2/\\pi \\approx 0.63661977$.',
    link: '/curriculum/bkt-transition/',
    linkLabel: 'Built in BKT Primer →',
  },
  val: {
    name: '0.30320246 — canonical numerical value',
    pronounce: '"zero point three zero three two zero two four six"',
    description: 'Exact value of $I_1(2/\\pi)/I_0(2/\\pi)$, verified in Lean 4 (<code>Foundation.Bessel.band_edge_is_KBKT</code>).',
    link: '/physics/alpha/sections/06-plm-npd.html',
    linkLabel: 'Used in Track 5 (α = 1/137) →',
  },
});

(() => {
  const W = 680, H = 300;
  const canvas = document.getElementById('canvas-basins');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const depthSlider = document.getElementById('depth-slider');
  const depthVal = document.getElementById('depth-val');
  const readout = document.getElementById('basins-readout');

  const L = 20, N = L * L;
  let th = new Float32Array(N);
  let target = new Float32Array(N);
  let depth = parseFloat(depthSlider.value);

  function patternCross() {
    const p = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const onBar = (Math.abs(x - L / 2) < 2.5) || (Math.abs(y - L / 2) < 2.5);
        p[y * L + x] = onBar ? 0 : Math.PI;
      }
    }
    return p;
  }

  function patternStripes() {
    const p = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        p[y * L + x] = (((x + y) >> 2) & 1) ? 0 : Math.PI;
      }
    }
    return p;
  }

  function carve(pat) {
    target = pat;
    for (let i = 0; i < N; i++) th[i] = target[i] + (Math.random() - 0.5) * 0.6;
  }
  function scramble() {
    for (let i = 0; i < N; i++) th[i] = Math.random() * Math.PI * 2;
  }
  function partialCue() {
    for (let i = 0; i < N; i++) th[i] = (Math.random() < 0.5) ? target[i] : Math.random() * Math.PI * 2;
  }

  carve(patternCross());

  document.getElementById('store-cross').addEventListener('click', () => carve(patternCross()));
  document.getElementById('store-stripes').addEventListener('click', () => carve(patternStripes()));
  document.getElementById('scramble').addEventListener('click', scramble);
  document.getElementById('cue').addEventListener('click', partialCue);
  depthSlider.addEventListener('input', () => {
    depth = parseFloat(depthSlider.value);
    depthVal.textContent = depth.toFixed(2);
  });

  const Knbr = 0.55;
  function step() {
    const dt = 0.08, D = 0.05;
    const nt = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xm = (x - 1 + L) % L, xp = (x + 1) % L, ym = (y - 1 + L) % L, yp = (y + 1) % L;
        const nbr =
          Math.sin(th[y * L + xm] - th[i]) + Math.sin(th[y * L + xp] - th[i]) +
          Math.sin(th[ym * L + x] - th[i]) + Math.sin(th[yp * L + x] - th[i]);
        const mem = depth * Math.sin(target[i] - th[i]);
        const noise = (Math.random() - 0.5) * 2 * Math.sqrt(2 * D * dt);
        nt[i] = th[i] + (Knbr * nbr + mem) * dt + noise;
      }
    }
    th = nt;
  }

  function overlap() {
    let s = 0;
    for (let i = 0; i < N; i++) s += Math.cos(th[i] - target[i]);
    return (s / N + 1) / 2;
  }

  function drawGrid(x0, y0, arr, cell, ghost) {
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const b = (Math.cos(arr[y * L + x]) + 1) / 2;
        if (ghost) ctx.fillStyle = `rgb(${160 + b * 65}, ${156 + b * 60}, ${146 + b * 50})`;
        else ctx.fillStyle = `rgb(${40 + b * 215}, ${40 + b * 170}, ${50 + b * 80})`;
        ctx.fillRect(x0 + x * cell, y0 + y * cell, cell + 0.5, cell + 0.5);
      }
    }
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, L * cell, L * cell);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const cell = 11, gw = L * cell, top = 30;
    const stoX = 40, liveX = W - 40 - gw;

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 13px serif';
    ctx.textAlign = 'center';
    ctx.fillText('stored pattern (carved basin φ*)', stoX + gw / 2, top - 10);
    ctx.fillText('the network, settling', liveX + gw / 2, top - 10);

    drawGrid(stoX, top, target, cell, true);
    drawGrid(liveX, top, th, cell, false);

    const m = overlap();
    const bx = stoX + gw + 24, bw = liveX - bx - 24, by = top + gw / 2 - 6;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(bx, by, bw, 12);
    ctx.strokeRect(bx, by, bw, 12);
    ctx.fillStyle = palette.orange;
    ctx.fillRect(bx, by, m * bw, 12);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.textAlign = 'center';
    ctx.fillText('recall →', bx + bw / 2, by - 6);

    readout.textContent = `match m = ${m.toFixed(3)}`;
    step();
  }

  runWhenVisible(canvas, draw);
})();
