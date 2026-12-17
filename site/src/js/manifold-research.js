import { letters, tables, compatible } from './manifold-tables.js';

// All readings and their drawings are in the HTML. Only condense them into
// a single switchable figure once controls have been wired up.
for (const figure of document.querySelectorAll('[data-comparison]')) {
  const controls = figure.querySelector('fieldset');
  const views = [...figure.querySelectorAll('[data-view]')];
  const questions = [...controls.querySelectorAll('input')];
  function select() {
    views.forEach((view, i) => { view.hidden = !questions[i].checked; });
  }
  controls.addEventListener('change', select);
  window.addEventListener('pageshow', select);
  controls.hidden = false;
  select();
}

const puzzle = document.querySelector('[data-square-game]');
if (puzzle) {
  const keys = [...puzzle.querySelectorAll('[data-key]')];
  const ask = [...puzzle.querySelectorAll('[data-ask]')];
  const tally = puzzle.querySelector('output');
  const history = puzzle.querySelector('[data-replies]');
  let target = 0, replies = {};

  function reveal() {
    const remaining = compatible(tables, replies);
    keys.forEach((key, i) => key.classList.toggle('ruled-out', !remaining.includes(tables[i])));
    for (const button of ask) {
      // Keep the last question in focus, including for a keyboard user.
      const used = Object.hasOwn(replies, button.dataset.ask);
      button.setAttribute('aria-disabled', String(used || remaining.length === 1));
    }
    history.textContent = Object.keys(replies).map(letter =>
      letter + '² → ' + (replies[letter] ?? 'absent')).join('  ·  ') || 'The hidden table has been chosen.';
    const count = remaining.length;
    const answer = Object.entries(tables[target]).map(([x, y]) => x + '² = ' + y).join(', ');
    tally.textContent = count === 1
      ? 'One table left. ' + (answer || 'All four squares are absent.')
      : count + ' tables still possible';
  }
  puzzle.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-disabled') === 'true') return;
    const letter = button.dataset.ask;
    if (letters.includes(letter)) {
      replies[letter] = tables[target][letter];
    } else {
      if (button.hasAttribute('data-next-table')) {
        // Visit every key once before repeating. Begin with three absences.
        target = (target + 5) % tables.length;
      }
      replies = {};
    }
    reveal();
  });
  puzzle.querySelector('[data-play-table]').hidden = false;
  puzzle.querySelector('[data-static-table]').hidden = true;
  reveal();
}

for (const brief of document.querySelectorAll('[data-research-brief]')) {
  const copy = brief.querySelector('button');
  const field = brief.querySelector('textarea');
  const status = brief.querySelector('[role="status"]');
  const chapter = brief.closest('[data-investigation]').id;
  const guide = document.querySelector('[data-programme-guide]');
  const file = location.protocol === 'file:';
  const slug = '/data/platonic-manifold-research.json';
  field.value = field.value.replace(slug, file ? 'reader' + slug : guide.href);
  field.value += '\n' + (file ? 'reader/research/platonic-manifold/index.html#' + chapter
    : new URL('#' + chapter, document.baseURI).href);
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      status.textContent = 'Brief copied.';
    } catch {
      field.focus();
      field.select();
      status.textContent = 'Select Copy on your device.';
    }
  });
}
