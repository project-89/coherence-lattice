import { setupHiDPICanvas, wireEquation, palette } from '../common.js';
import {
  loadLoheCoreData,
  registerTrack3Glossary,
  jacobiSymEig,
  procrustes2D,
  applyMat2,
  onThemeRedraw,
} from './lohecore-data.js';

registerTrack3Glossary();

wireEquation('eq-gate18-procrustes', {
  Awhite: {
    name: 'A_white = (X_A − μ_A) Σ_A^{−1/2} — Square-Root Whitened Cloud A',
    pronounce: 'A whitened',
    description: 'Centers and equalizes anisotropic variance across principal directions via Σ^{−1/2} (square-root ZCA/PCA whitening), preserving geometry while removing stretched scale distortion.',
    link: '/curriculum/sections/svd-procrustes.html',
    linkLabel: 'SVD & Whitening Primer →',
  },
  Qstar: {
    name: 'Q* = U V^T ∈ O(D) — Closed-Form Orthogonal Procrustes Map',
    pronounce: 'Q star',
    description: 'Exact rigid rotation/reflection found from the SVD of B_white^T A_white = U Σ V^T in milliseconds—no neural network retraining or gradient descent.',
    link: '/curriculum/sections/01-rotations.html',
    linkLabel: 'Rotations & Procrustes →',
  },
  Bwhite: {
    name: 'B_white — Target Model Normalized Semantic Frame',
    pronounce: 'B whitened',
    description: 'Even across completely different tokenizers (Qwen3 151,643 vocab vs R1-Distill-Llama-8B 128,000 vocab), anchor chunks share the same relative angles after whitening.',
  },
});

// ============================================================
// FIG 1: Live Orthogonal Procrustes + Sqrt-Whitening Lab
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-procrustes-lab');
  if (!canvas) return;
  const W = 720, H = 340;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const modeSelect = document.getElementById('g18-align-select');
  const anisoSlider = document.getElementById('g18-aniso-slider');
  const anisoVal = document.getElementById('g18-aniso-val');
  const noiseSlider = document.getElementById('g18-noise-slider');
  const noiseVal = document.getElementById('g18-noise-val');
  const readout = document.getElementById('g18-lab-readout');

  let alignMode = modeSelect ? modeSelect.value : 'sqrt_whitened';
  let aniso = anisoSlider ? parseFloat(anisoSlider.value) : 3.2;
  let noiseLvl = noiseSlider ? parseFloat(noiseSlider.value) : 0.08;

  // Deterministic 16 paired concepts on the unit circle
  const N = 16;
  const BASE = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 + 0.12 * Math.sin(i * 1.9);
    return [Math.cos(a), Math.sin(a)];
  });

  function l2Norm(pts) {
    return pts.map(([x, y]) => {
      const n = Math.hypot(x, y) || 1e-12;
      return [x / n, y / n];
    });
  }

  function sqrtWhiten2D(pts) {
    const n = pts.length;
    let mx = 0, my = 0;
    for (const [x, y] of pts) { mx += x; my += y; }
    mx /= n; my /= n;
    const centered = pts.map(([x, y]) => [x - mx, y - my]);
    let c00 = 0, c01 = 0, c11 = 0;
    for (const [x, y] of centered) {
      c00 += x * x; c01 += x * y; c11 += y * y;
    }
    const cov = new Float64Array([c00 / n, c01 / n, c01 / n, c11 / n]);
    const { values, vectors } = jacobiSymEig(cov, 2);
    const v0 = [vectors[0], vectors[2]];
    const v1 = [vectors[1], vectors[3]];
    const s0 = 1 / Math.sqrt(Math.max(values[0], 1e-6));
    const s1 = 1 / Math.sqrt(Math.max(values[1], 1e-6));
    // Project onto eigenvectors, scale by Σ^{-1/2}, and map back to ZCA basis
    return l2Norm(centered.map(([x, y]) => {
      const p0 = (x * v0[0] + y * v0[1]) * s0;
      const p1 = (x * v1[0] + y * v1[1]) * s1;
      return [p0 * v0[0] + p1 * v1[0], p0 * v0[1] + p1 * v1[1]];
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const rotA = (18 * Math.PI) / 180;
    const rotB = (108 * Math.PI) / 180;

    // Anisotropic stretch along rotated axis + independent noise
    const rawA = BASE.map(([x, y], i) => {
      const sx = x * aniso;
      const sy = y / Math.sqrt(aniso);
      const jx = noiseLvl * Math.cos(i * 3.1 + 0.5);
      const jy = noiseLvl * Math.sin(i * 2.7 + 1.1);
      return [
        sx * Math.cos(rotA) - sy * Math.sin(rotA) + jx,
        sx * Math.sin(rotA) + sy * Math.cos(rotA) + jy,
      ];
    });
    const rawB = BASE.map(([x, y], i) => {
      const sx = x / Math.sqrt(aniso);
      const sy = y * aniso;
      const jx = noiseLvl * Math.sin(i * 4.3 + 0.2);
      const jy = noiseLvl * Math.cos(i * 1.9 + 0.8);
      return [
        sx * Math.cos(rotB) - sy * Math.sin(rotB) + jx,
        sx * Math.sin(rotB) + sy * Math.cos(rotB) + jy,
      ];
    });

    let A, B;
    if (alignMode === 'unaligned') {
      A = l2Norm(rawA);
      B = l2Norm(rawB);
    } else if (alignMode === 'unwhitened_procrustes') {
      A = l2Norm(rawA);
      const Bn = l2Norm(rawB);
      const fit = procrustes2D(A, Bn);
      A = A.map((p) => applyMat2(fit.Q, p));
      B = Bn;
    } else {
      A = sqrtWhiten2D(rawA);
      B = sqrtWhiten2D(rawB);
      const fit = procrustes2D(A, B);
      A = l2Norm(A.map((p) => applyMat2(fit.Q, p)));
    }

    // Compute Top-1 nearest-neighbor retrieval & mean diagonal cosine
    let hits = 0;
    let cosSum = 0;
    for (let i = 0; i < N; i++) {
      let bestJ = 0, bestD = -1e9;
      for (let j = 0; j < N; j++) {
        const d = A[i][0] * B[j][0] + A[i][1] * B[j][1];
        if (d > bestD) { bestD = d; bestJ = j; }
      }
      if (bestJ === i) hits++;
      cosSum += A[i][0] * B[i][0] + A[i][1] * B[i][1];
    }
    const top1 = hits / N;
    const meanCos = cosSum / N;

    // Left: Paired points on unit sphere S^1
    const cx = 195, cy = 175, R = 115;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < N; i++) {
      const ax = cx + A[i][0] * R, ay = cy - A[i][1] * R;
      const bx = cx + B[i][0] * R, by = cy - B[i][1] * R;
      ctx.strokeStyle = 'rgba(180, 175, 160, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.fillStyle = palette.blue;
      ctx.beginPath();
      ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Model A (blue) vs. Model B (orange) on S¹', cx, 28);

    // Right: Pairwise cosine similarity heatmap (16×16)
    const hx = 390, hy = 52, hs = 224;
    const cell = hs / N;
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const c = A[i][0] * B[j][0] + A[i][1] * B[j][1];
        const v = Math.max(0, (c + 1) / 2);
        ctx.fillStyle = i === j && c > 0.7
          ? `rgba(94, 168, 122, ${0.35 + 0.65 * v})`
          : `rgba(107, 164, 212, ${0.12 + 0.78 * v})`;
        ctx.fillRect(hx + j * cell, hy + i * cell, cell - 0.5, cell - 0.5);
      }
    }
    ctx.strokeStyle = palette.axis;
    ctx.strokeRect(hx, hy, hs, hs);

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Cross-Model Cosine Matrix (Diagonal = Matched)', hx + hs / 2, 28);
    ctx.fillStyle = palette.green;
    ctx.font = '12px "SF Mono", monospace';
    ctx.fillText(`Top-1 = ${hits}/${N} (${(top1 * 100).toFixed(1)}%) · diag cos = ${meanCos.toFixed(3)}`, hx + hs / 2, hy + hs + 28);

    if (readout) {
      readout.textContent = `mode = ${alignMode} · anisotropy = ${aniso.toFixed(1)}× · noise = ${noiseLvl.toFixed(2)} · Top-1 = ${hits}/${N} (${(top1 * 100).toFixed(1)}%) · mean diag cos = ${meanCos.toFixed(3)}`;
    }
  }

  if (modeSelect) {
    modeSelect.addEventListener('change', () => {
      alignMode = modeSelect.value;
      draw();
    });
  }
  if (anisoSlider) {
    anisoSlider.addEventListener('input', () => {
      aniso = parseFloat(anisoSlider.value);
      if (anisoVal) anisoVal.textContent = `${aniso.toFixed(1)}×`;
      draw();
    });
  }
  if (noiseSlider) {
    noiseSlider.addEventListener('input', () => {
      noiseLvl = parseFloat(noiseSlider.value);
      if (noiseVal) noiseVal.textContent = noiseLvl.toFixed(2);
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// ============================================================
// FIG 2: Real Gate 18 Empirical Explorer (Part A & Part B)
// ============================================================
(async () => {
  const canvas = document.getElementById('canvas-gate18-data');
  if (!canvas) return;
  const W = 720, H = 340;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const viewSelect = document.getElementById('g18-view-select');
  const repSelect = document.getElementById('g18-rep-select');
  const normSelect = document.getElementById('g18-norm-select');
  const readout = document.getElementById('g18-data-readout');

  let view = viewSelect ? viewSelect.value : 'part_a_test1';
  let rep = repSelect ? repSelect.value : 'mid_hidden';
  let normKind = normSelect ? normSelect.value : 'whitened_sqrt';

  let data = null;
  try {
    data = await loadLoheCoreData();
  } catch (err) {
    console.warn('[portable-memory-lab] load error:', err);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const g18 = data?.gate_18;
    if (!g18) return;

    const padL = 62, padR = 26, padT = 44, padB = 54;
    const pw = W - padL - padR, ph = H - padT - padB;
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.fillRect(padL, padT, pw, ph);
    ctx.strokeRect(padL, padT, pw, ph);

    if (view === 'part_a_test1') {
      const sweep = g18.part_a_cross_tokenizer.test1_heldout_chunk_id_dstar_sweep[rep]?.[normKind];
      if (!sweep) return;
      const ds = ['32', '64', '109', '128', '256'];

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Gate 18 Part A Test 1: Qwen3-8B ↔ R1-Distill-Llama-8B (${rep}, ${normKind})`, padL, 26);

      const gw = pw / ds.length;
      ds.forEach((dStr, i) => {
        const cell = sweep[dStr];
        const cx = padL + i * gw + gw * 0.5;
        const bw = 28;
        const hProc = cell.procrustes.top1 * (ph - 36);
        const hRand = cell.random_so.top1 * (ph - 36);

        ctx.fillStyle = dStr === '128' ? palette.green : palette.blue;
        ctx.fillRect(cx - bw / 2 - 6, padT + ph - hProc, bw, hProc);

        ctx.fillStyle = palette.burgundy;
        ctx.fillRect(cx + bw / 2 - 2, padT + ph - Math.max(3, hRand), 14, Math.max(3, hRand));

        ctx.fillStyle = palette.textFaint;
        ctx.font = '11px "SF Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(dStr === '128' ? 'D=128*' : `D=${dStr}`, cx, padT + ph + 16);
        ctx.fillStyle = dStr === '128' ? palette.green : palette.text;
        ctx.fillText(`${(cell.procrustes.top1 * 100).toFixed(1)}%`, cx - 6, padT + ph - hProc - 6);
      });

      const d128 = sweep['128'];
      const hits128 = Math.round(d128.procrustes.top1 * 200);
      if (readout) {
        readout.textContent = `Pre-specified D=128 (${rep}, ${normKind}): Procrustes Top-1 = ${hits128}/200 (${(d128.procrustes.top1 * 100).toFixed(1)}%), Top-4 = ${(d128.procrustes.top4 * 100).toFixed(0)}%, MRR@10 = ${d128.procrustes.mrr10.toFixed(4)} vs unaligned ${(d128.identity_unaligned.top1 * 100).toFixed(1)}%`;
      }
    } else if (view === 'part_b_base_chat') {
      const pb = g18.part_b_mla_base_to_chat;
      const layers = pb.per_layer_geometry || [];
      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gate 18 Part B: DeepSeek-V2-Lite Base → Chat (27 Layers R² & Procrustes Angle)', padL, 26);

      const drawLine = (key, col) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        layers.forEach((L, i) => {
          const x = padL + 14 + (i / Math.max(1, layers.length - 1)) * (pw - 28);
          const v = Math.max(0.5, Math.min(1.0, L[key]));
          const y = padT + ph - ((v - 0.5) / 0.5) * (ph - 26);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      };

      drawLine('r2_raw_c', palette.orange);
      drawLine('r2_proc_c', palette.green);
      drawLine('cos_proc_c', palette.blue);

      ctx.fillStyle = palette.blue;
      ctx.font = '11px "SF Mono", monospace';
      ctx.fillText('Blue: Procrustes cos(Base, Chat)', padL + 12, padT + ph - 38);
      ctx.fillStyle = palette.green;
      ctx.fillText(`Green: Procrustes R² (mean ${pb.latent_geometry_summary.mean_r2_procrustes_c.toFixed(4)})`, padL + 12, padT + ph - 22);
      ctx.fillStyle = palette.orange;
      ctx.fillText(`Orange: Raw identity R² (mean ${pb.latent_geometry_summary.mean_r2_raw_c.toFixed(4)})`, padL + 12, padT + ph - 6);

      if (readout) {
        readout.textContent = `DeepSeek-V2-Lite Base→Chat: raw R² = ${pb.latent_geometry_summary.mean_r2_raw_c.toFixed(4)} (20/20 S1N), Procrustes R² = ${pb.latent_geometry_summary.mean_r2_procrustes_c.toFixed(4)} (20/20, angle ${pb.latent_geometry_summary.mean_procrustes_angle_deg}°), random SO = 0/20 (+11.31 nats)`;
      }
    } else {
      // Part A Test 2 Confirmed Negative (16K Lazy JIT Q->Chunk)
      const t2 = g18.part_a_cross_tokenizer.test2_e2e_16k_lazy_jit_prefill;
      const keys = [
        ['model_b_exact_full_16k', 'Model B Exact 16K', palette.textFaint],
        ['platonic_atlas_chunk_jit_k16', 'Atlas Chunk k=16', palette.orange],
        ['platonic_atlas_chunk_jit_k8', 'Atlas Chunk k=8', palette.orange],
        ['platonic_stream_hidden_jit_k8', 'Stream Hidden k=8', palette.burgundy],
        ['platonic_m8_ir_key_jit_k16', 'M8 IR-Key k=16', palette.burgundy],
        ['model_b_native_radar_jit_k8', 'Model B Native Radar', palette.burgundy],
      ];

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gate 18 Part A Test 2 (Confirmed Negative): ~12K Mean-Pooled Q→Chunk JIT Prefill', padL, 26);

      keys.forEach(([k, label, col], idx) => {
        const arm = t2[k];
        const y = padT + 14 + idx * 36;
        ctx.fillStyle = palette.textSoft;
        ctx.font = '11px "SF Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(label, padL + 160, y + 16);

        const bx = padL + 170, bw = pw - 290;
        ctx.fillStyle = palette.bgSoft;
        ctx.fillRect(bx, y + 3, bw, 18);
        ctx.fillStyle = col;
        ctx.fillRect(bx, y + 3, bw * arm.s1n.acc, 18);

        ctx.fillStyle = palette.text;
        ctx.textAlign = 'left';
        ctx.fillText(`${arm.s1n.hits}/30 (${(arm.s1n.acc * 100).toFixed(1)}%)`, bx + bw + 10, y + 16);
      });

      if (readout) {
        readout.textContent = 'Test 2 Confirmed Negative: Exact full 16K = 30/30, while ALL 7 retrieval arms (including Model B native radar 0/30) score 0–5/30 — isolating the bottleneck to mean-pooled Q→Chunk scoring.';
      }
    }
  }

  if (viewSelect) viewSelect.addEventListener('change', () => { view = viewSelect.value; draw(); });
  if (repSelect) repSelect.addEventListener('change', () => { rep = repSelect.value; draw(); });
  if (normSelect) normSelect.addEventListener('change', () => { normKind = normSelect.value; draw(); });

  onThemeRedraw(draw);
  draw();
})();
