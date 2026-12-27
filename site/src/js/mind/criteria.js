/**
 * Track 4 §03: Criteria C1–C4, CRT Tangent/Radial Dynamics & GoC Honest Negative Ledger
 * 1) Synthetic proxy measurements alongside an independent oscillator control
 * 2) CRT tangent vs radial correlation interactive
 * 3) Hydrated GoC Honest Negative Ledger (GPT-2 v3, Pythia-410M Arm B, Qwen2.5 Arm C)
 */
import {
  setupHiDPICanvas,
  runWhenVisible,
  palette,
  coherenceMetrics,
} from '../common.js';
import {
  obsColors,
  drawObservatoryBackdrop,
  drawGlassPanel,
} from '../manifold/orbit3d.js';

// =========================================================================
// FIGURE 1: Live Operationalized C1-C4 & I(gamma) Diagnostic Simulator
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-criteria-sim');
  if (!canvas) return;
  const W = 680;
  const H = 310;
  const ctx = setupHiDPICanvas(canvas, W, H);

  const critBody = document.getElementById('crit-body');
  const iotaFill = document.getElementById('iota-fill');
  const iotaCritMark = document.getElementById('iota-crit');
  const iotaVal = document.getElementById('iota-val');
  const verdictAnswer = document.getElementById('verdict-answer');

  const IOTA_CRIT = 0.15;
  if (iotaCritMark) iotaCritMark.style.left = `${IOTA_CRIT * 100}%`;

  const REGIMES = {
    critical_torus: {
      label: 'Torus path',
      Rm: 1.35,
      rm: 0.62,
      w1: 1,
      w2: 4,
      zScale: 1.0,
      noise: 0.03,
    },
    sleep_grid: {
      label: 'Flattened torus path',
      Rm: 1.40,
      rm: 0.55,
      w1: 1,
      w2: 2,
      zScale: 0.05,
      noise: 0.02,
    },
    shuffled_control: {
      label: 'Random cloud',
      Rm: 1.0,
      rm: 0.0,
      w1: 0,
      w2: 0,
      zScale: 1.0,
      noise: 0.55,
    },
    limit_cycle: {
      label: 'Circle',
      Rm: 1.0,
      rm: 0.0,
      w1: 1,
      w2: 0,
      zScale: 0.0,
      noise: 0.01,
    },
  };

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), a | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gaussianRng(rng) {
    const u1 = Math.max(1e-12, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  // Vector helpers for discrete Rodrigues Bishop parallel transport
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const normV = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const wrapPi = (d) => Math.atan2(Math.sin(d), Math.cos(d));

  function rodriguesRotate(v, axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const kdv = dot(axis, v);
    const kxv = cross(axis, v);
    return [
      v[0] * c + kxv[0] * s + axis[0] * kdv * (1 - c),
      v[1] * c + kxv[1] * s + axis[1] * kdv * (1 - c),
      v[2] * c + kxv[2] * s + axis[2] * kdv * (1 - c),
    ];
  }

  function transportStep(u, tFrom, tTo) {
    const d = Math.max(-1, Math.min(1, dot(tFrom, tTo)));
    const cr = cross(tFrom, tTo);
    const crLen = Math.hypot(cr[0], cr[1], cr[2]);
    if (crLen < 1e-10) {
      return d < -0.999 ? [-u[0], -u[1], -u[2]] : u;
    }
    const axis = [cr[0] / crLen, cr[1] / crLen, cr[2] / crLen];
    const angle = Math.acos(d);
    return normV(rodriguesRotate(u, axis, angle));
  }

  // Live 8x8 Kuramoto oscillator lattice for C4 PAS
  const KL = 8;
  const KN = KL * KL;
  let kTh = new Float32Array(KN);
  let kNt = new Float32Array(KN);
  const kOm = new Float32Array(KN);
  let pasEma = 0.76;
  let kRng = mulberry32(4207);

  const coupling = document.getElementById('crit-k');
  const fixedGrid = { K: Number(coupling.value), D: 0.68 };
  let paused = false;
  function initLattice(cfg) {
    kRng = mulberry32(4207);
    for (let i = 0; i < KN; i++) {
      kTh[i] = kRng() * Math.PI * 2;
      kOm[i] = (kRng() - 0.5) * 0.65;
    }
    stepLattice(cfg, 160);
    const m = coherenceMetrics(kTh, KL);
    pasEma = 1 - m.rho;
  }

  function stepLattice(cfg, steps = 1) {
    const dt = 0.05;
    const sq = Math.sqrt(2 * cfg.D * dt);
    for (let st = 0; st < steps; st++) {
      for (let y = 0; y < KL; y++) {
        for (let x = 0; x < KL; x++) {
          const i = y * KL + x;
          let c = 0;
          if (x > 0) c += Math.sin(kTh[y * KL + (x - 1)] - kTh[i]);
          if (x + 1 < KL) c += Math.sin(kTh[y * KL + (x + 1)] - kTh[i]);
          if (y > 0) c += Math.sin(kTh[(y - 1) * KL + x] - kTh[i]);
          if (y + 1 < KL) c += Math.sin(kTh[(y + 1) * KL + x] - kTh[i]);
          kNt[i] = kTh[i] + (kOm[i] + cfg.K * c) * dt + gaussianRng(kRng) * sq;
        }
      }
      const tmp = kTh; kTh = kNt; kNt = tmp;
    }
  }

  let activeKey = 'critical_torus';
  let tStep = 0;

  function computeMetrics(key, updateGrid) {
    const cfg = REGIMES[key];
    const pts3 = [];
    const M = 140;
    const cloudRng = mulberry32(1337);

    if (key === 'shuffled_control') {
      for (let i = 0; i < M; i++) {
        pts3.push([
          (cloudRng() * 2 - 1) * 0.9,
          (cloudRng() * 2 - 1) * 0.9,
          (cloudRng() * 2 - 1) * 0.9,
        ]);
      }
      pts3.push([...pts3[0]]);
    } else if (key === 'limit_cycle') {
      for (let i = 0; i <= M; i++) {
        const s = (i / M) * Math.PI * 2;
        const u = cfg.w1 * s + cfg.noise * Math.sin(7 * s + tStep * 0.04);
        pts3.push([Math.cos(u), Math.sin(u), 0]);
      }
    } else {
      for (let i = 0; i <= M; i++) {
        const s = (i / M) * Math.PI * 2;
        const u = cfg.w1 * s + cfg.noise * Math.sin(7 * s + tStep * 0.04);
        const v = cfg.w2 * s + cfg.noise * Math.cos(11 * s - tStep * 0.03);
        const cr = cfg.Rm + cfg.rm * Math.cos(v);
        pts3.push([
          cr * Math.cos(u),
          cr * Math.sin(u),
          cfg.rm * Math.sin(v) * cfg.zScale,
        ]);
      }
    }

    // 1. Path length & diameter directly from pts3
    let pathLen = 0;
    for (let i = 0; i < M; i++) {
      pathLen += Math.hypot(
        pts3[i + 1][0] - pts3[i][0],
        pts3[i + 1][1] - pts3[i][1],
        pts3[i + 1][2] - pts3[i][2]
      );
    }
    let diam = 0;
    for (let i = 0; i < M; i++) {
      for (let j = i + 1; j < M; j++) {
        const d = Math.hypot(
          pts3[j][0] - pts3[i][0],
          pts3[j][1] - pts3[i][1],
          pts3[j][2] - pts3[i][2]
        );
        if (d > diam) diam = d;
      }
    }
    diam = Math.max(1e-3, diam);

    // 2. Sequential vs time-shuffled step persistence (C1)
    const stepOrd = pathLen / M;
    const perm = Array.from({ length: M }, (_, i) => i);
    const shufRng = mulberry32(9001);
    for (let i = M - 1; i > 0; i--) {
      const j = Math.floor(shufRng() * (i + 1));
      const tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp;
    }
    let shufLen = 0;
    for (let i = 0; i < M; i++) {
      const a = pts3[perm[i]];
      const b = pts3[perm[(i + 1) % M]];
      shufLen += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    }
    const stepShuf = shufLen / M;
    const contRatio = stepShuf / Math.max(1e-6, stepOrd);

    // 3. Unwrapped toroidal & poloidal windings directly from pts3 (C2)
    let rRing = 0;
    const rXY = new Float64Array(M + 1);
    for (let i = 0; i <= M; i++) {
      rXY[i] = Math.hypot(pts3[i][0], pts3[i][1]);
      rRing += rXY[i];
    }
    rRing /= (M + 1);

    let tubeVar = 0;
    for (let i = 0; i < M; i++) {
      const dr = rXY[i] - rRing;
      const dz = pts3[i][2];
      tubeVar += dr * dr + dz * dz;
    }
    const tubeSpread = Math.sqrt(tubeVar / M);

    let sumPhi = 0;
    let sumPsi = 0;
    let prevPhi = Math.atan2(pts3[0][1], pts3[0][0]);
    let prevPsi = Math.atan2(pts3[0][2], rXY[0] - rRing);
    for (let i = 1; i <= M; i++) {
      const phi = Math.atan2(pts3[i][1], pts3[i][0]);
      const psi = Math.atan2(pts3[i][2], rXY[i] - rRing);
      sumPhi += wrapPi(phi - prevPhi);
      sumPsi += wrapPi(psi - prevPsi);
      prevPhi = phi;
      prevPsi = psi;
    }
    const w1Meas = Math.abs(sumPhi) / (2 * Math.PI);
    const w2Meas = Math.abs(sumPsi) / (2 * Math.PI);

    const h1Score = contRatio;
    const c1 = h1Score > 2.0;
    const c2 = c1 && w1Meas > 0.7 && w2Meas > 0.7 && tubeSpread > 0.08;

    // 4. Discrete Rodrigues Bishop parallel transport along pts3 (C3 & I(gamma))
    const tangents = [];
    for (let i = 0; i < M; i++) {
      const d = [
        pts3[i + 1][0] - pts3[i][0],
        pts3[i + 1][1] - pts3[i][1],
        pts3[i + 1][2] - pts3[i][2],
      ];
      tangents.push(normV(d));
    }
    const t0 = tangents[0];
    const refAxis = Math.abs(t0[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u0 = normV(cross(t0, refAxis));
    const w0 = normV(cross(t0, u0));
    let u = u0;
    for (let i = 0; i < M - 1; i++) {
      u = transportStep(u, tangents[i], tangents[i + 1]);
    }
    u = transportStep(u, tangents[M - 1], t0);
    const holAngleRaw = Math.abs(Math.atan2(dot(u, w0), dot(u, u0)));
    const holAngle = holAngleRaw;
    const holDefect = Math.sqrt(2 * (1 - Math.cos(holAngle)));
    const Igamma = (1 - Math.cos(holAngle)) * (pathLen / diam);
    const c3 = holDefect > 0.25;

    // 5. Live 8x8 Kuramoto lattice PAS (C4)
    const latMetrics = coherenceMetrics(kTh, KL);
    if (updateGrid) pasEma = 0.9 * pasEma + 0.1 * (1 - latMetrics.rho);
    const pas = pasEma;
    const c4 = pas >= 0.60 && pas <= 0.90;

    return {
      pts3,
      h1Score,
      w1Meas,
      w2Meas,
      tubeSpread,
      holAngle,
      holDefect,
      pas,
      Igamma,
      diam,
      pathLen,
      c1,
      c2,
      c3,
      c4,
    };
  }

  function updatePanel(m) {
    const rows = [
      ['C1 proxy · Order', m.c1, `Shuffled / original length = ${m.h1Score.toFixed(2)} (cutoff > 2)`],
      ['C2 proxy · Turns', m.c2, `Around hole ${m.w1Meas.toFixed(1)}, around tube ${m.w2Meas.toFixed(1)} · spread ${m.tubeSpread.toFixed(2)}`],
      ['C3 proxy · Twist', m.c3, `Defect ${m.holDefect.toFixed(3)} (turn ${m.holAngle.toFixed(3)} rad)`],
      ['C4 · Separate grid', m.c4, `Smoothed PAS = ${m.pas.toFixed(3)} (range 0.60 to 0.90)`],
    ];
    if (critBody) {
      critBody.innerHTML = rows.map(([name, ok, note]) => `
        <tr>
          <td style="font-family:var(--font-mono);font-weight:700;color:${ok ? 'var(--status-proven)' : 'var(--status-falsified)'};">${ok ? '✓' : '✗'}</td>
          <td><strong>${name}</strong></td>
          <td>${note}</td>
        </tr>
      `).join('');
    }
    if (verdictAnswer) {
      const count = [m.c1, m.c2, m.c3].filter(Boolean).length;
      verdictAnswer.textContent = `${count} of 3 path checks above cutoff. The independent grid is ${m.c4 ? 'inside' : 'outside'} its chosen range.`;
    }
    if (iotaFill) iotaFill.style.width = `${Math.min(100, m.Igamma * 100).toFixed(1)}%`;
    if (iotaVal) iotaVal.textContent = `𝓘(γ) = ${m.Igamma.toFixed(3)} (threshold 𝓘_crit = ${IOTA_CRIT} · L = ${m.pathLen.toFixed(1)} · diam = ${m.diam.toFixed(2)})`;
  }

  function selectRegime(key) {
    activeKey = key;
    tStep = 0;
    document.querySelectorAll('#sys-row button[data-sys]').forEach((b) => {
      b.classList.toggle('primary', b.dataset.sys === key);
      b.setAttribute('aria-pressed', String(b.dataset.sys === key));
    });
    draw(false);
  }

  document.querySelectorAll('#sys-row button[data-sys]').forEach((b) => {
    b.addEventListener('click', () => selectRegime(b.dataset.sys));
  });

  function draw(advance = true) {
    if (advance && paused) return;
    if (advance) {
      tStep += 1;
      stepLattice(fixedGrid, 2);
    }
    const m = computeMetrics(activeKey, advance);
    if (!advance || tStep % 12 === 0) updatePanel(m);

    const obs = obsColors();
    drawObservatoryBackdrop(ctx, W, H, { cx: 195, cy: 160 });

    // Left: 3D projection of trajectory
    const cx = 195;
    const cy = 160;
    const scl = 64;
    const yaw = tStep * 0.01;
    const tilt = 0.85;

    drawGlassPanel(ctx, 18, 18, 354, 274, { radius: 10, accentColor: obs.borderGlow });
    ctx.fillStyle = obs.textSoft;
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(REGIMES[activeKey].label, 28, 38);

    ctx.save();
    if (obs.dark) ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = obs.gold;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    m.pts3.forEach((p, idx) => {
      const x1 = p[0] * Math.cos(yaw) - p[1] * Math.sin(yaw);
      const y1 = p[0] * Math.sin(yaw) + p[1] * Math.cos(yaw);
      const z2 = y1 * Math.sin(tilt) + p[2] * Math.cos(tilt);
      const sx = cx + x1 * scl;
      const sy = cy - z2 * scl;
      if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    ctx.restore();

    // Right: 4-criterion meter bars
    const rx = 398;
    const rw = 258;
    drawGlassPanel(ctx, rx, 18, rw, 274, { radius: 10 });
    ctx.fillStyle = obs.textSoft;
    ctx.font = '600 11.5px "SF Mono", monospace';
    ctx.fillText('ILLUSTRATIVE CHECKS', rx + 14, 42);

    const bars = [
      ['C1 Order', Math.min(1, m.h1Score / 4.0), m.c1],
      ['C2 Windings', Math.min(1, m.w1Meas, m.w2Meas), m.c2],
      ['C3 ‖Hol−I‖', Math.min(1, m.holDefect), m.c3],
      ['C4 Grid PAS', m.pas, m.c4],
      ['𝓘(γ) index', Math.min(1, m.Igamma), m.Igamma > IOTA_CRIT],
    ];
    bars.forEach(([lbl, val, ok], idx) => {
      const by = 68 + idx * 42;
      ctx.fillStyle = obs.textSoft;
      ctx.font = '11px "SF Mono", monospace';
      ctx.fillText(lbl, rx + 14, by);
      ctx.fillStyle = obs.dark ? 'rgba(5, 6, 11, 0.7)' : palette.bgSoft;
      ctx.fillRect(rx + 14, by + 6, rw - 28, 12);
      ctx.fillStyle = ok ? obs.emerald : obs.crimson;
      ctx.fillRect(rx + 14, by + 6, Math.max(0.02, val) * (rw - 28), 12);
    });
  }

  coupling.addEventListener('input', () => {
    fixedGrid.K = Number(coupling.value);
    document.getElementById('crit-k-val').textContent = fixedGrid.K.toFixed(2);
    initLattice(fixedGrid);
    draw(false);
  });
  document.getElementById('crit-pause').addEventListener('click', e => {
    paused = !paused;
    e.currentTarget.textContent = paused ? 'Resume' : 'Pause';
    draw(false);
  });
  initLattice(fixedGrid);
  selectRegime('critical_torus');
  runWhenVisible(canvas, () => draw());
})();

// =========================================================================
// FIGURE 2: CRT Tangent vs Radial Correlation Interactive
// =========================================================================
(() => {
  const canvas = document.getElementById('canvas-bl');
  if (!canvas) return;
  const W = 680;
  const H = 340;
  const ctx = setupHiDPICanvas(canvas, W, H);
  const readout = document.getElementById('bl-readout');

  const M = 120;
  const theta0 = 1.45;
  const base = [];
  for (let i = 0; i < M; i++) {
    const t = (i / M) * Math.PI * 2;
    base.push([
      Math.sin(2 * t) * 0.7 + Math.sin(3 * t) * 0.2,
      Math.sin(3 * t + 0.7) * 0.6 + Math.cos(t) * 0.25,
    ]);
  }
  const dir = base.map((p) => {
    const r = Math.hypot(p[0], p[1]) || 1;
    return [p[0] / r, p[1] / r];
  });
  const rotV = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];
  const bT = (i) => 1 + 0.2 * Math.sin(i * 0.55 + 1.1);
  const bE = (i) => 1 + 0.2 * Math.sin(i * 0.43 + 2.6);
  const text = dir.map((p, i) => [p[0] * bT(i) + Math.sin(i * 1.7) * 0.015, p[1] * bT(i) + Math.cos(i * 1.3) * 0.015]);
  const eegRaw = dir.map((p, i) => {
    const r = rotV(p, theta0);
    return [r[0] * bE(i) + Math.sin(i * 2.3) * 0.015, r[1] * bE(i) + Math.cos(i * 1.9) * 0.015];
  });

  let applied = 0;
  let target = 0;
  let animating = false;
  let mode = 'tangent';

  document.getElementById('bl-align')?.addEventListener('click', () => {
    target = -theta0;
    applied += (target - applied) * 0.25;
    animating = true;
    draw();
  });
  document.getElementById('bl-reset')?.addEventListener('click', () => {
    applied = 0;
    target = 0;
    animating = false;
    draw();
  });
  const tgl = document.getElementById('bl-toggle');
  tgl?.addEventListener('click', () => {
    mode = mode === 'tangent' ? 'radial' : 'tangent';
    tgl.textContent = mode === 'radial' ? 'Compare tangents' : 'Compare radii';
    draw();
  });

  function tangentCorr(a, b) {
    let dot = 0;
    let na = 0;
    let nb = 0;
    // Project each step onto the local tangent of the unit circle.
    const tangent = (points, i) => {
      const [x, y] = points[i - 1];
      const r = Math.hypot(x, y) || 1;
      const [tx, ty] = [-y / r, x / r];
      const speed = (points[i][0] * tx + points[i][1] * ty) / r;
      return [tx * speed, ty * speed];
    };
    for (let i = 1; i < Math.min(a.length, b.length); i++) {
      const [vax, vay] = tangent(a, i);
      const [vbx, vby] = tangent(b, i);
      dot += vax * vbx + vay * vby;
      na += vax * vax + vay * vay;
      nb += vbx * vbx + vby * vby;
    }
    return dot / Math.sqrt(na * nb + 1e-9);
  }

  function corr(a, b) {
    const n = Math.min(a.length, b.length);
    let ma = 0;
    let mb = 0;
    for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
    ma /= n; mb /= n;
    let cab = 0;
    let va = 0;
    let vb = 0;
    for (let i = 0; i < n; i++) {
      const da = a[i] - ma;
      const db = b[i] - mb;
      cab += da * db;
      va += da * da;
      vb += db * db;
    }
    return cab / Math.sqrt(va * vb + 1e-9);
  }

  function draw() {
    if (animating) {
      applied += (target - applied) * 0.08;
      if (Math.abs(target - applied) < 0.004) { applied = target; animating = false; }
    }
    const obs = obsColors();
    const eeg = eegRaw.map((p) => rotV(p, applied));
    drawObservatoryBackdrop(ctx, W, H, { cx: 240, cy: 175 });

    const cx = 240;
    const cy = 175;
    const scl = 110;
    const drawTraj = (tr, color) => {
      ctx.save();
      if (obs.dark) ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      tr.forEach((p, i) => {
        const x = cx + p[0] * scl;
        const y = cy - p[1] * scl;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.restore();
    };
    drawTraj(text, obs.cyan);
    drawTraj(eeg, obs.gold);

    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('Two synthetic paths · gold starts rotated', 22, 26);

    const c = mode === 'tangent'
      ? tangentCorr(text, eeg)
      : corr(text.map((p) => Math.hypot(p[0], p[1])), eeg.map((p) => Math.hypot(p[0], p[1])));

    const mx = 500;
    const my = 60;
    const mw = 148;
    const mh = 200;
    drawGlassPanel(ctx, mx, my, mw, mh, { radius: 10 });
    const frac = (c + 1) / 2;
    ctx.fillStyle = mode === 'tangent'
      ? (obs.dark ? 'rgba(77, 224, 157, 0.24)' : 'rgba(94,168,122,0.28)')
      : (obs.dark ? 'rgba(255, 107, 122, 0.24)' : 'rgba(209,122,151,0.28)');
    ctx.fillRect(mx, my + mh - frac * mh, mw, frac * mh);
    ctx.strokeStyle = obs.grid;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(mx, my + mh / 2); ctx.lineTo(mx + mw, my + mh / 2); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = mode === 'tangent' ? obs.emerald : obs.crimson;
    ctx.font = '600 22px "SF Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(c.toFixed(2), mx + mw / 2, my + mh / 2 - 8);
    ctx.fillStyle = obs.textFaint;
    ctx.font = 'italic 11px Georgia, serif';
    ctx.fillText(mode === 'tangent' ? 'Tangent cosine' : 'Radial correlation', mx + mw / 2, my + mh / 2 + 16);

    if (readout) {
      readout.textContent = mode === 'radial'
        ? `Radial correlation = ${c.toFixed(2)} · rotation preserves distance from the center`
        : `Tangent cosine = ${c.toFixed(2)} · a perfect match scores 1`;
    }
  }

  draw();
  runWhenVisible(canvas, draw);
})();

// =========================================================================
// Hydrate GoC Honest Negative Ledger from living_mind_alpha.json
// =========================================================================
(async () => {
  const root = (typeof window !== 'undefined' && window.__COH_ROOT__) || '.';
  try {
    const res = await fetch(`${root}/data/living_mind_alpha.json`);
    if (!res.ok) return;
    const d = await res.json();
    const goc = d.goc_honest;
    if (!goc) return;

    const gpt2Body = document.getElementById('goc-gpt2-tbody');
    if (gpt2Body && goc.gpt2_battery_v3) {
      const g = goc.gpt2_battery_v3;
      const c1g = g.c1_prime.gpt2;
      const c1t = g.c1_prime.gpt2_shuffled;
      const c5 = g.c5_self_model;
      const c3p = g.c3_prime;
      const rows = [
        ['C1′ (GPT-2 small, static dK/dt = 0)', `${c1g.subsamples_exceeding_p95} subsamples, ratio ${c1g.ratio_mean} (twin ${c1t.subsamples_exceeding_p95}, ${c1t.ratio_mean}; 0/5 is the Gaussian ruler gate)`, 'preliminary', `${c1g.verdict} (marginal twin, not clean separation)`],
        ['C1′ (GPT-2 scrambled twin control)', `${c1t.subsamples_exceeding_p95} subsamples, ratio ${c1t.ratio_mean} (marginal pass; S1 not clean discrimination)`, 'preliminary', c1t.verdict],
        ['C1′ (Sleep Torus positive control)', `${g.c1_prime.torus_sleep.subsamples_exceeding_p95} subsamples, ratio ${g.c1_prime.torus_sleep.ratio_mean}`, 'measured', g.c1_prime.torus_sleep.verdict],
        ['S2 / C3′ (v0.3, archived JSON status)', c3p ? `${c3p.status}: ${c3p.reason || 'instrument did not pass development ruler'}` : 'No C3′ status field in living_mind_alpha.json', 'preliminary', c3p?.status || 'NOT_RUN'],
        ['S2 / C3″ (v0.4 cured curvature, GPT-2 small; transcribed from archived GoC doc — no version-stamped field in living_mind_alpha.json)', 'head_L11 K=-0.011, rho=-0.021 (FAIL); layer-11 dim 3.5 > 2D-tangent horizon; v0.5 not rerun (horizon hypothesis, not confirmed negative)', 'preliminary', 'FAIL (horizon caveat)'],
        ['C5a Self-Model (GPT-2 small)', `GPT-2 ΔR² = ${c5.c5a_gpt2_delta_r2} (<strong>below 0.01 minimum</strong>) vs scrambled ${c5.c5a_gpt2_shuffled_delta_r2}; medium secondary ΔR² = ${c5.c5a_gpt2_medium_secondary_delta_r2} passes the 0.01 minimum but remains a secondary check, not a self-model confirmation`, 'falsified', c5.c5a_verdict],
        ['C5b Steering (GPT-2 small & medium)', 'Steering null (the C5a medium secondary ΔR² = 0.0331 passes 0.01 but remains secondary; it is reported on the C5a row, not C5b)', 'falsified', c5.c5b_verdict],
      ];
      gpt2Body.innerHTML = rows.map(([crit, detail, cls, verdict]) => `
        <tr>
          <td><strong>${crit}</strong></td>
          <td>${detail}</td>
          <td><span class="status-pill ${cls}">${verdict}</span></td>
        </tr>
      `).join('');
    }

    const pyBody = document.getElementById('goc-pythia-tbody');
    if (pyBody && goc.pythia410m_armB) {
      const py = goc.pythia410m_armB;
      const own = Object.entries(py.holm_7axis?.own_twin || {});
      pyBody.innerHTML = own.map(([axis, stats]) => `
        <tr>
          <td><code>${axis}</code></td>
          <td><code>${stats.raw_p.toExponential(2)}</code></td>
          <td><code>${stats.p_holm.toFixed(4)}</code></td>
          <td><span class="status-pill ${stats.survives_holm_05 ? 'measured' : 'preliminary'}">${stats.survives_holm_05 ? 'SURVIVES' : 'not sig.'}</span></td>
        </tr>
      `).join('');
      const summary = document.getElementById('goc-pythia-summary');
      if (summary) {
        const nSurv = own.filter(([, stats]) => stats.survives_holm_05).length;
        summary.textContent = `${nSurv}/${own.length} own-twin axes survive Holm correction. Pre-data live_only normalization remains underdetermined: only loop_area selects plateau (tau=1.098; onset x0=2.107/step128 with 0 left/8 right); winding ramp; index undetermined; raw per-checkpoint values absent.`;
      }
      const bugNote = document.getElementById('goc-c3pp-bug');
      if (bugNote && py.c3pp_bug_struck) {
        bugNote.textContent = `${py.c3pp_bug_struck.status}: ${py.c3pp_bug_struck.bug_description}`;
      }
    }

    const qwenEl = document.getElementById('goc-qwen-slopes');
    if (qwenEl && goc.armC_qwen_live_slopes) {
      const q = goc.armC_qwen_live_slopes;
      qwenEl.textContent = `Arm C Qwen2.5 slopes: χ_live ρ=${q.chi_live.rho} (p=${q.chi_live.p_exact_1sided}), χ_twin ρ=${q.chi_twin.rho}, topology_live ρ=${q.topology_live.rho}, topology_twin ρ=${q.topology_twin.rho} (non-significant / negative slope).`;
    }
  } catch (_) {}
})();
