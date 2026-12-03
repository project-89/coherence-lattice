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

wireEquation('eq-bundle-gauge', {
  deff: {
    name: 'd_eff — Participation Ratio of Singular Values',
    pronounce: 'd effective',
    description: 'Effective active dimensionality (Σ σ_i²)² / Σ σ_i⁴. On GPT-2, the coupling manifold averages 87.8× compression (d_eff ≈ 3.75 at Layer 0 inside 768 dims).',
    link: '/curriculum/sections/svd-procrustes.html',
    linkLabel: 'SVD & Participation Ratio →',
  },
  Wv: {
    name: 'W_V — Value projection (Fiber content map)',
    pronounce: 'W sub V',
    description: 'Projects residual states into the per-head fiber. Multiplying W_V on the right by any invertible G ∈ GL(d_h, ℝ) re-expresses the fiber in a new basis.',
  },
  G: {
    name: 'G ∈ GL(d_h, ℝ) — Continuous Fiber Gauge Symmetry',
    pronounce: 'G in G L d_h',
    description: 'Any invertible d_h × d_h change of coordinates inside a head’s value-output subspace leaves W_V W_O invariant when paired with G⁻¹.',
    link: '/curriculum/gauge-holonomy/',
    linkLabel: 'Gauge & Local Charts →',
  },
  Wo: {
    name: 'W_O — Output projection back to residual stream',
    pronounce: 'W sub O',
    description: 'Maps transported fiber vectors back into the shared residual medium. Because (W_V G)(G⁻¹ W_O) = W_V W_O identically, the ambient fiber coordinates carry a genuine gauge degree of freedom.',
  },
});

// ============================================================
// FIG 1: Real Measured Spectra Explorer (Zero Mocks)
// ============================================================
(async () => {
  const canvas = document.getElementById('canvas-real-spectra');
  if (!canvas) return;
  const W = 720, H = 350;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const dsSelect = document.getElementById('spectra-dataset-select');
  const layerSlider = document.getElementById('spectra-layer-slider');
  const layerVal = document.getElementById('spectra-layer-val');
  const readout = document.getElementById('spectra-readout');

  let datasetKey = dsSelect ? dsSelect.value : 'gpt2_coupling_manifold';
  let highlightIdx = layerSlider ? parseInt(layerSlider.value, 10) : 0;

  let data = null;
  try {
    data = await loadLoheCoreData();
  } catch (err) {
    console.warn('[bundle-spectra-lab] load error:', err);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const padL = 62, padR = 28, padT = 44, padB = 54;
    const pw = W - padL - padR, ph = H - padT - padB;

    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.fillRect(padL, padT, pw, ph);
    ctx.strokeRect(padL, padT, pw, ph);

    const sr = data?.spectra_real;
    const g13 = data?.gates_16_17?.gate13_uv_knee_and_tree32k?.part_b_equal_param_uv_knee;

    if (!sr) {
      ctx.fillStyle = palette.textFaint;
      ctx.font = '13px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Loading lohecore_compression.json real spectra...', W / 2, H / 2);
      return;
    }

    if (datasetKey === 'gpt2_coupling_manifold') {
      const cm = sr.gpt2_coupling_manifold;
      const layers = Object.keys(cm.layers).sort((a, b) => Number(a) - Number(b));
      const idx = Math.min(layers.length - 1, highlightIdx);
      const selLayer = cm.layers[layers[idx]];
      const maxDeff = Math.max(...layers.map((k) => cm.layers[k].d_eff), 15);

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`GPT-2 Coupling Manifold (768 dof) · Mean Compression ${cm.summary.mean_compression.toFixed(1)}×`, padL, 26);

      const bw = pw / layers.length;
      layers.forEach((k, i) => {
        const L = cm.layers[k];
        const barH = (L.d_eff / maxDeff) * (ph - 24);
        const bx = padL + i * bw + 6;
        const by = padT + ph - barH;
        ctx.fillStyle = i === idx ? palette.orange : palette.blue;
        ctx.fillRect(bx, by, Math.max(8, bw - 12), barH);

        ctx.fillStyle = palette.textFaint;
        ctx.font = '10px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`L${k}`, bx + Math.max(8, bw - 12) / 2, padT + ph + 16);
        ctx.fillText(L.d_eff.toFixed(1), bx + Math.max(8, bw - 12) / 2, by - 5);
      });

      ctx.fillStyle = palette.textSoft;
      ctx.font = '11px "SF Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `Layer ${layers[idx]}: d_eff = ${selLayer.d_eff.toFixed(2)} · rank90 = ${selLayer.rank_90} · comp = ${selLayer.compression}× · angPres@64 = ${selLayer.angular_preservation['64'].toFixed(3)}`,
        padL + pw - 8,
        padT + 20
      );
      if (readout) {
        readout.textContent = `GPT-2 L${layers[idx]}: d_eff = ${selLayer.d_eff.toFixed(2)} / 768 (${selLayer.compression}× compression) · rank_90 = ${selLayer.rank_90} · mean comp = ${cm.summary.mean_compression.toFixed(1)}×`;
      }
    } else if (datasetKey === 'gpt2_qk_bilinear_asvd') {
      const asvd = sr.gpt2_qk_bilinear_asvd;
      const ks = Object.keys(asvd.spectrum.global_summary.mean_cumulative_at_k).map(Number).sort((a, b) => a - b);
      const sweep = asvd.results;
      const selIdx = Math.min(sweep.length - 1, highlightIdx);
      const sel = sweep[selIdx];

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('GPT-2 QK Bilinear ASVD (144 heads, d_h = 64): Energy vs. Rank & Spearman Sweep', padL, 26);

      // Left half: cumulative energy curve; Right half: sweep points
      const midX = padL + pw * 0.48;
      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      ctx.moveTo(midX, padT);
      ctx.lineTo(midX, padT + ph);
      ctx.stroke();

      // Cumulative energy at k
      ctx.strokeStyle = palette.green;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ks.forEach((k, i) => {
        const x = padL + 24 + (i / (ks.length - 1)) * (midX - padL - 48);
        const e = asvd.spectrum.global_summary.mean_cumulative_at_k[String(k)];
        const y = padT + ph - (e - 0.5) / 0.55 * (ph - 30);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ks.forEach((k, i) => {
        const x = padL + 24 + (i / (ks.length - 1)) * (midX - padL - 48);
        const e = asvd.spectrum.global_summary.mean_cumulative_at_k[String(k)];
        const y = padT + ph - (e - 0.5) / 0.55 * (ph - 30);
        ctx.fillStyle = palette.green;
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.textFaint;
        ctx.font = '10px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`k=${k}`, x, padT + ph + 16);
        ctx.fillText(`${(e * 100).toFixed(1)}%`, x, y - 8);
      });

      // Right half: ASVD sweep Spearman vs QK savings
      sweep.forEach((r, i) => {
        const x = midX + 24 + r.qk_savings_frac * (padL + pw - midX - 48);
        const y = padT + ph - Math.max(0, Math.min(1, r.spearman_mean)) * (ph - 36);
        ctx.fillStyle = i === selIdx ? palette.orange : palette.blue;
        ctx.beginPath();
        ctx.arc(x, y, i === selIdx ? 6.5 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        if (i === selIdx) {
          ctx.fillStyle = palette.orange;
          ctx.font = '10px "SF Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`r=${r.rank}`, x, y - 10);
        }
      });

      ctx.fillStyle = palette.textSoft;
      ctx.font = '10px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('QK savings fraction → (0% to 88%)', (midX + padL + pw) / 2, padT + ph + 16);

      if (readout) {
        readout.textContent = `GPT-2 QK ASVD rank=${sel.rank}/64 · QK savings=${(sel.qk_savings_frac * 100).toFixed(1)}% · ΔCE=${sel.ce_delta.toFixed(4)} · Spearman=${sel.spearman_mean.toFixed(3)} (mean 90% energy at rank 3)`;
      }
    } else if (datasetKey === 'smollm2_360m_asvd_phase3') {
      const sm = sr.smollm2_360m_asvd_phase3;
      const armN = sm.arm_n_no_profile || [];
      const armP = sm.arm_p_with_profile || [];
      const selIdx = Math.min(armP.length - 1, highlightIdx);
      const maxDce = Math.max(...armN.map((x) => x.delta_ce), ...armP.map((x) => x.delta_ce), 0.25);

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`SmolLM2-360M Phase 3 ASVD Pareto: Profiled (P) vs. Unprofiled (N) (${sm.pareto.p_dominates_n}/8 dominates)`, padL, 26);

      const drawCurve = (arr, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        arr.forEach((pt, i) => {
          const x = padL + 24 + (pt.param_savings_frac / 0.22) * (pw - 48);
          const y = padT + ph - (pt.delta_ce / maxDce) * (ph - 30);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        arr.forEach((pt, i) => {
          const x = padL + 24 + (pt.param_savings_frac / 0.22) * (pw - 48);
          const y = padT + ph - (pt.delta_ce / maxDce) * (ph - 30);
          ctx.fillStyle = i === selIdx ? palette.orange : col;
          ctx.beginPath();
          ctx.arc(x, y, i === selIdx ? 6.5 : 4, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      drawCurve(armN, palette.burgundy);
      drawCurve(armP, palette.green);

      ctx.fillStyle = palette.green;
      ctx.font = '11px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Green: Arm P (Activation-Profiled ASVD)', padL + 14, padT + 20);
      ctx.fillStyle = palette.burgundy;
      ctx.fillText('Pink: Arm N (No Profile)', padL + 14, padT + 36);

      const pSel = armP[selIdx];
      const nSel = armN[selIdx];
      if (readout && pSel && nSel) {
        readout.textContent = `SmolLM2-360M (q_rank=${pSel.q_rank_requested}, o_rank=${pSel.o_rank_requested}): savings=${(pSel.param_savings_frac * 100).toFixed(2)}% · Arm P ΔCE=${pSel.delta_ce.toFixed(4)} vs Arm N ΔCE=${nSel.delta_ce.toFixed(4)}`;
      }
    } else if (datasetKey === 'gate13_uv_knee' && g13) {
      // Equal-parameter UV-only vs Uniform QK SVD knee (20%, 30%, 40%)
      const cuts = [
        { pct: 0, uv: g13.pristine, uni: g13.pristine },
        { pct: 20, uv: g13.uv_only_param_cut_20pct, uni: g13.uniform_param_cut_20pct },
        { pct: 30, uv: g13.uv_only_param_cut_30pct, uni: g13.uniform_param_cut_30pct },
        { pct: 40, uv: g13.uv_only_param_cut_40pct, uni: g13.uniform_param_cut_40pct },
      ];
      const selIdx = Math.min(cuts.length - 1, highlightIdx % cuts.length);
      const sel = cuts[selIdx];

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gate 13 Equal-Parameter r(m+n) QK SVD Knee (Qwen3-8B): BoolQ & GSM8K EM', padL, 26);

      const gw = pw / cuts.length;
      cuts.forEach((c, i) => {
        const cx = padL + i * gw + gw * 0.5;
        const hUvB = c.uv.boolq_250_acc * (ph - 44);
        const hUnB = c.uni.boolq_250_acc * (ph - 44);
        const hUvG = c.uv.gsm8k_50_gen_em * (ph - 44);

        const bw = 24;
        ctx.fillStyle = i === selIdx ? palette.green : 'rgba(94, 168, 122, 0.72)';
        ctx.fillRect(cx - bw - 4, padT + ph - hUvB, bw, hUvB);

        ctx.fillStyle = i === selIdx ? palette.burgundy : 'rgba(209, 122, 151, 0.72)';
        ctx.fillRect(cx + 4, padT + ph - hUnB, bw, hUnB);

        // GSM8K marker on UV-only
        ctx.fillStyle = palette.orange;
        ctx.beginPath();
        ctx.arc(cx - bw / 2 - 4, padT + ph - hUvG, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = palette.textFaint;
        ctx.font = '11px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${c.pct}% cut`, cx, padT + ph + 16);
        ctx.fillText(`${(c.uv.boolq_250_acc * 100).toFixed(0)}%`, cx - bw / 2 - 4, padT + ph - hUvB - 6);
        ctx.fillText(`${(c.uni.boolq_250_acc * 100).toFixed(0)}%`, cx + bw / 2 + 4, padT + ph - hUnB - 6);
      });

      ctx.fillStyle = palette.green;
      ctx.font = '10px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Green: UV-only BoolQ · Orange dot: UV-only GSM8K · Pink: Uniform BoolQ', padL + 10, padT + 18);

      if (readout) {
        readout.textContent = `Gate 13 @ ${sel.pct}% QK cut: UV-only WT=${sel.uv.wt_ce.toFixed(3)}, BoolQ=${(sel.uv.boolq_250_acc * 100).toFixed(1)}%, GSM=${(sel.uv.gsm8k_50_gen_em * 100).toFixed(1)}% vs Uniform WT=${sel.uni.wt_ce.toFixed(3)}, BoolQ=${(sel.uni.boolq_250_acc * 100).toFixed(1)}%`;
      }
    } else if (datasetKey === 'gate9_uvir_svd') {
      const b3 = sr.gate9_uvir_svd.exp_b3_qk_uvir_weight_svd;
      const items = b3.svd_interventions;
      const selIdx = Math.min(items.length - 1, highlightIdx % items.length);
      const sel = items[selIdx];

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gate 9 Exp B3: Weight SVD by Band (UV-only vs. Uniform vs. IR-only)', padL, 26);

      const gw = pw / items.length;
      items.forEach((it, i) => {
        const bx = padL + i * gw + 14;
        const bw = gw - 28;
        const barH = it.arc500_acc * (ph - 44);
        const by = padT + ph - barH;
        const col = it.mode === 'compress_uv_only' ? palette.green
          : it.mode === 'uniform_svd' ? palette.blue : palette.burgundy;
        ctx.fillStyle = i === selIdx ? palette.orange : col;
        ctx.fillRect(bx, by, bw, barH);

        ctx.fillStyle = palette.textFaint;
        ctx.font = '9.5px "SF Mono", monospace';
        ctx.textAlign = 'center';
        const shortMode = it.mode.replace('compress_', '').replace('_only', '');
        ctx.fillText(`${shortMode} ${(it.keep_rank_frac * 100).toFixed(0)}%`, bx + bw / 2, padT + ph + 16);
        ctx.fillText(`${(it.arc500_acc * 100).toFixed(1)}%`, bx + bw / 2, by - 6);
      });

      if (readout) {
        readout.textContent = `Gate 9 B3 (${sel.mode}, keep=${(sel.keep_rank_frac * 100).toFixed(0)}%): ARC-500=${(sel.arc500_acc * 100).toFixed(1)}% (${sel.arc500_delta_pp} pp), WT ΔCE=${sel.wt_delta_ce.toFixed(4)}`;
      }
    }
  }

  if (dsSelect) {
    dsSelect.addEventListener('change', () => {
      datasetKey = dsSelect.value;
      draw();
    });
  }
  if (layerSlider) {
    layerSlider.addEventListener('input', () => {
      highlightIdx = parseInt(layerSlider.value, 10);
      if (layerVal) layerVal.textContent = String(highlightIdx);
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// ============================================================
// FIG 2: Base × Fiber Parallel Transport & GL(2, R) Gauge Lab
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-bundle');
  const ctrls = document.getElementById('bundle-controls');
  if (!canvas || !ctrls) return;
  const W = 680, H = 390;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const dSlider = document.getElementById('bundle-d-slider');
  const dVal = document.getElementById('bundle-d-val');
  const shearSlider = document.getElementById('bundle-shear-slider');
  const shearVal = document.getElementById('bundle-shear-val');
  const toggleBtn = document.getElementById('bundle-toggle');
  const readout = document.getElementById('bundle-readout');

  let stepDeg = dSlider ? parseFloat(dSlider.value) : 24;
  let shear = shearSlider ? parseFloat(shearSlider.value) : 0.0;
  let transported = false;

  const sound = makeSoundToggle(ctrls, { label: 'hear the agreement' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  const DEG = Math.PI / 180;
  const NPOS = 7, PA = 1, PB = 5;
  const CONTENT = 52;
  const JIT_A = 3, JIT_B = -4;
  const fiberX = (p) => 70 + p * 90;

  // Test 2x2 W_V and W_O for verifying GL(2, R) gauge invariance: (W_V G)(G^{-1} W_O) = W_V W_O
  const WV = [[1.2, -0.4], [0.5, 0.9]];
  const WO = [[0.7, 0.3], [-0.2, 1.1]];
  function matMul2(A, B) {
    return [
      [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
      [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
    ];
  }
  const BASE_VO = matMul2(WV, WO);

  function drawArrow(cx, cy, ang, len, color, width, alpha) {
    const a = ang * DEG;
    const x2 = cx + Math.cos(a) * len, y2 = cy - Math.sin(a) * len;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const ha = 7;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(a - 0.45) * ha, y2 + Math.sin(a - 0.45) * ha);
    ctx.lineTo(x2 - Math.cos(a + 0.45) * ha, y2 + Math.sin(a + 0.45) * ha);
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const fy = 114, fr = 30, by = 222;

    // GL(2,R) gauge matrix G = [[1, shear], [0, 1 + 0.3*shear]]
    const g11 = 1 + 0.3 * shear;
    const G = [[1, shear], [0, g11]];
    const Ginv = [[1, -shear / g11], [0, 1 / g11]];
    const gaugeVO = matMul2(matMul2(WV, G), matMul2(Ginv, WO));
    let gaugeErr = 0;
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        gaugeErr = Math.max(gaugeErr, Math.abs(BASE_VO[r][c] - gaugeVO[r][c]));
      }
    }

    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fiberX(0) - 30, by);
    ctx.lineTo(fiberX(NPOS - 1) + 30, by);
    ctx.stroke();
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.textAlign = 'left';
    ctx.fillText('base space B — sequence positions', fiberX(0) - 28, by + 18);

    const frameAng = (p) => -p * stepDeg;
    const worldA = frameAng(PA) + CONTENT + JIT_A;
    const worldB = frameAng(PB) + CONTENT + JIT_B;

    for (let p = 0; p < NPOS; p++) {
      const x = fiberX(p);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.lineTo(x, fy + fr);
      ctx.stroke();

      ctx.strokeStyle = (p === PA || p === PB) ? palette.axisBold : palette.grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, fy, fr, 0, Math.PI * 2);
      ctx.stroke();

      const fa = frameAng(p) + 90;
      ctx.strokeStyle = palette.textFaint;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(fa * DEG) * (fr - 7), fy - Math.sin(fa * DEG) * (fr - 7));
      ctx.lineTo(x + Math.cos(fa * DEG) * (fr + 5), fy - Math.sin(fa * DEG) * (fr + 5));
      ctx.stroke();

      ctx.fillStyle = palette.textFaint;
      ctx.font = '10px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(p), x, by + 32);
    }

    // Apply visual shear tilt to displayed fiber arrow only if shear != 0 in raw view,
    // demonstrating gauge transformation paired with inverse output map
    const shearTiltDeg = transported ? 0 : shear * 18;
    drawArrow(fiberX(PA), fy, worldA + shearTiltDeg, fr - 6, palette.blue, 2.5, 1);
    drawArrow(fiberX(PB), fy, worldB + shearTiltDeg, fr - 6, palette.orange, 2.5, 1);

    if (transported) {
      for (let p = PB - 1; p >= PA; p--) {
        const carried = worldB + (PB - p) * stepDeg;
        drawArrow(fiberX(p), fy, carried, fr - 6, palette.orange, 2, p === PA ? 0.95 : 0.35);
      }
    }

    const rawAgree = Math.cos((worldB - worldA) * DEG);
    const transAgree = Math.cos((worldB + (PB - PA) * stepDeg - worldA) * DEG);
    const agree = transported ? transAgree : rawAgree;

    const mx = 465, my = 278, mw = 158, mh = 72;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(mx, my, mw, mh);
    const frac = (agree + 1) / 2;
    ctx.fillStyle = agree > 0.9 ? 'rgba(94, 168, 122, 0.28)' : 'rgba(232, 149, 100, 0.24)';
    ctx.fillRect(mx, my, mw * frac, mh);
    ctx.fillStyle = agree > 0.9 ? palette.green : palette.orange;
    ctx.font = '600 20px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(agree.toFixed(3), mx + mw / 2, my + 32);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.fillText((transported ? 'transported' : 'raw') + ' agreement', mx + mw / 2, my + 52);

    ctx.fillStyle = palette.textSoft;
    ctx.font = '11px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`GL(2,R) gauge shear s = ${shear.toFixed(2)}`, 56, 294);
    ctx.fillStyle = palette.green;
    ctx.fillText(`||(W_V G)(G⁻¹ W_O) − W_V W_O||_max = ${gaugeErr.toExponential(2)}`, 56, 316);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.fillText(
      transported ? 'De-rotated along RoPE connection into chart 1' : 'Raw chart compares rotated frames before transport',
      56,
      340
    );

    if (readout) {
      readout.textContent = `${transported ? 'transported' : 'raw'} agree = ${agree.toFixed(3)} · step = ${stepDeg.toFixed(0)}° · GL(2) gauge err = ${gaugeErr.toExponential(1)}`;
    }
    voice.set(0, 220, (1 + agree) / 2);
  }

  if (dSlider) {
    dSlider.addEventListener('input', () => {
      stepDeg = parseFloat(dSlider.value);
      if (dVal) dVal.textContent = `${stepDeg.toFixed(0)}°`;
      draw();
    });
  }
  if (shearSlider) {
    shearSlider.addEventListener('input', () => {
      shear = parseFloat(shearSlider.value);
      if (shearVal) shearVal.textContent = shear.toFixed(2);
      draw();
    });
  }
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      transported = !transported;
      toggleBtn.textContent = `Compare: ${transported ? 'transported' : 'raw'}`;
      draw();
    });
  }

  onThemeRedraw(draw);
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG 3: Ambient Room vs. Dance PR + 12-Step Quantization
// ============================================================
(() => {
  const canvasRoom = document.getElementById('canvas-room');
  const dSlider = document.getElementById('room-d-slider');
  const dVal = document.getElementById('room-d-val');
  const vSlider = document.getElementById('room-v-slider');
  const vVal = document.getElementById('room-v-val');
  const roomReadout = document.getElementById('room-readout');

  if (canvasRoom && dSlider && vSlider) {
    const W = 680, H = 360;
    const ctx = setupHiDPICanvas(canvasRoom, W, H);
    const N = 24;
    let d = Math.pow(2, parseInt(dSlider.value, 10));
    let viewDeg = parseFloat(vSlider.value);

    const phi = new Float64Array(N);
    for (let i = 0; i < N; i++) phi[i] = (i % 3) * ((2 * Math.PI) / 3) + Math.floor(i / 3) * 0.09;

    let seed = 1337;
    function nextRand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }
    function randVec(dim) {
      const v = new Float64Array(dim);
      for (let i = 0; i < dim; i++) v[i] = (nextRand() * 2 - 1) + (nextRand() * 2 - 1);
      return v;
    }
    function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }
    function axpy(y, a, x) { for (let i = 0; i < y.length; i++) y[i] += a * x[i]; }
    function normVec(v) { const n = Math.sqrt(dot(v, v)) + 1e-12; for (let i = 0; i < v.length; i++) v[i] /= n; return v; }
    function ortho(v, ...others) { for (const o of others) axpy(v, -dot(v, o), o); return normVec(v); }

    let e1, e2, r1, r2, noise;
    function rebuild() {
      seed = 1337 + d;
      e1 = normVec(randVec(d));
      e2 = ortho(randVec(d), e1);
      r1 = ortho(randVec(d), e1, e2);
      r2 = ortho(randVec(d), e1, e2, r1);
      noise = [];
      for (let i = 0; i < N; i++) {
        const n = ortho(randVec(d), e1, e2);
        for (let k = 0; k < d; k++) n[k] *= 0.22;
        noise.push(n);
      }
    }
    rebuild();

    let frame = 0, dEff = 2.1;
    function drawRoom() {
      frame++;
      for (let i = 0; i < N; i++) phi[i] += 0.005;

      const pts = [];
      for (let i = 0; i < N; i++) {
        const v = new Float64Array(d);
        axpy(v, Math.cos(phi[i]), e1);
        axpy(v, Math.sin(phi[i]), e2);
        axpy(v, 1, noise[i]);
        pts.push(normVec(v));
      }

      if (frame % 6 === 1) {
        let tr = 0, fro = 0;
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            const g = dot(pts[i], pts[j]);
            if (i === j) tr += g;
            fro += g * g;
          }
        }
        dEff = (tr * tr) / (fro + 1e-12);
      }

      const b = (viewDeg * Math.PI) / 180;
      const v1 = new Float64Array(d), v2 = new Float64Array(d);
      axpy(v1, Math.cos(b), e1); axpy(v1, Math.sin(b), r1);
      axpy(v2, Math.cos(b), e2); axpy(v2, Math.sin(b), r2);

      ctx.clearRect(0, 0, W, H);
      const cx = 240, cy = 175, s = 132;
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, s, 0, Math.PI * 2);
      ctx.stroke();

      const cols = [palette.blue, palette.orange, palette.burgundy];
      for (let i = 0; i < N; i++) {
        const px = dot(pts[i], v1), py = dot(pts[i], v2);
        ctx.fillStyle = cols[i % 3];
        ctx.beginPath();
        ctx.arc(cx + px * s, cy - py * s, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 12px serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        viewDeg < 10 ? 'viewing the dance plane' : viewDeg > 80 ? 'viewing orthogonal room axes' : 'tilting toward ambient room',
        cx,
        cy + s + 24
      );

      ctx.textAlign = 'left';
      ctx.font = '14px "SF Mono", monospace';
      ctx.fillStyle = palette.textSoft;
      ctx.fillText(`room:   d = ${d}`, 445, 138);
      ctx.fillStyle = palette.green;
      ctx.fillText(`dance:  d_eff = ${dEff.toFixed(2)}`, 445, 168);
      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 12px serif';
      ctx.fillText('PR = (tr G)² / ||G||_F²', 445, 200);
      ctx.fillText('stays invariant as d grows', 445, 218);

      if (roomReadout) {
        roomReadout.textContent = `ambient d = ${d} · dance d_eff = ${dEff.toFixed(2)} · tilt = ${viewDeg.toFixed(0)}°`;
      }
    }

    dSlider.addEventListener('input', () => {
      d = Math.pow(2, parseInt(dSlider.value, 10));
      if (dVal) dVal.textContent = String(d);
      rebuild();
      drawRoom();
    });
    vSlider.addEventListener('input', () => {
      viewDeg = parseFloat(vSlider.value);
      if (vVal) vVal.textContent = `${viewDeg.toFixed(0)}°`;
      drawRoom();
    });
    onThemeRedraw(drawRoom);
    runWhenVisible(canvasRoom, drawRoom);
  }

  // 12-Step Transport vs Content Quantization
  const canvasQ = document.getElementById('canvas-quantize');
  const qCtrls = document.getElementById('quantize-controls');
  const qSlider = document.getElementById('q-bits-slider');
  const qVal = document.getElementById('q-bits-val');
  const qReadout = document.getElementById('q-readout');

  if (canvasQ && qCtrls && qSlider) {
    const W = 680, H = 310;
    const ctx = setupHiDPICanvas(canvasQ, W, H);
    let bits = parseInt(qSlider.value, 10);
    const sound = makeSoundToggle(qCtrls, { label: 'hear both strategies' });
    const voices = makeVoices(sound, 2, { freq: 220 });
    const DEG = Math.PI / 180;
    const GAP = 12;
    const rnd = [];
    let seed = 21;
    for (let i = 0; i < GAP; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      rnd.push(seed / 2147483648 - 0.5);
    }

    function agreements() {
      const q = 360 / Math.pow(2, bits);
      const content = Math.cos((-0.12 - 0.18) * q * DEG);
      let acc = 0;
      for (let i = 0; i < GAP; i++) acc += rnd[i] * q;
      const dict = Math.cos(acc * DEG);
      return { content, dict, q };
    }

    function bar(y, label, val, color) {
      const x0 = 205, w = 350, h = 26;
      ctx.fillStyle = palette.bg;
      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1;
      ctx.fillRect(x0, y, w, h);
      ctx.strokeRect(x0, y, w, h);
      const frac = Math.max(0, (val + 1) / 2);
      ctx.fillStyle = color;
      ctx.fillRect(x0, y, w * frac, h);
      ctx.fillStyle = palette.textSoft;
      ctx.font = 'italic 13px serif';
      ctx.textAlign = 'right';
      ctx.fillText(label, x0 - 12, y + h / 2 + 4);
      ctx.fillStyle = color;
      ctx.font = '600 14px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(val.toFixed(3), x0 + w + 12, y + h / 2 + 5);
    }

    function drawQ() {
      ctx.clearRect(0, 0, W, H);
      const { content, dict, q } = agreements();
      ctx.fillStyle = palette.textSoft;
      ctx.font = 'italic 14px serif';
      ctx.textAlign = 'center';
      ctx.fillText('12-step transport: quantize content vs. quantize connection', W / 2, 42);

      bar(82, 'quantize content (V)', content, palette.blue);
      bar(154, 'quantize dictionary (K/RoPE)', dict, palette.burgundy);

      ctx.fillStyle = palette.textFaint;
      ctx.font = 'italic 12px serif';
      ctx.fillText('single rounding at endpoints — error stays local', W / 2, 130);
      ctx.fillText('12 rounding steps compound along parallel transport', W / 2, 202);
      ctx.font = '12px "SF Mono", monospace';
      ctx.fillText(`precision = ${bits} bits (${q.toFixed(1)}° grid step)`, W / 2, 248);

      if (qReadout) {
        qReadout.textContent = `bits = ${bits} · content-quantized = ${content.toFixed(3)} · dictionary-quantized = ${dict.toFixed(3)}`;
      }
      voices.set(0, 220, (1 + content) / 2);
      voices.set(1, 277, (1 + dict) / 2);
    }

    qSlider.addEventListener('input', () => {
      bits = parseInt(qSlider.value, 10);
      if (qVal) qVal.textContent = String(bits);
      drawQ();
    });
    onThemeRedraw(drawQ);
    runWhenVisible(canvasQ, drawQ);
  }
})();
