import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../../common.js';

(() => {
  const canvas = document.getElementById('canvas-freeloop');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const readout = document.getElementById('fl-readout');
  const clearBtn = document.getElementById('fl-clear');
  const demoBtn = document.getElementById('fl-demo');

  const sound = makeSoundToggle(document.getElementById('freeloop-controls'), { label: 'hear the drone' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const scl = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const nrm = (a) => { const n = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
  function rotAbout(v, axis, ang) {
    const k = nrm(axis), c = Math.cos(ang), s = Math.sin(ang);
    return add(add(scl(v, c), scl(cross(k, v), s)), scl(k, dot(k, v) * (1 - c)));
  }
  function slerp(a, b, t) {
    const w = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    if (w < 1e-9) return a;
    return nrm(add(scl(a, Math.sin((1 - t) * w) / Math.sin(w)), scl(b, Math.sin(t * w) / Math.sin(w))));
  }

  const gcx = 340, gcy = 210, gr = 165, tilt = 0.45;
  function proj(v) {
    const z2 = v[1] * Math.sin(tilt) + v[2] * Math.cos(tilt);
    const y2 = v[1] * Math.cos(tilt) - v[2] * Math.sin(tilt);
    return { sx: gcx + gr * v[0], sy: gcy - gr * z2, depth: y2 };
  }
  function unproj(sx, sy, prev) {
    const u = (sx - gcx) / gr, w = (gcy - sy) / gr;
    const rho2 = 1 - u * u;
    if (rho2 <= 0.0004 || u * u + w * w >= 0.985) return null;
    const rho = Math.sqrt(rho2);
    if (Math.abs(w / rho) > 0.9995) return null;
    const dpsi = Math.acos(Math.max(-1, Math.min(1, w / rho)));
    const cand = [tilt - dpsi, tilt + dpsi].map(psi => [u, rho * Math.sin(psi), rho * Math.cos(psi)]);
    if (!prev) return cand[0][1] * Math.cos(tilt) - cand[0][2] * Math.sin(tilt) <
                       cand[1][1] * Math.cos(tilt) - cand[1][2] * Math.sin(tilt) ? cand[0] : cand[1];
    const d0 = dot(add(cand[0], scl(prev, -1)), add(cand[0], scl(prev, -1)));
    const d1 = dot(add(cand[1], scl(prev, -1)), add(cand[1], scl(prev, -1)));
    return d0 < d1 ? cand[0] : cand[1];
  }

  let drawing = false;
  let raw = [];
  let loop = null;
  let areaHol = null, transHol = null;
  let replayI = 0;
  let carried = null;
  let startTan = null;
  let laps = 0, accum = 0;

  function screenXY(e) {
    const r = canvas.getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return [(t.clientX - r.left) * (680 / r.width), (t.clientY - r.top) * (440 / r.height)];
  }
  function down(e) {
    const [sx, sy] = screenXY(e);
    const v = unproj(sx, sy, null);
    if (!v) return;
    drawing = true; raw = [v]; loop = null; areaHol = transHol = null;
    e.preventDefault();
  }
  function move(e) {
    if (!drawing) return;
    const [sx, sy] = screenXY(e);
    const v = unproj(sx, sy, raw[raw.length - 1]);
    if (!v) return;
    if (Math.acos(Math.max(-1, Math.min(1, dot(v, raw[raw.length - 1])))) > 0.045) raw.push(v);
    e.preventDefault();
  }
  function up() {
    if (!drawing) return;
    drawing = false;
    if (raw.length >= 8) closeLoop(raw);
    else { raw = []; readout.textContent = 'loop too small — draw a bigger one'; }
  }
  canvas.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  canvas.addEventListener('touchend', up);

  clearBtn.addEventListener('click', () => {
    raw = []; loop = null; areaHol = transHol = null; laps = 0; accum = 0;
    readout.textContent = 'draw a loop to begin';
  });
  demoBtn.addEventListener('click', () => {
    const W = 70 * Math.PI / 180;
    const verts = [[0, 0, 1],
      [Math.cos(-W / 2 + 1.2), Math.sin(-W / 2 + 1.2), 0],
      [Math.cos(W / 2 + 1.2), Math.sin(W / 2 + 1.2), 0]];
    const pts = [];
    const order = [nrm([0, 0, 1]), nrm(verts[2]), nrm(verts[1])];
    for (let i = 0; i < 3; i++) {
      const a = order[i], b = order[(i + 1) % 3];
      for (let k = 0; k < 30; k++) pts.push(slerp(a, b, k / 30));
    }
    closeLoop(pts);
  });

  function closeLoop(pts) {
    const dense = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const w = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
      const n = Math.max(1, Math.ceil(w / 0.03));
      for (let k = 0; k < n; k++) dense.push(slerp(a, b, k / n));
    }
    loop = dense;
    const c = nrm(loop.reduce((s, p) => add(s, p), [0, 0, 0]));
    let om = 0;
    for (let i = 0; i < loop.length; i++) {
      const v2 = loop[i], v3 = loop[(i + 1) % loop.length];
      const num = dot(c, cross(v2, v3));
      const den = 1 + dot(c, v2) + dot(v2, v3) + dot(v3, c);
      om += 2 * Math.atan2(num, den);
    }
    areaHol = om;

    const p0 = loop[0];
    let t0 = cross(p0, [0, 0, 1]);
    if (Math.hypot(...t0) < 1e-6) t0 = cross(p0, [1, 0, 0]);
    startTan = nrm(t0);
    let v = startTan.slice();
    for (let i = 0; i < loop.length; i++) {
      const a = loop[i], b = loop[(i + 1) % loop.length];
      const axis = cross(a, b);
      const ang = Math.atan2(Math.hypot(...axis), dot(a, b));
      if (Math.hypot(...axis) > 1e-12) v = rotAbout(v, axis, ang);
      const p = loop[(i + 1) % loop.length];
      v = add(v, scl(p, -dot(v, p)));
      v = nrm(v);
    }
    transHol = Math.atan2(dot(cross(startTan, v), p0), dot(startTan, v));
    replayI = 0; carried = startTan.slice(); laps = 0;
    raw = [];
  }

  function drawArrow3D(pos, dir, len, color, width, alpha) {
    const tip = add(pos, scl(dir, len));
    const a = proj(pos), b = proj(tip);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    const a2 = Math.atan2(b.sy - a.sy, b.sx - a.sx);
    ctx.beginPath();
    ctx.moveTo(b.sx, b.sy);
    ctx.lineTo(b.sx - 8 * Math.cos(a2 - 0.42), b.sy - 8 * Math.sin(a2 - 0.42));
    ctx.lineTo(b.sx - 8 * Math.cos(a2 + 0.42), b.sy - 8 * Math.sin(a2 + 0.42));
    ctx.fill(); ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 440);

    for (let li = 1; li < 6; li++) {
      const phi = (li / 6) * Math.PI;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const th = (i / 60) * Math.PI * 2;
        const p = proj([Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)]);
        i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
      }
      ctx.strokeStyle = palette.grid; ctx.lineWidth = 1; ctx.stroke();
    }
    for (let lo = 0; lo < 10; lo++) {
      const th = (lo / 10) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++) {
        const phi = (i / 60) * Math.PI;
        const p = proj([Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi)]);
        i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
      }
      ctx.strokeStyle = palette.bondFaint; ctx.lineWidth = 1; ctx.stroke();
    }

    if (raw.length > 1) {
      ctx.save();
      ctx.strokeStyle = palette.purple; ctx.globalAlpha = 0.8; ctx.lineWidth = 2;
      ctx.beginPath();
      raw.forEach((v, i) => { const p = proj(v); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
      ctx.stroke();
      ctx.restore();
    }

    if (loop) {
      ctx.strokeStyle = palette.purple; ctx.lineWidth = 2.2;
      ctx.beginPath();
      loop.forEach((v, i) => { const p = proj(v); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); });
      ctx.closePath(); ctx.stroke();

      const steps = 3;
      for (let k = 0; k < steps; k++) {
        const a = loop[replayI], b = loop[(replayI + 1) % loop.length];
        const axis = cross(a, b);
        const ang = Math.atan2(Math.hypot(...axis), dot(a, b));
        if (Math.hypot(...axis) > 1e-12) carried = rotAbout(carried, axis, ang);
        carried = nrm(add(carried, scl(b, -dot(carried, b))));
        replayI = (replayI + 1) % loop.length;
        if (replayI === 0) {
          laps += 1;
          accum = Math.min(accum + Math.abs(transHol), 4 * Math.PI);
          carried = startTan.slice();
        }
      }
      drawArrow3D(loop[0], startTan, 0.4, palette.textFaint, 1.5, 0.55);
      const pos = loop[replayI];
      drawArrow3D(pos, carried, 0.36, palette.orange, 2.5, 1);
      const wp = proj(pos);
      ctx.fillStyle = palette.burgundy;
      ctx.beginPath(); ctx.arc(wp.sx, wp.sy, 5, 0, Math.PI * 2); ctx.fill();

      const tDeg = transHol * 180 / Math.PI, aDeg = areaHol * 180 / Math.PI;
      const agree = Math.abs(Math.atan2(Math.sin(transHol-areaHol), Math.cos(transHol-areaHol))) < 1.5*Math.PI/180;
      ctx.fillStyle = agree ? palette.green : palette.textSoft;
      ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(`transport says ${tDeg >= 0 ? '+' : ''}${tDeg.toFixed(1)}° · area says ${aDeg >= 0 ? '+' : ''}${aDeg.toFixed(1)}°${agree ? ' — they agree' : ''}`, 340, 425);
      readout.textContent = `transport ${tDeg >= 0 ? '+' : ''}${tDeg.toFixed(1)}° · area ${aDeg >= 0 ? '+' : ''}${aDeg.toFixed(1)}°${agree ? ' — they agree' : ''} · laps = ${laps}`;
    } else if (!drawing) {
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
      ctx.fillText('drag on the sphere to draw a loop — release to close it', 340, 425);
    }

    voice.set(0, 220 * Math.pow(2, accum / (2 * Math.PI)), 0.9);
  }
  runWhenVisible(canvas, draw);
})();
