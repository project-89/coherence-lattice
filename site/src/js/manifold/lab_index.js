/* Interactive 3D preview & verified ledger hydration for /manifold/index.html */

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
  const canvas = document.getElementById('canvas-manifold-preview');
  const slider = document.getElementById('preview-angle-slider');
  const angleVal = document.getElementById('preview-angle-val');
  const readout = document.getElementById('manifold-preview-readout');
  const btnAlign = document.getElementById('preview-align-btn');
  const btnScramble = document.getElementById('preview-scramble-btn');

  let data = null;
  try {
    data = await loadManifoldData();
  } catch (err) {
    console.error('Failed loading e1_e7_manifold.json:', err);
    return;
  }

  // Hydrate Track 2 ledger cards & table rows from JSON
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  const dstar = data.platonic_rotation?.narrowing_dstar?.eps_005?.D_star;
  const rotHeld = data.platonic_rotation?.headline_2x2?.results?.[0]?.C_procrustes_heldout?.xspace_top1;
  if (rotHeld != null && dstar != null) {
    setTxt('ledger-rot-val', `${(rotHeld * 100).toFixed(1)}%`);
    setTxt('ledger-rot-sub', `Held-out 2-encoder top-1 (D* = ${dstar} / 134)`);
  }

  const e6 = data.e6_v4?.E1_primary_vs_same_domain_null_b;
  if (e6) {
    setTxt('ledger-e6-val', `${(e6.mean_a * 100).toFixed(2)}%`);
    setTxt('ledger-e6-sub', `E6 v4 vs ${(e6.mean_b * 100).toFixed(2)}% Null (b), answer-class scope`);
  }

  const e7c = data.e7_frontier?.e7c_summary?.H_E7c_1;
  if (e7c) {
    setTxt('ledger-e7c-val', `${(e7c.mean_a * 100).toFixed(2)}%`);
    setTxt('ledger-e7c-sub', `E7c pure-SMILES vs ${(e7c.mean_b * 100).toFixed(2)}% null`);
  }

  const r3d = data.r3d_t1_t7;
  if (r3d) {
    setTxt('ledger-r3d-val', `${r3d.gates.filter((g) => g.passed).length}/${r3d.gates.length} Gates`);
    setTxt('ledger-r3d-sub', `R3D v0 T1–T7 passed (${r3d.e7c_benchmark?.status || 'pending'})`);
  }

  if (!canvas) return;
  const W = 720;
  const H = 320;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const rotReal = data.rotation_real;
  const pareto = data.e7_frontier?.pareto_collapse || {};
  const { A3, B3 } = resolveClouds3D(rotReal);
  const camera = makeCamera({ yaw: 0.48, pitch: -0.32, distance: 4.1, focalLength: 365 });

  const SCRAMBLES = [
    [1.35, 0.88, -0.72],
    [-1.12, 1.04, 1.25],
    [1.95, -0.80, 0.62],
  ];
  let scrambleIdx = 0;
  let interpT = parseFloat(slider?.value || '0');
  if (!Number.isFinite(interpT)) interpT = 0;

  function setInterp(val) {
    interpT = Math.max(0, Math.min(1, Number.isFinite(val) ? val : 0));
    if (slider) slider.value = interpT.toFixed(2);
    if (angleVal) angleVal.textContent = `${Math.round(interpT * 100)}%`;
  }

  function draw() {
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { cx: 177, cy: 168 });

    // Left panel: real 36-sentence 3D Platonic Shadow
    const cx = 177;
    const cy = 168;
    const sphScale = 1.02;

    drawGlassPanel(ctx, 14, 14, 326, H - 28, { radius: 10, accentColor: obs.borderGlow });

    ctx.fillStyle = obs.text;
    ctx.font = '600 11px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1. 3D Platonic Shadow · Drag to orbit', 24, 34);

    const [sy, sp, sr] = SCRAMBLES[scrambleIdx % SCRAMBLES.length];
    const Rscr = makeRotationMatrix3D(sy, sp, sr);
    const Bscr = B3.map((v) => matVec3(Rscr, v));
    const proc = orthogonalProcrustes3D(A3, Bscr);
    const Qt = interpolateOrthogonal3D(proc.Q, interpT);
    const Bt = Bscr.map((v) => matVec3(Qt, v));

    let cosSum = 0;
    let top1 = 0;
    for (let i = 0; i < A3.length; i++) {
      const na = norm(A3[i]) + 1e-9;
      const nb = norm(Bt[i]) + 1e-9;
      cosSum += dot(A3[i], Bt[i]) / (na * nb);
      let best = -1;
      let bd = 1e9;
      for (let j = 0; j < Bt.length; j++) {
        const d2 =
          (A3[i][0] - Bt[j][0]) ** 2 +
          (A3[i][1] - Bt[j][1]) ** 2 +
          (A3[i][2] - Bt[j][2]) ** 2;
        if (d2 < bd) { bd = d2; best = j; }
      }
      if (best === i) top1++;
    }
    const cosMean = cosSum / Math.max(1, A3.length);
    const ret = top1 / Math.max(1, A3.length);

    drawSphereWireframe(ctx, camera, cx, cy, sphScale, 1.0, {
      rimColor: obs.rim,
      gridColor: obs.grid,
      latitudesDeg: [-45, 0, 45],
      longitudes: 6,
    });

    const alignFrac = Math.max(0, Math.min(1, interpT));
    for (let i = 0; i < A3.length; i++) {
      const pA = projectVec3(A3[i], camera, cx, cy, sphScale);
      const pB = projectVec3(Bt[i], camera, cx, cy, sphScale);
      const avgZ = 0.5 * (pA.z + pB.z);
      const depthA = 0.3 + 0.7 * Math.max(0, Math.min(1, (avgZ + 1) / 2));
      drawLuminousFilament(ctx, pA.x, pA.y, pB.x, pB.y, obs.cyan, obs.gold, {
        width: 1.0 + alignFrac * 1.1,
        alpha: (0.16 + 0.54 * alignFrac) * depthA,
      });
    }

    const sprites = [];
    for (let i = 0; i < A3.length; i++) {
      sprites.push({ kind: 'A', p: projectVec3(A3[i], camera, cx, cy, sphScale), col: obs.cyan });
      sprites.push({ kind: 'B', p: projectVec3(Bt[i], camera, cx, cy, sphScale), col: obs.gold });
    }
    sprites.sort((u, v) => u.p.z - v.p.z);

    for (const s of sprites) {
      const alpha = 0.42 + 0.58 * Math.max(0, Math.min(1, (s.p.z + 1) / 2));
      if (s.kind === 'A') {
        drawGlowOrb(ctx, s.p.x, s.p.y, 3.6, s.col, { alpha, glowScale: 2.5 });
      } else {
        drawGlowOrb(ctx, s.p.x, s.p.y, 5.1, s.col, { ring: true, alpha, glowScale: 2.2, lineWidth: 1.8 });
      }
    }

    ctx.fillStyle = obs.textSoft;
    ctx.font = '10.5px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`3D cos sim: ${(cosMean * 100).toFixed(1)}% · shadow top-1: ${(ret * 100).toFixed(0)}%`, 24, H - 24);

    // Right panel: Nematic Lohe vs Nyström Pareto frontier from e7_frontier
    const box = { x: 392, y: 44, w: W - 414, h: H - 86 };
    const { mapX, mapY } = drawChartFrame(ctx, box, {
      xTicks: [0, 50, 100, 150, 220],
      yTicks: [0.2, 0.4, 0.6, 0.8, 1.0],
      xMin: 0,
      xMax: 230,
      yMin: 0.15,
      yMax: 1.08,
      xLabel: 'Participation Ratio (PR)',
      yLabel: '5-LLM Top-10',
      title: '2. Retrieval and spread',
      yFmt: (v) => `${Math.round(v * 100)}%`,
    });

    const llmCeil = pareto.reference_LLM_to_LLM_20pairs?.mean_5llm_top10 || 0.9479;
    ctx.strokeStyle = obs.violet;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(box.x, mapY(llmCeil));
    ctx.lineTo(box.x + box.w, mapY(llmCeil));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = obs.violet;
    ctx.font = '10px "SF Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`Pairwise reference ${(llmCeil * 100).toFixed(1)}%`, box.x + box.w - 6, mapY(llmCeil) - 4);

    const drawSeries = (prefix, color) => {
      const pts = Object.entries(pareto)
        .filter(([k]) => k.startsWith(prefix))
        .map(([, v]) => v)
        .sort((a, b) => a.PR_train - b.PR_train);
      if (pts.length === 0) return;
      ctx.save();
      if (obs.dark) ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = mapX(p.PR_train);
        const py = mapY(p.mean_5llm_top10);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
      pts.forEach((p) => {
        drawGlowOrb(ctx, mapX(p.PR_train), mapY(p.mean_5llm_top10), 3.4, color, { glowScale: 2.2 });
      });
    };

    drawSeries('nematic_lohe_', obs.gold);
    drawSeries('nystrom_', obs.cyan);
    drawSeries('boltzmann_lohe_', obs.emerald);

    ctx.font = '10px "SF Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = obs.gold;
    ctx.fillText('● Nematic Lohe (59.9%)', box.x + box.w - 8, box.y + box.h - 38);
    ctx.fillStyle = obs.cyan;
    ctx.fillText('● Nyström (59.3%)', box.x + box.w - 8, box.y + box.h - 24);
    ctx.fillStyle = obs.emerald;
    ctx.fillText('● Boltzmann Lohe', box.x + box.w - 8, box.y + box.h - 10);

    if (readout) {
      readout.textContent = `3D mean cosine ${cosMean.toFixed(3)} · 3D fitted matches ${(ret * 100).toFixed(0)}% · reported separate held-out test at D=128, 99.3% (unresolved, unaudited)`;
    }
  }

  attachCameraControls(canvas, camera, { onChange: draw });

  slider?.addEventListener('input', () => {
    setInterp(parseFloat(slider.value));
    draw();
  });

  btnAlign?.addEventListener('click', () => {
    setInterp(1.0);
    draw();
  });

  btnScramble?.addEventListener('click', () => {
    scrambleIdx = (scrambleIdx + 1) % SCRAMBLES.length;
    setInterp(0.0);
    draw();
  });

  redrawOnTheme(draw);
  setInterp(interpT);
  draw();
})();
