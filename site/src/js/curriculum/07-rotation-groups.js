import { setupHiDPICanvas, runWhenVisible, palette, wireEquation } from '../common.js';

wireEquation('eq-sod', {
  so2: {
    name: 'SO(2) — planar rotations commute',
    pronounce: '"S-O of two"',
    description: 'Abelian circle group $U(1) \\cong SO(2)$: angles add, so $R(\\alpha)R(\\beta) = R(\\beta)R(\\alpha)$.',
  },
  so3: {
    name: 'SO(3) — 3D rotations are non-abelian',
    pronounce: '"S-O of three"',
    description: 'Some rotations commute. In the quarter-turn example the axes differ, and $AB \\ne BA$. Measured directly by the $120^\\circ$ difference between Cube A and Cube B.',
  },
  sod: {
    name: 'Canonical block decomposition of SO(D)',
    pronounce: '"S-O of D block diagonalization"',
    description: 'Every orthogonal matrix with $\\det = +1$ is orthogonally conjugate to $\\lfloor D/2 \\rfloor$ disjoint $2\\times 2$ plane rotations (plus a fixed $1$ if $D$ is odd). Used in RoPE $U(1)^{D/2}$ and Procrustes.',
    link: '/curriculum/sections/svd-procrustes.html',
    linkLabel: 'Built in SVD & Procrustes →',
  },
});

const STARS = [
  [0.00, 1.00], [0.87, 0.50], [0.71, -0.71], [0.00, -0.95],
  [-0.81, -0.59], [-0.95, 0.31], [-0.31, 0.31],
];

// FIG A: 2D rotations commute
(() => {
  const canvas = document.getElementById('canvas-commute');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 330);
  const runBtn = document.getElementById('commute-run');
  const resetBtn = document.getElementById('commute-reset');
  const readout = document.getElementById('commute-readout');

  const panels = [
    { cx: 180, ang: 0, queue: [], hold: 0, plan: [40, 70], label: '40° then 70°' },
    { cx: 500, ang: 0, queue: [], hold: 0, plan: [70, 40], label: '70° then 40°' },
  ];
  let ran = false;

  runBtn.addEventListener('click', () => {
    panels.forEach((p) => { p.ang = 0; p.queue = p.plan.slice(); p.hold = 0; });
    ran = true;
  });
  resetBtn.addEventListener('click', () => {
    panels.forEach((p) => { p.ang = 0; p.queue = []; p.hold = 0; });
    ran = false;
  });

  let lastT = 0;
  function draw() {
    const now = performance.now() / 1000;
    const dt = lastT ? Math.min(0.05, now - lastT) : 0.016;
    lastT = now;
    panels.forEach((p) => {
      if (p.hold > 0) { p.hold -= dt; return; }
      if (p.queue.length) {
        const step = Math.min(95 * dt, p.queue[0]);
        p.ang += step; p.queue[0] -= step;
        if (p.queue[0] <= 1e-9) { p.queue.shift(); if (p.queue.length) p.hold = 0.9; }
      }
    });

    ctx.clearRect(0, 0, 680, 330);
    const cy = 150, s = 82;
    panels.forEach((p) => {
      const a = p.ang * Math.PI / 180;
      ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
      ctx.beginPath();
      STARS.forEach((q, i) => {
        const x = p.cx + q[0] * s, y = cy - q[1] * s;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.closePath(); ctx.stroke();

      const pts = STARS.map((q) => [q[0] * Math.cos(a) - q[1] * Math.sin(a), q[0] * Math.sin(a) + q[1] * Math.cos(a)]);
      ctx.strokeStyle = palette.orange; ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach((q, i) => {
        const x = p.cx + q[0] * s, y = cy - q[1] * s;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.closePath(); ctx.stroke();
      pts.forEach((q) => {
        ctx.fillStyle = palette.orange;
        ctx.beginPath(); ctx.arc(p.cx + q[0] * s, cy - q[1] * s, 4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = palette.blue;
      ctx.beginPath(); ctx.arc(p.cx + pts[0][0] * s, cy - pts[0][1] * s, 6, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
      ctx.fillText(p.label, p.cx, 288);
      ctx.font = '13px "SF Mono", monospace';
      ctx.fillStyle = palette.textSoft;
      ctx.fillText(p.ang.toFixed(0) + '°', p.cx, 310);
    });

    const busy = panels.some((p) => p.queue.length || p.hold > 0);
    if (!ran) readout.textContent = 'both at 0°';
    else if (busy) readout.textContent = `running — left ${panels[0].ang.toFixed(0)}° · right ${panels[1].ang.toFixed(0)}° — mid-flight`;
    else readout.textContent = `left ${panels[0].ang.toFixed(0)}° · right ${panels[1].ang.toFixed(0)}° — identical`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: 3D rotations do NOT commute
(() => {
  const canvas = document.getElementById('canvas-cube');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const readout = document.getElementById('cube-readout');

  const I3 = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function matMul(A, B) {
    const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) C[i][j] += A[i][k] * B[k][j];
    return C;
  }
  function matVec(A, v) {
    return [
      A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
      A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
      A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2],
    ];
  }
  function rotAxis(axis, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
    if (axis === 'x') return [[1, 0, 0], [0, c, -sn], [0, sn, c]];
    if (axis === 'z') return [[c, -sn, 0], [sn, c, 0], [0, 0, 1]];
    return [[c, 0, sn], [0, 1, 0], [-sn, 0, c]];
  }
  const transpose = (A) => [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]];
  const VIEW = matMul(rotAxis('x', -22), rotAxis('y', 30));

  const cubes = [
    { cx: 190, M: I3(), queue: [], moved: false, name: 'cube A' },
    { cx: 490, M: I3(), queue: [], moved: false, name: 'cube B' },
  ];

  function enqueue(cube, axis) { cube.queue.push({ axis, remaining: 90 }); cube.moved = true; }

  document.getElementById('a-roll').addEventListener('click', () => enqueue(cubes[0], 'x'));
  document.getElementById('a-spin').addEventListener('click', () => enqueue(cubes[0], 'z'));
  document.getElementById('b-roll').addEventListener('click', () => enqueue(cubes[1], 'x'));
  document.getElementById('b-spin').addEventListener('click', () => enqueue(cubes[1], 'z'));
  document.getElementById('cube-demo').addEventListener('click', () => {
    cubes.forEach((c) => { c.M = I3(); c.queue = []; c.moved = false; });
    enqueue(cubes[0], 'x'); enqueue(cubes[0], 'z');
    enqueue(cubes[1], 'z'); enqueue(cubes[1], 'x');
  });
  document.getElementById('cube-reset').addEventListener('click', () => {
    cubes.forEach((c) => { c.M = I3(); c.queue = []; c.moved = false; });
  });

  const CORNERS = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORNERS.push([x, y, z]);
  const EDGES = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
    let d = 0;
    for (let k = 0; k < 3; k++) d += Math.abs(CORNERS[i][k] - CORNERS[j][k]);
    if (d === 2) EDGES.push([i, j]);
  }
  const FACES = [
    { n: [0, 0, 1], color: () => palette.orange, label: 'front' },
    { n: [1, 0, 0], color: () => palette.blue, label: 'right' },
    { n: [0, 1, 0], color: () => palette.green, label: 'top' },
  ];

  let lastT = 0;
  function draw() {
    const now = performance.now() / 1000;
    const dt = lastT ? Math.min(0.05, now - lastT) : 0.016;
    lastT = now;
    cubes.forEach((c) => {
      if (c.queue.length) {
        const q = c.queue[0];
        const step = Math.min(130 * dt, q.remaining);
        c.M = matMul(rotAxis(q.axis, step), c.M);
        q.remaining -= step;
        if (q.remaining <= 1e-9) c.queue.shift();
      }
    });

    ctx.clearRect(0, 0, 680, 360);
    const cy = 165;

    cubes.forEach((c) => {
      const world = CORNERS.map((v) => matVec(VIEW, matVec(c.M, v)));
      const scale = 62;
      const P = world.map((v) => ({ x: c.cx + v[0] * scale, y: cy - v[1] * scale, depth: v[2] }));
      EDGES.forEach(([i, j]) => {
        const d = (P[i].depth + P[j].depth) / 2;
        const t = (d + 1.8) / 3.6;
        ctx.strokeStyle = palette.axis;
        ctx.globalAlpha = 0.25 + 0.6 * Math.max(0, Math.min(1, t));
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(P[i].x, P[i].y); ctx.lineTo(P[j].x, P[j].y); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      FACES.forEach((f) => {
        const v = matVec(VIEW, matVec(c.M, f.n));
        const front = v[2] > 0;
        ctx.fillStyle = f.color();
        ctx.globalAlpha = front ? 1 : 0.22;
        ctx.beginPath();
        ctx.arc(c.cx + v[0] * 62, cy - v[1] * 62, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
      ctx.fillText(c.name, c.cx, 320);
    });

    ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    const lx = 596, ly = 40;
    FACES.forEach((f, i) => {
      ctx.fillStyle = f.color();
      ctx.beginPath(); ctx.arc(lx, ly + i * 18, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.textFaint;
      ctx.fillText(f.label, lx + 10, ly + i * 18 + 3.5);
    });

    const busy = cubes.some((c) => c.queue.length);
    if (!cubes[0].moved && !cubes[1].moved) {
      readout.textContent = 'cubes agree';
    } else if (busy) {
      readout.textContent = 'turning…';
    } else {
      const R = matMul(transpose(cubes[0].M), cubes[1].M);
      const tr = R[0][0] + R[1][1] + R[2][2];
      const ang = Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))) * 180 / Math.PI;
      readout.textContent = ang < 1
        ? 'cubes agree — same moves, same order'
        : `the cubes differ by a ${ang.toFixed(0)}° rotation`;
    }
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: 4D rotation = two independent turntables
(() => {
  const canvas = document.getElementById('canvas-planes');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 340);
  const s12 = document.getElementById('p12-slider');
  const s34 = document.getElementById('p34-slider');
  const v12 = document.getElementById('p12-val');
  const v34 = document.getElementById('p34-val');
  let a12 = 0, a34 = 0;
  s12.addEventListener('input', () => { a12 = parseFloat(s12.value) * Math.PI / 180; v12.textContent = s12.value + '°'; draw(); });
  s34.addEventListener('input', () => { a34 = parseFloat(s34.value) * Math.PI / 180; v34.textContent = s34.value + '°'; draw(); });

  const N = 12;
  const PTS = [];
  for (let i = 0; i < N; i++) {
    const th = i * 5 * 2 * Math.PI / N;
    const r = 0.22 + 0.065 * i, ph = i * 0.9;
    PTS.push([Math.cos(th), Math.sin(th), r * Math.cos(ph), r * Math.sin(ph)]);
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 340);
    const rot = PTS.map((p) => {
      const c1 = Math.cos(a12), s1 = Math.sin(a12), c2 = Math.cos(a34), s2 = Math.sin(a34);
      return [
        p[0] * c1 - p[1] * s1, p[0] * s1 + p[1] * c1,
        p[2] * c2 - p[3] * s2, p[2] * s2 + p[3] * c2,
      ];
    });

    const windows = [
      { x0: 70, dims: [0, 1], label: 'window 1 — dims 1 & 2', scl: 105 },
      { x0: 380, dims: [2, 3], label: 'window 2 — dims 3 & 4', scl: 130 },
    ];
    windows.forEach((w) => {
      const cx = w.x0 + 115, cy = 150;
      ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.strokeRect(w.x0, 30, 230, 240);
      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      rot.forEach((p, i) => {
        const x = cx + p[w.dims[0]] * w.scl, y = cy - p[w.dims[1]] * w.scl;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      });
      ctx.stroke();
      rot.forEach((p, i) => {
        ctx.fillStyle = i === 0 ? palette.blue : palette.orange;
        ctx.beginPath();
        ctx.arc(cx + p[w.dims[0]] * w.scl, cy - p[w.dims[1]] * w.scl, i === 0 ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
      ctx.fillText(w.label, w.x0 + 115, 292);
    });

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11.5px serif'; ctx.textAlign = 'center';
    ctx.fillText('one 4D cloud — blue dot is point #1 in both independent planes', 340, 318);
  }
  runWhenVisible(canvas, draw);
})();
