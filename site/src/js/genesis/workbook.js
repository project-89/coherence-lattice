// A scratchpad deliberately detached from a Trial. Here an inverse question
// can have no admissible solution, or an entire interval of them.
import {exactResponse,ETA} from './world/field.js';
import {esc,number} from './ui.js';
import {mountEquation} from './symbols.js';

const named={
  pull:['The neighbour’s pull','P','One contribution to a hand’s turning rate. With no other neighbours, subtract the free speed from the observed rate.','state'],
  link:['One link','K','How strongly the two hands affect each other. In this example it can range from zero through four.','struct'],
  sine:['Phase difference','sine of delta','The height of the moving hand when the other hand points due right.','op'],
  angle:['Alignment','cosine of delta','The horizontal coordinate on the unit circle. Opposed hands have alignment minus one.','state'],
  rate:['Change in a link','K dot','Above zero the link grows. Below zero it shrinks. The learning rate in this example is 0.65.','state'],
  ratio:['Link response','R zero of K','The circular response is the ratio of two modified Bessel functions. The scratchpad evaluates the convergent series.','op'],
  loss:['Release','K over four','A continuing cost to keeping the link strong.','param'],
  eta:['Learning rate','eta','Multiply the difference by 0.65 to obtain the rate in this scratchpad.','param']
};
const law=tex=>({tex,terms:named});
const formulas={
  pull:law(String.raw`[[pull|P]]=[[link|K]]\,[[sine|\sin\delta]]`),
  inverse:law(String.raw`[[link|K]]=\frac{[[pull|P]]}{[[sine|\sin\delta]]}`),
  link:law(String.raw`[[rate|\dot K]]=[[eta|\eta]]\left([[angle|\cos\delta]]\,[[ratio|R_0(K)]]-[[loss|K/4]]\right)`),
  level:law(String.raw`[[angle|\cos\delta]]=\frac{[[loss|K/4]]}{[[ratio|R_0(K)]]}`)
};
const snap=x=>Math.abs(x)<1e-14?0:x;
export function evaluatePad(degrees,k,target) {
  const t=degrees*Math.PI/180,c=snap(Math.cos(t)),s=snap(Math.sin(t));
  const r=exactResponse(k);
  const divisor=s===0?null:target/s;
  return {
    x:c,y:s,pull:k*s,change:ETA*(c*r-k/4),r,
    threshold:r===0?null:(k/4)/r,
    inverse:divisor,valid:divisor===null?target===0:divisor>=-1e-14&&divisor<=4+1e-14
  };
}

function graph(row,degrees,alignment){
  const ink='#82ead8',gold='#fdc979',muted='#708aa1';
  const f=v=>alignment?Math.cos(v):Math.sin(v);
  const line=Array.from({length:121},(_,i)=>
    (i?'L':'M')+(118+i*1.4)+' '+(52-34*f((i/60-1)*Math.PI))).join(' ');
  const x=49+row.x*34,y=52-row.y*34,z=202+degrees*84/180;
  const a=alignment?row.x:row.y,b=52-a*34;
  return `<svg viewBox="0 0 300 116" role="img" aria-label="${alignment?'Cosine':'Sine'} at ${degrees} degrees is ${number(a,4)}">
    <g fill="none" stroke-width=".75" stroke="${muted}" opacity=".7">
      <circle cx="49" cy="52" r="34"/><path d="M8 52H90M49 11V93 M111 52H294 M202 12V93"/>
      <path stroke-dasharray="2 4" d="M118 18H286V86H118Z"/>
    </g>
    <path d="M49 52H83" stroke="${gold}" stroke-width="2.3"/>
    <path d="M49 52L${x} ${y}" stroke="${ink}" stroke-width="2.2"/>
    <path d="M${x} ${y} L${alignment?49:x} ${alignment?y:52}" stroke="${gold}" stroke-width="1.6" stroke-dasharray="2 2"/>
    <path d="${line}" stroke="${ink}" fill="none" stroke-width="1.5"/>
    <path d="M${z} 52V${b}" stroke="${gold}" stroke-width="2"/>
    <g fill="${gold}"><circle cx="${z}" cy="${b}" r="3.7"/><circle cx="${x}" cy="${y}" r="3.7"/></g>
    <g fill="#b2c4d6" text-anchor="middle" font-size="9" font-family="IBM Plex Mono,monospace">
      <text x="49" y="107">${degrees}°</text><text x="118" y="107">−180°</text>
      <text x="202" y="107">0°</text><text x="286" y="107">180°</text>
    </g></svg>`;
}
const slider=(label,key,lo,hi,step,value)=>`<label class="pad-line"><b>${label}</b>
  <output data-read="${key}"></output>
  <input type="range" aria-label="${label}" data-handle="${key}" min="${lo}" max="${hi}" step="${step}" value="${value}"></label>`;
const msg=d=>number(snap(d),4);
function explain(form,x,k,target) {
  switch(form){
    case 'pull':return 'The hand’s height is '+msg(x.y)+'. Multiply by '+msg(k)+' to get a pull of '+msg(x.pull)+'. '+
      (x.pull===0?'No turn comes from this neighbour.':x.pull<0?'This neighbour slows the hand down.':'This neighbour speeds the hand up.');
    case 'inverse':return x.inverse===null?
      (target===0?'The height and requested pull are both zero. Every link works. Dividing by zero would hide that answer.':
       'The hand has zero height. No finite link can give this pull. Try a quarter turn.'):
      'Divide the pull by the hand’s height of '+msg(x.y)+'. That would take a link of '+msg(x.inverse)+'. '+
      (!x.valid?'It is outside our range of zero to four.':'This link is possible.');
    case 'link':return 'The alignment is '+msg(x.x)+' and the response is '+msg(x.r)+'. Their product is '+msg(x.x*x.r)+'. Subtract '+msg(k/4)+' and scale by 0.65. The link rate is '+msg(x.change)+'.';
    case 'level':return x.threshold===null?'At zero the response also vanishes. The link stays at zero for every angle. Division is undefined here.':
      'Set the rate to zero. Move the release to the other side, then divide by the response. '+
      (x.threshold>1?'The required alignment exceeds one. No angle sustains this link.':
        'The balance is at '+msg(x.threshold)+', about '+number(Math.acos(x.threshold)*180/Math.PI,2)+'°. With alignment '+msg(x.x)+', this link '+
        (Math.abs(x.change)<1e-12?'is in balance.':x.change>0?'grows.':'shrinks.'));
  }
}

export function installPad(host,kind){
  const alignment=kind==='link',id=alignment?'link':'pull';
  const alt=alignment?'level':'inverse';
  const title=alignment?'When will a link grow?':'How much will it pull?';
  const labels=alignment?['Change','Find balance']:['Find the pull','Find the link'];
  const pad=document.createElement('details');
  pad.className='worksheet';
  pad.innerHTML=`<summary>${esc(title)}<small>Try the algebra</small></summary>
    <p>Try a single pair in a scratchpad. The experiment keeps its settings.</p>
    <div class="pad-choices">${[id,alt].map((v,j)=>`<button data-pad="${v}">${labels[j]}</button>`).join('')}</div>
    <div class="pad-equation"><div class="math-drawing"></div>
      <div class="accessible-terms"></div><div class="explain-term" aria-live="polite"></div></div>
    <div class="pad-circle"></div>
    ${slider('Angle between hands','angle',-180,180,1,45)}
    <div class="quick-angles">${[-90,0,90,180].map(x=>`<button data-angle="${x}">${x}°</button>`).join('')}</div>
    ${slider('Link strength','k',0,4,.05,1.25)}
    ${alignment?'':slider('Requested pull','target',-4,4,.05,1)}
    <p class="pad-result" aria-live="polite"></p>`;
  host.appendChild(pad);
  const get=q=>pad.querySelector(q);
  const field=k=>get('[data-handle='+k+']');
  let mode;
  function render(){
    const degrees=+field('angle').value,k=+field('k').value,target=+(field('target')?.value||0);
    for(const out of pad.querySelectorAll('[data-read]')){
      out.textContent=field(out.dataset.read).value+(out.dataset.read==='angle'?'°':'');
    }
    const row=evaluatePad(degrees,k,target);
    get('.pad-circle').innerHTML=graph(row,degrees,alignment);
    get('.pad-result').textContent=explain(mode,row,k,target);
  }
  function select(value){
    mode=value;
    for(const b of pad.querySelectorAll('[data-pad]'))b.setAttribute('aria-pressed',String(b.dataset.pad===mode));
    field('k').parentElement.hidden=mode==='inverse';
    if(!alignment)field('target').parentElement.hidden=mode!=='inverse';
    const eq=get('.pad-equation');
    eq.querySelector('.accessible-terms').replaceChildren();
    mountEquation(eq,'pad',mode,formulas[mode]);
    render();
  }
  pad.addEventListener('toggle',()=>{if(pad.open&&!mode)select(id);});
  pad.addEventListener('input',render);
  pad.addEventListener('click',e=>{
    const target=e.target;
    if(target.dataset.pad)select(target.dataset.pad);
    if(target.dataset.angle){field('angle').value=target.dataset.angle;render();}
  });
}
