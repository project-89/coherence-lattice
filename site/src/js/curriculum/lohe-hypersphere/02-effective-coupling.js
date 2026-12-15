import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';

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
  const SEG = 40;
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

const TOPK = 5;
function chooseTopK(X) {
  const sets = [];
  for (let i = 0; i < X.length; i++) {
    const sims = [];
    for (let j = 0; j < X.length; j++) { if (j !== i) sims.push([dot(X[i], X[j]), j]); }
    sims.sort((a, b) => b[0] - a[0]);
    sets.push(sims.slice(0, TOPK).map(t => t[1]));
  }
  return sets;
}
function stepWithSets(X, axes, speeds, sets, K, eta) {
  const NX = [];
  for (let i = 0; i < X.length; i++) {
    const xi = X[i];
    const pull = [0, 0, 0];
    for (const j of sets[i]) {
      const kij = K / TOPK;
      const d = dot(xi, X[j]);
      pull[0] += kij * (X[j][0] - d * xi[0]);
      pull[1] += kij * (X[j][1] - d * xi[1]);
      pull[2] += kij * (X[j][2] - d * xi[2]);
    }
    const w = cross(axes[i], xi);
    const sp = speeds[i];
    NX.push(norm3([
      xi[0] + eta * (pull[0] + sp * w[0]),
      xi[1] + eta * (pull[1] + sp * w[1]),
      xi[2] + eta * (pull[2] + sp * w[2]),
    ]));
  }
  for (let i = 0; i < X.length; i++) X[i] = NX[i];
}
function coPairs(X) {
  const set = new Set();
  for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) {
    if (dot(X[i], X[j]) > 0.9) set.add(i * 1000 + j);
  }
  return set;
}
function memoryOf(X, pre) {
  const now = coPairs(X);
  let inter = 0;
  for (const k of now) if (pre.has(k)) inter++;
  const uni = now.size + pre.size - inter;
  return uni ? inter / uni : 1;
}

// ============================================================
// FIG A: live K matrix with bond inspector
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-matrix');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const kSlider = document.getElementById('mx-k-slider');
  const kVal = document.getElementById('mx-k-val');
  const readout = document.getElementById('mx-readout');
  const proj = makeProjector(0.5);

  const N = 18;
  let K = parseFloat(kSlider.value);
  let X = [], axes = [], speeds = [];
  let sets = [];
  const churnWin = [];
  let picked = null;

  const CELL = 13, GX = 415, GY = 96;

  canvas.tabIndex = 0;
  canvas.setAttribute('aria-keyshortcuts', 'ArrowUp ArrowDown ArrowLeft ArrowRight');
  canvas.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const di = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
    const dj = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
    if (!di && !dj) return;
    event.preventDefault();
    const { i, j } = picked ?? { i: 0, j: 0 };
    let row = (i + N + di) % N;
    let col = (j + N + dj) % N;
    if (row === col) {
      row = (row + N + di) % N;
      col = (col + N + dj) % N;
    }
    picked = { i: row, j: col };
  });

  function reseed() {
    X = []; axes = []; speeds = [];
    for (let i = 0; i < N; i++) {
      X.push(randUnit());
      axes.push(randUnit());
      speeds.push(0.1 + Math.random() * 0.3);
    }
    churnWin.length = 0;
    picked = null;
  }
  reseed();

  kSlider.addEventListener('input', () => { K = parseFloat(kSlider.value); kVal.textContent = K.toFixed(2); });
  document.getElementById('mx-reseed').addEventListener('click', reseed);

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (680 / rect.width);
    const y = (e.clientY - rect.top) * (440 / rect.height);
    const j = Math.floor((x - GX) / CELL), i = Math.floor((y - GY) / CELL);
    if (i >= 0 && i < N && j >= 0 && j < N && i !== j) picked = { i, j };
    else picked = null;
  });

  function draw() {
    proj.tick(0.003);
    sets = chooseTopK(X);
    stepWithSets(X, axes, speeds, sets, K, 0.05);
    sets = chooseTopK(X);

    const flat = new Set();
    for (let i = 0; i < N; i++) for (const j of sets[i]) flat.add(i * N + j);
    // Compare two equal-size sets. Count each changed link once and
    // keep the time window independent of the device refresh rate.
    churnWin.push(flat);
    if (churnWin.length > 31) churnWin.shift();
    let changed = 0;
    for (const k of flat) if (!churnWin[0].has(k)) changed++;
    const churn = changed / flat.size;

    ctx.clearRect(0, 0, 680, 440);

    const cx = 195, cy = 205, scale = 150;
    drawWireSphere(ctx, proj, cx, cy, scale);
    const pts = X.map(v => proj.project(v, cx, cy, scale));
    if (picked) {
      const a = pts[picked.i], b = pts[picked.j];
      ctx.strokeStyle = palette.green; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }
    const order = pts.map((p, i) => ({ i, p })).sort((a, b) => a.p.depth - b.p.depth);
    for (const { i, p } of order) {
      const isP = picked && (i === picked.i || i === picked.j);
      ctx.globalAlpha = depthAlpha(p.depth);
      ctx.fillStyle = isP ? palette.green : palette.orange;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, isP ? 6.5 : 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(GX - 0.5, GY - 0.5, N * CELL + 1, N * CELL + 1);
    for (let i = 0; i < N; i++) {
      for (const j of sets[i]) {
        const agree = Math.max(0, dot(X[i], X[j]));
        ctx.save();
        ctx.fillStyle = palette.orange;
        ctx.globalAlpha = 0.18 + 0.72 * agree;
        ctx.fillRect(GX + j * CELL, GY + i * CELL, CELL - 1, CELL - 1);
        ctx.restore();
      }
      ctx.fillStyle = palette.grid;
      ctx.fillRect(GX + i * CELL, GY + i * CELL, CELL - 1, CELL - 1);
    }
    if (picked) {
      ctx.strokeStyle = palette.green; ctx.lineWidth = 2;
      ctx.strokeRect(GX + picked.j * CELL - 1, GY + picked.i * CELL - 1, CELL + 1, CELL + 1);
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('the coupling matrix K, live', GX, GY - 26);
    ctx.fillText('row i listens to column j · click a lit cell', GX, GY - 11);

    const mby = GY + N * CELL + 22;
    ctx.fillText('links changed over recent steps', GX, mby - 6);
    ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis;
    ctx.fillRect(GX, mby, 180, 10); ctx.strokeRect(GX, mby, 180, 10);
    ctx.fillStyle = palette.burgundy;
    ctx.fillRect(GX, mby, churn * 180, 10);

    if (picked) {
      const agree = dot(X[picked.i], X[picked.j]);
      const listening = sets[picked.i].includes(picked.j);
      ctx.fillStyle = palette.green; ctx.font = '12px "SF Mono", monospace';
      ctx.fillText(`bond ${picked.i}→${picked.j}: agreement ${agree.toFixed(2)}`, GX, mby + 34);
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif';
      ctx.fillText(listening ? `K = ${(K / TOPK).toFixed(2)} — among ${picked.i}'s chosen five` : `K = 0 right now — not among ${picked.i}'s chosen five`, GX, mby + 50);
    }

    readout.textContent = `churn = ${(churn * 100).toFixed(0)}% of links changed over ${churnWin.length - 1} steps` +
      (picked ? ` · row ${picked.i}, column ${picked.j}, coupling ${(sets[picked.i].includes(picked.j) ? K / TOPK : 0).toFixed(2)}` : '');
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: living vs quenched
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-quench');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 430);
  const readout = document.getElementById('q-readout');
  const proj = makeProjector(0.5);

  const N = 36, K = 1.4;
  let L = {}, R = {};
  let frozenSets = null;
  let preL = null, preR = null;

  function seedBoth() {
    const X = [], axes = [], speeds = [];
    for (let i = 0; i < N; i++) {
      X.push(randUnit());
      axes.push(randUnit());
      speeds.push(0.1 + Math.random() * 0.3);
    }
    L = { X: X.map(v => v.slice()), axes: axes.map(v => v.slice()), speeds: speeds.slice() };
    R = { X: X.map(v => v.slice()), axes: axes.map(v => v.slice()), speeds: speeds.slice() };
    frozenSets = null;
    preL = null; preR = null;
    document.getElementById('q-freeze').disabled = false;
  }
  seedBoth();

  document.getElementById('q-freeze').addEventListener('click', () => {
    frozenSets = chooseTopK(R.X);
    document.getElementById('q-freeze').disabled = true;
  });
  document.getElementById('q-kick').addEventListener('click', () => {
    preL = coPairs(L.X);
    preR = coPairs(R.X);
    for (let i = 0; i < N; i++) {
      const kick = [gauss() * 0.9, gauss() * 0.9, gauss() * 0.9];
      L.X[i] = norm3([L.X[i][0] + kick[0], L.X[i][1] + kick[1], L.X[i][2] + kick[2]]);
      R.X[i] = norm3([R.X[i][0] + kick[0], R.X[i][1] + kick[1], R.X[i][2] + kick[2]]);
    }
  });
  document.getElementById('q-reset').addEventListener('click', seedBoth);

  function drawPop(pop, sets, pre, cx, cy, scale, label, state, color) {
    drawWireSphere(ctx, proj, cx, cy, scale);
    const pts = pop.X.map(v => proj.project(v, cx, cy, scale));
    ctx.lineWidth = 1;
    for (let i = 0; i < pop.X.length; i++) {
      for (const j of sets[i]) {
        if (j < i && sets[j] && sets[j].includes(i)) continue;
        const a = pts[i], b = pts[j];
        ctx.globalAlpha = 0.3 * depthAlpha((a.depth + b.depth) / 2);
        ctx.strokeStyle = color;
        ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    const order = pts.slice().sort((a, b) => a.depth - b.depth);
    for (const p of order) {
      ctx.globalAlpha = depthAlpha(p.depth);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText(label, cx, 320);
    ctx.font = 'italic 11px serif';
    ctx.fillText(state, cx, 336);
    const bw = 170, bx = cx - bw / 2, by = 352;
    ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.fillRect(bx, by, bw, 11); ctx.strokeRect(bx, by, bw, 11);
    let M = null;
    if (pre) {
      M = memoryOf(pop.X, pre);
      ctx.fillStyle = color;
      ctx.fillRect(bx, by, M * bw, 11);
    }
    ctx.font = '12px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = pre ? color : palette.textFaint;
    ctx.fillText(pre ? `arrangement memory = ${(M * 100).toFixed(0)}%` : 'arrangement memory: kick to measure', cx, by + 30);
    return M;
  }

  function draw() {
    proj.tick(0.003);
    const lSets = chooseTopK(L.X);
    stepWithSets(L.X, L.axes, L.speeds, lSets, K, 0.05);
    const rSets = frozenSets || chooseTopK(R.X);
    stepWithSets(R.X, R.axes, R.speeds, rSets, K, 0.05);

    ctx.clearRect(0, 0, 680, 430);
    const ML = drawPop(L, lSets, preL, 175, 165, 125, 'living — re-choosing every instant', frozenSets ? 'unquenched control' : 'both still living', palette.blue);
    const MR = drawPop(R, rSets, preR, 505, 165, 125, frozenSets ? 'frozen — wiring is a snapshot' : 'living (press Quench)', frozenSets ? 'quenched' : 'identical twin, for now', palette.orange);

    readout.textContent = preL
      ? `arrangement memory: living ${(ML * 100).toFixed(0)}% · right ${(MR * 100).toFixed(0)}%${frozenSets ? ' (frozen)' : ''}`
      : `arrangement memory: living — · right —${frozenSets ? ' (frozen)' : ''}`;
  }
  runWhenVisible(canvas, draw);
})();
