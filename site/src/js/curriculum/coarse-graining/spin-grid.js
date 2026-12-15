// The three chapters use the same periodic square grid and the same tie convention.
// Spins ±1, nearest-neighbour ferromagnetic coupling and Boltzmann constant set to one.
import { palette } from '../../common.js';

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

function caStep(s, L, q, rnd) {
  const out = new Int8Array(L * L);
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const i = x + y * L;
    const vote = s[i] + s[((x + 1) % L) + y * L] + s[((x - 1 + L) % L) + y * L] + s[x + ((y + 1) % L) * L] + s[x + ((y - 1 + L) % L) * L];
    let v = vote > 0 ? 1 : -1;
    if (rnd() < q) v = -v;
    out[i] = v;
  }
  return out;
}
function runThermal(start, L, rnd) { const s = Int8Array.from(start); metro(s, L, 1.8, 80, rnd); return s; }
function runVoting(start, L, rnd) { let s = Int8Array.from(start); for (let k = 0; k < 150; k++) s = caStep(s, L, 0.02, rnd); return s; }


// These are finite illustrative samples, with no convergence claim. Local sweeps
// let clusters form before the Wolff moves, particularly near the critical point.
function sample(T, rnd) {
  const s = makeLattice(L0, rnd);
  metro(s, L0, T, 30, rnd);
  wolff(s, L0, T, 128, rnd);
  metro(s, L0, T, 2, rnd);
  return s;
}

function profile(s, n) {
  let size = L0;
  const values = [agreement(s, size)];
  for (let step = 0; step < n; step++) {
    s = squint(s, size);
    size >>= 1;
    values.push(agreement(s, size));
  }
  return values;
}

export { L0, mkRng, makeLattice, squint, agreement, blob, sample, profile, drawLattice, runThermal, runVoting };
