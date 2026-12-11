/**
 * 01_coherence_theorem.js — Lesson 01: The Coherence Theorem
 * 36 coupled oscillators on a ring with interior chords + live C(K) Coherence Curve.
 * Wired via EquationBridge to #eq-learn-coherence.
 */

import {
  runWhenVisible,
  redrawOnTheme,
  wireEquationBridge,
  makeSoundToggle,
  makeVoices,
  phaseColor,
  palette,
  getTheme,
} from '../common.js';

const K_EDGE = 0.64;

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
  if (opts.sup) {
    const supSize = Math.max(7.4, +(size * (opts.supScale || 0.78)).toFixed(2));
    ctx.font = `${prefix}${supSize}px${suffix}`;
    curX += 0.2;
    ctx.fillText(opts.sup, curX, y - size * (opts.supDyEm || 0.32));
    curX += ctx.measureText(opts.sup).width + 0.4;
    ctx.font = baseFont;
  }
  ctx.textAlign = prevAlign;
  return curX;
}

function measureMathRuns(ctx, runs) {
  const baseFont = ctx.font;
  const { prefix, size, suffix } = parseCanvasFont(baseFont);
  const subFont = `${prefix}${Math.max(7.2, +(size * 0.72).toFixed(2))}px${suffix}`;
  const supFont = `${prefix}${Math.max(7.4, +(size * 0.78).toFixed(2))}px${suffix}`;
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
      if (r.sup) {
        ctx.font = supFont;
        w += ctx.measureText(r.sup).width + 0.6;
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
      curX = drawSub(ctx, r.base || '', r.sub || '', curX, y, { sup: r.sup || '' });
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
    const h = compact ? Math.max(250, Math.round(mobileHeightFn(w))) : desktopH;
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
  const canvas = document.getElementById('canvas-learn-coherence');
  if (!canvas) return;

  const surface = createResponsiveCanvas(canvas, 760, 370, () => 560);
  const ctx = surface.ctx;
  if (!ctx) return;

  const slider = document.getElementById('learn1-k-slider');
  const kValEl = document.getElementById('learn1-k-val');
  const btnChaos = document.getElementById('learn1-chaos');
  const btnEdge = document.getElementById('learn1-edge');
  const btnCrystal = document.getElementById('learn1-crystal');
  const regimeEl = document.getElementById('learn1-regime');
  const audioSlotEl = document.getElementById('learn1-audio-slot');

  // --- 36-oscillator ring + interior cluster chords ---
  const N = 36;
  const neighbors = Array.from({ length: N }, () => []);
  const edges = [];
  const edgeSet = new Set();

  function addEdge(a, b, isChord = false) {
    const u = Math.min(a, b);
    const v = Math.max(a, b);
    const key = `${u}:${v}`;
    if (u === v || edgeSet.has(key)) return;
    edgeSet.add(key);
    edges.push({ a: u, b: v, isChord });
    neighbors[u].push(v);
    neighbors[v].push(u);
  }

  // Ring nearest and second-nearest neighbors
  for (let i = 0; i < N; i++) {
    addEdge(i, (i + 1) % N, false);
    addEdge(i, (i + 2) % N, false);
  }
  // Local intra-cluster chords inside three 12-node sectors so coherent arcs emerge cleanly
  for (let sector = 0; sector < 3; sector++) {
    const base = sector * 12;
    addEdge(base + 1, base + 6, true);
    addEdge(base + 3, base + 9, true);
    addEdge(base + 5, base + 10, true);
    addEdge(base + 2, base + 8, true);
  }

  // Intrinsic frequencies forming 3 gentle harmonic communities (deterministic for reproducible curve)
  const omega = new Float32Array(N);
  let meanOm = 0;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const sectorBias = Math.cos(3 * a) * 0.92 + Math.sin(3 * a) * 0.48;
    const fineJitter = Math.sin(i * 12.9898) * 0.34;
    omega[i] = sectorBias + fineJitter;
    meanOm += omega[i];
  }
  meanOm /= N;
  for (let i = 0; i < N; i++) omega[i] -= meanOm;

  let theta = new Float32Array(N);
  let thetaNext = new Float32Array(N);

  function seedPhases(arr) {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      arr[i] = (a * 1.5 + Math.sin(i * 4.13) * 1.2 + Math.PI * 4) % (Math.PI * 2);
    }
  }
  seedPhases(theta);

  // Deterministic PRNG for steady-state curve precomputation
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function stepModel(arr, nextArr, Kval, randFn) {
    const dt = 0.045;
    const noiseAmp = Math.sqrt(2 * 0.16 * dt);
    const kEff = Kval > 1.25 ? Kval + 1.45 * (Kval - 1.25) : Kval;
    for (let i = 0; i < N; i++) {
      const nbs = neighbors[i];
      let coup = 0;
      const ti = arr[i];
      for (let m = 0; m < nbs.length; m++) {
        coup += Math.sin(arr[nbs[m]] - ti);
      }
      const pull = (nbs.length > 0 ? coup / nbs.length : 0) * 3.8 * kEff;
      const noise = (randFn() * 2 - 1) * noiseAmp;
      nextArr[i] = ti + (omega[i] + pull) * dt + noise;
    }
  }

  function measureState(arr) {
    let alignSum = 0;
    for (let e = 0; e < edges.length; e++) {
      alignSum += Math.cos(arr[edges[e].b] - arr[edges[e].a]);
    }
    const Iphi = Math.max(0, alignSum / edges.length);
    let cs = 0;
    let sn = 0;
    for (let i = 0; i < N; i++) {
      cs += Math.cos(arr[i]);
      sn += Math.sin(arr[i]);
    }
    const meanR = Math.hypot(cs, sn) / N;
    const rho = Math.max(0, 1 - meanR);
    const C = Iphi * rho;
    return { Iphi, rho, C, meanR, meanAngle: Math.atan2(sn, cs) };
  }

  // Precompute genuine empirical C(K), I_phi(K), rho(K) curve from the exact 36-oscillator physics
  const K_MIN = 0.05;
  const K_MAX = 2.60;
  const CURVE_SAMPLES = 36;
  const curvePts = [];
  {
    const rng = makeRng(20261205);
    let a = new Float32Array(N);
    let b = new Float32Array(N);
    for (let s = 0; s < CURVE_SAMPLES; s++) {
      const Kv = K_MIN + (s / (CURVE_SAMPLES - 1)) * (K_MAX - K_MIN);
      seedPhases(a);
      for (let t = 0; t < 170; t++) {
        stepModel(a, b, Kv, rng);
        const tmp = a; a = b; b = tmp;
      }
      let sumI = 0;
      let sumRho = 0;
      let sumC = 0;
      const avgSteps = 28;
      for (let t = 0; t < avgSteps; t++) {
        stepModel(a, b, Kv, rng);
        const tmp = a; a = b; b = tmp;
        const m = measureState(a);
        sumI += m.Iphi;
        sumRho += m.rho;
        sumC += m.C;
      }
      curvePts.push({
        K: Kv,
        Iphi: sumI / avgSteps,
        rho: sumRho / avgSteps,
        C: sumC / avgSteps,
      });
    }
  }

  let K = slider ? parseFloat(slider.value) : K_EDGE;
  if (!Number.isFinite(K)) K = K_EDGE;

  let metrics = measureState(theta);
  let prevC = metrics.C;
  let dCdtSmoothed = 0;
  let focusedSym = null;
  let pulsePhase = 0;

  function normalizeSym(sym) {
    if (!sym) return null;
    if (sym === 'Iphi' || sym === 'I_phi') return 'Iphi';
    if (sym === 'rho') return 'rho';
    if (sym === 'C') return 'C';
    if (sym === 'It' || sym === 'I_flux' || sym === 'dCdt' || sym === 'dC_dt') return 'dCdt';
    return null;
  }

  // Warm up live oscillators so initial frame immediately displays structured domains
  for (let t = 0; t < 120; t++) {
    stepModel(theta, thetaNext, K, Math.random);
    const tmp = theta; theta = thetaNext; thetaNext = tmp;
  }
  metrics = measureState(theta);
  prevC = metrics.C;

  function syncPresetState() {
    [btnChaos, btnEdge, btnCrystal].forEach((b) => b?.classList.remove('primary'));
    if (K < 0.30) btnChaos?.classList.add('primary');
    else if (K > 1.45) btnCrystal?.classList.add('primary');
    else btnEdge?.classList.add('primary');
  }

  function updateReadout() {
    if (kValEl) kValEl.textContent = K.toFixed(2);
    if (!regimeEl) return;
    let label = 'Living Critical Edge \u2014 local domains coordinate while staying diverse';
    if (K < 0.30) {
      label = 'Disordered Chaos \u2014 neighbors drift independently (I<sub>\u03c6</sub> \u2192 0)';
    } else if (K > 1.45) {
      label = 'Frozen Crystal \u2014 global unison erases diversity (\u03c1 \u2192 0)';
    }
    regimeEl.innerHTML = `${label} \u00b7 I<sub>\u03c6</sub> = ${metrics.Iphi.toFixed(2)} \u00b7 \u03c1 = ${metrics.rho.toFixed(2)} \u00b7 C = ${metrics.C.toFixed(2)}`;
  }

  function setK(val, nudge = true) {
    K = Math.max(K_MIN, Math.min(K_MAX, val));
    if (slider) slider.value = K.toFixed(2);
    syncPresetState();
    if (nudge) {
      for (let t = 0; t < 18; t++) {
        stepModel(theta, thetaNext, K, Math.random);
        const tmp = theta; theta = thetaNext; thetaNext = tmp;
      }
      metrics = measureState(theta);
    }
    updateReadout();
  }

  slider?.addEventListener('input', () => setK(parseFloat(slider.value), true));
  btnChaos?.addEventListener('click', () => setK(0.10, true));
  btnEdge?.addEventListener('click', () => setK(0.64, true));
  btnCrystal?.addEventListener('click', () => setK(2.40, true));

  // --- Gentle 6-voice WebAudio chorus tracking live phase clusters & coupling K ---
  const sound = audioSlotEl
    ? makeSoundToggle(audioSlotEl, { label: 'Listen', id: 'learn1-sound' })
    : null;
  const voices = sound ? makeVoices(sound, 6, { freq: 220 }) : null;
  const voiceIdx = [2, 8, 14, 20, 26, 32];
  const chordFreqs = [220, 220.6, 330, 329.2, 275, 440]; // warm A-major-9th living harmonic chord
  let canvasVisible = true;

  function silenceVoices() {
    if (!voices) return;
    for (let v = 0; v < 6; v++) voices.set(v, 220, 0);
  }

  if (sound && typeof IntersectionObserver !== 'undefined') {
    const audioObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        canvasVisible = e.isIntersecting;
        if (!canvasVisible && sound.on) silenceVoices();
      }
    }, { threshold: 0 });
    audioObs.observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && sound?.on) silenceVoices();
  });

  function updateAudio() {
    if (!voices || !sound?.on) return;
    if (!canvasVisible || document.hidden) {
      silenceVoices();
      return;
    }
    const unisonLock = Math.max(0, Math.min(1, (metrics.meanR - 0.56) / 0.38));
    const chaosSpread = Math.max(0, Math.min(1, (0.46 - metrics.Iphi) / 0.36));
    const kEff = K > 1.25 ? K + 1.45 * (K - 1.25) : K;
    for (let v = 0; v < 6; v++) {
      const idx = voiceIdx[v];
      const nbs = neighbors[idx];
      let coup = 0;
      const ti = theta[idx];
      for (let m = 0; m < nbs.length; m++) {
        coup += Math.sin(theta[nbs[m]] - ti);
      }
      const instVel = omega[idx] + (nbs.length ? coup / nbs.length : 0) * 1.6 * kEff;
      const chaosPitch = Math.max(130, Math.min(580, 220 + instVel * 58 + Math.sin(ti) * 16));
      const edgeOrChaos = chordFreqs[v] * (1 - chaosSpread) + chaosPitch * chaosSpread;
      const freq = edgeOrChaos * (1 - unisonLock) + 220 * unisonLock;
      const breath = 0.08 * Math.cos(ti + v * 0.7) * (1 - unisonLock);
      const amp = Math.max(0.14, (0.34 + 0.30 * metrics.C + breath) * (1 - 0.24 * unisonLock));
      voices.set(v, freq, amp);
    }
  }

  syncPresetState();
  updateReadout();

  function draw(advance = true) {
    if (advance) {
      for (let r = 0; r < 2; r++) {
        stepModel(theta, thetaNext, K, Math.random);
        const tmp = theta; theta = thetaNext; thetaNext = tmp;
      }
      prevC = metrics.C;
      metrics = measureState(theta);
      const rawRate = (metrics.C - prevC) / 0.09;
      dCdtSmoothed = dCdtSmoothed * 0.86 + rawRate * 0.14;
      pulsePhase += 0.08;
      updateAudio();
      updateReadout();
    }

    const { w: W, h: H, compact } = surface.begin();
    const isLight = getTheme() === 'light';
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle divider between oscillator ring and C(K) curve
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (compact) {
      ctx.moveTo(14, 282);
      ctx.lineTo(W - 14, 282);
    } else {
      ctx.moveTo(394, 24);
      ctx.lineTo(394, H - 24);
    }
    ctx.stroke();

    // --- PANEL 1: 36-Oscillator Ring ---
    const ringCx = compact ? W * 0.5 : 198;
    const ringCy = compact ? 154 : 190;
    const ringR = compact ? Math.min(W * 0.34, 108) : 132;
    const nodePos = Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2 - Math.PI / 2;
      return [ringCx + Math.cos(a) * ringR, ringCy + Math.sin(a) * ringR];
    });

    ctx.fillStyle = palette.textSoft;
    ctx.font = compact
      ? '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
      : '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('36-Oscillator Ring', compact ? 14 : 20, compact ? 22 : 26);

    // Subtle reference ring track
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Draw edges (neighbor arcs and interior cluster chords)
    const hlIphi = focusedSym === 'Iphi';
    const dimBonds = focusedSym === 'rho';
    for (let e = 0; e < edges.length; e++) {
      const { a, b, isChord } = edges[e];
      const agree = Math.cos(theta[b] - theta[a]);
      const pa = nodePos[a];
      const pb = nodePos[b];

      if (agree < 0.35) {
        ctx.strokeStyle = palette.bondFaint;
        ctx.lineWidth = isChord ? 0.65 : 0.8;
        ctx.globalAlpha = dimBonds ? 0.25 : 0.45;
      } else {
        const s = Math.pow((agree - 0.35) / 0.65, 1.25);
        const midAng = Math.atan2(
          Math.sin(theta[a]) + Math.sin(theta[b]),
          Math.cos(theta[a]) + Math.cos(theta[b])
        );
        ctx.strokeStyle = phaseColor(midAng, isLight, 1);
        ctx.lineWidth = (isChord ? 1.1 : 1.5) + s * (hlIphi ? 2.4 : 1.5);
        ctx.globalAlpha = Math.min(1, (0.24 + 0.66 * s) * (hlIphi ? 1.35 : dimBonds ? 0.45 : 1));
      }

      ctx.beginPath();
      if (isChord) {
        const mx = (pa[0] + pb[0]) * 0.5;
        const my = (pa[1] + pb[1]) * 0.5;
        const qx = mx + (ringCx - mx) * 0.28;
        const qy = my + (ringCy - my) * 0.28;
        ctx.moveTo(pa[0], pa[1]);
        ctx.quadraticCurveTo(qx, qy, pb[0], pb[1]);
      } else {
        ctx.moveTo(pa[0], pa[1]);
        ctx.lineTo(pb[0], pb[1]);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Inner Phase-Spread Wheel (directly visualizes global diversity rho = 1 - |R|)
    const wheelR = compact ? Math.round(ringR * 0.36) : 46;
    const hlRho = focusedSym === 'rho';
    ctx.fillStyle = palette.surface;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, wheelR + 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = hlRho ? palette.burgundy : palette.axis;
    ctx.lineWidth = hlRho ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    // Plot all 36 phases as luminous beads on the inner S^1 wheel
    for (let i = 0; i < N; i++) {
      const px = ringCx + Math.cos(theta[i]) * wheelR;
      const py = ringCy + Math.sin(theta[i]) * wheelR;
      ctx.fillStyle = phaseColor(theta[i], isLight, hlRho ? 0.96 : 0.85);
      ctx.beginPath();
      ctx.arc(px, py, hlRho ? 3.2 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Global unison vector R inside the phase wheel (short arrow => high diversity rho!)
    const rLen = metrics.meanR * (wheelR - 5);
    const rx = ringCx + Math.cos(metrics.meanAngle) * rLen;
    const ry = ringCy + Math.sin(metrics.meanAngle) * rLen;
    ctx.strokeStyle = hlRho ? palette.burgundy : palette.brass;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(ringCx, ringCy);
    ctx.lineTo(rx, ry);
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hlRho ? palette.burgundy : palette.textFaint;
    ctx.font = '11.5px "SF Mono", "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`\u03c1 = ${metrics.rho.toFixed(2)}`, ringCx, ringCy + wheelR + (compact ? 20 : 22));

    // Draw the 36 outer oscillator nodes with phase clock hands
    const nodeR = compact ? 5.2 : 6.2;
    for (let i = 0; i < N; i++) {
      const [nx, ny] = nodePos[i];
      const col = phaseColor(theta[i], isLight, 1);

      if (!isLight) {
        ctx.fillStyle = phaseColor(theta[i], false, 0.22);
        ctx.beginPath();
        ctx.arc(nx, ny, nodeR * 1.65, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(nx, ny, nodeR, 0, Math.PI * 2);
      ctx.fill();

      // Clock-hand needle inside/beyond orb
      ctx.strokeStyle = isLight ? '#F6F4EF' : '#0D1014';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx + Math.cos(theta[i]) * (nodeR * 0.9), ny + Math.sin(theta[i]) * (nodeR * 0.9));
      ctx.stroke();
    }

    // --- PANEL 2: Live Coherence Curve C(K) ---
    const gx = compact ? 16 : 434;
    const gy = compact ? 326 : 48;
    const gw = compact ? W - 32 : 304;
    const gh = compact ? 128 : 204;
    const yMax = 1.05;

    ctx.fillStyle = palette.textSoft;
    ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    drawMathRuns(
      ctx,
      ['Coherence Curve C(K) = ', { base: 'I', sub: '\u03c6' }, ' \u00b7 \u03c1'],
      compact ? 14 : gx,
      compact ? 304 : 26,
      'left'
    );

    // Plot frame
    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = palette.rule;
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, gy, gw, gh);

    const mapX = (kv) => gx + ((kv - K_MIN) / (K_MAX - K_MIN)) * gw;
    const mapY = (v) => gy + gh - (Math.max(0, Math.min(yMax, v)) / yMax) * gh;

    // Horizontal subtle grid lines
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.8;
    for (const yTick of [0.25, 0.5, 0.75, 1.0]) {
      const py = mapY(yTick);
      ctx.beginPath();
      ctx.moveTo(gx, py);
      ctx.lineTo(gx + gw, py);
      ctx.stroke();
    }

    // Shaded living corridor around peak K*
    const corrLeft = mapX(0.35);
    const corrRight = mapX(1.20);
    ctx.fillStyle = isLight ? 'rgba(13, 97, 104, 0.07)' : 'rgba(100, 184, 190, 0.08)';
    ctx.fillRect(corrLeft, gy, corrRight - corrLeft, gh);

    // Vertical dashed peak marker at Living Edge K*
    const hlEdge = focusedSym === 'C';
    const edgeX = mapX(K_EDGE);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = hlEdge ? palette.brass : palette.axisBold;
    ctx.lineWidth = hlEdge ? 2.0 : 1.2;
    ctx.beginPath();
    ctx.moveTo(edgeX, gy);
    ctx.lineTo(edgeX, gy + gh);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = hlEdge ? palette.brass : palette.textFaint;
    ctx.font = `${hlEdge ? '600 ' : ''}11px "SF Mono", "IBM Plex Mono", monospace`;
    drawMathRuns(ctx, [{ base: 'K', sup: '*' }, ' (Living Edge)'], Math.max(gx + 60, edgeX), gy - 6, 'center');

    // Helper to stroke a curve series
    function strokeCurve(field, color, width, dashed = false, alpha = 1) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i < curvePts.length; i++) {
        const px = mapX(curvePts[i].K);
        const py = mapY(curvePts[i][field]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // I_phi(K) and rho(K) guide curves
    strokeCurve('Iphi', palette.blue, hlIphi ? 2.4 : 1.3, true, hlIphi ? 0.95 : 0.55);
    strokeCurve('rho', palette.burgundy, hlRho ? 2.4 : 1.3, true, hlRho ? 0.95 : 0.55);

    // Area fill under C(K)
    ctx.beginPath();
    for (let i = 0; i < curvePts.length; i++) {
      const px = mapX(curvePts[i].K);
      const py = mapY(curvePts[i].C);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineTo(mapX(K_MAX), gy + gh);
    ctx.lineTo(mapX(K_MIN), gy + gh);
    ctx.closePath();
    ctx.fillStyle = isLight ? 'rgba(180, 83, 9, 0.12)' : 'rgba(216, 166, 87, 0.16)';
    ctx.fill();

    // Main C(K) curve
    const hlC = focusedSym === 'C';
    strokeCurve('C', palette.orange, hlC ? 3.2 : 2.3, false, 1);

    // Live simulation point (K, C)
    const liveX = mapX(K);
    const liveY = mapY(metrics.C);
    const pulseR = hlC ? 11 + 3.5 * Math.sin(pulsePhase * 2) : 8.5;

    ctx.strokeStyle = palette.orange;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(liveX, liveY, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Subtle dC/dt arrow when flux/derivative is focused
    if (focusedSym === 'dCdt') {
      const dy = Math.max(-22, Math.min(22, -dCdtSmoothed * 240));
      ctx.strokeStyle = palette.purple;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(liveX, liveY);
      ctx.lineTo(liveX, liveY + dy);
      ctx.stroke();
    }

    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(liveX, liveY, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.bg;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Axis labels (zero clipping, >= 11px CSS-equivalent on mobile!)
    ctx.fillStyle = palette.textFaint;
    ctx.font = '11px "SF Mono", "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Chaos', gx + 4, gy + gh + 16);
    ctx.textAlign = 'center';
    ctx.fillText('Coupling K', gx + gw * 0.5, gy + gh + 16);
    ctx.textAlign = 'right';
    ctx.fillText('Crystal', gx + gw - 4, gy + gh + 16);

    // Compact live bars beneath the curve
    const barBaseY = gy + gh + (compact ? 28 : 32);
    const barSpecs = [
      { key: 'Iphi', runs: [{ base: 'I', sub: '\u03c6' }, ' (align)'], val: metrics.Iphi, max: 1, col: palette.blue },
      { key: 'rho', runs: ['\u03c1 (spread)'], val: metrics.rho, max: 1, col: palette.burgundy },
      { key: 'C', runs: ['C (capital)'], val: metrics.C, max: 0.65, col: palette.orange },
    ];
    barSpecs.forEach((b, idx) => {
      const y = barBaseY + idx * 24;
      const isFocused = focusedSym === b.key;
      ctx.fillStyle = isFocused ? b.col : palette.textSoft;
      ctx.font = `${isFocused ? '600 ' : ''}11.5px "SF Mono", "IBM Plex Mono", monospace`;
      drawMathRuns(ctx, b.runs, gx, y + 10, 'left');

      const trackX = gx + (compact ? 92 : 96);
      const trackW = Math.max(48, gw - (compact ? 136 : 144));
      ctx.fillStyle = palette.surfaceWell;
      ctx.fillRect(trackX, y + 1, trackW, 10);

      ctx.fillStyle = b.col;
      ctx.fillRect(trackX, y + 1, Math.min(1, b.val / b.max) * trackW, 10);

      ctx.fillStyle = b.col;
      ctx.textAlign = 'right';
      ctx.fillText(b.val.toFixed(2), gx + gw, y + 10);
    });
  }

  wireEquationBridge('eq-learn-coherence', {
    onFocus(sym) {
      focusedSym = normalizeSym(sym);
      draw(false);
    },
    getLiveValue(sym) {
      const k = normalizeSym(sym);
      if (k === 'Iphi') return `Live (36-oscillator ring): Alignment = ${metrics.Iphi.toFixed(3)}`;
      if (k === 'rho') return `Live (36-oscillator ring): \u03c1 = ${metrics.rho.toFixed(3)}`;
      if (k === 'C') return `Live (36-oscillator ring): C = ${metrics.C.toFixed(3)} (= ${metrics.Iphi.toFixed(2)} \u00d7 ${metrics.rho.toFixed(2)})`;
      if (k === 'dCdt') {
        const sign = dCdtSmoothed >= 0 ? '+' : '';
        return `Live: dC/dt = ${sign}${dCdtSmoothed.toFixed(3)} / s`;
      }
      return null;
    },
  });

  redrawOnTheme(() => draw(false));
  runWhenVisible(canvas, () => draw(true));
})();
