import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';

// FIG A: ant on the wire
(() => {
  const W = 680, H = 330, canvas = document.getElementById('canvas-ant');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const slider = document.getElementById('ant-z-slider');
  const zval = document.getElementById('ant-z-val');
  let zoom = parseFloat(slider.value);
  slider.addEventListener('input', () => { zoom = parseFloat(slider.value); zval.textContent = zoom + '×'; });

  const ccx = 190, ccy = 165;
  function curvePoint(a) {
    const r = 105 + 24 * Math.sin(3 * a + 1.2) + 12 * Math.sin(5 * a);
    return [ccx + r * Math.cos(a), ccy + r * Math.sin(a)];
  }
  let ant = 0;

  function draw() {
    ant += 0.004;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 240; i++) { const p = curvePoint((i / 240) * Math.PI * 2); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
    ctx.closePath(); ctx.stroke();

    const pa = curvePoint(ant);
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(pa[0], pa[1], 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText('1D manifold coiled in 2D', ccx, 315);

    const eps = 0.001;
    const p1 = curvePoint(ant - eps), p2 = curvePoint(ant + eps);
    const tx = p2[0] - p1[0], ty = p2[1] - p1[1];
    const tn = Math.hypot(tx, ty) + 1e-9;
    const ux = tx / tn, uy = ty / tn;

    const lx = 520, ly = 150, lr = 95;
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = palette.bgSoft; ctx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 2.6;
    ctx.beginPath();
    const win = 1.6 / zoom;
    let started = false;
    for (let i = -80; i <= 80; i++) {
      const p = curvePoint(ant + (i / 80) * win);
      const dx = p[0] - pa[0], dy = p[1] - pa[1];
      const rx = dx * ux + dy * uy, ry = -dx * uy + dy * ux;
      const sx = lx + rx * zoom, sy = ly + ry * zoom;
      started ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy);
      started = true;
    }
    ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(lx, ly, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = palette.axisBold; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = palette.grid; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(pa[0] + 8, pa[1]); ctx.lineTo(lx - lr - 4, ly); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText(zoom >= 25 ? 'locally flat R¹' : 'local chart lens', lx, ly + lr + 20);
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: atlas of a sphere
(() => {
  const W = 680, H = 360, canvas = document.getElementById('canvas-atlas');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const slider = document.getElementById('atlas-r-slider');
  const rval = document.getElementById('atlas-r-val');
  const readout = document.getElementById('atlas-readout');
  let rotB = 0, t = 0;
  slider.addEventListener('input', () => { rotB = parseFloat(slider.value) * Math.PI / 180; rval.textContent = slider.value + '°'; });

  const capR = Math.PI / 6;
  function sph(lat, lon) { return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]; }
  const cA = sph(0.28, -0.36), cB = sph(0.05, 0.34);
  function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function angDist(a, b) { return Math.acos(Math.max(-1, Math.min(1, dot3(a, b)))); }

  const samples = [];
  for (let la = -0.62; la <= 0.92; la += 0.115) {
    for (let lo = -1.05; lo <= 1.05; lo += 0.115) {
      const p = sph(la, lo);
      const inA = angDist(p, cA) < capR, inB = angDist(p, cB) < capR;
      if (inA || inB) samples.push({ p, inA, inB });
    }
  }

  function basis(n) {
    const up = Math.abs(n[2]) < 0.95 ? [0, 0, 1] : [1, 0, 0];
    let e1 = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]];
    const n1 = Math.hypot(e1[0], e1[1], e1[2]); e1 = e1.map((v) => v / n1);
    const e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    return [e1, e2];
  }
  const [a1, a2] = basis(cA), [b1, b2] = basis(cB);
  function chart(p, c, e1, e2) { return [dot3(p, e1), dot3(p, e2)]; }

  function draw() {
    t += 1;
    const yaw = t * 0.0018;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);

    const scx = 150, scy = 165, ss = 105;
    const proj = (p) => {
      const x1 = p[0] * Math.cos(yaw) - p[1] * Math.sin(yaw), y1 = p[0] * Math.sin(yaw) + p[1] * Math.cos(yaw);
      const tilt = 0.35;
      const y2 = y1 * Math.cos(tilt) - p[2] * Math.sin(tilt), z2 = y1 * Math.sin(tilt) + p[2] * Math.cos(tilt);
      return { sx: scx + ss * x1, sy: scy - ss * z2, front: y2 < 0.15 };
    };
    for (let li = 1; li < 6; li++) {
      const phi = (li / 6) * Math.PI - Math.PI / 2;
      ctx.beginPath();
      let on = false;
      for (let i = 0; i <= 48; i++) { const lo = (i / 48) * Math.PI * 2; const q = proj(sph(phi, lo)); on ? ctx.lineTo(q.sx, q.sy) : ctx.moveTo(q.sx, q.sy); on = true; }
      ctx.strokeStyle = 'rgba(125,125,140,0.25)'; ctx.lineWidth = 1; ctx.stroke();
    }
    for (let lo = 0; lo < 8; lo++) {
      ctx.beginPath();
      let on = false;
      for (let i = 0; i <= 48; i++) { const la = (i / 48) * Math.PI - Math.PI / 2; const q = proj(sph(la, (lo / 8) * Math.PI * 2)); on ? ctx.lineTo(q.sx, q.sy) : ctx.moveTo(q.sx, q.sy); on = true; }
      ctx.strokeStyle = 'rgba(125,125,140,0.18)'; ctx.lineWidth = 1; ctx.stroke();
    }
    samples.forEach((s) => {
      const q = proj(s.p);
      if (!q.front) return;
      const both = s.inA && s.inB;
      ctx.fillStyle = both ? palette.green : s.inA ? palette.blue : palette.orange;
      ctx.globalAlpha = both ? 0.95 : 0.6;
      ctx.beginPath(); ctx.arc(q.sx, q.sy, both ? 3 : 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText('one curved sphere, two patches', scx, 320);

    const keepA = (s) => s.inA, keepB = (s) => s.inB;
    const drawChart = (x0, label, c, e1, e2, keep, rot) => {
      const cs = 138;
      ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.strokeRect(x0, 55, 150, 200);
      samples.forEach((s) => {
        if (!keep(s)) return;
        let [u, v] = chart(s.p, c, e1, e2);
        if (rot) { const cu = u * Math.cos(rot) - v * Math.sin(rot), cv = u * Math.sin(rot) + v * Math.cos(rot); u = cu; v = cv; }
        const both = s.inA && s.inB;
        ctx.fillStyle = both ? palette.green : (keep === keepA ? palette.blue : palette.orange);
        ctx.globalAlpha = both ? 0.95 : 0.55;
        ctx.beginPath(); ctx.arc(x0 + 75 + u * cs, 155 - v * cs, both ? 3.2 : 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
      ctx.fillText(label, x0 + 75, 290);
    };
    drawChart(315, 'chart A', cA, a1, a2, keepA, 0);
    drawChart(505, 'chart B (rotated)', cB, b1, b2, keepB, rotB);

    const shared = samples.filter(s=>s.inA && s.inB);
    // Compare the flat charts separately from the physical point recovered
    // through the inverse orthographic projection on the visible hemisphere.
    const c=Math.cos(rotB), s=Math.sin(rotB);
    let maxError=0;
    for (const {p} of shared) {
      const [u,v]=chart(p,cB,b1,b2);
      const x=c*u-s*v, y=s*u+c*v;
      const depth=Math.sqrt(Math.max(0,1-x*x-y*y));
      const diff=p.map((v,i)=>depth*cB[i]+(c*x+s*y)*b1[i]+(c*y-s*x)*b2[i]-v);
      maxError=Math.max(maxError,Math.hypot(...diff));
    }
    const [u,v]=chart(shared[0].p,cB,b1,b2);
    readout.textContent = `One green point on B · (${(c*u-s*v).toFixed(3)}, ${(s*u+c*v).toFixed(3)}) · Largest return error across ${shared.length} points: ${maxError<1e-12?'below 10⁻¹²':maxError.toExponential(2)} sphere radii`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: counting intrinsic directions
(() => {
  const W = 680, H = 330, canvas = document.getElementById('canvas-dim');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('dim-readout');

  let tw = 0.3, us = 0.5, vs = 0.5, flashWire = 0, flashSurf = 0;
  const wcx = 170, wcy = 160;
  function wire(a) {
    const r = 92 + 20 * Math.sin(3 * a + 0.6) + 9 * Math.sin(5 * a + 2);
    return [wcx + r * Math.cos(a), wcy + r * Math.sin(a)];
  }
  function sheet(u, v) {
    return [380 + 240 * u + 55 * v, 255 - 150 * v - 28 * u + 22 * Math.sin(2.4 * u + 1.8 * v)];
  }

  document.getElementById('dim-w-left').addEventListener('click', () => { tw -= 0.13; flashWire = 12; draw(); });
  document.getElementById('dim-w-right').addEventListener('click', () => { tw += 0.13; flashWire = 12; draw(); });
  const clamp01 = (x) => Math.max(0.06, Math.min(0.94, x));
  document.getElementById('dim-s-left').addEventListener('click', () => { us = clamp01(us - 0.09); flashSurf = 12; draw(); });
  document.getElementById('dim-s-right').addEventListener('click', () => { us = clamp01(us + 0.09); flashSurf = 12; draw(); });
  document.getElementById('dim-s-up').addEventListener('click', () => { vs = clamp01(vs + 0.09); flashSurf = 12; draw(); });
  document.getElementById('dim-s-down').addEventListener('click', () => { vs = clamp01(vs - 0.09); flashSurf = 12; draw(); });

  function draw() {
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = palette.bg; ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 200; i++) { const p = wire((i / 200) * Math.PI * 2); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
    ctx.closePath(); ctx.stroke();
    const pw = wire(tw);
    if (flashWire > 0) { flashWire--; ctx.strokeStyle = palette.orange; ctx.lineWidth = 4; ctx.beginPath(); for (let i = -14; i <= 14; i++) { const p = wire(tw + i * 0.01); i === -14 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); } ctx.stroke(); }
    ctx.fillStyle = palette.blue;
    ctx.beginPath(); ctx.arc(pw[0], pw[1], 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText('wire: 1D (only forward/back)', 170, 305);

    ctx.strokeStyle = 'rgba(125,125,140,0.3)'; ctx.lineWidth = 1;
    for (let gu = 0; gu <= 10; gu++) {
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const p = sheet(gu / 10, i / 20); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.stroke();
    }
    for (let gv = 0; gv <= 10; gv++) {
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const p = sheet(i / 20, gv / 10); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
      ctx.stroke();
    }
    const ps = sheet(us, vs);
    if (flashSurf > 0) { flashSurf--; ctx.strokeStyle = palette.orange; ctx.lineWidth = 2; ctx.strokeRect(ps[0] - 16, ps[1] - 16, 32, 32); }
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(ps[0], ps[1], 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText('surface: 2D (two independent directions)', 500, 305);

    const wireAngle = ((tw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    readout.textContent = `wire (1D): θ = ${wireAngle.toFixed(2)} rad · surface (2D): (u, v) = (${us.toFixed(2)}, ${vs.toFixed(2)})`;
  }
  runWhenVisible(canvas, draw);
})();
