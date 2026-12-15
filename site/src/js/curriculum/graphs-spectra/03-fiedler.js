import { setupHiDPICanvas, runWhenVisible, palette, makeSoundToggle, makeVoices, lerpColor } from '../../common.js';
import '../glossary-terms.js';

const FREQ_SCALE = 260;

import { spectrum, CLUSTER_EDGES, BRIDGE, POS12, motion, report, N12 } from './network.js';

// ============================================================
// FIG A: Fiedler split painter
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-painter');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const readout = document.getElementById('painter-readout');

  function barbell() {
    const edges = [], pos = [];
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { edges.push([i, j]); edges.push([i + 5, j + 5]); }
    edges.push([0, 5]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      pos.push([-1.15 + Math.cos(a) * 0.5, Math.sin(a) * 0.5]);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI;
      pos.push([1.15 + Math.cos(a) * 0.5, Math.sin(a) * 0.5]);
    }
    return { edges, pos, n: 10, name: 'barbell' };
  }
  function ring() {
    const n = 12, edges = [], pos = [];
    for (let i = 0; i < n; i++) {
      edges.push([i, (i + 1) % n]);
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      pos.push([Math.cos(a) * 1.15, Math.sin(a) * 1.15]);
    }
    return { edges, pos, n, name: 'ring' };
  }
  function grid() {
    const edges = [], pos = [];
    const gi = (r, c) => r * 4 + c;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      pos[gi(r, c)] = [(c - 1.5) * 0.62, (1.5 - r) * 0.62];
      if (c < 3) edges.push([gi(r, c), gi(r, c + 1)]);
      if (r < 3) edges.push([gi(r, c), gi(r + 1, c)]);
    }
    return { edges, pos, n: 16, name: 'grid' };
  }

  let g, modes;
  function pick(maker) {
    g = maker();
    modes = spectrum(g.edges, g.n, 3);
    for (const key of ['barbell','ring','grid']) document.getElementById('pg-'+key).setAttribute('aria-pressed',String(g.name===key));
  }
  pick(barbell);
  document.getElementById('pg-barbell').addEventListener('click', () => pick(barbell));
  document.getElementById('pg-ring').addEventListener('click', () => pick(ring));
  document.getElementById('pg-grid').addEventListener('click', () => pick(grid));

  function draw() {
    ctx.clearRect(0, 0, 680, 400);
    const cx = 340, cy = 185, s = 128;
    const fied = modes[1];
    const peak = Math.max(...fied.v.map(Math.abs));
    const px = (i) => cx + g.pos[i][0] * s;
    const py = (i) => cy - g.pos[i][1] * s;
    for (const [a, b] of g.edges) {
      const crossing = fied.v[a]*fied.v[b] < -1e-12;
      ctx.strokeStyle = crossing ? palette.burgundy : palette.axis;
      ctx.lineWidth = crossing ? 2.6 : 1.3;
      ctx.beginPath(); ctx.moveTo(px(a), py(a)); ctx.lineTo(px(b), py(b)); ctx.stroke();
    }
    for (let i = 0; i < g.n; i++) {
      const v = fied.v[i];
      ctx.fillStyle = Math.abs(v) < 1e-9 ? palette.textFaint : v > 0
        ? lerpColor(palette.textFaint, palette.blue, 0.38 + 0.62 * Math.abs(v)/peak)
        : lerpColor(palette.textFaint, palette.orange, 0.38 + 0.62 * Math.abs(v)/peak);
      ctx.beginPath(); ctx.arc(px(i), py(i), 14, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign='center';
      ctx.fillStyle=palette.bg; ctx.font='600 18px sans-serif';
      ctx.fillText(Math.abs(v)<1e-9 ? '0' : v>0 ? '+' : '−',px(i),py(i)+6);
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('Highlighted edges join opposite signs', 340, 378);
    report(readout, g.name + ' · λ₂ = ' + fied.lam.toFixed(3) + (Math.abs(modes[2].lam-fied.lam)<1e-9 ? ' · several equally slow patterns' : ' · one slowest pattern up to sign'));
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG B: weaken bridge — λ₂(w) curve
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-weaken');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const readout = document.getElementById('weaken-readout');
  const slider = document.getElementById('wk-slider');
  const wval = document.getElementById('wk-val');

  const CURVE = [];
  for (let i = 0; i <= 40; i++) {
    const ww = i / 40;
    const s = spectrum(CLUSTER_EDGES.concat([[BRIDGE[0], BRIDGE[1], ww]]), N12, 2);
    CURVE.push({ w: ww, lam: s[1].lam });
  }
  const running = motion('weaken-motion');
  let w, modes;
  function update() {
    w = Number(slider.value);
    wval.textContent = w.toFixed(2);
    modes = spectrum(CLUSTER_EDGES.concat([[...BRIDGE,w]]), N12, 2);
    if (!w) modes[1].v = Float64Array.from({length:N12},(_,i)=>(i<6?1:-1)/Math.sqrt(N12));
  }
  slider.addEventListener('input', update);
  update();

  const sound = makeSoundToggle(document.getElementById('weaken-controls'), { label: 'Hear the bridge mode' });
  const voice = makeVoices(sound, 1, { freq: 220 });

  let t = 0;
  function draw() {
    const fied = modes[1];
    const peak = Math.max(...fied.v.map(Math.abs));
    if (running()) t += 0.075 * Math.sqrt(fied.lam);

    ctx.clearRect(0, 0, 680, 400);
    const cx = 200, cy = 160, s = 100;
    const px = (i) => cx + POS12[i][0] * s;
    const py = (i) => cy - POS12[i][1] * s - fied.v[i] * 26 * Math.cos(t);
    for (const [a, b] of CLUSTER_EDGES) {
      ctx.strokeStyle = palette.axis; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(px(a), py(a)); ctx.lineTo(px(b), py(b)); ctx.stroke();
    }
    ctx.save();
    ctx.strokeStyle = palette.burgundy; ctx.lineWidth = Math.max(0.5, w * 4);
    ctx.globalAlpha = w === 0 ? 0 : Math.max(0.25, w);
    ctx.beginPath(); ctx.moveTo(px(BRIDGE[0]), py(BRIDGE[0])); ctx.lineTo(px(BRIDGE[1]), py(BRIDGE[1])); ctx.stroke();
    ctx.restore();
    for (let i = 0; i < N12; i++) {
      const v = fied.v[i];
      ctx.fillStyle = v > 0.06 ? palette.blue : v < -0.06 ? palette.orange : palette.textFaint;
      ctx.beginPath(); ctx.arc(px(i), py(i), 9, 0, Math.PI * 2); ctx.fill();
    }

    const gx = 430, gy = 60, gw = 210, gh = 220;
    ctx.strokeStyle = palette.axis; ctx.lineWidth = 1; ctx.strokeRect(gx, gy, gw, gh);
    const lamMax = CURVE.at(-1).lam * 1.1;
    ctx.strokeStyle = palette.blue; ctx.lineWidth = 2;
    ctx.beginPath();
    CURVE.forEach((p, i) => {
      const X = gx + p.w * gw, Y = gy + gh - (p.lam / lamMax) * gh;
      i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
    });
    ctx.stroke();

    const lam = modes[1].lam;
    ctx.fillStyle = palette.burgundy;
    ctx.beginPath(); ctx.arc(gx + w * gw, gy + gh - (lam / lamMax) * gh, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
    ctx.fillText('bridge strength →', gx + gw / 2, gy + gh + 18);
    ctx.save(); ctx.translate(gx - 12, gy + gh / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('λ₂ · connectivity', 0, 0); ctx.restore();

    const sensitivity = (fied.v[BRIDGE[0]]-fied.v[BRIDGE[1]])**2;
    report(readout, w === 0 ? 'Two components · λ₂ = 0 · silent'
      : 'Connected · λ₂ = ' + lam.toFixed(4) + ' · ' + (FREQ_SCALE*Math.sqrt(lam)).toFixed(1) + ' Hz · slope ' + sensitivity.toFixed(3));

    voice.set(0, Math.max(1, FREQ_SCALE * Math.sqrt(lam)), lam < 1e-4 ? 0 : 0.9);
  }
  runWhenVisible(canvas, draw);
})();

// ============================================================
// FIG C: cut bridge — λ₂ collapses
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-bridge');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);
  const readout = document.getElementById('bridge-readout');
  const cutBtn = document.getElementById('bridge-cut');
  const FULL_EDGES = CLUSTER_EDGES.concat([BRIDGE]);
  const MODES_FULL = spectrum(FULL_EDGES, N12, 5);

  const running = motion('bridge-motion');
  let cut = false;
  let modes = MODES_FULL;
  cutBtn.addEventListener('click', () => {
    cut = !cut;
    t = 0;
    modes = cut ? spectrum(CLUSTER_EDGES, N12, 5) : MODES_FULL;
    if (cut) {
      modes[1] = { lam: 0, v: Float64Array.from({ length: N12 }, (_, i) => (i < 6 ? -1 : 1)) };
    }
    cutBtn.textContent = cut ? 'Restore the bridge' : 'Cut the bridge';
  });

  const sound = makeSoundToggle(document.getElementById('bridge-controls'), { label: "hear the graph's chord" });
  const NV = 4;
  const voices = makeVoices(sound, NV, { freq: 220 });

  let t = 0;
  function draw() {
    const fied = modes[1];
    const peak = Math.max(...fied.v.map(Math.abs));
    if (running()) t += 0.075 * Math.sqrt(fied.lam);

    ctx.clearRect(0, 0, 680, 380);
    const cx = 210, cy = 165, s = 105;
    const px = (i) => cx + POS12[i][0] * s;
    const py = (i) => cy - POS12[i][1] * s - fied.v[i] * 34 * Math.cos(t);
    const edges = cut ? CLUSTER_EDGES : FULL_EDGES;
    for (const [a, b] of edges) {
      const isBridge = (a === BRIDGE[0] && b === BRIDGE[1]);
      ctx.strokeStyle = isBridge ? palette.burgundy : palette.axis;
      ctx.lineWidth = isBridge ? 2.4 : 1.4;
      ctx.beginPath(); ctx.moveTo(px(a), py(a)); ctx.lineTo(px(b), py(b)); ctx.stroke();
    }
    if (cut) {
      ctx.strokeStyle = palette.burgundy; ctx.lineWidth = 1.2; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(px(BRIDGE[0]), py(BRIDGE[0])); ctx.lineTo(px(BRIDGE[1]), py(BRIDGE[1])); ctx.stroke();
      ctx.setLineDash([]);
    }
    for (let i = 0; i < N12; i++) {
      const d = fied.v[i] * Math.cos(t);
      ctx.fillStyle = fied.v[i] > 0.06 ? palette.blue : fied.v[i] < -0.06 ? palette.orange : palette.textFaint;
      ctx.beginPath(); ctx.arc(px(i), py(i), 9 + Math.abs(d) * 2, 0, Math.PI * 2); ctx.fill();
    }

    const by = 240, bw = 42, bh = 80;
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('Pitch of four modes', 434, by - bh - 16);
    for (let m = 1; m <= NV; m++) {
      const lam = modes[m].lam;
      const h = Math.min(1, Math.sqrt(lam) / 2.0) * bh;
      const x = 434 + (m - 1) * (bw + 14);
      ctx.fillStyle = palette.bgSoft; ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.fillRect(x, by - bh, bw, bh); ctx.strokeRect(x, by - bh, bw, bh);
      ctx.fillStyle = m === 1 ? palette.burgundy : palette.blue;
      if (h > 0.5) ctx.fillRect(x, by - h, bw, h);
      ctx.fillStyle = palette.textFaint; ctx.font = '10px "SF Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(lam < 1e-4 ? 'silent' : `${(FREQ_SCALE * Math.sqrt(lam)).toFixed(0)}Hz`, x + bw / 2, by + 14);
      ctx.fillText(`λ=${lam.toFixed(2)}`, x + bw / 2, by + 28);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = cut ? palette.burgundy : palette.green;
    ctx.font = '600 15px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(cut ? 'λ₂ = 0.000 — fallen apart' : `λ₂ = ${modes[1].lam.toFixed(3)} — connected`, 40, 340);

    report(readout, cut
      ? 'λ₂ = 0.000 — two independent groups'
      : `λ₂ = ${modes[1].lam.toFixed(3)} — one connected group`);

    for (let m = 1; m <= NV; m++) {
      const lam = modes[m].lam;
      voices.set(m - 1, Math.max(1, FREQ_SCALE * Math.sqrt(lam)), lam < 1e-4 ? 0 : 1);
    }
  }
  runWhenVisible(canvas, draw);
})();
