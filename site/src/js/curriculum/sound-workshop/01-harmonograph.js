import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../../common.js';

(() => {
  const canvas = document.getElementById('canvas-harmo');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 430);
  const readout = document.getElementById('harmo-readout');

  const offSlider = document.getElementById('off-slider'), offVal = document.getElementById('off-val');
  const detSlider = document.getElementById('det-slider'), detVal = document.getElementById('det-val');
  const dampSlider = document.getElementById('damp-slider'), dampVal = document.getElementById('damp-val');
  const kSlider = document.getElementById('k-slider'), kVal = document.getElementById('k-val');

  const sound = makeSoundToggle(document.getElementById('harmo-controls'), { label: 'hear the interval' });
  const voices = makeVoices(sound, 2, { freq: 165 });

  const F0 = 0.5;
  let p = 1, q = 1;
  let offset = Math.PI / 2;
  let detune = 0.015;
  let damp = 0;
  let K = 0;

  let thx = 0, thy = offset, t = 0;
  let vx = F0, vy = F0;
  let psiDot = 0, settled = 0;
  let trace = [];
  const CAP = 9000;

  function resetPen(clear = true) {
    thx = 0; thy = offset; t = 0; settled = 0;
    vx = p*F0; vy = q*F0*(1+detune);
    if (clear) trace = [];
  }

  const presets = { 'ratio-11': [1, 1], 'ratio-12': [1, 2], 'ratio-23': [2, 3], 'ratio-34': [3, 4] };
  Object.keys(presets).forEach((id) => {
    document.getElementById(id).addEventListener('click', () => {
      [p, q] = presets[id];
      Object.keys(presets).forEach((other) => document.getElementById(other).classList.toggle('primary', other === id));
      resetPen();
    });
  });
  document.getElementById('drop-pen').addEventListener('click', () => resetPen());

  offSlider.addEventListener('input', () => {
    settled = 0;
    const nv = parseFloat(offSlider.value) * Math.PI / 180;
    thy += (nv - offset); offset = nv;
    offVal.textContent = offSlider.value + '°';
    trace = [];
  });
  detSlider.addEventListener('input', () => {
    settled = 0;
    detune = parseFloat(detSlider.value) / 100;
    detVal.textContent = parseFloat(detSlider.value).toFixed(1) + '%';
  });
  dampSlider.addEventListener('input', () => {
    settled = 0;
    damp = parseFloat(dampSlider.value);
    dampVal.textContent = damp.toFixed(2);
    resetPen();
  });
  kSlider.addEventListener('input', () => {
    settled = 0;
    K = parseFloat(kSlider.value);
    kVal.textContent = K.toFixed(3);
  });

  function step(dt) {
    const wx = 2 * Math.PI * p * F0;
    const wy = 2 * Math.PI * q * F0 * (1 + detune);
    const psi = q * thx - p * thy;
    const dthx = wx - K * Math.sin(psi);
    const dthy = wy + K * Math.sin(psi);
    thx += dthx * dt; thy += dthy * dt; t += dt;
    vx = 0.95 * vx + 0.05 * (dthx / (2 * Math.PI));
    vy = 0.95 * vy + 0.05 * (dthy / (2 * Math.PI));
    psiDot = q*dthx - p*dthy;
    settled = Math.abs(psiDot)<0.002 ? settled+dt : 0;
    const env = Math.exp(-damp * t);
    if (env > 0.02) {
      trace.push({ x: Math.sin(thx) * env, y: Math.sin(thy) * env });
      if (trace.length > CAP) trace.shift();
    }
    return env;
  }

  function draw() {
    for (let s = 0; s < 10; s++) step(0.006);

    ctx.clearRect(0, 0, 680, 430);
    const cx = 340, cy = 205, S = 178;

    const n = trace.length;
    const BUCKETS = 5;
    for (let b = 0; b < BUCKETS; b++) {
      const i0 = Math.floor((b / BUCKETS) * n), i1 = Math.floor(((b + 1) / BUCKETS) * n);
      if (i1 - i0 < 2) continue;
      const alpha = 0.12 + 0.78 * ((b + 1) / BUCKETS) * ((b + 1) / BUCKETS);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = palette.orange;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = i0; i < i1; i++) {
        const px = cx + trace[i].x * S, py = cy - trace[i].y * S;
        i === i0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (n) {
      const h = trace[n - 1];
      ctx.fillStyle = palette.accent;
      ctx.beginPath(); ctx.arc(cx + h.x * S, cy - h.y * S, 4, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px "Charter", serif'; ctx.textAlign = 'left';
    ctx.fillText(`ratio ${p} : ${q}`, 16, 22);

    const drift = Math.abs(psiDot);
    const threshold = 2*Math.PI*F0*p*q*Math.abs(detune)/(p+q);
    const resting = damp > 0 && Math.exp(-damp*t)<=0.02;
    const quiet = K>=threshold && settled>1;
    const state = resting ? 'Pen at rest' : K<threshold ? 'Slipping' : quiet ? 'Steady ratio' : 'Watch the gap';
    const msg = `${state} · drift ${drift.toFixed(3)} rad/s · threshold ${threshold.toFixed(3)}`;
    readout.textContent = msg;
    ctx.fillStyle = quiet && !resting ? palette.green : palette.textFaint;
    ctx.font = '12px "SF Mono", monospace';
    ctx.fillText(msg, 16, 414);

    voices.set(0, 165 * (vx / F0), 0.95);
    voices.set(1, 165 * (vy / F0), 0.95);
  }

  runWhenVisible(canvas, draw);
})();
