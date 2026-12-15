import {interpolate} from '../../physics/periodic-table-model.js';
import {shader} from '../gl.js';
import {alpha, AQUA, begin, dot, field, GOLD, ICE, label, line, mark, MUTED, ring, surface, turn} from './art.js';
import {cap} from './physics.js';

// Offset the log display by 0.005 Bohr so the dense first few mesh cells
// do not fill the screen. The observable remains dN/d ln(r) = r q(r).
const offset=.005;
const span=p=>Math.log((p.radius.at(-1)+offset)/(p.radius[0]+offset));
export const logPosition=(p,r)=>Math.log((r+offset)/(p.radius[0]+offset))/span(p);
export const physicalRadius=(p,u)=>cap((p.radius[0]+offset)*Math.exp(u*span(p))-offset,p.radius[0],p.radius.at(-1));
export function radialSamples(profile,frame) {
  const lut = new Float32Array(1024*4);
  let max=0;
  for (let i=0;i<1024;i++) {
    const r=physicalRadius(profile,i/1023);
    const f=r*(interpolate(profile.radius,frame.radial,r) ?? 0);
    lut[i*4]=f;
    max=Math.max(max,lut[i*4]);
  }
  for (let i=0;i<lut.length;i+=4) lut[i]/=max;
  return lut;
}

const shaderSource=String.raw`
uniform sampler2D radial;
uniform vec3 face;
uniform float depth, zoom;
float value(float r) {
  float u=sat(r)*1023.;
  int i=min(1022,int(floor(u)));
  float a=texelFetch(radial,ivec2(i,0),0).x;
  float b=texelFetch(radial,ivec2(i+1,0),0).x;
  return mix(a,b,u-float(i));
}
vec3 lightOf(float r){
  return mix(vec3(1.15,.53,.16),mix(vec3(.13,.86,.82),vec3(.18,.42,.93),
    smoothstep(.54,.92,r)),smoothstep(.27,.58,r));
}
void main() {
  float m=.463*min(screen.x,screen.y)*zoom;
  vec2 p=(gl_FragCoord.xy-screen*.5)/m;
  float r2=dot(p,p);
  float r=sqrt(r2);
  vec3 bg=vec3(.014,.038,.075)+vec3(.015,.050,.094)*exp(-2.*r2);
  vec3 col=vec3(0.);
  float trans=1.;
  if (r<1.) {
    float halfLen=sqrt(1.-r2);
    float z0=halfLen,z1=-halfLen;
    float diff=depth-dot(p,face.xy);
    if(face.z>.0001)z0=min(z0,diff/face.z);
    else if(face.z<-.0001)z1=max(z1,diff/face.z);
    else if(diff<0.)z0=z1;
    if(z0>z1) {
      // Clip at a true plane, then integrate bounded optical depth along the
      // surviving ray. Grain is sample jitter; no point denotes an electron.
      float stepLen=(z0-z1)/72.;
      float jitter=hash(floor(gl_FragCoord.xy));
      float z=z0-jitter*stepLen;
      for(int i=0;i<72;i++){
        float u=sqrt(r2+z*z);
        float q=value(u);
        float a=1.-exp(-2.8*stepLen*q);
        vec3 tint=lightOf(u);
        col+=trans*a*(tint*(.48+.73*q)+vec3(.12*q*q));
        trans*=1.-a;
        z-=stepLen;
      }
      if(z0<halfLen-.00001){
        float u=sqrt(r2+z0*z0);
        float q=value(u);
        float shade=.8+.2*face.z;
        vec3 tint=lightOf(u);
        col*=.32;
        col+=shade*(tint*(.21*sqrt(q)+.77*q*q)+vec3(.21*q*q*q));
        float bands=abs(fract(q*8.+.5)-.5);
        float width=clamp(fwidth(q)*5.,.016,.17);
        float contrast=1.-smoothstep(0.,width,bands);
        col+=.28*contrast*sqrt(q)*vec3(.78,.95,1.);
        float l=abs(dot(p,face.xy)-depth+face.z*halfLen);
        col+=sqrt(q)*vec3(.5,.86,1.)*glow(l, .004);
      }
      float speck=pow(jitter,4.);
      col*=.95+.24*speck;
    }
  }
  col+=trans*bg;
  col+=glow(r-1.02,.0016)*vec3(.053,.13,.20);
  frag=vec4(col,1.);
}`;

function sectionFallback(canvas) {
  const g=canvas.getContext('2d');
  let cached;
  return {
    paint(info,{face,depth,zoom},[grid]) {
      const {width:w,height:h}=info;
      begin(g,info);
      const radius=.463*Math.min(w,h)*zoom;
      const edge=Math.round(cap(radius*2,180,530));
      const key=[edge,face,depth].join();
      if (cached?.key!==key || grid.data!==cached.lut) {
        const data=grid.data;
        const img=field(edge,edge,(u,v)=>{
          const x=u*2-1,y=1-v*2, rr=x*x+y*y;
          if(rr>1) return 0;
          const z=Math.sqrt(1-rr), a=depth-x*face[0]-y*face[1];
          if(Math.abs(face[2])<=.0001 && a<0) return 0;
          const z0=face[2]>.0001?Math.min(z,a/face[2]):z;
          const z1=face[2]<-.0001?Math.max(-z,a/face[2]):-z;
          if(z1>=z0) return 0;
          let sum=0;
          const sample=b=>data[4*Math.round(1023*cap(Math.sqrt(rr+b*b)))];
          for (let j=0;j<32;j++) sum+=sample(z0+(z1-z0)*(j+.5)/32);
          const q=Math.sqrt((z0-z1)*sum/32);
          return z0<z ? .27*q+.68*Math.sqrt(sample(z0)) : q;
        },12);
        cached={img,key,lut:data};
      }
      g.drawImage(cached.img,w/2-radius,h/2-radius,2*radius,2*radius);
    },
  };
}

export function volumeView() {
  const pane=surface(1,1);
  const renderer=shader(pane,shaderSource,sectionFallback);
  let current, lut, cacheKey;
  const refresh=()=>{ cacheKey=null; };
  pane.addEventListener('webglcontextrestored',refresh);
  return {
    destroy() {
      pane.removeEventListener('webglcontextrestored',refresh);
      renderer.destroy?.();
    },
    draw(g,info,s,p,profile,frame) {
      const {width:w,height:h,dpr=1,zoom=1,yaw=0,pitch=0}=info;
      if (current!==frame) {
        lut=radialSamples(profile,frame);
        current=frame;
        refresh();
      }
      const face=turn(.62+yaw,pitch-.28)(0,0,1);
      const depth=1-2*p.slice;
      const renderDpr=Math.min(dpr,Math.sqrt(1200000/(w*h)));
      const key=[w,h,renderDpr,yaw,pitch,zoom,depth].join();
      if (cacheKey!==key) {
        renderer.paint({...info,dpr:renderDpr},{face,depth,zoom},[{name:'radial',data:lut,w:1024,h:1}]);
        cacheKey=key;
      }
      g.drawImage(pane,0,0,w,h);
      const scale=.463*Math.min(w,h)*zoom;
      const small=w<500;
      if (s.probed) {
        const r=scale*s.r;
        ring(g,w/2,h/2,r,alpha(ICE,.84));
        mark(g,w/2+r*Math.cos(s.a),h/2-r*Math.sin(s.a));
      }
      label(g,'Z '+profile.z+' · '+p.element.split(' ')[1],w*.06,h*.074,ICE,'left',small?10:12);
      label(g,'Step '+frame.step,w*.94,h*.074,AQUA,'right',small?10:12);
      if(w>h*1.36 && zoom<=1.25) {
        const right=w*.935;
        label(g,'Projected r',right,h*.44,MUTED,'right',10);
        for (const [i,[r,c]] of [[.01,GOLD],[.1,AQUA],[1,ICE]].entries()) {
          const y=h*(.55+i*.14),vr=logPosition(profile,r);
          const u=w/2+scale*vr*.72,v=h/2+scale*vr*.694;
          line(g,u,v,right-61,y,'#06142677',2.8);
          line(g,u,v,right-61,y,alpha(c,.78),.9);
          dot(g,u,v,2.5,'#061426');
          dot(g,u,v,1.5,c);
          line(g,right-61,y,right-55,y,alpha(c,.65));
          label(g,r+' a₀',right,y,c,'right',11);
        }
      }
      return (x,y) => {
        const u=w*(x-.5)/scale,v=h*(.5-y)/scale;
        const r=Math.hypot(u,v);
        return r<=1?{x:r,y:.5+Math.atan2(v,u)/(2*Math.PI)}:null;
      };
    },
  };
}
