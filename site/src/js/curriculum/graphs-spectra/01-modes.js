import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices } from '../../common.js';
import '../glossary-terms.js';

import { spectrum, CLUSTER_EDGES, BRIDGE, POS12, motion, report, N12 } from './network.js';

const FREQ_SCALE = 260;

// ============================================================
// FIG A: spring chain
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-springs');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);
  const readout = document.getElementById('springs-readout');
  const n = 6;

  const MODES = [];
  for (let k = 0; k < n; k++) {
    const v = Array.from({ length: n }, (_, i) => Math.cos(k * Math.PI * (i + 0.5) / n));
    const norm = Math.sqrt(v.reduce((a, x) => a + x * x, 0));
    MODES.push({ lam: 2 - 2 * Math.cos(k * Math.PI / n), v: v.map(x => x / norm) });
  }

  const running = motion("springs-motion");
  let A;
  let x = new Float64Array(n), vel = new Float64Array(n);
  const GAMMA = 0.004;
  function pluck(shape) {
    x = Float64Array.from(shape);
    vel = new Float64Array(n);
    A = acc(x);
  }
  document.getElementById('pluck-end').addEventListener('click', () => pluck([1, 0, 0, 0, 0, 0]));
  document.getElementById('pluck-1').addEventListener('click', () => pluck([0, 1, 0, 0, 0, 0]));
  document.getElementById('pluck-shape').addEventListener('click', () => pluck(MODES[1].v.map(u => u * 1.6)));
  pluck([1, 0, 0, 0, 0, 0]);

  function acc(xx) {
    const a = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (i > 0) a[i] += xx[i - 1] - xx[i];
      if (i < n - 1) a[i] += xx[i + 1] - xx[i];
      a[i] -= GAMMA * vel[i];
    }
    return a;
  }
  function modeEnergies() {
    return MODES.map(m => {
      let a = 0, ad = 0;
      for (let i = 0; i < n; i++) { a += m.v[i] * x[i]; ad += m.v[i] * vel[i]; }
      return 0.5 * ad * ad + 0.5 * m.lam * a * a;
    });
  }

  const sound = makeSoundToggle(document.getElementById('springs-controls'), { label: 'hear the recipe' });
  const voices = makeVoices(sound, 5, { freq: 220 });


  function draw() {
    const dt = 0.05;
    for (let s = 0; running() && s < 4; s++) {
      for (let i = 0; i < n; i++) x[i] += vel[i] * dt + 0.5 * A[i] * dt * dt;
      const A2 = acc(x);
      for (let i = 0; i < n; i++) vel[i] += 0.5 * (A[i] + A2[i]) * dt;
      A = A2;
    }

    ctx.clearRect(0, 0, 680, 380);
    const x0 = 90, gap = 100, midY = 120, amp = 55;

    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.4;
    for (let i = 0; i < n - 1; i++) {
      const ax = x0 + i * gap, ay = midY - x[i] * amp;
      const bx = x0 + (i + 1) * gap, by = midY - x[i + 1] * amp;
      ctx.beginPath(); ctx.moveTo(ax, ay);
      const segs = 8;
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        ctx.lineTo(ax + (bx - ax) * t, ay + (by - ay) * t + (s % 2 ? -6 : 6));
      }
      ctx.lineTo(bx, by); ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = palette.orange;
      ctx.beginPath(); ctx.arc(x0 + i * gap, midY - x[i] * amp, 11, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = palette.grid; ctx.setLineDash([2, 4]);
    ctx.beginPath(); ctx.moveTo(x0 - 30, midY); ctx.lineTo(x0 + (n - 1) * gap + 30, midY); ctx.stroke();
    ctx.setLineDash([]);

    const E = modeEnergies();
    const mx0 = 90, mw = 88, mh = 90, my = 330;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left';
    ctx.fillText('the recipe — energy in each pattern (gentlest first)', mx0, my - mh - 14);
    const names = ['see-saw', 'S-curve', 'W-curve', 'zigzag', 'full flip'];
    for (let k = 1; k < n; k++) {
      const bx = mx0 + (k - 1) * (mw + 14);
      const h = Math.min(1, E[k] / 0.9) * mh;
      ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.fillRect(bx, my - mh, mw, mh); ctx.strokeRect(bx, my - mh, mw, mh);
      ctx.fillStyle = k === 1 ? palette.burgundy : palette.blue;
      if (h > 0.5) ctx.fillRect(bx, my - h, mw, h);
      ctx.fillStyle = palette.textFaint; ctx.font = '10px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(names[k - 1], bx + mw / 2, my + 13);
      ctx.fillText(E[k] < 1e-12 ? 'zero' : E[k] < 0.005 ? '<0.005' : E[k].toFixed(2), bx + mw / 2, my + 26);
      ctx.textAlign = 'left';
    }

    const tot = E.reduce((a, b, i) => (i > 0 ? a + b : a), 0);
    const active = E.filter((e, i) => i > 0 && e > 0.004).length;
    readout.textContent = (tot < 0.01 ? 'Nearly at rest' : active + (active === 1 ? ' pattern' : ' patterns') + ' above 0.004') +
      ' · S-curve energy ' + E[2].toFixed(3);

    for (let k = 1; k < n; k++) {
      voices.set(k - 1, FREQ_SCALE * Math.sqrt(MODES[k].lam), Math.min(1, E[k] / 0.5));
    }
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: 12-node network modes
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-modes');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);
  const readout = document.getElementById('modes-readout');
  const FULL_EDGES = CLUSTER_EDGES.concat([BRIDGE]);
  const MODES_FULL = spectrum(FULL_EDGES, N12, 5);
  let k = 1, t = 0;
  const running = motion('modes-motion');
  document.getElementById('mode-prev').addEventListener('click', () => { k = Math.max(0, k - 1); t = 0; });
  document.getElementById('mode-next').addEventListener('click', () => { k = Math.min(MODES_FULL.length - 1, k + 1); t = 0; });

  const sound = makeSoundToggle(document.getElementById('modes-controls'), { label: 'hear this mode' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  function draw() {
    const mode = MODES_FULL[k];
    document.getElementById('mode-prev').disabled = k === 0;
    document.getElementById('mode-next').disabled = k === MODES_FULL.length-1;
    if (running()) t += 0.075 * Math.sqrt(mode.lam);

    ctx.clearRect(0, 0, 680, 380);
    const disp = mode.lam < 1e-6 ? MODES_FULL[0].v.map(() => 0.55) : Array.from(mode.v);

    const cx = 340, cy = 170, s = 130;
    const px = (i) => cx + POS12[i][0] * s;
    const py = (i) => cy - POS12[i][1] * s - disp[i] * 54 * Math.cos(t);
    for (const [a, b] of FULL_EDGES) {
      const isBridge = (a === BRIDGE[0] && b === BRIDGE[1]);
      ctx.strokeStyle = isBridge ? palette.burgundy : palette.axis;
      ctx.lineWidth = isBridge ? 2.4 : 1.4;
      ctx.beginPath(); ctx.moveTo(px(a), py(a)); ctx.lineTo(px(b), py(b)); ctx.stroke();
    }
    for (let i = 0; i < N12; i++) {
      const d = disp[i] * Math.cos(t);
      ctx.fillStyle = disp[i] > 0.06 ? palette.blue : disp[i] < -0.06 ? palette.orange : palette.textFaint;
      ctx.beginPath(); ctx.arc(px(i), py(i), 9 + Math.abs(d) * 2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText(
      k === 0 ? 'mode 0 — uniform shift: no edge stretched, frequency zero'
      : k === 1 ? 'mode 1 — cluster vs cluster: the two groups move against each other'
      : `mode ${k} — higher modes can share a pitch`,
      340, 350);

    report(readout, `mode ${k} · λ = ${mode.lam.toFixed(3)}` + (k === 0 ? ' (free, silent)' : ` · pitch ${(FREQ_SCALE * Math.sqrt(mode.lam)).toFixed(0)} Hz`));
    voice.set(0, Math.max(1, FREQ_SCALE * Math.sqrt(mode.lam)), mode.lam < 1e-6 ? 0 : 0.9);
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG C: interactive graph editor
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-editor');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 420);
  const readout = document.getElementById('editor-readout');
  const n = 8;
  const POS = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a), Math.sin(a)];
  });
  const cx = 230, cy = 190, s = 130;
  const px = (i) => cx + POS[i][0] * s;
  const py0 = (i) => cy - POS[i][1] * s;

  const running = motion('editor-motion');
  let selected = -1, t = 0, lastPick = '';
  const nodeButtons = [...document.querySelectorAll('#ed-nodes button')];
  let edges = [];
  const key = (a, b) => a < b ? `${a}-${b}` : `${b}-${a}`;
  function setEdges(list) { selected = -1; lastPick = ''; edges = list.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]); recompute(); }
  function toggle(a, b) {
    const k = key(a, b);
    const idx = edges.findIndex(([x, y]) => key(x, y) === k);
    lastPick = (idx >= 0 ? 'Removed ' : 'Added ') + (a+1) + '–' + (b+1) + '. ';
    if (idx >= 0) edges.splice(idx, 1); else edges.push([Math.min(a, b), Math.max(a, b)]);
    recompute();
  }

  function components() {
    const comp = new Array(n).fill(-1);
    let c = 0;
    for (let i = 0; i < n; i++) {
      if (comp[i] >= 0) continue;
      const stack = [i]; comp[i] = c;
      while (stack.length) {
        const u = stack.pop();
        for (const [a, b] of edges) {
          const v = a === u ? b : b === u ? a : -1;
          if (v >= 0 && comp[v] < 0) { comp[v] = c; stack.push(v); }
        }
      }
      c++;
    }
    return { comp, count: c };
  }

  let modes = [], ncomp = 1, fied = null;
  function recompute() {
    modes = spectrum(edges, n, 4);
    const cc = components();
    t = 0;
    ncomp = cc.count;
    if (ncomp > 1) {
      fied = { lam: 0, v: Float64Array.from({ length: n }, (_, i) => (cc.comp[i] % 2 === 0 ? -1 : 1)) };
    } else {
      fied = modes[1];
    }
  }

  document.getElementById('ed-ring').addEventListener('click', () =>
    setEdges(Array.from({ length: n }, (_, i) => [i, (i + 1) % n])));
  document.getElementById('ed-path').addEventListener('click', () =>
    setEdges(Array.from({ length: n - 1 }, (_, i) => [i, i + 1])));
  document.getElementById('ed-clusters').addEventListener('click', () =>
    setEdges([[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[1,5]]));
  document.getElementById('ed-complete').addEventListener('click', () => {
    const all = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) all.push([i, j]);
    setEdges(all);
  });
  setEdges([[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[1,5]]);

  function choose(hit) {
    if (hit < 0 || hit === selected) selected = -1;
    else if (selected < 0) selected = hit;
    else { toggle(selected, hit); selected = -1; }
  }
  nodeButtons.forEach((btn,i)=>btn.addEventListener('click',()=>choose(i)));
  const py = i => py0(i) - fied.v[i] * 32 * Math.cos(t);
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (680 / rect.width);
    const my = (e.clientY - rect.top) * (420 / rect.height);
    let hit = -1;
    for (let i = 0; i < n; i++) {
      if (Math.hypot(mx - px(i), my - py(i)) < 22) { hit = i; break; }
    }
    choose(hit);
  });

  const sound = makeSoundToggle(document.getElementById('editor-controls'), { label: "hear your graph's chord" });
  const NV = 3;
  const voices = makeVoices(sound, NV, { freq: 220 });

  function draw() {
    if (running()) t += 0.075 * Math.sqrt(fied.lam);
    ctx.clearRect(0, 0, 680, 420);
    const disp = fied.v;
    nodeButtons.forEach((btn,i) => {
      if (btn.getAttribute('aria-pressed') !== String(i === selected))
        btn.setAttribute('aria-pressed', String(i === selected));
    });

    ctx.lineWidth = 1.4; ctx.strokeStyle = palette.axis;
    for (const [a, b] of edges) {
      ctx.beginPath(); ctx.moveTo(px(a), py(a)); ctx.lineTo(px(b), py(b)); ctx.stroke();
    }
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = disp[i] > 0.06 ? palette.blue : disp[i] < -0.06 ? palette.orange : palette.textFaint;
      ctx.beginPath(); ctx.arc(px(i), py(i), 13, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = palette.bg;
      ctx.fillText(String(i+1), px(i), py(i)+5);
      if (i === selected) {
        ctx.strokeStyle = palette.green; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(px(i), py(i), 16, 0, Math.PI * 2); ctx.stroke();
      }
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText(selected >= 0 ? 'now click a second node to toggle the edge' : 'click a node, then another, to toggle their edge', cx, 375);

    const bx0 = 470, bw = 44, bh = 90, by = 230;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('the chord', bx0, by - bh - 14);
    for (let m = 1; m <= NV; m++) {
      const lam = modes[m] ? modes[m].lam : 0;
      const h = Math.min(1, Math.sqrt(lam) / Math.sqrt(n)) * bh;
      const x = bx0 + (m - 1) * (bw + 14);
      ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.fillRect(x, by - bh, bw, bh); ctx.strokeRect(x, by - bh, bw, bh);
      ctx.fillStyle = m === 1 ? palette.burgundy : palette.blue;
      if (h > 0.5) ctx.fillRect(x, by - h, bw, h);
      ctx.fillStyle = palette.textFaint; ctx.font = '10px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(lam < 1e-4 ? 'silent' : `λ=${lam.toFixed(2)}`, x + bw / 2, by + 14);
      ctx.textAlign = 'left';
    }

    ctx.font = '600 14px "SF Mono", monospace';
    if (ncomp > 1) {
      ctx.fillStyle = palette.burgundy;
      ctx.fillText(`λ₂ = 0.000 — in ${ncomp} pieces`, 470, 290);
    } else {
      ctx.fillStyle = palette.green;
      ctx.fillText(`λ₂ = ${modes[1].lam.toFixed(3)}`, 470, 290);
    }

    report(readout, (selected >= 0 ? 'Selected node ' + (selected+1) + '. ' : lastPick) + (ncomp > 1 ? `λ₂ = 0.000 — the graph is in ${ncomp} pieces` : `λ₂ = ${modes[1].lam.toFixed(3)} · ${edges.length} edges`));

    for (let m = 1; m <= NV; m++) {
      const lam = modes[m] ? modes[m].lam : 0;
      voices.set(m - 1, Math.max(1, FREQ_SCALE * Math.sqrt(lam)), lam < 1e-4 ? 0 : 1);
    }
  }
  runWhenVisible(canvas, draw);
})();
