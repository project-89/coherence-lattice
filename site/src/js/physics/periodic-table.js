import {models, chartFrame, dwell, errorSummary, location, findElement, yScale, electronCount, volumeSamples, interpolate} from './periodic-table-model.js';

const root = document.querySelector('[data-pt-lab]');
const $ = selector => root.querySelector(selector);
const ice = '#91e9ec', gold = '#ffdb9f', ink = '#071523';
const fmt = number => number.toLocaleString('en-GB', {minimumFractionDigits:3, maximumFractionDigits:3});
const signed = n => (n < 0 ? '−' : '+') + (Math.abs(n)<0.001 ? Math.abs(n).toExponential(3) : fmt(Math.abs(n)));
const data = async suffix => {
  const res = await fetch(new URL('../../data/physics/periodic-table' + suffix + '.json', import.meta.url));
  if (!res.ok) throw new Error(res.statusText);
  return res.json();
};

function axes(canvas, left, ticks, fraction) {
  const {width:w,height:h} = canvas.getBoundingClientRect();
  const d = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(w*d);
  canvas.height = Math.round(h*d);
  const ctx = canvas.getContext('2d');
  ctx.scale(d,d);
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const right = w-17, base = h-29;
  const x = f => left+(right-left)*f;
  const y = v => base-(base-16)*fraction(v);
  function line(x1,y1,x2,y2,colour,weight=1) {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2);
    ctx.strokeStyle = colour; ctx.lineWidth=weight; ctx.stroke();
  }
  for (const v of ticks) {
    ctx.fillStyle='#aac2d3';
    ctx.fillText(v.toLocaleString('en-GB'), left-8, y(v)+4);
    line(left,y(v),right,y(v),'#213849');
  }
  function tick(f, label) {
    ctx.fillStyle='#aac2d3'; ctx.textAlign='center';
    ctx.fillText(label, x(f),base+20);
  }
  function trace(points) {
    ctx.beginPath();
    for (const [i,[f,v]] of points.entries()) ctx[i?'lineTo':'moveTo'](x(f),y(v));
    ctx.strokeStyle=ice; ctx.lineWidth=1.9; ctx.stroke();
    ctx.lineTo(x(points.at(-1)[0]),base); ctx.lineTo(x(points[0][0]),base);
    ctx.closePath();
    const glow=ctx.createLinearGradient(0,16,0,base);
    glow.addColorStop(0,'#40c8d550'); glow.addColorStop(1,'#40c8d504');
    ctx.fillStyle=glow; ctx.fill();
  }
  return {ctx,x,y,base,line,tick,trace};
}

function plot(canvas,{visible:rows,ticks,fraction:f,pick,extent},key,z,showNist) {
  const scale = yScale(key,rows);
  const {ctx,x,y,base,line,tick,trace}=axes(canvas,scale.log ? 65:31,scale.ticks,scale.fraction);
  for (const [i,n] of ticks.entries()) if (x(1)-x(0)>230 || i%2===0) tick(f(n),n);
  trace(rows.map(row=>[f(row.z),row[key]]));
  const row = rows[z-1], next = rows[z] ?? rows[z-2];
  const X = x(f(z)), Y = y(row[key]);
  line(X,10,X,base,'#ffe3ab85');
  if (next) line(X,Y,x(f(next.z)),y(next[key]),gold,2.8);
  for (const r of rows) {
    ctx.beginPath(); ctx.arc(x(f(r.z)),y(r[key]),rows.length>36 ? 1.5:2.8,0,2*Math.PI);
    ctx.fillStyle=ice; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(X,Y,6,0,2*Math.PI);
  ctx.fillStyle=ink; ctx.fill(); ctx.strokeStyle=gold; ctx.lineWidth=2.2; ctx.stroke();
  if (showNist) for (const r of rows) {
    if (r.nist===null) continue;
    const dx=x(f(r.z)),dy=y(r.nist),a=rows.length>36 ? 3.1:4.6;
    ctx.beginPath(); ctx.moveTo(dx-a,dy); ctx.lineTo(dx,dy-a);
    ctx.lineTo(dx+a,dy); ctx.lineTo(dx,dy+a); ctx.closePath();
    ctx.fillStyle=r.kind==='direct' ? gold:ink; ctx.fill(); ctx.strokeStyle=gold; ctx.lineWidth=1.2; ctx.stroke();
  }
  if (extent<=11) {
    ctx.font='600 14px system-ui, sans-serif';
    for (const r of rows) {
      ctx.textAlign=r.z===1?'left':'center';
      ctx.fillStyle=r.z===z ? gold:ice;
      ctx.fillText(r.symbol,x(f(r.z)),y(r[key])+(y(r[key])<35?25:-15));
    }
  }
  if (z===1 && rows.length===1) {
    ctx.textAlign='center';
    ctx.font='14px system-ui, sans-serif';ctx.fillStyle=gold;
    ctx.fillText('Where will helium land?',x(.56),base*.48,x(1)-x(.17));
  }
  $('#pt-scale').textContent=scale.log ? '· log scale' : '';
  return offset=>pick((offset-x(0))/(x(1)-x(0)));
}

function grid(rows, select) {
  const grid = $('#pt-grid');
  const largestPopulation=Math.max(...rows.flatMap(r=>r.occupations));
  const cells = rows.map(row=>{
    const b=document.createElement('button'), [i,j]=location(row.z);
    b.style.gridArea=i+' / '+j;
    b.type='button';
    b.innerHTML='<small>'+row.z+'</small>'+row.symbol;
    b.onclick=()=>select(row.z);
    b.onkeydown=e=>{
      const delta = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];
      if (!delta) return;
      e.preventDefault();
      const dest = ['ArrowLeft','ArrowRight'].includes(e.key) ? rows[row.z-1+delta] :
        rows.find(r=>location(r.z)[0]===i+delta && location(r.z)[1]===j);
      if (dest) { select(dest.z); cells[dest.z-1].focus(); }
    };
    grid.append(b);
    $('#pt-elements').append(new Option(row.symbol+' · '+row.z, row.name));
    return b;
  });
  for (const [row,label] of [[6,'57–71'], [7,'89–103']]) {
    const placeholder=document.createElement('span');
    placeholder.style.gridArea=row+' / 3'; placeholder.textContent=label;
    grid.append(placeholder);
  }
  const field=$('#pt-query');
  field.oninput=()=>field.setCustomValidity('');
  $('.pt-search').onsubmit=e=>{
    e.preventDefault();
    const dest=findElement(rows,field.value);
    if (!dest) {
      field.setCustomValidity('Try a name, symbol or atomic number from 1 to 118.');
      field.reportValidity();
      return;
    }
    select(dest.z);
    cells[dest.z-1].focus();
  };
  let lastKey,lastZ;
  return (row,key)=>{
    if (lastKey!==key) {
      const scale = yScale(key,rows);
      cells.forEach((b,i)=>{
        const r=rows[i];
        b.style.setProperty('--light',.08+.49*scale.fraction(r[key]));
        b.title=r.z+' · '+r.name+' · '+fmt(r[key])+' eV';
        b.setAttribute('aria-label',b.title);
        b.tabIndex=-1;
        b.setAttribute('aria-pressed','false');
      });
    }
    if (lastZ) {
      cells[lastZ-1].tabIndex=-1;
      cells[lastZ-1].setAttribute('aria-pressed','false');
    }
    const b=cells[row.z-1];
    b.tabIndex=0; b.setAttribute('aria-pressed','true');
    if (lastZ!==row.z) {
      const host=$('#pt-occupations');
      host.replaceChildren();
      for (const [i,value] of row.occupations.entries()) {
        const item=document.createElement('div'), mark=document.createElement('span'), label=document.createElement('span');
        mark.className='pt-share';
        mark.style.setProperty('--share',100*value/largestPopulation+'%');
        label.textContent=Number(value.toFixed(3));
        item.append('spdf'[i],mark,label);
        host.append(item);
      }
    }
    lastZ=row.z; lastKey=key;
    $('#pt-table-readout').textContent=b.title+' · '+models[key][0]+(yScale(key,rows).log?' · logarithmic shading':' · linear shading')+
      (row.converged ? '' : ' · Check screened convergence');
    const scroller=$('.pt-scroll');
    if ($('#pt-table').open && scroller.scrollWidth>scroller.clientWidth) {
      const dx=b.getBoundingClientRect().left-scroller.getBoundingClientRect().left;
      if (dx<4 || dx+b.offsetWidth>scroller.clientWidth-4) scroller.scrollLeft+=dx-scroller.clientWidth/2;
    }
  };
}

// Colour by spherical density at the centre of each pixel. The common
// logarithmic range spans all recorded samples, including the initial guesses.
function cloud(profile,frame,canvas=$('#pt-cloud')) {
  const ctx=canvas.getContext('2d'), n=canvas.width;
  const bitmap=ctx.createImageData(n,n);
  const samples=volumeSamples(profile.radius,frame);
  for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
    const r=16*Math.hypot((i+.5)/n-.5,(j+.5)/n-.5);
    const value=interpolate(profile.radius,samples,r);
    const light=Math.log10(1+value*1e9)/23;
    const alpha=1-(1-light)**2.5;
    const h=(i+j*n)*4;
    bitmap.data[h]=7+alpha*139+109*alpha**5;
    bitmap.data[h+1]=21+alpha*214;
    bitmap.data[h+2]=35+alpha*200-67*alpha**6;
    bitmap.data[h+3]=255;
  }
  ctx.putImageData(bitmap,0,0);
}
function radialPlot(profile, frame) {
  const radius=profile.radius;
  const counts=frame.radial.map((q,i)=>q*radius[i]);
  // Common vertical scale within each replay, and for the Ar / K comparison.
  const peak=Math.max(...profile.frames.flatMap(f=>f.radial.map((q,i)=>q*radius[i])));
  const high=4*Math.ceil(peak/4);
  const {tick,trace}=axes($('#pt-profile'),28,[0,1,2,3,4].map(i=>i*high/4),v=>v/high);
  const f=r=>(Math.log10(r)+6)/8;
  for (const r of [.00001,.001,.1,1,10]) tick(f(r),String(r));
  trace(radius.map((r,i)=>[f(r),counts[i]]));
  const max=radius[counts.indexOf(Math.max(...counts))];
  $('#pt-profile-caption').textContent='The tallest sampled peak is at '+max.toPrecision(3)+' Bohr radii. Argon and potassium share the same vertical scale.';
}

function density(rows, selected) {
  const details=$('#pt-density'), slider=$('#pt-frame'), select=$('#pt-atom'), play=$('#pt-play');
  const status=$('#pt-density-status');
  let profiles, profile, timer, loading=false;
  function stop() { clearInterval(timer); timer=null; play.textContent='Play'; }
  function show(n) {
    const frame=profile.frames[n];
    slider.value=n;
    slider.setAttribute('aria-valuetext','Step '+frame.step);
    $('#pt-step').textContent='Step '+frame.step;
    $('#pt-count').textContent=electronCount(profile,frame).toFixed(3)+' electrons';
    cloud(profile,frame); radialPlot(profile,frame);
    if (n===profile.frames.length-1) stop();
  }
  function choose(z, final=false) {
    stop();
    profile=profiles.find(p=>p.z===z);
    select.value=z; slider.max=profile.frames.length-1;
    show(final ? Number(slider.max):0);
  }
  async function open() {
    if (!details.open) { stop(); return; }
    if (loading) return;
    if (!profiles) {
      loading=true;
      try {
        profiles=(await data('-density')).profiles;
        for (const p of profiles) select.append(new Option(p.z+' · '+rows[p.z-1].name,p.z));
        $('#pt-replay').hidden=false;
      } catch {
        status.textContent='Could not load the density data. Close and reopen to retry.';
        return;
      } finally { loading=false; }
    }
    if (!details.open) return;
    const row=rows[selected()-1];
    status.hidden=row.density;
    if (!row.density) status.textContent='No replay was saved for '+row.name+'. Showing Argon instead.';
    choose(row.density ? row.z:18);
  }
  details.ontoggle=open;
  play.onclick=()=>{
    if (timer) { stop(); return; }
    if (slider.value===slider.max) show(0);
    play.textContent='Pause';
    timer=setInterval(()=>show(Number(slider.value)+1),760);
  };
  slider.oninput=()=>{stop();show(Number(slider.value));};
  $('#pt-last').onclick=()=>{stop();show(Number(slider.max));};
  select.onchange=()=>{status.hidden=true;choose(Number(select.value),slider.value===slider.max);};
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  new ResizeObserver(()=>{
    if (details.open && profile) radialPlot(profile,profile.frames[slider.value]);
  }).observe($('#pt-profile'));
  return ()=>{if (details.open) open(); else details.open=true;};
}

function prompt(z,key,limit) {
  if (limit) return 'Choose a dot or move the slider. Discover lets you build the line one atom at a time.';
  if (z===1) return 'Add one of each to reach helium. Will its electron be easier or harder to remove?';
  if (z===2) return 'Helium holds on more tightly. Predict where lithium will land before you add another pair.';
  if (z===118) return 'You have reached oganesson. Reveal the table and see where the sharpest drops fall.';
  if (key==='shared') return 'Can you find a drop with every particle sharing the lowest state?';
  if (key==='unscreened') return 'Look for the first three steep drops. Where does the third one happen?';
  if (z===3) return 'A stronger nucleus, yet a much easier escape. Press Play and look for the next big drop.';
  if (z===10 || z===18) return 'Another high point. What do you expect the next electron to cost?';
  if (z===11 || z===19) return 'A familiar drop. How many steps separate this one from the last big fall?';
  return 'Look for the sharp falls. If you began a new row at each one, which elements would line up?';
}

function start({elements:rows,finalProfiles}) {
  const slider=$('#pt-z'), canvas=$('#pt-chart'), nist=$('#pt-nist');
  const modelButtons=root.querySelectorAll('[data-pt-model]'), limits=root.querySelectorAll('[data-pt-limit]');
  const run=$('#pt-run'), table=$('#pt-table'), details=$('#pt-density');
  const stats=errorSummary(rows);
  let z=1, key='living', limit=0, pick, timer, frame;
  const updateGrid=grid(rows,n=>choose(n,118));
  const replay=density(rows,()=>z);
  $('#pt-errors').textContent='Mean absolute error across all '+stats.count+' direct values, including flagged calculations. Screened '+stats.frozen.toFixed(8)+' eV · Adaptive '+stats.living.toFixed(8)+' eV.';
  function draw() { pick=plot(canvas,frame,key,z,nist.checked); }
  function playbackLabel() {
    run.textContent=timer?'Pause':z===rows.length?'Replay':'Play';
    run.setAttribute('aria-label',run.textContent+' the sequence of elements');
    $('.pt-readout').setAttribute('aria-live',timer?'off':'polite');
  }
  function stop() { clearTimeout(timer);timer=null;playbackLabel(); }
  function choose(n,mode=limit,playing=false) {
    if (!playing) stop();
    z=Math.max(1,Math.min(rows.length,n));
    limit=mode && z>mode ? rows.length:mode;
    const row=rows[z-1], previous=rows[z-2], next=rows[z];
    frame=chartFrame(rows,key,z,limit);
    const {change}=frame;
    slider.max=limit||rows.length; slider.value=z;
    slider.setAttribute('aria-valuetext',z+' '+row.name+', '+fmt(row[key])+' electronvolts');
    canvas.setAttribute('aria-label',models[key][0]+' ionisation energy for atomic numbers 1 through '+frame.visible.length);
    for (const b of modelButtons) b.setAttribute('aria-pressed',String(b.dataset.ptModel===key));
    for (const b of limits) b.setAttribute('aria-pressed',String(Number(b.dataset.ptLimit)===limit));
    $('#pt-prev').disabled=z===1; $('#pt-next').disabled=z===Number(slider.max);
    $('#pt-add').disabled=$('#pt-end').disabled=z===rows.length;
    $('#pt-prompt').textContent=prompt(z,key,limit);
    $('#pt-name').textContent=row.name;
    $('#pt-symbol').textContent=row.symbol;
    $('#pt-number').textContent='No. '+z;
    $('#pt-counts').textContent=z===1?'1 proton · 1 electron':z+' protons · '+z+' electrons';
    $('#pt-energy').textContent=fmt(row[key])+' eV';
    $('#pt-change').textContent=limit && next && z<limit ?
      'At '+next.name+' ('+next.z+') the energy '+(next[key]>row[key]?'rises':'falls')+' by '+fmt(Math.abs(next[key]-row[key]))+' eV.' :
      change===null ? 'The energy needed to free this electron.' :
      (change>0?'Up ':'Down ')+fmt(Math.abs(change))+' eV from '+previous.name+'.';
    const sample=key==='living' && finalProfiles.find(p=>p.z===z);
    $('#pt-glimpse').hidden=!sample;
    if (sample) {
      $('#pt-glimpse').setAttribute('aria-label','Inspect the recorded electron density for '+row.name);
      cloud(sample,sample,$('#pt-preview'));
    }
    $('#pt-reference').hidden=$('#pt-comparison').hidden=!nist.checked;
    $('#pt-flag').hidden=row.converged;
    $('#pt-reference').textContent=row.nist===null?'No NIST value in this snapshot.':
      'NIST '+row.kind+' · '+fmt(row.nist)+' eV. Model minus reference '+signed(row[key]-row.nist)+' eV.';
    $('#pt-difference').textContent=row.name+' · Adaptive minus Screened '+signed(row.living-row.frozen)+' eV.';
    $('#pt-description').textContent=models[key][1];
    updateGrid(row,key);
    playbackLabel();
    draw();
  }
  function discover(n) {
    table.open=false;
    details.open=false;
    choose(n,0);
  }
  function schedule() {
    timer=setTimeout(()=>{
      choose(z+1,0,true);
      if (z===rows.length) stop(); else schedule();
    },dwell(z));
    playbackLabel();
  }
  run.onclick=()=>{
    if (timer) return stop();
    discover(z===rows.length ? 1:z);
    schedule();
  };
  $('#pt-add').onclick=()=>discover(z+1);
  $('#pt-end').onclick=()=>discover(rows.length);
  $('#pt-reset').onclick=()=>lesson(0);
  $('#pt-argon').onclick=()=>discover(18);
  $('#pt-glimpse').onclick=()=>{
    stop(); replay();
    details.querySelector('summary').focus();
    details.scrollIntoView({block:'start'});
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) stop();});
  for (const b of modelButtons) b.onclick=()=>{ key=b.dataset.ptModel; choose(z); };
  for (const b of limits) b.onclick=()=>{
    const mode=Number(b.dataset.ptLimit);
    if (!mode) discover(z);
    else choose(Math.min(z,mode),mode);
  };
  slider.oninput=()=>choose(Number(slider.value));
  nist.onchange=()=>choose(z);
  $('#pt-prev').onclick=()=>choose(z-1);
  $('#pt-next').onclick=()=>choose(z+1);
  table.ontoggle=()=>{if (table.open) choose(z,118);};
  details.addEventListener('toggle',()=>{if (details.open) stop();});
  function point(e) { choose(pick(e.clientX-canvas.getBoundingClientRect().left)); }
  canvas.onpointerdown=e=>{ canvas.setPointerCapture(e.pointerId); point(e); };
  canvas.onpointermove=e=>{ if (canvas.hasPointerCapture(e.pointerId)) point(e); };
  function lesson(i) {
    if (!Number.isInteger(i) || i<0 || i>5) return;
    key=['living','living','living','shared','living','living'][i];
    nist.checked=i===2 || i===5;
    table.open=i===2;
    if (i!==4) details.open=false;
    choose([1,3,18,18,18,79][i],[0,0,118,36,36,118][i]);
    if (i===4) replay();
  }
  window.addEventListener('physics:lesson',e=>lesson(e.detail.index));
  $('#pt-status').hidden=true;
  $('#pt-interactive').hidden=false;
  lesson(/^#lesson-[1-6]$/.test(window.location.hash)?Number(window.location.hash.at(-1))-1:0);
  new ResizeObserver(draw).observe(canvas);
}
if (root) data('-results').then(start).catch(()=>{
  $('#pt-status').hidden=false;
  $('#pt-status').textContent='The interactive chart could not load. Download the data in the methods below.';
});
