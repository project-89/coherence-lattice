import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';

// FIG A: shrink a loop — sphere vs torus
(() => {
  const W = 680, H = 360, canvas = document.getElementById('canvas-loops');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const tilt = 1.05;

  function makeProj(cx, cy, scale, yaw) {
    return (x, y, z) => {
      const x1 = x * Math.cos(yaw) - y * Math.sin(yaw), y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
      const y2 = y1 * Math.cos(tilt) - z * Math.sin(tilt), z2 = y1 * Math.sin(tilt) + z * Math.cos(tilt);
      return { sx: cx + scale * x1, sy: cy - scale * z2, depth: y2 };
    };
  }

  let u = 0, running = false, t = 0;
  document.getElementById('loops-shrink').addEventListener('click', () => { running = true; });
  document.getElementById('loops-reset').addEventListener('click', () => { running = false; u = 0; });

  function drawSphere(yaw) {
    const P = makeProj(178, 168, 92, yaw);
    for (let li = 1; li < 7; li++) {
      const phi = (li / 7) * Math.PI;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const th = (i / 40) * Math.PI * 2; const p = P(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
      ctx.strokeStyle = 'rgba(125,125,140,0.32)'; ctx.lineWidth = 1; ctx.stroke();
    }
    for (let lo = 0; lo < 7; lo++) {
      const th = (lo / 7) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const phi = (i / 40) * Math.PI; const p = P(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
      ctx.strokeStyle = 'rgba(125,125,140,0.22)'; ctx.lineWidth = 1; ctx.stroke();
    }
    const colat = (1 - u) * 1.35 + 0.04;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) { const th = (i / 48) * Math.PI * 2; const p = P(Math.sin(colat) * Math.cos(th), Math.sin(colat) * Math.sin(th), Math.cos(colat)); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 3; ctx.stroke();
    if (u > 0.97) {
      const p = P(0, 0, 1);
      ctx.fillStyle = palette.orange; ctx.beginPath(); ctx.arc(p.sx, p.sy, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText(u > 0.97 ? 'gone — shrunk to a point' : 'sphere: loop always shrinks', 178, 320);
  }

  function drawTorus(yaw) {
    const P = makeProj(505, 175, 66, yaw);
    const Rm = 1.55, rm = 0.62;
    const tor = (th, ph) => { const cr = Rm + rm * Math.cos(ph); return P(cr * Math.cos(th), cr * Math.sin(th), rm * Math.sin(ph)); };
    for (let j = 0; j < 12; j++) { const ph = (j / 12) * Math.PI * 2; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const th = (i / 40) * Math.PI * 2; const p = tor(th, ph); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); } ctx.strokeStyle = 'rgba(125,125,140,0.28)'; ctx.lineWidth = 1; ctx.stroke(); }
    for (let j = 0; j < 20; j++) { const th = (j / 20) * Math.PI * 2; ctx.beginPath(); for (let i = 0; i <= 40; i++) { const ph = (i / 40) * Math.PI * 2; const p = tor(th, ph); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); } ctx.strokeStyle = 'rgba(125,125,140,0.2)'; ctx.lineWidth = 1; ctx.stroke(); }
    const slide = u * Math.PI * 1.5;
    const pulse = running || u > 0 ? Math.max(1, 1.18 - 0.5 * Math.sin(u * Math.PI)) : 1;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const ph = (i / 48) * Math.PI * 2;
      const cr = Rm + rm * pulse * Math.cos(ph);
      const p = P(cr * Math.cos(slide), cr * Math.sin(slide), rm * pulse * Math.sin(ph));
      i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
    }
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText(u > 0.97 ? 'trapped — the hole blocks it' : 'torus: slides, never shrinks', 505, 320);
  }

  function draw() {
    t += 1;
    if (running && u < 1) u = Math.min(1, u + 0.008);
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);
    const yaw = 0.55 + t * 0.0022;
    drawSphere(yaw);
    drawTorus(yaw);
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: mug ↔ donut morph
(() => {
  const W = 680, H = 360, canvas = document.getElementById('canvas-morph');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const slider = document.getElementById('morph-slider');
  const mval = document.getElementById('morph-val');
  let u = 0, t = 0;
  slider.addEventListener('input', () => {
    u = parseFloat(slider.value);
    mval.textContent = u < 0.15 ? 'donut' : u > 0.85 ? 'mug' : 'morphing';
  });

  const tilt = 1.02;
  function project(x, y, z, yaw) {
    const cx = 340, cy = 178, scale = 88;
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw), y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
    const y2 = y1 * Math.cos(tilt) - z * Math.sin(tilt), z2 = y1 * Math.sin(tilt) + z * Math.cos(tilt);
    return { sx: cx + scale * x1, sy: cy - scale * z2, depth: y2 };
  }

  function smooth(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
  function surf(th, ph, uVal) {
    const R = 1.28;
    const dth = Math.atan2(Math.sin(th - Math.PI), Math.cos(th - Math.PI));
    const cup = smooth(1 - Math.abs(dth) / 2.1);
    const fat = 1 + uVal * 2.35 * cup;
    let r = 0.34 * fat;
    const topness = smooth((Math.sin(ph) - 0.15) / 0.85);
    const dent = uVal * cup * topness * 0.72;
    r *= (1 - dent);
    const zscale = 1 + uVal * cup * 0.55;
    const cr = R + r * Math.cos(ph);
    return [cr * Math.cos(th), cr * Math.sin(th), r * Math.sin(ph) * zscale];
  }

  function draw() {
    t += 1;
    const yaw = 0.6 + t * 0.0022;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);

    for (let j = 0; j < 24; j++) {
      const th = (j / 24) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const ph = (i / 36) * Math.PI * 2;
        const s = surf(th, ph, u); const p = project(s[0], s[1], s[2], yaw);
        i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
      }
      ctx.strokeStyle = 'rgba(125,125,140,0.3)'; ctx.lineWidth = 1; ctx.stroke();
    }
    for (let j = 0; j < 14; j++) {
      const ph = (j / 14) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const th = (i / 64) * Math.PI * 2;
        const s = surf(th, ph, u); const p = project(s[0], s[1], s[2], yaw);
        i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
      }
      ctx.strokeStyle = 'rgba(125,125,140,0.22)'; ctx.lineWidth = 1; ctx.stroke();
    }

    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const ph = (i / 48) * Math.PI * 2;
      const s = surf(0, ph, u); const p = project(s[0] * 1.02, s[1] * 1.02, s[2] * 1.02, yaw);
      i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
    }
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 3; ctx.stroke();

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    const label = u < 0.15 ? 'donut: 1 hole'
      : u > 0.85 ? 'mug: same 1 hole (cup bowl is just a dent)'
      : 'continuous deformation — hole count unchanged';
    ctx.fillText(label, 340, 340);
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: hole counting game
(() => {
  const W = 680, H = 340, canvas = document.getElementById('canvas-holes');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('holes-readout');

  function mulberry(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ROUNDS = [
    { holes: 1, seed: 11 }, { holes: 0, seed: 23 }, { holes: 2, seed: 37 },
    { holes: 1, seed: 51 }, { holes: 3, seed: 67 }, { holes: 2, seed: 83 },
    { holes: 0, seed: 95 }, { holes: 3, seed: 107 },
  ];
  let round = 0, attempts = 0, score = 0, answered = false, feedback = '';

  function blobPath(cx, cy, baseR, wobble, rnd, nPts = 26) {
    const amps = [0.5 + rnd(), 0.5 + rnd(), 0.4 + rnd()].map((a) => a * wobble);
    const phs = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28];
    const pts = [];
    for (let i = 0; i < nPts; i++) {
      const a = (i / nPts) * Math.PI * 2;
      const r = baseR * (1 + amps[0] * Math.sin(2 * a + phs[0]) + amps[1] * Math.sin(3 * a + phs[1]) + amps[2] * Math.sin(5 * a + phs[2]));
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    return pts;
  }
  function tracePath(pts) {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= pts.length; i++) {
      const p = pts[i % pts.length], q = pts[(i - 1) % pts.length];
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      ctx.quadraticCurveTo(q[0], q[1], mx, my);
    }
  }

  function currentShapes() {
    const { holes, seed } = ROUNDS[round % ROUNDS.length];
    const rnd = mulberry(seed);
    const outer = blobPath(340, 160, 120 + rnd() * 20, 0.14, rnd);
    const holePts = [];
    const arc0 = rnd() * 6.28;
    for (let h = 0; h < holes; h++) {
      const a = arc0 + (h / Math.max(1, holes)) * Math.PI * 2;
      const d = 45 + rnd() * 22;
      const hx = 340 + d * Math.cos(a), hy = 160 + d * 0.62 * Math.sin(a);
      holePts.push(blobPath(hx, hy, 20 + rnd() * 12, 0.18, rnd, 18));
    }
    return { outer, holePts, holes };
  }

  function answer(n) {
    if (answered) return;
    const truth = ROUNDS[round % ROUNDS.length].holes;
    answered = true; attempts++;
    if (n === truth) {
      score++;
      feedback = `yes — ${truth} hole${truth === 1 ? '' : 's'}.`;
    } else {
      feedback = `it has ${truth} hole${truth === 1 ? '' : 's'}.`;
    }
    readout.textContent = `${feedback} score ${score}/${attempts}`;
    draw();
  }
  [0, 1, 2, 3].forEach((n) => document.getElementById('holes-' + n).addEventListener('click', () => answer(n)));
  document.getElementById('holes-next').addEventListener('click', () => {
    round++; answered = false; feedback = '';
    readout.textContent = `blob ${round % ROUNDS.length + 1} — how many holes?`;
    draw();
  });

  function draw() {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);
    const { outer, holePts, holes } = currentShapes();
    ctx.beginPath();
    tracePath(outer);
    holePts.forEach((hp) => tracePath(hp));
    ctx.fillStyle = answered ? 'rgba(56, 217, 255, 0.24)' : 'rgba(217, 165, 100, 0.32)';
    ctx.fill('evenodd');
    ctx.strokeStyle = palette.axisBold; ctx.lineWidth = 2;
    ctx.beginPath(); tracePath(outer); ctx.stroke();
    holePts.forEach((hp) => {
      ctx.strokeStyle = answered ? palette.green : palette.axisBold;
      ctx.lineWidth = answered ? 3 : 2;
      ctx.beginPath(); tracePath(hp); ctx.stroke();
    });
    ctx.fillStyle = answered ? palette.green : palette.textFaint;
    ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText(answered ? `genus g = ${holes} (${feedback})` : 'count the through-holes (genus g)', 340, 322);
  }
  runWhenVisible(canvas, draw);
})();
