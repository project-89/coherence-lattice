/**
 * ambient_lattice.js — Site-Wide Living Background Lattice with Local CLR Bond Memories
 *
 * Lightweight viewport-adaptive triangular/hexagonal coupled-oscillator lattice (< 1 ms/frame):
 *   - Pointer movement injects a local phase wave & strengthens neighbor couplings K_ij (CLR memory).
 *   - Chaos:   loose drifting embers; cursor leaves gentle dissolving ripples.
 *   - Edge:    carves lingering luminous memory trails (~14s relaxation) curling into local swirls & vortices.
 *   - Crystal: cursor waves crystallize into shimmering translucent hexagonal/diamond facets.
 *
 * Syncs bi-directionally with getGlobalRegime()/setGlobalRegime() & #ambient-regime-pill.
 * Honors prefers-reduced-motion, pauses cleanly on document.hidden, and uses whisper-subtle
 * dual-theme alpha so foreground typography maintains 100% WCAG 2.1 AA contrast.
 */

import {
  palette,
  getTheme,
  getGlobalRegime,
  setGlobalRegime,
  phaseRgb,
  redrawOnTheme,
} from './common.js';

let _booted = false;

export function initAmbientLattice() {
  if (_booted || typeof document === 'undefined' || typeof window === 'undefined') return;
  const path = window.location?.pathname || '';
  if (path.includes('/labs/') || document.body?.dataset?.noAmbient === '1') return;
  if (document.getElementById('ambient-lattice-bg')) return;
  _booted = true;

  // --- 1. Inject background canvas & serene bottom-right regime micro-pill ---
  const canvas = document.createElement('canvas');
  canvas.id = 'ambient-lattice-bg';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const pill = document.createElement('div');
  pill.id = 'ambient-regime-pill';
  pill.className = 'ambient-regime-pill';
  pill.setAttribute('role', 'group');
  pill.setAttribute('aria-label', 'Living background lattice regime');
  pill.innerHTML = `
    <button type="button" class="ambient-trigger" data-ambient-toggle aria-expanded="false" aria-label="Background lattice controls: Living Edge" title="Background lattice controls (Chaos \u00b7 Living Edge \u00b7 Crystal) \u2014 active: Living Edge">
      <span class="ambient-trigger-dot" aria-hidden="true"></span>
      <span class="ambient-trigger-icon" aria-hidden="true">&#9672;</span>
    </button>
    <div class="ambient-panel">
      <button type="button" class="ambient-mode-btn" data-regime="chaos" aria-pressed="false">Chaos</button>
      <button type="button" class="ambient-mode-btn" data-regime="edge" aria-pressed="true">Living Edge</button>
      <button type="button" class="ambient-mode-btn" data-regime="crystal" aria-pressed="false">Crystal</button>
      <span class="ambient-sep" aria-hidden="true"></span>
      <span class="ambient-mem" id="ambient-memory-chip" title="The background lattice keeps faint traces of where you've moved your pointer.">
        <span class="ambient-mem-dot" aria-hidden="true"></span>Remembers
      </span>
      <span class="ambient-sep" aria-hidden="true"></span>
      <button type="button" class="ambient-pause-btn" data-ambient-pause aria-pressed="false" aria-label="Pause background lattice" title="Pause / resume background lattice">&#10074;&#10074;</button>
    </div>
  `;
  document.body.appendChild(pill);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const toggleBtn = pill.querySelector('[data-ambient-toggle]');
  const triggerDot = pill.querySelector('.ambient-trigger-dot');
  const modeButtons = [...pill.querySelectorAll('.ambient-mode-btn[data-regime]')];
  const memChip = pill.querySelector('#ambient-memory-chip');
  const pauseBtn = pill.querySelector('[data-ambient-pause]');

  const AMBIENT_PAUSED_KEY = 'coh-ambient-paused';
  const readSavedPaused = () => {
    try {
      const raw = localStorage.getItem(AMBIENT_PAUSED_KEY);
      if (raw === '1') return true;
      if (raw === '0') return false;
    } catch (_) {}
    return null;
  };
  const writeSavedPaused = (val) => {
    try {
      localStorage.setItem(AMBIENT_PAUSED_KEY, val ? '1' : '0');
    } catch (_) {}
  };

  const isHomePage = () => {
    if (document.body?.classList?.contains('landing-page')) return true;
    if (document.getElementById('canvas-home-lattice')) return true;
    const p = window.location?.pathname || '';
    return p === '/' || p === '/index.html';
  };

  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let regime = getGlobalRegime();
  const savedPaused = readSavedPaused();
  let paused = savedPaused !== null ? savedPaused : reducedMotion;
  let rafId = null;
  let simTime = 0;

  // Cached reading-column mask bounds for interior pages (zero per-frame DOM reads!)
  let readingCol = { active: false, left: 0, right: 0, feather: 96 };
  function measureReadingColumn() {
    if (isHomePage()) {
      readingCol = { active: false, left: 0, right: 0, feather: 96 };
      return;
    }
    const target = document.querySelector('.page') || document.querySelector('.main-wrap');
    if (target) {
      const rect = target.getBoundingClientRect();
      if (rect.width >= 200) {
        readingCol = {
          active: true,
          left: Math.max(0, rect.left),
          right: Math.min(vw, rect.right),
          feather: vw < 680 ? 36 : 96,
        };
        return;
      }
    }
    const half = Math.min(vw * 0.44, 420);
    readingCol = {
      active: true,
      left: Math.max(0, vw * 0.5 - half),
      right: Math.min(vw, vw * 0.5 + half),
      feather: vw < 680 ? 36 : 96,
    };
  }

  // --- 2. Viewport-adaptive triangular/hexagonal lattice state ---
  let vw = window.innerWidth || 1280;
  let vh = window.innerHeight || 800;
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let cols = 20;
  let rows = 13;
  let dx = 72;
  let dy = 62;
  let N = 0;

  let baseX = new Float32Array(0);
  let baseY = new Float32Array(0);
  let posX = new Float32Array(0);
  let posY = new Float32Array(0);
  let th = new Float32Array(0);
  let thNext = new Float32Array(0);
  let om = new Float32Array(0);
  let excite = new Float32Array(0);
  let swirl = new Float32Array(0);

  let edgeA = new Int32Array(0);
  let edgeB = new Int32Array(0);
  let edgeMem = new Float32Array(0);
  let edgeCount = 0;

  let triA = new Int32Array(0);
  let triB = new Int32Array(0);
  let triC = new Int32Array(0);
  let triCount = 0;

  let adjOffset = new Int32Array(0);
  let adjNb = new Int32Array(0);
  let adjEdge = new Int32Array(0);

  function buildLattice() {
    vw = Math.max(320, window.innerWidth || 1280);
    vh = Math.max(420, window.innerHeight || 800);
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);

    // Keep total site count light (~160 mobile, ~280-330 desktop) -> < 1 ms/frame
    cols = Math.max(10, Math.min(23, Math.round(vw / 68) + 2));
    rows = Math.max(9, Math.min(15, Math.round(vh / 64) + 2));
    dx = vw / (cols - 2);
    dy = vh / (rows - 2);
    N = cols * rows;

    baseX = new Float32Array(N);
    baseY = new Float32Array(N);
    posX = new Float32Array(N);
    posY = new Float32Array(N);
    th = new Float32Array(N);
    thNext = new Float32Array(N);
    om = new Float32Array(N);
    excite = new Float32Array(N);
    swirl = new Float32Array(N);

    for (let r = 0; r < rows; r++) {
      const xShift = (r % 2) * (dx * 0.5) - dx * 0.75;
      const yPos = (r - 0.5) * dy;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const xPos = c * dx + xShift;
        baseX[i] = xPos;
        baseY[i] = yPos;
        posX[i] = xPos;
        posY[i] = yPos;
        const nx = xPos / vw;
        const ny = yPos / vh;
        th[i] = (nx * 3.4 + ny * 2.5 + Math.sin(i * 1.9) * 0.9 + Math.PI * 4) % (Math.PI * 2);
        om[i] = Math.sin(nx * Math.PI * 2.2) * 0.36 + Math.cos(ny * Math.PI * 1.9) * 0.28 + Math.sin(i * 7.3) * 0.22;
      }
    }

    // Build triangular lattice edges (6-neighbor hexagonal coordination) & triangle plaquettes
    const eA = [];
    const eB = [];
    const tA = [];
    const tB = [];
    const tC = [];
    const adjLists = Array.from({ length: N }, () => []);
    const seen = new Set();

    function addEdge(u, v) {
      const a = Math.min(u, v);
      const b = Math.max(u, v);
      const key = a * N + b;
      if (a === b || seen.has(key)) return;
      seen.add(key);
      const idx = eA.length;
      eA.push(a);
      eB.push(b);
      adjLists[a].push([b, idx]);
      adjLists[b].push([a, idx]);
    }

    for (let r = 0; r < rows; r++) {
      const even = r % 2 === 0;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (c + 1 < cols) addEdge(i, i + 1);
        if (r + 1 < rows) {
          const below = (r + 1) * cols + c;
          addEdge(i, below);
          if (even) {
            if (c - 1 >= 0) {
              const bl = (r + 1) * cols + (c - 1);
              addEdge(i, bl);
              tA.push(i); tB.push(bl); tC.push(below);
            }
            if (c + 1 < cols) {
              tA.push(i); tB.push(below); tC.push(i + 1);
            }
          } else {
            if (c + 1 < cols) {
              const br = (r + 1) * cols + (c + 1);
              addEdge(i, br);
              tA.push(i); tB.push(below); tC.push(br);
              tA.push(i); tB.push(br); tC.push(i + 1);
            }
          }
        }
      }
    }

    edgeCount = eA.length;
    edgeA = Int32Array.from(eA);
    edgeB = Int32Array.from(eB);
    edgeMem = new Float32Array(edgeCount);

    triCount = tA.length;
    triA = Int32Array.from(tA);
    triB = Int32Array.from(tB);
    triC = Int32Array.from(tC);

    // Flatten adjacency into typed arrays for zero-GC hot loop
    let totalAdj = 0;
    for (let i = 0; i < N; i++) totalAdj += adjLists[i].length;
    adjOffset = new Int32Array(N + 1);
    adjNb = new Int32Array(totalAdj);
    adjEdge = new Int32Array(totalAdj);
    let ptr = 0;
    for (let i = 0; i < N; i++) {
      adjOffset[i] = ptr;
      const list = adjLists[i];
      for (let k = 0; k < list.length; k++) {
        adjNb[ptr] = list[k][0];
        adjEdge[ptr] = list[k][1];
        ptr++;
      }
    }
    adjOffset[N] = ptr;

    // Seed two whisper-subtle pre-carved harmonic eddies in the open margins
    seedMarginMemory(vw * 0.08, vh * 0.34, 0.42);
    seedMarginMemory(vw * 0.92, vh * 0.62, 0.42);
    measureReadingColumn();
  }

  function seedMarginMemory(mx, my, strength) {
    const rad = dx * 2.1;
    const rad2 = rad * rad;
    for (let e = 0; e < edgeCount; e++) {
      const a = edgeA[e];
      const b = edgeB[e];
      const ex = 0.5 * (baseX[a] + baseX[b]) - mx;
      const ey = 0.5 * (baseY[a] + baseY[b]) - my;
      const d2 = ex * ex + ey * ey;
      if (d2 < rad2) {
        const w = Math.exp(-d2 / (2 * dx * dx));
        edgeMem[e] = Math.min(1, edgeMem[e] + strength * w);
        swirl[a] = Math.min(1, swirl[a] + 0.35 * w);
        swirl[b] = Math.min(1, swirl[b] + 0.35 * w);
      }
    }
  }

  // --- 3. Pointer CLR Memory Carving ---
  let lastPtrX = -9999;
  let lastPtrY = -9999;

  function carvePointer(px, py) {
    if (paused) return;
    const vx = lastPtrX > -9000 ? px - lastPtrX : 0;
    const vy = lastPtrY > -9000 ? py - lastPtrY : 0;
    lastPtrX = px;
    lastPtrY = py;
    const speed = Math.hypot(vx, vy);
    const moveAng = speed > 1 ? Math.atan2(vy, vx) : simTime * 0.8;

    const rSite = dx * 2.05;
    const rSite2 = rSite * rSite;
    const sig2 = 2 * (dx * 0.92) * (dx * 0.92);

    // Local phase wave injection + vortex curl bias around pointer path
    for (let i = 0; i < N; i++) {
      const ddx = baseX[i] - px;
      const ddy = baseY[i] - py;
      const d2 = ddx * ddx + ddy * ddy;
      if (d2 >= rSite2) continue;
      const w = Math.exp(-d2 / sig2);
      excite[i] = Math.min(1, excite[i] + w * 0.52);

      if (regime === 'edge') {
        // Living Edge: pointer trail curls into local swirling vortex phase patterns!
        const vortAng = Math.atan2(ddy, ddx) + moveAng * 0.45 + Math.PI * 0.5;
        th[i] += 0.36 * w * Math.sin(vortAng - th[i]);
        swirl[i] = Math.min(1, swirl[i] + w * 0.48);
      } else if (regime === 'crystal') {
        // Crystal: coherent synchronized phase lock radiating crisp facets
        const target = simTime * 0.55;
        th[i] += 0.52 * w * Math.sin(target - th[i]);
      } else {
        // Chaos: loose dissolving ember kick
        th[i] += (Math.random() - 0.5) * 1.6 * w;
      }
    }

    // Physical CLR bond strengthening K_ij along edges touched by cursor path
    const memGain = regime === 'chaos' ? 0.24 : regime === 'crystal' ? 0.46 : 0.44;
    for (let e = 0; e < edgeCount; e++) {
      const a = edgeA[e];
      const b = edgeB[e];
      const mx = 0.5 * (baseX[a] + baseX[b]) - px;
      const my = 0.5 * (baseY[a] + baseY[b]) - py;
      const d2 = mx * mx + my * my;
      if (d2 < rSite2) {
        const w = Math.exp(-d2 / sig2);
        edgeMem[e] = Math.min(1, edgeMem[e] + memGain * w);
      }
    }
  }

  window.addEventListener('pointermove', (e) => {
    carvePointer(e.clientX, e.clientY);
  }, { passive: true });

  // --- 4. Coupled-Oscillator + CLR Memory Evolution (< 1 ms/frame) ---
  let maxMemory = 0;
  let lastMemActive = false;

  function stepPhysics(dt) {
    const kBase = regime === 'chaos' ? 0.08 : regime === 'crystal' ? 2.45 : 0.68;
    const noiseAmp = regime === 'chaos' ? 0.34 : regime === 'crystal' ? 0.03 : 0.09;
    // Memory relaxation time constant: ~14s in Edge, ~9s in Crystal, ~2.4s in Chaos
    const memDecay = Math.exp(-dt / (regime === 'edge' ? 14.0 : regime === 'crystal' ? 9.5 : 2.4));
    const exciteDecay = regime === 'crystal' ? 0.962 : 0.945;

    for (let i = 0; i < N; i++) {
      const start = adjOffset[i];
      const end = adjOffset[i + 1];
      const ti = th[i];
      let coup = 0;
      let excNb = 0;
      let deg = end - start;
      for (let p = start; p < end; p++) {
        const nb = adjNb[p];
        const eIdx = adjEdge[p];
        const kEff = kBase + edgeMem[eIdx] * (regime === 'edge' ? 1.85 : 1.35);
        coup += kEff * Math.sin(th[nb] - ti);
        if (excite[nb] > excNb) excNb = excite[nb];
      }
      const norm = deg > 0 ? 1 / deg : 1;
      const natOm = regime === 'crystal' ? om[i] * 0.25 : om[i];
      thNext[i] = ti + (natOm + coup * norm * 2.3) * dt + (Math.random() - 0.5) * noiseAmp;

      // In Crystal mode, wave excitation propagates outward across lattice rings!
      const prop = regime === 'crystal' ? 0.14 : 0.04;
      excite[i] = Math.min(1, excite[i] * exciteDecay + Math.max(0, excNb - excite[i]) * prop);
      swirl[i] *= 0.992;

      // Subtle living displacement: organic swirl in Edge, loose drift in Chaos, crisp stillness in Crystal
      const sw = swirl[i];
      if (regime === 'chaos') {
        posX[i] = baseX[i] + Math.cos(thNext[i] + i) * 7.5;
        posY[i] = baseY[i] + Math.sin(thNext[i] * 1.1 + i) * 7.5;
      } else if (regime === 'edge') {
        const rad = 2.6 + sw * 9.5;
        posX[i] = baseX[i] + Math.cos(thNext[i]) * rad;
        posY[i] = baseY[i] + Math.sin(thNext[i]) * rad;
      } else {
        const pulse = excite[i] * 3.0;
        posX[i] = baseX[i] + Math.cos(thNext[i]) * pulse;
        posY[i] = baseY[i] + Math.sin(thNext[i]) * pulse;
      }
    }

    const tmp = th;
    th = thNext;
    thNext = tmp;

    // Local CLR bond memory update: aligned carved edges self-sustain longer before softly relaxing
    let peakMem = 0;
    for (let e = 0; e < edgeCount; e++) {
      let m = edgeMem[e];
      if (m > 0.002) {
        const agree = Math.cos(th[edgeB[e]] - th[edgeA[e]]);
        const sustain = regime === 'edge' && agree > 0.55 ? 0.0022 * (agree - 0.55) : 0;
        m = Math.min(1, m * memDecay + sustain);
        edgeMem[e] = m < 0.003 ? 0 : m;
        if (m > peakMem) peakMem = m;
      }
    }
    maxMemory = peakMem;
    simTime += dt;

    // Quietly illuminate the Memory indicator dot when CLR trails are active
    const memActive = maxMemory > 0.14;
    if (memActive !== lastMemActive) {
      lastMemActive = memActive;
      memChip?.classList.toggle('is-active', memActive);
      pill.classList.toggle('has-memory', memActive);
    }
  }

  // --- 5. Whisper-Subtle Editorial Dual-Theme Rendering ---
  function render() {
    const isLight = getTheme() === 'light';
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    // A. Crystal Mode Facets (shimmering translucent hexagonal/diamond triangles ringing outward!)
    if (regime === 'crystal') {
      for (let t = 0; t < triCount; t++) {
        const a = triA[t], b = triB[t], c = triC[t];
        const eAvg = (excite[a] + excite[b] + excite[c]) * 0.333;
        const coh = (
          Math.cos(th[b] - th[a]) +
          Math.cos(th[c] - th[b]) +
          Math.cos(th[a] - th[c])
        ) * 0.333;
        if (coh < 0.55 && eAvg < 0.06) continue;
        const glow = Math.min(1, Math.max(0, (coh - 0.55) / 0.45) * 0.35 + eAvg * 0.95);
        if (glow < 0.04) continue;
        const avgPh = Math.atan2(
          Math.sin(th[a]) + Math.sin(th[b]) + Math.sin(th[c]),
          Math.cos(th[a]) + Math.cos(th[b]) + Math.cos(th[c])
        );
        const [r, g, bl] = phaseRgb(avgPh, isLight);
        const facetAlpha = glow * (isLight ? 0.075 : 0.095);
        ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, ${facetAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(posX[a], posY[a]);
        ctx.lineTo(posX[b], posY[b]);
        ctx.lineTo(posX[c], posY[c]);
        ctx.closePath();
        ctx.fill();
      }
    }

    // B. Lattice Bonds & Glowing Carved CLR Memory Filaments
    const baseStroke = isLight ? 'rgba(23, 27, 32, 0.055)' : 'rgba(166, 176, 189, 0.060)';
    ctx.strokeStyle = baseStroke;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let e = 0; e < edgeCount; e++) {
      if (edgeMem[e] > 0.08) continue;
      const a = edgeA[e], b = edgeB[e];
      if (regime === 'chaos' && Math.cos(th[b] - th[a]) < 0.25) continue;
      ctx.moveTo(posX[a], posY[a]);
      ctx.lineTo(posX[b], posY[b]);
    }
    ctx.stroke();

    // Active carved CLR memory bonds (curling golden-verdigris/violet constellations!)
    for (let e = 0; e < edgeCount; e++) {
      const m = edgeMem[e];
      const a = edgeA[e], b = edgeB[e];
      const exc = Math.max(excite[a], excite[b]);
      if (m <= 0.06 && exc <= 0.14) continue;
      const agree = Math.max(0, Math.cos(th[b] - th[a]));
      const strength = Math.min(1, m * 0.92 + exc * 0.45 * (0.4 + 0.6 * agree));
      const midPh = Math.atan2(Math.sin(th[a]) + Math.sin(th[b]), Math.cos(th[a]) + Math.cos(th[b]));
      const [r, g, bl] = phaseRgb(midPh, isLight);
      const alpha = strength * (isLight ? 0.26 : 0.30);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 0.9 + strength * 1.45;
      ctx.beginPath();
      if (regime === 'edge' && m > 0.18) {
        // Subtle organic swirl curvature on carved Living Edge memory arcs!
        const mx = 0.5 * (posX[a] + posX[b]);
        const my = 0.5 * (posY[a] + posY[b]);
        const bend = (swirl[a] + swirl[b]) * 6.5 * Math.sin(midPh);
        ctx.moveTo(posX[a], posY[a]);
        ctx.quadraticCurveTo(mx + bend, my - bend * 0.6, posX[b], posY[b]);
      } else {
        ctx.moveTo(posX[a], posY[a]);
        ctx.lineTo(posX[b], posY[b]);
      }
      ctx.stroke();
    }

    // C. Subtle Glowing Phase Vertices / Drifting Embers
    for (let i = 0; i < N; i++) {
      const exc = excite[i];
      const sw = swirl[i];
      const active = Math.max(exc, sw);
      const [r, g, bl] = phaseRgb(th[i], isLight);

      if (regime === 'chaos') {
        const flicker = 0.5 + 0.5 * Math.sin(th[i] * 2 + i);
        const alpha = (0.10 + 0.16 * flicker + 0.18 * exc) * (isLight ? 0.9 : 1);
        ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(posX[i], posY[i], 1.4 + 1.3 * flicker + exc * 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const alpha = (isLight ? 0.10 : 0.12) + active * (isLight ? 0.26 : 0.30);
        ctx.fillStyle = `rgba(${r}, ${g}, ${bl}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(posX[i], posY[i], 1.3 + active * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // D. Calmer behind reading text on interior pages (margins stay vivid; text column softly hushed)
    if (readingCol.active && vw > 0) {
      const f = readingCol.feather;
      const x0 = Math.max(0, readingCol.left - f);
      const x1 = Math.min(vw, readingCol.right + f);
      const span = Math.max(1, x1 - x0);
      const innerL = Math.max(0, Math.min(0.45, (readingCol.left + f * 0.35 - x0) / span));
      const innerR = Math.min(1, Math.max(0.55, (readingCol.right - f * 0.35 - x0) / span));
      const dimStrength = isLight ? 0.78 : 0.74;
      const maskGrad = ctx.createLinearGradient(x0, 0, x1, 0);
      maskGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      maskGrad.addColorStop(innerL, `rgba(0, 0, 0, ${dimStrength})`);
      maskGrad.addColorStop(innerR, `rgba(0, 0, 0, ${dimStrength})`);
      maskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = maskGrad;
      ctx.fillRect(x0, 0, span, vh);
      ctx.globalCompositeOperation = 'source-over';
    }

    // E. When paused, render a serene hushed resting frame (zero animation)
    if (paused) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fillRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();
  }

  // --- 6. Pill Controls, Smart Auto-Hide & Lifecycle Management ---
  const REGIME_LABELS = {
    chaos: 'Chaos',
    edge: 'Living Edge',
    crystal: 'Crystal',
  };

  let expanded = false;
  let scrollHidden = false;

  function setExpanded(next) {
    expanded = Boolean(next);
    pill.classList.toggle('is-expanded', expanded);
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(expanded));
    if (expanded) {
      scrollHidden = false;
      pill.classList.remove('is-scroll-hidden');
    }
  }

  function syncPillUI() {
    pill.dataset.regime = regime;
    modeButtons.forEach((btn) => {
      const match = btn.dataset.regime === regime;
      btn.classList.toggle('is-active', match);
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-pressed', String(match));
    });
    if (triggerDot) {
      triggerDot.style.background = paused
        ? palette.textFaint
        : regime === 'chaos'
        ? palette.purple
        : regime === 'crystal'
        ? palette.brass
        : palette.accent;
    }
    if (toggleBtn) {
      const label = REGIME_LABELS[regime] || 'Living Edge';
      const stateText = paused ? `${label}, paused` : label;
      toggleBtn.setAttribute('aria-label', `Background lattice controls: ${stateText}`);
      toggleBtn.title = `Background lattice controls (Chaos \u00b7 Living Edge \u00b7 Crystal) \u2014 active: ${stateText}`;
    }
    if (pauseBtn) {
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.classList.toggle('is-paused', paused);
      pauseBtn.innerHTML = paused ? '&#9654;' : '&#10074;&#10074;';
      pauseBtn.setAttribute('aria-label', paused ? 'Resume background lattice' : 'Pause background lattice');
    }
  }

  toggleBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    setExpanded(!expanded);
  });

  // Collapse cleanly on outside tap/click or Escape
  document.addEventListener('pointerdown', (e) => {
    if (expanded && !pill.contains(e.target)) {
      setExpanded(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && expanded) {
      setExpanded(false);
      toggleBtn?.focus();
    }
  });
  pill.addEventListener('focusout', (e) => {
    if (expanded && !pill.contains(e.relatedTarget)) {
      setExpanded(false);
    }
  });

  // On Home (/), hide the floating pill whenever #home-controls is intersecting the viewport
  // so two regime bars NEVER appear simultaneously on screen
  const homeControls = document.getElementById('home-controls');
  if (homeControls && typeof IntersectionObserver !== 'undefined') {
    const syncHeroHidden = (visible) => {
      pill.classList.toggle('is-hero-hidden', visible);
      pill.dataset.heroHidden = visible ? 'true' : 'false';
      if (visible) {
        setExpanded(false);
        pill.setAttribute('aria-hidden', 'true');
      } else {
        pill.removeAttribute('aria-hidden');
      }
    };
    const rect0 = homeControls.getBoundingClientRect();
    const initiallyVisible = rect0.bottom > 0 && rect0.top < (window.innerHeight || 800);
    syncHeroHidden(initiallyVisible);
    const heroObs = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        syncHeroHidden(visible);
      },
      { threshold: 0.04 }
    );
    heroObs.observe(homeControls);
  }

  // Gently slide away on scroll-down, return immediately on scroll-up (never hiding while expanded/focused)
  let lastScrollY = window.scrollY || 0;
  let scrollTicking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        const curY = Math.max(0, window.scrollY || 0);
        const delta = curY - lastScrollY;
        lastScrollY = curY;

        if (curY <= 80 || expanded || pill.matches(':focus-within')) {
          if (scrollHidden) {
            scrollHidden = false;
            pill.classList.remove('is-scroll-hidden');
          }
          return;
        }
        if (delta > 12 && !scrollHidden) {
          scrollHidden = true;
          pill.classList.add('is-scroll-hidden');
        } else if (delta < -8 && scrollHidden) {
          scrollHidden = false;
          pill.classList.remove('is-scroll-hidden');
        }
      });
    },
    { passive: true }
  );

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function tick() {
    rafId = null;
    if (paused || document.hidden) return;
    stepPhysics(0.032);
    render();
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (paused || document.hidden || rafId !== null) return;
    rafId = requestAnimationFrame(tick);
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.regime;
      if (!next) return;
      regime = next;
      syncPillUI();
      setGlobalRegime(next, { source: 'ambient' });
      // Gentle transition impulse across the lattice when user switches regime
      if (next === 'crystal') {
        seedMarginMemory(vw * 0.5, vh * 0.5, 0.55);
      } else if (next === 'edge') {
        seedMarginMemory(vw * 0.14, vh * 0.40, 0.45);
        seedMarginMemory(vw * 0.86, vh * 0.58, 0.45);
      }
      render();
    });
  });

  pauseBtn?.addEventListener('click', () => {
    paused = !paused;
    writeSavedPaused(paused);
    syncPillUI();
    if (paused) {
      stopLoop();
      render();
    } else {
      startLoop();
    }
  });

  // Sync Pause/Play and Regime cleanly across browser tabs
  window.addEventListener('storage', (e) => {
    if (e.key === AMBIENT_PAUSED_KEY) {
      const nextPaused = e.newValue === '1';
      if (nextPaused !== paused) {
        paused = nextPaused;
        syncPillUI();
        if (paused) {
          stopLoop();
          render();
        } else {
          startLoop();
        }
      }
    } else if (e.key === 'coh-regime') {
      const nextReg = e.newValue;
      if ((nextReg === 'chaos' || nextReg === 'edge' || nextReg === 'crystal') && nextReg !== regime) {
        regime = nextReg;
        syncPillUI();
        render();
      }
    }
  });

  document.addEventListener('coh:regime-change', (e) => {
    const next = e.detail?.regime;
    if (!next || next === regime) return;
    regime = next;
    syncPillUI();
    if (next === 'crystal') {
      seedMarginMemory(vw * 0.5, vh * 0.45, 0.45);
    }
    render();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      buildLattice();
      render();
    }, 120);
  });

  if (typeof MutationObserver !== 'undefined' && document.body) {
    const sidebarObs = new MutationObserver(() => {
      measureReadingColumn();
      render();
    });
    sidebarObs.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-sidebar-collapsed'],
    });
  }

  redrawOnTheme(() => {
    syncPillUI();
    render();
  });

  buildLattice();
  syncPillUI();
  render();
  if (!paused) startLoop();
}
