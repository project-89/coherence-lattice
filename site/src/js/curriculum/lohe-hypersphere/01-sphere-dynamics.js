import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../../common.js';
import '../glossary-terms.js';

function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function norm3(v) {
  const n = Math.sqrt(dot(v, v)) + 1e-12;
  v[0] /= n; v[1] /= n; v[2] /= n; return v;
}
function gauss() {
  let u = 0, w = 0;
  while (u === 0) u = Math.random();
  while (w === 0) w = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * w);
}
function randUnit() {
  let v;
  do { v = [gauss(), gauss(), gauss()]; } while (Math.sqrt(dot(v, v)) < 1e-6);
  return norm3(v);
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function makeProjector(tilt) {
  let yaw = 0;
  return {
    tick(d) { yaw += d; },
    project(v, cx, cy, scale) {
      const x1 = v[0] * Math.cos(yaw) - v[1] * Math.sin(yaw);
      const y1 = v[0] * Math.sin(yaw) + v[1] * Math.cos(yaw);
      const z1 = v[2];
      const y2 = y1 * Math.cos(tilt) - z1 * Math.sin(tilt);
      const z2 = y1 * Math.sin(tilt) + z1 * Math.cos(tilt);
      return { sx: cx + scale * x1, sy: cy - scale * z2, depth: y2 };
    },
  };
}

function drawWireSphere(ctx, proj, cx, cy, scale) {
  ctx.lineWidth = 1;
  const SEG = 48;
  for (let li = 1; li < 5; li++) {
    const phi = (li / 5) * Math.PI - Math.PI / 2;
    ctx.beginPath();
    for (let s = 0; s <= SEG; s++) {
      const th = (s / SEG) * Math.PI * 2;
      const p = proj.project([Math.cos(phi) * Math.cos(th), Math.cos(phi) * Math.sin(th), Math.sin(phi)], cx, cy, scale);
      s ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
    }
    ctx.strokeStyle = palette.grid;
    ctx.stroke();
  }
  for (let mi = 0; mi < 8; mi++) {
    const th0 = (mi / 8) * Math.PI * 2;
    ctx.beginPath();
    for (let s = 0; s <= SEG; s++) {
      const phi = (s / SEG) * Math.PI * 2;
      const p = proj.project([Math.cos(phi) * Math.cos(th0), Math.cos(phi) * Math.sin(th0), Math.sin(phi)], cx, cy, scale);
      s ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
    }
    ctx.strokeStyle = palette.bondFaint;
    ctx.stroke();
  }
}

function depthAlpha(d) { return 0.25 + 0.65 * Math.max(0, Math.min(1, (d + 1) / 2)); }

function clusterCount(X) {
  const used = new Array(X.length).fill(false);
  let count = 0;
  for (let i = 0; i < X.length; i++) {
    if (used[i]) continue;
    count++;
    for (let j = i; j < X.length; j++) {
      if (!used[j] && dot(X[i], X[j]) > 0.9) used[j] = true;
    }
  }
  return count;
}

const TOPK = 5;
function loheStep(X, axes, speeds, K, mode, eta, driftScale) {
  const N = X.length;
  const half = N / 2;
  const NX = [];
  for (let i = 0; i < N; i++) {
    const xi = X[i];
    const pull = [0, 0, 0];
    if (mode === 'agree') {
      const sims = [];
      for (let j = 0; j < N; j++) { if (j !== i) sims.push([dot(xi, X[j]), j]); }
      sims.sort((a, b) => b[0] - a[0]);
      for (let t = 0; t < TOPK; t++) {
        const j = sims[t][1];
        const kij = K / TOPK;
        const d = dot(xi, X[j]);
        pull[0] += kij * (X[j][0] - d * xi[0]);
        pull[1] += kij * (X[j][1] - d * xi[1]);
        pull[2] += kij * (X[j][2] - d * xi[2]);
      }
    } else {
      for (let j = 0; j < N; j++) {
        if (j === i) continue;
        let kij;
        if (mode === 'two') {
          if ((i < half) !== (j < half)) continue;
          kij = K / half;
        } else {
          kij = K / N;
        }
        const d = dot(xi, X[j]);
        pull[0] += kij * (X[j][0] - d * xi[0]);
        pull[1] += kij * (X[j][1] - d * xi[1]);
        pull[2] += kij * (X[j][2] - d * xi[2]);
      }
    }
    const w = cross(axes[i], xi);
    const s = speeds[i] * driftScale;
    NX.push(norm3([
      xi[0] + eta * (pull[0] + s * w[0]),
      xi[1] + eta * (pull[1] + s * w[1]),
      xi[2] + eta * (pull[2] + s * w[2]),
    ]));
  }
  for (let i = 0; i < N; i++) X[i] = NX[i];
}

function orderParam(X) {
  const m = [0, 0, 0];
  for (const v of X) { m[0] += v[0]; m[1] += v[1]; m[2] += v[2]; }
  return Math.sqrt(dot(m, m)) / X.length;
}

// ============================================================
// FIG A: Lohe on S² with three wiring regimes
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-lohe');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 460);
  const kSlider = document.getElementById('lohe-k-slider');
  const kVal = document.getElementById('lohe-k-val');
  const readout = document.getElementById('lohe-readout');
  const proj = makeProjector(0.5);

  const N = 40;
  let K = parseFloat(kSlider.value);
  let mode = 'uniform';
  let startingDirections;
  let X = [], axes = [], speeds = [];

  function reseed() {
    X = []; axes = []; speeds = [];
    for (let i = 0; i < N; i++) {
      X.push(randUnit());
      axes.push(randUnit());
      speeds.push(0.1 + Math.random() * 0.3);
    }
    startingDirections = X.map(v => v.slice());
  }
  reseed();

  kSlider.addEventListener('input', () => { K = parseFloat(kSlider.value); kVal.textContent = K.toFixed(2); });
  const btns = {
    uniform: document.getElementById('lohe-uniform'),
    two: document.getElementById('lohe-two'),
    agree: document.getElementById('lohe-agree'),
  };
  function setMode(m) {
    mode = m;
    X = startingDirections.map(v => v.slice());
    for (const [name, b] of Object.entries(btns)) {
      b.classList.toggle('primary', name === m);
      b.setAttribute('aria-pressed', String(name === m));
    }
  }
  setMode(mode);
  btns.uniform.addEventListener('click', () => setMode('uniform'));
  btns.two.addEventListener('click', () => setMode('two'));
  btns.agree.addEventListener('click', () => setMode('agree'));
  document.getElementById('lohe-reseed').addEventListener('click', reseed);

  const sound = makeSoundToggle(document.getElementById('lohe-controls'), { label: 'hear the gathering' });
  const voices = makeVoices(sound, 3, { freq: 220 });
  const CHORD = [220, 277, 330];

  const modeLabel = {
    uniform: 'uniform — everyone pulls on everyone',
    two: 'two communities — wired only internally',
    agree: 'agreement-chosen — the wiring chooses itself',
  };

  function draw() {
    proj.tick(0.0032);
    loheStep(X, axes, speeds, K, mode, 0.05, 1.0);

    ctx.clearRect(0, 0, 680, 460);
    const cx = 235, cy = 215, scale = 165;
    drawWireSphere(ctx, proj, cx, cy, scale);

    const half = N / 2;
    const drawn = X.map((v, i) => ({ i, p: proj.project(v, cx, cy, scale) })).sort((a, b) => a.p.depth - b.p.depth);
    for (const { i, p } of drawn) {
      const twoTone = mode === 'two';
      ctx.globalAlpha = depthAlpha(p.depth);
      ctx.fillStyle = twoTone && i < half ? palette.blue : palette.orange;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    const R = orderParam(X);
    const nc = clusterCount(X);

    const rx = 470;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left';
    ctx.fillText('wiring:', rx, 110);
    ctx.fillStyle = palette.textSoft;
    const words = modeLabel[mode].split(' — ');
    ctx.fillText(words[0], rx, 130);
    ctx.font = 'italic 11px serif'; ctx.fillStyle = palette.textFaint;
    ctx.fillText(words[1], rx, 148);

    ctx.font = 'italic 12px serif';
    ctx.fillText('order parameter R', rx, 195);
    ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.fillRect(rx, 203, 150, 12); ctx.strokeRect(rx, 203, 150, 12);
    ctx.fillStyle = palette.blue; ctx.fillRect(rx, 203, R * 150, 12);
    ctx.font = '13px "SF Mono", monospace'; ctx.fillStyle = palette.blue;
    ctx.fillText(R.toFixed(3), rx, 234);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif';
    ctx.fillText('groups (≈26° radius)', rx, 275);
    ctx.fillStyle = palette.orange; ctx.font = '600 22px "SF Mono", monospace';
    ctx.fillText(String(nc), rx, 302);

    const local = mode === 'two'
      ? ' · blue R = ' + orderParam(X.slice(0, half)).toFixed(3) +
        ' · orange R = ' + orderParam(X.slice(half)).toFixed(3)
      : '';
    readout.textContent = 'Global R = ' + R.toFixed(3) + local + ' · groups ≈ ' + nc;

    voices.set(0, CHORD[0], R); voices.set(1, CHORD[1], R); voices.set(2, CHORD[2], R);
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG LADDER: S¹ Kuramoto and S² Lohe side by side
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-ladder');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 330);
  const kSlider = document.getElementById('ladder-k-slider');
  const kVal = document.getElementById('ladder-k-val');
  const readout = document.getElementById('ladder-readout');
  const proj = makeProjector(0.5);

  const N = 24;
  let K = parseFloat(kSlider.value);
  let thetas = [], omegas = [];
  let X = [], axes = [], speeds = [];

  function reseed() {
    thetas = []; omegas = [];
    for (let i = 0; i < N; i++) {
      thetas.push(Math.random() * Math.PI * 2);
      omegas.push((Math.random() - 0.5) * 0.8);
    }
    X = []; axes = []; speeds = [];
    for (let i = 0; i < N; i++) {
      X.push(randUnit());
      axes.push(randUnit());
      speeds.push(0.8 + Math.random() * 0.8);
    }
  }
  reseed();

  kSlider.addEventListener('input', () => { K = parseFloat(kSlider.value); kVal.textContent = K.toFixed(2); });
  document.getElementById('ladder-reseed').addEventListener('click', reseed);

  function stepCircle() {
    const dt = 0.05;
    const nt = thetas.slice();
    for (let i = 0; i < N; i++) {
      let c = 0;
      for (let j = 0; j < N; j++) { if (j !== i) c += Math.sin(thetas[j] - thetas[i]); }
      nt[i] = thetas[i] + (omegas[i] + (K / N) * c) * dt;
    }
    thetas = nt;
  }
  function circleR() {
    let cs = 0, sn = 0;
    for (const t of thetas) { cs += Math.cos(t); sn += Math.sin(t); }
    return Math.sqrt(cs * cs + sn * sn) / N;
  }

  function draw() {
    proj.tick(0.003);
    stepCircle();
    loheStep(X, axes, speeds, K, 'uniform', 0.05, 1.0);

    ctx.clearRect(0, 0, 680, 330);

    const ccx = 170, ccy = 140, cr = 95;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ccx, ccy, cr, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < N; i++) {
      const x = ccx + Math.cos(thetas[i]) * cr, y = ccy - Math.sin(thetas[i]) * cr;
      ctx.fillStyle = palette.orange;
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('S¹ — the circle (Kuramoto)', ccx, 262);

    const scx = 505, scy = 140, ss = 100;
    drawWireSphere(ctx, proj, scx, scy, ss);
    const drawn = X.map((v) => proj.project(v, scx, scy, ss)).sort((a, b) => a.depth - b.depth);
    for (const pt of drawn) {
      ctx.globalAlpha = depthAlpha(pt.depth);
      ctx.fillStyle = palette.orange;
      ctx.beginPath(); ctx.arc(pt.sx, pt.sy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('S² — the sphere (Lohe)', scx, 262);

    const R1 = circleR(), R2 = orderParam(X);
    [[ccx, R1, 'R₁'], [scx, R2, 'R₂']].forEach(([cx0, R, lab]) => {
      const bw = 150, bx = cx0 - bw / 2, by = 288;
      ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.fillRect(bx, by, bw, 10); ctx.strokeRect(bx, by, bw, 10);
      ctx.fillStyle = palette.blue; ctx.fillRect(bx, by, R * bw, 10);
      ctx.fillStyle = palette.blue; ctx.font = '11px "SF Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(`${lab} = ${R.toFixed(2)}`, bx + bw + 8, by + 9);
    });

    readout.textContent = `R₁ = ${R1.toFixed(3)} · R₂ = ${R2.toFixed(3)}`;
  }
  runWhenVisible(canvas, draw);
})();
