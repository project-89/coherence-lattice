import { setupHiDPICanvas, palette } from '../common.js';
import {
  loadLoheCoreData,
  registerTrack3Glossary,
  procrustes2D,
  applyMat2,
  onThemeRedraw,
} from './lohecore-data.js';

registerTrack3Glossary();

// Overview Lab (#fig-lohecore-overview) for Journey 2 & Track 3 landing
(() => {
  const canvas = document.getElementById('canvas-lohecore-overview');
  if (!canvas) return;
  const W = 720, H = 320;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const betaSlider = document.getElementById('ov-beta-slider');
  const betaVal = document.getElementById('ov-beta-val');
  const frameBtn = document.getElementById('ov-frame-btn');
  const readout = document.getElementById('ov-readout');

  let beta = betaSlider ? parseFloat(betaSlider.value) : 3.2;
  let aligned = false;

  // 8 semantic cluster anchors in Model A's chart and Model B's rotated + anisotropically scaled chart
  const LABELS = ['star', 'orbit', 'gene', 'cell', 'cipher', 'prime', 'wave', 'ring'];
  const BASE_PTS = LABELS.map((_, i) => {
    const a = (i / LABELS.length) * Math.PI * 2 + 0.18;
    const r = i % 2 === 0 ? 0.92 : 0.78;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

  // Model B sits in a rotated frame (+62 deg) with slight isotropic gauge jitter
  const PHI = (62 * Math.PI) / 180;
  const MODEL_B_RAW = BASE_PTS.map(([x, y], i) => {
    const jx = 0.04 * Math.cos(i * 2.1);
    const jy = 0.04 * Math.sin(i * 1.7);
    const rx = x * Math.cos(PHI) - y * Math.sin(PHI) + jx;
    const ry = x * Math.sin(PHI) + y * Math.cos(PHI) + jy;
    const n = Math.hypot(rx, ry) || 1;
    return [rx / n, ry / n];
  });
  const MODEL_A_UNIT = BASE_PTS.map(([x, y]) => {
    const n = Math.hypot(x, y) || 1;
    return [x / n, y / n];
  });

  const proc = procrustes2D(MODEL_B_RAW, MODEL_A_UNIT);
  const MODEL_B_ALIGNED = MODEL_B_RAW.map((p) => applyMat2(proc.Q, p));

  function softmaxRow(pts, i, b) {
    const w = new Array(pts.length).fill(0);
    let sum = 0;
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue;
      const d = pts[i][0] * pts[j][0] + pts[i][1] * pts[j][1];
      const e = Math.exp(b * d);
      w[j] = e;
      sum += e;
    }
    for (let j = 0; j < pts.length; j++) w[j] /= sum;
    return w;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    const activeB = aligned ? MODEL_B_ALIGNED : MODEL_B_RAW;
    const cx1 = 185, cy1 = 165, R = 104;
    const cx2 = 535, cy2 = 165;

    // Left: Model A static coupling topology (dK/dt = 0)
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx1, cy1, R, 0, Math.PI * 2);
    ctx.stroke();

    // Right: Model B frame (Native vs Gate 18 Procrustes Aligned)
    ctx.beginPath();
    ctx.arc(cx2, cy2, R, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Model A · Static Coupling Topology (dK/dt = 0)', cx1, 28);
    ctx.fillText(
      aligned ? 'Model B · Gate 18 Aligned Frame (R ∈ O(D))' : 'Model B · Native Unaligned Frame (+62°)',
      cx2,
      28
    );

    // Draw softmax attention chords inside each sphere
    for (let i = 0; i < MODEL_A_UNIT.length; i++) {
      const wA = softmaxRow(MODEL_A_UNIT, i, beta);
      const wB = softmaxRow(activeB, i, beta);
      for (let j = i + 1; j < MODEL_A_UNIT.length; j++) {
        const wa = (wA[j] + softmaxRow(MODEL_A_UNIT, j, beta)[i]) * 0.5;
        if (wa > 0.08) {
          ctx.strokeStyle = `rgba(107, 164, 212, ${Math.min(0.85, wa * 2.2)})`;
          ctx.lineWidth = 0.6 + wa * 7;
          ctx.beginPath();
          ctx.moveTo(cx1 + MODEL_A_UNIT[i][0] * R, cy1 - MODEL_A_UNIT[i][1] * R);
          ctx.lineTo(cx1 + MODEL_A_UNIT[j][0] * R, cy1 - MODEL_A_UNIT[j][1] * R);
          ctx.stroke();
        }
        const wb = (wB[j] + softmaxRow(activeB, j, beta)[i]) * 0.5;
        if (wb > 0.08) {
          ctx.strokeStyle = aligned
            ? `rgba(94, 168, 122, ${Math.min(0.85, wb * 2.2)})`
            : `rgba(232, 149, 100, ${Math.min(0.85, wb * 2.2)})`;
          ctx.lineWidth = 0.6 + wb * 7;
          ctx.beginPath();
          ctx.moveTo(cx2 + activeB[i][0] * R, cy2 - activeB[i][1] * R);
          ctx.lineTo(cx2 + activeB[j][0] * R, cy2 - activeB[j][1] * R);
          ctx.stroke();
        }
      }
    }

    // Draw cross-model bridge lines in center & compute mean cosine
    let cosSum = 0;
    for (let i = 0; i < MODEL_A_UNIT.length; i++) {
      const ax = cx1 + MODEL_A_UNIT[i][0] * R;
      const ay = cy1 - MODEL_A_UNIT[i][1] * R;
      const bx = cx2 + activeB[i][0] * R;
      const by = cy2 - activeB[i][1] * R;
      const c = MODEL_A_UNIT[i][0] * activeB[i][0] + MODEL_A_UNIT[i][1] * activeB[i][1];
      cosSum += c;

      ctx.fillStyle = palette.blue;
      ctx.beginPath();
      ctx.arc(ax, ay, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = aligned ? palette.green : palette.orange;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.textFaint;
      ctx.font = '10px "SF Mono", monospace';
      ctx.fillText(LABELS[i], ax + MODEL_A_UNIT[i][0] * 18, ay - MODEL_A_UNIT[i][1] * 18 + 3);
      ctx.fillText(LABELS[i], bx + activeB[i][0] * 18, by - activeB[i][1] * 18 + 3);
    }

    const meanCos = cosSum / MODEL_A_UNIT.length;
    // Center transport badge
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = aligned ? palette.green : palette.orange;
    ctx.lineWidth = 1.5;
    ctx.fillRect(306, 128, 108, 72);
    ctx.strokeRect(306, 128, 108, 72);
    ctx.fillStyle = palette.textFaint;
    ctx.font = '10px "SF Mono", monospace';
    ctx.fillText('mean cos(A, B)', 360, 148);
    ctx.fillStyle = aligned ? palette.green : palette.orange;
    ctx.font = '700 18px "SF Mono", monospace';
    ctx.fillText(meanCos.toFixed(3), 360, 173);
    ctx.fillStyle = palette.textFaint;
    ctx.font = '10px "SF Mono", monospace';
    ctx.fillText(`β = ${beta.toFixed(1)}`, 360, 191);

    if (readout) {
      readout.textContent = `frame = ${aligned ? 'Gate 18 Procrustes Aligned' : 'Native (+62° offset)'} · β = ${beta.toFixed(1)} · mean cos = ${meanCos.toFixed(3)} · Q* angle = ${proc.angleDeg.toFixed(1)}°`;
    }
  }

  if (betaSlider) {
    betaSlider.addEventListener('input', () => {
      beta = parseFloat(betaSlider.value);
      if (betaVal) betaVal.textContent = beta.toFixed(1);
      draw();
    });
  }
  if (frameBtn) {
    frameBtn.addEventListener('click', () => {
      aligned = !aligned;
      frameBtn.textContent = aligned ? 'Switch to Native Frame' : 'Apply Orthogonal Alignment R ∈ O(D)';
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// Hydrate Track 3 overview ledger from lohecore_compression.json
(async () => {
  try {
    const data = await loadLoheCoreData();
    const g18 = data.gate_18?.part_a_cross_tokenizer?.test1_heldout_chunk_id_dstar_sweep?.mid_hidden?.whitened_sqrt?.['128']?.procrustes;
    const ivf = data.gates_16_17?.gate16a?.part3?.arms?.semantic_ivf_ultra_ir_p6;
    const g17d = data.gates_16_17?.gate17?.part_d_64k_rebasing;
    const g19e = data.lohecore_gate19?.gate19e;

    const elG18 = document.getElementById('stat-track3-g18');
    if (elG18 && g18) {
      elG18.textContent = `${Math.round(g18.top1 * 200)}/200 (${(g18.top1 * 100).toFixed(1)}%)`;
    }
    const elIvf = document.getElementById('stat-track3-ivf');
    if (elIvf && ivf) {
      elIvf.textContent = `${ivf.scan_reduction_x.toFixed(2)}×`;
    }
    const el64k = document.getElementById('stat-track3-64k');
    if (el64k && g17d) {
      const k8 = g17d.arms?.content_rebased_ir_k8_kivi3_64k?.strict_64k_1n_n12;
      el64k.textContent = `${k8 ? `${k8.hits}/${k8.n}` : '12/12'} @ 0.39%`;
    }
    const el19 = document.getElementById('stat-track3-g19');
    if (el19 && g19e) {
      el19.textContent = `${g19e.n_pass}/${g19e.holm_m_fixed} Holm (19F Hold)`;
    }
  } catch (err) {
    console.warn('[overview-lab] json hydration warning:', err);
  }
})();
