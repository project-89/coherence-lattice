// LP-094 rational maps R=P/Q. Each coefficient is [real,imaginary], low powers first.
// Evaluate in the reciprocal chart for the southern hemisphere, including its pole.
const O=[0,0], one=[1,0], a=Math.sqrt(3);
const maps={
  1:[[O,one],[one,O]],
  2:[[O,O,one],[one,O,O]],
  3:[[[-1,0],O,[0,a],O],[O,[0,-a],O,one]],
  4:[[one,O,[0,2*a],O,one],[one,O,[0,-2*a],O,one]]
};
function evaluate(c,x,y,reciprocal) {
  let p=0,q=0,dp=0,dq=0;
  for(let i=c.length-1;i>=0;i--) {
    const [u,v]=c[reciprocal?c.length-1-i:i];
    const a=x*dp-y*dq+p, b=x*p-y*q+u;
    dq=x*dq+y*dp+q; dp=a;
    q=x*q+y*p+v; p=b;
  }
  return [p,q,dp,dq];
}
// Area of the image of a tiny patch divided by its original spherical area.
// Wronskian form avoids poles of the rational function itself.
export function stretch(b,x,y,z) {
  const south=z<0, u=x/(1+Math.abs(z)), v=(south?-y:y)/(1+Math.abs(z));
  const [p,r,dp,dr]=evaluate(maps[b][0],u,v,south);
  const [q,s,dq,ds]=evaluate(maps[b][1],u,v,south);
  const re=dp*q-dr*s-dq*p+ds*r, im=dp*s+dr*q-dq*r-ds*p;
  return (re*re+im*im)*((1+u*u+v*v)/(p*p+q*q+r*r+s*s))**2;
}
export function shell(b,count=7600) {
  const points=[];
  const angle=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<count;i++) {
    const z=1-(2*i+1)/count, r=Math.sqrt(1-z*z);
    const x=r*Math.cos(i*angle), y=r*Math.sin(i*angle);
    points.push({x,y,z,j:stretch(b,x,y,z)});
  }
  return points;
}
export function binding(b,[single,whole]) {
  const reference=b*single;
  return {whole,reference,deficit:1-whole/reference};
}
