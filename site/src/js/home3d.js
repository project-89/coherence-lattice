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
  K_BKT,
} from './common.js';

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
    active = true;
    lastX = e.clientX;
    lastY = e.clientY;
    cam.velYaw = 0;
    cam.velPitch = 0;
    canvas.style.cursor = 'grabbing';
    cam.autoSpin = false;
  }

  function onMouseMove(e) {
    if (!active) return;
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
    name: 'C — Coherence Capital',
    pronounce: '"coherence capital"',
    description:
      'The product of local phase agreement and global circular diversity. Peaks in the critical band where domains coordinate without collapsing into uniform sameness.',
    link: '/foundations/sections/02-capital.html',
    linkLabel: 'Built in Core Law §02 →',
  },
  Iphi: {
    name: 'I_φ — Phase Alignment',
    pronounce: '"I phase"',
    description:
      'Average cosine agreement cos(θ_j − θ_i) across neighboring bonds, clamped at 0 for disordered anti-aligned states.',
    link: '/curriculum/sections/00-phase-and-sound.html',
    linkLabel: 'Built in Phase & Sound Primer →',
  },
  rho: {
    name: 'ρ — Structural Richness (Circular Diversity)',
    pronounce: '"rho"',
    description:
      '1 − |⟨e^{iθ}⟩|, measuring how many distinct phase directions coexist across the lattice. Vanishes when every oscillator points identically.',
    link: '/foundations/sections/02-capital.html',
    linkLabel: 'Built in Core Law §02 →',
  },
  Kbkt: {
    name: 'K_BKT = 2/π — Critical Coupling',
    pronounce: '"K B-K-T"',
    description:
      'The Berezinskii–Kosterlitz–Thouless unbinding threshold separating bound vortex–antivortex order from thermal chaos on 2D lattices.',
    link: '/curriculum/bkt-transition/',
    linkLabel: 'Built in BKT Primer →',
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

function phaseRgbNorm(angle, isLight) {
  // Observatory harmonic spectrum: violet (#7c6cff) <-> cyan (#38d9ff) <-> mint (#4ee6a8) <-> gold (#f0c060)
  const t = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI);
  const stops = isLight
    ? [
        [0.35, 0.28, 0.84], // deep indigo
        [0.00, 0.47, 0.66], // deep cyan
        [0.09, 0.48, 0.34], // emerald
        [0.72, 0.46, 0.08], // warm gold
        [0.62, 0.18, 0.34], // rose
      ]
    : [
        [0.49, 0.42, 1.00], // #7c6cff harmonic violet
        [0.22, 0.85, 1.00], // #38d9ff coherence cyan
        [0.31, 0.90, 0.66], // #4ee6a8 emerald
        [0.94, 0.75, 0.38], // #f0c060 celestial gold
        [1.00, 0.56, 0.68], // warm rose-gold
      ];
  const scaled = t * stops.length;
  const idx = Math.floor(scaled) % stops.length;
  const next = (idx + 1) % stops.length;
  const f = scaled - Math.floor(scaled);
  return [
    stops[idx][0] + (stops[next][0] - stops[idx][0]) * f,
    stops[idx][1] + (stops[next][1] - stops[idx][1]) * f,
    stops[idx][2] + (stops[next][2] - stops[idx][2]) * f,
  ];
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

  // Pre-create 36 sampled phase sparks on the S^1 HUD ring for zero-allocation updates
  const RING_SAMPLES = 36;
  const ringDots = [];
  if (phaseDotsG) {
    phaseDotsG.innerHTML = '';
    for (let k = 0; k < RING_SAMPLES; k++) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '2.1');
      dot.setAttribute('fill', '#38d9ff');
      phaseDotsG.appendChild(dot);
      ringDots.push(dot);
    }
  }

  let K = slider ? parseFloat(slider.value) : K_BKT;
  let simTime = 0;
  const cam = { yaw: 0.45, pitch: -0.20, dist: 3.45, focal: 430, autoSpin: true, velYaw: 0, velPitch: 0 };

  function step() {
    const dt = 0.044;
    const noiseD = 0.34;
    const sq = Math.sqrt(2 * noiseD * dt);
    const next = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const nbs = sites[i].neighbors;
      let coup = 0;
      for (let m = 0; m < nbs.length; m++) {
        coup += Math.sin(th[nbs[m]] - th[i]);
      }
      const norm = nbs.length > 0 ? 5 / nbs.length : 1;
      // Nonlinear high-K locking gain above K=1.5 lets Crystal snap cleanly to global unison (rho -> 0)
      const kEff = K > 1.5 ? K + 1.15 * (K - 1.5) : K;
      const dth = om[i] + 1.25 * kEff * norm * coup;
      next[i] = th[i] + dth * dt + (Math.random() - 0.5) * 2 * sq;
    }
    th = next;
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

  const sound = controlsEl ? makeSoundToggle(controlsEl, { label: '8 Voices', id: 'home-sound' }) : null;
  const voices = sound ? makeVoices(sound, 8, { freq: 220 }) : null;
  const sampleIdx = [6, 24, 42, 60, 78, 96, 114, 132];

  function updateHud(metrics) {
    let regime = 'Living Critical Edge';
    let dotColor = palette.blue;
    if (K < 0.35) {
      regime = 'Disordered Chaos (I_φ → 0)';
      dotColor = palette.purple;
    } else if (K > 1.55) {
      regime = 'Frozen Crystal / Unison (ρ → 0)';
      dotColor = palette.gold;
    }

    if (regimeLabelEl) regimeLabelEl.textContent = regime;
    if (regimeDotEl) {
      regimeDotEl.style.background = dotColor;
      regimeDotEl.style.boxShadow = `0 0 10px ${dotColor}`;
    }

    if (sparkLineEl && sparkAreaEl && history.length > 0) {
      const W = 132;
      const H = 28;
      const pts = [];
      const nPts = history.length;
      for (let i = 0; i < nPts; i++) {
        const x = nPts === 1 ? W : (i / (nPts - 1)) * W;
        const val = Math.max(0, Math.min(0.65, history[i] || 0));
        const y = H - 2 - (val / 0.65) * (H - 5);
        pts.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      const lineD = nPts === 1 ? `M 0 ${pts[0].split(' ')[1]} L ${W} ${pts[0].split(' ')[1]}` : `M ${pts.join(' L ')}`;
      const areaD = `${lineD} L ${W} ${H} L 0 ${H} Z`;
      sparkLineEl.setAttribute('d', lineD);
      sparkLineEl.setAttribute('stroke', dotColor);
      sparkAreaEl.setAttribute('d', areaD);
      sparkAreaEl.setAttribute('fill', K > 1.55 ? 'rgba(240, 192, 96, 0.16)' : K < 0.35 ? 'rgba(124, 108, 255, 0.16)' : 'rgba(56, 217, 255, 0.16)');
    }

    // Update S^1 Phase Circle dots + global unison vector R
    const isLight = getTheme() === 'light';
    if (ringDots.length === RING_SAMPLES) {
      for (let k = 0; k < RING_SAMPLES; k++) {
        const idx = Math.floor((k * N) / RING_SAMPLES);
        const a = th[idx];
        const x = 29 + Math.cos(a) * 22;
        const y = 29 + Math.sin(a) * 22;
        const rgb = phaseRgbNorm(a, isLight);
        ringDots[k].setAttribute('cx', x.toFixed(1));
        ringDots[k].setAttribute('cy', y.toFixed(1));
        ringDots[k].setAttribute('fill', `rgb(${Math.round(rgb[0] * 255)}, ${Math.round(rgb[1] * 255)}, ${Math.round(rgb[2] * 255)})`);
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

    // Update 3 slim glowing metric bars (Alignment, Diversity, Coherence Capital)
    if (barIEl) barIEl.style.width = `${Math.round(Math.max(0, Math.min(1, metrics.Ipos)) * 100)}%`;
    if (barRhoEl) barRhoEl.style.width = `${Math.round(Math.max(0, Math.min(1, metrics.rho)) * 100)}%`;
    if (barCEl) barCEl.style.width = `${Math.round(Math.max(0, Math.min(1, metrics.C / 0.65)) * 100)}%`;
    if (valIEl) valIEl.textContent = metrics.Ipos.toFixed(2);
    if (valRhoEl) valRhoEl.textContent = metrics.rho.toFixed(2);
    if (valCEl) valCEl.textContent = metrics.C.toFixed(2);

    if (readoutEl) {
      readoutEl.textContent = `K = ${K.toFixed(3)} · I_φ = ${metrics.Ipos.toFixed(3)} · ρ = ${metrics.rho.toFixed(3)} · C = ${metrics.C.toFixed(3)}`;
    }
  }

  function syncCanvasResolution() {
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
    return { cssW, cssH, dpr, w: canvas.width, h: canvas.height };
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
          float f = 1.68;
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
            float a = v_color.a * (0.28 + 0.72 * v_front);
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
            float baseSz = (13.0 + 13.0 * v_front + 6.0 * a_energy) * u_dpr;
            gl_PointSize = clamp(baseSz * (2.7 / max(0.8, z)), 4.5 * u_dpr, 36.0 * u_dpr);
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
            // Vivid saturated phase core + controlled luminous aura (never washes out to flat white)
            float core = exp(-r2 * (u_light > 0.5 ? 9.0 : 12.0));
            float spark = exp(-r2 * 36.0);
            float halo = exp(-r2 * (u_light > 0.5 ? 3.5 : 2.9)) * (u_light > 0.5 ? 0.16 : 0.36 + 0.20 * v_energy);
            vec3 hot = u_light > 0.5
              ? mix(v_color, v_color * 0.62, core * 0.40)
              : mix(v_color, vec3(1.0, 0.99, 0.96), spark * 0.42);
            float depthFade = 0.18 + 0.82 * pow(v_front, 1.35);
            float alpha = clamp((core * 0.95 + halo) * depthFade, 0.0, 0.98);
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

      // Dynamic buffers for coherent-continent geodesic mesh, lines & orbs
      const triVertCount = triangles.length * 3;
      const triPosArr = new Float32Array(triVertCount * 3);
      const triColArr = new Float32Array(triVertCount * 4);
      const triPosBuf = gl.createBuffer();
      const triColBuf = gl.createBuffer();

      const ringSegs = 64;
      const totalLineVerts = 3 * ringSegs * 2 + edges.length * 2 + N * 2;
      const linePosArr = new Float32Array(totalLineVerts * 3);
      const lineColArr = new Float32Array(totalLineVerts * 4);
      const linePosBuf = gl.createBuffer();
      const lineColBuf = gl.createBuffer();

      const orbPosArr = new Float32Array(N * 3);
      const orbColArr = new Float32Array(N * 3);
      const orbEnergyArr = new Float32Array(N);
      const orbPosBuf = gl.createBuffer();
      const orbColBuf = gl.createBuffer();
      const orbEnergyBuf = gl.createBuffer();

      const dispPos = new Array(N);
      for (let i = 0; i < N; i++) dispPos[i] = [0, 0, 0];

      renderEngine = (metrics) => {
        const { cssW, dpr, w, h } = syncCanvasResolution();
        const aspect = w / Math.max(1, h);
        const isLight = getTheme() === 'light';
        const offset = cssW >= 960 ? [0.32, 0.21] : [0.0, 0.08];

        gl.viewport(0, 0, w, h);
        if (isLight) {
          gl.clearColor(0.957, 0.965, 0.984, 1.0); // #f4f6fb
        } else {
          gl.clearColor(0.020, 0.024, 0.043, 1.0); // #05060b
        }
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, isLight ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);

        // 1. Starfield
        gl.useProgram(starProg);
        gl.uniform1f(gl.getUniformLocation(starProg, 'u_yaw'), cam.yaw);
        gl.uniform1f(gl.getUniformLocation(starProg, 'u_pitch'), cam.pitch);
        gl.uniform1f(gl.getUniformLocation(starProg, 'u_aspect'), aspect);
        gl.uniform1f(gl.getUniformLocation(starProg, 'u_dpr'), dpr);
        gl.uniform1f(gl.getUniformLocation(starProg, 'u_time'), simTime);
        gl.uniform1f(gl.getUniformLocation(starProg, 'u_light'), isLight ? 1.0 : 0.0);

        const sPosLoc = gl.getAttribLocation(starProg, 'a_pos');
        gl.bindBuffer(gl.ARRAY_BUFFER, starPosBuf);
        gl.enableVertexAttribArray(sPosLoc);
        gl.vertexAttribPointer(sPosLoc, 3, gl.FLOAT, false, 0, 0);

        const sColLoc = gl.getAttribLocation(starProg, 'a_color');
        gl.bindBuffer(gl.ARRAY_BUFFER, starColBuf);
        gl.enableVertexAttribArray(sColLoc);
        gl.vertexAttribPointer(sColLoc, 3, gl.FLOAT, false, 0, 0);

        const sSzLoc = gl.getAttribLocation(starProg, 'a_size');
        gl.bindBuffer(gl.ARRAY_BUFFER, starSizeBuf);
        gl.enableVertexAttribArray(sSzLoc);
        gl.vertexAttribPointer(sSzLoc, 1, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.POINTS, 0, STAR_COUNT);

        // 2. Fresnel Atmospheric Rim Halo — tracks live regime & coherence capital C
        gl.useProgram(haloProg);
        let rimColor = [0.22, 0.85, 1.0]; // cyan living edge
        let rimAlpha = isLight ? 0.08 : 0.24 + metrics.C * 0.58;
        if (K < 0.35) {
          rimColor = [0.49, 0.42, 1.0]; // violet disordered haze
          rimAlpha = isLight ? 0.05 : 0.16;
        } else if (K > 1.55) {
          rimColor = [0.96, 0.78, 0.42]; // rigid celestial gold cage
          rimAlpha = isLight ? 0.10 : 0.38;
        }
        gl.uniform1f(gl.getUniformLocation(haloProg, 'u_yaw'), cam.yaw);
        gl.uniform1f(gl.getUniformLocation(haloProg, 'u_pitch'), cam.pitch);
        gl.uniform1f(gl.getUniformLocation(haloProg, 'u_dist'), cam.dist);
        gl.uniform1f(gl.getUniformLocation(haloProg, 'u_aspect'), aspect);
        gl.uniform2f(gl.getUniformLocation(haloProg, 'u_offset'), offset[0], offset[1]);
        gl.uniform3f(gl.getUniformLocation(haloProg, 'u_rimColor'), rimColor[0], rimColor[1], rimColor[2]);
        gl.uniform1f(gl.getUniformLocation(haloProg, 'u_rimAlpha'), rimAlpha);

        const hPosLoc = gl.getAttribLocation(haloProg, 'a_pos');
        gl.bindBuffer(gl.ARRAY_BUFFER, haloBuf);
        gl.enableVertexAttribArray(hPosLoc);
        gl.vertexAttribPointer(hPosLoc, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, haloVertCount);

        // Precompute local neighbor alignment & physically sculpted radial wave positions
        const localEnergy = new Float32Array(N);
        const uniformPulse = 0.03 * (1 - metrics.rho) * Math.sin(metrics.meanAngle);
        for (let i = 0; i < N; i++) {
          const nbs = sites[i].neighbors;
          let sum = 0;
          for (let m = 0; m < nbs.length; m++) {
            sum += Math.cos(th[nbs[m]] - th[i]);
          }
          const loc = Math.max(0, nbs.length ? sum / nbs.length : 0);
          localEnergy[i] = loc;

          // Physical radial sculpting:
          // - Chaos (low loc): fragmented incoherent thermal scatter
          // - Living Edge (high loc & high rho): bold travelling harmonic wave continents
          // - Crystal (high loc & low rho): waves flatten to rigid synchronous breathing shell
          const chaosScatter = (1 - loc) * 0.085 * Math.sin(th[i] * 2.0 + i * 1.7);
          const livingWave = loc * metrics.rho * 0.135 * Math.sin(th[i]);
          const rScale = 1.0 + chaosScatter + livingWave + uniformPulse;
          const p = sites[i].pos;
          dispPos[i][0] = p[0] * rScale;
          dispPos[i][1] = p[1] * rScale;
          dispPos[i][2] = p[2] * rScale;
        }

        // 2b. Luminous Coherent-Continent Geodesic Facets
        // Transparent dark void in Chaos -> vivid glowing phase continents at Living Edge -> rigid uniform golden crystal in Crystal
        const crystalLock = Math.max(0, Math.min(1, (0.22 - metrics.rho) / 0.18));
        let tv = 0;
        for (let t = 0; t < triangles.length; t++) {
          const [a, b, c] = triangles[t];
          const coh = (Math.cos(th[a] - th[b]) + Math.cos(th[b] - th[c]) + Math.cos(th[c] - th[a])) / 3;
          let alpha = 0.0;
          let r = 0.22, g = 0.85, bCol = 1.0;
          if (coh > 0.42) {
            const s = Math.pow((coh - 0.42) / 0.58, 1.5);
            const avgPh = Math.atan2(
              Math.sin(th[a]) + Math.sin(th[b]) + Math.sin(th[c]),
              Math.cos(th[a]) + Math.cos(th[b]) + Math.cos(th[c])
            );
            const rgb = phaseRgbNorm(avgPh, isLight);
            r = rgb[0] * (1 - crystalLock * 0.72) + (isLight ? 0.76 : 0.96) * (crystalLock * 0.72);
            g = rgb[1] * (1 - crystalLock * 0.72) + (isLight ? 0.50 : 0.76) * (crystalLock * 0.72);
            bCol = rgb[2] * (1 - crystalLock * 0.72) + (isLight ? 0.10 : 0.34) * (crystalLock * 0.72);
            alpha = s * (isLight ? 0.16 : 0.14 + 0.08 * crystalLock);
          }
          const pts = [dispPos[a], dispPos[b], dispPos[c]];
          for (let k = 0; k < 3; k++) {
            const pIdx = tv * 3;
            const cIdx = tv * 4;
            triPosArr[pIdx] = pts[k][0]; triPosArr[pIdx + 1] = pts[k][1]; triPosArr[pIdx + 2] = pts[k][2];
            triColArr[cIdx] = r; triColArr[cIdx + 1] = g; triColArr[cIdx + 2] = bCol; triColArr[cIdx + 3] = alpha;
            tv++;
          }
        }
        gl.useProgram(lineProg);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_yaw'), cam.yaw);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_pitch'), cam.pitch);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_dist'), cam.dist);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_aspect'), aspect);
        gl.uniform2f(gl.getUniformLocation(lineProg, 'u_offset'), offset[0], offset[1]);
        const tPosLoc = gl.getAttribLocation(lineProg, 'a_pos');
        gl.bindBuffer(gl.ARRAY_BUFFER, triPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, triPosArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(tPosLoc);
        gl.vertexAttribPointer(tPosLoc, 3, gl.FLOAT, false, 0, 0);
        const tColLoc = gl.getAttribLocation(lineProg, 'a_color');
        gl.bindBuffer(gl.ARRAY_BUFFER, triColBuf);
        gl.bufferData(gl.ARRAY_BUFFER, triColArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(tColLoc);
        gl.vertexAttribPointer(tColLoc, 4, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, tv);

        // 3. Populate Lines (Reference rings + Phase-Colored Coherent Domain Filaments + Bold Tangent Phase Needles)
        let lv = 0;
        const pushLine = (p0, p1, r, g, b, a) => {
          const pIdx = lv * 3;
          const cIdx = lv * 4;
          linePosArr[pIdx] = p0[0]; linePosArr[pIdx + 1] = p0[1]; linePosArr[pIdx + 2] = p0[2];
          linePosArr[pIdx + 3] = p1[0]; linePosArr[pIdx + 4] = p1[1]; linePosArr[pIdx + 5] = p1[2];
          lineColArr[cIdx] = r; lineColArr[cIdx + 1] = g; lineColArr[cIdx + 2] = b; lineColArr[cIdx + 3] = a;
          lineColArr[cIdx + 4] = r; lineColArr[cIdx + 5] = g; lineColArr[cIdx + 6] = b; lineColArr[cIdx + 7] = a;
          lv += 2;
        };

        const ringCol = isLight ? [0.22, 0.30, 0.45, 0.11] : [0.55, 0.65, 0.85, 0.09];
        const ringFns = [
          (t) => [Math.cos(t), 0, Math.sin(t)],
          (t) => [Math.cos(t), Math.sin(t), 0],
          (t) => [0, Math.cos(t), Math.sin(t)],
        ];
        for (const fn of ringFns) {
          for (let s = 0; s < ringSegs; s++) {
            const t0 = (s / ringSegs) * Math.PI * 2;
            const t1 = ((s + 1) / ringSegs) * Math.PI * 2;
            pushLine(fn(t0), fn(t1), ringCol[0], ringCol[1], ringCol[2], ringCol[3]);
          }
        }

        // Filaments break dark in Chaos, glow as vivid phase-colored domain bridges at Living Edge,
        // and lock into a rigid uniform monolithic crystal cage in Crystal.
        for (let e = 0; e < edges.length; e++) {
          const [a, b] = edges[e];
          const agree = Math.cos(th[b] - th[a]); // [-1, 1]
          let r, g, bCol, alpha;
          if (agree < 0.45) {
            // Broken/frustrated bond across chaos or domain wall — vanishes so Chaos feels truly disconnected
            r = isLight ? 0.38 : 0.49;
            g = isLight ? 0.30 : 0.42;
            bCol = isLight ? 0.78 : 1.00;
            alpha = isLight ? 0.025 : 0.018;
          } else {
            // Coherent bridge colored by the pair's shared phase angle (making coherent continents unmistakable!)
            const strength = Math.pow((agree - 0.45) / 0.55, 1.35);
            const midPhase = Math.atan2(Math.sin(th[a]) + Math.sin(th[b]), Math.cos(th[a]) + Math.cos(th[b]));
            const rgb = phaseRgbNorm(midPhase, isLight);
            // In rigid unison (rho -> 0), lock uniformly into blazing celestial gold crystal cage
            const crystalMix = crystalLock * 0.78;
            r = rgb[0] * (1 - crystalMix) + (isLight ? 0.74 : 0.98) * crystalMix;
            g = rgb[1] * (1 - crystalMix) + (isLight ? 0.48 : 0.78) * crystalMix;
            bCol = rgb[2] * (1 - crystalMix) + (isLight ? 0.08 : 0.36) * crystalMix;
            alpha = (isLight ? 0.14 : 0.16) + strength * (isLight ? 0.68 : 0.74);
          }
          pushLine(dispPos[a], dispPos[b], r, g, bCol, alpha);
        }

        // Crisp, bold 3D tangent phase compass needles (clearly visible outside orb cores!)
        for (let i = 0; i < N; i++) {
          const s = sites[i];
          const dp = dispPos[i];
          const ph = th[i];
          const c = Math.cos(ph);
          const sn = Math.sin(ph);
          const needleLen = 0.20;
          const tip = [
            dp[0] + needleLen * (c * s.u[0] + sn * s.v[0]),
            dp[1] + needleLen * (c * s.u[1] + sn * s.v[1]),
            dp[2] + needleLen * (c * s.u[2] + sn * s.v[2]),
          ];
          const rawRgb = phaseRgbNorm(ph, isLight);
          const rgb = [
            rawRgb[0] * (1 - crystalLock * 0.75) + (isLight ? 0.74 : 0.98) * (crystalLock * 0.75),
            rawRgb[1] * (1 - crystalLock * 0.75) + (isLight ? 0.48 : 0.78) * (crystalLock * 0.75),
            rawRgb[2] * (1 - crystalLock * 0.75) + (isLight ? 0.08 : 0.36) * (crystalLock * 0.75),
          ];
          const nr = isLight ? rgb[0] * 0.85 : Math.min(1, rgb[0] * 0.82 + 0.20);
          const ng = isLight ? rgb[1] * 0.85 : Math.min(1, rgb[1] * 0.82 + 0.20);
          const nb = isLight ? rgb[2] * 0.85 : Math.min(1, rgb[2] * 0.82 + 0.20);
          pushLine(dp, tip, nr, ng, nb, isLight ? 0.88 : 0.92);

          orbPosArr[i * 3] = dp[0];
          orbPosArr[i * 3 + 1] = dp[1];
          orbPosArr[i * 3 + 2] = dp[2];
          orbColArr[i * 3] = rgb[0];
          orbColArr[i * 3 + 1] = rgb[1];
          orbColArr[i * 3 + 2] = rgb[2];
          orbEnergyArr[i] = localEnergy[i];
        }

        gl.useProgram(lineProg);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_yaw'), cam.yaw);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_pitch'), cam.pitch);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_dist'), cam.dist);
        gl.uniform1f(gl.getUniformLocation(lineProg, 'u_aspect'), aspect);
        gl.uniform2f(gl.getUniformLocation(lineProg, 'u_offset'), offset[0], offset[1]);

        const lPosLoc = gl.getAttribLocation(lineProg, 'a_pos');
        gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, linePosArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lPosLoc);
        gl.vertexAttribPointer(lPosLoc, 3, gl.FLOAT, false, 0, 0);

        const lColLoc = gl.getAttribLocation(lineProg, 'a_color');
        gl.bindBuffer(gl.ARRAY_BUFFER, lineColBuf);
        gl.bufferData(gl.ARRAY_BUFFER, lineColArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(lColLoc);
        gl.vertexAttribPointer(lColLoc, 4, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.LINES, 0, lv);

        // 4. Saturated Luminous Phase Orbs (standard alpha blend preserves vivid phase hues without whitewash)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(orbProg);
        gl.uniform1f(gl.getUniformLocation(orbProg, 'u_yaw'), cam.yaw);
        gl.uniform1f(gl.getUniformLocation(orbProg, 'u_pitch'), cam.pitch);
        gl.uniform1f(gl.getUniformLocation(orbProg, 'u_dist'), cam.dist);
        gl.uniform1f(gl.getUniformLocation(orbProg, 'u_aspect'), aspect);
        gl.uniform2f(gl.getUniformLocation(orbProg, 'u_offset'), offset[0], offset[1]);
        gl.uniform1f(gl.getUniformLocation(orbProg, 'u_dpr'), dpr);
        gl.uniform1f(gl.getUniformLocation(orbProg, 'u_light'), isLight ? 1.0 : 0.0);

        const oPosLoc = gl.getAttribLocation(orbProg, 'a_pos');
        gl.bindBuffer(gl.ARRAY_BUFFER, orbPosBuf);
        gl.bufferData(gl.ARRAY_BUFFER, orbPosArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(oPosLoc);
        gl.vertexAttribPointer(oPosLoc, 3, gl.FLOAT, false, 0, 0);

        const oColLoc = gl.getAttribLocation(orbProg, 'a_color');
        gl.bindBuffer(gl.ARRAY_BUFFER, orbColBuf);
        gl.bufferData(gl.ARRAY_BUFFER, orbColArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(oColLoc);
        gl.vertexAttribPointer(oColLoc, 3, gl.FLOAT, false, 0, 0);

        const oEnLoc = gl.getAttribLocation(orbProg, 'a_energy');
        gl.bindBuffer(gl.ARRAY_BUFFER, orbEnergyBuf);
        gl.bufferData(gl.ARRAY_BUFFER, orbEnergyArr, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(oEnLoc);
        gl.vertexAttribPointer(oEnLoc, 1, gl.FLOAT, false, 0, 0);

        gl.drawArrays(gl.POINTS, 0, N);
        gl.flush();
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
      ctx.fillStyle = isLight ? '#f4f6fb' : '#05060b';
      ctx.fillRect(0, 0, cssW, cssH);

      if (!isLight) {
        for (const st of stars2d) {
          ctx.fillStyle = `rgba(${st.tint}, ${(0.25 + 0.35 * Math.sin(simTime + st.x * 9)).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(st.x * cssW, st.y * cssH, st.s, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const cx = cssW >= 960 ? cssW * 0.665 : cssW * 0.5;
      const cy = cssW >= 960 ? cssH * 0.415 : cssH * 0.47;
      const focal = Math.min(cssW, cssH) * 0.9;

      const aura = ctx.createRadialGradient(cx, cy, 20, cx, cy, focal * 0.52);
      aura.addColorStop(0, isLight ? 'rgba(0, 119, 168, 0.14)' : `rgba(56, 217, 255, ${(0.12 + metrics.C * 0.38).toFixed(3)})`);
      aura.addColorStop(0.55, isLight ? 'rgba(184, 118, 20, 0.06)' : 'rgba(240, 192, 96, 0.09)');
      aura.addColorStop(1, 'rgba(5, 6, 11, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, focal * 0.52, 0, Math.PI * 2);
      ctx.fill();

      // Subtle reference rings
      ctx.strokeStyle = isLight ? 'rgba(16, 21, 34, 0.10)' : 'rgba(154, 164, 184, 0.11)';
      ctx.lineWidth = 0.85;
      for (const fn of [(t) => [Math.cos(t), 0, Math.sin(t)], (t) => [Math.cos(t), Math.sin(t), 0]]) {
        ctx.beginPath();
        for (let s = 0; s <= 48; s++) {
          const t = (s / 48) * Math.PI * 2;
          const pp = project3(rotateVec3(fn(t), cam.yaw, cam.pitch), cam.dist, focal, cx, cy);
          if (!pp) continue;
          if (s === 0) ctx.moveTo(pp[0], pp[1]);
          else ctx.lineTo(pp[0], pp[1]);
        }
        ctx.stroke();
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
        const pp = project3(p3, cam.dist, focal, cx, cy);
        const ph = th[i];
        const tipW = [
          dp[0] + 0.195 * (Math.cos(ph) * s.u[0] + Math.sin(ph) * s.v[0]),
          dp[1] + 0.195 * (Math.cos(ph) * s.u[1] + Math.sin(ph) * s.v[1]),
          dp[2] + 0.195 * (Math.cos(ph) * s.u[2] + Math.sin(ph) * s.v[2]),
        ];
        const tipP = project3(rotateVec3(tipW, cam.yaw, cam.pitch), cam.dist, focal, cx, cy);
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
          const alpha = (0.14 + 0.68 * strength) * front;
          ctx.strokeStyle = `rgba(${Math.round(rgb[0] * 255)}, ${Math.round(rgb[1] * 255)}, ${Math.round(rgb[2] * 255)}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.8 + 1.6 * strength * front;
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
      ctx.restore();
    };
  }

  function draw(advanceSteps = 2) {
    for (let r = 0; r < advanceSteps; r++) step();
    if (cam.autoSpin) {
      cam.yaw += 0.0032 + cam.velYaw;
      cam.pitch = Math.max(-1.35, Math.min(1.35, cam.pitch + cam.velPitch));
      cam.velYaw *= 0.91;
      cam.velPitch *= 0.91;
    }

    const metrics = computeSphereMetrics();
    history.push(metrics.C);
    if (history.length > 120) history.shift();

    if (voices) {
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

    renderEngine(metrics);
    updateHud(metrics);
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

  function setK(val, nudge = true) {
    K = val;
    if (slider) slider.value = val.toFixed(2);
    if (kValEl) kValEl.textContent = val.toFixed(2);
    syncPresetHighlight(val);
    if (nudge) {
      draw(24);
    }
  }

  if (slider) {
    slider.addEventListener('input', () => setK(parseFloat(slider.value), true));
    slider.addEventListener('change', () => setK(parseFloat(slider.value), true));
  }
  btnChaos?.addEventListener('click', () => setK(0.06, true));
  btnBkt?.addEventListener('click', () => setK(K_BKT, true));
  btnCrystal?.addEventListener('click', () => setK(3.20, true));
  document.getElementById('home-reseed')?.addEventListener('click', () => {
    reseed();
    draw(16);
  });

  attachSafeOrbit(canvas, cam, () => draw(0));
  document.addEventListener('themechange', () => draw(0));
  window.addEventListener('resize', () => draw(0));

  runWhenVisible(canvas, () => draw(2));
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

    // Subtle cosmic aura behind sphere
    const aura = ctx.createRadialGradient(cx, cy, 18, cx, cy, 145);
    aura.addColorStop(0, isLight ? 'rgba(0, 119, 168, 0.10)' : 'rgba(56, 217, 255, 0.14)');
    aura.addColorStop(0.6, isLight ? 'rgba(184, 118, 20, 0.04)' : 'rgba(240, 192, 96, 0.06)');
    aura.addColorStop(1, 'rgba(5, 6, 11, 0)');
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
    const clusterCols = [palette.blue, palette.orange, palette.purple];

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

    set('stat-lean-nodes', lean.meta.node_count.toLocaleString());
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
      rowLean.innerHTML = fCount > 0
        ? `${lean.meta.proven.toLocaleString()} canonical proven + ${fCount} frontier = ${totalProven.toLocaleString()} proven / ${lean.meta.assumed} assumed / ${lean.meta.sorry} <code>sorry</code> across ${lean.meta.file_count} modules (<code>${lean.meta.branch}</code>)`
        : `${lean.meta.proven.toLocaleString()} unified proven / ${lean.meta.assumed} assumed / ${lean.meta.sorry} <code>sorry</code> across ${lean.meta.file_count} files &amp; ${lean.meta.edge_count.toLocaleString()} edges (<code>project-89/Foundation ${lean.meta.branch}${shaShort}</code>)`;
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
      rowFrontier.textContent = `Causal prefix 6.9% → 90.8%; E6 v4 24.61% vs 2.92% (online retraction 1,626.6×); E7c 34.68% vs 2.03%; R3D T1–T7 passed=${r3d.all_passed} (${benchDesc})`;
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
