import { setupHiDPICanvas, wireEquation, R0, runWhenVisible, palette } from '../common.js';

wireEquation('eq-clr', {
  Kdot: {
    name: 'K̇ᵢⱼ — rate of change of bond coupling (i, j)',
    pronounce: '"kay dot sub i j"',
    description: 'Time derivative $dK_{ij}/dt$. Standard Kuramoto freezes $K$ ($\dot{K}=0$); CLR makes every bond a dynamical variable.',
    link: '/curriculum/living-k/',
    linkLabel: 'Built in Living K Primer →',
  },
  eta: {
    name: 'η — plasticity / coupling adaptation rate',
    pronounce: '"eta"',
    description: 'Sets the timescale on which bond couplings $K_{ij}(t)$ relax along the potential $V(K)$ without shifting the equilibrium $K^*$.',
  },
  R0: {
    name: 'R₀(Kᵢⱼ) — thermal equilibrium alignment I₁(K)/I₀(K)',
    pronounce: '"R naught of K"',
    description: 'Expected alignment on a bond of strength $K_{ij}$ under von Mises statistics. Acts as the bond’s internal equilibrium reference.',
    link: '/curriculum/sections/06-von-mises.html',
    linkLabel: 'Built in Von Mises Primer →',
  },
  cosdtheta: {
    name: 'cos(Δθᵢⱼ) — instantaneous bond alignment',
    pronounce: '"cosine of delta theta"',
    description: 'Measured agreement between endpoints $i$ and $j$ in $[-1, 1]$. The only local observable seen by the Shannon channel.',
    link: '/foundations/sections/01-oscillators.html',
    linkLabel: 'Built in Core Law §01 →',
  },
  regularization: {
    name: '2Kᵢⱼ / r — quadratic coupling cost',
    pronounce: '"two K over r"',
    description: 'Regularization penalty parameterized by signal-to-noise $r = \\eta/\\lambda$ (canonically $r \\approx 5.9$), preventing unbounded coupling blowup.',
  },
  Iphase: {
    name: 'I_φ — global phase alignment gate',
    pronounce: '"eye phi"',
    description: 'Multiplies the Fiedler channel so structural bottleneck rescue activates only when the lattice holds global coherence.',
    link: '/foundations/sections/02-capital.html',
    linkLabel: 'Built in Core Law §02 →',
  },
  S: {
    name: 'Sᵢⱼ — Fiedler structural gradient',
    pronounce: '"S sub i j"',
    description: 'Mean-centered edge sensitivity $(v_{2,i} - v_{2,j})^2 - \\text{mean}$ from the graph Laplacian Fiedler vector $v_2$. Rescues topological bridges.',
    link: '/curriculum/graphs-spectra/',
    linkLabel: 'Built in Graphs & Spectra Primer →',
  },
});

function lnI0(K) {
  const ax = Math.abs(K);
  if (ax < 0.01) return (ax * ax) / 4;
  if (ax < 3.75) {
    const t = (ax / 3.75) ** 2;
    const I0 = 1.0 + t * (3.5156229 + t * (3.0899424 + t * (1.2067492 +
               t * (0.2659732 + t * (0.0360768 + t * 0.0045813)))));
    return Math.log(I0);
  }
  const t = 3.75 / ax;
  const poly = 0.39894228 + t * (0.01328592 + t * (0.00225319 +
               t * (-0.00157565 + t * (0.00916281 + t * (-0.02057706 +
               t * (0.02635537 + t * (-0.01647633 + t * 0.00392377)))))));
  return ax - 0.5 * Math.log(ax) + Math.log(poly);
}

function potentialV(K, cosdth, r) {
  return (K * K) / r - cosdth * lnI0(K);
}

function findKstar(cosdth, r) {
  if (cosdth <= 4 / r) return 0;
  let lo = 1e-4, hi = 8.0;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    const d = (2 * mid) / r - cosdth * R0(mid);
    if (d < 0) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// V''(K) = 2/r - c * (1 - R0(K)/K - R0(K)^2)
function potentialHessian(K, cosdth, r) {
  if (K < 1e-6) return 2 / r - 0.5 * cosdth;
  const r0 = R0(K);
  const r0p = 1 - r0 / K - r0 * r0;
  return 2 / r - cosdth * r0p;
}

// FIGURE A: Single live bond + potential V(K) + K(t)
(() => {
  const canvas = document.getElementById('canvas-live-bond');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 480);
  const gapSlider = document.getElementById('bond-gap-slider');
  const gapVal = document.getElementById('bond-gap-val');
  const rSlider = document.getElementById('bond-r-slider');
  const rVal = document.getElementById('bond-r-val');
  const coldBtn = document.getElementById('bond-cold');
  const warmBtn = document.getElementById('bond-warm');
  const readout = document.getElementById('bond-readout');

  const omegaMean = 0.8;
  let thetaA, thetaB, K;
  let gap = parseFloat(gapSlider.value);
  let r = parseFloat(rSlider.value);
  const kHist = new Array(400).fill(null);

  function resetCold() {
    thetaA = Math.random() * Math.PI * 2;
    thetaB = Math.random() * Math.PI * 2;
    K = 0.02 + Math.random() * 0.1;
    kHist.fill(null);
  }
  function resetWarm() {
    thetaA = Math.random() * Math.PI * 2;
    thetaB = Math.random() * Math.PI * 2;
    K = 1.5;
    kHist.fill(null);
  }
  resetCold();

  gapSlider.addEventListener('input', () => {
    gap = parseFloat(gapSlider.value);
    gapVal.textContent = gap.toFixed(2);
  });
  rSlider.addEventListener('input', () => {
    r = parseFloat(rSlider.value);
    rVal.textContent = r.toFixed(1);
  });
  coldBtn.addEventListener('click', resetCold);
  warmBtn.addEventListener('click', resetWarm);

  function step() {
    const dt = 0.05, eta = 0.5;
    const omegaA = omegaMean + gap / 2;
    const omegaB = omegaMean - gap / 2;
    const dphi = thetaB - thetaA;
    const cosdth = Math.cos(dphi);

    thetaA += (omegaA + K * Math.sin(dphi)) * dt;
    thetaB += (omegaB - K * Math.sin(dphi)) * dt;

    const dK = eta * (R0(Math.max(0, K)) * cosdth - (2 * K) / r) * dt;
    K = Math.max(0, K + dK);

    kHist.push(K);
    kHist.shift();
  }

  function drawOsc(cx, cy, rad, theta, label, color) {
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();

    const px = cx + Math.cos(theta) * rad;
    const py = cy + Math.sin(theta) * rad;

    ctx.strokeStyle = palette.axisBold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(px, py);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.textFaint;
    ctx.font = '14px serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx - rad - 14, cy + 5);
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 480);

    const dphi = thetaB - thetaA;
    const cosdth = Math.cos(dphi);
    const Kstar = findKstar(cosdth, r);
    const alive = cosdth > 4 / r;

    const cxA = 130, cyA = 80, rOsc = 40, cxB = 130, cyB = 210;
    const Knorm = Math.min(1, K / 2);
    ctx.save();
    ctx.globalAlpha = 0.15 + Knorm * 0.85;
    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 1 + Knorm * 7;
    ctx.beginPath();
    ctx.moveTo(cxA, cyA + rOsc);
    ctx.lineTo(cxB, cyB - rOsc);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText(`K = ${K.toFixed(3)}`, cxA + 44, (cyA + cyB) / 2 + 4);

    drawOsc(cxA, cyA, rOsc, thetaA, 'A', palette.blue);
    drawOsc(cxB, cyB, rOsc, thetaB, 'B', palette.burgundy);

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText(`cos(Δθ) = ${cosdth.toFixed(2)}`, cxA, 280);
    ctx.fillStyle = alive ? palette.orange : palette.burgundy;
    ctx.font = 'italic 11px serif';
    ctx.fillText(alive ? 'r·c > 4 · alive well' : 'r·c ≤ 4 · decaying', cxA, 298);

    const px0 = 300, py0 = 44, pw = 350, ph = 216, Kmax = 3.5;
    const Vs = [];
    let vMin = Infinity, vMax = -Infinity;
    for (let i = 0; i <= 200; i++) {
      const kk = (i / 200) * Kmax;
      const v = potentialV(kk, cosdth, r);
      Vs.push(v);
      if (v < vMin) vMin = v;
      if (v > vMax) vMax = v;
    }
    const vRange = Math.max(vMax - vMin, 0.5);
    const vLo = vMin - vRange * 0.15, vHi = vMax + vRange * 0.15;
    const mapX = (kk) => px0 + (kk / Kmax) * pw;
    const mapY = (vv) => py0 + ph - ((vv - vLo) / (vHi - vLo)) * ph;

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(px0, py0, pw, ph);

    [0, 1, 2, 3].forEach((kk) => {
      const x = mapX(kk);
      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      ctx.moveTo(x, py0);
      ctx.lineTo(x, py0 + ph);
      ctx.stroke();
      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 11px serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(kk), x, py0 + ph + 16);
    });

    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) {
      const x = mapX((i / 200) * Kmax);
      const y = mapY(Vs[i]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (alive && Kstar > 0.02) {
      const mx = mapX(Math.min(Kmax, Kstar));
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = palette.orange;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(mx, py0);
      ctx.lineTo(mx, py0 + ph);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = palette.orange;
      ctx.font = 'italic 600 11px serif';
      ctx.textAlign = 'center';
      ctx.fillText('K*', mx, py0 - 6);
      ctx.restore();
    }

    const markX = mapX(Math.min(Kmax, K));
    const markY = mapY(potentialV(K, cosdth, r));
    ctx.fillStyle = palette.text;
    ctx.beginPath();
    ctx.arc(markX, markY - 5, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText("potential V(K) — marble is this bond's current K", px0 + pw / 2, 16);
    ctx.fillText('K (coupling strength) →', px0 + pw / 2, py0 + ph + 30);
    ctx.save();
    ctx.translate(px0 - 14, py0 + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('V(K) (cost) →', 0, 0);
    ctx.restore();

    const sx0 = 80, sy0 = 340, sw = 530, sh = 90, Khmax = 2.5;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(sx0, sy0, sw, sh);
    ctx.strokeRect(sx0, sy0, sw, sh);

    if (alive && Kstar > 0.02 && Kstar <= Khmax) {
      const ky = sy0 + sh - (Kstar / Khmax) * sh;
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.strokeStyle = palette.orange;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(sx0, ky);
      ctx.lineTo(sx0 + sw, ky);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = palette.orange;
      ctx.font = 'italic 600 10.5px serif';
      ctx.textAlign = 'left';
      ctx.fillText(`K*=${Kstar.toFixed(2)}`, sx0 + sw + 6, ky + 3);
      ctx.restore();
    }

    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (let i = 0; i < kHist.length; i++) {
      if (kHist[i] == null) continue;
      const x = sx0 + (i / kHist.length) * sw;
      const y = sy0 + sh - Math.min(1, kHist[i] / Khmax) * sh;
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.textAlign = 'right';
    ctx.fillText('K(t)', sx0 - 8, sy0 + sh / 2 + 4);

    readout.textContent = `K = ${K.toFixed(3)} · cos(Δθ) = ${cosdth.toFixed(2)} · r·c = ${(r * cosdth).toFixed(2)}`;
    step();
  }

  runWhenVisible(canvas, draw);
})();

// FIGURE B: Death threshold bifurcation — K*(cos Δθ), live r·c vs 4 & V''(K*)
(() => {
  const canvas = document.getElementById('canvas-threshold');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);
  const rSlider = document.getElementById('thresh-r-slider');
  const rVal = document.getElementById('thresh-r-val');
  const cosSlider = document.getElementById('thresh-cos-slider');
  const cosVal = document.getElementById('thresh-cos-val');
  const readout = document.getElementById('thresh-readout');

  let r = parseFloat(rSlider.value);
  let cosProbe = parseFloat(cosSlider.value);

  rSlider.addEventListener('input', () => {
    r = parseFloat(rSlider.value);
    rVal.textContent = r.toFixed(2);
    draw();
  });
  cosSlider.addEventListener('input', () => {
    cosProbe = parseFloat(cosSlider.value);
    cosVal.textContent = cosProbe.toFixed(3);
    draw();
  });

  function draw() {
    ctx.clearRect(0, 0, 680, 340);
    const px0 = 70, py0 = 32, pw = 560, ph = 240;

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(px0, py0, pw, ph);

    const mapX = (c) => px0 + ((c + 1) / 2) * pw;
    const Kmax = 3.5;
    const mapY = (K) => py0 + ph - Math.min(1, K / Kmax) * ph;

    [-1, -0.5, 0, 0.5, 1].forEach((c) => {
      const x = mapX(c);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, py0); ctx.lineTo(x, py0 + ph);
      ctx.stroke();
      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 11px serif';
      ctx.textAlign = 'center';
      ctx.fillText(c.toFixed(1), x, py0 + ph + 16);
    });
    [0, 1, 2, 3].forEach((K) => {
      const y = mapY(K);
      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      ctx.moveTo(px0, y); ctx.lineTo(px0 + pw, y);
      ctx.stroke();
      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 11px serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(K), px0 - 6, y + 4);
    });

    const threshold = 4 / r;
    const deadRight = threshold <= 1 ? mapX(threshold) : px0 + pw;

    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = palette.burgundy;
    ctx.fillRect(px0, py0, deadRight - px0, ph);
    if (threshold <= 1) {
      ctx.fillStyle = palette.orange;
      ctx.fillRect(deadRight, py0, (px0 + pw) - deadRight, ph);
    }
    ctx.restore();

    if (threshold <= 1) {
      ctx.strokeStyle = palette.burgundy;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(deadRight, py0); ctx.lineTo(deadRight, py0 + ph);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = palette.burgundy;
      ctx.font = 'italic 11px serif';
      ctx.textAlign = 'center';
      ctx.fillText(`c = 4/r = ${threshold.toFixed(3)}`, deadRight, py0 - 10);
    }

    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let first = true;
    for (let i = 0; i <= 200; i++) {
      const c = -1 + (2 * i) / 200;
      const Kstar = findKstar(c, r);
      const x = mapX(c), y = mapY(Kstar);
      if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y);
    }
    ctx.stroke();

    const probeX = mapX(cosProbe);
    const probeK = findKstar(cosProbe, r);
    const rc = r * cosProbe;
    const probeAlive = rc > 4;
    const hess = potentialHessian(probeK, cosProbe, r);

    ctx.strokeStyle = probeAlive ? palette.orange : palette.burgundy;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(probeX, py0);
    ctx.lineTo(probeX, py0 + ph);
    ctx.stroke();

    ctx.fillStyle = probeAlive ? palette.orange : palette.burgundy;
    ctx.beginPath();
    ctx.arc(probeX, mapY(probeK), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.bgSoft;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.burgundy;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText('dead zone (r·c ≤ 4)', px0 + (deadRight - px0) / 2, py0 + 20);
    if (threshold <= 1) {
      ctx.fillStyle = palette.orange;
      ctx.fillText('supercritical (r·c > 4)', deadRight + ((px0 + pw) - deadRight) / 2, py0 + 20);
    }

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 13px serif';
    ctx.textAlign = 'center';
    ctx.fillText('c = cos(Δθ) — bond alignment →', px0 + pw / 2, py0 + ph + 36);
    ctx.save();
    ctx.translate(px0 - 40, py0 + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('equilibrium K* →', 0, 0);
    ctx.restore();

    const cmp = rc > 4 ? '>' : '≤';
    const hessLabel = probeAlive ? `V''(K*) = ${hess.toFixed(4)} > 0` : `V''(0) = ${hess.toFixed(4)}`;
    readout.textContent = `r·c = ${rc.toFixed(3)} ${cmp} 4 · K* = ${probeK.toFixed(3)} (${probeAlive ? 'alive' : 'dead'}) · ${hessLabel}`;
    readout.style.color = probeAlive ? palette.orange : palette.burgundy;
  }

  runWhenVisible(canvas, draw);
})();
