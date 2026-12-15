// One space coordinate measured in light-seconds, one time in seconds.
// Positive speed is a boost to a frame moving towards positive x.
export function boost({x,t},speed) {
  if (!(Math.abs(speed)<1)) throw new RangeError('An inertial observer must move more slowly than light');
  const gamma=1/Math.sqrt(1-speed*speed);
  return {x:gamma*(x-speed*t),t:gamma*(t-speed*x)};
}
export function interval({x,t}) {return t*t-x*x;}
export function relation(event) {
  const d=interval(event);
  return Math.abs(d)<1e-9?'lightlike':d>0?'timelike':'spacelike';
}
export const flashes={
  apart:{x:2.5,t:1},
  light:{x:1.75,t:1.75},
  linked:{x:1,t:2.5}
};
// A regular pyramid with n unit edges meeting at the tip. Unit edges
// around the base make every side triangle equilateral. Flatten at n = 6.
export function fan(n,angle=0) {
  if (!Number.isInteger(n) || n<3 || n>6) throw new RangeError('Use 3 to 6 faces');
  const r=1/(2*Math.sin(Math.PI/n)), h=Math.sqrt(Math.max(0,1-r*r));
  return {
    tip:[0,0,h], deficit:360-60*n,
    rim:Array.from({length:n},(_,i)=>{
      const a=angle+2*Math.PI*i/n;
      return [r*Math.cos(a),r*Math.sin(a),0];
    })
  };
}
export function comparison(runs,field) {
  return runs.filter(r=>r[field]>.94).length;
}
