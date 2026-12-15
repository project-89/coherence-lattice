import { setupHiDPICanvas, palette } from '../../common.js';
import '../glossary-terms.js';

import { L0, mkRng, squint, agreement, drawLattice, sample, profile } from './spin-grid.js';

function refColors() {
  return { cold: palette.green, crit: palette.purple, hot: palette.orange };
}

// Dashed traces are complete runs from the three grids shown above.
const reference = {};
function drawFlowChart(ctx, x0, y0, w, h, live, maxLevel, compare = false) {
  const COLORS = refColors();
  ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w, h);
  const X = (lv) => x0 + 24 + (lv / maxLevel) * (w - 44);
  const Y = (a) => y0 + h - ((a - 0.35) / 0.70) * h;
  ctx.setLineDash([3, 4]);
  for (const [val, lab] of [[1.0, 'order'], [0.5, 'coin-flip']]) {
    ctx.strokeStyle = palette.grid;
    ctx.beginPath(); ctx.moveTo(x0, Y(val)); ctx.lineTo(x0 + w, Y(val)); ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'left';
    ctx.fillText(lab, x0 + w / 2, Y(val) + (val === 1 ? -2 : 14));
  }
  if (compare) for (const key of ['cold', 'crit', 'hot']) {
    ctx.strokeStyle = COLORS[key]; ctx.globalAlpha = 0.4;
    ctx.beginPath();
    reference[key].slice(0, maxLevel + 1).forEach((a, i) => { i ? ctx.lineTo(X(i), Y(a)) : ctx.moveTo(X(i), Y(a)); });
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.setLineDash([]);
  for (const t of live) {
    const col = typeof t.color === 'function' ? t.color() : t.color;
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    ctx.beginPath();
    t.prof.forEach((a, i) => { i ? ctx.lineTo(X(i), Y(a)) : ctx.moveTo(X(i), Y(a)); });
    ctx.stroke();
    t.prof.forEach((a, i) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(X(i), Y(a), 3.5, 0, Math.PI * 2); ctx.fill();
    });
  }
  ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'center';
  for (let lv = 0; lv <= maxLevel; lv++) ctx.fillText(String(lv), X(lv), y0 + h + 12);
  ctx.fillText('squint level', x0 + w / 2, y0 + h + 24);
}

// ============================================================
// FIG A: three fates
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-fates');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 470);
  const readout = document.getElementById('ft-readout');
  const rnd = mkRng(31);
  const TEMPS = [['cold', 1.8], ['crit', 2.27], ['hot', 3.6]];
  let lv = 0, lattices = {}, profs = {};

  function prep() {
    lv = 0;
    for (const [key, T] of TEMPS) {
      const s = sample(T, rnd);
      reference[key] = profile(s, 2);
      lattices[key] = [s];
      profs[key] = [agreement(s, L0)];
    }
  }
  prep();

  document.getElementById('ft-squint').addEventListener('click', () => {
    if (lv >= 3) return;
    for (const [key] of TEMPS) {
      const s = squint(lattices[key][lv], L0 >> lv);
      lattices[key][lv + 1] = s;
      profs[key].push(agreement(s, L0 >> (lv + 1)));
    }
    lv++;
    draw();
  });
  document.getElementById('ft-reset').addEventListener('click', () => { prep(); draw(); });

  function draw() {
    document.getElementById('ft-squint').disabled = lv >= 3;
    const COLORS = refColors();
    ctx.clearRect(0, 0, 680, 470);
    const labels = { cold: 'cold (T=1.8)', crit: 'near the transition (T≈2.27)', hot: 'hot (T=3.6)' };
    TEMPS.forEach(([key], i) => {
      const x0 = 20 + i * 220;
      drawLattice(ctx, lattices[key][lv], L0 >> lv, x0, 22, 200);
      ctx.fillStyle = COLORS[key]; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
      ctx.fillText(labels[key], x0 + 100, 14);
    });
    drawFlowChart(ctx, 20, 260, 640, 160, TEMPS.map(([key]) => ({ color: () => refColors()[key], prof: profs[key] })), 3);
    readout.textContent = 'Level ' + lv + ' · ' + TEMPS.map(([key,T]) => 'T = ' + T + ' → ' + profs[key][lv].toFixed(3)).join(' · ');
  }
  draw();
  document.addEventListener('themechange', draw);
})();

// ============================================================
// FIG B: hunt the special temperature
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-hunt');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 330);
  const readout = document.getElementById('hunt-readout');
  const slider = document.getElementById('hunt-t-slider');
  const tval = document.getElementById('hunt-t-val');
  const rnd = mkRng(53);
  let T = parseFloat(slider.value);
  slider.addEventListener('input', () => {
    T = parseFloat(slider.value); tval.textContent = T.toFixed(2);
    trace = null;
    draw();
  });

  let trace = null;
  function run() {
    trace = { color: () => palette.blue, prof: profile(sample(T, rnd), 2) };
    draw();
  }
  document.getElementById('hunt-run').addEventListener('click', run);
  document.getElementById('ft-reset').addEventListener('click', draw);

  function draw() {
    ctx.clearRect(0, 0, 680, 330);
    drawFlowChart(ctx, 20, 20, 640, 260, trace ? [trace] : [], 2, true);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('Dashed lines from the three samples above · your run in blue', 340, 316);
    readout.textContent = trace
      ? 'T = ' + T.toFixed(2) + ' · agreement ' + trace.prof.map(v=>v.toFixed(3)).join(' → ')
      : 'Run a fresh sample at T = ' + T.toFixed(2) + '.';
  }
  draw();
  document.addEventListener('themechange', draw);
})();
