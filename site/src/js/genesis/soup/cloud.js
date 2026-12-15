// A local map of the volume integrals on the undisturbed grid. A blue
// volume and a gold one mean opposite orientation. Display gain is shared
// across the two signs. It is independent of the integer preimage counter.
import {shader,pixels} from '../gl.js';
import {look} from './model.js';
import {point,N} from './lattice.js';
import {camera} from './geometry.js';

const sky=String.raw`
uniform highp sampler3D cloud;
uniform vec3 ex,ey,ez;
uniform float scale;
void main(){
  vec2 px=(gl_FragCoord.xy-.5*screen)/scale;
  vec3 eye=ex*px.x+ey*px.y;
  vec3 ray=ez+vec3(1.e-7);
  vec3 t0=(-vec3(8.)-eye)/ray,t1=(vec3(8.)-eye)/ray;
  vec3 lo=min(t0,t1),hi=max(t0,t1);
  float near=min(hi.x,min(hi.y,hi.z)),far=max(lo.x,max(lo.y,lo.z));
  vec3 deep=sky(gl_FragCoord.xy/dpr)+vec3(.016,.03,.062)*exp(-length(px)*.096);
  vec3 emit=vec3(0.);
  if(near>far){
    float stepLength=(near-far)/64.;
    float dust=hash(gl_FragCoord.xy);
    float t=near-stepLength*dust;
    for(int i=0;i<64;i++){
      vec3 p=eye+ez*t;
      float v=texture(cloud,(p.zyx+8.)/16.).r;
      float weight=abs(v);
      float shell=pow(.5+.5*cos(34.*sqrt(weight)),9.);
      float bright=pow(weight,.62);
      float amount=.64*weight+(.18+.19*shell)*bright;
      vec3 warm=vec3(1.,.195,.028),cool=vec3(.032,.39,1.);
      vec3 c=mix(cool,warm,smoothstep(-.0002,.0002,v));
      c+=bright*(v>0.?vec3(.34,.77,.14):vec3(.04,.81,.52));
      float mixLight=1.-exp(-stepLength*amount*.4);
      emit+=.9*stepLength*amount*(c+.45*shell*weight)*(.85+.3*dust);
      emit*=1.-.21*mixLight;
      t-=stepLength;
    }
    // The boundaries are those of a single 16-site periodic cell.
    vec3 edge=abs(eye+ez*near),second=min(edge,edge.yzx);
    float rim=8.-max(second.x,max(second.y,second.z));
    deep+=.21*vec3(.33,.56,.68)*glow(rim*scale,dpr*.8);
  }
  frag=vec4(deep+1.-exp(-emit),1.);
}
`;
function texture(a) {
  if(!a.image){
    const high=Math.max(.00006,Math.abs(a.charge[a.peak]));
    a.image=Float32Array.from(a.charge,x=>x/high);
  }
  return a.image;
}
function fallback(canvas){
  const g=canvas.getContext('2d',{alpha:false});
  return {draw(s,p,info){
    const data=texture(look(s,p)),{size,axes}=camera(info,s,{lens:12.8});
    const {width:w,height:h}=info,r=pixels(canvas,info,1800000);
    g.setTransform(r,0,0,r,0,0);g.fillStyle='#030812';g.fillRect(0,0,w,h);
    g.globalCompositeOperation='lighter';
    for(let i=0;i<N;i++){
      const z=Math.abs(data[i]);
      if(z<.00003)continue;
      const [x,y]=axes.map(axis=>point(i).reduce((sum,k,j)=>sum+axis[j]*(k-7.5),0));
      const X=.5*w+x*size,Y=.5*h-y*size;
      const glow=g.createRadialGradient(X,Y,0,X,Y,1.37*size);
      const color=data[i]>0?'252,102,29':'18,142,240';
      glow.addColorStop(0,'rgba('+color+','+z**.78+')');glow.addColorStop(1,'rgba('+color+',0)');
      g.fillStyle=glow;g.fillRect(X-1.38*size,Y-1.38*size,size*2.76,size*2.76);
    }
    g.globalCompositeOperation='source-over';
  }};
}
export function volume(canvas){
  const surface=shader(canvas,sky,fallback);
  if(!surface.paint)return surface;
  return {gl:surface.gl,destroy:()=>surface.destroy(),
    draw(s,p,info){
      const data=texture(look(s,p)),{size,axes:[ex,ey,ez]}=camera(info,s,{lens:12.8});
      const dpr=Math.min(info.dpr,Math.sqrt((info.playing?400000:1700000)/Math.max(1,info.width*info.height)));
      surface.paint({...info,dpr},{ex,ey,ez,scale:size*dpr},[{name:'cloud',data,w:16,h:16,depth:16}]);
    }};
}
