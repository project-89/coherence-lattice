// A height map of sine phase, with one GPU point per clock, including all
// 589,824 sites at maximum extent. Camera motion never changes the field.
const vertex=`#version 300 es
precision highp float;
uniform sampler2D field;
uniform vec2 grid;
uniform vec2 screen;
uniform vec2 spin;
uniform vec2 tilt;
uniform float zoom;
uniform float scale;
uniform float bright;
uniform float selected;
out vec3 dye;
out float focus;
out float mark;
void main(){
  int i=gl_VertexID, w=int(grid.x);
  ivec2 a=ivec2(i%w,i/w);
  vec4 site=texelFetch(field,a,0);
  vec2 uv=(vec2(a)+.5)/grid-.5;
  float along=dot(uv,spin);
  float back=dot(uv,vec2(-spin.y,spin.x));
  float lift=.062*site.y;
  float depth=back*tilt.y+lift*tilt.x;
  float magnification=scale/(1.-depth*.46);
  vec2 p=vec2(along,lift*tilt.y-back*tilt.x)*magnification;
  gl_Position=vec4(2.*p/screen,0.,1.);
  float spacing=magnification/grid.x;
  focus=clamp(.58+depth*.79,.22,1.);
  float fire=smoothstep(.1,1.,site.y);
  vec3 cold=mix(vec3(.034,.104,.27),vec3(.068,.69,.75),.5+.5*site.x);
  vec3 warm=mix(vec3(.96,.36,.12),vec3(1.,.92,.57),.5+.5*site.x);
  dye=mix(cold,warm,fire)*(.51+.45*fire+.21*site.x);
  // Density at far zoom must not wash out clusters into a white plane.
  mark=step(abs(selected-float(i)),.2);
  float r=clamp(spacing*1.56,1.55,13.);
  float power=min(1.,(spacing/1.7)*(spacing/1.7));
  dye*=mix(.38,1.,focus)*power;
  if(bright>.5) {
    gl_PointSize=clamp(r*(3.1+1.5*fire),3.,68.);
    dye*=.083;
  } else {
    gl_PointSize=max(r,mark*14.);
  }
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 dye;
in float focus;
in float mark;
uniform float bright;
out vec4 frag;
void main(){
  vec2 p=gl_PointCoord-.5;
  float d=dot(p,p);
  float body=exp(-17.*d);
  float halo=exp(-12.*d)*.52;
  vec3 light=dye*(bright>.5?halo:body*1.64);
  if(mark>.5 && bright<.5) light+=vec3(1.,.91,.66)*exp(-92.*d);
  frag=vec4(light,1.);
}`;
function camera(info){
  const yaw=info.yaw+.31, pitch=Math.max(.12,Math.min(1.54,.51-info.pitch*.7));
  return {
    spin:[Math.cos(yaw),Math.sin(yaw)],tilt:[Math.sin(pitch),Math.cos(pitch)],
    scale:Math.min(info.height*1.37,info.width*1.025)*info.zoom
  };
}

export function sea(gl) {
  let program;
  function init(){
    program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const s=gl.createShader(type);
      gl.shaderSource(s,code);
      gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
      gl.deleteShader(s);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  }
  init();
  gl.canvas.addEventListener('webglcontextrestored',init);
  return {
    draw({f,selected},info) {
      if(gl.isContextLost()) return;
      const {spin,tilt,scale}=camera(info);
      gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      const loc=name=>gl.getUniformLocation(program,name);
      gl.uniform1i(loc('field'),0);
      gl.uniform2f(loc('grid'),f.w,f.h);
      gl.uniform2f(loc('screen'),info.width,info.height);
      gl.uniform2fv(loc('spin'),spin);
      gl.uniform2fv(loc('tilt'),tilt);
      gl.uniform1f(loc('selected'),selected);
      gl.uniform1f(loc('scale'),scale);
      for(const pass of [1,0]){
        gl.uniform1f(loc('bright'),pass);
        gl.drawArrays(gl.POINTS,0,f.count);
      }
      gl.disable(gl.BLEND);
    },
    // The inverse of a folded sheet can be multivalued. Select the closest
    // projected clock tip to the pointer, with depth as tie breaker.
    pick({f},x,y,info) {
      const {spin,tilt,scale}=camera(info);
      const u=(x-.5)*info.width, v=(.5-y)*info.height;
      let best=Infinity, chosen=null;
      for(let i=0;i<f.count;i++){
        const a=(i%f.w+.5)/f.w-.5,b=(Math.floor(i/f.w)+.5)/f.h-.5;
        const back=b*spin[0]-a*spin[1], lift=.062*Math.sin(f.phase[i]);
        const depth=back*tilt[1]+lift*tilt[0], mag=scale/(1-depth*.46);
        const d=((a*spin[0]+b*spin[1])*mag-u)**2+((lift*tilt[1]-back*tilt[0])*mag-v)**2-depth*.05;
        if (d<best) {chosen={x:a+.5,y:b+.5};best=d;}
      }
      return best<Math.max(18,scale/f.w)**2?chosen:null;
    },
    destroy(){
      gl.canvas.removeEventListener('webglcontextrestored',init);
      gl.deleteProgram(program);
    }
  };
}
