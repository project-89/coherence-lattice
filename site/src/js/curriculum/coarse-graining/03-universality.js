import { setupHiDPICanvas, palette } from '../../common.js';
import '../glossary-terms.js';

import { L0, mkRng, squint, agreement, drawLattice, blob, runThermal, runVoting } from './spin-grid.js';

// ============================================================
// FIG A: two engines, one start
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-twins');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 460);
  const readout = document.getElementById('tw-readout');
  const rnd = mkRng(9);

  let start, A = [], B = [], lv = 0, ran = false;
  function reset() { start = blob(L0, rnd); A = [Int8Array.from(start)]; B = [Int8Array.from(start)]; lv = 0; ran = false; }
  reset();

  document.getElementById('tw-run').addEventListener('click', () => {
    A = [runThermal(start, L0, rnd)];
    B = [runVoting(start, L0, rnd)];
    lv = 0; ran = true;
    draw();
  });
  document.getElementById('tw-squint').addEventListener('click', () => {
    if (!ran || lv >= 2) return;
    A[lv + 1] = squint(A[lv], L0 >> lv);
    B[lv + 1] = squint(B[lv], L0 >> lv);
    lv++;
    draw();
  });
  document.getElementById('tw-reset').addEventListener('click', () => { reset(); draw(); });

  function draw() {
    ctx.clearRect(0, 0, 680, 460);
    const l = L0 >> lv;
    document.getElementById('tw-squint').disabled = !ran || lv >= 2;
    drawLattice(ctx, A[lv], l, 30, 26, 290);
    drawLattice(ctx, B[lv], l, 360, 26, 290);
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText('thermal engine', 175, 16);
    ctx.fillText('voting machine', 505, 16);
    const patch = 20, ps = 100 / patch;
    for (const [src, bx] of [[A[0], 30], [B[0], 360]]) {
      const ix = bx + 190, iy = 340;
      for (let y = 0; y < patch; y++) for (let x = 0; x < patch; x++) {
        ctx.fillStyle = src[40 + x + (52 + y) * L0] > 0 ? 'rgb(228, 196, 128)' : 'rgb(52, 46, 40)';
        ctx.fillRect(ix + x * ps, iy + y * ps, ps + 0.5, ps + 0.5);
      }
      ctx.strokeStyle = palette.textSoft; ctx.lineWidth = 1.5;
      ctx.strokeRect(ix, iy, 100, 100);
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
    ctx.fillText('magnifier: the engine’s microscopic fingerprint (always level 0)', 30, 452);
    if (ran) {
      const aA = agreement(A[lv], l), aB = agreement(B[lv], l);
      readout.textContent = `level ${lv} · a_A = ${aA.toFixed(3)} · a_B = ${aB.toFixed(3)} · |gap| = ${Math.abs(aA - aB).toFixed(3)}`;
    } else {
      readout.textContent = 'press Run the engines';
    }
  }
  draw();
  document.addEventListener('themechange', draw);
})();

// ============================================================
// FIG B: guess the engine
// ============================================================
(() => {
  const canvas = document.getElementById('canvas-guess');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const readout = document.getElementById('gs-readout');
  const rnd = mkRng(1717);

  let refA = null, refB = null;
  function makeRefs() {
    const st = blob(L0, rnd);
    refA = runThermal(st, L0, rnd);
    refB = runVoting(st, L0, rnd);
  }
  makeRefs();

  let mystery = null, truth = null, squinted = false, revealed = '';
  const score = { micro: [0, 0], coarse: [0, 0] };
  const roundRnd = mkRng(24601);
  function newRound() {
    const st = blob(L0, rnd);
    truth = roundRnd() < 0.5 ? 'thermal' : 'voting';
    squinted = roundRnd() < 0.5;
    let s = truth === 'thermal' ? runThermal(st, L0, rnd) : runVoting(st, L0, rnd);
    let l = L0;
    if (squinted) { s = squint(s, l); l >>= 1; s = squint(s, l); l >>= 1; }
    mystery = { s, l };
    revealed = '';
  }
  newRound();

  function guess(g) {
    if (revealed) return;
    const bucket = squinted ? score.coarse : score.micro;
    bucket[1]++;
    if (g === truth) bucket[0]++;
    revealed = `It was the ${truth === 'thermal' ? 'thermal engine' : 'voting machine'} — ${g === truth ? 'correct' : 'try another round'}`;
  }
  document.getElementById('gs-thermal').addEventListener('click', () => { guess('thermal'); draw(); });
  document.getElementById('gs-voting').addEventListener('click', () => { guess('voting'); draw(); });
  document.getElementById('gs-next').addEventListener('click', () => { newRound(); draw(); });

  function draw() {
    ctx.clearRect(0, 0, 680, 360);
    for (const id of ['gs-thermal', 'gs-voting']) document.getElementById(id).disabled = Boolean(revealed);
    drawLattice(ctx, mystery.s, mystery.l, 40, 40, 260);
    ctx.fillStyle = palette.textSoft; ctx.font = 'italic 13px serif'; ctx.textAlign = 'center';
    ctx.fillText(squinted ? 'mystery — after two squints' : 'mystery — under the microscope', 170, 28);
    const patch = 22, ps = 110 / patch;
    for (const [src, iy, lab] of [[refA, 60, 'thermal, up close'], [refB, 210, 'voting, up close']]) {
      for (let y = 0; y < patch; y++) for (let x = 0; x < patch; x++) {
        ctx.fillStyle = src[30 + x + (44 + y) * L0] > 0 ? 'rgb(228, 196, 128)' : 'rgb(52, 46, 40)';
        ctx.fillRect(430 + x * ps, iy + y * ps, ps + 0.5, ps + 0.5);
      }
      ctx.strokeStyle = palette.axis; ctx.strokeRect(430, iy, 110, 110);
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'left';
      ctx.fillText(lab, 552, iy + 60);
    }
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'center';
    ctx.fillText(revealed ? 'Result below' : 'Name the machine', 170, 330);
    readout.textContent = (revealed ? revealed + ' · ' : '') + `microscope: ${score.micro[0]}/${score.micro[1]} · squinted: ${score.coarse[0]}/${score.coarse[1]}`;
  }
  draw();
  document.addEventListener('themechange', draw);
})();
