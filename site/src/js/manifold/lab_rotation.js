/* Chapter 1 Lab: 3D Platonic Rotation & Closed-Form Orthogonal Procrustes (01-platonic-rotation.html) */

import { setupHiDPICanvas, palette } from '../common.js';
import { loadManifoldData } from './data_loader.js';
import { dot, norm, drawChartFrame, redrawOnTheme } from './math_linalg.js';
import {
  makeCamera,
  attachCameraControls,
  projectVec3,
  drawSphereWireframe,
  matVec3,
  makeRotationMatrix3D,
  orthogonalProcrustes3D,
  interpolateOrthogonal3D,
  resolveClouds3D,
  obsColors,
  drawObservatoryBackdrop,
  drawGlassPanel,
  drawGlowOrb,
  drawLuminousFilament,
} from './orbit3d.js';

(async () => {
  const data = await loadManifoldData();
  const rotReal = data.rotation_real;
  const plat = data.platonic_rotation;

  // -------------------------------------------------------------------------
  // Lab 1A: Interactive 3D Orthogonal Procrustes SVD on Gemini vs OpenAI
  // -------------------------------------------------------------------------
  const c1 = document.getElementById('canvas-rot-procrustes');
  if (c1) {
    const W = 680;
    const H = 380;
    const ctx = setupHiDPICanvas(c1, W, H);
    const interpSlider = document.getElementById('rot-angle-slider');
    const interpVal = document.getElementById('rot-angle-val');
    const domainSelect = document.getElementById('rot-domain-select');
    const btnSolve = document.getElementById('rot-solve-btn');
    const btnScramble = document.getElementById('rot-scramble-btn');
    const readout = document.getElementById('rot-procrustes-readout');

    const { A3, B3, source: cloudSource } = resolveClouds3D(rotReal);
    const camera = makeCamera({ yaw: 0.52, pitch: -0.32, distance: 4.1, focalLength: 390 });

    const SCRAMBLES = [
      [1.45, 0.92, -0.78],
      [-1.18, 1.05, 1.32],
      [2.10, -0.84, 0.65],
      [-0.72, -1.15, 1.88],
    ];
    let scrambleIdx = 0;
    let interpT = parseFloat(interpSlider?.value || '0');
    if (!Number.isFinite(interpT)) interpT = 0;
    let selectedDomain = domainSelect?.value || 'all';
    let animId = null;
    const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function updateInterpUI(v) {
      interpT = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
      if (interpSlider) interpSlider.value = interpT.toFixed(2);
      if (interpVal) interpVal.textContent = `${Math.round(interpT * 100)}%`;
    }

    function drawProcrustes() {
      const obs = obsColors();
      const cx = 224;
      const cy = 198;
      const sphScale = 1.18;
      drawObservatoryBackdrop(ctx, W, H, { cx, cy });

      const [sy, sp, sr] = SCRAMBLES[scrambleIdx % SCRAMBLES.length];
      const Rscr = makeRotationMatrix3D(sy, sp, sr);
      const Bscr = B3.map((v) => matVec3(Rscr, v));
      const proc = orthogonalProcrustes3D(A3, Bscr);
      const Qt = interpolateOrthogonal3D(proc.Q, interpT);
      const Bt = Bscr.map((v) => matVec3(Qt, v));

      let cosSum = 0;
      let cosCount = 0;
      let frob2 = 0;
      let hit = 0;
      for (let i = 0; i < A3.length; i++) {
        const matchDom = selectedDomain === 'all' || rotReal.items[i]?.domain === selectedDomain;
        const na = norm(A3[i]) + 1e-9;
        const nb = norm(Bt[i]) + 1e-9;
        const c = dot(A3[i], Bt[i]) / (na * nb);
        const dx = A3[i][0] - Bt[i][0];
        const dy = A3[i][1] - Bt[i][1];
        const dz = A3[i][2] - Bt[i][2];
        if (matchDom) {
          cosSum += c;
          frob2 += dx * dx + dy * dy + dz * dz;
          cosCount++;
        }
        let best = -1;
        let bd = 1e9;
        for (let j = 0; j < Bt.length; j++) {
          const d2 =
            (A3[i][0] - Bt[j][0]) ** 2 +
            (A3[i][1] - Bt[j][1]) ** 2 +
            (A3[i][2] - Bt[j][2]) ** 2;
          if (d2 < bd) { bd = d2; best = j; }
        }
        if (matchDom && best === i) hit++;
      }

      const cosMean = cosSum / Math.max(1, cosCount);
      const resFrob = Math.sqrt(frob2);
      const ret = hit / Math.max(1, cosCount);
      const unison = Math.max(0, Math.min(1, interpT));

      // Sphere wireframe with Fresnel atmospheric rim glow
      drawSphereWireframe(ctx, camera, cx, cy, sphScale, 1.0, {
        rimColor: unison > 0.85 ? obs.gold : obs.rim,
        gridColor: obs.grid,
        latitudesDeg: [-45, 0, 45],
        longitudes: 6,
      });

      // Coordinate triads: Encoder A (Coherence Cyan) & Encoder B(t) (Celestial Gold)
      const axisOrigin = projectVec3([0, 0, 0], camera, cx, cy, sphScale);
      const triadLen = 0.62;
      const basis = [[triadLen, 0, 0], [0, triadLen, 0], [0, 0, triadLen]];
      for (let k = 0; k < 3; k++) {
        const pA = projectVec3(basis[k], camera, cx, cy, sphScale);
        drawLuminousFilament(ctx, axisOrigin.x, axisOrigin.y, pA.x, pA.y, obs.cyan, obs.cyan, {
          width: 1.35,
          alpha: 0.42,
        });

        const bAxis = matVec3(Qt, matVec3(Rscr, basis[k]));
        const pB = projectVec3(bAxis, camera, cx, cy, sphScale);
        drawLuminousFilament(ctx, axisOrigin.x, axisOrigin.y, pB.x, pB.y, obs.gold, obs.goldBright, {
          width: 1.5,
          alpha: 0.48 + 0.35 * unison,
          dashed: unison < 0.9,
        });
      }

      // Luminous alignment filaments between Encoder A (Cyan) and Encoder B (Gold),
      // brightening into golden unison as Procrustes snaps them together
      for (let i = 0; i < A3.length; i++) {
        const active = selectedDomain === 'all' || rotReal.items[i]?.domain === selectedDomain;
        if (!active) continue;
        const pA = projectVec3(A3[i], camera, cx, cy, sphScale);
        const pB = projectVec3(Bt[i], camera, cx, cy, sphScale);
        const avgZ = 0.5 * (pA.z + pB.z);
        const depthFade = 0.28 + 0.72 * ((avgZ + 1) / 2);
        const cStart = unison > 0.72 ? obs.goldBright : obs.cyan;
        const cEnd = obs.goldBright;
        drawLuminousFilament(ctx, pA.x, pA.y, pB.x, pB.y, cStart, cEnd, {
          width: 1.0 + 1.45 * unison,
          alpha: (0.22 + 0.62 * unison) * depthFade,
        });
      }

      // Depth-sorted 3D manifold orbs (Encoder A in coherence cyan, Encoder B in celestial gold)
      const sprites = [];
      for (let i = 0; i < A3.length; i++) {
        const dom = rotReal.items[i]?.domain || 'astronomy';
        const active = selectedDomain === 'all' || dom === selectedDomain;
        const pA = projectVec3(A3[i], camera, cx, cy, sphScale);
        const pB = projectVec3(Bt[i], camera, cx, cy, sphScale);
        sprites.push({ kind: 'A', p: pA, col: unison > 0.9 ? obs.goldBright : obs.cyan, active });
        sprites.push({ kind: 'B', p: pB, col: obs.gold, active });
      }
      sprites.sort((u, v) => u.p.z - v.p.z);

      for (const s of sprites) {
        const depthFade = 0.42 + 0.58 * Math.max(0, Math.min(1, (s.p.z + 1.1) / 2.2));
        const alpha = s.active ? depthFade : 0.14;
        const rBase = s.active ? 3.5 : 2.3;
        const rad = rBase * (0.82 + 0.28 * ((s.p.z + 1) / 2));
        if (s.kind === 'A') {
          drawGlowOrb(ctx, s.p.x, s.p.y, rad, s.col, {
            alpha,
            glowScale: unison > 0.85 ? 2.1 : 1.9,
          });
        } else {
          drawGlowOrb(ctx, s.p.x, s.p.y, rad + 1.4, s.col, {
            ring: true,
            alpha,
            glowScale: unison > 0.85 ? 2.1 : 1.9,
            lineWidth: s.active ? 1.85 : 1.1,
          });
        }
      }

      // Top header & legend
      ctx.font = '11px "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = obs.cyan;
      ctx.fillText('● Encoder A (Gemini)', 18, 22);
      ctx.fillStyle = obs.gold;
      ctx.fillText('○ Encoder B (OpenAI)', 168, 22);
      ctx.fillStyle = obs.textSoft;
      ctx.fillText('· Drag to orbit 3D', 316, 22);
      ctx.fillStyle = obs.textFaint;
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText(
        selectedDomain === 'all'
          ? 'Scope: 36 sentences (astronomy · molecular biology · cryptography)'
          : `Filtered domain: ${selectedDomain.replace('_', ' ')} (12 sentences)`,
        18,
        40
      );

      // Right panel: Frosted Obsidian-Glass 3D Procrustes SVD HUD
      const mx = 464;
      const my = 44;
      const mw = 198;
      const mh = 216;
      drawGlassPanel(ctx, mx, my, mw, mh, {
        radius: 12,
        accentColor: unison > 0.85 ? obs.gold : obs.borderGlow,
      });

      const meterFrac = Math.max(0, Math.min(1, cosMean));
      ctx.save();
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(mx, my, mw, mh, 12);
      else ctx.rect(mx, my, mw, mh);
      ctx.clip();
      const fillH = meterFrac * mh;
      const gFill = ctx.createLinearGradient(mx, my + mh - fillH, mx, my + mh);
      if (unison > 0.82 || cosMean > 0.85) {
        gFill.addColorStop(0, obs.dark ? 'rgba(240, 192, 96, 0.26)' : 'rgba(184, 116, 18, 0.18)');
        gFill.addColorStop(1, obs.dark ? 'rgba(56, 217, 255, 0.14)' : 'rgba(21, 101, 168, 0.08)');
      } else {
        gFill.addColorStop(0, obs.dark ? 'rgba(56, 217, 255, 0.20)' : 'rgba(21, 101, 168, 0.14)');
        gFill.addColorStop(1, 'rgba(124, 108, 255, 0.06)');
      }
      ctx.fillStyle = gFill;
      ctx.fillRect(mx, my + mh - fillH, mw, fillH);
      ctx.restore();

      ctx.fillStyle = cosMean > 0.85 ? obs.goldBright : obs.cyan;
      ctx.font = '700 25px "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${(cosMean * 100).toFixed(1)}%`, mx + mw / 2, my + 78);
      ctx.fillStyle = obs.textSoft;
      ctx.font = '11px Georgia, serif';
      ctx.fillText('3D cosine similarity', mx + mw / 2, my + 98);

      ctx.fillStyle = obs.text;
      ctx.font = '11px "SF Mono", monospace';
      ctx.fillText(`Residual ‖A−B‖_F = ${resFrob.toFixed(2)}`, mx + mw / 2, my + 132);
      ctx.fillStyle = obs.gold;
      ctx.fillText(`3D in-sample top-1: ${(ret * 100).toFixed(0)}%`, mx + mw / 2, my + 152);
      ctx.fillStyle = obs.textSoft;
      ctx.fillText(`Snap progress: ${Math.round(interpT * 100)}%`, mx + mw / 2, my + 174);
      ctx.fillStyle = obs.textFaint;
      ctx.fillText(cloudSource === 'ingested_3d_pca' ? 'Source: 3D PCA (.npy)' : 'Source: 3D orth. proj.', mx + mw / 2, my + 196);

      ctx.fillStyle = obs.textSoft;
      ctx.font = '10.5px "SF Mono", monospace';
      ctx.fillText('Reported held-out (D=128): 99.3% (unresolved, unaudited)', mx + mw / 2, my + mh + 22);
      ctx.fillStyle = obs.textFaint;
      ctx.fillText(
        `σ = (${proc.sv.map((s) => s.toFixed(1)).join(', ')})`,
        mx + mw / 2,
        my + mh + 40
      );
      ctx.fillText(
        `Q* ∈ O(3) · θ* = ${((proc.angleRad * 180) / Math.PI).toFixed(1)}°`,
        mx + mw / 2,
        my + mh + 58
      );

      if (readout) {
        readout.textContent =
          `3D mean cosine = ${cosMean.toFixed(3)} · ‖A − Q(t)B‖_F = ${resFrob.toFixed(2)} · 3D in-sample top-1 = ${(ret * 100).toFixed(0)}% · θ* = ${((proc.angleRad * 180) / Math.PI).toFixed(1)}° · reported held-out D=128 = 99.3% (unresolved, unaudited)`;
      }
    }

    attachCameraControls(c1, camera, { onChange: drawProcrustes });

    interpSlider?.addEventListener('input', () => {
      if (animId) { cancelAnimationFrame(animId); animId = null; }
      updateInterpUI(parseFloat(interpSlider.value));
      drawProcrustes();
    });

    domainSelect?.addEventListener('change', () => {
      selectedDomain = domainSelect.value;
      drawProcrustes();
    });

    btnSolve?.addEventListener('click', () => {
      if (animId) { cancelAnimationFrame(animId); animId = null; }
      if (reduceMotion) {
        updateInterpUI(1.0);
        drawProcrustes();
        return;
      }
      const startT = interpT >= 0.98 ? 0.0 : interpT;
      updateInterpUI(Math.min(1.0, startT + 0.18));
      drawProcrustes();
      const t0 = performance.now();
      const dur = 480;
      const tick = (now) => {
        const u = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - u, 3);
        updateInterpUI(startT + (1 - startT) * eased);
        drawProcrustes();
        if (u < 1) {
          animId = requestAnimationFrame(tick);
        } else {
          animId = null;
        }
      };
      animId = requestAnimationFrame(tick);
    });

    btnScramble?.addEventListener('click', () => {
      if (animId) { cancelAnimationFrame(animId); animId = null; }
      scrambleIdx = (scrambleIdx + 1) % SCRAMBLES.length;
      updateInterpUI(0);
      drawProcrustes();
    });

    redrawOnTheme(drawProcrustes);
    updateInterpUI(interpT);
    drawProcrustes();
  }

  // -------------------------------------------------------------------------
  // Lab 1B: 7-Encoder Zoo, D* Narrowing, Anchor Scaling, Noise & LODO Explorer
  // -------------------------------------------------------------------------
  const c2 = document.getElementById('canvas-rot-zoo');
  if (c2) {
    const W = 680;
    const H = 340;
    const ctx = setupHiDPICanvas(c2, W, H);
    const viewSel = document.getElementById('zoo-view-select');
    const cutoffSlider = document.getElementById('zoo-cutoff-slider');
    const cutoffVal = document.getElementById('zoo-cutoff-val');
    const readout2 = document.getElementById('rot-zoo-readout');
    const modeBtns = document.querySelectorAll('[data-zoo-mode]');

    let mode = viewSel?.value || 'dstar';
    let sliderFrac = parseFloat(cutoffSlider?.value || '1');

    function setMode(m) {
      mode = m;
      if (viewSel) viewSel.value = m;
      modeBtns.forEach((b) => b.classList.toggle('primary', b.dataset.zooMode === m));
    }

    function drawZoo() {
      const obs = obsColors();
      drawObservatoryBackdrop(ctx, W, H, { stars: false });

      const box = { x: 64, y: 40, w: W - 92, h: H - 92 };

      if (mode === 'dstar') {
        const rows = plat.dimensional_collapse?.rows || [];
        const maxD = Math.max(5, Math.round(10 + sliderFrac * 758));
        if (cutoffVal) cutoffVal.textContent = `D ≤ ${maxD}`;

        const visible = rows.filter((r) => r.D <= maxD);
        const { mapX, mapY } = drawChartFrame(ctx, box, {
          xTicks: [2, 109, 200, 300, 500, 768],
          yTicks: [0, 0.25, 0.5, 0.75, 1.0],
          xMin: 0,
          xMax: 780,
          yMin: 0,
          yMax: 1.04,
          xLabel: 'Chart Dimension D',
          yLabel: 'Held-out Top-1',
          title: 'Retrieval by dimension · D* depends on tolerance',
          yFmt: (v) => `${Math.round(v * 100)}%`,
        });

        for (const [ds, col, lbl] of [
          [109, obs.gold, 'D*=109 (tol 0.005)'],
          [134, obs.violet, 'D*=134 (tol 0.002)'],
        ]) {
          if (ds <= maxD) {
            ctx.strokeStyle = col;
            ctx.setLineDash([4, 3]);
            ctx.beginPath();
            ctx.moveTo(mapX(ds), box.y);
            ctx.lineTo(mapX(ds), box.y + box.h);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = col;
            ctx.font = '10px "SF Mono", monospace';
            ctx.textAlign = 'left';
            ctx.fillText(lbl, mapX(ds) + 4, box.y + (ds === 109 ? 18 : 34));
          }
        }

        const plotLine = (getter, color) => {
          ctx.save();
          if (obs.dark) ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          visible.forEach((r, i) => {
            const px = mapX(r.D);
            const py = mapY(getter(r));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.restore();
          visible.forEach((r) => {
            drawGlowOrb(ctx, mapX(r.D), mapY(getter(r)), 3.4, color, { glowScale: 2.0 });
          });
        };

        plotLine((r) => r.procrustes.held.xspace_top1, obs.cyan);
        plotLine((r) => r.lohe.held.xspace_top1, obs.gold);

        const last = visible[visible.length - 1] || rows[rows.length - 1];
        ctx.font = '10.5px "SF Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = obs.cyan;
        ctx.fillText('● Procrustes held-out', box.x + box.w - 8, box.y + box.h - 26);
        ctx.fillStyle = obs.gold;
        ctx.fillText('● Nematic Lohe held-out', box.x + box.w - 8, box.y + box.h - 10);

        if (readout2 && last) {
          readout2.textContent = `At D=${last.D}: Procrustes ${(last.procrustes.held.xspace_top1 * 100).toFixed(1)}% · Lohe ${(last.lohe.held.xspace_top1 * 100).toFixed(1)}% · D*=109 (eps 0.005) / 134 (eps 0.002)`;
        }
      } else if (mode === 'zoo') {
        const audits = plat.encoder_zoo?.pair_audits || [];
        const pcsRows = plat.platonic_score?.rows || [];
        const nShow = Math.max(2, Math.min(audits.length, Math.round(2 + sliderFrac * (audits.length - 2))));
        if (cutoffVal) cutoffVal.textContent = `${nShow} pairs`;

        const { mapX } = drawChartFrame(ctx, box, {
          xTicks: [0, 0.25, 0.5, 0.75, 1.0],
          yTicks: [],
          xMin: 0,
          xMax: 1.05,
          yMin: 0,
          yMax: nShow,
          xLabel: 'Paired Retrieval Top-1 & Platonic Centrality (PCS)',
          yLabel: '',
          title: '7-Encoder Zoo vs Gemini-001 (n = 2,000, D = 128)',
          xFmt: (v) => `${Math.round(v * 100)}%`,
        });

        const rowH = box.h / nShow;
        audits.slice(0, nShow).forEach((a, idx) => {
          const yTop = box.y + idx * rowH + 6;
          const bh = Math.max(10, rowH - 14);
          const shortName = a.alt
            .replace('st__BAAI__', '')
            .replace('st__intfloat__', '')
            .replace('st__sentence-transformers__', '')
            .replace('openai-text-embedding-3-large', 'OpenAI-3-large');
          ctx.fillStyle = obs.cyan;
          ctx.globalAlpha = 0.85;
          ctx.fillRect(box.x, yTop, mapX(a.xspace_top1) - box.x, bh * 0.56);

          const pcsMatch = pcsRows.find((p) => a.alt.includes(p.label.toLowerCase().split(' ')[0]) || p.encoder === a.alt);
          const pcsVal = pcsMatch ? pcsMatch.pcs_mean : a.xspace_mrr10;
          ctx.fillStyle = obs.gold;
          ctx.fillRect(box.x, yTop + bh * 0.6, mapX(pcsVal) - box.x, bh * 0.36);
          ctx.globalAlpha = 1.0;

          ctx.fillStyle = obs.dark ? '#05060b' : '#ffffff';
          ctx.font = '600 10.5px "SF Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`${shortName}: ${(a.xspace_top1 * 100).toFixed(2)}% (diag cos ${a.xspace_diag_cos.toFixed(3)})`, box.x + 8, yTop + bh * 0.42);
        });

        if (readout2) {
          readout2.textContent = `Showing ${nShow}/6 encoder pairs vs Gemini-001 · PCS range 0.977–0.998 · 35 triangle closure angles ~38.5°`;
        }
      } else if (mode === 'anchors') {
        const rows = plat.anchor_scaling?.rows || [];
        const nShow = Math.max(2, Math.min(rows.length, Math.round(2 + sliderFrac * (rows.length - 2))));
        if (cutoffVal) cutoffVal.textContent = `≤ ${rows[nShow - 1]?.n_anchors || 1400} anchors`;

        const visible = rows.slice(0, nShow);
        const { mapX, mapY } = drawChartFrame(ctx, box, {
          xTicks: [20, 200, 400, 800, 1400],
          yTicks: [0, 0.25, 0.5, 0.75, 1.0],
          xMin: 0,
          xMax: 1450,
          yMin: 0,
          yMax: 1.04,
          xLabel: 'Train Anchor Pairs N_anchors',
          yLabel: 'Held-out Top-1',
          title: 'Anchor Scaling: Overdetermined Procrustes Q* vs Lohe',
          yFmt: (v) => `${Math.round(v * 100)}%`,
        });

        const plot = (fn, col) => {
          ctx.save();
          if (obs.dark) ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          visible.forEach((r, i) => {
            const px = mapX(r.n_anchors);
            const py = mapY(fn(r));
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
          ctx.restore();
          visible.forEach((r) => {
            drawGlowOrb(ctx, mapX(r.n_anchors), mapY(fn(r)), 3.6, col, { glowScale: 2.0 });
          });
        };

        plot((r) => r.procrustes_held.xspace_top1, obs.cyan);
        plot((r) => r.lohe_held.xspace_top1, obs.gold);
        const last = visible[visible.length - 1];
        if (readout2 && last) {
          readout2.textContent = `N_anchors=${last.n_anchors}: Procrustes ${(last.procrustes_held.xspace_top1 * 100).toFixed(2)}% · Lohe ${(last.lohe_held.xspace_top1 * 100).toFixed(2)}% · zero accepted steps (PAS floor 0.7); no uncertainty test; saturation threshold disputed (README N≈200–400 vs paper N≳400; bundled N=400 98.17%, N=800 98.5%, N=1400 99.33%)`;
        }
      } else if (mode === 'noise') {
        const sweep = plat.negative_control?.noise_sweep || [];
        const maxEps = 0.05 + sliderFrac * 0.75;
        if (cutoffVal) cutoffVal.textContent = `ε ≤ ${maxEps.toFixed(2)}`;
        const visible = sweep.filter((r) => r.eps <= maxEps + 1e-6);

        const { mapX, mapY } = drawChartFrame(ctx, box, {
          xTicks: [0, 0.1, 0.2, 0.4, 0.8],
          yTicks: [0, 0.25, 0.5, 0.75, 1.0],
          xMin: 0,
          xMax: 0.85,
          yMin: 0,
          yMax: 1.04,
          xLabel: 'Isotropic Perturbation Amplitude ε',
          yLabel: 'Held-out Top-1',
          title: 'Negative Control: Perturbing Geometry Destroys Alignment',
          yFmt: (v) => `${Math.round(v * 100)}%`,
        });

        ctx.strokeStyle = obs.crimson;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        visible.forEach((r, i) => {
          const px = mapX(r.eps);
          const py = mapY(r.audit.xspace_top1);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        visible.forEach((r) => {
          drawGlowOrb(ctx, mapX(r.eps), mapY(r.audit.xspace_top1), 4.0, obs.crimson, { glowScale: 2.0 });
        });

        const last = visible[visible.length - 1];
        if (readout2 && last) {
          readout2.textContent = `Noise ε=${last.eps}: held-out top-1 = ${(last.audit.xspace_top1 * 100).toFixed(2)}%, diag cos = ${last.audit.xspace_diag_cos.toFixed(3)}`;
        }
      } else {
        const byDom = plat.domain_holdout?.by_domain || [];
        const nShow = Math.max(2, Math.min(byDom.length, Math.round(2 + sliderFrac * (byDom.length - 2))));
        if (cutoffVal) cutoffVal.textContent = `${nShow} domains`;

        const { mapX } = drawChartFrame(ctx, box, {
          xTicks: [0, 0.5, 0.9, 1.0],
          yTicks: [],
          xMin: 0,
          xMax: 1.05,
          yMin: 0,
          yMax: nShow,
          xLabel: 'Leave-One-Domain-Out Held-out Top-1',
          yLabel: '',
          title: '10-Domain LODO Holdout (0.955–1.000 Held-out Top-1)',
          xFmt: (v) => `${Math.round(v * 100)}%`,
        });

        const rowH = box.h / nShow;
        byDom.slice(0, nShow).forEach((d, idx) => {
          const yTop = box.y + idx * rowH + 3;
          const bh = Math.max(8, rowH - 6);
          const v = d.audit.xspace_top1;
          ctx.fillStyle = obs.emerald;
          ctx.globalAlpha = 0.85;
          ctx.fillRect(box.x, yTop, mapX(v) - box.x, bh);
          ctx.globalAlpha = 1.0;
          ctx.fillStyle = obs.dark ? '#05060b' : '#ffffff';
          ctx.font = '600 10px "SF Mono", monospace';
          ctx.textAlign = 'left';
          ctx.fillText(`${d.held_domain}: ${(v * 100).toFixed(1)}%`, box.x + 6, yTop + bh * 0.72);
        });
        if (readout2) {
          readout2.textContent = `Showing ${nShow}/10 unseen LODO domains · range 95.5%–100.0% top-1 (mean > 98.5%)`;
        }
      }
    }

    viewSel?.addEventListener('change', () => {
      setMode(viewSel.value);
      drawZoo();
    });
    modeBtns.forEach((b) => {
      b.addEventListener('click', () => {
        setMode(b.dataset.zooMode);
        drawZoo();
      });
    });
    cutoffSlider?.addEventListener('input', () => {
      sliderFrac = parseFloat(cutoffSlider.value);
      drawZoo();
    });

    redrawOnTheme(drawZoo);
    setMode(mode);
    drawZoo();
  }
})();
