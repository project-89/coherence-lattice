import fs from 'node:fs';
import path from 'node:path';
import {instruments,studioURL as base} from './immersive.mjs';
import derivations from './derivations.mjs';
import {ocean,advance} from '../src/js/physics/ocean-model.js';

const library={};
for(const group of ['basics','inquiry','geometry','dynamics','intelligence']){
  const {default:sequences}=await import('../src/js/studio/'+group+'.js');
  const {caption}=await import('../src/js/studio/'+group+'-art.js');
  for(const [id,lessons] of Object.entries(sequences)){
    if(library[id])throw Error('Repeated collection '+id);
    library[id]={lessons,group,caption};
  }
}
const catalog='/data/studio.json';
const courseURL=id=>base+id+'/';
const key=n=>String(n).padStart(2,'0');
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(url,text,extra='')=>`<a href="${url.startsWith('#')?'':'{{ROOT}}'}${esc(url)}" ${extra}>${esc(text)}</a>`;
const choice=(a,b,k)=>`<div class="st-choices">${(k%2?[b,a]:[a,b]).map(s=>`<button type="button" data-choice="${s===a?'yes':'no'}">${esc(s)}</button>`).join('')}</div><p class="st-feedback" role="status"></p>`;
const nav=home=>`<nav class="pj-crumb" aria-label="Maths studio">${home?link('/learn/#journeys','← Three journeys'):link(base,'← Maths studio')}${link('/curriculum/','Syllabus') }${link('/physics/journey/','Physics') }${link('/lean/','Lean')}</nav>`;
const pad=x=>Number(x.toFixed(1));
function plate(id){
  let shapes='';
  if(id==='ocean'){
    const pair=ocean({n:64});
    for(let i=0;i<34;i++)advance(pair);
    const v=pair.live.phase;
    for(let i=0;i<64;i++){
      const pts=Array.from({length:64},(_,j)=>pad(25+j*5.1+i*.45)+','+pad(49+i*1.95+Math.sin(v[i*64+j])*27-j*.36));
      shapes+=`<polyline points="${pts.join(' ')}" opacity="${.36+i*.009}" fill="none" stroke="hsl(${195-i*.55} 78% ${62+i*.38}%)" stroke-width="1.1"/>`;
    }
  }else if(id==='elements'){
    for(let i=0;i<7;i++)for(let j=0;j<18;j++){
      if((!i&&j!==0&&j!==17)||(i>0&&i<3&&j>=2&&j<12))continue;
      shapes+=`<circle cx="${37+19*j}" cy="${38+19*i}" r="${pad(3.8+3.5*(.5+.5*Math.cos(i*.7+j*.42)))}" fill="hsl(${pad(44+j*1.4-i*5)} 91% ${pad(76-Math.cos(i+j)*10)}%)"/>`;
    }
    for(let i=0;i<28;i++)shapes+=`<circle cx="${94+i%14*19}" cy="${177+Math.floor(i/14)*13}" r="4.2" fill="#fc9e60"/>`;
  }else{
    for(let i=0;i<43;i++)shapes+=`<ellipse cx="198" cy="106" rx="135" ry="${23+i*.68}" transform="rotate(${-25+i*1.2} 198 106)" stroke="hsl(${185+i*1.7} 94% 79%)" fill="none" opacity=".74"/>`;
    shapes+='<path d="M198 106L97 60 M198 106L321 48" stroke="#ffdb9c" stroke-width="2"/><g fill="#ffdb9c"><circle cx="97" cy="60" r="5"/><circle cx="321" cy="48" r="5"/></g>';
  }
  return `<svg aria-hidden="true" viewBox="0 0 400 216">${shapes}</svg>`;
}
export const studioGallery=`<div class="st-gallery">${Object.entries(instruments).map(([id,[title,text]])=>{
  const categories={ocean:'oscillators 3d',elements:'manifold',clifford:'3d lean'};
  return `<a class="demo-card" data-cat="${categories[id]}" href="{{ROOT}}/physics/${id}/">${plate(id)}<strong>${title} ↗</strong><span>${text}</span></a>`;
}).join('')}</div>`;
function home(stages,books){
  return `<div class="course-journey st-home">${nav(true)}
  <header class="st-opening"><div class="chapter-label">The maths studio</div>
  <h1>What can you learn <em>by moving it?</em></h1>
  <p>Draw a wave, open an atom or turn a plane. When you want to know why it works, pick up a pencil and follow the mathematics <a href="#notebooks">one move at a time ↓</a></p></header>
  <section aria-label="Full-page experiments">${studioGallery}</section>
  <section id="notebooks"><div class="chapter-label">${books.length} notebooks · ${books.reduce((n,c)=>n+c.examples.length,0)} worked examples</div>
  <h2>From a hidden length to <em>a living memory.</em></h2>
  <p>Start with <a href="{{ROOT}}${base}algebra/">a book covering a strip of paper</a>. No algebra needed. Each notebook has a moving graph, a question you can test and a derivation you can build yourself. The project at the end is yours to investigate.</p>
  <div class="st-return" hidden><a data-resume-book href="{{ROOT}}/curriculum/studio/algebra/">Resume · The language of equations</a><button type="button" data-forget>Clear studio progress</button></div>
  <div class="st-find"><label>Find a topic <input type="search" placeholder="Try “plane” or “memory”" aria-controls="shelves"></label><output aria-live="polite"></output></div>
  <nav aria-label="Parts of the studio" class="st-sections">${stages.map((s,i)=>link('#part-'+s.id,key(i+1)+' · '+s.id)).join('')}</nav>
  <div id="shelves">${stages.map((stage,i)=>`<section id="part-${stage.id}" class="st-shelf"><header><div class="chapter-label">Part ${key(i+1)}</div><h3>${esc(stage.title)}</h3><p>${esc(stage.intro)}</p></header><div>${stage.courses.map(({id})=>{
    const b=books.find(c=>c.id===id);
    return `<div class="st-volume" data-book-id="${id}"><a href="{{ROOT}}${b.url}"><span>${key(books.indexOf(b)+1)}</span><div><strong>${esc(b.title)}</strong><small>${esc(b.question)}</small><small data-total="${b.examples.length}">${b.examples.length} examples</small></div><b>↗</b></a><div class="st-hits" hidden>${b.examples.map(l=>link(l.url,l.title)).join('') }${link(b.url+'#derive',b.derivation.title)}</div></div>`;
  }).join('')}</div></section>`).join('')}</div>
  <footer class="pj-next">${link('/curriculum/map/','Longer course plans') }${link(catalog,'Study with an agent · JSON') }${link('/study/','Plan a study path →')}</footer></section></div>`;
}
const related={
  clr:['Circular response','Bessel.R0_deriv_pos'],
  ascent:['Driven joint balance','Rung0.AmplitudeJointCoherenceAscent.driven_joint_balance'],
  oscillators:['Energy on a torus','Rung0.SpineNoise.energy_torusState_eq_torusKuramotoEnergy'],
  capital:['Free capital','Rung0.SpineCoherenceAscent.freeCapital_eq_spine'],
  clifford:['Frame and loop invariance','Rung0.CliffordMotherPrimitive.cliffordMotherPrimitive_gauge_and_holonomy_invariant'],
  primitive:['One and two channels','Rung0.CliffordMotherPrimitive.cliffordMotherPrimitive_specializes_u1_and_su2'],
  lie:['Group commutators','Rung0.ChiralGaugeCrystalStabilityAndHolonomyPrecision.group_commutator_quartic_filler_suppression_and_abelian_blindness'],
  information:['Contrast and geometry','Rung0.SpectralLoheNystrom.nematicLoheEnergy_eq_dirichlet_and_infonce'],
  zeronn:['Second-order expansion','Rung0.ZeroNNFrontier.infonce_second_order_eq_mean_plus_nematic'],
  foldcore:['Collision obstruction','Rung0.FoldCoreGaugeCapitalBridge.foldCore_flatFoldRuntime_correspondence_and_collision_obstruction'],
  organism:['Stability of a margin','Rung0.ZeroNNBCIFailureEdges.approx_recentering_margin_stability']
};

function formula(id,parts,symbols,tag){
  const tex=parts.map((p,i)=>{
    if(typeof p==='string')return p;
    const [term,role,name,pronounce,description]=p;
    const sym='st_'+id+'_'+i;
    symbols[sym]={name,pronounce,description};
    return `\\htmlData{symbol=${sym}}{\\htmlClass{eq-symbol ${role}}{${term}}}`;
  }).join(' ');
  return `<div class="math-block" id="eq-st-${id}"><div class="eq-status-row"><span class="status-pill ${tag?'identity':'preliminary'}">${tag?'Algebraic identity · given assumptions':'Exploratory · teaching model'}</span></div>\n$$\n${tex}\n$$\n</div>`;
}

function exercise(l,i,b,symbols){
  const next=i+1<b.examples.length?'#lesson-'+(i+2):'#derive';
  const x=['x','param',l.input,'the letter x','The value you choose. '+l.input+' ranges from '+l.min+' to '+l.max+'.'];
  const y=['y','state',l.output,'the letter y','Read the height of your point to find '+l.output.toLowerCase()+' at the chosen input.'];
  return `<article class="st-topic" id="lesson-${i+1}">
  <header><div class="chapter-label">Experiment ${key(i+1)} / ${key(b.examples.length)}</div><h2 tabindex="-1">${esc(l.title)}</h2><p>${esc(l.idea)}</p></header>
  <div data-instrument></div>
  <div class="st-work">
    <details class="st-formula"><summary>Read the equation</summary>
      <p>Touch a coloured term for its meaning and pronunciation. The slider supplies <i>x</i>. The graph gives you <i>y</i>.</p>
      ${formula('l'+i,[y,'(',x,') =',[l.rhs,'op','How to find '+l.output.toLowerCase(),l.pronounce,l.idea]],symbols,false)}
      <p class="st-say">Read the rule aloud &nbsp; “${esc(l.pronounce)}.”</p></details>
    <form class="st-predict"><h3>Make a prediction</h3><label for="st-answer-${i}">If ${esc(l.input.toLowerCase())} is <b>${l.to}</b>, what is <strong>${esc(l.output.toLowerCase())}</strong>?</label>
      <div><input id="st-answer-${i}" aria-label="Prediction for ${esc(l.output)}" type="text" autocomplete="off" placeholder="A number or fraction" required><button>Check</button></div>
      <p role="status" class="st-feedback"></p></form>
    <details class="st-solution"><summary>Walk me through it</summary>
      <p>${esc(l.why)}</p><p>At <i>x</i> = ${l.to}, <i>y</i> is ${Number(l.fn(l.to).toPrecision(6))} to the precision shown.</p>
      <button type="button" data-show>Take me there on the graph ↑</button></details>
    <section class="st-test"><h3>${esc(l.ask)}</h3>${choice(l.correct,l.misconception,b.title.length+i*3+Math.floor(i/3))}</section>
    <details><summary>Go further on paper</summary><p>${esc(l.explore)}</p><p>${esc(l.transfer)}</p></details>
    <nav class="pj-next" aria-label="Continue">${i>0?link('#lesson-'+i,'← Previous'):link(b.start.url,'A gentler introduction')}${link(next,next==='#derive'?'Build the derivation →':'Next experiment →')}</nav>
  </div></article>`;
}
function derivation(b,symbols){
  const {title,given,lines,boundary}=b.derivation;
  return `<article id="derive" class="st-topic"><div class="chapter-label">Derivation · build it yourself</div><h2 tabindex="-1">${esc(title)}</h2><p>${esc(given)}</p>
    <div class="st-moves">${lines.map((l,i)=>{
      const n=lines[i+1];
      const explanation=l.reason??given;
      return `<section data-line="${i}">
        <div class="chapter-label">${i?'Move '+i+' · '+esc(l.move):'Starting point'}</div>
        ${formula('d'+i,[[l.lhs,'state','Left side',l.say.split(' equals ')[0],explanation],'=',[l.rhs,'op','Read this line',l.say,explanation]],symbols,true)}
        ${i?'<p>'+esc(explanation)+'</p>':''}
        ${n?`<div class="st-choose"><h3>What would you do next?</h3>${choice(n.move,n.trap,i+b.id.length)}</div>`:`<div class="st-boundary"><h3>How far does this take us?</h3><p>${esc(boundary)}</p>${link('#research','Try the project →')}</div>`}
        </section>`;
    }).join('')}</div>
    <div class="st-history"><button data-undo disabled>Undo a move</button><button data-reset-moves>Start again</button><span role="status"></span></div>
  </article>`;
}
function notebook(b,i,books,symbols,origin){
  const next=books[i+1];
  const prompt=`Use ${origin.replace(/\/$/,'')}${b.guide} to teach me ${b.title}. Ask which experiment I want to try. Wait for my prediction, help me change one quantity, then let me describe the result. Help me read the symbols aloud. Give one hint at a time. At the end, ask which assumption I would change.`;
  const lab=({oscillators:'ocean',networks:'ocean',clr:'ocean',capital:'ocean',stability:'ocean',primitive:'clifford',lie:'clifford',clifford:'clifford',thermal:'elements',scale:'elements',experiment:'elements'})[b.id];
  return `<div class="course-journey st-book" data-book="${b.id}" data-group="${b.group}">${nav(false)}
    <header class="st-title"><div class="chapter-label">Notebook ${key(i+1)} · ${esc(b.stage)}</div>
      <h1>${esc(b.title)}</h1><p>${esc(b.question)}</p>
      <nav aria-label="Other ways to start">${link(b.start.url,'Introduction · '+b.start.subject+' ↗') }${lab?link('/physics/'+lab+'/',instruments[lab][0]+' ↗'):''}${b.id==='oscillators'?link('/curriculum/workshop/','Clock workshop ↗'):''}</nav></header>
    <div class="st-layout">
    <aside><details class="st-outline" open><summary>In this notebook <span></span></summary><nav aria-label="Notebook contents">${b.examples.map((l,j)=>link('#lesson-'+(j+1),l.title,`data-idx="${key(j+1)}"`)).join('')}${link('#derive','Build a derivation','data-idx="∴"') }${link('#research','Research project','data-idx="↗"')}</nav></details>
    <div class="st-save"><label><input type="checkbox" data-track> Remember on this device</label><small data-progress></small></div></aside>
    <div class="st-body">
    <template id="st-instrument"><figure class="st-plot">
      <div class="st-values"><span><span data-x-name></span><strong data-x></strong></span><span aria-hidden="true">→</span><span><span data-y-name></span><strong data-y></strong></span></div>
      <canvas width="760" height="314" role="img" aria-label="Input along the bottom, output up the side"></canvas>
      <div class="st-control"><button type="button" data-play>Play</button><input type="range" aria-label="Input"><button type="button" data-reset>Reset</button></div>
      <figcaption>Move the point with the slider or touch the graph. The gold mark is your prediction target.</figcaption>
    </figure></template>
    <noscript>The text, calculation rules and solutions are available below. Enable JavaScript to move the graph and check your work.</noscript>
    ${b.examples.map((l,j)=>exercise(l,j,b,symbols)).join('')}
    ${derivation(b,symbols)}
    <article class="st-topic" id="research"><div class="chapter-label">Independent investigation</div><h2 tabindex="-1">Take it apart.</h2>
      <p>${esc(b.project)}</p><p>Write down a prediction and what would change your mind. Keep the input fixed while you vary one assumption. Save the failures alongside the successes.</p>
      <h3>Follow the calculation</h3><p>Open the ${link(b.source,'executable examples')}. Search for “${esc(b.examples[0].input)}” to find the first one. Choose a new input and work out the result by hand before you compare it with the graph.</p>
      <h3>What could you prove?</h3><p>${b.proof?`Inspect a related Lean result, ${link(b.proof.url,b.proof.label)}. Which assumptions appear in its statement? Can you find one that your calculation leaves out?`:`${link('/lean/primer.html','Learn to read a Lean statement')}. Choose one claim from your project. State the objects, write down the assumptions and try to find a counterexample.`} The notebook calculations are teaching examples. Only the linked formal statements have been checked in Lean.</p>
      <details><summary>Study with my agent</summary><p>Copy this prompt into your agent, or give it the ${link(b.guide,'notebook guide')}.</p><textarea readonly rows="6" aria-label="Tutor prompt">${esc(prompt)}</textarea><button data-copy-tutor>Copy prompt</button></details>
      <nav class="pj-next" aria-label="Keep exploring">${link(base+'#notebooks','All notebooks') }${next?link(next.url,next.title+' →'):link('/contribute/','Research with us →')}</nav>
    </article></div></div></div>`;
}

export function buildStudio(plans,dist,origin){
  const pages=[];
  const render=(b,body,symbols={})=>{
    pages.push({relPath:b.url.slice(1)+'index.html',body,meta:{
      title:b.title,description:b.question,track:'learn',trackLabel:'The maths studio',wide:true,noSidebar:true,noAmbient:true,
      layerTags:['intuition','interactive','formalism','evidence','boundary'],journeyGuide:b.guide,style:'studio',symbols,scripts:['/js/studio/reader.js']
    }});
  };
  const write=(url,data)=>fs.writeFileSync(path.join(dist,url),JSON.stringify(data,null,2)+'\n');
  fs.mkdirSync(path.join(dist,'data/studio'),{recursive:true});
  const books=plans.stages.flatMap(s=>s.courses.map(c=>{
    const {id,title,question,project,requires,start,preparation}=c;
    const {group,lessons,caption}=library[id],proof=related[id];
    if(lessons.length!==c.lessons.length || !derivations[id])throw Error('Missing studio material for '+id);
    const url=courseURL(id);
    return {version:1,id,title,question,stage:s.id,url,guide:'/data/studio/'+id+'.json',start,requires,preparation,project,
      group,source:'/js/studio/'+group+'.js',proof:proof?{label:proof[0],url:'/lean/explorer.html?node=Foundation.'+proof[1]}:null,
      instruction:'Start with idea. Ask the learner to predict the output at to before moving from the starting value from. Use check and why only after their attempt. Ask the transfer question ask, varying the order of correct and misconception. For the derivation, show one line at a time and ask for the next move. Keep boundary explicit.',
      examples:lessons.map((l,i)=>{
        const {title,explore,check}=c.lessons[i];
        const picture=caption(id,i);
        if(!picture)throw Error('Missing diagram for '+id+' '+i);
        return {title,url:url+'#lesson-'+(i+1),...l,picture,explore,transfer:check};
      }),derivation:{url:url+'#derive',...derivations[id]}
    };
  }));
  const header={title:'The maths studio',url:base,guide:catalog,question:'Explore oscillators, atoms and rotations. Learn the mathematics one move at a time.'};
  render(header,home(plans.stages,books));
  write(catalog,{...header,version:1,immersive:'/data/journeys.json',instruction:'Start with a question, then fetch a single notebook guide. Offer an experiment, a derivation or a research project. Do not treat the separate course proposals as completed courses.',
    courses:books.map(({id,stage,url,guide,title,question,requires,examples})=>({id,stage,url,guide,title,question,requires,topics:examples.map(({title,url})=>({title,url}))}))});
  books.forEach((b,i)=>{
    const symbols={};
    render(b,notebook(b,i,books,symbols,origin),symbols);
    write(b.guide,{...b,symbols});
  });
  return pages;
}
