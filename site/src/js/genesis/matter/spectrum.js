import {stretch} from '../../physics/nuclei-model.js';
import {cap} from './physics.js';
import {alpha, AQUA, begin, dot, glow, GOLD, ICE, label, line, mark, MUTED, ring, SKY, surface, turn} from './art.js';
import {direction, nuclearRenderer, position} from './nuclear-art.js';

export const orders=[2,3,4,6];

// A real spherical harmonic basis normalized so its dot product between
// two directions equals the Legendre polynomial of their separation cosine.
// For m > 0 the normalization is sqrt(2 (l-m)!/(l+m)!).
const scale=Array.from({length:7},(_,l)=>Array.from({length:l+1},(_,m)=>{
  let q=1;
  for(let j=l-m+1;j<=l+m;j++) q*=j;
  return m ? Math.sqrt(2/q) : 1;
}));
export function harmonics(l,x,y,z,out) {
  // Keep the factors (x+iy)^m and (2m-1)!! together. No polar division.
  let c=1,s=0;
  for(let m=0;m<=l;m++) {
    let a=1,b=0;
    for(let n=m+1;n<=l;n++) {
      const next=((2*n-1)*z*a-(n+m-1)*b)/(n-m);
      b=a;
      a=next;
    }
    const factor=a*scale[l][m];
    out[2*m]=factor*c;
    out[2*m+1]=factor*s;
    const next=(2*m+1)*(x*c-y*s);
    s=(2*m+1)*(x*s+y*c);
    c=next;
  }
  return out;
}

export function shapeSpectrum(samples) {
  const weight=samples.reduce((sum,a)=>sum+a.j,0);
  const spectrum=[];
  for(const l of orders) {
    const t=new Float64Array(2*l+2), coeff=t.slice();
    for(const {x,y,z,j} of samples) {
      harmonics(l,x,y,z,t);
      for(let i=0;i<t.length;i++) coeff[i]+=t[i]*j;
    }
    for(let i=0;i<t.length;i++) coeff[i]/=weight;
    spectrum.push({l,coeff});
  }
  return spectrum;
}

export function strength({coeff}) {
  let power=0;
  for(let i=0;i<coeff.length;i++) power+=coeff[i]*coeff[i];
  return Math.sqrt(power);
}

// Signed contribution to the stretch divided by its spherical mean. The
// uniform component is one. The four retained orders are a partial spectrum.
export function contribution(mode,x,y,z,t=new Float64Array(14)) {
  harmonics(mode.l,x,y,z,t);
  let sum=0;
  for(let i=0;i<mode.coeff.length;i++) sum+=mode.coeff[i]*t[i];
  return (2*mode.l+1)*sum;
}

// Two orthographic hemispheres share one camera and one signed colour scale.
// The first displays the full angular variation, the second one order alone.
function globes(n,s,mode,axes) {
  const canvas=surface(2*n,n), context=canvas.getContext('2d');
  const pix=context.createImageData(2*n,n);
  const tmp=new Float64Array(14);
  const [x,y,z]=axes;
  for(let i=0;i<n*n;i++) {
    const u=2*(i%n+.5)/n-1,v=1-2*(Math.floor(i/n)+.5)/n;
    const r2=u*u+v*v;
    if(r2>=1) continue;
    const w=Math.sqrt(1-r2);
    const a=u*x[0]+v*x[1]+w*x[2], b=u*y[0]+v*y[1]+w*y[2], c=u*z[0]+v*z[1]+w*z[2];
    const light=.58+.42*cap(-.39*u+.62*v+.68*w),rim=(1-w)**2.2;
    for(let j=0;j<2;j++) {
      const raw=j?contribution(mode,a,b,c,tmp):stretch(s.b,a,b,c)/s.mean-1;
      const t=raw/Math.sqrt(.25+raw*raw);
      const pos=Math.max(0,t),neg=Math.max(0,-t);
      // Signed contours at intervals of a quarter of the mean. Avoid a
      // false line for orders which vanish by symmetry to numerical error.
      const level=Math.abs(raw)*4;
      const edge=level>.5 ? cap(1-Math.abs(level-Math.round(level))*.036*n) : 0;
      const k=4*(i+(Math.floor(i/n)+j)*n), shine=65*edge*light;
      pix.data[k]=(16+244*pos+34*neg)*light+105*rim+shine;
      pix.data[k+1]=(55+111*pos+190*neg)*light+169*rim+shine;
      pix.data[k+2]=(89-24*pos+146*neg)*light+180*rim+shine;
      pix.data[k+3]=255*cap((1-r2)*n*.32);
    }
  }
  context.putImageData(pix,0,0);
  return canvas;
}

function spectrumView() {
  let key, layer;
  return function draw(g,s,f) {
    const {width:w,height:h,dpr=1,yaw=0,pitch=0,zoom=1}=f;
    const mode=s.modes[s.selectedMode], font=w<480?10:12;
    const rotate=turn(yaw+.58,pitch-(s.b===2 ? .96 : .35));
    const axes=[rotate(1,0,0),rotate(0,1,0),rotate(0,0,1)];
    const r=Math.min(.204*w,.254*h)*Math.min(zoom,1.05);
    const y=h*.349, centers=[.26*w,.74*w];
    const n=cap(Math.round(r*2*dpr),120,474);
    const token=[n,s.b,mode.l,yaw,pitch].join();
    if(key!==token) {layer=globes(n,s,mode,axes);key=token;}
    centers.forEach((x,j)=>{
      glow(g,x,y,1.36*r,SKY,.25);
      ring(g,x,y,1.045*r,alpha(SKY,.32));
      g.drawImage(layer,n*j,0,n,n,x-r,y-r,2*r,2*r);
      label(g,j?'Order '+mode.l:'All orders',x,h*.049,ICE,'center',font);
      if(s.probed) {
        const [a,b,c]=rotate(...direction(s.u,s.v));
        if(c>=0) mark(g,x+r*a,y-r*b);
      }
    });
    label(g,'Negative',.065*w,h*.665,AQUA,'left',font);
    label(g,'Relative to mean',w*.5,h*.665,MUTED,'center',font);
    label(g,'Positive',.935*w,h*.665,GOLD,'right',font);
    const baseline=h*.89;
    for(const [i,item] of s.modes.entries()) {
      const magnitude=strength(item);
      const active=i===s.selectedMode, x=(i+.5)*w/4, a=baseline-h*.16*magnitude/.30;
      const colour=active?GOLD:SKY;
      line(g,x-.085*w,baseline,x+.085*w,baseline,alpha(SKY,.35));
      line(g,x,a,x,baseline,alpha(colour,.7),3);
      glow(g,x,a,14,colour,.6);
      dot(g,x,a,active?4:2.7,colour);
      if(active) ring(g,x,a,7.5,alpha(GOLD,.75));
      label(g,'M'+item.l+' '+magnitude.toFixed(5),x,h*.951,active?GOLD:ICE,'center',font);
    }
    return (mx,my)=>{
      if(my>=.71) return {x:mx,y:.875};
      const u=(mx*w-centers[mx<.5?0:1])/r,v=(y-my*h)/r;
      if(u*u+v*v>1) return null;
      const depth=Math.sqrt(1-u*u-v*v);
      const pos=position(axes.map(([a,b,c])=>u*a+v*b+depth*c));
      return {x:pos.x,y:pos.y*.5};
    };
  };
}

export function nuclearViews(canvas) {
  const g=canvas.getContext('2d'), pane=surface(1,1);
  const geometry=nuclearRenderer(pane), spectrum=spectrumView();
  let pick;
  return {
    destroy:()=>geometry.destroy?.(),
    pick:(x,y)=>pick?.(x,y)??null,
    draw(s,p,info) {
      begin(g,info);
      if(info.view==='spectrum') {
        pick=spectrum(g,s,info);
        return;
      }
      geometry.draw(s,p,info);
      g.drawImage(pane,0,0,info.width,info.height);
      pick=geometry.pick;
    },
  };
}
