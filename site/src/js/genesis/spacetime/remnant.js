import {shader} from '../gl.js';
import {layer,clamp,tau,ground,glow,dot,label,mix,randomStream,ice,gold,dim} from './shared.js';

// An illustrative region of free-streaming light. The texture is deliberately
// procedural. FIRAS sampled a spectrum, not the pattern on this surface.
const source=`
uniform float radius;
uniform float seed;
uniform float drift;
uniform float heat;
uniform vec2 turn;
mat2 rotation(float a) {
  vec2 u=dir(a);
  return mat2(u,vec2(-u.y,u.x));
}
float cloud(vec2 p) {
  mat2 r=mat2(.82,-.57,.57,.82);
  float n=0.,a=.48;
  for(int i=0;i<6;i++){
    n+=a*noise(p); p=(r*p)*2.12+.14; a*=.54;
  }
  return n;
}
void main() {
  vec2 q=gl_FragCoord.xy/dpr;
  vec2 p=(gl_FragCoord.xy-screen*.5)/(dpr*radius);
  float r=length(p),angle=atan(p.y,p.x);
  vec3 warm=vec3(1.9,.54,.13);
  vec3 cold=vec3(.22,.79,1.32);
  vec3 light=mix(cold,warm,heat);
  vec3 tint=mix(vec3(.21,.13,.61),vec3(1.1,.092,.04),heat);
  vec3 color=sky(q+seed)*.72;
  vec2 axis=dir(angle);
  vec2 ray=axis*vec2(6.9,8.4)+seed+drift;
  float corrugation=cloud(ray+1.5*r);
  float crown=exp(-max(0.,r-1.)*(6.+18.*corrugation));
  float plume=noise(ray*5.+2.*r);
  if(r>.995){
    color+=light*(.07+.08*plume)*exp(-1.6*(r-1.));
    color+=tint*(.03+.58*corrugation+.34*plume)*crown;
    color+=light*.58*exp(-48.*abs(r-1.))*(.85+.35*plume);
  }
  if(r<1.) {
    vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
    n.yz=rotation(turn.y)*n.yz;
    n.xz=rotation(turn.x)*n.xz;
    vec2 a=(n.xy+.64*n.z*vec2(.8,-.7))*3.54+seed;
    vec2 flow=vec2(cloud(a+drift),cloud(a+6.-.75*drift));
    float f=cloud(a*1.36+flow*3.4-drift);
    float g=cloud(a*4.9+f*1.7+flow*3.5+drift);
    float vein=exp(-38.*abs(f+.10*g-.57));
    float knots=sq(sat((g-.28)*1.8));
    float dust=hash(q);
    float value=.11+.39*sq(g)+.46*f*knots+1.35*vein*knots;
    color=mix(tint*.39,light,.12+.66*g)*value;
    color+=light*(.54*sq(f)+2.*vein*knots)+vec3(.22,.31,.47)*knots;
    color+=light*.07*sq(1.-r);
    color+=light*.43*pow(1.-sqrt(max(0.,1.-r*r)),3.);
    color+=light*(dust-.5)*.089;
  }
  color+=light*(.54*glow(r-1.,.006)+.07*glow(r-1.,.1));
  color*=1.-.22*smoothstep(.9,2.7,r);
  frag=vec4(1.-exp(-color),1.);
}`;

function fallback(canvas) {
  const c=canvas.getContext('2d');
  let cached;
  function texture(seed) {
    if(cached?.seed===seed)return cached;
    const rand=randomStream((seed*249230)|0);
    const grid=Float32Array.from({length:256*256},rand);
    const val=(x,y)=>{
      const i=Math.floor(x),j=Math.floor(y),a=(j&255)*256,b=((j+1)&255)*256;
      return mix(mix(grid[a+(i&255)],grid[a+((i+1)&255)],x-i),
        mix(grid[b+(i&255)],grid[b+((i+1)&255)],x-i),y-j);
    };
    const field=(x,y)=>.48*val(x,y)+.29*val(x*2.2,y*2.2)+.15*val(x*5,y*5)+.08*val(x*11,y*11);
    const size=1024;
    const map=new Float32Array(size*size/2);
    for(let i=0;i<size*size/2;i++) {
      const a=(i%size)*tau/size,h=Math.floor(i/size)*tau/size-Math.PI/2;
      const x=27+6*Math.cos(a)*Math.cos(h)+2*Math.sin(h);
      const y=48+5*Math.sin(a)*Math.cos(h)+3.5*Math.sin(h);
      const f=field(x+field(x,y)*3,y+field(y,x)*3);
      const g=field(x*4+.6*f,y*4+f);
      map[i]=.13+.47*g+.2*f+.7*Math.exp(-27*Math.abs(f-.52))*g*g;
    }
    return cached={map,seed};
  }
  return {
    paint(info,{radius,turn,seed,heat}) {
      const {width:w,height:h}=info;
      const scale=Math.min(1,Math.sqrt(280000/(w*h)));
      const a=Math.round(scale*w),b=Math.round(scale*h);
      if(canvas.width!==a||canvas.height!==b){canvas.width=a;canvas.height=b;}
      ground(c,a,b);
      const {map}=texture(seed);
      const r=radius*scale,s=Math.ceil(r*2);
      const image=c.createImageData(s,s);
      const cp=Math.cos(turn[1]),sp=Math.sin(turn[1]);
      const warm=heat>.5;
      glow(c,a*.5,b*.5,r*1.79,warm?'#ff8048d9':'#318effcd');
      glow(c,a*.5,b*.5,r*1.16,warm?'#ff6a42d8':'#69caffab');
      for(let y=0;y<s;y++)for(let x=0;x<s;x++){
        const px=(x-r)/r,py=(y-r)/r,d2=px*px+py*py;
        if(d2>1)continue;
        const z=Math.sqrt(1-d2);
        const u=(Math.atan2(px,-py*sp+z*cp)+turn[0])/tau+.5;
        const v=Math.asin(clamp(-py*cp-z*sp,-1,1))/tau+.25;
        const f=map[(Math.floor(u*1024)&1023)+clamp(Math.floor(v*1024),0,511)*1024];
        const i=(x+y*s)*4,burn=110*(1-z)**3;
        image.data[i]=mix(f*90,f*350,heat)+burn;
        image.data[i+1]=mix(f*250,f*145,heat)+burn*.76;
        image.data[i+2]=mix(f*355,f*44,heat)+burn*.59;
        image.data[i+3]=255;
      }
      const disk=layer(s,s);disk.getContext('2d').putImageData(image,0,0);
      c.drawImage(disk,(a-s)*.5,(b-s)*.5);
      dot(c,a*.5,b*.5,r,warm?gold:ice,1.3);
    }
  };
}

export function remnant() {
  let surface=layer(1,1);
  let scene;
  try{scene=shader(surface,source,fallback);}
  catch(error){console.warn('Canvas light field enabled',error.message);surface=layer(1,1);scene=fallback(surface);}
  return {
    draw(c,s,info,progress,temperature) {
      const {width:w,height:h,zoom=1,yaw=0,pitch=0}=info;
      const radius=zoom*Math.min(w,h)*(.295+.12*progress);
      const angle=s.t*.0024+yaw;
      const heat=clamp(Math.log(temperature/2.725)/Math.log(1100));
      const uniforms={radius,seed:(s.seed%701)*.037,heat,
        turn:[angle,pitch],drift:s.t*.0014};
      const dpr=Math.min(info.dpr||1,Math.sqrt(1200000/(w*h)));
      if(scene.gl?.isContextLost()){
        scene.destroy();surface=layer(1,1);scene=fallback(surface);
      }
      scene.paint({...info,dpr},uniforms);
      c.drawImage(surface,0,0,w,h);
      // Meridians make rotations legible. The
      // landmarks are annotations on the illustration, not a sky catalogue.
      const cp=Math.cos(pitch),sp=Math.sin(pitch);
      c.save();
      for(let k=-2;k<=2;k++){
        const f=angle+k*tau/5,x=Math.sin(f),z=Math.cos(f);
        for(let i=0;i<60;i++){
          const u=(i/60-.5)*Math.PI;
          const y=Math.sin(u),d=Math.cos(u);
          const depth=cp*z*d-sp*y;
          if(depth<=0)continue;
          c.globalAlpha=.12+.2*depth;
          dot(c,w*.5+radius*x*d,h*.5+radius*(cp*y+sp*z*d),.65,'#ffefcc');
        }
      }
      c.restore();
      if(h>310)label(c,w*.5,h-17,'Illustrated region · false colour',dim,11);
    },
    destroy(){scene.destroy?.();}
  };
}
