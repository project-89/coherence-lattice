import {makeCard,unpackCard,publicTrial} from './postcard.js';
import {offerButton,explainTransfer,offers,originName,transferList} from './transfers.js';
import {labs,kinds,byId,urlOf} from './atlas.js';
import {tripsMenu} from './trip.js';
import {$,btn,esc,link,icon,section,number,notify,download,showDialog,copy} from './ui.js';

function constellation(lab,n) {
  const range=(length,draw)=>Array.from({length},(_,i)=>draw(i)).join('');
  const ring=(rx,ry,angle,x=0,y=0,alpha=.6)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${angle})" opacity="${alpha}"/>`;
  const star=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
  const pattern=[
    ()=>range(14,j=>ring(23+j*1.5,11+j,j*5))+star(21,-17,5),
    ()=>range(6,i=>range(5,j=>ring(12+j,12+j,i*60,21,0,.34)))+ring(8,8,0),
    ()=>range(19,j=>ring(22+j*1.5,6+j*.37,-18,0,0,.37))+ring(21,21,0)+star(-19,-14,2.7),
    ()=>range(11,j=>ring(36,10,180*j/11))+star(0,0,5),
    ()=>range(14,j=>ring(22,12+3*Math.sin(j),j*360/14,17,0,.65)),
    ()=>range(7,j=>ring(14+3*j,6+j*4,j*13))+range(20,j=>star(27*Math.cos(j*1.9),26*Math.sin(j*1.9),1)),
    ()=>range(26,j=>ring(12+j*.92,10+j*.3,7*j,0,12,.4))
  ];
  return `<svg class="constellation" viewBox="-55 -55 110 110" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".74" style="color:${lab.tint}">${pattern[n%pattern.length]()}</svg>`;
}

function catalogue(s) {
  return `<div class="atlas-intro"><div><h3>Follow one question.</h3>
      <p>Take a guided field trip or choose an experiment of your own.</p></div>
      <div class="buttons">${offerButton(s)}<button class="primary" data-cmd="journey">Watch a world grow ${icon('arrow')}</button></div></div>
    ${tripsMenu()}
    <h3 class="all-rooms">Choose an experiment</h3>
    <div class="atlas-nav">${labs.map(l=>`<button class="outline" data-cmd="chapter" data-id="${l.id}">${l.label}</button>`).join('')}</div>
    <div class="catalogue">${labs.map((l,n)=>`<section id="lab-${l.id}" class="chapter" style="--tint:${l.tint}">
      <header>${constellation(l,n)}<div><div class="eyebrow">0${n+1} · ${esc(l.label)}</div><h3>${esc(l.title)}</h3><p>${esc(l.entry)}</p></div></header>
      <div class="stations">${l.items.map(i=>`<button class="station" data-cmd="scene" data-id="${i.id}" ${i===s.instrument?'aria-current="page"':''}>
        <span><b>${esc(i.title)}</b><small>${esc(kinds[i.kind])}${s.history.has(i.id)?' · visited':''}</small><em>${esc(i.question)}</em></span>${icon('forward')}</button>`).join('')}</div></section>`).join('')}</div>
    <div class="cue">Each instrument labels what it simulates or replays. Some pass a measured state forward. A new model introduces its own rules and initial conditions.</div>
    <div class="buttons">${btn('info','The vision') }${link('/genesis/film/','Watch the film','button')}${link('/learn/','Learning path','button')}${link('/physics/journey/','Physics course','button')}${link('/agents/','Bring an agent','button')}</div>`;
}

function info() {
  return `<div class="eyebrow">Genesis · An open laboratory</div>
    <h3 class="large">What could a world remember?</h3>
    <p>One light can mark time. Two can change each other. If the change lasts, a future visitor arrives in a slightly different world. We built Genesis so anyone could ask how far that idea reaches.</p>
    <p>Our interest is in the physical organization behind learning. Our hope is that anyone with an ordinary computer can explore it, examine the evidence and challenge the answer.</p>
    <div class="buttons">${link('/genesis/vision/','Read the vision','button')}${link('/genesis/film/','Watch the film','button')}${link('/output/pdf/Genesis.pdf','Illustrated PDF','button')}${link('/study/','Study the ideas','button')}</div>
    ${section('How to explore',`<ol>
      <li><b>Explore</b> opens the atlas. Each field trip pauses for a question before playing a reproducible experiment. Choose Map to move between stops. Change the experiment at any time to explore freely.</li>
      <li>Touch a field when invited. Drag a 3D scene to orbit and pinch to zoom.</li>
      <li><b>Rewind</b> moves to the beginning, keeping every intervention. Use Controls to start a clean trial. Changing a past instant saves the original future.</li>
      <li><b>Compare</b> opens two identical copies of the present. Choose B to change one. Choose Both to apply a common signal. For a prepared comparison, pick the fork at the top of <b>Controls</b>.</li>
      <li><b>Learn</b> offers a guided experiment. <b>Measure</b> shows the readings. <b>Science</b> connects each symbol to the method, evidence and limits.</li>
      <li><b>Research</b> can repeat a trial over a range of initial settings, download the raw readings and prepare a request for your agent.</li>
    </ol>`)}
    ${section('A world on your device',`<p>Genesis runs as fast as the device allows. Speed sets a playback target. It never changes the integration step. Hidden pages pause. Reduced motion starts paused. Sound uses local sine tones when enabled.</p>
    <p>The notebook lives in this browser. Download trials to keep them safe. Nothing is sent to a server by the instrument. A shared link embeds a public recipe and excludes notebook notes.</p>
    ${location.protocol==='file:'?'<p>Offline edition. All experiments and proof extracts work here. Links to courses and repositories need an internet connection. Local file storage varies by browser.</p>':'<div class="buttons"><a class="button" href="/downloads/Genesis.zip" download>Take Genesis offline ↓</a></div><p>Includes the app, runner, source, numerical data and illustrated essay. Unzip it and open Genesis.html.</p>'}`)}
    ${section('Keys',`<p>Space to play or pause. Left and right arrows to step. R to rewind. F to compare. A for the atlas. L for the notebook. M to measure. Escape closes a panel.</p><p>When the field has focus, use arrows to position a touch and Enter to apply it. Shift and arrows rotate a camera. Use + and − to zoom.</p>`)}
    <div class="buttons">${link('/','Coherence Lattice','button')}${link('/contribute/','Research with us','button')}${link('/data/genesis.json','Agent guide','button')}</div>`;
}
function branchRow(row,library) {
  const ancestor=library.get(row.parent?.key);
  const i=byId.get(row.trial.scene);
  return `<div class="book-row" data-entry="${esc(row.key)}">
    ${ancestor?`<small>↳ ${esc(ancestor.title)} at tick ${row.parent.tick}</small>`:''}
    <div><strong>${esc(row.title)}</strong><small>${esc(i.title)} · ${row.trial.cursor} ticks · seed ${row.trial.seed}${row.reference?' · A / B':''} · ${esc(new Date(row.created).toLocaleString())}</small></div>
    ${row.notes?`<p>${esc(row.notes)}</p>`:''}
    <div class="buttons">${btn('load','Open') }${btn('savefile','Download') }${btn('delete','Remove','','subtle')}</div></div>`;
}
function cardForm(s) {
  const last=s.instrument.end??Math.max(50000,s.tick);
  if(last<1)return '';
  const end=s.tick||Math.min(120,last);
  const field=(name,label,value,min,max)=>`<label class="entry">${label}
    <input id="card-${name}" type="number" min="${min}" max="${max}" value="${value}" step="1" inputmode="numeric"></label>`;
  return `<details class="card-options"><summary>Send a moving picture</summary>
    <p>Save a short animation. Anyone can open the original WebP here and continue the experiment. Sharing services may remove the replay when they resize a picture.</p>
    <div class="card-range">${field('from','First tick',Math.max(0,end-120),0,last-1)}
      ${field('to','Last tick',end,1,last)}${field('frames','Frames',72,2,120)}</div>
    <div class="buttons">${btn('postcard','Export animation','','primary','camera')}${btn('cancelCard','Cancel','hidden')}</div>
    <p id="card-progress" role="status" class="quiet">Genesis samples the chosen interval. The file includes the full trial recipe${s.ref?' for both sides':''}, including actions outside these ticks. Your title and notes stay private.</p>
  </details>`;
}
export class Reader {
  constructor(api){
    this.api=api;
    this.session=api.session;
    this.book=api.book;
    $('reader').addEventListener('close',()=>this.card?.abort());
    $('import-trial').onchange=async e=>{
      const file=e.target.files[0];
      if(!file)return;
      e.target.value='';
      try{
        const card=/\.webp$/i.test(file.name)||file.type==='image/webp'?unpackCard(new Uint8Array(await file.arrayBuffer())):null;
        const data=card?card.recipe:JSON.parse(await file.text());
        if(!data.trial&&!data.scene)throw Error('Choose a Genesis trial JSON or original WebP.');
        await api.open(data);
        if(card&&this.session.instrument.id===data.trial.scene&&this.session.tick===data.trial.cursor)
          notify('Picture opened at tick '+card.ticks[0]+'. Play through tick '+card.ticks.at(-1)+'.');
      }catch(err){this.error(err.message);}
    };
  }
  error(message) {
    if(!$('reader').open){notify(message);return;}
    let node=$('modal-error');
    if(!node){node=document.createElement('div');node.className='cue';node.id='modal-error';node.setAttribute('role','alert');$('reader-body').prepend(node);}
    node.textContent=message;
    $('reader-body').scrollTop=0;
  }
  offerResume(){
    if(!this.resume?.row||!byId.has(this.resume.row.trial.scene))return;
    const button=document.querySelector('[data-cmd=notebook]');
    button.dataset.resume='true';
    button.title='Open notebook to resume your last world';
  }
  transfer(next,carry) {
    this.card?.abort();
    this.api.toggle(false);
    this.carry=carry;
    const t=this.session.active;
    const landing=next.id==='organism'&&t.instrument.id==='origin'&&carry.family==='garden'&&t.state.estuary;
    const mapping=next.id==='bond-clock'?' The first sample sets the starting electronic angle. The other samples do not enter the calculation.':'';
    const transfer=explainTransfer(t,carry)+mapping+(landing?' Current garden pressure is '+number(t.read().pressure,6)+'.':'');
    this.label=originName(this.session)+' · '+transfer;
    const d=carry.profile.map((a,j)=>`${j?'L':'M'}${j*14+6} ${49-41*a}`).join('');
    showDialog('Take a signal with you?',`<div class="eyebrow">${esc(t.instrument.title)} → ${esc(next.title)}</div>
      <svg viewBox="0 0 446 98" width="100%" class="transfer" role="img" aria-label="Thirty-two normalized angles">
        <path d="M0 49H446" stroke="#466273"/><path d="${d}" stroke="#85dfd5" stroke-width="2" fill="none"/></svg>
      <p>${transfer}</p><p class="quiet">This starts a new model from a limited input. The connection between the two physical systems is a hypothesis.</p>
      <div class="buttons">${btn('carry','Take the signal',`data-id="${next.id}"`,'primary')}${btn('scene','Fresh start',`data-id="${next.id}"`)}</div>`);
  }
  show(kind) {
    this.card?.abort();
    this.api.toggle(false);
    if(kind==='atlas')showDialog('Atlas of experiments',catalogue(this.session),'atlas');
    if(kind==='ports')showDialog('Take a signal',transferList(this.session),'notebook');
    if(kind==='info')showDialog('About this world',info(),'about');
    if(kind==='notebook')this.notebook();
  }
  notebook(){
    this.card?.abort();
    const s=this.session,t=s.active,book=this.book;
    showDialog('Your notebook',`<p class="eyebrow">${esc(t.instrument.title)} · Tick ${s.tick}</p>
      <label class="entry">Name this moment<input type="text" id="note-title" maxlength="120" value="${esc(t.instrument.title+' · '+s.tick)}"></label>
      <label class="entry">What did you expect? What changed?<textarea id="note-text" rows="3" maxlength="12000"></textarea></label>
      <div class="buttons">${btn('save','Save here','','primary') }${btn('export','Download JSON') }${btn('share','Copy replay link','','outline','link')}</div>
      <p class="quiet">${book.local?'Saved worlds live on this device.':'Local storage unavailable. Download a file before closing this tab.'} The replay link omits your private notes.</p>
      <div id="share-result" role="status"></div>
      ${cardForm(s)}
      ${section('Return to a world',`<div class="buttons">${btn('import','Open JSON or WebP') }${this.resume?.row&&byId.has(this.resume.row.trial.scene)?btn('resume','Resume '+byId.get(this.resume.row.trial.scene).title+' · '+this.resume.row.trial.cursor):''}${btn('image','Save image')}</div>
      ${book.sorted().map(row=>branchRow(row,book.items)).join('')||'<p class="quiet">Saved trials and earlier branches will appear here.</p>'}`)}
      <div class="buttons">${offerButton(s)}</div>
      ${section('In this visit',`<div class="buttons">${Array.from(s.history,([key,row])=>btn('visit',byId.get(key).title+' · '+row.trial.cursor,`data-id="${key}"`)).join('')||'No earlier instruments.'}</div>`)}
      <div class="buttons"><button data-panel="lab" class="outline">Research bench</button>${link('/data/genesis.json','Agent guide','button')}</div>`,'notebook');
  }
  async postcard(button) {
    const ctl=this.card=new AbortController();
    const s=this.session;
    const inputs=['from','to','frames'].map(key=>$('card-'+key));
    const [from,to,frames]=inputs.map(i=>i.valueAsNumber);
    const status=$('card-progress');
    const cancel=$('reader').querySelector('[data-cmd=cancelCard]');
    const busy=on=>{for(const el of [...inputs,button])el.disabled=on;cancel.hidden=!on;};
    const progress=(n,max)=>status.textContent=`Making frame ${n} of ${max}…`;
    busy(true);
    status.textContent='Replaying this experiment…';
    try{
      const blob=await makeCard(s,from,to,frames,{signal:ctl.signal,progress});
      if(!blob){status.textContent='Export cancelled.';return;}
      download(s.instrument.id+'-'+from+'-'+to+'.webp',blob);
      status.textContent='Saved. To play again in Genesis, choose Open JSON or WebP below.';
    }catch(e){
      status.textContent=e.message;
    }finally{
      busy(false);
      if(this.card===ctl)this.card=null;
    }
  }
  async share() {
    const row=publicTrial(this.session);
    const data=new TextEncoder().encode(JSON.stringify(row));
    const el=$('share-result');
    if(data.length>11000){
      el.textContent='This history is too large for a reliable URL. Download the JSON and send the file instead.';return;
    }
    const hash=btoa(String.fromCharCode(...data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    const origin=location.protocol==='file:'?new URL(document.querySelector('link[rel=canonical]').href).origin:location.origin;
    const url=origin+urlOf(row.trial.scene)+'#trial='+hash;
    const ok=await copy(url);
    el.innerHTML=`<label class="entry">${ok?'Copied.':'Copy this replay URL.'} ${location.protocol==='file:'?'Web replay needs the published site. Share the JSON to work offline.':['127.0.0.1','localhost'].includes(location.hostname)?'This preview link opens locally. Use the file to share across devices.':''}<input value="${esc(url)}" readonly></label>`;
    el.querySelector('input').select();
  }
  async handle(button) {
    const {cmd,id}=button.dataset;
    const key=button.closest('[data-entry]')?.dataset.entry;
    const row=this.book.items.get(key);
    switch(cmd){
      case 'chapter':$('lab-'+id).scrollIntoView({block:'start'});return;
      case 'journey':return this.api.go('origin',{initial:{journey:true,size:'320'},address:urlOf('origin')+'&preset=4',play:true});
      case 'port':{
        const pick=offers(this.session).find(o=>o.target.id===id&&o.carry.family===button.dataset.input);
        if(pick)return this.transfer(pick.target,pick.carry);
        break;
      }
      case 'scene':
        if(button.closest('.catalogue')){
          if(id===this.session.instrument.id)return $('reader').close();
          const next=byId.get(id),signal=this.session.sendTo(next);
          if(signal)return this.transfer(next,signal);
        }
        return this.api.go(id);
      case 'carry':{
        button.disabled=true;
        const s=this.session;
        const seed=s.active.tape.seed;
        const arrive=id==='organism'&&s.instrument.id==='origin'&&this.carry.family==='garden'&&s.active.state.estuary;
        await s.checkpoint('Transferred · '+originName(s));
        const parent=s.parent;
        await this.api.go(id,{carry:this.carry,transfer:this.label,seed,play:false,panel:arrive?'readings':undefined});
        if(s.instrument.id===id)s.parent=parent;
        break;
      }
      case 'visit':return this.api.open(this.session.history.get(id));
      case 'resume':return this.api.open(this.resume.row,this.build&&this.resume.build===this.build?this.resume.fast:null);
      case 'postcard':return this.postcard(button);
      case 'cancelCard':return this.card?.abort();
      case 'share':return this.share();
      case 'load':return this.api.open(row);
      case 'import':$('import-trial').click();return;
      case 'savefile':return download(row.trial.scene+'.json',JSON.stringify(row,null,2));
      case 'delete':
        if(button.dataset.sure!=='yes'){button.dataset.sure='yes';button.textContent='Remove from this device?';return;}
        await this.book.forget(key);this.notebook();return;
      case 'export':case 'save':{
        const name=$('note-title').value,notes=$('note-text').value;
        if(cmd==='export')return download(this.session.instrument.id+'.json',JSON.stringify(this.session.record(name,notes),null,2));
        const saved=await this.session.checkpoint(name,notes);
        this.notebook();
        $('share-result').textContent=saved?'Saved on this device.':'Stored for this session only. Download to keep a copy.';
      }
    }
  }
}
