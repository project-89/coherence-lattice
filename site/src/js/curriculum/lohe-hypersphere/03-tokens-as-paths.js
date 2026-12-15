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
// Half-angle form stays accurate for tiny steps near a fixed point.
function arc(a, b) {
  return 2 * Math.atan2(
    Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]),
    Math.hypot(a[0]+b[0], a[1]+b[1], a[2]+b[2]));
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
  const SEG = 44;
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

function contextStep(token, context, beta, K, eta) {
  let Z = 0;
  const w = new Array(context.length).fill(0);
  for (let j = 0; j < context.length; j++) {
    w[j] = Math.exp(beta * dot(token, context[j]));
    Z += w[j];
  }
  const pull = [0, 0, 0];
  for (let j = 0; j < context.length; j++) {
    const kij = K * (w[j] / Z);
    const d = dot(token, context[j]);
    pull[0] += kij * (context[j][0] - d * token[0]);
    pull[1] += kij * (context[j][1] - d * token[1]);
    pull[2] += kij * (context[j][2] - d * token[2]);
  }
  return norm3([token[0] + eta * pull[0], token[1] + eta * pull[1], token[2] + eta * pull[2]]);
}

function drawTrail(ctx, proj, trail, cx, cy, scale, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 1; i < trail.length; i++) {
    const a = proj.project(trail[i - 1], cx, cy, scale);
    const p = proj.project(trail[i], cx, cy, scale);
    const age = i / trail.length;
    ctx.globalAlpha = (0.3 + 0.55 * age) * depthAlpha((a.depth + p.depth) / 2);
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(p.sx, p.sy); ctx.stroke();
  }
  ctx.restore();
}

// ============================================================
// FIG A: one token's path
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-token');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 420);
  const readout = document.getElementById('token-readout');
  const proj = makeProjector(0.5);

  const NC = 24;
  let context = [];
  let token = randUnit(), start = token.slice();
  let trail = [];
  let pathLen = 0;

  function seedContext() {
    context = [];
    for (let c = 0; c < 2; c++) {
      const center = randUnit();
      for (let m = 0; m < NC / 2; m++) {
        context.push(norm3([
          center[0] + gauss() * 0.22,
          center[1] + gauss() * 0.22,
          center[2] + gauss() * 0.22,
        ]));
      }
    }
  }
  seedContext();
  trail = [token.slice()];

  document.getElementById('token-prompt').addEventListener('click', () => {
    seedContext();
    trail = [token.slice()];
    pathLen = 0;
    start = token.slice();
  });

  function stepToken() {
    const next = contextStep(token, context, 3.0, 1.4, 0.03);
    const last = trail[trail.length - 1];
    pathLen += arc(token, next);
    const moved = Math.abs(next[0] - last[0]) + Math.abs(next[1] - last[1]) + Math.abs(next[2] - last[2]);
    if (moved > 0.004) {

      trail.push(next.slice());
      if (trail.length > 2000) trail.shift();
    }
    token = next;
  }

  function draw() {
    proj.tick(0.0028);
    stepToken();

    ctx.clearRect(0, 0, 680, 420);
    const cx = 340, cy = 200, scale = 155;
    drawWireSphere(ctx, proj, cx, cy, scale);

    for (const v of context) {
      const p = proj.project(v, cx, cy, scale);
      ctx.globalAlpha = depthAlpha(p.depth) * 0.55;
      ctx.fillStyle = palette.blue;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    drawTrail(ctx, proj, trail, cx, cy, scale, palette.orange);

    const tp = proj.project(token, cx, cy, scale);
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(tp.sx, tp.sy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.bg; ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('faint dots = the context (held still)', 16, 396);
    ctx.fillText('orange = one token, leaving its path', 16, 412);

    const net = arc(start, token);
    const ratio = net > 0.005 ? '×' + (pathLen / net).toFixed(2) : '—';
    ctx.textAlign = 'right';
    ctx.font = '12px "SF Mono", monospace'; ctx.fillStyle = palette.textSoft;
    ctx.fillText(`traveled ${pathLen.toFixed(2)} rad`, 664, 380);
    ctx.fillText(`net      ${net.toFixed(2)} rad`, 664, 396);
    ctx.fillText(`wander   ${ratio}`, 664, 412);

    readout.textContent = `traveled ${pathLen.toFixed(2)} rad · net ${net.toFixed(2)} rad · wander ${ratio}`;
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: two nearby tokens straddling a watershed
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-pair');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const readout = document.getElementById('pair-readout');
  const proj = makeProjector(0.5);

  let context = [], c1 = null, c2 = null;
  let tokA = null, tokB = null, trailA = [], trailB = [];
  let sepStart = 0;

  function trySeed() {
    do { c1 = randUnit(); c2 = randUnit(); } while (dot(c1, c2) > 0.35);
    context = [];
    for (const center of [c1, c2]) {
      for (let m = 0; m < 12; m++) {
        context.push(norm3([
          center[0] + gauss() * 0.2,
          center[1] + gauss() * 0.2,
          center[2] + gauss() * 0.2,
        ]));
      }
    }
    const m1 = [0, 0, 0], m2 = [0, 0, 0];
    for (let m = 0; m < 12; m++) {
      m1[0] += context[m][0]; m1[1] += context[m][1]; m1[2] += context[m][2];
      m2[0] += context[12 + m][0]; m2[1] += context[12 + m][1]; m2[2] += context[12 + m][2];
    }
    norm3(m1); norm3(m2);
    const mid = norm3([m1[0] + m2[0], m1[1] + m2[1], m1[2] + m2[2]]);
    const d12 = [m1[0] - m2[0], m1[1] - m2[1], m1[2] - m2[2]];
    const proj12 = dot(d12, mid);
    const tang = norm3([d12[0] - proj12 * mid[0], d12[1] - proj12 * mid[1], d12[2] - proj12 * mid[2]]);
    const DELTA = Math.tan(Math.PI / 180); // one degree on each side
    tokA = norm3([mid[0] + DELTA * tang[0], mid[1] + DELTA * tang[1], mid[2] + DELTA * tang[2]]);
    tokB = norm3([mid[0] - DELTA * tang[0], mid[1] - DELTA * tang[1], mid[2] - DELTA * tang[2]]);
  }
  function seedAll() {
    for (let attempt = 0; attempt < 25; attempt++) {
      trySeed();
      let a = tokA.slice(), b = tokB.slice();
      for (let t = 0; t < 700; t++) {
        a = contextStep(a, context, 3.0, 1.4, 0.03);
        b = contextStep(b, context, 3.0, 1.4, 0.03);
      }
      if (arc(a, b) > 0.5) break;
    }
    trailA = [tokA.slice()]; trailB = [tokB.slice()];
    sepStart = arc(tokA, tokB);
  }
  seedAll();

  document.getElementById('pair-new').addEventListener('click', seedAll);

  function draw() {
    proj.tick(0.0028);
    const nextA = contextStep(tokA, context, 3.0, 1.4, 0.03);
    const nextB = contextStep(tokB, context, 3.0, 1.4, 0.03);
    if (arc(nextA, trailA[trailA.length - 1]) > 0.004) { trailA.push(nextA.slice()); if (trailA.length > 2000) trailA.shift(); }
    if (arc(nextB, trailB[trailB.length - 1]) > 0.004) { trailB.push(nextB.slice()); if (trailB.length > 2000) trailB.shift(); }
    tokA = nextA; tokB = nextB;

    ctx.clearRect(0, 0, 680, 440);
    const cx = 340, cy = 205, scale = 160;
    drawWireSphere(ctx, proj, cx, cy, scale);

    for (const v of context) {
      const p = proj.project(v, cx, cy, scale);
      ctx.globalAlpha = depthAlpha(p.depth) * 0.5;
      ctx.fillStyle = palette.textFaint;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    drawTrail(ctx, proj, trailA, cx, cy, scale, palette.orange);
    drawTrail(ctx, proj, trailB, cx, cy, scale, palette.blue);

    [[tokA, palette.orange], [tokB, palette.blue]].forEach(([t, color]) => {
      const p = proj.project(t, cx, cy, scale);
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.bg; ctx.lineWidth = 2; ctx.stroke();
    });

    const sep = arc(tokA, tokB);
    ctx.fillStyle = palette.textSoft; ctx.font = '12px "SF Mono", monospace'; ctx.textAlign = 'right';
    ctx.fillText(`separation: start ${(sepStart * 180 / Math.PI).toFixed(1)}°`, 664, 400);
    ctx.fillText(`now ${(sep * 180 / Math.PI).toFixed(1)}°`, 664, 416);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('same rule, same context, two starting points', 16, 416);

    readout.textContent = `separation: start ${(sepStart * 180 / Math.PI).toFixed(1)}° · now ${(sep * 180 / Math.PI).toFixed(1)}°`;
  }
  runWhenVisible(canvas, draw);
})();
