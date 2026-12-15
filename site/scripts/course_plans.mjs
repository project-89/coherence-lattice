import fs from 'node:fs';
import path from 'node:path';

// Each topic names just its immediate predecessors. This is also the recommended
// reading order for someone who wants all branches. Published URLs come only
// from the checked lesson catalogue, never from titles in the proposed syllabus.
const sequence = [
  ['tools','Learn to read a moving picture','Make an unknown length visible. Then follow one point far enough to discover a rate, a direction and a rule for motion.', [
    ['algebra'], ['linear','algebra'], ['calculus','algebra'], ['odes','calculus','linear'], ['simulation','odes'], ['probability','algebra']
  ]],
  ['rhythm','From one clock to a crowd','Turn the picture into a system. A small disturbance can die out, spread or change the pattern everyone settles into.',[
    ['oscillators','odes'], ['networks','linear','odes'], ['stability','odes','simulation'], ['thermal','calculus','probability','oscillators']
  ]],
  ['coherence','What does a changing bond remember?','Choose a measure of order, let the connections change and find out exactly which quantity the mathematics says will climb.',[
    ['capital','networks','oscillators'], ['clr','capital','stability'], ['ascent','clr']
  ]],
  ['geometry','Carry a direction through space','A clock turns in a plane. What is a turn in four dimensions? Build the geometry piece by piece and see what can travel across scales.',[
    ['manifolds','linear','calculus'], ['lie','manifolds'], ['clifford','lie'], ['primitive','clifford','ascent'], ['scale','primitive','thermal']
  ]],
  ['intelligence','Follow a word into memory','Study how a model handles a word. Then try a different route into the geometry of language and ask whether a physical system can use a past experience.',[
    ['information','probability','linear','calculus'], ['transformers','information'], ['zeronn','transformers','capital','simulation'], ['foldcore','transformers','lie'], ['organism','zeronn','foldcore','clr']
  ]],
  ['inquiry','Ask a question of your own','Decide which part of an idea can be proved and which part needs a fair test. Make a result someone else can inspect, challenge and build on.',[
    ['lean','algebra'], ['experiment','probability','simulation'], ['research','experiment','lean']
  ]]
];

export function coursePlans(guide,srcDir) {
  const courses=new Map(), available=new Map();
  const bridges={
    calculus:['04-unit-circle'],
    oscillators:['04-unit-circle','06-phasors'],
    lie:['04-unit-circle','05-complex-numbers','06-phasors'],
    clifford:['05-complex-numbers','01-rotations'],
    primitive:['01-parallel-transport','03-holonomy'],
    zeronn:['svd-procrustes','01-sphere-dynamics'],
  };
  for(const name of ['basics','dynamics','geometry','intelligence','inquiry']){
    const data=JSON.parse(fs.readFileSync(path.join(srcDir,'data/course-plans',name+'.json'),'utf8'));
    for(const course of data){
      if(courses.has(course.id))throw Error('Duplicate plan '+course.id);
      courses.set(course.id,course);
    }
  }
  for(const {lessons} of guide.courses)for(const {subject,url} of lessons){
    available.set(url.split('/').filter(Boolean).at(-1).replace(/\.html$/,''),{subject,url});
  }
  const seen=new Set();
  const stages=sequence.map(([id,title,intro,parts])=>({
    id,title,intro,courses:parts.map(([key,...requires])=>{
      const c=courses.get(key);
      if(!c || requires.some(k=>!seen.has(k)) || !available.has(c.start))throw Error('Check order or starting lesson for '+key);
      seen.add(key);
      courses.delete(key);
      const preparation=(bridges[key]??[]).map(slug=>{
        if(!available.has(slug))throw Error('Unknown prerequisite '+slug);
        return available.get(slug);
      });
      return {...c,requires,preparation,start:available.get(c.start),lessons:c.lessons.map(([title,explore,check])=>({title,explore,check}))};
    })
  }));
  if(courses.size)throw Error('Unplaced plans '+[...courses.keys()]);
  return {
    version:1, status:'planned', url:'/curriculum/map/', available:'/data/curriculum.json',
    instruction:'Use these proposals to discuss future study. The start, preparation and workshop links lead to available activities. For current lessons and progress use the published catalogue.',
    notebooks:'/data/studio.json',
    workshop:{url:'/curriculum/workshop/',guide:'/data/clock-workshop.json'}, stages
  };
}

export function renderPlans(plan, esc){
  const courses=plan.stages.flatMap(stage=>stage.courses);
  function topic(c){
    const prereqs=c.requires.map(id=>`<a href="#${id}">${esc(courses.find(d=>d.id===id).title)}</a>`);
    return `<details class="future-course" id="${c.id}">
      <summary><span class="future-number">${String(courses.indexOf(c)+1).padStart(2,'0')}</span>
        <span><strong>${esc(c.title)}</strong><span>${esc(c.question)}</span></span></summary>
      <div class="future-content">
        <a class="future-start" href="{{ROOT}}/curriculum/studio/${c.id}/">Open the maths notebook →</a>
        <a class="future-start" href="{{ROOT}}${c.start.url}">Try now · ${esc(c.start.subject)} →</a>
        ${c.id==='oscillators'?'<a class="future-start" href="{{ROOT}}/curriculum/workshop/">Try now · Work out the pull of two clocks →</a>':''}
        ${c.preparation.length?'<p class="future-before">Practise first &nbsp; '+c.preparation.map(p=>`<a href="{{ROOT}}${p.url}">${esc(p.subject)}</a>`).join(' · ')+'</p>':''}
        ${prereqs.length?'<p class="future-before">Earlier plans &nbsp; '+prereqs.join(' · ')+'</p>':''}
        <h4>Planned lessons</h4>
        <ol>${c.lessons.map(l=>`<li><strong>${esc(l.title)}</strong><p>${esc(l.explore)}</p><p class="future-check">${esc(l.check)}</p></li>`).join('')}</ol>
        <div class="future-project"><h4>Independent project</h4><p>${esc(c.project)}</p></div>
      </div>
    </details>`;
  }
  return `<nav aria-label="Planned areas of study" class="future-index">
    ${plan.stages.map((s,i)=>`<a href="#${s.id}">${i+1}. ${esc(s.id[0].toUpperCase()+s.id.slice(1))}</a>`).join('')}
    </nav>
    ${plan.stages.map((s,i)=>`<section id="${s.id}" class="future-stage">
      <header><span class="chapter-label">Part ${i+1} · Proposed courses</span>
      <h2>${esc(s.title)}</h2><p>${esc(s.intro)}</p></header>
      <div>${s.courses.map(topic).join('')}</div>
    </section>`).join('')}`;
}
