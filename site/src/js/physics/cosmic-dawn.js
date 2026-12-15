import {stretchToday,reference,stages,GHz,expand,radiance} from './cosmic-dawn-model.js';
import {scene,photon,wave,spectrum} from './cosmic-dawn-art.js';

const lab=document.getElementById('cd-lab');
if(lab) start(lab);
function start(root){
  const get=id=>root.querySelector('#cd-'+id);
  const canvas=get('canvas'), c=canvas.getContext('2d'), cache=new Map();
  const time=get('time'), growth=get('growth'), temperature=get('temp'), channel=get('channel');
  let w,h,mode='history',current=0,factor=1,diff=false,data,playing=false,raf,last,announced=-1;
  const mark=(name,value)=>{
    for(const b of root.querySelectorAll('[data-cd-'+name+']')){
      b.setAttribute('aria-pressed',String(b.getAttribute('data-cd-'+name)===String(value)));
    }
  };
  function backdrop(index){
    if(!cache.has(index)){
      const surface=document.createElement('canvas');
      surface.width=canvas.width;surface.height=canvas.height;
      const context=surface.getContext('2d');
      context.setTransform(surface.width/w,0,0,surface.height/h,0,0);
      scene(context,w,h,index);cache.set(index,surface);
    }
    return cache.get(index);
  }
  function history(){
    const i=Math.floor(current), f=current-i;
    // Keep at most two skies resident, even on a high-density screen.
    for(const k of cache.keys()) if(k!==i && k!==i+1)cache.delete(k);
    c.drawImage(backdrop(i),0,0,w,h);
    if(f>0.01){
      c.globalAlpha=f*f*(3-2*f);
      c.drawImage(backdrop(i+1),0,0,w,h);
      c.globalAlpha=1;
    }
    if(current<1.72)photon(c,w,h,current);
    const index=Math.round(current);
    if(index!==announced){
      const [title,date,story]=stages[index];
      get('heading').textContent=title;
      get('era').textContent=date;
      get('story').textContent=story;
      const description=title+'. '+date+'. '+story;
      time.setAttribute('aria-valuetext',description);
      canvas.setAttribute('aria-label','Illustration. '+description);
      mark('stop',index);announced=index;
    }
  }
  function showWave(){
    const sample=expand(factor);
    const val=Number(factor.toPrecision(4));
    const text='Scale '+val+' times. Wavelength '+val+' micrometres. Radiation temperature '+Number(sample.temperature.toPrecision(4))+' kelvin.';
    get('factor').textContent=val+'×';
    growth.setAttribute('aria-valuetext',text);
    canvas.setAttribute('aria-label',text+' Magnification adjusts as the ruler expands.');
    mark('factor',factor);
    wave(c,w,h,sample);
  }
  function showSpectrum(){
    const trial=Number(temperature.value)/1000, index=Number(channel.value);
    get('diff').setAttribute('aria-pressed',diff);
    get('trial').hidden=diff;
    get('kelvin').textContent=trial.toFixed(3)+' K';
    temperature.setAttribute('aria-valuetext',trial.toFixed(3)+' kelvin');
    spectrum(c,w,h,data?.channels,trial,index,diff,GHz,radiance);
    if(!data)return;
    const [cm,intensity,residual,sigma]=data.channels[index], frequency=GHz(cm);
    get('ghz').textContent=frequency.toFixed(1)+' GHz';
    channel.setAttribute('aria-valuetext',frequency.toFixed(1)+' gigahertz');
    const text=diff?
      'Reported difference '+(residual>0?'+':'')+residual+' ± '+sigma+' kJy/sr. The bar shows one standard deviation either side.':
      'Published brightness '+intensity.toFixed(3)+' MJy/sr. Your curve gives '+radiance(frequency,trial).toFixed(3)+' MJy/sr.';
    get('reading').textContent=text;
    canvas.setAttribute('aria-label','COBE/FIRAS spectrum. At '+frequency.toFixed(1)+' gigahertz. '+text);
  }
  function draw(){
    if(!w||!h)return;
    if(mode==='history')history();
    else if(mode==='wave')showWave();
    else showSpectrum();
  }
  function resize(){
    const rect=canvas.getBoundingClientRect();
    w=rect.width;h=rect.height;
    if(!w||!h)return;
    const dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    cache.clear();draw();
  }
  function stop(){
    playing=false;cancelAnimationFrame(raf);
    get('play').textContent=current>=5?'Replay history':'Play history';
  }
  function step(t){
    current=Math.min(5,current+Math.min(80,t-last)/4400);
    last=t;time.value=Math.round(current*100);draw();
    if(current===5)stop();
    else raf=requestAnimationFrame(step);
  }
  function select(next){
    stop();mode=next;
    mark('mode',mode);canvas.dataset.mode=mode;
    get('caption').hidden=mode!=='history';
    root.querySelectorAll('[data-cd-panel]').forEach(panel=>panel.hidden=panel.dataset.cdPanel!==mode);
    if(mode==='history')announced=-1;
    else cache.clear();
    draw();
  }
  function stretch(value){
    factor=value;growth.value=Math.round(Math.log(factor)/Math.log(stretchToday)*1000);
  }
  function seek(point){
    current=point;time.value=100*point;
    stop();draw();
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    const d=button.dataset;
    if(d.cdMode)select(d.cdMode);
    if(d.cdStop!==undefined)seek(Number(d.cdStop));
    if(d.cdFactor){stretch(Number(d.cdFactor));draw();}
    if(button===get('play')){
      if(playing){stop();return;}
      if(current>=5)seek(0);
      playing=true;get('play').textContent='Pause';
      last=performance.now();raf=requestAnimationFrame(step);
    }
    if(button===get('match')){temperature.value=1000*reference;diff=false;draw();}
    if(button===get('diff')){diff=!diff;draw();}
  });
  time.addEventListener('input',()=>seek(Number(time.value)/100));
  growth.addEventListener('input',()=>{
    factor=stretchToday**(Number(growth.value)/1000);draw();
  });
  temperature.addEventListener('input',draw);
  channel.addEventListener('input',draw);
  function inspect(event){
    const x=event.clientX-canvas.getBoundingClientRect().left;
    const f=(x-48)/(w-67)*670;
    channel.value=data.channels.reduce((best,[cm],i,all)=>Math.abs(GHz(cm)-f)<Math.abs(GHz(all[best][0])-f)?i:best,0);
    draw();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='sky'||!data||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);inspect(e);
  });
  canvas.addEventListener('pointermove',e=>{
    if(mode==='sky'&&data&&canvas.hasPointerCapture(e.pointerId))inspect(e);
  });
  window.addEventListener('physics:lesson',e=>{
    const i=e.detail.index;
    if(i<=2){select('history');seek(i);}
    if(i===3){stretch(1);select('wave');}
    if(i>=4){diff=i===5;temperature.value=3000;select('sky');}
  });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop();}).observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  resize();select('history');
  fetch(new URL('../../data/physics/cosmic-dawn.json',import.meta.url)).then(res=>{
    if(!res.ok)throw new Error('Spectrum unavailable');
    return res.json();
  }).then(product=>{
    data=product; channel.max=data.channels.length-1;channel.disabled=false;
    if(mode==='sky')draw();
  }).catch(()=>{get('reading').textContent='The local spectrum is unavailable. The original NASA table is linked below.';});
}
