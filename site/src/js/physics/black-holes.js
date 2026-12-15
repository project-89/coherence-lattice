import './collapse.js';
import {beacon, critical, encode, traceRay} from './black-holes-model.js';
import {backdrop, clocks, echo, geometry, message, plotBounds, pulse, track} from './black-holes-art.js';

const root = document.querySelector('#bh-instrument');
if (root) init(root);
function init(lab) {
  const get = id => lab.querySelector('#bh-' + id);
  const canvas = get('canvas'), c = canvas.getContext('2d');
  const cache = document.createElement('canvas'), layer = document.createElement('canvas');
  const base = cache.getContext('2d'), scene = layer.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clock = get('flash'), aim = get('aim'), inject = get('injection');
  const panels = lab.querySelectorAll('[data-bh-panel]');
  const notes = document.querySelectorAll('[data-bh-notes]');
  const modes = ['rays','clocks','message','echo'];
  const labels = ['the path of light', 'the two clocks', 'the hidden message', 'the echo limits'];
  const picture = [
    0,1,0,1,0,
    1,1,1,1,1,
    1,1,1,1,1,
    0,1,1,1,0,
    0,0,1,0,0
  ];
  let w, h, dpr, path, mode='rays', impact=Number(aim.value), ray;
  let progress=.28, playing=!reduce.matches, visible=false, lastTime, raf, timer;
  let data, loading=false, filter='flat', mask, strip, view='a';
  const percent = x => +(x*100).toFixed(2) + '%';

  function mark(group,value) {
    for (const button of lab.querySelectorAll('[data-bh-'+group+']')) {
      button.setAttribute('aria-pressed',button.getAttribute('data-bh-'+group)===value);
    }
  }
  function paint() {
    if (!w || !h) return;
    c.drawImage(layer,0,0,w,h);
    if (mode==='rays') pulse(c,path,progress);
  }
  function rebuild(background=false) {
    if (!w || !h) return;
    if (background) backdrop(base,w,h,mode);
    scene.drawImage(cache,0,0,w,h);
    if (mode==='rays') path = track(scene,w,h,impact,ray,get('guide').checked);
    if (mode==='clocks') clocks(scene,w,h,Number(clock.value));
    if (mode==='message') message(scene,w,h,view,mask,strip,encode(strip,mask));
    if (mode==='echo') echo(scene,w,h,data,filter,Number(inject.value));
    paint();
  }
  function resize() {
    const rect=canvas.getBoundingClientRect();
    w=rect.width; h=rect.height;
    if (!w || !h) return;
    dpr=Math.min(2,window.devicePixelRatio || 1);
    for (const ctx of [c,base,scene]) {
      ctx.canvas.width=Math.round(w*dpr);
      ctx.canvas.height=Math.round(h*dpr);
      ctx.setTransform(ctx.canvas.width/w,0,0,ctx.canvas.height/h,0,0);
    }
    rebuild(true);
  }
  function frame(time) {
    if (path) {
      const {visible:points}=path;
      const speed=3.7/(points.at(-1).length-points[0].length);
      progress=(progress+speed*Math.min(.05,(time-(lastTime??time))/1000))%1;
      paint();
    }
    lastTime=time;
    raf=requestAnimationFrame(frame);
  }
  function syncAnimation() {
    cancelAnimationFrame(raf);
    get('play').textContent=playing?'Pause':'Play';
    if (playing && mode==='rays' && visible && !document.hidden) {
      lastTime=undefined;
      raf=requestAnimationFrame(frame);
    }
    if (!visible || document.hidden || mode!=='clocks') stopFall();
  }
  function setAim(b) {
    impact=b;
    aim.value=b.toFixed(3);
    ray=traceRay(b);
    const edge=b===critical;
    get('b').textContent=edge?'Exact threshold':b.toFixed(3);
    aim.setAttribute('aria-valuetext',edge?'Exact critical aim, about 2.59808 horizon radii':b.toFixed(3)+' horizon radii');
    mark('b',edge?'edge':String(b));
    const [title,result]= {
      capture:['Capture','The ray reaches the horizon. No outward path to a distant observer remains.'],
      critical:['On the edge','The ray winds towards a radius of 1.5. Even after three turns it is still approaching.'],
      escape:['Escape','Closest approach of '+ray.closest.toFixed(3)+' horizon radii. Light bends through '+Math.round(ray.deflection*180/Math.PI)+'° and escapes.']
    }[ray.outcome];
    get('outcome').textContent=title;
    get('path-result').textContent=result;
    canvas.setAttribute('aria-label','Top view of an incoming light ray above the centre. '+title+'. '+result);
    progress=.3;
    rebuild();
  }
  function stopFall() {
    clearInterval(timer);
    timer=undefined;
    get('fall').textContent='Follow fall';
  }
  function setPulse(i) {
    clock.value=i;
    const q=beacon(i/10);
    get('pulse').textContent=(i+1)+' of 11';
    const arrival=i===10?'No arrival at infinity.':'Received at '+q.arrival.toFixed(2)+'. Frequency falls to '+percent(q.ratio)+' of the original.';
    const text='Radius '+q.radius.toFixed(2)+'. Sent at '+q.proper.toFixed(2)+'. '+arrival;
    clock.setAttribute('aria-valuetext','Pulse '+(i+1)+' of 11. '+text);
    get('times').textContent=text;
    canvas.setAttribute('aria-label','Equal pulse intervals on board grow progressively longer at the receiver. '+text);
    rebuild();
  }
  function shuffle() {
    mask=Array.from(crypto.getRandomValues(new Uint8Array(picture.length)),v=>v&1);
    strip=encode(picture,mask);
  }
  function readStrip(value) {
    view=value;
    mark('strip',value);
    const combined=value==='both';
    const text=combined?'A heart appears. Only the cells where A and B disagree light up. Try a fresh mask.':'Strip '+value.toUpperCase()+' looks random. Combine both strips to reveal the pattern.';
    get('secret').textContent=text;
    canvas.setAttribute('aria-label',text);
    rebuild();
  }
  // A common window makes the two filters comparable. All points, including
  // thermal amplitudes above 30%, remain available in the linked JSON.
  const samples=()=>data[filter].curve.filter(([amp])=>amp<=.3);
  function injection(i) {
    if (!data) return;
    inject.value=i;
    const [amp,f]=samples()[i], model=data[filter], n=model.trialsPerPoint;
    const comparison=data.comparison>model.limit90?'above':'below';
    get('amplitude').textContent=percent(amp);
    inject.setAttribute('aria-valuetext',percent(amp)+' injected peak amplitude');
    const text=Math.round(f*n)+' of '+n+' trials exceeded the observation. The 11.8% reference sits '+comparison+' the '+percent(model.limit90)+' limit.';
    get('limit').textContent=text;
    canvas.setAttribute('aria-label','Injected amplitude from zero to 30% versus fraction above the observation. '+text);
    rebuild();
  }
  function nearest(ratio) {
    return samples().reduce((best,[a],i,all)=>Math.abs(a-ratio)<Math.abs(all[best][0]-ratio)?i:best,0);
  }
  function chooseFilter(key) {
    filter=key;
    mark('filter',filter);
    if (!data) return;
    inject.disabled=false;
    inject.max=samples().length-1;
    injection(nearest(data.comparison));
  }
  async function loadData() {
    if (data || loading) return;
    loading=true;
    try {
      const response=await fetch(new URL('../../data/physics/black-holes.json',import.meta.url));
      if (!response.ok) throw new Error('Unavailable results');
      data=await response.json();
      if (mode==='echo') chooseFilter(filter);
    } catch {
      get('limit').textContent='The trial data could not be loaded. At this delay the reported flat limit is 5.90% and the thermal limit is 18.32%.';
    } finally {loading=false;}
  }
  function select(key, preset) {
    mode=key;
    canvas.dataset.mode=key;
    mark('mode',key);
    for (const panel of panels) panel.hidden=panel.dataset.bhPanel!==key;
    for (const item of notes) item.hidden=item.dataset.bhNotes!==key;
    get('key').hidden=key!=='rays';
    document.querySelector('#bh-details summary').textContent='How to read '+labels[modes.indexOf(key)];
    stopFall();
    if (key==='rays') setAim(preset ?? impact);
    if (key==='clocks') setPulse(Number(clock.value));
    if (key==='message') readStrip(view);
    if (key==='echo') {
      canvas.setAttribute('aria-label','Echo injection results from EXP-LP-032.');
      chooseFilter(filter);
      loadData();
    }
    resize();
    syncAnimation();
  }
  lab.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b) return;
    const d=b.dataset;
    if (d.bhMode) select(d.bhMode);
    if (d.bhB) setAim(d.bhB==='edge'?critical:Number(d.bhB));
    if (d.bhStrip) readStrip(d.bhStrip);
    if (d.bhFilter) chooseFilter(d.bhFilter);
    if (b===get('reset')) {get('guide').checked=true; setAim(2.612);}
    if (b===get('play')) {playing=!playing;syncAnimation();}
    if (b===get('shuffle')) {shuffle();readStrip(view);}
    if (b===get('end')) {stopFall();setPulse(10);}
    if (b===get('fall')) {
      if (timer) {stopFall();return;}
      setPulse(0);
      get('fall').textContent='Pause';
      timer=setInterval(()=>{
        setPulse(Number(clock.value)+1);
        if (clock.value==='10') stopFall();
      },630);
    }
  });
  aim.addEventListener('input',()=>setAim(Number(aim.value)));
  // The exact separatrix falls between slider ticks.
  aim.addEventListener('keydown',e=>{
    if (impact===critical && e.key.startsWith('Arrow')) {
      e.preventDefault();
      setAim(['ArrowUp','ArrowRight'].includes(e.key)?2.599:2.598);
    }
  });
  clock.addEventListener('input',()=>{stopFall();setPulse(Number(clock.value));});
  inject.addEventListener('input',()=>injection(Number(inject.value)));
  get('guide').addEventListener('change',()=>rebuild());
  function point(event) {
    const rect=canvas.getBoundingClientRect();
    if (mode==='rays') {
      const {cy,scale}=geometry(w,h);
      setAim(+Math.min(4,Math.max(1.4,(cy-event.clientY+rect.top)/scale)).toFixed(3));
    } else if (mode==='echo' && data) {
      const {left,span}=plotBounds(w,h);
      injection(nearest((event.clientX-rect.left-left)/span*.3));
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if (e.button!==0 || !['rays','echo'].includes(mode)) return;
    canvas.setPointerCapture(e.pointerId);
    point(e);
  });
  canvas.addEventListener('pointermove',e=>{if (canvas.hasPointerCapture(e.pointerId)) point(e);});
  window.addEventListener('physics:lesson',e=>{
    const index=e.detail?.index;
    if (index>=0 && index<6) select(['rays','rays','rays','clocks','message','echo'][index],[3.5,2.598,critical][index]);
  });
  reduce.addEventListener('change',()=>{if (reduce.matches) {playing=false;stopFall();syncAnimation();}});
  document.addEventListener('visibilitychange',syncAnimation);
  shuffle();
  select(mode);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncAnimation();}).observe(canvas);
}
