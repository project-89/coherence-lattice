import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices, wireEquation } from '../common.js';

wireEquation('eq-phase-sync', {
  theta: {
    name: 'θ(t) = ωt + θ₀ — free phase trajectory',
    pronounce: '"theta of t equals omega t plus theta naught"',
    description: 'Uniform angular rotation around the unit circle $S^1$ at angular velocity $\\omega = 2\\pi f$.',
  },
  env: {
    name: '2 cos(Δω t / 2) — beat amplitude envelope',
    pronounce: '"two cosine of delta omega t over two"',
    description: 'The signed factor flips sign every time the waves cancel. Its magnitude repeats twice as often, giving one audible beat per cycle of relative phase.',
  },
  lock: {
    name: 'Kuramoto pair locking',
    pronounce: '"theta-dot equals omega plus K sine of phase difference"',
    description: 'Subtracting the two coupled equations gives $\\frac{d}{dt}(\\theta_2 - \\theta_1) = \\Delta\\omega - 2K\\sin(\\theta_2 - \\theta_1)$, which admits a locked fixed point iff $2K \\ge |\\Delta\\omega|$.',
    link: '/foundations/sections/01-oscillators.html',
    linkLabel: 'Scaled up in Core Law §01 →',
  },
});

// Measure seconds rather than animation frames. Discard the long pause when
// the reader scrolls off the figure.
function clock() {
  let last;
  return () => {
    const now = performance.now();
    const dt = last == null ? 0 : (now-last)/1000;
    last = now;
    return dt > .25 ? 0 : dt;
  };
}

// FIG A: one oscillator — circle, wave, pitch
(() => {
  const canvas = document.getElementById('canvas-wave');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 300);
  const slider = document.getElementById('wave-f-slider');
  const fval = document.getElementById('wave-f-val');
  let f = parseFloat(slider.value);
  slider.addEventListener('input', () => { f = parseFloat(slider.value); fval.textContent = f.toFixed(2); });

  const sound = makeSoundToggle(document.getElementById('wave-controls'), { label: 'hear the pitch' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  let theta = 0;
  const trace = new Array(240).fill(0);

  const elapsed = clock();
  function draw() {
    theta += f * elapsed() * Math.PI * 2;
    trace.push(Math.sin(theta));
    trace.shift();

    ctx.clearRect(0, 0, 680, 300);
    const cx = 130, cy = 150, r = 80;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

    const dx = cx + Math.cos(theta) * r, dy = cy - Math.sin(theta) * r;
    ctx.strokeStyle = palette.grid;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(dx, dy); ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(dx, dy, 9, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = palette.grid; ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(280, dy); ctx.stroke();
    ctx.setLineDash([]);

    const x0 = 280, w = 370, mid = cy, amp = r;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x0 + w, mid); ctx.stroke();
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < trace.length; i++) {
      const x = x0 + (i / (trace.length - 1)) * w;
      const y = mid - trace[trace.length - 1 - i] * amp;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left';
    ctx.fillText('phase — where on the circle', 54, 272);
    ctx.fillText('the same motion, through time', x0 + 90, 272);

    voice.set(0, 220 * f, 0.9);
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: two detuned oscillators — real beats
(() => {
  const canvas = document.getElementById('canvas-beats');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 320);
  const slider = document.getElementById('beats-d-slider');
  const dval = document.getElementById('beats-d-val');
  let detune = parseFloat(slider.value);
  slider.addEventListener('input', () => { detune = parseFloat(slider.value); dval.textContent = detune.toFixed(1); });

  const sound = makeSoundToggle(document.getElementById('beats-controls'), { label: 'hear the beats' });
  const voices = makeVoices(sound, 2, { freq: 220 });

  let thA = 0, thB = 0;
  const trace = new Array(300).fill(0);

  const elapsed = clock();
  function draw() {
    const dt = elapsed();
    thA += 1.5 * dt * Math.PI * 2;
    thB += (1.5 + detune) * dt * Math.PI * 2;
    const dphi = thB - thA;
    trace.push(Math.abs(Math.cos(dphi / 2)));
    trace.shift();

    ctx.clearRect(0, 0, 680, 320);

    [[110, thA, palette.blue, 'A'], [270, thB, palette.orange, 'B']].forEach(([cx, th, color, lab]) => {
      const cy = 100, r = 58;
      ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const dx = cx + Math.cos(th) * r, dy = cy - Math.sin(th) * r;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(dx, dy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
      ctx.fillText(lab, cx, cy + r + 18);
    });

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left';
    const agree = Math.cos(dphi);
    ctx.fillText(`agreement cos(Δθ) = ${agree.toFixed(2)}`, 360, 96);
    ctx.fillText(agree > 0.7 ? 'aligned — waves add, sound swells' : agree < -0.7 ? 'opposed — waves cancel, sound dips' : 'in between', 360, 118);

    const x0 = 60, w = 560, mid = 250, amp = 55;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, mid); ctx.lineTo(x0 + w, mid); ctx.stroke();
    ctx.strokeStyle = palette.burgundy; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < trace.length; i++) {
      const x = x0 + (i / (trace.length - 1)) * w;
      const y = mid - trace[trace.length - 1 - i] * amp;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left';
    ctx.fillText('relative amplitude · newest at left', x0, mid + amp + 6);

    voices.set(0, 220, 1);
    voices.set(1, 220 + detune, 1);
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: coupling — the audible lock
(() => {
  const canvas = document.getElementById('canvas-lock');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 320);
  const slider = document.getElementById('lock-k-slider');
  const kval = document.getElementById('lock-k-val');
  const readout = document.getElementById('lock-readout');
  let K = parseFloat(slider.value);
  slider.addEventListener('input', () => { K = parseFloat(slider.value); kval.textContent = K.toFixed(2); });

  const sound = makeSoundToggle(document.getElementById('lock-controls'), { label: 'hear the lock' });
  const voices = makeVoices(sound, 2, { freq: 220 });

  const wA = 2 * Math.PI * 1.5, wB = 2 * Math.PI * 2.1;
  let thA = 0, thB = 0.5;
  let vA = wA, vB = wB;

  const elapsed = clock();
  let settled = 0;
  slider.addEventListener('input', () => { settled = 0; });
  function draw() {
    const seconds = elapsed();
    const steps = Math.max(1, Math.ceil(seconds*120));
    const dt = seconds/steps;
    for (let s = 0; s < steps; s++) {
      const dA = wA + K * Math.sin(thB - thA);
      const dB = wB + K * Math.sin(thA - thB);
      thA += dA * dt; thB += dB * dt;
      vA = 0.92 * vA + 0.08 * dA;
      vB = 0.92 * vB + 0.08 * dB;
    }

    ctx.clearRect(0, 0, 680, 320);

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1 + K * 2.2;
    ctx.beginPath(); ctx.moveTo(168, 130); ctx.lineTo(342, 130); ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('K', 255, 120);

    [[110, thA, palette.blue, 'A — 1.5 cyc/s'], [400, thB, palette.orange, 'B — 2.1 cyc/s']].forEach(([cx, th, color, lab]) => {
      const cy = 130, r = 58;
      ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const dx = cx + Math.cos(th) * r, dy = cy - Math.sin(th) * r;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(dx, dy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
      ctx.fillText(lab, cx, cy + r + 20);
    });

    const fA = vA / (2 * Math.PI), fB = vB / (2 * Math.PI);
    const slip = Math.abs(fB - fA);
    const canLock = 2*K > Math.abs(wB-wA);
    settled = canLock && slip < .005 ? settled+seconds : 0;
    const locked = settled > 1;
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(`A ${fA.toFixed(2)} cyc/s  ·  B ${fB.toFixed(2)} cyc/s`, 478, 100);
    ctx.fillStyle = locked ? palette.green : palette.burgundy;
    ctx.fillText(locked ? 'LOCKED — one rhythm' : `slipping (${slip.toFixed(2)}/s)`, 478, 126);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif';
    ctx.fillText('threshold K_c ≈ 1.88', 478, 160);

    readout.textContent = locked ? `locked — common rhythm ${fA.toFixed(2)} cyc/s` : `current rate gap ${slip.toFixed(2)}/s`;

    voices.set(0, 220 * (fA / 1.5), 1);
    voices.set(1, 220 * (fB / 1.5), 1);
  }
  runWhenVisible(canvas, draw);
})();
