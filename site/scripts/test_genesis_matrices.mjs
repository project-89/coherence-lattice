import test from 'node:test';
import assert from 'node:assert/strict';
import {readData} from '../src/js/genesis/matter/physics.js';
import {electronicSolver,matrixBuilder} from '../src/js/genesis/molecule/electronic.js';
import {eigenSystem} from '../src/js/genesis/molecule/eigen.js';

const {terms}=await readData('genesis/molecule');
const {rows}=await readData('genesis/molecule-checks');
const dimers=[[0,0,.65,0],[-.4,.85,.7,-.36],[1,0,1,6.5]];
const grids=[[3,rows.map(r=>r.x)],[2,dimers]];
const near=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,a+' differs from '+b+' by more than '+tol);
const displaced=(x,k,d)=>x.map((v,j)=>v+(j===k?d:0));
const h=.0004;
const increments=[-2*h,-h,h,2*h];
const derivative=([a,b,c,d])=>(a-8*b+8*c-d)/(12*h);
function form(c,M,v=c) {
  let value=0;
  for(let i=0;i<c.length;i++) for(let j=0;j<c.length;j++) value+=c[i]*M[i*c.length+j]*v[j];
  return value;
}
function repulsion(x) {
  let sum=0;
  for(let i=0;i<x.length;i+=2) for(let j=0;j<i;j+=2)
    sum+=1/Math.hypot(x[i]-x[j],x[i+1]-x[j+1]);
  return sum;
}
function repulsionSlope(x,k) {
  const i=k-(k%2);
  let slope=0;
  for(let j=0;j<x.length;j+=2) if(j!==i)
    slope-=(x[k]-x[j+k%2])/Math.hypot(x[i]-x[j],x[i+1]-x[j+1])**3;
  return slope;
}

test('Each electronic matrix and metric derivative agrees with five-point Cartesian differences',()=>{
  for(const [n,geometries] of grids) {
    const build=matrixBuilder(terms,n), sample=matrixBuilder(terms,n);
    const m=n===3?9:4;
    for(const x of geometries) {
      const frame=build(x);
      for(let k=0;k<2*n;k++) {
        const points=increments.map(t=>{
          const {H,G,dH,dG}=sample(displaced(x,k,t),false);
          assert.equal(dH,null);assert.equal(dG,null);
          return {H:H.slice(),G:G.slice()};
        });
        for(const key of ['H','G']) {
          const M=frame[key],blocks=frame['d'+key],D=blocks[k];
          assert.equal(blocks.length,2*n);
          assert.ok(M instanceof Float64Array && D instanceof Float64Array);
          assert.equal(M.length,m*m);assert.equal(D.length,m*m);
          for(let i=0;i<m;i++) for(let j=0;j<m;j++) {
            const index=i*m+j;
            assert.equal(M[index],M[j*m+i]);
            assert.equal(D[index],D[j*m+i]);
            near(D[index],derivative(points.map(p=>p[key][index])),key==='H'?1.4e-11:1.5e-12);
            if(k>0) continue;
            let torque=0;
            for(let axis=0;axis<2;axis++) {
              let shift=0;
              for(let a=axis;a<2*n;a+=2) {
                shift+=blocks[a][index];
                torque+=(axis?x[a-1]:-x[a+1])*blocks[a][index];
              }
              near(shift,0,7e-16);
            }
            near(torque,0,3e-15);
          }
        }
      }
    }
  }
});

test('Supplying the exact vector recovers the solver state with or without derivative matrices',()=>{
  for(const [n,geometries] of grids) {
    const build=matrixBuilder(terms,n),solve=electronicSolver(terms,n),eigen=eigenSystem(n===3?9:4);
    for(const [index,x] of geometries.entries()) {
      const {levels,minPivot,gap,...exact}=solve(x);
      for(const derivatives of [true,false]) {
        const {H,G,state}=build(x,derivatives);
        const eig=eigen(H,G);
        assert.deepEqual(eig.levels,levels);
        near(form(eig.c,G),1,4e-15);
        const f=state(eig.c,eig.levels[0]);
        assert.deepEqual(f,exact);
        near(f.nuclear,repulsion(x),1e-15);
        if(n!==3) continue;
        // Independent C99 integrals and occupation-space diagonalization.
        const row=rows[index];
        levels.forEach((e,i)=>near(e+f.nuclear,row.energies[i],2.6e-13));
        if(row.force) {
          f.force.forEach((a,i)=>near(a,row.force[i],2.1e-11));
          f.P.forEach((p,i)=>near(p,row.P[i],2e-14));
        } else assert.ok(gap<1e-12);
      }
    }
  }
});

test('Away from an eigenstate the force differentiates a fixed-direction normalized Rayleigh quotient',()=>{
  for(const [n,geometries] of grids) {
    const build=matrixBuilder(terms,n), sample=matrixBuilder(terms,n);
    for(const x of geometries) {
      const {H,G,dH,dG,state}=build(x);
      const v=Float64Array.from({length:n===3?9:4},(_,i)=>Math.sin(.91+1.77*i));
      const scale=1/Math.sqrt(form(v,G)),c=v.map(u=>u*scale);
      const energy=form(c,H),f=state(c,energy);
      assert.ok(f.residual>.01);
      near(f.count,n,1.2e-14);
      const change=c.map((_,i)=>Math.cos(i+.12));
      const work=2*(form(change,H,c)-energy*form(change,G,c));
      for(let k=0;k<2*n;k++) {
        const points=increments.map(t=>{
          const y=displaced(x,k,t),m=sample(y,false),V=repulsion(y);
          const total=a=>form(a,m.H)/form(a,m.G)+V;
          return {fixed:total(c),moving:total(c.map((a,i)=>a+t*change[i]))};
        });
        const slope=key=>derivative(points.map(p=>p[key]));
        const partial=form(c,dH[k])-energy*form(c,dG[k]);
        near(-f.force[k],partial+repulsionSlope(x,k),3e-14);
        near(-f.force[k],slope('fixed'),6e-11);
        near(-f.force[k]+work,slope('moving'),6e-11);
      }
    }
  }
});

test('Independent builders and retained state arrays survive diagnostic calls and later geometries',()=>{
  const build=matrixBuilder(terms),other=matrixBuilder(terms);
  const m=build(rows[2].x),{c,levels}=eigenSystem(9)(m.H,m.G);
  const f=m.state(c,levels[0]),snapshot=structuredClone(f);
  other(rows[5].x);
  assert.deepEqual(m.state(c,levels[0]),snapshot);
  build(rows[6].x,false);
  build(rows[7].x);
  assert.deepEqual(f,snapshot);
  assert.equal(build([0,0,0,0,1,0]),null);
});
