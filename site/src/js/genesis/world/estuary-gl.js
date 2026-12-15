// The water uses both components of the original sheet. Interpolate on the
// circle so crossing ±π never leaves a seam. Sky, short wavelets and lens
// effects are illustration. They never send anything back to the model.
import {shader} from '../gl.js';

const source=String.raw`
uniform sampler2D tide, garden;
uniform float age, cue, surface, horizon, bank, clockY, contact, attached;
uniform vec2 splash, soil;

vec2 phase(vec2 st){
  vec2 n=vec2(textureSize(tide,0));
  vec2 uv=clamp(st*n-.5,vec2(0.),n-1.);
  ivec2 a=ivec2(uv), b=min(a+1,ivec2(n)-1);
  vec2 f=fract(uv);
  return mix(mix(texelFetch(tide,a,0).xy,texelFetch(tide,ivec2(b.x,a.y),0).xy,f.x),
             mix(texelFetch(tide,ivec2(a.x,b.y),0).xy,texelFetch(tide,b,0).xy,f.x),f.y);
}
float mist(vec2 p){
  float f=.54*noise(p);
  p=mat2(1.69,1.19,-1.19,1.69)*p;
  f+=.28*noise(p);
  p=mat2(1.89,-.91,.91,1.89)*p;
  return f+.13*noise(p)+.055*noise(p*2.2);
}
const vec3 honey=vec3(1.,.58,.20), lagoon=vec3(.18,.89,.95);
const vec3 rose=vec3(1.,.295,.19), iris=vec3(.54,.41,1.);
float bell(float x){return exp(-x*x);}

// Distant ridgelines recede into a backlit curtain of mist.
vec3 twilight(vec2 uv,vec2 p,float t){
  float x=uv.x-.5, y=horizon-uv.y;
  float cloud=mist(vec2(x*5.-t*.026,y*13.)+vec2(15.6,9.));
  float clear=sat(cloud*.97+.4);
  float gold=max(0.,cue), rain=max(0.,-cue);
  vec3 lum=mix(vec3(.264,.438,.60),vec3(.174,.435,.83),rain);
  lum=mix(lum,vec3(.99,.5,.24),gold*.8);
  float fog=exp(-max(0.,y)*(4.3+4.8*abs(x)))*clear;
  vec3 l=vec3(.009,.025,.061)+vec3(.015,.051,.126)*clear;
  l+=lum*fog*(.47+.39*bell(4.4*x));
  l+=vec3(.034,.126,.142)*bell((y-.18+x*.16)*9.)*cloud;
  l+=lum*.19*smoothstep(.34,.82,cloud)*bell((y-.21)*7.);
  float a=atan(x*screen.x/screen.y,uv.y-.11);
  float ray=pow(.53+.47*noise(vec2(a*31.,1.5)),7.);
  l+=honey*gold*ray*.23*bell(x*4.)*smoothstep(.0,.19,y);
  float spark=(.37+.63*sq(sin(t*1.65+hash(floor(p/21.))*26.)))*stars(p,21.);
  l+=vec3(.64,.84,1.)*smoothstep(.04,.23,y)*(spark*1.85+.4*stars(p,10.));
  for(int i=0;i<3;i++){
    float j=float(i), seed=9.+j*3.1;
    float d=mist(vec2(x*(6.+j*3.),seed));
    float shore=(.024+.36*pow(abs(x)*2.,1.76))*(1.-j*.31)*(.35+d);
    float forest=x*(264.-j*52.)+.71*j;
    float height=hash(vec2(floor(forest),j));
    float crown=sat(1.-abs(fract(forest)-.5)*2.2);
    shore+=j*height*crown*(.004+.034*abs(x))*(.78+.22*sin(y*431.));
    vec3 pigment=mix(vec3(.009,.028,.055),vec3(.041,.144,.19),.89-.4*j);
    pigment+=lum*exp(-23.*y)*.22;
    l=mix(l,pigment,smoothstep(-.001,.001,shore-y));
  }
  return l+lum*.24*bell(y*47.)*(.37+.63*bell(x*3.));
}

// A contact ring becomes a flattened ellipse on the water plane.
float wake(vec2 d,float t,float force,float impact,float warp){
  float r=length(vec2(d.x,d.y*6.7));
  float ripple=abs(fract(26.*r-t*.39+warp*.035)-.5);
  float edge=bell(ripple*18.)+.17*bell(ripple*5.);
  float base=edge*force*smoothstep(.01,.057,r)*exp(-9.5*r);
  if(impact>0.){
    float u=impact*.012-r;
    base+=(bell(173.*u)+.35*bell(38.*u))*exp(-impact*.105);
  }
  return base;
}
vec3 mirror(vec2 uv,float level,float rough,float chop){
  float below=uv.y-level;
  if(below<-.012)return vec3(0.);
  vec2 st=vec2(uv.x,level-below*1.11);
  st+=vec2((.025+.28*below)*rough,(.016+.18*below)*rough+.024*(chop-.5));
  float lod=log2(max(1.,screen.x*(.00057+.005*below)));
  vec3 reflection=textureLod(garden,st,lod).rgb;
  vec3 haze=textureLod(garden,st,lod+3.).rgb;
  return (reflection*.88+haze*.31)*smoothstep(-.012,.01,below)*exp(-below*4.1);
}
vec3 water(vec2 uv,float t){
  float z=(uv.y-horizon)/(1.-horizon), x=uv.x-.5;
  float v=z/(.34+.66*z);
  vec2 q=vec2(x*(1.6-.6*z),v);
  vec2 wheel=phase(vec2(.5+x*(.74+.26*z),v));
  float wave=.5+.5*wheel.y;
  vec2 warp=wheel*.55+vec2(noise(q*vec2(11.,23.)+t*.12),0.);
  vec2 tex=q*vec2(19.,119.)+warp;
  float swell=noise(tex*.39+vec2(.05,-.22)*t);
  float chop=noise(tex+3.*swell-vec2(t*.1,t*.46));
  float fine=noise(tex*2.6+chop+vec2(t*.23,-t*.55));
  float rough=(.49*swell+.33*chop+.18*fine)-.5;
  float spec=smoothstep(.37,.82,chop*.76+fine*.24+.12*wheel.y);
  float tip=pow(spec,4.)*smoothstep(.11,.96,fine);
  float far=exp(-z*5.);
  vec3 light=mix(vec3(.003,.018,.038),vec3(.017,.108,.157),wave);
  light+=vec3(.026,.12,.16)*sat(.48+.52*wheel.x)*(.22+.78*spec);
  light*=.62+.69*swell+.52*rough;
  light+=lagoon*(.03+.46*tip)*(.22+.78*wave)*(.35+.65*bell(x*2.2));
  vec3 skyLight=mix(vec3(.30,.58,.79),honey,.74*max(0.,cue));
  light+=skyLight*(.07+.26*spec+.48*tip)*far*(.26+.74*bell(x*3.9));
  light+=skyLight*(.04+.10*spec+tip*.56)*bell(x/(.022+.081*z+.11*abs(rough)));
  light+=vec3(.058,.23,.2)*bell((wave-.855)*26.)*spec;
  light=mix(light,skyLight*(.20+.31*bell(x*3.4)),exp(-z*51.));
  if(cue<-.5){
    vec2 rain=uv*vec2(11.,21.);
    vec2 cell=floor(rain);
    float drop=fract(t*2.45+hash(cell));
    vec2 centre=.5+.51*(vec2(hash(cell.yx),hash(cell+9.4))-.5);
    float radius=length((fract(rain)-centre)*vec2(1.,2.31));
    float ripple=bell((radius-drop*.27)*54.)*sin(pi*drop);
    light+=lagoon*.52*sat(.32+rough)*ripple;
  }
  // Two banks and a floating listener all meet one reflective surface.
  vec2 d=vec2(uv.x,uv.y-surface);
  d.y+=rough*.008;
  d.x-=.5;
  float spread=.5-bank;
  vec2 shore=vec2(abs(d.x)-spread,d.y);
  float onLeft=step(d.x,0.);
  float wet=mix(soil.y,soil.x,onLeft);
  vec3 bloom=mix(iris,rose,onLeft);
  float impact=mix(splash.y,splash.x,onLeft);
  light+=attached*bloom*bell(shore.x*9.)*bell(shore.y*10.)*(.25+.75*wet)*(.08+.25*spec);
  float foam=wake(shore,t,.64+.6*wet,impact,fine);
  foam+=wake(d+vec2(0.,surface-contact),t,1.21,0.,fine);
  light+=attached*lagoon*(.35+.86*spec)*foam;
  if(attached>.5){
    vec3 mirrorLight=mirror(uv,surface,rough,chop);
    if(contact<surface&&abs(x)<.23)
      mirrorLight=mix(mirror(uv,contact,rough,chop),mirrorLight,smoothstep(.08,.23,abs(x)));
    light+=mirrorLight*vec3(.89,.94,1.)*(.44+.72*spec+tip*.52);
  }
  return light;
}
void main(){
  vec2 uv=gl_FragCoord.xy/screen; uv.y=1.-uv.y;
  vec2 p=uv*screen/dpr;
  float t=age/30.;
  vec3 c=uv.y<horizon?twilight(uv,p,t):water(uv,t);
  if(attached>.5){
    vec4 art=textureLod(garden,uv,0.);
    float lod=log2(max(1.,min(screen.x,screen.y)*.009));
    vec3 nearGlow=textureLod(garden,uv,lod).rgb;
    vec3 bloom=textureLod(garden,uv,lod+2.5).rgb;
    c=art.rgb+(1.-art.a)*c;
    c+=(.30*nearGlow*nearGlow+.26*bloom)*max(vec3(0.),1.12-c);
    c+=lagoon*.07*bell(length((uv-vec2(.5,clockY))*vec2(6.,4.)));
  }
  float vignette=smoothstep(.38,.69,length((uv-.5)*vec2(1.,1.12)));
  c*=1.-.52*vignette;
  c+=(hash(gl_FragCoord.xy)-.5)*.013;
  frag=vec4(c,1.);
}`;

export function estuaryLight(canvas) {
  const stage=shader(canvas,source,()=>null);
  if(!stage)return null;
  const {gl}=stage;
  let layer,data,w0,h0;
  // The vector artwork is premultiplied so transparent edges can reflect
  // and scatter light. Keep unit 0 reserved for the ordinary field texture.
  function init(){
    layer=gl.createTexture();
    w0=h0=0;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,layer);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(gl.getParameter(gl.CURRENT_PROGRAM),'garden'),1);
  }
  init();
  canvas.addEventListener('webglcontextrestored',init);
  return {
    draw(f,info,art,u){
      if(gl.isContextLost())return;
      const {w,h,phase}=f;
      if(!data||data.length!==4*w*h)data=new Float32Array(4*w*h);
      for(let i=0;i<w*h;i++){
        data[4*i]=Math.cos(phase[i]);
        data[4*i+1]=Math.sin(phase[i]);
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D,layer);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      if(w0!==art.width||h0!==art.height){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
        w0=art.width;h0=art.height;
      }else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,art);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.generateMipmap(gl.TEXTURE_2D);
      stage.paint(info,u,[{name:'tide',w,h,data}]);
    },
    destroy(){
      canvas.removeEventListener('webglcontextrestored',init);
      gl.deleteTexture(layer);
      stage.destroy();
    }
  };
}
