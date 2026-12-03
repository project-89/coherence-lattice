import {
  setupHiDPICanvas,
  wireEquation,
  runWhenVisible,
  palette,
  makeSoundToggle,
  makeVoices,
} from '../common.js';
import {
  loadLoheCoreData,
  registerTrack3Glossary,
  onThemeRedraw,
} from './lohecore-data.js';

registerTrack3Glossary();

// Interactive equation inspector for Chapter 1
wireEquation('eq-anatomy-writeback', {
  dtheta: {
    name: 'Δθ_h — Geodesic angular step on S^{D−1}',
    pronounce: 'delta theta sub h',
    description: 'The exact angular rotation induced by attention head h when adding write vector w_h = w_∥ x̂ + w_⊥ onto the Pre-LN residual state x_l. In the small-step regime, Δθ_h ≈ ||w_h|| / ||x_l|| (M1).',
    link: '/curriculum/inside-a-transformer/',
    linkLabel: 'Transformer Sphere Shell →',
  },
  wperp: {
    name: 'w_⊥ — Tangential projection onto T_{x̂} S^{D−1}',
    pronounce: 'w perp',
    description: 'Component of the head write vector orthogonal to the current residual direction x̂_l. Only w_⊥ turns the direction on the sphere; w_∥ changes only radial amplitude ||x_l||.',
    link: '/curriculum/lohe-hypersphere/',
    linkLabel: 'Lohe Hypersphere Flow →',
  },
  xnorm: {
    name: '||x_l|| — Pre-LN residual stream radius',
    pronounce: 'norm of x sub l',
    description: 'In frozen Pre-LN transformers (dK/dt = 0), ||x_l|| grows 10×–100× across depth, shrinking the angular impact ||w_h|| / ||x_l|| of later heads unless their write norm scales proportionally.',
  },
  aij: {
    name: 'a_{ij}(x) — State-dependent softmax coupling weight',
    pronounce: 'a sub i j of x',
    description: 'Non-reciprocal (Q ≠ K), causally masked coupling topology recomputed from current states. Because a_{ij} ≠ a_{ji}, symmetric Kuramoto/EP theorems do not transfer automatically (XFER boundary).',
    link: '/curriculum/lohe-hypersphere/',
    linkLabel: 'Effective Coupling →',
  },
});

// ============================================================
// FIG 1: Coupled-oscillator attention ring + dual arc/ring view
// (Ported & strictly reframed under dK/dt = 0 static coupling)
// ============================================================
(() => {
  const N = 9;
  const WORDS = ['the', 'cat', 'sat', 'on', 'the', 'mat', 'and', 'then', 'slept'];
  const BASE_TH = [0.4, 1.15, 1.25, 2.5, 0.48, 4.1, 5.2, 5.35, 1.35];
  const OM = [0.88, 0.96, 1.01, 0.84, 0.91, 1.07, 0.79, 0.86, 1.04];

  let th = BASE_TH.slice();
  let beta = 3.0;
  let layerCount = 0;
  let listener = 2; // "sat"

  function resetPhases() {
    th = BASE_TH.slice();
    layerCount = 0;
  }

  function weights() {
    const a = [];
    for (let i = 0; i < N; i++) {
      const row = new Array(N).fill(0);
      let zsum = 0;
      for (let j = 0; j < N; j++) {
        if (j === i) continue;
        const z = Math.exp(beta * Math.cos(th[j] - th[i]));
        row[j] = z;
        zsum += z;
      }
      for (let j = 0; j < N; j++) row[j] /= zsum;
      a.push(row);
    }
    return a;
  }

  function orderParam() {
    let cs = 0, sn = 0;
    for (let i = 0; i < N; i++) {
      cs += Math.cos(th[i]);
      sn += Math.sin(th[i]);
    }
    return Math.sqrt(cs * cs + sn * sn) / N;
  }

  function clusterCount() {
    const s = th
      .map((t) => ((t % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2))
      .sort((a, b) => a - b);
    let gaps = 0;
    for (let i = 0; i < N; i++) {
      const next = i + 1 < N ? s[i + 1] : s[0] + Math.PI * 2;
      if (next - s[i] > 0.7) gaps++;
    }
    return Math.max(1, gaps);
  }

  function stepLayer() {
    const a = weights();
    const eps = 0.9;
    const nt = th.slice();
    for (let i = 0; i < N; i++) {
      let pull = 0;
      for (let j = 0; j < N; j++) {
        if (j !== i) pull += a[i][j] * Math.sin(th[j] - th[i]);
      }
      nt[i] = th[i] + eps * pull;
    }
    th = nt;
    layerCount++;
  }

  function drift(dt) {
    const a = weights();
    const Kc = 0.16;
    const nt = th.slice();
    const v = [];
    for (let i = 0; i < N; i++) {
      let pull = 0;
      for (let j = 0; j < N; j++) {
        if (j !== i) pull += a[i][j] * Math.sin(th[j] - th[i]);
      }
      const d = OM[i] + Kc * pull;
      v.push(d);
      nt[i] = th[i] + d * dt;
    }
    th = nt;
    return v;
  }

  // Fig A: Oscillator network
  const canvasNet = document.getElementById('canvas-oscnet');
  const betaSlider = document.getElementById('beta-slider');
  const betaVal = document.getElementById('beta-val');
  const readoutNet = document.getElementById('oscnet-readout');
  const stepBtn = document.getElementById('step-layer');
  const resetBtn = document.getElementById('reset-net');
  const netCtrls = document.getElementById('oscnet-controls');

  if (canvasNet && betaSlider && netCtrls) {
    const ctx = setupHiDPICanvas(canvasNet, 680, 410);
    const sound = makeSoundToggle(netCtrls, { label: 'hear the layer' });
    const voices = makeVoices(sound, N, { freq: 220 });
    const vel = new Float32Array(N).fill(0.9);

    function drawNet() {
      const v = drift(0.03);
      for (let i = 0; i < N; i++) vel[i] = 0.88 * vel[i] + 0.12 * v[i];

      ctx.clearRect(0, 0, 680, 410);
      const cx = 340, cy = 195, R = 135, dotR = 16;
      const pos = (i) => {
        const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
        return [cx + Math.cos(ang) * R, cy + Math.sin(ang) * R];
      };

      const a = weights();
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const w = (a[i][j] + a[j][i]) / 2;
          if (w < 0.05) continue;
          const [x1, y1] = pos(i), [x2, y2] = pos(j);
          ctx.strokeStyle = `rgba(217, 114, 54, ${Math.min(0.85, w * 3.2)})`;
          ctx.lineWidth = 0.6 + w * 15;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      for (let i = 0; i < N; i++) {
        const [x, y] = pos(i);
        const b = (Math.cos(th[i]) + 1) / 2;
        const glowR = dotR + b * 9;
        const grad = ctx.createRadialGradient(x, y, dotR * 0.5, x, y, glowR);
        grad.addColorStop(0, `rgba(255, 210, 120, ${b * 0.78})`);
        grad.addColorStop(1, 'rgba(255, 210, 120, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgb(${Math.round(50 + b * 195)}, ${Math.round(55 + b * 145)}, ${Math.round(65 + b * 65)})`;
        ctx.beginPath();
        ctx.arc(x, y, dotR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = palette.bg;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(th[i]) * (dotR - 3), y - Math.sin(th[i]) * (dotR - 3));
        ctx.stroke();

        const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
        ctx.fillStyle = palette.textSoft;
        ctx.font = 'italic 12px serif';
        ctx.textAlign = 'center';
        ctx.fillText(WORDS[i], x + Math.cos(ang) * (dotR + 18), y + Math.sin(ang) * (dotR + 18) + 4);
      }

      const Rp = orderParam();
      const C = clusterCount();
      if (readoutNet) {
        readoutNet.textContent = `layer = ${layerCount} · β = ${beta.toFixed(1)} · R = ${Rp.toFixed(3)} · clusters = ${C}`;
      }
      for (let i = 0; i < N; i++) voices.set(i, 170 + 90 * vel[i], 1);
    }

    betaSlider.addEventListener('input', () => {
      beta = parseFloat(betaSlider.value);
      if (betaVal) betaVal.textContent = beta.toFixed(1);
      drawNet();
    });
    if (stepBtn) stepBtn.addEventListener('click', () => { stepLayer(); drawNet(); });
    if (resetBtn) resetBtn.addEventListener('click', () => { resetPhases(); drawNet(); });
    onThemeRedraw(drawNet);
    runWhenVisible(canvasNet, drawNet);
  }

  // Fig B: Dual attention-arc / oscillator ring view
  const canvasTwo = document.getElementById('canvas-twoways');
  const readoutTwo = document.getElementById('twoways-readout');
  const selTwo = document.getElementById('twoways-select');
  if (canvasTwo) {
    const ctx = setupHiDPICanvas(canvasTwo, 680, 340);
    const lineY = 112, lineX0 = 90, lineX1 = 590;
    const ringCx = 340, ringCy = 252, ringR = 58;
    const linePos = (i) => [lineX0 + (i / (N - 1)) * (lineX1 - lineX0), lineY];
    const ringPos = (i) => {
      const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
      return [ringCx + Math.cos(ang) * ringR, ringCy + Math.sin(ang) * ringR];
    };

    function drawTwo() {
      ctx.clearRect(0, 0, 680, 340);
      const a = weights();

      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 12px serif';
      ctx.textAlign = 'left';
      ctx.fillText('1. Attention arc diagram (sequence view)', 88, 28);
      ctx.fillText('2. Oscillator coupling ring (directed weights a_{ij})', 88, 198);

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lineX0 - 20, lineY);
      ctx.lineTo(lineX1 + 20, lineY);
      ctx.stroke();

      const [Lx] = linePos(listener);
      for (let j = 0; j < N; j++) {
        if (j === listener) continue;
        const w = a[listener][j];
        if (w < 0.03) continue;
        const [x2] = linePos(j);
        const mid = (Lx + x2) / 2;
        const span = Math.abs(x2 - Lx);
        ctx.strokeStyle = `rgba(107, 164, 212, ${Math.min(0.95, 0.25 + w * 2.8)})`;
        ctx.lineWidth = 0.6 + w * 14;
        ctx.beginPath();
        ctx.moveTo(Lx, lineY - 6);
        ctx.quadraticCurveTo(mid, lineY - 22 - span * 0.25, x2, lineY - 6);
        ctx.stroke();
      }
      for (let i = 0; i < N; i++) {
        const [x, y] = linePos(i);
        ctx.fillStyle = i === listener ? palette.blue : palette.orange;
        ctx.beginPath();
        ctx.arc(x, y, i === listener ? 8.5 : 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.textSoft;
        ctx.font = 'italic 11px serif';
        ctx.textAlign = 'center';
        ctx.fillText(WORDS[i], x, y + 22);
      }

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
      ctx.stroke();

      for (let j = 0; j < N; j++) {
        if (j === listener) continue;
        const w = a[listener][j];
        if (w < 0.03) continue;
        const [x1, y1] = ringPos(listener);
        const [x2, y2] = ringPos(j);
        ctx.strokeStyle = `rgba(107, 164, 212, ${Math.min(0.95, 0.25 + w * 2.8)})`;
        ctx.lineWidth = 0.6 + w * 14;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      for (let i = 0; i < N; i++) {
        const [x, y] = ringPos(i);
        ctx.fillStyle = i === listener ? palette.blue : palette.orange;
        ctx.beginPath();
        ctx.arc(x, y, i === listener ? 8.5 : 6, 0, Math.PI * 2);
        ctx.fill();
        const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
        ctx.fillStyle = palette.textSoft;
        ctx.font = 'italic 11px serif';
        ctx.textAlign = 'center';
        ctx.fillText(WORDS[i], x + Math.cos(ang) * 21, y + Math.sin(ang) * 21 + 4);
      }

      const maxJ = a[listener].reduce((best, val, idx) => (val > a[listener][best] ? idx : best), 0);
      if (readoutTwo) {
        readoutTwo.textContent = `listener = "${WORDS[listener]}" (pos ${listener}) · strongest target = "${WORDS[maxJ]}" (a = ${a[listener][maxJ].toFixed(3)})`;
      }
    }

    canvasTwo.addEventListener('mousedown', (e) => {
      const rect = canvasTwo.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (680 / rect.width);
      const my = (e.clientY - rect.top) * (340 / rect.height);
      let best = -1, bd = 1e9;
      for (let i = 0; i < N; i++) {
        for (const [x, y] of [linePos(i), ringPos(i)]) {
          const d = Math.hypot(mx - x, my - y);
          if (d < bd) { bd = d; best = i; }
        }
      }
      if (bd < 30) {
        listener = best;
        if (selTwo) selTwo.value = String(listener);
        drawTwo();
      }
    });

    if (selTwo) {
      selTwo.addEventListener('change', () => {
        listener = parseInt(selTwo.value, 10) || 0;
        drawTwo();
      });
    }
    onThemeRedraw(drawTwo);
    runWhenVisible(canvasTwo, drawTwo);
  }
})();

// ============================================================
// FIG 2: Pre-LN Sphere Shell & M1 Relative Write Norm Explorer
// ============================================================
(async () => {
  const canvas = document.getElementById('canvas-preln-shell');
  if (!canvas) return;
  const W = 720, H = 350;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const normSlider = document.getElementById('preln-xnorm-slider');
  const normVal = document.getElementById('preln-xnorm-val');
  const writeSlider = document.getElementById('preln-wnorm-slider');
  const writeVal = document.getElementById('preln-wnorm-val');
  const modeSelect = document.getElementById('preln-mode-select');
  const readout = document.getElementById('preln-readout');

  let xNorm = normSlider ? parseFloat(normSlider.value) : 25;
  let wMag = writeSlider ? parseFloat(writeSlider.value) : 8;
  let mode = modeSelect ? modeSelect.value : 'sphere_geometry';

  let anatomyData = null;
  try {
    const d = await loadLoheCoreData();
    anatomyData = d;
  } catch (err) {
    console.warn('[anatomy-lab] could not load JSON:', err);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Left panel: Geometric sphere shell diagram (Pre-LN residual radius vs Δθ)
    const cx = 195, cy = 195;
    const maxR = 135;
    const visR = Math.max(24, Math.min(maxR, 18 + (xNorm / 100) * (maxR - 22)));

    // Unit shell reference (post-RMSNorm)
    ctx.strokeStyle = palette.grid;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Current residual radius ||x_l||
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, visR, 0, Math.PI * 2);
    ctx.stroke();

    // Base state x_l along +x (tilted 28 deg up)
    const baseAng = -0.45;
    const xEnd = [cx + Math.cos(baseAng) * visR, cy + Math.sin(baseAng) * visR];

    // Split w into tangential (75%) and radial (25%) for clean intuition
    const wPerp = wMag * 0.85;
    const wPar = wMag * 0.45;
    const dtheta = Math.atan2(wPerp, Math.max(0.5, xNorm + wPar));
    const approxM1 = wMag / Math.max(0.5, xNorm);

    // Draw x_l vector
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(xEnd[0], xEnd[1]);
    ctx.stroke();

    // Scale w visually proportional to visR
    const scale = visR / Math.max(1, xNorm);
    const wEnd = [
      cx + Math.cos(baseAng) * (visR + wPar * scale) + Math.sin(baseAng) * (wPerp * scale),
      cy + Math.sin(baseAng) * (visR + wPar * scale) - Math.cos(baseAng) * (wPerp * scale),
    ];

    // Draw write vector w_h
    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xEnd[0], xEnd[1]);
    ctx.lineTo(wEnd[0], wEnd[1]);
    ctx.stroke();

    // Draw new direction x_{l+1} projected onto unit shell
    const newAng = baseAng - dtheta;
    const projEnd = [cx + Math.cos(newAng) * maxR, cy + Math.sin(newAng) * maxR];
    ctx.strokeStyle = palette.green;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(projEnd[0], projEnd[1]);
    ctx.stroke();

    // Arc for Δθ
    ctx.strokeStyle = palette.burgundy;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, newAng, baseAng);
    ctx.stroke();

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Pre-LN Residual Radius ||x_l|| & Geodesic Step Δθ', cx, 26);

    ctx.fillStyle = palette.burgundy;
    ctx.font = '600 12px "SF Mono", monospace';
    ctx.fillText(`Δθ = ${(dtheta * 180 / Math.PI).toFixed(1)}° (${dtheta.toFixed(3)} rad)`, cx, 332);

    // Right panel: Real measured data from Qwen3-8B / SmolLM2-135M
    const px = 385, py = 48, pw = 310, ph = 248;
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);

    const g16p5 = anatomyData?.gates_16_17?.gate16a?.part5?.attractor_settling_wt;
    const qwenStats = anatomyData?.spectra_real?.gate2_anatomy_summary?.qwen3_8b?.corpora?.wikitext;
    const smolStats = anatomyData?.spectra_real?.gate2_anatomy_summary?.smollm2_135m_stock?.corpora?.wikitext;

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';

    if (mode === 'qwen3_settling' && g16p5) {
      ctx.fillText('Qwen3-8B Measured Δθ_l & Logit-Lens (L0..34)', px + 8, py - 10);
      const dth = g16p5.dtheta_rad || [];
      const top1 = g16p5.logit_lens_top1_agree || [];
      const maxD = Math.max(...dth, 1.3);

      for (let i = 0; i < dth.length; i++) {
        const bx = px + 14 + (i / Math.max(1, dth.length - 1)) * (pw - 28);
        const byD = py + ph - 18 - (dth[i] / maxD) * (ph - 42);
        const byT = py + ph - 18 - (top1[i] || 0) * (ph - 42);

        ctx.fillStyle = palette.orange;
        ctx.fillRect(bx - 2, byD, 4, py + ph - 18 - byD);

        ctx.fillStyle = palette.green;
        ctx.beginPath();
        ctx.arc(bx, byT, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = palette.orange;
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText('Bars: Δθ_l (rad), L0=1.24 → L26=0.26', px + 12, py + 18);
      ctx.fillStyle = palette.green;
      ctx.fillText('Dots: Logit-Lens top-1 (L34=0.684; L35 P0-1 excluded)', px + 12, py + 34);
    } else if (mode === 'qwen3_tangent' && qwenStats?.layer_radial_tangent_summary) {
      ctx.fillText('Qwen3-8B Measured ||x_l|| & Tangential Share', px + 8, py - 10);
      const rows = qwenStats.layer_radial_tangent_summary;
      const maxN = Math.max(...rows.map((r) => r.mean_x_norm), 50);
      for (let i = 0; i < rows.length; i++) {
        const bx = px + 14 + (i / Math.max(1, rows.length - 1)) * (pw - 28);
        const byN = py + ph - 18 - (rows[i].mean_x_norm / maxN) * (ph - 42);
        const byT = py + ph - 18 - rows[i].tangent_energy_share * (ph - 42);
        ctx.fillStyle = palette.blue;
        ctx.fillRect(bx - 2, byN, 4, py + ph - 18 - byN);
        ctx.fillStyle = palette.purple;
        ctx.beginPath();
        ctx.arc(bx, byT, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = palette.blue;
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText(`Bars: mean ||x_l|| (${rows[0].mean_x_norm.toFixed(1)} → ${rows[rows.length - 1].mean_x_norm.toFixed(1)})`, px + 12, py + 18);
      ctx.fillStyle = palette.purple;
      ctx.fillText('Dots: tangential share (>96% across depth)', px + 12, py + 34);
    } else {
      // Sphere geometry AUC comparison bars (M1 vs demoted radial cosine)
      ctx.fillText('M1 AUC: Relative Norm vs. Demoted Radial Cosine', px + 8, py - 10);
      const smMetrics = smolStats?.head_ablations?.zero_ablation?.metrics_top10;
      const qwMetrics = qwenStats?.head_ablations?.zero_ablation?.metrics_top10;
      const bars = [
        { label: 'SmolLM2 Δθ (M1)', val: smMetrics?.dtheta?.roc_auc ?? 0.900, col: palette.green },
        { label: 'SmolLM2 ||w||/||x||', val: smMetrics?.rel_write_norm?.roc_auc ?? 0.897, col: palette.blue },
        { label: 'Qwen3 Δθ (M1)', val: qwMetrics?.dtheta?.roc_auc ?? 0.755, col: palette.green },
        { label: 'Qwen3 ||w||/||x||', val: qwMetrics?.rel_write_norm?.roc_auc ?? 0.757, col: palette.blue },
        { label: 'Qwen3 ||w|| raw', val: qwMetrics?.w_norm?.roc_auc ?? 0.706, col: palette.orange },
        { label: 'Demoted signed cos', val: qwMetrics?.signed_cos_rad?.roc_auc ?? 0.496, col: palette.burgundy },
      ];
      bars.forEach((b, idx) => {
        const y = py + 24 + idx * 36;
        ctx.fillStyle = palette.textSoft;
        ctx.font = '11px "SF Mono", monospace';
        ctx.fillText(b.label, px + 10, y + 12);
        const bx = px + 150, bw = 110;
        ctx.fillStyle = palette.bgSoft;
        ctx.fillRect(bx, y + 2, bw, 14);
        ctx.fillStyle = b.col;
        ctx.fillRect(bx, y + 2, bw * Math.max(0, Math.min(1, b.val)), 14);
        ctx.fillStyle = palette.text;
        ctx.fillText(b.val.toFixed(3), bx + bw + 6, y + 13);
      });
    }

    if (readout) {
      readout.textContent = `||x_l|| = ${xNorm.toFixed(1)} · ||w_h|| = ${wMag.toFixed(1)} · exact Δθ = ${dtheta.toFixed(3)} rad · M1 ||w||/||x|| = ${approxM1.toFixed(3)} · view = ${mode}`;
    }
  }

  if (normSlider) {
    normSlider.addEventListener('input', () => {
      xNorm = parseFloat(normSlider.value);
      if (normVal) normVal.textContent = xNorm.toFixed(0);
      draw();
    });
  }
  if (writeSlider) {
    writeSlider.addEventListener('input', () => {
      wMag = parseFloat(writeSlider.value);
      if (writeVal) writeVal.textContent = wMag.toFixed(1);
      draw();
    });
  }
  if (modeSelect) {
    modeSelect.addEventListener('change', () => {
      mode = modeSelect.value;
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// ============================================================
// FIG 3: RoPE U(1)^{d_h/2} Clock-Hand Gauge Explorer
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-rope-clock');
  if (!canvas) return;
  const W = 720, H = 290;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const deltaSlider = document.getElementById('rope-delta-slider');
  const deltaVal = document.getElementById('rope-delta-val');
  const planeSlider = document.getElementById('rope-plane-slider');
  const planeVal = document.getElementById('rope-plane-val');
  const readout = document.getElementById('rope-readout');

  let deltaPos = deltaSlider ? parseInt(deltaSlider.value, 10) : 12;
  let planeM = planeSlider ? parseInt(planeSlider.value, 10) : 20;
  const DH = 128;
  const BASE = 10000;

  // Fixed content vectors q, k in 2D plane m
  const Q_LOCAL = [0.85, 0.5268];
  const K_LOCAL = [0.92, -0.3919];
  const POS_M = 7;

  function rot2(v, ang) {
    const c = Math.cos(ang), s = Math.sin(ang);
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
  }

  function drawClock(cx, cy, r, vec, title, col, angLabel) {
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Tick marks at 12 clock hours
    for (let h = 0; h < 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 5), cy - Math.sin(a) * (r - 5));
      ctx.lineTo(cx + Math.cos(a) * r, cy - Math.sin(a) * r);
      ctx.stroke();
    }

    // Arrow
    const x2 = cx + vec[0] * (r - 10);
    const y2 = cy - vec[1] * (r - 10);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x2, y2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, cy - r - 14);
    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", monospace';
    ctx.fillText(angLabel, cx, cy + r + 20);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const thetaM = Math.pow(BASE, (-2 * planeM) / DH);
    const posN = POS_M + deltaPos;
    const qRot = rot2(Q_LOCAL, POS_M * thetaM);
    const kRot = rot2(K_LOCAL, posN * thetaM);
    const kRel = rot2(K_LOCAL, deltaPos * thetaM);

    const dotWorld = qRot[0] * kRot[0] + qRot[1] * kRot[1];
    const dotRelative = Q_LOCAL[0] * kRel[0] + Q_LOCAL[1] * kRel[1];

    drawClock(140, 145, 76, qRot, `Query at pos m = ${POS_M}`, palette.blue, `m·θ_m = ${(POS_M * thetaM).toFixed(2)} rad`);
    drawClock(360, 145, 76, kRot, `Key at pos n = ${posN}`, palette.orange, `n·θ_m = ${(posN * thetaM).toFixed(2)} rad`);
    drawClock(580, 145, 76, kRel, `Transported k in m's chart`, palette.green, `Δ·θ_m = ${(deltaPos * thetaM).toFixed(2)} rad`);

    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `θ_${planeM} = ${thetaM.toExponential(2)} rad/tok · q_m·k_n = ${dotWorld.toFixed(6)} · q·R(Δθ)k = ${dotRelative.toFixed(6)}`,
      W / 2,
      272
    );

    if (readout) {
      readout.textContent = `plane m = ${planeM} (θ_m = ${thetaM.toFixed(4)} rad/tok) · Δ = ${deltaPos} · q_m·k_n = ${dotWorld.toFixed(5)} (exact gauge invariance)`;
    }
  }

  if (deltaSlider) {
    deltaSlider.addEventListener('input', () => {
      deltaPos = parseInt(deltaSlider.value, 10);
      if (deltaVal) deltaVal.textContent = String(deltaPos);
      draw();
    });
  }
  if (planeSlider) {
    planeSlider.addEventListener('input', () => {
      planeM = parseInt(planeSlider.value, 10);
      if (planeVal) planeVal.textContent = String(planeM);
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();
