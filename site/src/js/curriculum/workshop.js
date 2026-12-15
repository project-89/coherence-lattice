import {setupHiDPICanvas, wireEquationBridge} from '../common.js';
import {advancePair, clockRates, motion} from './clock-model.js';

const $=id=>document.getElementById(id);
const {PI,sin,cos,abs}=Math, tau=2*PI, rad=PI/180;
const area=$('pair-clock'), ctx=setupHiDPICanvas(area,560,328);
const blue='#77dcff', gold='#ffd491';
const fields=[$('angle'),$('lead'),$('bond')];
const moves=[...document.querySelectorAll('.move')], last=moves.length-1;
const signs=[$('sign-pace'),$('sign-pull')];
const subtracting=button=>button.getAttribute('aria-pressed')==='true';
const f=(v,n=2)=>abs(v)<.5*10**-n?'0.'+'0'.repeat(n):v.toFixed(n).replace('-','−');
const precise=v=>abs(v)>1e-6&&abs(v)<.005?v.toPrecision(2):f(v);
let pair, index=0, live=true, focus=null;
const player=motion(area,$('pair-play'),()=>advancePair(pair),draw);

function line(x,y,X,Y,color,w=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
}
function arc(x,y,r,from,to,color,w,reverse=false){
  ctx.beginPath();ctx.arc(x,y,r,from,to,reverse);
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
}
function dot(x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill();
}

function draw(){
  const r=clockRates(pair);
  ctx.clearRect(0,0,560,328);ctx.save();
  ctx.translate(149,163);ctx.lineCap='round';
  const radius=104, start=143, length=234;
  for(let i=0;i<60;i++){
    const t=tau*i/60, len=i%5?3:10;
    line(123*cos(t),123*sin(t),(123-len)*cos(t),(123-len)*sin(t),'#ddedf888',i%5?1:2);
  }
  arc(0,0,radius,0,tau,'#ceeaff58',1);
  arc(0,0,130,0,tau,'#ceeaff48',1);
  for(const y of [-radius,0,radius])line(start,y,start+length,y,'#ceeaff3d');
  for(let i=0;i<=4;i++)line(start+i*length/4,-radius,start+i*length/4,radius,'#ceeaff2d');
  line(-radius,0,radius,0,'#ceeaff3d');
  line(0,-radius,0,radius,'#ceeaff3d');
  const gap=r.gap%tau;
  const strong=['pairGap','pairRate','pairSine','pairPull','pairK'].includes(focus);
  arc(0,0,56,-pair.a,-pair.a-gap,strong?'#ffedb0':'#fff5d4a8',strong?6:3,gap>0);
  if(abs(gap)>.18){
    const mid=-pair.a-gap/2;
    ctx.fillStyle='#fff6d4';ctx.font='italic 23px serif';ctx.textAlign='center';
    ctx.fillText('δ',75*cos(mid),75*sin(mid)+6);
  }
  for(const [t,colour,letter] of [[pair.a,blue,'A'],[pair.b,gold,'B']]){
    const x=radius*cos(t),y=-radius*sin(t);
    const bright=focus?.endsWith(letter);
    const dim=focus?.endsWith(letter==='A'?'B':'A');
    ctx.save();
    ctx.globalAlpha=dim ? .33 : 1;
    ctx.setLineDash([2,6]);line(x,y,start,y,colour,1.4);ctx.setLineDash([]);
    if(letter==='A')ctx.setLineDash([9,4]);
    ctx.strokeStyle=colour;ctx.lineWidth=bright?5:3;
    ctx.beginPath();
    for(let i=0;i<=180;i++)ctx.lineTo(start+length*i/180,-radius*sin(t+tau*i/180));
    ctx.stroke();ctx.setLineDash([]);
    dot(start,y,4,colour);
    ctx.shadowColor=colour;ctx.shadowBlur=bright?22:9;
    line(0,0,x,y,colour,bright?6:3.5);
    dot(x,y,letter==='A'?9:6,colour);
    ctx.restore();
  }
  dot(0,0,6,'#fffae5');
  ctx.restore();
  $('gap-reading').value=f(r.gap/rad,1)+'°';
  $('k-reading').value=f(pair.k);
  if(index===1){
    const current=r.b+(subtracting(signs[0])?-r.freeA:r.freeA)+(subtracting(signs[1])?-r.pull:r.pull);
    $('original-rate').value=precise(r.change);
    $('edited-rate').value=precise(current);
  }
  if(index===2)$('two-pulls').textContent='Each pull is '+precise(r.pull)+'. Subtracting it twice contributes '+precise(-2*r.pull)+' radians per second to the gap.';
  if(index===last)$('pair-totals').textContent='Gold’s extra pace is '+f(pair.lead)+'. Subtract the two pulls together ('+precise(2*r.pull)+' radians per second).';
}
function liveValue(key){
  const r=clockRates(pair);
  const rate=v=>f(v,3)+' rad/s';
  return ({
    pairA:f(pair.a/rad,1)+'°',pairB:f(pair.b/rad,1)+'°',
    pairGap:f(r.gap/rad,1)+'°',pairK:f(pair.k,3),
    pairSpeedA:rate(r.a),pairSpeedB:rate(r.b),
    pairWA:rate(r.freeA),pairWB:rate(r.freeB),pairLead:rate(pair.lead),
    pairRate:rate(r.change),pairPull:rate(r.pull),pairSine:f(sin(r.gap),3)
  })[key];
}
function clearFeedback(){
  $('feedback').textContent='';
  for(const el of document.querySelectorAll('.choices button'))el.removeAttribute('data-mark');
}
function restart(){
  player.set(false);
  pair={a:0,b:Number(fields[0].value)*rad,lead:Number(fields[1].value),k:Number(fields[2].value),adapt:live};
  $('angle-value').value=fields[0].value+'°';
  $('lead-value').value=f(pair.lead);
  $('bond-value').value=f(pair.k);
  $('live-bond').setAttribute('aria-pressed',String(live));
  $('held-bond').setAttribute('aria-pressed',String(!live));
  if(index===last||index===1)clearFeedback();
  draw();
}
for(const input of fields)input.oninput=restart;
$('live-bond').onclick=()=>{live=true;restart();};
$('held-bond').onclick=()=>{live=false;restart();};
$('pair-reset').onclick=()=>{
  fields.forEach(input=>{input.value=input.defaultValue;});
  live=true;restart();
};
$('pair-play').addEventListener('click',()=>{if(index===last||index===1)clearFeedback();});
$('pair-step').onclick=()=>{
  player.set(false);
  if(index===last||index===1)clearFeedback();
  for(let i=0;i<10;i++)advancePair(pair);
  draw();
};

function show(i,moveFocus=true){
  player.set(false);
  focus=null;
  index=i;
  clearFeedback();
  moves.forEach((el,j)=>{
    el.hidden=i!==j;
    if(i!==j)el.querySelector('.eq-symbol[aria-pressed="true"]')?.click();
  });
  $('walk-top').textContent='Move '+(i+1)+' of '+moves.length;
  $('walk-back').disabled=i===0;
  $('walk-next').textContent=i===last?'Start again':'Show the next line →';
  if(moveFocus){
    $('walk-top').focus({preventScroll:true});
    if($('walk-top').getBoundingClientRect().top<64||innerWidth<961)$('walk-top').scrollIntoView({block:'start',behavior:'instant'});
  }
  draw();
}
$('walk-back').onclick=()=>show(index-1);
$('walk-next').onclick=()=>{
  if(index===last)for(const button of signs){
    button.setAttribute('aria-pressed','false');
    button.textContent='+';
  }
  show(index===last?0:index+1);
};
for(const button of signs)button.onclick=()=>{
  player.set(false);clearFeedback();
  const minus=!subtracting(button);
  button.setAttribute('aria-pressed',String(minus));
  button.textContent=minus?'−':'+';
  $('walk-next').textContent='Show the next line →';
  draw();
};
$('sign-check').onclick=()=>{
  player.set(false);
  const [pace,pull]=signs.map(subtracting);
  const same=$('original-rate').value===$('edited-rate').value;
  const example=pair.k===0?'Raise the starting bond and try a quarter turn.':'Try a different gap.';
  $('feedback').textContent=pace&&pull
    ? '✓ Both signs reverse. Subtracting five plus two takes away seven.'
    : (same?'The numbers happen to match here. '+example+' ':'')+
      (pace?'The minus also reaches the pull. Try ten minus the sum of five and two.':'Blue’s natural pace was inside the bracket too. What sign should it have?');
  if(pace&&pull)$('walk-next').textContent='Apply that move →';
};
for(const move of moves){
  wireEquationBridge(move.querySelector('.math-block'),{
    onFocus(key){ if(!move.hidden){focus=key;draw();} },
    getLiveValue:liveValue
  });
}
for(const button of document.querySelectorAll('.choices button'))button.onclick=()=>{
  player.set(false);
  clearFeedback();
  let ok=button.hasAttribute('data-correct'), hint=button.dataset.hint;
  if(index===last){
    const {change}=clockRates(pair);
    const sign=abs(change)<1e-6?0:Math.sign(change);
    ok=sign===Number(button.dataset.guess);
    hint='The gap is '+['decreasing','still for this instant','increasing'][sign+1]+
      ' ('+precise(change)+' rad/s). '+(sign===0?'One instant of balance need not last.':'Try one step and compare the new gap.');
  }else $('walk-next').textContent=ok?'Apply that move →':'Show the next line →';
  button.dataset.mark=ok?'yes':'retry';
  $('feedback').textContent=(ok?'✓ ':'Try again. ')+hint;
};
$('balance').onclick=()=>{
  [30,.8,.8].forEach((v,i)=>{fields[i].value=v;});
  live=false;restart();show(last,false);
  $('instrument').scrollIntoView({block:'start',behavior:'instant'});
  $('pair-play').focus({preventScroll:true});
};
restart();
show(0,false);
