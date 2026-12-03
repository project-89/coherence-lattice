import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices, lerpColor } from '../../common.js';
import '../glossary-terms.js';

const FREQ_SCALE = 260;

function spectrum(edges, n, k) {
  const L = Array.from({ length: n }, () => new Float64Array(n));
  for (const e of edges) {
    const a = e[0], b = e[1], w = e[2] ?? 1;
    L[a][b] -= w; L[b][a] -= w; L[a][a] += w; L[b][b] += w;
  }
  let maxdeg = 0;
  for (let i = 0; i < n; i++) maxdeg = Math.max(maxdeg, L[i][i]);
  const c = 2 * maxdeg + 1;
  const found = [];
  for (let m = 0; m < k; m++) {
    let v = Float64Array.from({ length: n }, () => Math.random() - 0.5);
    for (let it = 0; it < 3000; it++) {
      for (const f of found) {
        let d = 0;
        for (let i = 0; i < n; i++) d += v[i] * f.v[i];
        for (let i = 0; i < n; i++) v[i] -= d * f.v[i];
      }
      const w2 = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let Lv = 0;
        for (let j = 0; j < n; j++) Lv += L[i][j] * v[j];
        w2[i] = c * v[i] - Lv;
      }
      let norm = 0;
      for (let i = 0; i < n; i++) norm += w2[i] * w2[i];
      norm = Math.sqrt(norm) + 1e-12;
      for (let i = 0; i < n; i++) v[i] = w2[i] / norm;
    }
    let lam = 0;
    for (let i = 0; i < n; i++) {
      let Lv = 0;
      for (let j = 0; j < n; j++) Lv += L[i][j] * v[j];
      lam += v[i] * Lv;
    }
    found.push({ lam: Math.max(0, lam), v });
  }
  found.sort((a, b) => a.lam - b.lam);
  return found;
}

function divergingColor(v) {
  if (v > 0.03) return lerpColor(palette.textFaint, palette.blue, 0.35 + 0.65 * Math.min(1, v));
  if (v < -0.03) return lerpColor(palette.textFaint, palette.orange, 0.35 + 0.65 * Math.min(1, -v));
  return palette.textFaint;
}

// ============================================================
// FIG A: paint values, read disagreement arrows
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-paint');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const readout = document.getElementById('paint-readout');

  const n = 9;
  const gi = (r, c) => r * 3 + c;
  const edges = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    if (c < 2) edges.push([gi(r, c), gi(r, c + 1)]);
    if (r < 2) edges.push([gi(r, c), gi(r + 1, c)]);
  }
  const nbrs = Array.from({ length: n }, (_, i) => edges.filter(e => e.includes(i)).map(([a, b]) => a === i ? b : a));

  const cx0 = 180, cy0 = 90, gap = 110;
  const px = (i) => cx0 + (i % 3) * gap;
  const py = (i) => cy0 + Math.floor(i / 3) * gap;

  let x = new Float64Array(n);
  const set = (vals) => { x = Float64Array.from(vals); };
  document.getElementById('pt-equal').addEventListener('click', () => set([0.3,0.3,0.3,0.3,0.3,0.3,0.3,0.3,0.3]));
  document.getElementById('pt-rebel').addEventListener('click', () => set([0,0,0,0,1,0,0,0,0]));
  document.getElementById('pt-tilt').addEventListener('click', () => set([-0.8,-0.8,-0.8,0,0,0,0.8,0.8,0.8]));
  document.getElementById('pt-checker').addEventListener('click', () => set([1,-1,1,-1,1,-1,1,-1,1]));
  set([0,0,0,0,1,0,0,0,0]);

  let dragging = -1;
  function pointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return [
      ((e.touches ? e.touches[0].clientX : e.clientX) - rect.left) * (680 / rect.width),
      ((e.touches ? e.touches[0].clientY : e.clientY) - rect.top) * (400 / rect.height),
    ];
  }
  const pyd = (i) => py(i) - x[i] * 38;
  function down(e) {
    const [mx, my] = pointerPos(e);
    for (let i = 0; i < n; i++) if (Math.hypot(mx - px(i), my - pyd(i)) < 26) { dragging = i; e.preventDefault(); return; }
  }
  function move(e) {
    if (dragging < 0) return;
    const [, my] = pointerPos(e);
    x[dragging] = Math.max(-1, Math.min(1, (py(dragging) - my) / 38));
    e.preventDefault();
  }
  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', () => { dragging = -1; });
  canvas.addEventListener('touchstart', down, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });

  function draw() {
    ctx.clearRect(0, 0, 680, 400);
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.4;
    for (const [a, b] of edges) {
      ctx.beginPath(); ctx.moveTo(px(a), pyd(a)); ctx.lineTo(px(b), pyd(b)); ctx.stroke();
    }
    let energy = 0;
    for (const [a, b] of edges) energy += 0.5 * (x[a] - x[b]) * (x[a] - x[b]);

    for (let i = 0; i < n; i++) {
      const avg = nbrs[i].reduce((s, j) => s + x[j], 0) / nbrs[i].length;
      const dis = x[i] - avg;
      ctx.fillStyle = divergingColor(x[i]);
      ctx.beginPath(); ctx.arc(px(i), pyd(i), 17, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = Math.abs(dis) < 0.03 ? palette.green : palette.axis;
      ctx.lineWidth = Math.abs(dis) < 0.03 ? 2.5 : 1;
      ctx.beginPath(); ctx.arc(px(i), pyd(i), 17, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = palette.text; ctx.font = '11px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(x[i].toFixed(2), px(i), pyd(i) + 4);
      const len = Math.min(1.2, Math.abs(dis)) * 38;
      if (len > 3) {
        const dir = dis > 0 ? 1 : -1;
        const ax = px(i) + 30, ay = pyd(i);
        ctx.strokeStyle = palette.burgundy; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay + dir * len); ctx.stroke();
        ctx.fillStyle = palette.burgundy;
        ctx.beginPath();
        ctx.moveTo(ax, ay + dir * (len + 7));
        ctx.lineTo(ax - 5, ay + dir * len);
        ctx.lineTo(ax + 5, ay + dir * len);
        ctx.fill();
      }
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left';
    ctx.fillText('drag a node up or down · green ring = locally content (zero force)', 160, 385);
    readout.textContent = `total disagreement = ${energy.toFixed(2)}`;
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: diffusion on the two-cluster network
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-diffuse');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 420);
  const readout = document.getElementById('diffuse-readout');

  const n = 12;
  const CLUSTER_EDGES = [
    [0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[0,2],[3,5],
    [6,7],[7,8],[8,9],[9,10],[10,11],[11,6],[6,8],[7,10],[9,11],
  ];
  const BRIDGE = [2, 8];
  const EDGES = CLUSTER_EDGES.concat([BRIDGE]);
  const POS = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    POS.push([-1.05 + Math.cos(a) * 0.55, Math.sin(a) * 0.55]);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    POS.push([1.05 + Math.cos(a) * 0.55, Math.sin(a) * 0.55]);
  }
  const MODES = spectrum(EDGES, n, 5);
  const L = Array.from({ length: n }, () => new Float64Array(n));
  for (const [a, b] of EDGES) { L[a][b] -= 1; L[b][a] -= 1; L[a][a] += 1; L[b][b] += 1; }

  let x = new Float64Array(n);
  function seed(mode) {
    if (mode === 'hot') { x = new Float64Array(n); x[4] = 1.6; }
    else if (mode === 'checker') x = Float64Array.from({ length: n }, (_, i) => (i % 2 ? 0.9 : -0.9));
    else x = Float64Array.from({ length: n }, () => (Math.random() - 0.5) * 2);
    const mean = x.reduce((a, b) => a + b, 0) / n;
    for (let i = 0; i < n; i++) x[i] -= mean;
  }
  document.getElementById('df-hot').addEventListener('click', () => seed('hot'));
  document.getElementById('df-checker').addEventListener('click', () => seed('checker'));
  document.getElementById('df-random').addEventListener('click', () => seed('random'));
  seed('hot');

  const sound = makeSoundToggle(document.getElementById('diffuse-controls'), { label: 'hear it drain' });
  const NV = 4;
  const voices = makeVoices(sound, NV, { freq: 220 });

  function draw() {
    const dt = 0.006;
    const nx = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let Lx = 0;
      for (let j = 0; j < n; j++) Lx += L[i][j] * x[j];
      nx[i] = x[i] - dt * Lx;
    }
    x = nx;

    ctx.clearRect(0, 0, 680, 420);
    const cx = 220, cy = 160, s = 105;
    const px = (i) => cx + POS[i][0] * s;
    const py = (i) => cy - POS[i][1] * s;
    for (const [a, b] of EDGES) {
      const isBridge = (a === BRIDGE[0] && b === BRIDGE[1]);
      ctx.strokeStyle = isBridge ? palette.burgundy : palette.axis;
      ctx.lineWidth = isBridge ? 2.4 : 1.4;
      ctx.beginPath(); ctx.moveTo(px(a), py(a)); ctx.lineTo(px(b), py(b)); ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      const v = x[i];
      ctx.fillStyle = divergingColor(v);
      ctx.beginPath(); ctx.arc(px(i), py(i), 10 + Math.min(6, Math.abs(v) * 5), 0, Math.PI * 2); ctx.fill();
    }

    const amps = [1, 2, 3, 4].map(m => {
      let a = 0, nn = 0;
      for (let i = 0; i < n; i++) { a += MODES[m].v[i] * x[i]; nn += MODES[m].v[i] * MODES[m].v[i]; }
      return Math.abs(a) / Math.sqrt(nn);
    });
    const bx0 = 452, bw = 42, bh = 110, by = 220;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('how much of each mode remains', bx0, by - bh - 14);
    amps.forEach((a, i) => {
      const xb = bx0 + i * (bw + 14);
      const h = Math.min(1, a / 1.1) * bh;
      ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.fillRect(xb, by - bh, bw, bh); ctx.strokeRect(xb, by - bh, bw, bh);
      ctx.fillStyle = i === 0 ? palette.burgundy : palette.blue;
      if (h > 0.5) ctx.fillRect(xb, by - h, bw, h);
      ctx.fillStyle = palette.textFaint; ctx.font = '10px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`λ=${MODES[i + 1].lam.toFixed(2)}`, xb + bw / 2, by + 14);
      ctx.fillText(`mode ${i + 1}`, xb + bw / 2, by + 27);
      ctx.textAlign = 'left';
    });

    const total = amps.reduce((a, b) => a + b, 0);
    let fieldMax = 0;
    for (let i = 0; i < n; i++) fieldMax = Math.max(fieldMax, Math.abs(x[i]));
    const survivor = fieldMax > 0.03 && amps[0] > 0.02 && amps[0] / (total + 1e-9) > 0.7;
    ctx.fillStyle = survivor ? palette.burgundy : palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.fillText(fieldMax < 0.02 ? 'uniform — disagreement fully drained' : survivor ? 'mode 1 is the last survivor, as always' : 'draining…', 452, 270);

    readout.textContent = fieldMax < 0.02 ? 'flat — press a preset to re-seed'
      : total < 0.04 ? 'alive in patterns finer than the four meters — they die fastest of all'
      : `modes alive: ${amps.filter(a => a > 0.02).length} of 4`;
    amps.forEach((a, i) => voices.set(i, FREQ_SCALE * Math.sqrt(MODES[i + 1].lam), Math.min(1, a * 1.4)));
  }
  runWhenVisible(canvas, draw);
})();
