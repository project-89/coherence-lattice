// Small, local, stroke-only symbols. All interactive glyphs get real labels.
const marks={
  play:'M6 4l13 8-13 8z',
  pause:'M8 5v14 M16 5v14',
  step:'M5 5l10 7-10 7z M19 5v14',
  reset:'M4 5v6h6 M4 11a8 8 0 1 1 1.8 6',
  minus:'M5 12h14',plus:'M5 12h14 M12 5v14',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4.8 2.4Q12 12.5 12 14 M12 17v.2',
  book:'M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2z M4 19a2 2 0 0 1 2-2h13 M8 4v12 M12 7h4',
  mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6l-6 6',
  listen:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
  expand:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
  collapse:'M9 3v6H3 M15 3v6h6 M21 15h-6v6 M9 21v-6H3',
  close:'M6 6l12 12 M6 18L18 6',
  arrow:'M4 12h16 M14 6l6 6-6 6',
  back:'M4 12h16 M10 6l-6 6 6 6',
  down:'M6 9l6 6 6-6',
  view:'M2 12Q12-3 22 12Q12 27 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  center:'M3 12h5 M16 12h5 M12 3v5 M12 16v5 M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M7 17l3-7 7-3-3 7z',
  path:'M3 14h4l3-8 4 12 3-8h4',
  fork:'M8 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M8 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M20 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M6 17V7 M6 16C6 9 18 16 18 7',
  tune:'M3 7h3m5 0h10 M3 17h10m5 0h3 M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  learn:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  graph:'M3 4v16h18 M6 15l4-6 4 3 6-8',
  math:'M19 7V4H5l8 8-8 8h14v-3',
  save:'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5',
  camera:'M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  check:'M4 12l5 5L20 6',
  link:'M10 7l2-2a5 5 0 1 1 7 7l-2 2 M7 10l-2 2a5 5 0 1 0 7 7l2-2 M8 16l8-8',
  forward:'M8 5l7 7-7 7'
};
export const $=id=>document.getElementById(id);
export const icon=name=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="${name==='pause'?3:1.6}" fill="${name==='play'?'currentColor':'none'}"><path d="${marks[name]}"/></svg>`;
export function glyphs(){
  document.querySelectorAll('i[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
}
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const slug=s=>s.toLowerCase().replace(/[^a-z0-9-]+/g,'-');
export const number=(n,places=3)=>{
  if(n==null)return '—';
  if(n===0)return '0';
  if(Math.abs(n)>=1e7||Math.abs(n)<.5*10**(-places))return n.toExponential(2);
  return n.toLocaleString('en-US',{maximumFractionDigits:places});
};
export const reading=(def,n)=>{
  const unit=n!=null?def[1]?.trim():'';
  return number(n,def[2])+(unit?(/^[%°×/]/.test(unit)?'':'\u202f')+unit:'');
};
export const btn=(cmd,label,extra='',css='outline',mark='')=>
  `<button class="${css}" data-cmd="${cmd}" ${extra}>${mark?icon(mark):''}${esc(label)}</button>`;
export function link(url,label,classes='') {
  if(location.protocol==='file:'&&url.startsWith('/')){
    if(url.startsWith('/genesis/?'))url='Genesis.html#'+url.split('?')[1];
    else if(url==='/genesis/')url='Genesis.html';
    else if(url==='/genesis/vision/')url='Vision.html';
    else if(url==='/genesis/film/')url='Film.html';
    else if(/^\/(data\/(genesis|physics)|output\/pdf\/)/.test(url))url='public'+url;
    else url=new URL(url,document.querySelector('link[rel=canonical]').href).href;
  }
  return `<a class="${classes}" href="${esc(url)}">${esc(label)}</a>`;
}
export const panelBtn=(id,label,css='outline')=>`<button class="${css}" data-panel="${id}">${esc(label)}</button>`;
export const para=t=>`<p>${esc(t)}</p>`;
export const section=(heading,html)=>`<section class="part"><h3>${esc(heading)}</h3>${html}</section>`;

let timer;
export function notify(text,ms=3700) {
  const el=$('notice');
  el.textContent=text;
  el.hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>el.hidden=true,ms);
}
export function download(name,blob,mime='application/json') {
  const a=document.createElement('a');
  const data=blob instanceof Blob?blob:new Blob([blob],{type:mime});
  a.href=URL.createObjectURL(data);
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),20000);
}
export async function copy(text) {
  try{
    await navigator.clipboard.writeText(text);
    notify('Copied.');
    return true;
  } catch {
    return false;
  }
}
export function showDialog(title,content,style=''){
  const dialog=$('reader');
  $('reader-title').textContent=title;
  $('reader-body').innerHTML=content;
  dialog.className=style;
  if(!dialog.open) dialog.showModal();
  $('reader-body').scrollTop=0;
}
export function changePressed(target,value) {
  const state=String(value);
  if(target.getAttribute('aria-pressed')!==state) target.setAttribute('aria-pressed',state);
}
