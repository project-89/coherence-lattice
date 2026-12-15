import {shader} from '../gl.js';
import {surface} from '../matter/art.js';

// All three s contractions are evaluated at each sample of the orthographic
// viewing ray. P is the current spin-summed AO density matrix. No interpolation
// between nuclear geometries, reference pictures or learned fields is used.
const source=String.raw`
uniform vec3 a,b,c,coeff,exponent,diag,mixed;
uniform float unit,level,stride;
const float reach=3.55, core=.128;
const vec3 key=vec3(-.525,.670,.522);
const vec3 halfLight=vec3(-.301,.382,.874);
const vec3 amber=vec3(1.,.53,.12), mint=vec3(.15,.99,.79), pearl=vec3(.79,.91,1.);

vec3 product(vec3 f) { return diag*f+mixed*f.yzx+mixed.zxy*f.zxy; }
vec3 densityNormal(vec3 p) {
  vec3 x=p-a,y=p-b,z=p-c;
  vec3 d=vec3(dot(x,x),dot(y,y),dot(z,z));
  vec3 j=coeff.x*exp(-exponent.x*d);
  vec3 k=coeff.y*exp(-exponent.y*d);
  vec3 l=coeff.z*exp(-exponent.z*d);
  vec3 f=product(j+k+l)*(exponent.x*j+exponent.y*k+exponent.z*l);
  vec3 n=x*f.x+y*f.y+z*f.z;
  return n/max(length(n),.000001);
}

vec3 nucleus(vec3 n,vec3 color) {
  float bright=sat(dot(key,n)), rim=sq(1.-sat(n.z));
  float highlight=pow(sat(dot(halfLight,n)),34.);
  float side=pow(sat(dot(n,vec3(.554,-.824,.1))),5.);
  return color*(.07+bright*1.86+rim*.76+side*1.23)+vec3(3.3*highlight+rim*.36);
}

void main() {
  vec2 p=(gl_FragCoord.xy-.5*screen)/(dpr*unit);
  float grain=hash(gl_FragCoord.xy);
  vec3 background=vec3(.009,.026,.057)+vec3(.016,.017,.041)*exp(-.077*dot(p,p));
  vec3 depth=vec3(a.z,b.z,c.z);
  vec3 endColor=background;
  float near=-20.,far=20.,hit=-20.;
  vec3 transverse;
  for(int i=0;i<3;i++) {
    vec3 centre=i==0?a:(i==1?b:c);
    vec2 offset=p-centre.xy;
    float d=dot(offset,offset);
    transverse[i]=d;
    if(d<reach*reach) {
      float halfWidth=sqrt(reach*reach-d);
      near=max(near,centre.z+halfWidth);
      far=min(far,centre.z-halfWidth);
    }
    if(d<core*core) {
      float t=centre.z+sqrt(core*core-d);
      if(t>hit) {
        hit=t;
        endColor=nucleus(vec3(offset,t-centre.z)/core,i==0?amber:(i==1?pearl:mint));
      }
    }
  }
  far=max(far,hit);
  vec3 light=vec3(0.);
  float transmission=1.;
  if(near>far){
    float count=min(144.,ceil((near-far)/stride));
    float ds=(near-far)/count;
    float t=near-(.26+.48*grain)*ds;
    float previous=0.,peak=0.;
    vec3 w0=coeff.x*exp(-exponent.x*transverse);
    vec3 w1=coeff.y*exp(-exponent.y*transverse);
    vec3 w2=coeff.z*exp(-exponent.z*transverse);
    for(int j=0;j<144;j++) {
      if(float(j)>=count) break;
      vec3 z=(t-depth)*(t-depth);
      vec3 f=w0*exp(-exponent.x*z)+w1*exp(-exponent.y*z)+w2*exp(-exponent.z*z);
      float rho=max(dot(f,product(f)),0.);
      float excess=rho-dot(f,f);
      peak=max(peak,rho);
      if((previous<level)!=(rho<level)){
        vec3 n=densityNormal(vec3(p,t+ds*(rho-level)/(rho-previous)));
        vec3 mirror=reflect(vec3(0.,0.,-1.),n);
        float edge=sq(1.-abs(n.z));
        float strip=exp(-sq(18.*(mirror.y-.64))-sq((mirror.x+.18)*1.35));
        float shine=pow(sat(dot(n,halfLight)),62.);
        float low=pow(sat(dot(n,vec3(.555,-.807,.186))),6.);
        vec3 color=mix(vec3(.13,.037,.34),vec3(.18,.72,.96),sat(.34+.66*dot(n,key)));
        color=mix(color,vec3(.055,1.,.82),smoothstep(.001,.009,excess));
        color+=vec3(.46,.67,1.08)*strip+vec3(.31,.23,.86)*low;
        color+=vec3(.51,.68,1.10)*edge+vec3(1.73,1.9,2.)*shine;
        float opacity=(.18+.57*edge+.08*shine)*(.37+.63*step(previous,rho));
        light+=transmission*opacity*color;
        transmission*=1.-opacity;
      }
      float signal=sqrt(max(0.,rho-.00035));
      vec3 col=mix(vec3(.27,.12,.99),vec3(.055,.51,1.04),smoothstep(.05,.305,signal));
      col=mix(col,vec3(.15,1.4,.91),smoothstep(.001,.012,excess));
      col=mix(col,vec3(1.65,.62,.28),smoothstep(.0015,.030,-excess));
      light+=transmission*ds*(.55*signal+2.55*rho)*col;
      transmission*=exp(-ds*(.25*signal+1.65*rho));
      previous=rho;
      t-=ds;
    }
    float glint=1.-smoothstep(0.,max(.018,1.25/(unit*dpr)),abs(peak/level-1.));
    light+=vec3(.22,.25,.52)*glint;
  }
  vec3 col=light+transmission*endColor;
  col=col/(.96+.30*col);
  col+=(grain-.5)*(.006+.017*min(1.,col.b));
  frag=vec4(col,1.);
}
`;

export function cloud(canvas,model) {
  const pane=surface(1,1);
  let volume,key;
  try {volume=shader(pane,source,()=>null);}
  catch(error) {console.warn('Falling back to a density projection.',error.message);}
  if(!volume) return null;
  const coeff=model.terms.map(row=>row[1]), exponent=model.terms.map(row=>row[0]);
  const restore=()=>{
    key=null;
    canvas.dispatchEvent(new Event('webglcontextrestored'));
  };
  pane.addEventListener('webglcontextrestored',restore);
  return {
    gl:volume.gl,
    paint(g,view,P,level,info) {
      if(volume.gl.isContextLost())return false;
      const {width:w,height:h,playing,dpr=1}=info;
      const mobile=w<520;
      const budget=playing?(mobile?100000:231000):(mobile?315000:890000);
      const ratio=Math.min(dpr,Math.sqrt(budget/(w*h)));
      const [a,b,c]=view.centres, unit=view.scale;
      const stamp=[...a,...b,...c,...P,unit,level,w,h,ratio,playing].join();
      if(key!==stamp) {
        const diag=[P[0],P[4],P[8]],mixed=[P[1],P[5],P[2]];
        volume.paint({...info,dpr:ratio},{a,b,c,unit,level,diag,mixed,coeff,exponent,
          stride:playing ? (mobile ? .166 : .14) : .082});
        key=stamp;
      }
      g.drawImage(pane,0,0,w,h);
      return true;
    },
    destroy() {
      pane.removeEventListener('webglcontextrestored',restore);
      volume.destroy();
    },
  };
}
