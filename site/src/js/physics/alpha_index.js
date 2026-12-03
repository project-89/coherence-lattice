import "./glossary_terms.js";
/* ================================================================
   Track 5 (/physics/alpha/) Overview — Interactive 4-Tier Alpha Explorer
   Hydrates data/living_mind_alpha.json#alpha_tiers and drives a live
   canvas comparing static endpoint, bare BKT living endpoint, and
   within-scheme LCE convergence.
   ================================================================ */

import {
  palette, setupHiDPICanvas, makeSlider, runWhenVisible,
  R0 as exactR0, K_BKT
} from '../common.js';

const ROOT = window.__COH_ROOT__ || '.';

async function loadAlphaData() {
  try {
    const res = await fetch(`${ROOT}/data/living_mind_alpha.json`);
    if (!res.ok) return null;
    const json = await res.json();
    return json.alpha_tiers || null;
  } catch {
    return null;
  }
}

function formatPpm(val, ref) {
  const ppm = Math.abs((val - ref) / ref) * 1e6;
  if (ppm >= 1000) return `${(ppm / 1e4).toFixed(2)}%`;
  if (ppm >= 1) return `${ppm.toFixed(1)} ppm`;
  return `${(ppm * 1e3).toFixed(2)} ppb`;
}

function initAlphaHero() {
  const canvas = document.getElementById('canvas-alpha-hero');
  if (!canvas) return;

  const ctrlEl = document.getElementById('alpha-hero-controls');
  const readoutEl = document.getElementById('alpha-hero-readout');

  let z = 4;
  let kVal = K_BKT;
  const N_EXP_LIVING = 0.5;
  const N_EXP_STATIC = -Math.log((1 - Math.exp(-0.5)) / 0.5); // ~0.239605 -> n_static = (1 - e^{-1/2})/0.5 = 0.78693868
  let nExponent = N_EXP_LIVING;
  let showLce = true;

  const CODATA = 137.035999206;

  function computeInvAlpha(zCoord, K, nExp) {
    const r = exactR0(K);
    const V = Math.pow(r, zCoord);
    const baseRatio = Math.PI / zCoord;
    const nMode = Math.exp(-nExp);
    const invV = 1 / V;
    let a = V;
    for (let i = 0; i < 30; i++) {
      a = V * Math.pow(baseRatio, nMode + a / (2 * Math.PI));
    }
    return { r, V, nMode, base: invV, bare: 1 / a };
  }

  function renderControls() {
    if (!ctrlEl) return;
    ctrlEl.innerHTML = '';

    const kRow = document.createElement('div');
    kRow.style.marginBottom = '0.45rem';
    ctrlEl.appendChild(kRow);
    const kSlider = makeSlider(kRow, {
      label: 'Coupling K',
      min: 0.45,
      max: 0.85,
      step: 0.0005,
      value: kVal,
      format: (v) => v.toFixed(4) + (Math.abs(v - K_BKT) < 0.002 ? ' (2/π BKT)' : ''),
      onChange: (v) => { kVal = v; draw(); }
    });

    const nRow = document.createElement('div');
    nRow.style.marginBottom = '0.55rem';
    ctrlEl.appendChild(nRow);
    const nSlider = makeSlider(nRow, {
      label: 'Mode exponent c in n = e⁻ᶜ',
      min: 0.15,
      max: 0.85,
      step: 0.001,
      value: nExponent,
      format: (v) => `${v.toFixed(3)} → n=${Math.exp(-v).toFixed(4)}`,
      onChange: (v) => { nExponent = v; draw(); }
    });

    const btnBar = document.createElement('div');
    btnBar.style.display = 'flex';
    btnBar.style.flexWrap = 'wrap';
    btnBar.style.gap = '0.45rem';

    const mkBtn = (label, onClick, active) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter-chip' + (active ? ' active' : '');
      b.textContent = label;
      b.addEventListener('click', onClick);
      return b;
    };

    let bLiving, bStatic;
    bLiving = mkBtn('Living CLR (c = 1/2, K = 2/π)', () => {
      kVal = K_BKT;
      nExponent = N_EXP_LIVING;
      kSlider.value = kVal;
      nSlider.value = nExponent;
      bLiving.classList.add('active');
      bStatic.classList.remove('active');
      draw();
    }, true);

    bStatic = mkBtn('Static Frozen (c = 0.2396)', () => {
      kVal = K_BKT;
      nExponent = N_EXP_STATIC;
      kSlider.value = kVal;
      nSlider.value = nExponent;
      bStatic.classList.add('active');
      bLiving.classList.remove('active');
      draw();
    }, false);

    const bLce = mkBtn('Toggle Tier-4 LCE Gauge', () => {
      showLce = !showLce;
      bLce.classList.toggle('active', showLce);
      draw();
    }, showLce);

    btnBar.appendChild(bLiving);
    btnBar.appendChild(bStatic);
    btnBar.appendChild(bLce);
    ctrlEl.appendChild(btnBar);
  }

  let W = Math.max(300, Math.round(canvas.getBoundingClientRect().width || 620));
  let H = Math.round(canvas.getBoundingClientRect().height || 300);
  let ctx = setupHiDPICanvas(canvas, W, H);
  let resizeTimer = null;

  function handleResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const rect = canvas.getBoundingClientRect();
      const nW = Math.max(300, Math.round(rect.width || 620));
      const nH = Math.round(rect.height || 300);
      if (nW !== W || nH !== H) {
        W = nW;
        H = nH;
        ctx = setupHiDPICanvas(canvas, W, H);
      }
      draw();
    }, 80);
  }

  function draw() {
    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, W, H);

    const { r, V, nMode, base, bare } = computeInvAlpha(z, kVal, nExponent);
    const invAlphaLiving = computeInvAlpha(4, K_BKT, N_EXP_LIVING).bare; // 137.03204
    const invAlphaStatic = computeInvAlpha(4, K_BKT, N_EXP_STATIC).bare; // 143.13425
    const invAlphaLce = 137.035999;

    const compact = W < 480;
    const padL = compact ? 128 : 156;
    const padR = 18, padT = 48, padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const minX = 135.5, maxX = 144.2;
    const xOf = (val) => padL + ((val - minX) / (maxX - minX)) * plotW;

    // Subtle grid lines
    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1;
    for (let xTick = 136; xTick <= 144; xTick += 1) {
      if (compact && xTick % 2 === 1) continue;
      const px = xOf(xTick);
      ctx.beginPath();
      ctx.moveTo(px, padT);
      ctx.lineTo(px, padT + plotH);
      ctx.stroke();

      ctx.fillStyle = P.textFaint;
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(String(xTick), px, padT + plotH + 18);
    }

    // CODATA vertical line
    const xCodata = xOf(CODATA);
    ctx.strokeStyle = P.green;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(xCodata, padT);
    ctx.lineTo(xCodata, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = P.green;
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CODATA 137.0360', Math.max(padL, Math.min(xCodata - 10, W - 120)), padT - 8);

    // Three/four horizontal tier rows (row labels live cleanly in left gutter, never touching CODATA line)
    const rows = [
      { label: 'Static (Tier 2 neg.)', val: invAlphaStatic, color: P.orange, sub: '4.4% off' },
      { label: 'Bare BKT (Tier 2)', val: invAlphaLiving, color: P.accent, sub: '28.8 ppm' },
      { label: 'Current Slider', val: bare, color: P.purple, sub: formatPpm(bare, CODATA) }
    ];
    if (showLce) {
      rows.push({ label: 'LCE Model (Tier 4)', val: invAlphaLce, color: P.blue, sub: compact ? '1.5 ppb' : '1.5 ppb (within-scheme)' });
    }

    const rowStep = plotH / (rows.length + 0.35);
    rows.forEach((row, i) => {
      const cy = padT + (i + 0.65) * rowStep;
      ctx.strokeStyle = P.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, cy);
      ctx.lineTo(padL + plotW, cy);
      ctx.stroke();

      const clamped = Math.max(minX, Math.min(maxX, row.val));
      const cx = xOf(clamped);

      // Connecting error bar to CODATA
      ctx.strokeStyle = row.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(xCodata, cy);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Dot
      ctx.fillStyle = row.color;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();

      // Row label in dedicated left gutter (never collides with plot lines/values)
      ctx.fillStyle = P.text;
      ctx.font = compact
        ? '600 10.5px system-ui, -apple-system, sans-serif'
        : '600 11.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(row.label, padL - 10, cy + 4);

      // Value readout beside dot, clamped within plot bounds
      ctx.fillStyle = row.color;
      ctx.font = compact
        ? '10px ui-monospace, SFMono-Regular, Menlo, monospace'
        : '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      const valText = `${row.val.toFixed(4)} (${row.sub})`;
      const textW = ctx.measureText(valText).width;
      const alignRight = cx > padL + plotW * 0.56 || (cx + 10 + textW > W - 8 && cx - 10 - textW >= padL);
      ctx.textAlign = alignRight ? 'right' : 'left';
      const tx = alignRight ? cx - 10 : Math.min(cx + 10, W - textW - 8);
      ctx.fillText(valText, tx, cy - 10);
    });

    ctx.fillStyle = P.textSoft;
    ctx.font = compact
      ? '600 11px system-ui, -apple-system, sans-serif'
      : '600 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('1/α scale (from CODATA 137.035999 to Static 143.134)', 16, 18);

    if (readoutEl) {
      readoutEl.textContent =
        `R₀(K) = ${r.toFixed(8)} · ` +
        `V = R₀⁴ = ${V.toFixed(8)} (1/V = ${base.toFixed(3)}) · ` +
        `n = ${nMode.toFixed(6)} · ` +
        `1/α = ${bare.toFixed(5)} (${formatPpm(bare, CODATA)} from CODATA)`;
    }
  }

  renderControls();
  runWhenVisible(canvas, draw);
  window.addEventListener('resize', handleResize);
  document.addEventListener('themechange', draw);
}

function hydrateTiers(tiers) {
  if (!tiers) return;
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el && txt !== undefined && txt !== null) el.textContent = txt;
  };
  const { codata, tier1_skeleton: t1, tier2_clr_endpoint: t2, tier4_lce: t4 } = tiers;
  if (t1) {
    setTxt('alpha-t1-r0', t1.R0.toFixed(10));
    setTxt('alpha-t1-r0-erratum', t1.R0_erratum.toFixed(4));
    setTxt('alpha-t1-v', t1.V.toFixed(8));
    setTxt('alpha-t1-inv-v', t1.inv_V.toFixed(3));
    setTxt('alpha-t1-hex', `${t1.hexagon_R0_6.toExponential(4)} (${t1.hexagon_R0_6.toFixed(8)})`);
  }
  if (t2) {
    setTxt('alpha-t2-bare', `${t2.inv_alpha_bkt.toFixed(5)} (${t2.ppm_from_codata.toFixed(1)} ppm / ~29 ppm)`);
    setTxt('alpha-t2-static', `${t2.inv_alpha_static.toFixed(3)} (${t2.static_error_pct.toFixed(1)}% error)`);
  }
  if (t4 && codata) {
    setTxt('alpha-t4-lce', `${t4.inv_alpha_lce.toFixed(6)} (${t4.ppb_from_codata.toFixed(1)} ppb, within-scheme)`);
    setTxt('alpha-t4-g', `${t4.g_factor.toFixed(12)} vs CODATA ${codata.g_electron.toFixed(12)} (${t4.g_matching_digits} digits)`);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  initAlphaHero();
  const tiers = await loadAlphaData();
  hydrateTiers(tiers);
});
