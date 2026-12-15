import {pixels,shader} from '../gl.js';
import {TAU} from '../world/field.js';
import {HALF,PATCH,SIZE,atFarBank,readCell,sample} from './front.js';

// The first two channels give a phase as a unit vector, never an unwrapped
// hue. The last two are differences from the unperturbed copy and the
// finite reference, respectively. Texture precision affects colour alone.
const light=`
uniform highp sampler2D ground;
uniform highp sampler2D tile;
uniform float radius,period,pitch,errors,check;
uniform vec2 chosen;
const vec3 amber=vec3(1.,.46,.105);
const vec3 ice=vec3(.29,.94,1.);
const vec3 ruby=vec3(1.,.09,.29);
vec4 see(vec2 a) {
  vec2 v=a+.5*vec2(textureSize(ground,0));
  if(any(lessThan(v,vec2(0.)))||any(greaterThanEqual(v,vec2(textureSize(ground,0)))))
    return texelFetch(tile,ivec2(mod(a,period)),0);
  return texelFetch(ground,ivec2(v),0);
}
float bob(vec2 p,vec2 off,vec2 dir,float spacing) {
  vec2 point=off+.32*vec2(dir.x,-dir.y);
  float d=length(p-point)*spacing;
  float core=max(.65,spacing*.047);
  return line(d,core)+.6*glow(d,core*2.);
}
void main(){
  vec2 pos=vec2(gl_FragCoord.x,screen.y-gl_FragCoord.y);
  vec2 uv=pos/screen-.5;
  vec2 q=(pos-.5*screen)/(dpr*pitch);
  vec2 a=floor(q+.5),p=q-a;
  vec4 here=see(a);
  vec2 b=floor(q),w=fract(q);
  vec4 surface=mix(mix(see(b),see(b+vec2(1.,0.)),w.x),
                   mix(see(b+vec2(0.,1.)),see(b+vec2(1.)),w.x),w.y);
  float h=surface.y;
  float agreement=length(surface.xy);
  vec2 f=vec2(here.x,-here.y);
  vec3 tide=mix(vec3(.075,.16,.45),vec3(.05,.65,.72),sat(.49+.56*h));
  tide=mix(tide,vec3(.61,.85,1.),sat(surface.x*.87-.15));
  float delta=pow(min(1.,surface.z),.255);
  float signal=pow(min(1.,here.z),.24);
  vec3 c=vec3(.005,.018,.043)+tide*(.11+.21*(.45+.5*h));
  float front=max(abs(q.x),abs(q.y));
  float inBox=step(front,radius);
  c*=.54+.46*inBox;
  float crest=1.-abs(h-.71);
  c+=tide*.42*pow(sat(crest),12.);
  c+=vec3(.02,.08,.2)*(1.-agreement);
  c=mix(c,vec3(.51,.104,.019),delta*.9);
  vec3 point=mix(tide+.13,vec3(1.,.64,.205),signal);
  if(errors>.5){
    point*=.42;c*=.39;
    if(here.w>0.){
      point=mix(ruby,vec3(1.,.7,.3),sat(here.w*2.));
      c+=point*(.24+pow(here.w,.20));
    }
  }else{
    c+=amber*(.29*delta+.23*signal);
  }
  float be=length(p);
  float d=length(p-f*clamp(dot(p,f),0.,.32))*pitch;
  float ink=glow(d,.45)*.36+line(d,.32)*.56;
  c+=point*ink*smoothstep(2.,9.,pitch);
  c+=point*bob(p,vec2(0.),here.xy,pitch)*(.43+.47*signal+.14*h);
  c+=point*.17*glow(pitch*be,.93+.022*pitch);
  c+=point*.22*line((be-.35)*pitch,.42)*smoothstep(10.,21.,pitch);
  float r=pitch*(front-radius);
  vec3 edge=check>.5?amber:ice;
  if(radius>0.){
    c+=edge*(.16*glow(r,4.)+.56*line(r,.53));
    if(abs(abs(q.x)-abs(q.y))*pitch<11.)c+=vec3(.8)*line(r,1.1);
  }
  float select=length(q-chosen)*pitch;
  float centre=select-max(6.,.57*pitch);
  c+=vec3(1.,.92,.58)*(.8*line(centre,.7)+.13*glow(centre,3.));
  c*=.22+.78*(1.-smoothstep(.30,.56,length(uv*vec2(.96,.78))));
  c+=.015*(hash(pos)-.5);
  frag=vec4(1.-exp(-c*1.43),1.);
}`;

function fieldFrame(s,p,info) {
  const pitch=Math.min(info.width,info.height)/Math.max(p.span,2*(info.extent??s.r)+9);
  return {pitch,x:s.x,y:s.y};
}
const address=(x,y)=>Math.abs(x)<=PATCH&&Math.abs(y)<=PATCH?
  {x:(x+PATCH)/(PATCH*2),y:(y+PATCH)/(PATCH*2)}:null;
function fieldTap(x,y,{width,height},frame){
  return address(Math.round((x-.5)*width/frame.pitch),Math.round((y-.5)*height/frame.pitch));
}
function bitmap(canvas) {
  const c=canvas.getContext('2d');
  return {paint(info,u,maps){
    const d=pixels(canvas,info),{width:w,height:h}=info,{pitch,chosen,radius}=u;
    c.setTransform(d,0,0,d,w*d*.5,h*d*.5);
    c.fillStyle='#041226';c.fillRect(-w/2,-h/2,w,h);
    const step=Math.max(1,Math.ceil(2.1/pitch));
    const cx=Math.ceil(w/(pitch*step*2)),cy=Math.ceil(h/(pitch*step*2));
    for(let q=-cy;q<=cy;q++)for(let k=-cx;k<=cx;k++){
      const x=k*step,y=q*step;
      const local=Math.max(Math.abs(x),Math.abs(y))<HALF;
      const {data,w:size}=maps[local?0:1];
      const ix=local?x+HALF:((x%size)+size)%size,iy=local?y+HALF:((y%size)+size)%size;
      const n=4*(ix+size*iy),a=data[n],b=data[n+1],v=data[n+2];
      const color=u.errors&&data[n+3]>0?'#ff547e':v>1e-5&&!u.errors?'#ffbf67':b>0?'#61dcd7':'#73a9ff';
      const vx=x*pitch,vy=y*pitch,bx=vx+pitch*.3*a,by=vy-pitch*.3*b;
      c.fillStyle=c.strokeStyle=color;
      c.globalAlpha=.08+.1*(b+1);c.fillRect(vx-pitch*.5,vy-pitch*.5,pitch,pitch);
      c.globalAlpha=.7;c.lineWidth=.85;
      c.beginPath();c.moveTo(vx,vy);c.lineTo(bx,by);c.stroke();
      c.beginPath();c.arc(bx,by,Math.max(.8,pitch*.065),0,TAU);c.fill();
    }
    c.globalAlpha=1;c.strokeStyle=u.check?'#ffa374':'#8fffee';c.lineWidth=1;
    if(radius>0)c.strokeRect(-radius*pitch,-radius*pitch,2*radius*pitch,2*radius*pitch);
    c.strokeStyle='#ffeca2';
    c.beginPath();c.arc(chosen[0]*pitch,chosen[1]*pitch,Math.max(5,pitch*.54),0,TAU);c.stroke();
  }};
}
export function fieldLight(canvas) {
  const paint=shader(canvas,light,bitmap);
  const data=new Float32Array(SIZE*SIZE*4);
  let frame;
  return {
    draw(s,p,info){
      frame=fieldFrame(s,p,info);
      for(let j=-HALF,k=0;j<HALF;j++)for(let i=-HALF;i<HALF;i++,k+=4){
        const [a,,,d,e]=sample(s,i,j);
        data[k]=Math.cos(a);data[k+1]=Math.sin(a);
        data[k+2]=Math.abs(d);data[k+3]=e??0;
      }
      const pattern=new Float32Array(s.bg.phase.length*4);
      s.bg.phase.forEach((a,i)=>{pattern[i*4]=Math.cos(a);pattern[i*4+1]=Math.sin(a);});
      paint.paint(info,{radius:s.r+.5,pitch:frame.pitch,chosen:[s.x,s.y],period:s.bg.w,
        errors:info.view==='difference'?1:0,check:p.boundary==='shut'?1:0},
      [{name:'ground',w:SIZE,h:SIZE,data},{name:'tile',w:s.bg.w,h:s.bg.w,data:pattern}]);
    },
    pick:(x,y,info)=>fieldTap(x,y,info,frame),
    destroy(){paint.destroy?.();}
  };
}

function radial(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
}
function circle(c,x,y,r,color,weight=1) {
  c.strokeStyle=color;c.lineWidth=weight;
  c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();
}
function text(c,t,x,y,size,color='#cce3ff',mono=false) {
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  c.font=(mono?'500 '+size+'px "IBM Plex Mono", monospace':size+'px Newsreader, Georgia, serif');
  c.fillText(t,x,y);
}
function dial(c,cx,cy,radius,query,hot) {
  const pitch=radius/5.28;
  const light=hot?'#ffbf75':'#72e5e2';
  radial(c,cx,cy,radius*1.28,light+'3d');
  c.save();c.beginPath();c.arc(cx,cy,radius,0,TAU);c.clip();
  for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
    const x=cx+i*pitch,y=cy+j*pitch;
    const {phase,east,south}=query(i,j);
    const arm=pitch*.32,dx=arm*Math.cos(phase),dy=-arm*Math.sin(phase);
    const ink=!i&&!j?'#fff1cc':light;
    const x1=x+dx,y1=y+dy;
    c.strokeStyle=light+'44';
    c.lineWidth=Math.min(3,east*.92);c.beginPath();c.moveTo(x,y);c.lineTo(x+pitch,y);c.stroke();
    c.lineWidth=Math.min(3,south*.92);c.beginPath();c.moveTo(x,y);c.lineTo(x,y+pitch);c.stroke();
    circle(c,x,y,arm,light+'68',.68);
    c.strokeStyle=ink;c.lineWidth=1.22;
    c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.stroke();
    radial(c,x1,y1,arm*.87,light+'d8');
    c.fillStyle=ink;c.beginPath();c.arc(x1,y1,Math.max(1.4,arm*.28),0,TAU);c.fill();
    if(!i&&!j)circle(c,x,y,arm*1.48,'#fff6d9',1.4);
  }
  c.restore();
  circle(c,cx,cy,radius,light+'c0',1);
  circle(c,cx,cy,radius+4,light+'3f',1);
}
export function distantLight(canvas){
  const c=canvas.getContext('2d');
  let frames;
  return {
    draw(s,p,info){
      const d=pixels(canvas,info),{width:w,height:h}=info;
      c.setTransform(d,0,0,d,0,0);
      c.fillStyle='#040c17';c.fillRect(0,0,w,h);
      const vertical=h>1.26*w;
      const r=vertical?Math.min(w*.41,(h-116)/4):Math.min(w*.215,(h-62)/2,h*.35);
      const u=vertical?0:Math.min(.228*w,r*1.51);
      const v=vertical?r+28:0;
      const y=h*.5;
      const fs=Math.max(11,Math.min(16,r*.17));
      text(c,'Separated by 2'+superscript(p.depth+Math.log2(s.bg.w))+' sites',w*.5,13,fs,'#b7c9dd',true);
      frames=[{x:w/2-u,y:y-v},{x:w/2+u,y:y+v}];
      const local=(i,j)=>readCell(s,s.x+i,s.y+j);
      const remote=(i,j)=>atFarBank(s,p.depth,s.x+i,s.y+j);
      frames.forEach(({x,y},i)=>{
        const f=i?remote:local;
        dial(c,x,y,r,f,!i);
        text(c,(i?'Distant':'Here')+'   '+f(0,0).phase.toFixed(3)+' rad',x,y+r+20,fs,i?'#abede7':'#ffd797');
      });
      frames={items:frames,r,xx:s.x,yy:s.y};
    },
    pick(x,y,info){
      const {items:[f],r,xx,yy}=frames;
      const u=x*info.width-f.x,v=y*info.height-f.y;
      return Math.hypot(u,v)<r?address(xx+Math.round(5.28*u/r),yy+Math.round(5.28*v/r)):null;
    }
  };
}

export const superscript=x=>String(x).split('').map(d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]).join('');
