import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../../common.js';

const N = 96, GH = 1 / (N - 1), CFL = 0.5, DT = CFL * GH, GAMMA = 0.12;
const KHZ_PER_SIM = 2.4;
function makeEngine(bc) {
  const u = new Float32Array(N * N), up = new Float32Array(N * N), un = new Float32Array(N * N);
  const pinMask = new Float32Array(N * N);
  const eng = {
    u, up, bc, pinMask, t: 0,
    clear() { u.fill(0); up.fill(0); this.t = 0; },
    step(driveFn) {
      const l2 = CFL * CFL, g = GAMMA * DT;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const k = j * N + i;
          if (eng.bc === 'dirichlet' && (i === 0 || j === 0 || i === N - 1 || j === N - 1)) { un[k] = 0; continue; }
          const im = i === 0 ? 1 : i - 1, ip = i === N - 1 ? N - 2 : i + 1;
          const jm = j === 0 ? 1 : j - 1, jp = j === N - 1 ? N - 2 : j + 1;
          const lap = u[j * N + im] + u[j * N + ip] + u[jm * N + i] + u[jp * N + i] - 4 * u[k];
          un[k] = 2 * u[k] - up[k] + l2 * lap - (g + pinMask[k]) * (u[k] - up[k]);
        }
      }
      if (driveFn) driveFn(un, eng.t + DT);
      up.set(u); u.set(un);
      eng.t += DT;
    },
  };
  return eng;
}
const DRIVE_SCALE = DT * DT * 4 / (GH * GH * 0.01);
function fDiscrete(n, m) {
  const s1 = Math.sin(n * Math.PI * GH / 2), s2 = Math.sin(m * Math.PI * GH / 2);
  return (2 / GH) * Math.sqrt(s1 * s1 + s2 * s2) / (2 * Math.PI);
}
function makeScaler() {
  let s = 1e-6;
  return {
    update(u, stride = 7) {
      let mx = 0;
      for (let k = 0; k < u.length; k += stride) { const a = Math.abs(u[k]); if (a > mx) mx = a; }
      s = Math.max(s * 0.995, mx * 0.75, 1e-6);
      return s;
    },
  };
}
function drawPlateInto(ctx, u, x0, y0, w, scale, show) {
  const cell = w / N;
  if (!show) { ctx.fillStyle = 'rgb(30, 28, 26)'; ctx.fillRect(x0, y0, w, w); }
  else {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const v = Math.max(-1, Math.min(1, u[j * N + i] / scale));
      const b = (v + 1) / 2;
      ctx.fillStyle = `rgb(${40 + b * 215 | 0}, ${40 + b * 170 | 0}, ${50 + b * 80 | 0})`;
      ctx.fillRect(x0 + i * cell, y0 + j * cell, cell + 0.5, cell + 0.5);
    }
  }
  ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5; ctx.strokeRect(x0, y0, w, w);
}
function makeSandRig(NP) {
  const Sq = new Float32Array(N * N), Cq = new Float32Array(N * N);
  const sx = new Float32Array(NP), sy = new Float32Array(NP);
  let ampScale = 1e-6;
  const rig = {
    Sq, Cq, sx, sy, NP,
    sprinkle() { for (let i = 0; i < NP; i++) { sx[i] = 0.02 + Math.random() * 0.96; sy[i] = 0.02 + Math.random() * 0.96; } },
    resetLockin() { Sq.fill(0); Cq.fill(0); },
    accumulate(u, phase, al = 0.002) {
      const sn = Math.sin(phase), cs = Math.cos(phase);
      for (let k = 0; k < N * N; k++) { Sq[k] += al * (u[k] * sn - Sq[k]); Cq[k] += al * (u[k] * cs - Cq[k]); }
    },
    rescale() {
      let mx = 0;
      for (let k = 0; k < N * N; k += 11) { const a = Math.hypot(Sq[k], Cq[k]); if (a > mx) mx = a; }
      ampScale = Math.max(ampScale * 0.99, mx * 0.8, 1e-6);
    },
    amp(x, y) {
      const gi = Math.min(N - 1.001, Math.max(0, x * (N - 1))), gj = Math.min(N - 1.001, Math.max(0, y * (N - 1)));
      const i0 = gi | 0, j0 = gj | 0, fx = gi - i0, fy = gj - j0;
      const A = (k) => Math.hypot(Sq[k], Cq[k]);
      const v = A(j0 * N + i0) * (1 - fx) * (1 - fy) + A(j0 * N + i0 + 1) * fx * (1 - fy) +
                A((j0 + 1) * N + i0) * (1 - fx) * fy + A((j0 + 1) * N + i0 + 1) * fx * fy;
      return Math.min(1, v / ampScale);
    },
    walk(passes = 2) {
      for (let p = 0; p < passes; p++) for (let i = 0; i < NP; i++) {
        const a = rig.amp(sx[i], sy[i]);
        const kick = 0.0012 + 0.016 * a;
        sx[i] += kick * (Math.random() + Math.random() - 1);
        sy[i] += kick * (Math.random() + Math.random() - 1);
        if (sx[i] < 0.004) sx[i] = 0.004; else if (sx[i] > 0.996) sx[i] = 0.996;
        if (sy[i] < 0.004) sy[i] = 0.004; else if (sy[i] > 0.996) sy[i] = 0.996;
      }
    },
    settled() {
      let c = 0;
      for (let i = 0; i < NP; i++) if (rig.amp(sx[i], sy[i]) < 0.18) c++;
      return c / NP;
    },
    drawSand(ctx, x0, y0, w) {
      ctx.fillStyle = 'rgba(247, 240, 220, 0.92)';
      for (let i = 0; i < NP; i++) ctx.fillRect(x0 + sx[i] * w - 0.9, y0 + sy[i] * w - 0.9, 1.8, 1.8);
    },
  };
  rig.sprinkle();
  return rig;
}

// FIG A: frequency explorer
(() => {
  const canvas = document.getElementById('canvas-explorer');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 620);
  const readout = document.getElementById('exp-readout');
  const eng = makeEngine('dirichlet');
  const scaler = makeScaler();
  const rig = makeSandRig(1500);
  let fkhz = 2.7, showFlash = true;
  const DRIVERS = [
    { name: 'corner', i: 6, j: 6 },
    { name: 'edge', i: Math.round(N / 2), j: 6 },
    { name: 'center', i: Math.round(N / 2), j: Math.round(N / 2) },
  ];
  let drv = 0;
  const pins = [];

  const sound = makeSoundToggle(document.getElementById('exp-controls'), { label: 'hear plate' });
  const voice = makeVoices(sound, 1, { freq: 2700 });

  const STRIP_PTS = 460;
  const strip = new Float32Array(STRIP_PTS);
  let peaks = [];
  function phi(bc, n, m, x, y) {
    return bc === 'dirichlet'
      ? Math.sin(n * Math.PI * x) * Math.sin(m * Math.PI * y)
      : Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y);
  }
  function rebuildStrip() {
    const bc = eng.bc, d = DRIVERS[drv];
    const dx = d.i / (N - 1), dy = d.j / (N - 1);
    const modes = [];
    const lo = bc === 'dirichlet' ? 1 : 0;
    for (let n = lo; n <= 22; n++) for (let m = lo; m <= 22; m++) {
      if (bc === 'neumann' && n === 0 && m === 0) continue;
      const f = fDiscrete(n, m) * KHZ_PER_SIM;
      if (f < 1.0 || f > 25) continue;
      const w = phi(bc, n, m, dx, dy);
      if (Math.abs(w) < 1e-4) continue;
      modes.push({ f, w2: w * w, n, m });
    }
    const G = 0.10 * KHZ_PER_SIM;
    for (let s = 0; s < STRIP_PTS; s++) {
      const f = 1.2 + (24 - 1.2) * s / (STRIP_PTS - 1);
      let r = 0;
      for (const md of modes) {
        const df = f * f - md.f * md.f;
        r += md.w2 / (df * df + G * G * f * f);
      }
      strip[s] = r;
    }
    let mx = 0; for (let s = 0; s < STRIP_PTS; s++) mx = Math.max(mx, strip[s]);
    for (let s = 0; s < STRIP_PTS; s++) strip[s] = Math.pow(strip[s] / mx, 0.3);
    peaks = [];
    for (let s = 2; s < STRIP_PTS - 2; s++) {
      if (strip[s] > strip[s - 1] && strip[s] >= strip[s + 1] && strip[s] > 0.12) {
        peaks.push(1.2 + (24 - 1.2) * s / (STRIP_PTS - 1));
      }
    }
    rebuildStrip.modes = modes;
  }
  rebuildStrip();
  function nearestModeLabel() {
    let best = null, bd = 1e9;
    for (const md of rebuildStrip.modes) {
      const d = Math.abs(md.f - fkhz);
      if (d < bd) { bd = d; best = md; }
    }
    if (!best || bd > 0.25) return 'between resonances';
    return `near mode (${best.n},${best.m})`;
  }

  const fSlider = document.getElementById('exp-f-slider');
  const fVal = document.getElementById('exp-f-val');
  function setF(v) {
    fkhz = Math.max(1.2, Math.min(24, v));
    fSlider.value = fkhz;
    fVal.textContent = fkhz.toFixed(2) + ' kHz';
    rig.resetLockin();
  }
  fSlider.addEventListener('input', () => setF(parseFloat(fSlider.value)));
  document.getElementById('exp-prev').addEventListener('click', () => {
    const c = peaks.filter((p) => p < fkhz - 0.03);
    if (c.length) setF(c[c.length - 1]);
  });
  document.getElementById('exp-next').addEventListener('click', () => {
    const c = peaks.filter((p) => p > fkhz + 0.03);
    if (c.length) setF(c[0]);
  });
  const edgesBtn = document.getElementById('exp-edges');
  edgesBtn.addEventListener('click', () => {
    eng.bc = eng.bc === 'dirichlet' ? 'neumann' : 'dirichlet';
    edgesBtn.textContent = 'edges: ' + (eng.bc === 'dirichlet' ? 'clamped' : 'free');
    eng.clear(); rig.resetLockin(); rebuildStrip();
  });
  const drvBtn = document.getElementById('exp-driver');
  drvBtn.addEventListener('click', () => {
    drv = (drv + 1) % DRIVERS.length;
    drvBtn.textContent = 'driver: ' + DRIVERS[drv].name;
    eng.clear(); rig.resetLockin(); rebuildStrip();
  });
  const flashBtn = document.getElementById('exp-flash');
  flashBtn.addEventListener('click', () => {
    showFlash = !showFlash;
    flashBtn.textContent = showFlash ? 'hide flashing' : 'show flashing';
  });
  document.getElementById('exp-sprinkle').addEventListener('click', () => rig.sprinkle());
  document.getElementById('exp-pins').addEventListener('click', () => { pins.length = 0; eng.pinMask.fill(0); rig.resetLockin(); });

  const PX = 30, PY = 20, PW = 420;
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (ev.clientX - rect.left) * (680 / rect.width);
    const my = (ev.clientY - rect.top) * (620 / rect.height);
    if (mx < PX || mx > PX + PW || my < PY || my > PY + PW) return;
    press((mx-PX)/PW, (my-PY)/PW);
  });
  const cursor={x:0.5,y:0.5};
  canvas.addEventListener('keydown', event=>{
    const movement={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if (movement){
      cursor.x=Math.min(0.98,Math.max(0.02,cursor.x+movement[0]*0.04));
      cursor.y=Math.min(0.98,Math.max(0.02,cursor.y+movement[1]*0.04));
    } else if (event.key===' ' || event.key==='Enter'){
      if(!event.repeat)press(cursor.x,cursor.y);
    } else return;
    event.preventDefault();
  });
  function press(x,y) {
    for (let p = 0; p < pins.length; p++) {
      if (Math.hypot(pins[p].x - x, pins[p].y - y) < 0.05) { pins.splice(p, 1); rebuildPins(); return; }
    }
    if (pins.length >= 4) return;
    pins.push({ x, y });
    rebuildPins();
  }
  function rebuildPins() {
    eng.pinMask.fill(0);
    for (const p of pins) {
      const ci = Math.round(p.x * (N - 1)), cj = Math.round(p.y * (N - 1));
      for (let j = Math.max(0, cj - 2); j <= Math.min(N - 1, cj + 2); j++)
        for (let i = Math.max(0, ci - 2); i <= Math.min(N - 1, ci + 2); i++) {
          const r = Math.hypot(i - ci, j - cj);
          if (r <= 2.2) eng.pinMask[j * N + i] = 0.35 * (1 - r / 3);
        }
    }
    rig.resetLockin();
  }

  function draw() {
    const d = DRIVERS[drv];
    const fsim = fkhz / KHZ_PER_SIM;
    const OM = 2 * Math.PI * fsim;
    for (let s = 0; s < 40; s++) {
      eng.step((un, t) => { un[d.j * N + d.i] += DRIVE_SCALE * Math.sin(OM * t); });
      rig.accumulate(eng.u, OM * eng.t);
    }
    rig.rescale();
    rig.walk(2);

    ctx.clearRect(0, 0, 680, 620);
    const scale = scaler.update(eng.u);
    drawPlateInto(ctx, eng.u, PX, PY, PW, scale, showFlash);
    rig.drawSand(ctx, PX, PY, PW);

    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(PX + d.i * (PW / N), PY + d.j * (PW / N), 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.5; ctx.stroke();
    for (const p of pins) {
      ctx.strokeStyle = palette.blue; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(PX + p.x * PW, PY + p.y * PW, 7, 0, Math.PI * 2); ctx.stroke();
    }

    if (document.activeElement===canvas) {
      const x=PX+cursor.x*PW,y=PY+cursor.y*PW;
      ctx.save();
      ctx.beginPath();ctx.arc(x,y,11,0,2*Math.PI);
      ctx.lineWidth=4;ctx.strokeStyle='#12212c';ctx.stroke();
      ctx.lineWidth=2;ctx.strokeStyle='#fff5d7';ctx.stroke();
      ctx.restore();
    }
    const rx = PX + PW + 22;
    ctx.fillStyle = palette.textSoft; ctx.font = 'italic 13px "Charter", serif'; ctx.textAlign = 'left';
    ctx.fillText(nearestModeLabel(), rx, 56);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif';
    ctx.fillText('sand on quiet', rx, 100);
    ctx.fillText('lines: ' + (rig.settled() * 100).toFixed(0) + '%', rx, 118);
    ctx.fillText('click plate = finger', rx, 160);
    ctx.fillText('(local damping)', rx, 178);
    if (fkhz > 16) {
      ctx.fillStyle = palette.purple;
      ctx.fillText('ultrasonic —', rx, 226);
      ctx.fillText('plate plays on', rx, 244);
    }

    const sx0 = 30, sy0 = 470, sw = 620, sh = 110;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1; ctx.strokeRect(sx0, sy0, sw, sh);
    const xAt = (f) => sx0 + sw * (f - 1.2) / (24 - 1.2);
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = palette.purple;
    ctx.fillRect(xAt(14), sy0, xAt(16) - xAt(14), sh);
    ctx.globalAlpha = 0.22;
    ctx.fillRect(xAt(16), sy0, sx0 + sw - xAt(16), sh);
    ctx.restore();

    ctx.strokeStyle = palette.orange; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let s = 0; s < STRIP_PTS; s++) {
      const x = sx0 + sw * s / (STRIP_PTS - 1);
      const y = sy0 + sh - strip[s] * (sh - 8);
      s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = palette.blue;
    ctx.beginPath(); ctx.arc(xAt(fkhz), sy0 + sh - strip[Math.round((STRIP_PTS - 1) * (fkhz - 1.2) / (24 - 1.2))] * (sh - 8), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px "Charter", serif'; ctx.textAlign = 'left';
    ctx.fillText('Predicted peaks without finger damping', sx0 + 4, sy0 + 14);
    ctx.textAlign = 'center';
    ctx.fillText('Tone on', (sx0 + xAt(14)) / 2, sy0 + sh + 16);
    ctx.fillText('Fades', (xAt(14) + xAt(16)) / 2, sy0 + sh + 16);
    ctx.fillText('Silent', (xAt(16) + sx0 + sw) / 2, sy0 + sh + 16);

    const gain = fkhz < 14 ? 0.9 : fkhz < 16 ? 0.9 * (16 - fkhz) / 2 : 0;
    voice.set(0, fkhz * 1000, gain);

    readout.textContent = fkhz.toFixed(2) + ' kHz · ' + nearestModeLabel() + ' · edges ' + (eng.bc === 'dirichlet' ? 'clamped' : 'free') + (pins.length ? ' · ' + pins.length + ' finger(s)' : '');
  }
  runWhenVisible(canvas, draw);
})();

// FIG B: two coupled drivers
(() => {
  const canvas = document.getElementById('canvas-duet');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 560);
  const readout = document.getElementById('duet-readout');
  const eng = makeEngine('dirichlet');
  const scaler = makeScaler();
  const rig = makeSandRig(1500);
  let f1k = 2.7, det = 0.03, K = 0;
  let th1 = 0, th2 = 1.0, showFlash = true, beatSmooth = 0;
  const d1 = { i: 6, j: Math.round(N / 2) }, d2 = { i: N - 7, j: Math.round(N / 2) };

  const SqPrev = new Float32Array(N * N), CqPrev = new Float32Array(N * N);
  let churnMeter = 0, churnTick = 0;

  const sound = makeSoundToggle(document.getElementById('duet-controls'), { label: 'hear both' });
  const voices = makeVoices(sound, 2, { freq: 2700 });

  const f1S = document.getElementById('duet-f-slider'), f1V = document.getElementById('duet-f-val');
  const dS = document.getElementById('duet-d-slider'), dV = document.getElementById('duet-d-val');
  const kS = document.getElementById('duet-k-slider'), kV = document.getElementById('duet-k-val');
  f1S.addEventListener('input', () => { f1k = parseFloat(f1S.value); f1V.textContent = f1k.toFixed(2) + ' kHz'; rig.resetLockin(); });
  dS.addEventListener('input', () => { det = parseFloat(dS.value) / 100; dV.textContent = parseFloat(dS.value).toFixed(1) + '%'; });
  kS.addEventListener('input', () => { K = parseFloat(kS.value); kV.textContent = K.toFixed(2); });
  const flashBtn = document.getElementById('duet-flash');
  flashBtn.addEventListener('click', () => { showFlash = !showFlash; flashBtn.textContent = showFlash ? 'hide flashing' : 'show flashing'; });
  document.getElementById('duet-sprinkle').addEventListener('click', () => rig.sprinkle());

  function draw() {
    const f1 = f1k / KHZ_PER_SIM, f2 = f1 * (1 + det);
    const w1 = 2 * Math.PI * f1, w2 = 2 * Math.PI * f2;
    let pitchA = 0, pitchB = 0;
    for (let s = 0; s < 40; s++) {
      const dth1 = w1 + K * Math.sin(th2 - th1);
      const dth2 = w2 + K * Math.sin(th1 - th2);
      th1 += dth1 * DT; th2 += dth2 * DT;
      pitchA += dth1; pitchB += dth2;
      eng.step((un) => {
        un[d1.j * N + d1.i] += DRIVE_SCALE * Math.sin(th1);
        un[d2.j * N + d2.i] += DRIVE_SCALE * Math.sin(th2);
      });
      rig.accumulate(eng.u, th1);
    }
    rig.rescale();
    rig.walk(2);
    churnTick++;
    if (churnTick >= 24) {
      churnTick = 0;
      let num = 0, den = 0;
      for (let k = 0; k < N * N; k += 2) {
        num += Math.abs(rig.Sq[k] - SqPrev[k]) + Math.abs(rig.Cq[k] - CqPrev[k]);
        den += Math.hypot(rig.Sq[k], rig.Cq[k]);
      }
      SqPrev.set(rig.Sq); CqPrev.set(rig.Cq);
      churnMeter = 0.7 * churnMeter + 0.3 * (num / (den || 1));
    }
    const churn = churnMeter;
    // Average the two rates that drove the field over this frame. Use the same
    // frequency scale as the dial, independent of the monitor refresh rate.
    const toHz = KHZ_PER_SIM * 1000 / (40 * 2 * Math.PI);
    pitchA *= toHz; pitchB *= toHz;
    const beatHz = Math.abs(pitchB - pitchA);
    beatSmooth = 0.9 * beatSmooth + 0.1 * beatHz;

    ctx.clearRect(0, 0, 680, 560);
    const scale = scaler.update(eng.u);
    drawPlateInto(ctx, eng.u, 30, 20, 420, scale, showFlash);
    rig.drawSand(ctx, 30, 20, 420);
    [d1, d2].forEach((d, idx) => {
      ctx.fillStyle = idx ? palette.blue : palette.orange;
      ctx.beginPath(); ctx.arc(30 + d.i * (420 / N), 20 + d.j * (420 / N), 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = palette.bg; ctx.lineWidth = 1.5; ctx.stroke();
    });

    const rx = 480;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'left';
    ctx.fillText('pitch gap', rx, 60);
    const locked = beatSmooth < 0.05 && det > 0.001 && K > Math.PI * Math.abs(f2-f1);
    ctx.fillStyle = locked ? palette.green : palette.orange;
    ctx.font = '600 20px "SF Mono", monospace';
    ctx.fillText(beatSmooth.toFixed(2) + ' Hz', rx, 86);
    ctx.fillStyle = locked ? palette.green : palette.textFaint; ctx.font = 'italic 12px "Charter", serif';
    ctx.fillText(locked ? 'rates close' : det < 0.001 ? 'no detune' : 'drifting — breathing', rx, 110);

    ctx.fillStyle = palette.textFaint;
    ctx.fillText('pattern churn', rx, 160);
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1; ctx.strokeRect(rx, 170, 160, 12);
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = locked ? palette.green : palette.orange;
    ctx.fillRect(rx, 170, Math.min(1, churn * 4) * 160, 12);
    ctx.restore();

    ctx.fillStyle = palette.textFaint;
    ctx.fillText('sand settled: ' + (rig.settled() * 100).toFixed(0) + '%', rx, 216);
    ctx.fillText('threshold: K ≈ ' + (Math.PI * (f2 - f1)).toFixed(2), rx, 250);

    voices.set(0, pitchA, 0.9);
    voices.set(1, pitchB, 0.9);

    readout.textContent = (locked ? 'rates close · ' : '') + 'pitch gap ' + beatSmooth.toFixed(2) + ' Hz · churn ' + churn.toFixed(3) + ' · sand ' + (rig.settled() * 100).toFixed(0) + '%';
  }
  runWhenVisible(canvas, draw);
})();

// FIG C: 3D plate with bouncing sand
(() => {
  const canvas = document.getElementById('canvas-3d');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 540);
  const readout = document.getElementById('d3-readout');
  const eng = makeEngine('dirichlet');
  const rig = makeSandRig(0);
  let showFlash = true;

  const MODES3 = [
    { id: 'd3-m0', label: 'one line', di: Math.round(N / 2), dj: 6, f: fDiscrete(2, 1) },
    { id: 'd3-m1', label: 'the cross', di: 10, dj: 10, f: fDiscrete(2, 2) },
    { id: 'd3-m2', label: 'Chladni curves', di: 10, dj: 10, f: fDiscrete(3, 1) },
  ];
  let mi = 0;
  MODES3.forEach((m, idx) => {
    document.getElementById(m.id).addEventListener('click', () => {
      mi = idx;
      MODES3.forEach((mm) => document.getElementById(mm.id).classList.toggle('primary', mm === m));
      eng.clear(); rig.resetLockin();
    });
  });
  const flashBtn = document.getElementById('d3-flash');
  flashBtn.addEventListener('click', () => { showFlash = !showFlash; flashBtn.textContent = showFlash ? 'hide flashing' : 'show flashing'; });

  const NG = 800;
  const gx = new Float32Array(NG), gy = new Float32Array(NG), gz = new Float32Array(NG), gv = new Float32Array(NG);
  function sprinkle3() { for (let i = 0; i < NG; i++) { gx[i] = 0.03 + Math.random() * 0.94; gy[i] = 0.03 + Math.random() * 0.94; gz[i] = 20 + Math.random() * 30; gv[i] = 0; } }
  sprinkle3();
  document.getElementById('d3-sprinkle').addEventListener('click', sprinkle3);

  let dispScale = 1e-6;
  const H = 34;
  let yaw = 0.6;
  const uPrev = new Float32Array(N * N);

  function uAt(x, y, arr) {
    const gi = Math.min(N - 1.001, Math.max(0, x * (N - 1))), gj = Math.min(N - 1.001, Math.max(0, y * (N - 1)));
    const i0 = gi | 0, j0 = gj | 0, fx = gi - i0, fy = gj - j0;
    return arr[j0 * N + i0] * (1 - fx) * (1 - fy) + arr[j0 * N + i0 + 1] * fx * (1 - fy) +
           arr[(j0 + 1) * N + i0] * (1 - fx) * fy + arr[(j0 + 1) * N + i0 + 1] * fx * fy;
  }
  function project(x, y, z) {
    const X = (x - 0.5), Y = (y - 0.5);
    const xr = X * Math.cos(yaw) - Y * Math.sin(yaw);
    const yr = X * Math.sin(yaw) + Y * Math.cos(yaw);
    const TILT = 0.52;
    return { sx: 340 + xr * 420, sy: 300 + yr * 420 * TILT - z, depth: yr };
  }

  function draw() {
    yaw += 0.0022;
    const md = MODES3[mi];
    const OM = 2 * Math.PI * md.f;
    uPrev.set(eng.u);
    for (let s = 0; s < 24; s++) {
      eng.step((un, t) => { un[md.dj * N + md.di] += DRIVE_SCALE * Math.sin(OM * t); });
      rig.accumulate(eng.u, OM * eng.t);
    }
    rig.rescale();
    let mx = 0;
    for (let k = 0; k < N * N; k += 9) { const a = Math.abs(eng.u[k]); if (a > mx) mx = a; }
    dispScale = Math.max(dispScale * 0.995, mx * 0.8, 1e-6);
    const frameDt = 24 * DT;

    let settled = 0;
    for (let i = 0; i < NG; i++) {
      const plateU = uAt(gx[i], gy[i], eng.u) / dispScale;
      const plateV = (uAt(gx[i], gy[i], eng.u) - uAt(gx[i], gy[i], uPrev)) / dispScale / frameDt;
      const pz = plateU * H;
      gv[i] -= 430 * 0.016;
      gz[i] += gv[i] * 0.016;
      if (gz[i] - pz < 8) {
        const ar = rig.amp(gx[i], gy[i]);
        gx[i] += 0.009 * ar * (Math.random() + Math.random() - 1);
        gy[i] += 0.009 * ar * (Math.random() + Math.random() - 1);
        if (gx[i] < 0.01) gx[i] = 0.01; else if (gx[i] > 0.99) gx[i] = 0.99;
        if (gy[i] < 0.01) gy[i] = 0.01; else if (gy[i] > 0.99) gy[i] = 0.99;
      }
      if (gz[i] <= pz) {
        gz[i] = pz;
        const launch = Math.max(0, plateV) * H * 0.012;
        gv[i] = Math.max(0, -gv[i] * 0.25) + launch;
        const a = rig.amp(gx[i], gy[i]);
        gx[i] += 0.016 * a * (Math.random() + Math.random() - 1);
        gy[i] += 0.016 * a * (Math.random() + Math.random() - 1);
        if (gx[i] < 0.01) gx[i] = 0.01; else if (gx[i] > 0.99) gx[i] = 0.99;
        if (gy[i] < 0.01) gy[i] = 0.01; else if (gy[i] > 0.99) gy[i] = 0.99;
      }
      if (rig.amp(gx[i], gy[i]) < 0.2) settled++;
    }

    ctx.clearRect(0, 0, 680, 540);
    const SS = 3;
    ctx.lineWidth = 1;
    for (let j = 0; j < N; j += SS) {
      ctx.beginPath();
      let first = true;
      for (let i = 0; i < N; i += 2) {
        const z = showFlash ? (eng.u[j * N + i] / dispScale) * H : 0;
        const p = project(i / (N - 1), j / (N - 1), z);
        first ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        first = false;
      }
      const mid = project(0.5, j / (N - 1), 0);
      const al = 0.14 + 0.3 * (0.5 + mid.depth);
      ctx.strokeStyle = showFlash ? `rgba(217, 160, 90, ${al})` : `rgba(125, 125, 140, ${al * 0.7})`;
      ctx.stroke();
    }
    for (let i = 0; i < N; i += 8) {
      ctx.beginPath();
      let first = true;
      for (let j = 0; j < N; j += 2) {
        const z = showFlash ? (eng.u[j * N + i] / dispScale) * H : 0;
        const p = project(i / (N - 1), j / (N - 1), z);
        first ? ctx.moveTo(p.sx, p.sy) : ctx.lineTo(p.sx, p.sy);
        first = false;
      }
      ctx.strokeStyle = showFlash ? 'rgba(217, 160, 90, 0.18)' : 'rgba(125, 125, 140, 0.12)';
      ctx.stroke();
    }

    for (const pass of [0, 1]) {
      for (let i = 0; i < NG; i++) {
        const p = project(gx[i], gy[i], gz[i]);
        if ((pass === 0) !== (p.depth < 0)) continue;
        const airborne = gz[i] - uAt(gx[i], gy[i], eng.u) / dispScale * H > 1.5;
        ctx.fillStyle = airborne ? 'rgba(247, 240, 220, 0.95)' : 'rgba(230, 218, 190, 0.8)';
        const r = airborne ? 1.9 : 1.5;
        ctx.fillRect(p.sx - r / 2, p.sy - r / 2, r, r);
      }
    }

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif'; ctx.textAlign = 'center';
    ctx.fillText(showFlash ? 'surface motion exaggerated' : 'plate shown still — sand hops to nodal lines', 340, 528);
    readout.textContent = MODES3[mi].label + ' · grains near quiet lines: ' + (100 * settled / NG).toFixed(0) + '%';
  }
  runWhenVisible(canvas, draw);
})();
