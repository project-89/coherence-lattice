import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';

import { steerArrow } from './keyboard.js';

function canvasPos(canvas, W, e) {
  const rect = canvas.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  return [(t.clientX - rect.left) * (W / rect.width), (t.clientY - rect.top) * (W / rect.width)];
}

const WORDS = [
  ['sun',   0.00,  1.00], ['day',   0.87,  0.50], ['warm',  0.71, -0.71],
  ['fire',  0.00, -0.95], ['cold', -0.81, -0.59], ['night', -0.95, 0.31],
  ['moon', -0.31,  0.31],
];

// FIG 1: token arrow
(() => {
  const canvas = document.getElementById('canvas-token');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);
  const readout = document.getElementById('token-readout');
  const cx = 240, cy = 170, s = 120;
  let ax = 0.55, ay = 0.65;
  steerArrow(canvas, () => [ax, ay], (x, y) => { ax = x; ay = y; }, 0.01, 1.35);
  let dragging = false;

  function onDown(e) { dragging = true; onMove(e); e.preventDefault(); }
  function onMove(e) {
    if (!dragging) return;
    const [mx, my] = canvasPos(canvas, 680, e);
    ax = (mx - cx) / s; ay = (cy - my) / s;
    const L = Math.hypot(ax, ay);
    if (L < 0.01) { ax = 0.01; ay = 0; }
    if (L > 1.35) { ax = ax / L * 1.35; ay = ay / L * 1.35; }
    e.preventDefault();
  }
  function onUp() { dragging = false; }
  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  function draw() {
    ctx.clearRect(0, 0, 680, 340);

    WORDS.forEach(([w, x, y]) => {
      ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + x * s, cy - y * s); ctx.stroke();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
      ctx.fillText(w, cx + x * s * 1.13, cy - y * s * 1.13 + 4);
    });

    const L = Math.hypot(ax, ay) + 1e-9;
    let best = 0, bestDot = -2;
    WORDS.forEach(([, x, y], i) => {
      const wn = Math.hypot(x, y) + 1e-9;
      const d = (ax * x + ay * y) / (L * wn);
      if (d > bestDot) { bestDot = d; best = i; }
    });
    const [bw, bx, by] = WORDS[best];
    ctx.strokeStyle = palette.green; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + bx * s, cy - by * s); ctx.stroke();

    ctx.strokeStyle = palette.orange; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + ax * s, cy - ay * s); ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(cx + ax * s, cy - ay * s, 8, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = palette.textSoft; ctx.font = '15px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText('this token =', 470, 120);
    ctx.fillStyle = palette.orange;
    ctx.fillText(`[ ${ax.toFixed(2)},`, 490, 148);
    ctx.fillText(`  ${ay.toFixed(2)} ]`, 490, 172);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif';
    ctx.fillText('two numbers here;', 470, 205);
    ctx.fillText('hundreds in real spaces', 470, 222);
    ctx.fillStyle = palette.green; ctx.font = '13px "SF Mono", monospace';
    ctx.fillText(`closest: "${bw}" (${bestDot.toFixed(2)})`, 470, 252);

    readout.textContent = `arrow = [${ax.toFixed(2)}, ${ay.toFixed(2)}] — closest: "${bw}" (${bestDot.toFixed(2)})`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG 2: neighborhood playground
(() => {
  const canvas = document.getElementById('canvas-hood');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);
  const readout = document.getElementById('hood-readout');
  const cx = 220, cy = 195, s = 140;

  const HOOD = [
    ['summer', 0.92,  0.34, 'warm'], ['sun',    0.72,  0.66, 'warm'],
    ['warm',   0.99,  0.05, 'warm'], ['fire',   0.86, -0.20, 'warm'],
    ['ice',   -0.87, -0.46, 'cold'], ['snow',  -0.70, -0.68, 'cold'],
    ['winter', -0.97, -0.22, 'cold'], ['frost', -0.55, -0.82, 'cold'],
    ['moon',  -0.60,  0.78, 'sky'],  ['star',  -0.30,  0.94, 'sky'],
    ['night', -0.80,  0.58, 'sky'],  ['dusk',  -0.06,  0.99, 'sky'],
  ];
  const DIST_COLOR = { warm: 'orange', cold: 'blue', sky: 'purple' };

  let px = 0.5, py = -0.4;
  steerArrow(canvas, () => [px, py], (x, y) => { px = x; py = y; }, 0.01, 1.2);
  let dragging = false;
  function onDown(e) { dragging = true; onMove(e); e.preventDefault(); }
  function onMove(e) {
    if (!dragging) return;
    const [mx, my] = canvasPos(canvas, 680, e);
    px = (mx - cx) / s; py = (cy - my) / s;
    const L = Math.hypot(px, py);
    if (L < 0.01) { px = 0.01; py = 0; }
    if (L > 1.2) { px = px / L * 1.2; py = py / L * 1.2; }
    e.preventDefault();
  }
  function onUp() { dragging = false; }
  canvas.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  canvas.addEventListener('touchstart', onDown, { passive: false });
  window.addEventListener('touchmove', onMove, { passive: false });
  window.addEventListener('touchend', onUp);

  function draw() {
    ctx.clearRect(0, 0, 680, 380);

    ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke();

    const L = Math.hypot(px, py) + 1e-9;
    const ranked = HOOD.map(([w, x, y, d]) => {
      const wn = Math.hypot(x, y) + 1e-9;
      return { w, x, y, d, dot: (px * x + py * y) / (L * wn) };
    }).sort((a, b) => b.dot - a.dot);

    HOOD.forEach(([w, x, y, d]) => {
      ctx.fillStyle = palette[DIST_COLOR[d]];
      ctx.beginPath(); ctx.arc(cx + x * s, cy - y * s, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
      ctx.fillText(w, cx + x * s, cy - y * s - 9);
    });

    ctx.strokeStyle = palette.orange; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + px * s, cy - py * s); ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(cx + px * s, cy - py * s, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('probe (drag)', cx + px * s, cy - py * s + 22);

    ctx.fillStyle = palette.textSoft; ctx.font = 'italic 13px serif'; ctx.textAlign = 'left';
    ctx.fillText('neighborhood, ranked by cosine:', 420, 60);
    ranked.slice(0, 8).forEach((r, i) => {
      const y = 90 + i * 30;
      ctx.fillStyle = palette[DIST_COLOR[r.d]];
      ctx.font = '13px "SF Mono", monospace';
      ctx.fillText(`${r.w.padEnd(7)} ${r.dot >= 0 ? '+' : ''}${r.dot.toFixed(2)}`, 420, y);
      const bw = Math.max(0, r.dot) * 110;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(560, y - 10, bw, 11);
      ctx.globalAlpha = 1;
    });

    readout.textContent = `top = ${ranked[0].w}, ${ranked[1].w}, ${ranked[2].w} — ${ranked[0].d === 'sky' ? 'night-sky' : ranked[0].d} district`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG 3: one word, many contexts
(() => {
  const canvas = document.getElementById('canvas-context');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const readout = document.getElementById('ctx-readout');
  const cx = 340, cy = 190, s = 130;

  const SCENE = [
    ['ice',    -0.93,  0.25, 'blue'], ['winter', -0.85, -0.35, 'blue'], ['chill', -0.99, -0.05, 'blue'],
    ['great',   0.90,  0.32, 'green'], ['nice',   0.97, -0.12, 'green'], ['fun',    0.84, -0.44, 'green'],
  ];
  const STORED = [0.0, 0.95];
  const TARGET_A = [-0.90, 0.05];
  const TARGET_B = [0.92, 0.02];
  let wx = STORED[0], wy = STORED[1];
  let tx = STORED[0], ty = STORED[1];
  let mode = 'none';

  const btnA = document.getElementById('ctx-a');
  const btnB = document.getElementById('ctx-b');
  const btnR = document.getElementById('ctx-reset');
  function setPrimary(b) { [btnA, btnB].forEach((x) => x.classList.remove('primary')); if (b) b.classList.add('primary'); }
  btnA.addEventListener('click', () => { tx = TARGET_A[0]; ty = TARGET_A[1]; mode = 'temperature'; setPrimary(btnA); });
  btnB.addEventListener('click', () => { tx = TARGET_B[0]; ty = TARGET_B[1]; mode = 'praise'; setPrimary(btnB); });
  btnR.addEventListener('click', () => { tx = STORED[0]; ty = STORED[1]; mode = 'none'; setPrimary(null); });

  function draw() {
    wx += (tx - wx) * 0.06; wy += (ty - wy) * 0.06;

    ctx.clearRect(0, 0, 680, 360);
    ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke();

    SCENE.forEach(([w, x, y, c]) => {
      ctx.fillStyle = palette[c];
      ctx.beginPath(); ctx.arc(cx + x * s, cy - y * s, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
      ctx.fillText(w, cx + x * s, cy - y * s - 9);
    });
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('temperature district', cx - s * 0.75, cy + s * 0.62);
    ctx.fillText('praise district', cx + s * 0.75, cy + s * 0.62);

    ctx.strokeStyle = palette.textFaint; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + STORED[0] * s, cy - STORED[1] * s); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif';
    ctx.fillText('stored "cool"', cx + STORED[0] * s, cy - STORED[1] * s - 12);

    ctx.strokeStyle = palette.orange; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + wx * s, cy - wy * s); ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(cx + wx * s, cy - wy * s, 8, 0, Math.PI * 2); ctx.fill();

    const L = Math.hypot(wx, wy) + 1e-9;
    let best = null, bestDot = -2;
    SCENE.forEach(([w, x, y]) => {
      const d = (wx * x + wy * y) / (L * (Math.hypot(x, y) + 1e-9));
      if (d > bestDot) { bestDot = d; best = w; }
    });
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(`context: ${mode}`, 24, 40);
    ctx.fillText(`reads as: near "${best}"`, 24, 64);

    readout.textContent = `context = ${mode} — "cool" reads near "${best}" (${bestDot.toFixed(2)})`;
  }
  runWhenVisible(canvas, draw);
})();
