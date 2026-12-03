import "./glossary_terms.js";
/* ================================================================
   Track 5 Ch 01: Prelude — Coupled Oscillators to Coherence Lattice
   Ported cleanly to shared common.js palette & setupHiDPICanvas.
   ================================================================ */

import { palette, setupHiDPICanvas, makeTunable, runWhenVisible } from '../common.js';

function initFigure1() {
  const c = document.getElementById('c1');
  if (!c) return;
  let running = true;
  let theta = 0.7;
  let omega = 0.9;
  const readout = document.getElementById('r1');
  const btn = document.getElementById('btn-p1');
  const omegaEl = document.getElementById('t-omega1');

  if (omegaEl) {
    makeTunable(omegaEl, {
      min: -3.0, max: 3.0, step: 0.1, value: 0.9,
      format: (v) => v.toFixed(1),
      onChange: (v) => { omega = v; }
    });
  }
  if (btn) {
    btn.addEventListener('click', () => {
      running = !running;
      btn.textContent = running ? 'Pause' : 'Play';
    });
  }

  const ctx = setupHiDPICanvas(c, 520, 220);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) theta = (theta + omega * dt) % (Math.PI * 2);
    if (theta < 0) theta += Math.PI * 2;

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 520, 220);

    const cx = 140, cy = 110, r = 68;
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = P.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - r - 12, cy);
    ctx.lineTo(cx + r + 12, cy);
    ctx.moveTo(cx, cy - r - 12);
    ctx.lineTo(cx, cy + r + 12);
    ctx.stroke();

    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, -theta, true);
    ctx.stroke();

    const ax = cx + Math.cos(theta) * r;
    const ay = cy - Math.sin(theta) * r;
    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ax, ay);
    ctx.stroke();

    ctx.fillStyle = P.accent;
    ctx.beginPath();
    ctx.arc(ax, ay, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = P.text;
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('0', cx + r + 14, cy + 4);
    ctx.fillText('π/2', cx - 10, cy - r - 14);
    ctx.fillText('π', cx - r - 20, cy + 4);

    const wx = 260, wy = 110, ww = 225, wh = 65;
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + ww, wy);
    ctx.stroke();

    ctx.strokeStyle = P.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= ww; i++) {
      const ph = theta - (i / ww) * Math.PI * 4;
      const py = wy - Math.sin(ph) * (wh * 0.78);
      if (i === 0) ctx.moveTo(wx + i, py);
      else ctx.lineTo(wx + i, py);
    }
    ctx.stroke();

    ctx.fillStyle = P.textFaint;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('sin θ(t) projection', wx, wy - wh - 8);

    if (readout) {
      readout.innerHTML =
        `<span><code>θ</code> = ${theta.toFixed(2)} rad (${Math.round(theta * 180 / Math.PI)}°)</span>` +
        `<span><code>cos θ</code> = ${Math.cos(theta).toFixed(2)}</span>` +
        `<span><code>ω</code> = ${omega.toFixed(1)} rad/s</span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initFigure2() {
  const c = document.getElementById('c2');
  if (!c) return;
  let running = true;
  let t1 = 0.5, t2 = 2.8, w1 = 1.0, w2 = 1.6;
  const readout = document.getElementById('r2');

  const w1El = document.getElementById('t-w1');
  const w2El = document.getElementById('t-w2');
  if (w1El) makeTunable(w1El, { min: 0.2, max: 3.0, step: 0.1, value: 1.0, format: (v) => v.toFixed(1), onChange: (v) => { w1 = v; } });
  if (w2El) makeTunable(w2El, { min: 0.2, max: 3.0, step: 0.1, value: 1.6, format: (v) => v.toFixed(1), onChange: (v) => { w2 = v; } });

  const btnP2 = document.getElementById('btn-p2');
  const btnReset2 = document.getElementById('btn-reset2');
  if (btnP2) btnP2.addEventListener('click', () => { running = !running; btnP2.textContent = running ? 'Pause' : 'Play'; });
  if (btnReset2) btnReset2.addEventListener('click', () => { t1 = 0.5; t2 = 2.8; });

  function drawCircle(ctx, cx, cy, r, th, label, color, P) {
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const ax = cx + Math.cos(th) * r;
    const ay = cy - Math.sin(th) * r;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ax, ay);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ax, ay, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = P.text;
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, cx - 10, cy + r + 22);
  }

  const ctx = setupHiDPICanvas(c, 520, 220);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) {
      t1 = (t1 + w1 * dt) % (Math.PI * 2);
      t2 = (t2 + w2 * dt) % (Math.PI * 2);
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 520, 220);

    drawCircle(ctx, 130, 102, 58, t1, 'θ₁', P.accent, P);
    drawCircle(ctx, 390, 102, 58, t2, 'θ₂', P.blue, P);

    ctx.fillStyle = P.textFaint;
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('K = 0  (uncoupled)', 202, 106);

    const diff = t1 - t2;
    const cosd = Math.cos(diff);
    if (readout) {
      readout.innerHTML =
        `<span><code>θ₁ − θ₂</code> = ${(((diff % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)).toFixed(2)} rad</span>` +
        `<span><code>cos(θ₁ − θ₂)</code> = <strong>${cosd >= 0 ? '+' : ''}${cosd.toFixed(2)}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initFigure3() {
  const c = document.getElementById('c3');
  if (!c) return;
  let running = true;
  let K = 1.5;
  let t1 = 0.4, t2 = 3.2;
  const w1 = 1.0, w2 = 1.8;
  const readout = document.getElementById('r3');
  const kEl = document.getElementById('t-k3');
  if (kEl) makeTunable(kEl, { min: 0, max: 3.5, step: 0.1, value: 1.5, format: (v) => v.toFixed(1), onChange: (v) => { K = v; } });

  const btnP3 = document.getElementById('btn-p3');
  const btnScatter = document.getElementById('btn-scatter');
  if (btnP3) btnP3.addEventListener('click', () => { running = !running; btnP3.textContent = running ? 'Pause' : 'Play'; });
  if (btnScatter) btnScatter.addEventListener('click', () => { t1 = Math.random() * Math.PI * 2; t2 = Math.random() * Math.PI * 2; });

  function drawCircle(ctx, cx, cy, r, th, label, color, P) {
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const ax = cx + Math.cos(th) * r;
    const ay = cy - Math.sin(th) * r;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ax, ay);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ax, ay, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = P.text;
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, cx - 10, cy + r + 22);
  }

  const ctx = setupHiDPICanvas(c, 520, 220);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) {
      const sub = 5;
      const sdt = dt / sub;
      for (let i = 0; i < sub; i++) {
        const d1 = w1 + K * Math.sin(t2 - t1);
        const d2 = w2 + K * Math.sin(t1 - t2);
        t1 += d1 * sdt;
        t2 += d2 * sdt;
      }
      t1 = ((t1 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      t2 = ((t2 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 520, 220);

    const cosd = Math.cos(t1 - t2);
    if (K > 0) {
      ctx.strokeStyle = cosd > 0.3 ? P.green : (cosd < -0.3 ? P.vortex : P.axis);
      ctx.lineWidth = Math.max(1, K * 2.2);
      ctx.beginPath();
      ctx.moveTo(188, 102);
      ctx.lineTo(332, 102);
      ctx.stroke();

      ctx.fillStyle = P.textSoft;
      ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`K = ${K.toFixed(1)}`, 240, 92);
    }

    drawCircle(ctx, 130, 102, 58, t1, 'θ₁', P.accent, P);
    drawCircle(ctx, 390, 102, 58, t2, 'θ₂', P.blue, P);

    const state = K < Math.abs(w2 - w1) / 2
      ? 'drifting (too weak to lock)'
      : (cosd > 0.85 ? 'phase-locked' : 'pulling into lock');
    if (readout) {
      readout.innerHTML =
        `<span><code>cos(θ₁ − θ₂)</code> = <strong>${cosd >= 0 ? '+' : ''}${cosd.toFixed(2)}</strong></span>` +
        `<span>State: <strong>${state}</strong></span>`;
    }
  }
  runWhenVisible(c, frame);
}

function initFigure4() {
  const c = document.getElementById('c4');
  if (!c) return;
  let running = true;
  let t1 = 0.4, t2 = 3.0, K = 0.25;
  let gGain = 0.9, lDecay = 0.45;
  let w1 = 1.0, w2 = 1.65;
  const readout = document.getElementById('r4');

  const gEl = document.getElementById('t-g4');
  const lEl = document.getElementById('t-l4');
  if (gEl) makeTunable(gEl, { min: 0.1, max: 2.5, step: 0.05, value: 0.9, format: (v) => v.toFixed(2), onChange: (v) => { gGain = v; } });
  if (lEl) makeTunable(lEl, { min: 0.05, max: 1.5, step: 0.05, value: 0.45, format: (v) => v.toFixed(2), onChange: (v) => { lDecay = v; } });

  const btnP4 = document.getElementById('btn-p4');
  const btnDetune = document.getElementById('btn-detune');
  const btnReset4 = document.getElementById('btn-reset4');
  if (btnP4) btnP4.addEventListener('click', () => { running = !running; btnP4.textContent = running ? 'Pause' : 'Play'; });
  if (btnDetune) btnDetune.addEventListener('click', () => { w2 = Math.abs(w2 - 1.65) < 0.1 ? 3.2 : 1.65; });
  if (btnReset4) btnReset4.addEventListener('click', () => { t1 = 0.4; t2 = 3.0; K = 0.25; w2 = 1.65; });

  function drawCircle(ctx, cx, cy, r, th, label, color, P) {
    ctx.strokeStyle = P.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    const ax = cx + Math.cos(th) * r;
    const ay = cy - Math.sin(th) * r;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(ax, ay);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ax, ay, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = P.text;
    ctx.font = '600 13px system-ui, -apple-system, sans-serif';
    ctx.fillText(label, cx - 10, cy + r + 22);
  }

  const ctx = setupHiDPICanvas(c, 520, 220);
  let last = performance.now();
  function frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (running) {
      const sub = 6;
      const sdt = dt / sub;
      for (let i = 0; i < sub; i++) {
        const d1 = w1 + K * Math.sin(t2 - t1);
        const d2 = w2 + K * Math.sin(t1 - t2);
        t1 += d1 * sdt;
        t2 += d2 * sdt;
        const align = Math.cos(t1 - t2);
        const dK = gGain * Math.max(0, align) - lDecay * K;
        K = Math.max(0, Math.min(4.0, K + dK * sdt));
      }
      t1 = ((t1 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      t2 = ((t2 % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    }

    const P = palette;
    ctx.fillStyle = P.bgSoft;
    ctx.fillRect(0, 0, 520, 220);

    const cosd = Math.cos(t1 - t2);
    const thick = Math.max(1, K * 4.5);
    ctx.strokeStyle = K > 1.0 ? P.green : (K > 0.35 ? P.accent : P.axis);
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(188, 102);
    ctx.lineTo(332, 102);
    ctx.stroke();

    ctx.fillStyle = P.text;
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`K(t) = ${K.toFixed(2)}`, 225, 86);

    drawCircle(ctx, 130, 102, 58, t1, 'θ₁', P.accent, P);
    drawCircle(ctx, 390, 102, 58, t2, 'θ₂', P.blue, P);

    if (readout) {
      readout.innerHTML =
        `<span><code>K(t)</code> = <strong>${K.toFixed(2)}</strong></span>` +
        `<span><code>cos(θ₁ − θ₂)</code> = ${cosd >= 0 ? '+' : ''}${cosd.toFixed(2)}</span>` +
        `<span><code>|ω₁ − ω₂|</code> = ${Math.abs(w2 - w1).toFixed(2)}</span>`;
    }
  }
  runWhenVisible(c, frame);
}

document.addEventListener('DOMContentLoaded', () => {
  initFigure1();
  initFigure2();
  initFigure3();
  initFigure4();
});
