/* Chapter 3 Lab: E1–E5 Causal Steering & Causal Prefix C_{<t} (03-causal-steering-e1-e5.html) */

import { setupHiDPICanvas, palette } from '../common.js';
import { loadManifoldData } from './data_loader.js';
import { dot, normalizeVec, participationRatio, drawChartFrame, redrawOnTheme } from './math_linalg.js';
import { drawObservatoryBackdrop } from './orbit3d.js';

(async () => {
  const data = await loadManifoldData();
  const e15 = data.e1_e5_causal;
  const cpn = data.e7_frontier?.causal_prefix_nematic || {};

  // -------------------------------------------------------------------------
  // Lab 3A: E1-E5 Confirmatory Hypotheses (H1-H8, incl. H7 RETIRED)
  // -------------------------------------------------------------------------
  const c1 = document.getElementById('canvas-e1-e5');
  if (c1) {
    const W = 680;
    const H = 340;
    const ctx = setupHiDPICanvas(c1, W, H);
    const recipSel = document.getElementById('e15-recipient-select');
    const filterBtns = document.querySelectorAll('[data-e15-filter]');
    const readout = document.getElementById('e15-readout');

    let recip = recipSel?.value || 'pooled';
    let filter = 'all';

    const dec = e15.confirmatory_decisions;
    const st = e15.confirmatory_stats;

    function buildAllItems() {
      const h7 = st.H7_dm_detector_hub_vs_oracle_entropy || {};
      const h7Per = h7.per_recipient || {};
      const h7RecA = {};
      const h7RecB = {};
      for (const [rk, rv] of Object.entries(h7Per)) {
        h7RecA[rk] = rv?.auc_hub ?? null;
        h7RecB[rk] = rv?.auc_base ?? null;
      }
      const macroA = h7.macro_auc_hub;
      const macroB = h7.macro_auc_base;

      return [
        {
          id: 'H1',
          label: 'H1: C* vs Mean Donor',
          status: 'PASS',
          a: st.H1_centroid_vs_mean_donor.mean_a,
          b: st.H1_centroid_vs_mean_donor.mean_b,
          recA: st.H1_centroid_vs_mean_donor.per_recipient_a,
          recB: st.H1_centroid_vs_mean_donor.per_recipient_b,
          note: `Holm p=${dec.H1.holm_p.toFixed(4)} (+11.61 pp)`,
        },
        {
          id: 'H2',
          label: 'H2: DM Donor-Mismatch',
          status: 'PASS',
          a: st.H2_dm_centroid_vs_mean_donor.mean_a,
          b: st.H2_dm_centroid_vs_mean_donor.mean_b,
          recA: st.H2_dm_centroid_vs_mean_donor.per_recipient_a,
          recB: st.H2_dm_centroid_vs_mean_donor.per_recipient_b,
          note: `Holm p=${dec.H2.holm_p.toFixed(4)} (+5.51 pp)`,
        },
        {
          id: 'H3',
          label: 'H3: O(M) Hub vs Direct',
          status: 'PASS',
          a: st.H3_hub_vs_direct_noninferiority.mean_a,
          b: st.H3_hub_vs_direct_noninferiority.mean_b,
          recA: st.H3_hub_vs_direct_noninferiority.per_recipient_a,
          recB: st.H3_hub_vs_direct_noninferiority.per_recipient_b,
          note: `100% median retention`,
        },
        {
          id: 'H4',
          label: 'H4: LORFO OOD vs Null',
          status: 'PASS',
          a: st.H4_lorfo_vs_shuffled.mean_a,
          b: st.H4_lorfo_vs_shuffled.mean_b,
          recA: st.H4_lorfo_vs_shuffled.per_recipient_a,
          recB: st.H4_lorfo_vs_shuffled.per_recipient_b,
          note: `79.8% retention (+38.38 pp)`,
        },
        {
          id: 'H5',
          label: 'H5: D* vs Max-Rank LORFO',
          status: 'TIE',
          a: st.H5_lorfo_dstar_vs_maxrank.mean_a,
          b: st.H5_lorfo_dstar_vs_maxrank.mean_b,
          recA: st.H5_lorfo_dstar_vs_maxrank.per_recipient_a,
          recB: st.H5_lorfo_dstar_vs_maxrank.per_recipient_b,
          note: `p_holm=0.2192 (TIE)`,
        },
        {
          id: 'H6a',
          label: 'H6a: Subject vs Shuffled',
          status: 'PASS',
          a: st.H6a_emb_subject_vs_shuffled.mean_a,
          b: st.H6a_emb_subject_vs_shuffled.mean_b,
          recA: st.H6a_emb_subject_vs_shuffled.per_recipient_a,
          recB: st.H6a_emb_subject_vs_shuffled.per_recipient_b,
          note: `+36.54 pp`,
        },
        {
          id: 'H6b',
          label: 'H6b: Context vs Shuffled',
          status: 'PASS',
          a: st.H6b_emb_context_vs_shuffled.mean_a,
          b: st.H6b_emb_context_vs_shuffled.mean_b,
          recA: st.H6b_emb_context_vs_shuffled.per_recipient_a,
          recB: st.H6b_emb_context_vs_shuffled.per_recipient_b,
          note: `+38.27 pp`,
        },
        {
          id: 'H7',
          label: 'H7: DM Detector vs Oracle AUC',
          status: 'RETIRED',
          a: macroA,
          b: macroB,
          recA: h7RecA,
          recB: h7RecB,
          note: `RETIRED (${(macroA ?? 0).toFixed(4)} vs ${(macroB ?? 0).toFixed(4)})`,
        },
        {
          id: 'H8',
          label: 'H8: CSLS-ICP vs Raw',
          status: 'PASS',
          a: st.H8_csls_icp_vs_raw128.mean_a,
          b: st.H8_csls_icp_vs_raw128.mean_b,
          recA: st.H8_csls_icp_vs_raw128.per_recipient_a,
          recB: st.H8_csls_icp_vs_raw128.per_recipient_b,
          note: `+2.74 pp`,
        },
      ];
    }

    function getItems() {
      const items = buildAllItems();
      if (filter === 'passed') return items.filter((x) => x.status === 'PASS');
      if (filter === 'honest') return items.filter((x) => x.status !== 'PASS');
      return items;
    }

    function setFilter(f) {
      filter = f;
      filterBtns.forEach((b) => b.classList.toggle('primary', b.dataset.e15Filter === f));
    }

    function resolveRecipPair(it) {
      if (recip === 'pooled' || !it.recA || !it.recB) {
        return { valA: it.a, valB: it.b, isNull: it.a == null || it.b == null };
      }
      const hasA = Object.prototype.hasOwnProperty.call(it.recA, recip);
      const hasB = Object.prototype.hasOwnProperty.call(it.recB, recip);
      const valA = hasA ? it.recA[recip] : it.a;
      const valB = hasB ? it.recB[recip] : it.b;
      if (valA == null || valB == null) {
        return { valA: null, valB: null, isNull: true };
      }
      return { valA, valB, isNull: false };
    }

    function drawE15() {
      drawObservatoryBackdrop(ctx, W, H, { stars: false });

      const allItems = buildAllItems();
      const items = getItems();
      const box = { x: 184, y: 40, w: W - 210, h: H - 84 };
      const { mapX } = drawChartFrame(ctx, box, {
        xTicks: [0, 0.25, 0.5, 0.75, 0.9],
        yTicks: [],
        xMin: 0,
        xMax: 0.95,
        yMin: 0,
        yMax: items.length,
        xLabel: 'Paired Accuracy / AUC Score',
        yLabel: '',
        title: `E1–E5 Confirmatory Hypotheses (${recip === 'pooled' ? '5-LLM Pooled' : recip})`,
        xFmt: (v) => `${Math.round(v * 100)}%`,
      });

      const rowH = box.h / Math.max(1, items.length);
      items.forEach((it, idx) => {
        const y0 = box.y + idx * rowH + 4;
        const bh = Math.max(7, rowH - 10);
        const { valA, valB, isNull } = resolveRecipPair(it);

        const colA = it.status === 'RETIRED' ? palette.burgundy : it.status === 'TIE' ? palette.orange : palette.green;

        ctx.fillStyle = palette.text;
        ctx.font = '10.5px "SF Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(it.label, box.x - 8, y0 + bh * 0.52);

        if (isNull) {
          ctx.textAlign = 'left';
          ctx.fillStyle = colA;
          ctx.fillText(
            `N/A (all-DM, macro ${(it.a * 100).toFixed(2)}% vs ${(it.b * 100).toFixed(2)}%, ${it.status})`,
            box.x + 6,
            y0 + bh * 0.52
          );
          return;
        }

        ctx.fillStyle = colA;
        ctx.fillRect(box.x, y0, Math.max(2, mapX(valA) - box.x), bh * 0.52);

        ctx.fillStyle = palette.axisBold;
        ctx.fillRect(box.x, y0 + bh * 0.58, Math.max(2, mapX(valB) - box.x), bh * 0.36);

        ctx.textAlign = 'left';
        ctx.fillStyle = colA;
        ctx.fillText(
          `${(valA * 100).toFixed(2)}% vs ${(valB * 100).toFixed(2)}% (${it.status})`,
          Math.max(mapX(valA), mapX(valB)) + 6,
          y0 + bh * 0.52
        );
      });

      if (readout) {
        const byId = Object.fromEntries(allItems.map((x) => [x.id, x]));
        const h1Pair = resolveRecipPair(byId.H1);
        const h5Pair = resolveRecipPair(byId.H5);
        const h7Pair = resolveRecipPair(byId.H7);
        const h7Str = h7Pair.isNull
          ? `N/A (all-DM; macro ${(byId.H7.a * 100).toFixed(2)}% vs ${(byId.H7.b * 100).toFixed(2)}%)`
          : `AUC ${h7Pair.valA.toFixed(4)} vs ${h7Pair.valB.toFixed(4)}`;

        if (filter === 'honest') {
          readout.textContent = `View: ${recip} (honest) · H5 ${(h5Pair.valA * 100).toFixed(2)}% vs ${(h5Pair.valB * 100).toFixed(2)}% (TIE p=0.2192) · H7 RETIRED ${h7Str}`;
        } else {
          readout.textContent = `View: ${recip} (${filter}) · H1 ${(h1Pair.valA * 100).toFixed(2)}% vs ${(h1Pair.valB * 100).toFixed(2)}% · H5 TIE p=0.2192 · H7 RETIRED ${h7Str}`;
        }
      }
    }

    recipSel?.addEventListener('change', () => {
      recip = recipSel.value;
      drawE15();
    });
    filterBtns.forEach((b) => {
      b.addEventListener('click', () => {
        setFilter(b.dataset.e15Filter);
        drawE15();
      });
    });

    redrawOnTheme(drawE15);
    setFilter(filter);
    drawE15();
  }

  // -------------------------------------------------------------------------
  // Lab 3B: Causal Prefix C_{<t} Anti-Collapse Simulator (6.9% -> 90.8%)
  // -------------------------------------------------------------------------
  const c2 = document.getElementById('canvas-causal-prefix');
  if (c2) {
    const W = 680;
    const H = 330;
    const ctx = setupHiDPICanvas(c2, W, H);
    const gammaSlider = document.getElementById('cp-gamma-slider');
    const gammaVal = document.getElementById('cp-gamma-val');
    const depthSlider = document.getElementById('cp-depth-slider');
    const depthVal = document.getElementById('cp-depth-val');
    const btnZero = document.getElementById('cp-zero-btn');
    const btnHigh = document.getElementById('cp-high-btn');
    const readout2 = document.getElementById('cp-readout');

    let gamma = parseFloat(gammaSlider?.value || '4.0');
    let depth = parseInt(depthSlider?.value || '16', 10);

    function simulateCausalPrefix(S, gam) {
      const D = 8;
      // Deterministic orthonormal-ish input keys
      const tokens = [];
      const prCurve = [];
      // Running causal prefix matrix C_{<t} (D x D) and mean zbar_{<t}
      const C = Array.from({ length: D }, () => new Float64Array(D));
      const zbar = new Float64Array(D);

      for (let t = 0; t < S; t++) {
        // Distinct incoming key-value phase pattern
        const v0 = Array.from({ length: D }, (_, d) =>
          Math.cos((t + 1) * (d + 1) * 0.73) + 0.35 * Math.sin((t + 2) * (d + 3) * 0.41)
        );
        let z = normalizeVec(v0);

        // Strict causal update: ONLY reads C_{<t} and zbar_{<t} (never s >= t -> 0.0e+00 leak)
        if (t > 0) {
          for (let step = 0; step < 26; step++) {
            const Cz = new Float64Array(D);
            for (let a = 0; a < D; a++) {
              let acc = 0;
              for (let b = 0; b < D; b++) acc += C[a][b] * z[b];
              Cz[a] = acc;
            }
            const gEff = gam * 0.65;
            const raw = z.map((val, a) => (v0[a] * 0.03) + zbar[a] * 0.97 - gEff * (Cz[a] / t));
            const rDotZ = dot(raw, z);
            const tang = raw.map((rv, a) => rv - rDotZ * z[a]);
            z = normalizeVec(z.map((zv, a) => zv + 0.22 * tang[a]));
          }
        }

        tokens.push(z);
        for (let a = 0; a < D; a++) {
          zbar[a] = (zbar[a] * t + z[a]) / (t + 1);
          for (let b = 0; b < D; b++) {
            C[a][b] += z[a] * z[b];
          }
        }
        prCurve.push(participationRatio(tokens));
      }

      return { tokens, prCurve };
    }

    function drawCP() {
      drawObservatoryBackdrop(ctx, W, H, { stars: false });

      const sim = simulateCausalPrefix(depth, gamma);
      const zeroSim = simulateCausalPrefix(depth, 0.0);

      // Left panel: Live PR(Z_{<t}) trajectory along causal sequence t = 1..S
      const boxL = { x: 56, y: 42, w: 280, h: H - 92 };
      const { mapX: mxL, mapY: myL } = drawChartFrame(ctx, boxL, {
        xTicks: [...new Set([1, Math.max(2, Math.round(depth / 2)), depth])],
        yTicks: [1, 3, 5, 7],
        xMin: 1,
        xMax: Math.max(2, depth),
        yMin: 0.8,
        yMax: 8.2,
        xLabel: 'Causal Prefix Step t ≤ S',
        yLabel: 'PR after t keys',
        title: `Simulated prefix PR (γ=${gamma.toFixed(1)})`,
      });

      const plotCurve = (arr, col, dashed = false) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        if (dashed) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        arr.forEach((v, i) => {
          const px = mxL(i + 1);
          const py = myL(v);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      };

      plotCurve(zeroSim.prCurve, palette.burgundy, true);
      plotCurve(sim.prCurve, palette.green, false);

      ctx.font = '10px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = palette.green;
      ctx.fillText(`— Active γ=${gamma.toFixed(1)} (PR=${sim.prCurve[sim.prCurve.length - 1].toFixed(2)})`, boxL.x + 8, boxL.y + 16);
      ctx.fillStyle = palette.burgundy;
      ctx.fillText(`-- γ=0.0 Collapse (PR=${zeroSim.prCurve[zeroSim.prCurve.length - 1].toFixed(2)})`, boxL.x + 8, boxL.y + 30);

      // Right panel: Empirical MQAR Binding Preservation from e7_frontier
      const mqar = cpn.zero_nn_mqar_binding_preservation || {};
      const pts = Object.entries(mqar)
        .map(([k, v]) => ({ g: parseFloat(k.replace('gamma=', '')), ...v }))
        .sort((a, b) => a.g - b.g);

      const boxR = { x: 394, y: 42, w: W - 418, h: H - 92 };
      const { mapX: mxR, mapY: myR } = drawChartFrame(ctx, boxR, {
        xTicks: [0, 2, 4, 8],
        yTicks: [0, 0.25, 0.5, 0.75, 1.0],
        xMin: 0,
        xMax: 8.4,
        yMin: 0,
        yMax: 1.02,
        xLabel: 'Nematic Strength γ_nem',
        yLabel: 'MQAR Top-1 (S=16)',
        title: 'MQAR Binding (e7_frontier, 0.0e+00 leak)',
        yFmt: (v) => `${Math.round(v * 100)}%`,
      });

      if (pts.length > 0) {
        ctx.strokeStyle = palette.orange;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        pts.forEach((p, i) => {
          const px = mxR(p.g);
          const py = myR(p.mqar_top1_acc_S16);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        pts.forEach((p) => {
          ctx.fillStyle = palette.orange;
          ctx.beginPath();
          ctx.arc(mxR(p.g), myR(p.mqar_top1_acc_S16), 4, 0, Math.PI * 2);
          ctx.fill();
        });

        // Vertical cursor for current gamma
        ctx.strokeStyle = palette.blue;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(mxR(gamma), boxR.y);
        ctx.lineTo(mxR(gamma), boxR.y + boxR.h);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = palette.textSoft;
        ctx.font = '10px "SF Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText('γ=0.0 → 6.9% (PR 2.44)', boxR.x + boxR.w - 6, boxR.y + boxR.h - 22);
        ctx.fillText('γ=8.0 → 90.8% (PR 22.65)', boxR.x + boxR.w - 6, boxR.y + boxR.h - 8);
      }

      if (readout2) {
        const finalPr = sim.prCurve[sim.prCurve.length - 1];
        readout2.textContent = `γ_nem = ${gamma.toFixed(1)} · S = ${depth} · live prefix PR = ${finalPr.toFixed(2)} · MQAR benchmark: 6.9% (γ=0) → 90.8% (γ=8) · recorded leak = 0.0e+00`;
      }
    }

    gammaSlider?.addEventListener('input', () => {
      gamma = parseFloat(gammaSlider.value);
      if (gammaVal) gammaVal.textContent = gamma.toFixed(1);
      drawCP();
    });
    depthSlider?.addEventListener('input', () => {
      depth = parseInt(depthSlider.value, 10);
      if (depthVal) depthVal.textContent = String(depth);
      drawCP();
    });
    btnZero?.addEventListener('click', () => {
      gamma = 0.0;
      if (gammaSlider) gammaSlider.value = '0.0';
      if (gammaVal) gammaVal.textContent = '0.0';
      drawCP();
    });
    btnHigh?.addEventListener('click', () => {
      gamma = 8.0;
      if (gammaSlider) gammaSlider.value = '8.0';
      if (gammaVal) gammaVal.textContent = '8.0';
      drawCP();
    });

    redrawOnTheme(drawCP);
    if (gammaVal) gammaVal.textContent = gamma.toFixed(1);
    if (depthVal) depthVal.textContent = String(depth);
    drawCP();
  }
})();
