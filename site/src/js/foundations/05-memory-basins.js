import { setupHiDPICanvas, wireEquation, runWhenVisible, palette, phaseColor, getTheme } from '../common.js';

wireEquation('eq-plm', {
  tau: {
    name: '$\\tau$ — Phase-Locked Mode (PLM) threshold',
    pronounce: '"tau"',
    description: 'A historical reference value. The pattern recall score below does not use a cutoff.',
  },
  R0: {
    name: '$R_0(K)$ — von Mises order parameter $I_1(K)/I_0(K)$',
    pronounce: '"R naught"',
    description: 'Thermal equilibrium alignment at coupling strength $K$.',
    link: '/curriculum/sections/06-von-mises.html',
    linkLabel: 'Built in Von Mises Primer →',
  },
  Kbkt: {
    name: '$K_{\\mathrm{BKT}} = 2/\\pi$ — Kosterlitz–Thouless critical coupling',
    pronounce: '"K B-K-T"',
    description: 'Imported reference of the two-dimensional model. Its use in other physical systems needs independent evidence.',
    link: '/curriculum/bkt-transition/',
    linkLabel: 'Built in BKT Primer →',
  },
  val: {
    name: '$0.30320246$ — canonical numerical value',
    pronounce: '"zero point three zero three two zero two four six"',
    description: 'Numerical approximation. The Lean proof gives an interval from 0.3031 to 0.3033.',
    link: '/physics/alpha/sections/06-plm-npd.html',
    linkLabel: 'Historical Archive (Tier D) →',
  },
});

(() => {
  const W = 680, H = 300;
  const canvas = document.getElementById('canvas-basins');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const depthSlider = document.getElementById('depth-slider');
  const depthVal = document.getElementById('depth-val');
  const readout = document.getElementById('basins-readout');

  const L = 20, N = L * L;
  // Symmetric multi-scale lattice neighborhood (20 bonds per site) carved strictly by Hebbian/CLR phase agreement:
  // K_ij = 0.28 d_basin * cos(theta*_i - theta*_j) — zero external target clamping!
  const OFFSETS = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, -1], [1, -1], [-1, 1],
    [3, 0], [-3, 0], [0, 3], [0, -3],
    [6, 0], [-6, 0], [0, 6], [0, -6],
    [5, 5], [-5, -5], [5, -5], [-5, 5],
  ];
  const M = OFFSETS.length;
  const nbrIdx = new Int32Array(N * M);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = y * L + x;
      for (let k = 0; k < M; k++) {
        const nx = (x + OFFSETS[k][0] + L) % L;
        const ny = (y + OFFSETS[k][1] + L) % L;
        nbrIdx[i * M + k] = ny * L + nx;
      }
    }
  }

  let th = new Float32Array(N);
  let nt = new Float32Array(N);
  let target = new Float32Array(N);
  const Kcarved = new Float32Array(N * M);
  let seed = 1, ticks = 0, after100 = null;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296;
  const pause = document.getElementById('basin-pause');
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function restart(state) {
    paused = state;
    pause.textContent = paused ? 'Play' : 'Pause';
    ticks = 0;
    after100 = null;
    seed = 7391;
  }
  pause.addEventListener('click',()=>{
    paused=!paused;
    pause.textContent = paused ? 'Play' : 'Pause';
  });
  document.getElementById('basin-turn').addEventListener('click',()=>{
    for (let i=0; i<N; i++) th[i] += Math.PI/2;
  });
  let depth = parseFloat(depthSlider.value);

  function patternCross() {
    const p = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const onBar = (Math.abs(x - L / 2) < 2.5) || (Math.abs(y - L / 2) < 2.5);
        p[y * L + x] = onBar ? 0 : Math.PI;
      }
    }
    return p;
  }

  function patternStripes() {
    const p = new Float32Array(N);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        p[y * L + x] = (((x + y) >> 2) & 1) ? 0 : Math.PI;
      }
    }
    return p;
  }

  function carve(pat) {
    restart(paused);
    target = pat;
    // Carve associative coupling weights K_ij = cos(theta*_j - theta*_i) into the bond graph
    for (let i = 0; i < N; i++) {
      const base = i * M;
      for (let k = 0; k < M; k++) {
        const j = nbrIdx[base + k];
        Kcarved[base + k] = Math.cos(target[j] - target[i]);
      }
      th[i] = target[i] + (random() - 0.5) * 0.65;
    }
  }
  function scramble() {
    restart(false);
    for (let i = 0; i < N; i++) th[i] = random() * Math.PI * 2;
  }
  function partialCue() {
    restart(false);
    const order=Array.from({length:N},(_,i)=>i);
    for (let i=N-1;i>0;i--) {
      const j=Math.floor(random()*(i+1));
      [order[i], order[j]]=[order[j], order[i]];
    }
    order.forEach((i,j)=>{th[i]=j<N/2 ? target[i] : random()*Math.PI*2;});
  }

  carve(patternCross());

  const btnCross = document.getElementById('store-cross');
  const btnStripes = document.getElementById('store-stripes');
  btnCross?.addEventListener('click', () => {
    carve(patternCross());
    btnCross.classList.add('primary');
    btnStripes?.classList.remove('primary');
  });
  btnStripes?.addEventListener('click', () => {
    carve(patternStripes());
    btnStripes.classList.add('primary');
    btnCross?.classList.remove('primary');
  });
  document.getElementById('scramble')?.addEventListener('click', scramble);
  document.getElementById('cue')?.addEventListener('click', partialCue);
  depthSlider?.addEventListener('input', () => {
    depth = parseFloat(depthSlider.value);
    if (depthVal) depthVal.textContent = depth.toFixed(2);
  });

  function step() {
    // Pure bond-carved Kuramoto/XY recall: dtheta_i/dt = sum_j K_ij sin(theta_j - theta_i) + noise
    // ZERO external target-clamping term!
    const dt = 0.08;
    const D = 0.14;
    const sq = Math.sqrt(2 * D * dt);
    const scale = depth * 0.28;
    for (let i = 0; i < N; i++) {
      const base = i * M;
      const thi = th[i];
      let pull = 0;
      for (let k = 0; k < M; k++) {
        pull += Kcarved[base + k] * Math.sin(th[nbrIdx[base + k]] - thi);
      }
      nt[i] = thi + (scale * pull) * dt + (random() - 0.5) * 2 * sq;
    }
    const swap = th;
    th = nt;
    nt = swap;
  }

  // Gauge-invariant S^1 Mattis overlap m = |(1/N) sum_i exp(i(theta_i - phi*_i))| in [0, 1]
  // (respects the exact U(1) global phase symmetry of pure bond-carved recall!)
  function overlap() {
    let cs = 0, sn = 0;
    for (let i = 0; i < N; i++) {
      const d = th[i] - target[i];
      cs += Math.cos(d);
      sn += Math.sin(d);
    }
    return Math.hypot(cs, sn) / N;
  }

  function drawGrid(x0, y0, arr, cell, ghost, isLight) {
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const ang = arr[y * L + x];
        ctx.fillStyle = phaseColor(ang, isLight, ghost ? 0.52 : 0.94);
        ctx.fillRect(x0 + x * cell, y0 + y * cell, cell + 0.5, cell + 0.5);
      }
    }
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, y0, L * cell, L * cell);
  }

  function draw() {
    const isLight = getTheme() === 'light';
    ctx.clearRect(0, 0, W, H);
    const cell = 11, gw = L * cell, top = 30;
    const stoX = 40, liveX = W - 40 - gw;

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 13px serif';
    ctx.textAlign = 'center';
    ctx.fillText('stored pattern (carved K_ij bonds)', stoX + gw / 2, top - 10);
    ctx.fillText('current phases', liveX + gw / 2, top - 10);

    drawGrid(stoX, top, target, cell, true, isLight);
    drawGrid(liveX, top, th, cell, false, isLight);

    const m = overlap();
    const bx = stoX + gw + 24, bw = liveX - bx - 24, by = top + gw / 2 - 6;
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(bx, by, bw, 12);
    ctx.strokeRect(bx, by, bw, 12);
    ctx.fillStyle = palette.seriesA;
    ctx.fillRect(bx, by, m * bw, 12);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 11px serif';
    ctx.textAlign = 'center';
    ctx.fillText('match', bx + bw / 2, by - 6);

    if (readout) {
      if (ticks===100 && after100===null) after100=m;
      readout.textContent = `Step ${ticks} · match ${m.toFixed(3)}` +
        (after100===null ? '' : ` · at step 100  ${after100.toFixed(3)}`);
    }
    if (!paused) { step(); ticks++; }
  }

  runWhenVisible(canvas, draw);
})();
