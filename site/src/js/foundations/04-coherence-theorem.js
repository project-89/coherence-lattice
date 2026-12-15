import {
  R0,
  setupHiDPICanvas,
  wireEquation,
  runWhenVisible,
  palette,
  phaseColor,
  getTheme,
  makeSoundToggle,
  makeVoices,
} from '../common.js';

wireEquation('eq-arrow', {
  I: {
    name: 'Rate of change of amplitude free capital',
    pronounce: 'I free of t',
    description: 'A short label for the slope in this theorem. Whether that slope predicts learning is a separate question.',
  },
  dCdt: {
    name: 'Derivative of amplitude free capital',
    pronounce: 'd C free by d t',
    description: 'The slope of weighted oscillator agreement minus site potentials and bond costs. The experiment above uses a different score.',
  },
  zero: {
    name: 'Nonnegative',
    pronounce: 'Greater than or equal to zero',
    description: 'Under the hypotheses the derivative is a sum of squared terms with nonnegative weights. A flat instant is allowed.',
  },
});

(() => {
  const W = 680, H = 410;
  const canvas = document.getElementById('canvas-arrows');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const resetBtn = document.getElementById('arrows-reset');
  const gentle = document.getElementById('legal-toggle');
  const readout = document.getElementById('arrows-readout');

  const controlsEl = resetBtn.closest('.controls');
  const sound = makeSoundToggle(controlsEl, { label: 'hear the score' });
  const voices = makeVoices(sound, 4, { freq: 220 });

  const panelW = 280, panelH = 220, top = 40;
  const leftX = 30, rightX = W - 30 - panelW;

  const pause = document.getElementById('arrows-pause');
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seed = 1, tick = 0;
  const history = [];
  const random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
  const NP = 240;
  const px = new Float32Array(NP), py = new Float32Array(NP);
  function seedGas() {
    for (let i = 0; i < NP; i++) {
      px[i] = 0.04 + random() * 0.16;
      py[i] = 0.80 + random() * 0.16;
    }
  }
  function stepGas() {
    const s = 0.085;
    for (let i = 0; i < NP; i++) {
      px[i] = Math.min(1, Math.max(0, px[i] + (random() - 0.5) * s));
      py[i] = Math.min(1, Math.max(0, py[i] + (random() - 0.5) * s));
    }
  }
  function gasEntropy() {
    const B = 8, bins = new Float32Array(B * B);
    for (let i = 0; i < NP; i++) {
      const bx = Math.min(B - 1, (px[i] * B) | 0);
      const by = Math.min(B - 1, (py[i] * B) | 0);
      bins[by * B + bx]++;
    }
    let S = 0;
    for (let k = 0; k < bins.length; k++) {
      if (bins[k] > 0) { const p = bins[k] / NP; S -= p * Math.log(p); }
    }
    return S / Math.log(B * B);
  }

  const L = 16, N = L * L;
  let th = new Float32Array(N);
  let nt = new Float32Array(N);
  const om = new Float32Array(N);
  const edges = [];
  const pull = new Float64Array(N);
  for (let i=0; i<N; i++) {
    edges.push({i, j:i%L===L-1 ? i-L+1 : i+1}, {i, j:(i+L)%N});
  }
  function seedLattice() {
    for (let i=0; i<N; i++) {
      th[i] = random()*2*Math.PI;
      om[i] = .4*Math.cos(2*Math.PI*(i%L)/L)+.3*Math.sin(2*Math.PI*Math.floor(i/L)/L);
    }
    for (const edge of edges) edge.K = .8;
  }
  function stepLattice() {
    const dt=.05, eta=.5, r=5.9, push=gentle.checked ? .02 : .45;
    pull.fill(0);
    for (const edge of edges) {
      const {i,j,K}=edge;
      const delta=th[j]-th[i], torque=K*Math.sin(delta);
      pull[i]+=torque;
      pull[j]-=torque;
      edge.K = Math.max(0,K+dt*eta*(R0(K)*Math.cos(delta)-2*K/r));
    }
    for (let i=0; i<N; i++) nt[i]=th[i]+dt*(om[i]+pull[i])+push*(2*random()-1);
    [th,nt]=[nt,th];
  }

  function latticeCapital() {
    let ssum = 0, nb = 0;
    let cs = 0, sn = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xp = (x + 1) % L;
        const yp = (y + 1) % L;
        ssum += Math.cos(th[y * L + xp] - th[i]); nb++;
        ssum += Math.cos(th[yp * L + x] - th[i]); nb++;
        cs += Math.cos(th[i]);
        sn += Math.sin(th[i]);
      }
    }
    const Ipos = Math.max(0, nb ? ssum / nb : 0);
    const rho = Math.max(0, 1 - Math.hypot(cs, sn) / N);
    const C = Ipos * rho;
    return { Ipos, rho, C };
  }

  function reset() {
    seed = 1789;
    tick = 0;
    history.length = 0;
    seedGas();
    seedLattice();
    pause.textContent = paused ? 'Play' : 'Pause';
  }
  pause.addEventListener('click',()=>{
    paused=!paused;
    pause.textContent = paused ? 'Play' : 'Pause';
  });
  gentle.addEventListener('change',reset);
  reset();
  resetBtn.addEventListener('click', reset);

  function bar(x, y, w, h, frac, color, label, valTxt) {
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 6);
    ctx.fillStyle = color;
    ctx.font = '12px "SF Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(valTxt, x + w, y - 6);
  }

  function draw() {
    const isLight = getTheme() === 'light';
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 14px serif';
    ctx.textAlign = 'center';
    ctx.fillText('How far have the dots spread?', leftX + panelW / 2, top - 14);
    ctx.fillText('What rhythm do neighbours share?', rightX + panelW / 2, top - 14);

    ctx.save();
    ctx.beginPath();
    ctx.rect(leftX, top, panelW, panelH);
    ctx.clip();
    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(leftX, top, panelW, panelH);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = palette.burgundy;
    for (let i = 0; i < NP; i++) {
      ctx.beginPath();
      ctx.arc(leftX + px[i] * panelW, top + py[i] * panelH, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(leftX, top, panelW, panelH);

    const cellW = panelW / L;
    const cellH = panelH / L;
    const arrowCol = isLight ? 'rgba(246, 244, 239, 0.88)' : 'rgba(13, 16, 20, 0.82)';
    const aLen = Math.min(cellW, cellH) * 0.34;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const ang = th[y * L + x];
        const rx = rightX + x * cellW;
        const ry = top + y * cellH;
        ctx.fillStyle = phaseColor(ang, isLight, 0.90);
        ctx.fillRect(rx, ry, cellW + 0.5, cellH + 0.5);
        const cx = rx + cellW * 0.5;
        const cy = ry + cellH * 0.5;
        const dx = Math.cos(ang) * aLen;
        const dy = Math.sin(ang) * aLen;
        ctx.strokeStyle = arrowCol;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - dx * 0.6, cy - dy * 0.6);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(rightX, top, panelW, panelH);

    const S = gasEntropy();
    const { Ipos, rho, C } = latticeCapital();
    const by = top + panelH + 30;
    bar(leftX, by, panelW, 12, S, palette.burgundy, 'Occupancy entropy', S.toFixed(3));
    bar(rightX, by, panelW, 12, C, palette.seriesA, 'Coherence capital', C.toFixed(3));
    if (history.at(-1)?.tick!==tick) {
      history.push({S,C,tick});
      if (history.length>360) history.shift();
    }
    for (const [x,key,colour] of [[leftX,'S',palette.burgundy],[rightX,'C',palette.seriesA]]) {
      ctx.strokeStyle=palette.grid;
      ctx.strokeRect(x,320,panelW,70);
      ctx.lineWidth=2;
      ctx.strokeStyle=colour;
      ctx.beginPath();
      history.forEach((row,i)=>ctx.lineTo(x+panelW*i/359,390-70*row[key]));
      ctx.stroke();
    }
    readout.textContent = `Step ${tick} · spread ${S.toFixed(3)} · score ${C.toFixed(3)} = ${Ipos.toFixed(2)} × ${rho.toFixed(2)} (rounded)`;
    [220,277.18,329.63,440].forEach((f,i)=>voices.set(i,f,paused ? 0 : .75*C));
    if (!paused) {
      stepGas();
      stepLattice();
      tick++;
    }
  }

  runWhenVisible(canvas, draw);
})();
