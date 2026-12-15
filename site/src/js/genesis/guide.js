import {proofs,statement} from './proofs.js';
import {kinds} from './atlas.js';
import {comparisons} from './pairs.js';
import {mountMath} from './symbols.js';
import {installPad} from './workbook.js';
import {$,btn,changePressed,esc,icon,link,notify,number,panelBtn,para,reading,section} from './ui.js';
import {Bench} from './bench.js';

const tabs={learn:'Learn',tune:'Controls',readings:'Measure',method:'Science',proofs:'Lean',lab:'Research'};
const labels={learn:'Field guide',tune:'Experiment',readings:'Instruments',method:'How it works',proofs:'The proof desk',lab:'Research bench'};
const types={
  model:'Live model · Preliminary / exploratory',
  hybrid:'Model and recorded data · Preliminary / exploratory',
  reference:'Reference model · Interactive illustration',
  replay:'Recorded run · Preliminary / exploratory'
};
export const blurb=i=>`<div class="eyebrow">${esc(i.title)}</div><p class="premise">${esc(i.science.principle)}</p>`;
const guidance=t=>`<div class="cue">${esc(t)}</div>`;
const links=l=>`<nav class="further">${(l||[]).map(x=>link(x.url,x.label)+icon('arrow')).join('')}</nav>`;

function matched(ins){
  const c=comparisons[ins.id];
  return c?`<button class="recipe" data-cmd="pair">
    <strong>${esc(c.button)}${icon('fork')}</strong><span>${esc(c.lead)}</span>
    <small>New comparison · A / ${esc(c.labels[0])} · B / ${esc(c.labels[1])}</small></button>`:'';
}
function experiments(ins) {
  const rows=(ins.presets||[]).map((p,k)=>`<button data-cmd="preset" data-id="${k}" class="recipe">
    <strong>${esc(p.title)}${icon('reset')}</strong><span>${esc(p.try)}</span><small>${esc(p.notice)}</small></button>`);
  return rows.length?section('Try a different start',para('Each choice starts a new trial. Your earlier run stays in the notebook.')+rows.join('')):'';
}
function field(c,v) {
  const key='c-'+c.id;
  const meta=`id="${key}" data-knob="${c.id}" aria-describedby="${key}-help"`;
  const toggle=typeof c.value==='boolean';
  const widget=c.options?`<select ${meta}>${c.options.map(([k,t])=>`<option value="${esc(k)}"${v===k?' selected':''}>${esc(t)}</option>`).join('')}</select>`:
    toggle?`<input ${meta} type="checkbox" ${v?'checked':''}>`:
      `<input ${meta} type="range" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}">`;
  return `<div class="knob ${toggle?'switch':''}">
    <label for="${key}">${esc(c.label)}${c.restart?'<span title="Starts again at tick zero" class="restart">Restart</span>':''}</label>
    ${!toggle&&!c.options?`<span class="precise"><input type="number" id="out-${key}" data-exact="${c.id}" aria-label="${esc(c.label)} in numbers" aria-describedby="${key}-help" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}" required>${esc(c.unit)}</span>`:''}
    ${widget}<small id="${key}-help">${esc(c.help)}</small></div>`;
}
function tune(session) {
  const ins=session.instrument, knobs=ins.controls||[];
  const controls=list=>list.map(c=>field(c,session.active.params[c.id])).join('');
  const advanced=knobs.filter(c=>c.advanced);
  const buttons=(ins.actions||[]).map(a=>`<button class="outline" title="${esc(a.help)}" data-cmd="act" data-id="${a.id}">${esc(a.label)}</button>`);
  return (session.ref?`<p>Editing <strong>${session.selection==='both'?'both trials':'trial '+session.selection}</strong>. Choose A, B or Both above the fields.</p>
      <div class="buttons">${btn('keepA','Keep A')}${btn('unsplit','Keep B')}</div>`:'')+
    (!session.ref?matched(ins):'')+
    (ins.point?guidance(ins.point):'')+
    (buttons.length?`<div class="buttons">${buttons.join('')}</div>`:'')+
    controls(knobs.filter(c=>!c.advanced))+
    (advanced.length?`<details class="more"><summary>More controls</summary>${controls(advanced)}</details>`:'')+
    section('Repeat the experiment',`<div class="buttons">${panelBtn('lab','Seed and sweep') }${btn('fresh','Start over')}</div>`)+experiments(ins);
}

function learn(ins,session) {
  return blurb(ins)+(session.transfer?guidance(session.transfer):'')+
    (!session.ref?matched(ins):'')+
    `<ol class="steps">${ins.steps.map(a=>`<li><h4>${esc(a.title)}</h4>${para(a.try)}<small>${esc(a.notice)}</small></li>`).join('')}</ol>`+
    section('An open question',para(ins.science.challenge)+`<div class="buttons">${panelBtn('method','See the maths') }${panelBtn('tune','Try the controls')}</div>`)+
    (ins.science.links?.length?section('Keep learning',links(ins.science.links)):'')+experiments(ins);
}
function method(ins,view) {
  const {science:g}=ins;
  const focus=ins.id==='origin'?({lens:3,future:4,trace:2,sectors:2,estuary:5})[view]:ins.equationFocus?.[view];
  const maths=(g.equations||[]).map((eq,index)=>({eq,index}))
    .sort((a,b)=>Number(b.index===focus)-Number(a.index===focus))
    .map(({eq,index})=>`<article class="equation" data-eq="${index}">
    <div class="math-block"><div class="eq-status-row"><span class="status-pill preliminary">${esc(types[ins.kind])}</span></div>
    <div class="math-drawing"></div></div>
    <div class="accessible-terms"></div>
    <div class="explain-term" aria-live="polite"></div>
    ${para(eq.note)}</article>`).join('');
  const front=ins.id==='origin'?({future:'How a forecast works',estuary:'The estuary'})[view]:null;
  const active=(g.sections||[]).find(([heading])=>front===heading);
  const setup=active?`<details class="more"><summary>${esc(active[0])} · full method</summary>${para(active[1])}</details>`:'';
  return blurb(ins)+setup+(maths?`<p class="quiet">Select a coloured symbol to learn its name and what it does.</p>${maths}`:'')+
    section('How the numbers are made',para(g.method))+
    (g.sections||[]).filter(e=>e!==active).map(([title,text])=>section(title,para(text))).join('')+
    section('What stays open',para(g.limits))+
    (g.proofs?.length?section('Check the mathematics',para('Inspect the exact statement and its hypotheses in Lean.')+panelBtn('proofs','Open the proof desk')):'')+
    section('Follow the evidence',links([...(g.sources||[]),{url:'/data/genesis.json',label:'Machine-readable guide'}]))+
    section('Challenge this result',para(g.challenge)+panelBtn('lab','Design a repeat'));
}

function readings(session) {
  const ins=session.instrument;
  // Surface measurements belonging to the view first. Keep null readings
  // available for inspection when their event has not happened yet.
  const first=ins.id==='origin'?({
    estuary:['tended','days','watered','held','incorrect','preference','tolerance','pressure','instant','converted','bankGap','coral','violet'],
    lens:['lost','unguarded','representatives','leafWidth','leafRadius','headroom','excess'],
    future:['covered','missed','blindMissed','issued','due','predictions','withdrawn'],
    sectors:['trace','echo','matched','age'],trace:['trace','echo','matched','age']
  })[session.view]||[]:ins.metricOrder?.[session.view]||[];
  const now=session.active.read();
  const weight=key=>first.includes(key)?first.indexOf(key):first.length+Number(now[key]==null);
  const metrics=Object.entries(ins.metrics).sort(([a],[b])=>weight(a)-weight(b));
  return `<div class="eyebrow">${esc(kinds[ins.kind])} · ${esc(ins.initialLabel?.(session.active.params,session.active.tape.seed)??('Seed '+session.active.tape.seed))}</div>
    <p class="field-note" id="probe"></p>
    <label class="chart-control">Plot <select id="chart-key">${metrics.map(([key,v])=>`<option value="${key}">${esc(v[0])}</option>`).join('')}</select></label>
    <canvas id="chart" height="146" role="img" aria-label="Recent readings over time"></canvas>
    <div class="chart-key" id="chart-caption"></div>
    ${session.ref?'<p class="quiet">A is gold. B is blue. The third reading is B minus A.</p>':''}
    <div class="measurements">${metrics.map(([k,d])=>`<div class="measurement">
      <div><b>${esc(d[0])}</b><output data-value="${esc(k)}"></output></div>
      <small>${esc(d[3])}</small></div>`).join('')}</div>
    <div class="buttons">${panelBtn('lab','Export data') }${btn('image','Save image','','outline','camera')}</div>`;
}

function chart(data,key,paired){
  const canvas=$('chart');
  if(!canvas||!data.length)return;
  const c=canvas.getContext('2d');
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  const values=data.flatMap(x=>x.values.map(r=>r[key])).filter(Number.isFinite);
  const caption=$('chart-caption');
  if(!values.length){caption.textContent='No reading at these times.';return;}
  let lo=Math.min(...values),hi=Math.max(...values);
  const start=data[0].time, end=data.at(-1).time;
  caption.textContent=`Ticks ${start} – ${end} · ${data.length} display samples`;
  const unit=lo===hi?Math.max(.0001,Math.abs(lo)*.08):.068*(hi-lo);
  lo-=unit;hi+=unit;
  c.font='10px "IBM Plex Mono", monospace';c.textBaseline='middle';c.fillStyle='#a0b8c7';
  for(let i=0;i<=2;i++){
    const py=12+(h-24)*i/2;
    c.beginPath();c.moveTo(68,py);c.lineTo(w-6,py);c.strokeStyle='#223948';c.lineWidth=1;c.stroke();
    c.fillText(number(hi-(hi-lo)*i/2,4),2,py,62);
  }
  for(const index of paired?[0,1]:[0]) {
    c.strokeStyle=c.fillStyle=(paired&&index)?'#84e5e2':'#f5d19b';c.lineWidth=1.65;
    let point=false,last;
    c.beginPath();
    for(const {time,values} of data){
      const v=values[index]?.[key];
      if(!Number.isFinite(v)){point=false;continue;}
      last=[68+(w-76)*(time-start)/Math.max(1,end-start),12+(h-24)*(hi-v)/(hi-lo)];
      if(point)c.lineTo(...last);else c.moveTo(...last);
      point=true;
    }
    c.stroke();
    if(last){c.beginPath();c.arc(...last,3,0,2*Math.PI);c.fill();}
  }
}

export class Guide {
  constructor(api) {
    this.api=api;
    this.session=api.session;
    this.bench=new Bench(api);
    this.tab='';
    this.trace=[];
    this.lastRender=0;
    const body=$('panel-body');
    const change=e=>{
      const el=e.target;
      if(el.id==='chart-key')this.update(true);
      const key=el.dataset.knob||el.dataset.exact;
      if(!key)return;
      const c=this.session.instrument.controls.find(c=>c.id===key);
      if(el.dataset.exact){
        if(e.type==='input')return;
        if(!el.validity.valid){
          notify(el.validationMessage||'Choose a value in the displayed range.');
          el.value=this.session.active.params[key];
          return;
        }
        $('c-'+key).value=el.value;
      }
      const value=el.type==='checkbox'?el.checked:c.options?el.value:el.valueAsNumber;
      if(el.type==='range')$('out-'+el.id).value=el.value;
      if(e.type==='input'&&(el.type!=='range'||c.restart))return;
      if(this.session.controlsForSelection().every(t=>t.params[c.id]===value))return;
      this.api.dispatch({id:'param',key:c.id,value});
    };
    body.addEventListener('input',change);body.addEventListener('change',change);
    body.addEventListener('keydown',e=>{
      if(e.target.dataset.exact&&e.key==='Enter')e.target.blur();
    });
  }
  close(focus=true) {
    const old=this.tab;
    this.bench.cancel();
    this.tab='';
    $('panel').hidden=true;
    document.body.classList.remove('open');
    document.querySelectorAll('.tools [data-panel]').forEach(x=>changePressed(x,false));
    if(focus&&old)document.querySelector('.tools [data-panel="'+old+'"]')?.focus({preventScroll:true});
  }
  refresh(){if(this.tab)this.show(this.tab,true);}
  clearTrace(){this.trace.length=0;}
  show(tab,keep=false) {
    if(!tabs[tab])return;
    const s=this.session,i=s.instrument,node=$('panel-body');
    if(this.tab==='lab')this.bench.cancel();
    this.tab=tab;
    const scroll=keep?node.scrollTop:0;
    $('panel').hidden=false;
    document.body.classList.add('open');
    $('panel-title').textContent=labels[tab];
    $('tabs').innerHTML=Object.entries(tabs).map(([id,v])=>panelBtn(id,v,'tab')).join('');
    document.querySelectorAll('.tools [data-panel],#tabs [data-panel]').forEach(x=>changePressed(x,x.dataset.panel===tab));
    if(tab==='proofs')proofs(i,node,s.view).catch(this.api.fail);
    else if(tab==='lab')this.bench.render(node);
    else node.innerHTML={learn:()=>learn(i,s),tune:()=>tune(s),method:()=>method(i,s.view),readings:()=>readings(s)}[tab]();
    if(tab==='method'){
      mountMath(node,i);
      for(const article of node.querySelectorAll('[data-eq]')){
        const pad=i.science.equations[+article.dataset.eq].pad;
        if(pad)installPad(article,pad);
      }
    }
    if(tab==='readings') {
      const values=s.active.read();
      const key=(i.id==='origin'&&({lens:'lost',future:'covered',estuary:'tended'})[s.view])||comparisons[s.pair]?.metric||i.metricOrder?.[s.view]?.find(k=>values[k]!=null)||Object.keys(i.metrics).find(k=>k!=='count'&&values[k]!=null);
      if(key)$('chart-key').value=key;
    }
    this.syncControls();
    node.scrollTop=scroll;
    if(!keep)$('panel-title').focus({preventScroll:true});
    this.update(true);
  }
  syncControls() {
    if(this.tab!=='tune')return;
    const t=this.session.active;
    const arms=this.session.controlsForSelection();
    for(const button of $('panel-body').querySelectorAll('[data-cmd=act]')){
      const action=t.instrument.actions.find(a=>a.id===button.dataset.id);
      button.hidden=!!action?.available&&!arms.every(a=>action.available(a.state,a.params));
    }
    for(const c of t.instrument.controls||[]){
      const element=$('c-'+c.id);
      const number=$('out-c-'+c.id);
      if(element&&c.available)element.closest('.knob').hidden=!arms.every(a=>c.available(a.state,a.params));
      if(!element||element===document.activeElement||number===document.activeElement)continue;
      const value=t.params[c.id];
      if(typeof value==='boolean')element.checked=value;
      else if(element.value!==String(value))element.value=value;
      if(number)number.value=value;
    }
  }
  update(force=false) {
    const s=this.session,time=s.tick;
    if(!force&&performance.now()-this.lastRender<90)return;
    this.lastRender=performance.now();
    const values=s.runs().map(t=>({...t.read()}));
    if(this.trace.at(-1)?.time>time)this.clearTrace();
    if(this.trace.at(-1)?.time===time)this.trace.pop();
    this.trace.push({time,values});
    if(this.trace.length>512)this.trace.shift();
    if(this.tab==='readings'){
      const t=s.active;
      $('probe').textContent=t.instrument.probe?.(t.state,t.params,s.view)||'These readings follow the model clock. Pausing freezes the display.';
      for(const out of document.querySelectorAll('[data-value]')){
        const k=out.dataset.value,d=t.instrument.metrics[k];
        const a=values[0][k],b=values[1]?.[k];
        out.textContent=values.length===1?reading(d,a):`${reading(d,a)}  /  ${reading(d,b)}  /  ${reading(d,a==null||b==null?null:b-a)}`;
      }
      chart(this.trace,$('chart-key').value,!!s.ref);
    }
  }
  async handle(button) {
    const {cmd,decl}=button.dataset;
    if(cmd==='fresh'){
      this.session.start({initial:{}});
      this.api.redraw();this.api.toggle(false);
      return;
    }
    if(cmd==='copyProof'){
      const text=await statement(decl);
      if(text)await navigator.clipboard.writeText(text);
      notify('Statement copied.');
      return;
    }
    return this.bench.handle(button);
  }
}
