import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 07: Phase Vortices & Topology (Shannon + Fiedler)
   Ported cleanly to common.js & fiedler.js.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible } from '../common.js';
import { computeFiedler, gridLaplacian, gridFiedlerSensitivity } from '../fiedler.js';

function wrapPi(a) {
  a = a % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

function initLoop() {
  const c = document.getElementById('c-loop');
  if (!c) return;
  let charge = 1;
  const N = 12;
  const th = new Array(N).fill(0);
  const ro = document.getElementById('r-loop');

  function setCharge(q) {
    charge = q;
    for (let i = 0; i < N; i++) th[i] = (q * i * Math.PI * 2) / N;
    document.querySelectorAll('[data-q]').forEach((b) => {
      b.classList.toggle('active', parseInt(b.dataset.q, 10) === q);
    });
    draw();
  }

  document.querySelectorAll('[data-q]').forEach((b) => {
    b.addEventListener('click', () => setCharge(parseInt(b.dataset.q, 10)));
  });

  c.addEventListener('click', (e) => {
    const rect = c.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (540 / rect.width);
    const my = (e.clientY - rect.top) * (240 / rect.height);
    const cx = 140, cy = 120, R = 82;
    for (let i = 0; i < N; i++) {
      const ang = -Math.PI / 2 + (i / N) * Math.PI * 2;
      const px = cx + Math.cos(ang) * R, py = cy + Math.sin(ang) * R;
      if (Math.hypot(mx - px, my - py) < 22) {
        th[i] += Math.PI / 3;
        draw();
        break;
      }
    }
  });

  const ctx = setupHiDPICanvas(c, 540, 240);

  function draw() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 540, 240);

    const cx = 140, cy = 120, R = 82;
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    let totalDiff = 0;
    for (let i = 0; i < N; i++) {
      totalDiff += wrapPi(th[(i + 1) % N] - th[i]);
    }
    const Q = Math.round(totalDiff / (Math.PI * 2));

    for (let i = 0; i < N; i++) {
      const ang = -Math.PI / 2 + (i / N) * Math.PI * 2;
      const px = cx + Math.cos(ang) * R, py = cy + Math.sin(ang) * R;
      const hue = (((th[i] % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 360;
      ctx.fillStyle = P.bg;
      ctx.strokeStyle = `hsl(${hue}, 65%, 50%)`;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = `hsl(${hue}, 65%, 50%)`;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(th[i]) * 11, py - Math.sin(th[i]) * 11); ctx.stroke();
    }

    ctx.fillStyle = Q === 0 ? P.textSoft : (Q > 0 ? P.vortex : P.blue);
    ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`Q = ${Q >= 0 ? '+' : ''}${Q}`, cx, cy + 7);

    // Phase-step histogram on right
    const rx = 278, ry = 34, rw = 238, rh = 165;
    ctx.fillStyle = P.text;
    ctx.font = '600 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Edge phase steps Δθ (wrapped to [-π, π])', rx, 22);
    ctx.strokeStyle = P.axis;
    ctx.beginPath(); ctx.moveTo(rx, ry + rh / 2); ctx.lineTo(rx + rw, ry + rh / 2); ctx.stroke();

    const bw = rw / N;
    for (let i = 0; i < N; i++) {
      const d = wrapPi(th[(i + 1) % N] - th[i]);
      const bh = (d / Math.PI) * (rh / 2 - 12);
      ctx.fillStyle = d >= 0 ? P.accent : P.blue;
      if (bh >= 0) ctx.fillRect(rx + i * bw + 2, ry + rh / 2 - bh, bw - 4, bh);
      else ctx.fillRect(rx + i * bw + 2, ry + rh / 2, bw - 4, -bh);
    }

    if (ro) {
      ro.innerHTML = `<span>Σ Δθ = <strong>${totalDiff.toFixed(2)} rad</strong></span><span>Winding number Q = <strong>${Q >= 0 ? '+' : ''}${Q}</strong> (preset ${charge})</span>`;
    }
  }
  setCharge(1);
  runWhenVisible(c, draw);
  document.addEventListener('themechange', draw);
}

function initVortexAnatomy() {
  const c = document.getElementById('c-vort');
  if (!c) return;
  const L = 16, N = L * L;
  const th = new Float64Array(N);
  const ro = document.getElementById('r-vort');

  function makeSingleVortex(cx, cy, q) {
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        th[y * L + x] = q * Math.atan2(y - cy, x - cx);
      }
    }
  }
  function makePair() {
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        th[y * L + x] = Math.atan2(y - 7.5, x - 4.5) - Math.atan2(y - 7.5, x - 10.5);
      }
    }
  }
  function makeSmooth() {
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        th[y * L + x] = 0.12 * Math.sin(x * 0.4) * Math.cos(y * 0.4);
      }
    }
  }
  makeSingleVortex(7.5, 7.5, 1);

  const b1 = document.getElementById('btn-v-single');
  const b2 = document.getElementById('btn-v-pair');
  const b3 = document.getElementById('btn-v-smooth');
  if (b1) b1.addEventListener('click', () => { makeSingleVortex(7.5, 7.5, 1); draw(); });
  if (b2) b2.addEventListener('click', () => { makePair(); draw(); });
  if (b3) b3.addEventListener('click', () => { makeSmooth(); draw(); });

  const ctx = setupHiDPICanvas(c, 540, 290);

  function draw() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 540, 290);

    const gx = 24, gy = 18, cell = 16;
    let pPlus = 0, pMinus = 0;

    for (let y = 0; y < L - 1; y++) {
      for (let x = 0; x < L - 1; x++) {
        const i00 = y * L + x, i10 = i00 + 1, i11 = (y + 1) * L + x + 1, i01 = (y + 1) * L + x;
        const wSum = wrapPi(th[i10] - th[i00]) + wrapPi(th[i11] - th[i10]) + wrapPi(th[i01] - th[i11]) + wrapPi(th[i00] - th[i01]);
        const q = Math.round(wSum / (Math.PI * 2));
        if (q > 0) pPlus++;
        if (q < 0) pMinus++;
        if (q !== 0) {
          ctx.fillStyle = q > 0 ? P.vortex : P.blue;
          ctx.globalAlpha = 0.25;
          ctx.fillRect(gx + x * cell, gy + y * cell, cell, cell);
          ctx.globalAlpha = 1;
          ctx.fillStyle = q > 0 ? P.vortex : P.blue;
          ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(q > 0 ? '+' : '−', gx + (x + 0.5) * cell, gy + (y + 0.72) * cell);
        }
      }
    }

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const px = gx + x * cell, py = gy + y * cell;
        ctx.strokeStyle = P.text;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(th[i]) * 6.5, py - Math.sin(th[i]) * 6.5);
        ctx.stroke();
      }
    }

    // Right info panel
    const rx = 298;
    ctx.fillStyle = P.text;
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Plaquette curl topology', rx, 46);
    ctx.fillStyle = P.textSoft;
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.fillText('A vortex core sits inside the', rx, 72);
    ctx.fillText('plaquette where Σ Δθ = ±2π.', rx, 90);
    ctx.fillText('Single vortices radiate log-energy;', rx, 122);
    ctx.fillText('bound +/− pairs screen each other.', rx, 140);

    ctx.fillStyle = P.vortex;
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`+1 vortices: ${pPlus}`, rx, 184);
    ctx.fillStyle = P.blue;
    ctx.fillText(`−1 antivortices: ${pMinus}`, rx, 206);
    ctx.fillStyle = P.text;
    ctx.fillText(`Net charge Q = ${pPlus - pMinus}`, rx, 228);

    if (ro) {
      ro.innerHTML = `<span>+1 cores: <strong>${pPlus}</strong></span><span>−1 cores: <strong>${pMinus}</strong></span><span>Total Q = <strong>${pPlus - pMinus}</strong></span>`;
    }
  }
  runWhenVisible(c, draw);
  document.addEventListener('themechange', draw);
}

function initNucleation() {
  const c = document.getElementById('c-nuc');
  if (!c) return;
  const L = 20, N = L * L;
  const th = new Float64Array(N);
  const w = new Float64Array(N);
  let K = 0.55;
  let running = true;
  const ro = document.getElementById('r-nuc');

  function reset() {
    for (let i = 0; i < N; i++) {
      th[i] = Math.random() * 6.28;
      w[i] = (Math.random() - 0.5) * 0.4;
    }
  }
  reset();

  const kEl = document.getElementById('t-nk');
  if (kEl) makeTunable(kEl, { min: 0.2, max: 1.6, step: 0.02, value: 0.55, format: (v) => v.toFixed(2), onChange: (v) => { K = v; } });
  const btnP = document.getElementById('btn-n-play');
  const btnH = document.getElementById('btn-n-heat');
  if (btnP) btnP.addEventListener('click', () => { running = !running; btnP.textContent = running ? 'Pause' : 'Play'; });
  if (btnH) btnH.addEventListener('click', reset);

  const ctx = setupHiDPICanvas(c, 540, 290);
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
            dth[i] = w[i] + K * (
              Math.sin(th[ir] - th[i]) + Math.sin(th[il] - th[i]) +
              Math.sin(th[id] - th[i]) + Math.sin(th[iu] - th[i])
            );
          }
        }
        for (let i = 0; i < N; i++) th[i] += dth[i] * sdt;
      }
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 540, 290);

    const gx = 20, gy = 16, cell = 13;
    let pPlus = 0, pMinus = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const hue = (((th[i] % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 360;
        ctx.fillStyle = `hsl(${hue}, 58%, 50%)`;
        ctx.fillRect(gx + x * cell, gy + y * cell, cell - 1, cell - 1);
      }
    }
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i00 = y * L + x, i10 = y * L + ((x + 1) % L), i11 = ((y + 1) % L) * L + ((x + 1) % L), i01 = ((y + 1) % L) * L + x;
        const wSum = wrapPi(th[i10] - th[i00]) + wrapPi(th[i11] - th[i10]) + wrapPi(th[i01] - th[i11]) + wrapPi(th[i00] - th[i01]);
        const q = Math.round(wSum / (Math.PI * 2));
        if (q > 0) pPlus++;
        if (q < 0) pMinus++;
        if (q !== 0) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(gx + (x + 0.5) * cell, gy + (y + 0.5) * cell, 4.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = q > 0 ? P.vortex : P.blue;
          ctx.beginPath(); ctx.arc(gx + (x + 0.5) * cell, gy + (y + 0.5) * cell, 3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    const rx = 304;
    ctx.fillStyle = P.text;
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText('BKT Transition on T²', rx, 46);
    ctx.fillStyle = P.textSoft;
    ctx.font = '12px system-ui, -apple-system, sans-serif';
    ctx.fillText(`K = ${K.toFixed(2)}  (K_BKT = 2/π ≈ 0.64)`, rx, 74);
    ctx.fillText(K < 0.64 ? 'Free vortex plasma regime' : 'Bound pairs / quasi-long-range order', rx, 98);
    ctx.fillStyle = P.vortex;
    ctx.fillText(`+1 defects: ${pPlus}`, rx, 140);
    ctx.fillStyle = P.blue;
    ctx.fillText(`−1 defects: ${pMinus}`, rx, 162);

    if (ro) {
      ro.innerHTML = `<span>K = <strong>${K.toFixed(2)}</strong></span><span>Free vortices: <strong>${pPlus + pMinus}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initFiedlerComp() {
  const c = document.getElementById('c-fcomp');
  if (!c) return;
  const L = 18, N = L * L;
  const thS = new Float64Array(N), KhS = new Float64Array(N), KvS = new Float64Array(N);
  const thF = new Float64Array(N), KhF = new Float64Array(N), KvF = new Float64Array(N);
  let fiedlerBias = 0.45, running = true;
  const ro = document.getElementById('r-fcomp');

  function initPair(th, Kh, Kv) {
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        // Two domains split at x = L/2 with weak bridge
        th[i] = (x < L / 2 ? 0.2 : 2.9) + (Math.random() - 0.5) * 0.25;
        const onBridge = (x === L / 2 - 1 && (y < 4 || y >= L - 4));
        Kh[i] = onBridge ? 0.15 : 0.7;
        Kv[i] = 0.7;
      }
    }
  }
  function resetBoth() {
    initPair(thS, KhS, KvS);
    initPair(thF, KhF, KvF);
  }
  resetBoth();

  const bEl = document.getElementById('t-fbias');
  if (bEl) makeTunable(bEl, { min: 0.0, max: 1.0, step: 0.05, value: 0.45, format: (v) => v.toFixed(2), onChange: (v) => { fiedlerBias = v; } });
  const btnP = document.getElementById('btn-f-play');
  const btnR = document.getElementById('btn-f-reset');
  if (btnP) btnP.addEventListener('click', () => { running = !running; btnP.textContent = running ? 'Pause' : 'Play'; });
  if (btnR) btnR.addEventListener('click', resetBoth);

  let stepCount = 0;
  let lamS = 0, lamF = 0;
  let sensF = null;

  function stepGrid(th, Kh, Kv, useFiedler) {
    const dth = new Float64Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const ir = y * L + ((x + 1) % L);
        const il = y * L + ((x - 1 + L) % L);
        const id = ((y + 1) % L) * L + x;
        const iu = ((y - 1 + L) % L) * L + x;
        dth[i] =
          Kh[i] * Math.sin(th[ir] - th[i]) + Kh[il] * Math.sin(th[il] - th[i]) +
          Kv[i] * Math.sin(th[id] - th[i]) + Kv[iu] * Math.sin(th[iu] - th[i]);
      }
    }
    const sdt = 0.05;
    for (let i = 0; i < N; i++) th[i] += dth[i] * sdt;

    if (useFiedler && (stepCount % 6 === 0 || !sensF)) {
      const lap = gridLaplacian({ L, Kh, Kv });
      const res = computeFiedler({ applyL: lap.applyL, N: lap.N, m: 24, seed: 3 });
      lamF = res.lambda_2;
      sensF = gridFiedlerSensitivity({ L, v: res.v_2 });
    }
    if (!useFiedler && stepCount % 12 === 0) {
      const lapS = gridLaplacian({ L, Kh, Kv });
      lamS = computeFiedler({ applyL: lapS.applyL, N: lapS.N, m: 20, seed: 3 }).lambda_2;
    }

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const ir = y * L + ((x + 1) % L);
        const id = ((y + 1) % L) * L + x;
        const ch = Math.max(0, Math.cos(th[ir] - th[i]));
        const cv = Math.max(0, Math.cos(th[id] - th[i]));
        const bh = (useFiedler && sensF) ? fiedlerBias * sensF.Sh[i] : 0;
        const bv = (useFiedler && sensF) ? fiedlerBias * sensF.Sv[i] : 0;
        Kh[i] = Math.max(0.05, Math.min(2.2, Kh[i] + (0.65 * ch + bh - 0.35 * Kh[i]) * sdt));
        Kv[i] = Math.max(0.05, Math.min(2.2, Kv[i] + (0.65 * cv + bv - 0.35 * Kv[i]) * sdt));
      }
    }
  }

  const ctx = setupHiDPICanvas(c, 580, 280);

  function frame() {
    if (running) {
      stepCount++;
      stepGrid(thS, KhS, KvS, false);
      stepGrid(thF, KhF, KvF, true);
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 580, 280);

    const drawSide = (ox, th, Kh, title, lam) => {
      ctx.fillStyle = P.text;
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${title} (λ₂ = ${lam.toFixed(3)})`, ox, 22);
      const cs = 12.5;
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          const i = y * L + x;
          const hue = (((th[i] % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 360;
          ctx.fillStyle = `hsl(${hue}, 62%, 52%)`;
          ctx.fillRect(ox + x * cs, 34 + y * cs, cs - 1.5, cs - 1.5);
          if (x === L / 2 - 1) {
            ctx.fillStyle = Kh[i] > 0.6 ? P.green : P.vortex;
            ctx.fillRect(ox + x * cs + cs - 2, 34 + y * cs, 2.5, cs - 1.5);
          }
        }
      }
    };

    drawSide(26, thS, KhS, 'Shannon-only CLR', lamS);
    drawSide(318, thF, KhF, 'Shannon + Fiedler CLR', lamF);

    if (ro) {
      ro.innerHTML = `<span>Shannon-only <code>λ₂</code> = <strong>${lamS.toFixed(3)}</strong></span><span>Shannon+Fiedler <code>λ₂</code> = <strong>${lamF.toFixed(3)}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initLoop();
  initVortexAnatomy();
  initNucleation();
  initFiedlerComp();
});
