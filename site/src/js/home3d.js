/**
 * home3d.js — Full-Bleed Deep-Space Observatory WebGL / GLSL 3D Exhibits
 * Real custom WebGL/GLSL shaders (zero external CDNs) with additive-glow Canvas 2D fallback.
 */

import {
  setupHiDPICanvas,
  coherenceMetrics,
  runWhenVisible,
  wireEquation,
  makeSoundToggle,
  makeVoices,
  palette,
  getTheme,
  getGlobalRegime,
  setGlobalRegime,
} from './common.js';

const K_EDGE = 0.64;

// --- 3D Vector & Matrix Helpers ---

function rotateVec3(v, yaw, pitch) {
  const [x, y, z] = v;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const x1 = cy * x + sy * z;
  const z1 = -sy * x + cy * z;
  const y2 = cp * y - sp * z1;
  const z2 = sp * y + cp * z1;
  return [x1, y2, z2];
}

function project3(p, camDist, f, cx, cy) {
  const z = p[2] + camDist;
  if (z < 0.1) return null;
  const s = f / z;
  return [cx + p[0] * s, cy + p[1] * s, z, s];
}

function attachSafeOrbit(canvas, cam, onDrag) {
  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';
  let active = false;
  let touchMode = null; // null | 'orbit' | 'scroll'
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;

  function onMouseDown(e) {
    e.preventDefault();
    active = true;
    cam.dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    cam.velYaw = 0;
    cam.velPitch = 0;
    canvas.style.cursor = 'grabbing';
    cam.autoSpin = false;
  }

  function onMouseMove(e) {
    if (!active) return;
    e.preventDefault();
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const dyaw = dx * 0.0065;
    const dpitch = dy * 0.0065;
    cam.yaw += dyaw;
    cam.pitch = Math.max(-1.35, Math.min(1.35, cam.pitch + dpitch));
    cam.velYaw = dyaw;
    cam.velPitch = dpitch;
    if (onDrag) onDrag();
  }

  function onMouseUp() {
    if (!active) return;
    active = false;
    cam.dragging = false;
    canvas.style.cursor = 'grab';
    cam.autoSpin = true;
  }

  function onTouchStart(e) {
    if (!e.touches || e.touches.length !== 1) return;
    touchMode = null;
    startX = lastX = e.touches[0].clientX;
    startY = lastY = e.touches[0].clientY;
  }

  function onTouchMove(e) {
    if (!e.touches || e.touches.length !== 1) return;
    const x = e.touches[0].clientX;
    const y = e.touches[0].clientY;
    if (touchMode === null) {
      const totalDx = Math.abs(x - startX);
      const totalDy = Math.abs(y - startY);
      if (totalDx + totalDy < 6) return;
      touchMode = totalDx > totalDy * 1.15 ? 'orbit' : 'scroll';
    }
    if (touchMode === 'scroll') return;
    e.preventDefault();
    cam.autoSpin = false;
    const dx = x - lastX;
    const dy = y - lastY;
    lastX = x;
    lastY = y;
    const dyaw = dx * 0.008;
    const dpitch = dy * 0.008;
    cam.yaw += dyaw;
    cam.pitch = Math.max(-1.35, Math.min(1.35, cam.pitch + dpitch));
    cam.velYaw = dyaw;
    cam.velPitch = dpitch;
    if (onDrag) onDrag();
  }

  function onTouchEnd() {
    touchMode = null;
    cam.autoSpin = true;
  }

  canvas.style.userSelect = 'none';
  canvas.style.webkitUserSelect = 'none';
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('touchstart', onTouchStart, { passive: true });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  window.addEventListener('touchend', onTouchEnd);
}

// --- 1. Interactive Equation Wiring (Beat 2) ---

wireEquation('eq-home-capital', {
  C: {
    name: '$C$ — Coherence Capital',
    pronounce: '"coherence capital"',
    description:
      'The product of local phase agreement $I_\\phi$ and global circular diversity $\\rho$. Peaks in the critical band where domains coordinate without collapsing into uniform sameness.',
    link: '/foundations/sections/02-capital.html',
    linkLabel: 'Built in Core Law §02 →',
  },
  Iphi: {
    name: '$I_\\phi$ — Phase Alignment',
    pronounce: '"I phase"',
    description:
      'Average cosine agreement $\\cos(\\theta_j - \\theta_i)$ across neighboring bonds, clamped at $0$ for disordered anti-aligned states.',
    link: '/curriculum/sections/00-phase-and-sound.html',
    linkLabel: 'Built in Phase & Sound Primer →',
  },
  rho: {
    name: '$\\rho$ — Structural Richness (Circular Diversity)',
    pronounce: '"rho"',
    description:
      'Defined as $1 - |\\langle e^{i\\theta}\\rangle|$, measuring how many distinct phase directions coexist across the lattice. Vanishes when every oscillator points identically.',
    link: '/foundations/sections/02-capital.html',
    linkLabel: 'Built in Core Law §02 →',
  },
});

// --- WebGL Shader Compilation Helper ---

function compileShader(gl, type, source) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`WebGL shader error: ${info}`);
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog);
    gl.deleteProgram(prog);
    throw new Error(`WebGL link error: ${info}`);
  }
  return prog;
}

function phaseRgbNorm(angle, isLight, out) {
  // Observatory & Archival Mineral spectrum: deep high-contrast pigments in Light Mode, luminous hues in Dark Mode
  const twoPi = Math.PI * 2;
  const t = (((angle % twoPi) + twoPi) % twoPi) / twoPi;
  const stops = isLight
    ? [
        [0.24, 0.20, 0.62], // deep mineral indigo
        [0.05, 0.38, 0.41], // geodesic verdigris teal (#0D6168)
        [0.12, 0.42, 0.26], // mineral malachite (#1F6B43)
        [0.62, 0.35, 0.05], // deep instrument brass (#9E590D)
        [0.62, 0.18, 0.24], // archival crimson (#9E2E3D)
      ]
    : [
        [0.58, 0.52, 0.94], // harmonic violet
        [0.39, 0.72, 0.75], // geodesic verdigris (#64B8BE)
        [0.45, 0.78, 0.58], // observatory sage/emerald
        [0.85, 0.65, 0.34], // instrument brass (#D8A657)
        [0.87, 0.49, 0.48], // mineral rose
      ];
  const scaled = t * stops.length;
  const idx = Math.floor(scaled) % stops.length;
  const next = (idx + 1) % stops.length;
  const f = scaled - Math.floor(scaled);
  const r = stops[idx][0] + (stops[next][0] - stops[idx][0]) * f;
  const g = stops[idx][1] + (stops[next][1] - stops[idx][1]) * f;
  const b = stops[idx][2] + (stops[next][2] - stops[idx][2]) * f;
  if (out) {
    out[0] = r;
    out[1] = g;
    out[2] = b;
    return out;
  }
  return [r, g, b];
}

// --- 2. Full-Bleed WebGL / GLSL 3D Coupled-Oscillator Sphere Hero ---

(() => {
  const canvas = document.getElementById('canvas-home-lattice');
  if (!canvas) return;

  // Build N=144 Fibonacci sphere on S^2 with k=5 geodesic nearest neighbors
  const N = 144;
  const sites = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = golden * i;
    const x = Math.cos(phi) * r;
    const z = Math.sin(phi) * r;
    const ref = Math.abs(y) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const ux = ref[1] * z - ref[2] * y;
    const uy = ref[2] * x - ref[0] * z;
    const uz = ref[0] * y - ref[1] * x;
    const ulen = Math.hypot(ux, uy, uz) || 1;
    const u = [ux / ulen, uy / ulen, uz / ulen];
    const v = [
      y * u[2] - z * u[1],
      z * u[0] - x * u[2],
      x * u[1] - y * u[0],
    ];
    sites.push({ pos: [x, y, z], u, v, neighbors: [] });
  }

  const edgeSet = new Set();
  const edges = [];
  for (let i = 0; i < N; i++) {
    const dists = [];
    const pi = sites[i].pos;
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      const pj = sites[j].pos;
      const dot = pi[0] * pj[0] + pi[1] * pj[1] + pi[2] * pj[2];
      dists.push({ j, dot });
    }
    dists.sort((a, b) => b.dot - a.dot);
    for (let m = 0; m < 6; m++) {
      const j = dists[m].j;
      const a = Math.min(i, j);
      const b = Math.max(i, j);
      const key = `${a}:${b}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([a, b]);
        sites[a].neighbors.push(b);
        sites[b].neighbors.push(a);
      }
    }
  }

  // Extract clean geodesic triangles (a < b < c) covering the Fibonacci sphere for luminous coherent-continent rendering
  const triangles = [];
  for (let e = 0; e < edges.length; e++) {
    const [a, b] = edges[e];
    const nbA = sites[a].neighbors;
    for (let m = 0; m < nbA.length; m++) {
      const c = nbA[m];
      if (c > b && edgeSet.has(`${b}:${c}`)) {
        // Keep only true small surface triangles (reject long diagonals if any)
        const pa = sites[a].pos, pb = sites[b].pos, pc = sites[c].pos;
        const dab = pa[0]*pb[0] + pa[1]*pb[1] + pa[2]*pb[2];
        const dbc = pb[0]*pc[0] + pb[1]*pc[1] + pb[2]*pc[2];
        const dca = pc[0]*pa[0] + pc[1]*pa[1] + pc[2]*pa[2];
        if (dab > 0.78 && dbc > 0.78 && dca > 0.78) {
          triangles.push([a, b, c]);
        }
      }
    }
  }

  let th = new Float32Array(N);
  let thNext = new Float32Array(N);
  const om = new Float32Array(N);
  const history = [];

  function initFrequencies() {
    let meanOm = 0;
    for (let i = 0; i < N; i++) {
      const [x, y, z] = sites[i].pos;
      // Smooth L=2 spherical-harmonic frequency domains + local site heterogeneity
      // Calibrated so Kuramoto-Langevin dynamics naturally peak C = I_phi * rho near K_BKT = 2/pi
      const domainField = 1.15 * (x * x - y * y) + 1.05 * (y * z) + 0.90 * (z * x);
      const localDispersion = (Math.random() - 0.5) * 2 * 0.95;
      om[i] = 1.25 * domainField + localDispersion;
      meanOm += om[i];
    }
    meanOm /= N;
    for (let i = 0; i < N; i++) om[i] -= meanOm;
  }

  function reseed() {
    initFrequencies();
    for (let i = 0; i < N; i++) {
      const p = sites[i].pos;
      th[i] = ((p[0] * 1.4 + p[1] * 0.9 + Math.random() * 2 - 1) * Math.PI + 4 * Math.PI) % (2 * Math.PI);
    }
    history.length = 0;
  }
  reseed();

  const slider = document.getElementById('home-k-slider');
  const kValEl = document.getElementById('home-k-val');
  const readoutEl = document.getElementById('home-readout');
  const controlsEl = document.getElementById('home-controls');
  const telemetryDrawer = document.getElementById('home-telemetry-drawer');
  const audioSlotEl = document.getElementById('home-audio-slot');
  const regimeLabelEl = document.getElementById('home-regime-label');
  const regimeDotEl = document.getElementById('home-regime-dot');
  const sparkLineEl = document.getElementById('home-spark-line');
  const sparkAreaEl = document.getElementById('home-spark-area');
  const phaseDotsG = document.getElementById('home-phase-dots');
  const phaseVecEl = document.getElementById('home-phase-vec');
  const barIEl = document.getElementById('home-bar-i');
  const barRhoEl = document.getElementById('home-bar-rho');
  const barCEl = document.getElementById('home-bar-c');
  const valIEl = document.getElementById('home-val-i');
  const valRhoEl = document.getElementById('home-val-rho');
  const valCEl = document.getElementById('home-val-c');

  const phaseRingSvg = document.getElementById('home-phase-ring');
  const phaseRingCircles = phaseRingSvg ? [...phaseRingSvg.querySelectorAll(':scope > circle')] : [];
  const phaseRingOuterEl = phaseRingCircles[0] || null;
  const phaseRingCenterEl = phaseRingCircles.length > 1 ? phaseRingCircles[phaseRingCircles.length - 1] : null;

  // Pre-create 36 sampled phase sparks on the S^1 HUD ring for zero-allocation updates
  const RING_SAMPLES = 36;
  const ringDots = [];
  if (phaseDotsG) {
    phaseDotsG.innerHTML = '';
    for (let k = 0; k < RING_SAMPLES; k++) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '2.1');
      dot.setAttribute('fill', palette.accent);
      phaseDotsG.appendChild(dot);
      ringDots.push(dot);
    }
  }

  let K = slider ? parseFloat(slider.value) : K_EDGE;
  let simTime = 0;
  let lastHudMs = 0;
  let focusedEqSym = null;
  let latestMetrics = { Iphase: 0.64, Ipos: 0.64, rho: 0.78, C: 0.50, meanAngle: 0, meanR: 0.22 };
  const _tmpRgb = [0, 0, 0];
  const cam = { yaw: 0.45, pitch: -0.20, dist: 2.94, focal: 430, autoSpin: true, dragging: false, velYaw: 0, velPitch: 0 };

  // Subtle pointer shimmer state (excites nearby oscillators on hover without interfering with drag-to-orbit)
  const hoverState = { active: false, worldDir: [0, 0, -1], strength: 0 };
  canvas.addEventListener('pointermove', (e) => {
    if (cam.dragging) {
      hoverState.active = false;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const centerX = rect.width >= 960 ? 0.67 : 0.5;
    const centerY = rect.width >= 960 ? 0.538 : 0.5;
    const dx = (nx - centerX) * 2.4;
    const dy = (centerY - ny) * 2.1;
    const r2 = dx * dx + dy * dy;
    if (r2 < 1.35) {
      const dz = -Math.sqrt(Math.max(0.05, 1.35 - r2));
      const len = Math.hypot(dx, dy, dz) || 1;
      // Rotate view-space hit point back to world sphere coordinates via inverse orbit
      const v0 = [dx / len, dy / len, dz / len];
      const cp = Math.cos(-cam.pitch), sp = Math.sin(-cam.pitch);
      const y1 = cp * v0[1] - sp * v0[2];
      const z1 = sp * v0[1] + cp * v0[2];
      const cy = Math.cos(-cam.yaw), sy = Math.sin(-cam.yaw);
      hoverState.worldDir = [cy * v0[0] + sy * z1, y1, -sy * v0[0] + cy * z1];
      hoverState.active = true;
      hoverState.strength = 1.0;
    } else {
      hoverState.active = false;
    }
  });
  canvas.addEventListener('pointerleave', () => {
    hoverState.active = false;
  });

  // 160 flowing phase-current photon beads gliding smoothly along coherent neighbor filaments
  const PULSE_COUNT = Math.min(160, edges.length);
  const pulseEdgeIdx = new Int32Array(PULSE_COUNT);
  const pulseU = new Float32Array(PULSE_COUNT);
  const pulsePhase = new Float32Array(PULSE_COUNT);
  for (let p = 0; p < PULSE_COUNT; p++) {
    pulseEdgeIdx[p] = Math.floor((p * edges.length) / PULSE_COUNT);
    pulseU[p] = (p * 0.6180339887) % 1;
    pulsePhase[p] = p * 1.73;
  }

  // Reusable 32-phase sample buffer exported on window.__COH_HOME_STATE__ for companion visuals
  const sample32Phases = new Float32Array(32);
  function publishHomeState(dispatchEvt = false) {
    for (let k = 0; k < 32; k++) {
      sample32Phases[k] = th[Math.floor((k * N) / 32)];
    }
    const payload = {
      K,
      Iphi: latestMetrics.Ipos,
      rho: latestMetrics.rho,
      C: latestMetrics.C,
      meanR: latestMetrics.meanR,
      meanAngle: latestMetrics.meanAngle,
      focusedSym: focusedEqSym,
      phases: sample32Phases,
    };
    if (typeof window !== 'undefined') {
      window.__COH_HOME_STATE__ = payload;
      if (dispatchEvt) {
        window.dispatchEvent(new CustomEvent('coh:home-state', { detail: payload }));
      }
    }
  }

  function step() {
    const dt = 0.044;
    const noiseD = K < 0.35 ? 0.44 : 0.34;
    const sq = Math.sqrt(2 * noiseD * dt);
    const hasHover = hoverState.strength > 0.04;
    const hd = hoverState.worldDir;
    for (let i = 0; i < N; i++) {
      const nbs = sites[i].neighbors;
      let coup = 0;
      const thi = th[i];
      for (let m = 0; m < nbs.length; m++) {
        coup += Math.sin(th[nbs[m]] - thi);
      }
      const norm = nbs.length > 0 ? 5 / nbs.length : 1;
      // Nonlinear high-K locking gain above K=1.5 lets Crystal snap cleanly to global unison (rho -> 0)
      const kEff = K > 1.5 ? K + 1.15 * (K - 1.5) : K;
      let hoverRipple = 0;
      if (hasHover) {
        const p = sites[i].pos;
        const dot = p[0] * hd[0] + p[1] * hd[1] + p[2] * hd[2];
        if (dot > 0.65) {
          const w = (dot - 0.65) / 0.35;
          hoverRipple = 1.65 * w * hoverState.strength * Math.sin(simTime * 3.4 - thi);
        }
      }
      const dth = om[i] + 1.25 * kEff * norm * coup + hoverRipple;
      thNext[i] = thi + dth * dt + (Math.random() - 0.5) * 2 * sq;
    }
    const swap = th;
    th = thNext;
    thNext = swap;
    if (!hoverState.active) hoverState.strength *= 0.94;
    simTime += dt;
  }

  // Warm up 120 steps on load so the initial Living Critical Edge immediately displays vibrant domains
  for (let w = 0; w < 120; w++) step();

  function computeSphereMetrics() {
    if (edges.length === 0) return coherenceMetrics(th, 12);
    let s = 0;
    for (let e = 0; e < edges.length; e++) {
      const [a, b] = edges[e];
      s += Math.cos(th[b] - th[a]);
    }
    const Iphase = s / edges.length;
    const Ipos = Math.max(0, Iphase);
    let cs = 0;
    let sn = 0;
    for (let i = 0; i < N; i++) {
      cs += Math.cos(th[i]);
      sn += Math.sin(th[i]);
    }
    const meanR = Math.hypot(cs, sn) / N;
    const rho = 1 - meanR;
    const C = Ipos * rho;
    return { Iphase, Ipos, rho, C, meanAngle: Math.atan2(sn, cs), meanR };
  }

  const soundMount = audioSlotEl || telemetryDrawer?.querySelector('.hud-actions') || telemetryDrawer || controlsEl;
  const telemetrySummaryEl = telemetryDrawer?.querySelector('summary');
  if (telemetrySummaryEl && !telemetrySummaryEl.textContent.includes('144')) {
    telemetrySummaryEl.textContent = 'Live Telemetry \u00b7 N = 144 sphere';
  }
  const sound = soundMount ? makeSoundToggle(soundMount, { label: 'Listen', id: 'home-sound' }) : null;
  const voices = sound ? makeVoices(sound, 8, { freq: 220 }) : null;
  const sampleIdx = [6, 24, 42, 60, 78, 96, 114, 132];
  let heroVisible = true;
  if (typeof IntersectionObserver !== 'undefined') {
    const soundObs = new IntersectionObserver((entries) => {
      for (const e of entries) {
        heroVisible = e.isIntersecting;
        if (!heroVisible && voices && sound?.on) {
          for (let k = 0; k < 8; k++) voices.set(k, 220, 0);
        }
      }
    }, { threshold: 0 });
    soundObs.observe(canvas);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && voices && sound?.on) {
      for (let k = 0; k < 8; k++) voices.set(k, 220, 0);
    }
  });

  function syncSvgThemeChrome() {
    const isLight = getTheme() === 'light';
    if (phaseRingOuterEl) {
      phaseRingOuterEl.setAttribute('stroke', isLight ? 'rgba(23, 27, 32, 0.26)' : 'rgba(166, 176, 189, 0.24)');
    }
    if (phaseRingCenterEl) {
      phaseRingCenterEl.setAttribute('fill', palette.text);
    }
  }
  syncSvgThemeChrome();

  function updateHud(metrics, forceTelemetry = false) {
    const isLight = getTheme() === 'light';
    let regimeHtml = 'Living Critical Edge';
    let dotColor = palette.accent;
    let areaFill = isLight ? 'rgba(13, 97, 104, 0.16)' : 'rgba(100, 184, 190, 0.18)';
    if (K < 0.35) {
      regimeHtml = 'Disordered Chaos (<span class="math-lit">I<sub>\u03c6</sub></span> \u2192 0)';
      dotColor = palette.purple;
      areaFill = isLight ? 'rgba(87, 69, 163, 0.15)' : 'rgba(169, 156, 224, 0.18)';
    } else if (K > 1.55) {
      regimeHtml = 'Frozen Crystal (<span class="math-lit">\u03c1</span> \u2192 0)';
      dotColor = palette.gold;
      areaFill = isLight ? 'rgba(139, 91, 11, 0.16)' : 'rgba(216, 166, 87, 0.18)';
    }

    if (regimeLabelEl) regimeLabelEl.innerHTML = regimeHtml;
    if (regimeDotEl) {
      regimeDotEl.style.background = dotColor;
      regimeDotEl.style.boxShadow = isLight ? 'none' : `0 0 8px ${dotColor}`;
    }

    // Skip SVG sparkline, phase-ring, and telemetry bar DOM writes while #home-telemetry-drawer is collapsed
    if (telemetryDrawer && !telemetryDrawer.open && !forceTelemetry) {
      return;
    }

    if (sparkLineEl && sparkAreaEl && history.length > 0) {
      const W = 132;
      const H = 28;
      const pts = new Array(history.length);
      const nPts = history.length;
      for (let i = 0; i < nPts; i++) {
        const x = nPts === 1 ? W : (i / (nPts - 1)) * W;
        const val = Math.max(0, Math.min(0.65, history[i] || 0));
        const y = H - 2 - (val / 0.65) * (H - 5);
        pts[i] = `${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      const lineD = nPts === 1 ? `M 0 ${pts[0].split(' ')[1]} L ${W} ${pts[0].split(' ')[1]}` : `M ${pts.join(' L ')}`;
      const areaD = `${lineD} L ${W} ${H} L 0 ${H} Z`;
      sparkLineEl.setAttribute('d', lineD);
      sparkLineEl.setAttribute('stroke', dotColor);
      sparkAreaEl.setAttribute('d', areaD);
      sparkAreaEl.setAttribute('fill', areaFill);
    }

    // Update S^1 Phase Circle dots + global unison vector R
    if (ringDots.length === RING_SAMPLES) {
      for (let k = 0; k < RING_SAMPLES; k++) {
        const idx = Math.floor((k * N) / RING_SAMPLES);
        const a = th[idx];
        const x = 29 + Math.cos(a) * 22;
        const y = 29 + Math.sin(a) * 22;
        phaseRgbNorm(a, isLight, _tmpRgb);
        ringDots[k].setAttribute('cx', x.toFixed(1));
        ringDots[k].setAttribute('cy', y.toFixed(1));
        ringDots[k].setAttribute('fill', `rgb(${Math.round(_tmpRgb[0] * 255)}, ${Math.round(_tmpRgb[1] * 255)}, ${Math.round(_tmpRgb[2] * 255)})`);
      }
    }
    if (phaseVecEl) {
      const vecLen = Math.max(2, metrics.meanR * 21);
      const vx = 29 + Math.cos(metrics.meanAngle) * vecLen;
      const vy = 29 + Math.sin(metrics.meanAngle) * vecLen;
      phaseVecEl.setAttribute('x2', vx.toFixed(1));
      phaseVecEl.setAttribute('y2', vy.toFixed(1));
      phaseVecEl.setAttribute('stroke', dotColor);
    }

    // Update 3 slim metric bars (Alignment, Diversity, Coherence Capital)
    if (barIEl) barIEl.style.width = `${Math.round(Math.max(0, Math.min(1, metrics.Ipos)) * 100)}%`;
    if (barRhoEl) barRhoEl.style.width = `${Math.round(Math.max(0, Math.min(1, metrics.rho)) * 100)}%`;
    if (barCEl) barCEl.style.width = `${Math.round(Math.max(0, Math.min(1, metrics.C / 0.65)) * 100)}%`;
    if (valIEl) valIEl.textContent = metrics.Ipos.toFixed(2);
    if (valRhoEl) valRhoEl.textContent = metrics.rho.toFixed(2);
    if (valCEl) valCEl.textContent = metrics.C.toFixed(2);

    if (readoutEl) {
      readoutEl.innerHTML = `N = 144 sphere \u00b7 K = ${K.toFixed(3)} \u00b7 I<sub>\u03c6</sub> = ${metrics.Ipos.toFixed(3)} \u00b7 \u03c1 = ${metrics.rho.toFixed(3)} \u00b7 C = ${metrics.C.toFixed(3)}`;
    }
  }

  let cachedSize = { cssW: 1280, cssH: 746, dpr: 1, w: 1280, h: 746 };
  let sizeDirty = true;

  function syncCanvasResolution() {
    if (!sizeDirty && canvas.width > 0 && canvas.height > 0) {
      return cachedSize;
    }
    sizeDirty = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width > 40 ? rect.width : (canvas.clientWidth || 1280);
    const cssH = rect.height > 40 ? rect.height : (canvas.clientHeight || 746);
    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    cachedSize = { cssW, cssH, dpr, w: canvas.width, h: canvas.height };
    return cachedSize;
  }

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => { sizeDirty = true; });
    ro.observe(canvas);
  }

  // --- Attempt WebGL / GLSL Initialization ---
  let gl = null;
  try {
    const glOpts = { alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' };
    gl = canvas.getContext('webgl', glOpts) || canvas.getContext('experimental-webgl', glOpts);
  } catch (_) {
    gl = null;
  }

  let renderEngine = null;

  if (gl) {
    try {
      // Shared rotation + perspective helper injected into vertex shaders
      const VIEW_TRANSFORM_GLSL = `
        vec3 rotOrbit(vec3 p, float yaw, float pitch) {
          float cy = cos(yaw), sy = sin(yaw);
          float cp = cos(pitch), sp = sin(pitch);
          float x1 = cy * p.x + sy * p.z;
          float z1 = -sy * p.x + cy * p.z;
          float y2 = cp * p.y - sp * z1;
          float z2 = sp * p.y + cp * z1;
          return vec3(x1, y2, z2);
        }
        vec4 projectView(vec3 vPos, float camDist, float aspect, vec2 offsetNdc) {
          float z = vPos.z + camDist;
          float f = 1.72;
          vec2 xy = (vPos.xy * f) / max(0.25, z);
          xy.x /= aspect;
          xy += offsetNdc;
          float ndcZ = clamp((z - 0.5) / 8.0, -0.95, 0.99);
          return vec4(xy, ndcZ, 1.0);
        }
      `;

      // 1) Deep-space parallax starfield program
      const starProg = createProgram(
        gl,
        `
          attribute vec3 a_pos;
          attribute vec3 a_color;
          attribute float a_size;
          uniform float u_yaw;
          uniform float u_pitch;
          uniform float u_aspect;
          uniform float u_dpr;
          uniform float u_time;
          varying vec3 v_color;
          varying float v_alpha;
          ${VIEW_TRANSFORM_GLSL}
          void main() {
            vec3 vp = rotOrbit(a_pos, u_yaw * 0.22, u_pitch * 0.22);
            float z = vp.z + 4.5;
            vec2 xy = (vp.xy * 1.45) / max(0.5, z);
            xy.x /= u_aspect;
            gl_Position = vec4(xy, 0.92, 1.0);
            float twinkle = 0.65 + 0.35 * sin(u_time * 1.4 + a_pos.x * 9.0 + a_pos.y * 13.0);
            gl_PointSize = a_size * u_dpr * (0.85 + 0.3 * twinkle);
            v_color = a_color;
            v_alpha = twinkle * clamp(1.1 - z / 11.0, 0.2, 0.9);
          }
        `,
        `
          precision mediump float;
          varying vec3 v_color;
          varying float v_alpha;
          uniform float u_light;
          void main() {
            vec2 uv = gl_PointCoord * 2.0 - 1.0;
            float r2 = dot(uv, uv);
            if (r2 > 1.0) discard;
            float glow = exp(-r2 * 6.5);
            float a = glow * v_alpha * (u_light > 0.5 ? 0.28 : 0.85);
            gl_FragColor = vec4(v_color, a);
          }
        `
      );

      // 2) Fresnel atmospheric rim halo sphere program
      const haloProg = createProgram(
        gl,
        `
          attribute vec3 a_pos;
          uniform float u_yaw;
          uniform float u_pitch;
          uniform float u_dist;
          uniform float u_aspect;
          uniform vec2 u_offset;
          varying vec3 v_norm;
          varying vec3 v_viewDir;
          ${VIEW_TRANSFORM_GLSL}
          void main() {
            vec3 vp = rotOrbit(a_pos * 1.045, u_yaw, u_pitch);
            vec3 vn = normalize(rotOrbit(a_pos, u_yaw, u_pitch));
            v_norm = vn;
            v_viewDir = normalize(vec3(0.0, 0.0, -u_dist) - vp);
            gl_Position = projectView(vp, u_dist, u_aspect, u_offset);
          }
        `,
        `
          precision mediump float;
          varying vec3 v_norm;
          varying vec3 v_viewDir;
          uniform vec3 u_rimColor;
          uniform float u_rimAlpha;
          void main() {
            float ndotv = abs(dot(normalize(v_norm), normalize(v_viewDir)));
            float fresnel = pow(1.0 - ndotv, 2.8);
            float innerGlow = 0.14 * pow(ndotv, 1.4);
            float alpha = clamp((fresnel * 0.9 + innerGlow) * u_rimAlpha, 0.0, 0.65);
            gl_FragColor = vec4(u_rimColor, alpha);
          }
        `
      );

      // 3) Luminous filaments & tangent needles program (LINES)
      const lineProg = createProgram(
        gl,
        `
          attribute vec3 a_pos;
          attribute vec4 a_color;
          uniform float u_yaw;
          uniform float u_pitch;
          uniform float u_dist;
          uniform float u_aspect;
          uniform vec2 u_offset;
          varying vec4 v_color;
          varying float v_front;
          ${VIEW_TRANSFORM_GLSL}
          void main() {
            vec3 vp = rotOrbit(a_pos, u_yaw, u_pitch);
            v_front = clamp((1.15 - vp.z) / 2.25, 0.12, 1.0);
            v_color = a_color;
            gl_Position = projectView(vp, u_dist, u_aspect, u_offset);
          }
        `,
        `
          precision mediump float;
          varying vec4 v_color;
          varying float v_front;
          void main() {
            float frontWeight = 0.20 + 0.84 * pow(v_front, 1.12);
            float a = clamp(v_color.a * frontWeight, 0.0, 1.0);
            gl_FragColor = vec4(v_color.rgb, a);
          }
        `
      );

      // 4) Gaussian radial bloom phase orbs program (POINTS)
      const orbProg = createProgram(
        gl,
        `
          attribute vec3 a_pos;
          attribute vec3 a_color;
          attribute float a_energy;
          uniform float u_yaw;
          uniform float u_pitch;
          uniform float u_dist;
          uniform float u_aspect;
          uniform vec2 u_offset;
          uniform float u_dpr;
          varying vec3 v_color;
          varying float v_front;
          varying float v_energy;
          ${VIEW_TRANSFORM_GLSL}
          void main() {
            vec3 vp = rotOrbit(a_pos, u_yaw, u_pitch);
            float z = vp.z + u_dist;
            v_front = clamp((1.15 - vp.z) / 2.25, 0.16, 1.0);
            v_color = a_color;
            v_energy = a_energy;
            gl_Position = projectView(vp, u_dist, u_aspect, u_offset);
            float baseSz = a_energy < 0.0
              ? (5.2 + 6.4 * v_front + 4.8 * (-a_energy)) * u_dpr
              : (13.8 + 13.8 * v_front + 6.4 * a_energy) * u_dpr;
            gl_PointSize = clamp(baseSz * (2.65 / max(0.8, z)), 3.2 * u_dpr, 38.0 * u_dpr);
          }
        `,
        `
          precision mediump float;
          varying vec3 v_color;
          varying float v_front;
          varying float v_energy;
          uniform float u_light;
          void main() {
            vec2 uv = gl_PointCoord * 2.0 - 1.0;
            float r2 = dot(uv, uv);
            if (r2 > 1.0) discard;
            bool isPulse = v_energy < 0.0;
            float pStr = isPulse ? clamp(-v_energy, 0.0, 1.0) : v_energy;
            // Vivid saturated phase core + controlled aura (crisp radiant sparks for flowing phase-current beads)
            float core = exp(-r2 * (isPulse ? 9.0 : (u_light > 0.5 ? 6.5 : 11.5)));
            float spark = exp(-r2 * (isPulse ? 20.0 : 36.0));
            float halo = exp(-r2 * (u_light > 0.5 ? 3.2 : 2.9)) * (isPulse ? (u_light > 0.5 ? 0.30 : 0.58) : (u_light > 0.5 ? 0.24 : 0.36 + 0.20 * pStr));
            vec3 hot = u_light > 0.5
              ? mix(v_color * 0.92, v_color * 0.45, core * 0.52)
              : mix(v_color, vec3(1.0, 0.99, 0.94), spark * (isPulse ? 0.72 : 0.42));
            float depthFade = u_light > 0.5
              ? (0.34 + 0.66 * pow(v_front, 1.05))
              : (0.18 + 0.82 * pow(v_front, 1.30));
            float visScale = isPulse ? pStr : 1.0;
            float alpha = clamp((core * (u_light > 0.5 ? 1.0 : 0.96) + halo) * depthFade * visScale, 0.0, 0.98);
            gl_FragColor = vec4(hot, alpha);
          }
        `
      );

      // Build static starfield buffer (340 stars)
      const STAR_COUNT = 340;
      const starPos = new Float32Array(STAR_COUNT * 3);
      const starCol = new Float32Array(STAR_COUNT * 3);
      const starSize = new Float32Array(STAR_COUNT);
      for (let i = 0; i < STAR_COUNT; i++) {
        const theta = Math.random() * Math.PI * 2;
        const cosPhi = Math.random() * 2 - 1;
        const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
        const rad = 3.8 + Math.random() * 4.2;
        starPos[i * 3] = rad * sinPhi * Math.cos(theta);
        starPos[i * 3 + 1] = rad * cosPhi;
        starPos[i * 3 + 2] = rad * sinPhi * Math.sin(theta);
        const pick = Math.random();
        if (pick < 0.22) {
          starCol[i * 3] = 0.22; starCol[i * 3 + 1] = 0.85; starCol[i * 3 + 2] = 1.0; // cyan
        } else if (pick < 0.38) {
          starCol[i * 3] = 0.94; starCol[i * 3 + 1] = 0.75; starCol[i * 3 + 2] = 0.38; // gold
        } else if (pick < 0.48) {
          starCol[i * 3] = 0.49; starCol[i * 3 + 1] = 0.42; starCol[i * 3 + 2] = 1.0; // violet
        } else {
          starCol[i * 3] = 0.92; starCol[i * 3 + 1] = 0.94; starCol[i * 3 + 2] = 0.98; // pearl
        }
        starSize[i] = 1.4 + Math.random() * 2.6;
      }
      const starPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, starPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, starPos, gl.STATIC_DRAW);
      const starColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, starColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, starCol, gl.STATIC_DRAW);
      const starSizeBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, starSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, starSize, gl.STATIC_DRAW);

      // Build UV sphere for Fresnel atmospheric rim halo
      const latBands = 20;
      const lonBands = 32;
      const haloVerts = [];
      for (let lat = 0; lat < latBands; lat++) {
        const t0 = (lat / latBands) * Math.PI;
        const t1 = ((lat + 1) / latBands) * Math.PI;
        for (let lon = 0; lon < lonBands; lon++) {
          const p0 = (lon / lonBands) * Math.PI * 2;
          const p1 = ((lon + 1) / lonBands) * Math.PI * 2;
          const pt = (thA, phA) => [
            Math.sin(thA) * Math.cos(phA),
            Math.cos(thA),
            Math.sin(thA) * Math.sin(phA),
          ];
          const a = pt(t0, p0), b = pt(t1, p0), c = pt(t1, p1), d = pt(t0, p1);
          haloVerts.push(...a, ...b, ...c, ...a, ...c, ...d);
        }
      }
      const haloVertCount = haloVerts.length / 3;
      const haloBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, haloBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(haloVerts), gl.STATIC_DRAW);

      // Cache ALL WebGL uniform & attribute locations ONCE at shader init (zero lookups per frame!)
      const starLoc = {
        u_yaw: gl.getUniformLocation(starProg, 'u_yaw'),
        u_pitch: gl.getUniformLocation(starProg, 'u_pitch'),
        u_aspect: gl.getUniformLocation(starProg, 'u_aspect'),
        u_dpr: gl.getUniformLocation(starProg, 'u_dpr'),
        u_time: gl.getUniformLocation(starProg, 'u_time'),
        u_light: gl.getUniformLocation(starProg, 'u_light'),
        a_pos: gl.getAttribLocation(starProg, 'a_pos'),
        a_color: gl.getAttribLocation(starProg, 'a_color'),
        a_size: gl.getAttribLocation(starProg, 'a_size'),
      };
      const haloLoc = {
        u_yaw: gl.getUniformLocation(haloProg, 'u_yaw'),
        u_pitch: gl.getUniformLocation(haloProg, 'u_pitch'),
        u_dist: gl.getUniformLocation(haloProg, 'u_dist'),
        u_aspect: gl.getUniformLocation(haloProg, 'u_aspect'),
        u_offset: gl.getUniformLocation(haloProg, 'u_offset'),
        u_rimColor: gl.getUniformLocation(haloProg, 'u_rimColor'),
        u_rimAlpha: gl.getUniformLocation(haloProg, 'u_rimAlpha'),
        a_pos: gl.getAttribLocation(haloProg, 'a_pos'),
      };
      const lineLoc = {
        u_yaw: gl.getUniformLocation(lineProg, 'u_yaw'),
        u_pitch: gl.getUniformLocation(lineProg, 'u_pitch'),
        u_dist: gl.getUniformLocation(lineProg, 'u_dist'),
        u_aspect: gl.getUniformLocation(lineProg, 'u_aspect'),
        u_offset: gl.getUniformLocation(lineProg, 'u_offset'),
        a_pos: gl.getAttribLocation(lineProg, 'a_pos'),
        a_color: gl.getAttribLocation(lineProg, 'a_color'),
      };
      const orbLoc = {
        u_yaw: gl.getUniformLocation(orbProg, 'u_yaw'),
        u_pitch: gl.getUniformLocation(orbProg, 'u_pitch'),
        u_dist: gl.getUniformLocation(orbProg, 'u_dist'),
        u_aspect: gl.getUniformLocation(orbProg, 'u_aspect'),
        u_offset: gl.getUniformLocation(orbProg, 'u_offset'),
        u_dpr: gl.getUniformLocation(orbProg, 'u_dpr'),
        u_light: gl.getUniformLocation(orbProg, 'u_light'),
        a_pos: gl.getAttribLocation(orbProg, 'a_pos'),
        a_color: gl.getAttribLocation(orbProg, 'a_color'),
        a_energy: gl.getAttribLocation(orbProg, 'a_energy'),
      };

      // Pre-allocate dynamic VBOs ONCE and update via bufferSubData per frame (zero GPU reallocs!)
      const triVertCount = triangles.length * 3;
      const triPosArr = new Float32Array(triVertCount * 3);
      const triColArr = new Float32Array(triVertCount * 4);
      const triPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, triPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, triPosArr.byteLength, gl.DYNAMIC_DRAW);
      const triColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, triColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, triColArr.byteLength, gl.DYNAMIC_DRAW);

      const ringSegs = 64;
      const ringVertCount = 3 * ringSegs * 2;
      const armSegs = 72;
      const armTicks = 72; // fine degree tick marks every 5 deg around each celestial armillary ring
      const armOneVerts = (armSegs + armTicks) * 2;
      const armVertCount = 2 * armOneVerts;
      const staticRingVerts = ringVertCount + armVertCount;
      const totalLineVerts = staticRingVerts + edges.length * 2 + N * 2;
      const linePosArr = new Float32Array(totalLineVerts * 3);
      const lineColArr = new Float32Array(totalLineVerts * 4);
      // Precompute 3 unit great circles + 2 jewel-like ticked celestial armillary rings once
      {
        const ringFns = [
          (t) => [Math.cos(t), 0, Math.sin(t)],
          (t) => [Math.cos(t), Math.sin(t), 0],
          (t) => [0, Math.cos(t), Math.sin(t)],
        ];
        let rv = 0;
        for (const fn of ringFns) {
          for (let s = 0; s < ringSegs; s++) {
            const p0 = fn((s / ringSegs) * Math.PI * 2);
            const p1 = fn(((s + 1) / ringSegs) * Math.PI * 2);
            const pIdx = rv * 3;
            linePosArr[pIdx] = p0[0]; linePosArr[pIdx + 1] = p0[1]; linePosArr[pIdx + 2] = p0[2];
            linePosArr[pIdx + 3] = p1[0]; linePosArr[pIdx + 4] = p1[1]; linePosArr[pIdx + 5] = p1[2];
            rv += 2;
          }
        }
        // Two tilted observatory celestial armillary meridian rings with engraved radial degree ticks
        const armSpecs = [
          { r: 1.17, tiltX: 0.46, tiltZ: 0.24 },   // instrument brass armillary ring
          { r: 1.23, tiltX: -0.42, tiltZ: -0.50 }, // geodesic verdigris armillary ring
        ];
        for (const sp of armSpecs) {
          const cx = Math.cos(sp.tiltX), sx = Math.sin(sp.tiltX);
          const cz = Math.cos(sp.tiltZ), sz = Math.sin(sp.tiltZ);
          const ptAt = (t, rad) => {
            const x0 = Math.cos(t) * rad;
            const z0 = Math.sin(t) * rad;
            const y1 = -sx * z0;
            const z1 = cx * z0;
            return [cz * x0 - sz * y1, sz * x0 + cz * y1, z1];
          };
          for (let s = 0; s < armSegs; s++) {
            const p0 = ptAt((s / armSegs) * Math.PI * 2, sp.r);
            const p1 = ptAt(((s + 1) / armSegs) * Math.PI * 2, sp.r);
            const pIdx = rv * 3;
            linePosArr[pIdx] = p0[0]; linePosArr[pIdx + 1] = p0[1]; linePosArr[pIdx + 2] = p0[2];
            linePosArr[pIdx + 3] = p1[0]; linePosArr[pIdx + 4] = p1[1]; linePosArr[pIdx + 5] = p1[2];
            rv += 2;
          }
          for (let tk = 0; tk < armTicks; tk++) {
            const t = (tk / armTicks) * Math.PI * 2;
            const isMajor = tk % 6 === 0; // major tick every 30 degrees
            const len = isMajor ? 0.052 : 0.022;
            const p0 = ptAt(t, sp.r - len * 0.5);
            const p1 = ptAt(t, sp.r + len * 0.5);
            const pIdx = rv * 3;
            linePosArr[pIdx] = p0[0]; linePosArr[pIdx + 1] = p0[1]; linePosArr[pIdx + 2] = p0[2];
            linePosArr[pIdx + 3] = p1[0]; linePosArr[pIdx + 4] = p1[1]; linePosArr[pIdx + 5] = p1[2];
            rv += 2;
          }
        }
      }
      const linePosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, linePosArr.byteLength, gl.DYNAMIC_DRAW);
      const lineColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, lineColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, lineColArr.byteLength, gl.DYNAMIC_DRAW);

      const totalOrbs = N + PULSE_COUNT;
      const orbPosArr = new Float32Array(totalOrbs * 3);
      const orbColArr = new Float32Array(totalOrbs * 3);
      const orbEnergyArr = new Float32Array(totalOrbs);
      const orbPosBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, orbPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, orbPosArr.byteLength, gl.DYNAMIC_DRAW);
      const orbColBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, orbColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, orbColArr.byteLength, gl.DYNAMIC_DRAW);
      const orbEnergyBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, orbEnergyBuf);
      gl.bufferData(gl.ARRAY_BUFFER, orbEnergyArr.byteLength, gl.DYNAMIC_DRAW);

      const localEnergy = new Float32Array(N);
      const dispX = new Float32Array(N);
      const dispY = new Float32Array(N);
      const dispZ = new Float32Array(N);
      const cosTh = new Float32Array(N);
      const sinTh = new Float32Array(N);
      const rgbScratch = [0, 0, 0];

      renderEngine = (metrics) => {
        const { cssW, dpr, w, h } = syncCanvasResolution();
        const aspect = w / Math.max(1, h);
        const isLight = getTheme() === 'light';
        // Shifted right & slightly lower on desktop so left limb clears hero copy and top rim clears the 56px topbar
        const effDist = cssW >= 960 ? 2.94 : 3.15;
        const offsetX = cssW >= 960 ? 0.34 : 0.0;
        const offsetY = cssW >= 960 ? -0.075 : 0.0;

        gl.viewport(0, 0, w, h);
        if (isLight) {
          gl.clearColor(0.965, 0.957, 0.937, 1.0); // #F6F4EF Warm Archival Cotton Paper
        } else {
          gl.clearColor(0.051, 0.063, 0.078, 1.0); // #0D1014 Obsidian Observatory
        }
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, isLight ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);

        // 1. Subtle Observatory starfield (Dark mode only — clean archival paper in Light mode)
        if (!isLight) {
          gl.useProgram(starProg);
          gl.uniform1f(starLoc.u_yaw, cam.yaw);
          gl.uniform1f(starLoc.u_pitch, cam.pitch);
          gl.uniform1f(starLoc.u_aspect, aspect);
          gl.uniform1f(starLoc.u_dpr, dpr);
          gl.uniform1f(starLoc.u_time, simTime);
          gl.uniform1f(starLoc.u_light, 0.0);

          gl.bindBuffer(gl.ARRAY_BUFFER, starPosBuf);
          gl.enableVertexAttribArray(starLoc.a_pos);
          gl.vertexAttribPointer(starLoc.a_pos, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, starColBuf);
          gl.enableVertexAttribArray(starLoc.a_color);
          gl.vertexAttribPointer(starLoc.a_color, 3, gl.FLOAT, false, 0, 0);

          gl.bindBuffer(gl.ARRAY_BUFFER, starSizeBuf);
          gl.enableVertexAttribArray(starLoc.a_size);
          gl.vertexAttribPointer(starLoc.a_size, 1, gl.FLOAT, false, 0, 0);

          gl.drawArrays(gl.POINTS, 0, STAR_COUNT);
          if (starLoc.a_color >= 0) gl.disableVertexAttribArray(starLoc.a_color);
          if (starLoc.a_size >= 0) gl.disableVertexAttribArray(starLoc.a_size);
        }

        // 2. Fresnel Atmospheric Rim Halo — theme-aware mineral ink in Light, geodesic verdigris/brass in Dark
        gl.useProgram(haloProg);
        let rimR = isLight ? 0.05 : 0.39;
        let rimG = isLight ? 0.38 : 0.72;
        let rimB = isLight ? 0.41 : 0.75;
        let rimAlpha = isLight ? (0.24 + metrics.C * 0.24) : (0.22 + metrics.C * 0.50);
        if (K < 0.35) {
          rimR = isLight ? 0.34 : 0.66;
          rimG = isLight ? 0.27 : 0.61;
          rimB = isLight ? 0.64 : 0.88;
          rimAlpha = isLight ? 0.18 : 0.16;
        } else if (K > 1.55) {
          rimR = isLight ? 0.55 : 0.85;
          rimG = isLight ? 0.36 : 0.65;
          rimB = isLight ? 0.04 : 0.34;
          rimAlpha = isLight ? 0.26 : 0.34;
        }
        if (focusedEqSym === 'rho') {
          rimR = isLight ? 0.65 : 0.88;
          rimG = isLight ? 0.20 : 0.49;
          rimB = isLight ? 0.17 : 0.46;
          rimAlpha = Math.min(0.62, rimAlpha * 1.65 + 0.14);
        } else if (focusedEqSym === 'C') {
          rimR = isLight ? 0.55 : 0.85;
          rimG = isLight ? 0.36 : 0.65;
          rimB = isLight ? 0.04 : 0.34;
          rimAlpha = Math.min(0.62, rimAlpha * 1.45 + 0.10);
        }
        gl.uniform1f(haloLoc.u_yaw, cam.yaw);
        gl.uniform1f(haloLoc.u_pitch, cam.pitch);
        gl.uniform1f(haloLoc.u_dist, effDist);
        gl.uniform1f(haloLoc.u_aspect, aspect);
        gl.uniform2f(haloLoc.u_offset, offsetX, offsetY);
        gl.uniform3f(haloLoc.u_rimColor, rimR, rimG, rimB);
        gl.uniform1f(haloLoc.u_rimAlpha, rimAlpha);

        gl.bindBuffer(gl.ARRAY_BUFFER, haloBuf);
        gl.enableVertexAttribArray(haloLoc.a_pos);
        gl.vertexAttribPointer(haloLoc.a_pos, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, haloVertCount);

        // Precompute cos/sin, local neighbor alignment & sculpted radial positions
        const uniformPulse = 0.03 * (1 - metrics.rho) * Math.sin(metrics.meanAngle);
        for (let i = 0; i < N; i++) {
          cosTh[i] = Math.cos(th[i]);
          sinTh[i] = Math.sin(th[i]);
        }
        for (let i = 0; i < N; i++) {
          const nbs = sites[i].neighbors;
          let sum = 0;
          const ci = cosTh[i];
          const si = sinTh[i];
          for (let m = 0; m < nbs.length; m++) {
            const j = nbs[m];
            sum += ci * cosTh[j] + si * sinTh[j];
          }
          const loc = Math.max(0, nbs.length ? sum / nbs.length : 0);
          localEnergy[i] = loc;

          const chaosScatter = (1 - loc) * 0.085 * Math.sin(th[i] * 2.0 + i * 1.7);
          const livingWave = loc * metrics.rho * 0.135 * si;
          const rScale = 1.0 + chaosScatter + livingWave + uniformPulse;
          const p = sites[i].pos;
          dispX[i] = p[0] * rScale;
          dispY[i] = p[1] * rScale;
          dispZ[i] = p[2] * rScale;
        }

        // 2b. Coherent-Continent Geodesic Facets
        const crystalLock = Math.max(0, Math.min(1, (0.22 - metrics.rho) / 0.18));
        const crysR = isLight ? 0.55 : 0.85;
        const crysG = isLight ? 0.36 : 0.65;
        const crysB = isLight ? 0.04 : 0.34;
        const crysW = crystalLock * 0.72;
        const invCrysW = 1 - crysW;
        let tv = 0;
        for (let t = 0; t < triangles.length; t++) {
          const tri = triangles[t];
          const a = tri[0], b = tri[1], c = tri[2];
          const coh = (
            (cosTh[a] * cosTh[b] + sinTh[a] * sinTh[b]) +
            (cosTh[b] * cosTh[c] + sinTh[b] * sinTh[c]) +
            (cosTh[c] * cosTh[a] + sinTh[c] * sinTh[a])
          ) / 3;
          let alpha = 0.0;
          let r = 0.39, g = 0.72, bCol = 0.75;
          if (coh > 0.42) {
            const s = Math.pow((coh - 0.42) / 0.58, 1.5);
            const avgPh = Math.atan2(sinTh[a] + sinTh[b] + sinTh[c], cosTh[a] + cosTh[b] + cosTh[c]);
            phaseRgbNorm(avgPh, isLight, rgbScratch);
            r = rgbScratch[0] * invCrysW + crysR * crysW;
            g = rgbScratch[1] * invCrysW + crysG * crysW;
            bCol = rgbScratch[2] * invCrysW + crysB * crysW;
            alpha = s * (isLight ? (0.25 + 0.10 * crystalLock) : (0.14 + 0.08 * crystalLock));
            if (focusedEqSym === 'C') alpha = Math.min(0.65, alpha * 1.65);
          }
          const idx0 = tv * 3;
          const cIdx0 = tv * 4;
          triPosArr[idx0] = dispX[a]; triPosArr[idx0 + 1] = dispY[a]; triPosArr[idx0 + 2] = dispZ[a];
          triPosArr[idx0 + 3] = dispX[b]; triPosArr[idx0 + 4] = dispY[b]; triPosArr[idx0 + 5] = dispZ[b];
          triPosArr[idx0 + 6] = dispX[c]; triPosArr[idx0 + 7] = dispY[c]; triPosArr[idx0 + 8] = dispZ[c];
          for (let k = 0; k < 3; k++) {
            const ci = cIdx0 + k * 4;
            triColArr[ci] = r; triColArr[ci + 1] = g; triColArr[ci + 2] = bCol; triColArr[ci + 3] = alpha;
          }
          tv += 3;
        }
        gl.useProgram(lineProg);
        gl.uniform1f(lineLoc.u_yaw, cam.yaw);
        gl.uniform1f(lineLoc.u_pitch, cam.pitch);
        gl.uniform1f(lineLoc.u_dist, effDist);
        gl.uniform1f(lineLoc.u_aspect, aspect);
        gl.uniform2f(lineLoc.u_offset, offsetX, offsetY);

        gl.bindBuffer(gl.ARRAY_BUFFER, triPosBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, triPosArr);
        gl.enableVertexAttribArray(lineLoc.a_pos);
        gl.vertexAttribPointer(lineLoc.a_pos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, triColBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, triColArr);
        gl.enableVertexAttribArray(lineLoc.a_color);
        gl.vertexAttribPointer(lineLoc.a_color, 4, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, tv);

        // 3. Populate Lines (Precomputed rings + armillary hairlines + Phase-Colored Coherent Filaments + Tangent Phase Needles)
        const hlRing = focusedEqSym === 'rho';
        const rR = hlRing ? (isLight ? 0.55 : 0.85) : (isLight ? 0.14 : 0.55);
        const rG = hlRing ? (isLight ? 0.36 : 0.65) : (isLight ? 0.22 : 0.65);
        const rB = hlRing ? (isLight ? 0.04 : 0.34) : (isLight ? 0.28 : 0.80);
        const rA = hlRing ? (isLight ? 0.55 : 0.36) : (isLight ? 0.24 : 0.10);
        for (let v = 0; v < ringVertCount; v++) {
          const ci = v * 4;
          lineColArr[ci] = rR; lineColArr[ci + 1] = rG; lineColArr[ci + 2] = rB; lineColArr[ci + 3] = rA;
        }
        // Jewel-like instrument brass & geodesic verdigris celestial armillary meridian rings + degree ticks
        const arm1R = isLight ? 0.55 : 0.88, arm1G = isLight ? 0.36 : 0.68, arm1B = isLight ? 0.04 : 0.36;
        const arm1A = hlRing ? (isLight ? 0.72 : 0.68) : (isLight ? 0.50 : 0.44);
        const arm2R = isLight ? 0.05 : 0.42, arm2G = isLight ? 0.38 : 0.76, arm2B = isLight ? 0.41 : 0.80;
        const arm2A = hlRing ? (isLight ? 0.68 : 0.64) : (isLight ? 0.46 : 0.40);
        for (let v = 0; v < armOneVerts; v++) {
          const ci = (ringVertCount + v) * 4;
          const isTick = v >= armSegs * 2;
          lineColArr[ci] = arm1R; lineColArr[ci + 1] = arm1G; lineColArr[ci + 2] = arm1B;
          lineColArr[ci + 3] = isTick ? arm1A * 0.85 : arm1A;
        }
        for (let v = 0; v < armOneVerts; v++) {
          const ci = (ringVertCount + armOneVerts + v) * 4;
          const isTick = v >= armSegs * 2;
          lineColArr[ci] = arm2R; lineColArr[ci + 1] = arm2G; lineColArr[ci + 2] = arm2B;
          lineColArr[ci + 3] = isTick ? arm2A * 0.85 : arm2A;
        }

        let lv = staticRingVerts;
        const crysMix = crystalLock * 0.78;
        const invCrysMix = 1 - crysMix;
        const focusFilaments = focusedEqSym === 'Iphi';
        const dimFilaments = focusedEqSym === 'rho';
        for (let e = 0; e < edges.length; e++) {
          const a = edges[e][0];
          const b = edges[e][1];
          const agree = cosTh[a] * cosTh[b] + sinTh[a] * sinTh[b];
          let r, g, bCol, alpha;
          if (agree < 0.45) {
            r = isLight ? 0.28 : 0.52;
            g = isLight ? 0.26 : 0.46;
            bCol = isLight ? 0.52 : 0.88;
            alpha = isLight ? 0.08 : 0.028;
          } else {
            const strength = Math.pow((agree - 0.45) / 0.55, 1.30);
            const midPhase = Math.atan2(sinTh[a] + sinTh[b], cosTh[a] + cosTh[b]);
            phaseRgbNorm(midPhase, isLight, rgbScratch);
            r = rgbScratch[0] * invCrysMix + crysR * crysMix;
            g = rgbScratch[1] * invCrysMix + crysG * crysMix;
            bCol = rgbScratch[2] * invCrysMix + crysB * crysMix;
            if (!isLight) {
              const sheen = 0.08 * strength;
              r = Math.min(1, r + sheen);
              g = Math.min(1, g + sheen);
              bCol = Math.min(1, bCol + sheen * 0.85);
            }
            alpha = (isLight ? 0.36 : 0.22) + strength * (isLight ? 0.62 : 0.76);
            if (focusFilaments) {
              alpha = Math.min(1.0, alpha * 1.45 + 0.16);
              if (!isLight) { r = Math.min(1, r + 0.14); g = Math.min(1, g + 0.14); bCol = Math.min(1, bCol + 0.12); }
            } else if (dimFilaments) {
              alpha *= 0.55;
            }
          }
          const pIdx = lv * 3;
          const cIdx = lv * 4;
          linePosArr[pIdx] = dispX[a]; linePosArr[pIdx + 1] = dispY[a]; linePosArr[pIdx + 2] = dispZ[a];
          linePosArr[pIdx + 3] = dispX[b]; linePosArr[pIdx + 4] = dispY[b]; linePosArr[pIdx + 5] = dispZ[b];
          lineColArr[cIdx] = r; lineColArr[cIdx + 1] = g; lineColArr[cIdx + 2] = bCol; lineColArr[cIdx + 3] = alpha;
          lineColArr[cIdx + 4] = r; lineColArr[cIdx + 5] = g; lineColArr[cIdx + 6] = bCol; lineColArr[cIdx + 7] = alpha;
          lv += 2;
        }

        // Crisp 3D tangent phase compass needles + orb arrays
        const needleLen = focusedEqSym === 'rho' ? 0.26 : 0.20;
        const nCrysW = crystalLock * 0.75;
        const nInvW = 1 - nCrysW;
        for (let i = 0; i < N; i++) {
          const s = sites[i];
          const dx0 = dispX[i], dy0 = dispY[i], dz0 = dispZ[i];
          const c = cosTh[i];
          const sn = sinTh[i];
          const tipX = dx0 + needleLen * (c * s.u[0] + sn * s.v[0]);
          const tipY = dy0 + needleLen * (c * s.u[1] + sn * s.v[1]);
          const tipZ = dz0 + needleLen * (c * s.u[2] + sn * s.v[2]);

          phaseRgbNorm(th[i], isLight, rgbScratch);
          const rr = rgbScratch[0] * nInvW + crysR * nCrysW;
          const gg = rgbScratch[1] * nInvW + crysG * nCrysW;
          const bb = rgbScratch[2] * nInvW + crysB * nCrysW;
          const nr = isLight ? rr * 0.72 : Math.min(1, rr * 0.84 + 0.18);
          const ng = isLight ? gg * 0.72 : Math.min(1, gg * 0.84 + 0.18);
          const nb = isLight ? bb * 0.72 : Math.min(1, bb * 0.84 + 0.18);
          const nA = isLight ? 0.94 : 0.92;

          const pIdx = lv * 3;
          const cIdx = lv * 4;
          linePosArr[pIdx] = dx0; linePosArr[pIdx + 1] = dy0; linePosArr[pIdx + 2] = dz0;
          linePosArr[pIdx + 3] = tipX; linePosArr[pIdx + 4] = tipY; linePosArr[pIdx + 5] = tipZ;
          lineColArr[cIdx] = nr; lineColArr[cIdx + 1] = ng; lineColArr[cIdx + 2] = nb; lineColArr[cIdx + 3] = nA;
          lineColArr[cIdx + 4] = nr; lineColArr[cIdx + 5] = ng; lineColArr[cIdx + 6] = nb; lineColArr[cIdx + 7] = nA;
          lv += 2;

          const oi = i * 3;
          orbPosArr[oi] = dx0; orbPosArr[oi + 1] = dy0; orbPosArr[oi + 2] = dz0;
          orbColArr[oi] = rr; orbColArr[oi + 1] = gg; orbColArr[oi + 2] = bb;
          orbEnergyArr[i] = localEnergy[i];
        }

        gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, linePosArr);
        gl.vertexAttribPointer(lineLoc.a_pos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, lineColBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineColArr);
        gl.vertexAttribPointer(lineLoc.a_color, 4, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.LINES, 0, lv);
        if (lineLoc.a_color >= 0) gl.disableVertexAttribArray(lineLoc.a_color);

        // Append 160 flowing phase-current photon beads gliding along coherent neighbor filaments
        const isChaos = K < 0.35;
        const isCrystal = K > 1.55;
        for (let p = 0; p < PULSE_COUNT; p++) {
          const ed = edges[pulseEdgeIdx[p]];
          const a = ed[0], b = ed[1];
          const agree = cosTh[a] * cosTh[b] + sinTh[a] * sinTh[b];
          const flux = sinTh[b] * cosTh[a] - cosTh[b] * sinTh[a]; // exact sin(th[b] - th[a])!
          const dir = flux >= 0 ? 1 : -1;
          const speed = isChaos
            ? 0.036 * dir
            : isCrystal
            ? 0.008 * Math.sin(simTime * 1.5 + pulsePhase[p])
            : (0.014 * dir + 0.034 * flux);
          let u = pulseU[p] + speed;
          if (u > 1) u -= 1;
          else if (u < 0) u += 1;
          pulseU[p] = u;

          const inv = 1 - u;
          const px = (dispX[a] * inv + dispX[b] * u) * 1.014;
          const py = (dispY[a] * inv + dispY[b] * u) * 1.014;
          const pz = (dispZ[a] * inv + dispZ[b] * u) * 1.014;

          const midPh = Math.atan2(sinTh[a] + sinTh[b], cosTh[a] + cosTh[b]);
          phaseRgbNorm(midPh, isLight, rgbScratch);
          let pr = rgbScratch[0] * nInvW + crysR * nCrysW;
          let pg = rgbScratch[1] * nInvW + crysG * nCrysW;
          let pb = rgbScratch[2] * nInvW + crysB * nCrysW;
          if (!isLight) {
            pr = Math.min(1, pr + 0.24);
            pg = Math.min(1, pg + 0.24);
            pb = Math.min(1, pb + 0.20);
          }

          let strength;
          if (isChaos) {
            const flicker = 0.5 + 0.5 * Math.sin(simTime * 11.0 + pulsePhase[p] * 3.1);
            strength = flicker > 0.45 ? 0.85 * flicker : 0.0;
          } else if (isCrystal) {
            strength = 0.55 + 0.35 * Math.sin(simTime * 2.2 + pulsePhase[p]);
          } else {
            const coh = Math.max(0, (agree - 0.15) / 0.85);
            strength = Math.min(1.0, coh * (0.48 + 0.52 * Math.abs(flux)) * (focusFilaments ? 1.35 : 1.0));
          }

          const idx = N + p;
          const oi = idx * 3;
          orbPosArr[oi] = px; orbPosArr[oi + 1] = py; orbPosArr[oi + 2] = pz;
          orbColArr[oi] = pr; orbColArr[oi + 1] = pg; orbColArr[oi + 2] = pb;
          // Negative energy signals flowing photon bead in orbProg shader
          orbEnergyArr[idx] = -Math.max(0.001, strength);
        }

        // 4. Saturated Mineral / Luminous Phase Orbs + Flowing Phase-Current Sparks
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(orbProg);
        gl.uniform1f(orbLoc.u_yaw, cam.yaw);
        gl.uniform1f(orbLoc.u_pitch, cam.pitch);
        gl.uniform1f(orbLoc.u_dist, effDist);
        gl.uniform1f(orbLoc.u_aspect, aspect);
        gl.uniform2f(orbLoc.u_offset, offsetX, offsetY);
        gl.uniform1f(orbLoc.u_dpr, dpr);
        gl.uniform1f(orbLoc.u_light, isLight ? 1.0 : 0.0);

        gl.bindBuffer(gl.ARRAY_BUFFER, orbPosBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, orbPosArr);
        gl.enableVertexAttribArray(orbLoc.a_pos);
        gl.vertexAttribPointer(orbLoc.a_pos, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, orbColBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, orbColArr);
        gl.enableVertexAttribArray(orbLoc.a_color);
        gl.vertexAttribPointer(orbLoc.a_color, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, orbEnergyBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, orbEnergyArr);
        gl.enableVertexAttribArray(orbLoc.a_energy);
        gl.vertexAttribPointer(orbLoc.a_energy, 1, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.POINTS, 0, totalOrbs);
        if (orbLoc.a_color >= 0) gl.disableVertexAttribArray(orbLoc.a_color);
        if (orbLoc.a_energy >= 0) gl.disableVertexAttribArray(orbLoc.a_energy);
      };
    } catch (err) {
      console.warn('[home3d] WebGL shader init failed, falling back to additive Canvas 2D:', err);
      renderEngine = null;
    }
  }

  // --- Additive-Glow Canvas 2D Fallback (ONLY if WebGL unavailable) ---
  if (!renderEngine) {
    const ctx = canvas.getContext('2d');
    const stars2d = Array.from({ length: 130 }, (_, idx) => {
      const h1 = Math.sin(idx * 12.9898) * 43758.5453;
      const h2 = Math.sin(idx * 78.233) * 43758.5453;
      const h3 = Math.sin(idx * 39.425) * 43758.5453;
      return {
        x: h1 - Math.floor(h1),
        y: h2 - Math.floor(h2),
        s: 0.6 + (h3 - Math.floor(h3)) * 1.4,
        tint: idx % 5 === 0 ? '56, 217, 255' : idx % 7 === 0 ? '240, 192, 96' : '243, 245, 249',
      };
    });
    renderEngine = (metrics) => {
      if (!ctx) return;
      const { cssW, cssH, dpr } = syncCanvasResolution();
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const isLight = getTheme() === 'light';
      ctx.fillStyle = isLight ? '#F6F4EF' : '#0D1014';
      ctx.fillRect(0, 0, cssW, cssH);

      if (!isLight) {
        for (const st of stars2d) {
          ctx.fillStyle = `rgba(${st.tint}, ${(0.25 + 0.35 * Math.sin(simTime + st.x * 9)).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(st.x * cssW, st.y * cssH, st.s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cx = cssW >= 960 ? cssW * 0.67 : cssW * 0.5;
      const cy = cssW >= 960 ? cssH * 0.538 : cssH * 0.47;
      const focal = Math.min(cssW, cssH) * 1.12;
      const effDist2d = cssW >= 960 ? 3.00 : 3.20;

      const aura = ctx.createRadialGradient(cx, cy, 20, cx, cy, focal * 0.52);
      const auraBoost = focusedEqSym === 'rho' || focusedEqSym === 'C' ? 1.55 : 1.0;
      aura.addColorStop(0, isLight ? `rgba(13, 97, 104, ${(0.16 * auraBoost).toFixed(3)})` : `rgba(100, 184, 190, ${Math.min(0.65, (0.12 + metrics.C * 0.34) * auraBoost).toFixed(3)})`);
      aura.addColorStop(0.55, isLight ? 'rgba(139, 91, 11, 0.08)' : 'rgba(216, 166, 87, 0.08)');
      aura.addColorStop(1, isLight ? 'rgba(246, 244, 239, 0)' : 'rgba(13, 16, 20, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, focal * 0.52, 0, Math.PI * 2);
      ctx.fill();

      // Crisp reference rings + two delicate celestial armillary meridian hairlines
      const hlRing2d = focusedEqSym === 'rho';
      ctx.strokeStyle = hlRing2d
        ? palette.brass
        : isLight
        ? 'rgba(23, 27, 32, 0.22)'
        : 'rgba(166, 176, 189, 0.14)';
      ctx.lineWidth = hlRing2d ? 1.5 : isLight ? 1.0 : 0.85;
      for (const fn of [(t) => [Math.cos(t), 0, Math.sin(t)], (t) => [Math.cos(t), Math.sin(t), 0]]) {
        ctx.beginPath();
        for (let s = 0; s <= 48; s++) {
          const t = (s / 48) * Math.PI * 2;
          const pp = project3(rotateVec3(fn(t), cam.yaw, cam.pitch), effDist2d, focal, cx, cy);
          if (!pp) continue;
          if (s === 0) ctx.moveTo(pp[0], pp[1]);
          else ctx.lineTo(pp[0], pp[1]);
        }
        ctx.stroke();
      }
      const arm2d = [
        { r: 1.17, tx: 0.46, tz: 0.24, col: isLight ? 'rgba(139, 91, 11, 0.50)' : 'rgba(224, 173, 92, 0.44)' },
        { r: 1.23, tx: -0.42, tz: -0.50, col: isLight ? 'rgba(13, 97, 104, 0.46)' : 'rgba(107, 194, 204, 0.40)' },
      ];
      ctx.lineWidth = 1.15;
      for (const a of arm2d) {
        const cxA = Math.cos(a.tx), sxA = Math.sin(a.tx);
        const czA = Math.cos(a.tz), szA = Math.sin(a.tz);
        const ptArm = (t, rad) => {
          const x0 = Math.cos(t) * rad, z0 = Math.sin(t) * rad;
          const y1 = -sxA * z0, z1 = cxA * z0;
          return [czA * x0 - szA * y1, szA * x0 + czA * y1, z1];
        };
        ctx.strokeStyle = a.col;
        ctx.beginPath();
        for (let s = 0; s <= 56; s++) {
          const t = (s / 56) * Math.PI * 2;
          const pp = project3(rotateVec3(ptArm(t, a.r), cam.yaw, cam.pitch), effDist2d, focal, cx, cy);
          if (!pp) continue;
          if (s === 0) ctx.moveTo(pp[0], pp[1]);
          else ctx.lineTo(pp[0], pp[1]);
        }
        ctx.stroke();
        // Degree tick marks
        for (let tk = 0; tk < 36; tk++) {
          const t = (tk / 36) * Math.PI * 2;
          const len = tk % 3 === 0 ? 0.05 : 0.024;
          const p0 = project3(rotateVec3(ptArm(t, a.r - len * 0.5), cam.yaw, cam.pitch), effDist2d, focal, cx, cy);
          const p1 = project3(rotateVec3(ptArm(t, a.r + len * 0.5), cam.yaw, cam.pitch), effDist2d, focal, cx, cy);
          if (p0 && p1) {
            ctx.beginPath();
            ctx.moveTo(p0[0], p0[1]);
            ctx.lineTo(p1[0], p1[1]);
            ctx.stroke();
          }
        }
      }

      const uniformPulse = 0.03 * (1 - metrics.rho) * Math.sin(metrics.meanAngle);
      const projSites = new Array(N);
      for (let i = 0; i < N; i++) {
        const s = sites[i];
        const nbs = s.neighbors;
        let sum = 0;
        for (let m = 0; m < nbs.length; m++) sum += Math.cos(th[nbs[m]] - th[i]);
        const loc = Math.max(0, nbs.length ? sum / nbs.length : 0);
        const chaosScatter = (1 - loc) * 0.085 * Math.sin(th[i] * 2.0 + i * 1.7);
        const livingWave = loc * metrics.rho * 0.135 * Math.sin(th[i]);
        const rScale = 1.0 + chaosScatter + livingWave + uniformPulse;
        const dp = [s.pos[0] * rScale, s.pos[1] * rScale, s.pos[2] * rScale];
        const p3 = rotateVec3(dp, cam.yaw, cam.pitch);
        const pp = project3(p3, effDist2d, focal, cx, cy);
        const ph = th[i];
        const tipW = [
          dp[0] + 0.195 * (Math.cos(ph) * s.u[0] + Math.sin(ph) * s.v[0]),
          dp[1] + 0.195 * (Math.cos(ph) * s.u[1] + Math.sin(ph) * s.v[1]),
          dp[2] + 0.195 * (Math.cos(ph) * s.u[2] + Math.sin(ph) * s.v[2]),
        ];
        const tipP = project3(rotateVec3(tipW, cam.yaw, cam.pitch), effDist2d, focal, cx, cy);
        projSites[i] = { p3, pp, tipP };
      }

      if (!isLight) ctx.globalCompositeOperation = 'lighter';
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e];
        const pa = projSites[a];
        const pb = projSites[b];
        if (!pa.pp || !pb.pp) continue;
        const agree = Math.cos(th[b] - th[a]);
        const front = Math.max(0.15, Math.min(1, (1.1 - (pa.p3[2] + pb.p3[2]) * 0.5) / 2.2));
        if (agree < 0.35) {
          ctx.strokeStyle = `rgba(124, 108, 255, ${(0.04 * front).toFixed(3)})`;
          ctx.lineWidth = 0.6;
        } else {
          const strength = Math.pow((agree - 0.35) / 0.65, 1.4);
          const midPhase = Math.atan2(Math.sin(th[a]) + Math.sin(th[b]), Math.cos(th[a]) + Math.cos(th[b]));
          const rgb = phaseRgbNorm(midPhase, isLight);
          const focusBoost = focusedEqSym === 'Iphi' ? 1.45 : focusedEqSym === 'rho' ? 0.55 : 1.0;
          const alpha = Math.min(1, (0.14 + 0.68 * strength) * front * focusBoost);
          ctx.strokeStyle = `rgba(${Math.round(rgb[0] * 255)}, ${Math.round(rgb[1] * 255)}, ${Math.round(rgb[2] * 255)}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = (0.8 + 1.6 * strength * front) * (focusedEqSym === 'Iphi' ? 1.35 : 1.0);
        }
        ctx.beginPath();
        ctx.moveTo(pa.pp[0], pa.pp[1]);
        ctx.lineTo(pb.pp[0], pb.pp[1]);
        ctx.stroke();
      }

      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < N; i++) {
        const ps = projSites[i];
        if (!ps.pp) continue;
        const front = Math.max(0.18, Math.min(1, (1.1 - ps.p3[2]) / 2.2));
        const rgb = phaseRgbNorm(th[i], isLight);
        const rad = 2.6 + 3.0 * front;
        const rgbStr = `${Math.round(rgb[0] * 255)}, ${Math.round(rgb[1] * 255)}, ${Math.round(rgb[2] * 255)}`;
        if (ps.tipP) {
          ctx.strokeStyle = `rgba(${rgbStr}, ${(0.28 + 0.68 * front).toFixed(2)})`;
          ctx.lineWidth = 1.2 + 0.9 * front;
          ctx.beginPath();
          ctx.moveTo(ps.pp[0], ps.pp[1]);
          ctx.lineTo(ps.tipP[0], ps.tipP[1]);
          ctx.stroke();
        }
        if (!isLight && front > 0.4) {
          ctx.fillStyle = `rgba(${rgbStr}, ${(0.20 * front).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(ps.pp[0], ps.pp[1], rad * 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(${rgbStr}, ${(0.28 + 0.72 * front).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(ps.pp[0], ps.pp[1], rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // Flowing phase-current photon sparks along coherent bonds in 2D fallback
      for (let p = 0; p < Math.min(80, PULSE_COUNT); p++) {
        const [a, b] = edges[pulseEdgeIdx[p]];
        const pa = projSites[a];
        const pb = projSites[b];
        if (!pa.pp || !pb.pp) continue;
        const flux = Math.sin(th[b] - th[a]);
        const agree = Math.cos(th[b] - th[a]);
        if (K >= 0.35 && agree < 0.25) continue;
        let u = (pulseU[p] + (K < 0.35 ? 0.032 : 0.014 * Math.sign(flux || 1) + 0.03 * flux)) % 1;
        if (u < 0) u += 1;
        pulseU[p] = u;
        const sx = pa.pp[0] * (1 - u) + pb.pp[0] * u;
        const sy = pa.pp[1] * (1 - u) + pb.pp[1] * u;
        const front = Math.max(0.2, Math.min(1, (1.1 - (pa.p3[2] + pb.p3[2]) * 0.5) / 2.2));
        ctx.fillStyle = isLight ? palette.brass : '#FFF8E8';
        ctx.globalAlpha = 0.75 * front;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.2 + 1.3 * front, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };
  }

  function draw(advanceSteps = 2, forceHud = false) {
    for (let r = 0; r < advanceSteps; r++) step();
    if (cam.autoSpin) {
      cam.yaw += 0.0032 + cam.velYaw;
      cam.pitch = Math.max(-1.35, Math.min(1.35, cam.pitch + cam.velPitch));
      cam.velYaw *= 0.91;
      cam.velPitch *= 0.91;
    }

    const metrics = computeSphereMetrics();
    latestMetrics = metrics;
    publishHomeState(false);
    if (advanceSteps > 0 || history.length === 0) {
      history.push(metrics.C);
      if (history.length > 120) history.shift();
    }

    if (voices && sound?.on) {
      if (!heroVisible || document.hidden) {
        for (let k = 0; k < 8; k++) voices.set(k, 220, 0);
      } else {
        for (let k = 0; k < 8; k++) {
          const idx = sampleIdx[k];
          const nbs = sites[idx].neighbors;
          let coup = 0;
          for (let m = 0; m < nbs.length; m++) {
            coup += Math.sin(th[nbs[m]] - th[idx]);
          }
          const instOmega = om[idx] + K * (4 / Math.max(1, nbs.length)) * coup;
          voices.set(k, 220 + instOmega * 38, 0.55);
        }
      }
    }

    renderEngine(metrics);

    // Throttle HUD SVG ring + sparkline DOM mutations to ~15 Hz (66 ms) unless forced by user interaction/theme
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (forceHud || now - lastHudMs >= 66) {
      lastHudMs = now;
      updateHud(metrics);
    }
  }

  const btnChaos = document.getElementById('preset-chaos');
  const btnBkt = document.getElementById('preset-bkt');
  const btnCrystal = document.getElementById('preset-unison');

  function syncPresetHighlight(val) {
    [btnChaos, btnBkt, btnCrystal].forEach((b) => b?.classList.remove('primary'));
    if (val < 0.35) btnChaos?.classList.add('primary');
    else if (val > 1.55) btnCrystal?.classList.add('primary');
    else btnBkt?.classList.add('primary');
  }

  function regimeForK(val) {
    if (val < 0.35) return 'chaos';
    if (val > 1.55) return 'crystal';
    return 'edge';
  }

  function setK(val, nudge = true, syncGlobal = true) {
    K = val;
    if (slider) slider.value = val.toFixed(2);
    if (kValEl) kValEl.textContent = val.toFixed(2);
    syncPresetHighlight(val);
    if (nudge) {
      draw(24, true);
    }
    publishHomeState(true);
    if (syncGlobal) {
      setGlobalRegime(regimeForK(val), { source: 'home3d', K: val });
    }
  }

  if (slider) {
    slider.addEventListener('input', () => setK(parseFloat(slider.value), true, true));
    slider.addEventListener('change', () => setK(parseFloat(slider.value), true, true));
  }
  btnChaos?.addEventListener('click', () => setK(0.08, true, true));
  btnBkt?.addEventListener('click', () => setK(K_EDGE, true, true));
  btnCrystal?.addEventListener('click', () => setK(3.20, true, true));
  document.getElementById('home-reseed')?.addEventListener('click', () => {
    reseed();
    draw(16, true);
  });

  // Bi-directional sync with global regime micro-pill (#ambient-regime-pill)
  document.addEventListener('coh:regime-change', (e) => {
    const d = e.detail || {};
    if (d.source === 'home3d') return;
    const targetK =
      d.regime === 'chaos'
        ? 0.08
        : d.regime === 'crystal'
        ? 2.80
        : K_EDGE;
    if (Math.abs(K - targetK) > 0.02) {
      setK(targetK, true, false);
    }
  });

  // Honor persisted global regime on load if user switched on another page
  {
    const savedRegime = getGlobalRegime();
    if (savedRegime === 'chaos') setK(0.08, true, false);
    else if (savedRegime === 'crystal') setK(2.80, true, false);
  }

  attachSafeOrbit(canvas, cam, () => draw(0, false));
  telemetryDrawer?.addEventListener('toggle', () => {
    if (telemetryDrawer.open) {
      syncSvgThemeChrome();
      updateHud(latestMetrics, true);
    }
  });

  // Note: #eq-home-capital is bridged directly to its side-by-side 32-oscillator companion in home_visuals.js
  // so live readouts in the equation drawer match the visible companion ring identically.

  document.addEventListener('themechange', () => {
    syncSvgThemeChrome();
    draw(0, true);
  });
  window.addEventListener('resize', () => {
    sizeDirty = true;
    draw(0, false);
  });

  // Ensure initial HUD paint immediately before continuous RAF starts
  draw(0, true);
  runWhenVisible(canvas, () => draw(2, false));
})();

// --- 3. Beat 3: Interactive 3D Platonic Rotation & Procrustes Snap (Observatory Palette) ---

(() => {
  const canvas = document.getElementById('canvas-home-platonic');
  if (!canvas) return;

  const W = 460;
  const H = 330;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const alignBtn = document.getElementById('platonic-align-btn');
  const scrambleBtn = document.getElementById('platonic-scramble-btn');
  const readoutEl = document.getElementById('platonic-readout');

  function matVec3(M, v) {
    return [
      M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
      M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
      M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
    ];
  }

  function invTranspose3(M) {
    const a = M[0][0], b = M[0][1], c = M[0][2];
    const d = M[1][0], e = M[1][1], f = M[1][2];
    const g = M[2][0], h = M[2][1], i = M[2][2];
    const A = e * i - f * h;
    const B = -(d * i - f * g);
    const C = d * h - e * g;
    const D = -(b * i - c * h);
    const E = a * i - c * g;
    const F = -(a * h - b * g);
    const G = b * f - c * e;
    const H = -(a * f - c * d);
    const I = a * e - b * d;
    const det = a * A + b * B + c * C;
    const s = Math.abs(det) > 1e-12 ? 1 / det : 1;
    return [
      [A * s, B * s, C * s],
      [D * s, E * s, F * s],
      [G * s, H * s, I * s],
    ];
  }

  function randomSO3() {
    const r = () => {
      const u1 = Math.max(1e-6, Math.random());
      const u2 = Math.random();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    };
    const v0 = [r(), r(), r()];
    const n0 = Math.hypot(...v0) || 1;
    const e0 = v0.map((x) => x / n0);

    let v1 = [r(), r(), r()];
    const d01 = v1[0] * e0[0] + v1[1] * e0[1] + v1[2] * e0[2];
    v1 = v1.map((x, idx) => x - d01 * e0[idx]);
    const n1 = Math.hypot(...v1) || 1;
    const e1 = v1.map((x) => x / n1);

    const e2 = [
      e0[1] * e1[2] - e0[2] * e1[1],
      e0[2] * e1[0] - e0[0] * e1[2],
      e0[0] * e1[1] - e0[1] * e1[0],
    ];
    return [
      [e0[0], e1[0], e2[0]],
      [e0[1], e1[1], e2[1]],
      [e0[2], e1[2], e2[2]],
    ];
  }

  function solveProcrustes3(ptsA, ptsB) {
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let k = 0; k < ptsA.length; k++) {
      const a = ptsA[k];
      const b = ptsB[k];
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          C[i][j] += a[i] * b[j];
        }
      }
    }
    let norm = 0;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) norm += C[i][j] * C[i][j];
    }
    const scale = Math.sqrt(norm) || 1;
    let Q = C.map((row) => row.map((v) => v / scale));
    for (let iter = 0; iter < 12; iter++) {
      const Qit = invTranspose3(Q);
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          Q[i][j] = 0.5 * (Q[i][j] + Qit[i][j]);
        }
      }
    }
    return Q;
  }

  function slerpMatrix(Q, t) {
    let M = [
      [1 - t + t * Q[0][0], t * Q[0][1], t * Q[0][2]],
      [t * Q[1][0], 1 - t + t * Q[1][1], t * Q[1][2]],
      [t * Q[2][0], t * Q[2][1], 1 - t + t * Q[2][2]],
    ];
    for (let iter = 0; iter < 6; iter++) {
      const Mit = invTranspose3(M);
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          M[i][j] = 0.5 * (M[i][j] + Mit[i][j]);
        }
      }
    }
    return M;
  }

  const ptsA = [];
  const clusters = [];
  const centers = [
    [0.82, 0.45, 0.35],
    [-0.78, 0.52, -0.35],
    [0.12, -0.84, 0.52],
  ];
  for (let c = 0; c < 3; c++) {
    const ctr = centers[c];
    for (let k = 0; k < 12; k++) {
      const ang = (k / 12) * Math.PI * 2;
      const v = [
        ctr[0] + 0.28 * Math.cos(ang),
        ctr[1] + 0.28 * Math.sin(ang),
        ctr[2] + 0.18 * Math.sin(ang * 2 + c),
      ];
      const len = Math.hypot(...v) || 1;
      ptsA.push([v[0] / len, v[1] / len, v[2] / len]);
      clusters.push(c);
    }
  }

  let ptsB = [];
  let Qstar = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  let alignFrac = 0;
  let targetFrac = 0;
  const cam = { yaw: 0.42, pitch: -0.25, dist: 3.25, focal: 340, autoSpin: true, velYaw: 0, velPitch: 0 };

  function resetFrame() {
    const R0 = randomSO3();
    ptsB = ptsA.map((a) => {
      const rot = matVec3(R0, a);
      const noisy = [
        rot[0] + (Math.random() - 0.5) * 0.055,
        rot[1] + (Math.random() - 0.5) * 0.055,
        rot[2] + (Math.random() - 0.5) * 0.055,
      ];
      const len = Math.hypot(...noisy) || 1;
      return [noisy[0] / len, noisy[1] / len, noisy[2] / len];
    });
    Qstar = solveProcrustes3(ptsA, ptsB);
    alignFrac = 0;
    targetFrac = 0;
    if (alignBtn) alignBtn.textContent = 'Snap into Alignment (Procrustes)';
  }
  resetFrame();

  function draw() {
    if (Math.abs(targetFrac - alignFrac) > 0.005) {
      alignFrac += (targetFrac - alignFrac) * 0.16;
    } else {
      alignFrac = targetFrac;
    }
    if (cam.autoSpin) {
      cam.yaw += 0.0038 + cam.velYaw;
      cam.velYaw *= 0.9;
    }

    const Qt = alignFrac <= 0.001 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : alignFrac >= 0.999 ? Qstar : slerpMatrix(Qstar, alignFrac);

    const isLight = getTheme() === 'light';
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.5;
    const cy = H * 0.52;

    // Subtle observatory aura behind sphere
    const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, 145);
    aura.addColorStop(0, isLight ? 'rgba(13, 97, 104, 0.12)' : 'rgba(100, 184, 190, 0.14)');
    aura.addColorStop(0.6, isLight ? 'rgba(139, 91, 11, 0.05)' : 'rgba(216, 166, 87, 0.06)');
    aura.addColorStop(1, isLight ? 'rgba(246, 244, 239, 0)' : 'rgba(13, 16, 20, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, 145, 0, Math.PI * 2);
    ctx.fill();

    // Reference sphere rings
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.8;
    for (const fn of [
      (t) => [Math.cos(t), 0, Math.sin(t)],
      (t) => [Math.cos(t), Math.sin(t), 0],
    ]) {
      ctx.beginPath();
      for (let s = 0; s <= 40; s++) {
        const t = (s / 40) * Math.PI * 2;
        const pp = project3(rotateVec3(fn(t), cam.yaw, cam.pitch), cam.dist, cam.focal, cx, cy);
        if (!pp) continue;
        if (s === 0) ctx.moveTo(pp[0], pp[1]);
        else ctx.lineTo(pp[0], pp[1]);
      }
      ctx.stroke();
    }

    let cosSum = 0;
    let rmsSum = 0;
    const drawList = [];

    for (let i = 0; i < ptsA.length; i++) {
      const a = ptsA[i];
      const bCur = matVec3(Qt, ptsB[i]);
      const dot = a[0] * bCur[0] + a[1] * bCur[1] + a[2] * bCur[2];
      cosSum += dot;
      const d2 =
        (a[0] - bCur[0]) ** 2 +
        (a[1] - bCur[1]) ** 2 +
        (a[2] - bCur[2]) ** 2;
      rmsSum += d2;

      const pa3 = rotateVec3(a, cam.yaw, cam.pitch);
      const pb3 = rotateVec3(bCur, cam.yaw, cam.pitch);
      const pa = project3(pa3, cam.dist, cam.focal, cx, cy);
      const pb = project3(pb3, cam.dist, cam.focal, cx, cy);
      if (pa && pb) {
        drawList.push({ depth: (pa3[2] + pb3[2]) * 0.5, pa, pb, c: clusters[i] });
      }
    }

    drawList.sort((x, y) => y.depth - x.depth);
    const clusterCols = [palette.seriesB, palette.seriesA, palette.purple];

    for (const item of drawList) {
      const col = clusterCols[item.c] || palette.accent;
      const front = Math.max(0.22, Math.min(1, (1.15 - item.depth) / 2.2));

      ctx.strokeStyle = alignFrac > 0.7 ? palette.orange : palette.textFaint;
      ctx.globalAlpha = 0.28 * front;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(item.pa[0], item.pa[1]);
      ctx.lineTo(item.pb[0], item.pb[1]);
      ctx.stroke();

      // Soft glow halo around System A node
      if (!isLight) {
        ctx.globalAlpha = 0.24 * front;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(item.pa[0], item.pa[1], 7.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // System A: luminous orb
      ctx.globalAlpha = 0.4 + 0.6 * front;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(item.pa[0], item.pa[1], 4.2, 0, Math.PI * 2);
      ctx.fill();

      // System B: crisp ring
      ctx.strokeStyle = palette.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(item.pb[0], item.pb[1], 4.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const meanCos = cosSum / ptsA.length;
    const rms = Math.sqrt(rmsSum / ptsA.length);

    ctx.fillStyle = palette.textSoft;
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Glowing orbs: Frame A · Rings: System B · Q* ∈ SO(3)', 14, 22);

    if (readoutEl) {
      readoutEl.textContent = `Mean cos = ${meanCos.toFixed(3)} · RMS gap = ${rms.toFixed(3)} (${alignFrac > 0.5 ? 'Procrustes aligned' : 'unaligned frames'})`;
    }
  }

  alignBtn?.addEventListener('click', () => {
    targetFrac = targetFrac < 0.5 ? 1 : 0;
    alignFrac = targetFrac === 1 ? Math.max(0.45, alignFrac) : Math.min(0.55, alignFrac);
    alignBtn.textContent = targetFrac === 1 ? 'Perturb Alignment' : 'Snap into Alignment (Procrustes)';
    draw();
  });

  scrambleBtn?.addEventListener('click', () => {
    resetFrame();
    draw();
  });

  attachSafeOrbit(canvas, cam, draw);
  document.addEventListener('themechange', draw);
  runWhenVisible(canvas, draw);
})();

// --- 4. Hydrate Ground-Truth Ledger & Table from data/*.json ---

(async () => {
  try {
    const [leanRes, manRes, lcRes, lmRes] = await Promise.all([
      fetch('./data/lean_foundation.json'),
      fetch('./data/e1_e7_manifold.json'),
      fetch('./data/lohecore_compression.json'),
      fetch('./data/living_mind_alpha.json'),
    ]);
    if (!leanRes.ok || !manRes.ok || !lcRes.ok || !lmRes.ok) return;
    const [lean, man, lc, lm] = await Promise.all([
      leanRes.json(),
      manRes.json(),
      lcRes.json(),
      lmRes.json(),
    ]);

    const set = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    set('stat-lean-nodes', lean.meta.proven.toLocaleString());
    set('stat-lean-sorry', String(lean.meta.sorry));
    set('stat-lean-edges', lean.meta.edge_count.toLocaleString());
    set('stat-lean-frontier', String(lean.meta.frontier_overlay_count));

    const g18PartA = lc.gate_18?.part_a_cross_tokenizer;
    const g18Top1 =
      g18PartA?.test1_heldout_chunk_id_dstar_sweep?.mid_hidden?.whitened_sqrt?.['128']?.procrustes?.top1;
    if (g18Top1 != null) {
      const n = g18PartA.n_heldout_id || 200;
      set('stat-gate18', `${Math.round(g18Top1 * n)}/${n}`);
    }

    const rowLean = document.getElementById('row-lean');
    if (rowLean) {
      const fCount = lean.meta.frontier_overlay_count || 0;
      const totalProven = lean.meta.proven + fCount;
      const shaShort = lean.meta.sha ? ` @ ${lean.meta.sha.slice(0, 9)}` : '';
      const assumedCount = Number(lean.meta.assumed || 0);
      const assumedDecls = Array.isArray(lean.meta.assumed_decls) ? lean.meta.assumed_decls : [];
      const declList = assumedDecls.length
        ? ` (${assumedDecls.map((d) => `<code>${String(d).split('.').pop()}</code>`).join(', ')})`
        : '';
      const cond = lean.meta.conditional_imports || {};
      const nodesArr = Array.isArray(lean.nodes) ? lean.nodes : [];
      const modulesArr = Array.isArray(lean.modules) ? lean.modules : [];
      const nodeBearing = modulesArr.filter((m) => Number(m.node_count || 0) > 0).length;
      const rungCount = (r) => nodesArr.filter((n) => Number(n.rung) === r).length;
      const rung3Count = rungCount(3);
      const statsBits = [
        `${lean.meta.file_count} .lean module files (${nodeBearing} node-bearing)`,
        `${lean.meta.edge_count.toLocaleString()} edges`,
        cond.proven_with_imports_metadata != null
          ? `${cond.proven_with_imports_metadata} with nonempty imports metadata (${cond.proven_conditional_union} conditional union; ${cond.proven_scope_tag} scope, ${cond.proven_model_tag} model, ${cond.proven_any_tag_union} any tag)`
          : null,
        rung3Count > 0 ? `Rung 0/1/2/3 = ${rungCount(0).toLocaleString()}/${rungCount(1)}/${rungCount(2)}/${rung3Count}` : null,
      ].filter(Boolean).join(' &middot; ');
      const assumptionClause =
        assumedCount > 0
          ? `0 custom Lean axioms &middot; <span class="nowrap">${lean.meta.sorry} <code>sorry</code></span> (${assumedCount} legacy Rung-1 def${assumedCount === 1 ? '' : 's'} tagged assumed${declList}: the active 4D/5D frontier does not derive &alpha; from BKT, but <code>K_BKT</code> remains imported by four Rung-2 Module 42/46 nodes under <code>[H-STIFF]</code>)`
          : `0 custom Lean axioms &middot; 0 declared assumptions &middot; <span class="nowrap">${lean.meta.sorry} <code>sorry</code></span>`;
      const nodesPhrase = `${lean.meta.proven.toLocaleString()} proven of ${(lean.meta.node_count ?? (lean.meta.proven + assumedCount)).toLocaleString()} registered Lean 4 nodes (theorem-kind declarations; registry-node count, not total public theorem/lemma declarations)`;
      rowLean.innerHTML = fCount > 0
        ? `${lean.meta.proven.toLocaleString()} canonical + ${fCount} frontier = ${totalProven.toLocaleString()} proven registered Lean 4 nodes &middot; ${assumptionClause} &middot; ${statsBits} (<code>${lean.meta.branch}</code>)`
        : `${nodesPhrase} &middot; ${assumptionClause} &middot; ${statsBits} (<code>project-89/Foundation ${lean.meta.branch}${shaShort}</code>)`;
    }

    const r3d = man.r3d_t1_t7;
    const rowFrontier = document.getElementById('row-frontier');
    if (rowFrontier && r3d) {
      const benchStatus = r3d.e7c_benchmark?.status || 'pending';
      const combAcc = r3d.e7c_benchmark?.arms?.i_COMB_2D_plus_R3D?.zero_nn_atc_knn10_acc;
      const benchDesc =
        benchStatus === 'available'
          ? `408-mol benchmark available${combAcc != null ? `: 2D+R3D ATC kNN-10 ${(combAcc * 100).toFixed(1)}%` : ''}, H-E7c.2 inconclusive`
          : `benchmark: ${benchStatus}`;
      rowFrontier.textContent = `Causal prefix 6.9% → 90.8%; E6 v4 24.61% vs 2.92% (online retraction 1,626.6×); E7c 34.68% vs 2.03% (79 live pairs / 395 interventions; zero-LLM 2D-physics kNN-10 baseline 62.24% on the 143-molecule no-twin test set; no matched 79-pair zero-LLM baseline; H-E7c.2 inconclusive); R3D T1–T7 passed=${r3d.all_passed} (${benchDesc})`;
    }

    const rowAlpha = document.getElementById('row-alpha');
    if (rowAlpha && lm.alpha_tiers) {
      const t1 = lm.alpha_tiers.tier1_skeleton;
      const t2 = lm.alpha_tiers.tier2_clr_endpoint;
      const t4 = lm.alpha_tiers.tier4_lce;
      rowAlpha.textContent = `R₀ = ${t1.R0.toFixed(8)}, 1/V = ${t1.inv_V.toFixed(3)}, bare BKT living endpoint 1/α = ${t2.inv_alpha_bkt} (~29 ppm / −${t2.ppm_from_codata} ppm; 137.03204 in poly Bessel) vs static ${t2.inv_alpha_static}; within-scheme LCE ${t4.inv_alpha_lce}, g-factor ${t4.g_matching_digits} digits`;
    }
  } catch (_) {
    // Static fallback text remains accurate if local file loading is unavailable
  }
})();
