import { setupHiDPICanvas, runWhenVisible, palette, wireEquation } from '../common.js';

wireEquation('eq-free-energy', {
  fe: {
    name: 'F = E − TS — Helmholtz Free Energy',
    pronounce: '"F equals E minus T S"',
    description: 'Equilibrium states minimize $F$: energy $E$ favors alignment, temperature-weighted entropy $TS$ favors phase diversity.',
    link: '/curriculum/bkt-transition/',
    linkLabel: 'Drives vortex unbinding in BKT Primer →',
  },
  fnem: {
    name: 'F_nem(Z) — Nematic Lohe Free Energy',
    pronounce: '"F sub nem of Z"',
    description: 'Second-order InfoNCE expansion on $S^{D-1}$ balancing relational coupling against mean collapse $\\|\\bar{z}\\|^2$ and nematic anisotropy $\\|Z^\\top Z\\|_F^2$.',
    link: '/manifold/02-nematic-lohe-equivalence.html',
    linkLabel: 'Explored in Track 2 §02 →',
  },
  iso: {
    name: '1/D ≤ ‖C‖_F² ≤ 1 — Nematic Isotropy Bound',
    pronounce: '"one over D less than or equal to Frobenius norm of C squared less than or equal to one"',
    description: 'For unit vectors on $S^{D-1}$ with $C = \\frac{1}{N}Z^\\top Z$, $\\operatorname{Tr}(C) = 1$. Equal eigenvalues give $1/D$ (isotropic); rank-1 collapse gives $1$.',
  },
});

function gaussianRand() {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// ============================================================
// PANEL 1: N = 64 Langevin Coupled Rotors on S^1
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-free-energy');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);

  const tSlider = document.getElementById('fe-temp');
  const j1Slider = document.getElementById('fe-j1');
  const j2Slider = document.getElementById('fe-j2');
  const tVal = document.getElementById('fe-temp-val');
  const j1Val = document.getElementById('fe-j1-val');
  const j2Val = document.getElementById('fe-j2-val');
  const readout = document.getElementById('fe-readout');

  const N = 64;
  let th = new Float32Array(N);
  function seedRandom() {
    for (let i = 0; i < N; i++) th[i] = Math.random() * Math.PI * 2;
  }
  function seedAntipodal() {
    for (let i = 0; i < N; i++) th[i] = (i % 2 === 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.25;
  }
  seedRandom();

  let T = parseFloat(tSlider.value);
  let J1 = parseFloat(j1Slider.value);
  let J2 = parseFloat(j2Slider.value);

  function syncSliders(t, j1, j2) {
    T = t; J1 = j1; J2 = j2;
    tSlider.value = t.toFixed(2); tVal.textContent = t.toFixed(2);
    j1Slider.value = j1.toFixed(2); j1Val.textContent = j1.toFixed(2);
    j2Slider.value = j2.toFixed(2); j2Val.textContent = j2.toFixed(2);
  }

  tSlider.addEventListener('input', () => { T = parseFloat(tSlider.value); tVal.textContent = T.toFixed(2); });
  j1Slider.addEventListener('input', () => { J1 = parseFloat(j1Slider.value); j1Val.textContent = J1.toFixed(2); });
  j2Slider.addEventListener('input', () => { J2 = parseFloat(j2Slider.value); j2Val.textContent = J2.toFixed(2); });

  document.getElementById('fe-preset-polar')?.addEventListener('click', () => { syncSliders(0.25, 1.50, 0.00); });
  document.getElementById('fe-preset-nematic')?.addEventListener('click', () => { syncSliders(0.18, 0.00, 1.60); seedAntipodal(); });
  document.getElementById('fe-preset-chaos')?.addEventListener('click', () => { syncSliders(1.60, 0.40, 0.20); seedRandom(); });

  function step() {
    const dt = 0.04;
    let c1 = 0, s1 = 0, c2 = 0, s2 = 0;
    for (let i = 0; i < N; i++) {
      c1 += Math.cos(th[i]); s1 += Math.sin(th[i]);
      c2 += Math.cos(2 * th[i]); s2 += Math.sin(2 * th[i]);
    }
    c1 /= N; s1 /= N; c2 /= N; s2 /= N;
    const sq = Math.sqrt(2 * T * dt);
    const next = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const fPolar = J1 * (s1 * Math.cos(th[i]) - c1 * Math.sin(th[i]));
      const fNem = 2 * J2 * (s2 * Math.cos(2 * th[i]) - c2 * Math.sin(2 * th[i]));
      next[i] = th[i] + (fPolar + fNem) * dt + gaussianRand() * sq;
    }
    th = next;
  }

  function metrics() {
    let c1 = 0, s1 = 0, c2 = 0, s2 = 0;
    let cxx = 0, cxy = 0, cyy = 0;
    const B = 16;
    const bins = new Float32Array(B);
    for (let i = 0; i < N; i++) {
      const x = Math.cos(th[i]), y = Math.sin(th[i]);
      c1 += x; s1 += y;
      c2 += Math.cos(2 * th[i]); s2 += Math.sin(2 * th[i]);
      cxx += x * x; cxy += x * y; cyy += y * y;
      const ang = ((th[i] % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      bins[Math.min(B - 1, Math.floor((ang / (2 * Math.PI)) * B))]++;
    }
    const m1 = Math.hypot(c1, s1) / N;
    const m2 = Math.hypot(c2, s2) / N;
    cxx /= N; cxy /= N; cyy /= N;
    const normF2 = cxx * cxx + 2 * cxy * cxy + cyy * cyy;
    const E = -0.5 * J1 * m1 * m1 - 0.5 * J2 * m2 * m2;

    let S = 0;
    for (let b = 0; b < B; b++) {
      if (bins[b] > 0) {
        const p = bins[b] / N;
        S -= p * Math.log(p * B); // normalized relative to uniform (<= 0, so S_abs = ln(B) + S_rel; shift >= 0)
      }
    }
    const S_pos = Math.max(0, 1 + S / Math.log(B)); // normalized entropy in [0, 1]
    const F = E - T * S_pos;
    return { m1, m2, normF2, E, S: S_pos, F };
  }

  function draw() {
    for (let k = 0; k < 2; k++) step();
    const m = metrics();

    ctx.clearRect(0, 0, 680, 360);

    // Left: S^1 rotors
    const cx = 155, cy = 170, R = 105;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < N; i++) {
      const px = cx + Math.cos(th[i]) * R;
      const py = cy - Math.sin(th[i]) * R;
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Polar resultant vector
    let c1 = 0, s1 = 0;
    for (let i = 0; i < N; i++) { c1 += Math.cos(th[i]); s1 += Math.sin(th[i]); }
    c1 /= N; s1 /= N;
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + c1 * R, cy - s1 * R);
    ctx.stroke();

    // Nematic director headless axis (angle = 0.5 * atan2(s2, c2))
    let c2 = 0, s2 = 0;
    for (let i = 0; i < N; i++) { c2 += Math.cos(2 * th[i]); s2 += Math.sin(2 * th[i]); }
    const nemAng = 0.5 * Math.atan2(s2, c2);
    const nemLen = m.m2 * R * 0.9;
    ctx.strokeStyle = palette.green;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(nemAng) * nemLen, cy + Math.sin(nemAng) * nemLen);
    ctx.lineTo(cx + Math.cos(nemAng) * nemLen, cy - Math.sin(nemAng) * nemLen);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText('64 coupled rotors on S¹', cx, 312);
    ctx.fillStyle = palette.blue;
    ctx.fillText('blue = polar m₁', cx - 52, 332);
    ctx.fillStyle = palette.green;
    ctx.fillText('green = nematic axis m₂', cx + 60, 332);

    // Right: Mean-field Free Energy landscape F(m) = -0.5*J_eff*m^2 - T*S(m)
    const px0 = 330, py0 = 34, pw = 320, ph = 185;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(px0, py0, pw, ph);

    const Jeff = Math.max(J1, J2);
    const Fcurve = [];
    let fMin = Infinity, fMax = -Infinity;
    for (let i = 0; i <= 60; i++) {
      const mm = (i / 60) * 0.96;
      const S_mf = Math.sqrt(Math.max(0, 1 - mm * mm));
      const fVal = -0.5 * Jeff * mm * mm - T * S_mf;
      Fcurve.push([mm, fVal]);
      if (fVal < fMin) fMin = fVal;
      if (fVal > fMax) fMax = fVal;
    }
    const fSpan = Math.max(0.25, fMax - fMin);
    const mapX = (mm) => px0 + mm * pw;
    const mapY = (fv) => py0 + ph - ((fv - (fMin - 0.1 * fSpan)) / (1.2 * fSpan)) * ph;

    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    Fcurve.forEach(([mm, fv], idx) => {
      const x = mapX(mm), y = mapY(fv);
      idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();

    const activeOrder = J2 > J1 ? m.m2 : m.m1;
    const S_cur = Math.sqrt(Math.max(0, 1 - activeOrder * activeOrder));
    const F_cur = -0.5 * Jeff * activeOrder * activeOrder - T * S_cur;
    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(mapX(Math.min(0.96, activeOrder)), mapY(F_cur), 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'center';
    ctx.fillText('mean-field F(m) = E(m) − T·S(m)', px0 + pw / 2, py0 - 10);
    ctx.fillText('order parameter m →', px0 + pw / 2, py0 + ph + 18);

    // Bars below F(m)
    const by = 258;
    ctx.textAlign = 'left';
    ctx.font = '12px "SF Mono", monospace';
    ctx.fillStyle = palette.blue;
    ctx.fillText(`Polar m₁ = |⟨e^{iθ}⟩| = ${m.m1.toFixed(3)}`, px0, by);
    ctx.fillStyle = palette.green;
    ctx.fillText(`Nematic m₂           = ${m.m2.toFixed(3)}`, px0, by + 22);
    ctx.fillStyle = palette.orange;
    ctx.fillText(`‖C‖_F² ∈ [.5, 1]     = ${m.normF2.toFixed(3)}`, px0, by + 44);
    ctx.fillStyle = palette.burgundy;
    ctx.fillText(`E=${m.E.toFixed(2)}  S=${m.S.toFixed(2)}  F=${m.F.toFixed(2)}`, px0, by + 68);

    readout.textContent = `E = ${m.E.toFixed(2)} · S = ${m.S.toFixed(2)} · F = ${m.F.toFixed(2)} · m₁ = ${m.m1.toFixed(3)} · m₂ = ${m.m2.toFixed(3)} · ‖C‖_F² = ${m.normF2.toFixed(3)}`;
  }

  runWhenVisible(canvas, draw);
})();

// ============================================================
// PANEL 2: C = I_φ · ρ vs. Nematic Isotropy ||C||_F^2
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-capital-fe');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 310);
  const kSlider = document.getElementById('cfe-k');
  const gSlider = document.getElementById('cfe-gamma');
  const kVal = document.getElementById('cfe-k-val');
  const gVal = document.getElementById('cfe-gamma-val');
  const readout = document.getElementById('cfe-readout');

  const L = 12, N = L * L;
  let th = new Float32Array(N);
  const om = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    th[i] = Math.random() * Math.PI * 2;
    om[i] = (Math.random() - 0.5) * 0.8;
  }

  let K = parseFloat(kSlider.value);
  let gamma = parseFloat(gSlider.value);
  kSlider.addEventListener('input', () => { K = parseFloat(kSlider.value); kVal.textContent = K.toFixed(2); });
  gSlider.addEventListener('input', () => { gamma = parseFloat(gSlider.value); gVal.textContent = gamma.toFixed(2); });

  const histC = [];
  const histIso = [];

  function step() {
    const dt = 0.05;
    let c1 = 0, s1 = 0;
    for (let i = 0; i < N; i++) { c1 += Math.cos(th[i]); s1 += Math.sin(th[i]); }
    c1 /= N; s1 /= N;
    const next = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xm = (x - 1 + L) % L, xp = (x + 1) % L, ym = (y - 1 + L) % L, yp = (y + 1) % L;
        const nbr =
          Math.sin(th[y * L + xm] - th[i]) + Math.sin(th[y * L + xp] - th[i]) +
          Math.sin(th[ym * L + x] - th[i]) + Math.sin(th[yp * L + x] - th[i]);
        // Global nematic/mean dispersion keeps domains diverse against rank-1 collapse
        const rep = -gamma * (s1 * Math.cos(th[i]) - c1 * Math.sin(th[i]));
        next[i] = th[i] + (om[i] + K * nbr + rep) * dt + (Math.random() - 0.5) * 0.14;
      }
    }
    th = next;
  }

  function draw() {
    for (let r = 0; r < 2; r++) step();
    ctx.clearRect(0, 0, 680, 310);

    const cell = 18, x0 = 26, y0 = 32;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const b = (Math.cos(th[y * L + x]) + 1) / 2;
        ctx.fillStyle = `rgb(${40 + b * 215}, ${40 + b * 170}, ${50 + b * 80})`;
        ctx.fillRect(x0 + x * cell, y0 + y * cell, cell, cell);
      }
    }
    ctx.strokeStyle = palette.axis;
    ctx.strokeRect(x0, y0, L * cell, L * cell);

    let s = 0, nb = 0, cs = 0, sn = 0, cxx = 0, cxy = 0, cyy = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        s += Math.cos(th[y * L + ((x + 1) % L)] - th[i]); nb++;
        s += Math.cos(th[((y + 1) % L) * L + x] - th[i]); nb++;
        const cx = Math.cos(th[i]), sy = Math.sin(th[i]);
        cs += cx; sn += sy;
        cxx += cx * cx; cxy += cx * sy; cyy += sy * sy;
      }
    }
    const Ipos = Math.max(0, s / nb);
    const rho = Math.max(0, 1 - Math.hypot(cs, sn) / N);
    const C = Ipos * rho;
    cxx /= N; cxy /= N; cyy /= N;
    const normF2 = cxx * cxx + 2 * cxy * cxy + cyy * cyy;

    histC.push(C);
    histIso.push(normF2);
    if (histC.length > 120) { histC.shift(); histIso.shift(); }

    const rx = 280, ry = 32, rw = 370, rh = 216;
    ctx.strokeStyle = palette.axis;
    ctx.strokeRect(rx, ry, rw, rh);

    const bars = [
      ['I_φ (local alignment)', Ipos, 1, palette.blue],
      ['ρ (diversity)', rho, 1, palette.burgundy],
      ['C = I_φ · ρ', C, 0.6, palette.orange],
      ['‖C_cov‖_F² ∈ [0.5, 1]', normF2, 1, palette.green],
    ];
    bars.forEach(([label, val, vmax, color], idx) => {
      const y = ry + 18 + idx * 46;
      ctx.fillStyle = palette.textSoft;
      ctx.font = '12px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, rx + 14, y);
      ctx.textAlign = 'right';
      ctx.fillStyle = color;
      ctx.fillText(val.toFixed(3), rx + rw - 14, y);

      ctx.fillStyle = palette.bgSoft;
      ctx.strokeStyle = palette.grid;
      ctx.fillRect(rx + 14, y + 6, rw - 28, 12);
      ctx.strokeRect(rx + 14, y + 6, rw - 28, 12);
      ctx.fillStyle = color;
      ctx.fillRect(rx + 14, y + 6, Math.min(1, val / vmax) * (rw - 28), 12);
    });

    readout.textContent = `I_φ = ${Ipos.toFixed(3)} · ρ = ${rho.toFixed(3)} · C = ${C.toFixed(3)} · ‖C_cov‖_F² = ${normF2.toFixed(3)}`;
  }

  runWhenVisible(canvas, draw);
})();
