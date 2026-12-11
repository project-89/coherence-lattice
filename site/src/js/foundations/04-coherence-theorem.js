import {
  setupHiDPICanvas,
  wireEquation,
  runWhenVisible,
  palette,
  phaseColor,
  getTheme,
  makeSoundToggle,
  makeVoices,
} from '../common.js';

wireEquation('eq-arrow', {
  I: {
    name: '$I(t)$ — intelligence flux',
    pronounce: '"eye of t"',
    description: 'The instantaneous rate of coherence ascent $dC/dt$ inside the legal corridor L1–L4.',
  },
  dCdt: {
    name: '$dC/dt$ — time derivative of coherence capital',
    pronounce: '"dee-see dee-tee"',
    description: 'Positive during active self-organization, zero at frozen phase-locked equilibria ($K = \\text{const}$), and negative only when pushed outside L1–L4.',
    link: '/foundations/sections/02-capital.html',
    linkLabel: 'Built in Core Law §02 →',
  },
  zero: {
    name: '$\\ge 0$ — the constructive arrow',
    pronounce: '"greater than or equal to zero"',
    description: 'Under L1–L4 legality and budgeted restructuring intervals, coherence capital is non-decreasing in expectation.',
    link: '/foundations/sections/03-clr.html',
    linkLabel: 'Legality L1–L4 in §03 →',
  },
});

(() => {
  const W = 680, H = 360;
  const canvas = document.getElementById('canvas-arrows');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const resetBtn = document.getElementById('arrows-reset');
  const legalToggle = document.getElementById('legal-toggle');
  const readout = document.getElementById('arrows-readout');

  const controlsEl = resetBtn.closest('.controls');
  const sound = makeSoundToggle(controlsEl, { label: 'hear legality' });
  const voices = makeVoices(sound, 4, { freq: 220 });

  const panelW = 280, panelH = 220, top = 40;
  const leftX = 30, rightX = W - 30 - panelW;

  const NP = 240;
  const px = new Float32Array(NP), py = new Float32Array(NP);
  function seedGas() {
    for (let i = 0; i < NP; i++) {
      px[i] = 0.04 + Math.random() * 0.16;
      py[i] = 0.80 + Math.random() * 0.16;
    }
  }
  function stepGas() {
    const s = 0.012;
    for (let i = 0; i < NP; i++) {
      px[i] = Math.min(1, Math.max(0, px[i] + (Math.random() - 0.5) * s));
      py[i] = Math.min(1, Math.max(0, py[i] + (Math.random() - 0.5) * s));
    }
  }
  function gasEntropy() {
    const B = 8, bins = new Float32Array(B * B);
    for (let i = 0; i < NP; i++) {
      const bx = Math.min(B - 1, (px[i] * B) | 0);
      const by = Math.min(B - 1, (py[i] * B) | 0);
      bins[by * B + bx]++;
    }
    let S = 0;
    for (let k = 0; k < bins.length; k++) {
      if (bins[k] > 0) { const p = bins[k] / NP; S -= p * Math.log(p); }
    }
    return S / Math.log(B * B);
  }

  const L = 16, N = L * L;
  let th = new Float32Array(N);
  let nt = new Float32Array(N);
  const om = new Float32Array(N);
  let K = 0.02;

  function seedLattice() {
    let meanOm = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        th[i] = Math.random() * Math.PI * 2;
        // Structured smooth frequency domains so legal coupling climbs C = I_phi * rho
        // inside the living corridor rather than collapsing into trivial unison
        const fx = Math.cos((2 * Math.PI * x) / L);
        const fy = Math.sin((2 * Math.PI * y) / L);
        om[i] = 0.58 * fx + 0.46 * fy + (Math.random() - 0.5) * 0.42;
        meanOm += om[i];
      }
    }
    meanOm /= N;
    for (let i = 0; i < N; i++) om[i] -= meanOm;
    K = 0.02;
  }

  function stepLattice() {
    const legal = legalToggle.checked;
    if (legal) K += (0.64 - K) * 0.010;
    else K += (0.12 - K) * 0.025;
    const D = legal ? 0.05 : 2.1;
    const dt = 0.05;
    const sq = Math.sqrt(2 * D * dt);
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xm = (x - 1 + L) % L, xp = (x + 1) % L, ym = (y - 1 + L) % L, yp = (y + 1) % L;
        const coupling =
          Math.sin(th[y * L + xm] - th[i]) + Math.sin(th[y * L + xp] - th[i]) +
          Math.sin(th[ym * L + x] - th[i]) + Math.sin(th[yp * L + x] - th[i]);
        const noise = (Math.random() - 0.5) * 2 * sq;
        nt[i] = th[i] + (om[i] + K * coupling) * dt + noise;
      }
    }
    const swap = th;
    th = nt;
    nt = swap;
  }

  // TRUE Coherence Capital C = I_phi * rho (matching §02 and common.js):
  // vanishes in thermal chaos (I_phi -> 0) AND vanishes in rigid unison (rho -> 0)!
  function latticeCapital() {
    let ssum = 0, nb = 0;
    let cs = 0, sn = 0;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const i = y * L + x;
        const xp = (x + 1) % L;
        const yp = (y + 1) % L;
        ssum += Math.cos(th[y * L + xp] - th[i]); nb++;
        ssum += Math.cos(th[yp * L + x] - th[i]); nb++;
        cs += Math.cos(th[i]);
        sn += Math.sin(th[i]);
      }
    }
    const Ipos = Math.max(0, nb ? ssum / nb : 0);
    const rho = Math.max(0, 1 - Math.hypot(cs, sn) / N);
    const C = Ipos * rho;
    return { Ipos, rho, C };
  }

  function reset() { seedGas(); seedLattice(); }
  reset();
  resetBtn.addEventListener('click', reset);

  function bar(x, y, w, h, frac, color, label, valTxt) {
    ctx.fillStyle = palette.bgSoft;
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
    ctx.fillStyle = palette.textFaint;
    ctx.font = 'italic 12px serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 6);
    ctx.fillStyle = color;
    ctx.font = '12px "SF Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(valTxt, x + w, y - 6);
  }

  function draw() {
    const isLight = getTheme() === 'light';
    ctx.clearRect(0, 0, W, H);

    ctx.fillStyle = palette.textSoft;
    ctx.font = 'italic 14px serif';
    ctx.textAlign = 'center';
    ctx.fillText('dissipation · entropy ↑', leftX + panelW / 2, top - 14);
    ctx.fillText('building · coherence C = I_φ·ρ ↑', rightX + panelW / 2, top - 14);

    ctx.save();
    ctx.beginPath();
    ctx.rect(leftX, top, panelW, panelH);
    ctx.clip();
    ctx.fillStyle = palette.bgSoft;
    ctx.fillRect(leftX, top, panelW, panelH);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = palette.burgundy;
    for (let i = 0; i < NP; i++) {
      ctx.beginPath();
      ctx.arc(leftX + px[i] * panelW, top + py[i] * panelH, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(leftX, top, panelW, panelH);

    const cellW = panelW / L;
    const cellH = panelH / L;
    const arrowCol = isLight ? 'rgba(246, 244, 239, 0.88)' : 'rgba(13, 16, 20, 0.82)';
    const aLen = Math.min(cellW, cellH) * 0.34;
    for (let y = 0; y < L; y++) {
      for (let x = 0; x < L; x++) {
        const ang = th[y * L + x];
        const rx = rightX + x * cellW;
        const ry = top + y * cellH;
        ctx.fillStyle = phaseColor(ang, isLight, 0.90);
        ctx.fillRect(rx, ry, cellW + 0.5, cellH + 0.5);
        const cx = rx + cellW * 0.5;
        const cy = ry + cellH * 0.5;
        const dx = Math.cos(ang) * aLen;
        const dy = Math.sin(ang) * aLen;
        ctx.strokeStyle = arrowCol;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cx - dx * 0.6, cy - dy * 0.6);
        ctx.lineTo(cx + dx, cy + dy);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1;
    ctx.strokeRect(rightX, top, panelW, panelH);

    const S = gasEntropy();
    const { Ipos, rho, C } = latticeCapital();
    const by = top + panelH + 30;
    bar(leftX, by, panelW, 12, S, palette.burgundy, 'S (entropy)', S.toFixed(3));
    bar(rightX, by, panelW, 12, C / 0.60, palette.seriesA, 'C = I_φ·ρ (coherence capital)', C.toFixed(3));
    readout.textContent = `C = ${C.toFixed(3)} (I_φ = ${Ipos.toFixed(2)} · ρ = ${rho.toFixed(2)}) · S = ${S.toFixed(3)}`;

    const chord = [220, 277.18, 329.63, 440];
    const legal = legalToggle.checked;
    for (let i = 0; i < 4; i++) {
      const f = legal ? chord[i] * (0.98 + 0.04 * Math.sin(th[i * 53])) : 180 + Math.random() * 240;
      voices.set(i, f, legal ? 0.35 + 0.8 * C : 0.4);
    }

    stepGas();
    stepLattice();
  }

  runWhenVisible(canvas, draw);
})();
