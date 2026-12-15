import {location,electronCount,errorSummary,volumeSamples} from './periodic-table-model.js';
import {metrics,filterNames,period,included,compare,value,scale,format,matches,neighbour,challenges,challengeResult,nearestRadius,radiusFraction} from './elements-model.js';
import {cloud,gradient,tint,energyPlot,profilePlot} from './elements-art.js';

const root=document.getElementById('elements');
const $=id=>document.getElementById('el-'+id);
const all=s=>[...root.querySelectorAll(s)];
const node=(tag,str='')=>{const el=document.createElement(tag);el.textContent=str;return el;};
const toggle=(el,key,on)=>el.toggleAttribute('data-'+key,Boolean(on));
const dataset=async id=>{
  const res=await fetch(new URL('../../data/physics/periodic-table-'+id+'.json',import.meta.url));
  if(!res.ok) throw Error(res.status);
  return res.json();
};
function drag(canvas,callback) {
  const seek=e=>callback(e.clientX-canvas.getBoundingClientRect().left);
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);seek(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)) seek(e);};
}
const refText=row=>({direct:'Direct',evaluated:'Evaluated',absent:'No entry'})[row.kind];
const option=row=>new Option(row.symbol+' · '+row.name,row.z);

function atlas({elements:rows,finalProfiles}) {
  const results=errorSummary(rows);
  const selected=$('metric'),filter=$('filter'),board=$('board'),grid=$('grid'),query=$('query');
  const byZ=n=>rows[Number(n)-1];
  const compact=matchMedia('(max-width:690px)');
  let a=byZ(18),b=byZ(19),key='living',view='table',paint='colour',panel='compare',shown=rows;
  let pick,profiles,p,frameIndex=0,probe=0,timer,readRadius,request;
  for(const [id,m] of Object.entries(metrics)) selected.add(new Option(m.label,id));
  for(const [id,name] of Object.entries(filterNames)) filter.add(new Option(name,id));
  $('mae').textContent='On the '+results.count+' direct references the adaptive mean absolute error is '+results.living.toFixed(8)+' eV. The fixed-background result is '+results.frozen.toFixed(8)+' eV. This comparison gives no accuracy advantage to adaptation.';
  for(const row of rows) {
    $('a').add(option(row));$('b').add(option(row));
    $('names').append(new Option(row.symbol+' · '+row.z,row.name));
    if(row.density) $('atom').add(option(row));
  }
  for(let i=1;i<=18;i++) {
    const e=node('span',i);e.className='el-ord';e.setAttribute('aria-hidden','true');
    e.style.gridArea='1 / '+(i+1);grid.append(e);
  }
  for(let i=1;i<=9;i++) {
    const e=node('span',i<8?i:(i-2)+'*');e.className='el-ord';e.setAttribute('aria-hidden','true');
    e.style.gridArea=(i+(i>=8?2:1))+' / 1';grid.append(e);
  }
  const series=['57–71','89–103'].map(s=>{
    const e=node('span',s);e.className='el-series';grid.append(e);return e;
  });
  const buttons=rows.map(row=>{
    const el=node('button');el.type='button';el.className='el-tile';el.dataset.z=row.z;
    const n=node('span',row.z),symbol=node('span',row.symbol),badge=node('span',row.converged?'':'!'),extra=node('span');
    n.className='el-z';symbol.className='el-symbol';badge.className='el-badge';extra.className='el-extra';
    toggle(el,'cloud',row.density);
    el.append(n,symbol,badge,extra);grid.append(el);
    el.onclick=()=>choose(row);
    el.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const columns=view==='cards'?getComputedStyle(grid).gridTemplateColumns.split(' ').length:0;
      const dest=neighbour(shown,row,e.key,columns);
      choose(dest);buttons[a.z-1].focus({preventScroll:true});
      buttons[a.z-1].scrollIntoView({block:'nearest',inline:'nearest'});
    };
    return el;
  });
  function position() {
    const offset=compact.matches&&view==='table'?0:1;
    rows.forEach((row,i)=>{
      const [line,col]=location(row.z);
      buttons[i].style.gridArea=(line+offset+(line>=8?1:0))+' / '+(col+offset);
    });
    series.forEach((e,i)=>e.style.gridArea=(i+6+offset)+' / '+(3+offset));
    $('markers').textContent=compact.matches&&view==='table'?'Choose Zoom to read atomic numbers or Cards for names and values.':'Select an element or move with the arrow keys. A dashed outline marks the comparison.';
  }
  function reveal() {
    if(view!=='zoom') return;
    const target=buttons[a.z-1].getBoundingClientRect(),scroller=$('scroll'),rect=scroller.getBoundingClientRect();
    if(target.left<rect.left+4||target.right>rect.right-4) scroller.scrollLeft+=target.left-rect.left-(rect.width-target.width)/2;
    if(target.top<rect.top+4||target.bottom>rect.bottom-4) scroller.scrollTop+=target.top-rect.top-(rect.height-target.height)/2;
  }
  function coloured() {
    const metric=metrics[key];
    const [lo,hi]=metric.bounds;
    $('low').textContent=lo;
    $('high').textContent=hi.toLocaleString('en-GB')+' '+metric.unit;
    $('ramp').style.background=gradient(key);
    $('note').textContent=metric.note+(paint==='area'?' Disc area shows position on this scale.':'');
    for(const [i,el] of buttons.entries()) {
      const row=rows[i],n=value(row,key),t=scale(n,key);
      el.style.setProperty('--rgb',t===null?'66,80,97':tint(t,key));
      el.style.setProperty('--diameter',(t===null?0:88*Math.sqrt(t))+'%');
      toggle(el,'gap',n===null);
      const summary=format(n)+(n===null?'':' '+metric.unit);
      el.title=row.name+' · '+metric.label+' · '+summary;
      el.setAttribute('aria-label',row.z+' '+el.title+(row.density?', cloud available':'')+(row.converged?'':', convergence flag'));
      const extra=el.lastChild; extra.replaceChildren(row.name,node('br'),format(n));
    }
  }
  function filtered() {
    shown=rows.filter(row=>included(row,filter.value));
    $('matches').textContent=shown.length+' / 118';
    rows.forEach((row,i)=>toggle(buttons[i],'muted',!shown.includes(row)));
  }
  function inspect() {
    for(const [i,el] of buttons.entries()) {
      el.setAttribute('aria-pressed',String(i===a.z-1));
      toggle(el,'pinned',i===b.z-1);el.tabIndex=i===a.z-1?0:-1;
    }
    const n=value(a,key);
    $('name').textContent=a.name;
    $('number').textContent=a.z+' '+a.symbol+' · Period '+period(a)+(!a.converged?' · !':'');
    $('value').textContent=format(n,true)+(n===null?' in NIST':' '+metrics[key].unit)+(key==='nist'&&n!==null?' · '+refText(a):'');
    $('pin').textContent='Pin '+a.symbol;
    $('pair').textContent=a.symbol+' vs '+b.symbol+' ↘';
    $('watch').textContent=a.density?'Cloud ↘':'No cloud';
    $('watch').disabled=!a.density;
    const profile=finalProfiles.find(s=>s.z===a.z);
    $('mini').hidden=!profile; $('fallback').hidden=!!profile;
    toggle($('globe'),'empty',!profile);
    $('globe').disabled=!profile;
    $('globe').setAttribute('aria-label',profile?'Replay '+a.name+' electron density':'No saved cloud for '+a.name);
    if(profile) cloud($('mini'),profile,profile);
    else $('fallback').textContent=a.symbol;
    reveal();
  }
  function choose(row,other=null) {
    if(!row) return;
    if(!shown.includes(row)) {filter.value='all';filtered();}
    b=other&&other!==row?other:row===b?a:b;
    a=row;inspect();update();
  }
  function pin() {
    const next=shown[(shown.indexOf(a)+1)%shown.length];
    choose(next,a);
  }
  function update() {
    if(panel==='compare') comparison();
    if(panel==='density') loadCloud();
  }
  $('pin').onclick=pin;
  selected.onchange=()=>{key=selected.value;coloured();inspect();if(panel==='compare') comparison();};
  filter.onchange=()=>{filtered();choose(shown.includes(a)?a:shown[0]);};
  all('button[data-paint]').forEach(el=>el.onclick=()=>{
    paint=el.dataset.paint;board.dataset.paint=paint;
    for(const b of all('button[data-paint]')) b.setAttribute('aria-pressed',String(b===el));
    coloured();
  });
  all('button[data-view]').forEach(el=>el.onclick=()=>{
    view=el.dataset.view;board.dataset.view=view;
    for(const b of all('button[data-view]')) b.setAttribute('aria-pressed',String(b===el));
    position();reveal();
  });
  compact.addEventListener('change',position);
  query.oninput=()=>query.setCustomValidity('');
  $('find').onsubmit=e=>{
    e.preventDefault();
    const result=matches(rows,query.value);
    if(!result.length) {
      query.setCustomValidity('Enter a name, symbol or atomic number from 1 to 118.');query.reportValidity();return;
    }
    choose(result[0]);query.value='';buttons[a.z-1].focus({preventScroll:true});
    if(view==='cards') buttons[a.z-1].scrollIntoView({block:'nearest'});
  };

  function line() {
    if (panel!=='compare') return;
    pick=energyPlot($('line'),rows,key,a,b);
  }
  function comparison() {
    $('versus').textContent=a.name+' and '+b.name;
    $('a').value=a.z;$('b').value=b.z;$('scrub').value=a.z;
    $('scrub').setAttribute('aria-valuetext',a.z+' · '+a.name);
    $('axis').textContent=metrics[key].label+' · '+metrics[key].unit+(metrics[key].log?' · log scale':'')+' · All 118 elements';
    const {difference}=compare(a,b,key);
    $('delta').textContent=difference===null?'A reference is missing. This difference is unknown.':
      a.name+' minus '+b.name+' is '+format(difference,true,true)+' '+metrics[key].unit+'.';
    const table=$('values');
    const header=node('tr'); header.append(...['Property',a.symbol,b.symbol,'First − second'].map(s=>node('th',s)));
    table.tHead.replaceChildren(header);
    const body=table.tBodies[0];body.replaceChildren();
    function add(label,left,right,diff='—') {
      const r=node('tr');r.append(node('th',label),node('td',left),node('td',right),node('td',diff));body.append(r);
    }
    add('Protons',a.z,b.z,a.z-b.z);
    for(const [id,label] of [['living','Adaptive'],['frozen','Fixed'],['nist','NIST'],['error','Model − NIST']]) {
      const {left,right,difference}=compare(a,b,id);
      add(label,format(left,true),format(right,true),difference===null?'Unknown':format(difference,true,true));
    }
    add('Reference',refText(a),refText(b));
    add('Convergence',a.converged?'Passed':'Flagged',b.converged?'Passed':'Flagged');
    const bars=$('bars');bars.replaceChildren();
    const max=Math.max(...a.occupations,...b.occupations);
    for(let i=0;i<4;i++) for(const row of [a,b]) {
      const line=node('div'),bar=node('i');
      line.className=row===a?'el-first':'el-second';
      bar.style.setProperty('--width',row.occupations[i]*100/max+'%');
      line.append(row.symbol+' · '+'spdf'[i],bar,node('span',format(row.occupations[i],true)));bars.append(line);
    }
    line();
  }
  $('a').onchange=()=>choose(byZ($('a').value));
  $('b').onchange=()=>{const other=byZ($('b').value);if(other===a)choose(b,a);else choose(a,other);};
  $('swap').onclick=()=>choose(b,a);
  $('scrub').oninput=()=>choose(byZ($('scrub').value));
  drag($('line'),x=>choose(byZ(pick(x))));
  new ResizeObserver(line).observe($('line'));

  function stop() {
    clearInterval(timer);timer=null;
    $('play').textContent=p&&frameIndex===p.frames.length-1?'Replay':'Play';
  }
  function displaySnapshot() {
    if(!p||panel!=='density'||$('replay').hidden) return;
    const frame=p.frames[frameIndex],radius=p.radius[probe];
    const pair=b.density&&$('overlay-on').checked?profiles.find(r=>r.z===b.z):null;
    $('frame').value=frameIndex;
    $('frame').setAttribute('aria-valuetext','Solver step '+frame.step);
    $('radius').value=probe;
    $('radius').setAttribute('aria-valuetext',radius.toPrecision(3)+' Bohr radii');
    $('step').textContent='Step '+frame.step+' · '+(frameIndex+1)+' of '+p.frames.length+' saved frames · '+electronCount(p,frame).toFixed(3)+' electrons';
    const shell=volumeSamples(p.radius,frame)[probe];
    $('radius-note').textContent='At '+radius.toPrecision(3)+' Bohr radii, density is '+shell.toPrecision(3)+' electrons per cubic Bohr radius.'+(radius>8?' This point lies beyond the image.':'');
    cloud($('cloud'),p,frame,probe);
    readRadius=profilePlot($('profile'),p,frame,pair,probe);
    if(frameIndex===p.frames.length-1) stop();
  }
  async function loadCloud() {
    stop(); p=null;
    $('replay').hidden=true;$('loading').hidden=false;
    $('cloud-title').textContent=a.name+' · electron density';
    $('atom').value=a.density?a.z:'';
    if(!a.density) {
      $('loading').textContent='No density checkpoints were saved for '+a.name+'. Choose a recorded atom above to begin a replay.';
      return;
    }
    $('loading').textContent='Loading recorded profiles…';
    try {
      request??=dataset('density');
      profiles=(await request).profiles;
    } catch {
      request=null;$('loading').textContent='The density records could not load. Select an atom to retry.';return;
    }
    if(panel!=='density'||!a.density) return;
    p=profiles.find(row=>row.z===a.z);
    $('frame').max=p.frames.length-1;$('radius').max=p.radius.length-1;
    probe=nearestRadius(p,radiusFraction(1));frameIndex=0;
    $('overlay').hidden=!b.density;
    $('overlay').querySelector('span').textContent='Compare '+b.name+' at its final step · dashed line';
    $('replay').hidden=false;$('loading').hidden=true;
    displaySnapshot();
  }
  $('atom').onchange=()=>choose(byZ($('atom').value));
  $('overlay-on').onchange=displaySnapshot;
  $('radius').oninput=()=>{probe=Number($('radius').value);displaySnapshot();};
  $('frame').oninput=()=>{frameIndex=Number($('frame').value);stop();displaySnapshot();};
  $('final').onclick=()=>{frameIndex=p.frames.length-1;stop();displaySnapshot();};
  $('play').onclick=()=>{
    if(timer) return stop();
    if(frameIndex===p.frames.length-1) frameIndex=0;
    displaySnapshot();$('play').textContent='Pause';
    timer=setInterval(()=>{frameIndex++;displaySnapshot();},765);
  };
  drag($('profile'),x=>{probe=readRadius(x);displaySnapshot();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  new ResizeObserver(displaySnapshot).observe($('profile'));

  function puzzle(index) {
    const challenge=challenges[index],{options,winner}=challengeResult(challenge,rows);
    [...$('puzzles').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    $('prompt').textContent=challenge.question;$('clue').textContent=challenge.explain;
    $('options').replaceChildren();$('feedback').textContent='';$('investigate').hidden=true;
    for(const item of options) {
      const el=node('button',item.name);
      el.type='button';el.setAttribute('aria-pressed','false');
      el.onclick=()=>{
        for(const button of $('options').children) button.setAttribute('aria-pressed',String(button===el));
        const result=winner.name+(winner.v===null?' lacks a reference.':' has the largest '+(winner.b?'fall':'absolute error')+' at '+format(Math.abs(winner.v),true)+' eV.');
        $('feedback').textContent=(winner===item?'Yes. ':'Compare the numbers. ')+result+' '+challenge.why;
        $('investigate').hidden=false;
      };
      $('options').append(el);
    }
    $('investigate').onclick=()=>{
      key=challenge.key;selected.value=key;coloured();
      const companion=winner.b||options.find(o=>o!==winner).a;
      choose(winner.a,companion);openPanel('compare',true);
    };
  }
  challenges.forEach((c,i)=>{
    const button=node('button','Question '+(i+1));button.type='button';
    button.onclick=()=>puzzle(i);$('puzzles').append(button);
  });
  const tabs=all('.el-tabs [role=tab]');
  function openPanel(name,scroll=false) {
    stop();panel=name;
    for(const tab of tabs) {
      const active=tab.id==='el-tab-'+name;
      tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
    }
    update();
    if(scroll) {
      $('tab-'+name).focus({preventScroll:true});
      $('bench').scrollIntoView({block:'start'});
    }
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>openPanel(tab.id.slice(7));
    tab.onkeydown=e=>{
      const index={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
      if(index===undefined)return;
      e.preventDefault();tabs[index].focus();tabs[index].click();
    };
  });
  all('[data-open]').forEach(el=>el.onclick=e=>{e.preventDefault();openPanel(el.dataset.open,true);});

  $('ready').hidden=false;$('status').hidden=true;
  position();coloured();filtered();inspect();comparison();puzzle(0);
}

if(root) dataset('results').then(atlas).catch(()=>{
  $('status').hidden=false;
  $('status').textContent='The table could not load. Open the energy records below or reload to try again.';
});
