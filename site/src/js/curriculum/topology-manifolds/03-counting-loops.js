import { winding, torusLoop } from './loops.js';
import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';

// FIG A: draw winding number
(() => {
  const W = 680, H = 380, canvas = document.getElementById('canvas-winding');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('winding-readout');
  const hx = 340, hy = 185, hr = 30;

  let path = [], drawing = false, turns = 0, closed = false, closedW = 0;

  function seedSampleLoop(direction=1) {
    path = [];
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      path.push({ x: hx + Math.cos(a) * 86, y: hy - direction*Math.sin(a) * 72 });
    }
    turns = winding(path,hx,hy,hr,true);
    closed = true;
    closedW = turns;
  }
  seedSampleLoop();

  function toXY(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: ((cx - rect.left) * W) / rect.width, y: ((cy - rect.top) * H) / rect.height };
  }
  function down(e) {
    const p = toXY(e);
    if (Math.hypot(p.x - hx, p.y - hy) < hr + 4) return;
    drawing = true; closed = false; path = [p]; turns = 0;
    e.preventDefault();
  }
  function move(e) {
    if (!drawing) return;
    const p = toXY(e);
    const last = path[path.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) < 3) return;
    path.push(p);
    turns = winding(path,hx,hy,hr);
    e.preventDefault();
  }
  function up() {
    if (!drawing) return;
    drawing = false;
    if (path.length > 2 && Math.hypot(path[path.length - 1].x - path[0].x, path[path.length - 1].y - path[0].y) < 26) {
      turns = winding(path,hx,hy,hr,true);
      closed = turns !== null;
      closedW = turns;
      path.push(path[0]);
    }
  }
  canvas.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', up);
  for (const b of document.querySelectorAll('[data-turns]')) b.addEventListener('click',()=>{
    seedSampleLoop(+b.dataset.turns);
    draw();
  });
  document.getElementById('winding-clear').addEventListener('click', () => { path = []; turns = 0; closed = false; readout.textContent = 'draw a loop…'; draw(); });

  function draw() {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = palette.bondFaint;
    ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.axisBold; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText('hole', hx, hy + hr + 18);

    if (path.length > 1) {
      ctx.strokeStyle = palette.orange; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
      ctx.beginPath();
      path.forEach((p, i) => { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
      ctx.stroke();
    }
    if (path.length) {
      ctx.fillStyle = palette.green;
      ctx.beginPath(); ctx.arc(path[0].x, path[0].y, 6, 0, Math.PI * 2); ctx.fill();
      const tip = path[path.length - 1];
      ctx.fillStyle = palette.orange;
      ctx.beginPath(); ctx.arc(tip.x, tip.y, 5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px "Charter", serif';
      ctx.fillText('press and drag — loop around the hole or avoid it', hx, 60);
    }

    if (turns === null) readout.textContent = 'The path touches the hole. Try again outside the shaded disk.';
    else if (closed) readout.textContent = `closed loop — winding number w = ${closedW}`;
    else if (path.length) readout.textContent = `wound so far: ${turns.toFixed(2)} turns (close at green dot)`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: flat torus counters
(() => {
  const W = 680, H = 400, canvas = document.getElementById('canvas-torusdraw');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('torusdraw-readout');
  const BX = 190, BY = 40, BW = 300, BH = 300;

  let segs = [], drawing = false, ux = 0, uy = 0, sx = 0, sy = 0, closed = false, cw = [0, 0], lastM = null;

  function seedSampleTorus() {
    sx = BW * 0.35;
    sy = BH * 0.45;
    ux = sx + BW;
    uy = sy;
    segs = [
      [{ x: sx, y: sy }, { x: BW * 0.72, y: sy - 10 }, { x: BW - 1, y: sy - 4 }],
      [{ x: BW + 1, y: sy - 4 }, { x: BW + sx * 0.5, y: sy + 6 }, { x: ux, y: uy }],
    ];
    closed = true;
    cw = [1, 0];
  }
  seedSampleTorus();

  function toXY(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: ((cx - rect.left) * W) / rect.width, y: ((cy - rect.top) * H) / rect.height };
  }
  const inBox = (p) => p.x > BX && p.x < BX + BW && p.y > BY && p.y < BY + BH;
  const mod = (v, m) => ((v % m) + m) % m;

  function down(e) {
    const p = toXY(e);
    if (!inBox(p)) return;
    drawing = true; closed = false; lastM = p;
    ux = p.x - BX; uy = p.y - BY; sx = ux; sy = uy;
    segs = [[{ x: ux, y: uy }]];
    e.preventDefault();
  }
  function move(e) {
    if (!drawing) return;
    const p = toXY(e);
    const dx = p.x - lastM.x, dy = p.y - lastM.y;
    if (Math.hypot(dx, dy) < 2) return;
    if (Math.hypot(dx, dy) > 80) { lastM = p; return; }
    lastM = p;
    ux += dx; uy += dy;
    segs[0].push({x:ux, y:uy});
    e.preventDefault();
  }
  function up() {
    if (!drawing) return;
    drawing = false;
    const pair = torusLoop(segs[0],BW,BH,24);
    if (pair) {
      closed = true;
      cw = pair;
      ux = sx+cw[0]*BW; uy = sy-cw[1]*BH;
      segs[0].push({x:ux,y:uy});
    }
  }
  canvas.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', up);
  document.getElementById('torusdraw-clear').addEventListener('click', () => { segs = []; closed = false; readout.textContent = 'draw on the square…'; draw(); });

  function draw() {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = palette.bgSoft; ctx.fillRect(BX, BY, BW, BH);
    ctx.strokeStyle = palette.axisBold; ctx.lineWidth = 1.6; ctx.strokeRect(BX, BY, BW, BH);
    ctx.fillStyle = palette.textFaint; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('›', BX - 12, BY + BH / 2 + 4); ctx.fillText('›', BX + BW + 12, BY + BH / 2 + 4);
    ctx.fillText('»', BX + BW / 2, BY - 8); ctx.fillText('»', BX + BW / 2, BY + BH + 16);
    ctx.font = 'italic 12px "Charter", serif';
    ctx.fillText('leave right, re-enter left · leave top, re-enter bottom', BX + BW / 2, BY + BH + 40);

    ctx.strokeStyle = palette.orange; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    // Clip copies of lifted segments on both sides of each seam. Joining two
    // already-wrapped endpoints would draw a spurious chord across the square.
    ctx.save();
    ctx.beginPath(); ctx.rect(BX,BY,BW,BH); ctx.clip();
    ctx.beginPath();
    for (const seg of segs) for (let i=1; i<seg.length; i++) {
      const a=seg[i-1], b=seg[i];
      for (const tx of new Set([Math.floor(a.x/BW),Math.floor(b.x/BW)]))
        for (const ty of new Set([Math.floor(a.y/BH),Math.floor(b.y/BH)])){
          ctx.moveTo(BX+a.x-tx*BW,BY+a.y-ty*BH);
          ctx.lineTo(BX+b.x-tx*BW,BY+b.y-ty*BH);
        }
    }
    ctx.stroke(); ctx.restore();
    if (segs.length && segs[0].length) {
      ctx.fillStyle = palette.green;
      ctx.beginPath(); ctx.arc(BX + mod(sx, BW), BY + mod(sy, BH), 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.orange;
      ctx.beginPath(); ctx.arc(BX + mod(ux, BW), BY + mod(uy, BH), 5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px "Charter", serif';
      ctx.fillText('drag across edges to wind the torus', BX + BW / 2, BY + 30);
    }

    const wa = (ux - sx) / BW, wt = -(uy - sy) / BH;
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText('around:', 515, 120);
    ctx.fillText('through:', 515, 170);
    ctx.fillStyle = palette.blue; ctx.font = '600 20px "SF Mono", monospace';
    ctx.fillText(segs.length ? (closed ? String(cw[0]) : wa.toFixed(2)) : '—', 605, 120);
    ctx.fillStyle = palette.burgundy;
    ctx.fillText(segs.length ? (closed ? String(cw[1]) : wt.toFixed(2)) : '—', 605, 170);

    if (closed) readout.textContent = `closed loop — (around, through) = (${cw[0]}, ${cw[1]})`;
    else if (segs.length) readout.textContent = `winding so far: (${wa.toFixed(2)}, ${wt.toFixed(2)})`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: Möbius flag
(() => {
  const W = 680, H = 360, canvas = document.getElementById('canvas-mobius');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('mobius-readout');
  let tf = 0, walking = false, t = 0, laps = 0;

  document.getElementById('mobius-walk').addEventListener('click', () => { walking = true; });
  document.getElementById('mobius-reset').addEventListener('click', () => { walking = false; tf = 0; laps = 0; readout.textContent = 'press walk'; });

  const tilt = 0.95, cx = 340, cy = 175, scale = 105;
  function project(x, y, z, yaw) {
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw), y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
    const y2 = y1 * Math.cos(tilt) - z * Math.sin(tilt), z2 = y1 * Math.sin(tilt) + z * Math.cos(tilt);
    return { sx: cx + scale * x1, sy: cy - scale * z2, depth: y2 };
  }
  function mob(u, s) {
    const d = [Math.cos(u / 2) * Math.cos(u), Math.cos(u / 2) * Math.sin(u), Math.sin(u / 2)];
    const c = [1.15 * Math.cos(u), 1.15 * Math.sin(u), 0];
    return [c[0] + s * d[0], c[1] + s * d[1], c[2] + s * d[2]];
  }
  function frame(u) {
    const e = 0.001;
    const p1 = mob(u - e, 0), p2 = mob(u + e, 0);
    let tx = [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]];
    const tn = Math.hypot(tx[0], tx[1], tx[2]); tx = tx.map((v) => v / tn);
    const d = [Math.cos(u / 2) * Math.cos(u), Math.cos(u / 2) * Math.sin(u), Math.sin(u / 2)];
    return { T: tx, D: d };
  }
  const FSTROKES = [
    [[0, 0], [0, 0.34]],
    [[0, 0.34], [0.2, 0.34]],
    [[0, 0.19], [0.14, 0.19]],
  ];
  function drawFlag(u, yaw, color, alpha) {
    const { T, D } = frame(u);
    const base = mob(u, 0);
    ctx.strokeStyle = color; ctx.globalAlpha = alpha; ctx.lineWidth = 3;
    FSTROKES.forEach(([a, b]) => {
      const pa = project(base[0] + a[0] * T[0] + a[1] * D[0], base[1] + a[0] * T[1] + a[1] * D[1], base[2] + a[0] * T[2] + a[1] * D[2], yaw);
      const pb = project(base[0] + b[0] * T[0] + b[1] * D[0], base[1] + b[0] * T[1] + b[1] * D[1], base[2] + b[0] * T[2] + b[1] * D[2], yaw);
      ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
    });
    ctx.globalAlpha = 1;
  }

  function draw() {
    t += 1;
    const yaw = 0.4 + t * 0.0016;
    if (walking) {
      tf += 0.012;
      if (tf >= Math.PI * 2) { tf = Math.PI * 2; walking = false; laps = 1; }
    }
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);

    for (let j = -3; j <= 3; j++) {
      const s = (j / 3) * 0.4;
      ctx.beginPath();
      for (let i = 0; i <= 120; i++) {
        const u = (i / 120) * Math.PI * 2;
        const p = mob(u, s); const q = project(p[0], p[1], p[2], yaw);
        i ? ctx.lineTo(q.sx, q.sy) : ctx.moveTo(q.sx, q.sy);
      }
      ctx.strokeStyle = j === 0 ? 'rgba(125,125,140,0.5)' : 'rgba(125,125,140,0.25)';
      ctx.lineWidth = j === 0 ? 1.4 : 1; ctx.stroke();
    }
    for (let i = 0; i < 28; i++) {
      const u = (i / 28) * Math.PI * 2;
      const p1 = mob(u, -0.4), p2 = mob(u, 0.4);
      const q1 = project(p1[0], p1[1], p1[2], yaw), q2 = project(p2[0], p2[1], p2[2], yaw);
      ctx.strokeStyle = 'rgba(125,125,140,0.2)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(q1.sx, q1.sy); ctx.lineTo(q2.sx, q2.sy); ctx.stroke();
    }

    drawFlag(0, yaw, palette.blue, 0.4);
    drawFlag(tf, yaw, palette.orange, 1);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText('ghost = home · orange = traveler', 340, 338);

    if (laps === 1 && !walking) {
      readout.textContent = 'returned MIRRORED — one lap exchanged orientation';
    } else if (walking) {
      readout.textContent = `walking… ${(tf / (Math.PI * 2) * 100).toFixed(0)}% of lap`;
    }
  }
  runWhenVisible(canvas, draw);
})();
