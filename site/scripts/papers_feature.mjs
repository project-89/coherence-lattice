import fs from 'node:fs';
import path from 'node:path';
import { programme, lab } from './manifold_research.mjs';
import { project } from '../src/js/sentence-field.js';
import { emblem } from './manifold_figures.mjs';

const research = [
  ['Language', 'Do different ways of learning leave the same shape?', programme, 'language'],
  ['Memory', 'Could a memory travel between machines?', '/lohecore/', 'transfer'],
  ['Mind', 'Can a system learn in silence?', '/mind/', 'memory'],
  ['Matter', 'Could simple interactions give rise to atoms?', '/physics/', 'molecules'],
  ['Consciousness', 'What makes a collection of parts an individual?', '/labs/what-shape-is-a-mind.html', 'reading'],
];

function globe(dist) {
  const { hero, points_meta, meta } = JSON.parse(fs.readFileSync(
    path.join(dist, lab, 'data/manifold_demo_data.json'), 'utf8'));
  const dots = hero.frames.at(-1).pts.map((point, i) => {
    const [x,y,d] = project(point);
    const focus = points_meta.dom_ids[i] === 0;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(focus ? 3.7 : 1.6+d).toFixed(1)}" fill="${focus ? 'var(--brass)' : 'var(--accent)'}"/>`;
  }).join('');
  const repeat = (n, draw) => Array.from({length:n},(_,i) => draw(i)).join('');
  return `<figure class="sentence-field" aria-label="A recorded map of science sentences">
    <div class="sky-globe">
      <svg viewBox="0 0 480 480" aria-hidden="true" fill="none">
        <g stroke="currentColor">
          <circle cx="240" cy="240" r="209" opacity=".25"/>
          <circle cx="240" cy="240" r="192" opacity=".45"/>
          ${repeat(120,i=>`<path d="M240 31v${i%10 ? 4 : 12}" opacity="${i%10 ? '.35' : '.85'}" transform="rotate(${i*3} 240 240)"/>`)}
          <g transform="rotate(21 240 240)" opacity=".15">
            ${repeat(4, i=>`<ellipse cx="240" cy="240" rx="${40 + 45*i}" ry="192"/>`)}
            <ellipse cx="240" cy="240" rx="192" ry="55"/>
            <ellipse cx="240" cy="155" rx="169" ry="49"/>
            <ellipse cx="240" cy="325" rx="169" ry="49"/>
          </g>
          <ellipse cx="240" cy="240" rx="254" ry="78" opacity=".45" transform="rotate(-28 240 240)"/>
          <path d="M240 13v24M228 25h24M240 443v24M228 455h24" opacity=".72"/>
        </g>
        <g data-sky-poster>${dots}</g>
      </svg>
      <canvas width="960" height="960" aria-hidden="true"></canvas>
    </div>
    <figcaption>
      <p data-sky-caption>Each light is a sentence. Gold marks astronomy.</p>
      <div class="sky-controls" hidden>
        <button type="button" data-sky-play>Pause</button>
        <div role="group" aria-label="Highlight a topic">
          <button type="button" data-topic="0" aria-pressed="true">Stars</button>
          <button type="button" data-topic="1" aria-pressed="false">Cells</button>
          <button type="button" data-topic="7" aria-pressed="false">Code</button>
        </div>
      </div>
      <details><summary>What am I seeing?</summary><p>In a separate demonstration, the words shared by ${meta.n_points} science sentences draw their points together. We project the saved positions onto a globe and interpolate the motion. Colour follows the topic labels, which the simulation never sees. The lines show selected word connections. <a href="{{ROOT}}${lab}#fig1">Compare with a language model →</a></p></details>
    </figcaption>
  </figure>`;
}

export function feature(dist, paper) {
  return `<div class="research-suite publication">
    <nav class="research-trail" aria-label="Papers">
      <span>Papers</span>
      <a href="#frontiers">Research frontiers ↓</a>
      <a href="#archive">Browse the archive ↓</a>
    </nav>
    <header class="feature-paper">
      <div class="feature-title">
        <div class="research-eyebrow">Featured paper</div>
        <h1>The Platonic <em>Manifold</em></h1>
        <p class="feature-question">Did language models invent their map of meaning, or discover it in language?</p>
      </div>
      ${globe(dist)}
      <div class="feature-body">
        <p>We built a map on a CPU by coupling oscillators through words that appear together. After aligning it with a language model using examples, we could find words we’d left out of the alignment.</p>
        <div class="research-actions">
          <a class="btn primary" href="{{ROOT}}${lab}">Explore the discovery →</a>
          <a href="{{ROOT}}${paper.pdf_url}">Read the PDF ↗</a>
        </div>
        <div class="feature-links">
          <a href="{{ROOT}}/papers/${paper.slug}/">Evidence and methods</a>
          <a href="{{ROOT}}/papers/${paper.slug}/#reproduce">Reproduce</a>
          <a href="{{ROOT}}/agents/#verify-flagship">Verify with an agent</a>
        </div>
      </div>
    </header>
    <a href="{{ROOT}}${programme}" class="programme-band">
      <span class="research-eyebrow">Beyond the paper</span>
      <span>Follow the Platonic Manifold research programme</span>
      <span aria-hidden="true">→</span>
    </a>
    <section id="frontiers" class="research-frontiers" aria-labelledby="frontiers-heading">
      <div>
        <div class="research-eyebrow">Research frontiers</div>
        <h2 id="frontiers-heading">Where does this <em>lead?</em></h2>
        <p>These questions guide our next experiments. Choose one to follow or bring a test of your own.</p>
        <a href="{{ROOT}}/research/">Research with us →</a>
      </div>
      <nav aria-label="Open questions">${research.map(([field, prompt, href, icon]) =>
        `<a href="{{ROOT}}${href}">${emblem(icon)}<span><small>${field}</small>${prompt}</span><span aria-hidden="true">→</span></a>`).join('')}
      </nav>
    </section>
    <header id="archive" class="archive-lead">
      <div class="research-eyebrow">Complete archive</div>
      <h2>Papers, preprints <em>and reports</em></h2>
      <p>Follow a question back to its evidence, including the paths we ruled out. A manuscript label describes the document. Evidence labels apply to individual results. A proof covers its assumptions and a measurement covers its test.</p>
    </header>
  </div>`;
}
