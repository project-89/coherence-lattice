import { setupHiDPICanvas, runWhenVisible, makeSlider, palette, K_BKT } from '../../common.js';

function wrap(a) {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

// ============================================================
// FIG 1: measured energy vs ln R against entropy 2 ln R
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-ledger');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 420);
  const readout = document.getElementById('ledger-readout');
  let K = 0.64;

  const N = 141, c = (N - 1) / 2 + 0.5;
  const RS = [3, 4.5, 7, 10, 15, 22, 32, 46, 65];
  const E1 = (() => {
    const th = new Float64Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) th[y * N + x] = Math.atan2(y - c, x - c);
    return RS.map(R => {
      let E = 0;
      for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) {
        if (Math.hypot(x - c, y - c) > R) continue;
        const i = y * N + x;
        E += 1 - Math.cos(wrap(th[i + 1] - th[i]));
        E += 1 - Math.cos(wrap(th[i + N] - th[i]));
      }
      return E;
    });
  })();

  const slope1 = (() => {
    const xs = RS.slice(2).map(r => Math.log(r)), ys = E1.slice(2);
    const n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) * (xs[i] - mx); }
    return num / den;
  })();

  makeSlider(document.getElementById('ledger-controls'), {
    label: 'K (stiffness)', min: 0.2, max: 1.2, step: 0.005, value: 0.64,
    onChange: v => { K = v; },
  });

  function draw() {
    ctx.clearRect(0, 0, 680, 420);
    const x0 = 70, y0 = 40, w = 560, h = 300;
    const lnMin = Math.log(2.5), lnMax = Math.log(75);
    const yMax = Math.max(2 * lnMax, 1.25 * Math.PI * lnMax) + 2;
    const X = ln => x0 + (ln - lnMin) / (lnMax - lnMin) * w;
    const Y = v => y0 + h - Math.max(0, v) / yMax * h;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, h);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('ln R (system size, logarithmic) →', x0 + w / 2, y0 + h + 30);
    ctx.save(); ctx.translate(x0 - 40, y0 + h / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('cost / payoff', 0, 0); ctx.restore();

    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(lnMin), Y(2 * lnMin)); ctx.lineTo(X(lnMax), Y(2 * lnMax)); ctx.stroke();
    ctx.fillStyle = palette.blue; ctx.font = '12px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText('payoff 2·ln R', X(lnMax) - 118, Y(2 * lnMax) - 8);

    ctx.fillStyle = palette.orange;
    RS.forEach((R, i) => {
      ctx.beginPath(); ctx.arc(X(Math.log(R)), Y(K * E1[i]), 4, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
    const b = K * (E1[4] - Math.PI * slope1 / Math.PI * Math.log(RS[4]));
    ctx.beginPath();
    ctx.moveTo(X(lnMin), Y(K * slope1 * lnMin + b));
    ctx.lineTo(X(lnMax), Y(K * slope1 * lnMax + b));
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = palette.orange;
    ctx.fillText('cost (measured, slope ≈ πK)', X(lnMin) + 8, Y(K * slope1 * lnMax + b) + (K > 0.63 ? -8 : 18));

    const eSlope = K * slope1;
    const verdict = Math.abs(K - K_BKT) < 0.012 ? 'THE WALL — slopes tie'
      : eSlope > 2 ? 'cost wins at every scale — vortices only in bound pairs'
      : 'payoff wins at every scale — free vortices proliferate';
    ctx.fillStyle = palette.textSoft; ctx.font = 'italic 13px serif'; ctx.textAlign = 'left';
    ctx.fillText(verdict, x0 + 10, y0 + 22);

    readout.textContent = `measured slope/K = ${slope1.toFixed(3)} (π = 3.142) · at this K: cost slope ${eSlope.toFixed(2)} vs payoff 2 · tie at K = 2/π = ${K_BKT.toFixed(3)}`;
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG 2: live thermal lattice with plaquette vortex markers
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-sim');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const readout = document.getElementById('sim-readout');
  const L = 28;
  let th = new Float64Array(L * L);
  let K = 0.5;
  let slider;

  function scatter() { for (let i = 0; i < L * L; i++) th[i] = Math.random() * 2 * Math.PI; }
  scatter();

  slider = makeSlider(document.getElementById('sim-controls'), {
    label: 'K (bond coupling)', min: 0.2, max: 1.5, step: 0.01, value: 0.5,
    onChange: v => { K = v; },
  });
  document.getElementById('sim-below').addEventListener('click', () => { K = 0.5; slider.value = 0.5; });
  document.getElementById('sim-above').addEventListener('click', () => { K = 1.2; slider.value = 1.2; });
  document.getElementById('sim-rescatter').addEventListener('click', scatter);

  function gauss() {
    const u = Math.max(Math.random(), 1e-12), v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function step() {
    const dt = 0.04, noise = Math.sqrt(2 * 1.0 * dt);
    const nt = new Float64Array(L * L);
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const i = y * L + x;
      const xp = (x + 1) % L, xm = (x + L - 1) % L, yp = (y + 1) % L, ym = (y + L - 1) % L;
      const d = K * (Math.sin(th[y * L + xp] - th[i]) + Math.sin(th[y * L + xm] - th[i]) + Math.sin(th[yp * L + x] - th[i]) + Math.sin(th[ym * L + x] - th[i]));
      nt[i] = th[i] + d * dt + noise * gauss();
    }
    th = nt;
  }
  function vortices() {
    const out = [];
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const xp = (x + 1) % L, yp = (y + 1) % L;
      const a = th[y * L + x], b2 = th[y * L + xp], c2 = th[yp * L + xp], d2 = th[yp * L + x];
      const w = wrap(b2 - a) + wrap(c2 - b2) + wrap(d2 - c2) + wrap(a - d2);
      if (Math.abs(w) > 3) out.push({ x: x + 0.5, y: y + 0.5, q: Math.sign(w) });
    }
    return out;
  }

  let nvEMA = null;

  function draw() {
    for (let s = 0; s < 6; s++) step();
    ctx.clearRect(0, 0, 680, 440);
    const x0 = 160, y0 = 20, w = 380, cell = w / L;
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const t = th[y * L + x];
      const hue = ((wrap(t) + Math.PI) / (2 * Math.PI)) * 360;
      ctx.fillStyle = `hsla(${hue.toFixed(0)}, 34%, 40%, 0.5)`;
      ctx.fillRect(x0 + x * cell, y0 + y * cell, cell + 0.5, cell + 0.5);
    }
    ctx.strokeStyle = palette.text; ctx.lineWidth = 1.2;
    for (let y = 1; y < L; y += 2) for (let x = 1; x < L; x += 2) {
      const t = th[y * L + x];
      const cx = x0 + (x + 0.5) * cell, cy = y0 + (y + 0.5) * cell, len = cell * 0.75;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(t) * len, cy - Math.sin(t) * len);
      ctx.lineTo(cx + Math.cos(t) * len, cy + Math.sin(t) * len);
      ctx.stroke();
    }
    const vs = vortices();
    vs.forEach(v => {
      ctx.fillStyle = v.q > 0 ? palette.orange : palette.purple;
      ctx.beginPath(); ctx.arc(x0 + v.x * cell, y0 + v.y * cell, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.5; ctx.stroke();
    });
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, w, w);

    nvEMA = nvEMA === null ? vs.length : 0.95 * nvEMA + 0.05 * vs.length;
    const regime = K < 0.75 ? 'a gas of free vortices' : K < 1.05 ? 'thinning out (crossover)' : 'rare, bound, short-lived';
    readout.textContent = `K = ${K.toFixed(2)} · vortices now: ${vs.length} (mean ${nvEMA.toFixed(0)}) · ${regime}`;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('orange +1 · purple −1 · found by measuring every plaquette’s winding', x0 + w / 2, y0 + w + 22);
  }
  runWhenVisible(canvas, draw);
})();
