import { setupHiDPICanvas, runWhenVisible, palette, R0, K_BKT } from '../../common.js';
import '../glossary-terms.js';

// ============================================================
// FIG 1: correlation vs distance, two live thermal lattices
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-corr');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const readout = document.getElementById('corr-readout');
  const L = 32, RS = [1, 2, 3, 4, 6, 8, 10, 12];

  function makeSim(K) {
    const th = new Float64Array(L * L);
    for (let i = 0; i < L * L; i++) th[i] = Math.random() * 2 * Math.PI;
    return { K, th, acc: RS.map(() => 0), n: 0 };
  }
  let simLo = makeSim(0.5), simHi = makeSim(1.2);
  const pause = document.getElementById('corr-pause');
  let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = () => { pause.textContent = paused ? 'Play' : 'Pause'; };
  label();
  pause.addEventListener('click', () => { paused = !paused; label(); });
  function warmBoth() {
    simHi.th.set(simLo.th);
    for (let s = 0; s < 120; s++) stepBoth();
    accumulate(simLo);
    accumulate(simHi);
  }
  warmBoth();
  document.getElementById('corr-rescatter').addEventListener('click', () => {
    simLo = makeSim(0.5); simHi = makeSim(1.2);
    warmBoth();
    draw();
  });

  function gauss() {
    const u = Math.max(Math.random(), 1e-12), v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function stepBoth() {
    const kicks = Float64Array.from(simLo.th, gauss);
    step(simLo, kicks);
    step(simHi, kicks);
  }
  function step(sim, kicks) {
    const dt = 0.04, noise = Math.sqrt(2 * dt);
    const { th, K } = sim;
    const nt = new Float64Array(L * L);
    for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
      const i = y * L + x;
      const xp = (x + 1) % L, xm = (x + L - 1) % L, yp = (y + 1) % L, ym = (y + L - 1) % L;
      const d = K * (Math.sin(th[y * L + xp] - th[i]) + Math.sin(th[y * L + xm] - th[i]) + Math.sin(th[yp * L + x] - th[i]) + Math.sin(th[ym * L + x] - th[i]));
      nt[i] = th[i] + d * dt + noise * kicks[i];
    }
    sim.th = nt;
  }
  function accumulate(sim) {
    const { th } = sim;
    RS.forEach((r, k) => {
      let c = 0;
      for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
        const a = th[y*L+x];
        c += (Math.cos(th[y*L+(x+r)%L] - a) + Math.cos(th[((y+r)%L)*L+x] - a))/2;
      }
      sim.acc[k] += c / (L * L);
    });
    sim.n++;
  }

  function draw() {
    if (!paused) {
      for (let s = 0; s < 5; s++) stepBoth();
      accumulate(simLo); accumulate(simHi);
    }

    ctx.clearRect(0, 0, 680, 440);
    const x0 = 80, y0 = 40, w = 540, h = 320;
    const X = r => x0 + (r - 1) / (RS[RS.length - 1] - 1) * w;
    const lower = Math.min(-0.1, ...[simLo,simHi].flatMap(s=>s.acc.map(v=>v/s.n-0.02)));
    const Y = c => y0 + h - (c-lower)/(1-lower)*h;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, h);
    ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(x0, Y(0)); ctx.lineTo(x0 + w, Y(0)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    for (const r of RS) ctx.fillText(String(r),X(r),y0+h+15);
    ctx.fillText('distance r (lattice steps) →', x0 + w / 2, y0 + h + 30);
    ctx.save(); ctx.translate(x0 - 48, y0 + h / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('mean agreement cos(Δθ)', 0, 0); ctx.restore();
    [0, 0.5, 1].forEach(v => {
      ctx.fillStyle = palette.textFaint; ctx.font = '10px "SF Mono", monospace'; ctx.textAlign = 'right';
      ctx.fillText(v.toFixed(1), x0 - 6, Y(v) + 3);
    });

    const curves = [
      { sim: simLo, color: palette.purple, label: 'K = 0.5 — weaker' },
      { sim: simHi, color: palette.green, label: 'K = 1.2 — stronger' },
    ];
    const readouts = [];
    curves.forEach(({ sim, color, label }, ci) => {
      if (!sim.n) return;
      const cs = sim.acc.map(a => a / sim.n);
      ctx.strokeStyle = color; ctx.lineWidth = 2.2;
      ctx.beginPath();
      RS.forEach((r, k) => { k ? ctx.lineTo(X(r), Y(cs[k])) : ctx.moveTo(X(r), Y(cs[k])); });
      ctx.stroke();
      ctx.fillStyle = color;
      RS.forEach((r, k) => { ctx.beginPath(); ctx.arc(X(r), Y(cs[k]), 3.5, 0, Math.PI * 2); ctx.fill(); });
      ctx.font = 'italic 12.5px serif'; ctx.textAlign = 'left';
      ctx.fillText(label, x0 + 12, y0 + 22 + ci * 18);
      readouts.push(`${label.split(' — ')[0]}: C(1) = ${cs[0].toFixed(2)}, C(12) = ${cs[RS.length - 1].toFixed(2)}`);
    });

    readout.textContent = simLo.n ? readouts.join(' · ') : 'thermalizing…';
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG 2: R₀(2/π) live
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-const');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 300);
  const readout = document.getElementById('const-readout');
  const val = R0(K_BKT);

  function draw() {
    ctx.clearRect(0, 0, 680, 300);
    const x0 = 70, y0 = 35, w = 400, h = 210;
    const Kmin = 0.5, Kmax = 0.8;
    const X = k => x0 + (k - Kmin) / (Kmax - Kmin) * w;
    const rmin = R0(Kmin), rmax = R0(Kmax);
    const Y = r => y0 + h - (r - rmin + 0.02) / (rmax - rmin + 0.04) * h;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, h);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('K · concentration in a circular distribution', x0 + w / 2, y0 + h + 28);

    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const k = Kmin + (i / 120) * (Kmax - Kmin);
      i ? ctx.lineTo(X(k), Y(R0(k))) : ctx.moveTo(X(k), Y(R0(k)));
    }
    ctx.stroke();

    ctx.strokeStyle = palette.purple; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(X(K_BKT), y0); ctx.lineTo(X(K_BKT), y0 + h); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.purple;
    ctx.beginPath(); ctx.arc(X(K_BKT), Y(val), 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.bg; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '11px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('K_BKT = 2/π', X(K_BKT), y0 - 8);

    ctx.fillStyle = palette.textSoft; ctx.font = 'italic 14px serif'; ctx.textAlign = 'left';
    ctx.fillText('R₀(2/π) =', 500, 120);
    ctx.fillStyle = palette.purple; ctx.font = '600 22px "SF Mono", monospace';
    ctx.fillText(val.toFixed(8), 500, 150);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11.5px serif';
    ctx.fillText('computed live — I₁(2/π)/I₀(2/π)', 500, 175);

    readout.textContent = `R₀(2/π) = ${val.toFixed(8)} — mean length for this circular distribution`;
  }
  draw();
  document.addEventListener('themechange', draw);
})();
