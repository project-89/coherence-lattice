// The shareable URL contains three public choices. Personal questions never
// enter the URL or storage. Completion is always an explicit learner decision.
const $ = id => document.getElementById(id);
const key = 'coherence-study-v1';
const origin = location.protocol === 'file:' ? 'https://coherence.greenloom.org' : location.origin;
const anchor = (text, href) => Object.assign(document.createElement('a'), { textContent: text, href });
const button = (text, onclick) => Object.assign(document.createElement('button'), { type:'button', textContent:text, onclick });
// Personal study steps are inserted after the static navigation is ready.
const crossListed = new Set([...document.querySelectorAll('.learn-index [data-course-page]')].map(a => a.dataset.coursePage));
const localUrl = url => window.__COH_ROOT__ + url + (crossListed.has(url) ? '?guide=learn' : '');
const pathURL = choices => '/study/?' + new URLSearchParams(choices);
function read() {
  try {
    const state = JSON.parse(localStorage.getItem(key));
    if (state?.choices && Array.isArray(state.done) && Array.isArray(state.route)
        && state.route.every(u => typeof u === 'string' && /^\/[a-z\d\/-]+(?:\.html)?$/.test(u) && !u.startsWith('//'))) return state;
  } catch { /* Storage disabled. */ }
  return { done: [], route: [] };
}
function write(state) {
  try {
    if (state) localStorage.setItem(key, JSON.stringify(state));
    else localStorage.removeItem(key);
    return true;
  } catch { return false; }
}
async function copy(text, field, status, success) {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = success;
  } catch {
    field.hidden = false;
    field.value = text;
    field.focus(); field.select();
    status.textContent = 'Text selected. Use your device’s Copy command.';
  }
}

function planner(guide) {
  const controls = {
    interest: Object.fromEntries(Object.entries(guide.paths).map(([id, topic]) => [id, topic.label])),
    level: guide.levels, length: guide.lengths,
  };
  const defaults = { interest: 'memory', level: 'new', length: 'short' };
  const shared = new URLSearchParams(location.search);
  function normalized(source) {
    const next = { ...defaults };
    for (const [key, labels] of Object.entries(controls)) {
      if (Object.hasOwn(labels, source?.[key])) next[key] = source[key];
    }
    return next;
  }
  let choices = normalized(shared.has('interest') ? Object.fromEntries(shared) : read().choices);
  const { lessons } = guide;
  const status = $('study-storage');
  const start = $('study-start');
  const getTopic = () => guide.paths[choices.interest];
  const getRoute = () => getTopic().routes[choices.level][choices.length];
  function choose(next) {
    choices = next;
    history.replaceState(null, '', '?' + new URLSearchParams(choices));
    render();
  }
  for (const [name, items] of Object.entries(controls)) {
    const group = document.createElement('div');
    for (const [id, label] of Object.entries(items)) {
      const b = button(label, () => choose({ ...choices, [name]: id }));
      b.dataset[name] = id;
      group.append(b);
    }
    $('study-' + name).append(group);
  }

  function save(done = read().done) {
    const ok = write({ choices, route: getRoute(), done });
    if (!ok) status.textContent = 'This browser has blocked saving. Copy the plan link to return to it.';
    return ok;
  }
  function makeBrief() {
    const route = getRoute(), done = read().done;
    const question = $('study-note').value.trim();
    const next = route.find(url => !done.includes(url));
    $('study-prompt').value = [
      '# ' + getTopic().question,
      question && 'My own question — ' + question,
      'I chose “' + guide.levels[choices.level] + '”. Help me work through this plan one step at a time. The check marks are my own record.',
      'Plan — ' + origin + pathURL(choices),
      'Guide — ' + origin + '/data/curriculum.json',
      next ? 'Start with ' + origin + lessons[next].file + '. Give me a link to the lesson. Offer any background I need. Ask for my prediction and wait before guiding the experiment. Let me describe what I found before discussing the misconception and correction.' :
        'I marked every step complete. Ask me to explain the trickiest part before proposing a test.',
      'Use actual observations. Separate proofs and assumptions, measurements, failures and open hypotheses. Check proof sources through ' + origin + '/data/lean_sources.json. Say which materials you could access.',
      '## Lessons',
      route.map(url => '- [' + (done.includes(url) ? 'x' : ' ') + '] [' + lessons[url].title + '](' + origin + url + ') · [guide](' + origin + lessons[url].file + ')').join('\n'),
      '## An investigation to try together',
      getTopic().inquiry,
      'Help me choose a comparison and an outcome that could prove us wrong. Leave publication and invitations to me.',
    ].filter(Boolean).join('\n\n');
    $('brief-status').textContent = '';
  }
  function render() {
    const topic = getTopic(), state = read(), route = getRoute();
    const saved = state.choices && pathURL(normalized(state.choices)) === pathURL(choices);
    const todo = route.filter(url => !state.done.includes(url));
    const count = route.length - todo.length;
    for (const name of Object.keys(controls)) {
      for (const b of $('study-' + name).querySelectorAll('button')) {
        b.setAttribute('aria-pressed', String(b.dataset[name] === choices[name]));
      }
    }
    $('study-jump').textContent = 'See ' + (route.length === 1 ? 'your lesson' : 'your ' + route.length + ' lessons') + ' ↓';
    $('study-question').textContent = topic.question;
    $('study-count').textContent = topic.label + ' · ' + (count ? count + ' of ' + route.length + ' complete' : route.length === 1 ? 'One lesson' : route.length + ' lessons');
    $('path-title').textContent = !todo.length ? 'Ready to investigate?' : count ? 'Pick up where you left off' : route.length === 1 ? 'Your first step' : 'Your study path';
    $('open-inquiry').textContent = topic.inquiry;
    start.textContent = !todo.length ? 'Try an investigation ↓' : count ? 'Continue →' : 'Start learning →';
    start.href = todo.length ? localUrl(todo[0]) : '#study-research';
    start.onclick = () => { if (todo.length) save(); };
    $('path-note').textContent = choices.length === 'course'
      ? 'This path weaves in the background lessons in order. Skip any you already know.'
      : 'This is a taste of the subject. Open a lesson’s background links or choose the full course for a guided route through the foundations.';
    $('study-preview').hidden = !todo.length;
    if (todo.length) {
      const upcoming = lessons[todo[0]];
      $('preview-question').textContent = upcoming.predict;
      $('preview-try').textContent = upcoming.try;
      $('preview-link').href = start.href;
      $('preview-link').onclick = start.onclick;
    }
    const steps = $('steps');
    steps.replaceChildren();
    for (const [index, url] of route.entries()) {
      const item = document.createElement('li');
      const lesson = lessons[url];
      const done = state.done.includes(url);
      const check = button(done ? '✓' : String(index+1).padStart(2,'0'), () => {
        const doneNow = read().done;
        if (save(done ? doneNow.filter(u => u !== url) : [...new Set([...doneNow, url])])) {
          if (!done) window.posthog?.capture('study_step_completed', { lesson_url: url, location: 'plan' });
          render();
          steps.querySelectorAll('li > button')[index].focus({ preventScroll: true });
        }
      });
      check.setAttribute('aria-pressed', String(done));
      check.setAttribute('aria-label', (done ? 'Mark unfinished' : 'Mark complete') + ' · ' + lesson.title);
      check.title = check.getAttribute('aria-label');
      const detail = document.createElement('div');
      const go = anchor(lesson.title, localUrl(url));
      go.onclick = () => { save(); };
      const aim = document.createElement('p');
      aim.textContent = lesson.objective;
      detail.append(go, aim);
      const background = lesson.prerequisites.filter(p => !route.slice(0, index).includes(p.href));
      if (background.length) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Background reading';
        details.append(summary);
        for (const p of background) details.append(anchor(lessons[p.href]?.title ?? p.label, localUrl(p.href)));
        detail.append(details);
      }
      item.append(check, detail); steps.append(item);
    }
    $('study-restore').hidden = !state.choices || saved;
    $('study-save').hidden = !!saved;
    $('study-clear').hidden = !state.choices;
    $('study-clear').textContent = 'Clear saved plan';
    $('study-url').hidden = true;
    status.textContent = (saved ? 'Plan saved on this device. ' : 'Starting a lesson or marking a step saves this plan on this device. ') +
      'Use the numbered circles to mark your progress. Shared links contain only your three choices.';
    makeBrief();
    $('study-art').dispatchEvent(new CustomEvent('topic', { detail: choices.interest }));
  }

  $('study-save').onclick = () => { if (save()) render(); };
  $('study-restore').onclick = () => choose(normalized(read().choices));
  $('study-clear').onclick = event => {
    if (event.target.textContent === 'Clear saved plan') {
      event.target.textContent = 'Confirm clear';
      status.textContent = 'This will clear your plan and all completed steps on this device. Your current choices will stay on screen.';
    } else if (write(null)) render();
  };
  $('study-share').onclick = () => {
    window.posthog?.capture('study_plan_shared', { interest: choices.interest, level: choices.level, length: choices.length });
    window.posthog?.logger?.info('study plan share link copied', { interest: choices.interest, level: choices.level, length: choices.length });
    return copy(origin + pathURL(choices), $('study-url'), status, 'Link copied. Only the topic, starting point and length are shared.');
  };
  $('study-note').oninput = makeBrief;
  $('copy-study').onclick = () => {
    window.posthog?.capture('agent_brief_copied', { source: 'study_plan', interest: choices.interest, level: choices.level, length: choices.length });
    window.posthog?.logger?.info('agent brief copied', { source: 'study_plan' });
    return copy($('study-prompt').value, $('study-prompt'), $('brief-status'), 'Copied. Paste this into your agent.');
  };
  $('download-study').onclick = () => {
    window.posthog?.capture('agent_brief_downloaded', { source: 'study_plan', interest: choices.interest, level: choices.level, length: choices.length });
    const url = URL.createObjectURL(new Blob([$('study-prompt').value + '\n'], { type:'text/markdown' }));
    const a = anchor('Download', url);
    a.download = 'coherence-' + choices.interest + '.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $('study-result').hidden = $('study-choices').hidden = document.querySelector('.study-figure').hidden = false;
  render();
  window.addEventListener('pageshow', e => { if (e.persisted) render(); });
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) render(); });
  import('./study-art.js').then(({ illustrate }) => illustrate($('study-art'), $('study-motion'), choices.interest));
}

function lesson(section) {
  const {studyUrl, file} = section.dataset;
  const target = document.querySelector('.study-door > .story-link');
  if (target) document.getElementById(target.hash.slice(1))?.classList.add('study-activity');
  const home = document.querySelector('.study-return');
  const progress = section.querySelector('.study-progress');
  const ask = section.querySelector('[data-lesson-copy]');
  ask.hidden = false;
  ask.onclick = () => {
    window.posthog?.capture('agent_brief_copied', { source: 'study_lesson', lesson_url: studyUrl });
    return copy([
    'Explore this Coherence Lattice lesson with me — ' + origin + studyUrl,
    'Read its guide at ' + origin + file + '. Begin with the question, offer any background I need, then ask me to predict and wait. Guide the activity one step at a time. Let me describe what I observe before we discuss the correction.',
    'Help me test a competing explanation. Use the listed equations or proof sources if I ask to go deeper. Distinguish the model from observations and theorems. Note any sources you cannot check.',
  ].join('\n\n'), section.querySelector('textarea'), ask, 'Prompt copied');
  };

  function update(focus = false) {
    const state = read(), i = state.route.indexOf(studyUrl);
    home.hidden = progress.hidden = i === -1;
    if (i === -1) return;
    const back = localUrl('/study/#my-path');
    const done = state.done.includes(studyUrl);
    const remaining = [...state.route.slice(i + 1), ...state.route.slice(0,i)].find(url => !state.done.includes(url));
    home.replaceChildren(anchor('← My study plan', back), 'Step ' + (i+1) + ' of ' + state.route.length + (done ? ' · Complete' : ''));
    const check = button(done ? '✓ Complete · Undo' : 'Mark this lesson complete', () => {
      state.done = done ? state.done.filter(u => u !== studyUrl) : [...state.done,studyUrl];
      if (write(state)) {
        if (!done) window.posthog?.capture('study_step_completed', { lesson_url: studyUrl, location: 'lesson' });
        update(true);
      }
      else check.textContent = 'This browser has blocked saving';
    });
    check.setAttribute('aria-pressed', String(done));
    progress.replaceChildren(check);
    if (remaining) progress.append(anchor('Next in my plan →', localUrl(remaining)));
    else if (done) progress.append(anchor('Try an investigation →', localUrl('/study/#study-research')));
    if (focus) check.focus({ preventScroll:true });
  }
  update();
  window.addEventListener('pageshow', () => update());
  window.addEventListener('storage', () => update());
}

if ($('study-data')) planner(JSON.parse($('study-data').textContent));
const reflection = document.querySelector('.study-reflection');
if (reflection) lesson(reflection);

// Older two-dimensional plots have their labels baked into a fixed canvas.
// Give narrow screens a readable scale without resampling the backing store.
if (reflection) for (const canvas of document.querySelectorAll('figure.interactive-panel:not(.learn-toy-stage) > canvas[id]')) {
  const width = Number(canvas.getAttribute('width'));
  if (width < 500 || canvas.hasAttribute('data-no-zoom')) continue;
  const caption = canvas.parentElement.querySelector('figcaption');
  if (caption && !canvas.hasAttribute('aria-describedby')) {
    if (!caption.id) caption.id = canvas.id + '-caption';
    canvas.setAttribute('aria-describedby', caption.id);
  }
  const viewport = document.createElement('div');
  viewport.className = 'figure-frame';
  viewport.id = canvas.id + '-frame';
  viewport.style.setProperty('--figure-width', Math.min(width,760)+'px');
  const zoom = document.createElement('button');
  zoom.className = 'figure-magnify';
  zoom.type = 'button';
  zoom.setAttribute('aria-controls',viewport.id);
  zoom.setAttribute('aria-expanded','false');
  zoom.textContent = 'Enlarge diagram';
  canvas.before(zoom, viewport);
  viewport.append(canvas);
  zoom.addEventListener('click', () => {
    const open = viewport.classList.toggle('expanded');
    viewport.tabIndex = open ? 0 : -1;
    zoom.setAttribute('aria-expanded',String(open));
    zoom.textContent = open ? 'Fit diagram · Scroll sideways to explore' : 'Enlarge diagram';
    viewport.scrollLeft = 0;
  });
}
