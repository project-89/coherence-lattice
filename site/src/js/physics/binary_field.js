import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 05: The Binary Field (CLR Phase Diagram)
   Ported cleanly to shared common.js, wireEquation, setupHiDPICanvas.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, wireEquation, runWhenVisible } from '../common.js';

function initFigure1() {
  const c = document.getElementById('c-fig1');
  if (!c) return;

  let A1 = 0.0, A2 = 0.0, th = [0, 0.4, 2.2];
  let running = true, gGain = 1.1, lDecay = 0.55;
  const w = [1.0, 1.05, 2.6];
  const ro = document.getElementById('r-fig1');

  const gEl = document.getElementById('t-fig1-g');
  const lEl = document.getElementById('t-fig1-l');
  if (gEl) makeTunable(gEl, { min: 0.2, max: 2.5, step: 0.05, value: 1.1, format: (v) => v.toFixed(2), onChange: (v) => { gGain = v; } });
  if (lEl) makeTunable(lEl, { min: 0.1, max: 1.5, step: 0.05, value: 0.55, format: (v) => v.toFixed(2), onChange: (v) => { lDecay = v; } });

  const btnP = document.getElementById('btn-fig1-play');
  const btnS = document.getElementById('btn-fig1-shuffle');
  const btnR = document.getElementById('btn-fig1-reset');
  if (btnP) btnP.addEventListener('click', () => { running = !running; btnP.textContent = running ? 'Pause' : 'Play'; });
  if (btnS) btnS.addEventListener('click', () => { th = [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28]; });
  if (btnR) btnR.addEventListener('click', () => { A1 = 0; A2 = 0; th = [0, 0.4, 2.2]; });

  function drawBond(ctx, x1, y1, x2, y2, A, K, lbl, P) {
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

    ctx.strokeStyle = A > 0.7 ? P.green : (A > 0.3 ? P.accent : P.axis);
    ctx.lineWidth = 1.5 + 8 * A;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

    ctx.fillStyle = P.text;
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(lbl + ': A=' + A.toFixed(2) + ' (K=' + K.toFixed(2) + ')', (x1 + x2) / 2, y1 - 18);
  }

  function drawOsc(ctx, cx, cy, r, t, lbl, col, P) {
    ctx.fillStyle = P.bg;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t) * (r - 4), cy - Math.sin(t) * (r - 4)); ctx.stroke();
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lbl, cx, cy + r + 16);
  }

  const ctx = setupHiDPICanvas(c, 540, 175);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const Kc = lDecay / gGain;

    if (running) {
      const sub = 6, sdt = dt / sub;
      for (let s = 0; s < sub; s++) {
        const K1 = 0.08 + 2.5 * A1;
        const K2 = 0.08 + 2.5 * A2;
        const d0 = w[0] + K1 * Math.sin(th[1] - th[0]);
        const d1 = w[1] + K1 * Math.sin(th[0] - th[1]) + K2 * Math.sin(th[2] - th[1]);
        const d2 = w[2] + K2 * Math.sin(th[1] - th[2]);
        th[0] += d0 * sdt; th[1] += d1 * sdt; th[2] += d2 * sdt;
        const c1 = Math.max(0, Math.cos(th[1] - th[0]));
        const c2 = Math.max(0, Math.cos(th[2] - th[1]));
        A1 = Math.max(0, Math.min(1, A1 + (gGain * c1 * (1 - A1) - lDecay * A1) * sdt));
        A2 = Math.max(0, Math.min(1, A2 + (gGain * c2 * (1 - A2) - lDecay * A2) * sdt));
      }
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 540, 175);

    const K1 = 0.08 + 2.5 * A1;
    const K2 = 0.08 + 2.5 * A2;
    drawBond(ctx, 110, 82, 270, 82, A1, K1, 'bond 1', P);
    drawBond(ctx, 270, 82, 430, 82, A2, K2, 'bond 2', P);
    drawOsc(ctx, 110, 82, 28, th[0], 'θ₀ (ω=1.00)', P.accent, P);
    drawOsc(ctx, 270, 82, 28, th[1], 'θ₁ (ω=1.05)', P.blue, P);
    drawOsc(ctx, 430, 82, 28, th[2], 'θ₂ (ω=2.60)', P.vortex, P);

    if (ro) {
      ro.innerHTML =
        `<span><code>g/ℓ</code> = ${(gGain / lDecay).toFixed(2)} (K_c = ${Kc.toFixed(2)})</span>` +
        `<span>Bond 1: <strong>${A1 > 0.4 ? 'LOCKED' : 'decayed'}</strong> (A=${A1.toFixed(2)})</span>` +
        `<span>Bond 2: <strong>${A2 > 0.4 ? 'LOCKED' : 'decayed'}</strong> (A=${A2.toFixed(2)})</span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initRing() {
  const c = document.getElementById('c-ring');
  if (!c) return;
  const N = 6;
  const th = [0, 0.2, 0.4, 2.5, 2.7, 2.9];
  const w = [1.0, 1.04, 0.98, 2.5, 2.55, 2.48];
  const A = [0.5, 0.5, 0.1, 0.5, 0.5, 0.1];
  let running = true, g = 1.2, l = 0.5;
  const ro = document.getElementById('r-ring');

  const gEl = document.getElementById('t-rg');
  const lEl = document.getElementById('t-rl');
  if (gEl) makeTunable(gEl, { min: 0.2, max: 2.5, step: 0.05, value: 1.2, format: (v) => v.toFixed(2), onChange: (v) => { g = v; } });
  if (lEl) makeTunable(lEl, { min: 0.1, max: 1.5, step: 0.05, value: 0.5, format: (v) => v.toFixed(2), onChange: (v) => { l = v; } });

  const btnP = document.getElementById('btn-r-play');
  const btnS = document.getElementById('btn-r-split');
  const btnR = document.getElementById('btn-r-rand');
  if (btnP) btnP.addEventListener('click', () => { running = !running; btnP.textContent = running ? 'Pause' : 'Play'; });
  if (btnS) btnS.addEventListener('click', () => {
    for (let i = 0; i < N; i++) {
      w[i] = i < 3 ? 1.0 + (Math.random() - 0.5) * 0.08 : 2.5 + (Math.random() - 0.5) * 0.08;
      th[i] = i < 3 ? Math.random() * 0.4 : 2.5 + Math.random() * 0.4;
      A[i] = 0.3;
    }
  });
  if (btnR) btnR.addEventListener('click', () => {
    for (let i = 0; i < N; i++) {
      w[i] = 1.0 + Math.random() * 2.0;
      th[i] = Math.random() * 6.28;
      A[i] = 0.3;
    }
  });

  const ctx = setupHiDPICanvas(c, 480, 230);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) {
      const sub = 6, sdt = dt / sub;
      for (let s = 0; s < sub; s++) {
        const dth = new Array(N).fill(0);
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N;
          const k = (i - 1 + N) % N;
          const K_ij = 0.05 + 2.5 * A[i];
          const K_ki = 0.05 + 2.5 * A[k];
          dth[i] = w[i] + K_ij * Math.sin(th[j] - th[i]) + K_ki * Math.sin(th[k] - th[i]);
        }
        for (let i = 0; i < N; i++) th[i] += dth[i] * sdt;
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N;
          const cVal = Math.max(0, Math.cos(th[j] - th[i]));
          A[i] = Math.max(0, Math.min(1, A[i] + (g * cVal * (1 - A[i]) - l * A[i]) * sdt));
        }
      }
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 480, 230);

    const cx = 140, cy = 115, R = 75;
    const pos = [];
    for (let i = 0; i < N; i++) {
      const ang = -Math.PI / 2 + (i / N) * Math.PI * 2;
      pos.push([cx + Math.cos(ang) * R, cy + Math.sin(ang) * R]);
    }
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      ctx.strokeStyle = A[i] > 0.5 ? P.accent : P.grid;
      ctx.lineWidth = 1.5 + 7 * A[i];
      ctx.beginPath(); ctx.moveTo(pos[i][0], pos[i][1]); ctx.lineTo(pos[j][0], pos[j][1]); ctx.stroke();
    }
    for (let i = 0; i < N; i++) {
      const [px, py] = pos[i];
      ctx.fillStyle = P.bg;
      ctx.strokeStyle = i < 3 ? P.blue : P.orange;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = i < 3 ? P.blue : P.orange;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(th[i]) * 12, py - Math.sin(th[i]) * 12); ctx.stroke();
    }

    const bx = 265, bw = 190, by0 = 32, rowH = 28;
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Bond couplings (g/ℓ = ' + (g / l).toFixed(2) + ')', bx, 20);
    for (let i = 0; i < N; i++) {
      const y = by0 + i * rowH;
      ctx.fillStyle = P.textSoft;
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`e_${i}${(i + 1) % N}`, bx, y + 14);
      ctx.fillStyle = P.grid;
      ctx.fillRect(bx + 42, y + 4, bw - 82, 12);
      ctx.fillStyle = A[i] > 0.5 ? P.accent : P.axis;
      ctx.fillRect(bx + 42, y + 4, (bw - 82) * A[i], 12);
      ctx.fillStyle = P.text;
      ctx.fillText(A[i].toFixed(2), bx + bw - 34, y + 14);
    }

    const locked = A.filter((v) => v > 0.5).length;
    if (ro) {
      ro.innerHTML = `<span>Active bonds: <strong>${locked}/${N}</strong></span><span>Decayed: <strong>${N - locked}/${N}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initLattice() {
  const c = document.getElementById('c-lat');
  if (!c) return;
  const L = 14, N = L * L;
  const th = new Float64Array(N);
  const w = new Float64Array(N);
  const Kh = new Float64Array(N);
  const Kv = new Float64Array(N);
  let running = true, g = 0.85, l = 0.35;
  const ro = document.getElementById('r-lat');
  const histI = [], histC = [];

  function reset(mode) {
    histI.length = 0;
    histC.length = 0;
    for (let i = 0; i < N; i++) {
      th[i] = Math.random() * Math.PI * 2;
      w[i] = (Math.random() - 0.5) * 1.4;
      Kh[i] = 0.35 + (Math.random() - 0.5) * 0.2;
      Kv[i] = 0.35 + (Math.random() - 0.5) * 0.2;
    }
    if (mode === 'patch') {
      for (let y = 3; y < 10; y++) {
        for (let x = 3; x < 10; x++) {
          const i = y * L + x;
          th[i] = 0.2 + (Math.random() - 0.5) * 0.1;
          w[i] = 0.0;
          Kh[i] = 0.85;
          Kv[i] = 0.85;
        }
      }
    }
  }
  reset('random');

  const lgEl = document.getElementById('t-lg');
  const llEl = document.getElementById('t-ll');
  if (lgEl) makeTunable(lgEl, { min: 0.2, max: 2.0, step: 0.05, value: 0.85, format: (v) => v.toFixed(2), onChange: (v) => { g = v; } });
  if (llEl) makeTunable(llEl, { min: 0.05, max: 1.0, step: 0.05, value: 0.35, format: (v) => v.toFixed(2), onChange: (v) => { l = v; } });

  const btnP = document.getElementById('btn-l-play');
  const btnPatch = document.getElementById('btn-l-patch');
  const btnReset = document.getElementById('btn-l-reset');
  if (btnP) btnP.addEventListener('click', () => { running = !running; btnP.textContent = running ? 'Pause' : 'Play'; });
  if (btnPatch) btnPatch.addEventListener('click', () => reset('patch'));
  if (btnReset) btnReset.addEventListener('click', () => reset('random'));

  const ctx = setupHiDPICanvas(c, 580, 320);
  const dth = new Float64Array(N);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) {
      const sub = 4, sdt = dt / sub;
      for (let s = 0; s < sub; s++) {
        for (let y = 0; y < L; y++) {
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            const ir = y * L + ((x + 1) % L);
            const il = y * L + ((x - 1 + L) % L);
            const id = ((y + 1) % L) * L + x;
            const iu = ((y - 1 + L) % L) * L + x;
            dth[i] = w[i]
              + Kh[i] * Math.sin(th[ir] - th[i])
              + Kh[il] * Math.sin(th[il] - th[i])
              + Kv[i] * Math.sin(th[id] - th[i])
              + Kv[iu] * Math.sin(th[iu] - th[i]);
          }
        }
        for (let i = 0; i < N; i++) th[i] += dth[i] * sdt;
        for (let y = 0; y < L; y++) {
          for (let x = 0; x < L; x++) {
            const i = y * L + x;
            const ir = y * L + ((x + 1) % L);
            const id = ((y + 1) % L) * L + x;
            const ch = Math.max(0, Math.cos(th[ir] - th[i]));
            const cv = Math.max(0, Math.cos(th[id] - th[i]));
            Kh[i] = Math.max(0.02, Math.min(2.5, Kh[i] + (g * ch - l * Kh[i]) * sdt));
            Kv[i] = Math.max(0.02, Math.min(2.5, Kv[i] + (g * cv - l * Kv[i]) * sdt));
          }
        }
      }
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 320);

    const gx0 = 26, gy0 = 24, cell = 19;
    let sumCos = 0, alive = 0, sumCx = 0, sumSx = 0;
    const allK = [];
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const ir = y * L + ((x + 1) % L);
        const id = ((y + 1) % L) * L + x;
        const px = gx0 + x * cell, py = gy0 + y * cell;

        if (x < L - 1) {
          ctx.strokeStyle = Kh[i] > 0.65 ? P.green : (Kh[i] > 0.25 ? P.accent : P.grid);
          ctx.lineWidth = 1 + Kh[i] * 1.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + cell, py); ctx.stroke();
        }
        if (y < L - 1) {
          ctx.strokeStyle = Kv[i] > 0.65 ? P.green : (Kv[i] > 0.25 ? P.accent : P.grid);
          ctx.lineWidth = 1 + Kv[i] * 1.8;
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + cell); ctx.stroke();
        }

        const hue = (((th[i] % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 360;
        ctx.fillStyle = `hsl(${hue}, 65%, 52%)`;
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();

        sumCos += Math.cos(th[ir] - th[i]) + Math.cos(th[id] - th[i]);
        if (Kh[i] > 0.6) alive++;
        if (Kv[i] > 0.6) alive++;
        allK.push(Kh[i], Kv[i]);
        sumCx += Math.cos(th[i]);
        sumSx += Math.sin(th[i]);
      }
    }

    const I_val = Math.max(0, sumCos / (2 * N));
    const R_global = Math.hypot(sumCx, sumSx) / N;
    const rho = 1 - R_global;
    const C_val = I_val * rho;
    histI.push(I_val);
    histC.push(C_val);
    if (histI.length > 140) { histI.shift(); histC.shift(); }

    const hx = 320, hy = 30, hw = 235, hh = 130;
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('Distribution of coupling K', hx, hy - 8);
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx, hy + hh); ctx.lineTo(hx + hw, hy + hh); ctx.stroke();

    const bins = new Array(20).fill(0);
    for (const k of allK) {
      const b = Math.min(19, Math.floor(k / 2.5 * 20));
      bins[b]++;
    }
    const maxB = Math.max(1, ...bins);
    for (let b = 0; b < 20; b++) {
      const bh = (bins[b] / maxB) * (hh - 14);
      const bx = hx + (b / 20) * hw;
      ctx.fillStyle = b < 4 ? P.axis : (b > 11 ? P.green : P.accent);
      ctx.fillRect(bx + 1, hy + hh - bh, (hw / 20) - 2, bh);
    }
    ctx.fillStyle = P.textFaint;
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('K ≈ 0 (off)', hx + 2, hy + hh + 14);
    ctx.fillText('K high (on)', hx + hw - 64, hy + hh + 14);

    const tx = 320, ty = 195, tw = 235, th2 = 95;
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.fillText('I(t) coherence & C(t) complexity', tx, ty - 6);
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(tx, ty + th2); ctx.lineTo(tx + tw, ty + th2); ctx.stroke();

    if (histI.length > 1) {
      ctx.strokeStyle = P.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < histI.length; i++) {
        const px = tx + (i / (histI.length - 1)) * tw;
        const py = ty + th2 - Math.min(1, histI[i]) * (th2 - 8);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = P.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < histC.length; i++) {
        const px = tx + (i / (histC.length - 1)) * tw;
        const py = ty + th2 - Math.min(1, histC[i] * 2.5) * (th2 - 8);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    if (ro) {
      const pct = Math.round(100 * alive / (2 * N));
      ro.innerHTML =
        `<span>Active bonds: <strong>${pct}%</strong></span>` +
        `<span><code>I</code> = ${I_val.toFixed(2)}</span>` +
        `<span><code>ρ</code> = ${rho.toFixed(2)}</span>` +
        `<span><code>C = I·ρ</code> = <strong>${C_val.toFixed(3)}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  wireEquation('eq-clr', {
    K: { name: 'Coupling strength K_ij(t)', pronounce: 'kay eye-jay', description: 'Dynamic coupling on edge (i,j). Evolves smoothly on [0, K_max] and separates into active (high-K) and dormant (low-K) bonds.' },
    g: { name: 'Alignment reinforcement g', pronounce: 'gee', description: 'Rate at which aligned neighbors thicken their bond. Analogous to associative physical reinforcement.' },
    l: { name: 'Bond decay rate ℓ', pronounce: 'ell', description: 'Natural dissipation rate that erodes unaligned or dormant couplings. Sets the critical threshold K_c = ℓ/g.' },
    cos: { name: 'Phase alignment cos(θ_i − θ_j)', pronounce: 'cosine theta-i minus theta-j', description: 'Equals +1 when synchronized, 0 at right angles, −1 in anti-phase. Clamped at zero ([·]₊) so only positive resonance reinforces a bond.' }
  });
  initFigure1();
  initRing();
  initLattice();
});
