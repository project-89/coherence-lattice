import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices, wireEquation } from '../../common.js';

wireEquation('eq-attn', {
  alpha: {
    name: 'α_ij — normalized coupling weight',
    pronounce: '"alpha i j"',
    description: 'Effective directed coupling from token $j$ into token $i$, satisfying $\\sum_{j \\le i} \\alpha_{ij} = 1$.',
  },
  sm: {
    name: 'Causal Softmax Competition',
    pronounce: '"causal softmax of beta q-i dot k-j"',
    description: 'Boltzmann weights over allowed positions $\\ell \\le i$ controlled by inverse temperature $\\beta$. A tie stays a tie for any sharpness.',
    link: '/lohecore/03-fold-kv-and-ir-radar.html',
    linkLabel: 'Directed transport in Track 3 §03 →',
  },
  out: {
    name: 'Δx_i — head write into the residual stream',
    pronounce: '"delta x sub i"',
    description: 'For this single-head example we omit the output projection. The result is a weighted blend of value vectors $v_j$ added onto token $i$’s shared residual field.',
    link: '/curriculum/inside-a-transformer/sections/03-residual-stream.html',
    linkLabel: 'Next: Residual Stream →',
  },
});

import { steerWords } from './keyboard.js';

function canvasPos(canvas, W, e) {
  const rect = canvas.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  return [(t.clientX - rect.left) * (W / rect.width), (t.clientY - rect.top) * (W / rect.width)];
}

// FIG 1: softmax attention competition
(() => {
  const canvas = document.getElementById('canvas-attn');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const readout = document.getElementById('attn-readout');
  const slider = document.getElementById('attn-b-slider');
  const bval = document.getElementById('attn-b-val');
  let beta = parseFloat(slider.value);
  slider.addEventListener('input', () => { beta = parseFloat(slider.value); bval.textContent = beta.toFixed(1); });

  const sound = makeSoundToggle(document.getElementById('attn-controls'), { label: 'hear the competition' });

  const cx = 250, cy = 195, R = 140;
  const toks = [
    { a: 1.95, label: 'sat', listener: true },
    { a: 0.55, label: 'cat' },
    { a: 2.75, label: 'the' },
    { a: 4.10, label: 'mat' },
    { a: 5.30, label: 'on' },
  ];
  steerWords(canvas, toks, 0, (word, turn) => { word.a -= turn * Math.PI / 36; });
  const PITCH = [0, 196, 233, 262, 311];
  const voices = makeVoices(sound, toks.length - 1, { freq: 233 });

  let dragging = -1;
  function tokXY(t) { return [cx + Math.cos(t.a) * R, cy - Math.sin(t.a) * R]; }
  function onDown(e) {
    const [mx, my] = canvasPos(canvas, 680, e);
    toks.forEach((t, i) => {
      const [x, y] = tokXY(t);
      if (Math.hypot(mx - x, my - y) < 20) dragging = i;
    });
    if (dragging >= 0) e.preventDefault();
  }
  function onMove(e) {
    if (dragging < 0) return;
    const [mx, my] = canvasPos(canvas, 680, e);
    toks[dragging].a = Math.atan2(cy - my, mx - cx);
    e.preventDefault();
  }
  function onUp() { dragging = -1; }
  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  function draw() {
    ctx.clearRect(0, 0, 680, 400);
    ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    const q = toks[0].a;
    const scores = toks.slice(1).map((t) => Math.cos(t.a - q));
    let zsum = 0;
    const zs = scores.map((sc) => { const z = Math.exp(beta * sc); zsum += z; return z; });
    const w = zs.map((z) => z / zsum);

    const [lx, ly] = tokXY(toks[0]);

    toks.slice(1).forEach((t, i) => {
      const [x, y] = tokXY(t);
      ctx.strokeStyle = palette.orange;
      ctx.globalAlpha = 0.25 + 0.75 * w[i];
      ctx.lineWidth = 1 + w[i] * 14;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lx, ly); ctx.stroke();
      ctx.globalAlpha = 1;
    });

    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.setLineDash([]);

    toks.forEach((t, i) => {
      const [x, y] = tokXY(t);
      ctx.fillStyle = i === 0 ? palette.blue : palette.orange;
      ctx.beginPath(); ctx.arc(x, y, i === 0 ? 13 : 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.text; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
      ctx.fillText(t.label, x + Math.cos(t.a) * 26, y - Math.sin(t.a) * 26 + 4);
    });
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('blue = listener; its direction = query q_i', 24, 388);

    ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = palette.textSoft;
    ctx.fillText('attention of "sat":', 465, 110);
    toks.slice(1).forEach((t, i) => {
      ctx.fillStyle = palette.orange;
      ctx.fillText(`${t.label.padEnd(4)} ${(w[i] * 100).toFixed(0).padStart(3)}%`, 465, 140 + i * 24);
      ctx.globalAlpha = 0.55;
      ctx.fillRect(555, 130 + i * 24, w[i] * 100, 11);
      ctx.globalAlpha = 1;
    });

    readout.textContent = 'weights = ' + toks.slice(1).map((t, i) => `${t.label} ${(w[i] * 100).toFixed(0)}%`).join(' · ');
    toks.slice(1).forEach((_t, i) => voices.set(i, PITCH[i + 1], w[i]));
  }
  runWhenVisible(canvas, draw);
})();

// FIG 2: two heads specialize
(() => {
  const canvas = document.getElementById('canvas-heads');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);
  const readout = document.getElementById('heads-readout');
  const rowY = 190;

  const toks = [
    { label: 'the', x: 0.05, dir: 2.60 },
    { label: 'cat', x: 0.22, dir: 1.90 },
    { label: 'sat', x: 0.40, dir: 0.70, listener: true },
    { label: 'on',  x: 0.58, dir: 3.90 },
    { label: 'the', x: 0.74, dir: 2.60 },
    { label: 'mat', x: 0.92, dir: 0.55 },
  ];
  const LI = 2;
  steerWords(canvas, toks.filter((t) => !t.listener), 4, (word, turn) => {
    word.x = Math.max(0, Math.min(1, word.x + turn * 0.025));
  });
  const X0 = 70, X1 = 610;
  const tx = (t) => X0 + t.x * (X1 - X0);

  let dragging = -1;
  function onDown(e) {
    const [mx, my] = canvasPos(canvas, 680, e);
    toks.forEach((t, i) => {
      if (i !== LI && Math.hypot(mx - tx(t), my - rowY) < 20) dragging = i;
    });
    if (dragging >= 0) e.preventDefault();
  }
  function onMove(e) {
    if (dragging < 0) return;
    const [mx] = canvasPos(canvas, 680, e);
    toks[dragging].x = Math.max(0, Math.min(1, (mx - X0) / (X1 - X0)));
    e.preventDefault();
  }
  function onUp() { dragging = -1; }
  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  function softmax(scores, beta) {
    let zsum = 0;
    const zs = scores.map((s) => { const z = Math.exp(beta * s); zsum += z; return z; });
    return zs.map((z) => z / zsum);
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 380);
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X0 - 20, rowY); ctx.lineTo(X1 + 20, rowY); ctx.stroke();

    const others = toks.map((_t, i) => i).filter((i) => i !== LI);
    const wA = softmax(others.map((i) => -Math.abs(toks[i].x - toks[LI].x) * 6), 1.0);
    const wB = softmax(others.map((i) => Math.cos(toks[i].dir - toks[LI].dir)), 3.0);

    others.forEach((i, k) => {
      const x1 = tx(toks[i]), x2 = tx(toks[LI]);
      const mid = (x1 + x2) / 2;
      const span = Math.abs(x2 - x1);
      ctx.strokeStyle = palette.orange;
      ctx.globalAlpha = 0.25 + 0.75 * wA[k];
      ctx.lineWidth = 1 + wA[k] * 13;
      ctx.beginPath(); ctx.moveTo(x1, rowY - 12);
      ctx.quadraticCurveTo(mid, rowY - 30 - span * 0.35, x2, rowY - 12); ctx.stroke();
      ctx.strokeStyle = palette.blue;
      ctx.globalAlpha = 0.25 + 0.75 * wB[k];
      ctx.lineWidth = 1 + wB[k] * 13;
      ctx.beginPath(); ctx.moveTo(x1, rowY + 12);
      ctx.quadraticCurveTo(mid, rowY + 30 + span * 0.35, x2, rowY + 12); ctx.stroke();
      ctx.globalAlpha = 1;
    });

    toks.forEach((t, i) => {
      const x = tx(t);
      ctx.fillStyle = palette.bgSoft;
      ctx.strokeStyle = i === LI ? palette.blue : palette.axis;
      ctx.lineWidth = i === LI ? 3 : 1.5;
      ctx.beginPath(); ctx.arc(x, rowY, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = palette.text; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, rowY);
      ctx.lineTo(x + Math.cos(t.dir) * 9, rowY - Math.sin(t.dir) * 9); ctx.stroke();
      ctx.fillStyle = palette.text; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
      ctx.fillText(t.label, x, rowY + 34);
    });

    const topA = others[wA.indexOf(Math.max(...wA))];
    const topB = others[wB.indexOf(Math.max(...wB))];
    ctx.fillStyle = palette.orange; ctx.font = 'italic 13px serif'; ctx.textAlign = 'left';
    ctx.fillText('head A — proximity coupling', 70, 46);
    ctx.font = '12px "SF Mono", monospace';
    ctx.fillText(`top: "${toks[topA].label}" ${(Math.max(...wA) * 100).toFixed(0)}%`, 70, 66);
    ctx.fillStyle = palette.blue; ctx.font = 'italic 13px serif';
    ctx.fillText('head B — semantic direction coupling', 70, 330);
    ctx.font = '12px "SF Mono", monospace';
    ctx.fillText(`top: "${toks[topB].label}" ${(Math.max(...wB) * 100).toFixed(0)}%`, 70, 350);

    readout.textContent = `head A top = ${toks[topA].label} · head B top = ${toks[topB].label}`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG 3: causal mask
(() => {
  const canvas = document.getElementById('canvas-causal');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const readout = document.getElementById('causal-readout');
  const SENT = ['the', 'cat', 'sat', 'on', 'the', 'mat'];
  let n = 0;
  let flash = 0;

  document.getElementById('causal-next').addEventListener('click', () => {
    if (n < SENT.length) { n++; flash = 1; }
  });
  document.getElementById('causal-reset').addEventListener('click', () => { n = 0; });

  const rowY = 120, X0 = 50, X1 = 380;
  const tx = (i) => X0 + (i / (SENT.length - 1)) * (X1 - X0);
  const G0x = 470, G0y = 60, cell = 32;

  function draw() {
    flash = Math.max(0, flash - 0.02);
    ctx.clearRect(0, 0, 680, 360);

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(X0 - 15, rowY); ctx.lineTo(X1 + 15, rowY); ctx.stroke();

    for (let i = 0; i < SENT.length; i++) {
      const x = tx(i);
      if (i < n) {
        if (i === n - 1) {
          for (let j = 0; j < i; j++) {
            const x2 = tx(j);
            ctx.strokeStyle = palette.orange;
            ctx.globalAlpha = 0.5 + 0.5 * flash;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x, rowY - 12);
            ctx.quadraticCurveTo((x + x2) / 2, rowY - 40 - Math.abs(x - x2) * 0.2, x2, rowY - 12);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
        ctx.fillStyle = i === n - 1 ? palette.orange : palette.bgSoft;
        ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, rowY, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = palette.text; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
        ctx.fillText(SENT[i], x, rowY + 30);
      } else {
        ctx.strokeStyle = palette.grid; ctx.lineWidth = 1; ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.arc(x, rowY, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('newest token couples only backward', X0, rowY + 60);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('source j →', G0x + cell * 3, G0y - 28);
    ctx.save();
    ctx.translate(G0x - 26, G0y + cell * 3); ctx.rotate(-Math.PI / 2);
    ctx.fillText('listener i →', 0, 0);
    ctx.restore();
    for (let r = 0; r < SENT.length; r++) {
      for (let c = 0; c < SENT.length; c++) {
        const x = G0x + c * cell, y = G0y + r * cell;
        const allowed = c <= r;
        const active = r < n && c < n && allowed;
        ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
        ctx.strokeRect(x, y, cell - 3, cell - 3);
        if (allowed) {
          ctx.fillStyle = active ? palette.orange : palette.bgSoft;
          ctx.globalAlpha = active ? 0.75 : 0.4;
          ctx.fillRect(x, y, cell - 3, cell - 3);
          ctx.globalAlpha = 1;
        } else {
          ctx.strokeStyle = palette.grid;
          ctx.beginPath();
          ctx.moveTo(x + 3, y + cell - 6); ctx.lineTo(x + cell - 6, y + 3);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('empty upper triangle = masked future', G0x + cell * 3, G0y + cell * 6 + 22);

    readout.textContent = n === 0 ? 'tokens = 0 — press Next token arrives' :
      `tokens = ${n} — "${SENT[n - 1]}" couples to ${n - 1} earlier token(s)`;
  }
  runWhenVisible(canvas, draw);
})();
