// Every step remains readable without JS. The fragment doubles as a teaching link.
const key='coherence.physics.last';
const resume=document.querySelector('[data-resume]');
if(resume) {
  try {
    const {slug,step}=JSON.parse(localStorage.getItem(key)||'{}');
    const row=Array.from(document.querySelectorAll('[data-entry]')).find(a=>a.dataset.entry===slug);
    if(row && Number.isInteger(step) && step>0 && step<=6) {
      resume.href=row.href+'#lesson-'+step;
      resume.textContent=`Resume · ${row.querySelector('strong').textContent} · ${step} →`;
      resume.hidden=false;
    }
  } catch { /* Storage is optional. */ }
}

const chapter=document.querySelector('[data-chapter]');
if(chapter) {
  const tasks=[...chapter.querySelectorAll('.pj-task')];
  const links=[...chapter.querySelectorAll('.pj-walk nav a')];
  const lab=chapter.querySelector('#lab');
  const note=document.createElement('aside');
  note.className='pj-fieldnote';
  note.hidden=true;
  lab.prepend(note);
  for(const box of chapter.querySelectorAll('.pj-companion')){
    const button=box.querySelector('button');
    const input=box.querySelector('textarea');
    // Keep shared links on the same preview or deployed host as the reader.
    if(location.protocol==='https:'||location.protocol==='http:'){
      const base=new URL(document.querySelector('link[rel=canonical]').href).origin;
      input.value=input.value.replaceAll(base+'/',location.origin+'/');
    }
    button.hidden=false;
    button.addEventListener('click',async()=>{
      const feedback=box.querySelector('[role=status]');
      try {await navigator.clipboard.writeText(input.value);feedback.textContent='Prompt copied.';}
      catch {input.focus();input.select();feedback.textContent='Text selected. Use Copy.';}
    });
  }
  let active=-1;
  function choose(index, jump) {
    tasks.forEach((task,i)=>{
      task.hidden=i!==index;
      if (i===index) links[i].setAttribute('aria-current','step');
      else links[i].removeAttribute('aria-current');
    });
    if(!jump) return;
    const task=tasks[index];
    const prompt=task.querySelector('.pj-prompt').cloneNode(true);
    const back=prompt.querySelector('a');
    back.href='#lesson-'+(index+1);
    back.textContent='Back to the lesson ↓';
    note.replaceChildren(prompt);
    note.hidden=false;
    try { localStorage.setItem(key,JSON.stringify({slug:chapter.dataset.chapter,step:index+1})); } catch {}
    // Coming back from the instrument should retain the learner’s changes.
    if(index!==active){
      active=index;
      window.dispatchEvent(new CustomEvent('physics:lesson',{detail:{index}}));
    }
    task.querySelector('h2').focus({preventScroll:true});
    task.scrollIntoView({block:'start'});
  }
  function follow() {
    const index=tasks.findIndex(task=>'#'+task.id===location.hash);
    if(index>=0) choose(index,true);
  }
  choose(0,false);
  window.addEventListener('hashchange',follow);
  if(document.readyState==='complete') follow();
  else window.addEventListener('load',follow,{once:true});
}
