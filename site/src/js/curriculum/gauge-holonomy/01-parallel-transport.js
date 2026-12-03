import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../../common.js';
import '../glossary-terms.js';

// ============================================================
// FIG A: flat vs globe — parallel transport around a triangle
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-walk');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const slider = document.getElementById('walk-w-slider');
  const wval = document.getElementById('walk-w-val');
  const readout = document.getElementById('walk-readout');
  const resetBtn = document.getElementById('walk-reset');

  let W = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => {
    W = parseFloat(slider.value) * Math.PI / 180;
    wval.textContent = slider.value + '°';
  });

  const sound = makeSoundToggle(document.getElementById('walk-controls'), { label: 'hear the drone' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  let s = 0;
  let laps = 0;
  let accum = 0;
  let lastGlobeRot = null;
  resetBtn.addEventListener('click', () => { s = 0; laps = 0; accum = 0; lastGlobeRot = null; });

  function globeState(u, Wnow) {
    const l1 = -Wnow / 2, l2 = Wnow / 2;
    if (u < 1) {
      const phi = u * Math.PI / 2;
      return {
        pos: [Math.sin(phi) * Math.cos(l1), Math.sin(phi) * Math.sin(l1), Math.cos(phi)],
        arrow: [Math.cos(phi) * Math.cos(l1), Math.cos(phi) * Math.sin(l1), -Math.sin(phi)],
      };
    }
    if (u < 2) {
      const lam = l1 + (u - 1) * Wnow;
      return { pos: [Math.cos(lam), Math.sin(lam), 0], arrow: [0, 0, -1] };
    }
    const phi = (3 - u) * Math.PI / 2;
    return {
      pos: [Math.sin(phi) * Math.cos(l2), Math.sin(phi) * Math.sin(l2), Math.cos(phi)],
      arrow: [Math.cos(phi) * Math.cos(l2), Math.cos(phi) * Math.sin(l2), -Math.sin(phi)],
    };
  }

  const gcx = 480, gcy = 205, gr = 118, tilt = 0.85, yaw = -1.35;
  function proj(v) {
    const x = v[0], y = v[1], z = v[2];
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
    const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
    const z2 = y1 * Math.sin(tilt) + z * Math.cos(tilt);
    const y2 = y1 * Math.cos(tilt) - z * Math.sin(tilt);
    return { sx: gcx + gr * x1, sy: gcy - gr * z2, depth: y2 };
  }
  function drawArrow3D(pos, dir, len, color, width, alpha) {
    const tip = [pos[0] + dir[0] * len, pos[1] + dir[1] * len, pos[2] + dir[2] * len];
    const a = proj(pos), b = proj(tip);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    const ang = Math.atan2(b.sy - a.sy, b.sx - a.sx);
    ctx.beginPath();
    ctx.moveTo(b.sx, b.sy);
    ctx.lineTo(b.sx - 8 * Math.cos(ang - 0.42), b.sy - 8 * Math.sin(ang - 0.42));
    ctx.lineTo(b.sx - 8 * Math.cos(ang + 0.42), b.sy - 8 * Math.sin(ang + 0.42));
    ctx.fill();
    ctx.restore();
  }
  function drawArrow2D(x, y, ang, len, color, width, alpha) {
    const bx = x + Math.cos(ang) * len, by = y - Math.sin(ang) * len;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
    const a2 = Math.atan2(by - y, bx - x);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 8 * Math.cos(a2 - 0.42), by - 8 * Math.sin(a2 - 0.42));
    ctx.lineTo(bx - 8 * Math.cos(a2 + 0.42), by - 8 * Math.sin(a2 + 0.42));
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    s += 0.008;
    if (s >= 3) {
      s -= 3;
      laps += 1;
      lastGlobeRot = W;
      accum = Math.min(accum + W, 4 * Math.PI);
    }

    ctx.clearRect(0, 0, 680, 400);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
    ctx.fillText('flat patch', 170, 30);

    const scale = 0.45 + 0.55 * (W / Math.PI);
    const T = [[170, 90], [95, 285], [245, 285]].map(([x, y]) => [170 + (x - 170) * scale, 200 + (y - 200) * scale]);
    ctx.strokeStyle = palette.purple; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(T[0][0], T[0][1]); ctx.lineTo(T[1][0], T[1][1]); ctx.lineTo(T[2][0], T[2][1]); ctx.closePath();
    ctx.stroke();

    const u = s;
    let P;
    if (u < 1)      P = [T[0][0] + (T[1][0] - T[0][0]) * u,       T[0][1] + (T[1][1] - T[0][1]) * u];
    else if (u < 2) P = [T[1][0] + (T[2][0] - T[1][0]) * (u - 1), T[1][1] + (T[2][1] - T[1][1]) * (u - 1)];
    else            P = [T[2][0] + (T[0][0] - T[2][0]) * (u - 2), T[2][1] + (T[0][1] - T[2][1]) * (u - 2)];

    const flatStartAng = Math.atan2(-(T[1][1] - T[0][1]), T[1][0] - T[0][0]);
    drawArrow2D(T[0][0], T[0][1], flatStartAng, 34, palette.textFaint, 1.5, 0.55);
    drawArrow2D(P[0], P[1], flatStartAng, 34, palette.orange, 2.5, 1);
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(P[0], P[1], 5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace';
    ctx.fillText('returns rotated 0.0°', 170, 360);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif';
    ctx.fillText('globe (unit sphere)', gcx, 30);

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

    ctx.strokeStyle = palette.purple; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const st = globeState(i / 40, W); const p = proj(st.pos); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
    for (let i = 0; i <= 40; i++) { const st = globeState(1 + i / 40, W); const p = proj(st.pos); ctx.lineTo(p.sx, p.sy); }
    for (let i = 0; i <= 40; i++) { const st = globeState(2 + i / 40, W); const p = proj(st.pos); ctx.lineTo(p.sx, p.sy); }
    ctx.stroke();

    const start = globeState(0.0001, W);
    drawArrow3D([0, 0, 1], start.arrow, 0.38, palette.textFaint, 1.5, 0.55);

    if (lastGlobeRot !== null) {
      const end = globeState(2.9999, W);
      drawArrow3D([0, 0, 1], end.arrow, 0.38, palette.green, 2.2, 0.9);
    }

    const st = globeState(s, W);
    drawArrow3D(st.pos, st.arrow, 0.34, palette.orange, 2.5, 1);
    const wp = proj(st.pos);
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(wp.sx, wp.sy, 5, 0, Math.PI * 2); ctx.fill();

    const deg = (W * 180 / Math.PI).toFixed(1);
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`enclosed area = ${W.toFixed(2)} rad`, gcx, 355);
    ctx.fillText(lastGlobeRot === null ? 'first lap in progress…' : `returns rotated ${deg}° = the area`, gcx, 375);

    readout.textContent = lastGlobeRot === null
      ? `flat: 0° · globe: first lap in progress… · laps = 0`
      : `flat: 0° · globe: rotated ${deg}° = enclosed area ${W.toFixed(2)} rad · laps = ${laps}`;

    voice.set(0, 220 * Math.pow(2, accum / (2 * Math.PI)), 0.9);
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: the cone — flat everywhere, curved at one point
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-cone');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const slider = document.getElementById('cone-d-slider');
  const dval = document.getElementById('cone-d-val');
  const readout = document.getElementById('cone-readout');
  const resetBtn = document.getElementById('cone-reset');

  let delta = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => {
    delta = parseFloat(slider.value) * Math.PI / 180;
    dval.textContent = slider.value + '°';
  });

  let s = 0;
  let done = false;
  resetBtn.addEventListener('click', () => { s = 0; done = false; });

  function draw() {
    s += 0.0035;
    if (s >= 1) { s -= 1; done = true; }

    ctx.clearRect(0, 0, 680, 400);
    const beta = 2 * Math.PI - delta;

    const ax = 168, ay = 205, R = 130, r0 = 88;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
    ctx.fillText('the cone, unrolled (flat)', ax, 30);

    const a0 = -Math.PI / 2 - beta / 2;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.arc(ax, ay, R, a0, a0 + beta);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = palette.burgundy; ctx.save(); ctx.globalAlpha = 0.55;
    ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.arc(ax, ay, R, a0 + beta, a0 + 2 * Math.PI);
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = palette.burgundy; ctx.globalAlpha = 0.85; ctx.font = 'italic 11px serif';
    const midGhost = a0 + beta + delta / 2;
    ctx.fillText('the missing wedge', ax + Math.cos(midGhost) * (R + 26), ay + Math.sin(midGhost) * (R + 26));
    ctx.restore();

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif';
    ctx.fillText('glue', ax + Math.cos(a0) * (R + 12), ay + Math.sin(a0) * (R + 12));
    ctx.fillText('glue', ax + Math.cos(a0 + beta) * (R + 12), ay + Math.sin(a0 + beta) * (R + 12));

    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(ax, ay, 4.5, 0, Math.PI * 2); ctx.fill();

    const psi = a0 + s * beta;
    ctx.strokeStyle = palette.purple; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, r0, a0, a0 + beta); ctx.stroke();

    function drawA(x, y, ang, color, width, alpha) {
      const bx = x + Math.cos(ang) * 30, by = y - Math.sin(ang) * 30;
      ctx.save(); ctx.globalAlpha = alpha;
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
      const a2 = Math.atan2(by - y, bx - x);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 8 * Math.cos(a2 - 0.42), by - 8 * Math.sin(a2 - 0.42));
      ctx.lineTo(bx - 8 * Math.cos(a2 + 0.42), by - 8 * Math.sin(a2 + 0.42));
      ctx.fill(); ctx.restore();
    }

    const arrowAngFlat = 0.9;
    const sx0 = ax + Math.cos(a0) * r0, sy0 = ay + Math.sin(a0) * r0;
    drawA(sx0, sy0, arrowAngFlat, palette.textFaint, 1.5, 0.55);
    const wx = ax + Math.cos(psi) * r0, wy = ay + Math.sin(psi) * r0;
    drawA(wx, wy, arrowAngFlat, palette.orange, 2.5, 1);
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(wx, wy, 5, 0, Math.PI * 2); ctx.fill();
    if (done) drawA(sx0, sy0, arrowAngFlat + delta, palette.green, 2.2, 0.9);

    const ccx = 505, ccy = 210;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
    ctx.fillText('the cone, assembled', ccx, 30);

    const sinA = beta / (2 * Math.PI);
    const cosA = Math.sqrt(Math.max(0, 1 - sinA * sinA));
    const L0 = 1.05;
    const apex = [0, 0, 0.72];
    const tilt2 = 0.42, sc = 150;
    function proj2(v) {
      const y2 = v[1] * Math.cos(tilt2) - v[2] * Math.sin(tilt2);
      const z2 = v[1] * Math.sin(tilt2) + v[2] * Math.cos(tilt2);
      return { sx: ccx + sc * v[0], sy: ccy - sc * z2, depth: y2 };
    }
    function conePos(phi, L) {
      return [apex[0] + L * sinA * Math.cos(phi), apex[1] + L * sinA * Math.sin(phi), apex[2] - L * cosA];
    }
    ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
    for (let k = 0; k < 12; k++) {
      const phi = (k / 12) * Math.PI * 2;
      const a = proj2(apex), b = proj2(conePos(phi, 1.45));
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) { const p = proj2(conePos((i / 72) * Math.PI * 2, 1.45)); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
    ctx.strokeStyle = palette.grid; ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i <= 72; i++) { const p = proj2(conePos((i / 72) * Math.PI * 2, L0)); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
    ctx.strokeStyle = palette.purple; ctx.lineWidth = 2; ctx.stroke();

    const ap = proj2(apex);
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(ap.sx, ap.sy, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif';
    ctx.fillText('all the curvature', ap.sx + 62, ap.sy - 8);
    ctx.fillText('lives here', ap.sx + 62, ap.sy + 5);

    const phiW = s * Math.PI * 2;
    const th0 = 0.6;
    function coneArrow(phi) {
      const thRel = th0 - phi * sinA;
      const cp = Math.cos(phi), sp = Math.sin(phi);
      const slope = [sinA * cp, sinA * sp, -cosA];
      const circ = [-sp, cp, 0];
      return [
        Math.cos(thRel) * slope[0] + Math.sin(thRel) * circ[0],
        Math.cos(thRel) * slope[1] + Math.sin(thRel) * circ[1],
        Math.cos(thRel) * slope[2] + Math.sin(thRel) * circ[2],
      ];
    }
    function drawA3(pos, dir, color, width, alpha) {
      const tip = [pos[0] + dir[0] * 0.34, pos[1] + dir[1] * 0.34, pos[2] + dir[2] * 0.34];
      const a = proj2(pos), b = proj2(tip);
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
    drawA3(conePos(0, L0), coneArrow(0), palette.textFaint, 1.5, 0.55);
    if (done) drawA3(conePos(0, L0), coneArrow(2 * Math.PI), palette.green, 2.2, 0.9);
    drawA3(conePos(phiW, L0), coneArrow(phiW), palette.orange, 2.5, 1);
    const wpx = proj2(conePos(phiW, L0));
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(wpx.sx, wpx.sy, 5, 0, Math.PI * 2); ctx.fill();

    const dd = (delta * 180 / Math.PI).toFixed(0);
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(done ? `returns rotated ${dd}° = the missing wedge` : 'first lap in progress…', ccx, 385);
    readout.textContent = done ? `returns rotated ${dd}° = the missing wedge` : 'first lap in progress…';
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG C: two roads, two answers — path dependence
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-tworoads');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const slider = document.getElementById('tr-w-slider');
  const wval = document.getElementById('tr-w-val');
  const readout = document.getElementById('tworoads-readout');
  const resetBtn = document.getElementById('tr-reset');

  let W = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => {
    W = parseFloat(slider.value) * Math.PI / 180;
    wval.textContent = slider.value + '°';
  });

  let s = 0;
  let arrived = false;
  resetBtn.addEventListener('click', () => { s = 0; arrived = false; });

  const gcx = 340, gcy = 205, gr = 130, tilt = 0.85, yaw = -1.05;
  function proj(v) {
    const x1 = v[0] * Math.cos(yaw) - v[1] * Math.sin(yaw);
    const y1 = v[0] * Math.sin(yaw) + v[1] * Math.cos(yaw);
    const z2 = y1 * Math.sin(tilt) + v[2] * Math.cos(tilt);
    return { sx: gcx + gr * x1, sy: gcy - gr * z2 };
  }
  function drawA3(pos, dir, len, color, width, alpha) {
    const tip = [pos[0] + dir[0] * len, pos[1] + dir[1] * len, pos[2] + dir[2] * len];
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

  function route1(u) {
    const phi = u * Math.PI / 2;
    const t = [Math.cos(phi) * Math.cos(W), Math.cos(phi) * Math.sin(W), -Math.sin(phi)];
    const n = [-Math.sin(W), Math.cos(W), 0];
    const cW = Math.cos(W), sW = Math.sin(W);
    return {
      pos: [Math.sin(phi) * Math.cos(W), Math.sin(phi) * Math.sin(W), Math.cos(phi)],
      arrow: [cW * t[0] - sW * n[0], cW * t[1] - sW * n[1], cW * t[2] - sW * n[2]],
    };
  }
  function route2(u) {
    if (u < 0.5) {
      const phi = (u / 0.5) * Math.PI / 2;
      return {
        pos: [Math.sin(phi), 0, Math.cos(phi)],
        arrow: [Math.cos(phi), 0, -Math.sin(phi)],
      };
    }
    const lam = ((u - 0.5) / 0.5) * W;
    return { pos: [Math.cos(lam), Math.sin(lam), 0], arrow: [0, 0, -1] };
  }

  function draw() {
    if (s < 1) s = Math.min(1, s + 0.006);
    if (s >= 1) arrived = true;

    ctx.clearRect(0, 0, 680, 400);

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

    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) { const p = proj(route1(i / 50).pos); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
    ctx.stroke();
    ctx.strokeStyle = palette.orange;
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) { const p = proj(route2(i / 50).pos); i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy); }
    ctx.stroke();

    const pA = proj([0, 0, 1]);
    const pB = proj([Math.cos(W), Math.sin(W), 0]);
    ctx.fillStyle = palette.text; ctx.font = '600 13px serif'; ctx.textAlign = 'center';
    ctx.fillText('A', pA.sx - 12, pA.sy - 8);
    ctx.fillText('B', pB.sx + 14, pB.sy + 4);

    drawA3([0, 0, 1], [1, 0, 0], 0.36, palette.textFaint, 1.5, 0.55);

    const r1 = route1(s), r2 = route2(s);
    drawA3(r1.pos, r1.arrow, 0.32, palette.blue, 2.4, 1);
    drawA3(r2.pos, r2.arrow, 0.32, palette.orange, 2.4, 1);
    [r1, r2].forEach((r, i) => {
      const p = proj(r.pos);
      ctx.fillStyle = i === 0 ? palette.blue : palette.orange;
      ctx.beginPath(); ctx.arc(p.sx, p.sy, 5, 0, Math.PI * 2); ctx.fill();
    });

    const wd = (W * 180 / Math.PI).toFixed(0);
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'center';
    if (arrived) {
      const d = r1.arrow[0] * r2.arrow[0] + r1.arrow[1] * r2.arrow[1] + r1.arrow[2] * r2.arrow[2];
      const mis = Math.acos(Math.max(-1, Math.min(1, d))) * 180 / Math.PI;
      ctx.fillText(`deliveries disagree by ${mis.toFixed(1)}° = area between the roads (${wd}°)`, 340, 385);
      readout.textContent = `deliveries disagree by ${mis.toFixed(1)}° = area between the roads (${wd}°)`;
    } else {
      ctx.fillText('couriers en route…', 340, 385);
      readout.textContent = 'couriers en route…';
    }
  }
  runWhenVisible(canvas, draw);
})();
