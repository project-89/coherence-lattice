import fs from 'node:fs';
import path from 'node:path';
import { edition, investigations } from '../content/research/manifold.mjs';
import { emblem, sketch, squareGame } from './manifold_figures.mjs';
import { TIERS } from './paper_manifest.mjs';

import { guidePath, programme, programmeGuide } from './flagship_guide.mjs';
export { programme, programmeGuide };
export const flagship = 'the-platonic-manifold';
export const lab = '/labs/' + flagship + '/';
const archive = '/papers/#archive';
const question = 'How far does the map reach?';
const title = 'The Platonic Manifold · Research programme';
const repository = 'project-89/platonic-manifolds';
const routeFor = p => ({ slug: p.slug, title: p.title, url: '/papers/' + p.slug + '/' });

function plate(study, esc) {
  const { id, views, prompt } = study;
  const instrument = views ? `<div data-comparison>
    <fieldset hidden>
      <legend class="sr-only">${esc(prompt)}</legend>
      ${views.map(({label}, i) => `<label><input type="radio" name="view-${id}" value="${i}"${i ? '' : ' checked'}><span>${esc(label)}</span></label>`).join('')}
    </fieldset>
    <div aria-live="polite" aria-atomic="true">${views.map((view, i) => `
      <div data-view>
        <span class="static-label">${esc(view.label)}</span>
        ${sketch(id,view,i)}
        <strong>${esc(view.value)}</strong>
        <p>${esc(view.caption)}</p>
      </div>`).join('')}</div>
  </div>` : squareGame();
  return `<figure class="experiment-plate" aria-labelledby="${id}-prompt">
    <figcaption id="${id}-prompt">${esc(prompt)}</figcaption>
    ${instrument}
  </figure>`;
}

function chapter(study, esc) {
  const { id, related } = study;
  const reference = source => {
    const location = source.url
      ? `<a href="{{ROOT}}${esc(source.url)}">${esc(source.label)} ↗</a>`
      : `${esc(source.label)} <code>platonic-manifolds @ ${source.revision.slice(0, 9)}</code><code>${esc(source.path)}</code>`;
    return location + (source.key ? `<code>${esc(source.key)}</code>` : '');
  };
  const guide = `Explore “${study.question}” with me. Read ${programmeGuide} and find the investigation with id “${id}”. Start with its comparison. Explain the strongest simpler explanation and what evidence would distinguish them. Suggest an experiment that could prove us wrong. Separate proofs, measurements and open questions. Use public materials only and say which records you could inspect.`;
  return `<section class="investigation" data-investigation id="${id}" aria-labelledby="${id}-title">
    <div class="investigation-copy">
      <div class="research-eyebrow">${esc(study.title)}</div>
      <h2 id="${id}-title">${esc(study.question)}</h2>
      <p>${esc(study.lead)}</p>
    </div>
    ${plate(study, esc)}
    <div class="investigation-result">
      <span class="evidence-line ${TIERS.get(study.tier)}">${esc(study.tier)}</span>
      <p>${esc(study.result)}</p>
      <p>${esc(study.limit)}</p>
      <div class="next-question"><span>Open question</span>${esc(study.next)}</div>
    </div>
    <div class="investigation-notes">
      <details><summary>How we know · methods and sources</summary>
        <p>${esc(study.method)}</p>
        ${study.sources.some(s=>s.access === 'research checkout') ? '<p class="branch-note">Research notebook · These records are ahead of the site edition. The references identify the work in a research checkout. They may be unavailable in the public repository.</p>' : ''}
        <ul>${[...study.sources,...(related ? [related.source] : [])].map(s => `<li>${reference(s)}</li>`).join('')}</ul>
      </details>
      ${related ? `<details class="related-result">
        <summary>${esc(related.name)}</summary>
        <span class="evidence-line ${TIERS.get(related.tier)}">${esc(related.tier)}</span>
        <p>${esc(related.text)}</p>
      </details>` : ''}
      <details data-research-brief><summary>Investigate with an agent</summary>
        <textarea readonly rows="5" aria-label="Brief for ${esc(study.title)}">${esc(guide)}</textarea>
        <button type="button" class="btn" hidden>Copy brief</button> <span role="status"></span>
      </details>
      <div class="chapter-reading">
        ${study.links.map(([label,url])=>`<a href="{{ROOT}}${esc(url)}">${esc(label)} →</a>`).join('')}
        ${study.papers.length ? `<details><summary>Related papers</summary><ul>${study.papers.map(({url,title})=>`<li><a href="{{ROOT}}${url}">${esc(title)} →</a></li>`).join('')}</ul></details>` : ''}
      </div>
    </div>
    <a class="return-questions" href="#questions">All questions ↑</a>
  </section>`;
}

// Include every authorised manuscript from this research home, even
// if a new paper has no bespoke investigation of its own yet.
function readingList(library, esc) {
  return `<section id="library" class="programme-library" aria-labelledby="library-title">
    <div class="research-eyebrow">The reading list</div>
    <h2 id="library-title">The papers behind the <em>questions</em></h2>
    <p>Start with the featured paper, then explore the manuscripts behind it. The numbers identify studies in the series. Open each one for its methods, evidence and limits.</p>
    <ol>${library.map(entry => `<li>
      <a href="{{ROOT}}${esc(entry.url)}">
        <span class="library-index">${esc(entry.number)}</span>
        <span class="library-question">${esc(entry.question)}<small>${esc(entry.title)}</small></span>
        <span aria-hidden="true">→</span>
      </a>
    </li>`).join('')}</ol>
    <div class="research-actions"><a href="#questions">All questions ↑</a><a href="{{ROOT}}${archive}">Visit the full paper archive →</a></div>
  </section>`;
}

export function buildManifoldResearch(dist, papers, guide, esc) {
  const shuffle = JSON.parse(fs.readFileSync(path.join(dist, 'data/platonic-manifold-shuffle.json'), 'utf8'));
  const library = papers.filter(p => p.repo === repository).map(p => ({
    ...routeFor(p), number: p.number || p.archive.kind, ...p.archive,
  })).sort((a, b) => Number(b.slug === flagship) - Number(a.slug === flagship)
    || a.number.localeCompare(b.number, 'en', {numeric:true}));
  const bySlug = new Map(library.map(p => [p.slug, p]));
  const studies = investigations(guide, shuffle).map(s => ({
    ...s,
    url: programme + '#' + s.id,
    papers: s.papers.map(slug => {
      const paper = bySlug.get(slug);
      if (!paper) throw Error('Research note refers to a paper outside the approved catalogue: ' + slug);
      return routeFor(paper);
    }),
  }));
  const date = new Date(edition).toLocaleDateString('en-GB', {dateStyle:'long', timeZone:'UTC'});
  const note = 'These studies include work in progress. Try each comparison, then open the methods to see what we measured, what we proved and what we still need to test.';
  const contribute = '/contribute/#platonic-manifolds';
  const data = {
    schema_version: 1, title, url: programme, edition, question,
    start: [
      'Resolve site paths against this origin. For the first paper use the essay and the separate evidence guide.',
      'Choose an investigation by its question. Invite a prediction, compare its controls, give the limit and propose a test for its open question.',
      note, 'Sources marked research checkout identify work beyond the pinned edition. Do not infer publication or verification from a file reference. Do not request personal recordings.',
    ],
    links: { essay: lab, paper: guide.links.paper, pdf: guide.links.pdf, guide: guidePath, archive, catalogue: guide.links.catalogue, course: '/manifold/', contribute },
    repository, library,
    investigations: studies,
  };
  fs.writeFileSync(path.join(dist,programmeGuide), JSON.stringify(data,null,2) + '\n');
  return {
    relPath: programme.slice(1) + 'index.html',
    meta: {
      title, subtitle: question, track: 'research', trackLabel: 'Research',
      description: 'From a map of words to molecules, brain recordings, memory and arithmetic. Try the comparisons behind the Platonic Manifold research programme.',
      noSidebar: true, noAmbient: true, wide: true, journeyGuide: programmeGuide,
      layerTags: ['intuition','interactive','evidence','boundary'],
      scripts: ['/js/manifold-research.js'],
      keywords: 'Platonic Manifolds ZeroNN EEG language observations molecular geometry chemistry M2D R3D reading memory Riemann Euler Geometry of Number',
    },
    body: `<article class="research-suite programme">
      <nav class="research-trail" aria-label="Research paths"><a href="{{ROOT}}/research/">← Research</a><a href="#library">Reading list ↓</a><a href="{{ROOT}}${archive}">Paper archive →</a></nav>
      <header class="programme-lead">
        <div class="research-eyebrow">The Platonic Manifold · Research programme</div>
        <h1>How far does the <em>map reach?</em></h1>
        <p>We recovered part of a language model’s map from the company words keep. How much of that shape was here before anyone put it into words?</p>
        <div class="research-actions">
          <a class="btn primary" href="{{ROOT}}${lab}">Explore the first discovery →</a>
          <a href="{{ROOT}}${esc(guide.links.pdf)}">Read the paper ↗</a>
          <a href="{{ROOT}}/manifold/">Learn the geometry →</a>
        </div>
      </header>
      <nav class="study-orbits" id="questions" aria-label="Follow a research question">
        ${studies.map(s=>`<a href="#${s.id}">${emblem(s.id)}<span>${esc(s.title)}</span></a>`).join('')}
      </nav>
      <div class="programme-note"><p><time datetime="${edition}">${date}</time> · ${note}</p><a data-programme-guide href="{{ROOT}}${programmeGuide}">Guide for agents ↗</a></div>
      <aside class="programme-lens" aria-label="The thread through the programme">
        <div class="research-eyebrow">One test runs through the programme</div>
        <p>Give two people a different view of the same world. One draws a map from molecules. The other draws a map from words. Show them where a few landmarks match.</p>
        <p><em>Can either map tell us something we left out of the other?</em></p>
        <p>We call the underlying shape of those relationships a manifold. A successful prediction gives us a reason to look for shared structure. A failed one can tell us which clues we still need. In arithmetic we can go further and prove when the clues will never be enough.</p>
      </aside>
      ${studies.map(s=>chapter(s,esc)).join('')}
      ${readingList(library, esc)}
      <footer class="research-invitation">
        <div class="research-eyebrow">Join the investigation</div>
        <h2>What would you put on the other map?</h2>
        <p>A migration route and a bird’s song. A score and the way a musician plays it. Bring two views of something you know well, and a way to tell if their resemblance is a coincidence.</p>
        <div class="research-actions">
          <a class="btn primary" href="{{ROOT}}${contribute}">Get the code and contribute →</a>
          <a href="{{ROOT}}/agents/?role=bridge">Connect your research →</a>
          <a href="#questions">Back to the questions ↑</a>
        </div>
      </footer>
    </article>`,
  };
}
