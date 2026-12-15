// One full-screen triangle, uniforms, and (optionally) a floating point data
// texture. No dynamics live here. A context loss must never cost a trial.
export const prelude = `#version 300 es
precision highp float;
precision highp int;
out vec4 frag;
uniform vec2 screen;
uniform float dpr;
const float pi=3.14159265359, tau=2.*pi;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float line(float d,float w){return 1.-smoothstep(w-.65,w+.65,abs(d));}
float glow(float d,float w){return w*w/(w*w+d*d);}
vec2 dir(float a){return vec2(cos(a),sin(a));}
float hash(vec2 p){
  vec3 t=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  t+=dot(t,t.yzx+33.33);
  return fract((t.x+t.y)*t.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float stars(vec2 p,float cell) {
  vec2 q=floor(p/cell);
  vec2 r=fract(p/cell)-.15-.7*vec2(hash(q),hash(q-3.1));
  return glow(length(r)*cell,.48)*pow(hash(q+12.5),4.);
}
vec3 sky(vec2 p){
  float f=hash(p*88.91);
  return vec3(.009,.022,.048)+(.012*f-.006)+
    vec3(.53,.75,1.)*(.85*stars(p,23.)+.27*stars(p,11.5));
}
`;

export function pixels(canvas, {width,height,dpr}, max = 2600000) {
  const scale=Math.min(dpr,Math.sqrt(max/Math.max(width*height,1)));
  const w=Math.max(1,Math.round(width*scale)), h=Math.max(1,Math.round(height*scale));
  if (canvas.width!==w || canvas.height!==h) {
    canvas.width=w;
    canvas.height=h;
  }
  return scale;
}

export function shader(canvas, source, fallback) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,
    preserveDrawingBuffer:true,powerPreference:'low-power'});
  if (!gl) return fallback(canvas);
  let program, locations, textures;
  function compile(type,src) {
    const s=gl.createShader(type);
    gl.shaderSource(s,src);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
    gl.deleteShader(s);
  }
  function init() {
    program=gl.createProgram();
    compile(gl.VERTEX_SHADER,`#version 300 es
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`);
    compile(gl.FRAGMENT_SHADER,prelude+source);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    locations=new Map();
    textures=[];
  }
  init();
  const lost=e=>e.preventDefault();
  canvas.addEventListener('webglcontextlost',lost);
  canvas.addEventListener('webglcontextrestored',init);
  function uniform(name) {
    if (!locations.has(name)) locations.set(name,gl.getUniformLocation(program,name));
    return locations.get(name);
  }
  return {
    gl,
    paint(info, uniforms, grids = []) {
      if (gl.isContextLost()) return;
      gl.useProgram(program);
      gl.disable(gl.BLEND);
      const ratio=pixels(canvas,info);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(uniform('screen'),canvas.width,canvas.height);
      gl.uniform1f(uniform('dpr'),ratio);
      for(const [key,value] of Object.entries(uniforms)){
        const loc=uniform(key);
        if (typeof value==='number') gl.uniform1f(loc,value);
        else gl['uniform'+value.length+'fv'](loc,value);
      }
      grids.forEach(({name,data,w,h,depth},index) => {
        let t=textures[index];
        const target=depth?gl.TEXTURE_3D:gl.TEXTURE_2D;
        if (!t) {
          t=textures[index]={obj:gl.createTexture()};
          gl.activeTexture(gl.TEXTURE0+index);
          gl.bindTexture(target,t.obj);
          for(const key of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])
            gl.texParameteri(target,key,depth?gl.LINEAR:gl.NEAREST);
          for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,...(depth?[gl.TEXTURE_WRAP_R]:[])])
            gl.texParameteri(target,key,gl.CLAMP_TO_EDGE);
          gl.uniform1i(uniform(name),index);
        }
        gl.activeTexture(gl.TEXTURE0+index);
        gl.bindTexture(target,t.obj);
        // Static observation volumes have an immutable, signed scalar field
        // per frame. Camera motion can reuse the resident trilinear texture.
        if(depth) {
          if(t.data!==data) gl.texImage3D(target,0,gl.R16F,w,h,depth,0,gl.RED,gl.FLOAT,data);
          t.data=data;
          return;
        }
        if(t.w!==w || t.h!==h) {
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,data);
          t.w=w; t.h=h;
        } else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.FLOAT,data);
      });
      gl.drawArrays(gl.TRIANGLES,0,3);
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',init);
      for(const t of textures) gl.deleteTexture(t.obj);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  };
}
