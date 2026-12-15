// A single immutable observation bundle powers both the interactive page and
// the headless trial API. Readings always use unquantized archived values.
const base=new URL('../../../data/genesis/',import.meta.url);
async function load(name) {
  const url=new URL(name,base);
  if(url.protocol==='file:') {
    const {readFile}=await import('node:fs/promises');
    return readFile(import.meta.url.includes('/src/js/')?new URL('../../../../public/data/genesis/'+name,import.meta.url):url);
  }
  const r=await fetch(url);
  if(!r.ok)throw Error('Could not open the atomic archive.');
  return new Uint8Array(await r.arrayBuffer());
}

export let archive;
let codes;
export async function tables() {
  if(!archive)archive=JSON.parse(new TextDecoder().decode(await load('atomic.json')));
}
export async function fields() {
  await tables();
  if(!codes) {
    const b=await load('atomic.bin');
    if(b.byteLength!==archive.fields_bytes)throw Error('Incomplete atomic volume.');
    codes=new Int8Array(b.buffer,b.byteOffset,b.byteLength);
  }
}
export function volume(size,orb) {
  const f=new Float32Array(size**3);
  for(let k=0;k<f.length;k++) {
    const u=codes[orb.offset+k]/127;
    f[k]=u*Math.abs(u);
  }
  return f;
}

export const atomProof=(decl,note)=>({
  repo:'foundation',rev:'83b6086d8d4b16d8005a2027c0d23bb059f1eedd',
  file:'Foundation/Rung2_Matter_3D/LivingOSManyBodyFermionsGaugedAtomAndAlphaTransfer.lean',
  decl:'Foundation.Rung2.LivingOSManyBodyFermionsGaugedAtomAndAlphaTransfer.'+decl,note
});
export const archived={label:'EXP-LP-097A and 097B1 · results, controls and exact sources',url:'/data/genesis/atomic.json'};

export const duration=192;
export function sample(s,p) {
  const run=archive.spectra[p.run], {frames}=run;
  const step=Math.min(frames.length-1,Math.floor(s.t*frames.length/(duration-14)));
  const frame=frames[step];
  const index=p.core?0:frame.orbitals.length-1;
  const orb=frame.orbitals[index];
  const end=step===frames.length-1;
  const node=end?run.final.alpha_orbitals[index].n_radial_nodes:null;
  return {run,frame,index,orb,end,node};
}
