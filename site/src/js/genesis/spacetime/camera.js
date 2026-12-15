import {critical} from '../../physics/black-holes-model.js';
import {clamp,layer,mix,smooth,tau} from './shared.js';
import {WIDTH,SEGMENTS,CENTER,NOISE,SKY_W,SKY_H,orbitSample,transferTable,makeTextures} from './lens.js';

const vertex=`#version 300 es
out vec2 uv;
void main() {
  vec2 triangle=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=triangle;
  gl_Position=vec4(triangle*2.-1.,0.,1.);
}`;

const fragment=`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D orbits;
uniform sampler2D stars;
uniform sampler2D plasma;
uniform vec2 extent;
uniform float tilt;
uniform float yaw;
uniform float time;
uniform float exposure;
uniform bool shift;
uniform int disk;
in vec2 uv;
out vec4 pixel;

const float pi=3.141592654;
const float tau=6.283185307;
const float bc=`+critical+`;
const float mid=`+CENTER+`.;
const int edge=`+(WIDTH-2)+`;
const int steps=`+SEGMENTS+`;

// Explicit bilinear sampling allows the same floating point table to run
// on devices without OES_texture_float_linear.
vec4 path(float b,float phi){
  float d=b/bc-1.;
  vec2 q=vec2(mid*(1.+sign(d)*pow(abs(d)*(d<0.?1.:.4),1./3.)),float(steps)*phi/pi);
  q=clamp(q,vec2(0.),vec2(float(edge+1),float(steps)));
  ivec2 p=min(ivec2(q),ivec2(edge,steps-1));
  vec2 w=q-vec2(p);
  vec4 a=texelFetch(orbits,p,0);
  vec4 h=texelFetchOffset(orbits,p,0,ivec2(1,0));
  vec4 v=texelFetchOffset(orbits,p,0,ivec2(0,1));
  vec4 hv=texelFetchOffset(orbits,p,0,ivec2(1,1));
  return mix(mix(a,h,w.x),mix(v,hv,w.x),w.y);
}

float noise(vec2 x) {
  return textureLod(plasma,x/256.,0.).r;
}
vec3 background(vec3 p) {
  // A synthetic celestial sphere. Stars lens with the same outgoing
  // direction used for the diffuse light.
  float a=atan(p.x,p.z)+yaw;
  float l=asin(clamp(p.y,-1.,1.));
  vec2 t=vec2(a,l)/vec2(tau,pi)+.5;
  float m=l-.55*sin(a+.56);
  vec2 field=vec2(a*8.,m*17.);
  float grain=.48*noise(field)+.30*noise(field*2.6)+.15*noise(field*6.5)+.07*noise(field*21.);
  float haze=exp(-8.*abs(m+.13*grain))*grain*grain;
  vec3 sky=vec3(.007,.015,.037)+vec3(.048,.069,.115)*grain*grain;
  sky+=mix(vec3(.12,.25,.42),vec3(.45,.24,.22),smoothstep(.42,.91,grain))*haze;
  sky+=textureLod(stars,t,0.).rgb*1.03;
  return sky;
}

vec3 emission(float u,float angle,float xCos) {
  float r=1./u;
  float omega=sqrt(.5*u*u*u);
  float g=sqrt(1.-1.5*u)/(1.+xCos*omega);
  if(disk==1)g=1.;
  if(shift) {
    vec3 warm=vec3(1.,.17,.055),neutral=vec3(.95,.94,.75),blue=vec3(.14,.75,1.);
    return mix(mix(warm,neutral,smoothstep(.50,1.,g)),blue,smoothstep(1.,1.42,g))*.83;
  }
  // A periodic polar texture of orbiting gas. Integer angular periods
  // guarantee continuity across the seam. Differential rotation winds it.
  float a=(angle+yaw-omega*time)/tau;
  float j=log(r);
  vec2 z=vec2(a*256.+j*162.,j*31.);
  float base=noise(vec2(cos(tau*a),sin(tau*a))*3.7+j*4.);
  float curl=noise(z*vec2(1.,.35));
  z.y+=.80*base+.15*curl;
  float field=.39*base+.16*curl+.23*noise(z)+.13*noise(z*vec2(2.,4.))+.09*noise(z*vec2(4.,12.));
  float veins=noise(vec2(7.*j,130.*j+3.*base+.2*curl));
  float turbulent=exp(4.6*(field-.5)+1.8*(veins-.5));
  float limb=smoothstep(3.,3.35,r)*(1.-smoothstep(10.,15.,r));
  float power=limb*pow(3.6*u,3.)*turbulent*exposure;
  // A display palette. A factor of g^4 applies the bolometric transfer
  // to our chosen emissivity. This is not spectroscopic colorimetry.
  float light=power*g*g*g*g;
  float colour=pow(3.4*u,.72)*g+.04*field;
  vec3 baseTint=mix(vec3(1.45,.18,.032),vec3(1.55,.66,.21),smoothstep(.18,.91,colour));
  vec3 tint=mix(baseTint,vec3(.93,1.13,1.41),smoothstep(.90,1.58,colour));
  return tint*light;
}

void main() {
  vec2 q=(uv-.5)*extent;
  float b=max(.0001,length(q));
  vec2 normal=q/b;
  float sa=sin(tilt),ca=cos(tilt);
  float phi=.5*pi+atan(normal.y*ca/sa);
  vec4 orbit=path(b,phi);
  vec3 observer=vec3(0.,sa,ca),v=vec3(normal.x,normal.y*ca,-normal.y*sa);
  vec3 light=vec3(0.);
  if(b>bc){
    vec3 ray=cos(orbit.w)*observer+sin(orbit.w)*v;
    light=background(ray);
  }
  if(disk!=0) {
    vec3 hit=cos(phi)*observer+sin(phi)*v;
    float az=atan(hit.x,abs(hit.z)<.00001?.00001:hit.z);
    for(int i=2;i>=0;--i) {
      float u=orbit[i];
      if(u>1./15.&&u<=1./3.){
        float a=az+(i==1?pi:0.);
        vec3 gas=emission(u,a,q.x*ca);
        float edgeFade=smoothstep(3.,3.12,1./u)*(1.-smoothstep(14.,15.,1./u));
        light=mix(light,gas,edgeFade*.96);
      }
    }
  }
  // Preserve some dynamic range on devices with only RGBA8 targets.
  pixel=vec4(sqrt(clamp(light/3.,0.,1.)),1.);
}`;

const post=`#version 300 es
precision highp float;
uniform sampler2D frame;
uniform float topLevel;
uniform bool shift;
in vec2 uv;
out vec4 pixel;
vec3 get(vec2 p,float lod){
  vec3 s=textureLod(frame,p,min(lod,topLevel)).rgb;
  return 3.*s*s;
}
void main(){
  vec3 scene=get(uv,0.);
  vec3 halo=get(uv,2.2)*.28+get(uv,4.5)*.47+get(uv,6.5)*.78;
  vec3 bloom=scene+(shift?.09:1.)*halo;
  vec3 color=1.-exp(-bloom*1.78);
  float vignette=smoothstep(.10,.77,length(uv-.5));
  color*=1.-.32*vignette;
  color=pow(max(color,vec3(0.)),vec3(.80));
  pixel=vec4(color,1.);
}`;

function program(gl,fs) {
  const p=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fs]]) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(p,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const names={};
  for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
    const name=gl.getActiveUniform(p,i).name;
    names[name]=gl.getUniformLocation(p,name);
  }
  return {p,u:names};
}

function makeCameraGPU(canvas,gl,table) {
  const main=program(gl,fragment),pass=program(gl,post);
  const fb=gl.createFramebuffer(),textures=[];
  let seed,w=0,h=0;
  function upload(unit,a,b,format,src,wrap=true) {
    const texture=textures[unit]??(textures[unit]=gl.createTexture());
    gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,texture);
    const float=format===gl.RGBA32F;
    const filter=float?gl.NEAREST:gl.LINEAR;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,unit===3?gl.LINEAR_MIPMAP_LINEAR:filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,unit===2?gl.REPEAT:gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,format,a,b,0,format===gl.R8?gl.RED:gl.RGBA,
      float?gl.FLOAT:gl.UNSIGNED_BYTE,src);
  }
  upload(0,WIDTH,SEGMENTS+1,gl.RGBA32F,table,false);
  return {
    image(opts,t,tex,dpr) {
      if(gl.isContextLost())return null;
      const {tilt,yaw,unit,shift,exposure,emission}=opts;
      const scale=Math.min(dpr,2,Math.sqrt(1480000/(opts.w*opts.h)));
      const a=Math.round(opts.w*scale),b=Math.round(opts.h*scale);
      if(seed!==tex.seed){
        seed=tex.seed;
        upload(1,SKY_W,SKY_H,gl.RGBA8,tex.sky);
        upload(2,NOISE,NOISE,gl.R8,tex.noise);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
      if(a!==w||b!==h){
        w=canvas.width=a;h=canvas.height=b;
        upload(3,a,b,gl.RGBA8,null,false);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,textures[3],0);
        if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)return null;
      }
      gl.viewport(0,0,w,h);
      gl.useProgram(main.p);
      const u=main.u;
      gl.uniform2f(u.extent,opts.w/unit,opts.h/unit);
      gl.uniform1f(u.tilt,tilt);gl.uniform1f(u.yaw,yaw);
      gl.uniform1f(u.time,t);gl.uniform1f(u.exposure,exposure);
      gl.uniform1i(u.shift,+shift);gl.uniform1i(u.disk,emission==='sky'?0:emission==='even'?1:2);
      gl.uniform1i(u.orbits,0);gl.uniform1i(u.stars,1);gl.uniform1i(u.plasma,2);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,textures[3]);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(pass.p);gl.uniform1i(pass.u.frame,3);
      gl.uniform1f(pass.u.topLevel,Math.floor(Math.log2(Math.max(w,h))));
      gl.uniform1i(pass.u.shift,+shift);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return canvas;
    },
    destroy() {
      gl.deleteProgram(main.p);gl.deleteProgram(pass.p);
      gl.deleteFramebuffer(fb);
      for(const t of textures)gl.deleteTexture(t);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}

// Reduced-detail Canvas renderer. Keep the same outgoing directions, orbits,
// intersection order and redshift. Only the material and blur are simplified.
function paintCameraCPU(table) {
  const frame=layer(1,1),c=frame.getContext('2d');
  const softened=layer(1,1),soft=softened.getContext('2d');
  let geometry='',pixels,gas,used,age;
  function trace(opts,tex,w,h) {
    const {tilt,yaw,unit,shift,emission,exposure}=opts;
    const sa=Math.sin(tilt),ca=Math.cos(tilt);
    pixels=c.createImageData(w,h);
    const rgb=pixels.data;
    const orbit=[];
    gas=new Float32Array(w*h*9);
    used=0;
    for(let iy=0;iy<h;iy++)for(let ix=0;ix<w;ix++){
      const x=((ix+.5)/w-.5)*opts.w/unit,y=(.5-(iy+.5)/h)*opts.h/unit;
      const b=Math.max(1e-6,Math.sqrt(x*x+y*y));
      const index=(iy*w+ix)*4;
      rgb[index+3]=255;
      const phi=Math.atan2(sa,-ca*y/b);
      orbitSample(table,b,phi,orbit);
      let j=0;
      while(j<3&&!(orbit[j]>1/15&&orbit[j]<=1/3))j++;
      if(j<3&&emission!=='sky'){
        const u=orbit[j],r=1/u;
        const omega=Math.sqrt(.5*u*u*u);
        const g=emission==='even'?1:Math.sqrt(1-1.5*u)/(1+x*ca*omega);
        if(shift) {
          const red=smooth((g-.5)/.5),blue=smooth((g-1)/.42);
          rgb[index]=242-195*blue;
          rgb[index+1]=mix(66+167*red,210,blue);
          rgb[index+2]=mix(32+160*red,255,blue);
          continue;
        }
        const sp=Math.sin(phi);
        const a=(Math.atan2(x/b*sp,ca*Math.cos(phi)-sa*y/b*sp)+(j===1?Math.PI:0)+yaw)/tau;
        const power=smooth((r-3)/.35)*(1-smooth((r-10)/5))*(3.6*u)**3*exposure*g**4;
        const hue=(3.4*u)**.72*g,blue=smooth((hue-.9)/.68),warm=smooth((hue-.18)/.73);
        gas[used++]=index;
        gas[used++]=a*256;
        gas[used++]=Math.log(r);
        gas[used++]=omega*256/tau;
        gas[used++]=power*1.78;
        gas[used++]=mix(1.45,.93,blue);
        gas[used++]=mix(.18+.48*warm,1.13,blue);
        gas[used++]=mix(.032+.18*warm,1.41,blue);
        gas[used++]=.6+.8*(tex.noise[Math.floor(91*Math.log(r))&255]/255);
      }else if(b>critical){
        const sp=Math.sin(orbit[3]),cp=Math.cos(orbit[3]);
        const a=Math.atan2(x/b*sp,ca*cp-sa*y/b*sp)+yaw;
        const l=Math.asin(clamp(sa*cp+ca*y/b*sp,-1,1));
        const col=Math.floor(SKY_W*(a/tau+.5))&(SKY_W-1);
        const row=clamp(Math.floor(SKY_H*(.5+l/Math.PI)),0,SKY_H-1);
        const i=4*(row*SKY_W+col);
        const field=Math.exp(-8*Math.abs(l-.55*Math.sin(a+.56)))*
          (.22+tex.noise[((row>>2)&255)*256+((col>>2)&255)]/255);
        rgb[index]=5+22*field+tex.sky[i]*1.36;
        rgb[index+1]=10+37*field+tex.sky[i+1]*1.36;
        rgb[index+2]=21+51*field+tex.sky[i+2]*1.36;
      }
    }
  }
  function paint(t,noise){
    const rgb=pixels.data;
    const value=(x,y)=>{
      const i=Math.floor(x),j=Math.floor(y),a=(j&255)*256,b=((j+1)&255)*256;
      return mix(mix(noise[a+(i&255)],noise[a+((i+1)&255)],x-i),
        mix(noise[b+(i&255)],noise[b+((i+1)&255)],x-i),y-j)/255;
    };
    for(let n=0;n<used;n+=9) {
      const i=gas[n],r=gas[n+2],x=gas[n+1]-t*gas[n+3]+r*162;
      const curl=value(x,r*13);
      const f=.46*curl+.37*value(x,r*34+curl)+.17*value(2*x,r*109);
      const veins=value(7*r,r*130+curl*.45);
      const power=gas[n+4]*Math.exp(3.0*(f-.5)+1.7*(veins-.5))*gas[n+8];
      for(let k=0;k<3;k++)rgb[i+k]=255*(1-Math.exp(-power*gas[n+5+k]))**.8;
    }
  }
  return {
    image(opts,time,tex,dpr) {
      const {tilt,yaw,unit,exposure,emission,shift}=opts;
      const scale=Math.min(dpr,1.4,Math.sqrt(360000/(opts.w*opts.h)));
      const w=Math.round(opts.w*scale),h=Math.round(opts.h*scale);
      const key=[tex.seed,w,h,tilt,yaw,unit,exposure,emission,shift].join();
      if(geometry!==key){
        geometry=key;age=null;
        frame.width=softened.width=w;
        frame.height=softened.height=h;
        trace(opts,tex,w,h);
      }
      if(age!==time){
        age=time;
        paint(time,tex.noise);
        c.putImageData(pixels,0,0);
        soft.drawImage(frame,0,0);
        if(!shift&&emission!=='sky'){
          soft.save();soft.globalCompositeOperation='screen';
          for(const [radius,alpha] of [[4,.18],[20,.25]]){
            soft.globalAlpha=alpha;soft.filter='blur('+radius+'px)';
            soft.drawImage(frame,0,0);
          }
          soft.restore();
        }
      }
      return softened;
    }
  };
}

export function cameraView() {
  const canvas=layer(1,1);
  const table=transferTable();
  let gpu,cpu,texture;
  try {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
    if(gl)gpu=makeCameraGPU(canvas,gl,table);
  } catch(error) {
    console.warn('Canvas ray tracing enabled',error.message);
  }
  return {
    render(c,opts,time,seed,dpr=1) {
      if(texture?.seed!==seed)texture=makeTextures(seed);
      const image=gpu?.image(opts,time,texture,dpr)??(cpu??=paintCameraCPU(table)).image(opts,time,texture,dpr);
      c.drawImage(image,0,0,opts.w,opts.h);
    },
    destroy() {gpu?.destroy();}
  };
}
