/**
 * cosmos_toys.js — Part IV: The Universe in Plain Geometry (Interactive Canvas Toys)
 *
 * Five zero-dependency, HiDPI-crisp, dark/light-theme-aware HTML5 Canvas toys
 * powering /curriculum/cosmos/01..05:
 *   1. #canvas-cosmos-lc       — Rigid Solid Crystal vs. Living Liquid Crystal (GW polarization)
 *   2. #canvas-cosmos-bh       — Cosmic Hard Drive & Unitary Page Curve / Hayden–Preskill Mirror
 *   3. #canvas-cosmos-sudoku   — Cosmic Sudoku (N_g = 2, 3, 4, 5) & Warped 5D Hallway Mass Dial
 *   4. #canvas-cosmos-timeline — Logarithmic Cosmic History Scrubber (t = 0 -> 13.8 Gyr)
 *   5. #canvas-cosmos-falsify  — 2026–2040 Experiment Scorecard & Kill-Zone Sensitivity Gauge
 */

import {
  setupHiDPICanvas,
  runWhenVisible,
  redrawOnTheme,
  wireEquationBridge,
  palette,
  getTheme,
} from '../common.js';

const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const FONT_MONO = '"IBM Plex Mono", "SF Mono", Menlo, monospace';

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/* =========================================================================
 * TOY 1 — Spacetime as a Living Liquid Crystal (#canvas-cosmos-lc)
 * ========================================================================= */
function initLiquidCrystalToy() {
  const canvas = document.getElementById('canvas-cosmos-lc');
  if (!canvas) return;

  const W = 740;
  const H = 370;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const btnRigid = document.getElementById('lc-mode-rigid');
  const btnLiquid = document.getElementById('lc-mode-liquid');
  const btnLaunch = document.getElementById('lc-launch');
  const wellSlider = document.getElementById('lc-well-slider');
  const wellVal = document.getElementById('lc-well-val');
  const statusEl = document.getElementById('lc-status');

  let mode = 'rigid'; // start in rigid mode so learner immediately sees birefringence fail, or switch to liquid
  let wellPct = wellSlider ? parseFloat(wellSlider.value) || 55 : 55;
  let focusedSym = null;

  // Wave packet state for + (plus) and x (cross) polarizations
  const START_X = 68;
  const DET_X = 678;
  const BASE_Y = 148;
  const WELL_X = 375;
  const WELL_Y = 232;

  let waveTime = 0;
  let plusX = START_X;
  let crossX = START_X;
  let plusY = BASE_Y;
  let crossY = BASE_Y;
  let plusArrivedAt = null;
  let crossArrivedAt = null;
  let plusTrail = [];
  let crossTrail = [];
  let idleTicks = 0;

  // Pre-build fluid nodes for visual liquid-crystal rewiring
  const COLS = 13;
  const ROWS = 6;
  const nodes = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const baseX = 56 + (c / (COLS - 1)) * (W - 112);
      const baseY = 66 + (r / (ROWS - 1)) * (H - 122);
      nodes.push({
        baseX,
        baseY,
        phase: (r * 1.7 + c * 2.3) % (Math.PI * 2),
        speed: 0.015 + ((r * 7 + c * 11) % 5) * 0.004,
      });
    }
  }

  function resetWave() {
    waveTime = 0;
    plusX = START_X;
    crossX = START_X;
    plusY = BASE_Y;
    crossY = BASE_Y;
    plusArrivedAt = null;
    crossArrivedAt = null;
    plusTrail = [[plusX, plusY]];
    crossTrail = [[crossX, crossY]];
    idleTicks = 0;
  }

  function syncUI() {
    btnRigid?.classList.toggle('primary', mode === 'rigid');
    btnRigid?.classList.toggle('active', mode === 'rigid');
    btnLiquid?.classList.toggle('primary', mode === 'liquid');
    btnLiquid?.classList.toggle('active', mode === 'liquid');
    if (wellVal) wellVal.textContent = `${Math.round(wellPct)}%`;

    if (!statusEl) return;
    if (mode === 'rigid') {
      const splitPct = 21.4;
      statusEl.textContent =
        plusArrivedAt !== null && crossArrivedAt === null
          ? `RIGID SOLID CRYSTAL: "+" arrived first while "×" lags by ${splitPct.toFixed(1)}% — birefringence split ruled out by LIGO GW170817!`
          : `RIGID SOLID CRYSTAL: locked crystal axes pull "+" and "×" polarizations apart (speed split ~${splitPct.toFixed(1)}%).`;
    } else {
      const bendText = wellPct > 10 ? `bending smoothly by ${(wellPct * 0.24).toFixed(1)}° around the mass well` : 'gliding straight across flat space';
      statusEl.textContent =
        `LIVING LIQUID CRYSTAL: static shear melted (μ → 0) — "+" and "×" travel in exact lockstep (Δc = 0.00%), ${bendText}!`;
    }
  }

  btnRigid?.addEventListener('click', () => {
    mode = 'rigid';
    resetWave();
    syncUI();
  });
  btnLiquid?.addEventListener('click', () => {
    mode = 'liquid';
    resetWave();
    syncUI();
  });
  btnLaunch?.addEventListener('click', () => {
    resetWave();
    syncUI();
  });
  wellSlider?.addEventListener('input', () => {
    wellPct = parseFloat(wellSlider.value) || 0;
    resetWave();
    syncUI();
  });

  function stepPacket(x, y, baseSpeed) {
    const m = wellPct / 100;
    const dx = x - WELL_X;
    const dy = y - WELL_Y;
    const r2 = dx * dx + dy * dy;
    const sigma2 = 88 * 88;
    const g = Math.exp(-r2 / (2 * sigma2));
    // Effective gravitational refractive slowdown & smooth deflection toward mass well
    const localSpeed = baseSpeed / (1 + 0.34 * m * g);
    const nx = x + localSpeed;
    // Deflect y gently toward well proportional to well depth and gradient
    const pullY = (WELL_Y - y) * 0.0115 * m * g * (baseSpeed / 3.2);
    const ny = Math.min(H - 60, Math.max(60, y + pullY));
    return [nx, ny];
  }

  function drawQuadrupoleRing(cx, cy, radius, phase, kind, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.0;
    const amp = 0.32 * Math.sin(phase);
    ctx.beginPath();
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      let rx = radius * Math.cos(a);
      let ry = radius * Math.sin(a);
      if (kind === 'plus') {
        rx *= 1 + amp;
        ry *= 1 - amp;
      } else {
        // 45-degree rotated quadrupole (cross)
        const u = (rx + ry) * Math.SQRT1_2;
        const v = (-rx + ry) * Math.SQRT1_2;
        const u2 = u * (1 + amp);
        const v2 = v * (1 - amp);
        rx = (u2 - v2) * Math.SQRT1_2;
        ry = (u2 + v2) * Math.SQRT1_2;
      }
      if (i === 0) ctx.moveTo(cx + rx, cy + ry);
      else ctx.lineTo(cx + rx, cy + ry);
    }
    ctx.closePath();
    ctx.stroke();

    // Symbol label inside ring
    ctx.fillStyle = color;
    ctx.font = `700 11px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(kind === 'plus' ? '+' : '×', cx, cy);
    ctx.restore();
  }

  function draw(advance = true) {
    if (advance) {
      waveTime += 1;
      const vPlus = mode === 'rigid' ? 3.55 : 3.25;
      const vCross = mode === 'rigid' ? 2.78 : 3.25;

      if (plusX < DET_X) {
        [plusX, plusY] = stepPacket(plusX, plusY, vPlus);
        if (waveTime % 2 === 0) plusTrail.push([plusX, plusY]);
        if (plusX >= DET_X && plusArrivedAt === null) plusArrivedAt = waveTime;
      }
      if (crossX < DET_X) {
        [crossX, crossY] = stepPacket(crossX, crossY, vCross);
        if (waveTime % 2 === 0) crossTrail.push([crossX, crossY]);
        if (crossX >= DET_X && crossArrivedAt === null) crossArrivedAt = waveTime;
      }
      if (plusX >= DET_X && crossX >= DET_X) {
        idleTicks++;
        if (idleTicks > 75) resetWave();
      }
      if (waveTime % 8 === 0) syncUI();
    }

    const isLight = getTheme() === 'light';
    const m = wellPct / 100;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(
      mode === 'rigid'
        ? 'Mode A · Rigid Solid Crystal (Static Shear ≠ 0 → Wave Splitting!)'
        : 'Mode B · Living Liquid Crystal (Fluidized Shear μ → 0 → Lockstep Waves!)',
      22,
      24
    );

    ctx.fillStyle = mode === 'rigid' ? palette.burgundy : palette.green;
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(
      mode === 'rigid' ? 'LIGO GW170817: RULED OUT (Split ~21%)' : 'LIGO GW170817: PASS (Δc = 0.00%)',
      W - 22,
      24
    );

    // Stage frame
    const padL = 22;
    const padT = 38;
    const stageW = W - 44;
    const stageH = H - 72;
    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(padL, padT, stageW, stageH);
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, stageW, stageH);

    // 1. Background Lattice Bonds (Rigid Grid vs Fluidized Liquid Crystal)
    const hlLattice = focusedSym === 'H_simplex' || focusedSym === 'P_minus' || focusedSym === 'Kij';
    const pos = nodes.map((nd) => {
      let x = nd.baseX;
      let y = nd.baseY;
      if (mode === 'liquid') {
        const t = waveTime * nd.speed + nd.phase;
        x += Math.cos(t) * 6.5;
        y += Math.sin(t * 1.13) * 6.5;
      }
      // Subtle gravitational metric pull around the mass well
      const dx = x - WELL_X;
      const dy = y - WELL_Y;
      const g = Math.exp(-(dx * dx + dy * dy) / (2 * 82 * 82));
      x -= dx * 0.16 * m * g;
      y -= dy * 0.16 * m * g;
      return [x, y];
    });

    ctx.save();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const [x0, y0] = pos[i];
        const neighbors = [];
        if (c + 1 < COLS) neighbors.push(i + 1);
        if (r + 1 < ROWS) neighbors.push(i + COLS);
        if (mode === 'rigid' && r + 1 < ROWS && c + 1 < COLS) neighbors.push(i + COLS + 1);
        if (mode === 'liquid' && r + 1 < ROWS && c > 0 && ((r + c + Math.floor(waveTime / 40)) % 3 === 0)) {
          neighbors.push(i + COLS - 1);
        }
        for (const nb of neighbors) {
          const [x1, y1] = pos[nb];
          ctx.strokeStyle = hlLattice
            ? palette.accent
            : mode === 'rigid'
            ? (isLight ? 'rgba(166, 51, 42, 0.18)' : 'rgba(223, 124, 117, 0.18)')
            : (isLight ? 'rgba(13, 97, 104, 0.18)' : 'rgba(100, 184, 190, 0.18)');
          ctx.lineWidth = hlLattice ? 1.3 : 1.0;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
        ctx.fillStyle = mode === 'rigid' ? palette.burgundy : palette.blue;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(x0, y0, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();

    // 2. Mass Well
    if (m > 0.03) {
      const hlWell = focusedSym === 'g_mu_nu';
      [20, 42, 68].forEach((r, idx) => {
        ctx.strokeStyle = hlWell ? palette.orange : palette.brass;
        ctx.globalAlpha = (0.55 - idx * 0.14) * m;
        ctx.lineWidth = idx === 0 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.arc(WELL_X, WELL_Y, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = isLight
        ? `rgba(180, 83, 9, ${(0.22 * m).toFixed(3)})`
        : `rgba(216, 166, 87, ${(0.30 * m).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(WELL_X, WELL_Y, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.orange;
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Mass Well', WELL_X, WELL_Y + 34);
    }

    // 3. LIGO Detector Wall on Right
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = palette.axisBold;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(DET_X, padT + 10);
    ctx.lineTo(DET_X, padT + stageH - 10);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText('LIGO Detector', DET_X - 6, padT + 18);

    // 4. Trails for + and x polarizations
    const drawTrail = (tr, col, dashed) => {
      if (tr.length < 2) return;
      ctx.save();
      if (dashed) ctx.setLineDash([5, 4]);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      tr.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      });
      ctx.stroke();
      ctx.restore();
    };
    drawTrail(plusTrail, palette.blue, false);
    drawTrail(crossTrail, palette.orange, mode === 'liquid');

    // 5. Animated + and x Quadrupole Wave Rings
    const phase = waveTime * 0.22;
    drawQuadrupoleRing(plusX, plusY - (mode === 'liquid' ? 14 : 0), 15, phase, 'plus', palette.blue);
    drawQuadrupoleRing(crossX, crossY + (mode === 'liquid' ? 14 : 0), 15, phase + 0.4, 'cross', palette.orange);

    // Distance gap bracket in rigid mode
    const gapPx = Math.abs(plusX - crossX);
    if (mode === 'rigid' && gapPx > 14) {
      const yBr = Math.min(plusY, crossY) - 28;
      ctx.strokeStyle = palette.burgundy;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(crossX, yBr);
      ctx.lineTo(plusX, yBr);
      ctx.moveTo(crossX, yBr - 4);
      ctx.lineTo(crossX, yBr + 4);
      ctx.moveTo(plusX, yBr - 4);
      ctx.lineTo(plusX, yBr + 4);
      ctx.stroke();

      ctx.fillStyle = palette.burgundy;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Splitting! (+ outruns ×)', (plusX + crossX) / 2, yBr - 7);
    } else if (mode === 'liquid' && plusX > START_X + 40) {
      ctx.fillStyle = palette.green;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Locked together (Δc = 0%)', plusX, plusY - 34);
    }

    // Bottom legend bar
    ctx.fillStyle = palette.textFaint;
    ctx.font = `10.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('Blue (+): vertical/horizontal stretch · Amber (×): diagonal stretch', padL, H - 12);
    ctx.textAlign = 'right';
    ctx.fillText(
      mode === 'rigid' ? 'Rigid shear ≠ 0 · 6-design: NO' : 'Fluid shear μ ≈ 0 · Regge stiffness κ_R = 45.7',
      W - padL,
      H - 12
    );
  }

  wireEquationBridge('eq-cosmos-lc', {
    onFocus(sym) {
      focusedSym = sym;
      draw(false);
    },
    getLiveValue(sym) {
      if (sym === 'g_mu_nu') return `Live: Mass well = ${Math.round(wellPct)}% (mode: ${mode})`;
      if (sym === 'H_simplex' || sym === 'P_minus') return `Live: Local coordination preserved (z = 5, r = 4/5)`;
      if (sym === 'Kij') return mode === 'rigid' ? 'Live: Rigid static shear (splits + and ×)' : 'Live: Fluidized bonds (μ → 0, zero splitting)';
      return null;
    },
  });

  syncUI();
  resetWave();
  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
}

/* =========================================================================
 * TOY 2 — Black Holes as Cosmic Hard Drives (#canvas-cosmos-bh)
 * ========================================================================= */
function initBlackHoleToy() {
  const canvas = document.getElementById('canvas-cosmos-bh');
  if (!canvas) return;

  const W = 740;
  const H = 370;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const slider = document.getElementById('bh-evap-slider');
  const valEl = document.getElementById('bh-evap-val');
  const btnDiary = document.getElementById('bh-drop-diary');
  const btnPlay = document.getElementById('bh-play-toggle');
  const btnReset = document.getElementById('bh-reset');
  const statusEl = document.getElementById('bh-status');

  let evap = slider ? parseFloat(slider.value) / 100 : 0.25;
  let playing = false;
  let tick = 0;
  let focusedSym = null;

  // Diary bit animation state
  let diaryDropped = false;
  let diaryDropEvap = 0;
  let diaryAnim = 0; // 0 -> 1 spiral in

  // Ambient Hawking photons
  const photons = Array.from({ length: 18 }, (_, i) => ({
    angle: (i / 18) * Math.PI * 2 + (i % 3) * 0.2,
    rFrac: (i * 0.17) % 1,
    speed: 0.008 + (i % 4) * 0.0025,
  }));

  function pageEntropy(f) {
    // Smooth unitary Page curve peaking at f = 0.50 (rounded slightly at apex like finite-N Page curve)
    const tri = f <= 0.5 ? 2 * f : 2 * (1 - f);
    const smooth = tri - 0.04 * Math.exp(-Math.pow((f - 0.5) / 0.08, 2));
    return Math.max(0, Math.min(1, smooth));
  }

  function syncUI() {
    const pct = Math.round(evap * 100);
    if (slider) slider.value = String(pct);
    if (valEl) valEl.textContent = `${pct}%`;
    if (btnPlay) btnPlay.textContent = playing ? 'Pause Evaporation' : 'Auto-Evaporate';

    if (!statusEl) return;
    if (!diaryDropped) {
      statusEl.textContent =
        pct < 50
          ? `Evaporation ${pct}% (Before Page Time): Radiation entanglement climbs. Click "Drop a Secret Diary Bit" to test recovery!`
          : `Evaporation ${pct}% (Past Page Time!): Black hole is now an information mirror — drop a secret diary bit to see instant decoding!`;
    } else if (evap < 0.5) {
      statusEl.textContent =
        `Secret diary scrambled on the finite Coherence Core (${pct}% evaporated). Slide past 50% (Page Time) to decode it from Hawking photons!`;
    } else if (evap < 0.99) {
      const fidelity = Math.min(97.4, 72 + (evap - 0.5) * 60);
      statusEl.textContent =
        `DIARY DECODABLE! (Hayden–Preskill Mirror · ${fidelity.toFixed(1)}% fidelity): Every bit escapes back in correlated Hawking radiation!`;
    } else {
      statusEl.textContent =
        `100% Evaporated: Radiation entropy returns cleanly to 0 — ZERO information lost, no infinite singularity ever formed.`;
    }
  }

  slider?.addEventListener('input', () => {
    evap = Math.max(0, Math.min(1, (parseFloat(slider.value) || 0) / 100));
    playing = false;
    syncUI();
    draw(false);
  });
  btnDiary?.addEventListener('click', () => {
    diaryDropped = true;
    diaryDropEvap = evap;
    diaryAnim = 0;
    syncUI();
  });
  btnPlay?.addEventListener('click', () => {
    playing = !playing;
    if (playing && evap >= 0.99) evap = 0;
    syncUI();
  });
  btnReset?.addEventListener('click', () => {
    evap = 0.2;
    playing = false;
    diaryDropped = false;
    diaryAnim = 0;
    syncUI();
    draw(false);
  });

  function draw(advance = true) {
    if (advance) {
      tick++;
      if (playing) {
        evap += 0.0028;
        if (evap >= 1) {
          evap = 1;
          playing = false;
        }
        syncUI();
      }
      if (diaryDropped && diaryAnim < 1) {
        diaryAnim = Math.min(1, diaryAnim + 0.035);
      }
      for (const p of photons) {
        p.rFrac = (p.rFrac + p.speed * (0.5 + evap)) % 1;
      }
    }

    const isLight = getTheme() === 'light';
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Split into Left (Cosmic Hard Drive) and Right (Page Curve)
    const leftX = 20;
    const leftW = 316;
    const rightX = 354;
    const rightW = 366;
    const panelY = 38;
    const panelH = H - 72;

    // Header
    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText('Left: Finite Coherence Core ("Cosmic Hard Drive")', leftX, 24);
    ctx.fillText('Right: Classic Paradox vs. Unitary Page Curve', rightX, 24);

    // Panel boxes
    [
      [leftX, leftW],
      [rightX, rightW],
    ].forEach(([px, pw]) => {
      ctx.fillStyle = palette.bgSoft;
      ctx.fillRect(px, panelY, pw, panelH);
      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(px, panelY, pw, panelH);
    });

    // --- LEFT PANEL: Black Hole Cosmic Hard Drive ---
    const cx = leftX + leftW / 2;
    const cy = panelY + panelH / 2 + 4;
    const maxR = 82;
    const minCoreR = 14;
    const horizonR = evap >= 0.995 ? 0 : minCoreR + (maxR - minCoreR) * Math.sqrt(Math.max(0, 1 - evap));
    const coreR = evap >= 0.995 ? 0 : Math.max(8, horizonR * 0.42);

    // Outgoing Hawking radiation photons
    const nActivePhotons = Math.floor(4 + evap * 14);
    for (let i = 0; i < nActivePhotons; i++) {
      const p = photons[i];
      const rad = Math.max(18, horizonR + 8) + p.rFrac * (132 - Math.max(18, horizonR));
      const px = cx + Math.cos(p.angle + tick * 0.005) * rad;
      const py = cy + Math.sin(p.angle + tick * 0.005) * rad;
      if (px < leftX + 8 || px > leftX + leftW - 8 || py < panelY + 12 || py > panelY + panelH - 12) continue;

      const isDecoded = diaryDropped && evap >= 0.5 && i % 4 === 0;
      ctx.fillStyle = isDecoded ? palette.green : palette.purple;
      ctx.globalAlpha = (1 - p.rFrac * 0.75) * 0.9;
      ctx.beginPath();
      ctx.arc(px, py, isDecoded ? 4.2 : 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (horizonR > 0) {
      // Horizon Area Ring (stores bits proportional to surface area A / 4G)
      const hlArea = focusedSym === 'S_EE_area';
      ctx.fillStyle = isLight ? 'rgba(23, 27, 32, 0.85)' : 'rgba(6, 9, 13, 0.92)';
      ctx.beginPath();
      ctx.arc(cx, cy, horizonR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hlArea ? palette.orange : palette.blue;
      ctx.lineWidth = hlArea ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, horizonR, 0, Math.PI * 2);
      ctx.stroke();

      // Surface bit ticks around horizon perimeter (visualizing surface-area storage!)
      const nTicks = Math.max(8, Math.round(horizonR * 0.45));
      for (let t = 0; t < nTicks; t++) {
        const a = (t / nTicks) * Math.PI * 2 + tick * 0.006;
        const x0 = cx + Math.cos(a) * (horizonR - 4);
        const y0 = cy + Math.sin(a) * (horizonR - 4);
        const x1 = cx + Math.cos(a) * (horizonR + 4);
        const y1 = cy + Math.sin(a) * (horizonR + 4);
        ctx.strokeStyle = diaryDropped && evap >= 0.5 ? palette.green : palette.brass;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Finite-density Coherence Core (NO infinite point!)
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, coreR);
      grad.addColorStop(0, palette.orange);
      grad.addColorStop(0.65, isLight ? 'rgba(180,83,9,0.35)' : 'rgba(224,159,75,0.38)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();

      if (horizonR > 32) {
        ctx.fillStyle = '#EAECEF';
        ctx.font = `600 9.5px ${FONT_MONO}`;
        ctx.textAlign = 'center';
        ctx.fillText('Finite Core', cx, cy - 2);
        ctx.fillStyle = palette.brass;
        ctx.font = `9px ${FONT_MONO}`;
        ctx.fillText('(No Singularity)', cx, cy + 10);
      }
    } else {
      ctx.fillStyle = palette.green;
      ctx.font = `600 11px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Evaporated Cleanly', cx, cy - 4);
      ctx.fillStyle = palette.textSoft;
      ctx.font = `10px ${FONT_SANS}`;
      ctx.fillText('All bits returned in radiation cloud', cx, cy + 12);
    }

    // Secret diary bit animation
    if (diaryDropped) {
      if (diaryAnim < 1 && horizonR > 0) {
        const startR = 128;
        const curR = startR * (1 - diaryAnim) + horizonR * diaryAnim;
        const ang = -0.6 + diaryAnim * 4.2;
        const dx = cx + Math.cos(ang) * curR;
        const dy = cy + Math.sin(ang) * curR;
        ctx.fillStyle = palette.orange;
        ctx.beginPath();
        ctx.arc(dx, dy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.text;
        ctx.font = `700 9.5px ${FONT_MONO}`;
        ctx.textAlign = 'left';
        ctx.fillText('Diary Bit', dx + 9, dy + 3);
      }

      // Status pill inside left panel top
      const decodable = evap >= 0.5;
      const badgeW = leftW - 24;
      const badgeX = leftX + 12;
      const badgeY = panelY + 10;
      roundRect(ctx, badgeX, badgeY, badgeW, 24, 6);
      ctx.fillStyle = decodable
        ? (isLight ? 'rgba(31, 107, 67, 0.16)' : 'rgba(114, 185, 134, 0.20)')
        : (isLight ? 'rgba(180, 83, 9, 0.14)' : 'rgba(224, 159, 75, 0.18)');
      ctx.fill();
      ctx.strokeStyle = decodable ? palette.green : palette.orange;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = decodable ? palette.green : palette.orange;
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText(
        decodable
          ? '✓ Diary Decodable! (Hayden–Preskill Mirror)'
          : 'Diary Scrambled · Slide past 50% Page Time',
        cx,
        badgeY + 15
      );
    }

    ctx.fillStyle = palette.textFaint;
    ctx.font = `10px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    const areaPct = Math.round((1 - evap) * 100);
    ctx.fillText(`Surface Storage Area A/4G: ${areaPct}% remaining`, cx, panelY + panelH - 10);

    // --- RIGHT PANEL: Entropy Plot (Hawking vs. Page Curve) ---
    const gx0 = rightX + 46;
    const gy0 = panelY + 36;
    const gw = rightW - 66;
    const gh = panelH - 76;

    // Grid & axes
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    [0.25, 0.5, 0.75, 1.0].forEach((f) => {
      const yy = gy0 + gh * (1 - f);
      ctx.beginPath();
      ctx.moveTo(gx0, yy);
      ctx.lineTo(gx0 + gw, yy);
      ctx.stroke();
    });

    // Vertical Page Time (50%) line
    const pageX = gx0 + gw * 0.5;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = palette.brass;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pageX, gy0);
    ctx.lineTo(pageX, gy0 + gh);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.brass;
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('Page Time (50%)', pageX, gy0 - 6);

    // Axes lines
    ctx.strokeStyle = palette.axisBold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw, gy0 + gh);
    ctx.stroke();

    // 1. Classic Hawking curve (rises monotonically to 100% -> Paradox!)
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = palette.burgundy;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw, gy0 + 4);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.burgundy;
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText('Classic Hawking (Paradox!)', gx0 + gw - 4, gy0 + 18);

    // 2. Unitary Page Curve (rises to 50%, drops back to 0!)
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const f = i / 100;
      const sx = gx0 + f * gw;
      const sy = gy0 + gh * (1 - pageEntropy(f) * 0.92);
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();

    ctx.fillStyle = palette.blue;
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText('Unitary Page Curve (Returns to 0)', gx0 + gw - 4, gy0 + gh - 12);

    // Current position marker
    const curX = gx0 + evap * gw;
    const curPageY = gy0 + gh * (1 - pageEntropy(evap) * 0.92);
    const curHawkY = gy0 + gh * (1 - evap * 0.98);

    ctx.fillStyle = palette.burgundy;
    ctx.beginPath();
    ctx.arc(curX, curHawkY, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = evap >= 0.5 ? palette.green : palette.blue;
    ctx.beginPath();
    ctx.arc(curX, curPageY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.bg;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Axis captions
    ctx.fillStyle = palette.textFaint;
    ctx.font = `10px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('Evaporation Progress (0% → 100%)', gx0 + gw / 2, gy0 + gh + 24);

    ctx.save();
    ctx.translate(rightX + 16, gy0 + gh / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Radiation Entropy', 0, 0);
    ctx.restore();

    // Bottom quiet bar
    ctx.fillStyle = palette.textFaint;
    ctx.font = `10.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('Peschel–Sakharov area match: 1.000000 · Page curve match: 0.11%', leftX, H - 12);
    ctx.textAlign = 'right';
    ctx.fillText('Modules 51–52 · EXP-LP-049/050', W - 20, H - 12);
  }

  wireEquationBridge('eq-cosmos-bh', {
    onFocus(sym) {
      focusedSym = sym;
      draw(false);
    },
    getLiveValue(sym) {
      if (sym === 'S_EE_area') return `Live: Surface storage area = ${Math.round((1 - evap) * 100)}% remaining`;
      if (sym === 'K') return `Live: Core coherence coupling stays finite (no blow-up)`;
      if (sym === 'R0') return `Live: Unitary entropy = ${(pageEntropy(evap) * 100).toFixed(1)}% of peak`;
      return null;
    },
  });

  syncUI();
  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
}

/* =========================================================================
 * TOY 3 — The Cosmic Sudoku & Warped Hallway (#canvas-cosmos-sudoku)
 * ========================================================================= */
function initCosmicSudokuToy() {
  const canvas = document.getElementById('canvas-cosmos-sudoku');
  if (!canvas) return;

  const W = 740;
  const H = 390;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const ngButtons = [...document.querySelectorAll('[data-sudoku-ng]')];
  const hallSlider = document.getElementById('sudoku-hallway-slider');
  const hallVal = document.getElementById('sudoku-hallway-val');
  const fermionBtns = [...document.querySelectorAll('[data-fermion-q]')];
  const statusEl = document.getElementById('sudoku-status');

  let ng = 3;
  let hallwayQ = hallSlider ? parseFloat(hallSlider.value) || 1.5 : 1.5;
  let focusedSym = null;

  const NG_DATA = {
    2: {
      title: 'N_g = 2 Families',
      verdict: 'FAILS (0/14 survive)',
      pass: false,
      colorKey: 'burgundy',
      logMU: 14.8,
      b1Slope: -0.95,
      b2Slope: 0.72,
      b3Slope: 1.55,
      summary: 'Matter cannot beat antimatter (zero CP tilt) AND the three forces meet too low—inside the Super-K proton-decay wall (M_U ≤ 9.5×10¹⁴ GeV).',
      spectrum: '14 candidates → ALL killed by Super-K & zero matter tilt',
    },
    3: {
      title: 'N_g = 3 Families · Witness B (7, 5, 1)',
      verdict: 'UNIQUE SURVIVOR IN ℕ⁴',
      pass: true,
      colorKey: 'green',
      logMU: 17.62, // 4.18e17 GeV
      b1Slope: -1.04,
      b2Slope: 0.34,
      b3Slope: 1.12,
      summary: 'Threads every single lock at (3, 7, 5, 1): forces meet safely at 4.18×10¹⁷ GeV (83.5× above the Super-K wall), matter beats antimatter, and collider checks pass!',
      spectrum: '3 families · 7 triplets · 5 octets · 1 dark-matter singlet',
    },
    4: {
      title: 'N_g = 4 Families',
      verdict: 'FAILS (0/6 survive)',
      pass: false,
      colorKey: 'burgundy',
      logMU: 15.1,
      b1Slope: -1.32,
      b2Slope: -0.22,
      b3Slope: 0.65,
      summary: 'Triggers 61+ extra invisible particles AND crashes into both the Super-K proton-decay wall (M_U ≤ 1.5×10¹⁵ GeV) and classic collider bounds.',
      spectrum: '6 candidates → ALL killed by Super-K & 61+ singlets',
    },
    5: {
      title: 'N_g = 5 Families',
      verdict: 'IMPOSSIBLE (Blows Up)',
      pass: false,
      colorKey: 'burgundy',
      logMU: 19.2,
      b1Slope: -1.72,
      b2Slope: -0.82,
      b3Slope: 0.12,
      summary: 'Weak & electromagnetic forces lose balance (B ≤ 0.601 < 0.717) and blow up before the three lines can ever meet.',
      spectrum: '0 algebraic solutions exist for any singlet count',
    },
  };

  function fermionNameForQ(q) {
    if (q <= 0.4) return 'Top Quark (~173,000 MeV)';
    if (q <= 1.2) return 'Bottom / Tau (~1,800–4,200 MeV)';
    if (q <= 2.3) return 'Charm / Strange / Muon (~105 MeV)';
    if (q <= 3.3) return 'Up / Down Quarks (~2–5 MeV)';
    return 'Electron (~0.51 MeV)';
  }

  function massMeVForQ(q) {
    // Exponential warped overlap spanning 173,000 MeV (q=0) -> 0.51 MeV (q=4.0)
    return 173000 * Math.pow(1.8789, -4.9 * q);
  }

  function syncUI() {
    ngButtons.forEach((btn) => {
      const v = parseInt(btn.dataset.sudokuNg, 10);
      btn.classList.toggle('primary', v === ng);
      btn.classList.toggle('active', v === ng);
    });
    fermionBtns.forEach((btn) => {
      const q = parseFloat(btn.dataset.fermionQ);
      btn.classList.toggle('active', Math.abs(q - hallwayQ) < 0.15);
    });
    if (hallVal) hallVal.textContent = `q = ${hallwayQ.toFixed(1)} (${fermionNameForQ(hallwayQ).split(' ')[0]})`;
    if (statusEl) {
      const d = NG_DATA[ng];
      statusEl.textContent = `${d.title} — ${d.verdict}: ${d.summary}`;
    }
  }

  ngButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      ng = parseInt(btn.dataset.sudokuNg, 10) || 3;
      syncUI();
      draw();
    });
  });

  hallSlider?.addEventListener('input', () => {
    hallwayQ = parseFloat(hallSlider.value) || 0;
    syncUI();
    draw();
  });

  fermionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      hallwayQ = parseFloat(btn.dataset.fermionQ) || 0;
      if (hallSlider) hallSlider.value = String(hallwayQ);
      syncUI();
      draw();
    });
  });

  function draw() {
    const isLight = getTheme() === 'light';
    const d = NG_DATA[ng];

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    const leftX = 20;
    const leftW = 396;
    const rightX = 432;
    const rightW = 288;
    const panelY = 38;
    const panelH = H - 72;

    // Header
    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText('1. Cosmic Sudoku: Three Forces Running vs. Energy', leftX, 24);
    ctx.fillText('2. Warped 5D Hallway (Mass Dial)', rightX, 24);

    [
      [leftX, leftW],
      [rightX, rightW],
    ].forEach(([px, pw]) => {
      ctx.fillStyle = palette.bgSoft;
      ctx.fillRect(px, panelY, pw, panelH);
      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(px, panelY, pw, panelH);
    });

    // --- LEFT PANEL: RG Force Unification ---
    const gx0 = leftX + 46;
    const gy0 = panelY + 42;
    const gw = leftW - 64;
    const gh = panelH - 86;

    const logMin = 2; // 10^2 GeV (EW scale)
    const logMax = 19; // 10^19 GeV (Planck scale)
    const xOfLogE = (le) => gx0 + ((le - logMin) / (logMax - logMin)) * gw;
    const yOfInvAlpha = (invA) => gy0 + gh * (1 - Math.max(0, Math.min(68, invA)) / 68);

    // Super-K Proton Decay Danger Zone (< 10^15.8 GeV)
    const skWallX = xOfLogE(15.8);
    ctx.fillStyle = isLight ? 'rgba(166, 51, 42, 0.09)' : 'rgba(223, 124, 117, 0.11)';
    ctx.fillRect(gx0, gy0, skWallX - gx0, gh);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = palette.burgundy;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(skWallX, gy0);
    ctx.lineTo(skWallX, gy0 + gh);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.burgundy;
    ctx.font = `600 9px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText('Super-K Proton-Decay Wall', skWallX - 5, gy0 + 13);

    // Safe Unification Zone (10^15.8 -> 10^18.5)
    ctx.fillStyle = isLight ? 'rgba(31, 107, 67, 0.08)' : 'rgba(114, 185, 134, 0.09)';
    ctx.fillRect(skWallX, gy0, xOfLogE(18.5) - skWallX, gh);

    // Grid lines
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    [10, 20, 30, 40, 50, 60].forEach((v) => {
      const yy = yOfInvAlpha(v);
      ctx.beginPath();
      ctx.moveTo(gx0, yy);
      ctx.lineTo(gx0 + gw, yy);
      ctx.stroke();
    });

    // Axes
    ctx.strokeStyle = palette.axisBold;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw, gy0 + gh);
    ctx.stroke();

    // 3 Force Lines (starting at real PDG values at M_Z = 10^2 GeV: 1/α1=59, 1/α2=29.6, 1/α3=8.5)
    const forces = [
      { name: 'EM (1/α₁)', y0: 59.0, col: palette.blue },
      { name: 'Weak (1/α₂)', y0: 29.6, col: palette.orange },
      { name: 'Strong (1/α₃)', y0: 8.5, col: palette.purple },
    ];

    const meetInvA = ng === 3 ? 35.37 : ng === 2 ? 41.5 : ng === 4 ? 32.0 : 12.0;

    forces.forEach((f, idx) => {
      ctx.strokeStyle = f.col;
      ctx.lineWidth = focusedSym === 'B_unif' || focusedSym === 'Witness_B' ? 3.0 : 2.3;
      ctx.beginPath();
      for (let step = 0; step <= 60; step++) {
        const le = logMin + (step / 60) * (logMax - logMin);
        let invA;
        if (ng === 5) {
          // Diverging/missing lines (B ratio fails!)
          const slopes = [-2.55, -0.75, 0.45];
          invA = f.y0 + slopes[idx] * (le - logMin);
        } else {
          // Converge toward (d.logMU, meetInvA) with a kink at threshold scale
          const t = (le - logMin) / (d.logMU - logMin);
          const kink = le > 4.35 ? 1.0 : 0.85;
          invA = f.y0 + (meetInvA - f.y0) * t * (0.92 + 0.08 * kink);
          if (ng !== 3 && idx === 1) invA += (le - logMin) * (ng === 2 ? -0.18 : 0.24);
        }
        const px = xOfLogE(le);
        const py = yOfInvAlpha(invA);
        if (step === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Label at left start
      ctx.fillStyle = f.col;
      ctx.font = `600 9px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.fillText(f.name, gx0 + 4, yOfInvAlpha(f.y0) - 5);
    });

    // Meeting point dot
    if (ng !== 5) {
      const mx = xOfLogE(d.logMU);
      const my = yOfInvAlpha(meetInvA);
      ctx.fillStyle = d.pass ? palette.green : palette.burgundy;
      ctx.beginPath();
      ctx.arc(mx, my, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.bg;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = d.pass ? palette.green : palette.burgundy;
      ctx.font = `700 9.5px ${FONT_MONO}`;
      ctx.textAlign = ng === 3 ? 'right' : 'left';
      ctx.fillText(
        ng === 3 ? 'M_U = 4.18×10¹⁷ GeV ✓' : 'Hits Proton Wall ✗',
        ng === 3 ? mx - 10 : mx + 10,
        my - 10
      );
    }

    // Verdict banner inside left panel top
    roundRect(ctx, leftX + 12, panelY + 8, leftW - 24, 24, 6);
    ctx.fillStyle = d.pass
      ? (isLight ? 'rgba(31, 107, 67, 0.14)' : 'rgba(114, 185, 134, 0.18)')
      : (isLight ? 'rgba(166, 51, 42, 0.14)' : 'rgba(223, 124, 117, 0.18)');
    ctx.fill();
    ctx.strokeStyle = d.pass ? palette.green : palette.burgundy;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = d.pass ? palette.green : palette.burgundy;
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${d.title} · ${d.verdict}`, leftX + leftW / 2, panelY + 23);

    // X-axis ticks
    ctx.fillStyle = palette.textFaint;
    ctx.font = `9.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    [2, 6, 10, 14, 18].forEach((le) => {
      ctx.fillText(`10^${le}`, xOfLogE(le), gy0 + gh + 14);
    });
    ctx.fillText('Energy Scale (GeV)', gx0 + gw / 2, gy0 + gh + 30);

    // --- RIGHT PANEL: Warped 5D Hallway ---
    const hx0 = rightX + 26;
    const hx1 = rightX + rightW - 26;
    const hyMid = panelY + 125;
    const uvHalfH = 74;
    const irHalfH = 18;

    // Exponentially narrowing hallway walls
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = hx0 + t * (hx1 - hx0);
      const halfH = irHalfH + (uvHalfH - irHalfH) * Math.exp(-2.6 * t);
      if (i === 0) ctx.moveTo(x, hyMid - halfH);
      else ctx.lineTo(x, hyMid - halfH);
    }
    for (let i = 40; i >= 0; i--) {
      const t = i / 40;
      const x = hx0 + t * (hx1 - hx0);
      const halfH = irHalfH + (uvHalfH - irHalfH) * Math.exp(-2.6 * t);
      ctx.lineTo(x, hyMid + halfH);
    }
    ctx.closePath();
    ctx.fillStyle = isLight ? 'rgba(13, 97, 104, 0.10)' : 'rgba(100, 184, 190, 0.12)';
    ctx.fill();
    ctx.strokeStyle = focusedSym === 'F_FN_q' ? palette.orange : palette.blue;
    ctx.lineWidth = focusedSym === 'F_FN_q' ? 2.4 : 1.5;
    ctx.stroke();

    // Hallway door labels
    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('Gravity Door', hx0, hyMid - uvHalfH - 8);
    ctx.fillStyle = palette.orange;
    ctx.textAlign = 'right';
    ctx.fillText('Higgs Door', hx1, hyMid - irHalfH - 12);

    // Particle wavepacket positioned along the hallway (q=0 near Higgs Door -> heavy; q=4 near Gravity Door -> light)
    const tPos = Math.max(0.05, Math.min(0.95, 1 - hallwayQ / 4.2));
    const px = hx0 + tPos * (hx1 - hx0);
    const halfHAtPos = irHalfH + (uvHalfH - irHalfH) * Math.exp(-2.6 * tPos);

    // Vertical marker & glowing particle orb
    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px, hyMid - halfHAtPos);
    ctx.lineTo(px, hyMid + halfHAtPos);
    ctx.stroke();

    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(px, hyMid, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.bg;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Mass meter card inside right panel bottom
    const massMeV = massMeVForQ(hallwayQ);
    const massStr =
      massMeV >= 1000
        ? `${(massMeV / 1000).toFixed(1)} GeV`
        : massMeV >= 1
        ? `${massMeV.toFixed(1)} MeV`
        : `${massMeV.toFixed(2)} MeV`;

    const cardY = panelY + panelH - 102;
    roundRect(ctx, rightX + 14, cardY, rightW - 28, 86, 8);
    ctx.fillStyle = isLight ? 'rgba(23, 27, 32, 0.05)' : 'rgba(255, 255, 255, 0.04)';
    ctx.fill();
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 10.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText(`Step q = ${hallwayQ.toFixed(1)} along warped hallway`, rightX + rightW / 2, cardY + 20);

    ctx.fillStyle = palette.orange;
    ctx.font = `700 17px ${FONT_MONO}`;
    ctx.fillText(`Mass feel: ${massStr}`, rightX + rightW / 2, cardY + 46);

    ctx.fillStyle = palette.textFaint;
    ctx.font = `10px ${FONT_SANS}`;
    ctx.fillText(fermionNameForQ(hallwayQ), rightX + rightW / 2, cardY + 68);

    // Bottom quiet bar
    ctx.fillStyle = palette.textFaint;
    ctx.font = `10.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(d.spectrum, leftX, H - 12);
    ctx.textAlign = 'right';
    ctx.fillText('Modules 54, 60–61 · Geometric Hierarchy', W - 20, H - 12);
  }

  wireEquationBridge('eq-cosmos-sudoku', {
    onFocus(sym) {
      focusedSym = sym;
      draw();
    },
    getLiveValue(sym) {
      if (sym === 'Witness_B' || sym === 'Str_1') return `Live: Testing N_g = ${ng} (${NG_DATA[ng].verdict})`;
      if (sym === 'B_unif') return ng === 3 ? 'Live: B = 55/74 = 0.7432 > 0.7172 (PASS)' : `Live: N_g = ${ng} misses unification lock`;
      if (sym === 'F_FN_q') return `Live: Hallway step q = ${hallwayQ.toFixed(1)} → ${massMeVForQ(hallwayQ).toFixed(1)} MeV`;
      return null;
    },
  });

  syncUI();
  redrawOnTheme(draw);
  draw();
}

/* =========================================================================
 * TOY 4 — Cosmic History Scrubber: t = 0 -> 13.8 Gyr (#canvas-cosmos-timeline)
 * ========================================================================= */
function initCosmicTimelineToy() {
  const canvas = document.getElementById('canvas-cosmos-timeline');
  if (!canvas) return;

  const W = 740;
  const H = 350;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const slider = document.getElementById('timeline-slider');
  const eraBtns = [...document.querySelectorAll('[data-era-idx]')];
  const btnAuto = document.getElementById('timeline-autoplay');

  const outEra = document.getElementById('tl-card-era');
  const outTemp = document.getElementById('tl-card-temp');
  const outWhat = document.getElementById('tl-card-what');
  const outScope = document.getElementById('tl-card-scope');

  const ERAS = [
    {
      name: '1. The First Tick (Smooth Start)',
      time: 't = 0 (Smooth 4D Cap)',
      temp: 'Quantum Horizon · Size ~ 10⁻²⁷ cm',
      what: 'Instead of a jagged, impossible infinite point, spacetime starts as a smooth, rounded 4D dome that glues seamlessly onto our expanding universe.',
      scope: 'Upcoming cosmic-microwave space & ground telescopes (LiteBIRD & CMB-S4)',
      sliderPos: 4,
    },
    {
      name: '2. Cosmic Stretching (Inflation)',
      time: 't ≈ 10⁻³⁶ seconds',
      temp: 'Ultra-High Energy · Stretched > 10²⁶×',
      what: 'The coherence field unrolls spacetime flat and stretches microscopic quantum ripples across the sky—planting the exact seeds of every galaxy cluster we see today.',
      scope: 'Planck, ACT, LiteBIRD & CMB-S4 sky maps (predicts ripple ratio r = 0.00350)',
      sliderPos: 22,
    },
    {
      name: '3. Big Warm-Up & Matter vs. Antimatter',
      time: 't ≈ 10⁻¹¹ seconds',
      temp: 'T ≈ 5×10¹⁶ K · Cosmic Crystallization',
      what: 'The warped 5th dimension freezes into place in giant expanding bubbles (ringing space with gentle gravitational waves!). Tiny natural asymmetries let matter beat antimatter by 6 parts in 10 billion.',
      scope: 'LISA space gravitational-wave observatory + Planck matter-density map',
      sliderPos: 42,
    },
    {
      name: '4. Invisible Scaffolding (Dark Matter)',
      time: 't ≈ 10⁻⁹ seconds → 380,000 years',
      temp: 'Higgs Funnel (62.6 GeV) or FIMP Freeze-In',
      what: 'Official LZ 2024 xenon data retired the heavy 3.45–19.96 TeV singlet window (Tier-D #19), leaving the narrow m_h/2 ≈ 62.6 GeV Higgs-resonance funnel or ultra-feeble FIMP freeze-in to weave the invisible galaxy web.',
      scope: 'Official HEPData LZ 2024 (4.2 t·yr) & next-gen XLZD/DARWIN xenon tanks',
      sliderPos: 62,
    },
    {
      name: '5. Ghostly Messengers (Neutrinos)',
      time: 't ≈ 1 second → Today',
      temp: 'Cosmic Neutrino Background (1.95 K)',
      what: 'Ultra-light neutrinos slip free and stream straight through stars and planets untouched, arranged in Normal Ordering (two light rungs below one heavier rung).',
      scope: 'JUNO, DUNE, LEGEND-1000 & nEXO underground neutrino detectors',
      sliderPos: 80,
    },
    {
      name: '6. Today’s Gentle Push (Dark Energy)',
      time: 't = 13.8 Billion Years (Today)',
      temp: 'Space Temp 2.725 K · 93 Billion Light-Years',
      what: 'The late-time coherence field settles gently into its valley, driving cosmic expansion with zero instabilities and making giant empty cosmic voids bend starlight 1.28% less strongly.',
      scope: 'DESI, Euclid & Vera Rubin sky telescopes (cosmic-void lensing −1.28%)',
      sliderPos: 97,
    },
  ];

  let progress = slider ? parseFloat(slider.value) : 4;
  let autoPlay = false;
  let tick = 0;
  let focusedSym = null;

  // Deterministic particles for visuals
  const seeds = Array.from({ length: 64 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41 + 19) % 100) / 100,
    ang: (i * 2.39996) % (Math.PI * 2),
    r: 0.15 + ((i * 29) % 85) / 100,
    isMatter: i % 2 === 0 || i < 6,
  }));

  function currentEraIdx() {
    if (progress < 14) return 0;
    if (progress < 32) return 1;
    if (progress < 52) return 2;
    if (progress < 71) return 3;
    if (progress < 88) return 4;
    return 5;
  }

  function syncUI() {
    const idx = currentEraIdx();
    const era = ERAS[idx];
    if (slider) slider.value = String(Math.round(progress));
    eraBtns.forEach((b) => {
      const bi = parseInt(b.dataset.eraIdx, 10);
      b.classList.toggle('primary', bi === idx);
      b.classList.toggle('active', bi === idx);
    });
    if (btnAuto) btnAuto.textContent = autoPlay ? 'Pause Tour' : 'Play Cosmic Tour';

    if (outEra) outEra.textContent = `${era.name} · ${era.time}`;
    if (outTemp) outTemp.textContent = era.temp;
    if (outWhat) outWhat.textContent = era.what;
    if (outScope) outScope.textContent = era.scope;
  }

  slider?.addEventListener('input', () => {
    progress = parseFloat(slider.value) || 0;
    autoPlay = false;
    syncUI();
  });

  eraBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const bi = parseInt(b.dataset.eraIdx, 10) || 0;
      progress = ERAS[bi].sliderPos;
      autoPlay = false;
      syncUI();
    });
  });

  btnAuto?.addEventListener('click', () => {
    autoPlay = !autoPlay;
    if (autoPlay && progress >= 98) progress = 0;
    syncUI();
  });

  function draw(advance = true) {
    if (advance) {
      tick++;
      if (autoPlay) {
        progress += 0.22;
        if (progress >= 100) {
          progress = 100;
          autoPlay = false;
        }
        if (tick % 4 === 0) syncUI();
      }
    }

    const idx = currentEraIdx();
    const era = ERAS[idx];
    const isLight = getTheme() === 'light';

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Era ${idx + 1} / 6 · ${era.name}`, 22, 24);

    ctx.fillStyle = palette.blue;
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(era.time, W - 22, 24);

    // Stage frame
    const padL = 22;
    const padT = 36;
    const sw = W - 44;
    const sh = H - 78;
    const cx = padL + sw / 2;
    const cy = padT + sh / 2;

    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(padL, padT, sw, sh);
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, sw, sh);

    ctx.save();
    ctx.beginPath();
    ctx.rect(padL + 1, padT + 1, sw - 2, sh - 2);
    ctx.clip();

    if (idx === 0) {
      // Era 1: Smooth Euclidean S^4 Dome gluing into expanding Lorentzian hyperboloid
      const domeR = 76;
      const joinX = cx - 30;
      ctx.strokeStyle = focusedSym === 'S_dS' ? palette.orange : palette.blue;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(joinX, cy, domeR, Math.PI / 2, (3 * Math.PI) / 2);
      ctx.stroke();

      // Expanding flare to the right
      ctx.strokeStyle = palette.brass;
      ctx.lineWidth = 2.4;
      [-1, 1].forEach((sgn) => {
        ctx.beginPath();
        for (let i = 0; i <= 40; i++) {
          const t = i / 40;
          const x = joinX + t * 240;
          const y = cy + sgn * domeR * Math.cosh(t * 0.92);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });

      // Gentle pulsing quantum coherence rings on dome
      for (let k = 1; k <= 3; k++) {
        const rr = ((tick * 0.5 + k * 24) % 72) + 6;
        ctx.strokeStyle = palette.purple;
        ctx.globalAlpha = 0.5 * (1 - rr / 80);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(joinX - domeR, cy, rr, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = palette.green;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Smooth South Pole (No Jagged Singularity!)', joinX - domeR + 10, cy + domeR + 24);
      ctx.fillStyle = palette.brass;
      ctx.fillText('Seamless expansion →', joinX + 125, cy + 4);
    } else if (idx === 1) {
      // Era 2: Cosmic Stretching (Inflationary grid + primordial ripple modes)
      const pulse = (tick * 0.014) % 1;
      for (let k = 0; k < 7; k++) {
        const f = ((k / 7) + pulse) % 1;
        const rad = 18 + Math.pow(f, 1.55) * 340;
        ctx.strokeStyle = k % 2 === 0 ? palette.blue : palette.purple;
        ctx.globalAlpha = (1 - f) * 0.65;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rad * 1.45, rad * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Primordial density wave seeds
      ctx.strokeStyle = focusedSym === 'r_tensor' || focusedSym === 'A_s_prim' ? palette.orange : palette.brass;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = padL + 24; x <= padL + sw - 24; x += 4) {
        const t = (x - padL) / sw;
        const y = cy + Math.sin(t * 22 - tick * 0.07) * 26 + Math.sin(t * 9 + tick * 0.04) * 14;
        if (x === padL + 24) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = palette.text;
      ctx.font = `700 11px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Tiny quantum ripples stretched into galaxy seeds (r = 0.00350)', cx, padT + 26);
    } else if (idx === 2) {
      // Era 3: Reheating + Crystallization Bubbles + Matter beating Antimatter (6 in 10^10)
      for (let b = 0; b < 4; b++) {
        const bx = padL + 110 + b * 155;
        const by = cy + (b % 2 === 0 ? -24 : 26);
        const br = ((tick * 1.1 + b * 35) % 105) + 12;
        ctx.strokeStyle = palette.blue;
        ctx.globalAlpha = Math.max(0, 1 - br / 118) * 0.65;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      seeds.forEach((s, i) => {
        const px = padL + 30 + s.x * (sw - 60) + Math.sin(tick * 0.04 + i) * 10;
        const py = padT + 30 + s.y * (sh - 60) + Math.cos(tick * 0.035 + i) * 8;
        if (i < 9) {
          // Surviving golden matter sparks!
          ctx.fillStyle = palette.orange;
          ctx.beginPath();
          ctx.arc(px, py, 5.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Annihilating pairs flickering gently
          const vis = Math.sin(tick * 0.09 + i) > -0.15;
          if (!vis) return;
          ctx.fillStyle = s.isMatter ? palette.brass : palette.purple;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });

      ctx.fillStyle = palette.orange;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Expanding GW crystallization bubbles + surviving golden matter sparks (η_B = 6.12×10⁻¹⁰)', cx, padT + 24);
    } else if (idx === 3) {
      // Era 4: Invisible Dark Matter Web scaffolding glowing galaxies
      const webNodes = seeds.slice(0, 22).map((s, i) => [
        padL + 40 + s.x * (sw - 80) + Math.sin(tick * 0.012 + i) * 4,
        padT + 34 + s.y * (sh - 68) + Math.cos(tick * 0.012 + i) * 4,
      ]);

      // Dark matter filaments
      ctx.strokeStyle = isLight ? 'rgba(87, 69, 163, 0.32)' : 'rgba(169, 156, 224, 0.34)';
      ctx.lineWidth = 2.0;
      for (let i = 0; i < webNodes.length; i++) {
        for (let j = i + 1; j < webNodes.length; j++) {
          const dx = webNodes[i][0] - webNodes[j][0];
          const dy = webNodes[i][1] - webNodes[j][1];
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            ctx.beginPath();
            ctx.moveTo(webNodes[i][0], webNodes[i][1]);
            ctx.lineTo(webNodes[j][0], webNodes[j][1]);
            ctx.stroke();
          }
        }
      }

      // Halos + nascent galaxies on web intersections
      webNodes.forEach(([nx, ny], i) => {
        ctx.fillStyle = isLight ? 'rgba(87, 69, 163, 0.14)' : 'rgba(169, 156, 224, 0.18)';
        ctx.beginPath();
        ctx.arc(nx, ny, 14 + (i % 3) * 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = palette.orange;
        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.fillStyle = palette.purple;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Singlet Dark-Matter Web (62.6 GeV funnel / FIMP; heavy window retired by LZ24)', cx, padT + 24);
    } else if (idx === 4) {
      // Era 5: Ghostly Neutrino Waves zipping straight through matter + Normal Ordering rungs
      // Draw a translucent planet/matter obstacle
      ctx.fillStyle = isLight ? 'rgba(23, 27, 32, 0.10)' : 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(cx - 80, cy, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = palette.ruleStrong;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = palette.textFaint;
      ctx.font = `600 9.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Dense Matter', cx - 80, cy + 4);

      // Streaming ghostly neutrino waves passing untouched
      [-34, 0, 34].forEach((dy, k) => {
        ctx.strokeStyle = k === 2 ? palette.blue : palette.green;
        ctx.lineWidth = 2.0;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        for (let x = padL + 24; x <= cx + 115; x += 4) {
          const y = cy + dy + Math.sin(x * 0.075 - tick * 0.18 + k * 2) * 8;
          if (x === padL + 24) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Normal Ordering ladder on right
      const lx = cx + 150;
      ctx.fillStyle = palette.textSoft;
      ctx.font = `700 10px ${FONT_MONO}`;
      ctx.textAlign = 'left';
      ctx.fillText('Normal Ordering (96.6%)', lx, padT + 48);

      const rungs = [
        { label: 'm₃ (heaviest)', y: cy - 38, col: palette.orange },
        { label: 'm₂', y: cy + 28, col: palette.blue },
        { label: 'm₁ (lightest)', y: cy + 46, col: palette.green },
      ];
      rungs.forEach((rg) => {
        ctx.strokeStyle = rg.col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lx, rg.y);
        ctx.lineTo(lx + 64, rg.y);
        ctx.stroke();
        ctx.fillStyle = rg.col;
        ctx.font = `600 9.5px ${FONT_MONO}`;
        ctx.fillText(rg.label, lx + 72, rg.y + 3);
      });
    } else {
      // Era 6: Today's Gentle Push (Expanding Cosmic Voids & Weak Lensing Σ - 1 = -1.28%)
      const voidX = cx;
      const voidY = cy + 6;
      const voidR = 66 + Math.sin(tick * 0.03) * 4;

      // Huge cosmic void in center
      ctx.fillStyle = isLight ? 'rgba(13, 97, 104, 0.08)' : 'rgba(100, 184, 190, 0.09)';
      ctx.beginPath();
      ctx.arc(voidX, voidY, voidR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = focusedSym === 'Sigma_void' ? palette.orange : palette.blue;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Outward expansion arrows
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        const x0 = voidX + Math.cos(ang) * (voidR + 8);
        const y0 = voidY + Math.sin(ang) * (voidR + 8);
        const x1 = voidX + Math.cos(ang) * (voidR + 28);
        const y1 = voidY + Math.sin(ang) * (voidR + 28);
        ctx.strokeStyle = palette.brass;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }

      // Light ray skimming the cosmic void
      ctx.strokeStyle = palette.orange;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(padL + 30, voidY - 38);
      ctx.quadraticCurveTo(voidX, voidY - 52, padL + sw - 30, voidY - 32);
      ctx.stroke();

      ctx.fillStyle = palette.blue;
      ctx.font = `700 10.5px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.fillText('Unscreened Cosmic Void', voidX, voidY - 2);
      ctx.fillStyle = palette.orange;
      ctx.font = `600 10px ${FONT_MONO}`;
      ctx.fillText('Weak lensing Σ − 1 = −1.283%', voidX, voidY + 14);
      ctx.fillStyle = palette.textSoft;
      ctx.fillText('Ghost-free evolving dark energy F(K)R · Testable by Euclid, Rubin & DESI', cx, padT + 24);
    }

    ctx.restore();

    // Bottom progress rail with 6 era markers
    const railY = H - 20;
    ctx.strokeStyle = palette.ruleStrong;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padL + 16, railY);
    ctx.lineTo(W - padL - 16, railY);
    ctx.stroke();

    const railW = W - 2 * padL - 32;
    const fillX = padL + 16 + (progress / 100) * railW;
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padL + 16, railY);
    ctx.lineTo(fillX, railY);
    ctx.stroke();

    ERAS.forEach((e, i) => {
      const mx = padL + 16 + (e.sliderPos / 100) * railW;
      ctx.fillStyle = i <= idx ? palette.blue : palette.ruleStrong;
      ctx.beginPath();
      ctx.arc(mx, railY, i === idx ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  wireEquationBridge('eq-cosmos-timeline', {
    onFocus(sym) {
      focusedSym = sym;
      draw(false);
    },
    getLiveValue(sym) {
      const era = ERAS[currentEraIdx()];
      if (sym === 'S_dS' || sym === 'A_s_prim' || sym === 'r_tensor') return `Live: Era = ${era.name} (r = 0.00350)`;
      if (sym === 'eta_B') return `Live: Matter survival = 6.12 × 10⁻¹⁰ (Era 3)`;
      if (sym === 'Sigma_void') return `Live: Void lensing = −1.283% at z = 1 (Era 6)`;
      return null;
    },
  });

  syncUI();
  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
}

/* =========================================================================
 * TOY 5 — How to Prove Us Wrong: Experiment Scorecard (#canvas-cosmos-falsify)
 * ========================================================================= */
function initFalsificationToy() {
  const canvas = document.getElementById('canvas-cosmos-falsify');
  if (!canvas) return;

  const W = 740;
  const H = 355;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const detBtns = [...document.querySelectorAll('[data-falsify-id]')];
  const outPred = document.getElementById('fals-out-pred');
  const outKill = document.getElementById('fals-out-kill');
  const outWhen = document.getElementById('fals-out-when');

  const DETECTORS = {
    ligo: {
      name: 'LIGO O5 · Black-Hole Ringdown Echoes',
      observable: 'Horizon Core Echo Amplitude |R_coh|',
      unit: '%',
      minVal: 0,
      maxVal: 25,
      currentLimit: 18.3,
      currentLabel: 'O4 90% Ceiling (18.3%)',
      predLow: 10.5,
      predHigh: 13.0,
      predLabel: 'Prediction: 11.8%',
      killThreshold: 8.0,
      killDir: 'below', // null below 8% kills
      killLabel: 'O5 Null < 8% KILLS Core',
      startYear: 2027,
      endYear: 2030,
      predText: 'Faint, thermally damped echoes at 11.8% from our finite Coherence Core—still alive after our honest null result below 18.3% across 16 real LIGO O1–O4 mergers (which already ruled out naive flat mirrors above 5.9%).',
      killText: 'If upgraded LIGO O5 sees zero echoes down to 8%, our 3D Coherence Core reflection model is ruled out immediately.',
      whenText: '2027–2030 (LIGO–Virgo–KAGRA O5 observing run)',
    },
    lisa: {
      name: 'LISA · Space Gravitational-Wave Observatory',
      observable: 'Early-Universe Crystallization Signal (log₁₀ SNR)',
      unit: '',
      minVal: 0,
      maxVal: 7,
      currentLimit: 1.0,
      currentLabel: 'Noise Floor (SNR = 10)',
      predLow: 3.8,
      predHigh: 6.1,
      predLabel: 'Predicted SNR: 10⁴–10⁶',
      killThreshold: 1.2,
      killDir: 'below',
      killLabel: 'Null LISA Band KILLS Deep Supercooling',
      startYear: 2035,
      endYear: 2040,
      predText: 'A strong, low-pitched gravitational-wave hum (1.5–100 mHz) left over from the warped 5th dimension freezing into place in the early universe.',
      killText: 'If LISA hears silence in that frequency band, our deeply supercooled early-universe crystallization story is ruled out.',
      whenText: '2035–2040 (ESA/NASA LISA space mission)',
    },
    xlzd: {
      name: 'XLZD / DARWIN · Underground Liquid-Xenon Tanks',
      observable: 'Surviving Singlet Funnel Mass Window (GeV)',
      unit: ' GeV',
      minVal: 58.0,
      maxVal: 64.0,
      currentLimit: 59.15,
      currentLabel: 'LZ 2024 (4.2 t·yr) Edge (59.15 GeV; heavy TeV RETIRED)',
      predLow: 59.15,
      predHigh: 62.63,
      predLabel: 'm_h/2 Funnel: 59.15–62.63 GeV',
      killThreshold: 62.0,
      killDir: 'below',
      killLabel: 'XLZD Narrows Funnel to 62.0–62.5 GeV',
      startYear: 2031,
      endYear: 2038,
      predText: 'Official HEPData LZ 2024 (4.2 t·yr) retired the heavy 3.45–19.96 TeV window (Tier-D #19, m_S ≥ 30.22 TeV), leaving only the m_h/2 ≈ 62.6 GeV Higgs-resonance funnel ([59.15, 62.63] GeV) and FIMP freeze-in (λ_HS = 2.38 × 10⁻¹¹).',
      killText: 'DARWIN/XLZD narrows the surviving Higgs-resonance funnel to [62.0, 62.5] GeV (below the xenon neutrino fog right at m_h/2); FIMP freeze-in is unobservable in direct detection.',
      whenText: '2031–2038 (XLZD / DARWIN multi-ton underground xenon tanks)',
    },
    legend: {
      name: 'LEGEND-1000 / nEXO · Underground Neutrino Tanks',
      observable: 'Effective Majorana Mass |m_ββ| (meV)',
      unit: ' meV',
      minVal: 0,
      maxVal: 28,
      currentLimit: 24.0,
      currentLabel: 'Current Bounds (~24–40 meV)',
      predLow: 1.0,
      predHigh: 5.0,
      predLabel: 'Normal Ordering: < 5 meV',
      killThreshold: 14.3,
      killDir: 'above',
      killLabel: 'IO Band > 14.3 meV Tests Ordering',
      startYear: 2030,
      endYear: 2038,
      predText: 'Strong 96.6% preference for Normal Ordering (two lighter neutrino rungs below one heavier rung), keeping the rare nuclear-decay signal tiny (< 5 meV).',
      killText: 'If neutrino detectors (JUNO/DUNE) prove Inverted Ordering, or LEGEND-1000 sees a large signal (> 15 meV) with Normal Ordering, our neutrino skeleton fails.',
      whenText: '2026–2038 (JUNO, DUNE, LEGEND-1000 & nEXO)',
    },
    hyperk: {
      name: 'Hyper-Kamiokande · Giant Underground Water Tank',
      observable: 'Proton Lifetime log₁₀(τ_p / years)',
      unit: '',
      minVal: 33.5,
      maxVal: 39.5,
      currentLimit: 34.4,
      currentLabel: 'Super-K Bound (2.4×10³⁴ yr)',
      predLow: 38.0,
      predHigh: 39.2,
      predLabel: 'Our Model: >> 10³⁵ yr (Safe)',
      killThreshold: 35.5,
      killDir: 'below',
      killLabel: 'Seeing Proton Decay ≤ 10³⁵ yr KILLS Model',
      startYear: 2027,
      endYear: 2037,
      predText: 'Because our three-family (3, 7, 5, 1) solution pushes force unification very high (4.18 × 10¹⁷ GeV), protons stay rock-solid well beyond 10³⁵ years.',
      killText: 'If Japan’s giant Hyper-Kamiokande water tank catches protons decaying around 10³⁵ years, our high unification scale is falsified on the spot!',
      whenText: '2027–2037 (Hyper-Kamiokande giant water detector, Japan)',
    },
    euclid: {
      name: 'Euclid + Vera Rubin + DESI · Galaxy Sky Surveys',
      observable: 'Cosmic-Void Light-Bending Shift (%)',
      unit: '%',
      minVal: -2.5,
      maxVal: 0.8,
      currentLimit: 0.0,
      currentLabel: 'Standard Textbook Cosmos (0.00%)',
      predLow: -1.42,
      predHigh: -1.15,
      predLabel: 'F(K)R Prediction: −1.283%',
      killThreshold: -0.25,
      killDir: 'above',
      killLabel: 'Measuring 0.00 ± 0.25% KILLS F(K)R',
      startYear: 2027,
      endYear: 2034,
      predText: 'Giant empty cosmic voids bend background starlight 1.283% less strongly than the standard textbook cosmos (ΛCDM)—a crisp sky-survey signal.',
      killText: 'If Euclid, Vera Rubin, and DESI measure 0.00 ± 0.25% inside cosmic voids, our evolving F(K)R dark-energy law is cleanly falsified.',
      whenText: '2027–2034 (Euclid, DESI DR4, Rubin LSST & Simons Observatory)',
    },
  };

  let activeId = 'ligo';
  let focusedSym = null;

  function syncUI() {
    const d = DETECTORS[activeId];
    detBtns.forEach((b) => {
      const match = b.dataset.falsifyId === activeId;
      b.classList.toggle('primary', match);
      b.classList.toggle('active', match);
    });
    if (outPred) outPred.textContent = d.predText;
    if (outKill) outKill.textContent = d.killText;
    if (outWhen) outWhen.textContent = d.whenText;
  }

  detBtns.forEach((b) => {
    b.addEventListener('click', () => {
      const id = b.dataset.falsifyId;
      if (id && DETECTORS[id]) {
        activeId = id;
        syncUI();
        draw();
      }
    });
  });

  function draw() {
    const d = DETECTORS[activeId];
    const isLight = getTheme() === 'light';

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Header
    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 12.5px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(d.name, 22, 24);

    ctx.fillStyle = palette.blue;
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(`Active Data Window: ${d.startYear}–${d.endYear}`, W - 22, 24);

    const padL = 22;
    const padT = 38;
    const sw = W - 44;
    const sh = H - 72;

    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(padL, padT, sw, sh);
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, sw, sh);

    // --- 1. Main Sensitivity Gauge Bar ---
    const gx = padL + 36;
    const gw = sw - 72;
    const gy = padT + 88;
    const gh = 42;

    const xOf = (v) => gx + ((v - d.minVal) / (d.maxVal - d.minVal)) * gw;

    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 11px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Observable Gauge: ${d.observable}`, gx, gy - 44);

    // Base track
    roundRect(ctx, gx, gy, gw, gh, 8);
    ctx.fillStyle = isLight ? 'rgba(23, 27, 32, 0.07)' : 'rgba(255, 255, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = palette.ruleStrong;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Kill Zone Shading
    const kx = xOf(d.killThreshold);
    ctx.save();
    roundRect(ctx, gx, gy, gw, gh, 8);
    ctx.clip();
    ctx.fillStyle = isLight ? 'rgba(166, 51, 42, 0.22)' : 'rgba(223, 124, 117, 0.25)';
    if (d.killDir === 'below') {
      ctx.fillRect(gx, gy, kx - gx, gh);
    } else {
      ctx.fillRect(kx, gy, gx + gw - kx, gh);
    }

    // Prediction Band Shading
    const px0 = xOf(d.predLow);
    const px1 = xOf(d.predHigh);
    ctx.fillStyle = focusedSym ? palette.orange : palette.blue;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(px0, gy + 4, Math.max(10, px1 - px0), gh - 8);
    ctx.globalAlpha = 1;
    ctx.restore();

    // Kill threshold marker line
    ctx.strokeStyle = palette.burgundy;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(kx, gy - 12);
    ctx.lineTo(kx, gy + gh + 12);
    ctx.stroke();

    ctx.fillStyle = palette.burgundy;
    ctx.font = `700 10px ${FONT_MONO}`;
    ctx.textAlign = d.killDir === 'below' ? 'left' : 'right';
    ctx.fillText(d.killLabel, d.killDir === 'below' ? gx : gx + gw, gy + gh + 28);

    // Prediction callout above bar
    const pMid = (px0 + px1) / 2;
    ctx.strokeStyle = palette.blue;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pMid, gy - 18);
    ctx.lineTo(pMid, gy);
    ctx.stroke();

    ctx.fillStyle = palette.blue;
    ctx.font = `700 10.5px ${FONT_MONO}`;
    ctx.textAlign = pMid > gx + gw * 0.75 ? 'right' : pMid < gx + gw * 0.25 ? 'left' : 'center';
    ctx.fillText(d.predLabel, pMid, gy - 23);

    // Current baseline / ceiling tick
    const cxLim = xOf(d.currentLimit);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = palette.brass;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cxLim, gy - 8);
    ctx.lineTo(cxLim, gy + gh + 8);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.brass;
    ctx.font = `600 9.5px ${FONT_MONO}`;
    ctx.textAlign = cxLim > gx + gw * 0.72 ? 'right' : cxLim < gx + gw * 0.28 ? 'left' : 'center';
    ctx.fillText(d.currentLabel, cxLim, gy + gh + 44);

    // --- 2. 2026–2040 Arrival Timeline Strip ---
    const ty = padT + sh - 54;
    const yMin = 2026;
    const yMax = 2040;
    const xYear = (yr) => gx + ((yr - yMin) / (yMax - yMin)) * gw;

    ctx.fillStyle = palette.textSoft;
    ctx.font = `600 10px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('Real-World Data Arrival Timeline (2026–2040)', gx, ty - 14);

    ctx.strokeStyle = palette.ruleStrong;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gx, ty);
    ctx.lineTo(gx + gw, ty);
    ctx.stroke();

    const sX = xYear(d.startYear);
    const eX = xYear(d.endYear);
    ctx.strokeStyle = palette.green;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sX, ty);
    ctx.lineTo(eX, ty);
    ctx.stroke();
    ctx.lineCap = 'butt';

    ctx.fillStyle = palette.textFaint;
    ctx.font = `9.5px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    [2026, 2028, 2030, 2032, 2034, 2036, 2038, 2040].forEach((yr) => {
      const xx = xYear(yr);
      ctx.fillText(String(yr), xx, ty + 18);
    });

    // Bottom quiet bar
    ctx.fillStyle = palette.textFaint;
    ctx.font = `10.5px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText('Blue band: Framework prediction · Red zone: Clean kill trigger', padL, H - 12);
    ctx.textAlign = 'right';
    ctx.fillText('Zero Hype · Strict Falsifiability', W - padL, H - 12);
  }

  wireEquationBridge('eq-cosmos-falsify', {
    onFocus(sym) {
      focusedSym = sym;
      draw();
    },
    getLiveValue(sym) {
      const d = DETECTORS[activeId];
      if (sym === 'Witness_B') return `Live: Inspecting ${d.name}`;
      if (sym === 'sigma_SI_plat') return `Live: Heavy TeV window RETIRED by LZ 2024 → m_h/2 ≈ 62.6 GeV funnel & FIMP survive`;
      if (sym === 'Sigma_void') return `Live: Euclid/DESI void lensing = −1.283% at z = 1`;
      return null;
    },
  });

  syncUI();
  redrawOnTheme(draw);
  draw();
}

/* Boot whichever toys are present on the active page */
initLiquidCrystalToy();
initBlackHoleToy();
initCosmicSudokuToy();
initCosmicTimelineToy();
initFalsificationToy();
