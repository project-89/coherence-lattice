import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 13: The α Formula — Clickable Anatomy & Sensitivity
   Enforces exact R0(2/pi) = 0.3032024617 (explicitly flagging 0.2975
   only as a historical erratum note) and 4-Tier Honesty framing.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible, R0 as exactR0, K_BKT } from '../common.js';

const PI = Math.PI;

function solveInvAlpha(K, cExp, z = 4) {
  const r = exactR0(K);
  const V = Math.pow(r, z);
  const baseRatio = PI / z;
  const n = Math.exp(-cExp);
  let a = V;
  for (let i = 0; i < 30; i++) {
    a = V * Math.pow(baseRatio, n + a / (2 * PI));
  }
  return { r, V, n, a, invA: 1 / a };
}

const DEFAULT_SOL = solveInvAlpha(K_BKT, 0.5, 4);
const R0_EXACT = DEFAULT_SOL.r;
const V_EXACT = DEFAULT_SOL.V;
const BASE_EXACT = 1 / V_EXACT;
const ALPHA_BARE = DEFAULT_SOL.invA;

function initFormulaBreakdown() {
  const buttons = document.querySelectorAll('.f-tok[data-part]');
  const card = document.getElementById('f-part-card');
  if (!buttons.length || !card) return;

  const DATA = {
    invV: {
      title: '1 / R₀(2/π)⁴ = 118.3230  (Tier 1 — Proven Skeleton)',
      body: `Evaluated at K = 2/π = 0.6366197724 (assumed in Lean via Foundation.Rung1.K_BKT), the modified Bessel ratio is R₀(2/π) = I₁(2/π)/I₀(2/π) = ${R0_EXACT.toFixed(10)} (correcting the older draft erratum 0.2975). Raising to z = 4 tetrahedral bonds gives vertex lock probability V = R₀⁴ = ${V_EXACT.toFixed(8)}, so 1/V = ${BASE_EXACT.toFixed(4)} (proven in Lean: Foundation.Bessel.inv_R0_pow4_skeleton).`
    },
    base: {
      title: '(4/π) = z / π = 1.27323954  (Exploratory Geometric Factor)',
      body: 'Inverse sublattice-to-circle coordination ratio z/π = 4/π entering the self-consistent exponent (π/4)^{n + α/(2π)}. While z = 4 is Lean-proven on 3D diamond, raising (π/4) to the mode-and-Schwinger exponent is an exploratory physical hypothesis (not yet formalized in Lean 4).'
    },
    nMode: {
      title: 'n_living = e^{-1/2} = 0.60653066  (Open Physical Hypothesis)',
      body: 'Under living CLR bond relaxation (dK/dt ≠ 0) at σ² = 1/2, the Debye–Waller window integral in the w → 0 limit evaluates to e^{-1/2} rather than the static frozen value (1 − e^{-1/2})/0.5 = 0.786939. Identifying this endpoint as the QED observable exponent remains an open hypothesis.'
    },
    schwinger: {
      title: 'α / (2π) = 0.00116144  (Self-Consistent QED Bridge)',
      body: 'One-loop Schwinger radiative term α/(2π) appearing self-consistently in the exponent of α = R₀(2/π)⁴ · (π/4)^{n + α/(2π)}. Coupling the lattice exponent directly to the continuum QED loop correction is an exploratory physical bridge, not a Lean theorem.'
    },
    bareResult: {
      title: `1/α_BKT = ${ALPHA_BARE.toFixed(5)}  (Tier 2 Exploratory — −28.9 ppm from CODATA)`,
      body: `Solving α = R₀(2/π)⁴ (π/4)^{e^{-1/2} + α/(2π)} self-consistently yields 1/α_BKT = ${ALPHA_BARE.toFixed(5)} (−28.9 ppm from CODATA 137.035999206). This is the most contestable exploratory physics application in the program: K_BKT is an assumed premise in Lean 4, [H-STIFF] (CLR-to-XY stiffness) and the exponent bridge are open hypotheses, and closing the final 28.9 ppm in Tier 4 requires the non-derivable Tier 3 matching convention l = 1.`
    }
  };

  function show(key) {
    const item = DATA[key];
    if (!item) return;
    buttons.forEach((b) => b.classList.toggle('active', b.dataset.part === key));
    card.innerHTML = `<h4 style="margin:0 0 0.35rem">${item.title}</h4><p style="margin:0">${item.body}</p>`;
  }

  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.part)));
  show('invV');
}

function initSensitivity() {
  const c = document.getElementById('c-sens');
  if (!c) return;
  let kVal = K_BKT;
  let cExp = 0.5;
  const ro = document.getElementById('r-sens');

  const kEl = document.getElementById('t-sk');
  const cEl = document.getElementById('t-sc');
  let sK = null, sC = null;
  if (kEl) sK = makeTunable(kEl, { min: K_BKT * 0.95, max: K_BKT * 1.05, step: 0.0005, value: K_BKT, format: (v) => v.toFixed(4), onChange: (v) => { kVal = v; draw(); } });
  if (cEl) sC = makeTunable(cEl, { min: 0.45, max: 0.55, step: 0.001, value: 0.5, format: (v) => v.toFixed(3), onChange: (v) => { cExp = v; draw(); } });

  const bReset = document.getElementById('btn-sens-reset');
  const bLow = document.getElementById('btn-sens-low');
  const bHigh = document.getElementById('btn-sens-high');
  if (bLow) bLow.addEventListener('click', () => {
    kVal = K_BKT * 0.95;
    if (sK) sK.value = kVal;
    draw();
  });
  if (bHigh) bHigh.addEventListener('click', () => {
    kVal = K_BKT * 1.05;
    if (sK) sK.value = kVal;
    draw();
  });
  if (bReset) bReset.addEventListener('click', () => {
    kVal = K_BKT; cExp = 0.5;
    if (sK) sK.value = kVal;
    if (sC) sC.value = cExp;
    draw();
  });

  const ctx = setupHiDPICanvas(c, 560, 220);

  function draw() {
    const { r, V, n, invA } = solveInvAlpha(kVal, cExp, 4);
    const CODATA = 137.035999206;
    const ppm = ((invA - CODATA) / CODATA) * 1e6;

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 560, 220);

    const x0 = 40, y0 = 60, w = 480;
    const minX = 110, maxX = 170;
    const xOf = (v) => x0 + Math.max(0, Math.min(1, (v - minX) / (maxX - minX))) * w;

    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y0 + 55); ctx.lineTo(x0 + w, y0 + 55); ctx.stroke();

    const xCod = xOf(CODATA);
    ctx.strokeStyle = P.green;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(xCod, y0 + 15); ctx.lineTo(xCod, y0 + 95); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = P.green;
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('CODATA 137.036', xCod - 42, y0 + 10);

    const xCur = xOf(invA);
    ctx.fillStyle = Math.abs(ppm) < 100 ? P.green : P.accent;
    ctx.beginPath(); ctx.arc(xCur, y0 + 55, 8.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = P.text;
    ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`1/α = ${invA.toFixed(5)}   (${ppm >= 0 ? '+' : ''}${ppm.toFixed(1)} ppm)`, 40, 185);

    if (ro) {
      ro.innerHTML =
        `<span><code>R₀(K)</code> = ${r.toFixed(8)}</span>` +
        `<span><code>1/V</code> = ${(1 / V).toFixed(3)}</span>` +
        `<span><code>n</code> = ${n.toFixed(5)}</span>` +
        `<span><code>1/α</code> = <strong>${invA.toFixed(5)}</strong></span>`;
    }
  }
  runWhenVisible(c, draw);
  document.addEventListener('themechange', draw);
}

document.addEventListener('DOMContentLoaded', () => {
  initFormulaBreakdown();
  initSensitivity();
});
