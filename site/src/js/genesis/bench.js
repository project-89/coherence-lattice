import {csv} from './engine.js';
import {$,btn,download,esc,link,para,reading,section} from './ui.js';
import {summarise} from './repeat.js';

function getNumber(id,low,high) {
  const value=$(id).valueAsNumber;
  if(!Number.isSafeInteger(value)||value<low||value>high)throw Error(`Choose an integer between ${low} and ${high}.`);
  return value;
}
function ticks(label,id,def,min,max) {
  return `<label class="tally">${esc(label)}<input type="number" id="${id}" min="${min}" max="${max}" step="1" value="${def}"></label>`;
}
function asTable(rows) {
  const keys=Object.keys(rows[0]);
  return csv(keys,rows.map(r=>keys.map(k=>r[k])));
}
export class Bench {
  constructor(api){this.api=api;}
  cancel() {
    this.worker?.terminate();
    this.worker=null;
    if($('cancel-sweep'))$('cancel-sweep').hidden=true;
  }
  invalidate(){
    this.cancel();
    this.rows=null;this.job=null;
    if($('sweep-result'))$('sweep-result').replaceChildren();
    if($('work-note'))$('work-note').textContent='';
  }
  render(node) {
    const s=this.api.session,t=s.active,i=s.instrument;
    const fields=i.controls||[];
    const max=i.end??50000;
    const choices=fields.map(c=>`<option value="${c.id}">${esc(c.label)}</option>`).join('');
    node.innerHTML=`<p>Export a recipe or run it again with one change. All calculations stay in your browser.</p>
      <div class="buttons">${btn('save-trial','Trial JSON','','outline','save') }${btn('image','Image','','outline','camera') }
      ${i.rows?btn('raw','Current table · CSV'):''}</div>
      ${section('Replay the history',para('Recompute from tick zero through the playhead. Include every intervened tick, even between samples.')+
        ticks('Sample every','interval',Math.max(1,Math.ceil(t.tick/10000)),1,1e7)+btn('exportSeries','Time series · CSV'))}
      ${section('Starting conditions',ticks('Seed','seed',t.tape.seed,0,4294967295)+btn('newSeed','Start with this seed')+
        para('Keeps the initial settings and incoming signal. Recorded interventions replay at their original ticks.'))}
      ${fields.length?section('Change one thing',para('Repeat the active trial at each initial setting, with the same seeds and recorded inputs. A later change to this control would invalidate the comparison.')+
        `<label class="tally">Control<select id="variable">${choices}</select></label><div id="series-values"></div>
        ${ticks('End tick','end',Math.min(i.end??120,max),0,max)}
        ${ticks('Seeds per setting','repeats',1,1,32)}
        <label class="tally">Reading<select id="endpoint">${Object.entries(i.metrics).map(([k,d])=>`<option value="${k}">${esc(d[0])}</option>`).join('')}</select></label>
        <p class="quiet">These are descriptive checks. Some instruments ignore the seed. Replaying the same recorded experiment does not add independent evidence.</p>
        <div class="buttons">${btn('sweep','Run sweep','','primary')}</div>`):''}
      <div id="work-note" role="status"></div>
      <button class="outline" data-cmd="cancel" id="cancel-sweep" hidden>Stop computation</button>
      <div id="sweep-result"></div>
      ${section('Share with an agent',para('Give your agent the guide and a trial JSON. It can reproduce the controls and read every endpoint without opening a browser.')+
        `<div class="buttons">${link('/data/genesis.json','Agent guide','button')}${btn('protocol','Copy trial prompt')}</div>`)}
    `;
    if(!fields.length)return;
    const list=()=>{
      this.invalidate();
      const c=fields.find(c=>c.id===$('variable').value);
      const choices=c.options||((typeof c.value==='boolean')?[[false,'Off'],[true,'On']]:null);
      $('series-values').innerHTML=choices?`<fieldset class="choose"><legend>Settings</legend>${choices.map(([v,label],j)=>`<label><input type="checkbox" name="rangeSet" value="${j}" ${j<3?'checked':''}>${esc(label)}</label>`).join('')}</fieldset>`:
        `<label class="knob">Values from ${c.min} to ${c.max}<input id="settings" type="text" value="${[...new Set([c.min,c.value,c.max])].join(', ')}" /></label>`;
      this.values=()=>choices?[...node.querySelectorAll('[name=rangeSet]:checked')].map(el=>choices[+el.value][0]):
        $('settings').value.split(',').map(s=>s.trim()).filter(Boolean).map(Number);
    };
    $('variable').onchange=list;list();
    for(const key of ['end','series-values','repeats'])$(key).oninput=()=>this.invalidate();
    $('endpoint').value=Object.keys(i.metrics).find(k=>k!=='count'&&t.read()[k]!==null)||Object.keys(i.metrics)[0];
    $('endpoint').onchange=()=>{if(this.rows)this.results();};
    this.rows=null;
  }
  results(){
    const c=this.api.session.instrument;
    const key=$('endpoint').value,def=c.metrics[key];
    const label=c.controls.find(x=>x.id===this.job.sweep.key).label;
    const rows=summarise(this.rows,key);
    const vals=rows.flatMap(r=>[r.min,r.max]).filter(Number.isFinite);
    const limit=Math.max(1e-16,...vals.map(Math.abs));
    $('sweep-result').innerHTML=`<div class="part"><h3>${esc(def[0])} by ${esc(label)}</h3><p class="quiet">Mean at tick ${this.job.sweep.steps}. Bars show magnitude. Labels retain the sign and full observed range.</p>
      ${rows.map(r=>`<div class="bar">
        <b>${esc(r.setting)}</b><span>${r.n?esc(reading(def,r.mean)):'No reading'}</span>
        <meter min="0" max="${limit}" value="${Math.abs(r.mean||0)}"></meter>
        <small>${r.n} present · ${esc(reading(def,r.min))} to ${esc(reading(def,r.max))}</small></div>`).join('')}
      <div class="buttons">${btn('rows','All rows · CSV') }${btn('spec','Recipe and rows · JSON')}</div></div>`;
  }
  run(sweep){
    this.cancel();
    const s=this.api.session;
    const job=sweep?{trial:s.active.snapshot(),sweep,fingerprint:s.build,side:s.ref?(s.active===s.ref?'A':'B'):null}
      :{trial:s.run.snapshot(),reference:s.ref?.snapshot()||null,every:getNumber('interval',1,1e7)};
    if(!sweep&&job.trial.cursor/job.every>1e5)throw Error('Choose a larger sample interval to stay below 100,000 rows.');
    if(sweep&&(!sweep.values.length||sweep.values.length>32))throw Error('Choose between one and 32 settings.');
    const note=$('work-note');
    note.textContent='Replaying from the seed…';
    const worker=this.worker=new Worker(new URL('./research-worker.js',import.meta.url),{type:'module'});
    $('cancel-sweep').hidden=false;
    worker.onerror=()=>{if(worker!==this.worker)return;note.textContent='The research worker could not start.';this.cancel();};
    worker.onmessage=({data})=>{
      if(this.worker!==worker)return;
      if(data.progress){note.textContent='Recomputed '+data.progress+' rows.';return;}
      this.cancel();
      if(data.error){note.textContent=data.error;return;}
      note.textContent='Recomputed '+data.rows.length+' rows.';
      if(!sweep)download(s.instrument.id+'-history.csv',asTable(data.rows),'text/csv');
      else {this.rows=data.rows;this.job=job;this.results();}
    };
    this.worker.postMessage(job);
  }
  async handle(button) {
    const s=this.api.session,i=s.instrument;
    try {
      switch(button.dataset.cmd){
        case 'save-trial':return download(i.id+'-trial.json',JSON.stringify(s.record(i.title),null,2));
        case 'raw':{
          const {columns,rows}=i.rows(s.active.state,s.active.params,s.view);
          return download(i.id+'-'+s.tick+'.csv',csv(columns,rows),'text/csv');
        }
        case 'newSeed':
          s.start({initial:s.active.tape.initial,seed:getNumber('seed',0,4294967295),events:s.active.tape.events,carry:s.active.tape.carry});
          this.api.redraw();this.api.toggle(false);return;
        case 'sweep':this.invalidate();return this.run({key:$('variable').value,values:this.values(),
          repeats:getNumber('repeats',1,32),steps:getNumber('end',0,i.end??50000)});
        case 'cancel':this.cancel();$('work-note').textContent='Computation stopped.';return;
        case 'exportSeries':return this.run(null);
        case 'rows':return download(i.id+'-sweep.csv',asTable(this.rows),'text/csv');
        case 'spec':return download(i.id+'-sweep.json',JSON.stringify({...this.job,rows:this.rows},null,2));
        case 'protocol':{
          const source=location.protocol==='file:'?'public/data/genesis.json in the Genesis folder':location.origin+'/data/genesis.json';
          const msg=`Read ${source}. Load the ${i.id} instrument and reconstruct the attached trial from seed, transfer and ordered events with the matching model revision. Explain the controls and limitations, recompute its final readings, and propose one falsifiable comparison. Keep Lean claims separate from numerical and recorded evidence.`;
          await navigator.clipboard.writeText(msg);
          $('work-note').textContent='Prompt copied. Attach the trial JSON.';
        }
      }
    }catch(e){$('work-note').textContent=e.message;}
  }
}
