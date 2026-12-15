import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';
import '../glossary-terms.js';

// ============================================================
// FIG A: gauge — nine towns, private norths
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-towns');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const readout = document.getElementById('towns-readout');

  const N = 9;
  const initG = [0.4, 1.9, 5.4, 2.9, 0.9, 4.1, 3.6, 5.9, 1.4];
  let g = initG.slice();
  let gTarget = initG.slice();
  let Theta = 0.35;
  let ThetaTarget = 0.35;
  let status = '';

  document.getElementById('towns-regauge').addEventListener('click', () => {
    gTarget = gTarget.map(() => Math.random() * Math.PI * 2);
    status = 'every number changed — nothing real did.';
  });
  document.getElementById('towns-physical').addEventListener('click', () => {
    ThetaTarget += Math.PI / 6;
    status = 'the arrows moved — and every town, whatever its convention, agrees on how much.';
  });
  document.getElementById('towns-reset').addEventListener('click', () => {
    gTarget = initG.slice(); ThetaTarget = 0.35; status = '';
  });

  function angLerp(a, b, k) {
    let d = b - a;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return a + d * k;
  }

  function draw() {
    for (let i = 0; i < N; i++) g[i] = angLerp(g[i], gTarget[i], 0.12);
    Theta = angLerp(Theta, ThetaTarget, 0.12);

    ctx.clearRect(0, 0, 680, 360);

    for (let i = 0; i < N; i++) {
      const cx = 130 + (i % 3) * 210, cy = 70 + Math.floor(i / 3) * 105;

      ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = palette.textFaint; ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(g[i]) * 30, cy - Math.sin(g[i]) * 30);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = palette.orange; ctx.fillStyle = palette.orange; ctx.lineWidth = 2.5;
      const ax = cx + Math.cos(Theta) * 30, ay = cy - Math.sin(Theta) * 30;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ax, ay); ctx.stroke();
      const aa = Math.atan2(ay - cy, ax - cx);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - 7 * Math.cos(aa - 0.42), ay - 7 * Math.sin(aa - 0.42));
      ctx.lineTo(ax - 7 * Math.cos(aa + 0.42), ay - 7 * Math.sin(aa + 0.42));
      ctx.fill();

      let rep = (Theta - g[i]) * 180 / Math.PI;
      while (rep > 180) rep -= 360;
      while (rep <= -180) rep += 360;
      ctx.fillStyle = palette.textSoft; ctx.font = '12px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText((rep >= 0 ? '+' : '') + rep.toFixed(0) + '°', cx, cy + 52);
    }

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('faint dashes: each town’s private “north” · orange: the actual arrow · number: what the town reports', 340, 348);

    readout.textContent = status || ' ';
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: two mapmakers — find the dictionary entry
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-maps');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const slider = document.getElementById('maps-d-slider');
  const dval = document.getElementById('maps-d-val');
  const readout = document.getElementById('maps-readout');
  const newBtn = document.getElementById('maps-new');

  const world = [0.5, 2.1, 4.3];
  const names = ['mill', 'bridge', 'oak'];
  let Delta = 2.4;
  let dial = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => {
    dial = parseFloat(slider.value) * Math.PI / 180;
    dval.textContent = slider.value + '°';
  });
  newBtn.addEventListener('click', () => {
    Delta = (Delta + 0.8 + Math.random() * (Math.PI * 2 - 1.6)) % (Math.PI * 2);
  });

  function drawChart(cx, cy, label, northAng, arrows, opts) {
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, 120, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = palette.textFaint; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx, cy - 104); ctx.lineTo(cx, cy - 122); ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('N', cx, cy - 128);
    ctx.fillText(label, cx, cy + 146);

    arrows.forEach((wAng, i) => {
      const px = cx + Math.cos((i / 3) * Math.PI * 2 + 0.5) * 62;
      const py = cy + Math.sin((i / 3) * Math.PI * 2 + 0.5) * 62;
      const chartAng = wAng - northAng + Math.PI / 2;
      const bx = px + Math.cos(chartAng) * 34, by = py - Math.sin(chartAng) * 34;
      ctx.save();
      ctx.globalAlpha = opts.alpha;
      ctx.strokeStyle = opts.color; ctx.fillStyle = opts.color; ctx.lineWidth = opts.width;
      if (opts.dash) ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
      const aa = Math.atan2(by - py, bx - px);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - 7 * Math.cos(aa - 0.42), by - 7 * Math.sin(aa - 0.42));
      ctx.lineTo(bx - 7 * Math.cos(aa + 0.42), by - 7 * Math.sin(aa + 0.42));
      ctx.fill();
      ctx.restore();
      if (opts.labels) {
        ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'center';
        ctx.fillText(names[i], px, py + 16);
        let rep = (wAng - northAng) * 180 / Math.PI;
        while (rep > 180) rep -= 360;
        while (rep <= -180) rep += 360;
        ctx.fillStyle = opts.color; ctx.font = '10px "SF Mono", monospace';
        ctx.fillText((rep >= 0 ? '+' : '') + rep.toFixed(0) + '°', px, py + 28);
      }
    });
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 400);

    drawChart(168, 185, 'mapmaker A', 0, world, { color: palette.blue, width: 2.4, alpha: 1, labels: true });
    drawChart(512, 185, 'mapmaker B', Delta, world, { color: palette.orange, width: 2.4, alpha: 1, labels: true });

    const translated = world.map(w => w - Delta + dial);
    drawChart(168, 185, '', 0, translated, { color: palette.green, width: 2, alpha: 0.8, dash: true, labels: false });

    let m = 0;
    for (let i = 0; i < 3; i++) m += Math.cos(translated[i] - world[i]);
    m /= 3;
    const error = Math.acos(Math.min(1,Math.max(-1,m)))*180/Math.PI;
    const aligned = error <= 0.500001; // nearest tick on the one-degree dial

    ctx.fillStyle = aligned ? palette.green : palette.textSoft;
    ctx.font = '600 15px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`Remaining angle · ${error.toFixed(1)}°`, 340, 372);
    if (aligned) {
      ctx.font = 'italic 12px serif'; ctx.fillStyle = palette.textFaint;
      ctx.fillText('Aligned to the nearest degree', 340, 390);
    }
    readout.textContent = `Gap ${error.toFixed(1)}°` + (aligned ? ' · aligned to the nearest degree' : '');
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG C: Foucault — transport performed by a planet
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-foucault');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const slider = document.getElementById('fc-lat-slider');
  const lval = document.getElementById('fc-lat-val');
  const readout = document.getElementById('fc-readout');

  let lat = parseFloat(slider.value) * Math.PI / 180;
  slider.addEventListener('input', () => {
    lat = parseFloat(slider.value) * Math.PI / 180;
    lval.textContent = slider.value + '°';
  });

  let swing = 0;
  let osc = 0;

  const gcx = 180, gcy = 180, gr = 110, tilt = 0.5;
  function proj(v) {
    const z2 = v[1] * Math.sin(tilt) + v[2] * Math.cos(tilt);
    return { sx: gcx + gr * v[0], sy: gcy - gr * z2 };
  }

  function draw() {
    swing += 0.012 * Math.sin(lat);
    osc += 0.16;

    ctx.clearRect(0, 0, 680, 360);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
    ctx.fillText('the daily round trip', gcx, 28);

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
    const phiLat = Math.PI / 2 - lat;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const th = (i / 60) * Math.PI * 2;
      const p = proj([Math.sin(phiLat) * Math.cos(th), Math.sin(phiLat) * Math.sin(th), Math.cos(phiLat)]);
      i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy);
    }
    ctx.strokeStyle = palette.purple; ctx.lineWidth = 2.4; ctx.stroke();

    const thDot = swing * 2.5;
    const dp = proj([Math.sin(phiLat) * Math.cos(thDot), Math.sin(phiLat) * Math.sin(thDot), Math.cos(phiLat)]);
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(dp.sx, dp.sy, 5, 0, Math.PI * 2); ctx.fill();

    const fcx = 505, fcy = 180, fr = 118;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 13px serif';
    ctx.fillText('the floor of the museum', fcx, 28);

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(fcx, fcy, fr, 0, Math.PI * 2); ctx.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.strokeStyle = palette.grid;
      ctx.beginPath();
      ctx.moveTo(fcx + Math.cos(a) * (fr - 8), fcy + Math.sin(a) * (fr - 8));
      ctx.lineTo(fcx + Math.cos(a) * fr, fcy + Math.sin(a) * fr);
      ctx.stroke();
    }
    const hourAgo = swing - 0.26 * Math.sin(lat) * 2;
    ctx.strokeStyle = palette.textFaint; ctx.save(); ctx.globalAlpha = 0.45; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fcx - Math.cos(hourAgo) * fr * 0.85, fcy - Math.sin(hourAgo) * fr * 0.85);
    ctx.lineTo(fcx + Math.cos(hourAgo) * fr * 0.85, fcy + Math.sin(hourAgo) * fr * 0.85);
    ctx.stroke(); ctx.restore();

    ctx.strokeStyle = palette.orange; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(fcx - Math.cos(swing) * fr * 0.85, fcy - Math.sin(swing) * fr * 0.85);
    ctx.lineTo(fcx + Math.cos(swing) * fr * 0.85, fcy + Math.sin(swing) * fr * 0.85);
    ctx.stroke();

    const bobR = Math.sin(osc) * fr * 0.8;
    ctx.fillStyle = palette.orange;
    ctx.beginPath();
    ctx.arc(fcx + Math.cos(swing) * bobR, fcy + Math.sin(swing) * bobR, 7, 0, Math.PI * 2);
    ctx.fill();

    const rate = 360 * Math.sin(lat);
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(`precession = 360° × sin(${(lat * 180 / Math.PI).toFixed(0)}°) = ${rate.toFixed(1)}°/day`, 340, 345);
    readout.textContent = `precession = ${rate.toFixed(1)}°/day`;
  }
  runWhenVisible(canvas, draw);
})();
