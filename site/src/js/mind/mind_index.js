/**
 * Track 4 Overview Interactive: Living (dK/dt != 0) vs Static (dK/dt = 0) Lattice
 * + Hydrated Living Mind & GoC Summary Ledger from living_mind_alpha.json.
 */
import {
  setupHiDPICanvas,
  coherenceMetrics,
  drawMetricsStrip,
  runWhenVisible,
  palette,
  R0,
  K_BKT,
} from '../common.js';
import {
  obsColors,
  drawObservatoryBackdrop,
} from '../manifold/orbit3d.js';

(() => {
  const canvas = document.getElementById('canvas-mind-hero');
  if (!canvas) return;
  const W = 680;
  const H = 310;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const L = 12;
  const N = L * L;
  let th = new Float32Array(N);
  const om = new Float32Array(N);
  const Kh = new Float32Array(N);
  const Kv = new Float32Array(N);
  const history = [];

  let living = true;
  let driveK = K_BKT;

  function reset() {
    for (let i = 0; i < N; i++) {
      th[i] = Math.random() * Math.PI * 2;
      om[i] = (Math.random() - 0.5) * 0.7;
      Kh[i] = driveK;
      Kv[i] = driveK;
    }
    history.length = 0;
  }
  reset();

  const kSlider = document.getElementById('mind-hero-k');
  const kVal = document.getElementById('mind-hero-k-val');
  const modeBtn = document.getElementById('mind-hero-mode');
  const resetBtn = document.getElementById('mind-hero-reset');
  const readoutEl = document.getElementById('mind-hero-readout');

  kSlider?.addEventListener('input', () => {
    driveK = parseFloat(kSlider.value);
    if (kVal) kVal.textContent = driveK.toFixed(2);
    if (!living) {
      Kh.fill(driveK);
      Kv.fill(driveK);
    }
    draw();
  });

  modeBtn?.addEventListener('click', () => {
    living = !living;
    modeBtn.textContent = living ? 'Mode: Living (dK/dt ≠ 0)' : 'Mode: Frozen (dK/dt = 0)';
    modeBtn.classList.toggle('primary', living);
    if (!living) {
      Kh.fill(driveK);
      Kv.fill(driveK);
    }
    draw();
  });

  resetBtn?.addEventListener('click', () => {
    reset();
    draw();
  });

  function step() {
    const dt = 0.05;
    const noise = 0.14;
    const sq = Math.sqrt(2 * noise * dt);
    const next = new Float32Array(N);
    const lam = 0.5 / Math.max(0.2, driveK * 3.0);
    const eta = 0.25;

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xp = (x + 1) % L;
        const xm = (x - 1 + L) % L;
        const yp = (y + 1) % L;
        const ym = (y - 1 + L) % L;

        const kE = Kh[i];
        const kW = Kh[y * L + xm];
        const kS = Kv[i];
        const kN = Kv[ym * L + x];

        const coup =
          kE * Math.sin(th[y * L + xp] - th[i]) +
          kW * Math.sin(th[y * L + xm] - th[i]) +
          kS * Math.sin(th[yp * L + x] - th[i]) +
          kN * Math.sin(th[ym * L + x] - th[i]);

        next[i] = th[i] + (om[i] + coup) * dt + (Math.random() - 0.5) * 2 * sq;

        if (living) {
          const dE = th[y * L + xp] - th[i];
          const dS = th[yp * L + x] - th[i];
          Kh[i] = Math.max(0.05, Math.min(2.6, kE + eta * (R0(kE) * Math.cos(dE) - 2 * lam * kE) * dt));
          Kv[i] = Math.max(0.05, Math.min(2.6, kS + eta * (R0(kS) * Math.cos(dS) - 2 * lam * kS) * dt));
        }
      }
    }
    th = next;
  }

  function draw() {
    for (let r = 0; r < 2; r++) step();
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { cx: 155, cy: 155 });

    const metrics = coherenceMetrics(th, L);
    history.push(metrics.C);
    if (history.length > 140) history.shift();

    const gx = 18;
    const gy = 18;
    const gw = 274;
    const cell = gw / L;

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const p = th[i];
        const b = (Math.cos(p) + 1) / 2;
        if (obs.dark) {
          ctx.fillStyle = `rgba(${Math.round(14 + b * 44)}, ${Math.round(28 + b * 116)}, ${Math.round(62 + (1 - b) * 70 + b * 118)}, 0.58)`;
        } else {
          ctx.fillStyle = `rgba(${Math.round(45 + b * 120)}, ${Math.round(58 + b * 82)}, ${Math.round(88 + (1 - b) * 65)}, 0.55)`;
        }
        ctx.fillRect(gx + x * cell, gy + y * cell, cell + 0.5, cell + 0.5);

        const cx = gx + (x + 0.5) * cell;
        const cy = gy + (y + 0.5) * cell;
        const dx = Math.cos(p) * cell * 0.34;
        const dy = Math.sin(p) * cell * 0.34;
        ctx.strokeStyle = b > 0.65 ? obs.goldBright : obs.cyan;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - dx, cy - dy);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
      }
    }

    const rx = 314;
    const rw = W - rx - 18;
    drawMetricsStrip(ctx, rx, 20, rw, 120, metrics, history);

    let meanK = 0;
    for (let i = 0; i < N; i++) meanK += (Kh[i] + Kv[i]) * 0.5;
    meanK /= N;

    ctx.fillStyle = obs.text;
    ctx.font = '600 12.5px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(living ? 'Substrate: Living CLR (dK/dt ≠ 0)' : 'Substrate: Static Topology (dK/dt = 0)', rx, 174);

    ctx.fillStyle = obs.textSoft;
    ctx.font = '12.5px Georgia, serif';
    ctx.fillText(`Mean bond coupling ⟨K⟩ = ${meanK.toFixed(3)} (K_BKT = ${K_BKT.toFixed(3)})`, rx, 202);
    ctx.fillText(`R₀(2/π) = ${R0(K_BKT).toFixed(8)} · PAS band [0.60, 0.90]`, rx, 224);
    ctx.fillText('• Static dK/dt = 0 freezes weights between prompts.', rx, 250);
    ctx.fillText('• Living dK/dt ≠ 0 continuously tunes toward the edge.', rx, 272);

    if (readoutEl) {
      readoutEl.textContent = `I_φ = ${metrics.Ipos.toFixed(3)} · ρ = ${metrics.rho.toFixed(3)} · C = ${metrics.C.toFixed(3)} · ⟨K⟩ = ${meanK.toFixed(3)}`;
    }
  }

  runWhenVisible(canvas, draw);
})();

(async () => {
  const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '.';
  try {
    const res = await fetch(`${root}/data/living_mind_alpha.json`);
    if (!res.ok) return;
    const d = await res.json();
    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = v;
    };
    const r0 = d.alpha_tiers?.tier1_skeleton?.R0;
    if (r0 != null) set('mind-stat-r0', r0.toFixed(8));
    const wc = d.d410?.w1_w2_arms?.W1_active_wc?.distractor_delay?.joint_acc?.mean;
    const pc = d.d410?.w1_w2_arms?.W1_passive_carry?.distractor_delay?.joint_acc?.mean;
    if (wc != null && pc != null) {
      set('mind-stat-d410', `${(wc * 100).toFixed(2)}% vs ${(pc * 100).toFixed(2)}%`);
    }
    const d32 = d.d411?.arm_summaries?.horizon_boundary_32?.EP_Elig?.mean;
    if (d32 != null) {
      set('mind-stat-d411', `${(d32 * 100).toFixed(1)}% (FALSIFIED)`);
    }
    const gpt2c5 = d.goc_honest?.gpt2_battery_v3?.c5_self_model?.c5a_gpt2_delta_r2;
    if (gpt2c5 != null) {
      set('mind-stat-goc', `ΔR²=${gpt2c5.toFixed(4)} (FAIL) · 0/7 Holm`);
    }
  } catch (_) {}
})();
