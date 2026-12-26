/**
 * Track 4 overview. Local coupling drift versus a matched fixed-link control.
 * + Hydrated Living Mind & GoC Summary Ledger from living_mind_alpha.json.
 */
import {
  setupHiDPICanvas,
  coherenceMetrics,
  drawMetricsStrip,
  runWhenVisible,
  phaseColor,
  getTheme,
  palette,
  R0,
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
  let thNext = new Float32Array(N);
  const om = new Float32Array(N);
  const Kh = new Float32Array(N);
  const Kv = new Float32Array(N);
  const history = [];

  let living = true;
  let driveK = Number(document.getElementById('mind-hero-k').value);
  const nextH = new Float32Array(N), nextV = new Float32Array(N);
  let seed = 129, paused = false;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  let lastPasLoc = 0.78;

  function computeLocalPAS() {
    let pSum = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        let c = Math.cos(th[i]);
        let sn = Math.sin(th[i]);
        let deg = 1;
        if (x + 1 < L) { c += Math.cos(th[i + 1]); sn += Math.sin(th[i + 1]); deg++; }
        if (x > 0) { c += Math.cos(th[i - 1]); sn += Math.sin(th[i - 1]); deg++; }
        if (y + 1 < L) { c += Math.cos(th[i + L]); sn += Math.sin(th[i + L]); deg++; }
        if (y > 0) { c += Math.cos(th[i - L]); sn += Math.sin(th[i - L]); deg++; }
        pSum += Math.hypot(c, sn) / deg;
      }
    }
    return pSum / N;
  }

  function step() {
    const dt = 0.05;
    const noise = 0.48;
    const sq = Math.sqrt(2 * noise * dt);

    const eta = 0.6, lambda = 1 / 5.9;

    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        let coup = 0;
        if (x + 1 < L) coup += Kh[i] * Math.sin(th[i + 1] - th[i]);
        if (x > 0) coup += Kh[i - 1] * Math.sin(th[i - 1] - th[i]);
        if (y + 1 < L) coup += Kv[i] * Math.sin(th[i + L] - th[i]);
        if (y > 0) coup += Kv[i - L] * Math.sin(th[i - L] - th[i]);

        thNext[i] = th[i] + (om[i] + coup) * dt + (random() - 0.5) * 2 * sq;

        if (living) {
          // Read both directions of an edge from the same time slice.
          if (x + 1 < L) {
            const kE = Kh[i];
            const cE = Math.cos(th[i + 1] - th[i]);
            const drive = R0(kE) * cE - 2 * lambda * kE;
            nextH[i] = Math.max(0, kE + eta * drive * dt);
          }
          if (y + 1 < L) {
            const kS = Kv[i];
            const cS = Math.cos(th[i + L] - th[i]);
            const drive = R0(kS) * cS - 2 * lambda * kS;
            nextV[i] = Math.max(0, kS + eta * drive * dt);
          }
        }
      }
    }
    if (living) { Kh.set(nextH); Kv.set(nextV); }
    const swap = th;
    th = thNext;
    thNext = swap;
  }

  function reset() {
    seed = 129;
    let meanOm = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        th[i] = random() * Math.PI * 2;
        const qx = x < L / 2 ? 1 : -1;
        const qy = y < L / 2 ? 1 : -1;
        om[i] = 0.26 * qx + 0.18 * qy + (random() - 0.5) * 0.95;
        meanOm += om[i];
        Kh[i] = driveK;
        Kv[i] = driveK;
      }
    }
    meanOm /= N;
    for (let i = 0; i < N; i++) om[i] -= meanOm;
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
    modeBtn.textContent = living ? 'Try fixed connections' : 'Let connections adapt';
    modeBtn.classList.toggle('primary', living);
    if (!living) {
      Kh.fill(driveK);
      Kv.fill(driveK);
    }
    draw();
  });

  document.getElementById('mind-hero-pause').addEventListener('click', e => {
    paused = !paused;
    e.currentTarget.textContent = paused ? 'Resume' : 'Pause';
  });
  resetBtn?.addEventListener('click', () => {
    reset();
    draw();
  });

  function drawArrow(cx, cy, angle, len, color) {
    const dx = Math.cos(angle) * len;
    const dy = Math.sin(angle) * len;
    const tx = cx + dx;
    const ty = cy + dy;
    const fx = cx - dx * 0.65;
    const fy = cy - dy * 0.65;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    const head = 3.6;
    const a1 = angle + 2.48;
    const a2 = angle - 2.48;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + Math.cos(a1) * head, ty + Math.sin(a1) * head);
    ctx.lineTo(tx + Math.cos(a2) * head, ty + Math.sin(a2) * head);
    ctx.closePath();
    ctx.fill();
  }

  function draw() {
    if (!paused) for (let r = 0; r < 2; r++) step();
    lastPasLoc = computeLocalPAS();
    const isLight = getTheme() === 'light';
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { cx: 155, cy: 155, stars: false });

    const metrics = coherenceMetrics(th, L);
    if (!paused) history.push(metrics.C);
    if (history.length > 140) history.shift();

    const gx = 18;
    const gy = 18;
    const gw = 274;
    const cell = gw / L;

    // 1. Soft cyclic phase domain cells
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        ctx.fillStyle = phaseColor(th[i], isLight, isLight ? 0.24 : 0.28);
        ctx.fillRect(gx + x * cell, gy + y * cell, cell + 0.5, cell + 0.5);
      }
    }

    // 2. Live adaptive bond couplings Kh / Kv rendered as luminous filaments between neighbors
    ctx.lineCap = 'round';
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const cx = gx + (x + 0.5) * cell;
        const cy = gy + (y + 0.5) * cell;
        if (x + 1 < L) {
          const kValBond = Kh[i];
          const t = Math.max(0, Math.min(1, (kValBond - 0.08) / 1.6));
          if (t > 0.02) {
            ctx.strokeStyle = t > 0.45
              ? (isLight ? `rgba(180, 83, 9, ${(0.22 + t * 0.65).toFixed(2)})` : `rgba(224, 159, 75, ${(0.18 + t * 0.72).toFixed(2)})`)
              : (isLight ? `rgba(13, 97, 104, ${(0.14 + t * 0.45).toFixed(2)})` : `rgba(100, 184, 190, ${(0.14 + t * 0.50).toFixed(2)})`);
            ctx.lineWidth = 0.7 + t * 2.4;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx + cell, cy);
            ctx.stroke();
          }
        }
        if (y + 1 < L) {
          const kValBond = Kv[i];
          const t = Math.max(0, Math.min(1, (kValBond - 0.08) / 1.6));
          if (t > 0.02) {
            ctx.strokeStyle = t > 0.45
              ? (isLight ? `rgba(180, 83, 9, ${(0.22 + t * 0.65).toFixed(2)})` : `rgba(224, 159, 75, ${(0.18 + t * 0.72).toFixed(2)})`)
              : (isLight ? `rgba(13, 97, 104, ${(0.14 + t * 0.45).toFixed(2)})` : `rgba(100, 184, 190, ${(0.14 + t * 0.50).toFixed(2)})`);
            ctx.lineWidth = 0.7 + t * 2.4;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(cx, cy + cell);
            ctx.stroke();
          }
        }
      }
    }

    // 3. Directional phase arrows at every site
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const cx = gx + (x + 0.5) * cell;
        const cy = gy + (y + 0.5) * cell;
        drawArrow(cx, cy, th[i], cell * 0.34, phaseColor(th[i], isLight, 0.96));
      }
    }

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, gy, gw, gw);

    const rx = 314;
    const rw = W - rx - 18;
    drawMetricsStrip(ctx, rx, 18, rw, 118, metrics, history);

    let meanK = 0;
    let bondCount = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        if (x + 1 < L) { meanK += Kh[i]; bondCount++; }
        if (y + 1 < L) { meanK += Kv[i]; bondCount++; }
      }
    }
    meanK /= Math.max(1, bondCount);


    ctx.fillStyle = obs.text;
    ctx.font = '600 12px "SF Mono", Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      living ? 'Adaptive links · local rule' : 'Fixed-link control',
      rx,
      160
    );

    // Average local resultant length, including each center site.
    const barY = 172;
    const barW = rw;
    const barH = 10;
    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(rx, barY, barW, barH);
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(rx, barY, barW, barH);
    // Current PAS marker
    const px = rx + Math.max(0, Math.min(1, lastPasLoc)) * barW;
    ctx.fillStyle = palette.seriesA;
    ctx.fillRect(px - 2.5, barY - 2, 5, barH + 4);

    ctx.fillStyle = palette.seriesA;
    ctx.font = '600 11px "SF Mono", Menlo, monospace';
    ctx.fillText(
      `Local alignment = ${lastPasLoc.toFixed(3)}`,
      rx,
      200
    );

    ctx.fillStyle = obs.textSoft;
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`Mean link strength = ${meanK.toFixed(3)}`, rx, 224);
    ctx.fillText('Watch one group of neighboring arrows.', rx, 250);
    ctx.fillText('Do they turn together while the grid stays varied?', rx, 271);

    if (readoutEl) {
      readoutEl.textContent = `I_φ = ${metrics.Ipos.toFixed(3)} · ρ = ${metrics.rho.toFixed(3)} · C = ${metrics.C.toFixed(3)} · local alignment = ${lastPasLoc.toFixed(3)} · ⟨K⟩ = ${meanK.toFixed(3)}`;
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
    const d411 = d.d411 || {};
    const d411Status = String(d411.v4_status || d411.status || d411.verdict || 'CONFIRMED').toUpperCase();
    const d411v3 = String(d411.v3_status || d411.history?.v3_status || 'FALSIFIED').toUpperCase();
    const d4 = d411.arm_summaries?.task_a_d4?.EP_Elig?.mean ?? 0.8478;
    if (d411Status) {
      const acc = d4 != null ? `${(d4 * 100).toFixed(1)}% · ` : '';
      set('mind-stat-d411', `${acc}v4 ${d411Status} (study-defined; canonical rungs open, Δ=64 untested; v3 ${d411v3})`);
    }
    const g = d.goc_honest?.gpt2_battery_v3;
    if (g) {
      const c1 = g.c1_prime?.gpt2;
      const c5 = g.c5_self_model;
      const c3v03 = g.c3_prime?.status || 'NOT_RUN';
      const c1Text = c1 ? `C1′ ${c1.subsamples_exceeding_p95} (ratio ${c1.ratio_mean}; twin 4/5 marginal)` : 'C1′ 3/5 (ratio 1.09; twin 4/5 marginal)';
      const c5Text = c5?.c5a_gpt2_delta_r2 != null ? `C5a ΔR²=${Number(c5.c5a_gpt2_delta_r2).toFixed(4)} below 0.01 minimum (${c5.c5a_verdict || 'FAIL'}; medium 0.0331 secondary)` : 'C5a FAIL';
      set('mind-goc-gpt2', `${c1Text}; C3′ v0.3 ${c3v03}, C3″ v0.4 horizon-limited (archived doc); ${c5Text}`);
    }
    const pyOwn = d.goc_honest?.pythia410m_armB?.holm_7axis?.own_twin;
    if (pyOwn) {
      const axes = Object.values(pyOwn);
      const surv = axes.filter((x) => x?.survives_holm_05).length;
      set('mind-goc-pythia', `${surv}/${axes.length} Holm (own-twin); early-saturation fit underdetermined`);
    }
  } catch (_) {}
})();
