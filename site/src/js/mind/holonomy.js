/**
 * Track 4 §02: 3D Interactive Holonomy, Strange Loops & Levi-Civita Globe
 * 1) S^1 / S^2 / T^2 fundamental group pi_1 3D-orbitable visualizer
 * 2) Latitude loop holonomy + compass I(gamma) = (1 - cos Delta)(L/pi) with 3D orbit
 * 3) 3D-orbitable Levi-Civita geodesic triangle globe (width + peak latitude) vs flat floor
 */
import {
  setupHiDPICanvas,
  makeSlider,
  runWhenVisible,
  wireEquation,
  palette,
} from '../common.js';
import {
  makeCamera,
  attachCameraControls,
  obsColors,
  drawObservatoryBackdrop,
  drawGlowOrb,
} from '../manifold/orbit3d.js';

wireEquation('eq-holonomy', {
  Igamma: {
    name: '𝓘(γ) — Self-Observation Index',
    pronounce: '"I of gamma"',
    description: 'Measures how strongly a closed trajectory γ transforms transported vectors relative to loop extent.',
    link: '/curriculum/gauge-holonomy/',
    linkLabel: 'Built in Gauge & Holonomy Primer →',
  },
  Hol: {
    name: 'Hol(γ) — Holonomy Operator',
    pronounce: '"holonomy of gamma"',
    description: 'Carry a direction around the loop and compare its final orientation with the original. In the plane shown here the map is the identity.',
  },
  Lratio: {
    name: 'L(γ) / diam(M) — Normalized Loop Span',
    pronounce: '"L over diameter"',
    description: 'The ratio grows with path length. Repeating a small loop can also increase it, so a large value alone cannot establish that the loop spans the space.',
  },
});

// =========================================================================
// FIGURE 1: S^1 / S^2 / T^2 Fundamental Group pi_1 (3D orbitable)
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-loop');
  if (!canvas) return;
  const W = 680;
  const H = 360;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const cap = document.getElementById('loop-cap');
  let mode = 'torus';
  let t = 0;
  const cam = makeCamera({ yaw: 0.6, pitch: 0.55, distance: 5.0 });

  const verdicts = {
    circle: 'π₁(S¹) = ℤ. A loop on a circle returns with one integer winding count—real, but one-dimensional.',
    sphere: 'π₁(S²) = 0. Every loop on a sphere slides off to a point. No non-contractible winding persists.',
    torus: 'π₁(T²) = ℤ × ℤ. Two independent winding counts track turns around the hole and around the tube.',
  };

  const cx = 340;
  const cy = 190;

  function rot(x, y, z, yaw, tilt) {
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
    const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
    const y2 = y1 * Math.cos(tilt) - z * Math.sin(tilt);
    const z2 = y1 * Math.sin(tilt) + z * Math.cos(tilt);
    return { sx: cx + 112 * x1, sy: cy - 112 * z2, depth: y2 };
  }

  function drawCircle() {
    const obs = obsColors();
    const R = 105;
    ctx.strokeStyle = obs.rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    const a = t * 0.04;
    const dx = cx + R * Math.cos(a);
    const dy = cy + R * Math.sin(a);
    ctx.save();
    if (obs.dark) ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = obs.gold;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy, R, -Math.PI / 2, a);
    ctx.stroke();
    ctx.restore();
    drawGlowOrb(ctx, dx, dy, 6.2, obs.goldBright, { glowScale: 2.8 });
    const w = Math.floor((a + Math.PI / 2) / (Math.PI * 2));
    ctx.fillStyle = obs.textSoft;
    ctx.font = '600 15px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`winding = ${w}`, cx, cy + 5);
  }

  function drawSphere() {
    const obs = obsColors();
    const yaw = cam.yaw;
    const tilt = 1.0 + cam.pitch * 0.6;
    const atm = ctx.createRadialGradient(cx - 26, cy - 26, 12, cx, cy, 126);
    if (obs.dark) {
      atm.addColorStop(0, 'rgba(18, 30, 64, 0.22)');
      atm.addColorStop(0.68, 'rgba(124, 108, 255, 0.09)');
      atm.addColorStop(0.90, 'rgba(56, 217, 255, 0.24)');
      atm.addColorStop(1, 'rgba(5, 6, 11, 0)');
    } else {
      atm.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
      atm.addColorStop(0.88, 'rgba(21, 101, 168, 0.14)');
      atm.addColorStop(1, 'rgba(21, 101, 168, 0)');
    }
    ctx.fillStyle = atm;
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = obs.rim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, cy, 112, 0, Math.PI * 2);
    ctx.stroke();

    for (let li = 1; li < 8; li++) {
      const phi = (li / 8) * Math.PI;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI * 2;
        const p = rot(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi), yaw, tilt);
        if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = obs.grid;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    const phase = (t * 0.012) % 1;
    const phi = (1 - phase) * (Math.PI * 0.62) + 0.02;
    ctx.save();
    if (obs.dark) ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const th = (i / 48) * Math.PI * 2;
      const p = rot(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi), yaw, tilt);
      if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = obs.gold;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('contractible loop shrinks to a point (drag to orbit)', cx, cy + 142);
  }

  function drawTorus() {
    const obs = obsColors();
    const Rm = 1.48;
    const rm = 0.58;
    const yaw = cam.yaw + t * 0.003;
    const tilt = 1.0 + cam.pitch * 0.5;
    const proj = (th, ph) => {
      const cr = Rm + rm * Math.cos(ph);
      return rot(cr * Math.cos(th), cr * Math.sin(th), rm * Math.sin(ph), yaw, tilt);
    };
    ctx.strokeStyle = obs.dark ? 'rgba(56, 217, 255, 0.16)' : obs.grid;
    ctx.lineWidth = 1;
    for (let j = 0; j < 14; j++) {
      const ph = (j / 14) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= 36; i++) {
        const th = (i / 36) * Math.PI * 2;
        const p = proj(th, ph);
        if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    }
    for (let j = 0; j < 20; j++) {
      const th = (j / 20) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const ph = (i / 30) * Math.PI * 2;
        const p = proj(th, ph);
        if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.stroke();
    }
    const span = Math.min(Math.max(0.8, t * 0.03), Math.PI * 2);
    ctx.save();
    if (obs.dark) ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const u = (i / 120) * span;
      const p = proj(u, u * 3);
      if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
    }
    ctx.strokeStyle = obs.gold;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
    const head = proj(span, span * 3);
    drawGlowOrb(ctx, head.sx, head.sy, 5.2, obs.goldBright, { glowScale: 2.8 });
    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('winds the tube while circling the ring (drag to orbit)', cx, cy + 142);
  }

  function renderFrame() {
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { cx, cy });
    ctx.fillStyle = obs.textSoft;
    ctx.font = 'italic 14px Georgia, serif';
    ctx.textAlign = 'center';
    const label = mode === 'circle' ? 'S¹ — the circle' : mode === 'sphere' ? 'S² — the sphere' : 'T² — the torus';
    ctx.fillText(label, cx, 32);
    if (mode === 'circle') drawCircle();
    else if (mode === 'sphere') drawSphere();
    else drawTorus();
  }

  function setMode(m) {
    mode = m;
    t = 18;
    if (cap) cap.textContent = verdicts[m];
    ['circle', 'sphere', 'torus'].forEach((k) => {
      document.getElementById(`loop-${k}`)?.classList.toggle('primary', k === m);
    });
    renderFrame();
  }

  document.getElementById('loop-circle')?.addEventListener('click', () => setMode('circle'));
  document.getElementById('loop-sphere')?.addEventListener('click', () => setMode('sphere'));
  document.getElementById('loop-torus')?.addEventListener('click', () => setMode('torus'));
  attachCameraControls(canvas, cam, { onChange: renderFrame });
  setMode('torus');

  runWhenVisible(canvas, () => {
    t += 1;
    renderFrame();
  });
})();

// =========================================================================
// FIGURE 2: Latitude-Loop Holonomy & Compass (3D orbitable sphere)
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-hol');
  if (!canvas) return;
  const W = 680;
  const H = 360;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('hol-readout');
  const controlsEl = document.getElementById('hol-controls');

  let curved = true;
  let thetaL = 0.6;
  let t = 0;
  const cam = makeCamera({ yaw: 0.5, pitch: 0.0, distance: 5.0 });

  if (controlsEl) {
    makeSlider(controlsEl, {
      label: 'Loop colatitude θ_L',
      min: 0.12,
      max: 1.05,
      step: 0.01,
      value: 0.6,
      format: (v) => ((v * 180) / Math.PI).toFixed(0) + '°',
      onChange: (v) => { thetaL = v; renderFrame(); },
    });
  }
  const btnFlat = document.getElementById('hol-flat');
  const btnCurved = document.getElementById('hol-curved');
  function setBtns() {
    btnFlat?.classList.toggle('primary', !curved);
    btnCurved?.classList.toggle('primary', curved);
  }
  btnFlat?.addEventListener('click', () => { curved = false; setBtns(); renderFrame(); });
  btnCurved?.addEventListener('click', () => { curved = true; setBtns(); renderFrame(); });

  const scx = 190;
  const scy = 195;
  const sr = 122;

  function rot(x, y, z) {
    const yaw = cam.yaw;
    const tilt = 0.95 + cam.pitch * 0.65;
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
    const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
    const y2 = y1 * Math.cos(tilt) - z * Math.sin(tilt);
    const z2 = y1 * Math.sin(tilt) + z * Math.cos(tilt);
    return { sx: scx + sr * x1, sy: scy - sr * z2, depth: y2 };
  }
  const sphPt = (phi, th) => rot(Math.sin(phi) * Math.cos(th), Math.sin(phi) * Math.sin(th), Math.cos(phi));

  function renderFrame() {
    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { cx: scx, cy: scy });

    const Omega = 2 * Math.PI * (1 - Math.cos(thetaL));
    const Delta = curved ? Omega : 0;
    const L = 2 * Math.PI * Math.sin(thetaL);
    const Iidx = (1 - Math.cos(Delta)) * (L / Math.PI);

    ctx.fillStyle = obs.textSoft;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(curved ? 'Curved manifold (S²) · Drag to orbit' : 'Flat patch (ℝ²)', scx, 30);

    if (curved) {
      const atm = ctx.createRadialGradient(scx - 28, scy - 28, 12, scx, scy, sr * 1.14);
      if (obs.dark) {
        atm.addColorStop(0, 'rgba(18, 30, 64, 0.22)');
        atm.addColorStop(0.68, 'rgba(124, 108, 255, 0.08)');
        atm.addColorStop(0.89, 'rgba(56, 217, 255, 0.24)');
        atm.addColorStop(1, 'rgba(5, 6, 11, 0)');
      } else {
        atm.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
        atm.addColorStop(0.88, 'rgba(21, 101, 168, 0.14)');
        atm.addColorStop(1, 'rgba(21, 101, 168, 0)');
      }
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(scx, scy, sr * 1.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = obs.rim;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(scx, scy, sr, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = obs.grid;
      ctx.lineWidth = 1;
      for (let li = 1; li < 7; li++) {
        const phi = (li / 7) * Math.PI;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const th = (i / 48) * Math.PI * 2;
          const p = sphPt(phi, th);
          if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
        }
        ctx.stroke();
      }
      ctx.save();
      if (obs.dark) ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const th = (i / 64) * Math.PI * 2;
        const p = sphPt(thetaL, th);
        if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
      }
      ctx.strokeStyle = obs.cyan;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
      const s = (t * 0.01) % 1;
      const pm = sphPt(thetaL, s * Math.PI * 2);
      drawGlowOrb(ctx, pm.sx, pm.sy, 6.0, obs.goldBright, { glowScale: 2.8 });
    } else {
      ctx.strokeStyle = obs.grid;
      ctx.lineWidth = 1;
      for (let r = 30; r <= 120; r += 30) {
        ctx.beginPath();
        ctx.arc(scx, scy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      const lr = 36 + (thetaL / 1.05) * 84;
      ctx.beginPath();
      ctx.arc(scx, scy, lr, 0, Math.PI * 2);
      ctx.strokeStyle = obs.cyan;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      const s = (t * 0.01) % 1;
      const ang = s * Math.PI * 2;
      drawGlowOrb(ctx, scx + lr * Math.cos(ang), scy + lr * Math.sin(ang), 6.0, obs.goldBright, { glowScale: 2.8 });
    }

    const cc = 510;
    const ccy = 195;
    const cr = 86;
    ctx.fillStyle = obs.textSoft;
    ctx.font = 'italic 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Transported direction', cc, 30);
    ctx.strokeStyle = obs.rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cc, ccy, cr, 0, Math.PI * 2);
    ctx.stroke();

    const s = (t * 0.01) % 1;
    const start = -Math.PI / 2;
    const arrow = (ang, color, w, len, glow = false) => {
      const ex = cc + Math.cos(ang) * len;
      const ey = ccy + Math.sin(ang) * len;
      ctx.save();
      if (glow && obs.dark) ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(cc, ccy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      const a = Math.atan2(ey - ccy, ex - cc);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 11 * Math.cos(a - 0.4), ey - 11 * Math.sin(a - 0.4));
      ctx.lineTo(ex - 11 * Math.cos(a + 0.4), ey - 11 * Math.sin(a + 0.4));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    arrow(start, obs.textFaint, 2, cr - 14, false);
    arrow(start + Delta * s, obs.goldBright, 3.2, cr - 14, true);
    if (Math.abs(Delta) > 0.01) {
      ctx.save();
      if (obs.dark) ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = obs.cyan;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cc, ccy, cr + 8, start, start + Delta);
      ctx.stroke();
      ctx.restore();
    }

    if (readout) {
      readout.textContent = `${curved ? "Ω = " + Omega.toFixed(2) + " sr" : "Flat floor"} · holonomy = ${((Delta * 180) / Math.PI).toFixed(0)}° · 𝓘(γ) = ${Iidx.toFixed(2)}`;
    }
  }

  attachCameraControls(canvas, cam, { onChange: renderFrame });
  renderFrame();
  runWhenVisible(canvas, () => {
    t += 1;
    renderFrame();
  });
})();

// =========================================================================
// FIGURE 3: 3D-Orbitable Levi-Civita Geodesic Triangle Globe (canvas#holonomy)
// =========================================================================
(() => {
  const cv = document.getElementById('holonomy');
  if (!cv) return;
  const W = 440;
  const H = 440;
  const ctx = setupHiDPICanvas(cv, W, H);

  const widthIn = document.getElementById('width');
  const widthVal = document.getElementById('width-val');
  const peakIn = document.getElementById('hol-peak-lat');
  const peakVal = document.getElementById('hol-peak-val');
  const readout = document.getElementById('globe-readout');
  const bS = document.getElementById('mode-sphere');
  const bF = document.getElementById('mode-flat');
  const playBtn = document.getElementById('play');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let mode = 'sphere';
  let t = 1;
  let anim = null;

  const deg = Math.PI / 180;
  const cam = makeCamera({ yaw: -0.95, pitch: -0.38, distance: 5.0 });

  const norm = (v) => {
    const l = Math.hypot(...v) || 1;
    return v.map((x) => x / l);
  };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const mul = (a, s) => a.map((x) => x * s);

  function slerpSphere(p, q, n, includeStart = true) {
    const d = Math.max(-1, Math.min(1, dot(p, q)));
    const omega = Math.acos(d);
    const pts = [];
    const startIdx = includeStart ? 0 : 1;
    for (let i = startIdx; i <= n; i++) {
      const s = i / n;
      if (omega < 1e-6) {
        pts.push(norm(add(mul(p, 1 - s), mul(q, s))));
      } else {
        const so = Math.sin(omega);
        const w1 = Math.sin((1 - s) * omega) / so;
        const w2 = Math.sin(s * omega) / so;
        pts.push(norm(add(mul(p, w1), mul(q, w2))));
      }
    }
    return pts;
  }

  function sphereGeodesicTriangle(th, peakLatRad) {
    const n = 120;
    const P = (lat, lon) => [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    const A = P(0, 0);
    const B = P(0, th);
    // When peakLatRad === pi/2, C is the North Pole [0, 0, 1]
    const C = peakLatRad >= Math.PI / 2 - 1e-4 ? [0, 0, 1] : P(peakLatRad, th * 0.5);
    return [
      ...slerpSphere(A, B, n, true),
      ...slerpSphere(B, C, n, false),
      ...slerpSphere(C, A, n, false),
    ];
  }

  function transport(pts, v0) {
    const vs = [v0];
    let v = v0;
    for (let i = 1; i < pts.length; i++) {
      // Exact unit-sphere transport along the shorter great-circle arc.
      // Consecutive samples here are close, never antipodal.
      const p = pts[i - 1], q = pts[i];
      v = norm(sub(v, mul(add(p, q), dot(v, q) / (1 + dot(p, q)))));
      vs.push(v);
    }
    return vs;
  }

  function flatPath(th, peakLatRad) {
    const n = 120;
    const w = (th / (Math.PI / 2)) * 0.9;
    const h = (peakLatRad / (Math.PI / 2)) * 1.0;
    const A = [-w / 2, -0.45, 0];
    const B = [w / 2, -0.45, 0];
    const C = [0, -0.45 + h, 0];
    const seg = (p, q) => Array.from({ length: n }, (_, i) => add(p, mul(sub(q, p), (i + 1) / n)));
    return [A, ...seg(A, B), ...seg(B, C), ...seg(C, A)];
  }

  function view(p) {
    const yaw = cam.yaw;
    const pitch = cam.pitch;
    const [x, y, z] = p;
    const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
    const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
    const y2 = y1 * Math.cos(pitch) - z * Math.sin(pitch);
    const z2 = y1 * Math.sin(pitch) + z * Math.cos(pitch);
    return [x1, z2, y2];
  }

  function arrowAt(R, cx, cy, p, v, color, lw, glow = false) {
    const obs = obsColors();
    const tip = add(p, mul(v, 0.27));
    const a = mode === 'sphere' ? view(p) : [p[0], p[1], 1];
    const b = mode === 'sphere' ? view(tip) : [tip[0], tip[1], 1];
    const X = (q) => cx + q[0] * R;
    const Y = (q) => cy - q[1] * R;
    const ax = X(a);
    const ay = Y(a);
    const bx = X(b);
    const by = Y(b);
    const ang = Math.atan2(by - ay, bx - ax);
    const hl = 10.5;
    ctx.save();
    if (glow && obs.dark) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = lw * 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - hl * Math.cos(ang - 0.42), by - hl * Math.sin(ang - 0.42));
    ctx.lineTo(bx - hl * Math.cos(ang + 0.42), by - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    drawGlowOrb(ctx, ax, ay, glow ? 4.2 : 3.0, color, { glowScale: glow ? 2.8 : 1.6 });
  }

  function draw() {
    const obs = obsColors();
    const cx = W / 2;
    const cy = H / 2 + (mode === 'sphere' ? 0 : 10);
    const R = W * 0.39;
    const thDeg = parseFloat(widthIn?.value || '70');
    const peakDeg = parseFloat(peakIn?.value || '90');
    if (widthVal) widthVal.textContent = `${thDeg.toFixed(0)}°`;
    if (peakVal) peakVal.textContent = `${peakDeg.toFixed(0)}°`;
    const th = thDeg * deg;
    const peakRad = peakDeg * deg;

    drawObservatoryBackdrop(ctx, W, H, { cx, cy });

    const pts = mode === 'sphere' ? sphereGeodesicTriangle(th, peakRad) : flatPath(th, peakRad);
    const vStart = mode === 'sphere'
      ? norm(sub(norm([0, 0.6, 1]), mul(pts[0], dot(norm([0, 0.6, 1]), pts[0]))))
      : [0.35, 0.94, 0];
    const vs = mode === 'sphere' ? transport(pts, vStart) : pts.map(() => norm(vStart));
    const X = (q) => cx + q[0] * R;
    const Y = (q) => cy - q[1] * R;

    if (mode === 'sphere') {
      // Subtle Fresnel atmospheric sphere rim glow
      const atm = ctx.createRadialGradient(cx - R * 0.24, cy - R * 0.24, R * 0.08, cx, cy, R * 1.14);
      if (obs.dark) {
        atm.addColorStop(0, 'rgba(18, 30, 64, 0.22)');
        atm.addColorStop(0.64, 'rgba(124, 108, 255, 0.08)');
        atm.addColorStop(0.88, 'rgba(56, 217, 255, 0.26)');
        atm.addColorStop(0.94, 'rgba(240, 192, 96, 0.12)');
        atm.addColorStop(1, 'rgba(5, 6, 11, 0)');
      } else {
        atm.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
        atm.addColorStop(0.88, 'rgba(21, 101, 168, 0.14)');
        atm.addColorStop(1, 'rgba(21, 101, 168, 0)');
      }
      ctx.fillStyle = atm;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.14, 0, 2 * Math.PI);
      ctx.fill();

      ctx.strokeStyle = obs.rim;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();

      ctx.strokeStyle = obs.grid;
      ctx.lineWidth = 1;
      const line = (f) => {
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= 120; i++) {
          const q = view(f(i / 120));
          if (q[2] > 0) {
            if (pen) ctx.lineTo(X(q), Y(q)); else ctx.moveTo(X(q), Y(q));
            pen = true;
          } else {
            pen = false;
          }
        }
        ctx.stroke();
      };
      for (let lat = -60; lat <= 60; lat += 30) {
        line((s) => {
          const L = lat * deg;
          const o = s * 2 * Math.PI;
          return [Math.cos(L) * Math.cos(o), Math.cos(L) * Math.sin(o), Math.sin(L)];
        });
      }
      for (let lon = 0; lon < 180; lon += 30) {
        line((s) => {
          const o = lon * deg;
          const L = (s * 2 - 1) * Math.PI;
          return [Math.cos(L) * Math.cos(o), Math.cos(L) * Math.sin(o), Math.sin(L)];
        });
      }

      // Glowing translucent solid-angle curvature fill (Omega)
      const fillGrad = ctx.createLinearGradient(cx - R * 0.5, cy + R * 0.4, cx + R * 0.4, cy - R * 0.6);
      if (obs.dark) {
        fillGrad.addColorStop(0, 'rgba(56, 217, 255, 0.18)');
        fillGrad.addColorStop(1, 'rgba(240, 192, 96, 0.22)');
      } else {
        fillGrad.addColorStop(0, 'rgba(21, 101, 168, 0.14)');
        fillGrad.addColorStop(1, 'rgba(184, 116, 18, 0.14)');
      }
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const q = view(p);
        if (i === 0) ctx.moveTo(X(q), Y(q)); else ctx.lineTo(X(q), Y(q));
      });
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = obs.grid;
      ctx.lineWidth = 1;
      for (let g = -1; g <= 1.001; g += 0.25) {
        ctx.beginPath(); ctx.moveTo(X([g, -0.95]), Y([g, -0.95])); ctx.lineTo(X([g, 0.95]), Y([g, 0.95])); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(X([-0.95, g]), Y([-0.95, g])); ctx.lineTo(X([0.95, g]), Y([0.95, g])); ctx.stroke();
      }
      ctx.fillStyle = obs.dark ? 'rgba(56, 217, 255, 0.14)' : 'rgba(21, 101, 168, 0.12)';
      ctx.beginPath();
      pts.forEach((p, i) => {
        if (i === 0) ctx.moveTo(X(p), Y(p)); else ctx.lineTo(X(p), Y(p));
      });
      ctx.closePath();
      ctx.fill();
    }

    // Luminous cyan/gold great-circle geodesic triangle path
    ctx.save();
    if (obs.dark) ctx.globalCompositeOperation = 'lighter';
    const pathGrad = ctx.createLinearGradient(cx - R * 0.6, cy + R * 0.5, cx + R * 0.5, cy - R * 0.7);
    pathGrad.addColorStop(0, obs.cyan);
    pathGrad.addColorStop(0.55, obs.goldBright);
    pathGrad.addColorStop(1, obs.cyan);
    if (obs.dark) {
      ctx.strokeStyle = obs.cyan;
      ctx.globalAlpha = 0.26;
      ctx.lineWidth = 6.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => {
        const q = mode === 'sphere' ? view(p) : p;
        if (i === 0) ctx.moveTo(X(q), Y(q)); else ctx.lineTo(X(q), Y(q));
      });
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }
    ctx.strokeStyle = pathGrad;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const q = mode === 'sphere' ? view(p) : p;
      if (i === 0) ctx.moveTo(X(q), Y(q)); else ctx.lineTo(X(q), Y(q));
    });
    ctx.stroke();
    ctx.restore();

    const last = pts.length - 1;
    const k = Math.min(last, Math.round(t * last));
    arrowAt(R, cx, cy, pts[0], vs[0], obs.cyan, 2.0, false);
    arrowAt(R, cx, cy, pts[k], vs[k], obs.goldBright, 3.0, true);

    ctx.fillStyle = obs.textFaint;
    ctx.font = '11px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(mode === 'sphere' ? 'Drag sphere to orbit 3D · enclosed area = Ω' : 'Flat floor (zero Gaussian curvature)', cx, 22);

    const vEnd = vs[last];
    const turned = Math.acos(Math.max(-1, Math.min(1, dot(vs[0], vEnd)))) / deg;
    // Solid angle from the three corners, independent of the transported arrow.
    const A = pts[0], B = pts[last / 3], C = pts[2 * last / 3];
    const omegaSr = mode === 'sphere' ? 2 * Math.atan2(
      Math.abs(dot(A, [B[1] * C[2] - B[2] * C[1], B[2] * C[0] - B[0] * C[2], B[0] * C[1] - B[1] * C[0]])),
      1 + dot(A, B) + dot(B, C) + dot(C, A)
    ) : 0;
    if (readout) {
      if (t >= 1) {
        readout.textContent = mode === 'sphere'
          ? `Turn ${turned.toFixed(1)}° (${(turned * deg).toFixed(3)} rad) · solid angle ${omegaSr.toFixed(3)} sr`
          : `Turn ${turned.toFixed(1)}° · the flat floor leaves the direction unchanged.`;
      } else {
        readout.textContent = 'Carrying the parallel-transported vector around the geodesic loop…';
      }
    }
  }

  function play() {
    if (anim) cancelAnimationFrame(anim);
    if (reduce) { t = 1; draw(); return; }
    const start = performance.now();
    const dur = 3200;
    const step = (now) => {
      t = Math.min(1, (now - start) / dur);
      draw();
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  function setMode(m) {
    mode = m;
    bS?.setAttribute('aria-pressed', String(m === 'sphere'));
    bF?.setAttribute('aria-pressed', String(m === 'flat'));
    bS?.classList.toggle('primary', m === 'sphere');
    bF?.classList.toggle('primary', m === 'flat');
    t = 1;
    draw();
  }

  attachCameraControls(cv, cam, { onChange: draw });
  bS?.addEventListener('click', () => setMode('sphere'));
  bF?.addEventListener('click', () => setMode('flat'));
  widthIn?.addEventListener('input', () => { t = 1; draw(); });
  peakIn?.addEventListener('input', () => { t = 1; draw(); });
  playBtn?.addEventListener('click', play);
  document.addEventListener('themechange', draw);
  draw();
})();

// Hydrate Arm B Pythia-410M note
(async () => {
  const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '.';
  try {
    const res = await fetch(`${root}/data/living_mind_alpha.json`);
    if (!res.ok) return;
    const d = await res.json();
    const armB = d.goc_honest?.pythia410m_armB;
    const el = document.getElementById('pythia-armb-note');
    if (el && armB) {
      const anom = armB.c5a_diagnostics?.step143000_anomaly;
      el.textContent = `Pythia-410M Arm B (frozen dK/dt = 0): 0/7 own-twin axes survive Holm correction; pre-data live_only curve shape is underdetermined (only loop_area selects plateau, tau=1.098; onset x0=2.107/step128 with 0 left/8 right; winding ramp; index undetermined; raw values absent). At step 143,000, ΔR² = ${anom?.T0_dR2?.toFixed(4) ?? '-0.0781'} (p = ${anom?.T0_p_perm ?? 1}).`;
    }
  } catch (_) {}
})();
