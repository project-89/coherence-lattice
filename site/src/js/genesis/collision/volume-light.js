import {RAY_RADIUS, R_MAX, Z_MAX} from './volume-field.js';

// Orthographic, front-to-back emission and absorption. Geometry is in a₀.
// Only χᵀPχ enters the optical transfer. Fresnel highlights on the selected
// isodensity surface and the small glass nucleus markers are illustrative.
export const volumeShader=String.raw`
uniform highp sampler3D molecule;
uniform vec3 axis,nuclei;
uniform float focus,unit,level,stride;
const float rangeZ=${Z_MAX.toFixed(2)}, rangeR=${R_MAX.toFixed(2)};
const float cutoff=${RAY_RADIUS.toFixed(2)}, core=.135;
const vec3 key=vec3(-.455,.755,.465);
const vec3 halfLight=vec3(-.266,.441,.857);
const vec3 gold=vec3(1.,.47,.105);
const vec3 ice=vec3(.86,.97,1.);
const vec3 mint=vec3(.09,1.,.76);

vec2 size;
float localDensity(float z,float r){
  vec2 f=vec2(.5+.5*z/rangeZ,abs(r)/rangeR);
  vec2 uv=(f*(size-1.)+.5)/size;
  return textureLod(molecule,vec3(uv,.5),0.).r;
}

vec3 outward(vec3 q){
  float z=dot(q,axis);
  vec3 transverse=q-z*axis;
  float r=length(transverse);
  float d=.038;
  float a=localDensity(z-d,r)-localDensity(z+d,r);
  float b=localDensity(z,r-d)-localDensity(z,r+d);
  vec3 grad=a*axis+b*transverse/max(.0001,r);
  return grad/max(.000001,length(grad));
}

vec3 marker(vec3 n,vec3 colour) {
  float rim=pow(1.-sat(n.z),2.);
  float lit=sat(dot(n,key));
  float shine=pow(sat(dot(n,halfLight)),48.);
  float edge=pow(sat(dot(n,vec3(.74,-.635,.22))),6.);
  return colour*(.08+1.85*lit+.62*rim+.86*edge)+vec3(2.7*shine+.22*rim);
}

void main() {
  size=vec2(textureSize(molecule,0).xy);
  vec2 p=(gl_FragCoord.xy-.5*screen)/(unit*dpr)+axis.xy*focus;
  float jitter=hash(gl_FragCoord.xy);
  vec3 background=vec3(.010,.028,.055)+vec3(.012,.030,.058)*exp(-.078*dot(p,p));
  vec3 endColour=background;
  float nearT=-20., farT=20., hit=-20., coreShade=1.;
  // Intersect a union of support spheres. This just bounds the ray march.
  // It is not the electron density and it has no visible surface.
  for(int i=0;i<3;i++) {
    vec3 centre=axis*nuclei[i];
    vec2 offset=p-centre.xy;
    float d2=dot(offset,offset);
    if (d2<cutoff*cutoff) {
      float span=sqrt(cutoff*cutoff-d2);
      nearT=max(nearT,centre.z+span);
      farT=min(farT,centre.z-span);
    }
    if (d2<core*core) {
      float t=centre.z+sqrt(core*core-d2);
      if(t>hit) {
        hit=t;
        coreShade=.44+.56*smoothstep(.08,.55,(t-centre.z)/core);
        endColour=marker(vec3(offset,t-centre.z)/core,i==0?gold:(i==1?ice:mint));
      }
    }
  }
  farT=max(farT,hit);
  vec3 light=vec3(0.);
  float trans=1.;
  if(nearT>farT) {
    float count=min(152.,ceil((nearT-farT)/stride));
    float ds=(nearT-farT)/count;
    float t=nearT-(.33+.34*jitter)*ds;
    float previous=0.;
    float peak=0.;
    float za=dot(p,axis.xy), base=dot(p,p);
    for(int j=0;j<152;j++) {
      if(float(j)>=count) break;
      float z=za+axis.z*t;
      float r=sqrt(max(0.,base+t*t-z*z));
      float rho=localDensity(z,r);
      peak=max(peak,rho);
      // Locate both front and back crossings, in uncompressed e/a₀³.
      if ((previous<level)!=(rho<level)) {
        float tc=t+ds*(rho-level)/(rho-previous);
        vec3 n=outward(vec3(p,tc));
        float front=step(previous,rho);
        float rim=pow(1.-abs(n.z),2.);
        float diffuse=sat(.28+.72*dot(key,n));
        float shine=pow(sat(dot(n,halfLight)),54.);
        vec3 reflection=reflect(vec3(0.,0.,-1.),n);
        float softbox=exp(-sq((reflection.y-.67)*15.)-sq((reflection.x+.25)*1.55));
        float fill=pow(sat(dot(n,vec3(.68,-.72,.10))),7.);
        vec3 glass=mix(vec3(.016,.055,.16),vec3(.13,.72,.94),diffuse);
        glass+=rim*vec3(.43,1.12,1.28)+shine*vec3(1.8,2.,2.2)+fill*vec3(.11,.46,.81);
        glass+=vec3(.53,.75,.90)*softbox;
        float a=(.28+.43*rim+.06*shine)*(.42+.58*front);
        light+=trans*a*glass;
        trans*=1.-a;
      }
      // The camera light is a visualization, never an electron count.
      // Suppress the finite integration window only in the faint tail.
      vec3 gaps=abs(nuclei-z);
      float nearest=min(gaps.x,min(gaps.y,gaps.z));
      float window=1.-smoothstep(sq(cutoff-.58),sq(cutoff),nearest*nearest+r*r);
      float q=sqrt(max(0.,rho-.00020));
      vec3 tint=mix(vec3(.14,.27,.94),vec3(.015,.80,.99),smoothstep(.032,.225,q));
      tint=mix(tint,vec3(1.7,.84,.37),smoothstep(.26,.50,q));
      float optical=ds*window*(.20*q+1.55*rho);
      light+=trans*ds*window*(.48*q+2.84*rho)*tint;
      trans*=exp(-optical);
      previous=rho;
      t-=ds;
    }
    // A one-pixel outer glint softens near-tangential surface crossings.
    float glint=1.-smoothstep(0.,max(.013,1.5/(unit*dpr)),abs(peak/level-1.));
    light+=glint*vec3(.12,.33,.42);
  }
  vec3 col=coreShade*light+trans*endColour;
  col=col/(.91+.34*col);
  col+=(jitter-.5)*(.006+.025*min(col.g,1.));
  frag=vec4(col,1.);
}`;
