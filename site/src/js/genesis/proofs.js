// A reader for source statements with a small visual aid, not a parser or
// proof checker. The saved statement is copied verbatim. Highlighting never
// changes its contents. The Lean toolchain supplies the dependency results.
import {$,esc,btn,link,para,section} from './ui.js';
let source;
async function load() {
  source??=fetch('/data/genesis/proofs.json').then(async r=>{
    if(!r.ok)throw Error('Proof archive unavailable.');
    return r.json();
  });
  try{return await source;}catch(e){source=null;throw e;}
}
export async function statement(decl) {
  return (await load()).declarations[decl]?.statement;
}

export function parts(text){
  const name=text.match(/^theorem\s+\S+/)?.[0];
  if(!name)return null;
  let depth=0;
  for(let i=name.length;i<text.length;i++){
    const a=text[i];
    if('([{⦃'.includes(a))depth++;
    else if(')]}⦄'.includes(a))depth--;
    else if(a===':'&&!depth)return [name,text.slice(name.length,i),text.slice(i)];
  }
  return null;
}

function example(src){
  const code=parts(src.statement);
  const color=code?.[1].trim();
  const marks=color?`<div class="mark-code">
    <button data-mark="given" aria-pressed="false">Inputs &amp; assumptions</button>
    <button data-mark="claim" aria-pressed="false">Claim</button></div>`:'';
  const html=color?esc(code[0])+'<span class="given">'+esc(code[1])+'</span><span class="claim">'+esc(code[2])+'</span>':esc(src.statement);
  return marks+`<pre class="lean-code" tabindex="0">${html}</pre>`;
}
function lemma(p,src,first){
  const title=p.title||p.decl.split('.').at(-1).replaceAll('_',' ');
  const badge=src?.checked?'Proven (Lean 4)':'Related statement';
  const header=`<summary>${esc(title)}</summary>${para(p.note)}
    <p class="eyebrow">${badge}</p>`;
  const missing=para('Source at '+p.file+' · '+(p.rev||'local exhibit')+'.');
  const checked=src?`${example(src)}
    <div class="buttons">
      ${btn('copyProof','Copy statement',`data-decl="${esc(p.decl)}"`)}
      ${src.url?link(src.url,'Full source','button'):''}
      ${src.explorer?link(src.explorer,'Explore','button'):''}
    </div>
    <details class="basis"><summary>Source &amp; dependencies</summary>
      <code>${esc(p.decl)}</code>
      <p class="quiet">${esc(src.repo)} · ${esc(src.file)} · lines ${src.start}–${src.end}</p>
      ${src.rev?`<code>Git · ${esc(src.rev)}</code>`:''}
      <code>SHA-256 · ${esc(src.sha256)}</code>
      ${src.checked?para((src.axioms?.length?'Axiom dependencies include '+src.axioms.join(', '):'No axiom dependencies')+'. Checked via the '+src.check+'.'):''}
      ${src.rev?`<code>git show ${esc(src.rev)}:${esc(src.file)}</code>`:''}
    </details>`:missing;
  return `<details class="lemma" ${first?'open':''}>${header}${checked}</details>`;
}
const origins=['The turning hand','The turning hand','The listening ring','The listening ring',
  'Folding a wave','Folding a wave'];
const topics={estuary:'Watering the estuary',future:'Predicting a wave',
  lens:'Folding a wave',trace:'The listening ring',sectors:'The listening ring'};

export async function proofs(i,node,view) {
  const list=i.science.proofs||[];
  const files=[...new Set(list.filter(p=>p.repo==='genesis').map(p=>p.file))];
  const sources=[
    ...files.map(f=>['/data/genesis/'+f,f]),
    ['/data/genesis/proofs.json','Statements and checksums'],
    ['/lean/','Learn how to read a proof'],['/lean/explorer.html','The Foundation explorer']
  ];
  const intro='Open a statement and select the inputs or the claim. The highlighted claim can contain further conditions. The proof applies under its assumptions. The numerical solver and its physical interpretation need separate tests.';
  node.innerHTML=(list.length?para(intro)+'<div id="proof-stack">Loading statements…</div>':
    '<div class="cue">There is no direct Lean theorem for this instrument. The Science tab describes its checks and limitations.</div>')+
    section('Reproduce the check','<nav class="further sources">'+sources.map(([url,label])=>link(url,label)).join('')+'</nav>');
  const stack=$('proof-stack');
  if(!stack)return;
  let archive;
  try{archive=await load();}catch{archive=null;}
  if(!stack.isConnected)return;
  const sections=new Map();
  list.forEach((p,j)=>{
    const title=p.group||(i.id==='origin'?origins[j]:null)||i.title;
    if(!sections.has(title))sections.set(title,[]);
    sections.get(title).push(p);
  });
  const highlight=i.id==='origin'?topics[view]:null;
  const order=[...sections.keys()].sort((a,b)=>Number(b===highlight)-Number(a===highlight));
  stack.innerHTML=order.map((heading,k)=>{
    const content=sections.get(heading).map((p,j)=>lemma(p,archive?.declarations?.[p.decl],!j&&!k)).join('');
    return order.length>1?section(heading,content):content;
  }).join('');
  stack.addEventListener('click',e=>{
    const el=e.target.closest('[data-mark]');
    if(!el)return;
    const card=el.closest('.lemma');
    const active=el.getAttribute('aria-pressed')==='true'?'':el.dataset.mark;
    card.dataset.show=active;
    for(const b of card.querySelectorAll('[data-mark]'))b.setAttribute('aria-pressed',String(active===b.dataset.mark));
    const line=card.querySelector('.lean-code');
    const span=active?line.querySelector('.'+active):null;
    line.scrollTop=span?Math.max(0,span.offsetTop-16):0;
  });
}
