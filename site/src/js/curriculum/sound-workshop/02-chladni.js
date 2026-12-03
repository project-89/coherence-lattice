import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../../common.js';

(() => {
  const canvas = document.getElementById('canvas-chladni');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 440);
  const readout = document.getElementById('chladni-readout');

  const sound = makeSoundToggle(document.getElementById('chladni-controls'), { label: 'hear the mode' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  const MODES = [
    { n: 1, m: 1, mix: 0,  label: '(1,1) — the fundamental' },
    { n: 2, m: 1, mix: 0,  label: '(2,1) — one quiet line' },
    { n: 2, m: 1, mix: 1,  label: '(2,1) + (1,2) — a blend of twins' },
    { n: 2, m: 1, mix: -1, label: '(2,1) − (1,2) — the other blend' },
    { n: 2, m: 2, mix: 0,  label: '(2,2) — the cross' },
    { n: 3, m: 1, mix: 1,  label: '(3,1) + (1,3) — Chladni curves' },
    { n: 3, m: 1, mix: -1, label: '(3,1) − (1,3) — diagonal cross' },
    { n: 3, m: 2, mix: 0,  label: '(3,2) — the grid' },
    { n: 3, m: 3, mix: 0,  label: '(3,3) — finer still' },
  ];
  let mi = 1;

  let sNorm = 1;
  function rawField(mode, x, y) {
    let s = Math.sin(mode.n * Math.PI * x) * Math.sin(mode.m * Math.PI * y);
    if (mode.mix) s += mode.mix * Math.sin(mode.m * Math.PI * x) * Math.sin(mode.n * Math.PI * y);
    return s;
  }
  function normalize(mode) {
    let mx = 0;
    for (let i = 0; i <= 40; i++) for (let j = 0; j <= 40; j++) {
      mx = Math.max(mx, Math.abs(rawField(mode, i / 40, j / 40)));
    }
    sNorm = mx || 1;
  }
  normalize(MODES[mi]);
  const field = (x, y) => rawField(MODES[mi], x, y) / sNorm;
  function modeFreq(mode) { return Math.sqrt(mode.n * mode.n + mode.m * mode.m); }

  const NP = 1500;
  const sx = new Float32Array(NP), sy = new Float32Array(NP);
  function sprinkle() {
    for (let i = 0; i < NP; i++) { sx[i] = 0.02 + Math.random() * 0.96; sy[i] = 0.02 + Math.random() * 0.96; }
  }
  sprinkle();

  function stepSand() {
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < NP; i++) {
        const a = Math.abs(field(sx[i], sy[i]));
        const kick = 0.0012 + 0.016 * a;
        sx[i] += kick * (Math.random() + Math.random() - 1);
        sy[i] += kick * (Math.random() + Math.random() - 1);
        if (sx[i] < 0.004) sx[i] = 0.004; else if (sx[i] > 0.996) sx[i] = 0.996;
        if (sy[i] < 0.004) sy[i] = 0.004; else if (sy[i] > 0.996) sy[i] = 0.996;
      }
    }
  }

  function settledFraction() {
    let c = 0;
    for (let i = 0; i < NP; i++) if (Math.abs(field(sx[i], sy[i])) < 0.15) c++;
    return c / NP;
  }

  document.getElementById('mode-prev').addEventListener('click', () => {
    mi = (mi - 1 + MODES.length) % MODES.length; normalize(MODES[mi]);
  });
  document.getElementById('mode-next').addEventListener('click', () => {
    mi = (mi + 1) % MODES.length; normalize(MODES[mi]);
  });
  document.getElementById('sand-reset').addEventListener('click', sprinkle);

  let tAnim = 0;
  const G = 56, px0 = 36, py0 = 22, pw = 396;

  function draw() {
    tAnim += 0.05 * modeFreq(MODES[mi]);
    stepSand();

    ctx.clearRect(0, 0, 680, 440);

    const cell = pw / G;
    const osc = Math.cos(tAnim);
    for (let gy = 0; gy < G; gy++) {
      for (let gx = 0; gx < G; gx++) {
        const u = field((gx + 0.5) / G, (gy + 0.5) / G) * osc;
        const b = (u + 1) / 2;
        ctx.fillStyle = `rgb(${40 + b * 215 | 0}, ${40 + b * 170 | 0}, ${50 + b * 80 | 0})`;
        ctx.fillRect(px0 + gx * cell, py0 + gy * cell, cell + 0.5, cell + 0.5);
      }
    }
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.5;
    ctx.strokeRect(px0, py0, pw, pw);

    ctx.fillStyle = 'rgba(247, 240, 220, 0.92)';
    for (let i = 0; i < NP; i++) {
      ctx.fillRect(px0 + sx[i] * pw - 0.9, py0 + sy[i] * pw - 0.9, 1.8, 1.8);
    }

    const rx = px0 + pw + 28;
    const mode = MODES[mi];
    ctx.fillStyle = palette.textSoft; ctx.font = 'italic 14px "Charter", serif'; ctx.textAlign = 'left';
    ctx.fillText('mode ' + (mi + 1) + ' of ' + MODES.length, rx, 60);
    const dash = mode.label.indexOf(' — ');
    ctx.fillStyle = palette.text; ctx.font = '14px "SF Mono", monospace';
    if (dash > 0) {
      ctx.fillText(mode.label.slice(0, dash), rx, 88);
      ctx.font = 'italic 13px "Charter", serif';
      ctx.fillText(mode.label.slice(dash + 3), rx, 108);
    } else {
      ctx.fillText(mode.label, rx, 92);
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12.5px "Charter", serif';
    ctx.fillText('rel. freq √(n²+m²) = ' + modeFreq(mode).toFixed(2), rx, 128);

    const sf = settledFraction();
    ctx.fillStyle = palette.textFaint;
    ctx.fillText('sand on quiet lines:', rx, 168);
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
    ctx.strokeRect(rx, 180, 180, 12);
    ctx.fillStyle = palette.orange;
    ctx.fillRect(rx, 180, 180 * sf, 12);
    ctx.fillStyle = palette.textSoft; ctx.font = '12px "SF Mono", monospace';
    ctx.fillText((sf * 100).toFixed(0) + '%', rx + 188, 191);

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px "Charter", serif';
    ctx.fillText('bright & dark = moving', rx, 232);
    ctx.fillText('mid-tone = quiet (nodes)', rx, 252);

    readout.textContent = mode.label + ' · sand settled: ' + (sf * 100).toFixed(0) + '%';
    voice.set(0, 110 * modeFreq(mode), 0.85);
  }

  runWhenVisible(canvas, draw);
})();
