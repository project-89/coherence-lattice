import {$,icon,notify,download,changePressed,reading} from './ui.js';
import {comparisons} from './pairs.js';
import {clamp} from './engine.js';

export const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');

class Tones {
  async toggle() {
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)throw Error('This browser has no audio synthesis.');
      this.ctx=new AC();
      this.voices=[];
      // The electronic compass assigns a sine voice to each of nine coordinates.
      for(let i=0;i<9;i++){
        const tone=this.ctx.createOscillator(),gain=this.ctx.createGain(),pan=this.ctx.createStereoPanner();
        tone.type='sine';
        gain.gain.value=0;
        tone.connect(gain);gain.connect(pan);pan.connect(this.ctx.destination);tone.start();
        this.voices.push({tone,gain,pan});
      }
    }
    await this.ctx.resume();
    this.enable(!this.on);
  }
  enable(on) {
    this.on=on;
    const button=$('sound');
    button.innerHTML=icon(on?'listen':'mute');
    button.title=on?'Mute sound':'Listen to the clocks';
    button.setAttribute('aria-label',button.title);
    changePressed(button,on);
    if(!on)this.update([]);
  }
  update(samples) {
    if(!this.ctx)return;
    const t=this.ctx.currentTime;
    for(const [i,voice] of this.voices.entries()){
      const v=this.on&&samples[i];
      const aim=(dest,value,time)=>dest.setTargetAtTime(value,t,time);
      if(v){
        aim(voice.tone.frequency,clamp(v.hz,60,900),.028);
        aim(voice.pan.pan,clamp(v.pan||0,-1,1),.07);
      }
      aim(voice.gain.gain,v?.level>0?.062*Math.min(v.level,1)/Math.sqrt(samples.length):0,.044);
    }
  }
}

export class Stage {
  constructor(session,dispatch) {
    this.session=session;this.dispatch=dispatch;
    this.surfaces=[];
    this.audio=new Tones();
    this.needsDraw=true;
    this.observer=new ResizeObserver(()=>this.request());
    this.observer.observe($('stage'));
    this.observer.observe($('primary'));
    $('view-select').addEventListener('change',e=>{session.view=e.target.value;this.request();});
  }
  request(){this.needsDraw=true;}
  clear(){
    for(const {surface,canvas} of this.surfaces){
      surface.destroy?.();canvas.remove();
    }
    this.surfaces=[];
  }
  reset(){
    this.clear();
    const {instrument,ref}=this.session;
    const alternate=instrument.renderers?.[this.session.view];
    this.renderer=alternate||instrument.renderer;
    this.cameraActive=instrument.cameraViews
      ?instrument.cameraViews.includes(this.session.view):instrument.camera&&!alternate;
    $('stage').dataset.scene=instrument.id;
    $('stage').classList.toggle('split',!!ref);
    $('stage').classList.toggle('instrument',instrument.id!=='origin'||!!alternate);
    $('secondary').hidden=$('compare').hidden=!ref;
    $('camera').hidden=!this.cameraActive;
    $('sound').hidden=!instrument.sound;
    if(!instrument.sound) this.audio.enable(false);
    const select=$('view-select');
    select.replaceChildren(...(instrument.views||[]).map(([k,title])=>new Option(title,k)));
    select.value=this.session.view;
    select.parentElement.hidden=select.options.length<2;
    $('stage').classList.toggle('lenses',select.options.length>1||!!this.cameraActive);
    for(const [i,run] of this.session.runs().entries()) {
      const holder=$(i?'secondary':'primary');
      const canvas=document.createElement('canvas');
      const side=i?'B':'A';
      holder.replaceChildren(canvas);
      let badge;
      if(ref){
        badge=document.createElement('span');
        badge.className='badge'; badge.textContent=side;
        holder.appendChild(badge);
      }
      canvas.setAttribute('role','img');
      canvas.setAttribute('aria-label',(ref?side+' · ':'')+instrument.title+'. '+(instrument.point||instrument.lead));
      if(instrument.point||this.cameraActive) canvas.tabIndex=0;
      if(instrument.point)canvas.dataset.action='';
      if(this.cameraActive)canvas.dataset.camera='';
      const surface=this.renderer(canvas);
      const slot={canvas,surface,badge};
      this.listen(slot);
      this.surfaces.push(slot);
    }
    this.request();
  }
  draw(playing) {
    const run=this.session.active;
    if(this.audio.on)this.audio.update(playing?run.instrument.sound?.(run.state,run.params)||[]:[]);
    if(!this.needsDraw)return;
    const {view,camera}=this.session;
    const frames=this.session.runs();
    const extent=run.instrument.frameExtent?.(frames);
    for (const [idx,slot] of this.surfaces.entries()) {
      const {surface,canvas}=slot, t=frames[idx];
      if(slot.badge) {
        const pair=comparisons[this.session.pair];
        const side=idx?'B':'A';
        const summary=pair?pairValue(pair,t):t.instrument.badge?.(t.state,t.params,view);
        const label=pair?side+' · '+pair.labels[idx]+'   /   '+summary:summary?side+' · '+summary:side;
        if(label!==slot.badge.textContent)slot.badge.textContent=label;
        slot.badge.classList.toggle('named',!!pair||!!summary);
      }
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if(!t || !width || !height) continue;
      slot.info={width,height,dpr:Math.min(2,window.devicePixelRatio||1),view,
        tick:t.tick,playing,reduce:reduced.matches,now:performance.now(),...camera,selected:t.state.selected,extent};
      surface.draw(t.state,t.params,slot.info);
    }
    this.needsDraw=false;
  }
  camera(cmd,amount=1.52) {
    const cam=this.session.camera;
    if(cmd==='home')Object.assign(cam,{zoom:1,yaw:0,pitch:0});
    else {
      const max=this.session.instrument.id==='origin'?48:4.5;
      cam.zoom=clamp(cam.zoom*(cmd==='near'?amount:1/amount),.5,max);
    }
    this.request();
  }
  listen(slot) {
    const {canvas,surface}=slot;
    const {instrument:ins}=this.session;
    const point=(x,y)=>{
      if(!ins.point||!slot.info) return;
      const tap=surface.pick?surface.pick(x,y,slot.info):{x,y};
      if(tap)this.dispatch({id:'point',...tap,view:this.session.view});
      else notify('Choose a point inside the active field.',1700);
    };
    let drag, pinch;
    const pointers=new Map();
    const gap=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
    canvas.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===2) {pinch=gap();drag=null;return;}
      drag={x:e.clientX,y:e.clientY,start:{...this.session.camera},moved:false};
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(pointers.size===2) {
        const d=gap();
        if(this.cameraActive&&pinch>1&&d>1)this.camera('near',d/pinch);
        pinch=d;
        return;
      }
      if(!drag)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)>5)drag.moved=true;
      if(this.cameraActive&&drag.moved){
        this.session.camera.yaw=drag.start.yaw+dx*.009;
        this.session.camera.pitch=clamp(drag.start.pitch+dy*.009,-1.46,1.46);
        this.request();
      }
    });
    canvas.addEventListener('pointerup',e=>{
      pointers.delete(e.pointerId);
      if(drag&&!drag.moved) {
        const box=canvas.getBoundingClientRect();
        point(clamp((e.clientX-box.left)/box.width,0,1),clamp((e.clientY-box.top)/box.height,0,1));
      }
      drag=null;
    });
    canvas.addEventListener('lostpointercapture',e=>{pointers.delete(e.pointerId);drag=null;});
    canvas.addEventListener('webglcontextrestored',()=>this.request());
    canvas.addEventListener('wheel',e=>{
      if(!this.cameraActive||e.ctrlKey||e.metaKey)return;
      e.preventDefault();this.camera(e.deltaY<0?'near':'far',1.12);
    },{passive:false});
    let u=.5,v=.5;
    canvas.addEventListener('keydown',e=>{
      if(e.key==='Enter'){point(u,v);e.preventDefault();return;}
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
      const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
      if(!dx&&!dy)return;
      e.preventDefault();e.stopPropagation();
      if(this.cameraActive&&(e.shiftKey||!ins.point)){
        this.session.camera.yaw+=dx*.15;
        this.session.camera.pitch=clamp(this.session.camera.pitch+dy*.15,-1.46,1.46);
        this.request();
      }else{
        u=clamp(u+.05*dx,0,1);v=clamp(v+.05*dy,0,1);
        notify(`${Math.round(u*100)}% across · ${Math.round(v*100)}% down · Enter to apply`,2400);
      }
    });
  }
  image(){
    this.request();this.draw(false);
    const list=this.surfaces.map(s=>s.canvas);
    const canvas=document.createElement('canvas');
    canvas.width=list.reduce((n,c)=>n+c.width,0);
    canvas.height=Math.max(...list.map(c=>c.height))+82;
    const c=canvas.getContext('2d');
    c.fillStyle='#040b14';c.fillRect(0,0,canvas.width,canvas.height);
    let x=0;
    for(const [i,img] of list.entries()){
      c.drawImage(img,x,0);
      c.fillStyle='#f6eeda';
      c.font='22px "Newsreader Variable", serif';
      const badge=this.surfaces[i].badge;
      c.fillText(this.session.instrument.title+(badge?'     '+badge.textContent:''),x+15,img.height+28,img.width-24);
      c.fillStyle='#a9c6ca';c.font='13px "IBM Plex Mono", monospace';
      c.fillText('Genesis  ·  '+$('model-kind').textContent+'  ·  t '+this.session.tick+'  ·  '+this.session.view,x+15,img.height+56,img.width-24);
      x+=img.width;
    }
    canvas.toBlob(blob=>blob&&download(this.session.instrument.id+'-'+this.session.tick+'.png',blob));
  }
}

function pairValue(pair,t) {
  const def=t.instrument.metrics[pair.metric];
  const n=t.read()[pair.metric];
  if(pair.metric==='exchange'){
    if(n==null)return t.state.exit?'No verdict':'In flight';
    const pairName=['AB','AC','BC'][t.state.partner];
    return (n?'Exchange':'Return')+(pairName?' · '+pairName:'');
  }
  return def[0]+' '+reading(def,n);
}
