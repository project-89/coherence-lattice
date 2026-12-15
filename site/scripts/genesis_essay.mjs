// The web and print editions use the same Markdown and the same running experiments.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const at = file => fileURLToPath(new URL(file, import.meta.url));
const json = file => JSON.parse(readFileSync(at(file), 'utf8'));

export function genesisEssay(esc) {
  const filePath = at('../public/data/genesis/vision.md');
  const [heading, byline, ...blocks] = readFileSync(filePath, 'utf8').trim().split(/\r?\n\r?\n/);
  const plates = json('./genesis_plates.json');
  const takes = json('../public/images/genesis/plates.json');
  const title = heading.slice(2);
  const headings = [];
  function figure(n) {
    const {key, alt, label, note} = plates[n];
    const {url} = takes[key];
    return `<figure class="live-plate" id="plate-${key}">
      <a href="{{ROOT}}${esc(url)}"><img src="{{ROOT}}/images/genesis/${key}.jpg" width="2000" height="1040"
        alt="${esc(alt)}" ${n ? 'loading="lazy"' : 'fetchpriority="high"'}><span>${esc(label)} &rarr;</span></a>
      <figcaption>${esc(note)}</figcaption>
    </figure>`;
  }
  const text = blocks.map(block => {
    if (!block.startsWith('## ')) return `<p>${esc(block)}</p>`;
    const n = headings.length + 1;
    const name = esc(block.slice(3));
    headings.push(`<a href="#chapter-${n}">${name}</a>`);
    // The cover belongs to the opening, so show chapter plates after the prose.
    return (n > 1 ? figure(n - 1) : '') + `<h2 id="chapter-${n}">${name}</h2>`;
  }).join('\n');
  if (headings.length !== plates.length - 1) throw new Error('Genesis requires one plate per chapter and a cover.');
  const download = '<a class="essay-download" href="{{ROOT}}/output/pdf/Genesis.pdf" download>Illustrated PDF <span aria-hidden="true">↓</span></a>';
  const body = `<article class="essay genesis-essay">
    <header>
      <div class="chapter-label">${esc(byline.replaceAll('*', ''))}</div>
      <h1>${esc(title)}</h1>
      <div class="essay-actions">${download} <a href="{{ROOT}}/genesis/">Enter Genesis &rarr;</a> <a href="{{ROOT}}/genesis/film/">Watch the film &rarr;</a></div>
    </header>
    <p class="no-indent plate-note">Each picture takes you into the experiment that made it. Press Play to see what happens next.</p>
    ${figure(0)}
    <details class="essay-index">
      <summary>In this essay</summary>
      <nav aria-label="Contents">${headings.join('\n')}</nav>
    </details>
    <div class="essay-body">${text}${figure(headings.length)}</div>
    <footer class="essay-actions">${download}
      <a href="{{ROOT}}/data/genesis/vision.md" download>Plain text ↓</a>
      <a href="{{ROOT}}/data/genesis.json">Guide for agents</a>
      <a href="{{ROOT}}/vision/">The wider vision &rarr;</a>
    </footer>
  </article>`;
  return {filePath, relPath:'genesis/vision/index.html', body, meta:{
    title, subtitle:'Genesis', noAmbient:true, track:'ecosystem', trackLabel:'Genesis',
    description:'An illustrated invitation to build an open laboratory. Step into a field of clocks, trace light around a black hole and watch a bond change hands.',
    noSidebar:false, prerequisites:[], scripts:[]
  }};
}
