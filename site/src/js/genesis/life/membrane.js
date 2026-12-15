import {sites,edges} from '../../physics/life-model.js';
import {END_SIGNAL,compare} from './patch.js';
import {layer,circle,dot,light,rim,stroke,caption} from './glass.js';
import {TAU} from '../world/field.js';

function layout({width:w,height:h,view}) {
  const single=view==='detail', stacked=h>w;
  const span=single?Math.min(w,h):Math.min(stacked?w:w/2,stacked?h/2:h);
  const size=Math.max(10,Math.min(span*.041,13));
  const unit=(span-size*2.35)/24.3;
  const gap=Math.min(span*.575,(stacked?h:w)*.25);
  return (single?['live']:['live','fixed']).map((key,i)=>{
    const shift=single?0:gap*(2*i-1);
    return {key,cx:w/2+(stacked?0:shift),cy:h/2+(stacked?shift:0)-size*.85,unit,size};
  });
}

// Decorative cell walls are rounded hexagons. Shared vertices get the same
// jitter, calculated from their position. The lattice sites themselves never
// move and no displayed shape decides whether two cells interact.
const hash=(x,y)=>((Math.imul(Math.round(x*800),0x8da6b343)^
  Math.imul(Math.round(y*800),0xd8163841))>>>0)/4294967296;
function membrane({x,y}) {
  const pts=Array.from({length:6},(_,j)=>{
    const angle=TAU*(j+.5)/6, u=Math.cos(angle)/Math.sqrt(3),v=Math.sin(angle)/Math.sqrt(3);
    return [.956*(u+.19*(hash(x+u,y+v)-.5)),.956*(v+.19*(hash(y+v,x+u)-.5))];
  });
  const path=new Path2D();
  for(let j=0;j<6;j++){
    const [a,b]=pts[j],[u,v]=pts[(j+1)%6];
    if(j===0)path.moveTo(.69*a+.31*u,.69*b+.31*v);
    const [m,n]=pts[(j+2)%6];
    path.lineTo(.31*a+.69*u,.31*b+.69*v);
    path.quadraticCurveTo(u,v,.31*m+.69*u,.31*n+.69*v);
  }
  path.closePath();
  return path;
}

function palette(gap,phase) {
  const a=Math.abs(phase),positive=phase>=0;
  const dark=gap?[29,64,88]:[85,98,155];
  const hot=gap?[255,98,109]:positive?[76,235,203]:[255,162,98];
  const [r,g,b]=dark.map((d,i)=>Math.round(d+(hot[i]-d)*a));
  const hex=(scale,plus=0)=>'#'+[r,g,b].map(x=>Math.min(255,Math.round(x*scale+plus)).toString(16).padStart(2,'0')).join('');
  return {fill:hex(.61),rim:hex(.85,30),ink:hex(.76,103),dark:hex(.18,5)};
}

const normal=Array.from({length:65},(_,i)=>palette(false,(i-32)/32));
const difference=Array.from({length:33},(_,i)=>palette(true,i/32));

function cells(c,s,f,control,paths,px,gap) {
  const shade=c.createRadialGradient(-.13,-.2,.025,0,0,.55);
  shade.addColorStop(0,'#d8ffff08');shade.addColorStop(.37,'#e8ffff27');
  shade.addColorStop(.75,'#03122d92');shade.addColorStop(.94,'#06112563');shade.addColorStop(1,'#deffff2c');
  const affected=new Set(f.patch?.affected);
  for(let i=0;i<sites.length;i++){
    const {x,y}=sites[i],a=f.z[i],u=Math.cos(a),v=-Math.sin(a);
    const weight=hash(x,y),delta=control?a-control.z[i]:0;
    const style=gap?difference[Math.round(16*(1-Math.cos(delta)))]:normal[Math.round((u+1)*32)];
    const path=paths[i],turned=affected.has(i);
    c.save();c.translate(x,y);
    c.fillStyle=style.fill;c.globalAlpha=.71+.28*weight;c.fill(path);
    c.globalAlpha=1;
    c.fillStyle=shade;c.fill(path);
    c.lineWidth=Math.max(px*.53,.034);
    c.strokeStyle=style.rim+'b9';c.stroke(path);
    if(s.t<END_SIGNAL&&f.cue[i]||turned){
      c.strokeStyle=turned?'#fff5dbde':f.cue[i]>0?'#ffe6ac':'#94ffe7';
      c.lineWidth=Math.max(px*.78,.063);c.stroke(path);
    }
    if(px<.16){
      // Minute translucent vesicles and an inner crescent give the wall depth.
      c.beginPath();c.arc(-.02,-.04,.347,3.58,4.36+weight);
      stroke(c,style.ink+'92',Math.max(.034,.64*px));
      dot(c,-.33+.22*weight,.21,.046,style.ink+'a3');
      dot(c,.31,-.14+.38*weight,.059,style.ink+'80');
    }
    const radius=.117+.044*weight;
    if(gap&&control){
      c.beginPath();c.arc(.215*Math.cos(control.z[i]),-.215*Math.sin(control.z[i]),radius+.022,0,TAU);
      stroke(c,'#8deaddb8',Math.max(.046,px*.72));
    }
    c.beginPath();c.moveTo(-u*.17,-v*.17);c.lineTo(u*.215,v*.215);
    stroke(c,style.ink+'d8',Math.max(.061,px*.7));
    dot(c,u*.215,v*.215,radius+.025,style.dark);
    dot(c,u*.215,v*.215,radius*.84,style.ink);
    if(px<.14)dot(c,u*.215-.02,v*.215-.027,radius*.48,'#fffeef');
    c.restore();
  }
}

function junctions(c,f,px) {
  for(let j=0;j<edges.length;j++){
    const [a,b]=edges[j],u=sites[a],v=sites[b],k=f.k[j];
    c.beginPath();c.moveTo(u.x,u.y);c.lineTo(v.x,v.y);
    c.globalAlpha=.06+.84*k;stroke(c,'#94e8e0',Math.max(px*.34,.127*k));
  }
  c.globalAlpha=1;
  for(let i=0;i<sites.length;i++){
    const {x,y}=sites[i],a=f.z[i],u=Math.cos(a),v=-Math.sin(a);
    const col=normal[Math.round(32*(1+u))];
    dot(c,x,y,.31,col.dark);
    circle(c,x,y,.24);stroke(c,col.rim,Math.max(px*.72,.046));
    c.beginPath();c.moveTo(x,y);c.lineTo(x+u*.22,y+v*.22);
    stroke(c,'#e1fffa',Math.max(px*.82,.066));
  }
}

function poles(c,s,f,px) {
  const on=s.t<END_SIGNAL;
  c.save();
  c.rotate(f.angle*Math.PI/180);
  for(let i=0;i<2;i++){
    const col=i===0?'#ffbf83':'#63ffdb';
    if(on){
      light(c,9.5,0,6.1,col+'39');
      for(let j=-10;j<=10;j++) {
        const angle=j*.062;
        const x=Math.cos(angle),y=Math.sin(angle);
        const l=11.85-(s.t%30)*.051;
        c.globalAlpha=.28+.48*Math.sin(Math.PI*(s.t%30)/30);
        dot(c,l*x,l*y,.055+.012*(j%3),col);
      }
      c.globalAlpha=1;
    }
    c.beginPath();c.arc(0,0,10.86,-.637,.637);
    stroke(c,col+(on?'ec':'4d'),Math.max(px*1.22,on?.138:.065));
    c.beginPath();c.arc(0,0,11.13,-.53,.53);
    stroke(c,col+(on?'86':'22'),Math.max(.037,px*.54));
    if(on) {
      for(let j=-3;j<=3;j++){
        const x=10.86*Math.cos(j*.185),y=10.86*Math.sin(j*.185);
        light(c,x,y,.86,col+'9a');
        dot(c,x,y,j===0?.19:.123,'#f4fff4');
      }
    }
    c.rotate(Math.PI);
  }
  c.restore();
}

function background(c,w,h) {
  const g=c.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#041729');g.addColorStop(.36,'#08182c');
  g.addColorStop(.82,'#191e36');g.addColorStop(1,'#0b1621');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  const n=Math.floor(175+w*h/2650);
  for(let i=0;i<n;i++){
    const x=w*hash(i,21),y=h*hash(12,i);
    const r=.35+hash(i*7,34)**4*1.5;
    if(i%17===0)light(c,x,y,r*14,'#77e0ff25');
    dot(c,x,y,r,i%7?'#68cce640':'#f4efff70');
  }
  rim(c,w,h,.71);
}

function dish(c,s,loc,view,paths) {
  const {cx,cy,key,unit,size}=loc;
  if(unit<=0)return;
  const f=s[key],control=s.control?.[key],px=1/unit;
  const gap=view==='trace',links=view==='links';
  c.save();c.translate(cx,cy);c.scale(unit,unit);
  const wet=c.createRadialGradient(-1.9,-1.7,3,0,0,11.56);
  wet.addColorStop(0,'#142947');wet.addColorStop(.76,'#123454');
  wet.addColorStop(.91,'#1d5367');wet.addColorStop(.918,'#122c42');
  wet.addColorStop(.964,'#14455a');wet.addColorStop(1,'#0c314a00');
  dot(c,0,0,11.56,wet);
  if(links||gap)dot(c,0,0,10.66,'#051528cd');
  circle(c,0,0,10.62);stroke(c,'#c1ffff69',Math.max(.042,.58*px));
  circle(c,0,0,11.27);stroke(c,'#75e5f864',Math.max(.03,.65*px));
  c.beginPath();c.arc(0,0,11.29,3.57,4.48);stroke(c,'#95efffc2',Math.max(.084,.92*px));
  c.beginPath();c.arc(0,0,11.07,.62,1.48);stroke(c,'#8ffffe67',Math.max(.037,.6*px));

  if(links)junctions(c,f,px);
  else cells(c,s,f,control,paths,px,gap);
  poles(c,s,f,px);
  if(f.patch){
    const {x,y,radius}=f.patch;
    const age=s.t-s.last;
    circle(c,x,y,radius);
    stroke(c,'#070d28b0',Math.max(.16,px*2.4));
    c.setLineDash([.29,.2]);stroke(c,'#fffbe4f7',Math.max(.077,px));c.setLineDash([]);
    if(age<28)light(c,x,y,radius*1.26,'#fff3ca'+Math.round(125*(1-age/28)).toString(16).padStart(2,'0'));
  }
  c.restore();
  const title=key==='live'?'LIVE':'FIXED CONTROL';
  const stats=control?compare(f,control):null;
  const label=stats?title+'  ·  '+stats.near+'/'+stats.changed:title;
  caption(c,label,cx,cy+unit*11.95+size*.5,size,key==='live'?'#a0ffe1':'#ffdaaf');
}

export function sheetRenderer(canvas){
  const frame=layer(canvas);
  const paths=sites.map(membrane);
  return {
    pick(x,y,info){
      for(const {cx,cy,unit} of layout(info)){
        const u=(x*info.width-cx)/unit,v=(y*info.height-cy)/unit;
        if(Math.hypot(u,v)<=10.6)return {x:Math.max(0,Math.min(1,u/20+.5)),y:Math.max(0,Math.min(1,v/20+.5))};
      }
      return null;
    },
    draw(s,p,info){
      const c=frame(info);
      background(c,info.width,info.height);
      for(const loc of layout(info))dish(c,s,loc,info.view,paths);
    }
  };
}
