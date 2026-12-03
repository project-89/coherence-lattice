import { setupHiDPICanvas, palette } from '../../common.js';
import '../glossary-terms.js';

function mkRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function makeLattice(L, rnd) {
  const s = new Int8Array(L * L);
  for (let i = 0; i < L * L; i++) s[i] = rnd() < 0.5 ? 1 : -1;
  return s;
}
function wolff(s, L, T, nFlips, rnd) {
  const p = 1 - Math.exp(-2 / T);
  const stack = new Int32Array(L * L);
  for (let f = 0; f < nFlips; f++) {
    const seed = (rnd() * L * L) | 0;
    const target = s[seed];
    s[seed] = -target;
    let top = 0; stack[top++] = seed;
    while (top > 0) {
      const i = stack[--top];
      const x = i % L, y = (i / L) | 0;
      const nb = [((x + 1) % L) + y * L, ((x - 1 + L) % L) + y * L, x + ((y + 1) % L) * L, x + ((y - 1 + L) % L) * L];
      for (const j of nb) if (s[j] === target && rnd() < p) { s[j] = -target; stack[top++] = j; }
    }
  }
}
function metro(s, L, T, sweeps, rnd) {
  for (let sw = 0; sw < sweeps; sw++) for (let n = 0; n < L * L; n++) {
    const i = (rnd() * L * L) | 0;
    const x = i % L, y = (i / L) | 0;
    const nn = s[((x + 1) % L) + y * L] + s[((x - 1 + L) % L) + y * L] + s[x + ((y + 1) % L) * L] + s[x + ((y - 1 + L) % L) * L];
    const dE = 2 * s[i] * nn;
    if (dE <= 0 || rnd() < Math.exp(-dE / T)) s[i] = -s[i];
  }
}
function squint(s, L) {
  const M = L >> 1;
  const out = new Int8Array(M * M);
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const a = s[2 * x + 2 * y * L], b = s[2 * x + 1 + 2 * y * L], c = s[2 * x + (2 * y + 1) * L], d = s[2 * x + 1 + (2 * y + 1) * L];
    const sum = a + b + c + d;
    out[x + y * M] = sum > 0 ? 1 : sum < 0 ? -1 : a;
  }
  return out;
}
function agreement(s, L) {
  let ag = 0, tot = 0;
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const i = x + y * L;
    if (s[i] === s[((x + 1) % L) + y * L]) ag++;
    if (s[i] === s[x + ((y + 1) % L) * L]) ag++;
    tot += 2;
  }
  return ag / tot;
}
const _latCache = new Map();
function drawLattice(ctx, s, L, x0, y0, size) {
  let oc = _latCache.get(L);
  if (!oc) { oc = document.createElement('canvas'); oc.width = L; oc.height = L; _latCache.set(L, oc); }
  const octx = oc.getContext('2d');
  const img = octx.createImageData(L, L);
  for (let i = 0; i < L * L; i++) {
    const up = s[i] > 0, o = i * 4;
    img.data[o] = up ? 228 : 52; img.data[o + 1] = up ? 196 : 46; img.data[o + 2] = up ? 128 : 40; img.data[o + 3] = 255;
  }
  octx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(oc, x0, y0, size, size);
  ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, size, size);
}

const L0 = 128;
const REF = {
  cold: [0.963, 0.985, 0.997, 1.000],
  crit: [0.730, 0.641, 0.560, 0.521],
  hot:  [0.646, 0.573, 0.530, 0.506],
};
function refColors() {
  return { cold: palette.green, crit: palette.purple, hot: palette.orange };
}

function drawFlowChart(ctx, x0, y0, w, h, live, maxLevel) {
  const COLORS = refColors();
  ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w, h);
  const X = (lv) => x0 + 24 + (lv / maxLevel) * (w - 44);
  const Y = (a) => y0 + h - ((a - 0.45) / 0.57) * h;
  ctx.setLineDash([3, 4]);
  for (const [val, lab] of [[1.0, 'order'], [0.5, 'coin-flip']]) {
    ctx.strokeStyle = palette.grid;
    ctx.beginPath(); ctx.moveTo(x0, Y(val)); ctx.lineTo(x0 + w, Y(val)); ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'left';
    ctx.fillText(lab, x0 + 4, Y(val) - 3);
  }
  for (const key of ['cold', 'crit', 'hot']) {
    ctx.strokeStyle = COLORS[key]; ctx.globalAlpha = 0.4;
    ctx.beginPath();
    REF[key].slice(0, maxLevel + 1).forEach((a, i) => { i ? ctx.lineTo(X(i), Y(a)) : ctx.moveTo(X(i), Y(a)); });
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.setLineDash([]);
  for (const t of live) {
    const col = typeof t.color === 'function' ? t.color() : t.color;
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    ctx.beginPath();
    t.prof.forEach((a, i) => { i ? ctx.lineTo(X(i), Y(a)) : ctx.moveTo(X(i), Y(a)); });
    ctx.stroke();
    t.prof.forEach((a, i) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(X(i), Y(a), 3.5, 0, Math.PI * 2); ctx.fill();
    });
  }
  ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'center';
  for (let lv = 0; lv <= maxLevel; lv++) ctx.fillText(String(lv), X(lv), y0 + h + 12);
  ctx.fillText('squint level', x0 + w / 2, y0 + h + 24);
}

// ============================================================
// FIG A: three fates
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-fates');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 470);
  const readout = document.getElementById('ft-readout');
  const rnd = mkRng(31);
  const TEMPS = [['cold', 1.8], ['crit', 2.27], ['hot', 3.6]];
  let lv = 0, lattices = {}, profs = {};

  function prep() {
    lv = 0;
    for (const [key, T] of TEMPS) {
      const s = makeLattice(L0, rnd);
      wolff(s, L0, T, 350, rnd);
      metro(s, L0, T, 2, rnd);
      lattices[key] = [s];
      profs[key] = [agreement(s, L0)];
    }
  }
  prep();

  document.getElementById('ft-squint').addEventListener('click', () => {
    if (lv >= 3) return;
    for (const [key] of TEMPS) {
      const s = squint(lattices[key][lv], L0 >> lv);
      lattices[key][lv + 1] = s;
      profs[key].push(agreement(s, L0 >> (lv + 1)));
    }
    lv++;
    draw();
  });
  document.getElementById('ft-reset').addEventListener('click', () => { prep(); draw(); });

  function draw() {
    const COLORS = refColors();
    ctx.clearRect(0, 0, 680, 470);
    const labels = { cold: 'cold (T=1.8)', crit: 'near the transition (T≈2.27)', hot: 'hot (T=3.6)' };
    TEMPS.forEach(([key], i) => {
      const x0 = 20 + i * 220;
      drawLattice(ctx, lattices[key][lv], L0 >> lv, x0, 22, 200);
      ctx.fillStyle = COLORS[key]; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
      ctx.fillText(labels[key], x0 + 100, 14);
    });
    drawFlowChart(ctx, 20, 260, 640, 160, TEMPS.map(([key]) => ({ color: () => refColors()[key], prof: profs[key] })), 3);
    readout.textContent = `level ${lv}` + (lv >= 3 ? ' — out of pixels; press New samples' : '');
  }
  draw();
  document.addEventListener('themechange', draw);
})();

// ============================================================
// FIG B: hunt the special temperature
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-hunt');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 330);
  const readout = document.getElementById('hunt-readout');
  const slider = document.getElementById('hunt-t-slider');
  const tval = document.getElementById('hunt-t-val');
  const rnd = mkRng(53);
  let T = parseFloat(slider.value);
  slider.addEventListener('input', () => { T = parseFloat(slider.value); tval.textContent = T.toFixed(2); });

  let trace = null, verdict = 'verdict = —';
  document.getElementById('hunt-run').addEventListener('click', () => {
    const s0 = makeLattice(L0, rnd);
    wolff(s0, L0, T, 350, rnd);
    metro(s0, L0, T, 2, rnd);
    const prof = [agreement(s0, L0)];
    let s = s0, l = L0;
    for (let k = 0; k < 2; k++) { s = squint(s, l); l >>= 1; prof.push(agreement(s, l)); }
    trace = { color: () => palette.blue, prof };
    const aEnd = prof[2];
    verdict = aEnd >= 0.90 ? `T=${T.toFixed(2)}: committed to ORDER (a → ${aEnd.toFixed(3)})`
            : aEnd <= 0.55 ? `T=${T.toFixed(2)}: committed to NOISE (a → ${aEnd.toFixed(3)})`
            : `T=${T.toFixed(2)}: still undecided after 2 squints (a = ${aEnd.toFixed(3)}) — near the fixed point`;
    draw();
  });

  function draw() {
    ctx.clearRect(0, 0, 680, 330);
    drawFlowChart(ctx, 20, 20, 640, 260, trace ? [trace] : [], 2);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('faint dashed curves: reference fates · your run draws in blue', 340, 316);
    readout.textContent = verdict;
  }
  draw();
  document.addEventListener('themechange', draw);
})();
