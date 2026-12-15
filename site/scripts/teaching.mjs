import fs from 'node:fs';
import path from 'node:path';
import { resolveSymbolMap } from '../src/js/equations.js';
import { syllabus } from './course_map.mjs';
import { makePaths, levels, lengths } from './study_paths.mjs';

// Keep the displayed mathematics and its ordinary TeX equivalent together.
// Removing only the annotation macros leaves balanced braces around their bodies.
function equations(html) {
  const list = [];
  for (const match of html.matchAll(/\$\$([\s\S]*?)\$\$/g)) {
    const container = [...html.slice(0, match.index).matchAll(/<div [^>]*class="[^"]*(?:equation|math)-block[^"]*"[^>]*>/g)].at(-1);
    const anchor = container?.[0].match(/\bid="([^"]+)"/)?.[1] ?? null;
    const map = resolveSymbolMap(anchor);
    const symbols = {};
    for (const [, key] of match[1].matchAll(/\\htmlData\{symbol=([^}]+)\}/g)) {
      const definition = map[key];
      symbols[key] = definition ? { name: definition.name, pronunciation: definition.pronounce,
        meaning: definition.description } : { see: 'Open the symbol on the lesson page for its local definition.' };
    }
    list.push({ anchor, tex: match[1].replace(/\\html(?:Data|Class)\{[^}]*\}/g, '').trim(), symbols });
  }
  return list;
}

// Keep the tutor's instructions in lockstep with the visible controls.
// A novice can take the first action before hearing any of the later ones.
function walkThrough(html) {
  const steps=[...html.matchAll(/<li data-title="([^"]+)" data-action="([^"]*)">([\s\S]*?)<\/li>/g)];
  if (!steps.length) return {};
  return {
    walkthrough:steps.map(([,title,action,text])=>({
      title, action:action||null, notice:text.replace(/<[^>]+>/g,'').trim()
    })),
    comparisons:[...html.matchAll(/<button [^>]*data-effect="([^"]+)"[^>]*>([^<]+)<\/button>/g)]
      .map(([,result,action])=>({action,result}))
  };
}

function instruments(html) {
  // Only controls present at page load. Some labs create more controls after opening.
  return [...html.matchAll(/<(canvas|button|input|select)\b[^>]*>/g)].flatMap(([tag, element]) => {
    const attrs = Object.fromEntries([...tag.matchAll(/\s(id|type|aria-label|min|max|step|value)="([^"]+)"/g)]
      .map(([,key, value]) => [key, value]));
    return attrs.id ? [{ element, ...attrs }] : [];
  });
}

export function buildCurriculum({ pages, sources, registry, srcDir, distDir, expand }) {
  const byUrl = new Map(pages.map(p => ['/' + p.relPath.replace(/index\.html$/, ''), p]));
  const nodes = new Map(registry.nodes.map(n => [n.decl, n]));
  const write = (url, data) => fs.writeFileSync(path.join(distDir, url), JSON.stringify(data, null, 2) + '\n');
  const lessons = {}, details = {};
  const keys = ['title','question','objective','predict','try','misconception','correction','challenge'];
  for (const name of ['teaching_curriculum', 'teaching_research']) {
    const stories = JSON.parse(fs.readFileSync(path.join(srcDir, 'data', name + '.json'), 'utf8'));
    for (const [url, lesson] of Object.entries(stories)) {
      if (lessons[url] || !byUrl.has(url)) throw Error('Duplicate or missing study page ' + url);
      for (const key of keys) if (!lesson[key]?.trim()) throw Error(`Missing ${key} on ${url}`);
      const { body, meta } = byUrl.get(url);
      const html = expand(body).replace(/<script\b[^>]*>[\s\S]*?<\/script>|<!--[\s\S]*?-->/g, '');
      const prerequisites = (meta.prerequisites ?? []).map(({label, href}) => ({ label, href: href.replace(/\/index\.html$/, '/') }));
      for (const {href} of prerequisites) if (!byUrl.has(href)) throw Error(`Missing prerequisite ${href} on ${url}`);
      const file = '/data/lesson-' + url.slice(1).replace(/(?:\.html|\/)$/, '').replaceAll('/', '-') + '.json';
      const { title, question, objective } = lesson;
      details[url] = { ...lesson, url, file };
      lessons[url] = { title, question, objective, predict: lesson.predict, try: lesson.try, url, file, prerequisites };
      const lean = [], unindexed = [];
      for (const decl of new Set([...html.matchAll(/[?&]node=([^"'&\s#<]+)/g)].map(m => decodeURIComponent(m[1])))) {
        const node = nodes.get(decl);
        const source = sources.declarations[decl];
        if (!node || !source) { unindexed.push(decl); continue; }
        const mod = sources.modules[source.module];
        lean.push({ decl, kind: node.kind, frontier_only: !!node.frontier_only, module: source.module,
          line: source.line, revision: mod.revision, source: mod.local_url || mod.raw_url,
          explorer: '/lean/explorer.html?node=' + encodeURIComponent(decl) });
      }
      write(file, {
        version: 1, url, ...lesson, prerequisites, ...walkThrough(html),
        instruments: instruments(html), equations: equations(html), lean, unindexed,
        scope: 'The activity is a teaching example. Treat the challenge as a question. Follow the linked chapter for evidence and limits. Only cite an indexed theorem after checking its statement, assumptions and revision. Unindexed links require separate verification.',
        curriculum: '/data/curriculum.json',
      });
    }
  }
  const workshop = byUrl.get('/curriculum/workshop/');
  if(workshop){
    write('/data/clock-workshop.json',{
      version:1, url:'/curriculum/workshop/', title:workshop.meta.title,
      guidance:'Invite the learner to predict the gap first. Give one move at a time. Read a symbol aloud and ask what it measures. Offer a hint before the next line. Wait for the learner to report what they see.',
      prerequisite:'/curriculum/maths/04-unit-circle.html',
      moves:equations(workshop.body).map((expression,i)=>({
        ...expression,
        prompt:[
          'With gold ahead counted positive, how do you turn two speeds into a change of gap?',
          'What does the minus before the second bracket apply to? Try ten minus the sum of five and two.',
          'What single term could replace the two subtractions for every pull?',
          'Replace p with the entire expression for one pull. What survives if the bond vanishes?',
          'Use the current extra pace and twice the pull to predict the sign of the next change. Test a different starting gap.',
        ][i],
      })),
      comparison:'Choose the balanced start. Compare the fixed and adapting bonds from the same initial conditions. A zero rate for one instant does not imply lasting synchrony.',
      limits:'The identity assumes equal and opposite corrections. The animation uses simultaneous Euler steps of 0.01 seconds, with the local CLR in the adapting case. Changes in coupling alone do not establish useful learning.',
    });
  }
  const guide = {
    version: 1, planner: '/study/', levels, lengths,
    instructions: [
      'For the full curriculum, follow courses in order. Each course lists a question, an introduction and its ordered lessons. Use the subject to locate a concept and lessons[url] to find the teaching guide. The full syllabus is at /curriculum/#courses.',
      'Ask about the learner’s question, starting point and available time. Pick paths[interest].routes[level][length]. Entries are lesson URLs. The same choices work as ?interest=memory&level=new&length=short on /study/.',
      'Use lessons[url].file to fetch a lesson. Open its url and jump to the activity ID if available. Short paths sample a topic. Offer prerequisites when needed. Courses include prerequisite lessons.',
      'Begin with question and predict. Wait for the learner before guiding them through try. Invite their observation before discussing the misconception and correction. Never invent an observation.',
      'Offer the equations and the pinned Lean source when useful. A proof applies within its assumptions. Keep examples, audited results, hypotheses and failures separate.',
      'Use challenge or the path inquiry for a follow-up. Offer a control, a possible failure and one way to share the work. Ask before contacting anyone or publishing.',
    ],
    resources: { registry: '/data/lean_foundation.json', proof_sources: '/data/lean_sources.json',
      journeys:'/data/journeys.json', studio:'/data/studio.json', proposed_courses:'/data/course-plans.json', equation_workshop:'/data/clock-workshop.json',
      research: '/research/', contribute: '/contribute/', participation: 'https://greenloom.org/for-agents.md' },
    courses: syllabus(lessons), paths: makePaths(lessons), lessons,
  };
  write('/data/curriculum.json', guide);
  return { guide, details };
}

export function renderLibrary(guide, esc) {
  const links = Object.values(guide.lessons).map(({title, url}) =>
    `<li><a href="{{ROOT}}${url}">${esc(title)}</a></li>`).join('');
  return `<details class="study-shelf"><summary>Browse all lessons</summary><ul>${links}</ul></details>
    <script id="study-data" type="application/json">${JSON.stringify(guide).replaceAll('<','\\u003c')}</script>`;
}

export function renderLesson(body, info, esc, guide) {
  const { url, file, title, question, activity } = info;
  const guided = /^\/(learn|lean)\//.test(url);
  const course = guide.courses.find(c=>c.lessons.some(lesson=>lesson.url===url));
  const index = course.lessons.findIndex(lesson=>lesson.url===url);
  const study = `<div class="study-return" hidden></div>
    ${url.startsWith('/learn/') ? '' : `<nav class="course-position" aria-label="Place in the syllabus"><a href="{{ROOT}}/curriculum/#${course.id}">← ${esc(course.title)}</a>
      <span>${index+1} of ${course.lessons.length}</span></nav>`}`;
  if (!guided) {
    body = body.replace(/<nav class="breadcrumb">[\s\S]*?<\/nav>/,'');
  }
  const status = url.startsWith('/curriculum/cosmos/') || url.startsWith('/physics/')
    ? '<small>Candidate physics · These models explore possibilities. Observations decide which survive.</small>' : '';
  if (!guided) {
    body = body.replace(/<h1>([\s\S]*?)<\/h1>/, (_, original) =>
      `<header class="study-door">
        <div class="chapter-label">${esc(course.lessons[index].subject)}</div>
        <h1>${esc(question)}</h1>
        <p>${esc(info.predict)}</p>
        <p class="study-try"><strong>Try this</strong> ${esc(info.try)}</p>
        ${activity ? `<a class="story-link" href="#${esc(activity)}">${url.startsWith('/physics/') ? 'Go to the evidence' : 'Go to the activity'} ↓</a>` : ''}
        ${status}
        <details><summary>About this lesson</summary><p>${original}</p></details>
      </header>`);
  }
  const core = url.startsWith('/learn/');
  const checkpoint = `<section class="study-reflection" aria-label="Reflect on this lesson" data-study-url="${url}" data-file="${file}">
    ${core ? '<details class="lesson-more"><summary>One more question · Study with an agent</summary>' : '<div class="chapter-label">A question to take with you</div>'}
    <h2>${esc(info.challenge)}</h2>
    <details>
      <summary>Test a common assumption</summary>
      <p>Someone suggests “${esc(info.misconception)}” How would you respond?</p>
      <details><summary>Compare your reasoning</summary><p>${esc(info.correction)}</p></details>
    </details>
    <div class="study-links">
      <a href="{{ROOT}}/curriculum/#${course.id}">Full syllabus</a>
      <a href="{{ROOT}}/study/">My study plan →</a>
      <button type="button" data-lesson-copy hidden>Copy a prompt for this lesson</button>
      <a href="{{ROOT}}${file}">Lesson JSON</a>
    </div>
    <textarea hidden aria-label="Lesson prompt" readonly></textarea>
    ${core ? '</details>' : ''}
    <div class="study-progress" hidden></div>
  </section>`;
  if (core) return study + body.replace('<footer class="light-bridge">', () => checkpoint + '<footer class="light-bridge">');
  return study + body + checkpoint;
}
