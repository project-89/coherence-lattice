// Real Cl(0,3), matching Foundation.Rung0.CliffordMotherPrimitive.Q_neg.
// Bit positions 0,1,2 represent x,y,z. Store blades in ascending order.
// In particular quaternion i,j,k correspond to yz,zx,xy, so j = -xz.
export const blades=['1','x','y','xy','z','xz','yz','xyz'];
export const grade=[0,1,1,2,1,2,2,3];
export const radians=deg=>deg*Math.PI/180;
export const basis=mask=>Array.from({length:8},(_,i)=>+(i===mask));
export const scalar=value=>[value,0,0,0,0,0,0,0];
export const vector=(x,y,z)=>[0,x,y,0,z,0,0,0];
export const coords=a=>[a[1],a[2],a[4]];
export const scaled=(a,s)=>a.map(x=>x*s);
export const sum=(a,b)=>a.map((x,i)=>x+b[i]);
export const reverse=a=>a.map((x,i)=>grade[i]<2?x:-x);
export const gradePart=(a,n)=>a.map((x,i)=>grade[i]===n?x:0);
export const one=basis(0);

function sign(left,right){
  let sign=1;
  // Moving each right letter to its sorted position crosses all higher
  // letters. Crossing an equal index here accounts for its square, -1.
  for(let axis=1;axis<=4;axis<<=1){
    if(right&axis)for(let higher=axis;higher<=4;higher<<=1)if(left&higher) sign=-sign;
  }
  return sign;
}
const table=blades.map((_,i)=>blades.map((__,j)=>sign(i,j)));
export function gp(a,b){
  const out=Array(8).fill(0);
  for(let i=0;i<8;i++) if(a[i]) for(let j=0;j<8;j++) if(b[j])out[i^j]+=a[i]*b[j]*table[i][j];
  return out;
}
export const sandwich=(rotor,v)=>gp(gp(rotor,v),reverse(rotor));
export function rotor(plane,angle) {
  if(![3,5,6].includes(plane))throw new RangeError('Choose xy, xz or yz');
  const half=radians(angle)/2;
  const r=scalar(Math.cos(half));
  r[plane]=Math.sin(half);
  return r;
}
export function product(degrees) {
  const t=radians(degrees);
  const a=basis(1), b=vector(Math.cos(t),Math.sin(t),0);
  const ab=gp(a,b), ba=gp(b,a);
  return {a,b,ab,ba,symmetric:scaled(sum(ab,ba),.5),alternating:scaled(sum(ab,scaled(ba,-1)),.5)};
}

// This deliberately uses adjacent rewrites, independent of the bit-table
// implementation above. Distinct descending neighbours anticommute.
// Either operation reduces the word length or the number of inversions.
export function moves(word){
  return [...word].flatMap((ch,i)=>{
    if(i+1===word.length || ch<word[i+1])return [];
    const pair=word.slice(i,i+2), equal=pair[0]===pair[1];
    return [{i,pair,equal,replacement:equal?'':pair[1]+pair[0]}];
  });
}
export function rewrite(state,i){
  const move=moves(state.word).find(m=>m.i===i);
  if(!move)throw new RangeError('Choose a neighbouring square or a descending pair');
  const {word}=state;
  return {word:word.slice(0,i)+move.replacement+word.slice(i+2),sign:-state.sign};
}
export function reduceWord(word) {
  if(!/^[xyz]*$/.test(word))throw new Error('Use only the basis letters x, y and z');
  const steps=[{word,sign:1}];
  for(let m=moves(word)[0];m;m=moves(steps.at(-1).word)[0]){
    steps.push(rewrite(steps.at(-1),m.i));
  }
  return steps;
}

export function spin(angle,tilt,negate=false) {
  const r=scaled(rotor(3,angle),negate?-1:1);
  const v=tilt?vector(.8,0,.6):basis(1);
  const left=gp(r,v), complete=gp(left,reverse(r));
  // Independent rotation matrix for the projected vector comparison.
  const p=radians(angle);
  const reference=vector(v[1]*Math.cos(p),v[1]*Math.sin(p),v[4]);
  return {r,v,left,complete,reference};
}
export function compose(angle,opposite=false){
  const first=rotor(opposite?6:3,angle),second=rotor(opposite?3:6,angle);
  const total=gp(second,first);
  return {first,second,total,middle:sandwich(first,basis(1)),end:sandwich(total,basis(1))};
}

// A single directed term in the energy at unit weight. These angles label
// even elements themselves. A vector sandwich by one would turn twice as far.
export function bond(phase,frame,translate=true){
  const u=one,v=rotor(3,2*phase),link=rotor(3,-60),g=rotor(6,2*frame);
  const local=gp(g,v), adjusted=translate?gp(link,reverse(g)):link;
  const received=gp(adjusted,local), alignment=gp(reverse(u),received)[0];
  return {v,link,g,local,adjusted,received,alignment,energy:-alignment,
    before:gp(reverse(u),gp(link,v))[0]};
}
