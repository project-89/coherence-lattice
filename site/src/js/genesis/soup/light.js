// Every capsule centreline comes from a tetrahedron or a face crossing.
// Emission, the thickness of the glass and the distant sky are illustration.
import {prelude,pixels} from '../gl.js';
import {geometry,camera} from './geometry.js';

const vert=`#version 300 es
precision highp float;
uniform vec2 screen;
uniform vec3 vx,vy,vz;
uniform float size,radius,dpr,detail,pass;
layout(location=0) in vec3 first;
layout(location=1) in vec3 last;
layout(location=2) in vec3 tag;
flat out vec3 a,b,which;
flat out float r;
vec3 place(vec3 p){return size*vec3(dot(p,vx),dot(p,vy),dot(p,vz));}
void main(){
  if(pass<.5){
    vec2 corner=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    gl_Position=vec4(corner*2.-1.,0.,1.);
    a=vec3(0.);b=a;which=a;r=0.;return;
  }
  a=place(first); b=place(last); which=tag;
  r=max(.73*dpr,radius*size);
  if(tag.x>5.5) r=.44*dpr;
  if(tag.x>3.5&&tag.x<5.5) r=(.46+tag.y*1.05)*dpr;
  bool glowPass=pass<1.5;
  float bleed=glowPass?mix(1.9,7.5,detail):1.;
  if(tag.x>3.5) bleed=tag.x>5.5?1.:mix(1.,6.,detail);
  vec2 boxRadius=vec2(r*bleed+1.);
  vec2 l=min(a.xy,b.xy)-boxRadius,h=max(a.xy,b.xy)+boxRadius;
  vec2 pos=mix(l,h,vec2(gl_VertexID%2,gl_VertexID/2));
  gl_Position=vec4(2.*pos/screen,0.,1.);
}`;
const frag=prelude+`
flat in vec3 a,b,which;
flat in float r;
uniform float pass,size,detail;
uniform vec3 noiseShift;
vec3 ink(float k){
  if(k>5.5)return vec3(.16,.32,.43);
  if(k>4.5)return vec3(.24,.79,1.);
  if(k>3.5)return vec3(1.,.62,.24);
  if(k>2.5)return vec3(1.,.103,.21);
  if(k>1.5)return vec3(.13,.9,.85);
  return k>.5?vec3(.053,.95,.87):vec3(1.,.49,.067);
}
void main(){
  vec2 P=gl_FragCoord.xy-.5*screen;
  gl_FragDepth=.999;
  if(pass<.5){
    vec2 q=P/min(screen.x,screen.y);
    vec2 p=gl_FragCoord.xy/dpr+noiseShift.xy*13.;
    vec3 haze=sky(p)*.8;
    float cloud=.43*noise(3.1*q+.27*noiseShift.xy)+.3*noise(q*8.7+.36*noiseShift.xy)+.27*noise(q*23.6);
    haze+=vec3(.019,.047,.095)*(.3+cloud)*exp(-1.25*dot(q,q));
    haze+=vec3(.03,.059,.12)*cloud*exp(-6.*abs(q.y-.27*q.x+.16*(cloud-.5)));
    frag=vec4(haze,1.);return;
  }
  vec2 ap=P-a.xy;
  vec3 d=b-a;
  float z2=max(1.e-9,dot(d.xy,d.xy));
  float along=dot(ap,d.xy)/z2;
  float t=clamp(along,0.,1.);
  vec2 off=ap-t*d.xy;
  float dist=length(off);
  float x=dist/r,k=which.x,j=which.y;
  vec3 tint=ink(k);
  float front=sat(.5+(a.z+d.z*t)/size/20.);
  if(pass<1.5){
    if(k>5.5){
      frag=vec4(tint*(.08+.32*front)*(1.-smoothstep(0.,r+1.,dist)),1.);return;
    }
    if(k>3.5){
      float shard=(1.-smoothstep(.1,1.,x))+.28*glow(x,2.);
      frag=vec4(tint*(.025+.95*j*j)*shard*(.48+front)*detail,1.);return;
    }
    // Integrate a soft halo along each segment with a finite radius.
    // Arc length prevents tiny neighbouring simplices producing hot knots.
    float bleed=mix(1.9,7.5,detail);
    float w=min(length(d)/(4.*r),1.)*sq(1.-smoothstep(0.,bleed,x));
    vec3 deep=k<.5?vec3(1.,.17,.01):k<1.5?vec3(.015,.48,1.):tint;
    frag=vec4(deep*w*(.12+.09*front)*sqrt(detail),1.);return;
  }
  if(dist>r+.72)discard;
  // The front intersection of an orthographic ray with the finite cylinder,
  // clamped to spherical end caps. Nearest centreline in 3D, not a 2D sort.
  float dd=max(1.e-10,dot(d,d));
  vec2 side=ap-along*d.xy;
  float ht=sqrt(max(0.,r*r-dot(side,side))*dd/z2);
  float u=z2>1.e-7?clamp(along+ht*d.z/dd,0.,1.):step(0.,d.z);
  vec2 radial=ap-u*d.xy;
  float rz=sqrt(max(.000001,r*r-dot(radial,radial)));
  vec3 N=normalize(vec3(radial,rz));
  float depth=a.z+u*d.z+rz;
  gl_FragDepth=clamp(.5-.027*depth/size,.001,.998);
  vec3 L=normalize(vec3(-.3,.91,.42));
  vec3 V=vec3(0.,0.,1.);
  vec3 R=reflect(-V,N);
  float face=dot(N,L),fres=pow(1.-N.z,2.);
  float longitudinal=mix(j,which.z,u);
  float strands=sin(11.*atan(N.y,N.x)+tau*5.*longitudinal);
  float band=pow(.5+.5*strands,12.);
  float strip=pow(.5+.5*sin(tau*(longitudinal*17.)),28.);
  vec3 c=pow(tint,vec3(1.4))*(.39+.4*face+.28*N.z);
  c+=tint*(.11*band+.27*strip+.13*sat(.5+.5*face));
  c+=vec3(1.,.94,.88)*(.42*fres+.85*pow(max(0.,dot(R,L)),25.));
  c+=mix(tint,vec3(1.),.7)*(.68*exp(-110.*sq(R.y-.45))+.17*pow(N.z,8.));
  c+=vec3(.27,.46,.83)*max(0.,-.56-N.y);
  c=mix(tint,c,smoothstep(.5,3.3,r/dpr));
  c*=mix(.34,1.12,front)*mix(.69,1.,detail);
  float edge=sat(.5+r-dist);
  frag=vec4(c,edge);
}`;

function gpu(canvas,gl) {
  let program,buf,locations;
  function init(){
    program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const stage=gl.createShader(type);
      gl.shaderSource(stage,source);
      gl.compileShader(stage);
      if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(stage));
      gl.attachShader(program,stage);
      gl.deleteShader(stage);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    locations={};
    for(const name of ['screen','dpr','pass','size','vx','vy','vz','radius','detail','noiseShift'])
      locations[name]=gl.getUniformLocation(program,name);
    buf=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,12*i);
      gl.vertexAttribDivisor(i,1);
    }
  }
  init();
  const lost=e=>e.preventDefault();
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',init);
  return {
    gl,
    draw(s,p,info){
      if(gl.isContextLost())return;
      const f=geometry(s,p,info.view),{size,axes}=camera(info,s,f);
      const dpr=pixels(canvas,info,info.playing?1400000:3000000),u=locations;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.bufferData(gl.ARRAY_BUFFER,f.data,gl.STREAM_DRAW);
      gl.uniform2f(u.screen,canvas.width,canvas.height);
      gl.uniform1f(u.dpr,dpr);gl.uniform1f(u.size,size*dpr);
      gl.uniform1f(u.radius,Math.min(f.thickness,32/size));
      gl.uniform1f(u.detail,f.detail);
      gl.uniform3fv(u.vx,axes[0]);gl.uniform3fv(u.vy,axes[1]);gl.uniform3fv(u.vz,axes[2]);
      gl.uniform3fv(u.noiseShift,axes[2]);
      gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(u.pass,0);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.uniform1f(u.pass,1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,f.rows.length);
      gl.enable(gl.DEPTH_TEST);
      gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(u.pass,2);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,f.n);
    },
    destroy(){
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',init);
      gl.deleteBuffer(buf);gl.deleteProgram(program);
    }
  };
}

function software(canvas) {
  const g=canvas.getContext('2d',{alpha:false});
  const colours=['#ffc367','#64f3dd','#6feadb','#ff5e78','#ffbf66','#72e2f7','#436280'];
  return {draw(s,p,info){
    const f=geometry(s,p,info.view),{size,axes}=camera(info,s,f);
    const {width:w,height:h}=info,ratio=pixels(canvas,info,1720000);
    g.setTransform(ratio,0,0,ratio,0,0);
    const bg=g.createRadialGradient(w/2,h/2,1,w/2,h/2,Math.hypot(w,h)/2);
    bg.addColorStop(0,'#0a2338');bg.addColorStop(1,'#02060d');
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    const project=p=>axes.map(v=>size*(p[0]*v[0]+p[1]*v[1]+p[2]*v[2]));
    const lines=[];
    g.translate(w/2,h/2);
    g.scale(1,-1);
    for(const [a,b,k,u] of f.rows){
      const [x,y,z]=project(a),[X,Y,Z]=project(b);
      if(k>3){
        g.globalAlpha=k>5?.29:Math.min(.95,.04+u*u)*f.detail;
        if(k===6){
          g.strokeStyle=colours[k];g.lineWidth=.7;
          g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();
        }else{
          g.fillStyle=colours[k];
          g.fillRect(x,y,.9+u,.9+u);
        }
      }else lines.push({x,y,X,Y,h:(z+Z)*.5/size,k});
    }
    lines.sort((a,b)=>a.h-b.h);
    g.lineCap='round';
    const r=Math.max(.83,Math.min(32,size*f.thickness));
    for(const l of lines){
      const {x,y,X,Y,h,k}=l;
      const face=Math.min(1,.69+h*.038);
      const line=(scale,alpha,ink,dy)=>{
        g.lineWidth=scale*r;
        g.globalAlpha=alpha*face;
        g.strokeStyle=ink;
        g.beginPath();g.moveTo(x,y+dy);g.lineTo(X,Y+dy);g.stroke();
      };
      if(f.detail>.55)line(5,.08,colours[k],0);
      line(2,.94,colours[k],0);
      if(r>1.8)line(.5,.74,'#fffbec',.37*r);
    }
    g.globalAlpha=1;
  }};
}
export function renderer(canvas) {
  const gl=canvas.getContext('webgl2',{alpha:false,depth:true,antialias:false,preserveDrawingBuffer:true});
  return gl?gpu(canvas,gl):software(canvas);
}
