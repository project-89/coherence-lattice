// One Learn tree, regardless of whether a page is also a numbered course lesson.
// The summaries are native disclosures. Every destination is an ordinary link.
const root = url => url.slice(1).replace(/\/$/, '/index.html');
const number = i => String(i + 1).padStart(2, '0');
const item = (label, url, children = []) => ({ label, url, children });
const book = ({ title, url }) => item(title, url);

// Some courses collect several older, still-useful interactive workshop hubs.
const workshops = {
  'tier-beginner': [['Sound Workshop', '/curriculum/sound-workshop/']],
  'tier-intermediate': [['Topology and manifolds', '/curriculum/topology-manifolds/']],
  frames: [['Gauge and holonomy', '/curriculum/gauge-holonomy/']],
  networks: [['Graphs and spectra', '/curriculum/graphs-spectra/']],
  coherence: [['Foundations of coherence', '/foundations/']],
  'tier-advanced': [['Living connections', '/curriculum/living-k/']],
  scales: [['The BKT transition', '/curriculum/bkt-transition/'], ['Coarse-graining', '/curriculum/coarse-graining/']],
  'language-path': [['Inside a transformer', '/curriculum/inside-a-transformer/'], ['Lohe oscillators', '/curriculum/lohe-hypersphere/']],
  'tier-cosmos': [['The universe in plain geometry', '/curriculum/cosmos/']]
};

// Small line drawings match the three doors in the meadow.
const icons = {
  nature: '<ellipse cx="12" cy="12" rx="9" ry="4.5" transform="rotate(-38 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4.5" transform="rotate(38 12 12)"/>',
  reality: '<path d="M2 17 Q12 1 22 17 M2 12 Q12 1 22 12 M5 20 Q12 3 19 20"/>',
  mind: '<path d="M2 12 C6 -8 15 32 22 12 M2 12 C9 32 18 -8 22 12 M2 12 H22"/>'
};
const chevron = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 3 4 4-4 4"/></svg>';

export function learningNavigation({ guide, journeys, studio, stages, routes, shared, escape, href }) {
  const courses = new Map(guide.courses.map(c => [c.id, c]));
  const seen = new Set();
  function course(id) {
    const c = courses.get(id);
    if (!c || seen.has(id)) throw Error('Missing or repeated Learn section '+id);
    seen.add(id);
    return item(c.title, null, [
      ...(workshops[id] || []).map(([label, url]) => item(label, url)),
      ...c.lessons.map(({subject, url}, i) => ({ ...item(subject, url), num: number(i) }))
    ]);
  }
  const first = course('first-light');
  const paths = journeys.journeys.map(path => {
    const contents = path.chapters
      ? [...path.chapters.map(c => ({...book(c), num:c.part==='interlude' ? '✦' : c.part})), course('tier-cosmos'), course('evidence')]
      : path.courses.map(c => course(c.id));
    return {...item(path.title, path.url, contents), icon:path.id};
  });
  if (courses.size !== seen.size) throw Error('A course has no home in Learn');
  const studioGroups = stages.map(stage => item(stage.title, null,
    studio.courses.filter(b => b.stage === stage.id).map(book)));
  const links = [
    item('Full syllabus', '/curriculum/'),
    item('My study plan', '/study/'),
    item('Equation workshop', '/curriculum/workshop/'),
    item('Maths studio', studio.url, studioGroups),
    item('Visual laboratories', null, [item('Genesis', '/genesis/'), ...journeys.immersive.map(book)]),
    item('Planned courses', '/curriculum/map/')
  ];
  const groups = [
    [first.label, first.children],
    ['Three journeys', paths],
    ['Study and explore', links]
  ];
  const targets = new Set();
  function check(nodes) {
    for (const {label, url, children} of nodes) {
      if (!label || (!url && !children.length)) throw Error('Empty Learn group '+label);
      if (url) {
        if (!routes.has(root(url)) || targets.has(url)) throw Error('Missing or repeated Learn link '+url);
        targets.add(url);
      }
      check(children);
    }
  }
  check([item('Learn','/learn/'), ...groups.flatMap(([, nodes])=>nodes)]);

  return (route, rel) => {
    const current = '/'+route.replace(/index\.html$/, '');
    if (!targets.has(current)) throw Error('Learn destination missing from sidebar '+current);
    function contains(node) {
      return node.url === current || node.children.some(contains);
    }
    function anchor(node, depth) {
      const active = current === node.url;
      const glyph = node.icon
        ? `<svg aria-hidden="true" class="learn-mark" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3">${icons[node.icon]}</svg>`
        : node.num ? `<span class="nav-num">${node.num}</span>`
        : depth > 0 ? '<span class="nav-num nav-num-dot" aria-hidden="true">&middot;</span>' : '';
      const dual = shared.has(node.url);
      const source = dual ? ` data-course-page="${escape(node.url)}"` : '';
      const target = href(rel, root(node.url)) + (dual ? '?guide=learn' : '');
      return `<a${source} class="nav-item${active ? ' active' : ''}"${active ? ' aria-current="page"' : ''} href="${escape(target)}">${glyph}<span class="nav-title">${escape(node.label)}</span></a>`;
    }
    function row(node, depth = 0) {
      const link = node.url ? anchor(node, depth) : '';
      if (!node.children.length) return link;
      const title = escape(node.label);
      return `<div class="learn-branch${link ? ' has-overview' : ''}">
        ${link}<details${contains(node) ? ' open' : ''}>
          <summary${link ? ` aria-label="${title} lessons"` : ''}>${link ? '' : title}${chevron}</summary>
          <div class="learn-children">${node.children.map(child => row(child, depth+1)).join('\n')}</div>
        </details>
      </div>`;
    }
    return `<div class="learn-index">
      ${anchor(item('Learn', '/learn/'), 0)}
      ${groups.map(([label, nodes]) => `<section aria-label="${escape(label)}"><h2>${escape(label)}</h2>
        ${nodes.map(n => row(n)).join('\n')}</section>`).join('\n')}
    </div>`;
  };
}
