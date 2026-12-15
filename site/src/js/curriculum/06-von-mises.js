import { setupHiDPICanvas, runWhenVisible, palette, R0, K_BKT, makeSoundToggle, makeVoices, wireEquation } from '../common.js';

wireEquation('eq-von-mises', {
  pdf: {
    name: 'p(θ; K) — von Mises circular density',
    pronounce: '"p of theta given K"',
    description: 'Maximum-entropy distribution on the circle $S^1$ with fixed mean alignment $\\langle\\cos\\theta\\rangle$, parameterized by concentration $K \\ge 0$.',
  },
  r0: {
    name: 'R₀(K) = I₁(K) / I₀(K) — expected resultant length',
    pronounce: '"R-naught of K equals I-one of K over I-naught of K"',
    description: 'Ratio of modified Bessel functions of the first kind. Strictly increasing, concave for $K > 0$, with $R_0(0) = 0$ and $R_0\'(0) = 1/2$.',
    link: '/foundations/sections/03-clr.html',
    linkLabel: 'Drives CLR potential in Core Law §03 →',
  },
  kbkt: {
    name: 'R₀(2/π) ≈ 0.30320246 — circular reference value',
    pronounce: '"R-naught of two over pi"',
    description: 'A reference value of the circular mean at a chosen concentration. A smooth Bessel ratio alone does not locate a phase transition.',
    link: '/curriculum/bkt-transition/',
    linkLabel: 'Built in BKT Primer →',
  },
});

const TAU = Math.PI * 2;

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleVonMises(K, rng = Math.random) {
  if (K < 1e-6) return rng() * TAU - Math.PI;
  const a = 1 + Math.sqrt(1 + 4 * K * K);
  const b = (a - Math.sqrt(2 * a)) / (2 * K);
  const r = (1 + b * b) / (2 * b);
  for (;;) {
    const u1 = rng(), u2 = rng(), u3 = rng();
    const z = Math.cos(Math.PI * u1);
    const f = Math.max(-1, Math.min(1, (1 + r * z) / (r + z)));
    const c = K * (r - f);
    if (u2 < c * (2 - c) || u2 <= c * Math.exp(1 - c)) {
      return (u3 < 0.5 ? -1 : 1) * Math.acos(f);
    }
  }
}

function arrowHead(ctx, x, y, ang, size) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(ang - 0.42), y + size * Math.sin(ang - 0.42));
  ctx.lineTo(x - size * Math.cos(ang + 0.42), y + size * Math.sin(ang + 0.42));
  ctx.fill();
}

// FIG A: averaging trap
(() => {
  const canvas = document.getElementById('canvas-trap');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);
  const slider = document.getElementById('trap-b-slider');
  const bval = document.getElementById('trap-b-val');
  const readout = document.getElementById('trap-readout');
  const A_DEG = 350;
  let bDeg = parseFloat(slider.value);
  slider.addEventListener('input', () => {
    bDeg = parseFloat(slider.value);
    bval.textContent = (bDeg % 360) + '°';
  });

  function draw() {
    ctx.clearRect(0, 0, 680, 340);
    const cx = 190, cy = 170, r = 115;
    const aRad = A_DEG * Math.PI / 180;
    const bShown = bDeg % 360;
    const bRad = bDeg * Math.PI / 180;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('0° / 360°', cx + r + 8, cy + 4);

    [[aRad, palette.blue, 'A'], [bRad, palette.orange, 'B']].forEach(([th, color, lab]) => {
      const x = cx + Math.cos(th) * r, y = cy - Math.sin(th) * r;
      ctx.strokeStyle = color; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
      ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
      ctx.fillText(lab, cx + Math.cos(th) * (r + 20), cy - Math.sin(th) * (r + 20) + 4);
    });

    const meanDeg = (A_DEG + bShown) / 2;
    const mRad = meanDeg * Math.PI / 180;
    ctx.strokeStyle = palette.burgundy; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(mRad) * r * 0.8, cy - Math.sin(mRad) * r * 0.8); ctx.stroke();
    ctx.setLineDash([]);

    const sx = Math.cos(aRad) + Math.cos(bRad), sy = Math.sin(aRad) + Math.sin(bRad);
    const resRad = Math.atan2(sy, sx);
    const resLen = Math.hypot(sx, sy) / 2;
    ctx.strokeStyle = palette.green; ctx.lineWidth = 3;
    const ex = cx + Math.cos(resRad) * r * 0.8 * resLen, ey = cy - Math.sin(resRad) * r * 0.8 * resLen;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = palette.green;
    arrowHead(ctx, ex, ey, resRad, 11);

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace';
    ctx.fillText(`A = ${A_DEG}°   B = ${bShown}°`, 390, 90);
    ctx.fillStyle = palette.burgundy;
    ctx.fillText(`(A+B)/2 = ${(meanDeg % 360).toFixed(0)}°`, 390, 128);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif';
    ctx.fillText('arithmetic mean — dashed', 390, 146);
    ctx.fillStyle = palette.green; ctx.font = '13px "SF Mono", monospace';
    const resDeg = ((resRad * 180 / Math.PI) + 360) % 360;
    ctx.fillText(`arrow-sum mean = ${resDeg.toFixed(0)}°`, 390, 186);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif';
    ctx.fillText('honest resultant — solid', 390, 204);

    const wrapped = bDeg > 360;
    ctx.fillStyle = wrapped ? palette.burgundy : palette.textFaint;
    ctx.fillText(wrapped ? 'B wrapped: arithmetic mean points opposite!' : 'slide B past 360° …', 390, 244);

    readout.textContent = `arithmetic ${(meanDeg % 360).toFixed(0)}° vs arrow-sum ${resDeg.toFixed(0)}°`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: live von Mises cloud + head-to-tail resultant
(() => {
  const canvas = document.getElementById('canvas-cloud');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const slider = document.getElementById('cloud-k-slider');
  const kval = document.getElementById('cloud-k-val');
  const readout = document.getElementById('cloud-readout');
  const N = 80;
  let K = parseFloat(slider.value);
  const initRng = mulberry32(2995);
  let activeRng = mulberry32(3021962);
  let liveSampling = false;
  let samples = Array.from({ length: N }, () => sampleVonMises(K, initRng));
  slider.addEventListener('input', () => {
    K = parseFloat(slider.value);
    kval.textContent = K.toFixed(2);
    liveSampling = true;
    activeRng = Math.random;
    samples = Array.from({ length: N }, () => sampleVonMises(K, activeRng));
  });

  const sound = makeSoundToggle(document.getElementById('cloud-controls'), { label: 'hear the agreement' });
  const voices = makeVoices(sound, 3, { freq: 220 });

  function draw() {
    if (liveSampling) {
      for (let i = 0; i < 2; i++) samples[(activeRng() * N) | 0] = sampleVonMises(K, activeRng);
    }

    ctx.clearRect(0, 0, 680, 360);
    const cx = 170, cy = 175, r = 115;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = palette.grid;
    ctx.beginPath(); ctx.moveTo(cx + r - 6, cy); ctx.lineTo(cx + r + 6, cy); ctx.stroke();

    let sx = 0, sy = 0;
    samples.forEach((th) => {
      sx += Math.cos(th); sy += Math.sin(th);
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(th) * r, cy - Math.sin(th) * r, 4, 0, TAU);
      ctx.fill();
      ctx.restore();
    });
    const Rbar = Math.hypot(sx, sy) / N;
    const dir = Math.atan2(sy, sx);

    const ex = cx + Math.cos(dir) * r * Rbar, ey = cy - Math.sin(dir) * r * Rbar;
    ctx.strokeStyle = palette.blue; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = palette.blue;
    arrowHead(ctx, ex, ey, dir, 12);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('the cloud, and its resultant', cx, cy + r + 24);

    const chx0 = 380, chy0 = 285, sc = 2.1;
    ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
    ctx.strokeRect(340, 60, 320, 250);
    let px = chx0, py = chy0;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(px, py);
    samples.forEach((th) => {
      px += Math.cos(th) * sc; py -= Math.sin(th) * sc;
      ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(chx0, chy0); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = palette.blue;
    arrowHead(ctx, px, py, Math.atan2(chy0 - py, px - chx0), 10);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('the same arrows, head to tail', 352, 80);

    const theo = R0(Math.max(0, K));
    ctx.font = '13px "SF Mono", monospace';
    ctx.fillStyle = palette.blue;
    ctx.fillText(`sample R̄     = ${Rbar.toFixed(3)}`, 352, 330);
    ctx.fillStyle = palette.purple;
    ctx.fillText(`theory R₀(K) = ${theo.toFixed(3)}`, 352, 350);

    readout.textContent = `sample R̄ = ${Rbar.toFixed(3)} · theory R₀(${K.toFixed(2)}) = ${theo.toFixed(3)}`;

    voices.set(0, 220, Rbar);
    voices.set(1, 275, Rbar * 0.8);
    voices.set(2, 330, Rbar * 0.65);
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: exact R0(K) curve with BKT wall
(() => {
  const canvas = document.getElementById('canvas-r0');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 330);
  const slider = document.getElementById('r0-k-slider');
  const kval = document.getElementById('r0-k-val');
  const readout = document.getElementById('r0-readout');
  const Kmax = 8;
  let K = parseFloat(slider.value);
  slider.addEventListener('input', () => { K = parseFloat(slider.value); kval.textContent = K.toFixed(2); });

  function draw() {
    ctx.clearRect(0, 0, 680, 330);
    const x0 = 70, y0 = 30, w = 560, h = 240;
    const X = (k) => x0 + (k / Kmax) * w;
    const Y = (v) => y0 + h - v * h;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, w, h);

    [0, 0.303, 0.5, 1].forEach((v) => {
      ctx.strokeStyle = palette.grid; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x0 + w, Y(v)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = v === 0.303 ? palette.purple : palette.textFaint;
      ctx.font = 'italic 10px serif'; ctx.textAlign = 'right';
      ctx.fillText(v.toFixed(v === 0.303 ? 3 : 1), x0 - 6, Y(v) + 3);
    });

    ctx.strokeStyle = palette.purple; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(X(K_BKT), y0); ctx.lineTo(X(K_BKT), y0 + h); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.purple; ctx.font = '11px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('K_BKT = 2/π', X(K_BKT), y0 - 8);

    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) {
      const k = (i / 240) * Kmax;
      const x = X(k), y = Y(R0(k));
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = palette.purple;
    ctx.beginPath(); ctx.arc(X(K_BKT), Y(R0(K_BKT)), 4.5, 0, TAU); ctx.fill();

    const rK = R0(Math.max(0, K));
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(X(K), Y(rK), 5.5, 0, TAU); ctx.fill();

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('K (concentration) →', x0 + w / 2, y0 + h + 28);
    ctx.save();
    ctx.translate(x0 - 44, y0 + h / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('R₀(K) — agreement →', 0, 0);
    ctx.restore();

    readout.textContent = `R₀(${K.toFixed(2)}) = ${rK.toFixed(4)} · reference: R₀(2/π) = ${R0(K_BKT).toFixed(8)}`;
  }
  runWhenVisible(canvas, draw);
})();
