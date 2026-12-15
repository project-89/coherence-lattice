import { setupHiDPICanvas, palette } from '../../common.js';
import '../glossary-terms.js';

import { L0, mkRng, squint, agreement, drawLattice, sample, makeLattice, blob } from './spin-grid.js';

// ============================================================
// FIG A: squint the thermal lattice
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-squint');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 430);
  const readout = document.getElementById('sq-readout');
  const rnd = mkRng(1234);

  let levels = [], cur = 0;
  function brew() {
    levels = [sample(2, rnd)]; cur = 0;
  }
  brew();

  document.getElementById('sq-squint').addEventListener('click', () => {
    const s = levels[cur], l = L0 >> cur;
    if (l <= 8) return;
    levels[cur + 1] = squint(s, l);
    cur++;
    draw();
  });
  document.getElementById('sq-reset').addEventListener('click', () => { cur = 0; draw(); });
  document.getElementById('sq-new').addEventListener('click', () => { brew(); draw(); });

  function draw() {
    ctx.clearRect(0, 0, 680, 430);
    const l = L0 >> cur;
    document.getElementById('sq-squint').disabled = l <= 8;
    drawLattice(ctx, levels[cur], l, 148, 18, 384);
    const a = agreement(levels[cur], l);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText(cur === 0 ? 'the microscope view' : `after ${cur} squint${cur > 1 ? 's' : ''} — each cell was ${1 << cur}×${1 << cur} cells`, 340, 424);
    readout.textContent = `level ${cur} · ${l}×${l} · a = ${a.toFixed(3)}`;
  }
  draw();
  document.addEventListener('themechange', draw);
})();

// ============================================================
// FIG B: structure vs noise
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-svn');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 400);
  const readout = document.getElementById('svn-readout');
  const rnd = mkRng(77);

  let sLv = [], nLv = [], cur = 0;
  function reset() {
    sLv = [blob(L0, rnd)];
    nLv = [makeLattice(L0, rnd)];
    cur = 0;
  }
  reset();

  document.getElementById('svn-squint').addEventListener('click', () => {
    const l = L0 >> cur;
    if (l <= 16) return;
    sLv[cur + 1] = squint(sLv[cur], l);
    nLv[cur + 1] = squint(nLv[cur], l);
    cur++;
    draw();
  });
  document.getElementById('svn-reset').addEventListener('click', () => { reset(); draw(); });

  function draw() {
    ctx.clearRect(0, 0, 680, 400);
    const l = L0 >> cur;
    document.getElementById('svn-squint').disabled = l <= 16;
    drawLattice(ctx, sLv[cur], l, 30, 30, 290);
    drawLattice(ctx, nLv[cur], l, 360, 30, 290);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('broad patches', 175, 348);
    ctx.fillText('independent coin flips', 505, 348);
    const as = agreement(sLv[cur], l), an = agreement(nLv[cur], l);
    readout.innerHTML = `level ${cur} &middot; a<sub>structure</sub> = ${as.toFixed(3)} &middot; a<sub>noise</sub> = ${an.toFixed(3)}`;
  }
  draw();
  document.addEventListener('themechange', draw);
})();
