import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import katex from 'katex';
import {blades,basis,grade,gradePart,one,vector,scalar,coords,scaled,sum,gp,reverse,sandwich,product,
  moves,rewrite,reduceWord,rotor,spin,compose,bond} from '../src/js/physics/clifford-model.js';

const small=(a,b)=>assert.ok(Math.abs(a-b)<1e-11,a+' differs from '+b);
const close=(a,b)=>{assert.equal(a.length,b.length);a.forEach((n,i)=>small(n,b[i]));};
const e=blades.map((_,i)=>basis(i));
const neg=x=>scaled(x,-1);
const zero=scalar(0);
const cos=d=>Math.cos(d*Math.PI/180),sin=d=>Math.sin(d*Math.PI/180);

test('negative metric, all basis products associative, and reversion reverses order',()=>{
  for(const i of [1,2,4]){
    close(gp(e[i],e[i]),neg(one));
    for(const j of [1,2,4])if(i!==j)close(gp(e[i],e[j]),neg(gp(e[j],e[i])));
  }
  for(const a of e)for(const b of e){
    close(reverse(gp(a,b)),gp(reverse(b),reverse(a)));
    for(const c of e)close(gp(gp(a,b),c),gp(a,gp(b,c)));
  }
  close(gp(e[3],e[3]),neg(one));
  close(gp(e[7],e[7]),one);
});
test('every legal adjacent rewrite preserves the product for all words up to eight letters',()=>{
  const value=word=>[...word].reduce((a,x)=>gp(a,e[blades.indexOf(x)]),one);
  function visit(word) {
    const actual=value(word);
    const normal=reduceWord(word).at(-1);
    const mask=blades.indexOf(normal.word||'1');
    assert.equal(normal.word.length,grade[mask]);
    close(actual,scaled(e[mask],normal.sign));
    for(const m of moves(word)) {
      const next=rewrite({word,sign:1},m.i);
      close(actual,scaled(value(next.word),next.sign));
    }
    if(word.length<8)for(const ch of 'xyz')visit(word+ch);
  }
  visit('');
  assert.throws(()=>rewrite({word:'xy',sign:1},0),RangeError);
});
test('dot and alternating grades recover the full product, including collinear limits',()=>{
  for(let d=-180;d<=180;d++){
    const {ab,ba,symmetric,alternating}=product(d);
    close(symmetric,scalar(-cos(d)));close(alternating,scaled(e[3],sin(d)));
    close(ab,sum(symmetric,alternating));close(ba,reverse(ab));
    close(gp(ab,ba),one);
    close(neg(ba),rotor(3,2*d));
    close(sandwich(neg(ba),e[1]),vector(cos(2*d),sin(2*d),0));
  }
});
test('full action matches an independent spatial rotation and removes the grade-three term',()=>{
  for(let d=0;d<=720;d++)for(const tilt of [false,true]){
    const q=spin(d,tilt),other=spin(d,tilt,true);
    close(q.r,neg(other.r));close(gp(reverse(q.r),q.r),one);
    close(q.complete,q.reference);close(q.complete,other.complete);
    close(gradePart(q.complete,1),q.complete);
    close(gradePart(q.complete,3),zero);
    small(q.left[7],(tilt ? .6 : 0)*sin(d/2));
    small(Math.hypot(...coords(q.complete)),1);
  }
  close(spin(360,true).r,neg(one));close(spin(720,true).r,one);
});
test('3D order agrees with sequential matrix action, including the opposite lifts at 180°',()=>{
  for(let d=0;d<=180;d++){
    const xy=([x,y,z])=>[x*cos(d)-y*sin(d),x*sin(d)+y*cos(d),z];
    const yz=([x,y,z])=>[x,y*cos(d)-z*sin(d),y*sin(d)+z*cos(d)];
    for(const a of [[1,0,0],[0,1,0],[0,0,1],[.7,-.3,.9]]){
      close(sandwich(compose(d).total,vector(...a)),vector(...yz(xy(a))));
      close(sandwich(compose(d,true).total,vector(...a)),vector(...xy(yz(a))));
    }
  }
  close(compose(90).end,e[4]);close(compose(90,true).end,e[2]);
  close(compose(180).total,neg(compose(180,true).total));
});
test('even subalgebra follows Hamilton multiplication with i = yz, j = zx, k = xy',()=>{
  const [i,j,k]=[e[6],neg(e[5]),e[3]];
  close(gp(i,j),k);close(gp(j,k),i);close(gp(k,i),j);close(gp(gp(i,j),k),neg(one));
});
test('noncommuting frame change cancels in the corrected link, with a live negative control',()=>{
  for(let a=-180;a<=180;a+=7)for(let b=-180;b<=180;b+=5){
    const corrected=bond(a,b),broken=bond(a,b,false);
    close(corrected.received,gp(corrected.link,corrected.v));
    small(corrected.alignment,cos(a-30));small(corrected.energy,-corrected.before);
    small(broken.alignment,cos(a-30)*cos(b));
  }
  small(bond(30,180,true).alignment,1);small(bond(30,180,false).alignment,-1);
});
test('both endpoints can change frames while the scalar comparison remains fixed',()=>{
  const [u,v,L,g,h]=[rotor(5,87),rotor(3,13),rotor(6,119),rotor(3,-43),rotor(6,69)];
  const score=(u,L,v)=>gp(reverse(u),gp(L,v))[0];
  small(score(u,L,v),score(gp(g,u),gp(g,gp(L,reverse(h))),gp(h,v)));
});
test('all display terms resolve, all guided lab anchors exist and every linked declaration is proven in the site snapshot',()=>{
  const read=filename=>readFileSync(new URL('../src/'+filename,import.meta.url),'utf8');
  const html=read('physics/clifford/lab.html');
  const guide=JSON.parse(read('physics/clifford/guide.json'));
  const symbols=JSON.parse(read('physics/clifford/symbols.json'));
  const used=new Set();
  for(const [,tex] of html.matchAll(/\$\$([^$]+)\$\$/g)){
    const rendered=katex.renderToString(tex.replaceAll('&amp;','&'),{displayMode:true,trust:true,strict:'ignore',throwOnError:true});
    const clicks=[...rendered.matchAll(/data-symbol="([^"]+)"/g)];
    assert.ok(clicks.length);
    for(const match of clicks)used.add(match[1]);
  }
  assert.deepEqual(used,new Set(Object.keys(symbols)));
  for(const id of used)for(const k of ['name','pronounce','description'])assert.ok(symbols[id][k]);
  for(const step of guide.activities){
    for(const [,id] of step.try.matchAll(/#([a-z-]+)/g))assert.ok(html.includes('id="'+id+'"'));
  }
  const nodes=JSON.parse(read('data/lean_foundation.json')).nodes;
  for(const [,url] of guide.links.filter(([,u])=>u.includes('?node='))){
    const node=nodes.find(n=>n.decl===url.split('?node=')[1]);
    assert.equal(node?.kind,'proven');assert.ok(html.includes(url));
  }
});
