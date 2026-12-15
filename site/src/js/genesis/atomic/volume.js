import {shader,pixels} from '../gl.js';
import {sample,volume} from './fields.js';

// Orthographic ray integral of one archived alpha orbital in a 14-bohr box.
// Coordinates stay in bohr. The unit cube excludes the grounded boundary
// planes. A single linear texture sample is trilinear in the original voxels.
const src=String.raw`
uniform highp sampler3D psi;
uniform float yaw, pitch, zoom, n, power, mode, depth, radius, showMean;
mat2 turn(float a){vec2 r=dir(a);return mat2(r,vec2(-r.y,r.x));}
vec3 rotateSample(vec3 q){
  q.yz=turn(pitch)*q.yz;
  q.xz=turn(yaw)*q.xz;
  return q;
}
float field(vec3 q){
  vec3 uv=q*((n+1.)/(n*14.))+.5;
  vec3 edge=clamp((.5-abs(uv-.5))*n+.5,0.,1.);
  return texture(psi,uv.zyx).r*edge.x*edge.y*edge.z;
}
vec3 phase(float v){
  return mix(vec3(.10,.68,1.),vec3(1.,.49,.14),smoothstep(-.004,.004,v));
}
void main(){
  vec2 px=gl_FragCoord.xy/dpr;
  vec2 res=screen/dpr;
  float unit=min(res.x,res.y)*zoom/14.75;
  vec2 p=(px-.5*res)/unit;
  float r=length(p);
  float noise0=hash(px);
  vec3 c=sky(px)+vec3(.01,.022,.038)*exp(-.055*r*r);
  float w=.0;
  if(mode>1.5){
    vec3 pos=rotateSample(vec3(p,depth));
    float val=field(pos), d=abs(val);
    float level=log2(1.+240.*d);
    float interior=step(max(max(abs(pos.x),abs(pos.y)),abs(pos.z)),7.);
    float bands=line((fract(level+.5)-.5)/max(fwidth(level),.001),.44);
    vec2 cell=(p/14.*(n+1.));
    vec2 dotR=(fract(cell)-.5)*unit*14./(n+1.);
    c+=interior*(vec3(.011,.027,.039)+vec3(.22)*glow(length(dotR),.59));
    c+=phase(val)*(.94*(1.-exp(-power*2.8*d))+.32*bands*smoothstep(.002,.012,d));
    c+=vec3(.8,.88,.99)*.51*pow(d,1.6);
  }else if(r<12.2){
    vec3 sum=vec3(0.);
    float gain=power*.82;
    // Equal sampling depth in both arms, dithered inside a stratum. Alpha is
    // compressed for the diffuse lobe. Colour encodes the sign, never charge.
    for(int k=0;k<68;k++){
      float z=11.9-23.8*(float(k)+noise0)/68.;
      if(mode<.5 && z>depth)continue;
      vec3 q=rotateSample(vec3(p,z));
      float v=field(q);
      float a=abs(v);
      float tau0=mode<.5?gain*a*exp(-.58*(depth-z)):gain*a*a;
      float alpha=1.-exp(-.35*tau0);
      vec3 tint=mode<.5?phase(v):mix(vec3(.19,.62,.99),vec3(.85,.96,1.),sqrt(a));
      sum+=(1.-w)*alpha*(tint*(.94+.22*noise0)+vec3(1.,.85,.65)*a*.93);
      w+=(1.-w)*alpha;
      if(w>.995)break;
    }
    vec3 bg=c;
    c+=sum*1.15;
    if(mode<.5){
      float v=field(rotateSample(vec3(p,depth)));
      float a=abs(v);
      float ink=1.-exp(-2.9*power*a);
      float opacity=smoothstep(.0001,.055,a);
      c=(c-bg)*.66;
      c=mix(c,phase(v)*ink,v>0.?.88*opacity:.57*opacity);
      c+=vec3(.64,.47,.35)*pow(a,1.33);
      c=bg+c*(.42+.58*smoothstep(.0,.048,a));
    }
  }
  if(showMean>.5){
    float ang=atan(p.y,p.x);
    c+=vec3(.95,.86,.68)*(.23+.52*step(.77,fract(40.*ang/tau)))*line((r-radius)*unit,.55);
  }
  c+=vec3(.06,.11,.14)*line((r-7.)*unit,.36)*smoothstep(.84,.98,abs(sin(4.*atan(p.y,p.x))));
  frag=vec4(c,1.);
}
`;

function software(canvas) {
  const c=canvas.getContext('2d',{alpha:false});
  const work=document.createElement('canvas');
  const ctx=work.getContext('2d');
  // The fallback uses the same scalar volume, camera and clipping plane.
  // Nearest voxels avoid a CPU ray marcher multiplying the cost by eight.
  return {paint(info,u,[grid]) {
    const {width:w,height:h}=info;
    const scale=pixels(canvas,info), unit=Math.min(w,h)*u.zoom/14.75;
    const n=u.n, size=Math.min(418,Math.ceil(24*unit),Math.ceil(Math.max(w,h)));
    const image=ctx.createImageData(size,size), data=image.data;
    const si=Math.sin(u.pitch),co=Math.cos(u.pitch),s=Math.sin(u.yaw),a=Math.cos(u.yaw);
    const v=grid.data;
    const q=24*unit/size;
    for(let i=0;i<size;i++)for(let j=0;j<size;j++){
      const x=(i+.5-size/2)*q/unit,y=(size/2-j-.5)*q/unit;
      let weight=0,r=0,g=0,b=0;
      const dt=14/n;
      for(let t=u.mode===2?u.depth:u.mode===0?u.depth:12;t>=-12;t-=dt){
        const z=y*si+t*co;
        const I=Math.floor((x*a-z*s)*(n+1)/14+n/2);
        const J=Math.floor((y*co-t*si)*(n+1)/14+n/2);
        const K=Math.floor((x*s+z*a)*(n+1)/14+n/2);
        if(I>=0&&J>=0&&K>=0&&I<n&&J<n&&K<n){
          const raw=v[(I*n+J)*n+K], d=Math.abs(raw), blue=u.mode===1||raw<0;
          const m=(1-weight)*(1-Math.exp(-u.power*(u.mode===2?2.8*d:dt*(u.mode===1?d*d:d))));
          r+=m*(blue?.15+.75*d:1.2);g+=m*((blue?.84:.52)+d);b+=m*(blue?1.24:.16+.69*d);
          weight+=m;
        }
        if(u.mode===2||weight>.999)break;
      }
      const k=4*(j*size+i);
      data[k]=4+255*r;data[k+1]=11+255*g;data[k+2]=20+255*b;data[k+3]=255;
    }
    work.width=work.height=size;
    ctx.putImageData(image,0,0);
    c.setTransform(scale,0,0,scale,0,0);
    c.fillStyle='#040b14';c.fillRect(0,0,w,h);
    c.drawImage(work,(w-size*q)/2,(h-size*q)/2,size*q,size*q);
    if(u.showMean){
      c.beginPath();c.arc(w/2,h/2,unit*u.radius,0,Math.PI*2);
      c.strokeStyle='#efdea6ae';c.setLineDash([3,5]);c.stroke();
    }
  }};
}

export function renderer(canvas) {
  const surface=shader(canvas,src,software);
  let last=null, data=null;
  return {gl:surface.gl,destroy:surface.destroy,draw(s,p,info){
    const {run,orb}=sample(s,p), n=run.grid;
    if(last!==orb){data=volume(n,orb);last=orb;}
    surface.paint(info,{n,yaw:info.yaw,pitch:info.pitch,zoom:info.zoom,
      showMean:+p.ring,radius:orb.radius,depth:p.plane,power:p.brightness,
      mode:info.view==='slice'?2:info.view==='density'?1:0},
      [{name:'psi',data,w:n,h:n,depth:n}]);
  }};
}
