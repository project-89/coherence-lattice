import { gallery, chapterLaunch, studioDoors } from './immersive.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { earlyChapters, earlyLab } from '../src/physics/first-light.mjs';

const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const read = filename => fs.readFileSync(filename,'utf8');
const json = filename => JSON.parse(read(filename));
const link = url => url.startsWith('/') ? '{{ROOT}}'+esc(url) : esc(url);
const numeral = 'I II III IV V VI VII VIII IX X XI XII XIII XIV XV'.split(' ');
const markers = [...numeral.slice(0,6),'✦',...numeral.slice(6)];
const physics = '/physics/journey/';
const sections = [
  ['Motion becomes geometry',0,5],
  ['Fields, light and matter',5,11],
  ['From atoms to experience',11,16],
];
const paths = [
  {id:'nature', url:'/journeys/nature/', title:'The Language of Nature',
   line:'Learn to see mathematics in a turning arrow, a wave and a curved surface.',
   question:'How can a number turn?', courses:['maths','tier-beginner','tier-intermediate','frames','networks','proof-path'],
   first:'A single point needs two numbers to say where it is on a page. Let it move in a circle and one angle is enough. That change of perspective will take us from arithmetic to the geometry of fields.'},
  {id:'reality', url:physics, title:'The Architecture of Reality',
   line:'Build a universe of oscillators. Follow the questions from light to atoms and life.'},
  {id:'mind', url:'/journeys/mind/', title:'The Emergence of Mind',
   line:'See how experience might change the shape of a network and what it remembers.',
   question:'What remains after a signal fades?', courses:['coherence','tier-advanced','scales','language-path','meaning','anatomy','mind'],
   first:'Play the same sound twice. The first time can change what the second one means. Start with a connection that changes when its neighbours move together. Can you make the history of a network visible in its next response?'},
];

// Projected mathematical engravings. Independent of JS and the motion preference.
function engraving(id) {
  const strokes = [];
  const line = (d, color, opacity, width=1) => strokes.push(`<path d="${d}" stroke="${color}" opacity="${opacity}" stroke-width="${width}"/>`);
  const aqua='#8ce8e8', gold='#ffda9f';
  const digits = x=>x.toFixed(1);
  const curve = (fn, n=96) => Array.from({length:n+1},(_,i)=>(i?'L':'M')+fn(i/n).map(digits).join(' ')).join('');
  for (let i=0;i<27;i++) {
    const u=i/26;
    if (id==='nature') line(curve(t=>{
      const a=2*Math.PI*t, r=62+24*Math.cos(3*a+3*u);
      return [180+1.32*r*Math.cos(a+u*1.6),94+.95*r*Math.sin(a+u*1.6)];
    },148),i>17?gold:aqua,.36);
    if(id==='reality') line(curve(t=>{
      const x=t*400-200, y=u*166-83, r=Math.hypot(x,y);
      return [180+x,83+y*.76+(50*Math.exp(-r*r/1400)-18*Math.cos(r/19))*Math.exp(-r*r/26000)];
    }),i>12?aqua:gold,.38+.4*(i%4===0));
    if(id==='mind') line(curve(t=>[360*t,94+(56+18*Math.cos(7*u))*Math.sin(8*t+3*u+1.6*Math.sin(6*t+2*u))*Math.sin(t*Math.PI)]),i<12?aqua:gold,.48);
  }
  return `<svg class="journey-engraving" viewBox="0 0 360 188" aria-hidden="true" fill="none">${strokes.join('')}</svg>`;
}
export const journeyCards = `<section id="journeys" class="journey-doors" aria-labelledby="journey-heading">
  <div class="chapter-label">Choose a way in</div><h2 id="journey-heading">Three journeys, <em>one question.</em></h2>
  <p>How does matter come to understand the world it belongs to?</p>
  <div>${paths.map(p=>`<a href="${link(p.url)}">${engraving(p.id)}<strong>${p.title} ↗</strong><span>${p.line}</span></a>`).join('')}</div>
</section>${studioDoors}`;

const label = (url, text) => `<a href="${link(url)}">${esc(text)}</a>`;
const nav = () => `<nav class="pj-crumb" aria-label="Journeys">${label('/learn/#journeys','← Three journeys')}${label('/curriculum/#courses','Full syllabus')}${label('/study/','Plan my study')}</nav>`;
const chapterNav = (chapters,i) => `<nav class="pj-next" aria-label="Chapters">
  ${i ? label(chapters[i-1].url,'← '+chapters[i-1].title) : label(physics,'← The journey')}
  ${label(physics+'#chapters','All chapters')}
  ${i<chapters.length-1 ? label(chapters[i+1].url,chapters[i+1].title+' →') : label('/journeys/mind/','The emergence of mind →')}</nav>`;

function page(url,title,description,body,{script,guide='/data/journeys.json',style,symbols,track='learn'}={}) {
  return {relPath:url.slice(1)+'index.html',meta:{
    title, description, track, trackLabel:url.startsWith('/physics/')?paths[1].title:'Three journeys', layerTags:['intuition','interactive','formalism','evidence','boundary'],
    scripts:[...(script?['/js/physics/'+script+'.js']:[]),'/js/physics/guide.js'],wide:true,noSidebar:true,noAmbient:true,
    journeyGuide:guide,style,symbols,
  },body:`<div class="course-journey physics-course">${nav()}${body}</div>`};
}

export function journeyHead(meta,relPath,srcDir) {
  if(relPath==='demos/index.html')return '<link rel="stylesheet" href="{{ROOT}}/styles/studio.css">\n';
  if(!meta.journeyGuide && !['learn/index.html','curriculum/index.html'].includes(relPath)) return '';
  const css = ['physics-journey',meta.style].filter(Boolean).map(name=>{
    if (!fs.existsSync(path.join(srcDir,'styles',name+'.css'))) throw Error('Missing styles for '+name);
    return `<link rel="stylesheet" href="{{ROOT}}/styles/${name}.css">`;
  });
  if (meta.symbols) css.push(`<script>globalThis.__PHYSICS_SYMBOLS__=${JSON.stringify(meta.symbols).replaceAll('<','\\u003c')}</script>`);
  return css.join('\n')+'\n';
}

function chapterBody(chapters,i,html,origin) {
  const c=chapters[i];
  return `<article class="pj-chapter" data-chapter="${c.slug}">
    <header class="pj-opening">
      <a class="chapter-label" href="${link(physics)}#chapters">${c.slug==='cosmic-dawn'?'Interlude':markers[i]} &nbsp; / &nbsp; ${esc(c.title)}</a>
      <h1>${esc(c.question)}</h1><p>${esc(c.lead)}</p>
      <nav class="pj-jump" aria-label="Chapter shortcuts"><a href="#lesson-1">Walk me through it ↓</a><a href="#evidence">What is established?</a>${chapterLaunch(c.slug)}</nav>
    </header>
    <section class="physics-lab" id="lab" aria-label="Interactive experiment">${html}</section>
    <section class="pj-walk" id="walk" aria-label="Guided experiments">
      <nav aria-label="Choose a lesson">${c.lessons.map((l,j)=>`<a href="#lesson-${j+1}"><span>${String(j+1).padStart(2,'0')}</span>${esc(l.title)}</a>`).join('')}</nav>
      <div>${c.lessons.map((l,j)=>`<section id="lesson-${j+1}" class="pj-task">
        <div class="chapter-label">Experiment ${j+1} of ${c.lessons.length}</div>
        <h2 tabindex="-1">${esc(l.title)}</h2><p>${esc(l.idea)}</p>
        <p class="pj-prompt"><strong>Try it. </strong>${esc(l.try)} <a href="#lab">Return to the instrument ↑</a></p>
        <details><summary>What to look for</summary><p>${esc(l.notice)}</p></details>
        <details class="pj-companion"><summary>Explore with my agent</summary><p>Copy a prompt for your tutor. Your answers and observations stay with you.</p>
          <textarea readonly aria-label="Agent prompt" rows="5">Guide me through “${esc(l.title)}” at ${esc(origin+c.url)}#lesson-${j+1}. Read ${esc(origin)}${c.guide} and use experiment ${j+1}. Ask me to predict the outcome and wait. Then help me try it. Ask what I saw before explaining it. If I get stuck on a symbol, explain it in ordinary language. Distinguish the model, its assumptions and the evidence.</textarea><button type="button" hidden>Copy prompt</button><span role="status"></span>
        </details>
        <a class="pj-step" href="${j+1<c.lessons.length?'#lesson-'+(j+2):'#evidence'}">${j+1<c.lessons.length?'Next · '+esc(c.lessons[j+1].title):'Compare with the evidence'} →</a>
      </section>`).join('')}</div>
    </section>
    <section class="pj-evidence" id="evidence">
      <div class="chapter-label">Where the model meets the world</div>
      <div>${[['What humanity knows',c.known,'Established background'],['What Coherence Lattice proposes',c.proposal,'Hypothesis'],['What nature says',c.evidence,'Evidence & limits']].map(([h,t,k])=>`<section><small>${k}</small><h2>${h}</h2><p>${esc(t)}</p></section>`).join('')}</div>
    </section>
    <section class="pj-deeper"><h2>Go deeper</h2>
      ${c.links.map(([l,u])=>label(u,l+' ↗')).join('')}
      ${label(c.guide,'Lesson guide for your agent ↗')}
      ${label('/js/physics/'+c.script+'.js','Inspect the simulation ↗')}
    </section>
    ${chapterNav(chapters,i)}
  </article>`;
}

function indexBody(chapters,universe) {
  return `<header class="pj-opening pj-portal">
    <div class="chapter-label">The Architecture of Reality</div>
    <h1>From oscillators to <em>the universe.</em></h1>
    <p>What can a single turning arrow teach us about the world? Give it a neighbour, let them change each other, then fill the darkness with them.</p>
  </header>
  <section class="physics-lab" id="birth" aria-label="The birth of a universe">${universe}</section>
  <nav class="pj-taster" aria-label="Featured experiments">${[
    ['cosmic-dawn','Follow the first light'],['particles','Make a particle pair'],['black-holes','Fall into a black hole'],['periodic-table','Discover the elements']
  ].map(([slug,text])=>label('/physics/'+slug+'/',text+' ↗')).join('')}</nav>
  ${studioDoors}
  <p class="no-indent">Ready to change the rules? <a href="{{ROOT}}/genesis/">Step into Genesis</a> to compare two histories, capture a measurement or share a trial.</p>
  <div class="pj-invitation"><div><div class="chapter-label">A place to begin</div><h2>How far can one idea <em>take us?</em></h2></div>
    <div><p>You can start with a swing or jump straight into a black hole. Each stop gives you something to change and a prediction to test. Open the mathematics when you’re curious. Touch a coloured symbol to learn how to pronounce it.</p>
    <p>Sometimes a model survives the experiment. Sometimes it fails. Learning to tell the difference is part of the journey.</p>
    ${label(chapters[0].url,'Begin with a swing →')} <a href="#chapters" data-resume hidden>Resume</a></div>
  </div>
  <section id="chapters"><div class="chapter-label">Choose a chapter</div>
    ${sections.map(([group,first,end])=>`<section class="pj-group"><h2>${group}</h2>${chapters.slice(first,end).map((c,j)=>`<a class="pj-row" data-entry="${c.slug}" href="${link(c.url)}"><small>${markers[first+j]}</small><strong>${esc(c.title)}</strong><span>${esc(c.question)}</span><b aria-hidden="true">↗</b></a>`).join('')}</section>`).join('')}
  </section>
  <nav class="pj-next">${label(paths[0].url,'← Mathematics and geometry') }${label('/physics/','Physics research') }${label(paths[2].url,'Life and mind →')}</nav>`;
}

function existingJourney(p,courses) {
  const start=p.id==='nature'?'/physics/geometry/':'/physics/intelligence/';
  return page(p.url,p.title,p.line,`<header class="pj-opening pj-side">
    <div><div class="chapter-label">${p.title}</div><h1>${p.question}</h1><p>${p.first}</p>
    ${label(courses[0].lessons[0].url,'Begin the journey →')} &nbsp; ${label(start,'Try the physics lab ↗')}</div>${engraving(p.id)}</header>
    ${courses.map((c,i)=>`<section class="pj-group"><div class="chapter-label">${numeral[i]} · ${esc(c.title)}</div>
      <h2>${esc(c.question)}</h2><p>${esc(c.intro)}</p><div class="pj-list">${c.lessons.map(l=>label(l.url,l.subject+' ↗')).join('')}</div></section>`).join('')}
    <nav class="pj-next">${label('/learn/#journeys','← All journeys') }${label(physics,'From oscillators to the universe →')}</nav>`,{track:'learn'});
}

export function buildJourneys(src,dist,guide,origin) {
  const folder=path.join(src,'physics');
  const entries = [...earlyChapters.map(c=>c.slug),'cosmic-dawn','spacetime','forces','particles','black-holes','nuclei','periodic-table','chemistry','life','intelligence'];
  const pages=[], assets=[];
  const write = (url,object) => {
    const file=path.join(dist,url);
    fs.mkdirSync(path.dirname(file),{recursive:true});
    fs.writeFileSync(file,JSON.stringify(object,null,2)+'\n');
  };
  const chapters = entries.map((slug,i)=>{
    const dir=path.join(folder,slug);
    const c=earlyChapters[i] || json(path.join(dir,'chapter.json'));
    const symbols=path.join(dir,'symbols.json');
    const {html,script,style,glossary}=earlyChapters[i] ? earlyLab(c) : {
      html:read(path.join(dir,'lab.html')), script:slug,style:slug,
      glossary:fs.existsSync(symbols)?json(symbols):{},
    };
    if(c.lessons.length!==6 || c.lessons.some(l=>!l.title||!l.try||!l.notice||!l.idea)) throw Error('Incomplete chapter '+slug);
    assets.push({html,style,glossary});
    const url='/physics/'+slug+'/';
    return {...c, url,slug,script,guide:'/data/physics/guides/'+slug+'.json',
      lessons:c.lessons.map((lesson,n)=>({...lesson,url:url+'#lesson-'+(n+1)}))};
  });
  chapters.forEach((c,i)=>{
    const {html,style,glossary}=assets[i];
    write(c.guide,{...c,symbols:glossary});
    pages.push(page(c.url,c.title,c.question+' '+c.lead,chapterBody(chapters,i,html,origin),{
      script:c.script,guide:c.guide,style,symbols:glossary,
    }));
  });
  const journeys=paths.map(p=>{
    if(p.id==='reality') {
      pages.push(page(physics,'From oscillators to the universe',p.line,indexBody(chapters,earlyLab(earlyChapters[5],true).html),{script:'universe'}));
      return {...p,chapters:chapters.map(({title,question,url,guide},i)=>({title,question,url,guide,part:markers[i]==='✦'?'interlude':markers[i]}))};
    }
    const courses=p.courses.map(id=>guide.courses.find(c=>c.id===id));
    pages.push(existingJourney(p,courses));
    return {...p,courses:courses.map(c=>({id:c.id,question:c.question,lessons:c.lessons.map(l=>l.url)}))};
  });
  write('/data/journeys.json',{version:1,immersive:gallery(src,dist,pages),studio:'/data/studio.json',
    instructions:['Choose a journey with the learner. Fetch one chapter guide or use /data/curriculum.json for individual course lessons.',
      'Ask for a prediction before try. Wait for an observation before discussing notice. Offer the next experiment or a deeper source.',
      'Distinguish known, proposal and evidence. A visual analogy does not establish a physical mechanism. Never invent a measurement.'],
    journeys});
  return pages;
}
