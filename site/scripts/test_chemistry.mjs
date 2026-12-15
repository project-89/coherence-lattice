import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import katex from 'katex';
import {wave,overlap,coherence,curve,minimum,separationEnergy} from '../src/js/physics/chemistry-model.js';
const near=(a,b,tol=1e-10)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b);

// Independent quadrature in prolate spheroidal coordinates. Apply the hydrogen
// eigenvalue equation to each separate 1s wave. The cross attraction remains.
// Cancel the Coulomb poles against the Jacobian before sampling either end.
function integrate(r,sign) {
  const psi=wave(r,sign);
  const quadrature=(f,start,end,n)=>{
    const h=(end-start)/n;
    let sum=f(start)+f(end);
    for (let i=1;i<n;i++) sum+=f(start+i*h)*(i%2 ? 4:2);
    return h*sum/3;
  };
  const value=norm=>quadrature(mu=>quadrature(nu=>{
    const x=mu*nu*r/2,y=Math.sqrt(Math.max(0,(mu*mu-1)*(1-nu*nu)))*r/2;
    const a=Math.exp(-r*(mu+nu)/2),b=Math.exp(-r*(mu-nu)/2);
    const w=psi(x,y);
    const jac=Math.PI*r**3/4;
    if (norm) return w*w*jac*(mu*mu-nu*nu);
    return (a+sign*b)*(a*(mu+nu)+sign*b*(mu-nu))*jac*2/r;
  },-1,1,96),1,1+36/r,960);
  return {count:value(true),relative:1/r-value(false)/(2*Math.PI*(1+sign*overlap(r)))};
}
test('Each orbital integrates to one, and the independent energy integral agrees',()=>{
  for (const r of [1,2.49,5]) for(const sign of [1,-1]) {
    const {count,relative}=integrate(r,sign);
    near(count,1,1e-6);
    near(relative,separationEnergy(r,sign),1e-6);
  }
});
test('Odd and even symmetry, a node, finite optimum and correct dissociation limit',()=>{
  assert.equal(curve.length,801);
  assert.equal(minimum.r,2.49);
  near(minimum.plus,-0.06483074018);
  assert.ok(curve.every(row=>row.minus>0 && row.plus<row.minus));
  for(const sign of [1,-1]) {
    near(separationEnergy(60,sign),0);
    const fn=wave(2.5,sign);
    near(fn(-.1,.4),sign*fn(.1,.4));
    if(sign<0) near(fn(0,.6),0);
  }
});
test('The suggested overlap score respects cancellations and the Module 96 example',()=>{
  for(const {r} of curve) {
    const s=overlap(r);
    assert.ok(s>0 && s<1);
    assert.equal(coherence(s,1,1),0);
    assert.equal(coherence(s,0,2),0);
    assert.ok(coherence(s,2,0)<1);
  }
  const s=.75;
  near(coherence(s,(1+s)**2/(1+s*s),(1-s)**2/(1+s*s)),576/625);
});
test('KaTeX and glossary keys match across the three chapters',()=>{
  for(const slug of ['nuclei','periodic-table','chemistry']) {
    const file=name=>readFileSync(new URL('../src/physics/'+slug+'/'+name,import.meta.url),'utf8');
    const lab=file('lab.html'), entries=JSON.parse(file('symbols.json'));
    const terms=[];
    for(const exp of lab.split('$$').filter((_,i)=>i%2)) {
      const html=katex.renderToString(exp,{displayMode:true,throwOnError:true,trust:true,strict:'ignore'});
      for(const match of html.matchAll(/data-symbol="([^"]+)"/g)) terms.push(match[1]);
    }
    assert.deepEqual(terms.sort(),Object.keys(entries).sort());
    assert.equal(JSON.parse(file('chapter.json')).lessons.length,6);
  }
});
