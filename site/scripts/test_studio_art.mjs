import assert from 'node:assert/strict';
import { test } from 'node:test';
import { surface } from '../src/js/physics/observatory.js';

const collections = ['basics','geometry','inquiry','dynamics','intelligence'];
for(const group of collections) {
  const {illustrate,caption}=await import('../src/js/studio/'+group+'-art.js');
  const {default:collection}=await import('../src/js/studio/'+group+'.js');

  test(group+' diagrams use finite coordinates and restore the canvas at phone and desktop widths',()=>{
    let name='',balance=0,ink=0;
    const gradient=()=>({addColorStop(){}});
    const ctx=new Proxy({
      createRadialGradient:gradient,createLinearGradient:gradient,
      save(){balance++},restore(){balance--},globalAlpha:1,
    },{get(target,key){
      return target[key]??((...args)=>{
        if(['stroke','fill','fillRect'].includes(key)) ink++;
        for (const arg of args) if(typeof arg==='number') assert.ok(Number.isFinite(arg),name);
      });
    }});
    globalThis.devicePixelRatio=1;
    try {
      for(const [clientWidth,clientHeight] of [[270,200],[270,260],[475,200],[820,260]]) {
        const v=surface({clientWidth,clientHeight,getContext:()=>ctx});
        for(const [id,rows] of Object.entries(collection)) for(const [i,row] of rows.entries()) {
          name=id+'/'+i;
          assert.ok(caption(id,i).length>10,name);
          const n=Math.round((row.max-row.min)/row.step);
          for(let j=0;j<=n;j++){
            const x=Number((row.min+j*row.step).toPrecision(12));
            ink=0;
            illustrate(v,id,i,x,row.fn(x));
            assert.ok(ink>0,name);assert.equal(balance,0,name);
          }
        }
      }
    } finally {delete globalThis.devicePixelRatio;}
  });
}
