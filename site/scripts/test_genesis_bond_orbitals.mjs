import test from 'node:test';
import assert from 'node:assert/strict';
import {readData} from '../src/js/genesis/matter/physics.js';
import {integrals} from '../src/js/genesis/molecule/gaussian.js';
import {densityAt,electronicSolver} from '../src/js/genesis/molecule/electronic.js';
import {orbitalModel,density} from '../src/js/genesis/bond/orbitals.js';

const {terms}=await readData('genesis/molecule');
const archive=(await readData('genesis/matter-bonds')).bases['STO-3G'];
const at=orbitalModel(terms), full=electronicSolver(terms,2);
const grid=Array.from({length:375},(_,i)=>(26+i)/40);
const pair=r=>[-r/2,0,r/2,0];
const near=(x,y,tolerance=1e-12)=>assert.ok(Math.abs(x-y)<=tolerance,
  x+' differs from '+y+' by more than '+tolerance);
const radius=({a,b})=>Math.hypot(a,b);
const ground=o=>o.m-radius(o);
const target=({a,b})=>Math.atan2(-b,-a);
const energy=({m,a,b},alpha)=>m+a*Math.cos(alpha)+b*Math.sin(alpha);
const radial=({dm,da,db},alpha)=>dm+da*Math.cos(alpha)+db*Math.sin(alpha);

// Independently evaluate a state in the nonorthogonal atomic product basis.
// The alpha electron occupies index i, the beta electron j. Both spectator
// overlaps must be retained, even though g and u themselves are orthonormal.
const two=integrals(terms,2);
function expectation(r,alpha) {
  const {slot}=two,v=two.evaluate([r*r]);
  const S=(i,j)=>v[slot.s(i,j)],h=(i,j)=>v[slot.h(i,j)];
  const g=Math.cos(alpha/2)/(2*(1+S(0,1))),u=Math.sin(alpha/2)/(2*(1-S(0,1)));
  const C=(i,j)=>i===j?g+u:g-u;
  let norm=0,E=0;
  const P=[0,0,0,0];
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)for(let k=0;k<2;k++)for(let l=0;l<2;l++) {
    const w=C(i,j)*C(k,l);
    norm+=w*S(i,k)*S(j,l);
    E+=w*(h(i,k)*S(j,l)+S(i,k)*h(j,l)+v[slot.g(i,k,j,l)]);
    P[2*i+k]+=2*w*S(j,l);
  }
  near(norm,1,4e-14);
  return {E:E/norm+1/r,P};
}

test('The even block and both open shells recover the full four-state spectrum and force',()=>{
  for(const r of grid) {
    const o=at(r), x=pair(r), f=full(x), t=full(x,true);
    assert.equal(o.r,r);
    assert.ok(o.a<0 && o.b>0 && o.s>0 && o.s<1);
    near(o.odd-o.triplet,2*o.b,4e-16);
    const roots=[ground(o),o.m+radius(o),o.odd,o.triplet].sort((a,b)=>a-b);
    roots.forEach((v,i)=>near(v,f.levels[i]+1/r,2e-13));
    near(ground(o),f.E,7e-15);
    near(o.triplet,t.E,1e-14);
    near(radial(o,target(o)),-f.force[2],5e-15);
    near(o.s,f.S[1],1e-15);
    const pt=[-.32,.18,.29];
    near(density(terms,o,...pt,-o.a/radius(o)),densityAt(terms,x,f.P,...pt),5e-15);
    near(density(terms,o,...pt,0),densityAt(terms,x,t.P,...pt),8e-15);
  }
});

test('All LP-096 singlet and triplet anchors agree in energy, overlap, occupations and alignment',()=>{
  assert.deepEqual(terms,archive.H2_orbitals[0][4]);
  for(const kind of ['singlet','triplet']) {
    assert.equal(archive[kind].length,18);
    for(const {R,E,delta,s,ng,nu,c} of archive[kind]) {
      const o=at(R),singlet=kind==='singlet';
      const co=singlet?-o.a/radius(o):0;
      const current=singlet?ground(o):o.triplet;
      near(current,E,1.5e-14);
      near(current-2*o.atomic,delta,1.5e-14);
      near(s,o.s,1.5e-15);
      near(ng,1+co,7e-15);
      near(nu,1-co,7e-15);
      near(c,2*o.s/(1+o.s**2)*Math.max(0,co),4e-15);
    }
  }
});

test('Atomic product contractions fix the off-diagonal sign and arbitrary-angle density',()=>{
  for(const r of [.65,.97,1.4,2.2,3.5,7,10]) {
    const o=at(r);
    near(expectation(r,0).E,o.m+o.a,7e-15);
    near(expectation(r,Math.PI).E,o.m-o.a,2e-13);
    near(expectation(r,Math.PI/2).E-expectation(r,-Math.PI/2).E,2*o.b,2e-13);
    for(const alpha of [-3,-1.3,-.04,.1,1.3,Math.PI]) {
      const {E,P}=expectation(r,alpha);
      near(energy(o,alpha),E,2e-13);
      for(const pt of [[0,0,0],[r/2,.33,.42],[-.3,-.7,.8]]) {
        const [x,y,z]=pt,c=Math.cos(alpha),rho=density(terms,o,x,y,z,c);
        near(rho,densityAt(terms,pair(r),P,...pt),1.6e-14);
        near(rho,density(terms,o,-x,z,-y,c),1e-15);
      }
    }
    near(density(terms,o,0,.4,.5,-1),0);
    assert.ok(energy(o,-Math.PI/2)<energy(o,Math.PI/2));
  }
});

test('Five-point slopes distinguish a fixed angle, the moving energy minimum and an offset from it',()=>{
  const h=.0005;
  for(const r of grid.slice(1,-1)) {
    const o=at(r),{a,b,da,db}=o;
    const [left,u,v,right]=[-2,-1,1,2].map(j=>at(r+j*h));
    const diff=f=>(f(left)-8*f(u)+8*f(v)-f(right))/(12*h);
    for(const k of ['m','a','b']) near(o['d'+k],diff(z=>z[k]),1.1e-10);
    for(const angle of [0,-1.1,Math.PI/2,Math.PI])
      near(radial(o,angle),diff(z=>energy(z,angle)),2e-10);
    const turn=(a*db-b*da)/(a*a+b*b);
    near(turn,diff(target),1e-11);
    near(radial(o,target(o)),diff(ground),2e-11);
    const angle=target(o)+.71,tangent=-a*Math.sin(angle)+b*Math.cos(angle);
    near(radial(o,angle)+turn*tangent,diff(z=>energy(z,target(z)+.71)),2e-10);
    near(diff(z=>z.triplet),-full(pair(r),true).force[2],3e-11);
  }
  const r=1.38;
  const diff=f=>(f(r-2*h)-8*f(r-h)+8*f(r+h)-f(r+2*h))/(12*h);
  const o=at(r),angle=target(o)+.71;
  const partial=radial(o,angle);
  const turn=(o.a*o.db-o.b*o.da)/radius(o)**2;
  const fixed=diff(x=>expectation(x,angle).E);
  const moving=diff(x=>expectation(x,target(at(x))+.71).E);
  near(fixed,partial,2e-11);
  near(moving,partial+turn*(-o.a*Math.sin(angle)+o.b*Math.cos(angle)),2e-11);
  // A moving off-minimum angle adds observable work in this example.
  assert.ok(Math.abs(fixed-moving)>.01);
});

test('The spin-summed density integrates to two electrons for both pure shells and mixtures',()=>{
  function simpson(end,n,f) {
    const dx=end/n;
    let total=f(0)+f(end);
    for(let i=1;i<n;i++) total+=(i%2?4:2)*f(i*dx);
    return total*dx/3;
  }
  for(const [r,c] of [[.65,-1],[1.4,1],[2.5,.32],[10,0]]) {
    const o=at(r);
    // Cylindrical integration, with x symmetry and radial Richardson refinement.
    const count=n=>4*Math.PI*simpson(10+r/2,240,x=>
      simpson(10,n,rho=>rho*density(terms,o,x,rho,0,c)));
    near((16*count(400)-count(200))/15,2,1e-8);
  }
});

test('The radial force changes sign at equilibrium and the triplet approaches the two-atom limit',()=>{
  const force=r=>{const o=at(r);return -radial(o,target(o));};
  assert.ok(force(.65)>1 && force(2)<0);
  near(force(1.388694020684392),0,3e-14);
  const o=at(10),e=ground(o);
  near(o.atomic,-.4665818503784861,1e-15);
  near(e,2*o.atomic,1.4e-8);
  near(o.triplet,2*o.atomic,4e-9);
  assert.ok(1e-8<o.triplet-e && o.triplet-e<2e-8);
  assert.ok(2*radius(o)>.67 && Math.abs(force(10))<4e-8);
  assert.ok(o.odd-e>.67 && Math.abs(Math.cos(target(o)))<.00033);
});
