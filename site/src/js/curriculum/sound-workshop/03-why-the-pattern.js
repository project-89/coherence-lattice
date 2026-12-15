import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';

import { N, GH, DT, makeEngine, F21, DRIVE_SCALE, comparison } from './wave-field.js';

function makeScaler() {
  let s = 1e-6;
  return {
    update(u, stride = 7) {
      let mx = 0;
      for (let k = 0; k < u.length; k += stride) { const a = Math.abs(u[k]); if (a > mx) mx = a; }
      s = Math.max(s * 0.995, mx * 0.75, 1e-6);
      return s;
    },
  };
}
function drawPlate(ctx, u, x0, y0, w, scale, show) {
  const cell = w / N;
  if (!show) {
    ctx.fillStyle = 'rgb(30, 28, 26)';
    ctx.fillRect(x0, y0, w, w);
  } else {
    for (let j = 0; j < N; j += 1) {
      for (let i = 0; i < N; i += 1) {
        const v = Math.max(-1, Math.min(1, u[j * N + i] / scale));
        const b = (v + 1) / 2;
        ctx.fillStyle = `rgb(${40 + b * 215 | 0}, ${40 + b * 170 | 0}, ${50 + b * 80 | 0})`;
        ctx.fillRect(x0 + i * cell, y0 + j * cell, cell + 0.5, cell + 0.5);
      }
    }
  }
  ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, y0, w, w);
}

// FIG A: ripple arrives
(() => {
  const canvas = document.getElementById('canvas-arrive');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 480);
  const readout = document.getElementById('arrive-readout');
  const eng = makeEngine('dirichlet');
  const scaler = makeScaler();
  let mode = 'still', speed = 4;
  const di = 10, dj = Math.round(N / 2);

  document.getElementById('arrive-pulse').addEventListener('click', () => {
    eng.clear();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const dx = (i - di) * GH, dy = (j - dj) * GH;
      const v = 3 * Math.exp(-(dx * dx + dy * dy) / 0.002);
      eng.u[j * N + i] = v; eng.up[j * N + i] = v;
    }
    mode = 'pulse';
  });
  document.getElementById('arrive-drive').addEventListener('click', () => { mode = 'drive'; });
  document.getElementById('arrive-stop').addEventListener('click', () => { eng.clear(); mode = 'still'; });
  const sSlider = document.getElementById('arrive-speed-slider');
  const sVal = document.getElementById('arrive-speed-val');
  sSlider.addEventListener('input', () => { speed = parseInt(sSlider.value, 10); sVal.textContent = speed + '×'; });

  function draw() {
    const drive = mode === 'drive'
      ? (un, t) => { un[dj * N + di] += DRIVE_SCALE * Math.sin(2 * Math.PI * F21 * t); }
      : null;
    for (let s = 0; s < speed; s++) if (mode !== 'still') eng.step(drive);

    ctx.clearRect(0, 0, 680, 480);
    const scale = scaler.update(eng.u);
    drawPlate(ctx, eng.u, 120, 20, 440, scale, true);
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(120 + di * (440 / N), 20 + dj * (440 / N), 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.5; ctx.stroke();

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText('clamped edges — waves reflect here', 340, 476);
    readout.textContent = mode === 'still' ? 'still — tap it' : mode === 'pulse' ? 'one tap spreading and reflecting' : 'driver on — pumping continuous waves';
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: resonance vs off-resonance
(() => {
  const canvas = document.getElementById('canvas-resonance');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 480);
  const readout = document.getElementById('res-readout');
  let trial=comparison(), selected=0, started=false;
  const buttons=['res-on','res-off'].map(id=>document.getElementById(id));
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    selected=i;
    started=true;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    buttons.forEach((b,j)=>b.classList.toggle('primary',i===j));
  }));
  document.getElementById('res-reset').addEventListener('click',()=>{
    trial=comparison();
    started=true;
  });
  const colours=[palette.orange,palette.blue];
  function draw() {
    const [on,off]=trial.pair;
    const size=on.history.length;
    if (!started && size===0) {
      readout.textContent='Choose a drive to start both experiments.';
      drawPlate(ctx,on.field.u,30,20,400,1,true);
      return;
    }
    if (size===240 && draw.last===trial && draw.selected===selected) return;
    trial.step();
    draw.last=trial; draw.selected=selected;
    const active=trial.pair[selected];
    const top=Math.max(...on.history,...off.history,1e-9)*1.08;
    ctx.clearRect(0,0,680,480);
    // Shared contrast makes the same displacement look equally bright.
    drawPlate(ctx,active.field.u,30,20,400,top*3,true);
    ctx.fillStyle=colours[selected];
    ctx.beginPath(); ctx.arc(30+6*(400/N),20+6*(400/N),5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=palette.axis; ctx.strokeRect(455,71,201,210);
    ctx.fillStyle=palette.textSoft; ctx.textAlign='left'; ctx.font='14px serif';
    ctx.fillText('Motion over time',455,51);
    trial.pair.forEach(({history},i)=>{
      ctx.beginPath();
      history.forEach((v,k)=>{
        const x=455+k/239*201,y=281-v/top*210;
        k ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
      });
      ctx.lineWidth=2; ctx.strokeStyle=colours[i]; ctx.stroke();
      ctx.fillStyle=colours[i]; ctx.font='15px serif';
      ctx.fillText((i?'Between':'At resonance')+'  '+history.at(-1).toFixed(2),455,322+i*29);
    });
    readout.textContent=`${active.field.t.toFixed(1)} model seconds · RMS motion at resonance is ${(on.history.at(-1)/off.history.at(-1)).toFixed(2)} times the other response.`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: probes & phase
(() => {
  const canvas = document.getElementById('canvas-flash');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 520);
  const readout = document.getElementById('flash-readout');
  const eng = makeEngine('dirichlet');
  const scaler = makeScaler();
  const di = Math.round(N / 2), dj = 6;
  const drive = (un, t) => { un[dj * N + di] += DRIVE_SCALE * Math.sin(2 * Math.PI * F21 * t); };
  const probes = [
    { x: 0.30, y: 0.25, colorKey: 'blue', label: 'P1' },
    { x: 0.70, y: 0.25, colorKey: 'green', label: 'P2' },
    { x: 0.30, y: 0.75, colorKey: 'orange', label: 'P3' },
  ];
  const TR = 260;
  const traces = probes.map(() => new Array(TR).fill(0));

  function sample(p) {
    const i = Math.round(p.x * (N - 1)), j = Math.round(p.y * (N - 1));
    return eng.u[j * N + i];
  }
  function corr(a, b) {
    let ma = 0, mb = 0; const n = a.length;
    for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
    let ab = 0, aa = 0, bb = 0;
    for (let i = 0; i < n; i++) { const da = a[i] - ma, db = b[i] - mb; ab += da * db; aa += da * da; bb += db * db; }
    return ab / Math.sqrt(aa * bb + 1e-12);
  }

  function draw() {
    for (let s = 0; s < 14; s++) eng.step(drive);
    probes.forEach((p, k) => { traces[k].push(sample(p)); traces[k].shift(); });

    ctx.clearRect(0, 0, 680, 520);
    const scale = scaler.update(eng.u);
    drawPlate(ctx, eng.u, 30, 20, 300, scale, true);
    probes.forEach((p) => {
      const px = 30 + p.x * 300, py = 20 + p.y * 300;
      const col = palette[p.colorKey];
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = col; ctx.font = '600 11px "SF Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(p.label, px + 9, py + 4);
    });

    const tx = 370, tw = 290, th = 86, gap = 28;
    probes.forEach((p, k) => {
      const ty = 30 + k * (th + gap);
      const col = palette[p.colorKey];
      ctx.strokeStyle = palette.axis; ctx.lineWidth = 1; ctx.strokeRect(tx, ty, tw, th);
      ctx.strokeStyle = palette.grid; ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(tx, ty + th / 2); ctx.lineTo(tx + tw, ty + th / 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = col; ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < TR; i++) {
        const x = tx + (i / (TR - 1)) * tw;
        const v = Math.max(-1, Math.min(1, traces[k][i] / (scale || 1)));
        const y = ty + th / 2 - v * (th / 2 - 6);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = col; ctx.font = '600 11px "SF Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(p.label, tx + 6, ty + 14);
    });

    const c12 = corr(traces[0], traces[1]);
    const c13 = corr(traces[0], traces[2]);
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(`corr(P1,P2) = ${c12 >= 0 ? '+' : ''}${c12.toFixed(2)} — same region (in phase)`, 40, 372);
    ctx.fillText(`corr(P1,P3) = ${c13 >= 0 ? '+' : ''}${c13.toFixed(2)} — across node (anti-phase)`, 40, 396);

    readout.textContent = `corr(P1,P2) = ${c12 >= 0 ? '+' : ''}${c12.toFixed(2)} · corr(P1,P3) = ${c13 >= 0 ? '+' : ''}${c13.toFixed(2)}`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG D: experimenter's view
(() => {
  const canvas = document.getElementById('canvas-labview');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 480);
  const readout = document.getElementById('lab-readout');
  const eng = makeEngine('dirichlet');
  const scaler = makeScaler();
  const di = Math.round(N / 2), dj = 6;
  const OM = 2 * Math.PI * F21;
  const drive = (un, t) => { un[dj * N + di] += DRIVE_SCALE * Math.sin(OM * t); };
  let showFlash = true;

  const Sq = new Float32Array(N * N), Cq = new Float32Array(N * N);
  const AL = 0.002;
  let ampP98 = 1e-6;

  const NP = 1500;
  const sx = new Float32Array(NP), sy = new Float32Array(NP);
  function sprinkle() { for (let i = 0; i < NP; i++) { sx[i] = 0.02 + Math.random() * 0.96; sy[i] = 0.02 + Math.random() * 0.96; } }
  sprinkle();
  function amp(x, y) {
    const gi = Math.min(N - 1.001, Math.max(0, x * (N - 1))), gj = Math.min(N - 1.001, Math.max(0, y * (N - 1)));
    const i0 = gi | 0, j0 = gj | 0, fx = gi - i0, fy = gj - j0;
    const A = (k) => Math.hypot(Sq[k], Cq[k]);
    const v = A(j0 * N + i0) * (1 - fx) * (1 - fy) + A(j0 * N + i0 + 1) * fx * (1 - fy) +
              A((j0 + 1) * N + i0) * (1 - fx) * fy + A((j0 + 1) * N + i0 + 1) * fx * fy;
    return Math.min(1, v / ampP98);
  }

  const toggleBtn = document.getElementById('lab-toggle');
  toggleBtn.addEventListener('click', () => {
    showFlash = !showFlash;
    toggleBtn.textContent = showFlash ? 'Hide the flashing — sand only' : 'Show the flashing';
    toggleBtn.classList.toggle('primary', showFlash);
  });
  document.getElementById('lab-sprinkle').addEventListener('click', sprinkle);

  function draw() {
    for (let s = 0; s < 40; s++) {
      eng.step(drive);
      const ph = OM * eng.t, sn = Math.sin(ph), cs = Math.cos(ph);
      for (let k = 0; k < N * N; k += 1) {
        Sq[k] += AL * (eng.u[k] * sn - Sq[k]);
        Cq[k] += AL * (eng.u[k] * cs - Cq[k]);
      }
    }
    let mx = 0;
    for (let k = 0; k < N * N; k += 11) { const a = Math.hypot(Sq[k], Cq[k]); if (a > mx) mx = a; }
    ampP98 = Math.max(ampP98 * 0.99, mx * 0.8, 1e-6);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < NP; i++) {
        const a = amp(sx[i], sy[i]);
        const kick = 0.0012 + 0.016 * a;
        sx[i] += kick * (Math.random() + Math.random() - 1);
        sy[i] += kick * (Math.random() + Math.random() - 1);
        if (sx[i] < 0.004) sx[i] = 0.004; else if (sx[i] > 0.996) sx[i] = 0.996;
        if (sy[i] < 0.004) sy[i] = 0.004; else if (sy[i] > 0.996) sy[i] = 0.996;
      }
    }

    ctx.clearRect(0, 0, 680, 480);
    const scale = scaler.update(eng.u);
    drawPlate(ctx, eng.u, 120, 20, 440, scale, showFlash);
    ctx.fillStyle = 'rgba(247, 240, 220, 0.92)';
    for (let i = 0; i < NP; i++) ctx.fillRect(120 + sx[i] * 440 - 0.9, 20 + sy[i] * 440 - 0.9, 1.8, 1.8);

    let settled = 0;
    for (let i = 0; i < NP; i++) if (amp(sx[i], sy[i]) < 0.18) settled++;
    const pct = (100 * settled / NP).toFixed(0);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText(showFlash ? 'plate motion shown (slowed)' : 'plate dark — lab view', 340, 476);
    readout.textContent = (showFlash ? 'flashing shown' : 'sand only') + ' · sand on quiet lines: ' + pct + '%';
  }
  runWhenVisible(canvas, draw);
})();
