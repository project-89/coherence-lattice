import {lens as eye,drawLoop,listenerLight,inscribe} from './listener-light.js';
import {fraction} from './listener.js';
import {sea} from './sea.js';
import {pixels,shader} from '../gl.js';
import {wrap,TAU,at} from './field.js';

// Procedural sky and diffraction are the engraving around the instrument.
// Clock tips, link colours and sample locations are functions of model state.
const source = `
uniform sampler2D field;
uniform vec2 extent, offsetUV, fieldDims;
uniform vec4 oldPatch;
uniform float level, clockA, clockB, coupling, age, change, lens, mode;
uniform vec2 selected;
const vec3 amber=vec3(1.0,.61,.22);
const vec3 ice=vec3(.26,.86,.96);
const vec3 chalk=vec3(1.,.935,.81);
const vec3 copper=vec3(1.,.41,.24);

float g(float x){return exp(-x*x);}
float pointLight(vec2 p, float size) {
  float d=length(p)/size;
  return 1.3*g(d)+.90*glow(d,1.2)+.32*glow(d,4.)+.088*glow(d,13.)+
     .42*g(p.y/(.23*size))*glow(p.x,7.*size)+.22*g(p.x/(.23*size))*glow(p.y,4.*size);
}
float dust(vec2 p) {
  float z=0.,f=.58;
  for(int i=0;i<4;i++){
    z+=f*noise(p);
    p=mat2(1.63,1.24,-1.24,1.63)*p+vec2(6.,.91);
    f*=.47;
  }
  return z;
}
vec3 astrolabe(vec2 p,float radius,float phase,vec3 ink,float side) {
  float d=length(p);
  float r=d/radius, a=atan(p.y,p.x);
  vec2 u=dir(phase), tip=u*radius;
  vec2 q=p-tip;
  float arc=mod(phase-a,tau);
  float b=dot(p,u), s=dot(p,vec2(-u.y,u.x));
  float corona=d-radius;
  vec3 c=vec3(0.);
  // A fine orbital edge, radial division marks and the finite hand.
  c+=ink*(.10+.45*exp(-1.3*arc))*glow(corona,4.);
  c+=mix(ink,chalk,.4)*(.43+.53*exp(-arc*.77))*line(corona,.65);
  c+=ink*.22*line(d-radius*1.123,.27);
  float tick=min(abs(sin(36.*a))*d/36.,200.);
  float large=min(abs(sin(6.*a))*d/6.,200.);
  c+=ink*(line(tick,.29)*g((r-1.071)*63.)*.56+line(large,.62)*g((r-1.071)*31.)*.77);
  c+=ink*.17*line(d-.56*radius,.18);
  c+=ink*.12*line(d-.125*radius,.2);
  c+=ink*(.66*line(s,.76)+.2*glow(s,4.5))*smoothstep(0.,.18,b/radius)*step(b,radius);
  c+=ink*(.8*line(d,2.)+.48*line(d-7.,.58)+.25*glow(d,10.));
  // A diffuse, finely threaded wake follows the instantaneous direction.
  if(r>.5 && r<1.46){
    float fil=dust(vec2(p.x*.024,p.y*.024)+u+vec2(0.,r*18.));
    float gas=g((r-1.)/(.09+fil*.15))*(.08+.25*exp(-arc*.54));
    float w=(r-1.)+.065*sin(5.*a-phase+.6)*sin(3.*a-phase);
    c+=ink*gas*(.4+fil*fil*2.);
    c+=ink*(.09+.24*exp(-arc*.65))*g(w*11.)*pow(noise(p*.62),4.);
    for(int k=1;k<=5;k++){
      float i=float(k);
      float rr=.038*sin(a*i*2.+2.1*i+phase)*sin(a*2.-phase);
      c+=ink*line((w+rr)*radius,.27)*(.063+.2*exp(-arc*.9));
    }
  }
  // Unroll the height of a rotating unit hand at a constant angle per pixel.
  // These are instantaneous phase projections, never a recorded time trace.
  float along=p.x*side;
  float t=(along-1.31*radius)/radius;
  if(along>tip.x*side && mode<1.5 && screen.y < .93*screen.x) {
    float disp=p.y-tip.y;
    float gate=step(t,0.)*smoothstep(0.,.2,(along-tip.x*side)/radius);
    c+=ink*(.35*line(disp,.38)*gate*(.62+.38*cos(1.1*along)));
    if(t>=0.) {
      float k=level<.5?3.3:5.8;
      float ang=phase-k*t;
      float wave=(p.y-radius*sin(ang))/sqrt(1.+sq(k*cos(ang)));
      float tail=exp(-t*.56)*(level<.5?1.:1.-smoothstep(.58,.90,t));
      c+=ink*(.70*line(wave,.75)+.28*glow(wave,4.6))*tail;
      c+=ink*.28*line(p.y,.37)*tail;
      if(t<2.5) c+=ink*.09*tail*g(wave/12.)*noise(p);
    }
  }
  float core=pointLight(q,max(3.,min(7.,radius*.047)));
  c+=ink*core+chalk*(.86*g(length(q)/6.)+.27*glow(length(q),18.));
  c+=chalk*line(length(q)-max(8.,radius*.068),.5)*.4;
  return c;
}

vec3 chroma(vec2 u){
  // Cyclic, with no discontinuity at ±pi.
  return vec3(.42,.55,.56)+u.x*vec3(.37,.015,-.34)+u.y*vec3(-.13,.29,.25);
}

vec4 datum(vec2 p){
  return texelFetch(field,ivec2(clamp(p,vec2(0.),fieldDims-1.)),0);
}
vec3 sheet(vec2 uv,vec2 world) {
  vec2 tex=uv*fieldDims;
  vec2 pitch=extent/fieldDims;
  vec2 cell=floor(tex);
  vec2 center=(fract(tex)-.5)*pitch;
  vec4 value=datum(cell);
  float size=pitch.x;
  vec2 hand=vec2(value.x,-value.y);
  vec3 dye=chroma(value.xy);
  bool links=mode>1.5&&mode<2.5;
  vec2 f=fract(tex-.5);
  vec2 a=floor(tex-.5);
  vec4 left=datum(a), right=datum(a+vec2(1,0)), down=datum(a+vec2(0,1)), across=datum(a+1.);
  vec4 bulk=mix(mix(left,right,f.x),mix(down,across,f.x),f.y);
  vec3 base=chroma(bulk.xy);
  if(links){
    dye=mix(vec3(.42,.15,.33),ice,sat((value.z+value.w)*.186));
    base=mix(vec3(.42,.15,.33),ice,sat((bulk.z+bulk.w)*.186));
  }
  float height=.56+.44*bulk.y;
  float dotFade=smoothstep(1.,6.,size);
  float ringFade=smoothstep(9.,29.,size);
  float body=(1.-dotFade)*(.53+.37*height)+dotFade*(.13+.07*height);
  vec3 c=base*body;
  if(size>1.3){
    float rad=min(.31*size,96.);
    float dist=length(center);
    float aln=dot(hand,center);
    float acrossHand=dot(vec2(-hand.y,hand.x),center);
    vec2 dp=abs(center);
    float edgeX=line(center.y,.42), edgeY=line(center.x,.42);
    vec4 neighbourX=datum(cell-vec2(1,0)),neighbourY=datum(cell-vec2(0,1));
    float kx=center.x<0.?neighbourX.z:value.z;
    float ky=center.y<0.?neighbourY.w:value.w;
    if(cell.x<.5 && center.x<0.) kx=0.;
    if(cell.y<.5 && center.y<0.) ky=0.;
    float network=.17*sat(.5*kx)*edgeX+.17*sat(.5*ky)*edgeY;
    if(links) {
      network*=4.;
      c+=ice*(glow(center.y,1.2)*kx+glow(center.x,1.2)*ky)*.11;
    }
    c+=dye*dotFade*network;
    c+=dye*dotFade*((.68+.31*value.x)*glow(dist,max(.6,.17*size)))*(1.-.89*ringFade);
    c+=dye*ringFade*(.39*line(dist-rad,.47)+.10*glow(dist-rad,3.));
    vec2 tip=center-hand*rad;
    c+=mix(dye,chalk,.09)*ringFade*line(acrossHand,.69)*step(0.,aln)*step(aln,rad);
    c+=dye*ringFade*pointLight(tip,max(1.04,rad*.12))*.72;
    c+=chalk*ringFade*line(dist,1.13)*.73;
    if(mode>.5&&mode<1.5){
      vec2 small=center-hand*rad;
      c+=chalk*dotFade*glow(length(small),.97);
    }
    if(mode<.5 && size<9.) c+=dye*.38*height*glow(dist,size*.19)*dotFade;
  }
  vec2 centre=(selected+.5)*pitch;
  float d=length(tex*pitch-centre);
  float ripple=(age-change)*2.+1.;
  if(ripple>0.) c+=chalk*line(d-ripple,.8)*exp(-ripple/28.);
  c+=chalk*line(d-max(6.,size*.45),.64)*.63;
  if(mode>2.5) {
    vec2 relative=(tex-oldPatch.xy)*pitch;
    vec2 box=oldPatch.zw*pitch;
    float rectangle=max(abs(relative.x-box.x*.5)-box.x*.5,abs(relative.y-box.y*.5)-box.y*.5);
    if(rectangle>0.) c*=.25;
    c+=amber*(line(rectangle,.9)+.21*glow(rectangle,4.));
  }
  return c;
}

${listenerLight}
void main(){
  vec2 res=screen/dpr;
  vec2 p=(gl_FragCoord.xy-.5*screen)/dpr;
  float track=length(p/res);
  vec3 c=sky(p);
  if(level<1.5){
    bool pair=level>.5;
    bool tall=res.y>=.93*res.x;
    float r=min(res.y*(tall?.279:.344),res.x*(pair?.172:.327))*lens;
    vec2 centre=vec2(pair?-.264*res.x:0.,0.);
    if(tall) {
      float xpos=p.x/res.x;
      float ang=10.5*(xpos+.395);
      float mask=1.-smoothstep(.35,.465,abs(xpos));
      float y=p.y+res.y*.30;
      float amp=.069*res.y;
      for(int j=0;j<2;j++){
        if(j==1&&!pair)break;
        float phase=j==0?clockA:clockB;
        float gap=y-amp*sin(phase-ang);
        float slope=10.5*amp/res.x*cos(phase-ang);
        gap/=sqrt(1.+slope*slope);
        c+=mask*(j==0?amber:ice)*(.98*line(gap,.89)+.31*glow(gap,4.));
      }
      c+=mask*.21*line(y,.41);
      p.y-=res.y*.118;
    }
    vec2 l=p-centre, h=p+centre;
    float haze=dust(mat2(.92,.36,-.36,.92)*p*.006+vec2(0.,.16*sin(clockA)));
    c+=vec3(.055,.132,.171)*g((p.y+.24*p.x)/(.37*res.y))*g(1.7*track)*(.32+haze*haze*2.);
    c+=amber*g(length(l)/(r*1.67))*(.066+.064*haze);
    c+=astrolabe(l,r,clockA,amber,1.);
    if(pair){
      c+=astrolabe(h,r,clockB,ice,-1.);
      float link=abs(p.x)+r*1.16;
      float corridor=1.-smoothstep(-centre.x-5.,-centre.x,link);
      float d=length(p);
      float force=sin(clockB-clockA);
      float wave=cos(p.x*.29+6.*age*.04*sign(force));
      vec3 colour=mix(amber,ice,sat(.5+p.x/res.x*3.));
      c+=corridor*colour*(line(p.y,.71)*(.42+.11*coupling)+.064*coupling*glow(p.y,4.));
      c+=corridor*colour*glow(p.y,2.8)*pow(sat(wave),4.)*abs(force);
      c+=chalk*(line(d-4.,.56)+.6*glow(d,3.));
    }else if(!tall){
      // Companion projection, like a reflection in the dark.
      float u=(-p.x-r*1.2)/r;
      if(u>0.){
        float a=clockA+3.3*u;
        float delta=(p.y-r*sin(a))/sqrt(1.+sq(3.3*cos(a)));
        c+=ice*.17*glow(delta,1.65)*exp(-u*.72)*smoothstep(.0,.61,u);
      }
    }
  }else{
    if(mode>3.5) {
      c+=vec3(.027,.081,.106)*g(4.*p.y/res.y)*g(2.*p.x/res.x);
      frag=vec4(c,1.);return;
    }
    vec2 uv=vec2(p.x,-p.y)/extent+.5+offsetUV;
    if(uv.x>=0. && uv.x<1. && uv.y>=0. && uv.y<1.){
      vec3 ink=sheet(uv,p);
      if(ringLens>.5){
        vec2 q=(uv-.5)*extent;
        c+=ink*(.17+.26*smoothstep(.6,1.85,length(q)/(portR*extent.x)))+organ(q);
      }else c+=ink+vec3(.01,.025,.036);
    }
  }
  c*=1.-.35*smoothstep(.42,.77,track);
  frag=vec4(1.-exp(-c*1.27),1.);
}`;


function geometry(s,info) {
  const {width,height,yaw=0,pitch=0,zoom=1}=info;
  const side=(eye(s,info)?2.39:1)*Math.max(1,Math.min(height*.984,width*.974))*zoom;
  const offset=[Math.tanh(-yaw)*.46,Math.tanh(-pitch*1.8)*.46];
  return {side,offset,lens:Math.min(1.36,zoom)};
}
function locate(s,x,y,info) {
  if (!s) return null;
  if(s.level<2) return {x:s.level&&x>.5?.75:.25,y:.5};
  const {side,offset}=geometry(s,info);
  const u=(x-.5)*info.width/side+.5+offset[0];
  const v=(y-.5)*info.height/side+.5+offset[1];
  return u<0||u>1||v<0||v>1?null:{x:u,y:v};
}

export function atlasRenderer(canvas) {
  const surface=shader(canvas,source,fallback);
  if (!surface.gl) return surface;
  let data, state;
  const loopData=new Float32Array(384);
  const ocean=sea(surface.gl);
  return {
    pick:(x,y,info)=>state?.level>=3&&!state.ear&&info.view==="light"?ocean.pick(state,x,y,info):locate(state,x,y,info),
    draw(s,p,info) {
      state=s;
      const {f,level,selected}=s;
      const {side,offset,lens}=geometry(s,info);
      if(data?.length!==f.count*4) data=new Float32Array(f.count*4);
      for(let i=0;i<f.count;i++){
        const a=f.phase[i];
        data[4*i]=Math.cos(a);
        data[4*i+1]=Math.sin(a);
        data[4*i+2]=f.east[i];
        data[4*i+3]=f.south[i];
      }
      const fly=level>=3&&!s.ear&&info.view==='light';
      const grids=[{name:'field',w:f.w,h:f.h,data}];
      if(s.ear)grids.push(inscribe(s,loopData));
      surface.paint(info,{
        ringLens:eye(s,info),portR:fraction,flash:s.ear?s.ear.t-s.ear.trigger:0,
        extent:[side,side],offsetUV:offset,fieldDims:[f.w,f.h],oldPatch:s.core,
        level,clockA:wrap(f.phase[0]),clockB:wrap(f.phase[1]||0),coupling:f.east[0],
        age:f.t,change:s.impulse,lens,mode:fly?4:['light','hands','links','core'].indexOf(info.view),
        selected:[selected%f.w,Math.floor(selected/f.w)]
      },grids);
      if(fly) ocean.draw(s,info);
    },
    destroy(){ocean.destroy();surface.destroy();}
  };
}

// The same data stays available without WebGL, including the old patch,
// the sine projection, inspection and every intervention.
function fallback(canvas) {
  const ctx=canvas.getContext('2d',{alpha:false});
  let s;
  function dot(x,y,r,ink,fill=false,width=.8) {
    ctx.beginPath(); ctx.arc(x,y,r,0,TAU);
    if(fill) {ctx.fillStyle=ink;ctx.fill();}
    else {ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();}
  }
  function segment(x,y,x2,y2,c,w=1){
    ctx.lineWidth=w; ctx.strokeStyle=c;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function halo(x,y,r,tone){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,tone+'64');g.addColorStop(1,tone+'00');dot(x,y,r,g,true);
  }
  function hand(x,y,r,a,c,big) {
    const tx=x+r*Math.cos(a),ty=y-r*Math.sin(a);
    if(big){
      halo(x,y,r*1.4,c);
      for(let i=0;i<72;i++){
        const u=TAU*i/72;
        segment(x+Math.cos(u)*r*1.04,y+Math.sin(u)*r*1.04,
          x+Math.cos(u)*r*(i%6?1.07:1.1),y+Math.sin(u)*r*(i%6?1.07:1.1),c+'a0');
      }
      dot(x,y,r*1.13,c+'45');
      halo(tx,ty,r*.57,c);
      dot(tx,ty,r*.047,c,true);
    }
    dot(x,y,r,c.startsWith('#')?c+'a8':c);
    segment(x,y,tx,ty,c,big?1.6:1);
    dot(x,y,big?3:1,c,true);
    dot(tx,ty,big?3.6:2,'#fffaea',true);
  }
  return {
    pick:(x,y,info)=>locate(s,x,y,info),
    draw(state,p,info) {
      s=state;
      const {width:w,height:h,view}=info, f=s.f;
      const d=pixels(canvas,info),{side,offset,lens}=geometry(s,info);
      ctx.setTransform(d,0,0,d,0,0);
      ctx.fillStyle='#040b15';ctx.fillRect(0,0,w,h);
      halo(w*.54,h*.45,Math.max(w,h)*.51,'#123049');
      if(f.count<=2) {
        const two=f.count===2, tall=h>=.93*w;
        const r=Math.min(w*(two?.172:.327),h*(tall?.279:.344))*lens;
        const cy=h*(tall?.382:.5);
        if(two) segment(.236*w,cy,.764*w,cy,'#e7dbc982',f.east[0]);
        for(let i=0;i<f.count;i++){
          const x=(two?i?.764:.236:.5)*w, c=i?'#64ebf3':'#ffce83', a=wrap(f.phase[i]);
          hand(x,cy,r,a,c,true);
          if(tall){
            ctx.beginPath();
            for(let j=.07*w;j<.93*w;j++)
              ctx.lineTo(j,.8*h-.069*h*Math.sin(a-10.5*(j/w-.105)));
            ctx.strokeStyle=c;ctx.stroke();
          }
          if(!two && !tall && view!=='links'){
            segment(x+Math.cos(a)*r,h*.5-Math.sin(a)*r,x+r*1.25,h*.5-Math.sin(a)*r,c+'59');
            ctx.beginPath();
            for(let j=x+r*1.25;j<w;j+=1) ctx.lineTo(j,h*.5-r*Math.sin(a-(j-x-r*1.25)*3.3/r));
            ctx.strokeStyle=c+'a0';ctx.stroke();
          }
        }
        return;
      }
      const spacing=side/f.w,l=w*.5-side*(.5+offset[0]),t=h*.5-side*(.5+offset[1]);
      // Lookup table avoids building one colour string per pixel.
      if(spacing<5){
        const a=Math.max(0,Math.floor(l*d)), b=Math.max(0,Math.floor(t*d));
        const nx=Math.min(canvas.width-a,Math.ceil((l+side)*d)-a);
        const ny=Math.min(canvas.height-b,Math.ceil((t+side)*d)-b);
        if(nx<1||ny<1) return;
        const out=ctx.createImageData(nx,ny), data=out.data;
        for(let y=0;y<ny;y++) for(let x=0;x<nx;x++){
          const i=at(f,((a+x)/d-l)/side,((b+y)/d-t)/side);
          const ang=f.phase[i], j=4*(x+y*nx),k=(f.east[i]+f.south[i])/8;
          data[j]=view==='links'?85:103+96*Math.cos(ang);
          data[j+1]=view==='links'?43+190*k:113+67*Math.sin(ang);
          data[j+2]=view==='links'?65+181*k:114-90*Math.cos(ang);
          data[j+3]=255;
        }
        ctx.putImageData(out,a,b);
      }else{
        for(let y=0;y<f.h;y++) for(let x=0;x<f.w;x++) {
          const px=l+(x+.5)*spacing, py=t+(y+.5)*spacing;
          if(px < -spacing || px>w+spacing||py < -spacing||py>h+spacing)continue;
          const i=y*f.w+x, angle=f.phase[i];
          const c=view==='links'?`hsl(178 80% ${10+20*f.east[i]}%)`:`hsl(${40-angle*360/TAU} 74% 70%)`;
          if(spacing<14) dot(px,py,spacing*.38,c,true);
          else hand(px,py,spacing*.32,angle,c,false);
        }
      }
      dot(l+(s.selected%f.w+.5)*spacing,t+(Math.floor(s.selected/f.w)+.5)*spacing,Math.max(5,spacing*.42),'#fff');
      drawLoop(ctx,s,info,side,offset);
      if(view==='core'){
        ctx.strokeStyle='#ffe791';ctx.lineWidth=1.5;
        const [x,y,width,height]=s.core;
        ctx.strokeRect(l+x*spacing,t+y*spacing,width*spacing,height*spacing);
      }
    }
  };
}
