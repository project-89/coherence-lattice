// Pure functions shared by the interactives and the numerical checks.
const radians = degrees => degrees*Math.PI/180;
export function turn([x,y],degrees,scale=1) {
  const t=radians(degrees), c=Math.cos(t), s=Math.sin(t);
  return [scale*(x*c-y*s),scale*(x*s+y*c)];
}
export function chance(hits,batches) {
  const distribution=[1/1024];
  for(let k=1;k<=10;k++) distribution.push(distribution[k-1]*(11-k)/k);
  const p=distribution.slice(hits).reduce((a,b)=>a+b,0);
  return {distribution,p,any:1-(1-p)**batches};
}
export function climb(rate,count) {
  const xs=[-1.5];
  while (xs.length<=count) {
    const x=xs.at(-1);
    xs.push(x+rate*(-2*x));
  }
  return xs.map(x=>[x,4-x*x]);
}
export function transfer(count,degrees,practice,goal) {
  let learned=0;
  for(let i=0;i<count;i++) learned+=(practice-learned)/4;
  const gap=radians(degrees);
  return [learned,1,-1].map(bond=>{
    const next=gap-2*.25*bond*Math.sin(gap);
    return {bond,next,score:goal*Math.cos(next)};
  });
}
