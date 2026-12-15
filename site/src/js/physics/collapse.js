import {collapse} from './black-holes-model.js';
import {clock,surface,ice,gold,chalk} from './observatory.js';

const panel=document.querySelector('#bh-collapse');
const canvas=panel.querySelector('canvas'),v=surface(canvas);
const slider=panel.querySelector('input'),read=panel.querySelector('output');
const {birth,crossing}=collapse(0);
const end=Number(slider.max);
let eta=0;
function draw() {
  if(v.w<2)return;
  const {w,h,ctx,glow,circle,line,text,path}=v;
  const {radius,horizon,time}=collapse(eta);
  const cx=w*.255,cy=h*.48,unit=Math.min(h*.094,w*.054);
  const left=w*.538,right=w*.937,bottom=h*.825,top=h*.15;
  const map=(t,r)=>[left+(right-left)*t/collapse(end).time,bottom-(bottom-top)*r/4];
  v.backdrop();
  glow(cx,cy,unit*radius*1.46,ice,.28);
  for(let i=0;i<640;i++){
    const a=i*2.399963,offset=unit*radius*Math.sqrt((i+.5)/640);
    circle(cx+offset*Math.cos(a),cy+offset*Math.sin(a),Math.min(1.3,unit*radius/86),'#9cefedb0',true);
  }
  circle(cx,cy,radius*unit,ice,false,2);
  if(horizon!==null){
    glow(cx,cy,unit*horizon*1.85,gold,.45);
    circle(cx,cy,unit*horizon,gold,false,2);
  }
  for(let k=0;k<=4;k++){
    line(...map(0,k),...map(collapse(end).time,k),'#335169');
    text(String(k),left-10,map(0,k)[1],chalk,11);
  }
  path(t=>{const p=collapse(t*end);return map(p.time,p.radius);},ice,2);
  path(t=>{const p=collapse(birth+t*(end-birth));return map(p.time,p.horizon);},gold,2);
  line(...map(time,0),...map(time,4),'#f0f8ff88');
  circle(...map(time,radius),4,ice,true);
  if(horizon!==null)circle(...map(time,horizon),4,gold,true);
  text('Dust surface',w*.24,h*.937,ice,13);
  text('Time on board →',w*.73,h*.937,chalk,12);
  text('Radius',left,top-21,chalk,12,'left');
  text('Horizon',right,top-21,gold,12,'right');
  slider.value=eta;
  read.value=time.toFixed(2);
  slider.setAttribute("aria-valuetext","Time "+read.value);
  panel.querySelector('[data-stage]').textContent=horizon===null?'Light can still leave the centre.':
    eta<crossing?'The horizon grows inside the collapsing sphere.':'The surface reaches the horizon, then falls inside.';
  panel.querySelector('[data-size]').textContent=`Surface ${radius.toFixed(2)}  ·  Horizon ${horizon===null?'absent':horizon.toFixed(2)}`;
}
const button=panel.querySelector('[data-play]');
const play=clock(canvas,v,button,dt=>{
  // Uniform parameter sweep deliberately slows the final stages.
  eta=Math.min(end,eta+dt*.28);
  if(eta===end)play.set(false);
},draw);
button.addEventListener('click',()=>{if(eta===end){eta=0;draw();}});
function go(to){play.set(false);eta=to;draw();}
slider.addEventListener('input',()=>go(Number(slider.value)));
for(const [i,val] of [0,birth,crossing,end].entries()){
  panel.querySelectorAll('[data-jump]')[i].addEventListener('click',()=>go(val));
}
panel.addEventListener('toggle',()=>{if(!panel.open)play.set(false);else {v.resize();draw();}});
