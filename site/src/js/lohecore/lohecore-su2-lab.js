import { setupHiDPICanvas, wireEquation, palette } from '../common.js';
import {
  loadLoheCoreData,
  registerTrack3Glossary,
  dot,
  normalize,
  quatFromAxisAngle,
  quatMul,
  quatRotateVec,
  onThemeRedraw,
} from './lohecore-data.js';

registerTrack3Glossary();

wireEquation('eq-lohecore-manifold', {
  manifold: {
    name: 'M_LC = S^{D/2−1} × SU(2)^{D/8} — LoheCore Product Manifold',
    pronounce: 'M sub L C',
    description: 'Factors representation geometry into a static semantic sphere S^{D/2−1} (atlas) and isometric spinor transport fibers SU(2)^{D/8}.',
    link: '/curriculum/sections/07-rotation-groups.html',
    linkLabel: 'Rotation Groups & SU(2) →',
  },
  clet: {
    name: 'C_{≤t}^{(s)} = (1/t) Σ_{τ≤t} z_τ^{(s)} (z_τ^{(s)})^T — Causal Prefix Tensor',
    pronounce: 'C less-or-equal t',
    description: 'Running rank-one outer product across tokens τ ≤ t only. Computes nematic repulsion strictly causally with verified 0.0e+00 future leak.',
    link: '/manifold/03-causal-steering-e1-e5.html',
    linkLabel: 'Causal Prefix in Track 2 →',
  },
  gammanem: {
    name: 'γ_nem — Nematic Anti-Collapse Repulsion Strength',
    pronounce: 'gamma nematic',
    description: 'Prevents purely attractive spherical Lohe updates from collapsing representations to rank-1 unison as depth S grows.',
  },
  zt: {
    name: 'z_t^{(s)} ∈ S^{D/2−1} — Depth-s Token State on Base Sphere',
    pronounce: 'z sub t at depth s',
    description: 'Normalized state vector updated by tangential projection onto T_{z_t} S^{D/2−1} and retracted back onto the sphere.',
  },
});

// ============================================================
// FIG 1: Live Causal Prefix C_{<=t} Anti-Collapse & Zero-Leak Lab
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-causal-prefix');
  if (!canvas) return;
  const W = 720, H = 330;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const gammaSlider = document.getElementById('lc-gamma-slider');
  const gammaVal = document.getElementById('lc-gamma-val');
  const depthSlider = document.getElementById('lc-depth-slider');
  const depthVal = document.getElementById('lc-depth-val');
  const perturbBtn = document.getElementById('lc-perturb-btn');
  const readout = document.getElementById('lc-prefix-readout');

  let gammaNem = gammaSlider ? parseFloat(gammaSlider.value) : 6.0;
  let maxDepth = depthSlider ? parseInt(depthSlider.value, 10) : 12;
  let futurePerturbed = false;

  const T = 16;
  const D = 8;
  const PROBE_T = 7; // inspect leakage on prefix <= 7 when token 11 is perturbed

  function initTokens(perturbFuture) {
    const toks = [];
    for (let t = 0; t < T; t++) {
      const v = new Float64Array(D);
      for (let k = 0; k < D; k++) {
        v[k] = Math.sin((t + 1) * (k + 1.3) * 0.71) + 0.4 * Math.cos(t * 1.9 - k);
      }
      if (perturbFuture && t === 11) {
        for (let k = 0; k < D; k++) v[k] = -v[(k + 3) % D] * 2.5;
      }
      toks.push(normalize(v));
    }
    return toks;
  }

  function integrateTrajectory(perturbFuture) {
    let Z = initTokens(perturbFuture);
    const prCurve = [];
    const dt = 0.15;
    const substeps = 5;
    const betaAtt = 0.8;

    const computePR = (vecs) => {
      let tr = 0, fro = 0;
      for (let i = 0; i < vecs.length; i++) {
        for (let j = 0; j < vecs.length; j++) {
          const g = dot(vecs[i], vecs[j]);
          if (i === j) tr += g;
          fro += g * g;
        }
      }
      return (tr * tr) / (fro + 1e-12);
    };

    prCurve.push(computePR(Z));

    for (let s = 1; s <= maxDepth; s++) {
      for (let sub = 0; sub < substeps; sub++) {
        const nextZ = [];
        // Running causal outer product C_{<=t} updated strictly sequentially from τ <= t
        const C = new Float64Array(D * D);
        for (let t = 0; t < T; t++) {
          for (let a = 0; a < D; a++) {
            for (let b = 0; b < D; b++) {
              C[a * D + b] += Z[t][a] * Z[t][b];
            }
          }
          // Causal attention attraction from tau <= t
          const gAtt = new Float64Array(D);
          let wSum = 0;
          for (let tau = 0; tau <= t; tau++) {
            const w = Math.exp(betaAtt * dot(Z[t], Z[tau]));
            wSum += w;
            for (let k = 0; k < D; k++) gAtt[k] += w * Z[tau][k];
          }
          for (let k = 0; k < D; k++) gAtt[k] /= wSum;

          // Causal nematic repulsion: -(gamma / (t+1)) * C_{<=t} z_t
          const gTot = new Float64Array(D);
          const invCount = 1 / (t + 1);
          for (let a = 0; a < D; a++) {
            let cz = 0;
            for (let b = 0; b < D; b++) cz += C[a * D + b] * Z[t][b];
            gTot[a] = gAtt[a] - gammaNem * invCount * cz;
          }

          // Tangential projection onto T_{z_t} S^{D-1} + retraction
          const radial = dot(gTot, Z[t]);
          const upd = new Float64Array(D);
          for (let k = 0; k < D; k++) {
            upd[k] = Z[t][k] + dt * (gTot[k] - radial * Z[t][k]);
          }
          nextZ.push(normalize(upd));
        }
        Z = nextZ;
      }
      prCurve.push(computePR(Z));
    }
    return { Z, prCurve };
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const base = integrateTrajectory(false);
    const pert = integrateTrajectory(true);

    // Exact causal leak check on prefix tau <= PROBE_T
    let maxPrefixLeak = 0;
    for (let t = 0; t <= PROBE_T; t++) {
      let d2 = 0;
      for (let k = 0; k < D; k++) {
        const diff = base.Z[t][k] - pert.Z[t][k];
        d2 += diff * diff;
      }
      maxPrefixLeak = Math.max(maxPrefixLeak, Math.sqrt(d2));
    }
    // Check that future token t=11 actually changed
    let futureDelta = 0;
    for (let k = 0; k < D; k++) {
      futureDelta += Math.pow(base.Z[11][k] - pert.Z[11][k], 2);
    }
    futureDelta = Math.sqrt(futureDelta);

    const padL = 62, padR = 26, padT = 44, padB = 54;
    const pw = W - padL - padR, ph = H - padT - padB;
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.fillRect(padL, padT, pw, ph);
    ctx.strokeRect(padL, padT, pw, ph);

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`Causal Prefix C_{≤t} Anti-Collapse (D=${D}, T=${T}) · Strict Future Leak = ${maxPrefixLeak.toExponential(1)}`, padL, 26);

    const activeCurve = futurePerturbed ? pert.prCurve : base.prCurve;
    const maxPR = Math.max(D, ...activeCurve, 6);

    // Draw reference collapsed curve (gamma = 0)
    const savedGamma = gammaNem;
    gammaNem = 0;
    const collapsed = integrateTrajectory(false).prCurve;
    gammaNem = savedGamma;

    ctx.strokeStyle = palette.burgundy;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    collapsed.forEach((pr, s) => {
      const x = padL + 16 + (s / maxDepth) * (pw - 32);
      const y = padT + ph - (pr / maxPR) * (ph - 26);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Active curve
    ctx.strokeStyle = palette.green;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    activeCurve.forEach((pr, s) => {
      const x = padL + 16 + (s / maxDepth) * (pw - 32);
      const y = padT + ph - (pr / maxPR) * (ph - 26);
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    activeCurve.forEach((pr, s) => {
      const x = padL + 16 + (s / maxDepth) * (pw - 32);
      const y = padT + ph - (pr / maxPR) * (ph - 26);
      ctx.fillStyle = palette.green;
      ctx.beginPath();
      ctx.arc(x, y, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });

    const finalPR = activeCurve[activeCurve.length - 1];
    const colPR = collapsed[collapsed.length - 1];

    ctx.fillStyle = palette.green;
    ctx.font = '11px "SF Mono", monospace';
    ctx.fillText(`Active γ_nem = ${gammaNem.toFixed(1)} → PR(S=${maxDepth}) = ${finalPR.toFixed(2)}`, padL + 14, padT + 20);
    ctx.fillStyle = palette.burgundy;
    ctx.fillText(`Unrepelled γ_nem = 0 → PR(S=${maxDepth}) = ${colPR.toFixed(2)} (collapse)`, padL + 14, padT + 38);
    ctx.fillStyle = palette.blue;
    ctx.fillText(
      `Perturb t=11 (||Δz_11||=${futureDelta.toFixed(2)}): max ||Δz_{≤${PROBE_T}}|| = ${maxPrefixLeak.toExponential(1)}`,
      padL + 14,
      padT + 56
    );

    ctx.fillStyle = palette.textFaint;
    ctx.textAlign = 'center';
    ctx.fillText(`Depth step s = 0 → ${maxDepth}`, padL + pw / 2, padT + ph + 24);

    if (readout) {
      readout.textContent = `γ_nem = ${gammaNem.toFixed(1)} · S = ${maxDepth} · PR = ${finalPR.toFixed(2)} (vs γ=0: ${colPR.toFixed(2)}) · future perturbed = ${futurePerturbed ? 'YES (t=11)' : 'no'} · prefix leak = ${maxPrefixLeak.toExponential(1)}`;
    }
  }

  if (gammaSlider) {
    gammaSlider.addEventListener('input', () => {
      gammaNem = parseFloat(gammaSlider.value);
      if (gammaVal) gammaVal.textContent = gammaNem.toFixed(1);
      draw();
    });
  }
  if (depthSlider) {
    depthSlider.addEventListener('input', () => {
      maxDepth = parseInt(depthSlider.value, 10);
      if (depthVal) depthVal.textContent = String(maxDepth);
      draw();
    });
  }
  if (perturbBtn) {
    perturbBtn.addEventListener('click', () => {
      futurePerturbed = !futurePerturbed;
      perturbBtn.textContent = futurePerturbed ? 'Restore Future Token t=11' : 'Perturb Future Token t=11';
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// ============================================================
// FIG 2: SU(2) Spinor Fiber vs Abelian T² Composition Lab
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-su2-fiber');
  if (!canvas) return;
  const W = 720, H = 310;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const aSlider = document.getElementById('su2-alpha-slider');
  const aVal = document.getElementById('su2-alpha-val');
  const bSlider = document.getElementById('su2-beta-slider');
  const bVal = document.getElementById('su2-beta-val');
  const modeBtn = document.getElementById('su2-mode-btn');
  const readout = document.getElementById('su2-readout');

  let alphaDeg = aSlider ? parseFloat(aSlider.value) : 75;
  let betaDeg = bSlider ? parseFloat(bSlider.value) : 65;
  let showAbelian = false;

  const DEG = Math.PI / 180;

  function drawSphereVec(cx, cy, r, vec, title, col, sub) {
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // Equator ellipse for 3D cue
    ctx.strokeStyle = palette.grid;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Orthographic projection (x, y with z depth hint)
    const px = cx + vec[0] * (r - 12);
    const py = cy - vec[2] * (r - 12) + vec[1] * 22;

    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, cx, cy - r - 14);
    ctx.fillStyle = palette.textFaint;
    ctx.font = '10.5px "SF Mono", monospace';
    ctx.fillText(sub, cx, cy + r + 20);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const v0 = [0, 0, 1]; // initial north pole spinor direction

    let v12, v21, commDist;
    if (showAbelian) {
      // Abelian T^2: two rotations around same Z-axis commute identically
      const q1 = quatFromAxisAngle([0, 0, 1], alphaDeg * DEG);
      const q2 = quatFromAxisAngle([0, 0, 1], betaDeg * DEG);
      // Apply planar rotation in x-z plane so motion is visible
      const qx1 = quatFromAxisAngle([0, 1, 0], alphaDeg * DEG);
      const qx2 = quatFromAxisAngle([0, 1, 0], betaDeg * DEG);
      v12 = quatRotateVec(quatMul(qx1, qx2), v0);
      v21 = quatRotateVec(quatMul(qx2, qx1), v0);
      commDist = Math.hypot(v12[0] - v21[0], v12[1] - v21[1], v12[2] - v21[2]);
      void q1; void q2;
    } else {
      // Non-Abelian SU(2): g1 around X, g2 around Y
      const g1 = quatFromAxisAngle([1, 0, 0], alphaDeg * DEG);
      const g2 = quatFromAxisAngle([0, 1, 0], betaDeg * DEG);
      const g12 = quatMul(g1, g2);
      const g21 = quatMul(g2, g1);
      v12 = quatRotateVec(g12, v0);
      v21 = quatRotateVec(g21, v0);
      commDist = Math.hypot(v12[0] - v21[0], v12[1] - v21[1], v12[2] - v21[2]);
    }

    drawSphereVec(145, 145, 76, v0, 'Initial Fiber State v₀', palette.textFaint, '[0, 0, 1]');
    drawSphereVec(
      360,
      145,
      76,
      v12,
      showAbelian ? 'Abelian T²: R_1 · R_2 v₀' : 'SU(2): g₁ · g₂ v₀',
      palette.blue,
      `[${v12.map((x) => x.toFixed(2)).join(', ')}]`
    );
    drawSphereVec(
      575,
      145,
      76,
      v21,
      showAbelian ? 'Abelian T²: R_2 · R_1 v₀' : 'SU(2): g₂ · g₁ v₀',
      palette.orange,
      `[${v21.map((x) => x.toFixed(2)).join(', ')}]`
    );

    ctx.fillStyle = commDist > 0.01 ? palette.orange : palette.green;
    ctx.font = '600 12px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      `||g₁g₂v₀ − g₂g₁v₀|| = ${commDist.toFixed(4)} (${showAbelian ? 'Abelian commute = 0' : 'non-Abelian SU(2) holonomy'})`,
      W / 2,
      284
    );

    if (readout) {
      readout.textContent = `fiber = ${showAbelian ? 'Abelian T²' : 'Non-Abelian SU(2)'} · α = ${alphaDeg.toFixed(0)}° · β = ${betaDeg.toFixed(0)}° · ||(g₁g₂ − g₂g₁)v₀|| = ${commDist.toFixed(4)}`;
    }
  }

  if (aSlider) {
    aSlider.addEventListener('input', () => {
      alphaDeg = parseFloat(aSlider.value);
      if (aVal) aVal.textContent = `${alphaDeg.toFixed(0)}°`;
      draw();
    });
  }
  if (bSlider) {
    bSlider.addEventListener('input', () => {
      betaDeg = parseFloat(bSlider.value);
      if (bVal) bVal.textContent = `${betaDeg.toFixed(0)}°`;
      draw();
    });
  }
  if (modeBtn) {
    modeBtn.addEventListener('click', () => {
      showAbelian = !showAbelian;
      modeBtn.textContent = showAbelian ? 'Switch to Non-Abelian SU(2)' : 'Compare Abelian T²';
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();

// ============================================================
// FIG 3: Gate 19C / 19D / 19E Audited Ledger & Chart
// ============================================================
(async () => {
  const canvas = document.getElementById('canvas-gate19-ledger');
  if (!canvas) return;
  const W = 720, H = 330;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const gateSelect = document.getElementById('g19-gate-select');
  const readout = document.getElementById('g19-readout');
  let gateKey = gateSelect ? gateSelect.value : 'gate19e';

  let data = null;
  try {
    data = await loadLoheCoreData();
  } catch (err) {
    console.warn('[lohecore-su2-lab] load error:', err);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const g19 = data?.lohecore_gate19;
    if (!g19) return;

    const padL = 56, padR = 24, padT = 44, padB = 46;
    const pw = W - padL - padR, ph = H - padT - padB;
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = palette.grid;
    ctx.fillRect(padL, padT, pw, ph);
    ctx.strokeRect(padL, padT, pw, ph);

    if (gateKey === 'gate19e') {
      const desc = g19.gate19e.descriptive_arm_summary;
      const arms = [
        ['lohe_v4_12L_param_matched', 'LoheCore v4 12L (Z_math)', palette.green],
        ['split_fiber_llama_12L', 'Split-Fiber Llama 12L', palette.blue],
        ['lohe_v4_unified_platonic', 'LoheCore v4 Unified (3.17M)', palette.orange],
        ['lohe_v4_nematic_only', 'LoheCore v4 Nematic-Only', palette.orange],
        ['lohe_v3_su2_baseline', 'LoheCore v3 SU(2) Baseline', palette.burgundy],
      ];

      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gate 19E (Opus Pass 6): 3/5 Holm PASS · ctx256 Perplexity (lower is better)', padL, 26);

      arms.forEach(([k, label, col], idx) => {
        const a = desc[k];
        const y = padT + 14 + idx * 42;
        ctx.fillStyle = palette.textSoft;
        ctx.font = '11px "SF Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(label, padL + 190, y + 16);

        const bx = padL + 200, bw = pw - 376;
        ctx.fillStyle = palette.bgSoft;
        ctx.fillRect(bx, y + 3, bw, 20);
        ctx.fillStyle = col;
        ctx.fillRect(bx, y + 3, bw * Math.min(1, a.ctx256_ppl / 60), 20);

        ctx.fillStyle = palette.text;
        ctx.textAlign = 'left';
        ctx.fillText(`ppl ${a.ctx256_ppl.toFixed(2)} (step1k=${a.step1000_ppl.toFixed(1)})`, bx + bw + 8, y + 17);
      });

      if (readout) {
        readout.textContent = 'Gate 19E: E1 PASS (p_holm=0.0080), E4 Z_math PASS (113.86 vs 123.30, p_holm=0.0013), E5 12L PASS (45.62 vs 46.29, p_holm=0.0349) · E2 & E3 (R_s dropped) FAIL · spinout HELD_PENDING_GATE19F';
      }
    } else if (gateKey === 'gate19d') {
      const fam = g19.gate19d.prereg_family;
      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gate 19D (Opus Pass 5): D1–D4 & D6′ FAIL; D5′ Homomorphic A₅ OOD128 PASS (8/8)', padL, 26);

      fam.forEach((item, idx) => {
        const y = padT + 12 + idx * 36;
        const pass = item.prereg_pass;
        ctx.fillStyle = pass ? palette.green : palette.burgundy;
        ctx.font = '700 11px "SF Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${item.id} [${pass ? 'PASS' : 'FAIL'}]`, padL + 12, y + 16);

        ctx.fillStyle = palette.textSoft;
        ctx.font = '11px "SF Mono", monospace';
        ctx.fillText(item.desc.slice(0, 56), padL + 135, y + 16);
        ctx.fillText(`p_holm=${Number(item.p_holm).toFixed(4)}`, padL + pw - 115, y + 16);
      });

      if (readout) {
        readout.textContent = 'Gate 19D: D5′ PASS (8/8 = 100% A₅ OOD128, p_holm=0 / exact 0.0039, 7/8 faithful SO(3) copies) · D1–D4 & D6′ FAIL · spinout HELD_PENDING_GATE19F';
      }
    } else {
      // Gate 19C Opus Pass 4 Fail Breakdown
      const fam = g19.gate19c.prereg_family || [];
      ctx.fillStyle = palette.textSoft;
      ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Gate 19C (Opus Pass 4 FAIL): 3/11 Narrow Passes, 8 Fails, 1 Untestable, sep/dth Retired', padL, 26);

      const cols = 2;
      const cellW = (pw - 24) / cols;
      fam.slice(0, 12).forEach((item, idx) => {
        const colIdx = idx % cols;
        const rowIdx = Math.floor(idx / cols);
        const x = padL + 12 + colIdx * cellW;
        const y = padT + 14 + rowIdx * 36;
        const pass = item.prereg_pass;
        ctx.fillStyle = pass ? palette.green : palette.burgundy;
        ctx.font = '700 11px "SF Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${item.id}: ${pass ? 'NARROW PASS' : item.status === 'untestable' ? 'UNTESTABLE' : 'FAIL'}`, x, y + 12);
        ctx.fillStyle = palette.textFaint;
        ctx.font = '10px "SF Mono", monospace';
        ctx.fillText(item.desc.slice(0, 36), x, y + 26);
      });

      if (readout) {
        readout.textContent = 'Gate 19C (Opus Pass 4 FAIL): 3/11 narrow passes (E4a/E5a/E5c), 8 fails (t2 beat su2 on A₅ 8.06 vs 6.95), sep/dth halting RETIRED (35/36 Pareto-dominated).';
      }
    }
  }

  if (gateSelect) {
    gateSelect.addEventListener('change', () => {
      gateKey = gateSelect.value;
      draw();
    });
  }

  onThemeRedraw(draw);
  draw();
})();
