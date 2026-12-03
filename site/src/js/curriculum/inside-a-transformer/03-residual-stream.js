import { setupHiDPICanvas, runWhenVisible, palette } from '../../common.js';

const BASE = [0.05, 0.30];
const CONTRIB = [
  { label: 'L1 attention', v: [0.30, 0.05], colorKey: 'blue' },
  { label: 'L2 MLP',       v: [0.10, 0.22], colorKey: 'green' },
  { label: 'L3 attention', v: [0.25, 0.18], colorKey: 'blue' },
  { label: 'L4 MLP',       v: [-0.05, 0.15], colorKey: 'green' },
  { label: 'L5 attention', v: [0.20, 0.10], colorKey: 'blue' },
];
const PROBE_WORDS = [
  ['cat',  0.66,  0.75], ['mat',  0.95, -0.20], ['the', -0.30,  0.90],
  ['dog',  0.95,  0.28], ['sat',  0.30, -0.95],
];
function nearestWord(x, y) {
  const L = Math.hypot(x, y) + 1e-9;
  let best = null, bestDot = -2;
  PROBE_WORDS.forEach(([w, wx, wy]) => {
    const d = (x * wx + y * wy) / (L * (Math.hypot(wx, wy) + 1e-9));
    if (d > bestDot) { bestDot = d; best = w; }
  });
  return { word: best, dot: bestDot };
}

// FIG 1: residual stream flow
(() => {
  const canvas = document.getElementById('canvas-stream');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 320);

  const LANES = [
    { y: 70,  label: '"the"', colorKey: 'burgundy', a0: 2.2 },
    { y: 155, label: '"cat"', colorKey: 'orange',   a0: 0.6 },
    { y: 240, label: '"sat"', colorKey: 'blue',     a0: -1.1 },
  ];
  const NL = 6, X0 = 130, X1 = 620;
  const colX = (i) => X0 + (i / (NL - 1)) * (X1 - X0);
  const NUDGE = LANES.map((_, l) => Array.from({ length: NL }, (_, i) =>
    0.55 * Math.sin(l * 2.1 + i * 1.7) * Math.cos(l * 0.9 + i * 0.6)));
  const ARCS = [[1, 1, 2], [1, 0, 2], [3, 2, 1], [4, 0, 1]];
  let t = 0;

  function stateAngle(l, upto) {
    let a = LANES[l].a0;
    for (let i = 0; i < NL; i++) {
      if (i + 1 <= upto) a += NUDGE[l][i];
      else if (i < upto) a += NUDGE[l][i] * (upto - i);
    }
    return a;
  }

  function draw() {
    t += 0.012;
    if (t > NL + 0.8) t = 0;
    const sweep = Math.min(t, NL - 1);

    ctx.clearRect(0, 0, 680, 320);

    for (let i = 0; i < NL; i++) {
      ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
      ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(colX(i), 30); ctx.lineTo(colX(i), 270); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'center';
      ctx.fillText('layer ' + (i + 1), colX(i), 290);
    }

    ARCS.forEach(([li, from, to]) => {
      if (sweep < li - 0.5) return;
      const x = colX(li);
      ctx.strokeStyle = palette.accent;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 18, LANES[from].y);
      ctx.quadraticCurveTo(x, (LANES[from].y + LANES[to].y) / 2, x, LANES[to].y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    LANES.forEach((lane, l) => {
      ctx.strokeStyle = palette.axis; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X0 - 60, lane.y); ctx.lineTo(X1 + 20, lane.y); ctx.stroke();
      ctx.fillStyle = palette.textSoft; ctx.font = 'italic 13px serif'; ctx.textAlign = 'right';
      ctx.fillText(lane.label, X0 - 70, lane.y + 4);

      const px = X0 + (sweep / (NL - 1)) * (X1 - X0);
      const ang = stateAngle(l, sweep);
      const laneColor = palette[lane.colorKey];
      ctx.fillStyle = palette.bgSoft;
      ctx.strokeStyle = laneColor; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, lane.y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = laneColor; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(px - Math.cos(ang) * 13, lane.y + Math.sin(ang) * 13);
      ctx.lineTo(px + Math.cos(ang) * 13, lane.y - Math.sin(ang) * 13);
      ctx.stroke();
      ctx.fillStyle = laneColor;
      ctx.beginPath(); ctx.arc(px + Math.cos(ang) * 13, lane.y - Math.sin(ang) * 13, 3.5, 0, Math.PI * 2); ctx.fill();
    });

    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 12px serif'; ctx.textAlign = 'left';
    ctx.fillText('each lane = residual stream running sum through the stack', 130, 26);
  }
  runWhenVisible(canvas, draw);
})();

// FIG 2: toggleable sum
(() => {
  const canvas = document.getElementById('canvas-sum');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 380);
  const readout = document.getElementById('sum-readout');
  const boxes = [1, 2, 3, 4, 5].map((i) => document.getElementById('sum-l' + i));
  const cx = 210, cy = 300, s = 210;

  function draw() {
    ctx.clearRect(0, 0, 680, 380);

    PROBE_WORDS.forEach(([w, x, y]) => {
      ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + x * s * 0.55, cy - y * s * 0.55); ctx.stroke();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'center';
      ctx.fillText(w, cx + x * s * 0.62, cy - y * s * 0.62 + 3);
    });

    let x = cx, y = cy;
    let nx = cx + BASE[0] * s, ny = cy - BASE[1] * s;
    ctx.strokeStyle = palette.textFaint; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
    ctx.fillStyle = palette.textFaint; ctx.font = 'italic 10px serif'; ctx.textAlign = 'left';
    ctx.fillText('"it" (stored)', nx + 6, ny + 4);
    x = nx; y = ny;

    let sx = BASE[0], sy = BASE[1];
    CONTRIB.forEach((c, i) => {
      if (!boxes[i].checked) return;
      nx = x + c.v[0] * s; ny = y - c.v[1] * s;
      ctx.strokeStyle = palette[c.colorKey]; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(nx, ny); ctx.stroke();
      const a = Math.atan2(y - ny, nx - x);
      ctx.fillStyle = palette[c.colorKey];
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx - Math.cos(a - 0.4) * 8, ny + Math.sin(a - 0.4) * 8);
      ctx.lineTo(nx - Math.cos(a + 0.4) * 8, ny + Math.sin(a + 0.4) * 8);
      ctx.fill();
      x = nx; y = ny;
      sx += c.v[0]; sy += c.v[1];
    });

    ctx.strokeStyle = palette.orange; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + sx * s, cy - sy * s); ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(cx + sx * s, cy - sy * s, 7, 0, Math.PI * 2); ctx.fill();

    const near = nearestWord(sx, sy);
    ctx.fillStyle = palette.textSoft; ctx.font = '13px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText('state = stored', 470, 90);
    let row = 0;
    CONTRIB.forEach((c, i) => {
      ctx.fillStyle = boxes[i].checked ? palette[c.colorKey] : palette.grid;
      ctx.fillText((boxes[i].checked ? ' + ' : ' · ') + c.label, 470, 114 + row * 22);
      row++;
    });
    ctx.fillStyle = palette.orange;
    ctx.fillText(`= [${sx.toFixed(2)}, ${sy.toFixed(2)}]`, 470, 114 + row * 22 + 8);
    ctx.fillStyle = palette.green; ctx.font = 'italic 12px serif';
    ctx.fillText(`reads as: near "${near.word}" (${near.dot.toFixed(2)})`, 470, 114 + row * 22 + 34);

    readout.textContent = `state = [${sx.toFixed(2)}, ${sy.toFixed(2)}] — reads as "${near.word}" (${near.dot.toFixed(2)})`;
  }
  runWhenVisible(canvas, draw);
})();

// FIG 3: depth probe
(() => {
  const canvas = document.getElementById('canvas-probe');
  if (!canvas) return;
  const ctx = setupHiDPICanvas(canvas, 680, 360);
  const readout = document.getElementById('probe-readout');
  const slider = document.getElementById('probe-d-slider');
  const dval = document.getElementById('probe-d-val');
  let depth = parseInt(slider.value, 10);
  slider.addEventListener('input', () => { depth = parseInt(slider.value, 10); dval.textContent = depth; });

  const cx = 230, cy = 190, s = 150;

  function stateAt(d) {
    let x = BASE[0], y = BASE[1];
    for (let i = 0; i < d; i++) { x += CONTRIB[i].v[0]; y += CONTRIB[i].v[1]; }
    return [x, y];
  }

  function draw() {
    ctx.clearRect(0, 0, 680, 360);

    PROBE_WORDS.forEach(([w, x, y]) => {
      ctx.strokeStyle = palette.grid; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + x * s * 0.8, cy - y * s * 0.8); ctx.stroke();
      ctx.fillStyle = palette.textFaint; ctx.font = 'italic 11px serif'; ctx.textAlign = 'center';
      ctx.fillText(w, cx + x * s * 0.9, cy - y * s * 0.9 + 4);
    });

    for (let d = 0; d <= 5; d++) {
      const [x, y] = stateAt(d);
      ctx.fillStyle = palette.textFaint;
      ctx.globalAlpha = d === depth ? 0 : 0.35;
      ctx.beginPath(); ctx.arc(cx + x * s * 0.55, cy - y * s * 0.55, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    const [x, y] = stateAt(depth);
    ctx.strokeStyle = palette.orange; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + x * s * 0.55, cy - y * s * 0.55); ctx.stroke();
    ctx.fillStyle = palette.orange;
    ctx.beginPath(); ctx.arc(cx + x * s * 0.55, cy - y * s * 0.55, 8, 0, Math.PI * 2); ctx.fill();

    const near = nearestWord(x, y);
    ctx.fillStyle = palette.textSoft; ctx.font = '14px "SF Mono", monospace'; ctx.textAlign = 'left';
    ctx.fillText(`probe @ layer ${depth}`, 480, 120);
    ctx.fillStyle = near.dot > 0.9 ? palette.green : palette.textSoft;
    ctx.fillText(`sees: "${near.word}"`, 480, 150);
    ctx.fillText(`agreement ${near.dot.toFixed(2)}`, 480, 176);

    readout.textContent = `depth ${depth} — reads: "${near.word}" (agreement ${near.dot.toFixed(2)})`;
  }
  runWhenVisible(canvas, draw);
})();
