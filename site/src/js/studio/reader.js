import {graph} from './graph.js';
import {readAnswer,closeEnough} from './answer.js';

const store='coherence.maths.studio.v1';
let progress;
try{progress=JSON.parse(localStorage.getItem(store))}catch{/* Private study still works. */}
const one=(parent,s)=>parent.querySelector(s);
const all=(parent,s)=>[...parent.querySelectorAll(s)];
function home(root){
  const search=one(root,'input[type=search]');
  const shelves=all(root,'.st-shelf');
  const volumes=all(root,'.st-volume');
  const returnLink=one(root,'[data-resume-book]');
  const normalise=s=>s.toLowerCase().normalize('NFD').replace(/\p{Mark}/gu,'');
  function filter(){
    let n=0;
    const q=normalise(search.value.trim());
    for(const v of volumes){
      const hits=all(v,'.st-hits a');
      hits.forEach(a=>a.hidden=!normalise(a.textContent).includes(q));
      const present=hits.some(a=>!a.hidden);
      one(v,'.st-hits').hidden=!q||!present;
      const found=normalise(one(v,'a').textContent).includes(q)||present;
      v.hidden=!found;if(found)n++;
    }
    shelves.forEach(s=>s.hidden=!one(s,'.st-volume:not([hidden])'));
    one(root,'.st-sections').hidden=!!q;
    one(root,'output').textContent=q?(n?n+' of '+volumes.length+' notebooks':'No matches. Try another word.'):'';
  }
  function showProgress(){
    one(root,'.st-return').hidden=!progress;
    for(const vol of volumes){
      const id=vol.dataset.bookId;
      const label=one(vol,'[data-total]');
      const done=progress?.done?.[id]?.length;
      label.textContent=done?done+' of '+label.dataset.total+' checks passed':label.dataset.total+' examples';
      if(id===progress?.last){
        returnLink.href=one(vol,'a').href+'#'+progress.section;
        returnLink.textContent='Resume · '+one(vol,'strong').textContent+' →';
      }
    }
  }
  one(root,'[data-forget]').onclick=()=>{
    try{localStorage.removeItem(store)}catch{/* unavailable */}
    progress=null;showProgress();
  };
  search.oninput=filter;
  filter();showProgress();
}
async function openBook(root){
  const {book:id,group}=root.dataset;
  const [{default:books},art]=await Promise.all([
    import('./'+group+'.js'),import('./'+group+'-art.js')
  ]);
  const lessons=books[id],chapters=all(root,'.st-topic'),menu=one(root,'.st-outline');
  const keys=all(menu,'nav a'),remember=one(root,'[data-track]');
  const mobile=matchMedia('(max-width:840px)');
  const instrument=graph(root,art,id);
  const completed=new Set(progress?.done?.[id]||[]);
  let active;
  remember.checked=!!progress;
  function save(){
    one(root,'[data-progress]').textContent=completed.size+' of '+lessons.length+' concept checks passed';
    keys.forEach((a,i)=>a.toggleAttribute('data-solved',completed.has(i)));
    if(!remember.checked)return;
    try{
      progress=JSON.parse(localStorage.getItem(store))||{done:{}};
      progress.last=id;progress.section=active.id;
      progress.done[id]=[...completed];
      localStorage.setItem(store,JSON.stringify(progress));
    }catch{
      remember.checked=false;
      one(root,'[data-progress]').textContent='Progress stays in this tab. Device storage unavailable.';
    }
  }
  remember.onchange=()=>{
    if(!remember.checked){
      progress=null;
      try{localStorage.removeItem(store)}catch{/* unavailable */}
    }
    save();
  };
  function visit(first=false){
    const current=chapters.findIndex(c=>'#'+c.id===location.hash);
    const i=current<0?0:current;
    active=chapters[i];
    instrument.stop();
    chapters.forEach(c=>c.hidden=c!==active);
    keys.forEach((a,j)=>{
      if(i===j)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');
    });
    instrument.plot.hidden=!lessons[i];
    if(lessons[i])instrument.load(active,lessons[i],i);
    one(menu,'summary span').textContent=mobile.matches?' · '+(i+1)+' / '+chapters.length:'';
    if(mobile.matches)menu.open=false;
    save();
    if(!first||current>=0){
      one(active,'h2').focus({preventScroll:true});
      active.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  mobile.onchange=()=>{menu.open=!mobile.matches;};
  for(const [i,l] of lessons.entries()){
    const topic=chapters[i];
    const form=one(topic,'form');
    form.onsubmit=e=>{
      e.preventDefault();
      const n=readAnswer(one(form,'input').value);
      const feedback=one(form,'.st-feedback');
      if(n===null){feedback.textContent='Try a number like −0.5 or a fraction like 3/4.';return;}
      const result=l.fn(l.to),ok=closeEnough(n,result);
      feedback.textContent=ok?'Yes. The output is '+Number(result.toPrecision(6))+' to the precision shown. Now test the idea below.':
        (n<result?'A little higher. ':'A little lower. ')+'Try substituting '+l.to+' for x. Open the walkthrough for help.';
      if(ok)instrument.set(l.to);
    };
    one(topic,'[data-show]').onclick=()=>{instrument.set(l.to);instrument.plot.scrollIntoView({block:'center'});};
    const check=one(topic,'.st-test');
    for(const b of all(check,'button'))b.onclick=()=>{
      const ok=b.dataset.choice==='yes';
      all(check,'button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
      one(check,'.st-feedback').textContent=(ok?'Yes. ':'Try again. ')+l.why;
      if(ok){completed.add(i);save();}
    };
  }
  const derive=one(root,'#derive'), lines=all(derive,'[data-line]');
  let pos=0;
  function move(n,scroll=true){
    pos=n;
    lines.forEach((node,i)=>{
      node.hidden=i>pos;
      const prompt=one(node,'.st-choose');
      if(prompt){
        prompt.hidden=pos!==i;
        one(prompt,'.st-feedback').textContent='';
        all(prompt,'button').forEach(b=>b.removeAttribute('aria-pressed'));
      }
    });
    one(derive,'[data-undo]').disabled=pos===0;
    one(derive,'.st-history span').textContent=pos+' of '+(lines.length-1)+' moves';
    if(scroll){
      const node=lines[pos];
      node.tabIndex=-1;node.focus({preventScroll:true});node.scrollIntoView({block:'center'});
    }
  }
  lines.forEach((line,i)=>{
    for(const b of all(line,'.st-choose button')){
      b.onclick=()=>{
        if(b.dataset.choice==='yes')move(i+1);
        else{
          b.setAttribute('aria-pressed','true');
          one(line,'.st-feedback').textContent='Check this step. '+one(lines[i+1],':scope > p').textContent;
        }
      };
    }
  });
  one(root,'[data-undo]').onclick=()=>move(Math.max(0,pos-1));
  one(root,'[data-reset-moves]').onclick=()=>move(0);
  one(root,'[data-copy-tutor]').onclick=async e=>{
    const btn=e.currentTarget,area=one(root,'textarea');
    try{await navigator.clipboard.writeText(area.value);btn.textContent='Copied';}
    catch{area.select();btn.textContent='Selected · copy the text';}
  };
  addEventListener('hashchange',()=>visit());
  move(0,false);visit(true);
  root.dataset.ready='true';
}
const book=document.querySelector('.st-book'),shelves=document.querySelector('.st-home');
if(book)await openBook(book);
if(shelves)home(shelves);
