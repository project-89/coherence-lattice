import { loadSentences, project } from './sentence-field.js';
import { getTheme, redrawOnTheme } from './common.js';

// A single pass through the saved poses. No token benchmark, quality score
// or model output is inferred from this three-dimensional illustration.
async function playCover(figure) {
  const canvas = figure.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const { hero, points_meta, meta } = await loadSentences();
  const { frames, edges } = hero;
  const topics = [...figure.querySelectorAll('[data-topic]')];
  const play = figure.querySelector('[data-sky-play]');
  const caption = figure.querySelector('[data-sky-caption]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const length = 11000;
  let elapsed = motion.matches ? length : 0;
  let topic = 0, playing = !motion.matches, visible = true, last, frame;

  function draw() {
    // Slow the first few steps, where most of the movement happens.
    const progress = elapsed / length;
    const t = progress * progress * (frames.length - 1);
    const a = frames[Math.floor(t)], b = frames[Math.ceil(t)], f = t % 1;
    const light = getTheme() === 'light';
    const gold = light ? '#a44e0a' : '#ffda88';
    const ice = light ? '#00636b' : '#80dce1';
    ctx.setTransform(canvas.width/480,0,0,canvas.height/480,0,0);
    ctx.clearRect(0,0,480,480);
    const points = a.pts.map((v, i) =>
      project(v.map((x,j) => x + f * (b.pts[i][j] - x)), .52 * (1 - progress)));
    const selected = i => points_meta.dom_ids[i] === topic;
    for (const focus of [false, true]) {
      ctx.beginPath();
      for (const [i, j] of edges) {
        if ((selected(i) || selected(j)) !== focus) continue;
        ctx.moveTo(points[i][0],points[i][1]);
        ctx.lineTo(points[j][0],points[j][1]);
      }
      ctx.strokeStyle = focus ? gold : ice;
      ctx.lineWidth = focus ? 1.1 : .85;
      ctx.globalAlpha = focus ? .44 : .22;
      ctx.stroke();
      points.forEach(([x,y,z], i) => {
        if (selected(i) !== focus) return;
        ctx.fillStyle = focus ? gold : ice;
        const radius = (focus ? 2.7 : 1.25) + 1.85*z;
        if (focus) {
          ctx.globalAlpha = .16;
          ctx.beginPath();
          ctx.arc(x,y,2.5*radius,0,2*Math.PI);
          ctx.fill();
        }
        ctx.globalAlpha = focus ? 1 : .32 + .64*z;
        ctx.beginPath();
        ctx.arc(x,y,radius,0,2*Math.PI);
        ctx.fill();
      });
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frame = null;
    if (last != null) elapsed = Math.min(length, elapsed + Math.min(80, now-last));
    last = now;
    draw();
    if (elapsed === length) playing = false;
    schedule();
  }
  function schedule() {
    const action = playing ? 'Pause' : elapsed === length ? 'Replay' : 'Play';
    if (play.textContent !== action) play.textContent = action;
    if (!visible || !playing || document.hidden) {
      if (frame != null) cancelAnimationFrame(frame);
      frame = last = null;
    } else if (frame == null) {
      frame = requestAnimationFrame(tick);
    }
  }
  play.addEventListener('click', () => {
    if (elapsed === length) elapsed = 0;
    playing = !playing;
    schedule();
  });
  for (const button of topics) button.addEventListener('click', () => {
    topic = Number(button.dataset.topic);
    for (const b of topics) b.setAttribute('aria-pressed', String(button === b));
    caption.textContent = 'Each light is a sentence. Gold marks ' + meta.topic_labels[topic].toLowerCase() + '.';
    draw();
  });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', () => {
    if (!motion.matches) return;
    playing = false;
    elapsed = length;
    draw();
    schedule();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  redrawOnTheme(draw);
  draw();
  figure.querySelector('[data-sky-poster]').remove();
  figure.querySelector('.sky-controls').hidden = false;
  schedule();
}

const figure = document.querySelector('.sentence-field');
if (figure) playCover(figure).catch(() => {
  // The on-page last frame and all paper links still work offline.
  figure.querySelector('[data-sky-caption]').textContent = 'Final recorded positions. Gold marks astronomy.';
});

const cards = [...document.querySelectorAll('.paper-showcase-card')];
const search = document.querySelector('#papers-search');
const chips = [...document.querySelectorAll('#papers-filters [data-category]')];
let category = 'all';
function filter() {
  const terms = search.value.trim().toLowerCase().split(/\s+/);
  const totals = new Map();
  let visible = 0;
  for (const card of cards) {
    const matches = terms.every(term => card.dataset.search.includes(term));
    const tag = card.dataset.category;
    if (matches) {
      for (const key of ['all', tag]) totals.set(key, (totals.get(key) || 0) + 1);
    }
    card.hidden = !matches || (category !== 'all' && tag !== category);
    if (!card.hidden) visible++;
  }
  for (const chip of chips) {
    const key = chip.dataset.category;
    chip.classList.toggle('active', key === category);
    chip.setAttribute('aria-pressed', String(key === category));
    chip.textContent = chip.dataset.label + ' (' + (totals.get(key) || 0) + ')';
  }
  document.querySelector('#papers-count').textContent = visible + (visible === 1 ? ' paper' : ' papers');
  document.querySelector('#archive-empty').hidden = visible !== 0;
}
if (search) {
  search.addEventListener('input', filter);
  for (const chip of chips) chip.addEventListener('click', () => {
    category = chip.dataset.category;
    filter();
  });
  document.querySelector('#archive-reset').addEventListener('click', () => {
    search.value = '';
    category = 'all';
    filter();
    search.focus();
  });
  document.querySelector('#archive-tools').hidden = false;
  window.addEventListener('pageshow', filter);
  filter();
}
