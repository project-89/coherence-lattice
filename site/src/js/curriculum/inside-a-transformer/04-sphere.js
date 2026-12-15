import { setupHiDPICanvas, runWhenVisible, palette, wireEquation } from '../../common.js';

wireEquation('eq-sphere-ln', {
  ln: {
    name: 'x̂ = x / ‖x‖₂ — spherical projection',
    pronounce: '"x-hat equals x divided by the norm of x"',
    description: 'Unit normalization isolates directional information on $S^{D-1}$ while Pre-LN residual streams accumulate magnitude across depth.',
    link: '/lohecore/01-transformer-anatomy.html',
    linkLabel: 'See Pre-LN Sphere Anatomy in Track 3 →',
  },
  std: {
    name: '1/√d — isotropic concentration scale',
    pronounce: '"one over the square root of d"',
    description: 'Two independent isotropic unit vectors in $\\mathbb{R}^d$ have inner product variance $1/d$, a random-direction baseline, with no guarantee for real attention heads. A historical rule used $\\tau \\propto 1/\\sqrt{d}$.',
    link: '/lohecore/02-spectral-collapse-and-bundle.html',
    linkLabel: 'Applied in Track 3 Coupling Manifold →',
  },
});

import { steerArrow } from './keyboard.js';

function canvasPos(canvas, W, e) {
  const rect = canvas.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  return [(t.clientX - rect.left) * (W / rect.width), (t.clientY - rect.top) * (W / rect.width)];
}

// FIG 1: LayerNorm reprojection
(() => {
  const canvas = document.getElementById('canvas-norm');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);
  const readout = document.getElementById('norm-readout');
  const cx = 250, cy = 170, R = 105;
  let px = 1.35, py = 0.6;
  steerArrow(canvas, () => [px, py], (x, y) => { px = x; py = y; }, 0.05, 1.55);
  let dragging = false;

  function onDown(e) { dragging = true; onMove(e); e.preventDefault(); }
  function onMove(e) {
    if (!dragging) return;
    const [mx, my] = canvasPos(canvas, 680, e);
    px = (mx - cx) / R; py = (cy - my) / R;
    const L = Math.hypot(px, py);
    if (L > 1.55) { px = px / L * 1.55; py = py / L * 1.55; }
    if (L < 0.05) { px = L ? .05 * px / L : .05; py = L ? .05 * py / L : 0; }
    e.preventDefault();
  }
  function onUp() { dragging = false; }
  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  function draw() {
    ctx.clearRect(0, 0, 680, 340);
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    const L = Math.hypot(px, py) + 1e-9;
    const nx = px / L, ny = py / L;

    ctx.strokeStyle = palette.grid; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + nx * R * 1.55, cy - ny * R * 1.55); ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = palette.green; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + px * R, cy - py * R);
    ctx.lineTo(cx + nx * R, cy - ny * R); ctx.stroke();

    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(cx + px * R, cy - py * R, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('raw (drag)', cx + px * R, cy - py * R - 15);

    ctx.fillStyle = palette.green;
    ctx.beginPath(); ctx.arc(cx + nx * R, cy - ny * R, 7, 0, Math.PI * 2); ctx.fill();
    const off = L > 1 ? 0.6 : 1.32;
    ctx.fillText('normalized', cx + nx * R * off, cy - ny * R * off + 4);

    ctx.fillStyle = palette.textSoft; ctx.font = '14px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(`length ${L.toFixed(2)} → 1.00`, 460, 140);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif';
    ctx.fillText('direction preserved —', 460, 170);
    ctx.fillText('projected onto S^{D−1}', 460, 188);

    readout.textContent = `length = ${L.toFixed(2)} → 1.00, direction unchanged`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG 2: concentration of measure
(() => {
  const canvas = document.getElementById('canvas-conc');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const readout = document.getElementById('conc-readout');
  const slider = document.getElementById('conc-d-slider');
  const dval = document.getElementById('conc-d-val');
  const DIMS = [3, 16, 64, 512];
  const NBINS = 41, NSAMP = 3000;
  let bins = null, dNow = DIMS[parseInt(slider.value, 10)], measStd = 0;

  let spare = null;
  function gauss() {
    if (spare !== null) { const v = spare; spare = null; return v; }
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    v = Math.random();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  }

  function resample(d) {
    const b = new Array(NBINS).fill(0);
    let sum = 0, sum2 = 0;
    for (let s = 0; s < NSAMP; s++) {
      let dot = 0, na = 0, nb = 0;
      for (let i = 0; i < d; i++) {
        const a = gauss(), c = gauss();
        dot += a * c; na += a * a; nb += c * c;
      }
      const v = dot / Math.sqrt(na * nb + 1e-12);
      sum += v; sum2 += v * v;
      const k = Math.min(NBINS - 1, Math.max(0, Math.floor((v + 1) / 2 * NBINS)));
      b[k]++;
    }
    const mean = sum / NSAMP;
    measStd = Math.sqrt(Math.max(0, sum2 / NSAMP - mean * mean));
    bins = b;
  }

  slider.addEventListener('input', () => {
    dNow = DIMS[parseInt(slider.value, 10)];
    dval.textContent = dNow;
    resample(dNow);
  });
  resample(dNow);

  function draw() {
    ctx.clearRect(0, 0, 680, 360);
    const X0 = 70, X1 = 610, Y0 = 290, H = 230;
    const maxB = Math.max(...bins, 1);

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y0); ctx.stroke();
    [-1, -0.5, 0, 0.5, 1].forEach((v) => {
      const x = X0 + (v + 1) / 2 * (X1 - X0);
      ctx.fillStyle = palette.textFaint; ctx.font = '11px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(v.toFixed(1), x, Y0 + 18);
      ctx.strokeStyle = palette.grid;
      ctx.beginPath(); ctx.moveTo(x, Y0); ctx.lineTo(x, Y0 + 4); ctx.stroke();
    });
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('dot product of two random unit vectors on S^{d−1}', (X0 + X1) / 2, Y0 + 40);

    const bw = (X1 - X0) / NBINS;
    bins.forEach((b, i) => {
      const h = (b / maxB) * H;
      ctx.fillStyle = palette.blue;
      ctx.globalAlpha = 0.75;
      ctx.fillRect(X0 + i * bw + 1, Y0 - h, bw - 2, h);
      ctx.globalAlpha = 1;
    });

    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(`d = ${dNow}`, 82, 60);
    ctx.fillText(`measured std ≈ ${measStd.toFixed(3)}`, 82, 84);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif';
    ctx.fillText(`1/√d = ${(1 / Math.sqrt(dNow)).toFixed(3)}`, 82, 106);

    readout.textContent = `d = ${dNow} — std ${measStd.toFixed(3)} (1/√d = ${(1 / Math.sqrt(dNow)).toFixed(3)})`;
  }
  runWhenVisible(canvas, draw);
})();
