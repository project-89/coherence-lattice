import { setupHiDPICanvas, wireEquation, palette } from '../common.js';
import {
  loadLoheCoreData,
  registerTrack3Glossary,
  onThemeRedraw,
} from './lohecore-data.js';

registerTrack3Glossary();

wireEquation('eq-ir-radar', {
  kernel: {
    name: 'A(θ_m, B) — Dirichlet Boxcar Attenuation Kernel',
    pronounce: 'A of theta sub m and B',
    description: 'Exact magnitude of averaging B consecutive RoPE phase steps: |sin(B θ_m / 2)| / (B |sin(θ_m / 2)|). Slow IR modes stay near 1; fast UV modes collapse.',
    link: '/curriculum/coarse-graining/',
    linkLabel: 'Coarse-Graining & RG →',
  },
  cutoff: {
    name: 'θ_m B ≥ π / 2 — Analytical UV/IR Cutoff',
    pronounce: 'theta sub m times B at least pi over two',
    description: 'Analytical fixed-threshold band separation (no learned weights): planes with θ_m B ≥ π/2 dephase inside a block of size B (UV), while planes with θ_m B < π/2 remain phase-coherent (IR) as a 54-byte radar index.',
  },
  thetam: {
    name: 'θ_m = θ_base^{−2m / d_h} — RoPE Frequency Ladder',
    pronounce: 'theta sub m',
    description: 'Geometric frequency progression across 2D head planes m = 0…d_h/2 − 1 (e.g., θ_base = 1,000,000 in Qwen3-8B, giving 100/128 IR dims at B = 32; 98/128 in Llama; 400/512 in Gemma 4).',
    link: '/lohecore/01-transformer-anatomy.html',
    linkLabel: 'RoPE U(1) Clock Hands →',
  },
  Bblock: {
    name: 'B — Cold-KV Block Size',
    pronounce: 'block size B',
    description: 'Number of contiguous history tokens summarized by one IR centroid (B = 32 in M7+M8). Larger B shrinks hot radar memory while pushing more planes above the π/2 UV cutoff.',
  },
});

// ============================================================
// FIG 1: Live Analytical U(1) IR-Radar Attenuation Simulator
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-ir-radar');
  if (!canvas) return;
  const W = 720, H = 340;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const bSlider = document.getElementById('radar-b-slider');
  const bVal = document.getElementById('radar-b-val');
  const archSelect = document.getElementById('radar-arch-select');
  const readout = document.getElementById('radar-readout');

  let B = bSlider ? parseInt(bSlider.value, 10) : 32;
  let arch = archSelect ? archSelect.value : 'qwen3';

  const ARCHS = {
    qwen3: { label: 'Qwen3-8B (k_norm, θ_base=1e6, d_h=128)', dh: 128, base: 1e6, rule: 'ir_centroid_norm' },
    llama: { label: 'R1-Distill-Llama-8B (no k_norm, θ_base=5e5, d_h=128)', dh: 128, base: 5e5, rule: 'content_ir_only_box' },
    gemma4: { label: 'Gemma 4 26B (global SWA/full, θ_base=1e6, d_h=512)', dh: 512, base: 1e6, rule: 'ir_centroid_norm' },
  };

  function dirichletAtten(theta, blockSize) {
    if (theta * blockSize < 1e-6) return 1.0;
    const half = 0.5 * theta;
    const denom = blockSize * Math.abs(Math.sin(half));
    if (denom < 1e-12) return 1.0;
    return Math.abs(Math.sin(blockSize * half)) / denom;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const cfg = ARCHS[arch] || ARCHS.qwen3;
    const nPairs = cfg.dh / 2;
    const padL = 62, padR = 26, padT = 46, padB = 54;
    const pw = W - padL - padR, ph = H - padT - padB;
    const curveTopPad = 34;

    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.fillRect(padL, padT, pw, ph);
    ctx.strokeRect(padL, padT, pw, ph);

    let irPairs = 0;
    let cutoffIdx = nPairs;
    const pts = [];
    for (let m = 0; m < nPairs; m++) {
      const thetaM = Math.pow(cfg.base, (-2 * m) / cfg.dh);
      const A = dirichletAtten(thetaM, B);
      const isUV = thetaM * B >= Math.PI / 2;
      if (!isUV) irPairs++;
      else if (cutoffIdx === nPairs) cutoffIdx = m;
      pts.push({ m, thetaM, A, isUV });
    }

    // Find first IR index (since m=0 is highest frequency UV, and m increases -> IR)
    let firstIR = nPairs;
    for (let m = 0; m < nPairs; m++) {
      if (!pts[m].isUV) { firstIR = m; break; }
    }

    // Shade UV vs IR regions
    const splitX = padL + (firstIR / Math.max(1, nPairs - 1)) * pw;
    ctx.fillStyle = 'rgba(209, 122, 151, 0.10)';
    ctx.fillRect(padL, padT, Math.max(0, splitX - padL), ph);
    ctx.fillStyle = 'rgba(94, 168, 122, 0.10)';
    ctx.fillRect(splitX, padT, Math.max(0, padL + pw - splitX), ph);

    // Cutoff vertical line θ_m * B = π/2
    ctx.strokeStyle = palette.burgundy;
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(splitX, padT);
    ctx.lineTo(splitX, padT + ph);
    ctx.stroke();
    ctx.setLineDash([]);

    // Attenuation curve A(θ_m, B)
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach((pt, i) => {
      const x = padL + (i / Math.max(1, nPairs - 1)) * pw;
      const y = padT + ph - pt.A * (ph - curveTopPad);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Sample points
    const stride = Math.max(1, Math.floor(nPairs / 32));
    for (let i = 0; i < nPairs; i += stride) {
      const pt = pts[i];
      const x = padL + (i / Math.max(1, nPairs - 1)) * pw;
      const y = padT + ph - pt.A * (ph - curveTopPad);
      ctx.fillStyle = pt.isUV ? palette.burgundy : palette.green;
      ctx.beginPath();
      ctx.arc(x, y, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }

    const irDims = irPairs * 2;
    const uvDims = cfg.dh - irDims;
    // Radar bytes per block (fp16 IR centroid: 2 bytes/dim or int8/fp8; Quest full min/max fp16=2*dh)
    // Match Gate 11A bytes_per_block scaling: at d_h=128, IR centroid = 54B (Qwen3 ~100 IR dims quantized/packed) vs 136B Quest
    const centroidBytes = Math.round((irDims / 100) * 54);
    const questBytes = Math.round((cfg.dh / 128) * 136);
    // Hot KV savings ratio when keeping B tokens in 3-bit KIVI cold + radar hot
    const hotSavings = (cfg.dh * B * 2) / Math.max(16, centroidBytes + 8);

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${cfg.label} · Analytical Cutoff θ_m·B = π/2`, padL, 24);

    ctx.fillStyle = palette.burgundy;
    ctx.font = '11px "SF Mono", monospace';
    const uvText = (splitX - padL) < 160 ? `UV (${uvDims} dims)` : `UV dephased (${uvDims} dims)`;
    ctx.fillText(uvText, padL + 8, padT + 17);
    ctx.fillStyle = palette.green;
    ctx.textAlign = 'right';
    ctx.fillText(`IR coherent (${irDims}/${cfg.dh} dims)`, padL + pw - 8, padT + 17);

    ctx.fillStyle = palette.textFaint;
    ctx.textAlign = 'center';
    ctx.fillText(`RoPE frequency plane index m = 0 (fast UV) → ${nPairs - 1} (slow IR)`, padL + pw / 2, padT + ph + 24);

    if (readout) {
      readout.textContent = `B = ${B} · IR dims = ${irDims}/${cfg.dh} · rule = ${cfg.rule} · radar ≈ ${centroidBytes} B/blk (vs ${questBytes} B Quest) · theoretical hot ratio ≈ ${hotSavings.toFixed(1)}×`;
    }
  }

  if (bSlider) {
    bSlider.addEventListener('input', () => {
      B = parseInt(bSlider.value, 10);
      if (bVal) bVal.textContent = String(B);
      draw();
    });
  }
  if (archSelect) {
    archSelect.addEventListener('change', () => {
      arch = archSelect.value;
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// ============================================================
// FIG 2: RG Semantic IVF vs Contiguous Tree Needle Dilution
// ============================================================
(async () => {
  const canvas = document.getElementById('canvas-semantic-ivf');
  if (!canvas) return;
  const W = 720, H = 310;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const modeSelect = document.getElementById('ivf-mode-select');
  const posSlider = document.getElementById('ivf-pos-slider');
  const posVal = document.getElementById('ivf-pos-val');
  const readout = document.getElementById('ivf-readout');

  let mode = modeSelect ? modeSelect.value : 'semantic_ivf';
  let needleBlk = posSlider ? parseInt(posSlider.value, 10) : 19;

  let data = null;
  try {
    data = await loadLoheCoreData();
  } catch (err) {
    console.warn('[radar-fold-lab] load error:', err);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const p3 = data?.gates_16_17?.gate16a?.part3?.arms;
    const padL = 24, padR = 24, padT = 46;

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(
      mode === 'semantic_ivf'
        ? 'RG Semantic IVF (p=6, B=32 IR): 20/20 strict 1-needle, 214.3 nodes (4.74× reduction)'
        : 'Contiguous Tree (8× B=32 → B=256): 15-token needle diluted → 10/20 recall',
      padL,
      26
    );

    // Draw 32 coarse blocks (representing 32K = 1024 fine blocks grouped in 32 chunks)
    const nGrid = 32;
    const cellW = (W - padL - padR) / nGrid;
    const barY = padT + 30;
    const barH = 48;

    ctx.fillStyle = palette.textFaint;
    ctx.font = '10.5px "SF Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Schematic needle-dilution illustration (32 coarse sectors · measured 20-trial data below)', padL, barY - 8);

    for (let i = 0; i < nGrid; i++) {
      const x = padL + i * cellW;
      const isNeedle = i === needleBlk;
      const isSelected = mode === 'semantic_ivf'
        ? (isNeedle || i % 5 === needleBlk % 5) // semantic cluster hits needle + related semantic neighbors
        : (Math.floor(i / 4) === Math.floor(needleBlk / 4) && !isNeedle ? false : isNeedle);

      // Signal strength in parent summary
      const snr = isNeedle ? (mode === 'semantic_ivf' ? 0.94 : 0.18) : 0.14 + 0.08 * Math.sin(i * 1.7);
      ctx.fillStyle = isNeedle
        ? (mode === 'semantic_ivf' ? palette.green : palette.burgundy)
        : (isSelected && mode === 'semantic_ivf' ? 'rgba(107, 164, 212, 0.55)' : palette.bg);
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.fillRect(x + 1, barY + barH * (1 - snr), cellW - 2, barH * snr);
      ctx.strokeRect(x + 1, barY, cellW - 2, barH);
    }

    // Bottom measured Gate 16A Part 3 comparison bars
    const arms = [
      {
        label: 'Flat IR (k=16, 1016 nodes)',
        nodes: p3?.flat_ir_k16_1016nodes?.measured_nodes_scanned ?? 1016,
        acc: p3?.flat_ir_k16_1016nodes?.strict_1n_n20?.acc ?? 1.0,
        col: palette.blue,
      },
      {
        label: 'Contiguous Tree (255 nodes)',
        nodes: p3?.contiguous_tree_m16_255nodes?.measured_nodes_scanned ?? 255,
        acc: p3?.contiguous_tree_m16_255nodes?.strict_1n_n20?.acc ?? 0.5,
        col: palette.burgundy,
      },
      {
        label: 'RG Semantic IVF (p=6, 4.74×)',
        nodes: p3?.semantic_ivf_ultra_ir_p6?.measured_nodes_scanned ?? 214.3,
        acc: p3?.semantic_ivf_ultra_ir_p6?.strict_1n_n20?.acc ?? 1.0,
        col: palette.green,
      },
    ];

    arms.forEach((a, idx) => {
      const y = 162 + idx * 42;
      const isActive = (mode === 'semantic_ivf' && idx === 2) || (mode === 'contiguous_tree' && idx === 1);
      ctx.fillStyle = isActive ? palette.text : palette.textSoft;
      ctx.font = `${isActive ? '700' : '400'} 11px "SF Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.fillText(a.label, padL, y + 14);

      const bx = 244, bw = 196;
      ctx.fillStyle = palette.bg;
      ctx.strokeStyle = isActive ? a.col : palette.grid;
      ctx.lineWidth = isActive ? 2 : 1;
      ctx.fillRect(bx, y + 2, bw, 18);
      ctx.strokeRect(bx, y + 2, bw, 18);
      ctx.fillStyle = a.col;
      ctx.fillRect(bx, y + 2, bw * a.acc, 18);

      ctx.fillStyle = palette.textSoft;
      ctx.font = '11px "SF Mono", monospace';
      ctx.fillText(`${(a.acc * 100).toFixed(0)}% (20-trial) · ${a.nodes} nodes`, bx + bw + 12, y + 15);
    });

    if (readout) {
      readout.textContent = mode === 'semantic_ivf'
        ? `RG Semantic IVF (needle sector #${needleBlk}): 20/20 = 100% strict 1N · 214.3 nodes (4.74× fewer than 1016) · McNemar vs Tree p = 0.0020`
        : `Contiguous Tree (needle sector #${needleBlk}): 15-tok needle diluted in B=256 average → 10/20 = 50% recall (255 nodes scanned)`;
    }
  }

  if (modeSelect) {
    modeSelect.addEventListener('change', () => {
      mode = modeSelect.value;
      draw();
    });
  }
  if (posSlider) {
    posSlider.addEventListener('input', () => {
      needleBlk = parseInt(posSlider.value, 10);
      if (posVal) posVal.textContent = String(needleBlk);
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// ============================================================
// FIG 3: Multi-Family Gate 15–17 Benchmark Explorer
// ============================================================
(async () => {
  const canvas = document.getElementById('canvas-gate16-bench');
  if (!canvas) return;
  const W = 720, H = 320;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const famSelect = document.getElementById('bench-family-select');
  const readout = document.getElementById('bench-readout');
  let fam = famSelect ? famSelect.value : 'gate16a_qwen3';

  let data = null;
  try {
    data = await loadLoheCoreData();
  } catch (err) {
    console.warn('[radar-fold-lab] bench load error:', err);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const g = data?.gates_16_17;
    if (!g) return;

    let title = '';
    let bars = [];
    let summary = '';

    if (fam === 'gate16a_qwen3') {
      const arms = g.gate16a.part1.arms;
      title = 'Gate 16A Part 1: Qwen3-8B (n=50 strict-1N / n=30 10-decoy, KIVI-3 cold)';
      bars = [
        { label: 'Exact Full KV', val: arms.exact_full_kv.strict_1n_n50.acc, sub: '50/50', col: palette.textFaint },
        { label: 'IR-Radar k=8', val: arms.ir_centroid_clean_k8_kivi3.strict_1n_n50.acc, sub: '48/50 (21/30 dec)', col: palette.green },
        { label: 'IR-Radar k=4', val: arms.ir_centroid_clean_k4_kivi3.strict_1n_n50.acc, sub: '45/50 (p=7.46e-11)', col: palette.green },
        { label: 'Quest Box k=4', val: arms.quest_box_k4_kivi3.strict_1n_n50.acc, sub: '7/50 (1/30 dec)', col: palette.orange },
        { label: 'SnapKV M=256', val: arms.snapkv_global_M256.strict_1n_n50.acc, sub: '0/50', col: palette.burgundy },
        { label: 'H2O M=256', val: arms.h2o_global_M256.strict_1n_n50.acc, sub: '0/50', col: palette.burgundy },
      ];
      summary = 'Qwen3-8B: IR-Radar k=4 beats Quest k=4 (45/50 vs 7/50, p=7.46e-11); streaming k=16 reaches 20/20 (85% decoy)';
    } else if (fam === 'gate16b_gemma4') {
      const arms = g.gate16b.part_a_gemma4_26b.clean_radar_16k_n50.arms;
      title = 'Gate 16B Part A: Gemma 4 26B MoE (16K strict-1N, n=50)';
      bars = [
        { label: 'Exact Full KV', val: arms.exact_full_kv.strict_1n_n50.acc, sub: '50/50', col: palette.textFaint },
        { label: 'IR-Radar k=8', val: arms.ir_centroid_clean_k8_kivi3.strict_1n_n50.acc, sub: '50/50 (13/20 dec)', col: palette.green },
        { label: 'IR-Radar k=4', val: arms.ir_centroid_clean_k4_kivi3.strict_1n_n50.acc, sub: '50/50 (p=1.42e-14)', col: palette.green },
        { label: 'Quest Box k=4', val: arms.quest_box_k4_kivi3.strict_1n_n50.acc, sub: '3/50', col: palette.orange },
        { label: 'Window-only k=0', val: arms.window_only_k0.strict_1n_n50.acc, sub: '0/50', col: palette.burgundy },
      ];
      summary = 'Gemma 4 26B: IR-Radar k=4 achieves 50/50 (100%) vs Quest k=4 3/50 (McNemar p = 1.42e-14)';
    } else if (fam === 'gate16b_qwen30b') {
      const arms = g.gate16b.part_b_qwen3_30b_a3b.clean_radar_16k_n30.arms;
      title = 'Gate 16B Part B: Qwen3-30B-A3B MoE (Honest Tie at k=4, p=1.0)';
      bars = [
        { label: 'Exact Full KV', val: arms.exact_full_kv.strict_1n_n30.acc, sub: '30/30', col: palette.textFaint },
        { label: 'IR-Radar k=8', val: arms.ir_centroid_clean_k8_kivi3.strict_1n_n30.acc, sub: '28/30 (15/20 dec)', col: palette.green },
        { label: 'Quest Box k=4', val: arms.quest_box_k4_kivi3.strict_1n_n30.acc, sub: '28/30 (10/20 dec)', col: palette.blue },
        { label: 'IR-Radar k=4', val: arms.ir_centroid_clean_k4_kivi3.strict_1n_n30.acc, sub: '27/30 (tie p=1.0)', col: palette.orange },
        { label: 'Window-only k=0', val: arms.window_only_k0.strict_1n_n30.acc, sub: '0/30', col: palette.burgundy },
      ];
      summary = 'Qwen3-30B-A3B: Honest statistical tie at k=4 (27/30 vs Quest 28/30, p=1.0); k=8 reaches 75% decoy';
    } else if (fam === 'gate17a_mla') {
      const arms = g.gate17.part_a_mla.arms;
      title = 'Gate 17A: DeepSeek-V2-Lite MLA (554/576 IR dims, exact absorbed KL=0.0007)';
      bars = [
        { label: 'Exact Full KV', val: arms.exact_full_kv.strict_1n_n30.acc, sub: '30/30', col: palette.textFaint },
        { label: 'MLA IR k=16', val: arms.mla_ir_centroid_clean_k16_kivi3.strict_1n_n30.acc, sub: '28/30 (93.3%)', col: palette.green },
        { label: 'MLA IR k=4', val: arms.mla_ir_centroid_clean_k4_kivi3.strict_1n_n30.acc, sub: '23/30 (p=4.77e-7)', col: palette.green },
        { label: 'Quest Box k=8', val: arms.quest_latent_box_k8_kivi3.strict_1n_n30.acc, sub: '2/30', col: palette.orange },
        { label: 'Quest Box k=4', val: arms.quest_latent_box_k4_kivi3.strict_1n_n30.acc, sub: '1/30', col: palette.burgundy },
      ];
      summary = 'DeepSeek-V2-Lite MLA: 23/30 at k=4 (vs Quest 1/30, p=4.77e-7) and 28/30 (93.3%) at k=16; note 512/534 NoPE dominance';
    } else if (fam === 'gate17d_64k') {
      const arms = g.gate17.part_d_64k_rebasing.arms;
      title = 'Gate 17D: 64K Content-Rebased Streaming (beyond 40K native window, 0.39% history)';
      bars = [
        { label: 'Native 64K Exact', val: arms.native_ood_exact_64k.strict_64k_1n_n12.acc, sub: '12/12 (100% hist)', col: palette.textFaint },
        { label: 'Rebased IR k=16', val: arms.content_rebased_ir_k16_kivi3_64k.strict_64k_1n_n12.acc, sub: '12/12 (0.78% hist)', col: palette.green },
        { label: 'Rebased IR k=8', val: arms.content_rebased_ir_k8_kivi3_64k.strict_64k_1n_n12.acc, sub: '12/12 (0.39% hist)', col: palette.green },
        { label: 'Window Rebased k=0', val: arms.window_only_rebased_64k.strict_64k_1n_n12.acc, sub: '0/12', col: palette.burgundy },
      ];
      summary = 'Gate 17D 64K Rebasing: 12/12 strict recall attending to 0.39% of 65,540-token history (non-inferiority vs native 12/12)';
    }

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, 24, 28);

    const x0 = 158, maxW = 300, rowH = 42;
    bars.forEach((b, i) => {
      const y = 52 + i * rowH;
      ctx.fillStyle = palette.textSoft;
      ctx.font = '11px "SF Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(b.label, x0 - 10, y + 18);

      ctx.fillStyle = palette.bg;
      ctx.strokeStyle = palette.grid;
      ctx.lineWidth = 1;
      ctx.fillRect(x0, y + 3, maxW, 22);
      ctx.strokeRect(x0, y + 3, maxW, 22);

      ctx.fillStyle = b.col;
      ctx.fillRect(x0, y + 3, maxW * Math.max(0, Math.min(1, b.val)), 22);

      ctx.fillStyle = palette.text;
      ctx.textAlign = 'left';
      ctx.fillText(`${(b.val * 100).toFixed(1)}% · ${b.sub}`, x0 + maxW + 12, y + 18);
    });

    if (readout) readout.textContent = summary;
  }

  if (famSelect) {
    famSelect.addEventListener('change', () => {
      fam = famSelect.value;
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();
