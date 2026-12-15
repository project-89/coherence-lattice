// Standalone spot check. Run node scripts/genesis_soup_exact.mjs from site/.
// The integrator, pooling and choice of fibre coefficients use binary64.
// From those inputs onward, all geometric predicates below use integers.
// This tests one selected replay. It gives no continuum or time-step limit.
import assert from 'node:assert/strict';
import {prepare,init,step,look,evidence} from '../src/js/genesis/soup/model.js';
import {threads} from '../src/js/genesis/soup/threads.js';

const params={start:'2',weight:1,half:false,frozen:false,mask:'both',threshold:.05,
  longitude:23,latitude:60,frame:true,background:true};
await prepare();
const fixture=evidence.fixtures[2],state=init(params,89);
assert.equal(fixture.seed_idx,2);
assert.equal(fixture.ramp,false);
for(let tick=0;tick<175;tick++)step(state,params);
assert.equal(state.n,580);
assert.ok(!state.stalled&&!state.cuts&&!state.folds);
const fold=look(state,params);
assert.equal(fold.kept,129);
assert.ok(!fold.failed&&!fold.bad&&!fold.changes);

// Multiplication by a power of two is exact here. Reject any component
// that cannot be lifted to this common denominator without rounding.
const scale=2**96;
function lift(x){
  const y=x*scale;
  assert.ok(Number.isInteger(y),'insufficient dyadic precision');
  return BigInt(y);
}
const L=16,N=L**3;
const vectors=(v,n)=>Array.from({length:N},(_,i)=>Array.from(v.subarray(i*n,i*n+n),lift));
const fine=vectors(state.q,4),pooled=vectors(fold.Q,4);
const sum=v=>v.reduce((s,x)=>s+x,0n);
const dot=(v,w)=>sum(v.map((x,i)=>x*w[i]));
const sign=x=>x>0n?1:x<0n?-1:0;
const det2=(p,q)=>p[0]*q[1]-p[1]*q[0];
const det3=([a,b,c],[d,e,f],[g,h,i])=>a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);
const omit=(v,j)=>v.filter((_,i)=>i!==j);
const minor=(rows,j)=>rows.map(row=>omit(row,j));
const det4=(r,...rows)=>sum(r.map((x,j)=>(j%2?-x:x)*det3(...minor(rows,j))));

// Rebuild the six positive tetrahedra per cube independently. Lift the
// periodic grid into a box with the y seam at 6. Every link point must
// lie strictly inside that same box, so no periodic joins are guessed.
const lower=[0,6,0],axes=[0,1,2],cells=[];
const site=([x,y,z])=>((x%L)*L+y%L)*L+z%L;
const move=(v,d)=>v.map((x,j)=>x+Number(j===d));
const bases=Array.from({length:N},(_,i)=>[Math.floor(i/L**2),Math.floor(i/L)%L+lower[1],i%L]);
for(const base of bases){
  const tip=base.map(x=>x+1);
  for(const d of axes)for(const e of axes)if(d!==e){
    const a=move(base,d),b=move(a,e);
    const tet=e===(d+1)%3?[base,a,b,tip]:[base,a,tip,b];
    cells.push({ids:tet.map(site),coords:tet.map(v=>v.map(BigInt))});
  }
}

// For each of the eight corners v, check w·v/‖w‖ > 3/5 in original units.
// The sign test before squaring matters. The bound holds over the whole
// linear interpolation by Genesis.Homotopy.cell_clearance.
for(const {ids} of cells){
  const corners=ids.map(i=>fine[i]).concat(ids.map(i=>pooled[i]));
  const w=corners[0].map((_,k)=>sum(corners.map(v=>v[k])));
  for(const v of corners){
    const d=dot(w,v);
    assert.ok(d>0n&&25n*d*d>9n*dot(w,w)*BigInt(scale)**2n,'spin clearance');
  }
}

// A fourth target, different from the simulator's three probes. For a
// collapsed cell, require a nonzero minor after appending the target to
// the distinct rows. This witnesses that the target lies outside their span.
const target=[2n,-3n,5n,7n];
function independent(rows){
  if(rows.length===4)return det4(...rows)!==0n;
  if(rows.length===3)return [0,1,2,3].some(j=>det3(...minor(rows,j))!==0n);
  if(rows.length===2)return [1,2,3].some(j=>rows[0][0]*rows[1][j]!==rows[0][j]*rows[1][0]);
  return false;
}
function degree(q){
  let positive=0,negative=0,collapsed=0;
  for(const {ids} of cells){
    const rows=ids.map(i=>q[i]),orientation=sign(det4(...rows));
    if(!orientation){
      const unique=new Map(rows.map(v=>[String(v),v]));
      assert.ok(independent([...unique.values(),target]),'unresolved collapsed tetrahedron');
      collapsed++;
      continue;
    }
    const signs=rows.map((_,i)=>sign(det4(...rows.map((v,j)=>i===j?target:v))));
    assert.ok(!signs.includes(0),'target on a face plane');
    if(signs.every(x=>x===orientation)){
      if(orientation>0)positive++;
      else negative++;
    }
  }
  return {degree:positive-negative,positive,negative,collapsed};
}

// Complex products add arguments modulo 2π. A wrap occurs precisely when
// two positive arguments add past π or two nonpositive ones reach −π.
// The principal interval here is (−π,π].
const relative=(p,q)=>[dot(p,q),det2(p,q)];
const mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
const positive=([x,y])=>y>0n||(y===0n&&x<0n);
function wrapCount(p,q){
  const a=positive(p),b=positive(q),c=positive(mul(p,q));
  return a&&b&&!c?1:!a&&!b&&c?-1:0;
}
function winding(field,cycle){
  let product=[1n,0n],w=0;
  for(let i=0;i<4;i++){
    const edge=relative(field[cycle[i]],field[cycle[i+1]]);
    w+=wrapCount(product,edge);
    product=mul(product,edge);
  }
  assert.ok(product[0]>0n&&product[1]===0n);
  return w;
}
function circle(u,v){
  let segments=0,faces=0,changes=0;
  for(const base of bases)for(const d of axes){
    const e=(d+1)%3;
    const x=site(base),y=site(move(base,d)),z=site(move(base,e)),tip=site(move(move(base,d),e));
    const start=relative(u[x],u[y]),end=relative(v[x],v[y]);
    const forward=relative(u[y],v[y]),back=relative(v[x],u[x]);
    assert.ok(back[1]!==0n||back[0]>0n,'ambiguous vertex turn');
    // Zero net wrap puts d + beta_y − beta_x on the final principal branch.
    assert.equal(wrapCount(start,forward)+wrapCount(mul(start,forward),back),0);
    // For negative real part, |sin(arg)| > 1/1000 implies a cut distance
    // greater than 1/1000 radians. The positive half-plane is already safe.
    for(const a of [start,end])assert.ok(a[0]>0n||1000000n*a[1]**2n>dot(a,a),'edge clearance');
    const cycle=[x,y,tip,z,x],index=3*x+(d+2)%3;
    const before=winding(u,cycle),after=winding(v,cycle);
    assert.equal(fold.edges[index],before);
    assert.equal(fold.foldEdges[index],after);
    segments+=Math.abs(before);
    if(before!==after)changes++;
    faces++;
  }
  return {faces,segments,changes};
}

// A Hopf fibre is the kernel of the complex row (c,u+iv). Lift the actual
// three binary64 coefficients for each row. Recompute every face crossing
// by rational barycentric coordinates. [X,Y,Z,D] represents (X,Y,Z)/D.
const theta=(params.latitude+90)*Math.PI/360,az=params.longitude*Math.PI/180;
const lines=[theta,theta+Math.PI/2].map(t=>
  [Math.cos(t),Math.sin(t)*Math.cos(az),Math.sin(t)*Math.sin(az)].map(lift));
const [[c,u,v],[d,h,k]]=lines;
assert.ok(c*h!==d*u||c*k!==d*v,'identical complex lines');
function polygon(q,[c,u,v]){
  const values=q.map(([x,y,z,w])=>[c*x+u*z-v*w,c*y+v*z+u*w]);
  const points=new Map(),next=new Map();
  for(const {ids,coords} of cells){
    let start,end;
    for(let i=0;i<4;i++){
      const face=omit(ids,i),corners=face.map(j=>values[j]);
      const weights=axes.map(j=>det2(corners[(j+1)%3],corners[(j+2)%3]));
      if(weights.some(x=>x>0n)&&weights.some(x=>x<0n))continue;
      if(weights.includes(0n)){
        // A repeated corner may collapse a face away from the fibre.
        const pole=[0,1].map(d=>sum(corners.map(p=>p[d])));
        assert.ok(corners.every(p=>dot(p,pole)>0n),'ambiguous fibre contact');
        continue;
      }
      const D=sum(weights),xyz=omit(coords,i),orientation=sign(D)*(i%2?-1:1);
      const point=axes.map(j=>sum(weights.map((x,l)=>x*xyz[l][j])));
      point.push(D);
      if(D<0n)for(let j=0;j<4;j++)point[j]=-point[j];
      for(const j of axes){
        const min=BigInt(lower[j])*point[3];
        assert.ok(min<point[j]&&point[j]<min+BigInt(L)*point[3],'crossed periodic seam');
      }
      const key=String(face.sort((a,b)=>a-b));
      if(points.has(key))assert.deepEqual(points.get(key),point);
      else points.set(key,point);
      if(orientation<0){assert.ok(!start);start=key;}
      else {assert.ok(!end);end=key;}
    }
    if(!start&&!end)continue;
    assert.ok(start&&end&&!next.has(start),'ambiguous arc');
    next.set(start,end);
  }
  const path=[],first=points.keys().next().value;
  let here=first;
  do{
    assert.ok(next.has(here),'open or repeated arc');
    path.push(points.get(here));
    const to=next.get(here);
    next.delete(here);
    here=to;
  }while(here!==first);
  assert.equal(path.length,points.size,'multiple components');
  return path;
}

// Project along (u,v,w) with w positive. Strict opposite-side tests detect
// mixed crossings. The sign of det(B−A,D−C,A−C) compares depth and tangent
// orientation together. It is −sign(det4(A,B,C,D)) in homogeneous coordinates.
function crossings(a,b,[u,v,w]){
  const project=([x,y,z,m])=>[w*x-u*z,w*y-v*z,m];
  const left=a.map(project),right=b.map(project);
  let score=0,count=0;
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
    const k=(i+1)%a.length,l=(j+1)%b.length;
    const x=sign(det3(left[i],left[k],right[j]))*sign(det3(left[i],left[k],right[l]));
    const y=sign(det3(right[j],right[l],left[i]))*sign(det3(right[j],right[l],left[k]));
    assert.ok(x&&y,'degenerate projection');
    if(x>0||y>0)continue;
    const orientation=sign(det4(a[i],a[k],b[j],b[l]));
    assert.ok(orientation,'intersecting curves');
    score-=orientation;
    count++;
  }
  return {count,link:score/2};
}

function audit(q,field,expected){
  const result=degree(q);
  assert.equal(result.degree,-1);
  const [a,b]=lines.map(row=>polygon(q,row));
  const directions=[[2n,3n,5n],[-13n,17n,19n],[7n,-19n,23n],[113n,-61n,97n]];
  const projections=directions.map(dir=>crossings(a,b,dir)),link=projections[0].link;
  assert.equal(link,-1);
  assert.ok(projections.every(p=>p.link===link),'inconsistent linking numbers');
  const observed=threads(field,params.longitude,params.latitude);
  assert.equal(observed.link,link);
  assert.deepEqual(observed.loops.map(paths=>paths[0].length-1),[a.length,b.length]);
  assert.equal(expected,result.degree);
  return {...result,arcs:[a.length,b.length],mixed:projections.map(p=>p.count),link};
}

const phases=circle(vectors(state.u,2),vectors(fold.U,2));
assert.equal(phases.segments,270);
assert.equal(phases.changes,0);
console.log(JSON.stringify({
  fixture:fixture.index,step:state.n,longitude:params.longitude,latitude:params.latitude,
  pooled:fold.fine.length-fold.kept,tetrahedra:cells.length,
  spinClearanceAbove:'3/5',edgeClearanceAboveRadians:'1/1000',phases,
  fine:audit(fine,state.q,fold.degree),fold:audit(pooled,fold.Q,fold.foldDegree)
},null,2));
