// The same dial, two colours and patch of grass thread through the five questions.
// Positions come from the model. Light, grass, projection and trails are illustrations.
import {blinkingLights, moves, north, period, pose, timing, traceTrial, waveTrain} from './first-light.js';
import {TAU, rnd} from '../genesis/world/field.js';

const gold = '#ffd283', blue = '#73e5ef', pearl = '#f7f3e3';
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => (x=clamp(x), x*x*(3-2*x));
const line = (c,x,y,u,v,color,alpha=1,size=1) => {
  c.globalAlpha=alpha; c.strokeStyle=color; c.lineWidth=size;
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
};
function dot(c,x,y,r,color,alpha=1) {
  c.globalAlpha=alpha; c.fillStyle=color;
  c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
}
function ring(c,x,y,r,color,alpha=1,size=1,arc=TAU) {
  c.globalAlpha=alpha; c.strokeStyle=color; c.lineWidth=size;
  c.beginPath(); c.arc(x,y,r,-TAU/4,arc-TAU/4); c.stroke();
}
function label(c,x,y,text,color=pearl,size=14,align='center') {
  c.font=`500 ${size}px system-ui, sans-serif`;
  c.textAlign=align; c.globalAlpha=1; c.textBaseline='middle';
  c.fillStyle=color; c.fillText(text,x,y);
}
function light(c,x,y,r,color,alpha=1) {
  const halo=c.createRadialGradient(x,y,0,x,y,r);
  halo.addColorStop(0,color); halo.addColorStop(.2,color+'74');
  halo.addColorStop(.58,color+'1b'); halo.addColorStop(1,color+'00');
  c.fillStyle=halo; c.globalAlpha=alpha; c.fillRect(x-r,y-r,2*r,2*r);
}
function bead(c,x,y,r,color) {
  light(c,x,y,r*6,color,.6); dot(c,x,y,r,color); dot(c,x,y,r*.52,'#fffef1');
}

function dusk(c,w,h) {
  const rng = rnd(129), sky=c.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#081421'); sky.addColorStop(.63,'#0c2a36');
  sky.addColorStop(.93,'#315355'); sky.addColorStop(1,'#437272');
  c.fillStyle=sky; c.fillRect(0,0,w,h);
  light(c,w*.33,h*.93,w*.53,'#5fa796',.13);
  for (let i=0; i<.0011*w*h; i++) {
    dot(c,w*rng(),rng()**1.25*h*.9,.2+rng()*.8,pearl,.15+rng()*.42);
  }
  for (let i=0; i<3; i++) {
    c.fillStyle=['#13333e','#0b2632','#071e27'][i]; c.globalAlpha=1;
    c.beginPath(); c.moveTo(0,h);
    for (let x=0; x<w+3; x+=2) {
      const t=TAU*x/w;
      c.lineTo(x, h*(.84+i*.047+.033*Math.sin(t*1.4+i*3)+.014*Math.cos(2*t+i)) - rng()*.009*h);
    }
    c.lineTo(w,h); c.fill();
  }
  for (let i=0; i<w*.8; i++) {
    const x=rng()*w, len=(.02+rng()**2*.11)*h, sway=len*(rng()-.7)*.54;
    const y=h-len;
    line(c,x,h,x+sway,y,'#08202a',.72,1);
    if (rng()<.16) line(c,x+sway,y,x+1.35*sway,y-len*.18,'#051a22',.77,1.8);
  }
  for (let i=0; i<w/16; i++) {
    const x=rng()*w, y=h*(.78+rng()*.2), color=rng()<.66 ? gold : blue;
    light(c,x,y,3+9*rng(),color,.34);
    dot(c,x,y,.45+rng()*.95,color,.34+rng()*.52);
  }
}

function dial(c,x,y,r,angle,color,{blink=false,sweep=0}={}) {
  const at = t => [x+Math.sin(t)*r,y-Math.cos(t)*r];
  const bright=blink ? Math.exp(-8*(1-Math.cos(angle))) : 0;
  const u=Math.max(1,r/90);
  if (bright) light(c,x,y,r*1.9,color,.21*bright);
  dot(c,x,y,r,'#071826',.64); ring(c,x,y,r,color,.6,u);
  for (let i=0; i<48; i++) {
    const theta=TAU*i/48, [a,b]=at(theta), f=i%4 ? .967 : .91;
    line(c,a,b,x+(a-x)*f,y+(b-y)*f,color,i%4 ? .27 : .69,i%4 ? .8 : 1.4);
  }
  if (sweep>0) ring(c,x,y,r*.81,color,.46,Math.max(2,r*.17),sweep);
  if (blink) {
    for (let i=1; i<=26; i++) {
      const [a,b]=at(angle-i*.046);
      dot(c,a,b,r*.024,color,.7*(1-i/27)**2);
    }
    light(c,x,y-r,r*(.27+bright*.6),color,.29+.61*bright);
    ring(c,x,y-r,r*(.076+bright*.14),color,.96-.45*bright,1.2);
  }
  const [a,b]=at(angle);
  line(c,x,y,a,b,color,1,Math.max(2,r*.025));
  dot(c,x,y,Math.max(2.4,r*.052),color); dot(c,x,y,Math.max(1.2,r*.025),pearl);
  bead(c,a,b,Math.max(3,r*.061),color);
}

function bond(c,x,y,u,color,strength) {
  // Draw the actual changing connection. The two end markers stay fixed.
  line(c,x,y,u,y,color,.42+strength*.32,1.2);
  line(c,x,y,u,y,color,.1+strength*.12,3+strength*8);
  const mid=(x+u)/2, d=Math.min((u-x)*.11,7);
  for (const sign of [-1,1]) {
    const to=mid+sign*d*.42, from=mid+sign*d*1.45;
    line(c,from,y-d*.65,to,y,color,.92,1.5);
    line(c,from,y+d*.65,to,y,color,.92,1.5);
  }
}

const lights=blinkingLights();
function clocks(c,w,h,stage,t,mini) {
  const {a,b,k}=lights[t], single=stage===0;
  const x=single ? w*.5 : w*.28, y=h*(mini ? .46 : .426);
  const r=Math.min(w*(single ? .254 : .177),h*(mini ? .325 : .259));
  if (k>0) bond(c,x+r,y,w-x-r,pearl,k/3.5);
  dial(c,x,y,r,a,gold,{blink:true});
  if (!single) dial(c,w-x,y,r,b,blue,{blink:true});
  if (mini) return;
  // Every stroke is an actual crossing of twelve. Do not invent prehistory.
  const start=[0,period,3*period,5*period][stage];
  const span=Math.min(w*.62,r*4), dur=period*1.8;
  function history(key,color,offset) {
    const mid=w/2, y0=h*.776+offset;
    dot(c,mid-span/2-13,y0,2.6,color);
    if (stage!==0) line(c,mid-span/2,y0,mid+span/2,y0,'#071925',.49,11);
    line(c,mid-span/2,y0,mid+span/2,y0,color,.29);
    for (let i=Math.max(1,start+1,t-Math.floor(dur)); i<=t; i++) {
      if (Math.floor(lights[i][key]/TAU)===Math.floor(lights[i-1][key]/TAU)) continue;
      const before=lights[i-1][key], after=lights[i][key];
      const crossing=i-(after-TAU*Math.floor(after/TAU))/(after-before);
      const z=mid+span*(.5-(t-crossing)/dur);
      line(c,z,y0-6,z,y0+6,color,1,2); light(c,z,y0,10,color,.54);
    }
  }
  history('a',gold,single ? 0 : -8);
  if (!single) history('b',blue,8);
}

// Orthographic projection with a small tilt to keep the far edge in view.
function compass(c,x,y,r,index,flat,amount) {
  const order=moves(index===1,flat);
  const project=([a,b,d])=>[x+r*(.96*a-.28*d), y+r*(-.94*b+.34*(.28*a+.96*d))];
  const p=(point,t=amount)=>project(pose(point,order,t));
  dot(c,x,y,r,'#081a28',.52);
  ring(c,x,y,r,pearl,.14);
  for (let i=0; i<3; i++) {
    const t=TAU*i/3;
    const end=project([Math.cos(t),Math.sin(t),0]);
    dot(c,...end,1.3,pearl,.3);
  }
  const points=Array.from({length:97},(_,i)=>p([Math.sin(i*TAU/96),Math.cos(i*TAU/96),0]));
  c.beginPath();
  for (const [a,b] of points) c.lineTo(a,b);
  c.fillStyle='#1a414e';c.globalAlpha=.58;c.fill();
  c.lineWidth=1.6;c.strokeStyle='#a4e5e6';c.globalAlpha=.85;c.stroke();
  for (let i=0;i<96;i+=8) {
    const [a,b]=points[i];
    line(c,a,b,x+.9*(a-x),y+.9*(b-y),pearl,.74,1.2);
  }
  // Retain the path of the marked point, including each corner.
  const steps=Math.floor(26*amount);
  for (let j=0; j<=steps; j++) {
    const hue=order[j>=26?1:0]==='spin' ? gold : blue;
    dot(c,...p(north,j/26),Math.max(1.2,r*.018),hue,.81);
  }
  const end=p(north);
  line(c,x,y,...end,pearl,.93,Math.max(1.75,r*.035));
  dot(c,x,y,2.8,pearl); bead(c,...end,Math.max(4,r*.065),gold);
}

// The first noun is the follower. Show that relation separately from
// the dial, which only receives the words in their written order.
function procession(c,x,y,r,index,t) {
  for (let k=0;k<2;k++) {
    const color=k===index ? gold : blue;
    const u=k*.4+.7*t;
    const point=f=>[x+r*(f-.55),y-r*.07*Math.cos(5*f)];
    for (let j=1;j<=25;j++) dot(c,...point(u-.012*j),1.35,color,.75*(1-j/26));
    bead(c,...point(u),Math.max(3,r*.04),color);
  }
}

function turns(c,w,h,stage,t,mini,message) {
  const flat=message ? stage===0 : stage===2;
  const time=t/100;
  const first=smooth(time/.36), second=smooth((time-.52)/.36);
  const both=message || stage>0;
  const covered=message && stage===2;
  const size=Math.min(h*(message ? .247 : .283),w*.178), font=Math.max(11,Math.min(15,w/30));
  for (let i=0; i<2; i++) {
    const x=w*(i===0 ? .248 : .752);
    const amount=i===1&&!both ? 0 : first+second;
    if (message && !covered) procession(c,x,h*(mini ? .139 : .214),size,i,time);
    compass(c,x,h*(message ? .554 : .487),size,i,flat,amount);
    if (mini) continue;
    if (covered) {
      label(c,x,h*.14,i===0 ? 'Left' : 'Right',pearl,font);
      continue;
    }
    const title=message ? ['Gold follows Blue','Blue follows Gold'][i] :
      flat ? ['Long then short','Short then long'][i] : ['Spin then tip','Tip then spin'][i];
    label(c,x,h*(message ? .085 : .105),title,pearl,font);
    const words=message ? ['Gold','Blue'] : flat ? ['Long','Short'] : ['Spin','Tip'];
    if (i===1&&!both) {
      label(c,x,h*.864,'Waiting','#b0c4cf',font);
    } else {
      const active=second>0 ? 1 : 0;
      const gap=Math.min(24,w*.051);
      label(c,x,h*.86,'→','#a8bec4',font);
      for (let j=0;j<2;j++) {
        const k=i===j ? 0 : 1;
        const mid=x+(j===0 ? -1 : 1)*gap*1.54;
        label(c,mid,h*.86,words[k],k===0?gold:blue,font);
        if (active===j) line(c,mid-gap*.74,h*.86+font*.9,mid+gap*.74,h*.86+font*.9,k===0?gold:blue,1,1.6);
      }
    }
  }
}

function pulse(c,w,h,stage,t,mini,rows) {
  const count=stage===0 ? 1 : 2;
  const font=Math.min(14,Math.max(11,w/31)), dx=w*.9/(rows[0][0].length-1);
  const x=i=>w*.05+i*dx;
  const mark=8;
  for (let j=0;j<count;j++) {
    const y=h*(count===1 ? .605 : j===0 ? .386 : .786), color=j===0?gold:blue;
    const p=rows[j][t];
    const lift=h*(count===1 ? .62 : .39);
    const yAt=i=>y-lift*p[i];
    if (!mini) {
      const name=count===1 ? 'One pulse' : j===0 ? 'No patch' : stage===1 ? 'Hidden patch' : 'Slower patch';
      label(c,x(0),y-(count===1 ? .47 : .305)*h,name,color,font,'left');
    }
    if (j===1 && stage>=2) {
      const left=x(rows.start)-dx*.46;
      c.fillStyle='#4ccedf'; c.globalAlpha=.11;
      c.fillRect(left,y-.234*h,dx*3.92,h*.31);
      line(c,left,y+.077*h,left+dx*3.92,y+.077*h,color,.9,2);
    }
    line(c,x(0),y,x(p.length-1),y,pearl,.26);
    for (let i=1;i<p.length;i++) {
      line(c,x(i-1),yAt(i-1),x(i),yAt(i),color,.69,1.5);
    }
    const r=Math.max(2.25,Math.min(dx*.177,h*.019));
    for (let i=0;i<p.length;i++) {
      line(c,x(i),y,x(i),yAt(i),color,.57,1.25);
      const brightness=clamp(Math.abs(p[i])*3);
      if (brightness>.01) light(c,x(i),yAt(i),dx*1.68,color,brightness*.62);
      dot(c,x(i),yAt(i),r*(.75+brightness*.58),color,.67+.33*brightness);
      if (count===1 && i===mark) {
        ring(c,x(i),yAt(i),r*2.2,pearl,1,1.45);
        line(c,x(i),y+r*3,x(i),y+h*.142,pearl,.65);
      }
    }
    if (!mini && count===1) label(c,x(mark),y+h*.196,'Watch this light',pearl,font);
  }
}

function trace(c,w,h,stage,t,mini,trial) {
  const r=Math.min(h*.146,w*.114), left=w*.31, right=w*.687;
  const font=Math.min(15,Math.max(11,w/31));
  const show=stage>=2 && t>timing.probe;
  const scale=Math.max(1,r/40);
  trial[t].forEach(({a,b,k}, i)=>{
    const y=h*(i===0 ? .313 : .707);
    if (!mini) label(c,left-r-w*.083,y,['A','B'][i],pearl,font+2);
    if (show) {
      line(c,left+r,y,right-r,y,blue,.14+k*.21,scale*k*4);
      light(c,w*.5,y,w*.09,blue,.25*k);
    }
    line(c,left+r,y,right-r,y,pearl,.77);
    dial(c,left,y,r,a,gold);
    dial(c,right,y,r,b,blue,{sweep:show?b:0});
    if (show&&!mini) label(c,right+r+w*.083,y,`${Math.round(b*360/TAU)}°`,blue,font+1);
  });
  if (!mini) {
    label(c,left,h*.078,'Gold',gold,font);
    label(c,right,h*.078,'Blue',blue,font);
  }
}

// Deterministic tableaux can be played at any speed or viewed as stills.
const beat = (start,end,seconds,loop=false) => ({start,end,seconds,loop});
export const scenes = [
  null,
  [beat(0,period-1,2.6,true),beat(period,3*period-1,5.2,true),
    beat(3*period,5*period-1,5.2),beat(5*period,7*period,5.2)],
  [beat(0,100,3.4),beat(0,100,3.4),beat(0,100,3.4)],
  [beat(0,100,3.4),beat(0,100,3.4),beat(0,100,3.4)],
  [beat(0,371,5.5),beat(0,371,5.5),beat(0,371,5.5)],
  [beat(0,timing.match-1,3),beat(timing.match,timing.probe-1,1.7),
    beat(timing.probe,timing.end,2.1)]
];
export const previewFrame = [null,[1,133],[1,100],[1,72],[1,242],[2,timing.end]];

export function lantern(canvas,id,mini=false) {
  const c=canvas.getContext('2d');
  let bg,w,h,scale,trial,rows;
  if (id===4) rows=[waveTrain().frames];
  function setup(choice) {
    if (id===4) {
      rows.start=Number(choice||8);
      rows[1]=waveTrain(rows.start).frames;
    }
    if (id===5) trial=traceTrial(choice);
  }
  setup();
  function resize() {
    const dpr=Math.min(2,window.devicePixelRatio||1);
    w=canvas.clientWidth; h=canvas.clientHeight;
    if (!w||!h) return;
    scale=dpr;
    bg=document.createElement('canvas');
    canvas.width=bg.width=Math.round(w*dpr);
    canvas.height=bg.height=Math.round(h*dpr);
    const b=bg.getContext('2d');
    b.scale(dpr,dpr);
    dusk(b,w,h);
  }
  function paint(stage,t) {
    if (!bg || !w || !h) return;
    c.setTransform(1,0,0,1,0,0);
    c.globalAlpha=1;
    c.drawImage(bg,0,0);
    c.scale(scale,scale); c.lineCap='round';
    if (id===1) clocks(c,w,h,stage,t,mini);
    else if (id===2 || id===3) turns(c,w,h,stage,t,mini,id===3);
    else if (id===4) pulse(c,w,h,stage,t,mini,rows);
    else if (id===5) trace(c,w,h,stage,t,mini,trial);
  }
  return {setup,resize,paint};
}

export function beatVolume(t) {
  const {a,b}=lights[t];
  return [a,b].map(x=>.36*Math.exp(-5*(1-Math.cos(x))));
}
