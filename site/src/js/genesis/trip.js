// A guided run uses the ordinary trial, timeline and renderer. The guide
// never writes a score. A free intervention retires its prepared caption.
import {walks,walkAt,walkURL,observation} from './walks.js';
import {byId,kinds} from './atlas.js';
import {$,btn,esc,icon,showDialog} from './ui.js';

const cover=path=>(location.protocol==='file:'?'public':'')+'/images/genesis/'+path.image+'.jpg';
export function tripsMenu(){
  return `<section class="trips" aria-label="Field trips">${walks.map((path,j)=>`
    <button class="trip-card" data-cmd="map" data-id="${path.id}">
      <img alt="" src="${cover(path)}"><span class="trip-card-text">
        <small>0${j+1} · ${path.items.length} stops</small>
        <b>${esc(path.title)}</b><em>${esc(path.entry)}</em></span>${icon('arrow')}</button>`).join('')}</section>`;
}

export function showMap(path,current,done=false) {
  const j=current?.path===path?current.index:-1;
  const label=j>=0?'Resume at stop '+(j+1):'Start here';
  const items=path.items;
  showDialog(path.title,`<div class="trip-cover"><img src="${cover(path)}" alt="">
    <p>${esc(path.entry)}</p></div><p>${esc(path.note)}</p>
    ${done?`<div class="cue"><b>Try this on your own</b><p>${esc(path.take)}</p></div>`:''}
    <div class="buttons">
      ${done?btn('free','Take the controls','','primary'):j>=0?
        btn('dismiss',label,'','primary'):btn('trip',label,'data-id="'+path.id+'"','primary')}
      ${btn('atlas','All field trips') }${j>=0&&!done?btn('free','Explore freely'):''}
    </div>
    <ol class="stops">${items.map((stop,k)=>{
      const i=byId.get(stop.scene);
      const address=walkURL(walkAt(path.id,k));
      return `<li><button data-cmd="trip" data-id="${path.id}" data-stop="${k}"
        ${k===j?'aria-current="step"':''} title="Open stop ${k+1}"><span>${k+1}</span><span>
        <b>${esc(stop.title)}</b><small>${esc(i.title)} · ${esc(kinds[i.kind])}</small></span></button>
        <a aria-label="Direct link to stop ${k+1}" href="${esc(location.protocol==='file:'?'Genesis.html#'+address.split('?')[1]:address)}">${icon('link')}</a></li>`;
    }).join('')}</ol>`,'trip-map');
}

export function tripText(current,session,playing) {
  const {path,stop,index}=current;
  const last=path.items.length===index+1;
  const observed=current.read&&session.tick===stop.to;
  $('question').textContent=stop.title;
  $('chapter').textContent='Field trip  ·  '+(index+1)+' of '+path.items.length;
  $('chapter').dataset.cmd='currentMap';
  $('lead').textContent=observed?observation(stop,session.runs()):stop.ask;
  const verb=playing?'Pause':session.tick!==stop.from?'Continue':stop.verb;
  const action=observed?btn(last?'finish':'continue',last?'Try your own':'Next stop','','primary',last?'compass':'arrow'):
    btn('runTrip',verb,'','primary',playing?'pause':'play');
  $('actions').innerHTML=action+
    (observed&&stop.from!==stop.to?btn('repeatStop','Again'):'')+btn('currentMap','Map')+
    btn('free','Explore freely','','outline wide-only');
}

export function tripAddress(path,index){
  const item=walkAt(path,index);
  return {item,href:walkURL(item)};
}
