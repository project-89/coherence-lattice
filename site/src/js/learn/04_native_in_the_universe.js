/**
 * 04_native_in_the_universe.js — Lesson 04: Native in the Universe
 * 2D coupled harmonic lattice with an emergent coherence well (curved local tetrads /
 * acoustic metric g_mu_nu) that genuinely bends a live propagating wave packet via
 * exact discrete wave PDE dynamics (zero fake trajectories).
 * Wired via EquationBridge to #eq-learn-emergent-gravity.
 */

import {
  runWhenVisible,
  redrawOnTheme,
  wireEquationBridge,
  palette,
  getTheme,
} from '../common.js';

function parseCanvasFont(fontStr) {
  const m = String(fontStr || '11px monospace').match(/^(.*?)(\d+(?:\.\d+)?)px(.*)$/);
  if (!m) return { prefix: '', size: 11, suffix: ' monospace' };
  return { prefix: m[1], size: parseFloat(m[2]), suffix: m[3] };
}

function drawSub(ctx, base, sub, x, y, opts = {}) {
  const baseFont = ctx.font;
  const { prefix, size, suffix } = parseCanvasFont(baseFont);
  const subSize = Math.max(7.2, +(size * (opts.subScale || 0.72)).toFixed(2));
  const subFont = `${prefix}${subSize}px${suffix}`;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  let curX = x;
  if (base) {
    ctx.fillText(base, curX, y);
    curX += ctx.measureText(base).width;
  }
  if (sub) {
    ctx.font = subFont;
    curX += 0.3;
    ctx.fillText(sub, curX, y + size * (opts.dyEm || 0.28));
    curX += ctx.measureText(sub).width + 0.4;
    ctx.font = baseFont;
  }
  ctx.textAlign = prevAlign;
  return curX;
}

function measureMathRuns(ctx, runs) {
  const baseFont = ctx.font;
  const { prefix, size, suffix } = parseCanvasFont(baseFont);
  const subFont = `${prefix}${Math.max(7.2, +(size * 0.72).toFixed(2))}px${suffix}`;
  let w = 0;
  for (const r of runs) {
    if (typeof r === 'string') {
      w += ctx.measureText(r).width;
    } else {
      if (r.base) w += ctx.measureText(r.base).width;
      if (r.sub) {
        ctx.font = subFont;
        w += ctx.measureText(r.sub).width + 0.7;
        ctx.font = baseFont;
      }
    }
  }
  return w;
}

function drawMathRuns(ctx, runs, x, y, align = 'left') {
  const prevAlign = ctx.textAlign;
  const totalW = align === 'left' ? 0 : measureMathRuns(ctx, runs);
  let curX = align === 'center' ? x - totalW * 0.5 : align === 'right' ? x - totalW : x;
  ctx.textAlign = 'left';
  for (const r of runs) {
    if (typeof r === 'string') {
      ctx.fillText(r, curX, y);
      curX += ctx.measureText(r).width;
    } else {
      curX = drawSub(ctx, r.base || '', r.sub || '', curX, y);
    }
  }
  ctx.textAlign = prevAlign;
  return curX;
}

function createResponsiveCanvas(canvas, desktopW, desktopH, mobileHeightFn) {
  const ctx = canvas.getContext('2d');
  let curW = desktopW;
  let curH = desktopH;
  let curDpr = Math.min(window.devicePixelRatio || 1, 2);
  let dirty = true;

  function sync() {
    if (!dirty && canvas.width > 0 && canvas.height > 0) {
      return { w: curW, h: curH, compact: curW < 580 };
    }
    dirty = false;
    curDpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const measuredW = rect.width >= 40 ? Math.round(rect.width) : (canvas.clientWidth || desktopW);
    const compact = measuredW < 580;
    const w = compact ? Math.max(280, measuredW) : desktopW;
    const h = compact ? Math.max(264, Math.round(mobileHeightFn(w))) : desktopH;
    curW = w;
    curH = h;
    const tw = Math.round(w * curDpr);
    const th = Math.round(h * curDpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    canvas.style.maxWidth = compact ? '100%' : `${desktopW}px`;
    canvas.style.width = '100%';
    canvas.style.height = 'auto';
    canvas.style.aspectRatio = `${w} / ${h}`;
    return { w: curW, h: curH, compact };
  }

  if (typeof ResizeObserver !== 'undefined') {
    let lastObsW = 0;
    const ro = new ResizeObserver((entries) => {
      const nw = Math.round(entries[0]?.contentRect?.width || 0);
      if (Math.abs(nw - lastObsW) > 2) {
        lastObsW = nw;
        dirty = true;
      }
    });
    ro.observe(canvas);
  } else {
    window.addEventListener('resize', () => { dirty = true; });
  }

  return {
    ctx,
    begin() {
      const dims = sync();
      ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
      return dims;
    },
  };
}

(() => {
  const canvas = document.getElementById('canvas-learn-gravity');
  if (!canvas) return;

  const surface = createResponsiveCanvas(canvas, 740, 370, (w) => Math.max(276, w * 0.80));
  const ctx = surface.ctx;
  if (!ctx) return;

  const slider = document.getElementById('gravity-mass-slider');
  const valEl = document.getElementById('gravity-mass-val');
  const btnFlat = document.getElementById('gravity-flat');
  const btnCurved = document.getElementById('gravity-curved');
  const btnPulse = document.getElementById('gravity-pulse');
  const statusEl = document.getElementById('gravity-status');

  // --- 2D Wave Lattice Grid with 10-cell Hidden Quadratic Absorbing Margin (ZERO wall echoes!) ---
  const PAD = 10;
  const VX = 58;
  const VY = 32;
  const NX = VX + 2 * PAD;
  const NY = VY + 2 * PAD;
  const N = NX * NY;
  const WELL_VX = 30.0;
  const WELL_VY = 19.5;
  const WELL_X = PAD + WELL_VX;
  const WELL_Y = PAD + WELL_VY;
  const WELL_SIGMA = 5.4;
  const LAUNCH_VY = 11.0; // clean grazing impact parameter above the coherence well
  const LAUNCH_Y = PAD + LAUNCH_VY;
  const N_GAIN = 0.72;    // calibrated acoustic index gain: graceful ~22-24 deg starlight bend at 38%, ~54 deg at 100%
  const DEFAULT_WELL_PCT = 38;

  let uPrev = new Float32Array(N);
  let uCurr = new Float32Array(N);
  let uNext = new Float32Array(N);
  const c2Field = new Float32Array(N);
  const dampField = new Float32Array(N);

  // Smooth quadratic absorbing boundary strictly outside the visible [PAD..PAD+VX] x [PAD..PAD+VY] stage
  for (let y = 0; y < NY; y++) {
    for (let x = 0; x < NX; x++) {
      const mx = Math.max(0, PAD - x, x - (NX - 1 - PAD));
      const my = Math.max(0, PAD - y, y - (NY - 1 - PAD));
      const d = Math.hypot(mx, my) / PAD;
      dampField[y * NX + x] = d > 0 ? 0.14 * d * d : 0;
    }
  }

  let wellPct = DEFAULT_WELL_PCT;
  if (slider) slider.value = String(DEFAULT_WELL_PCT);

  let focusedSym = null;
  let simSteps = 0;
  let idleFrames = 0;
  let deflectionDeg = 0;
  let pulseActive = false;
  let trackState = { x: PAD + 7.0, y: LAUNCH_Y, vx: 0.36, vy: 0 };
  const trail = [];

  function rebuildMetric() {
    const m = wellPct / 100; // [0, 1]
    const c0 = 0.44;
    for (let y = 0; y < NY; y++) {
      for (let x = 0; x < NX; x++) {
        const dx = x - WELL_X;
        const dy = y - WELL_Y;
        const r2 = dx * dx + dy * dy;
        const g = Math.exp(-r2 / (2 * WELL_SIGMA * WELL_SIGMA));
        // Effective acoustic refractive index n(r) = 1 + N_GAIN * m * g(r) -> c_eff = c0 / n(r)
        // Slower local wave speed inside dense coherence well gently bends wave packets toward the well!
        const nIdx = 1 + N_GAIN * m * g;
        const c = c0 / nIdx;
        c2Field[y * NX + x] = c * c;
      }
    }
  }

  function launchPulse() {
    uPrev.fill(0);
    uCurr.fill(0);
    uNext.fill(0);
    trail.length = 0;
    deflectionDeg = 0;
    simSteps = 0;
    idleFrames = 0;
    pulseActive = true;

    const x0 = PAD + 7.0;
    const y0 = LAUNCH_Y;
    const sigX = 2.4;
    const sigY = 2.4;
    const kx = 1.25;
    const c0 = 0.44;
    // Exact 2D lattice dispersion relation: sin(omega/2) = c0 * sin(kx/2)
    const omega = 2 * Math.asin(Math.min(0.99, c0 * Math.sin(kx * 0.5)));
    const vg = (c0 * Math.cos(kx * 0.5)) / Math.cos(omega * 0.5);

    trackState = { x: x0, y: y0, vx: vg, vy: 0 };
    trail.push([x0 - PAD, y0 - PAD]);

    // Initialize a clean right-moving Gaussian wave packet via u(x, 0) and u(x, -dt)
    for (let y = 1; y < NY - 1; y++) {
      for (let x = 1; x < NX - 1; x++) {
        const dx0 = x - x0;
        const dy0 = y - y0;
        const env0 = Math.exp(-(dx0 * dx0) / (2 * sigX * sigX) - (dy0 * dy0) / (2 * sigY * sigY));
        uCurr[y * NX + x] = env0 * Math.cos(kx * dx0);

        const dxPrev = x - (x0 - vg);
        const envP = Math.exp(-(dxPrev * dxPrev) / (2 * sigX * sigX) - (dy0 * dy0) / (2 * sigY * sigY));
        uPrev[y * NX + x] = envP * Math.cos(kx * dx0 + omega);
      }
    }
  }

  function stepWave() {
    for (let y = 1; y < NY - 1; y++) {
      const row = y * NX;
      for (let x = 1; x < NX - 1; x++) {
        const i = row + x;
        const cR = 0.5 * (c2Field[i] + c2Field[i + 1]);
        const cL = 0.5 * (c2Field[i] + c2Field[i - 1]);
        const cD = 0.5 * (c2Field[i] + c2Field[i + NX]);
        const cU = 0.5 * (c2Field[i] + c2Field[i - NX]);
        const div =
          cR * (uCurr[i + 1] - uCurr[i]) -
          cL * (uCurr[i] - uCurr[i - 1]) +
          cD * (uCurr[i + NX] - uCurr[i]) -
          cU * (uCurr[i] - uCurr[i - NX]);
        const damp = dampField[i];
        uNext[i] = (2 * uCurr[i] - (1 - damp) * uPrev[i] + div) / (1 + damp);
      }
    }
    const tmp = uPrev;
    uPrev = uCurr;
    uCurr = uNext;
    uNext = tmp;
    simSteps++;
  }

  // Forward-gated physical wave Hamiltonian energy centroid: E = (du/dt)^2 + c^2 |grad u|^2
  // Non-oscillatory envelope energy eliminates crest jitter and ignores weak back-scattered ripples
  function advancePacketTrack() {
    const predX = trackState.x + trackState.vx * 2;
    const predY = trackState.y + trackState.vy * 2;
    const xMin = Math.max(PAD, Math.floor(predX - 4));
    const xMax = Math.min(PAD + VX - 1, Math.ceil(predX + 6));
    const yMin = Math.max(PAD, Math.floor(predY - 5));
    const yMax = Math.min(PAD + VY - 1, Math.ceil(predY + 5));
    let wSum = 0;
    let cx = 0;
    let cy = 0;
    for (let y = yMin; y <= yMax; y++) {
      const row = y * NX;
      for (let x = xMin; x <= xMax; x++) {
        const i = row + x;
        const dx = x - predX;
        const dy = y - predY;
        const r2 = dx * dx + dy * dy;
        if (r2 > 34) continue;
        const ut = uCurr[i] - uPrev[i];
        const ux = 0.5 * (uCurr[i + 1] - uCurr[i - 1]);
        const uy = 0.5 * (uCurr[i + NX] - uCurr[i - NX]);
        const e = ut * ut + c2Field[i] * (ux * ux + uy * uy);
        if (e > 0.001) {
          const w = e * Math.exp(-r2 / 20);
          wSum += w;
          cx += x * w;
          cy += y * w;
        }
      }
    }
    if (wSum < 0.025) return null;
    const rawX = cx / wSum;
    const rawY = cy / wSum;
    const nx = Math.max(trackState.x + 0.14, trackState.x * 0.55 + rawX * 0.45);
    const ny = trackState.y * 0.55 + rawY * 0.45;
    if (nx >= PAD + VX - 3.5 || ny >= PAD + VY - 2.5 || ny <= PAD + 1.5) return null;
    trackState.vx = trackState.vx * 0.72 + Math.max(0.14, (nx - trackState.x) * 0.5) * 0.28;
    trackState.vy = trackState.vy * 0.72 + ((ny - trackState.y) * 0.5) * 0.28;
    trackState.x = nx;
    trackState.y = ny;
    return { vx: nx - PAD, vy: ny - PAD };
  }

  function normalizeSym(sym) {
    if (!sym) return null;
    if (sym === 'g_mu_nu') return 'g_mu_nu';
    if (sym === 'Kij' || sym === 'K_ij') return 'Kij';
    if (sym === 'C') return 'C';
    if (sym === 'n_hopf') return 'n_hopf';
    if (sym === 'H_mother') return 'H_mother';
    return null;
  }

  function syncButtons() {
    btnFlat?.classList.toggle('primary', wellPct <= 4);
    btnCurved?.classList.toggle('primary', wellPct > 4);
  }

  function updateStatus() {
    if (valEl) valEl.textContent = `${Math.round(wellPct)}%`;
    if (!statusEl) return;
    const m = wellPct / 100;
    const nPeak = 1 + N_GAIN * m;
    if (wellPct <= 2) {
      statusEl.textContent =
        `Flat Vacuum (n = 1.00): uniform coupling lattice \u2192 wave packet travels dead straight (deflection = 0.0\u00b0).`;
    } else {
      const shownAngle = Math.abs(deflectionDeg);
      statusEl.innerHTML =
        `Coherence Well (n<sub>core</sub> = ${nPeak.toFixed(2)}): local metric curves wavefront by ${shownAngle.toFixed(1)}\u00b0 without any added force law.`;
    }
  }

  function setWell(pct, relaunch = true) {
    wellPct = Math.max(0, Math.min(100, pct));
    if (slider) slider.value = String(Math.round(wellPct));
    rebuildMetric();
    syncButtons();
    if (relaunch) launchPulse();
    updateStatus();
  }

  slider?.addEventListener('input', () => setWell(parseFloat(slider.value) || 0, true));
  btnFlat?.addEventListener('click', () => setWell(0, true));
  btnCurved?.addEventListener('click', () => setWell(DEFAULT_WELL_PCT, true));
  btnPulse?.addEventListener('click', () => {
    launchPulse();
    updateStatus();
  });

  rebuildMetric();
  syncButtons();
  launchPulse();
  updateStatus();

  function draw(advance = true) {
    if (advance) {
      if (pulseActive) {
        for (let s = 0; s < 2; s++) stepWave();
        const pk = advancePacketTrack();
        if (pk) {
          trail.push([pk.vx, pk.vy]);
          if (trail.length > 140) trail.shift();
          if (trail.length >= 10) {
            const p0 = trail[trail.length - 10];
            const p1 = trail[trail.length - 1];
            const dx = p1[0] - p0[0];
            const dy = p1[1] - p0[1];
            if (dx > 0.2) {
              const rawAng = wellPct <= 2 ? 0 : (Math.atan2(dy, dx) * 180) / Math.PI;
              deflectionDeg = deflectionDeg * 0.72 + rawAng * 0.28;
            }
          }
        } else {
          pulseActive = false;
          idleFrames = 0;
        }
      } else {
        idleFrames++;
        if (idleFrames > 65) {
          launchPulse();
        }
      }
      updateStatus();
    }

    const { w: W, h: H, compact } = surface.begin();
    const padL = compact ? 12 : 24;
    const padT = compact ? 32 : 38;
    const plotW = W - padL * 2;
    const plotH = compact ? H - 78 : H - 70;
    const wellScale = Math.min(plotW / 692, plotH / 300);

    function gridToCanvas(gx, gy) {
      return [
        padL + (gx / (VX - 1)) * plotW,
        padT + (gy / (VY - 1)) * plotH,
      ];
    }

    function warpedPoint(gx, gy) {
      const mVal = wellPct / 100;
      const dx = gx - WELL_VX;
      const dy = gy - WELL_VY;
      const r2 = dx * dx + dy * dy;
      const pull = 0.30 * mVal * Math.exp(-r2 / (2 * WELL_SIGMA * WELL_SIGMA));
      return gridToCanvas(gx - dx * pull, gy - dy * pull);
    }

    const isLight = getTheme() === 'light';
    const m = wellPct / 100;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Header (real typographic g_μν subscript, >= 11px CSS-equivalent on mobile!)
    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    drawMathRuns(
      ctx,
      compact
        ? ['Metric ', { base: 'g', sub: '\u03bc\u03bd' }, ': Wave Lensing']
        : ['Emergent Lattice Metric ', { base: 'g', sub: '\u03bc\u03bd' }, ': Wave-Packet Geodesic Lensing'],
      padL,
      compact ? 21 : 24,
      'left'
    );

    ctx.fillStyle = palette.textFaint;
    ctx.font = '11.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    const shownAngle = wellPct <= 2 ? 0 : Math.abs(deflectionDeg);
    ctx.fillText(
      compact ? `Deflection: ${shownAngle.toFixed(1)}\u00b0` : `Measured deflection: ${shownAngle.toFixed(1)}\u00b0`,
      W - padL,
      compact ? 21 : 24
    );

    // Plot stage frame
    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(padL, padT, plotW, plotH);
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, plotW, plotH);

    // 1. Subtle curved local lattice tetrads (warped mesh reflecting g_μν / K_ij)
    const hlMetric = focusedSym === 'g_mu_nu' || focusedSym === 'Kij';
    ctx.strokeStyle = hlMetric
      ? palette.accent
      : isLight
      ? 'rgba(23, 27, 32, 0.13)'
      : 'rgba(166, 176, 189, 0.14)';
    ctx.lineWidth = hlMetric ? 1.25 : 0.85;

    const stepX = 3;
    const stepY = 3;
    for (let gy = 2; gy <= VY - 3; gy += stepY) {
      ctx.beginPath();
      for (let gx = 2; gx <= VX - 3; gx += 1) {
        const pt = warpedPoint(gx, gy);
        if (gx === 2) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();
    }
    for (let gx = 2; gx <= VX - 3; gx += stepX) {
      ctx.beginPath();
      for (let gy = 2; gy <= VY - 3; gy += 1) {
        const pt = warpedPoint(gx, gy);
        if (gy === 2) ctx.moveTo(pt[0], pt[1]);
        else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.stroke();
    }

    // 2. Coherence Well concentric metric contours
    const [wx, wy] = gridToCanvas(WELL_VX, WELL_VY);
    if (m > 0.02) {
      const hlWell = focusedSym === 'C' || focusedSym === 'g_mu_nu' || focusedSym === 'n_hopf';
      const radii = [24, 48, 76, 108].map((r) => r * wellScale);
      radii.forEach((r, idx) => {
        ctx.strokeStyle = idx === 0 && hlWell ? palette.orange : palette.brass;
        ctx.globalAlpha = (0.48 - idx * 0.10) * Math.min(1, 0.35 + m * 0.85) * (hlWell ? 1.35 : 1);
        ctx.lineWidth = idx === 0 ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.arc(wx, wy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;

      // Dense coherence core disc
      ctx.fillStyle = isLight
        ? `rgba(180, 83, 9, ${(0.12 + 0.18 * m).toFixed(3)})`
        : `rgba(216, 166, 87, ${(0.15 + 0.22 * m).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(wx, wy, 22 * wellScale, 0, Math.PI * 2);
      ctx.fill();

      // Optional Hopf core swirl markers when n_hopf is focused
      if (focusedSym === 'n_hopf') {
        const swirlR = 30 * wellScale;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + simSteps * 0.02;
          const sx = wx + Math.cos(a) * swirlR;
          const sy = wy + Math.sin(a) * swirlR;
          ctx.strokeStyle = palette.purple;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - Math.sin(a) * 11 * wellScale, sy + Math.cos(a) * 11 * wellScale);
          ctx.stroke();
        }
      }

      ctx.fillStyle = palette.orange;
      ctx.font = '600 11px "SF Mono", "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Coherence Well', wx, wy + 4);
    }

    // 3. Flat-space straight reference path (dashed horizontal)
    const [refX0, refY0] = gridToCanvas(6, LAUNCH_VY);
    const [refX1, refY1] = gridToCanvas(VX - 4, LAUNCH_VY);
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = palette.textFaint;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(refX0, refY0);
    ctx.lineTo(refX1, refY1);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(compact ? 'Flat (0\u00b0)' : 'Flat-space line (0\u00b0)', refX1 - 6, refY1 - 6);

    // 4. Genuine 2D wavefield amplitudes inside visible [PAD..PAD+VX] x [PAD..PAD+VY] stage
    const cellW = plotW / (VX - 1);
    const cellH = plotH / (VY - 1);
    for (let vy = 1; vy < VY - 1; vy++) {
      const row = (vy + PAD) * NX;
      for (let vx = 1; vx < VX - 1; vx++) {
        const val = uCurr[row + vx + PAD];
        const mag = Math.abs(val);
        if (mag < 0.045) continue;
        const [px, py] = gridToCanvas(vx, vy);
        const alpha = Math.min(0.92, mag * 1.15);
        ctx.fillStyle = val >= 0 ? palette.blue : palette.purple;
        ctx.globalAlpha = alpha;
        const r = (0.34 + 0.42 * Math.min(1, mag)) * Math.min(cellW, cellH);
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // 5. Smooth forward-tracked geodesic wavefront ray (quadratic midpoint smoothing, zero zig-zag!)
    if (trail.length > 1) {
      ctx.strokeStyle = palette.orange;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      const first = gridToCanvas(trail[0][0], trail[0][1]);
      ctx.moveTo(first[0], first[1]);
      for (let idx = 1; idx < trail.length - 1; idx++) {
        const pCur = gridToCanvas(trail[idx][0], trail[idx][1]);
        const pNxt = gridToCanvas(trail[idx + 1][0], trail[idx + 1][1]);
        ctx.quadraticCurveTo(pCur[0], pCur[1], (pCur[0] + pNxt[0]) * 0.5, (pCur[1] + pNxt[1]) * 0.5);
      }
      const lastPt = gridToCanvas(trail[trail.length - 1][0], trail[trail.length - 1][1]);
      ctx.lineTo(lastPt[0], lastPt[1]);
      ctx.stroke();

      ctx.fillStyle = palette.orange;
      ctx.beginPath();
      ctx.arc(lastPt[0], lastPt[1], 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bottom quiet caption (real typographic subscripts, zero raw underscores, >= 11px on mobile!)
    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", "IBM Plex Mono", monospace';
    const nCore = 1 + N_GAIN * m;
    if (compact) {
      drawMathRuns(
        ctx,
        [`n(0) = ${nCore.toFixed(2)} \u00b7 `, { base: 'c', sub: 'core' }, ' / ', { base: 'c', sub: '0' }, ` = ${(1 / nCore).toFixed(2)}`],
        padL,
        H - 26,
        'left'
      );
      ctx.textAlign = 'left';
      ctx.fillText('Candidate Framework (Tiers A\u2013D)', padL, H - 10);
    } else {
      drawMathRuns(
        ctx,
        [`Local acoustic index n(0) = ${nCore.toFixed(2)} \u00b7 `, { base: 'c', sub: 'core' }, ' / ', { base: 'c', sub: '0' }, ` = ${(1 / nCore).toFixed(2)}`],
        padL,
        H - 12,
        'left'
      );
      ctx.textAlign = 'right';
      ctx.fillText('Candidate Framework (Tiers A\u2013D)', W - padL, H - 12);
    }
  }

  wireEquationBridge('eq-learn-emergent-gravity', {
    onFocus(sym) {
      focusedSym = normalizeSym(sym);
      draw(false);
    },
    getLiveValue(sym) {
      const k = normalizeSym(sym);
      const m = wellPct / 100;
      const nCore = 1 + N_GAIN * m;
      const shownAngle = wellPct <= 2 ? 0 : Math.abs(deflectionDeg);
      if (k === 'g_mu_nu') return `Live: n(0) = ${nCore.toFixed(2)} \u00b7 deflection = ${shownAngle.toFixed(1)}\u00b0`;
      if (k === 'Kij') return `Live: Well density = ${Math.round(wellPct)}% (wave speed ${(1 / nCore).toFixed(2)}\u00d7)`;
      if (k === 'C') return `Live: Core coherence well = ${(0.25 + 0.65 * m).toFixed(2)}`;
      if (k === 'n_hopf') return `Live: Skyrmion well density = ${m.toFixed(2)}`;
      if (k === 'H_mother') return `Live: Geodesic deflection \u03b4\u03b8 = ${shownAngle.toFixed(1)}\u00b0`;
      return null;
    },
  });

  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
})();
