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
function blob(L, rnd) {
  const s = new Int8Array(L * L);
  const waves = Array.from({ length: 5 }, () => ({ kx: (rnd() - 0.5) * 0.22, ky: (rnd() - 0.5) * 0.22, ph: rnd() * Math.PI * 2 }));
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    let v = 0;
    for (const w of waves) v += Math.cos(w.kx * x + w.ky * y + w.ph);
    s[x + y * L] = v > 0 ? 1 : -1;
  }
  return s;
}

const L0 = 128;

// ============================================================
// FIG A: squint the thermal lattice
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-squint');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 430);
  const readout = document.getElementById('sq-readout');
  const rnd = mkRng(1234);

  let base = null, levels = [], cur = 0;
  function brew() {
    base = makeLattice(L0, rnd);
    wolff(base, L0, 2.0, 350, rnd);
    metro(base, L0, 2.0, 2, rnd);
    levels = [base]; cur = 0;
  }
  brew();

  document.getElementById('sq-squint').addEventListener('click', () => {
    const s = levels[cur], l = L0 >> cur;
    if (l <= 8) return;
    levels[cur + 1] = squint(s, l);
    cur++;
    draw();
  });
  document.getElementById('sq-reset').addEventListener('click', () => { cur = 0; draw(); });
  document.getElementById('sq-new').addEventListener('click', () => { brew(); draw(); });

  function draw() {
    ctx.clearRect(0, 0, 680, 430);
    const l = L0 >> cur;
    drawLattice(ctx, levels[cur], l, 148, 18, 384);
    const a = agreement(levels[cur], l);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText(cur === 0 ? 'the microscope view' : `after ${cur} squint${cur > 1 ? 's' : ''} — each cell was ${1 << cur}×${1 << cur} cells`, 340, 424);
    readout.textContent = `level ${cur} · ${l}×${l} · a = ${a.toFixed(3)}`;
  }
  draw();
  document.addEventListener('themechange', draw);
})();

// ============================================================
// FIG B: structure vs noise
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-svn');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const readout = document.getElementById('svn-readout');
  const rnd = mkRng(77);

  let sLv = [], nLv = [], cur = 0;
  function reset() {
    sLv = [blob(L0, rnd)];
    nLv = [makeLattice(L0, rnd)];
    cur = 0;
  }
  reset();

  document.getElementById('svn-squint').addEventListener('click', () => {
    const l = L0 >> cur;
    if (l <= 16) return;
    sLv[cur + 1] = squint(sLv[cur], l);
    nLv[cur + 1] = squint(nLv[cur], l);
    cur++;
    draw();
  });
  document.getElementById('svn-reset').addEventListener('click', () => { reset(); draw(); });

  function draw() {
    ctx.clearRect(0, 0, 680, 400);
    const l = L0 >> cur;
    drawLattice(ctx, sLv[cur], l, 30, 30, 290);
    drawLattice(ctx, nLv[cur], l, 360, 30, 290);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('structure — blobs bigger than the blur', 175, 348);
    ctx.fillText('noise — nothing bigger than a cell', 505, 348);
    const as = agreement(sLv[cur], l), an = agreement(nLv[cur], l);
    readout.innerHTML = `level ${cur} &middot; a<sub>structure</sub> = ${as.toFixed(3)} &middot; a<sub>noise</sub> = ${an.toFixed(3)}`;
  }
  draw();
  document.addEventListener('themechange', draw);
})();
