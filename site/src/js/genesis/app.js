import {byId,instruments,kinds,labOf,urlOf} from './atlas.js';
import {Trial,DEFAULT_SEED} from './engine.js';
import {Notebook,Session} from './session.js';
import {comparisons,comparison} from './pairs.js';
import {Stage,reduced} from './stage.js';
import {Guide} from './guide.js';
import {setView,viewStamp} from './world/navigation.js';
import {walkAt,makeRecipe} from './walks.js';
import {readLink} from './links.js';
import {showMap,tripText,tripAddress} from './trip.js';
import {Reader} from './reader.js';
import {installSiteMenu} from './site-menu.js';
import {$,btn,changePressed,esc,glyphs,icon,notify} from './ui.js';

glyphs();
const book=new Notebook();
const session=new Session(book);
const stage=new Stage(session,dispatch);
const api={session,stage,book,dispatch,go,open,seek,redraw,toggle,applyPreset,fail,archive,refresh};
const guide=new Guide(api);
const reader=new Reader(api,guide);
let build=null, speed=1, last=0, debt=0, paintAt=0, playTo=null;
let playing=false, busy=false, signature='', timelineKey='', prepared=false;
let navigating=0;
let seeking=null, loading=null, trip=null;
const safe=f=>(...args)=>Promise.resolve().then(()=>f(...args)).catch(fail);
const clock=()=>session.run;
const longest=()=>Math.max(...session.runs().map(t=>t.tape.horizon));
const records=()=>session.instrument?.recordViews?.includes(session.view);
function returnToField(){
  session.view=null;
  redraw();
}
function toggle(on=!playing) {
  if(!clock())return;
  if(on&&records()&&!trip)on=false;
  if(on&&clock().finished){
    if(seeking)return;
    session.runs().forEach(t=>t.seek(0));
    guide.clearTrace();refresh(true);
  }
  playing=on;
  debt=0;last=performance.now();
  if(!on)playTo=null;
  $('play').innerHTML=icon(on?'pause':clock().finished?'reset':'play');
  $('play').title=on?'Pause':!trip&&records()?'Play field':clock().finished?'Replay':'Play';
  $('play').setAttribute('aria-label',$('play').title);
  if(trip){
    trip.read=session.tick===trip.stop.to&&(trip.read||trip.stop.to!==trip.stop.from);
    if(!busy)updateText(true);
  }
  stage.request();
  if(!on){
    stage.audio.update([]);
    if(prepared&&!busy&&!seeking){refresh(true);guide.syncControls();}
  }
}
function fail(e) {
  console.error(e);busy=false;toggle(false);
  $('load').hidden=true;
  notify(e?.message||String(e),8000);
}
function wait(text) {
  $('progress').textContent=text;
  $('load').hidden=false;
}
function updateTime() {
  const t=session.tick;
  const max=session.instrument.end??Math.max(longest(),240,Math.ceil((t+1)/240)*240);
  const slider=$('timeline');
  if(!scrubbing) {
    slider.max=max;slider.value=t;
    slider.setAttribute('aria-valuetext','Tick '+t+(session.instrument.end?' of '+max:''));
    slider.style.setProperty('--at',(t/max*100)+'%');
  }
  $('time').textContent=(session.instrument.end?t+' / '+max:'t '+t);
  const token=max+':'+session.runs().map(t=>t.tape.events.length).join(':');
  if(timelineKey!==token){
    timelineKey=token;
    const marks=new Set([...(session.instrument.pauses||[]),...session.runs().flatMap(t=>t.tape.events.map(e=>e.tick))]);
    $('markers').innerHTML=[...marks].slice(-400).map(x=>`<b style="left:${100*x/max}%"></b>`).join('');
  }
}
function adjacent(delta) {
  return instruments[instruments.indexOf(session.instrument)+delta];
}
function nowBeat(){
  const t=session.active;
  return t.instrument.beat?.(t.state,t.params,session.view)||{};
}
function followGrowth(hadGarden){
  if(!hadGarden&&session.active.state.estuary&&session.view==='light'&&!session.ref){
    session.view='estuary';
    guide.refresh();
  }
}
function updateText(force=false) {
  const t=session.active,i=t.instrument,next=adjacent(1);
  if(i.id==='origin'&&['lens','future'].includes(session.view)&&!t.state.lens)session.view='light';
  if(i.id==='origin'&&session.view==='estuary'&&!t.state.estuary)session.view='light';
  if(i.id!=='origin'&&session.view&&$('view-select').value!==session.view)$('view-select').value=session.view;
  if(stage.renderer!==(i.renderers?.[session.view]||i.renderer))stage.reset();
  const ocean=i.id==='origin';
  const activePair=comparisons[session.pair];
  const beat=activePair?{}:nowBeat();
  const commands=(i.actions||[]).filter(a=>(!a.available||a.available(t.state,t.params))&&a.id!==beat.action);
  const stamp=[i.id,session.view,ocean&&viewStamp(t),beat.question,beat.label,beat.lead,commands.map(a=>a.id).join(','),!!session.ref,session.pair,trip?.index,trip?.read].join('/');
  if(!force&&signature===stamp)return;
  signature=stamp;
  $('question').textContent=beat.question||i.question;
  $('model-kind').textContent=kinds[i.kind];
  $('chapter').textContent=beat.chapter||i.title;
  $('lead').textContent=activePair?.lead||beat.lead||i.lead;
  $('lab-name').textContent=labOf(i).label;
  const comparison=!session.ref&&comparisons[i.id];
  const promote=comparison&&!beat.label&&(!commands.length||['collision','molecule','bond-clock','compass','bonding','afterglow','atoms','echoes','flux','frontier','soup'].includes(i.id));
  const playLabel=promote?comparison.button:beat.label||commands[0]?.label;
  const action=promote?'pair':beat.label?'beat':'act';
  const featured=commands.slice(action==='act'?1:0).filter(a=>!a.advanced).slice(0,beat.label||promote?1:2);
  const simple=i.id==='origin'&&t.state.level===0;
  const onward=`<button class="outline onward" data-cmd="next" title="${esc(next?.title||'Explore')}">${next?'Next':'Explore'}${icon('arrow')}</button>`;
  const extra=a=>btn('act',a.label,`data-id="${a.id}" title="${esc(a.help)}"`);
  // Each guided beat has a primary gesture. The full set remains in Controls.
  $('actions').innerHTML=activePair?'<button class="outline" data-panel="readings">Compare readings</button>'+btn('keepA','Keep A')+btn('unsplit','Keep B'):(playLabel?
    `<button class="primary" data-cmd="${action}" ${action==='act'?'data-id="'+commands[0].id+'"':''}>${promote?icon('fork'):''}${esc(playLabel)}${beat.label?icon('arrow'):''}</button>`:'')+
    (simple?featured.filter(a=>a.id==='unfold').map(extra).join(''):featured.map(extra).join(''))+(!beat.label?onward:'')+
    (session.ref?btn('unsplit','Keep B'):'');
  $('stage').classList.toggle('first',simple);
  $('stage').classList.toggle('matched',!!activePair);
  $('ahead').hidden=!ocean||session.view!=='future';
  if(ocean)setView(t,session);
  if(!trip&&!session.ref&&session.view==='outcomes'&&i.preparation){
    const setup=i.preparation(t.state,t.params,session.view);
    $('chapter').textContent='Collision archive · paired time steps';
    $('question').textContent='Where does the reaction change?';
    $('lead').textContent=setup?
      setup.isotope+' + H₂ · '+setup.incident+' kcal/mol impact · '+setup.vibration+' kcal/mol vibration'+
        (setup.vibration?' · '+setup.phase+'°':'')+'. Run the calculation again from these settings.':
      'Pick one trial. Each square records the same collision run twice, the second time with half the time step.';
    $('actions').innerHTML=(setup?btn('launchPicked',i.prepareLabel,'','primary')+btn('act','Clear','data-id="clear"'):'')+
      '<button class="outline" data-panel="tune">Change the map</button>';
  }
  if(!trip&&records()){
    const pick=!session.ref&&i.record(t.state,t.params,session.view);
    const rerun=pick?btn('rerunField',pick.half?'Half step':'Replay','','primary'):'';
    const addresses=i.addresses(t.state,t.params,session.view);
    const menus=addresses.map(({label,value,options},j)=>
      '<label class="view-label"><select data-address="'+j+'" aria-label="'+esc(label)+'">'+
        options.map((text,k)=>'<option value="'+k+'"'+(k===value?' selected':'')+'>'+esc(text)+'</option>').join('')+
      '</select></label>').join('');
    $('actions').innerHTML=menus+rerun+(pick?.half?btn('rerunBase','Full step'):'')+(pick?'':btn('toField','Back'));
  }
  $('chapter').dataset.cmd='atlas';
  document.querySelector('.theatre').classList.toggle('guided',!!trip);
  if(trip)tripText(trip,session,playing);
  document.querySelector('[data-cmd=prev]').disabled=!adjacent(-1);
}
function target(id) {
  if(!session.ref)return;
  session.selection=id;
  for(const [cmd,key] of [['onA','A'],['onB','B'],['both','both']])
    changePressed(document.querySelector('[data-cmd='+cmd+']'),key===id);
  updateText(true);
  guide.refresh();
}
function redraw(){
  stage.reset();
  stage.request();guide.clearTrace();guide.refresh();
  timelineKey='';signature='';
  target(session.selection);refresh(true);
}
function refresh(force=false){
  if(!clock())return;
  updateText(force);
  updateTime();
  guide.update(force);
  stage.request();
}
function dispatch(event){
  if(busy||seeking||!clock())return;
  try{
    if(trip)free(true);
    if(records()&&event.id!=='point')returnToField();
    const result=session.apply(event);
    if(event.id==='plant'&&session.active.state.estuary)session.view='estuary';
    const view=session.instrument.interventionView?.(session.active.state,event);
    if(view&&!session.ref){
      session.view=view;
      stage.camera('home');
      if(view==='probe')toggle(false);
      guide.refresh();
    }
    if(result==='restart'){
      guide.clearTrace();timelineKey='';stage.reset();toggle(false);
      notify('New start. Recorded inputs will replay at the same ticks.',2600);
    }
    if(result==='fork')notify('The original future is in your notebook.');
    refresh(true);
    if(event.id==='unfold')toggle(true);
    guide.syncControls();
  }catch(e){fail(e);}
}
function applyPreset(k) {
  const item=session.instrument.presets[k];
  session.start({initial:item.params,events:item.events||[],seed:item.seed??clock().tape.seed});
  if(item.view)session.view=item.view;
  redraw();
  toggle(!reduced.matches&&!item.pause&&session.instrument.autoplay!==false);
  notify(item.try||item.title);
}
async function seek(t,opts={}) {
  if(busy||!clock())return;
  if(trip&&(t<trip.stop.from||t>trip.stop.to))free();
  toggle(false);
  seeking?.abort();
  const op=new AbortController();
  seeking=op;
  if(t<session.tick)guide.clearTrace();
  const timeout=setTimeout(()=>wait('Replaying · '+session.tick+' of '+t),120);
  try{
    const hadGarden=!!session.active.state.estuary;
    const ok=await session.seek(t,{signal:op.signal,progress(n,total){
      if(!$('load').hidden)wait('Replaying · '+n+' of '+total);
    }});
    if(!ok){
      if(seeking===op){scrubbing=false;refresh(true);}
      return;
    }
    followGrowth(hadGarden);
    guide.syncControls();refresh(true);
    toggle(!!opts.play&&t<clock().end);
  }finally{
    clearTimeout(timeout);
    if(op===seeking){seeking=null;$('load').hidden=true;}
  }
}
async function enter(load,{play,historyMode='push',view,panel,address,excursion}={}) {
  const turn=++navigating;
  loading?.abort();
  const op=new AbortController();
  loading=op;
  busy=true;seeking?.abort();seeking=null;toggle(false);
  guide.close(false);$('reader').close();wait('Preparing the laboratory…');
  try {
    await load({signal:op.signal,progress:(n,total)=>{
      if(!op.signal.aborted)wait('Replaying · '+n+' of '+total);
    }});
  } catch(error) {
    if(turn!==navigating)return;
    loading=null;busy=false;$('load').hidden=true;
    throw error;
  }
  if(turn!==navigating)return;
  loading=null;
  if(op.signal.aborted){
    $('load').hidden=true;
    busy=false;
    if(!session.run)return go('origin',{historyMode:'replace',play:false});
    return;
  }
  if(view)session.view=view;
  trip=excursion||null;
  const i=session.instrument;
  const href=address||urlOf(i.id);
  if(historyMode!=='none')history[historyMode+'State']({scene:i.id},'',
    location.protocol==='file:'?'#'+href.split('?')[1]:href);
  document.title=i.title+' · Genesis · Coherence Lattice';
  document.documentElement.style.setProperty('--lit',i.accent||labOf(i).tint);
  redraw();
  $('load').hidden=true;
  busy=false;
  toggle(play??(!reduced.matches&&i.autoplay!==false));
  if(panel)guide.show(panel);
  if(session.transfer)notify(session.transfer,6300);
}
async function go(id,opts={}) {
  if(!byId.has(id)) throw Error('That instrument is unavailable.');
  await enter(ctx=>session.enter(id,{...opts,...ctx}),opts);
}
async function open(data,fast=null,opts={}){
  await enter(ctx=>session.open(data,{fast,...ctx}),{play:false,...opts});
  if(data.fingerprint&&build&&data.fingerprint!==build)notify('This trial used a different build. Keep the original and compare its measurements before relying on this replay.',8700);
}
async function pair(i,seed,opts={},cursor=0){
  const record=comparison(i,seed,cursor);
  const address=urlOf(i.id)+'&pair=1'+(seed!==DEFAULT_SEED?'&seed='+seed:'');
  if(opts.historyMode!=='none'&&session.run&&(session.tick||session.ref||session.run.tape.events.length))
    await session.checkpoint('Before comparison · '+session.instrument.title);
  return open(record,null,{address,play:!reduced.matches&&i.autoplay!==false,...opts});
}

function free(tell=false) {
  if(!trip)return;
  trip=null;playTo=null;
  $('reader').close();
  const href=urlOf(session.instrument.id);
  history.replaceState({scene:session.instrument.id},'',location.protocol==='file:'?'#'+href.split('?')[1]:href);
  if(tell)notify('You have the controls. Return to the field trip through Explore.',2900);
  refresh(true);
}
async function visit(path,index,historyMode='push'){
  const {item,href}=tripAddress(path,index);
  if(historyMode==='push'&&trip?.path===item.path&&item.path.continuous&&session.tick===item.stop.from){
    // No seek, reset or copy at the seam. The original dynamical object is
    // still ticking behind this change of caption.
    toggle(false);
    trip=item;
    if(item.stop.view)session.view=item.stop.view;
    history.pushState({scene:item.stop.scene},'',location.protocol==='file:'?'#'+href.split('?')[1]:href);
    $('reader').close();guide.close(false);refresh(true);
    return;
  }
  if(historyMode==='push'&&!trip&&session.run&&(session.tick||session.ref||session.run.tape.events.length))
    await session.checkpoint('Before field trip · '+session.instrument.title);
  return open(makeRecipe(item.stop),null,{excursion:item,historyMode,address:href});
}
async function runStop(again=false){
  if(playing)return toggle(false);
  const item=trip,stop=item.stop;
  if(stop.from===stop.to){item.read=true;refresh(true);return;}
  if(again||session.tick===stop.to){
    await seek(stop.from);
    if(item!==trip||session.tick!==stop.from)return;
    if(again)return;
  }
  if(reduced.matches)return seek(stop.to);
  playTo=stop.to;
  toggle(true);
}
function archive(){
  if(prepared&&!busy&&!seeking&&session.run)book.autosave(session,build);
}
function move(delta,to) {
  const next=to?byId.get(to):adjacent(delta);
  if(!next){reader.show('atlas');return;}
  if(delta<0&&session.history.has(next.id))return open(session.history.get(next.id));
  const carry=session.sendTo(next);
  if(carry)return reader.transfer(next,carry);
  return go(next.id);
}
function beatAction(){
  const b=nowBeat();
  if(b.action){
    dispatch({id:b.action});
    if(b.action==='attach'){session.view=$('view-select').value='light';stage.camera('home');}
  }
  else if(b.seek!=null)return seek(b.seek);
  else if(b.playTo!=null){toggle(true);playTo=b.playTo;}
  else if(b.prepare){
    const tick=session.tick;
    dispatch({id:'param',...b.prepare});
    return seek(tick);
  } else if(b.preset!=null){
    const tick=session.tick;
    applyPreset(b.preset);
    return seek(tick);
  } else return move(1,b.scene);
}
function pauseModal(kind){
  toggle(false);reader.show(kind);
}
async function handle(button) {
  const {cmd,panel,id}=button.dataset;
  if(cmd==='cancelLoad'){
    if(loading)loading.abort();
    else if(seeking)seeking.abort();
    return;
  }
  if(busy||seeking||!clock())return;
  if(panel) {
    $('reader').close();
    if(panel===guide.tab&&button.closest('.tools'))guide.close();
    else guide.show(panel);
    return;
  }
  if(cmd==='dismiss')return $('reader').close();
  if(trip&&['fresh','preset','pair','branch','keepA','unsplit','newSeed'].includes(cmd))free();
  switch(cmd){
    case 'takeRing':return move(1,'organism');
    case 'toField':returnToField();toggle(false);break;
    case 'rerunField':case 'rerunBase':{
      const t=session.active;
      if(session.ref||trip||!records())break;
      const picked=t.instrument.record(t.state,t.params,session.view);
      if(!picked)break;
      session.start({initial:{...picked,half:picked.half&&cmd!=='rerunBase'}});
      returnToField();toggle(!reduced.matches);
      break;
    }
    case 'launchPicked':{
      const t=session.active;
      const picked=t.instrument.preparation?.(t.state,t.params,session.view);
      if(!picked||session.ref||trip)break;
      toggle(false);
      session.start({initial:{...t.params,...picked}});
      session.view='chamber';
      redraw();toggle(!reduced.matches);
      break;
    }
    case 'watchGarden':{
      const to=Number(button.dataset.to);
      if(to<=session.tick)break;
      if(reduced.matches)return seek(to);
      playTo=to;toggle(true);break;
    }
    case 'map':toggle(false);return showMap(walkAt(id).path,trip);
    case 'currentMap':case 'finish':
      if(trip){toggle(false);showMap(trip.path,trip,cmd==='finish');}
      break;
    case 'trip':return visit(id,Number(button.dataset.stop||0));
    case 'free':toggle(false);free();break;
    case 'continue':if(trip)return visit(trip.path.id,trip.index+1);break;
    case 'runTrip':case 'repeatStop':if(trip)return runStop(cmd==='repeatStop');break;
    case 'sound':await stage.audio.toggle();stage.request();if(stage.audio.on&&!playing)notify('Press Play to hear the clocks.');break;
    case 'fullscreen':
      if(document.fullscreenElement)await document.exitFullscreen();
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
      else notify('Use the full-screen option in your browser.');
      break;
    case 'near':case 'far':case 'home':stage.camera(cmd);break;
    case 'forecast': {
      toggle(false);dispatch({id:'predict'});session.view='future';refresh(true);guide.refresh();break;
    }
    case 'checkFuture':{
      const due=session.active.state.forecast?.due;
      if(due>session.tick){
        if(reduced.matches)return seek(due);
        playTo=due;toggle(true);
      }
      break;
    }
    case 'foldRule':dispatch({id:'param',key:'blind',value:!session.active.params.blind});break;
    case 'foldLens':case 'ocean':case 'garden':
      session.view=cmd==='foldLens'?'lens':cmd==='garden'?'estuary':'light';
      refresh(true);guide.refresh();break;
    case 'prev':case 'next':return move(cmd==='prev'?-1:1);
    case 'beat':return beatAction();
    case 'play':
      if(trip)return runStop();
      if(records())returnToField();
      return toggle();
    case 'reset':return seek(trip?.stop.from??0);
    case 'step':{
      if(!trip&&records())returnToField();
      if(trip&&session.tick>=trip.stop.to)free();
      const hadGarden=!!session.active.state.estuary;
      session.advance();followGrowth(hadGarden);toggle(false);guide.syncControls();refresh(true);break;
    }
    case 'act':
      dispatch({id});
      if(id==='attach'){session.view=$('view-select').value='light';stage.camera('home');}
      break;
    case 'onA':case 'onB':case 'both':target(cmd==='onA'?'A':cmd==='onB'?'B':'both');break;
    case 'branch':
      if(session.ref){guide.show('readings');return;}
      toggle(false);
      session.compare();redraw();
      if(window.innerWidth>990)guide.show('tune');
      else guide.close();
      notify('A and B share the same past. Change one thing in B, then play both.',5200);break;
    case 'pair':
      toggle(false);
      return pair(session.instrument,session.run.tape.seed);
    case 'keepA':case 'unsplit':
      session.keep(cmd==='keepA'?'A':'B');redraw();notify('Both trials remain in the notebook.');break;
    case 'closePanel':guide.close();break;
    case 'ports':case 'atlas':case 'notebook':case 'info':pauseModal(cmd);break;
    case 'preset':applyPreset(+id);break;
    case 'image':stage.image();break;
    default:
      if(button.closest('dialog'))return reader.handle(button);
      return guide.handle(button);
  }
}
let scrubbing=false;
function bind(){
  installSiteMenu(()=>toggle(false));
  $('horizon').replaceChildren(...Array.from({length:16},(_,i)=>new Option((i+1)+' step'+(i?'s':'')+' ahead',i+1)));
  $('horizon').addEventListener('change',e=>{
    if(busy||seeking||session.instrument?.id!=='origin')return;
    const look=Number(e.target.value);
    toggle(false);
    dispatch({id:'param',key:'look',value:look});
    dispatch({id:'predict'});
  });
  $('actions').addEventListener('change',e=>{
    const key=e.target.dataset.address;
    if(key==null||trip||!records())return;
    const address=[...$('actions').querySelectorAll('[data-address]')].map(x=>(x.selectedIndex+.5)/x.options.length);
    dispatch({id:'point',view:session.view,x:address[1]??.5,y:address[0]});
    $('actions').querySelector('[data-address="'+key+'"]')?.focus({preventScroll:true});
  });
  $('view-select').addEventListener('change',()=>{
    if(records()||!playing)toggle(false);
    refresh(true);guide.refresh();
  });
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-cmd],button[data-panel]');
    if(button&&!button.disabled)safe(handle)(button);
  });
  $('reader').addEventListener('click',e=>{
    if(e.target===$('reader')){
      const r=$('reader').getBoundingClientRect();
      if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)$('reader').close();
    }
  });
  $('timeline').addEventListener('input',e=>{
    scrubbing=true;e.target.style.setProperty('--at',100*e.target.value/e.target.max+'%');
    safe(seek)(Number(e.target.value));
  });
  $('timeline').addEventListener('change',e=>{scrubbing=false;safe(seek)(Number(e.target.value));});
  $('speed').onchange=e=>speed=Number(e.target.value);
  document.addEventListener('fullscreenchange',()=>{ $('fullscreen').innerHTML=icon(document.fullscreenElement?'collapse':'expand');stage.request();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){toggle(false);archive();}});
  reduced.addEventListener('change',()=>{if(reduced.matches)toggle(false);});
  window.addEventListener('pagehide',archive);
  window.addEventListener('popstate',safe(fromURL));
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||busy||seeking||!session.run||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.key==='Escape'&&guide.tab){guide.close();return;}
    if(e.target.closest('input,select,textarea,[contenteditable],summary,a,button'))return;
    const keys={' ':'play',ArrowRight:'step',ArrowLeft:'backTick',a:'atlas',l:'notebook',m:'measure',r:'reset',f:'branch','?':'info','+':'near','-':'far'};
    const cmd=keys[e.key];
    if(!cmd)return;
    e.preventDefault();
    if(cmd==='backTick')safe(seek)(Math.max(0,session.tick-1));
    else if(cmd==='measure')guide.show('readings');
    else safe(handle)({dataset:{cmd}});
  });
}
function frame(now) {
  if(!busy&&clock()){
    try{
      let changed=false;
      if(playing&&!seeking&&!$('reader').open&&!document.hidden){
        const i=session.instrument;
        const hadGarden=!!session.active.state.estuary;
        const pacing=trip?.stop.rate??(i.id==='origin'&&session.view==='future'&&playTo!=null?3:i.rate);
        const step=1000/(speed*pacing);
        debt+=Math.max(0,Math.min(130,now-last));
        let n=0;
        const budget=performance.now()+12;
        while(debt>=step&&n++<8){
          const reached=()=>i.stopWhen&&session.runs().every(t=>i.stopWhen(t.state,t.params));
          const wasAtStop=reached();
          debt-=step;session.advance();changed=true;
          if((!trip&&((!wasAtStop&&reached())||i.pauses?.includes(session.tick)))||clock().finished||(playTo!==null&&session.tick>=playTo)){
            toggle(false);break;
          }
          if(performance.now()>budget){debt=0;break;}
        }
        followGrowth(hadGarden);
      }
      if(changed){
        stage.request();
        if(now-paintAt>=68||!playing){refresh(!playing);guide.syncControls();paintAt=now;}
        else updateText();
      }
      if(stage.needsDraw)stage.draw(playing);
    }catch(e){stage.needsDraw=false;fail(e);stage.needsDraw=false;}
  }
  last=now;
  requestAnimationFrame(frame);
}
async function fromURL() {
  const {row,trip,panel,pause}=readLink(location.href,{home:true});
  if(trip)return visit(trip.path.id,trip.index,'none');
  // Leave autoplay to enter() so reduced motion and scene defaults agree.
  await open(row,null,{historyMode:'none',panel,play:pause?false:undefined});
}
async function init(){
  const data=fetch('/data/genesis/build.json').then(r=>r.ok?r.json():null).catch(()=>null);
  await book.open();
  bind();
  requestAnimationFrame(frame);
  build=session.build=(await data)?.fingerprint||null;
  try{await fromURL();}
  catch(e){await go('origin',{historyMode:'replace',play:false});notify(e.message,7000);}
  prepared=true;
  reader.build=build;
  reader.resume=await book.last().catch(()=>null);
  reader.offerResume();
}
init().catch(fail);
