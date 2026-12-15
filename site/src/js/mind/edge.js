/**
 * Track 4 §01: The Edge & Open-Graph Flux
 * Fixed-link Kuramoto ensemble sweep across K in [0.15, 2.20]
 * (Box-Muller Gaussian thermal noise, open-boundary order metrics), live clickable
 * poke lattice with Fiedler/Shannon CLR toggle (dK/dt != 0 vs dK/dt = 0),
 * cross-substrate PAS gauges, and open-graph flux.
 */
import {
  setupHiDPICanvas,
  coherenceMetrics,
  wireEquation,
  runWhenVisible,
  palette,
  R0,
  K_BKT,
} from '../common.js';
import {
  computeFiedler,
  gridLaplacian,
  gridFiedlerSensitivity,
} from '../fiedler.js';
import {
  obsColors,
  drawObservatoryBackdrop,
  drawGlassPanel,
  drawGlowOrb,
} from '../manifold/orbit3d.js';

// Composite landmarks from R0
(() => {
  const f = 1 - R0(1);
  const u = 1 - R0(K_BKT);
  const ef = document.getElementById('comp-freeze');
  const eu = document.getElementById('comp-unfreeze');
  if (ef) ef.textContent = `1 − R₀(1) = ${f.toFixed(3)}`;
  if (eu) eu.textContent = `1 − R₀(K_BKT) = ${u.toFixed(3)}`;
})();

// =========================================================================
// Genuine Numerical Ensemble Sweep (8-seed Gaussian noise ensemble)
// =========================================================================
const Dnoise = 0.65;
const Klo = 0.15;
const Khi = 2.20;
function Kof(s) { return Klo + (Khi - Klo) * s; }

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussianRng(rng) {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function computeGenuineSweep() {
  const L = 10;
  const N = L * L;
  const nSeeds = 8;
  const nK = 22;
  const dt = 0.05;
  const sq = Math.sqrt(2 * Dnoise * dt);
  const stepsEquil = 80;
  const stepsSample = 40;

  // Initialize 8 independent runs from K = Khi down to Klo
  const seeds = [];
  for (let s = 0; s < nSeeds; s++) {
    const rng = mulberry32(202604 + s * 97);
    const om = new Float32Array(N);
    const th = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      om[i] = (rng() - 0.5) * 0.65;
      th[i] = rng() * Math.PI * 2;
    }
    seeds.push({ rng, om, th, nt: new Float32Array(N) });
  }

  const pts = [];
  // Descend in K at fixed noise amplitude. Continue each run from the previous setting.
  for (let ki = nK; ki >= 0; ki--) {
    const K = Klo + ((Khi - Klo) * ki) / nK;
    const seedI = [];
    let sumRhoAll = 0;
    let sumCAll = 0;

    for (const sd of seeds) {
      let { th, nt, om, rng } = sd;
      for (let st = 0; st < stepsEquil; st++) {
        for (let y = 0; y < L; y++) {
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            let c = 0;
            if (x > 0) c += Math.sin(th[y * L + (x - 1)] - th[i]);
            if (x + 1 < L) c += Math.sin(th[y * L + (x + 1)] - th[i]);
            if (y > 0) c += Math.sin(th[(y - 1) * L + x] - th[i]);
            if (y + 1 < L) c += Math.sin(th[(y + 1) * L + x] - th[i]);
            nt[i] = th[i] + (om[i] + K * c) * dt + gaussianRng(rng) * sq;
          }
        }
        const tmp = th; th = nt; nt = tmp;
      }

      let sumI = 0;
      let sumRho = 0;
      let sumC = 0;
      for (let st = 0; st < stepsSample; st++) {
        for (let y = 0; y < L; y++) {
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            let c = 0;
            if (x > 0) c += Math.sin(th[y * L + (x - 1)] - th[i]);
            if (x + 1 < L) c += Math.sin(th[y * L + (x + 1)] - th[i]);
            if (y > 0) c += Math.sin(th[(y - 1) * L + x] - th[i]);
            if (y + 1 < L) c += Math.sin(th[(y + 1) * L + x] - th[i]);
            nt[i] = th[i] + (om[i] + K * c) * dt + gaussianRng(rng) * sq;
          }
        }
        const tmp = th; th = nt; nt = tmp;

        const m = coherenceMetrics(th, L);
        sumI += m.Iphat;
        sumRho += m.rho;
        sumC += m.C;
      }

      sd.th = th;
      sd.nt = nt;
      const meanISeed = sumI / stepsSample;
      seedI.push(meanISeed);
      sumRhoAll += sumRho / stepsSample;
      sumCAll += sumC / stepsSample;
    }

    const meanI = seedI.reduce((a, b) => a + b, 0) / nSeeds;
    const varI = seedI.reduce((a, b) => a + (b - meanI) * (b - meanI), 0) / nSeeds;
    const meanRho = sumRhoAll / nSeeds;
    const meanC = sumCAll / nSeeds;
    const chi = N * varI;
    pts.push({ K, Iphi: meanI, rho: meanRho, C: meanC, chi });
  }

  pts.sort((a, b) => a.Iphi - b.Iphi);
  const maxRho = Math.max(...pts.map((p) => p.rho)) || 1;
  const maxC = Math.max(...pts.map((p) => p.C)) || 1;
  const maxChi = Math.max(...pts.map((p) => p.chi)) || 1;
  for (const p of pts) {
    p.rhoN = p.rho / maxRho;
    p.CN = p.C / maxC;
    p.chiN = p.chi / maxChi;
  }
  return pts;
}

const SWEEP = computeGenuineSweep();

function nearestByIphi(val) {
  let best = SWEEP[0];
  let bd = Infinity;
  for (const p of SWEEP) {
    const d = Math.abs(p.Iphi - val);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

// =========================================================================
// FIGURE 1: Live Pokeable Lattice + Genuine Numerical Sweep
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-edge');
  if (!canvas) return;
  const W = 680;
  const H = 430;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const L = 14;
  const N = L * L;
  const slider = document.getElementById('edge-s');
  const regimeEl = document.getElementById('edge-regime');
  const readout = document.getElementById('edge-readout');
  const clrBtn = document.getElementById('edge-clr-toggle');
  const reseedBtn = document.getElementById('edge-reseed');

  let s = parseFloat(slider?.value || '0.26');
  let livingCLR = false;
  let th = new Float32Array(N);
  const om = new Float32Array(N);
  const Kh = new Float64Array(N);
  const Kv = new Float64Array(N);
  const live = { th, Kh, Kv, sensitivity: null };
  const kicks = new Float64Array(N);
  let frameCount = 0;

  const ihist = [];
  let twin = null;
  let paused = false;
  document.getElementById('edge-pause')?.addEventListener('click', e => {
    paused = !paused;
    e.currentTarget.textContent = paused ? 'Resume' : 'Pause';
  });

  function reseed() {
    ihist.length = 0;
    twin = null;
    frameCount = 0;
    const K0 = Kof(s);
    for (let i = 0; i < N; i++) {
      th[i] = Math.random() * Math.PI * 2;
      om[i] = (Math.random() - 0.5) * 0.7;
      Kh[i] = K0;
      Kv[i] = K0;
    }
    live.sensitivity = null;
  }
  reseed();

  slider?.addEventListener('input', () => {
    s = parseFloat(slider.value);
    twin = null;
    if (!livingCLR) {
      const K0 = Kof(s);
      Kh.fill(K0);
      Kv.fill(K0);
    }
  });
  reseedBtn?.addEventListener('click', reseed);
  clrBtn?.addEventListener('click', () => {
    livingCLR = !livingCLR;
    twin = null;
    clrBtn.textContent = livingCLR ? 'Use fixed links' : 'Let links adapt';
    clrBtn.setAttribute('aria-pressed', String(livingCLR));
    frameCount = 0;
    clrBtn.classList.toggle('primary', livingCLR);
    if (!livingCLR) {
      const K0 = Kof(s);
      Kh.fill(K0);
      Kv.fill(K0);
    }
  });

  const gx = 28;
  const gy = 38;
  const gw = 212;
  const px = 300;
  const py = 38;
  const pw = 352;
  const ph = 248;

  function pokeAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = (clientX - rect.left) * (W / rect.width);
    const ly = (clientY - rect.top) * (H / rect.height);
    if (lx < gx || lx >= gx + gw || ly < gy || ly >= gy + gw) return;
    const cell = gw / L;
    const cx = Math.floor((lx - gx) / cell);
    const cy = Math.floor((ly - gy) / cell);
    nudge(cx, cy);
  }
  document.getElementById('edge-poke')?.addEventListener('click', () => nudge(L >> 1, L >> 1));
  function nudge(cx, cy) {
    // Copy before the impulse. Cached sensitivities are read-only and replaced
    // independently on the next scheduled refresh for each of the two grids.
    twin = {
      th: th.slice(), Kh: Kh.slice(), Kv: Kv.slice(), sensitivity: live.sensitivity,
      touched: new Uint8Array(N), age: 0,
    };
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const dx = Math.abs(x - cx), dy = Math.abs(y - cy);
        const d2 = Math.min(dx, L - dx) ** 2 + Math.min(dy, L - dy) ** 2;
        const i = y * L + x;
        if (d2 <= 9) {
          th[i] += 2.4 * Math.exp(-d2 / 5);
          twin.touched[i] = 1;
        }
      }
    }
  }
  canvas.style.cursor = 'crosshair';
  canvas.addEventListener('pointerdown', (e) => pokeAt(e.clientX, e.clientY));

  function wrapPi(d) { return Math.atan2(Math.sin(d), Math.cos(d)); }

  function vortices() {
    const out = [];
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const a = th[y * L + x];
        const b = th[y * L + ((x + 1) % L)];
        const c = th[((y + 1) % L) * L + ((x + 1) % L)];
        const d = th[((y + 1) % L) * L + x];
        const w = wrapPi(b - a) + wrapPi(c - b) + wrapPi(d - c) + wrapPi(a - d);
        const n = Math.round(w / (2 * Math.PI));
        if (n !== 0) out.push({ x, y, n });
      }
    }
    return out;
  }

  function stepLive() {
    for (let i = 0; i < N; i++) kicks[i] = gaussianRng(Math.random);
    advance(live);
    if (twin) {
      advance(twin);
      twin.age++;
    }
    frameCount++;
  }

  function advance(state) {
    const { th, Kh, Kv } = state;
    const dt = 0.05;
    const sq = Math.sqrt(2 * Dnoise * dt);
    const nt = new Float32Array(N);
    const nextH = livingCLR ? new Float64Array(N) : null;
    const nextV = livingCLR ? new Float64Array(N) : null;
    const Ktarget = Kof(s);
    const lam = 0.5 / Math.max(0.25, Ktarget * 2.5);
    const eta = 0.35;

    if (livingCLR && frameCount % 12 === 0) {
      const lap = gridLaplacian({ L, Kh, Kv });
      const { v_2 } = computeFiedler({ applyL: lap.applyL, N, m: 18, seed: 7 });
      state.sensitivity = gridFiedlerSensitivity({ L, v: v_2 });
    }

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xm = (x - 1 + L) % L;
        const xp = (x + 1) % L;
        const ym = (y - 1 + L) % L;
        const yp = (y + 1) % L;
        const kE = Kh[i];
        const kW = Kh[y * L + xm];
        const kS = Kv[i];
        const kN = Kv[ym * L + x];
        const c =
          kE * Math.sin(th[y * L + xp] - th[i]) +
          kW * Math.sin(th[y * L + xm] - th[i]) +
          kS * Math.sin(th[yp * L + x] - th[i]) +
          kN * Math.sin(th[ym * L + x] - th[i]);
        nt[i] = th[i] + (om[i] + c) * dt + kicks[i] * sq;

        if (livingCLR) {
          const shE = state.sensitivity ? state.sensitivity.Sh[i] : 0;
          const shS = state.sensitivity ? state.sensitivity.Sv[i] : 0;
          nextH[i] = Math.max(0.05, Math.min(2.2, kE + eta * (R0(kE) * Math.cos(th[y * L + xp] - th[i]) - 2 * lam * kE + 0.35 * shE) * dt));
          nextV[i] = Math.max(0.05, Math.min(2.2, kS + eta * (R0(kS) * Math.cos(th[yp * L + x] - th[i]) - 2 * lam * kS + 0.35 * shS) * dt));
        }
      }
    }
    if (livingCLR) { Kh.set(nextH); Kv.set(nextV); }
    th.set(nt);
  }

  const xMin = 0;
  const xMax = 1.0;
  const X = (iphi) => px + ((Math.min(xMax, Math.max(xMin, iphi)) - xMin) / (xMax - xMin)) * pw;
  const Y = (v) => py + ph - Math.min(1, Math.max(0, v)) * ph;

  function drawCurve(field, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    SWEEP.forEach((p, i) => {
      const xx = X(p.Iphi);
      const yy = Y(p[field]);
      if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    });
    ctx.stroke();
  }

  function draw() {
    if (!paused) for (let r = 0; r < 2; r++) stepLive();
    const obs = obsColors();
    ctx.clearRect(0, 0, W, H);
    drawObservatoryBackdrop(ctx, W, H, { cx: gx + gw / 2, cy: gy + gw / 2, stars: false });

    const m = coherenceMetrics(th, L);
    const Iphi = m.Iphat;
    const sw = nearestByIphi(Iphi);
    const vlist = vortices();
    if (!paused) ihist.push(Iphi);
    if (ihist.length > 220) ihist.shift();

    // Live lattice
    const cell = gw / L;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const p = th[y * L + x];
        const b = (Math.cos(p) + 1) / 2;
        if (obs.dark) {
          ctx.fillStyle = `rgba(${Math.round(12 + b * 44)}, ${Math.round(24 + b * 108)}, ${Math.round(56 + b * 124)}, 0.58)`;
        } else {
          ctx.fillStyle = `rgb(${Math.round(36 + b * 78)}, ${Math.round(40 + b * 86)}, ${Math.round(62 + b * 66)})`;
        }
        ctx.fillRect(gx + x * cell, gy + y * cell, cell + 0.5, cell + 0.5);

        const ccx = gx + (x + 0.5) * cell;
        const ccy = gy + (y + 0.5) * cell;
        const dx = Math.cos(p);
        const dy = Math.sin(p);
        const len = cell * 0.38;
        ctx.strokeStyle = obs.dark ? (b > 0.65 ? obs.goldBright : obs.cyan) : (b > 0.5 ? 'rgba(22,22,32,0.78)' : 'rgba(247,244,236,0.88)');
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(ccx - dx * len, ccy - dy * len);
        ctx.lineTo(ccx + dx * len, ccy + dy * len);
        ctx.stroke();
      }
    }

    vlist.forEach((v) => {
      const vx = gx + (v.x + 1) * cell;
      const vy = gy + (v.y + 1) * cell;
      drawGlowOrb(ctx, vx, vy, cell * 0.34, v.n > 0 ? obs.crimson : obs.cyan, { glowScale: 2.2 });
      ctx.font = 'bold 10px monospace';
      ctx.fillStyle = obs.dark ? '#111' : '#fff';
      ctx.textAlign = 'center';
      ctx.fillText(v.n > 0 ? '+' : '−', vx, vy + 3);
    });

    let outside = 0;
    if (twin) {
      for (let i = 0; i < N; i++) {
        const difference = Math.abs(wrapPi(th[i] - twin.th[i]));
        if (difference < 0.1) continue;
        if (!twin.touched[i]) outside++;
        const x = gx + (i % L + 0.5) * cell;
        const y = gy + (Math.floor(i / L) + 0.5) * cell;
        ctx.beginPath();
        ctx.arc(x, y, cell * 0.4, 0, Math.PI * 2);
        ctx.lineWidth = twin.touched[i] ? 1 : 2.2;
        ctx.strokeStyle = twin.touched[i] ? obs.textSoft : obs.goldBright;
        ctx.stroke();
      }
    }

    ctx.strokeStyle = obs.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, gy, gw, gw);
    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 11.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('live lattice — click to poke', gx + gw / 2, gy - 12);

    // Pulse I_phi(t)
    const hy = gy + gw + 26;
    const hh = 42;
    drawGlassPanel(ctx, gx, hy, gw, hh, { radius: 6 });
    ctx.strokeStyle = obs.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < ihist.length; i++) {
      const xx = gx + (i / 220) * gw;
      let yy = hy + hh - ihist[i] * hh;
      yy = Math.max(hy, Math.min(hy + hh, yy));
      if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke();
    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 10px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('A(t) · neighbor agreement', gx + 5, hy + 13);

    // Sweep plot (from genuine numerical simulation!)
    drawGlassPanel(ctx, px, py, pw, ph, { radius: 8 });
    drawCurve('chiN', obs.violet, 1.8);
    drawCurve('rhoN', obs.cyan, 1.8);
    drawCurve('CN', obs.gold, 2.4);

    ctx.strokeStyle = obs.textSoft;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(X(Iphi), py);
    ctx.lineTo(X(Iphi), py + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    drawGlowOrb(ctx, X(sw.Iphi), Y(sw.CN), 4.8, obs.goldBright, { glowScale: 2.5 });

    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('0 · opposed', px, py + ph + 16);
    ctx.textAlign = 'right';
    ctx.fillText('1 · aligned', px + pw, py + ph + 16);
    ctx.textAlign = 'center';
    ctx.fillText('Neighbor agreement A →', px + pw / 2, py + ph + 34);

    const lx = px + 8;
    const ly = py + 14;
    const leg = [
      ['C  coherence capital (I_pos·ρ)', obs.gold],
      ['ρ  circular diversity (1−|⟨e^{iθ}⟩|)', obs.cyan],
      ['χ  variation across runs', obs.violet],
    ];
    ctx.font = '10.5px "SF Mono", monospace';
    ctx.textAlign = 'left';
    leg.forEach(([t, c], i) => {
      ctx.fillStyle = c;
      ctx.fillRect(lx, ly + i * 16 - 5, 14, 3);
      ctx.fillStyle = obs.textSoft;
      ctx.fillText(t, lx + 20, ly + i * 16 - 1);
    });

    const meanK = (Kh.reduce((a, b) => a + b) + Kv.reduce((a, b) => a + b)) / (2 * N);
    if (regimeEl) regimeEl.textContent = Kof(s).toFixed(2);
    if (readout) {
      readout.textContent = `${livingCLR ? "Adaptive" : "Fixed"} · mean K = ${meanK.toFixed(2)} · A = ${Iphi.toFixed(3)} · ρ = ${m.rho.toFixed(3)} · C = ${m.C.toFixed(3)} · vortices = ${vlist.length}` +
        (twin ? ` · step ${twin.age} after nudge · ${outside} outside the patch differ by ≥ 0.1 rad` : '');
    }
  }

  runWhenVisible(canvas, draw);
})();

// =========================================================================
// FIGURE 2: Three-substrate PAS ≈ 0.766 gauges
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-gauges');
  if (!canvas) return;
  const W = 680;
  const H = 170;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const subs = [
    { name: 'molecule', sub: '999 organic, electron density', v: 0.7656 },
    { name: 'brain (EEG)', sub: 'cortical recordings', v: 0.760 },
    { name: 'text', sub: 'coherent language', v: 0.756 },
  ];
  const gw = 200;
  const gap = (W - 3 * gw) / 4;
  const top = 36;
  const h = 14;

  function draw() {
    const obs = obsColors();
    ctx.clearRect(0, 0, W, H);
    drawObservatoryBackdrop(ctx, W, H, { stars: false });
    subs.forEach((d, i) => {
      const x0 = gap + i * (gw + gap);
      // Reference values only. An animated trajectory would imply a measured time series.

      ctx.fillStyle = obs.textSoft;
      ctx.font = 'italic 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.name, x0 + gw / 2, top - 12);

      const ty = top + 6;
      drawGlassPanel(ctx, x0, ty, gw, h, { radius: 4 });
      ctx.fillStyle = obs.dark ? 'rgba(240, 192, 96, 0.14)' : 'rgba(217, 114, 54, 0.12)';
      ctx.fillRect(x0 + 0.6 * gw, ty, 0.3 * gw, h);
      ctx.fillStyle = obs.gold;
      ctx.fillRect(x0, ty, Math.max(0, Math.min(1, d.v)) * gw, h);

      ctx.strokeStyle = obs.cyan;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.moveTo(x0 + 0.766 * gw, ty - 5);
      ctx.lineTo(x0 + 0.766 * gw, ty + h + 5);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = obs.textFaint;
      ctx.font = '10px "SF Mono", monospace';
      ctx.textAlign = 'left'; ctx.fillText('0', x0, ty + h + 16);
      ctx.textAlign = 'right'; ctx.fillText('1', x0 + gw, ty + h + 16);
      ctx.textAlign = 'center';
      ctx.fillStyle = obs.gold;
      ctx.font = '13px "SF Mono", monospace';
      ctx.fillText('PAS = ' + d.v.toFixed(3), x0 + gw / 2, ty + h + 32);
      ctx.fillStyle = obs.textFaint;
      ctx.font = 'italic 11px Georgia, serif';
      ctx.fillText(d.sub, x0 + gw / 2, ty + h + 50);
    });
  }

  runWhenVisible(canvas, draw);
})();

// =========================================================================
// FIGURE 3: Open-graph flux I(t) = dC/dt >= 0
// =========================================================================
wireEquation('eq-flux', {
  I: {
    name: 'I(t) — Coherence-Capital Flux',
    pronounce: '"eye of t"',
    description: 'A name for how quickly the chosen score changes. A flat score alone cannot tell you whether the underlying state is still moving.',
  },
  dCdt: {
    name: 'dC/dt — Time Derivative of C',
    pronounce: '"dee-C dee-t"',
    description: 'The instantaneous slope of C. In the plot we use the change over one discrete step.',
    link: '/foundations/sections/03-clr.html',
    linkLabel: 'Built in Core Law §03 →',
  },
  rate: {
    name: 'Change per step in this model',
    pronounce: '"rate of change"',
    description: 'In this example growth is proportional to the unused capacity. The ceiling rises by assumption when the size parameter increases.',
  },
});

(() => {
  const canvas = document.getElementById('canvas-flux');
  if (!canvas) return;
  const W = 680;
  const H = 380;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('flux-readout');

  const rate = 0.012;
  let N = 64;
  const capOf = (n) => 0.25 + 0.5 * Math.log10(n / 32);
  let Cmax = capOf(N);
  let C = 0;
  let flux = 0;
  const histC = [];
  const histF = [];
  const growMarks = [];
  const MAXLEN = 300;

  function reset() {
    N = 64;
    Cmax = capOf(N);
    C = 0;
    flux = 0;
    histC.length = 0;
    histF.length = 0;
    growMarks.length = 0;
  }
  document.getElementById('flux-reset')?.addEventListener('click', reset);
  document.getElementById('flux-grow')?.addEventListener('click', () => {
    N += 48;
    Cmax = capOf(N);
    growMarks.push(histC.length);
  });

  const px0 = 56;
  const pw = 588;
  const topY = 30;
  const topH = 180;
  const botY = 238;
  const botH = 96;
  const Cscale = 1.4;
  const Fscale = 0.02;

  function step() {
    flux = (Cmax - C) * rate;
    C += flux;
    histC.push(C);
    histF.push(flux);
    if (histC.length > MAXLEN) {
      histC.shift();
      histF.shift();
      for (let i = 0; i < growMarks.length; i++) growMarks[i]--;
    }
    while (growMarks.length && growMarks[0] < 0) growMarks.shift();
  }

  function panel(y, h, label) {
    const obs = obsColors();
    drawGlassPanel(ctx, px0, y, pw, h, { radius: 8 });
    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, px0 + 6, y + 14);
  }

  function draw() {
    step();
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { stars: false });
    const X = (i) => px0 + (i / MAXLEN) * pw;

    panel(topY, topH, 'C(t) — coherence capital');
    const ceilY = topY + topH - (Cmax / Cscale) * topH;
    ctx.strokeStyle = obs.grid;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(px0, ceilY);
    ctx.lineTo(px0 + pw, ceilY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = obs.textFaint;
    ctx.font = '10px "SF Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('ceiling (fixed graph)', px0 + pw - 4, ceilY - 4);

    growMarks.forEach((m) => {
      ctx.strokeStyle = obs.emerald;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(X(m), topY);
      ctx.lineTo(X(m), topY + topH);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    ctx.strokeStyle = obs.gold;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    histC.forEach((c, i) => {
      const x = X(i);
      const yy = topY + topH - (c / Cscale) * topH;
      if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    });
    ctx.stroke();

    panel(botY, botH, 'I = dC/dt — coherence flux');
    ctx.fillStyle = obs.dark ? 'rgba(56, 217, 255, 0.18)' : 'rgba(107, 164, 212, 0.22)';
    ctx.strokeStyle = obs.cyan;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px0, botY + botH);
    histF.forEach((f, i) => ctx.lineTo(X(i), botY + botH - Math.min(1, f / Fscale) * botH));
    if (histF.length) ctx.lineTo(X(histF.length - 1), botY + botH);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    histF.forEach((f, i) => {
      const x = X(i);
      const yy = botY + botH - Math.min(1, f / Fscale) * botH;
      if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    });
    ctx.stroke();

    if (flux < Fscale * 0.06) {
      ctx.fillStyle = obs.textFaint;
      ctx.font = 'italic 11.5px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('flux → 0 : capital saturated — grow graph to continue', px0 + pw - 6, botY + botH - 8);
    }

    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('time →', px0 + pw / 2, H - 10);

    if (readout) readout.textContent = `C = ${C.toFixed(3)} · I = ${flux.toFixed(4)} · N = ${N}`;
  }

  runWhenVisible(canvas, draw);
})();
