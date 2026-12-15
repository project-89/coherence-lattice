/* Chapter 4 Lab: E6 v4, Online Frozen-Bath Retraction & E7a/E7b Symmetry Barrier (04-zero-nn-frontier-e6-e7.html) */

import { setupHiDPICanvas, palette } from '../common.js';
import { loadManifoldData } from './data_loader.js';
import { drawChartFrame, redrawOnTheme } from './math_linalg.js';
import { drawObservatoryBackdrop, drawGlassPanel } from './orbit3d.js';

(async () => {
  const data = await loadManifoldData();
  const e6 = data.e6_v4;
  const e7 = data.e7_frontier;
  const online = e7?.online_insertion?.world_graph_e6_v4;

  // -------------------------------------------------------------------------
  // Lab 4A: Online Frozen-Bath Retraction Simulator & eta > 1/a Non-Monotonicity
  // -------------------------------------------------------------------------
  const c1 = document.getElementById('canvas-online-retraction');
  if (c1) {
    const W = 680;
    const H = 340;
    const ctx = setupHiDPICanvas(c1, W, H);
    const etaSlider = document.getElementById('ret-eta-slider');
    const etaVal = document.getElementById('ret-eta-val');
    const alignSlider = document.getElementById('ret-a-slider');
    const alignVal = document.getElementById('ret-a-val');
    const btnMonotone = document.getElementById('ret-monotone-btn');
    const btnOvershoot = document.getElementById('ret-overshoot-btn');
    const readout = document.getElementById('ret-readout');

    let eta = parseFloat(etaSlider?.value || '0.60');
    let a0 = parseFloat(alignSlider?.value || '0.50');

    function retractSteps(aInit, etaStep, nSteps = 6) {
      const thG = 0.0;
      const th0 = Math.acos(Math.max(-0.99, Math.min(0.99, aInit)));
      let z = [Math.cos(th0), Math.sin(th0)];
      const g = [Math.cos(thG), Math.sin(thG)];
      const traj = [z.slice()];
      const dots = [z[0] * g[0] + z[1] * g[1]];

      for (let t = 0; t < nSteps; t++) {
        const a = z[0] * g[0] + z[1] * g[1];
        const vPerp = [g[0] - a * z[0], g[1] - a * z[1]];
        const raw = [z[0] + etaStep * vPerp[0], z[1] + etaStep * vPerp[1]];
        const nrm = Math.hypot(raw[0], raw[1]) || 1;
        z = [raw[0] / nrm, raw[1] / nrm];
        traj.push(z.slice());
        dots.push(z[0] * g[0] + z[1] * g[1]);
      }
      return { traj, dots, g };
    }

    function drawRetraction() {
      drawObservatoryBackdrop(ctx, W, H, { cx: 166, cy: 176 });

      const maxStep = Number(etaSlider.max);
      const etaCrit = 1 / Math.max(0.05, a0);
      const { traj, dots, g } = retractSteps(a0, eta, 6);
      const normFactorSq = 1 + eta * eta * (1 - a0 * a0);

      // Left panel: Unit circle retraction geometry
      const cx = 166;
      const cy = 176;
      const R = 112;

      drawGlassPanel(ctx, 14, 14, 304, H - 28, { radius: 10 });

      ctx.fillStyle = palette.text;
      ctx.font = '600 11.5px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`S^{D-1} Retraction (η_crit = 1/a = ${etaCrit.toFixed(2)})`, 24, 34);

      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Target g vector (at +x)
      ctx.strokeStyle = palette.green;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + g[0] * R, cy - g[1] * R);
      ctx.stroke();
      ctx.fillStyle = palette.green;
      ctx.beginPath();
      ctx.arc(cx + g[0] * R, cy - g[1] * R, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 11px "SF Mono", monospace';
      ctx.fillText('g (target)', cx + g[0] * R - 54, cy - 10);

      // Initial z^(0) and tangent step z^(0) + eta * v_perp
      const z0 = traj[0];
      const vPerp0 = [g[0] - a0 * z0[0], g[1] - a0 * z0[1]];
      const unnorm = [z0[0] + eta * vPerp0[0], z0[1] + eta * vPerp0[1]];

      // Long tangent steps can extend past the panel. Preserve the direction.
      ctx.save();
      ctx.beginPath();
      ctx.rect(16, 40, 300, H - 82);
      ctx.clip();
      ctx.strokeStyle = palette.orange;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + z0[0] * R, cy - z0[1] * R);
      ctx.lineTo(cx + unnorm[0] * R, cy - unnorm[1] * R);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.restore();

      // Draw the first step last so later iterates cannot hide the target hit.
      [6, 5, 4, 3, 2, 0, 1].forEach(idx => {
        const pt = traj[idx];
        const px = cx + pt[0] * R;
        const py = cy - pt[1] * R;
        ctx.fillStyle = idx === 0 ? palette.blue : idx === 1 ? palette.orange : palette.purple;
        ctx.beginPath();
        ctx.arc(px, py, idx <= 1 ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        if (idx <= 1) {
          ctx.font = '10px "SF Mono", monospace';
          ctx.fillText(`z^(${idx})`, px + 6, py - 6);
        }
      });

      ctx.fillStyle = eta > etaCrit ? palette.burgundy : palette.green;
      ctx.font = '600 10.5px "SF Mono", monospace';
      ctx.fillText(
        eta > etaCrit ? `OVERSHOOT: η=${eta.toFixed(2)} > 1/a` : `FIRST STEP η=${eta.toFixed(2)} ≤ 1/a`,
        24,
        H - 22
      );

      // Right panel: Non-monotonicity curve <g, z^(1)(eta)> vs eta
      const box = { x: 380, y: 44, w: W - 404, h: H - 94 };
      const { mapX, mapY } = drawChartFrame(ctx, box, {
        xTicks: [0, 1, 2, 3, 4, 5, 6],
        yTicks: [0.2, 0.5, 0.8, 1.0],
        xMin: 0,
        xMax: maxStep,
        yMin: 0.15,
        yMax: 1.04,
        xLabel: 'Step size η',
        yLabel: '⟨g, z^(1)⟩',
        title: `1-Step Alignment vs η (||z+ηv⊥||²=${normFactorSq.toFixed(2)})`,
      });

      ctx.strokeStyle = palette.blue;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let k = 0; k <= 120; k++) {
        const e = (k / 120) * maxStep;
        const d1 = (a0 + e * (1 - a0 * a0)) / Math.sqrt(1 + e * e * (1 - a0 * a0));
        const px = mapX(e);
        const py = mapY(d1);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Mark threshold eta = 1/a
      if (etaCrit <= maxStep) {
        ctx.strokeStyle = palette.burgundy;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(mapX(etaCrit), box.y);
        ctx.lineTo(mapX(etaCrit), box.y + box.h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = palette.burgundy;
        ctx.font = '10px "SF Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`1/a=${etaCrit.toFixed(2)}`, mapX(etaCrit) + 4, box.y + 18);
      }

      // Active point
      ctx.fillStyle = eta > etaCrit ? palette.burgundy : palette.green;
      ctx.beginPath();
      ctx.arc(mapX(eta), mapY(dots[1]), 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.textSoft;
      ctx.font = '10px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Online Nyström: ${online?.nystrom_online?.ms_per_entity || 0.0215} ms/entity`, box.x + 8, box.y + box.h - 24);
      ctx.fillText(`Benchmark T=20: ${online?.lohe_frozen_bath_curve?.['T=20']?.ms_per_entity || 0.6019} ms (${online?.vs_transductive_full_recompute_oracle?.speedup_T20_vs_recompute || 1626.6}× faster)`, box.x + 8, box.y + box.h - 10);

      if (readout) {
        readout.textContent = `a = ${a0.toFixed(2)} (1/a = ${etaCrit.toFixed(2)}) · η = ${eta.toFixed(2)} · ⟨g, z^(1)⟩ = ${dots[1].toFixed(4)} · ||z+ηv⊥||² = ${normFactorSq.toFixed(3)} · Benchmark T=20: 0.6019 ms (1,626.6× speedup)`;
      }
    }

    etaSlider?.addEventListener('input', () => {
      eta = parseFloat(etaSlider.value);
      if (etaVal) etaVal.textContent = eta.toFixed(2);
      drawRetraction();
    });
    alignSlider?.addEventListener('input', () => {
      a0 = parseFloat(alignSlider.value);
      if (alignVal) alignVal.textContent = a0.toFixed(2);
      drawRetraction();
    });
    btnMonotone?.addEventListener('click', () => {
      eta = Math.round(20 * 0.6 / a0) / 20;
      if (etaSlider) etaSlider.value = eta.toFixed(2);
      if (etaVal) etaVal.textContent = eta.toFixed(2);
      drawRetraction();
    });
    btnOvershoot?.addEventListener('click', () => {
      eta = Math.round(20 * 1.2 / a0) / 20;
      if (etaSlider) etaSlider.value = eta.toFixed(2);
      if (etaVal) etaVal.textContent = eta.toFixed(2);
      drawRetraction();
    });

    redrawOnTheme(drawRetraction);
    if (etaVal) etaVal.textContent = eta.toFixed(2);
    if (alignVal) alignVal.textContent = a0.toFixed(2);
    drawRetraction();
  }

  // -------------------------------------------------------------------------
  // Lab 4B: E6 v4 Leakage Ladder, E7b K! Symmetry Barrier & E7a Inconclusive
  // -------------------------------------------------------------------------
  const c2 = document.getElementById('canvas-e6-e7');
  if (c2) {
    const W = 680;
    const H = 340;
    const ctx = setupHiDPICanvas(c2, W, H);
    const modeSel = document.getElementById('e67-mode-select');
    const modeBtns = document.querySelectorAll('[data-e67-mode]');
    const readout2 = document.getElementById('e67-readout');

    let mode = modeSel?.value || 'e6_ladder';

    function setMode(m) {
      mode = m;
      if (modeSel) modeSel.value = m;
      modeBtns.forEach((b) => b.classList.toggle('primary', b.dataset.e67Mode === m));
    }

    function drawE67() {
      drawObservatoryBackdrop(ctx, W, H, { stars: false });

      if (mode === 'e6_ladder') {
        const lad = e6.E5_leakage_ladder;
        const e2 = e6.E2_mechanism_decomposition;
        const rows = [
          { label: 'L0 Unredacted', val: lad.Z_L0_unred_lohe_g10.mean_a, nullVal: lad.Z_L0_unred_lohe_g10.mean_b, col: palette.blue },
          { label: 'L3 Primary Lohe g=20', val: lad.Z_L3_fc_lohe_g20.mean_a, nullVal: lad.Z_L3_fc_lohe_g20.mean_b, col: palette.green },
          { label: 'L3 Nyström t=0.5', val: lad.Z_L3_fc_nystrom_t05.mean_a, nullVal: lad.Z_L3_fc_nystrom_t05.mean_b, col: palette.green },
          { label: 'Z_quant g=20 (Scope)', val: e2.primary_minus_Z_quant.mean_b, nullVal: lad.Z_L3_fc_lohe_g20.mean_b, col: palette.orange },
          { label: 'L4 Wiki-Disjoint', val: lad.Z_L4_fc_wd_lohe_g10.mean_a, nullVal: lad.Z_L4_fc_wd_lohe_g10.mean_b, col: palette.blue },
          { label: 'Z_name (Name-only)', val: lad.Z_CTRL_name_lohe_g10.mean_a, nullVal: lad.Z_CTRL_name_lohe_g10.mean_b, col: palette.purple },
          { label: 'Z_coarse_9d (9D)', val: lad.Z_CTRL_coarse_9d.mean_a, nullVal: lad.Z_CTRL_coarse_9d.mean_b, col: palette.purple },
        ];
        const box = { x: 174, y: 40, w: W - 202, h: H - 84 };
        const { mapX } = drawChartFrame(ctx, box, {
          xTicks: [0, 0.1, 0.25, 0.4, 0.5],
          yTicks: [],
          xMin: 0,
          xMax: 0.55,
          yMin: 0,
          yMax: rows.length,
          xLabel: '5-LLM Paired Steering Accuracy (n = 438 fresh pairs)',
          yLabel: '',
          title: 'E6 v4 Leakage Ladder & Answer-Class Scope (24.61% vs 2.92% Null b)',
          xFmt: (v) => `${Math.round(v * 100)}%`,
        });

        const rh = box.h / rows.length;
        rows.forEach((r, idx) => {
          const y0 = box.y + idx * rh + 4;
          const bh = Math.max(8, rh - 10);
          ctx.fillStyle = r.col;
          ctx.fillRect(box.x, y0, mapX(r.val) - box.x, bh * 0.55);
          ctx.fillStyle = palette.axisBold;
          ctx.fillRect(box.x, y0 + bh * 0.6, mapX(r.nullVal) - box.x, bh * 0.34);

          ctx.fillStyle = palette.text;
          ctx.font = '10.5px "SF Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(r.label, box.x - 8, y0 + bh * 0.52);
          ctx.textAlign = 'left';
          ctx.fillStyle = r.col;
          ctx.fillText(`${(r.val * 100).toFixed(2)}% (null ${(r.nullVal * 100).toFixed(2)}%)`, mapX(r.val) + 6, y0 + bh * 0.52);
        });

        if (readout2) {
          readout2.textContent = `E6 v4 Primary: 24.61% vs 2.92% Null (b) (+21.69 pp, p_holm=0.0002) · Scope tie: Z_quant_g20 24.84% (p=0.828) & Null (c) 24.64% vs 27.76%`;
        }
      } else if (mode === 'e7b_barrier') {
        const curves = e7.e7b_summary?.curves_vs_null_b || {};
        const order = [
          { k: 'N0_gw_zero', n: 0, lbl: 'N=0 (GW)' },
          { k: 'N4_csls_icp', n: 4, lbl: 'N=4' },
          { k: 'N8_csls_icp', n: 8, lbl: 'N=8' },
          { k: 'N16_csls_icp', n: 16, lbl: 'N=16' },
          { k: 'N32_csls_icp', n: 32, lbl: 'N=32' },
          { k: 'N64_csls_icp', n: 64, lbl: 'N=64' },
          { k: 'N128_csls_icp', n: 128, lbl: 'N=128' },
          { k: 'N256_csls_icp', n: 256, lbl: 'N=256' },
          { k: 'N512_csls_icp', n: 512, lbl: 'N=512' },
          { k: 'N900_full_900', n: 900, lbl: 'N=900' },
        ];
        const pts = order.map((o) => ({ ...o, ...curves[o.k] })).filter((x) => x.mean_a != null);

        const box = { x: 64, y: 40, w: W - 92, h: H - 90 };
        const { mapX, mapY } = drawChartFrame(ctx, box, {
          xTicks: [0, 128, 256, 512, 900],
          yTicks: [0, 0.05, 0.1, 0.15, 0.25],
          xMin: -20,
          xMax: 930,
          yMin: 0,
          yMax: 0.27,
          xLabel: 'Cross-Domain Anchors N_anchors (K = 5 domains, K! = 120 swaps)',
          yLabel: '5-LLM Steering Acc',
          title: 'E7b Symmetry Barrier: Zero-Anchor GW (3.84% vs 4.11%) Broken by Anchors',
          yFmt: (v) => `${(v * 100).toFixed(0)}%`,
        });

        ctx.strokeStyle = palette.blue;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        pts.forEach((p, i) => {
          const px = mapX(p.n);
          const py = mapY(p.mean_a);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        ctx.strokeStyle = palette.burgundy;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        pts.forEach((p, i) => {
          const px = mapX(p.n);
          const py = mapY(p.mean_b);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);

        pts.forEach((p) => {
          ctx.fillStyle = p.n === 0 ? palette.burgundy : palette.blue;
          ctx.beginPath();
          ctx.arc(mapX(p.n), mapY(p.mean_a), 4.2, 0, Math.PI * 2);
          ctx.fill();
        });

        ctx.fillStyle = palette.textSoft;
        ctx.font = '10.5px "SF Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText('N=0 GW: 3.84% vs 4.11% Null (b) (K! = 120 swap degeneracy)', box.x + 12, box.y + 18);
        ctx.fillText('N=16: +5.40 pp · N=128: +12.88 pp (65% of N=900 +19.82 pp)', box.x + 12, box.y + 34);

        if (readout2) {
          readout2.textContent = `E7b Barrier: N=0 GW 3.84% vs 4.11% (diff -0.27 pp, H-E7b.2 PASS) · H-E7b.1: FAIL (N=32 tie, p_holm=0.784) · N=16 (+5.40 pp) · N=128 (+12.88 pp) · N=900 (+19.82 pp)`;
        }
      } else {
        // E7a Conjunctive Raw Causal (Honest INCONCLUSIVE)
        const arms = e7.e7a_summary?.arms_mean || {};
        const rows = [
          { label: 'ORACLE donor hidden', val: arms.ORACLE_donor_hidden?.conj_both ?? 0.3565, col: palette.green },
          { label: 'Z_CTRL_name_g20', val: arms.Z_CTRL_name_g20?.conj_both ?? 0.0261, col: palette.orange },
          { label: 'Z_quant_joint', val: arms.Z_quant_joint?.conj_both ?? 0.0261, col: palette.orange },
          { label: 'L0_unred_g10_expl', val: arms.L0_unred_g10_expl?.conj_both ?? 0.0174, col: palette.blue },
          { label: 'Z_NULL_haar_random', val: arms.Z_NULL_haar_random?.conj_both ?? 0.0174, col: palette.axisBold },
          { label: 'PRIMARY_L3_g20', val: arms.PRIMARY_L3_g20?.conj_both ?? 0.0087, col: palette.burgundy },
        ];
        const box = { x: 174, y: 40, w: W - 202, h: H - 84 };
        const { mapX } = drawChartFrame(ctx, box, {
          xTicks: [0, 0.1, 0.2, 0.3, 0.4],
          yTicks: [],
          xMin: 0,
          xMax: 0.42,
          yMin: 0,
          yMax: rows.length,
          xLabel: 'Conjunctive Both-Hop Accuracy (n = 23 pairs, underpowered)',
          yLabel: '',
          title: 'E7a Conjunctive Raw Causal: Honest INCONCLUSIVE (0.87% vs 35.65% Oracle)',
          xFmt: (v) => `${Math.round(v * 100)}%`,
        });

        const rh = box.h / rows.length;
        rows.forEach((r, idx) => {
          const y0 = box.y + idx * rh + 6;
          const bh = Math.max(10, rh - 14);
          ctx.fillStyle = r.col;
          ctx.fillRect(box.x, y0, Math.max(2, mapX(r.val) - box.x), bh);
          ctx.fillStyle = palette.text;
          ctx.font = '10.5px "SF Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(r.label, box.x - 8, y0 + bh * 0.65);
          ctx.textAlign = 'left';
          ctx.fillStyle = r.col;
          ctx.fillText(`${(r.val * 100).toFixed(2)}%`, mapX(r.val) + 6, y0 + bh * 0.65);
        });

        if (readout2) {
          readout2.textContent = `E7a INCONCLUSIVE (0/7 Holm): PRIMARY 0.87% vs ORACLE 35.65% & Haar 1.74% (n=23, 15/23 full fallback)`;
        }
      }
    }

    modeSel?.addEventListener('change', () => {
      setMode(modeSel.value);
      drawE67();
    });
    modeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        setMode(b.dataset.e67Mode);
        drawE67();
      });
    });

    redrawOnTheme(drawE67);
    setMode(mode);
    drawE67();
  }
})();
