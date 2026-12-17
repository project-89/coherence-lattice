// Original vector plates for the programme. These are explanatory sketches,
// except for the counted lights, the proportional bar and the finite game.
import { letters, tables } from '../src/js/manifold-tables.js';

const repeat = (n, draw) => Array.from({length: n}, (_, i) => draw(i)).join('');
const dot = (x, y, r, color = 'currentColor') =>
  `<circle cx="${x}" cy="${y}" r="${r}" stroke="none" fill="${color}"/>`;
const path = (d, color = 'currentColor', width = 1) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}"/>`;
const text = (x, y, label, color = 'currentColor', size = 16) =>
  `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" stroke="none" text-anchor="middle">${label}</text>`;
const xy = (x, y, r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)].map(Math.round);
const circle = (i, n) => i * Math.PI * 2 / n;
const gold = 'var(--brass)', blue = 'var(--accent)', muted = 'var(--text-faint)', dim = 'var(--rule-strong)';
const frame = (view, body) =>
  `<svg viewBox="${view}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const wave = (x, y, n, h, phase = 0) => 'M' + repeat(n + 1, i => {
  const t = i / n;
  return [i + x, y + Math.round(h * Math.sin(16 * t + phase) * Math.sin(Math.PI * t) ** 2)].join(',') + ' ';
});

// Each chapter has an emblem. Use pure vector paths so the index is also
// a navigable, legible illustration in print and with scripting turned off.
export function emblem(id) {
  const orbit = (i, n, r = 31) => xy(50, 44, r, circle(i, n));
  let body;
  switch (id) {
    case 'language':
      body = `<circle cx="50" cy="44" r="30" stroke="${dim}"/>` +
        repeat(5, i => `<ellipse cx="50" cy="44" rx="30" ry="10" transform="rotate(${i * 36} 50 44)" opacity=".52"/>`) +
        repeat(15, i => dot(...orbit(i * 4, 17, 10 + i % 4 * 6), i % 3 ? 1.7 : 2.6, i % 3 ? gold : blue));
      break;
    case 'transfer':
      body = repeat(8, i => path(`M16 ${23 + i * 6} C45 ${23 + i * 6} 55 ${65 - i * 6} 84 ${65 - i * 6}`, i < 4 ? blue : gold) +
        dot(16, 23 + 6 * i, 2) + dot(84, 65 - 6 * i, 2.5, i < 4 ? blue : gold));
      break;
    case 'molecules':
      body = path('M' + repeat(6, i => orbit(i + .5, 6, 23) + ' ') + 'Z', gold, 1.6) +
        repeat(6, i => path('M' + orbit(i + .5, 6, 23) + 'L' + orbit(i + .5, 6, 36), muted) +
          dot(...orbit(i + .5, 6, 23), 4, blue) + dot(...orbit(i + .5, 6, 36), i === 0 ? 5 : 2.5));
      break;
    case 'motion':
      body = repeat(9, i => path(`M${18 + i} ${55 - 4 * i}L50 56L${82 - i} ${55 - 4 * i}`, i === 6 ? gold : dim, 1.4)) +
        dot(50,56,7,blue) + dot(24,31,5) + dot(76,31,5);
      break;
    case 'reading':
      body = repeat(7, i => path(wave(9, 27 + i * 6, 82, 12, i / 2), i === 3 ? gold : blue));
      break;
    case 'memory':
      body = repeat(4, i => `<circle cx="50" cy="44" r="${9 + i * 7}" stroke="${dim}"/>`) +
        repeat(12, i => path('M' + orbit(i, 12, 30) + 'Q50 44 ' + orbit(i + 3, 12, 30), i % 3 ? blue : gold) + dot(...orbit(i, 12, 30), 2));
      break;
    case 'clocks':
      body = repeat(24, i => path('M' + orbit(i, 24, i % 6 ? 28 : 24) + 'L' + orbit(i, 24, 31), muted)) +
        path('M50 44L33 31M50 44L67 31',blue,2) + path('M50 44V17',gold,2.5) +
        dot(50,44,4) + dot(33,31,3,blue) + dot(67,31,3,blue);
      break;
    case 'number':
      body = repeat(13, i => path('M' + orbit(i, 13) + 'L' + orbit(i * 2, 13), i % 2 ? gold : blue) +
        dot(...orbit(i, 13), 2.4));
      break;
    default: throw Error('Unknown investigation ' + id);
  }
  return frame('0 0 100 88', body);
}

function dotGrid({ total, hits, key }) {
  const columns = 80;
  const rows = Math.ceil(total / columns);
  const id = 'tokens-' + key;
  const tile = (name, color) =>
    `<pattern id="${id}-${name}" width="5" height="5" patternUnits="userSpaceOnUse">${dot(2.5,2.5,1.65,color)}</pattern>`;
  const fill = (count, name) =>
    `<path d="M0 0h400v${Math.floor(count/columns)*5}H0ZM0 ${Math.floor(count/columns)*5}h${count%columns*5}v5H0Z" fill="url(#${id}-${name})" stroke="none"/>`;
  return `<g transform="translate(20 ${(190 - rows*5)/2})">
    <defs>${tile('all',dim)}${tile('hit',gold)}</defs>${fill(total,'all')}${fill(hits,'hit')}</g>`;
}

function steering({ rate }) {
  const end = 40 + 360 * rate;
  return text(40,147,'0%',muted,14) + text(400,147,'100%',muted,14) +
    text(220, 43, 'How often did the answer follow?', muted, 17) +
    path('M40 100H400',dim,5) + repeat(11, i => path(`M${40+i*36} 111v7`, muted)) +
    path(`M40 100H${end}`,gold,5) + dot(end,100,8,gold) +
    `<circle cx="${end}" cy="100" r="14" stroke="${gold}" opacity=".5"/>`;
}

function atomPair(i) {
  const fragment = (cx, label, color) => {
    const position = j => xy(cx, 83, 33, circle(j,6));
    return path('M' + repeat(6, j => position(j) + ' ') + 'Z', muted, 2.2) +
      repeat(6, j => dot(...position(j),4,muted)) +
      path(`M${cx+33} 83h33`, color, 2.2) + dot(cx+77,83,17,color) +
      text(cx+77,89,label,'var(--bg)',17);
  };
  const label = [['Contains fluorine','Contains chlorine'], ['fluoro–','chloro–'], ['chloro–','fluoro–'], ['Structure A','Structure B']][i];
  return fragment(82,'F',blue) + fragment(290,'Cl',gold) +
    text(115,154,label[0],blue) + text(322,154,label[1],gold);
}

function bending(i) {
  const scale = i === 0 ? 14 : 28;
  const sketch = (x, distance, n) =>
    path(`M${x-distance} ${105 - distance * .55}L${x} 105L${x+distance} ${105 - distance * .55}`, muted, 2) +
    dot(x,105,9,blue) + dot(x-distance,105-distance*.55,6,gold) + dot(x+distance,105-distance*.55,6,gold) +
    text(x,156,['Shorter','Reference','Longer'][n],muted,16);
  return repeat(3, n => sketch(80 + 134*n, 38+(n-1)*scale, n)) +
    (i === 2 ? path('M20 31H420', gold, 1.6) + repeat(3,n=>dot(80+134*n,31,3,gold)) : '');
}

function vote(i) {
  return ['Pharmacy','Bookshop'].map((shop, row) => {
    const y = 60 + 76*row;
    const from = i ? (row ? blue : gold) : muted;
    return text(108, y + 6, i ? shop : 'Before?', from, 20) +
      path(`M177 ${y}h85m-8 -6l8 6-8 6`, dim, 2) +
      text(330,y+6,'Bakery',i ? muted : gold,20) +
      `<rect x="${i ? 44 : 276}" y="${y-21}" width="${i ? 128 : 108}" height="42" rx="21" stroke="${i ? from : gold}"/>`;
  }).join('');
}

function timing(i) {
  const x = i === 0 ? 210 : 394;
  return repeat(7, k => path(wave(20, 72 + 6*k, 180, 29,k*.55), k === 3 ? gold : blue)) +
    (i === 0 ? '' : repeat(7, k => path(wave(204, 72 + 6*k, 184, 12, k*.12), i === 1 ? gold : muted))) +
    path(`M${x} 40v96`, gold, 2) + dot(x,91,4,gold) +
    text(108,162,'Reading',muted) + text(296,162,i === 0 ? 'Test now' : 'Quiet interval',gold);
}

function clockReadings({ turns, error }) {
  // The axis is shared across all precision settings. A thin tick marks
  // zero, and the ends of each interval are closed (the boundary counts).
  const scale = 92_000;
  const toX = value => 220 + scale * value;
  const zero = toX(0);
  const lanes = turns.map((value, i) => {
    const x = toX(value), y = 57 + i * 66;
    const lo = toX(value - error), hi = toX(value + error);
    const colour = i ? blue : gold;
    return path(`M24 ${y}H416`, dim) +
      (error ? `<rect x="${lo}" y="${y-7}" width="${hi-lo}" height="14" fill="${colour}" fill-opacity=".28" stroke="${colour}"/>` : '') +
      dot(x,y,6,colour) + text(x,y-17,i ? 'Second copy' : 'First copy',colour,17);
  }).join('');
  return lanes + path(`M${zero} 24V143`, 'currentColor', 1.5) +
    text(220,169,'No turn','var(--text)',17) + text(62,169,'← Left',blue,17) + text(378,169,'Right →',gold,17);
}

export function sketch(id, choice, index) {
  const draw = {language: () => dotGrid(choice), transfer: () => steering(choice),
    molecules: () => atomPair(index), motion: () => bending(index),
    reading: () => vote(index), memory: () => timing(index), clocks: () => clockReadings(choice)};
  return frame('0 0 440 190', draw[id]());
}

export function squareGame() {
  const glyphs = tables.map((key, i) => {
    const ends = { A: [15,13], B: [55,13], C: [15,53], D: [55,53] };
    const edges = Object.entries(key).map(([a,b]) =>
      path(`M${ends[a]}L${ends[b]}`, muted, 1.5)).join('');
    const vertices = Object.entries(ends).map(([letter, [x, y]]) =>
      dot(x,y,7, key[letter] ? gold : blue) + text(x,y+3.5,letter,'var(--bg)',10)).join('');
    return `<span data-key="${i}">${frame('0 0 70 66',edges + vertices)}</span>`;
  });
  return `<div data-square-game>
    <div class="square-keys" aria-hidden="true">${glyphs.join('')}</div>
    <p class="key-legend">Each tile is one possible table. A gold letter squared gives the letter at the other end of its line. A blue letter’s square is absent.</p>
    <div data-static-table>Try A², B² and C². If all three are absent, only the all-blue table survives.</div>
    <div data-play-table hidden>
      <div class="square-asks">${letters.map(x => `<button type="button" data-ask="${x}" aria-label="Ask for ${x} squared">${x}²</button>`).join('')}</div>
      <div aria-live="polite" aria-atomic="true"><output></output><span data-replies></span></div>
      <div class="square-actions"><button type="button" data-restart>Try again</button><button type="button" data-next-table>New table →</button></div>
    </div>
  </div>`;
}
