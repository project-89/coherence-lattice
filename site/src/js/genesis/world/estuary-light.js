import {pixels} from '../gl.js';
import {at,rnd,TAU} from './field.js';
import {estuaryLight} from './estuary-gl.js';
import {CHOOSE,REVEAL,REST,weatherDrive} from './estuary.js';

const {sin,cos,PI}=Math;
const clamp=x=>Math.max(0,Math.min(1,x));
const part=x=>x-Math.floor(x);
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const pink=['#ff7659','#e2284c','#831834','#ffe998','#ffd5a6'];
const lilac=['#9b9cff','#7544d8','#412061','#ffefbd','#eed1ff'];
const dry=['#b18971','#86565c','#5a3b48','#e6c69d','#d7ab9d'];
function fade(a,b,t){
  return '#'+[1,3,5].map(i=>{
    const x=parseInt(a.slice(i,i+2),16),y=parseInt(b.slice(i,i+2),16);
    return Math.round(x+t*(y-x)).toString(16).padStart(2,'0');
  }).join('');
}

function stop(g,...colors){
  colors.forEach((ink,i)=>g.addColorStop(i/(colors.length-1),ink));
  return g;
}
function ellipse(c,x,y,w,h,ink,pen=0){
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);
  if(pen)stroke(c,ink,pen);
  else {c.fillStyle=ink;c.fill();}
}
function dot(c,x,y,r,ink){ellipse(c,x,y,r,r,ink);}
function stroke(c,ink,w){
  c.strokeStyle=ink;c.lineWidth=w;c.stroke();
}
function line(c,x,y,u,v,ink,w){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(c,ink,w);
}
function halo(c,x,y,r,ink,alpha=1){
  const g=stop(c.createRadialGradient(x,y,0,x,y,r),ink,ink+'72',ink+'18',ink+'00');
  const a=c.globalAlpha;
  c.globalAlpha*=alpha;dot(c,x,y,r,g);c.globalAlpha=a;
}
function glint(c,x,y,r,ink){
  halo(c,x,y,2*r,ink,.6);
  c.beginPath();c.moveTo(x,y-r*1.34);
  c.quadraticCurveTo(x,y,x+.67*r,y);
  c.quadraticCurveTo(x,y,x,y+1.34*r);
  c.quadraticCurveTo(x,y,x-.67*r,y);
  c.quadraticCurveTo(x,y,x,y-r*1.34);
  c.fillStyle='#ffffe9';c.fill();
}

// A shared central vein gives each blade its curvature. Spread the two
// margins independently so that the near face rolls around the far one.
function blade(c,x,y,a,b,spread,bend,ink,edge,veins=1){
  const size=Math.hypot(a-x,b-y)||1;
  const nx=(y-b)/size, ny=(a-x)/size;
  function vein(t){
    c.moveTo(x,y);
    c.bezierCurveTo(x+(a-x)*.24+nx*(bend+t*spread),y+(b-y)*.24+ny*(bend+t*spread),
      x+(a-x)*.78+nx*(bend*.75+t*spread),y+(b-y)*.78+ny*(bend*.75+t*spread),a,b);
  }
  c.beginPath();vein(-1);
  c.bezierCurveTo(x+(a-x)*.84+nx*(bend*.75+spread),y+(b-y)*.84+ny*(bend*.75+spread),
    x+(a-x)*.31+nx*(bend+spread*.68),y+(b-y)*.31+ny*(bend+spread*.68),x,y);
  c.fillStyle=ink;c.fill();stroke(c,edge+'a5',.61);
  if(veins){
    c.beginPath();vein(0);
    if(veins>1){vein(-.67);vein(-.34);vein(.42);}
    stroke(c,edge+'61',.54);
  }
}

// Project the whorls in back-to-front order. Stored moisture alone
// determines how far the petals open.
function lotus(c,open,palette,t,detail,slender){
  const [dye,mid,deep,warm,tip]=palette;
  halo(c,0,-26,132,dye,.45*open);
  function petal(layer,j,n,front){
    const theta=TAU*(j+layer*.37+.16)/n;
    const z=sin(theta);
    if((z>=0)!==front)return;
    const len=(101-layer*11)*(1+.07*sin(j*7+layer*5))*(slender?1.07:1);
    const angle=1.38-(1.41-.39*layer)*open+.09*cos(j*5+layer*4)+.025*sin(t*1.6+j);
    const range=len*cos(angle);
    const a=cos(theta)*range,b=range*z*.42-len*sin(angle)+open*z*14;
    const x=cos(theta)*(5+6*open),y=z*6;
    const spread=(21+8*Math.abs(z)-2*layer)*(.52+.48*open)*(slender ? .72 : 1.1);
    const bend=cos(theta)*(.205*range+1.4)*(front?1:-.42);
    const tone=stop(c.createLinearGradient(x,y,a,b),front?deep:mid,mid,dye,front?tip:warm);
    blade(c,x,y,a,b,spread,bend,tone,tip,detail?3:1);
    if(detail&&j%3===0){
      halo(c,a,b,4.5,warm,.44);dot(c,a,b,.97,warm);
    }
  }
  for(const front of [false,true]){
    if(front){
      halo(c,0,-36,53,'#ffbd3a',.82*open);
      for(let i=0;i<21;i++){
        const x=sin(i*7)*29*open,y=-43+cos(i*3.18)*9;
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x*.35,-27,x,y);
        stroke(c,'#ffd588',.84);dot(c,x,y,1.55,'#fff6b8');
      }
      halo(c,0,-38,31,'#ffef83',open*.65);
    }
    for(let i=0;i<3;i++){
      const layer=front?2-i:i,n=(slender?14:10)-layer*2;
      for(let j=0;j<n;j++)petal(layer,j,n,front);
    }
  }
  if(detail){
    halo(c,0,-26,33,'#ffb241',open*.56);
    glint(c,-3,-33,6*open,'#ffffb4');
  }
}
function lilyPad(c,x,y,r,turn,shine){
  c.save();c.translate(x,y);c.scale(r,r*.23);c.rotate(turn);
  c.beginPath();c.arc(0,0,1,.19,TAU-.2);c.lineTo(-.12,0);c.closePath();
  c.fillStyle=stop(c.createLinearGradient(0,-1,0,1),'#27767c','#114652','#082131');c.fill();
  stroke(c,shine+'94',.022);
  c.beginPath();
  for(let j=1;j<13;j++){
    const a=j*TAU/13;
    c.moveTo(-.12,0);c.quadraticCurveTo(.50*cos(a+.2),.6*sin(a+.2),cos(a),sin(a));
  }
  stroke(c,'#78d3c56c',.014);
  c.restore();
  halo(c,x+r*.51,y,r*.12,shine,.79);dot(c,x+r*.51,y,.98,'#dffff4');
}
function grove(c,g,index){
  const side=index===0?-1:1;
  const {bank,w,h,surface,plant,t,day}=g;
  const rand=rnd(17352+index*8927),dye=index===0?pink:lilac;
  const {dawn}=day,wet=clamp(day.water[index]);
  const open=.05+.95*ease((wet-.045)/.85)**.62;
  const wilt=1-ease((wet-.04)/.43);
  const palette=dye.map((ink,i)=>fade(ink,dry[i],wilt*.72));
  const reveal=dawn>=REVEAL&&day.revealed===side;
  const flash=reveal?1-ease((dawn-REST+8)/8):0;
  c.save();
  c.translate((index?1-bank:bank)*w,surface*h);
  c.scale(-side*plant/100,plant/100);
  halo(c,0,-22,169,'#237b7f',.26+.28*wet);
  halo(c,0,-91,196,dye[0],.07+.27*wet);
  ellipse(c,0,1,136,18,'#020f1dbe');
  // Arching reeds and pierced seed heads at the far edge of each bed.
  for(let i=0;i<10;i++){
    const x=-24-rand()*59;
    const a=-88-rand()*56+sin(.59*t+i)*5;
    const b=-(78+116*rand())*(.66+.34*open);
    const lean=27*rand();
    c.beginPath();c.moveTo(x,1);c.quadraticCurveTo(a+lean,b-.14*b,a,b);
    stroke(c,'#7bc5baa6',.83);
    for(let j=0;j<6;j++){
      const u=j*.04;
      const px=a+2*lean*u*(1-u)+(x-a)*u*u,py=b-.28*b*u*(1-u)-b*u*u;
      const dx=j%2?-5:5;
      line(c,px,py,px+dx,py-5,'#78c8a5a6',.65);
      dot(c,px+dx,py-5,.9,dye[4]);
    }
    halo(c,a,b,7,dye[4],.68);dot(c,a,b,1.12,dye[3]);
  }
  for(let i=0;i<36;i++){
    const x=200*rand()-100;
    const a=x*(1.05+.8*rand())+sin(.9*t+i)*4;
    const height=(i%2?1:.67)*(60+rand()*115)*(.56+.44*open);
    const b=-height+Math.max(0,a)*.4;
    const outer=i%4===0;
    if(outer){
      c.beginPath();c.moveTo(x,0);c.quadraticCurveTo(x*.8,-height*.68,a,b);
      stroke(c,'#87b99faf',.68);
      halo(c,a,b,9,dye[4],.55);dot(c,a,b,1.1,dye[3]);
    }else{
      const tint=stop(c.createLinearGradient(x,0,a,b),'#051c2a',i%3?'#0b414b':'#115859','#31827f');
      blade(c,x,0,a,b,3+rand()*6,-.31*(a-x),tint,'#62d7b4',0);
    }
  }
  for(let i=0;i<9;i++){
    const side=i%2?1:-1;
    const x=rand()*56*side,a=(58+rand()*64)*side,b=-(41+rand()*63)*(.54+.46*open);
    blade(c,x,-1,a,b,7+rand()*11,side*-19,
      stop(c.createLinearGradient(x,0,a,b),'#072133','#106661','#4ca986'),'#91d298');
  }
  for(const [x,y,r,a] of [[-86,-7,56,2.4],[56,-9,60,.25],[-4,1,87,-.24]])
    lilyPad(c,x,y,r,a,dye[4]);
  // The crown tips over in a drought. Two smaller flowers follow it.
  function blossom(x,y,k,rot,main){
    const tilt=main?-1:Math.sign(rot);
    const size=k*(.67+.43*open);
    const mx=x+k*(2.3*sin(t*1.6+x)+wilt*28*tilt);
    const my=y*k*(.49+.51*open);
    const foot=x*.8;
    c.beginPath();c.moveTo(foot,y*.026);
    c.bezierCurveTo(foot+.16*x,.55*my,mx-35*wilt*tilt,my-22*wilt,mx,my);
    stroke(c,'#135b55',5*k);stroke(c,'#80c880',1.35*k);
    halo(c,mx,my-21,105*k,dye[0],open*.44);
    c.save();c.translate(mx,my);
    c.rotate(rot+.016*sin(t*1.5)+tilt*1.87*wilt);
    c.scale(size,size);c.globalAlpha=.56+.44*open;
    lotus(c,main?open:.82*open,palette,t+x,main,index===1);
    c.restore();
    if(main&&flash){
      const tipY=my-124*size+27*wilt*wilt;
      c.save();c.globalAlpha=flash;
      halo(c,mx,tipY,84,'#ffba43',.57);
      ellipse(c,mx,tipY,15,15,'#ffdc80',1);
      glint(c,mx,tipY,19,'#ffda58');
      c.restore();
    }
  }
  blossom(-100,index?-87:-153,.41,-.36,false);
  blossom(-4,index?-91:-88,1,index ? .06 : -.085,true);
  blossom(96,index?-119:-84,.39,.34,false);
  lilyPad(c,37,6,45,.61,'#92faee');
  lilyPad(c,-59,10,37,2.6,'#96ffe3');
  for(let i=0;i<49;i++){
    const f=part(rand()+t*(.05+.17*rand())),x=(rand()-.5)*271+sin(i+t*1.57)*8;
    const y=-21-f*(95+rand()*123);
    c.globalAlpha=(.38+open*.62)*sin(PI*f);
    if(i%5===0)halo(c,x,y,7,dye[4],.76);
    dot(c,x,y,.45+rand()*.88,i%4?dye[3]:'#73ffef');
  }
  c.restore();
}

// The lowest ellipse is the same set of 32 contacts seen in perspective.
// Each thread bends with its water sample. Thickness tracks its joint.
function contacts(c,g,ear,f){
  const reach=(g.contact-g.clockY)*g.h*100/g.r;
  halo(c,0,reach,57,'#46bec8',.31);
  ellipse(c,0,reach,81,11,'#87fffb6e',.7);
  for(let i=0;i<32;i++){
    const a=TAU*i/32,tide=f.phase[ear.ports[i]],k=ear.body.joint[i];
    const x=81*cos(a),y=reach+11*sin(a);
    const curl=21*sin(tide)+3*cos(3*a);
    const ink=cos(tide)>0?'#70fff4':'#70bbff';
    c.beginPath();c.moveTo(cos(a)*88,sin(a)*88);
    c.bezierCurveTo(x+curl,reach*.63,x-curl*.74,reach-21,x,y);
    stroke(c,ink+'5d',.24+.27*k);
    dot(c,x,y,.47+.75*clamp(.5+.5*sin(tide)),ink);
  }
}

// Thirty-two clock hands retain the angular convention of the listener
// view. The translucent folds inside interpolate their sine projections.
function listener(c,g,{ear,f}){
  const {w,h,clockY,r,t,day}=g;
  const {phase,edges}=ear.body;
  const hue=g.sensing?(day.cue===1?'#ffc061':'#64b9ff'):'#91f6de';
  let a=0,b=0;
  for(let i=0;i<32;i++){a+=cos(phase[i]);b+=sin(phase[i]);}
  const order=Math.hypot(a,b)/32;
  c.save();c.translate(w*.5,clockY*h);c.scale(r/100,r/100);
  if(g.listen)contacts(c,g,ear,f);
  halo(c,0,0,174,'#3ef9ec',.42);
  const globe=stop(c.createRadialGradient(0,-7,0,0,0,105),'#0c3550','#071a36fe','#05273ffd','#186581c4');
  dot(c,0,0,101,globe);
  for(let i=0;i<32;i++){
    const v=TAU*i/32;
    const reach=107+7*sin(phase[i]);
    const x=cos(v)*reach,y=sin(v)*reach;
    const tip=cos(phase[i])>.5?hue:'#79ffed';
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(cos(v+.06)*105,sin(v+.06)*105,cos(v+.13)*96,sin(v+.13)*96);
    c.quadraticCurveTo(cos(v+.04)*93,sin(v+.04)*93,x,y);
    c.fillStyle=tip+'42';c.fill();stroke(c,tip+'9a',.36);
    dot(c,x,y,.82,'#cbfff4');
  }
  for(let j=0;j<3;j++){
    c.beginPath();
    for(let i=0;i<=256;i++){
      const v=TAU*i/256;
      const size=103+3*sin(v*8+t*1.2+j*1.56)+sin(v*16-t);
      c.lineTo(cos(v)*size,sin(v)*size);
    }
    stroke(c,j===0?'#87ffeb97':'#9fe2fb65',.63);
  }
  for(let j=0;j<16;j++){
    c.beginPath();
    const u=j/15;
    for(let k=0;k<=192;k++){
      const i=Math.floor(k/6)%32,n=(i+1)%32,mix=ease(part(k/6));
      const v=TAU*k/192;
      const lift=(1-mix)*sin(phase[i]+u*4.3)+mix*sin(phase[n]+u*4.3);
      const mag=13+u*56+(5+7*u)*lift;
      c.lineTo(cos(v+.57*u)*mag,sin(v+.57*u)*mag);
    }
    stroke(c,j%4===0?hue+'a1':'#5ee8e572',j%4===0 ? .96 : .52);
  }
  for(let i=0;i<32;i++){
    c.beginPath();
    for(let j=0;j<=15;j++){
      const u=j/15;
      const v=TAU*i/32+.57*u;
      const mag=13+u*56+(5+7*u)*sin(phase[i]+u*4.3);
      c.lineTo(cos(v)*mag,sin(v)*mag);
    }
    stroke(c,hue+'56',.43);
  }
  for(let i=0;i<32;i++){
    const ang=TAU*i/32;
    const x=cos(ang)*93,y=sin(ang)*93;
    const dx=cos(phase[i]),dy=-sin(phase[i]);
    for(const sign of [-1,1]){
      const k=clamp((sign>0?day.right:day.left)[i]/4);
      const v=ang+sign*(.05+.22*k);
      const length=79-35*k;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cos(ang)*70,sin(ang)*70,cos(v)*length,sin(v)*length);
      stroke(c,sign>0?'#d9baffac':'#ffbd87ac',.51+1.88*k);
    }
    c.beginPath();c.arc(0,0,93,ang,ang+TAU/32);
    stroke(c,'#a2ffe7b4',.5+.46*edges[i]);
    halo(c,x,y,13,hue,.68);
    dot(c,x,y,6.4,'#052237');
    ellipse(c,x,y,6.3,6.3,'#a3ffed',.76);
    line(c,x,y,x+dx*6.3,y+dy*6.3,'#eeffff',Math.max(1.69,79/r));
    dot(c,x+dx*6.3,y+dy*6.3,Math.max(1.78,89/r),'#fff3c7');
    dot(c,x,y,2,'#e0fff7');
  }
  halo(c,0,0,47,hue,.89);
  halo(c,0,0,22,'#9efff5',.58);
  glint(c,0,0,7+order*11,hue);
  if(day.choice&&day.dawn>=CHOOSE){
    const angle=day.choice<0?PI:0,mark=day.choice<0?pink[0]:lilac[0];
    c.beginPath();c.arc(0,0,108,angle-.53,angle+.53);
    stroke(c,mark,3.4);
    glint(c,day.choice*108,0,11,mark);
  }
  c.restore();
}

function weather(c,g){
  const {day,w,h,t,r,clockY}=g;
  if(!day.cue)return;
  const gold=day.cue===1;
  const ink=gold?'#ffba4a':'#66bdff';
  const y=(.127-.018*g.tall)*h, x=w*.5, end=clockY*h-r*.9;
  const size=Math.min(r*.38,h*(.059-.013*g.tall));
  const rand=rnd(5683);
  // A vertical shaft makes the cue into an input to the listener.
  const shaft=stop(c.createLinearGradient(x-size,y,x+size,y),ink+'00',ink+'25',ink+'8c',ink+'25',ink+'00');
  if(g.sensing){c.fillStyle=shaft;c.fillRect(x-size,y,size*2,end-y);}
  for(let j=0;g.sensing&&j<4;j++){
    c.beginPath();
    for(let i=0;i<=40;i++){
      const a=i/40;
      c.lineTo(x+size*.32*sin(a*8-t*4.6+1.5*j)*sin(PI*a),y+(end-y)*a);
    }
    stroke(c,ink+'ab',.83);
  }
  for(let j=0;j<(gold?27:168);j++){
    const f=part(rand()+t*(.55+.86*rand()));
    const u=(rand()-.5)*(gold?r*1.1:w),v=(gold?end-y:h*.74)*f+(gold?y:0);
    const px=x+u-(gold?0:v*.112),length=gold?0:1+rand()**2*size*.78;
    c.globalAlpha=sin(PI*f)*(.4+.42*rand());
    const radius=rand();
    if(gold&&g.sensing)dot(c,px+sin(j+t)*size*.27,v,.45+radius,ink);
    if(!gold)line(c,px,v,px-.112*length,v+length,'#91cbff',.55+radius*.49);
  }
  c.globalAlpha=1;
  c.save();c.translate(x,y);c.scale(size/32,size/32);
  halo(c,0,0,164,ink,.77);
  if(gold){
    for(let i=0;i<48;i++){
      const a=i*TAU/48+.064*t, l=(i%4?46:59)+rand()*9;
      line(c,33*cos(a),33*sin(a),l*cos(a),l*sin(a),i%4?'#ffca69ab':'#ffec9ad9',i%4 ? .72 : 1.33);
    }
    halo(c,0,0,72,'#ffb833');
    dot(c,0,0,32,stop(c.createRadialGradient(-3,-5,0,0,0,32),'#fffef3','#ffefaa','#ffd35b','#fff6a8'));
    ellipse(c,0,0,37,37,'#ffe18d91',.84);
    glint(c,20,-21,12,'#ffdf7a');
  }else{
    c.beginPath();c.moveTo(0,-42);
    c.bezierCurveTo(-6,-24,-31,-8,-28,12);
    c.bezierCurveTo(-24,45,24,45,28,12);
    c.bezierCurveTo(31,-8,6,-24,0,-42);
    c.fillStyle=stop(c.createRadialGradient(7,21,0,0,4,35),'#d7ffff','#44ceff','#367adf','#8edfff');
    c.fill();stroke(c,'#c6f7ff',1.9);
    c.beginPath();c.moveTo(-5,-21);c.quadraticCurveTo(-26,1,-19,11);
    stroke(c,'#efffff',3);glint(c,14,24,11,'#bceeff');
  }
  c.restore();
}

// A choice is a discrete event. The leading edge leaves at 48 and arrives
// at 64. Its cyan wake is independent of the subsequent gold feedback.
function signal(c,g,side){
  const {day,w,h,t,clockY,surface,bank,r}=g;
  const {dawn,sent,strength}=day;
  const chosen=sent===side&&dawn>=CHOOSE;
  const lit=chosen?1-ease((dawn-REST+10)/10):0;
  const start=clockY*h,end=surface*h;
  const span=(.5-bank)*w-g.plant*.6;
  const go=clamp((dawn-CHOOSE)/(REVEAL-CHOOSE));
  const rand=rnd(side*90210);
  function point(u,j,spread=1){
    const wave=sin(2*PI*u+j*1.29-t*2.5)*sin(PI*u),bend=r*(.035+.068*spread);
    return [w*.5+side*(span*u+r*(1-u)*1.07+.23*r*sin(2*PI*u)+wave*bend),
      start+(end-start)*ease(u)+wave*bend];
  }
  for(let j=0;j<7;j++){
    c.beginPath();
    for(let i=0;i<=72;i++)c.lineTo(...point(i/72,j));
    stroke(c,'#9aeeff3f',Math.max(.43,r*.005));
  }
  if(lit){
    const power=.77+.23*clamp(Math.abs(strength));
    const tip=point(go,2);
    c.save();c.globalAlpha=power*lit;
    for(let j=0;j<8;j++){
      c.beginPath();
      const n=Math.max(1,Math.ceil(72*go));
      for(let i=0;i<=n;i++)c.lineTo(...point(go*i/n,j,.64));
      stroke(c,'#6afaff30',r*.065);stroke(c,'#85ffff',Math.max(.85,r*.012));
    }
    for(let j=0;j<58;j++){
      const u=go*(.37+.63*rand());
      const [x,y]=point(u,j,2.2);
      dot(c,x,y,Math.max(.56,rand()*.021*r),'#dcfff9');
    }
    halo(c,...tip,.53*r,'#01ffea');glint(c,...tip,r*.17,'#c5ffed');
    c.restore();
  }
}

// Software path keeps both shores, every hand and the same event timing.
// A foreshortened sampling of the sheet takes the place of the shader.
function night(c,f,g,art){
  const {w,h,t,horizon,surface,day,bank}=g;
  const rand=rnd(21573),y=horizon*h,pool=surface*h;
  const gold=day?.cue===1;
  c.fillStyle=stop(c.createLinearGradient(0,0,0,h),'#050d21','#122f51','#245472','#062439','#03101c');
  c.fillRect(0,0,w,h);
  halo(c,w*.5,y,h*.62,gold?'#ed7b32':'#59bcff',gold ? .57 : .31);
  for(let i=0;i<160;i++){
    const px=w*rand(),py=y*rand();
    dot(c,px,py,.23+.77*rand(),'#e2efff99');
  }
  for(let j=0;j<3;j++){
    c.beginPath();c.moveTo(0,y);
    for(let x=0;x<=w;x+=2){
      const u=2*x/w-1;
      c.lineTo(x,y-y*(.045+.033*rand()+.38*u*u*(.66+.3*sin(u*17+j*4)))*(1-j*.28));
    }
    c.lineTo(w,y);c.closePath();
    c.fillStyle=['#14304b','#102539','#091b2b'][j];c.fill();
  }
  const rows=Math.max(24,Math.round((h-y)/3.1));
  for(let j=0;j<rows;j++){
    const z=(j+rand())/rows,v=z/(.34+.66*z);
    const py=y+(h-y)*z;
    for(let i=0;i<55;i++){
      const x=rand();
      const angle=f.phase[at(f,.5+(x-.5)*(.74+.26*z),v)];
      c.globalAlpha=(.51+.49*sin(angle))*(.1+.48*rand());
      c.fillStyle=cos(angle)>0?'#7febe6':'#76a4d0';
      c.fillRect(x*w,py+.86*sin(t+x*33),w*.03*rand()*(.5+z),.37+rand()*1.1);
    }
  }
  c.globalAlpha=1;
  if(!day)return;
  for(const x of [bank*w,w*.5,w*(1-bank)]){
    for(let i=0;i<4;i++){
      const r=part(i/4+t*.13);
      c.globalAlpha=.73*(1-r);
      ellipse(c,x,x===w*.5?g.contact*h:pool,r*.23*w,r*.058*h,'#63d5de',.85);
    }
  }
  for(let j=0;pool+j<h;j+=2){
    c.globalAlpha=.46*(1-j/(h-pool))*(.45+.55*rand());
    const u=(pool-1.1*j-2+rand()*3)*art.height/h;
    c.drawImage(art,0,u,art.width,2*art.height/h,(1+j*.1)*sin(t+j*.89),pool+j,w,2);
  }
  c.globalAlpha=1;c.drawImage(art,0,0,w,h);
}

export function estuaryRenderer(canvas){
  const gpu=estuaryLight(canvas);
  const c=gpu?null:canvas.getContext('2d',{alpha:false});
  const layer=document.createElement('canvas'),ink=layer.getContext('2d');
  return {
    pick:()=>null,
    draw(s,p,info){
      const {width:w,height:h}=info;
      const d=pixels(layer,info),tall=ease((1.48-w/h)/.76);
      const day=s.estuary&&s.ear?s.estuary:null;
      const age=s.f.t;
      const bank=.185+.055*tall,clockY=.489-.09*tall;
      const horizon=.421+.075*tall,surface=.731+.051*tall;
      const r=Math.min(w*(.115+.09*tall),h*.181);
      const contact=Math.min(surface,Math.max(horizon+.052,clockY+1.38*r/h));
      const g={w,h,r,t:age/30,tall,bank,clockY,surface,contact,horizon,day,listen:p.listen,sensing:!!weatherDrive(s,p),
        plant:Math.min(w*(.103+.036*tall),h*.209)};
      ink.setTransform(d,0,0,d,0,0);
      ink.clearRect(0,0,layer.width/d,layer.height/d);
      if(day){
        weather(ink,g);
        grove(ink,g,0);grove(ink,g,1);
        for(const side of [-1,1])signal(ink,g,side);
        listener(ink,g,s);
      }
      if(gpu){
        const impact=side=>day?.sent===side?Math.max(0,day.dawn-REVEAL+1):0;
        gpu.draw(s.f,info,layer,{age,bank,horizon,surface,contact,clockY,
          attached:day?1:0,cue:day?.cue||0,soil:day?.water||[0,0],
          splash:[impact(-1),impact(1)]});
      }else{
        pixels(canvas,info);
        c.setTransform(d,0,0,d,0,0);night(c,s.f,g,layer);
      }
    },
    destroy(){gpu?.destroy();}
  };
}
