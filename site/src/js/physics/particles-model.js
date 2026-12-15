/**
 * A dimensionless complex wave on a square mesh. The screen y axis points
 * down. Phase and the orientation used for every contour are mathematical
 * (positive anticlockwise). No stored particles or collision events.
 */
const TAU = 2 * Math.PI;
export const DT = 0.25;
export const WIDTH = 144;
export const HEIGHT = 92;

// I1(k) / I0(k) by their positive series. In this experiment 0 < k <= 1.
// k=1 and agreement=1 give the reference stationary link.
export function response(k) {
  const x = 0.25 * k * k;
  const a = 1 + x * (1 + x * (1/4 + x * (1/36 + x * (1/576 + x * (1/14400 + x/518400)))));
  const b = 1 + x * (1/2 + x * (1/12 + x * (1/144 + x * (1/2880 + x * (1/86400 + x/3628800)))));
  return 0.5 * k * b / a;
}
const COST = response(1);
export const R = 2 / COST;
const RATE = 0.046;
const RESTORE = 0.126;

export function newField(scene = 'pair', adaptive = true) {
  const n = WIDTH * HEIGHT;
  const zeros = () => new Float64Array(n);
  const f = {scene, adaptive, time: 0, u: zeros(), v: zeros(), du: zeros(), dv: zeros(),
    kx: zeros().fill(1), ky: zeros().fill(1), drag: zeros(), inv: zeros()};
  const a = scene === 'collision' ? 15 : 24;
  for (let j=0; j<HEIGHT; j++) for (let i=0; i<WIDTH; i++) {
    const p = j*WIDTH+i, x=i-(WIDTH-1)/2, y=(HEIGHT-1)/2-j;
    // Free boundary, with a dissipative rim to reduce reflections.
    const edge = Math.min(i,j,WIDTH-1-i,HEIGHT-1-j);
    f.drag[p] = 0.038 + 0.48 * Math.max(0,1-edge/14) ** 2;
    if (scene === 'wave' || scene === 'uniform') {
      f.u[p] = 1;
      if (scene === 'wave') {
        const th = 2.0 * Math.exp(-(x*x+y*y)/125);
        f.u[p] = Math.cos(th);
        f.v[p] = Math.sin(th);
      }
    } else if (scene === 'birth') {
      // The real component starts strictly positive everywhere. Its initial
      // velocity drives it through zero in a strip with opposite phases.
      const g = Math.exp(-x*x/390-y*y/95);
      f.u[p] = 1 - 0.82*g;
      f.du[p] = -0.19*g;
      f.v[p] = -0.26*y*g;
    } else {
      // Product of two softened, oppositely wound complex profiles.
      const l = (x+a)**2 + y*y + 10;
      const r = (x-a)**2 + y*y + 10;
      const d = 1/Math.sqrt(l*r);
      f.u[p] = (x*x+y*y-a*a)*d;
      f.v[p] = -2*a*y*d;
      if (scene === 'collision') {
        // Initial inward motion via the derivative with respect to a.
        // After this initial condition the field evolves on its own.
        const dd = (x+a)/l - (x-a)/r;
        f.du[p] = 0.32*(2*a*d + f.u[p]*dd);
        f.dv[p] = 0.32*(2*y*d + f.v[p]*dd);
      }
    }
  }
  return f;
}

// A smooth local phase change applied to both field and velocity. This
// preserves all site magnitudes. The following evolution can change them.
export function ripple(f, x, y, amount=1.7) {
  const {u,v,du,dv} = f;
  for (let j=0; j<HEIGHT; j++) for (let i=0; i<WIDTH; i++) {
    const p=j*WIDTH+i, th=amount*Math.exp(-((i-x)**2+(j-y)**2)/115);
    const c=Math.cos(th), s=Math.sin(th);
    const a=u[p], b=du[p];
    u[p]=a*c-v[p]*s;
    v[p]=a*s+v[p]*c;
    du[p]=b*c-dv[p]*s;
    dv[p]=b*s+dv[p]*c;
  }
}

// Semi-implicit Euler. Apply each bond once and add the opposite impulse at
// its other endpoint. All forces and all K updates read the same old field.
export function advance(f, dt=DT) {
  const {u,v,du,dv,kx,ky,inv,drag,adaptive}=f;
  const n=u.length;
  for(let p=0;p<n;p++){
    const r2=u[p]*u[p]+v[p]*v[p];
    if(adaptive) inv[p]=r2>1e-20?1/Math.sqrt(r2):0;
    const restoring=dt*RESTORE*(1-r2);
    du[p]+=restoring*u[p];
    dv[p]+=restoring*v[p];
  }
  for(let p=0;p<n;p++){
    if(p%WIDTH !== WIDTH-1) bond(p,p+1,kx);
    if(p<n-WIDTH) bond(p,p+WIDTH,ky);
  }
  function bond(p,q,ks) {
    const k=ks[p], a=dt*k*(u[q]-u[p]), b=dt*k*(v[q]-v[p]);
    du[p]+=a; du[q]-=a;
    dv[p]+=b; dv[q]-=b;
    if(adaptive) {
      const c=(u[p]*u[q]+v[p]*v[q])*inv[p]*inv[q];
      ks[p]=k+dt*RATE*(c*response(k)-COST*k);
    }
  }
  for(let p=0;p<n;p++) {
    const damp=1/(1+dt*drag[p]);
    du[p]*=damp; dv[p]*=damp;
    u[p]+=dt*du[p]; v[p]+=dt*dv[p];
  }
  f.time+=dt;
}

// Interpolate the two Cartesian components, never wrapped angles.
export function sample(f,x,y,out=[0,0]) {
  const i=Math.floor(x), j=Math.floor(y);
  if(i<0 || j<0 || i>=WIDTH-1 || j>=HEIGHT-1) return null;
  const p=j*WIDTH+i, a=x-i, b=y-j;
  const la=(1-a)*(1-b), lb=a*(1-b), lc=(1-a)*b, ld=a*b;
  const {u,v}=f;
  out[0]=la*u[p]+lb*u[p+1]+lc*u[p+WIDTH]+ld*u[p+WIDTH+1];
  out[1]=la*v[p]+lb*v[p+1]+lc*v[p+WIDTH]+ld*v[p+WIDTH+1];
  return out;
}

function wrap(delta) {
  if (delta>Math.PI) return delta-TAU;
  if (delta< -Math.PI) return delta+TAU;
  return delta;
}

// A contour is unreadable if it cuts a core, leaves the mesh or undersamples
// phase. Steps are shorter than half a cell for the control's full range.
export function traceLoop(f,x,y,r,reverse=false) {
  const n=Math.max(144,Math.ceil(TAU*r*2.2));
  const angles=new Float64Array(n+1), pair=[0,0];
  let sum=0, prev, min=Infinity, max=0;
  for(let i=0;i<=n;i++) {
    const theta=(reverse?-1:1)*TAU*i/n;
    if(!sample(f,x+r*Math.cos(theta),y-r*Math.sin(theta),pair)) return {charge:null,angles:null};
    const ph=Math.atan2(pair[1],pair[0]);
    min=Math.min(min,Math.hypot(pair[0],pair[1]));
    if(i>0) {
      const turn=wrap(ph-prev);
      sum+=turn;
      max=Math.max(max,Math.abs(turn));
    }
    angles[i]=i===0?ph:angles[0]+sum;
    prev=ph;
  }
  const valid=min>0.075 && max<Math.PI*0.85;
  return {angles,charge:valid?Math.round(sum/TAU)||0:null,min,max};
}

// Every signed marker is located from the wrapped circulation round a
// mesh square. Field values are never reconstructed from marker positions.
export function defects(f) {
  const {u,v}=f, a=new Float64Array(u.length), found=[];
  for(let i=0;i<a.length;i++) a[i]=u[i]**2+v[i]**2>1e-20 ? Math.atan2(v[i],u[i]) : NaN;
  for(let j=0;j<HEIGHT-1;j++) for(let i=0;i<WIDTH-1;i++) {
    const p=j*WIDTH+i, q=p+WIDTH;
    const l=wrap(a[q]-a[p]), b=wrap(a[q+1]-a[q]);
    const r=wrap(a[p+1]-a[q+1]), t=wrap(a[p]-a[p+1]);
    // A missing direction or exactly antipodal edge makes this square ambiguous.
    if(Math.max(Math.abs(l),Math.abs(b),Math.abs(r),Math.abs(t))>=Math.PI-1e-12) continue;
    const sum=l+b+r+t;
    if(Math.abs(sum)>Math.PI) found.push({x:i+0.5,y:j+0.5,charge:Math.sign(sum)});
  }
  return found;
}
