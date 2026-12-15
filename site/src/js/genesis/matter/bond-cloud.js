// Spin-summed homonuclear density. Symmetry leaves distance along the bond
// axis and radius from it as the only independent coordinates. The signed
// colour compares the pair to two isolated atoms in the same orbital basis.
import {shader} from '../gl.js';
import {alpha, AQUA, begin, dot, glow, GOLD, ICE, label, line, MUTED, PINK, ring, surface, TAU, turn} from './art.js';
import {cap} from './physics.js';

const nx=240, ny=144;
export function bondField(R, density, isolated) {
  const length=R*.5+3, radius=3, stride=4*(nx+1);
  const data=new Float32Array(stride*(ny+1));
  for (let y=0;y<=ny;y++) for (let x=0;x<=nx;x++) {
    const k=y*stride+4*x, z=length*x/nx, r=radius*y/ny;
    const q=density(r,z);
    data[k]=q;
    data[k+1]=q-isolated(r,z);
  }
  // Central differences for a normal in physical coordinates. The gradient
  // vanishes across each reflection plane by symmetry.
  for (let y=1;y<ny;y++) for (let x=1;x<nx;x++) {
    const k=y*stride+4*x;
    data[k+2]=(data[k+4]-data[k-4])*nx/(2*length);
    data[k+3]=(data[k+stride]-data[k-stride])*ny/(2*radius);
  }
  for(let y=1;y<ny;y++) {
    const k=y*stride;
    data[k+3]=(data[k+stride]-data[k-stride])*ny/(2*radius);
  }
  for(let x=1;x<nx;x++) data[x*4+2]=(data[x*4+4]-data[x*4-4])*nx/(2*length);
  return {data,length,radius,stride};
}

export function sampleField({data,length,radius,stride}, z, r, channel=0) {
  const u=nx*Math.abs(z)/length,v=ny*r/radius;
  if (u>nx || v>ny) return 0;
  const x=Math.min(nx-1,u|0),y=Math.min(ny-1,v|0);
  const k=y*stride+4*x+channel,a=u-x,b=v-y;
  return (1-b)*((1-a)*data[k]+a*data[k+4])+b*((1-a)*data[k+stride]+a*data[k+stride+4]);
}

// First level crossing along an orthographic ray. This is shared by
// pointer picking and the Canvas renderer. Coordinates are in Bohr radii.
export function intersection(field,axis,level,u,v,orbitals=null) {
  const uv=u*u+v*v;
  if(uv>=field.length**2) return null;
  const span=Math.sqrt(field.length**2-uv),step=span/36;
  const d=u*axis[0]+v*axis[1];
  let prev=0;
  for(let i=0;i<=72;i++) {
    let t=span-i*step;
    const axial=d+t*axis[2],radial=Math.sqrt(Math.max(0,uv+t*t-axial*axial));
    const q=orbitals ? orbitals(radial,axial) : sampleField(field,axial,radial);
    if(q>=level) {
      // Refine a selected point against the uncompressed contracted orbitals.
      // For display, two further bracketed secants refine the grid crossing.
      let a=t,b=t+step,qa=q,qb=prev;
      for(let j=0;j<(orbitals?28:3);j++) {
        t=orbitals ? .5*(a+b) : a+(b-a)*(qa-level)/Math.max(1e-10,qa-qb);
        const z=d+t*axis[2],r=Math.sqrt(Math.max(0,uv+t*t-z*z));
        const val=orbitals ? orbitals(r,z) : sampleField(field,z,r);
        if(val>=level) {a=t;qa=val;} else {b=t;qb=val;}
      }
      const z=d+t*axis[2],r=Math.sqrt(Math.max(0,uv+t*t-z*z));
      return {z,r,t};
    }
    prev=q;
  }
  return null;
}

const fragment=String.raw`
uniform sampler2D orbital;
uniform vec2 limits;
uniform vec3 axis;
uniform float scale, level;
vec4 lookup(float z, float r2) {
  vec2 uv=vec2(abs(z),sqrt(max(0.,r2)))/limits;
  if (max(uv.x,uv.y)>1.)return vec4(0.);
  ivec2 n=textureSize(orbital,0)-1;
  vec2 f=uv*vec2(n);
  ivec2 i=min(ivec2(f),n-1);
  vec2 t=f-vec2(i);
  return mix(mix(texelFetch(orbital,i,0),texelFetch(orbital,i+ivec2(1,0),0),t.x),
             mix(texelFetch(orbital,i+ivec2(0,1),0),texelFetch(orbital,i+ivec2(1,1),0),t.x),t.y);
}
vec3 tint(float difference) {
  float q=difference/max(.008,level*.21);
  float a=q*inversesqrt(1.+q*q);
  return mix(vec3(.065,.26,.48),a<0.?vec3(1.,.47,.14):vec3(.08,.94,.79),abs(a));
}
void main() {
  vec2 uv=(gl_FragCoord.xy-.5*screen)/(scale*dpr);
  float uv2=dot(uv,uv),s=dot(uv,axis.xy);
  vec3 bg=vec3(.015,.042,.078)+vec3(.008,.039,.087)*exp(-.24*uv2);
  if (uv2>=limits.x*limits.x) {frag=vec4(bg,1.);return;}
  vec3 col=bg;
  float t0=sqrt(max(0.,limits.x*limits.x-uv2));
  float ds=t0/36.,prev=0.,peak=0.,haze=0.;
  float t=t0;
  bool seen=false;
  for (int i=0;i<=72;i++) {
    float z=s+t*axis.z;
    vec4 f=lookup(z,uv2+t*t-z*z);
    peak=max(peak,f.x);
    if(f.x>=level){
      float a=t,b=t+ds,qa=f.x,qb=prev;
      for (int j=0;j<3;j++){
        t=a+(b-a)*(qa-level)/max(1.e-10,qa-qb);
        float zp=s+t*axis.z;
        float q=lookup(zp,uv2+t*t-zp*zp).x;
        if(q>=level){a=t;qa=q;}else{b=t;qb=q;}
      }
      seen=true;
      break;
    }
    haze+=ds*sqrt(f.x);
    prev=f.x;
    t-=ds;
  }
  col+=vec3(.014,.085,.14)*min(1.,haze);
  if(seen) {
    vec3 p=vec3(uv,t);
    float z=dot(axis,p);
    vec3 r=p-axis*z;
    vec4 f=lookup(z,dot(r,r));
    vec3 n=-normalize(f.z*sign(z)*axis+f.w*r/max(.00001,length(r)));
    float facing=sat(n.z), rim=pow(1.-facing,2.45);
    float diffuse=sat(dot(n,normalize(vec3(-.65,.76,.35))));
    float soft=pow(sat(dot(n,normalize(vec3(-.38,.62,.76)))),32.);
    float spec=pow(sat(dot(n,normalize(vec3(-.25,.52,.818)))),150.);
    float bounce=pow(sat(dot(n,normalize(vec3(.42,-.87,.19)))),7.);
    float ridge=sat(dot(n,normalize(vec3(.65,.08,-.13))));
    vec3 light=tint(f.y);
    col=light*(.38+.57*diffuse+.3*bounce+.35*ridge*ridge);
    col+=vec3(.70,.92,1.)*(.45*soft+.72*spec+.63*rim);
    col+=vec3(.12,.32,.38)*pow(bounce,4.);
    // Thin circular sections spaced a quarter Bohr radius along the axis.
    float stripe=4.*z;
    float weight=clamp(fwidth(stripe),.004,.16);
    float guide=1.-smoothstep(0.,weight,abs(fract(stripe+.5)-.5));
    col+=guide*vec3(.22,.28,.35)*facing;
    col+=vec3(.04,.13,.16)*haze;
  } else {
    col+=vec3(.12,.56,.72)*glow(1.-peak/level,.065);
  }
  col*=.97+.06*hash(floor(gl_FragCoord.xy));
  frag=vec4(col,1.);
}`;


// The CPU fallback casts through the same mesh. Limit the number of rays,
// then let Canvas scale the image under the full-resolution annotations.
function fallback(canvas) {
  const g=canvas.getContext('2d');
  return {
    paint(info,{axis,level,scale},[texture]) {
      const field=texture.field;
      const {width:w,height:h,dpr}=info;
      const mult=Math.min(dpr,Math.sqrt(100000/(w*h)));
      begin(g,{...info,dpr:mult});
      const W=canvas.width,H=canvas.height;
      const image=g.createImageData(W,H),pixels=image.data;
      const [a,b,c]=axis;
      for(let i=0;i<W*H;i++) {
        const u=(i%W+.5-W/2)/(scale*mult),v=(H/2-.5-Math.floor(i/W))/(scale*mult);
        let red=4,green=11,blue=20;
        const hit=intersection(field,axis,level,u,v);
        if (hit) {
          const {z,r,t}=hit;
          const change=sampleField(field,z,r,1)/Math.max(.008,level*.21);
          const ax=-sampleField(field,z,r,2)*Math.sign(z);
          const rad=-sampleField(field,z,r,3)/Math.max(.00001,r);
          const nx=ax*a+rad*(u-z*a),ny=ax*b+rad*(v-z*b),nz=ax*c+rad*(t-z*c);
          const f=1/Math.max(1e-10,Math.hypot(nx,ny,nz));
          const rim=(1-cap(nz*f))**2.45;
          const shine=cap(f*(-.37*nx+.58*ny+.72*nz))**30;
          const light=.42+.62*cap(f*(-.62*nx+.7*ny+.35*nz))+.2*cap(f*(.4*nx-.8*ny+.1*nz));
          const q=change/Math.sqrt(1+change*change);
          const guide=cap(1-Math.abs(4*z-Math.round(4*z))*.35*scale*mult);
          red=(19+(q<0?230:0)*Math.abs(q))*light+132*rim+162*shine+33*guide;
          green=(70+(q<0?46:174)*Math.abs(q))*light+155*rim+177*shine+40*guide;
          blue=(128+(q<0?-88:80)*Math.abs(q))*light+171*rim+196*shine+43*guide;
        }
        pixels[4*i]=red;
        pixels[4*i+1]=green;
        pixels[4*i+2]=blue;
        pixels[4*i+3]=255;
      }
      g.putImageData(image,0,0);
    },
  };
}

export function cloudView() {
  const pane=surface(1,1), render=shader(pane,fragment,fallback);
  let current,field,key;
  const refresh=()=>{key=null;};
  pane.addEventListener('webglcontextrestored',refresh);
  return {
    destroy() {
      pane.removeEventListener('webglcontextrestored',refresh);
      render.destroy?.();
    },
    draw(g,info,s,p,row,density,isolated,species,probeSpan) {
      const {width:w,height:h,dpr=1,zoom=1,yaw=0,pitch=0}=info;
      if(current!==row) {
        field=bondField(row.R,density,isolated);
        current=row;
        refresh();
      }
      const pose=turn(.36,-.19,.15),orbit=turn(yaw,pitch);
      const axis=orbit(...pose(1,0,0));
      const scale=Math.min(w/(row.R+3.95),h/3.8)*zoom;
      const level=p.level,ratio=Math.min(dpr,Math.sqrt(950000/(w*h)));
      const token=[w,h,ratio,zoom,yaw,pitch,level].join();
      if(token!==key) {
        render.paint({...info,dpr:ratio},{axis,scale,level,limits:[field.length,field.radius]},
          [{name:'orbital',field,data:field.data,w:nx+1,h:ny+1}]);
        key=token;
      }
      g.drawImage(pane,0,0,w,h);
      const du=scale*row.R*.5*axis[0],dv=-scale*row.R*.5*axis[1];
      const x=w/2,y=h/2;
      const strength=cap(s.K/2.1),size=cap(scale*.08,4,10);
      const link=p.frozen?MUTED:GOLD;
      if(strength>.001) {
        line(g,x-du,y-dv,x+du,y+dv,alpha('#07152a',.64*Math.sqrt(strength)),size*.69*strength+2);
        line(g,x-du,y-dv,x+du,y+dv,alpha(link,Math.sqrt(strength)),size*.69*strength);
        line(g,x-du,y-dv,x+du,y+dv,alpha(ICE,.84*strength));
      }
      for(const side of [-1,1]) {
        const X=x+side*du,Y=y+side*dv;
        glow(g,X,Y,3.8*size,GOLD,.64);
        ring(g,X,Y,size,alpha(ICE,.84),1.2);
        dot(g,X,Y,.78*size,'#1a2433');
        dot(g,X,Y,.45*size,ICE);
      }
      if(s.sampled) {
        // All azimuths on this ring share the probe's density by symmetry.
        g.beginPath();
        for(let i=0;i<=96;i++) {
          const a=i*TAU/96;
          const [u,v]=orbit(...pose(s.z,s.x*Math.cos(a),s.x*Math.sin(a)));
          g.lineTo(x+scale*u,y-scale*v);
        }
        g.strokeStyle=ICE;
        g.lineWidth=1.4;
        g.stroke();
      }
      const font=w<450?10:11;
      label(g,species+(w>=500?' · '+p.basis:''),w*.065,h*.07,ICE,'left',font);
      label(g,'ρ '+level.toFixed(3)+' e/a₀³',w*.935,h*.07,ICE,'right',font);
      if(p.species==='helium') {
        if(w>=640) label(g,'G07 failed',x,h*.07,PINK,'center',font);
        else label(g,'G07 failed',w*.065,h*.07+17,PINK,'left',font);
      }
      label(g,'Loss',w*.065,h*.932,GOLD,'left',font);
      label(g,'Gain',w*.935,h*.932,AQUA,'right',font);
      label(g,row.R.toFixed(1)+' a₀ · '+(p.frozen?'Frozen':'Living')+' K '+s.K.toFixed(3),x,h*.932,link,'center',font);
      return (x,y)=>{
        const hit=intersection(field,axis,level,(x-.5)*w/scale,(.5-y)*h/scale,density);
        return hit?{x:.5+hit.z/probeSpan,y:.5+hit.r/probeSpan}:null;
      };
    },
  };
}
