// Two identical normalized 1s contractions. Parity isolates the two real
// closed-shell singlets g² and u² from the open-shell singlet and triplet.
// No eigenvectors, equilibrium angles or populations are supplied here.
import {integrals} from '../molecule/gaussian.js';

export function orbitalModel(terms) {
  const atom=integrals(terms,1);
  const atomic=atom.evaluate([])[atom.slot.h(0,0)];
  const {evaluate,slot}=integrals(terms,2);
  const S=slot.s(0,1),A=slot.h(0,0),B=slot.h(0,1);
  // Chemists' notation for the four independent electron repulsions
  // U=(AA|AA), V=(AA|BB), W=(AA|AB), X=(AB|AB).
  const U=slot.g(0,0,0,0),V=slot.g(0,0,1,1),W=slot.g(0,0,0,1),X=slot.g(0,1,0,1);
  return function at(r) {
    if(!(r>0 && Number.isFinite(r))) throw RangeError('Expected a positive finite separation');
    const v=evaluate([r*r]);
    const s=v[S],p=1+s,q=1-s,D=p*q;
    if(!(q>0)) throw RangeError('The two 1s contractions are linearly dependent');

    // Each first derivative slot is with respect to squared separation.
    const d=i=>2*r*v[i+1];
    const ds=d(S);
    const hg=(v[A]+v[B])/p,hu=(v[A]-v[B])/q;
    const dhg=(d(A)+d(B)-hg*ds)/p,dhu=(d(A)-d(B)+hu*ds)/q;
    const J=(v[U]+v[V])/2+v[X],dJ=(d(U)+d(V))/2+d(X);
    const gg=(J+2*v[W])/(p*p),uu=(J-2*v[W])/(q*q);
    const dgg=(dJ+2*d(W))/(p*p)-2*gg*ds/p;
    const duu=(dJ-2*d(W))/(q*q)+2*uu*ds/q;

    // In the g²,u² phase convention the mixing element is positive.
    // gu = (χA²-χB²)/(2√D), so b=(gu|gu) also gives exchange in
    // the singly occupied pair. Its direct Coulomb integral is (gg|uu).
    const b=(v[U]-v[V])/(2*D);
    const db=((d(U)-d(V))/2+2*s*ds*b)/D;
    const direct=((v[U]+v[V])/2-v[X])/D;
    const nuclear=1/r,open=hg+hu+direct+nuclear;
    const g2=2*hg+gg,u2=2*hu+uu;
    const dg2=2*dhg+dgg,du2=2*dhu+duu;
    return {r,m:(g2+u2)/2+nuclear,a:(g2-u2)/2,b,
      dm:(dg2+du2)/2-nuclear*nuclear,da:(dg2-du2)/2,db,
      s,odd:open+b,triplet:open-b,atomic};
  };
}

// The two determinants differ by two spin orbitals. Their cross term vanishes
// for a one-body operator, leaving occupations 1±cos(2θ). Axis along x.
export function density(terms,orb,x,y,z,cosAlpha) {
  const u=y*y+z*z,half=orb.r/2;
  const left=(x+half)**2+u,right=(x-half)**2+u;
  let A=0,B=0;
  for(const [k,c] of terms) {
    A+=c*Math.exp(-k*left);
    B+=c*Math.exp(-k*right);
  }
  return (1+cosAlpha)*(A+B)**2/(2*(1+orb.s))+(1-cosAlpha)*(A-B)**2/(2*(1-orb.s));
}
