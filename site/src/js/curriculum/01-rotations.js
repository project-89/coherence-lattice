import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices, wireEquation } from '../common.js';

wireEquation('eq-rotations', {
  iso: {
    name: 'Isometry under rotation',
    pronounce: '"norm of R u minus R v equals norm of u minus v"',
    description: 'Because $R^\\top R = I$, $(Ru - Rv)^\\top(Ru - Rv) = (u - v)^\\top R^\\top R (u - v) = \\|u - v\\|_2^2$. Internal distances never change.',
  },
  dot: {
    name: 'Inner product as cosine agreement',
    pronounce: '"R u dot R v equals u dot v"',
    description: 'For unit vectors on $S^{D-1}$, $u \\cdot v = \\cos\\theta$. Preserved identically under any orthogonal transformation $R$.',
  },
  so: {
    name: 'SO(D) — Special Orthogonal Group',
    pronounce: '"S-O of D"',
    description: 'All $D \\times D$ matrices satisfying $R^\\top R = I$ and $\\det R = +1$. Closed-form Procrustes solves for the optimal $Q^\\star$ in one SVD.',
    link: '/curriculum/sections/svd-procrustes.html',
    linkLabel: 'Solve automatically in SVD & Procrustes →',
  },
});

const STARS = [
  [0.00, 1.00], [0.87, 0.50], [0.71, -0.71], [0.00, -0.95],
  [-0.81, -0.59], [-0.95, 0.31], [-0.31, 0.31],
];
const LABELS = ['sun', 'day', 'warm', 'fire', 'cold', 'night', 'moon'];

function rot(p, a) {
  return [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
}

// FIG A: rigid rotation preserves internal distances
(() => {
  const canvas = document.getElementById('canvas-rigid');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);
  const slider = document.getElementById('rigid-a-slider');
  const aval = document.getElementById('rigid-a-val');
  let ang = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => { ang = parseFloat(slider.value) * Math.PI / 180; aval.textContent = slider.value + '°'; draw(); });
  slider.addEventListener('change', () => { ang = parseFloat(slider.value) * Math.PI / 180; aval.textContent = slider.value + '°'; draw(); });

  const PAIRS = [[0, 3], [1, 5], [2, 6]];

  function draw() {
    ctx.clearRect(0, 0, 680, 340);
    const cx = 240, cy = 170, s = 120;
    const pts = STARS.map((p) => rot(p, ang));

    ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        ctx.beginPath();
        ctx.moveTo(cx + pts[i][0] * s, cy - pts[i][1] * s);
        ctx.lineTo(cx + pts[j][0] * s, cy - pts[j][1] * s);
        ctx.stroke();
      }
    }
    const colors = [palette.orange, palette.blue, palette.burgundy];
    PAIRS.forEach(([i, j], k) => {
      ctx.strokeStyle = colors[k]; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + pts[i][0] * s, cy - pts[i][1] * s);
      ctx.lineTo(cx + pts[j][0] * s, cy - pts[j][1] * s);
      ctx.stroke();
    });
    pts.forEach((p, i) => {
      ctx.fillStyle = palette.text;
      ctx.beginPath(); ctx.arc(cx + p[0] * s, cy - p[1] * s, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
      ctx.fillText(LABELS[i], cx + p[0] * s, cy - p[1] * s - 10);
    });

    ctx.textAlign = 'left';
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif';
    ctx.fillText('internal distances:', 470, 110);
    PAIRS.forEach(([i, j], k) => {
      const d = Math.hypot(STARS[i][0] - STARS[j][0], STARS[i][1] - STARS[j][1]);
      ctx.fillStyle = colors[k];
      ctx.font = '13px "SF Mono", monospace';
      ctx.fillText(`${LABELS[i]}↔${LABELS[j]}  ${d.toFixed(3)}`, 470, 140 + k * 26);
    });
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif';
    ctx.fillText('— invariant at every angle', 470, 224);
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: dot product as shadow / agreement
(() => {
  const canvas = document.getElementById('canvas-dot');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);
  const slider = document.getElementById('dot-a-slider');
  const aval = document.getElementById('dot-a-val');
  let ang = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => { ang = parseFloat(slider.value) * Math.PI / 180; aval.textContent = slider.value + '°'; draw(); });
  slider.addEventListener('change', () => { ang = parseFloat(slider.value) * Math.PI / 180; aval.textContent = slider.value + '°'; draw(); });

  const sound = makeSoundToggle(document.getElementById('dot-controls'), { label: 'hear the agreement' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  function draw() {
    ctx.clearRect(0, 0, 680, 340);
    const cx = 250, cy = 200, L = 130;

    ctx.strokeStyle = palette.blue; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + L, cy); ctx.stroke();
    ctx.fillStyle = palette.blue;
    ctx.beginPath(); ctx.moveTo(cx + L + 10, cy); ctx.lineTo(cx + L - 4, cy - 7); ctx.lineTo(cx + L - 4, cy + 7); ctx.fill();
    ctx.font = 'italic 13px serif'; ctx.textAlign = 'left';
    ctx.fillText('A', cx + L + 16, cy + 4);

    const bx = Math.cos(ang), by = Math.sin(ang);
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + bx * L, cy - by * L); ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.fillText('B', cx + bx * (L + 18), cy - by * (L + 18));

    const dot = Math.cos(ang);
    ctx.strokeStyle = palette.grid; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(cx + bx * L, cy - by * L); ctx.lineTo(cx + dot * L, cy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = palette.burgundy; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cy + 14); ctx.lineTo(cx + dot * L, cy + 14); ctx.stroke();
    ctx.fillStyle = palette.burgundy; ctx.font = 'italic 12px serif';
    ctx.fillText('the shadow', cx + 8, cy + 38);

    ctx.fillStyle = palette.textSoft; ctx.font = '15px "SF Mono", monospace';
    ctx.fillText(`A·B = cos(angle) = ${dot.toFixed(3)}`, 450, 120);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif';
    ctx.fillText(dot > 0.7 ? 'agreement' : dot > 0.2 ? 'partial agreement' : dot > -0.2 ? 'unrelated' : dot > -0.7 ? 'partial opposition' : 'opposition', 450, 148);

    voice.set(0, 220, (1 + dot) / 2);
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: find the rotation between two maps
(() => {
  const canvas = document.getElementById('canvas-align');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);
  const slider = document.getElementById('align-a-slider');
  const aval = document.getElementById('align-a-val');
  const readout = document.getElementById('align-readout');
  const newBtn = document.getElementById('align-new');

  let hidden = 2.2;
  let jitter = STARS.map(() => [(Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06]);
  let ang = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => { ang = parseFloat(slider.value) * Math.PI / 180; aval.textContent = slider.value + '°'; draw(); });
  slider.addEventListener('change', () => { ang = parseFloat(slider.value) * Math.PI / 180; aval.textContent = slider.value + '°'; draw(); });
  newBtn.addEventListener('click', () => {
    hidden = Math.random() * Math.PI * 2;
    jitter = STARS.map(() => [(Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.06]);
  });

  function draw() {
    ctx.clearRect(0, 0, 680, 380);
    const cx = 260, cy = 185, s = 130;

    const A = STARS;
    const B = STARS.map((p, i) => {
      const q = rot(p, hidden);
      return rot([q[0] + jitter[i][0], q[1] + jitter[i][1]], ang);
    });

    let m = 0;
    for (let i = 0; i < A.length; i++) {
      const na = Math.hypot(A[i][0], A[i][1]) + 1e-9, nb = Math.hypot(B[i][0], B[i][1]) + 1e-9;
      m += (A[i][0] * B[i][0] + A[i][1] * B[i][1]) / (na * nb);
    }
    m /= A.length;
    const pct = Math.max(0, m) * 100;

    ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
    for (let i = 0; i < A.length; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + A[i][0] * s, cy - A[i][1] * s);
      ctx.lineTo(cx + B[i][0] * s, cy - B[i][1] * s);
      ctx.stroke();
    }
    A.forEach((p, i) => {
      ctx.fillStyle = palette.blue;
      ctx.beginPath(); ctx.arc(cx + p[0] * s, cy - p[1] * s, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
      ctx.fillText(LABELS[i], cx + p[0] * s, cy - p[1] * s - 10);
    });
    B.forEach((p) => {
      ctx.fillStyle = palette.orange;
      ctx.beginPath(); ctx.arc(cx + p[0] * s, cy - p[1] * s, 5.5, 0, Math.PI * 2); ctx.fill();
    });

    const mx = 500, my = 90, mw = 130, mh = 180;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1; ctx.strokeRect(mx, my, mw, mh);
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = pct > 95 ? palette.green : palette.orange;
    ctx.fillRect(mx, my + mh - (pct / 100) * mh, mw, (pct / 100) * mh);
    ctx.restore();
    ctx.fillStyle = pct > 95 ? palette.green : palette.orange;
    ctx.font = '600 22px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(pct.toFixed(0) + '%', mx + mw / 2, my + mh / 2);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif';
    ctx.fillText('match', mx + mw / 2, my + mh / 2 + 20);
    if (pct > 95) ctx.fillText('one shape.', mx + mw / 2, my + mh + 20);

    readout.textContent = `match = ${pct.toFixed(0)}%`;
  }
  runWhenVisible(canvas, draw);
})();
