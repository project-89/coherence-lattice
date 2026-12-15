import { setupHiDPICanvas, wireEquation, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../common.js';

wireEquation('eq-kuramoto', {
  thetadot: {
    name: 'θ̇ᵢ — rate of change of oscillator i’s phase',
    pronounce: '"theta dot sub i"',
    description: 'The time derivative $d\\theta_i / dt$: the instantaneous rotation speed of oscillator $i$.',
    link: '/curriculum/sections/00-phase-and-sound.html',
    linkLabel: 'Built in Phase & Sound Primer →',
  },
  omega: {
    name: 'ωᵢ — natural frequency of oscillator i',
    pronounce: '"omega sub i"',
    description: 'The intrinsic frequency oscillator $i$ would maintain if completely uncoupled from the graph.',
    link: '/curriculum/sections/00-phase-and-sound.html',
    linkLabel: 'Built in Phase & Sound Primer →',
  },
  K: {
    name: 'K — coupling strength',
    pronounce: '"kay"',
    description: 'Controls how strongly neighboring oscillators pull on each other. When $K = 0$ oscillators drift independently; stronger positive coupling can bring their frequencies together.',
  },
  sum: {
    name: '∑_{j ~ i} — sum over graph neighbors of i',
    pronounce: '"sum over j adjacent to i"',
    description: 'Sums interactions over all edges adjacent to vertex $i$: 2 neighbors on a ring, 4 on a 2D square grid or 3D diamond lattice.',
    link: '/curriculum/graphs-spectra/',
    linkLabel: 'Built in Graphs & Spectra Primer →',
  },
  sindtheta: {
    name: 'sin(θⱼ − θᵢ) — signed phase disagreement',
    pronounce: '"sine of delta theta"',
    description: 'The restoring torque on the unit circle: zero when aligned or opposite, maximal at $\\pm\\pi/2$.',
  },
});

wireEquation('eq-iphase', {
  Iphase: {
    name: 'I_φ — phase alignment order parameter',
    pronounce: '"eye phi"',
    description: 'Average cosine agreement across all bonds in $[-1, +1]$. Near $+1$ when locked, near $0$ in thermal disorder.',
  },
  average: {
    name: '1/|E| — normalization by bond count',
    pronounce: '"one over size of E"',
    description: 'Dividing by the number of edges $|E|$ makes $I_\\phi$ intensive so rings and lattices of different sizes share the same scale.',
  },
  sumbonds: {
    name: '∑_{(i,j) ∈ E} — sum over edges',
    pronounce: '"sum over edges i-j"',
    description: 'Iterates once over every coupled bond $(i, j)$ in the network.',
  },
  cosdtheta: {
    name: 'cos(θⱼ − θᵢ) — per-bond alignment',
    pronounce: '"cosine of delta theta"',
    description: 'Inner product of the two unit-circle vectors $e^{i\\theta_i}$ and $e^{i\\theta_j}$: $+1$ aligned, $0$ orthogonal, $-1$ anti-aligned.',
  },
});

// FIGURE A: Unit circle math — two draggable phase points
(() => {
  const canvas = document.getElementById('canvas-circle');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);

  const sound = makeSoundToggle(document.getElementById('circle-controls'), { label: 'hear the agreement' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  const cx = 180, cy = 170, r = 120;
  const gap = document.getElementById('circle-gap');
  const degrees = document.getElementById('circle-degrees');
  const score = document.getElementById('circle-score');
  let thetaA = 0, thetaB = Math.PI / 2;
  function showGap() {
    const d = thetaB - thetaA;
    const angle = Math.round(Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI);
    gap.value = angle;
    degrees.value = angle + '°';
    const format = n => Number(n.toFixed(3)).toString();
    score.textContent = `Agreement ${format(Math.cos(d))} · pull on A ${format(Math.sin(d))} · chord ${format(2*Math.abs(Math.sin(d/2)))}`;
  }
  gap.addEventListener('input', () => {
    thetaB = thetaA + Number(gap.value) * Math.PI / 180;
    showGap();
  });
  showGap();
  let dragging = null;

  function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 680 / rect.width;
    const scaleY = 340 / rect.height;
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
  }

  function nearDot(mx, my, theta) {
    return Math.hypot(mx - (cx + Math.cos(theta) * r), my - (cy + Math.sin(theta) * r)) < 22;
  }

  function down(e) {
    const { x, y } = getMousePos(e);
    if (nearDot(x, y, thetaA)) dragging = 'A';
    else if (nearDot(x, y, thetaB)) dragging = 'B';
    if (dragging) e.preventDefault();
  }
  function move(e) {
    if (!dragging) return;
    const { x, y } = getMousePos(e);
    const t = Math.atan2(y - cy, x - cx);
    if (dragging === 'A') thetaA = t;
    else thetaB = t;
    showGap();
    e.preventDefault();
  }
  function up() { dragging = null; }

  canvas.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: false });
  window.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', up);

  function draw() {
    ctx.clearRect(0, 0, 680, 340);

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r - 10, cy);
    ctx.lineTo(cx + r + 10, cy);
    ctx.moveTo(cx, cy - r - 10);
    ctx.lineTo(cx, cy + r + 10);
    ctx.stroke();

    let dphi = thetaB - thetaA;
    while (dphi > Math.PI) dphi -= 2 * Math.PI;
    while (dphi < -Math.PI) dphi += 2 * Math.PI;

    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (dphi >= 0) ctx.arc(cx, cy, r, thetaA, thetaA + dphi);
    else ctx.arc(cx, cy, r, thetaA + dphi, thetaA);
    ctx.stroke();
    ctx.restore();

    const pA = { x: cx + Math.cos(thetaA) * r, y: cy + Math.sin(thetaA) * r };
    const pB = { x: cx + Math.cos(thetaB) * r, y: cy + Math.sin(thetaB) * r };
    ctx.strokeStyle = palette.burgundy;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = palette.axisBold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(pA.x, pA.y);
    ctx.moveTo(cx, cy); ctx.lineTo(pB.x, pB.y);
    ctx.stroke();

    ctx.fillStyle = palette.blue;
    ctx.beginPath(); ctx.arc(pA.x, pA.y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(pB.x, pB.y, 10, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = palette.blue;
    ctx.font = 'italic 14px serif';
    ctx.textAlign = 'left';
    ctx.fillText('θ_A', pA.x + 14, pA.y + 4);
    ctx.fillStyle = palette.burgundy;
    ctx.fillText('θ_B', pB.x + 14, pB.y + 4);

    const rx = 380, ry = 50;
    const lines = [
      ['θ_A', thetaA.toFixed(3), palette.blue],
      ['θ_B', thetaB.toFixed(3), palette.burgundy],
      ['Δθ = θ_B − θ_A', dphi.toFixed(3), palette.orange],
      ['', '', ''],
      ['cos(Δθ)', Math.cos(dphi).toFixed(3), palette.blue],
      ['sin(Δθ)', Math.sin(dphi).toFixed(3), palette.orange],
      ['', '', ''],
      ['chord length', (2 * Math.abs(Math.sin(dphi / 2))).toFixed(3), palette.burgundy],
    ];
    lines.forEach(([label, val, color], i) => {
      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 14px serif';
      ctx.fillText(label, rx, ry + i * 28);
      ctx.fillStyle = color || palette.text;
      ctx.font = '14px "SF Mono", Menlo, monospace';
      ctx.fillText(val, rx + 180, ry + i * 28);
    });

    voice.set(0, 220, (1 + Math.cos(dphi)) / 2);
  }

  runWhenVisible(canvas, draw);
})();

// FIGURE B: Kuramoto ring of 24 oscillators
(() => {
  const canvas = document.getElementById('canvas-ring');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 420);
  const kSlider = document.getElementById('ring-k-slider');
  const kVal = document.getElementById('ring-k-val');
  const resetBtn = document.getElementById('ring-reset');
  const newFreqsBtn = document.getElementById('ring-new-freqs');
  const readout = document.getElementById('ring-readout');

  const sound = makeSoundToggle(kSlider.closest('.controls'), { label: 'hear the ring' });
  const SON = [0, 3, 6, 9, 12, 15, 18, 21];
  const voices = makeVoices(sound, SON.length, { freq: 240 });
  const vel = new Float32Array(SON.length);

  const N = 24;
  let thetas = [];
  let omegas = [];
  let K = parseFloat(kSlider.value);

  function newFreqs() {
    omegas = Array.from({ length: N }, () => 0.8 + (Math.random() - 0.5) * 0.6);
  }
  function resetThetas() {
    thetas = Array.from({ length: N }, () => Math.random() * Math.PI * 2);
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
    const newThetas = thetas.slice();
    for (let i = 0; i < N; i++) {
      const left = (i - 1 + N) % N;
      const right = (i + 1) % N;
      const d = omegas[i] + K * (Math.sin(thetas[left] - thetas[i]) + Math.sin(thetas[right] - thetas[i]));
      newThetas[i] = thetas[i] + d * dt;
    }
    SON.forEach((idx, k) => { vel[k] = 0.85 * vel[k] + 0.15 * (newThetas[idx] - thetas[idx]) / dt; });
    thetas = newThetas;
  }

  function compute_I_phase() {
    let s = 0;
    for (let i = 0; i < N; i++) {
      s += Math.cos(thetas[(i + 1) % N] - thetas[i]);
    }
    return s / N;
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 420);

    const cx = 340, cy = 200, R = 140, dotR = 18;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      const b = ((i + 1) / N) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.lineTo(cx + Math.cos(b) * R, cy + Math.sin(b) * R);
      ctx.stroke();
    }

    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(ang) * R;
      const y = cy + Math.sin(ang) * R;
      const brightness = (Math.cos(thetas[i]) + 1) / 2;

      const glowR = dotR + brightness * 10;
      const grad = ctx.createRadialGradient(x, y, dotR * 0.6, x, y, glowR);
      grad.addColorStop(0, `rgba(255, 210, 120, ${brightness * 0.8})`);
      grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, glowR, 0, Math.PI * 2);
      ctx.fill();

      const r = 40 + brightness * 180;
      const g = 40 + brightness * 160;
      const b = 50 + brightness * 80;
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.beginPath();
      ctx.arc(x, y, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    const Iphase = compute_I_phase();
    readout.textContent = `I_φ = ${Iphase.toFixed(3)}`;
    SON.forEach((idx, k) => voices.set(k, 170 + 90 * vel[k], 1));

    const barY = 380, barX0 = 80, barW = 520, barH = 20;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(barX0, barY, barW, barH);
    ctx.strokeRect(barX0, barY, barW, barH);

    const zeroX = barX0 + barW / 2;
    ctx.strokeStyle = palette.axis;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(zeroX, barY); ctx.lineTo(zeroX, barY + barH);
    ctx.stroke();
    ctx.setLineDash([]);

    const IclampX = barX0 + ((Iphase + 1) / 2) * barW;
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = Iphase > 0 ? palette.orange : palette.burgundy;
    ctx.fillRect(Math.min(zeroX, IclampX), barY + 2, Math.abs(IclampX - zeroX), barH - 4);
    ctx.restore();

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'right';
    ctx.fillText('I_φ', barX0 - 10, barY + barH / 2 + 4);
    ctx.textAlign = 'left';
    ctx.fillText('−1', barX0, barY + barH + 16);
    ctx.textAlign = 'center';
    ctx.fillText('0', zeroX, barY + barH + 16);
    ctx.textAlign = 'right';
    ctx.fillText('+1', barX0 + barW, barY + barH + 16);
  }

  runWhenVisible(canvas, () => { step(); draw(); });
})();

// FIGURE C: Kuramoto grid (14x14)
(() => {
  const canvas = document.getElementById('canvas-grid');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const kSlider = document.getElementById('grid-k-slider');
  const kVal = document.getElementById('grid-k-val');
  const resetBtn = document.getElementById('grid-reset');
  const newFreqsBtn = document.getElementById('grid-new-freqs');
  const readout = document.getElementById('grid-readout');

  const L = 14, N = L * L;
  let thetas = new Float32Array(N);
  const omegas = new Float32Array(N);
  let K = parseFloat(kSlider.value);

  function newFreqs() {
    for (let i = 0; i < N; i++) omegas[i] = 0.8 + (Math.random() - 0.5) * 0.6;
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
    const newThetas = new Float32Array(N);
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
        newThetas[i] = thetas[i] + d * dt;
      }
    }
    thetas = newThetas;
  }

  function compute_I_phase() {
    let s = 0, c = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        s += Math.cos(thetas[y * L + ((x + 1) % L)] - thetas[i]);
        s += Math.cos(thetas[((y + 1) % L) * L + x] - thetas[i]);
        c += 2;
      }
    }
    return s / c;
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 440);

    const cellSize = 22, gridW = L * cellSize;
    const x0 = (680 - gridW) / 2, y0 = 20;

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const brightness = (Math.cos(thetas[i]) + 1) / 2;
        ctx.fillStyle = `rgb(${40 + brightness * 215}, ${40 + brightness * 170}, ${50 + brightness * 80})`;
        ctx.fillRect(x0 + x * cellSize, y0 + y * cellSize, cellSize, cellSize);
      }
    }

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, gridW, gridW);

    const Iphase = compute_I_phase();
    readout.textContent = `I_φ = ${Iphase.toFixed(3)}`;

    const barY = 400, barX0 = 80, barW = 520, barH = 20;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(barX0, barY, barW, barH);
    ctx.strokeRect(barX0, barY, barW, barH);

    const zeroX = barX0 + barW / 2;
    ctx.strokeStyle = palette.axis;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();
    ctx.moveTo(zeroX, barY); ctx.lineTo(zeroX, barY + barH);
    ctx.stroke();
    ctx.setLineDash([]);

    const IclampX = barX0 + ((Iphase + 1) / 2) * barW;
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = Iphase > 0 ? palette.orange : palette.burgundy;
    ctx.fillRect(Math.min(zeroX, IclampX), barY + 2, Math.abs(IclampX - zeroX), barH - 4);
    ctx.restore();

    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'right';
    ctx.fillText('I_φ', barX0 - 10, barY + barH / 2 + 4);
    ctx.textAlign = 'left';
    ctx.fillText('−1', barX0, barY + barH + 16);
    ctx.textAlign = 'center';
    ctx.fillText('0', zeroX, barY + barH + 16);
    ctx.textAlign = 'right';
    ctx.fillText('+1', barX0 + barW, barY + barH + 16);
  }

  runWhenVisible(canvas, () => { step(); draw(); });
})();
