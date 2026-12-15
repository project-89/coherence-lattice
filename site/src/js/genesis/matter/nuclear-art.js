import {shader} from '../gl.js';
import {stretch} from '../../physics/nuclei-model.js';
import {alpha, AQUA, begin, field, glow, line, mark, ring, TAU, turn} from './art.js';
import {cap} from './physics.js';

// Dimensionless angular Jacobian of the LP-094 rational maps P/Q.
// For z=(x+iy)/(1+|h|) and W=P'Q-PQ', J=|W|² (1+|z|²)²/(|P|²+|Q|²)².
// The reciprocal chart has the same squared expression with y reversed.
// Keep the independent complex-polynomial implementation in physics for
// numerical integration, the fallback and the probe.
export const peak = b => [0,0,4,9,8][b];
export function direction(u,v) {
  const h = 1-2*v, r = Math.sqrt(Math.max(0,1-h*h)), a = TAU*(u-.5);
  return [r*Math.cos(a),r*Math.sin(a),h];
}
export const position = ([x,y,h]) => ({x:.5+Math.atan2(y,x)/TAU,y:cap((1-h)/2)});
const radius = (p,q) => 1-p.relief*(1-Math.sqrt(cap(q)));

function project(s,p,f) {
  const yaw = .58 + (f.yaw || 0) + (f.reduce ? 0 : .003*s.t);
  const pitch = (f.pitch || 0) - (s.b===2 ? .95 : .31);
  const scale = .425*Math.min(f.width,f.height)*(f.zoom||1);
  const region = f.view==='map';
  const forward = turn(yaw,pitch);
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch);
  function point(x,y) {
    if (region) return {x,y};
    const u = (x-.5)*f.width/scale, v = (.5-y)*f.height/scale;
    if (u*u+v*v>1) return null;
    const m = Math.sqrt(Math.max(0,1-u*u-v*v));
    let z = m;
    function sample(l) {
      const k = Math.hypot(u,v,l) || 1e-12;
      const r = c*l-d*v;
      const n = [(a*u-b*r)/k,(c*v+d*l)/k,(b*u+a*r)/k];
      const q = stretch(s.b,...n)/peak(s.b);
      return {n,inside:k<=radius(p,q)};
    }
    for (let i=0;i<=100;i++) {
      z = m*(1-.02*i);
      if (sample(z).inside) {
        let lo = z, hi = Math.min(z+.02*m,m);
        for (let j=0;j<14;j++) {
          const mid=(hi+lo)/2;
          if (sample(mid).inside) lo=mid;
          else hi=mid;
        }
        return position(sample(lo).n);
      }
    }
    return null;
  }
  return {yaw,pitch,scale,region,point,forward};
}

const source = String.raw`
uniform float wraps, highJ, relief, mesh, flatMap, magnification, hasProbe;
uniform vec2 viewAngle, probe;
vec2 mul(vec2 a,vec2 b){return vec2(a.x*b.x-a.y*b.y,a.x*b.y+a.y*b.x);}
float jacobian(vec3 n) {
  if(wraps<2.5) return 4.*max(0.,1.-n.z*n.z)/sq(1.+n.z*n.z);
  vec2 z=n.xy/(1.+abs(n.z));
  if(n.z<0.) z.y=-z.y;
  vec2 z2=mul(z,z);
  vec2 z4=mul(z2,z2);
  const vec2 one=vec2(1.,0.);
  float r=dot(z,z),den,w2;
  if(wraps<3.5){
    vec2 W=6.*z2+sqrt(3.)*vec2(z4.y,-1.-z4.x);
    w2=dot(W,W);
    den=(1.+r)*sq(1.+r)+2.*sqrt(3.)*(1.-r)*z2.y;
  }else{
    den=2.*(dot(z4+one,z4+one)+12.*r*r);
    w2=192.*r*dot(one-z4,one-z4);
  }
  return w2*sq((1.+r)/den);
}
vec3 objectSpace(vec3 a){
  vec2 sc=dir(viewAngle.y);
  float z=sc.x*a.z-sc.y*a.y;
  vec2 y=dir(viewAngle.x);
  return vec3(a.x*y.x-y.y*z,sc.x*a.y+sc.y*a.z,a.x*y.y+y.x*z);
}
float field(vec3 p){
  float l=max(length(p),1.e-6);
  float q=sat(jacobian(p/l)/highJ);
  return l-(1.-relief+relief*sqrt(q));
}
vec3 normalAt(vec3 p){
  vec2 h=vec2(.001,0.);
  return normalize(vec3(field(p+h.xyy)-field(p-h.xyy),
                        field(p+h.yxy)-field(p-h.yxy),
                        field(p+h.yyx)-field(p-h.yyx)));
}
vec3 pigment(float t) {
  vec3 c=mix(vec3(.015,.055,.15),vec3(.02,.49,.65),smoothstep(0.,.45,t));
  c=mix(c,vec3(.23,.9,.86),smoothstep(.38,.78,t));
  c=mix(c,vec3(1.,.61,.22),smoothstep(.72,.965,t));
  return mix(c,vec3(1.,.97,.74),smoothstep(.943,1.,t));
}
float stripe(float a){
  return 1.-smoothstep(0.,max(.0005,.85*fwidth(a)),abs(fract(a+.5)-.5));
}
void main(){
  vec2 uv=gl_FragCoord.xy/screen;
  float side=min(screen.x,screen.y)*.425*magnification;
  vec2 p=(gl_FragCoord.xy-.5*screen)/side;
  float l=length(p), px=dpr/side;
  vec3 bg=vec3(.014,.037,.073)+vec3(.004,.065,.13)*exp(-1.3*l*l);
  vec3 v=objectSpace(vec3(0.,0.,1.));
  vec3 light=objectSpace(normalize(vec3(-.46,.65,.5)));
  vec3 start=objectSpace(vec3(p,0.));
  float miss=4.,z=0.;
  bool inside=false;
  vec3 n;
  if(flatMap>.5){
    float h=2.*uv.y-1.;
    n=vec3(sqrt(max(0.,1.-h*h))*dir(tau*(uv.x-.5)),h);
    inside=true;
  }else if(l<1.22){
    float front=sqrt(max(0.,1.-l*l));
    float delta=max(.002,2.*front/60.);
    z=front+.001;
    for(int i=0;i<=61;i++){
      float d=field(start+v*z);
      miss=min(miss,d);
      if(d<0.){inside=true;break;}
      z-=delta;
    }
    if(inside) {
      for(int j=0;j<8;j++){
        delta*=.5;
        if(field(start+v*(z+delta))<0.)z+=delta;
      }
      n=normalize(start+v*z);
    }else n=normalize(start+v*.01);
  }else n=v;
  float t=sat(jacobian(n)/highJ);
  float lon=atan(n.y,n.x)/tau+.5;
  float lat=(1.-n.z)*.5;
  vec3 colour=pigment(t);
  float isoline=stripe(t*13.);
  float graticule=max(stripe(lon*36.),stripe(lat*18.));
  vec3 outCol=bg;
  if(flatMap>.5) {
    outCol=colour*.84+isoline*vec3(.2,.21,.16)+mesh*graticule*.2;
  }else{
    float circle=glow((l-1.054)/px, .48);
    outCol+=vec3(.04,.19,.24)*circle;
    outCol+=vec3(.015,.22,.32)*glow(max(0.,miss),.065);
    if(inside) {
      vec3 sn=normalAt(start+v*z);
      float incidence=sat(dot(sn,v));
      float diffuse=sat(dot(sn,light));
      float edge=pow(1.-incidence,2.6);
      float spec=pow(sat(dot(sn,normalize(v+light))),48.);
      float ambient=.35+.65*smoothstep(.18,.88,length(start+v*z));
      vec3 skin=colour*ambient*(.32+.56*diffuse+.26*t);
      vec3 wire=(.47*isoline+.34*mesh*graticule)*(.2+.8*incidence)*vec3(.52,.85,.90);
      outCol=skin+wire+vec3(.48,.94,1.)*edge+spec*vec3(.66,.7,.75);
    }
  }
  if(inside && hasProbe>.5) {
    vec2 dd=abs(vec2(lon,lat)-probe);
    dd.x=min(dd.x,1.-dd.x);
    float d=length(dd*vec2(2.,1.))*side;
    outCol+=vec3(.95,.85,.69)*(line(d/dpr-6.,1.1)+glow(d/dpr,1.7));
  }
  frag=vec4(outCol,1.);
}`;

export function nuclearRenderer(canvas) {
  const target = shader(canvas,source,small=>fallback(small));
  if (!target.gl) return target;
  let point;
  return {
    pick:(x,y) => point?.(x,y) ?? null,
    draw(s,p,info) {
      const settings=project(s,p,info);
      point=settings.point;
      target.paint(info,{wraps:s.b,highJ:peak(s.b),mesh:+p.mesh,flatMap:+settings.region,relief:p.relief,
        viewAngle:[settings.yaw,settings.pitch],magnification:info.zoom||1,hasProbe:+s.probed,probe:[s.u,s.v]});
    },
    destroy:() => target.destroy(),
  };
}

// The no-WebGL path tessellates the same analytic surface, with latitude
// and longitude subdivisions. Static data are reused through camera moves.
export function fallback(canvas) {
  const g = canvas.getContext('2d');
  let pick, cache, layer;
  return {
    pick:(x,y)=>pick?.(x,y) ?? null,
    draw(s,p,info) {
      begin(g,info);
      const {width:w,height:h}=info;
      const {forward,point,scale:a,region}=project(s,p,info);
      pick=point;
      if (region) {
        if (layer?.b!==s.b) {
          const screen = field(640,360,(x,y)=>stretch(s.b,...direction(x,y))/peak(s.b),13);
          layer={b:s.b,screen};
        }
        g.drawImage(layer.screen,0,0,w,h);
        if (p.mesh) {
          for(let i=1;i<36;i++) line(g,w*i/36,0,w*i/36,h,alpha(AQUA,.27),.75);
          for(let j=1;j<18;j++) line(g,0,h*j/18,w,h*j/18,alpha(AQUA,.27),.75);
        }
        if (s.probed) mark(g,s.u*w,s.v*h);
        return;
      }
      const n=108, m=54;
      if (cache?.b!==s.b) {
        const points=[];
        for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
          const v=direction(i/n,(1-Math.cos(Math.PI*j/m))/2);
          points.push({v,q:stretch(s.b,...v)/peak(s.b)});
        }
        cache={b:s.b,points};
      }
      glow(g,w/2,h/2,1.25*a, '#147ea1',.48);
      ring(g,w/2,h/2,1.054*a,alpha(AQUA,.19));
      const screen=(v,q)=>{
        const [x,y,z]=forward(...v), r=radius(p,q);
        return [w/2+x*r*a,h/2-y*r*a,z*r,q];
      };
      const v=cache.points.map(({v,q})=>screen(v,q));
      const faces=[];
      for (let j=0;j<m;j++) for(let i=0;i<n;i++) {
        const k=j*(n+1)+i;
        const quad=[v[k],v[k+1],v[k+n+2],v[k+n+1]];
        faces.push({quad, depth:quad.reduce((a,t)=>a+t[2],0),i,j});
      }
      faces.sort((l,r)=>l.depth-r.depth);
      for (const {quad,i,j} of faces) {
        const [A,B,,D]=quad;
        const u=B[0]-A[0], v=B[1]-A[1], l=a*(B[2]-A[2]);
        const x=D[0]-A[0], y=D[1]-A[1], z=a*(D[2]-A[2]);
        const nx=v*z-l*y, ny=l*x-u*z, nz=u*y-v*x;
        const f=(nz<0?-1:1)/Math.max(1e-9,Math.hypot(nx,ny,nz));
        const diffuse=cap(f*(-.46*nx-.65*ny+.50*nz));
        const glint=cap(f*(-.27*nx-.37*ny+.89*nz))**36;
        const rim=cap(1-f*nz)**2.6;
        const t=quad.reduce((a,b)=>a+b[3],0)*.25;
        const heat=cap((t-.70)/.26),bright=cap((t-.92)/.08);
        const shade=.36+.55*diffuse+.17*t;
        const red=(6+50*t+205*heat)*shade+110*rim+140*glint;
        const green=(22+235*Math.sqrt(t)-84*heat+70*bright)*shade+215*rim+146*glint;
        const blue=(57+190*Math.sqrt(t)-176*heat+105*bright)*shade+224*rim+150*glint;
        g.fillStyle='rgb('+Math.round(red)+','+Math.round(green)+','+Math.round(blue)+')';
        g.beginPath();
        for (const v of quad) g.lineTo(v[0],v[1]);
        g.closePath();
        g.fill();
        g.strokeStyle=g.fillStyle;
        g.lineWidth=.85;
        g.stroke();
        if (p.mesh) {
          if(i%3===0) line(g,A[0],A[1],D[0],D[1],alpha(AQUA,.4),.82);
          if(j%3===0) line(g,A[0],A[1],B[0],B[1],alpha(AQUA,.4),.82);
        }
      }
      if (s.probed) {
        const v=direction(s.u,s.v), [x,y,z]=screen(v,stretch(s.b,...v)/peak(s.b));
        if(z>0) mark(g,x,y);
      }
    },
  };
}
