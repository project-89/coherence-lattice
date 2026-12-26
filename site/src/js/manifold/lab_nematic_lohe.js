/* Chapter 2 Lab: 3D Three-Way Nematic Lohe Equivalence & Pareto Collapse (02-nematic-lohe-equivalence.html) */

import { setupHiDPICanvas, palette } from '../common.js';
import { loadManifoldData } from './data_loader.js';
import { dot, normalizeVec, participationRatio, drawChartFrame, redrawOnTheme } from './math_linalg.js';
import {
  makeCamera,
  attachCameraControls,
  projectVec3,
  drawSphereWireframe,
  obsColors,
  drawObservatoryBackdrop,
  drawGlassPanel,
  drawGlowOrb,
  drawLuminousFilament,
} from './orbit3d.js';

(async () => {
  const data = await loadManifoldData();
  const pareto = data.e7_frontier?.pareto_collapse || {};

  // -------------------------------------------------------------------------
  // Lab 2A: Live 3D Orbitable N-Bead S^2 Nematic Lohe Simulator & InfoNCE Identity
  // -------------------------------------------------------------------------
  const c1 = document.getElementById('canvas-nematic-sim');
  if (c1) {
    const W = 680;
    const H = 360;
    const ctx = setupHiDPICanvas(c1, W, H);
    const gammaSlider = document.getElementById('nem-gamma-slider');
    const gammaVal = document.getElementById('nem-gamma-val');
    const betaSlider = document.getElementById('nem-beta-slider');
    const betaVal = document.getElementById('nem-beta-val');
    const btnCollapse = document.getElementById('nem-collapse-btn');
    const btnSpread = document.getElementById('nem-spread-btn');
    const btnStep = document.getElementById('nem-step-btn');
    const btnReset = document.getElementById('nem-reset-btn');
    const readout = document.getElementById('nem-sim-readout');

    const N = 24;
    const nClusters = 4;
    let gamma = parseFloat(gammaSlider?.value || '4.0');
    let beta = parseFloat(betaSlider?.value || '1.0');
    let beads = [];
    let clusterIds = [];
    const camera = makeCamera({ yaw: 0.55, pitch: -0.34, distance: 3.6, focalLength: 345 });

    // Seeded deterministic PRNG so initial state and resets are crisp & reproducible
    let rngState = 137036;
    function rand() {
      rngState = (rngState * 1664525 + 1013904223) >>> 0;
      return rngState / 4294967296;
    }

    function initBeads(seedOffset = 0) {
      rngState = 137036 + seedOffset * 7919;
      beads = [];
      clusterIds = [];
      const centers = [
        normalizeVec([1, 0.4, 0.2]),
        normalizeVec([0.2, 1, 0.3]),
        normalizeVec([-0.3, 0.2, 1]),
        normalizeVec([0.4, -0.7, 0.5]),
      ];
      for (let i = 0; i < N; i++) {
        const cid = i % nClusters;
        const c = centers[cid];
        const z = normalizeVec([
          c[0] + (rand() - 0.5) * 0.55,
          c[1] + (rand() - 0.5) * 0.55,
          c[2] + (rand() - 0.5) * 0.55,
        ]);
        beads.push(z);
        clusterIds.push(cid);
      }
    }

    function integrate(steps = 25, dt = 0.08) {
      for (let s = 0; s < steps; s++) {
        const C = [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ];
        const zbar = [0, 0, 0];
        for (let j = 0; j < N; j++) {
          const z = beads[j];
          for (let a = 0; a < 3; a++) {
            zbar[a] += z[a] / N;
            for (let b = 0; b < 3; b++) {
              C[a][b] += (z[a] * z[b]) / N;
            }
          }
        }

        const next = [];
        for (let i = 0; i < N; i++) {
          const zi = beads[i];
          const cid = clusterIds[i];
          const force = [0, 0, 0];
          const clusSize = N / nClusters;
          for (let j = 0; j < N; j++) {
            const w = clusterIds[j] === cid ? 0.55 / clusSize : 0.45 / N;
            force[0] += w * beads[j][0];
            force[1] += w * beads[j][1];
            force[2] += w * beads[j][2];
          }
          const Cz = [
            C[0][0] * zi[0] + C[0][1] * zi[1] + C[0][2] * zi[2],
            C[1][0] * zi[0] + C[1][1] * zi[1] + C[1][2] * zi[2],
            C[2][0] * zi[0] + C[2][1] * zi[1] + C[2][2] * zi[2],
          ];
          const gEff = gamma * 0.25;
          const raw = [
            force[0] - gEff * Cz[0] - 0.1 * gEff * zbar[0],
            force[1] - gEff * Cz[1] - 0.1 * gEff * zbar[1],
            force[2] - gEff * Cz[2] - 0.1 * gEff * zbar[2],
          ];
          const rDotZ = dot(raw, zi);
          const tang = [
            raw[0] - rDotZ * zi[0],
            raw[1] - rDotZ * zi[1],
            raw[2] - rDotZ * zi[2],
          ];
          next.push(
            normalizeVec([
              zi[0] + dt * tang[0],
              zi[1] + dt * tang[1],
              zi[2] + dt * tang[2],
            ])
          );
        }
        beads = next;
      }
    }

    function computeIdentityMetrics() {
      let lhsSum = 0;
      let unifSum = 0;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const c = dot(beads[i], beads[j]);
          lhsSum += 1 + beta * c + 0.5 * beta * beta * c * c;
          const dist2 = Math.max(0, 2 - 2 * c);
          unifSum += Math.exp(-2 * dist2);
        }
      }
      const lhs = lhsSum / (N * N);

      const zbar = [0, 0, 0];
      const C = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (let i = 0; i < N; i++) {
        const z = beads[i];
        for (let a = 0; a < 3; a++) {
          zbar[a] += z[a] / N;
          for (let b = 0; b < 3; b++) {
            C[a][b] += (z[a] * z[b]) / N;
          }
        }
      }
      const zbarNorm2 = dot(zbar, zbar);
      let cFrob2 = 0;
      for (let a = 0; a < 3; a++) {
        for (let b = 0; b < 3; b++) {
          cFrob2 += C[a][b] * C[a][b];
        }
      }
      const rhs = 1 + beta * zbarNorm2 + 0.5 * beta * beta * cFrob2;
      const absErr = Math.abs(lhs - rhs);
      const pr = participationRatio(beads);
      const uniformity = Math.log(Math.max(1e-12, unifSum / (N * N)));
      return { lhs, rhs, absErr, pr, uniformity, zbarNorm: Math.sqrt(zbarNorm2) };
    }

    function drawSim() {
      const obs = obsColors();
      const sx = 175;
      const sy = 182;
      const sphScale = 1.24;
      drawObservatoryBackdrop(ctx, W, H, { cx: sx, cy: sy });

      drawGlassPanel(ctx, 14, 14, 326, H - 28, { radius: 12, accentColor: obs.borderGlow });

      ctx.fillStyle = obs.text;
      ctx.font = '600 11px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`S² Nematic Lohe (N=${N}, γ=${gamma.toFixed(1)}) · Drag 3D`, 22, 34);

      drawSphereWireframe(ctx, camera, sx, sy, sphScale, 1.0, {
        rimColor: obs.rim,
        gridColor: obs.grid,
        latitudesDeg: [-45, 0, 45],
        longitudes: 6,
      });

      const origin = projectVec3([0, 0, 0], camera, sx, sy, sphScale);
      const clusColors = [obs.cyan, obs.emerald, obs.gold, obs.violet];
      const pts = beads.map((b, i) => ({
        p: projectVec3(b, camera, sx, sy, sphScale),
        cid: clusterIds[i],
      })).sort((a, b) => a.p.z - b.p.z);

      // Luminous intra-cluster filaments on the sphere
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          if (clusterIds[i] !== clusterIds[j]) continue;
          const p1 = projectVec3(beads[i], camera, sx, sy, sphScale);
          const p2 = projectVec3(beads[j], camera, sx, sy, sphScale);
          const col = clusColors[clusterIds[i]];
          const zAvg = 0.5 * (p1.z + p2.z);
          drawLuminousFilament(ctx, p1.x, p1.y, p2.x, p2.y, col, col, {
            width: 0.9,
            alpha: 0.14 + 0.24 * Math.max(0, (zAvg + 1) / 2),
          });
        }
      }

      // Depth-sorted luminous radial filaments & phase orbs
      for (const item of pts) {
        const col = clusColors[item.cid];
        const alpha = 0.42 + 0.58 * Math.max(0, Math.min(1, (item.p.z + 1) / 2));
        drawLuminousFilament(ctx, origin.x, origin.y, item.p.x, item.p.y, obs.violet, col, {
          width: 1.25,
          alpha: alpha * 0.65,
        });
        drawGlowOrb(ctx, item.p.x, item.p.y, 4.4 + item.p.z * 1.4, col, {
          alpha,
          glowScale: 2.8,
        });
      }

      // Right panel: Frosted Obsidian-Glass Algebraic Identity & Collapse Metrics
      const rx = 358;
      const ry = 14;
      const rw = W - rx - 14;
      const rh = H - 28;
      drawGlassPanel(ctx, rx, ry, rw, rh, { radius: 12, accentColor: obs.border });

      const m = computeIdentityMetrics();

      ctx.fillStyle = obs.text;
      ctx.font = '600 12px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Live Float64 Identity Check', rx + 16, ry + 26);

      ctx.fillStyle = obs.textSoft;
      ctx.font = '11px "SF Mono", monospace';
      ctx.fillText(`β = ${beta.toFixed(2)}   PR(Z) = ${m.pr.toFixed(2)} / 3.00`, rx + 16, ry + 48);
      ctx.fillText(`||z̄|| = ${m.zbarNorm.toFixed(3)}   Uniformity = ${m.uniformity.toFixed(2)}`, rx + 16, ry + 66);

      // PR gauge bar
      const barX = rx + 16;
      const barY = ry + 84;
      const barW = rw - 32;
      drawGlassPanel(ctx, barX, barY, barW, 18, { radius: 4, accentColor: obs.border });
      ctx.fillStyle = m.pr < 1.1 ? obs.crimson : obs.emerald;
      ctx.globalAlpha = 0.82;
      ctx.fillRect(barX, barY, Math.max(8, (m.pr / 3) * barW), 18);
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = obs.dark ? '#f3f5f9' : '#1e2430';
      ctx.font = '600 10px "SF Mono", monospace';
      ctx.fillText(
        `Effective axes: ${m.pr.toFixed(2)} of 3`,
        barX + 6,
        barY + 13
      );

      // LHS vs RHS identity box
      const iy = ry + 118;
      drawGlassPanel(ctx, barX, iy, barW, 138, { radius: 8, accentColor: obs.borderGlow });

      ctx.fillStyle = obs.cyan;
      ctx.font = '10.5px "SF Mono", monospace';
      ctx.fillText(`LHS (pairwise InfoNCE²): ${m.lhs.toFixed(9)}`, barX + 10, iy + 22);
      ctx.fillStyle = obs.gold;
      ctx.fillText(`RHS (1+β||z̄||²+0.5β²||C||²): ${m.rhs.toFixed(9)}`, barX + 10, iy + 44);
      ctx.fillStyle = obs.emerald;
      ctx.font = '700 11px "SF Mono", monospace';
      ctx.fillText(`|LHS − RHS| = ${m.absErr.toExponential(2)}`, barX + 10, iy + 72);
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText('(Float64 roundoff; analytic = 0)', barX + 10, iy + 90);
      ctx.fillStyle = obs.textFaint;
      ctx.font = '10.5px Georgia, serif';
      ctx.fillText('Exact identity for all Z ∈ (S^(D−1))^N', barX + 10, iy + 118);

      ctx.fillStyle = obs.textSoft;
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText('Reported benchmark: CKA = 0.9991 (empirical; external receipt)', rx + 16, ry + rh - 20);

      if (readout) {
        readout.textContent = `γ_nem = ${gamma.toFixed(1)} · PR(Z) = ${m.pr.toFixed(2)} · |LHS − RHS| = ${m.absErr.toExponential(2)} (Float64 O(N²) summation roundoff; analytic identity = 0)`;
      }
    }

    let seed = 0;
    function updateGamma(val) {
      gamma = val;
      if (gammaSlider) gammaSlider.value = val.toFixed(1);
      if (gammaVal) gammaVal.textContent = val.toFixed(1);
      initBeads(seed);
      integrate(90, 0.12);
      drawSim();
    }

    attachCameraControls(c1, camera, { onChange: drawSim });

    gammaSlider?.addEventListener('input', () => updateGamma(parseFloat(gammaSlider.value)));
    betaSlider?.addEventListener('input', () => {
      beta = parseFloat(betaSlider.value);
      if (betaVal) betaVal.textContent = beta.toFixed(2);
      drawSim();
    });
    btnCollapse?.addEventListener('click', () => updateGamma(0.0));
    btnSpread?.addEventListener('click', () => updateGamma(8.0));
    btnStep?.addEventListener('click', () => {
      integrate(25, 0.10);
      camera.yaw += 0.22;
      drawSim();
    });
    btnReset?.addEventListener('click', () => {
      initBeads(++seed);
      integrate(90, 0.12);
      camera.yaw = 0.55;
      camera.pitch = -0.34;
      drawSim();
    });

    redrawOnTheme(drawSim);
    initBeads(0);
    integrate(90, 0.12);
    if (gammaVal) gammaVal.textContent = gamma.toFixed(1);
    if (betaVal) betaVal.textContent = beta.toFixed(2);
    drawSim();
  }

  // -------------------------------------------------------------------------
  // Lab 2B: Pareto Collapse Curve (Nematic Lohe vs Nyström vs Boltzmann-Lohe)
  // -------------------------------------------------------------------------
  const c2 = document.getElementById('canvas-nematic-pareto');
  if (c2) {
    const W = 680;
    const H = 330;
    const ctx = setupHiDPICanvas(c2, W, H);
    const metricSel = document.getElementById('pareto-metric-select');
    const familyBtns = document.querySelectorAll('[data-pareto-family]');
    const readout2 = document.getElementById('pareto-readout');

    let metric = metricSel?.value || 'mean_5llm_top10';
    let focusFamily = 'all';

    function setFamily(f) {
      focusFamily = f;
      familyBtns.forEach((b) => b.classList.toggle('primary', b.dataset.paretoFamily === f));
    }

    function drawPareto() {
      const obs = obsColors();
      drawObservatoryBackdrop(ctx, W, H, { stars: false });

      const box = { x: 64, y: 60, w: W - 92, h: H - 108 };
      const yConfigs = {
        mean_5llm_top10: { yMin: 0.15, yMax: 1.08, ticks: [0.2, 0.4, 0.6, 0.8, 1.0], label: '5-LLM Mean Top-10', fmt: (v) => `${Math.round(v * 100)}%` },
        mean_5llm_mrr: { yMin: 0.05, yMax: 0.90, ticks: [0.1, 0.3, 0.5, 0.7, 0.85], label: '5-LLM Mean MRR', fmt: (v) => v.toFixed(2) },
        mean_5llm_cos: { yMin: 0.12, yMax: 0.55, ticks: [0.15, 0.25, 0.35, 0.45], label: '5-LLM Mean Cosine', fmt: (v) => v.toFixed(2) },
        uniformity_t2: { yMin: -4.1, yMax: -2.1, ticks: [-4.0, -3.5, -3.0, -2.5], label: 'Wang-Isola Uniformity (lower = spread)', fmt: (v) => v.toFixed(1) },
      };
      const yc = yConfigs[metric] || yConfigs.mean_5llm_top10;

      const { mapX, mapY } = drawChartFrame(ctx, box, {
        xTicks: [0, 50, 100, 150, 220],
        yTicks: yc.ticks,
        xMin: 0,
        xMax: 230,
        yMin: yc.yMin,
        yMax: yc.yMax,
        xLabel: 'Participation Ratio (PR_train)',
        yLabel: yc.label,
        title: '',
        yFmt: yc.fmt,
      });

      ctx.fillStyle = obs.text;
      ctx.font = '600 12px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`Anti-Collapse Pareto Frontier (${yc.label})`, box.x, 12);

      const families = [
        { key: 'nematic', prefix: 'nematic_lohe_', color: obs.gold, short: 'Nematic Lohe' },
        { key: 'nystrom', prefix: 'nystrom_', color: obs.cyan, short: 'Nyström' },
        { key: 'boltzmann', prefix: 'boltzmann_lohe_', color: obs.emerald, short: 'Boltzmann-Lohe' },
      ];

      ctx.font = '10.5px "SF Mono", monospace';
      ctx.textBaseline = 'top';
      let lx = box.x;
      families.forEach((fam) => {
        ctx.fillStyle = fam.color;
        const txt = `● ${fam.short}`;
        ctx.fillText(txt, lx, 34);
        lx += ctx.measureText(txt).width + 18;
      });

      const ref = pareto.reference_LLM_to_LLM_20pairs;
      if (ref && ref[metric] != null) {
        const refY = mapY(ref[metric]);
        ctx.strokeStyle = obs.violet;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(box.x, refY);
        ctx.lineTo(box.x + box.w, refY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = obs.violet;
        ctx.font = '600 10px "SF Mono", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`Pairwise reference: ${yc.fmt(ref[metric])}`, box.x + box.w - 6, refY - 5);
      }

      for (const fam of families) {
        const pts = Object.entries(pareto)
          .filter(([k]) => k.startsWith(fam.prefix))
          .map(([k, v]) => ({ key: k, ...v }))
          .sort((a, b) => a.PR_train - b.PR_train);
        const active = focusFamily === 'all' || focusFamily === fam.key;
        ctx.save();
        if (obs.dark && active) ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = active ? 1.0 : 0.2;
        ctx.strokeStyle = fam.color;
        ctx.lineWidth = active ? 2.5 : 1.4;
        ctx.beginPath();
        pts.forEach((p, i) => {
          const px = mapX(p.PR_train);
          const py = mapY(p[metric]);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.restore();
        pts.forEach((p) => {
          drawGlowOrb(ctx, mapX(p.PR_train), mapY(p[metric]), active ? 4.2 : 3.0, fam.color, {
            alpha: active ? 1.0 : 0.25,
            glowScale: 2.2,
          });
        });
      }

      if (readout2) {
        const comparisons = families.filter(fam => focusFamily === 'all' || focusFamily === fam.key)
          .map(fam => {
            const values = Object.entries(pareto)
              .filter(([k, row]) => k.startsWith(fam.prefix) && Number.isFinite(row[metric]))
              .map(([, row]) => row[metric]);
            return values.length ? `${fam.short} ${yc.fmt(Math.min(...values))} to ${yc.fmt(Math.max(...values))}` : '';
          });
        if (ref?.[metric] != null) comparisons.push(`model-pair reference ${yc.fmt(ref[metric])}`);
        readout2.textContent = `${yc.label} · ${comparisons.filter(Boolean).join(' · ')}`;
      }
    }

    metricSel?.addEventListener('change', () => {
      metric = metricSel.value;
      drawPareto();
    });
    familyBtns.forEach((b) => {
      b.addEventListener('click', () => {
        setFamily(b.dataset.paretoFamily);
        drawPareto();
      });
    });

    redrawOnTheme(drawPareto);
    setFamily(focusFamily);
    drawPareto();
  }
})();
